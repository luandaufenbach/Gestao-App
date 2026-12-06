/**
 * Analytics de funil (ROADMAP 0.5).
 *
 * A pergunta que isto responde é uma só: de 100 pessoas que chegam, quantas
 * criam conta e quantas lançam a primeira transação. Sem ela não dá para saber
 * se a verba de anúncio virou usuário ou virou nada.
 *
 * Sem `VITE_POSTHOG_KEY` tudo aqui é inerte: nenhuma chamada de rede, nenhum
 * identificador guardado, e o próprio `posthog-js` nunca é baixado. É o padrão
 * em desenvolvimento, e é o que impede o tráfego de teste de sujar o funil.
 *
 * O import é dinâmico de propósito: a biblioteca custa cerca de 124 kB
 * comprimidos, quase o triplo do resto do pacote principal. Carregada assim,
 * ela vira um pedaço à parte, buscado depois da tela aparecer e só por quem
 * tem a chave configurada.
 */

const key = import.meta.env.VITE_POSTHOG_KEY ?? "";
const host = import.meta.env.VITE_POSTHOG_HOST || "https://us.i.posthog.com";

/** A instância, depois que o carregamento terminar. Nulo enquanto não houver. */
let client = null;

/**
 * Fila do que acontece ANTES de o posthog-js terminar de carregar.
 *
 * ── O defeito que isto conserta ───────────────────────────────────────────
 *
 * `main.js` chama `initAnalytics()` sem esperar, e monta o app em seguida. Mas
 * `initAnalytics` tem um `await import("posthog-js")` no meio: enquanto esse
 * pedaço de 124 kB não chega, `client` é nulo. O router, que monta junto,
 * dispara o `afterEach` muito antes disso — e `client?.capture(...)` com
 * `client` nulo não faz nada e não reclama.
 *
 * O resultado era o PIOR possível para a pergunta do 0.5: o primeiro
 * `$pageview` de toda visita se perdia. Ele é o denominador do funil ("de 100
 * que chegam..."), e some justamente na landing page, que é a primeira rota e
 * o destino dos anúncios. O painel mostraria taxas de conversão infladas, sem
 * nada indicando que a conta estava errada.
 *
 * Esperar o carregamento antes de montar resolveria e custaria caro: seriam
 * 124 kB na frente da primeira pintura, que é exatamente o que o import
 * dinâmico existe para evitar. Então a fila.
 *
 * O teto existe para o caso de `initAnalytics` nunca resolver (rede caída,
 * bloqueador de anúncio derrubando o import). Sem ele, cada troca de tela
 * empilharia uma função que nunca é chamada.
 */
const pendentes = [];
const LIMITE_PENDENTES = 20;

/** Sem chave não há o que enfileirar: o analytics está desligado, e pronto. */
let desligado = false;

function naInstancia(acao) {
	if (client) {
		acao(client);
		return;
	}

	if (desligado || pendentes.length >= LIMITE_PENDENTES) return;
	pendentes.push(acao);
}

/**
 * Tira a query string de qualquer URL antes de ela sair do navegador.
 *
 * MOTIVO, e não é teórico: `/reset-password?token=...` e
 * `/verify-email?token=...` carregam o token na própria URL. O `$pageview`
 * padrão do PostHog manda `window.location.href` inteiro, o que entregaria a
 * um terceiro um token válido para trocar a senha da conta. O mesmo vale para
 * o `$referrer`, que é a URL anterior.
 */
