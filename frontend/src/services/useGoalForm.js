import { reactive, ref } from "vue";
import { useFormatters } from "./useFormatters";
import { useDirtyGuard } from "./useDirtyGuard";

/**
 * O formulário de meta da tela de Reserva, que cria e edita pelo mesmo modal.
 *
 * ── Por que saiu da tela ─────────────────────────────────────────────────
 *
 * A tela faz três coisas: mostra a reserva, lista as metas e edita uma. A
 * terceira é um formulário com duas portas de entrada (`openCreate` e
 * `startEdit`), conversão de reais para centavos e guarda de alterações não
 * salvas — eram 103 das 690 linhas do arquivo.
 *
 * Mesmo arranjo do `useBankCardForm` e do `useTransactionForm`.
 *
 * ── Centavos ─────────────────────────────────────────────────────────────
 *
 * Os campos de valor ficam em REAIS enquanto o usuário digita e só viram
 * centavos no envio. É por isso que a conversão mora aqui e não na tela: ela
 * é parte do formulário, não da listagem.
 */
export function useGoalForm({ create, update }) {
	const { formatDateForInput, parseCurrencyToCents, centsToInputValue } = useFormatters();

	const showModal = ref(false);
	const editingId = ref("");
	const saving = ref(false);
	const formError = ref("");

	// Os campos de valor ficam em reais (como o usuário digita) e só viram
	// centavos no envio — ver useFormatters.parseCurrencyToCents (C7).
	const form = reactive({
		name: "",
		targetAmount: "0.00",
		currentAmount: "0.00",
		deadline: "",
		color: "#22c55e",
	});

	// A pergunta que o GaModal faz antes de fechar. O ponto de partida e remarcado
	// nas DUAS portas que abrem este formulario: openCreate e startEdit.
	const { isDirty, markPristine } = useDirtyGuard(() => JSON.stringify(form));

	function resetForm() {
		Object.assign(form, {
			name: "",
			targetAmount: "0.00",
			currentAmount: "0.00",
			deadline: "",
			color: "#22c55e",
		});
		editingId.value = "";
		formError.value = "";
	}

	function openCreate() {
		resetForm();
		markPristine();
		showModal.value = true;
	}

	function startEdit(goal) {
		editingId.value = goal._id;
		Object.assign(form, {
			name: goal.name ?? "",
			targetAmount: centsToInputValue(goal.targetAmountInCents),
			currentAmount: centsToInputValue(goal.currentAmountInCents),
			// formatDateForInput lê a data em UTC, evitando o off-by-one-day que o
			// toISOString() sobre uma data local produzia (C2).
			deadline: formatDateForInput(goal.deadline),
			color: goal.color ?? "#22c55e",
		});
		formError.value = "";
		markPristine();
		showModal.value = true;
	}

	async function saveGoal() {
		formError.value = "";

		const targetInCents = parseCurrencyToCents(form.targetAmount);
		const currentInCents = parseCurrencyToCents(form.currentAmount);

		if (targetInCents === null || currentInCents === null) {
			formError.value = "Informe valores numéricos válidos.";
			return;
		}
		if (targetInCents < 0 || currentInCents < 0) {
			formError.value = "Os valores não podem ser negativos.";
			return;
		}

		const payload = {
			name: form.name.trim(),
			targetAmountInCents: targetInCents,
			currentAmountInCents: currentInCents,
			color: form.color,
			deadline: form.deadline || null,
		};

		saving.value = true;

		try {
			if (editingId.value) {
				await update(editingId.value, payload);
			} else {
				await create(payload);
			}
			closeModal();
		} catch (err) {
			// Antes o erro só ia para o console.error e o modal fechava como se
			// tivesse dado certo.
			formError.value = err.displayMessage ?? "Erro ao salvar meta.";
		} finally {
			saving.value = false;
		}
	}

	function closeModal() {
		showModal.value = false;
		resetForm();
	}

	return {
		showModal,
		editingId,
		saving,
		formError,
		form,
		isDirty,
		openCreate,
		startEdit,
		saveGoal,
		closeModal,
	};
}
