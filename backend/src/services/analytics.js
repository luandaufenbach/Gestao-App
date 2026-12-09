const { posthogKey, posthogHost } = require("../config/env");
const { findPlan } = require("../config/plans");

/**
 * Eventos de funil disparados pelo SERVIDOR (PostHog).
 *
 * ── Por que o servidor precisa disso ──────────────────────────────────
 *
 * O navegador já manda `assinatura_iniciada` quando o Pix é GERADO. Mas quem
 * sabe que ele foi PAGO é o webhook do Asaas, que chega aqui — o navegador da
 * pessoa pode estar fechado, e normalmente está: ela pagou pelo app do banco.
 *
 * Sem este evento o funil termina um passo antes do dinheiro, e uma campanha
 * paga otimizaria para "gerou um Pix" em vez de "pagou". O Meta é muito bom em
 * encontrar quem clica e não paga, e cobraria por cada um.
 *
 * ── Por que o `distinct_id` é o id do usuário ─────────────────────────
 *
 * O front chama `identifyUser(user.id)` no login (`stores/auth.js`), então o
 * `distinct_id` do PostHog JÁ é o `_id` do Mongo. Mandar o mesmo id daqui faz
 * o evento do servidor cair na MESMA pessoa do funil, sem costura nenhuma.
 *
 * ── Duas garantias que este arquivo não pode quebrar ──────────────────
 *
 * 1. Não derrubar o webhook. Analytics é secundário; o crédito do acesso não.
 *    `enviarEvento` nunca lança — qualquer falha vira silêncio.
 * 2. Não ATRASAR o webhook. O Asaas entrega em fila sequencial e penaliza a
 *    fila inteira quando a entrega demora ou falha. Por isso o `AbortController`
 *    com teto curto: PostHog lento não pode virar fila de pagamento parada.
 *
 * Sem `POSTHOG_KEY` nada é enviado e nenhuma conexão é aberta — que é o estado
 * em desenvolvimento e nos testes, para não sujar o funil de produção.
 */

/** Teto de espera. Curto de propósito: ver a garantia 2 acima. */
const TIMEOUT_MS = 3000;

/**
 * Monta o evento de assinatura paga.
 *
 * Separado do envio de propósito: é função pura, então o teste confere o
 * conteúdo do evento sem rede e sem mock (CLAUDE.md).
 *
 * `primeira` distingue a primeira compra da renovação. Importa para anúncio:
 * a campanha deve otimizar para a primeira, e as renovações é que revelam o
 * valor real do cliente. Misturar as duas infla a conversão e esconde o
 * cancelamento.
 */
function eventoAssinaturaPaga({ userId, planId, primeira }) {
	const plan = findPlan(planId);

	return {
		event: "assinatura_paga",
		distinct_id: String(userId),
		properties: {
			plano: planId,
			ciclo: plan?.cycle ?? null,
			primeira: Boolean(primeira),
			/** Centavos inteiros, como todo dinheiro no projeto (CLAUDE.md). */
			valor_em_centavos: plan?.priceInCents ?? null,
			/**
			 * O PostHog só entende receita com este nome e em unidade decimal.
			 * É conversão de borda, igual à de `services/asaas.js`: o decimal
			 * existe só para sair daqui, nunca para calcular.
			 */
			$revenue: plan ? Number((plan.priceInCents / 100).toFixed(2)) : null,
			moeda: "BRL",
			/** De onde veio: separa o que o servidor viu do que o navegador viu. */
			origem: "webhook_asaas",
		},
	};
}

/**
 * Envia um evento. Nunca lança e nunca espera além do teto.
 *
 * Devolve `true` se o PostHog aceitou, `false` em qualquer outro caso —
 * desligado, rede fora, resposta de erro ou estouro do tempo. O chamador pode
 * ignorar o retorno; ele existe para o teste.
 */
async function enviarEvento(evento) {
	if (!posthogKey) return false;

	const cancelar = new AbortController();
	const relogio = setTimeout(() => cancelar.abort(), TIMEOUT_MS);

	try {
		const resposta = await fetch(`${posthogHost}/capture/`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			signal: cancelar.signal,
			body: JSON.stringify({
				api_key: posthogKey,
				timestamp: new Date().toISOString(),
				...evento,
			}),
		});

		return resposta.ok;
	} catch {
		// Silêncio de propósito: ver a garantia 1 acima. Um evento de funil
		// perdido é um buraco no relatório; um webhook derrubado é um cliente
		// que pagou e não recebeu acesso.
		return false;
	} finally {
		clearTimeout(relogio);
	}
}

module.exports = { eventoAssinaturaPaga, enviarEvento };
