import { describe, it, expect, beforeEach, vi } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import { createRequire } from "node:module";

/**
 * Painel do dono (/admin).
 *
 * `ADMIN_EMAILS` precisa existir ANTES do primeiro require da aplicação —
 * `config/env.js` lê o ambiente no carregamento. Mesmo truque do
 * tests/paywall.test.js.
 *
 * A data de início do paywall é relativa a hoje, nunca fixa: data fixa
 * envelhece e o teste passa a falhar sozinho com o tempo.
 */
const DIAS = 24 * 60 * 60 * 1000;
const INICIO_DO_PAYWALL = new Date(Date.now() - 10 * DIAS);

const EMAIL_DO_DONO = "dono@exemplo.com";

process.env.ADMIN_EMAILS = `  ${EMAIL_DO_DONO.toUpperCase()}  `;
process.env.PAYWALL_STARTS_AT = INICIO_DO_PAYWALL.toISOString();

const require = createRequire(import.meta.url);
const app = require("../src/app");
const User = require("../src/models/User");

const criarConta = async (email) => {
	const { body } = await request(app)
		.post("/auth/register")
		.send({ name: "Teste", email, password: "senha1234" })
		.expect(201);

	return { token: body.token, id: body.user.id };
};

const overview = (token) =>
	request(app).get("/admin/overview").set("Authorization", `Bearer ${token}`);

let dono;

beforeEach(async () => {
	dono = await criarConta(EMAIL_DO_DONO);
});

describe("quem entra", () => {
	it("recusa sem token, como qualquer rota autenticada", async () => {
		await request(app).get("/admin/overview").expect(401);
	});

	it("responde 404 para conta que não está em ADMIN_EMAILS", async () => {
		const outra = await criarConta("qualquer@exemplo.com");

		/**
		 * 404 e não 403: um 403 confirmaria que a rota existe e que guarda algo
		 * que vale a pena. Ver o motivo em middlewares/requireAdmin.js.
		 */
		await overview(outra.token).expect(404);
	});

	it("deixa o dono entrar, comparando o e-mail sem ligar para caixa nem espaço", async () => {
		// ADMIN_EMAILS foi definido em MAIÚSCULAS e com espaços em volta de
		// propósito: é o formato que sai de um campo digitado no painel do Render.
		await overview(dono.token).expect(200);
	});
});

