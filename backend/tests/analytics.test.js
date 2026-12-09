import { describe, it, expect } from "vitest";
import { createRequire } from "node:module";

/**
 * Evento de conversão do servidor (`services/analytics.js`).
 *
 * O envio é testado só no estado DESLIGADO, que é o dos testes: sem
 * `POSTHOG_KEY` nenhuma conexão é aberta. Ligar para valer aqui faria a suíte
 * depender de rede e mandaria evento de teste para o funil de produção.
 *
 * Por isso a montagem do evento é função pura e separada do envio: dá para
 * conferir o conteúdo inteiro sem rede e sem mock (CLAUDE.md).
 */
const require = createRequire(import.meta.url);
const { eventoAssinaturaPaga, enviarEvento } = require("../src/services/analytics");
const { PLANS } = require("../src/config/plans");

const UM_ID = "65a1f2c3d4e5f60718293a4b";

describe("evento de assinatura paga", () => {
	it("usa o id do usuário como distinct_id, que é o que o front identifica", () => {
		const evento = eventoAssinaturaPaga({ userId: UM_ID, planId: "pro_anual", primeira: true });

		expect(evento.event).toBe("assinatura_paga");
		expect(evento.distinct_id).toBe(UM_ID);
	});

	it("aceita ObjectId e devolve string, senão o PostHog não casa as pessoas", () => {
		const mongoose = require("mongoose");
		const objectId = new mongoose.Types.ObjectId(UM_ID);

		const evento = eventoAssinaturaPaga({ userId: objectId, planId: "pro_mensal" });

		expect(evento.distinct_id).toBe(UM_ID);
		expect(typeof evento.distinct_id).toBe("string");
	});

	it("leva o preço do catálogo em centavos, não o que viesse do provedor", () => {
		const evento = eventoAssinaturaPaga({ userId: UM_ID, planId: "pro_anual" });

		expect(evento.properties.valor_em_centavos).toBe(PLANS.pro_anual.priceInCents);
		expect(Number.isInteger(evento.properties.valor_em_centavos)).toBe(true);
		expect(evento.properties.plano).toBe("pro_anual");
		expect(evento.properties.ciclo).toBe(PLANS.pro_anual.cycle);
	});

	it("converte para reais só no campo que o PostHog exige", () => {
		const mensal = eventoAssinaturaPaga({ userId: UM_ID, planId: "pro_mensal" });
		const anual = eventoAssinaturaPaga({ userId: UM_ID, planId: "pro_anual" });

		expect(mensal.properties.$revenue).toBe(24.9);
		expect(anual.properties.$revenue).toBe(179);
		expect(mensal.properties.moeda).toBe("BRL");
	});

	it("separa primeira compra de renovação", () => {
		const primeira = eventoAssinaturaPaga({
			userId: UM_ID,
			planId: "pro_anual",
			primeira: true,
		});
		const renovacao = eventoAssinaturaPaga({
			userId: UM_ID,
			planId: "pro_anual",
			primeira: false,
		});

		expect(primeira.properties.primeira).toBe(true);
		expect(renovacao.properties.primeira).toBe(false);
	});

	it("trata `primeira` ausente como renovação, nunca como conversão nova", () => {
		const evento = eventoAssinaturaPaga({ userId: UM_ID, planId: "pro_anual" });

		// Errar para "renovação" subestima a campanha; errar para "primeira"
		// inflaria a conversão e faria o anúncio parecer melhor do que é.
		expect(evento.properties.primeira).toBe(false);
	});

	it("marca a origem, para separar o que o servidor viu do que o navegador viu", () => {
		const evento = eventoAssinaturaPaga({ userId: UM_ID, planId: "pro_anual" });

		expect(evento.properties.origem).toBe("webhook_asaas");
	});

	it("não lança com plano desconhecido — um documento antigo não derruba o webhook", () => {
		const evento = eventoAssinaturaPaga({ userId: UM_ID, planId: "pro" });

		expect(evento.event).toBe("assinatura_paga");
		expect(evento.properties.valor_em_centavos).toBeNull();
		expect(evento.properties.$revenue).toBeNull();
		expect(evento.properties.ciclo).toBeNull();
	});
});

describe("envio do evento", () => {
	it("sem POSTHOG_KEY não envia nada e devolve false", async () => {
		const enviado = await enviarEvento(
			eventoAssinaturaPaga({ userId: UM_ID, planId: "pro_anual", primeira: true })
		);

		expect(enviado).toBe(false);
	});

	it("não lança nem com evento inválido: analytics não pode derrubar o webhook", async () => {
		await expect(enviarEvento(undefined)).resolves.toBe(false);
		await expect(enviarEvento({ event: null })).resolves.toBe(false);
	});
});
