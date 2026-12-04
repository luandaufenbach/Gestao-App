import { nextTick, reactive, ref, useTemplateRef } from "vue";

/**
 * O formulário de cadastro de cartão do `MyCardsCard`.
 *
 * ── Por que saiu do componente ───────────────────────────────────────────
 *
 * O card faz duas coisas: MOSTRA a pilha de cartões (com favoritar e
 * remover) e CADASTRA um novo. A segunda é um formulário inteiro — cinco
 * campos, três validações que o backend repete e o tratamento de erro — e
 * eram 125 das 616 linhas do arquivo.
 *
 * Segue o mesmo arranjo do `useTransactionForm`, que é o formulário vizinho.
 *
 * ── A linha de erro é uma só ─────────────────────────────────────────────
 *
 * `errorMessage` nasce aqui mas é do card inteiro: quem favorita um cartão
 * escreve nela também. Duas linhas de erro empilhadas no mesmo card seriam
 * pior do que um dono um pouco largo demais.
 */
export function useBankCardForm(create) {
	const showForm = ref(false);
	const formElement = useTemplateRef("formElement");
	const saving = ref(false);
	const errorMessage = ref("");

	/** `--ink-900`, o neutro escuro do design system. */
	const DEFAULT_CARD_COLOR = "#141823";
	
	/** Mesmos dois valores do `<select>` de antes, na mesma ordem. */
	const CARD_TYPE_OPTIONS = [
		{ value: "credit", label: "Crédito" },
		{ value: "debit", label: "Débito" },
	];
	
	const form = reactive({
		name: "",
		bank: "",
		lastFourDigits: "",
		type: "credit",
		color: DEFAULT_CARD_COLOR,
	});
	
	function resetForm() {
		Object.assign(form, {
			name: "",
			bank: "",
			lastFourDigits: "",
			type: "credit",
			color: DEFAULT_CARD_COLOR,
			closingDay: null,
			dueDay: null,
		});
	}
	
	function toggleForm() {
		showForm.value = !showForm.value;
		errorMessage.value = "";
	}

	async function saveCard() {
		errorMessage.value = "";
	
		const digitsOnly = String(form.lastFourDigits || "").replace(/\D/g, "");
	
		if (!form.name.trim()) {
			errorMessage.value = "Informe o nome do cartão.";
			return;
		}
		if (digitsOnly.length !== 4) {
			errorMessage.value = "Informe exatamente os 4 últimos dígitos.";
			return;
		}
	
		const isCredit = form.type === "credit";
		const hasClosing = isCredit && Boolean(form.closingDay);
		const hasDue = isCredit && Boolean(form.dueDay);
	
		// O backend recusa um dia sem o outro; avisamos antes de tentar.
		if (hasClosing !== hasDue) {
			errorMessage.value = "Informe o dia de fechamento e o de vencimento juntos.";
			return;
		}
	
		saving.value = true;
	
		try {
			await create({
				name: form.name.trim(),
				bank: form.bank.trim(),
				lastFourDigits: digitsOnly,
				type: form.type,
				color: form.color,
				// Cartão de débito não tem fatura: os dias vão nulos.
				closingDay: hasClosing ? form.closingDay : null,
				dueDay: hasDue ? form.dueDay : null,
			});
	
			resetForm();
			showForm.value = false;
		} catch (err) {
			// Antes, um erro aqui era completamente silencioso: saveCard não tinha
			// try/catch e a promise rejeitada morria no console.
			errorMessage.value = err.displayMessage ?? "Erro ao salvar cartão.";
		} finally {
			saving.value = false;
		}
	}

	/**
	* Abre o formulário sem alternar, e rola até ele.
	*
	* O `toggleForm` do botão não serve a quem chama de fora: o guia de primeiro
	* uso (`OnboardingGuide`) pede "abra", e alternar fecharia o formulário se ele
	* já estivesse aberto. Não existe rota de cartões — o cadastro vive aqui
	* dentro —, então abrir daqui é o caminho, e não uma tela nova.
	*
	* Rolar é parte da ação, não enfeite: no celular esta coluna fica abaixo de
	* todo o grid, e um formulário que abre fora da área visível pareceria botão
	* que não fez nada. O `nextTick` é obrigatório — o elemento só existe depois
	* de o `v-if` reagir.
	*/
	async function openForm() {
		showForm.value = true;
		errorMessage.value = "";
	
		await nextTick();
		formElement.value?.scrollIntoView({ behavior: "smooth", block: "center" });
	}

	return {
		showForm,
		formElement,
		saving,
		errorMessage,
		CARD_TYPE_OPTIONS,
		form,
		toggleForm,
		saveCard,
		openForm,
	};
}
