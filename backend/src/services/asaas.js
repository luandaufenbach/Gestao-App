const { asaasApiKey, asaasBaseUrl } = require("../config/env");
const AppError = require("../utils/AppError");

/**
 * Cliente do Asaas (ROADMAP 2.2).
 *
 * Só o que a assinatura por Pix exige: criar cliente, criar assinatura,
 * cancelar. Nada de embrulhar a API inteira — o que não é usado não é mantido.
 *
 * Documentação: https://docs.asaas.com/
 *   POST   /v3/customers      — name e cpfCnpj obrigatórios
 *   POST   /v3/subscriptions  — customer, billingType, value, nextDueDate, cycle
 *   DELETE /v3/subscriptions/{id}
 *
 * A autenticação é o header `access_token` com a chave pura, sem "Bearer".
 * Chave de sandbox não vale em produção e vice-versa, por isso a base muda
 * junto (ver `asaasBaseUrl` em config/env.js).
 */

/** Centavos inteiros -> número decimal em reais, que é o que o Asaas aceita. */
const toReais = (valueInCents) => Number((valueInCents / 100).toFixed(2));

/** Data -> "YYYY-MM-DD", o formato do `nextDueDate`. Sempre em UTC (CLAUDE.md). */
function toDueDate(date) {
	return date.toISOString().slice(0, 10);
}

async function request(path, { method = "GET", body } = {}) {
	if (!asaasApiKey) {
		// Falha explícita em vez de uma requisição que o Asaas recusaria com 401:
		// a causa real é configuração ausente, e a mensagem precisa dizer isso.
		throw AppError.internal("Pagamento indisponível: ASAAS_API_KEY não configurada.");
	}

	let response;

	try {
		response = await fetch(`${asaasBaseUrl}${path}`, {
			method,
			headers: {
				access_token: asaasApiKey,
				"Content-Type": "application/json",
				// A documentação pede um User-Agent que identifique a aplicação.
				"User-Agent": "GestaoApp/1.0",
			},
			body: body ? JSON.stringify(body) : undefined,
		});
	} catch {
		// Rede fora do ar não é culpa de quem está assinando. A causa não vai na
		// resposta: `details` é devolvido ao cliente pelo errorHandler.
		throw AppError.internal("Não foi possível falar com o provedor de pagamento.");
	}

	const payload = await response.json().catch(() => null);

	if (!response.ok) {
		/**
		 * O Asaas devolve { errors: [{ code, description }] }. A descrição é
		 * escrita para o lojista, não para o cliente final, mas é melhor que um
		 * "erro desconhecido" — e sem ela fica impossível depurar em produção.
		 */
		const description = payload?.errors?.[0]?.description;

		const error = new AppError(
			response.status === 400 ? 400 : 502,
			description || "O provedor de pagamento recusou a requisição."
		);

		/**
		 * O status do PROVEDOR, que o nosso não preserva: tudo que não é 400
		 * vira 502 para o cliente. Quem chama às vezes precisa distinguir — a
		 * exclusão de conta trata o 404 de `DELETE /subscriptions/{id}` como
		 * "já não existe lá", e não como falha que impede de apagar.
		 */
		error.providerStatus = response.status;

		throw error;
	}

	return payload;
}

/**
 * Cria o cliente no Asaas.
 *
 * O CPF é obrigatório pela API — não é escolha nossa. É também o motivo de a
 * tela de assinatura pedir o documento, e de a política de privacidade precisar
 * declarar esse compartilhamento.
 *
 * `externalReference` guarda o id do nosso usuário: é o que permite reconciliar
 * manualmente no painel do Asaas quando algo destoa.
 */
function createCustomer({ name, email, cpfCnpj, userId }) {
	return request("/customers", {
		method: "POST",
		body: { name, email, cpfCnpj, externalReference: String(userId) },
	});
}