describe("o que o painel conta", () => {
	/** Põe a conta num plano pago válido, sem passar pelo Asaas. */
	const assinar = (id, plan, status = "active", dias = 30) =>
		User.findByIdAndUpdate(id, {
			$set: {
				"subscription.plan": plan,
				"subscription.status": status,
				"subscription.validUntil": new Date(Date.now() + dias * DIAS),
			},
		});

	it("conta assinantes e soma a receita anualizada em centavos inteiros", async () => {
		const anual = await criarConta("anual@exemplo.com");
		const mensal = await criarConta("mensal@exemplo.com");

		await assinar(anual.id, "pro_anual");
		await assinar(mensal.id, "pro_mensal");

		const { body } = await overview(dono.token).expect(200);

		expect(body.contas.total).toBe(3);
		expect(body.assinaturas.comAcessoPago).toBe(2);

		// 17900 (uma cobrança por ano) + 2490 x 12 = 47780. Inteiro, sem dízima.
		expect(body.assinaturas.receitaAnualizadaInCents).toBe(17_900 + 2490 * 12);
		expect(Number.isInteger(body.assinaturas.receitaAnualizadaInCents)).toBe(true);

		expect(body.assinaturas.porPlano).toMatchObject({ pro_anual: 1, pro_mensal: 1, free: 1 });
	});

	it("deixa trialing, past_due e canceled FORA da receita, mesmo com acesso válido", async () => {
		const teste = await criarConta("trial@exemplo.com");
		const atrasado = await criarConta("atrasado@exemplo.com");
		const cancelado = await criarConta("cancelado@exemplo.com");

		await assinar(teste.id, "pro_anual", "trialing");
		await assinar(atrasado.id, "pro_anual", "past_due");
		await assinar(cancelado.id, "pro_anual", "canceled");

		const { body } = await overview(dono.token).expect(200);

		// Os três têm acesso — `hasPaidAccess` honra o período já combinado.
		expect(body.assinaturas.comAcessoPago).toBe(3);

		// E nenhum dos três é dinheiro previsto para o próximo ciclo.
		expect(body.assinaturas.receitaAnualizadaInCents).toBe(0);
	});

	it("separa cortesia de assinatura paga", async () => {
		const antigo = await criarConta("antigo@exemplo.com");

		/**
		 * Nasceu antes do paywall: ganha cortesia, mas NÃO assinou nada.
		 *
		 * Pelo driver cru, e não pelo Mongoose: com `timestamps: true` o
		 * `createdAt` é imutável e um update do model o descarta EM SILÊNCIO —
		 * o teste passaria medindo outra coisa. Mesma nota em
		 * tests/paywallCortesia.test.js.
		 */
		await User.collection.updateOne(
			{ _id: new mongoose.Types.ObjectId(String(antigo.id)) },
			{ $set: { createdAt: new Date(INICIO_DO_PAYWALL.getTime() - 5 * DIAS) } }
		);

		const { body } = await overview(dono.token).expect(200);

		expect(body.assinaturas.emCortesia).toBe(1);
		expect(body.assinaturas.comAcessoPago).toBe(0);
		expect(body.assinaturas.receitaAnualizadaInCents).toBe(0);
	});

	it("avisa de quem vence nos próximos 7 dias, e não de quem vence depois", async () => {
		const perto = await criarConta("perto@exemplo.com");
		const longe = await criarConta("longe@exemplo.com");

		await assinar(perto.id, "pro_mensal", "active", 3);
		await assinar(longe.id, "pro_mensal", "active", 40);

		const { body } = await overview(dono.token).expect(200);

		expect(body.vencendoEm7Dias).toHaveLength(1);
		expect(body.vencendoEm7Dias[0].email).toBe("perto@exemplo.com");
	});

	it("conta conta ativa por PESSOA, não por lançamento", async () => {
		const ativo = await criarConta("ativo@exemplo.com");

		const { body: categorias } = await request(app)
			.get("/categories")
			.set("Authorization", `Bearer ${ativo.token}`)
			.expect(200);

		// Três lançamentos da mesma pessoa continuam sendo UMA conta ativa.
		for (const descricao of ["Pão", "Café", "Ônibus"]) {
			await request(app)
				.post("/transactions")
				.set("Authorization", `Bearer ${ativo.token}`)
				.send({
					type: "debit",
					description: descricao,
					totalValueInCents: 1000,
					date: new Date().toISOString().slice(0, 10),
					category: categorias[0]._id,
				})
				.expect(201);
		}

		const { body } = await overview(dono.token).expect(200);

		expect(body.contas.ativasEm30Dias).toBe(1);
		expect(body.contas.total).toBe(2);
	});
});

describe("o que o painel NÃO devolve", () => {
	it("não traz hash de senha nem as chaves do Asaas", async () => {
		const assinante = await criarConta("assinante@exemplo.com");

		await User.findByIdAndUpdate(assinante.id, {
			$set: {
				"subscription.plan": "pro_anual",
				"subscription.status": "active",
				"subscription.validUntil": new Date(Date.now() + 30 * DIAS),
				"subscription.customerId": "cus_000SEGREDO",
				"subscription.subscriptionId": "sub_000SEGREDO",
			},
		});

		const { body } = await overview(dono.token).expect(200);

		expect(body.assinantes).toHaveLength(1);

		/**
		 * Varredura no corpo inteiro, e não campo a campo: o risco aqui não é o
		 * campo que já existe, é o que alguém acrescentar ao `select` amanhã.
		 */
		const serializado = JSON.stringify(body);

		expect(serializado).not.toContain("SEGREDO");
		expect(serializado).not.toContain("passwordHash");
		expect(serializado).not.toContain("$2b$");
	});
});

/**
 * Este arquivo NÃO define `POSTHOG_READ_KEY`, e é justamente por isso que ele
 * é o lugar deste teste: aqui a medição nasce desligada, como numa instalação
 * que nunca configurou nada. O caminho configurado está em
 * tests/adminAnalytics.test.js, que não caberia no mesmo módulo porque
 * `config/env.js` lê o ambiente uma vez só.
 */
describe("medição sem chave do PostHog", () => {
	it("diz que não está configurada, em vez de falhar", async () => {
		const { body } = await request(app)
			.get("/admin/analytics")
			.set("Authorization", `Bearer ${dono.token}`)
			.expect(200);

		expect(body.configurado).toBe(false);
		expect(body.erro).toBeUndefined();
	});

	it("não tenta a rede sem chave", async () => {
		const espiao = vi.spyOn(globalThis, "fetch");

		await request(app)
			.get("/admin/analytics")
			.set("Authorization", `Bearer ${dono.token}`)
			.expect(200);

		expect(espiao).not.toHaveBeenCalled();
		espiao.mockRestore();
	});
});
