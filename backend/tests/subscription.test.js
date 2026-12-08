import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { app, request, createUser } from "./helpers.js";
import mongoose from "mongoose";
import { PLANS } from "../src/config/plans.js";

/**
 * Assinatura por Pix (ROADMAP 2.2).
 *
 * O banco é real, como no resto da suíte. O que é dublado é só o `fetch`: o
 * Asaas é serviço de terceiro, e teste que depende da rede de outra empresa
 * falha por motivo que não é o nosso.
 *
 * A regra que estes testes protegem: **criar assinatura não dá acesso**. Pix
 * não é cartão — a cobrança nasce em aberto e o dinheiro pode nunca chegar.
 * Quem libera é o webhook de pagamento.
 */

let user;

/**
 * Os models vêm do registro do Mongoose, não de um import do arquivo.
 * Importar src/models/User.js aqui criaria uma segunda instância do módulo
 * ao lado da que o app já carregou por CommonJS, e o schema seria compilado
 * duas vezes (OverwriteModelError).
 */
const User = mongoose.model("User");
const WebhookEvent = mongoose.model("WebhookEvent");

/** Respostas do Asaas, no formato que a documentação descreve. */
const CUSTOMER = { id: "cus_000001", name: "Teste" };
const SUBSCRIPTION = { id: "sub_000001", status: "ACTIVE" };

/**
 * A cobrança que a assinatura gera, e onde o Pix de fato aparece.
 *
 * O `invoiceUrl` mora AQUI, não no objeto da assinatura. Conferido contra a API
 * de sandbox em 06/12/2026: nem `POST /subscriptions` nem
 * `GET /subscriptions/{id}` trazem esse campo.
 *
 * O mock antigo o devolvia junto da assinatura, e é por isso que esta suíte
 * passava enquanto a tela de planos fechava o formulário sem mostrar link
 * nenhum. Mock que inventa campo não testa integração: testa a si mesmo.
 */
const PAYMENT = {
	id: "pay_000001",
	dueDate: "2027-01-06",
	invoiceUrl: "https://sandbox.asaas.com/i/abc123",
	status: "PENDING",
};

function mockAsaas() {
	return vi.spyOn(globalThis, "fetch").mockImplementation(async (url, options) => {
		const path = String(url);
		const ok = (data) => new Response(JSON.stringify(data), { status: 200 });

		if (path.endsWith("/customers") && options?.method === "POST") return ok(CUSTOMER);
		if (path.endsWith("/subscriptions") && options?.method === "POST") return ok(SUBSCRIPTION);
		if (path.includes("/payments")) return ok({ totalCount: 1, data: [PAYMENT] });
		if (path.includes("/subscriptions/") && options?.method === "DELETE") {
			return ok({ deleted: true, id: "sub_000001" });
		}

		throw new Error(`fetch não esperado no teste: ${options?.method} ${path}`);
	});
}

beforeEach(async () => {
	user = await createUser();
});

afterEach(() => {
	vi.restoreAllMocks();
});

const assinar = (body = { cpfCnpj: "12345678909" }) =>
	user.auth(request(app).post("/subscriptions")).send(body);

const minhaAssinatura = () => user.auth(request(app).get("/subscriptions/me")).expect(200);

const WEBHOOK_TOKEN = process.env.ASAAS_WEBHOOK_TOKEN;

const notificar = (body, token = WEBHOOK_TOKEN) =>
	request(app).post("/webhooks/asaas").set("asaas-access-token", token).send(body);

/**
 * Evento de cobrança, com os DOIS ids que importam: o do evento, que
 * desduplica a reentrega, e o da cobrança, que desduplica a concessão de dias.
 */
const cobranca = (id, event, paymentId) => ({
	id,
	event,
	payment: { id: paymentId, subscription: "sub_000001", value: 14.9 },
});

const pagamentoRecebido = (id = "evt_001") => cobranca(id, "PAYMENT_RECEIVED", "pay_001");

