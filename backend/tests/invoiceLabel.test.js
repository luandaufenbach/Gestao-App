import { describe, it, expect, beforeEach } from "vitest";
import { app, request, createUser, firstCategoryId, createCreditCard } from "./helpers.js";

/**
 * Em qual fatura a compra caiu, dito na própria listagem.
 *
 * MOTIVO: a fatura é nomeada pelo mês do VENCIMENTO. Uma compra de novembro
 * aparecer na "fatura de dezembro" está CERTO — mas, sem a tela dizer isso, o
 * usuário não distingue a regra funcionando de um lançamento no lugar errado.
 */

let user;
let categoryId;

beforeEach(async () => {
	user = await createUser();
	categoryId = await firstCategoryId(user.token);
});

/** Dia 15 de um mês deslocado a partir de hoje, sempre em UTC. */
function dia15(mesesAFrente = 0) {
	const hoje = new Date();

	return new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth() + mesesAFrente, 15));
}

const iso = (data) => data.toISOString().slice(0, 10);

const MESES = [
	"janeiro",
	"fevereiro",
	"março",
	"abril",
	"maio",
	"junho",
	"julho",
	"agosto",
	"setembro",
	"outubro",
	"novembro",
	"dezembro",
];

/** Como o rótulo do mês SEGUINTE ao da data deve sair. */
function rotuloDoMesSeguinte(data) {
	const seguinte = new Date(Date.UTC(data.getUTCFullYear(), data.getUTCMonth() + 1, 1));

	return `${MESES[seguinte.getUTCMonth()]} de ${seguinte.getUTCFullYear()}`;
}

const listar = () => user.auth(request(app).get("/transactions")).expect(200);

describe("fatura informada na listagem de transações", () => {
	it("compra no crédito diz a fatura pelo mês do VENCIMENTO", async () => {
		// Fecha dia 1: tudo o que se compra no mês vence no mês seguinte.
		const card = await createCreditCard(user.token, { closingDay: 1, dueDay: 5 });
		const compra = dia15();

		await user
			.auth(request(app).post("/transactions"))
			.send({
				type: "credit",
				description: "Compra no crédito",
				totalValueInCents: 10000,
				date: iso(compra),
				category: categoryId,
				bankCard: card._id,
			})
			.expect(201);

		const { body } = await listar();
		const lancamento = body.find((t) => t.description === "Compra no crédito");

		expect(lancamento.invoiceLabel).toBe(rotuloDoMesSeguinte(compra));
	});

	it("parcela usa o ciclo GRAVADO, não o derivado da data dela", async () => {
		const card = await createCreditCard(user.token, { closingDay: 1, dueDay: 5 });

		await user
			.auth(request(app).post("/transactions"))
			.send({
				type: "credit",
				description: "Parcelada",
				totalValueInCents: 30000,
				date: iso(dia15()),
				category: categoryId,
				bankCard: card._id,
				installments: 3,
			})
			.expect(201);

		const { body } = await listar();
		const parcelas = body
			.filter((t) => t.description === "Parcelada")
			.sort((a, b) => a.installment.current - b.installment.current);

		expect(parcelas).toHaveLength(3);

		// Três parcelas, três faturas DIFERENTES e consecutivas — o defeito que
		// o ciclo gravado existe para impedir era duas caírem na mesma.
		const ciclos = parcelas.map((p) => p.invoiceCycle);
		expect(new Set(ciclos).size).toBe(3);
		expect(parcelas.every((p) => p.invoiceLabel)).toBe(true);
	});

	it("débito não fala de fatura, porque não tem", async () => {
		await user
			.auth(request(app).post("/transactions"))
			.send({
				type: "debit",
				description: "No débito",
				totalValueInCents: 5000,
				date: iso(dia15()),
				category: categoryId,
			})
			.expect(201);

		const { body } = await listar();
		const lancamento = body.find((t) => t.description === "No débito");

		expect(lancamento.invoiceLabel).toBeUndefined();
	});
});
