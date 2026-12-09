import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import supertest from "supertest";

/**
 * O webhook de pagamento dispara o evento de conversão (`assinatura_paga`).
 *
 * ── Por que um servidor HTTP de verdade, e não um `fetch` dublado ─────
 *
 * O próprio `subscription.test.js` ensina o motivo, no comentário sobre o
 * `invoiceUrl`: "mock que inventa campo não testa integração, testa a si
 * mesmo". Um `fetch` dublado aqui provaria que chamamos uma função nossa —
 * não que um corpo válido sai pela rede, com o `api_key` no lugar certo.
 *
 * Então sobe um servidor HTTP local no lugar do PostHog e guarda o que
 * chegar. É a mesma escolha do Mongo em memória: real, em processo, sem rede
 * de terceiro.
 *
 * As variáveis precisam existir ANTES do primeiro require da aplicação —
 * `config/env.js` as lê no carregamento. Mesmo truque do paywallCortesia.test.js.
 */
const capturas = [];

const posthogFalso = createServer((req, res) => {
	let corpo = "";
	req.on("data", (pedaco) => (corpo += pedaco));
	req.on("end", () => {
		capturas.push({ url: req.url, body: JSON.parse(corpo || "{}") });
		res.writeHead(200, { "Content-Type": "application/json" });
		res.end('{"status":1}');
	});
});

await new Promise((pronto) => posthogFalso.listen(0, "127.0.0.1", pronto));

process.env.POSTHOG_KEY = "phc_chave_de_teste";
process.env.POSTHOG_HOST = `http://127.0.0.1:${posthogFalso.address().port}`;

const require = createRequire(import.meta.url);
const app = require("../src/app");
const mongoose = require("mongoose");

const User = mongoose.model("User");
const request = supertest;

const SUBSCRIPTION_ID = "sub_evento_001";
const TOKEN = process.env.ASAAS_WEBHOOK_TOKEN;

let userId;

const notificar = (body) =>
	request(app).post("/webhooks/asaas").set("asaas-access-token", TOKEN).send(body);

const cobranca = (id, event, paymentId) => ({
	id,
	event,
	payment: { id: paymentId, subscription: SUBSCRIPTION_ID, value: 179 },
});

/** O envio é awaited dentro do handler, então ao responder já chegou. */
beforeEach(async () => {
	capturas.length = 0;

	const email = `conv${Date.now()}${Math.random().toString(36).slice(2, 8)}@exemplo.com`;
	const { body } = await request(app)
		.post("/auth/register")
		.send({ name: "Conversão", email, password: "senha1234" })
		.expect(201);

	userId = body.user.id;

	await User.findByIdAndUpdate(userId, {
		$set: {
			"subscription.plan": "pro_anual",
			"subscription.status": "past_due",
			"subscription.subscriptionId": SUBSCRIPTION_ID,
		},
	});
});

afterAll(() => {
	posthogFalso.close();
});

describe("evento de conversão no webhook", () => {
	it("sai um evento quando a cobrança é paga, com a chave e a pessoa certas", async () => {
		await notificar(cobranca("evt_1", "PAYMENT_RECEIVED", "pay_1")).expect(200);

		expect(capturas).toHaveLength(1);
		expect(capturas[0].url).toBe("/capture/");
		expect(capturas[0].body.api_key).toBe("phc_chave_de_teste");
		expect(capturas[0].body.event).toBe("assinatura_paga");
		// O mesmo id que o front usa no `identifyUser`: sem isto o evento do
		// servidor viraria uma segunda pessoa e o funil não fecharia.
		expect(capturas[0].body.distinct_id).toBe(userId);
		expect(capturas[0].body.properties.primeira).toBe(true);
		expect(capturas[0].body.properties.plano).toBe("pro_anual");
	});

	it("UM evento por cobrança, mesmo com CONFIRMED e RECEIVED da mesma", async () => {
		// O Asaas manda os dois para a mesma cobrança. Contar os dois dobraria
		// a conversão no relatório e faria a campanha parecer o dobro do que é.
		await notificar(cobranca("evt_a", "PAYMENT_CONFIRMED", "pay_2")).expect(200);
		await notificar(cobranca("evt_b", "PAYMENT_RECEIVED", "pay_2")).expect(200);

		expect(capturas).toHaveLength(1);
	});

	it("a renovação sai como `primeira: false`", async () => {
		await notificar(cobranca("evt_c", "PAYMENT_RECEIVED", "pay_3")).expect(200);
		await notificar(cobranca("evt_d", "PAYMENT_RECEIVED", "pay_4")).expect(200);

		expect(capturas).toHaveLength(2);
		expect(capturas[0].body.properties.primeira).toBe(true);
		expect(capturas[1].body.properties.primeira).toBe(false);
	});

	it("evento que não é pagamento não gera conversão", async () => {
		await notificar(cobranca("evt_e", "PAYMENT_OVERDUE", "pay_5")).expect(200);

		expect(capturas).toHaveLength(0);
	});

	it("assinatura de ninguém não gera conversão", async () => {
		await notificar({
			id: "evt_f",
			event: "PAYMENT_RECEIVED",
			payment: { id: "pay_6", subscription: "sub_que_nao_existe", value: 179 },
		}).expect(200);

		expect(capturas).toHaveLength(0);
	});

	it("o acesso é liberado mesmo assim — analytics não é o caminho crítico", async () => {
		await notificar(cobranca("evt_g", "PAYMENT_RECEIVED", "pay_7")).expect(200);

		const dono = await User.findById(userId).lean();
		expect(dono.subscription.status).toBe("active");
		expect(new Date(dono.subscription.validUntil).getTime()).toBeGreaterThan(Date.now());
	});
});