/** Dias de acesso que a validade representa, contados de agora. */
const diasConcedidos = (validUntil) =>
	Math.round((new Date(validUntil) - Date.now()) / (24 * 60 * 60 * 1000));

describe("criar assinatura", () => {
	it("guarda os ids do provedor e devolve a cobrança", async () => {
		const fetchMock = mockAsaas();

		const resposta = await assinar().expect(201);

		expect(resposta.body.subscriptionId).toBe("sub_000001");
		expect(resposta.body.invoiceUrl).toBe(PAYMENT.invoiceUrl);

		const gravado = await User.findById(user.user.id ?? user.user._id);
		expect(gravado.subscription.customerId).toBe("cus_000001");
		expect(gravado.subscription.subscriptionId).toBe("sub_000001");
		// Cliente, assinatura e a busca da cobrança: três idas ao provedor.
		expect(fetchMock).toHaveBeenCalledTimes(3);
	});

	/**
	 * A busca do link é a última etapa e a menos importante: quando ela acontece,
	 * a assinatura JÁ existe no provedor. Derrubar a requisição aqui perderia o
	 * `subscriptionId` gravado — a única alça que liga o webhook ao usuário —, e o
	 * pagamento chegaria depois sem ninguém a quem creditar.
	 */
	it("falha ao buscar a cobrança não perde o vínculo com o provedor", async () => {
		vi.spyOn(globalThis, "fetch").mockImplementation(async (url, options) => {
			const path = String(url);

			if (path.endsWith("/customers")) {
				return new Response(JSON.stringify(CUSTOMER), { status: 200 });
			}
			if (path.endsWith("/subscriptions") && options?.method === "POST") {
				return new Response(JSON.stringify(SUBSCRIPTION), { status: 200 });
			}
			if (path.includes("/payments")) return new Response("{}", { status: 500 });

			throw new Error(`fetch não esperado no teste: ${options?.method} ${path}`);
		});

		const resposta = await assinar().expect(201);

		expect(resposta.body.invoiceUrl).toBeNull();
		expect(resposta.body.subscriptionId).toBe("sub_000001");

		const gravado = await User.findById(user.user.id ?? user.user._id);
		expect(gravado.subscription.subscriptionId).toBe("sub_000001");
	});

	it("NÃO libera acesso pago antes do pagamento", async () => {
		mockAsaas();
		await assinar().expect(201);

		const estado = await minhaAssinatura();

		expect(estado.body.hasPaidAccess).toBe(false);
		expect(estado.body.validUntil).toBeNull();
		expect(estado.body.status).toBe("past_due");
	});

	/** O que o provedor recebeu na chamada de criar assinatura. */
	const corpoEnviado = (fetchMock) =>
		JSON.parse(
			fetchMock.mock.calls.find(([url]) => String(url).endsWith("/subscriptions"))[1].body
		);

	it("envia o valor em reais, não em centavos", async () => {
		const fetchMock = mockAsaas();
		await assinar({ cpfCnpj: "12345678909", planId: "pro_mensal" }).expect(201);

		const enviado = corpoEnviado(fetchMock);

		expect(enviado.value).toBe(24.9);
		expect(enviado.billingType).toBe("PIX");
		expect(enviado.cycle).toBe("MONTHLY");
		expect(enviado.nextDueDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
	});

	/**
	 * Numa conta de pessoa física o Asaas não permite nome fantasia nem logo, e
	 * o nome do beneficiário que o banco do pagador mostra vem do DICT do Banco
	 * Central. A descrição é o único lugar da cobrança onde a marca cabe — se
	 * ela sumir daqui, o cliente vê um Pix de um desconhecido.
	 */
	it("a descrição leva o nome do app, o ciclo e o que o plano entrega", async () => {
		const fetchMock = mockAsaas();
		await assinar({ cpfCnpj: "12345678909", planId: "pro_mensal" }).expect(201);

		const { description } = corpoEnviado(fetchMock);

		expect(description).toMatch(/^Gestão App Pro /);
		expect(description).toContain("Mensal");
		expect(description).toContain(PLANS.pro_mensal.description);
	});

	it("sem plano informado, assina o anual — o padrão do catálogo", async () => {
		const fetchMock = mockAsaas();
		await assinar().expect(201);

		const enviado = corpoEnviado(fetchMock);

		expect(enviado.value).toBe(179);
		expect(enviado.cycle).toBe("YEARLY");
	});

	it("recusa plano que não existe no catálogo", async () => {
		mockAsaas();

		await assinar({ cpfCnpj: "12345678909", planId: "pro_vitalicio" }).expect(400);
	});

	/**
	 * O webhook avisa que entrou dinheiro, não por quantos dias. Sem ler o
	 * ciclo contratado, um pagamento anual concederia 31 dias e o cliente
	 * voltaria a pagar onze meses antes da hora.
	 */
	it("pagamento do anual concede o ano, não o mês", async () => {
		mockAsaas();
		await assinar({ cpfCnpj: "12345678909", planId: "pro_anual" }).expect(201);

		await notificar({
			id: "evt_anual_1",
			event: "PAYMENT_RECEIVED",
			payment: { subscription: "sub_000001" },
		}).expect(200);

		const estado = await minhaAssinatura();

		expect(estado.body.hasPaidAccess).toBe(true);
		expect(diasConcedidos(estado.body.validUntil)).toBeGreaterThan(300);
	});

	it("pagamento do mensal concede o mês", async () => {
		mockAsaas();
		await assinar({ cpfCnpj: "12345678909", planId: "pro_mensal" }).expect(201);

		await notificar({
			id: "evt_mensal_1",
			event: "PAYMENT_RECEIVED",
			payment: { subscription: "sub_000001" },
		}).expect(200);

		const dias = diasConcedidos((await minhaAssinatura()).body.validUntil);

		expect(dias).toBeGreaterThan(29);
		expect(dias).toBeLessThan(35);
	});

	it("o catálogo devolve os dois ciclos", async () => {
		const estado = await minhaAssinatura();
		const ids = estado.body.catalog.map((plano) => plano.id);

		expect(ids).toContain("pro_mensal");
		expect(ids).toContain("pro_anual");
		expect(estado.body.defaultPlanId).toBe("pro_anual");
	});

	it("aceita CPF com máscara e recusa documento de tamanho inválido", async () => {
		mockAsaas();

		await assinar({ cpfCnpj: "123.456.789-09" }).expect(201);
		await assinar({ cpfCnpj: "123" }).expect(400);
	});

	it("não guarda o CPF na nossa base", async () => {
		mockAsaas();
		await assinar().expect(201);

		const gravado = await User.findById(user.user.id ?? user.user._id).lean();
		expect(JSON.stringify(gravado)).not.toContain("12345678909");
	});
});

/**
 * O Pix pendente sobrevive ao F5 (ROADMAP 2.2).
 *
 * A resposta do `POST /subscriptions` existe por uma renderização só. Enquanto
 * o link morava apenas nela, quem fechava a aba depois de gerar a cobrança
 * voltava para uma tela que dizia "criada e ainda não paga" e não oferecia como
 * pagar — com o botão já trocado para "Cancelar assinatura". A cobrança estava
 * de pé no provedor e era inalcançável.
 */
describe("cobrança em aberto no estado da assinatura", () => {
	/** Duas cobranças em aberto, na ordem em que o Asaas realmente devolve. */
	const CICLO_ATUAL = {
		id: "pay_atual",
		dueDate: "2027-01-06",
		invoiceUrl: "https://sandbox.asaas.com/i/atual",
		status: "PENDING",
	};
	const CICLO_SEGUINTE = {
		id: "pay_seguinte",
		dueDate: "2027-02-06",
		invoiceUrl: "https://sandbox.asaas.com/i/seguinte",
		status: "PENDING",
	};

	it("devolve o link de quem tem cobrança em aberto, sem assinar de novo", async () => {
		mockAsaas();
		await assinar().expect(201);

		const estado = await minhaAssinatura();

		expect(estado.body.status).toBe("past_due");
		expect(estado.body.invoiceUrl).toBe(PAYMENT.invoiceUrl);
	});

	/**
	 * O Asaas ordena por vencimento DECRESCENTE — conferido contra o sandbox em
	 * 07/12/2026. Pegar `data[0]` entregaria o Pix do mês seguinte a quem quer
	 * quitar o atual, e a dívida que trava o acesso continuaria aberta.
	 */
	it("escolhe a cobrança mais antiga, não a primeira da lista", async () => {
		mockAsaas();
		await assinar().expect(201);

		vi.restoreAllMocks();
		vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
			if (String(url).includes("/payments")) {
				return new Response(
					JSON.stringify({ totalCount: 2, data: [CICLO_SEGUINTE, CICLO_ATUAL] }),
					{ status: 200 }
				);
			}
			throw new Error(`fetch não esperado no teste: ${url}`);
		});

		const estado = await minhaAssinatura();

		expect(estado.body.invoiceUrl).toBe(CICLO_ATUAL.invoiceUrl);
	});

	it("quem nunca assinou não gera chamada ao provedor", async () => {
		const fetchMock = vi.spyOn(globalThis, "fetch");

		const estado = await minhaAssinatura();

		expect(estado.body.status).toBe("none");
		expect(estado.body.invoiceUrl).toBeNull();
		expect(fetchMock).not.toHaveBeenCalled();
	});

	/**
	 * Provedor fora do ar não pode derrubar a tela de planos: ela mostra o estado
	 * da assinatura, cancelamento e cortesia, e nada disso depende do link.
	 */
	it("falha do provedor devolve link nulo, não erro", async () => {
		mockAsaas();
		await assinar().expect(201);

		vi.restoreAllMocks();
		vi.spyOn(globalThis, "fetch").mockImplementation(
			async () => new Response("{}", { status: 500 })
		);

		const estado = await minhaAssinatura();

		expect(estado.body.invoiceUrl).toBeNull();
		expect(estado.body.status).toBe("past_due");
	});
});