function stripQuery(url) {
	if (typeof url !== "string") return url;
	const corte = url.search(/[?#]/);
	return corte === -1 ? url : url.slice(0, corte);
}

function sanitize(properties) {
	for (const campo of [
		"$current_url",
		"$referrer",
		"$initial_current_url",
		"$initial_referrer",
	]) {
		if (properties[campo]) properties[campo] = stripQuery(properties[campo]);
	}
	return properties;
}

/**
 * Liga o analytics. Devolve `false` na hora quando não há chave configurada.
 *
 * As opções não são o padrão do PostHog, e cada desvio tem motivo:
 *
 * - `autocapture: false` — o padrão registra o texto e os atributos de tudo
 *   que o usuário clica. Num app de finanças isso capturaria descrição e valor
 *   de lançamento. É o ajuste mais importante deste arquivo.
 * - `disable_session_recording` — gravar a tela de quem mexe no próprio
 *   dinheiro é desproporcional para responder uma pergunta de funil.
 * - `capture_pageview: false` — quem avisa a troca de tela é o router, com a
 *   URL já sem query (ver `trackPage`).
 * - `persistence: "localStorage"` — sem cookie, então sem banner de cookie.
 * - `person_profiles: "identified_only"` — visitante anônimo não vira perfil;
 *   só quem cria conta.
 */
export async function initAnalytics() {
	if (!key) {
		desligado = true;
		return false;
	}

	const { default: posthog } = await import("posthog-js");

	posthog.init(key, {
		api_host: host,
		autocapture: false,
		disable_session_recording: true,
		capture_pageview: false,
		capture_pageleave: false,
		persistence: "localStorage",
		person_profiles: "identified_only",
		sanitize_properties: sanitize,

		/*
		 * ── O que o painel do PostHog PODE ligar sozinho ──────────────────
		 *
		 * Estas cinco chaves são diferentes das de cima: ausentes aqui, elas
		 * não assumem um padrão fixo, elas consultam a configuração REMOTA do
		 * projeto. Verificado no SDK (1.447.3), para o heatmap:
		 *
		 *   isUndefined(capture_heatmaps) ? (… ? remoto : …) : capture_heatmaps !== false
		 *
		 * Isto é, uma chave de ligar/desligar na conta do PostHog bastaria
		 * para começar a coletar — sem deploy, sem revisão, sem ninguém aqui
		 * saber. E a política de privacidade promete, por escrito, que só saem
		 * o caminho da tela, o id da conta e sete marcos de uso. Promessa
		 * publicada não pode depender de um clique no painel de um terceiro.
		 *
		 * Por isso cada uma é fixada em código, e não só desmarcada lá:
		 *
		 * - `capture_heatmaps` — movimento do mouse, rolagem e posição de
		 *   clique. Nada disso está descrito na política.
		 * - `capture_performance` — web vitals e tempo de rede, que viram um
		 *   oitavo evento que a política não lista.
		 * - `capture_dead_clicks` — registra ONDE a pessoa clicou sem efeito,
		 *   junto com o elemento; mesmo problema do autocapture.
		 * - `disable_surveys` e `disable_web_experiments` — não coletam, mas
		 *   deixam o painel INJETAR interface e alterar o DOM remotamente.
		 *   Num app onde a pessoa mexe no próprio dinheiro, mudança de tela
		 *   vinda de fora do deploy não passa por revisão nenhuma.
		 */
		capture_heatmaps: false,
		capture_performance: false,
		capture_dead_clicks: false,
		disable_surveys: true,
		disable_web_experiments: true,
	});

	client = posthog;

	// Na ordem em que aconteceram: `identify` precisa valer para os eventos
	// que vieram depois dele, nunca para os que vieram antes.
	for (const acao of pendentes.splice(0)) acao(client);

	return true;
}

/** Troca de tela. Recebe o caminho da rota, nunca a URL com query. */
export function trackPage(path) {
	// A origem é lida AGORA, e não na hora do envio: enfileirada, a ação sairia
	// com a URL da tela em que a pessoa estiver quando a fila esvaziar.
	const url = window.location.origin + path;
	naInstancia((p) => p.capture("$pageview", { $current_url: url }));
}

/** Um passo do funil. As propriedades nunca carregam valor nem descrição. */
export function trackEvent(name, properties = {}) {
	naInstancia((p) => p.capture(name, properties));
}

/**
 * Liga os eventos a uma pessoa pelo id interno da conta.
 *
 * O id e nada mais: e-mail e nome ficam no nosso banco. Sem isto o funil não
 * fecha, porque cadastro e primeira transação acontecem em sessões diferentes.
 */
export function identifyUser(id) {
	if (!id) return;
	const alvo = String(id);
	naInstancia((p) => p.identify(alvo));
}

/** Encerra a identificação no logout, para a próxima conta não herdar a anterior. */
export function resetAnalytics() {
	naInstancia((p) => p.reset());
}
