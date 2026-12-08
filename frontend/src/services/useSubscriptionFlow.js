import { computed, nextTick, ref, watch } from "vue";
import { useSubscription } from "../stores/subscription";
import { useFormatters } from "./useFormatters";
import { trackEvent } from "./analytics";

/**
 * Escolher um plano e assinar: a seleção, a aritmética de preço e a cobrança.
 *
 * ── Por que saiu da tela ─────────────────────────────────────────────────
 *
 * A tela de planos faz duas coisas bem diferentes. Uma é EXPOR: a tabela de
 * comparação, o estado da assinatura, o aviso de pagamento pendente. A outra
 * é a TRANSAÇÃO — qual plano está escolhido, quanto o anual economiza, o CPF,
 * a cobrança criada e o cancelamento. Eram 115 das 787 linhas do arquivo.
 *
 * Não recebe nada: o `useSubscription` é singleton, então chamar aqui e na
 * tela devolve o mesmo estado — é a mesma assinatura vista de dois lugares.
 *
 * ── Preço não se inventa ─────────────────────────────────────────────────
 *
 * Todo número daqui sai do `catalog`, que vem do backend. Nenhum preço,
 * desconto ou equivalência mensal é escrito neste arquivo: eles são contas
 * sobre o que o servidor mandou.
 */
export function useSubscriptionFlow() {
	const { formatCurrency, formatDate } = useFormatters();
	const { hasPaidAccess, validUntil, catalog, defaultPlanId, invoiceUrl, subscribe, cancel } =
		useSubscription();

	const showForm = ref(false);
	const cpfCnpj = ref("");
	const formError = ref("");
	const busy = ref(false);
	const confirmingCancel = ref(false);

	/** Anual primeiro: é o recomendado, e abre a leitura pelo melhor negócio. */
	const orderedPlans = computed(() =>
		[...catalog.value].sort((a, b) => b.priceInCents - a.priceInCents)
	);

	const selectedPlanId = ref(null);

	/**
	 * A escolha inicial vem do backend, não daqui.
	 *
	 * `immediate` porque o catálogo chega DEPOIS da montagem: fixar no
	 * `onMounted` pegaria a lista ainda vazia e deixaria nada selecionado, e o
	 * botão de assinar mandaria `null`.
	 */
	watch(
		defaultPlanId,
		(id) => {
			if (id && !selectedPlanId.value) selectedPlanId.value = id;
		},
		{ immediate: true }
	);

	const mensal = computed(() => catalog.value.find((plano) => plano.cycle === "MONTHLY") ?? null);

	/**
	 * Quanto o ciclo longo economiza contra doze meses do mensal.
	 *
	 * ARITMÉTICA, não enfeite: sai dos dois preços que o backend devolve. Nada de
	 * desconto inventado, contador ou "menos que um café" — números que não
	 * existem viram promessa quebrada no primeiro cliente que faz a conta.
	 */
	function savingsFor(plano) {
		if (plano.cycle !== "YEARLY" || !mensal.value) return null;

		const doze = mensal.value.priceInCents * 12;
		const desconto = Math.round(((doze - plano.priceInCents) / doze) * 100);

		return desconto > 0 ? desconto : null;
	}

	/** O anual dito em linguagem de mensalidade, que é como se compara preço. */
	function monthlyEquivalent(plano) {
		if (plano.cycle !== "YEARLY") return null;

		return formatCurrency(Math.round(plano.priceInCents / 12));
	}

	/**
	 * O cancelamento preserva o período já pago, e a mensagem precisa dizer isso:
	 * quem acha que perde o mês desiste de cancelar e pede estorno, o que é pior
	 * para os dois lados.
	 */
	const cancelMessage = computed(() =>
		hasPaidAccess.value
			? `Seu acesso continua até ${formatDate(validUntil.value)}. Depois disso, a conta volta ao plano grátis sem perder nenhum dado.`
			: "A cobrança em aberto deixa de existir. Nenhum dado é apagado."
	);

	async function submit() {
		formError.value = "";

		if (!cpfCnpj.value.trim()) {
			formError.value = "Informe o CPF ou CNPJ.";
			return;
		}

		busy.value = true;

		try {
			await subscribe(cpfCnpj.value, selectedPlanId.value);

			/**
			 * Cobrança criada, dinheiro ainda não. É o último passo que o frontend
			 * enxerga — quem confirma o pagamento é o webhook, e esse número se lê no
			 * painel do provedor. Aqui fica o ciclo escolhido, que é o que responde se
			 * o anual realmente vende.
			 *
			 * O link do Pix não é lido da resposta: `subscribe` já recarregou o
			 * estado da assinatura, e é de lá que a tela o tira.
			 */
			trackEvent("assinatura_iniciada", { plano: selectedPlanId.value });
			showForm.value = false;
			cpfCnpj.value = "";
		} catch (err) {
			formError.value = err.displayMessage ?? "Não foi possível criar a cobrança.";
		} finally {
			busy.value = false;
		}
	}

	/**
	 * Levar a pessoa até o formulário, e não só revelá-lo.
	 *
	 * O botão "Assinar com Pix" fica no cartão do plano; o formulário nasce
	 * DEPOIS da tabela de comparação e da lista de garantias, fora da tela em
	 * praticamente qualquer altura de janela. Revelar sem levar faz o clique
	 * parecer que não funcionou: a pessoa fica olhando a mesma tela, esperando
	 * algo acontecer, e desiste achando que o app travou.
	 *
	 * O foco no campo é metade do ganho — no celular ele abre o teclado, e o
	 * passo seguinte já começa sem mais um toque.
	 *
	 * `preventScroll` porque o foco rolaria por conta própria e brigaria com a
	 * rolagem suave abaixo, dando um salto no meio da animação.
	 */
	const formSection = ref(null);
	const cpfInput = ref(null);

	async function openForm() {
		showForm.value = true;

		await nextTick();

		// Quem pediu menos movimento na interface do sistema não recebe animação.
		const suave = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

		formSection.value?.scrollIntoView({ behavior: suave ? "smooth" : "auto", block: "center" });
		cpfInput.value?.focus({ preventScroll: true });
	}

	function askCancel() {
		confirmingCancel.value = true;
	}

	async function doCancel() {
		busy.value = true;

		try {
			await cancel();
			confirmingCancel.value = false;
		} catch (err) {
			formError.value = err.displayMessage ?? "Não foi possível cancelar.";
		} finally {
			busy.value = false;
		}
	}

	return {
		showForm,
		cpfCnpj,
		formError,
		busy,
		invoiceUrl,
		confirmingCancel,
		orderedPlans,
		selectedPlanId,
		savingsFor,
		monthlyEquivalent,
		cancelMessage,
		submit,
		formSection,
		cpfInput,
		openForm,
		askCancel,
		doCancel,
	};
}