describe("webhook", () => {
	beforeEach(async () => {
		mockAsaas();
		await assinar().expect(201);
	});

	it("pagamento recebido libera o acesso", async () => {
		await notificar(pagamentoRecebido()).expect(200);

		const estado = await minhaAssinatura();
		expect(estado.body.hasPaidAccess).toBe(true);
		expect(estado.body.status).toBe("active");
		expect(new Date(estado.body.validUntil).getTime()).toBeGreaterThan(Date.now());
	});

	it("o mesmo evento duas vezes não estende o acesso duas vezes", async () => {
		await notificar(pagamentoRecebido("evt_dup")).expect(200);
		const primeira = await minhaAssinatura();

		const repetida = await notificar(pagamentoRecebido("evt_dup")).expect(200);

		expect(repetida.body.duplicate).toBe(true);
		const segunda = await minhaAssinatura();
		expect(segunda.body.validUntil).toBe(primeira.body.validUntil);
	});

	/**
	 * `WebhookEvent` desduplica evento; esta regra desduplica COBRANÇA. O
	 * Asaas manda `PAYMENT_CONFIRMED` e depois `PAYMENT_RECEIVED` para a
	 * mesma cobrança, com ids de evento distintos — no cartão, separados por
	 * dias. Os dois liberam acesso, então sem a desduplicação por cobrança
	 * uma mensalidade concederia 62 dias.
	 */
	it("confirmado e recebido da mesma cobrança concedem um ciclo só", async () => {
		await notificar(cobranca("evt_conf", "PAYMENT_CONFIRMED", "pay_mesma")).expect(200);
		const confirmado = await minhaAssinatura();

		await notificar(cobranca("evt_receb", "PAYMENT_RECEIVED", "pay_mesma")).expect(200);
		const recebido = await minhaAssinatura();

		expect(recebido.body.validUntil).toBe(confirmado.body.validUntil);
		// O anual é o plano padrão de `assinar()`.
		expect(diasConcedidos(recebido.body.validUntil)).toBeGreaterThan(360);
		expect(diasConcedidos(recebido.body.validUntil)).toBeLessThan(370);
	});

	it("duas cobranças diferentes concedem dois ciclos", async () => {
		await notificar(cobranca("evt_cob_1", "PAYMENT_RECEIVED", "pay_001")).expect(200);
		await notificar(cobranca("evt_cob_2", "PAYMENT_RECEIVED", "pay_002")).expect(200);

		const dias = diasConcedidos((await minhaAssinatura()).body.validUntil);

		expect(dias).toBeGreaterThan(720);
	});

	it("evento de cobrança já creditada conta como processado", async () => {
		await notificar(cobranca("evt_antes", "PAYMENT_CONFIRMED", "pay_repetida")).expect(200);

		const resposta = await notificar(
			cobranca("evt_depois", "PAYMENT_RECEIVED", "pay_repetida")
		).expect(200);

		// Ignorar não é falhar: nada de `duplicate`, e o evento fica aplicado.
		expect(resposta.body).toEqual({ received: true });
		const gravado = await WebhookEvent.findById("evt_depois").lean();
		expect(gravado.processed).toBe(true);
		expect(gravado.error).toBeNull();
	});

	it("pagamento atrasado não derruba o período já pago", async () => {
		await notificar(pagamentoRecebido("evt_pago")).expect(200);
		const pago = await minhaAssinatura();

		await notificar(cobranca("evt_atraso", "PAYMENT_OVERDUE", "pay_002")).expect(200);

		const depois = await minhaAssinatura();
		expect(depois.body.status).toBe("past_due");
		// O que foi pago continua valendo: só a renovação falhou.
		expect(depois.body.validUntil).toBe(pago.body.validUntil);
		expect(depois.body.hasPaidAccess).toBe(true);
	});

	it("recusa quem não traz o token do provedor", async () => {
		await notificar(pagamentoRecebido("evt_x"), "token-errado").expect(401);
		await request(app).post("/webhooks/asaas").send(pagamentoRecebido("evt_y")).expect(401);

		const estado = await minhaAssinatura();
		expect(estado.body.hasPaidAccess).toBe(false);
	});

	it("guarda o evento recebido, para reprocessar se a regra falhar", async () => {
		await notificar(pagamentoRecebido("evt_guardado")).expect(200);

		const gravado = await WebhookEvent.findById("evt_guardado").lean();
		expect(gravado.event).toBe("PAYMENT_RECEIVED");
		expect(gravado.processed).toBe(true);
	});

	it("evento de assinatura desconhecida não derruba o webhook", async () => {
		await notificar({
			id: "evt_outro",
			event: "PAYMENT_RECEIVED",
			payment: { id: "pay_003", subscription: "sub_de_outra_conta" },
		}).expect(200);
	});
});

describe("cancelamento", () => {
	it("mantém o acesso até o fim do período já pago", async () => {
		mockAsaas();
		await assinar().expect(201);
		await notificar(pagamentoRecebido("evt_cancel")).expect(200);

		const resposta = await user.auth(request(app).delete("/subscriptions")).expect(200);

		expect(resposta.body.status).toBe("canceled");

		const estado = await minhaAssinatura();
		expect(estado.body.status).toBe("canceled");
		// Pagou o mês, usa o mês.
		expect(estado.body.hasPaidAccess).toBe(true);
	});

	it("recusa cancelar quem não assinou", async () => {
		await user.auth(request(app).delete("/subscriptions")).expect(404);
	});
});