/**
 * Cria a assinatura recorrente por Pix.
 *
 * As cobranças seguintes são geradas pelo próprio Asaas ao longo da
 * recorrência; não cabe a nós agendá-las.
 */
function createSubscription({ customerId, plan, firstDueDate, userId }) {
	return request("/subscriptions", {
		method: "POST",
		body: {
			customer: customerId,
			billingType: "PIX",
			value: toReais(plan.priceInCents),
			nextDueDate: toDueDate(firstDueDate),
			cycle: plan.cycle,
			/**
			 * O nome do app vem na frente porque esta string é o ÚNICO lugar da
			 * cobrança onde ele cabe. Numa conta de pessoa física o Asaas não
			 * permite nome fantasia nem logo da marca, e o nome do beneficiário que
			 * o banco do pagador exibe vem do DICT do Banco Central — é o titular da
			 * chave Pix, e nada no nosso lado muda isso. Sem o nome aqui, a pessoa vê
			 * uma cobrança de um desconhecido e não liga ao app que acabou de assinar.
			 */
			description: `Gestão App Pro ${plan.name} — ${plan.description}`,
			externalReference: String(userId),
		},
	});
}

/**
 * Página de pagamento da cobrança que a pessoa ainda deve.
 *
 * EXISTE PORQUE O OBJETO DA ASSINATURA NÃO TEM `invoiceUrl`. Conferido contra
 * a API de sandbox em 06/12/2026: `POST /subscriptions` e
 * `GET /subscriptions/{id}` não trazem o campo, nem vazio — ele pertence a cada
 * COBRANÇA que a assinatura gera, e é só lá que o Pix é exibido.
 *
 * Antes disso o controller lia `subscription.invoiceUrl`, que é sempre
 * `undefined`, e a tela de planos fechava o formulário sem mostrar link nenhum:
 * assinatura criada no provedor e nenhum jeito de pagar.
 *
 * A MAIS ANTIGA, não a primeira da lista. Conferido em 07/12/2026: o Asaas
 * ordena por vencimento DECRESCENTE, então `data[0]` é a cobrança mais
 * distante. Numa assinatura recém-criada só existe uma e os dois critérios
 * coincidem — o engano só apareceria em quem volta à tela com dois ciclos em
 * aberto, e entregaria o Pix do mês seguinte a quem quer quitar o atual.
 *
 * O filtro `status` é do servidor, e não da página: sem ele, uma assinatura
 * antiga encheria a primeira página de cobranças já pagas e a pendente ficaria
 * de fora.
 *
 * Devolve `null` em vez de lançar: quem chama já tem a assinatura gravada, e
 * derrubar a requisição por causa do link perderia o `subscriptionId` — que é
 * o que liga o webhook ao usuário e não pode se perder.
 */
async function pendingInvoiceUrl(subscriptionId) {
	try {
		for (const status of ["PENDING", "OVERDUE"]) {
			const page = await request(
				`/subscriptions/${subscriptionId}/payments?status=${status}`
			);
			const cobrancas = page?.data ?? [];

			if (cobrancas.length === 0) continue;

			// `dueDate` é "YYYY-MM-DD": comparar como texto ordena certo e evita
			// construir Date, que no fuso local jogaria o dia 1º para o mês anterior.
			const maisAntiga = cobrancas.reduce((a, b) => (a.dueDate <= b.dueDate ? a : b));

			return maisAntiga.invoiceUrl ?? null;
		}

		return null;
	} catch {
		return null;
	}
}

/**
 * Encerra a recorrência.
 *
 * Remove as cobranças pendentes e mantém as já pagas, que é exatamente o
 * comportamento que o 2.4 exige: quem cancela no dia 2 usa o mês inteiro.
 */
function cancelSubscription(subscriptionId) {
	return request(`/subscriptions/${subscriptionId}`, { method: "DELETE" });
}

module.exports = {
	createCustomer,
	createSubscription,
	pendingInvoiceUrl,
	cancelSubscription,
	toReais,
	toDueDate,
};
