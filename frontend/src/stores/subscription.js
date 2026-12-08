import { ref, computed } from "vue";
import { getMySubscription, createSubscription, cancelSubscription } from "../services/api";

/**
 * Store de assinatura — singleton, como as de categorias e cartões.
 *
 * O estado precisa ser compartilhado porque três lugares perguntam a mesma
 * coisa: a tela de planos, o aviso de recurso pago e o menu da conta. Com
 * estado local em cada um, assinar numa tela deixaria as outras mentindo até
 * a próxima recarga da página.
 */
const state = ref(null);
const loading = ref(false);
const error = ref("");

let inFlight = null;

async function load({ force = false } = {}) {
	if (!force && (state.value || inFlight)) return inFlight ?? state.value;

	loading.value = true;
	error.value = "";

	inFlight = getMySubscription()
		.then((data) => {
			state.value = data;
			return data;
		})
		.catch((err) => {
			error.value = err.displayMessage ?? "Erro ao carregar a assinatura";
			state.value = null;
			throw err;
		})
		.finally(() => {
			loading.value = false;
			inFlight = null;
		});

	return inFlight;
}

/**
 * Cria a assinatura e devolve a cobrança.
 *
 * NÃO marca acesso liberado: o Pix nasce em aberto e quem libera é o webhook
 * de pagamento. Mentir aqui mostraria "Pro" para quem ainda não pagou, e a
 * primeira tela paga devolveria 402 logo em seguida.
 */
async function subscribe(cpfCnpj, planId) {
	const charge = await createSubscription(cpfCnpj, planId);
	await load({ force: true });
	return charge;
}

async function cancel() {
	const result = await cancelSubscription();
	await load({ force: true });
	return result;
}

/** Limpa no logout, para não vazar o estado de uma conta para a seguinte. */
function reset() {
	state.value = null;
	error.value = "";
	inFlight = null;
}

export function useSubscription() {
	const hasPaidAccess = computed(() => state.value?.hasPaidAccess === true);
	const status = computed(() => state.value?.status ?? "none");
	const validUntil = computed(() => state.value?.validUntil ?? null);
	/**
	 * Os planos como o backend os devolve — lista, não objeto.
	 *
	 * O preço NUNCA é escrito no frontend: em dois lugares, divergiria no dia
	 * em que um deles mudasse, e quem descobriria seria o cliente.
	 */
	const catalog = computed(() => state.value?.catalog ?? []);

	/** Qual plano vem pré-selecionado. Quem decide é o backend. */
	const defaultPlanId = computed(() => state.value?.defaultPlanId ?? null);

	/**
	 * Até quando vale a cortesia de quem já usava o app antes do paywall.
	 *
	 * Separado de `hasPaidAccess`: cortesia NÃO é assinatura, e confundir as
	 * duas faria a tela anunciar um plano ativo que ninguém comprou.
	 */
	const grandfatheredUntil = computed(() => state.value?.grandfatheredUntil ?? null);

	/** A cobranca esta ligada? Com ela desligada, nao ha o que oferecer. */
	const paywallEnabled = computed(() => state.value?.paywallEnabled === true);

	/**
	 * A página do Asaas onde o Pix pendente é pago, ou vazio.
	 *
	 * Mora no estado, e não na tela, porque é informação do servidor e não da
	 * sessão: guardada só em memória, ela sumia no primeiro F5 e deixava quem
	 * tinha cobrança em aberto sem caminho para pagá-la.
	 */
	const invoiceUrl = computed(() => state.value?.invoiceUrl ?? "");

	/** Cobrança criada e ainda não paga: a tela de planos mostra o Pix pendente. */
	const isAwaitingPayment = computed(() => status.value === "past_due" && !hasPaidAccess.value);

	return {
		state,
		loading,
		error,
		hasPaidAccess,
		status,
		validUntil,
		catalog,
		defaultPlanId,
		grandfatheredUntil,
		paywallEnabled,
		invoiceUrl,
		isAwaitingPayment,
		load,
		subscribe,
		cancel,
		reset,
	};
}
