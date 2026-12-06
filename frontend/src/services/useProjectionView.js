import { ref, computed } from "vue";
import { useFormatters } from "./useFormatters";
import { currentMonthUtc, shortMonthLabel } from "./useMonthNavigation";

/**
 * O recorte dos dados da projeção para o que a tela desenha.
 *
 * Mesmo motivo do `useReportsView`, e mesma divisão: o `useProjection` busca
 * e soma, este traduz para gráfico, tabela e rótulo. Juntar os dois passaria
 * do teto de 350 linhas e misturaria dois papéis que mudam por motivos
 * diferentes — um muda quando a API muda, este quando a tela muda.
 *
 * O `openMonth` mora aqui porque é estado da tabela, e quem o lê e escreve
 * são o `isOpen` e o `toggle`, que também são daqui. A view não precisa dele.
 */
export function useProjectionView({ series, peakInCents }) {
	const { formatCurrency } = useFormatters();

	/** Mês aberto na abertura por cartão, no formato "2026-11", ou "". */
	const openMonth = ref("");

	/** Mês corrente em UTC, para a marca "(mês atual)" cair na linha certa. */
	const currentMonth = computed(currentMonthUtc);
	const isOpen = (entry) => openMonth.value === entry.month;

	/**
	 * ── Gráfico da janela ────────────────────────────────────────────────────
	 *
	 * O rótulo do eixo sai abreviado de `shortMonthLabel`, pelo mesmo motivo de
	 * Relatórios: seis "novembro de 2026" não cabem em 375px.
	 */
	/**
	 * Faturas e débitos são as DUAS partes do comprometido, e o backend já manda
	 * as duas separadas — a coluna empilhada é a soma delas, que é exatamente o
	 * `committedInCents` da linha da lista.
	 *
	 * As cores são da paleta categórica, em ordem: cobalto e laranja. Não são
	 * `--chart-positive`/`--chart-negative` porque nenhuma das duas é boa ou ruim
	 * — são duas origens do mesmo dinheiro a sair.
	 */
	const CHART_SERIES = [
		{
			key: "faturas",
			label: "Faturas de cartão",
			color: "var(--chart-1)",
			format: formatCurrency,
		},
		{
			key: "debitos",
			label: "Débitos agendados",
			color: "var(--chart-2)",
			format: formatCurrency,
		},
	];

	const chartRows = computed(() =>
		series.value.map((entry) => ({
			label: shortMonthLabel(entry.month),
			faturas: entry.invoicesInCents ?? 0,
			debitos: entry.debitsInCents ?? 0,
		}))
	);

	const chartSummary = computed(() =>
		series.value
			.map((entry) => `${entry.label}: ${formatCurrency(entry.committedInCents)}`)
			.join(". ")
	);

	/** O mês mais pesado da janela ganha a barra mais escura. */
	const isPeak = (entry) => peakInCents.value > 0 && entry.committedInCents === peakInCents.value;

	function toggle(entry) {
		openMonth.value = isOpen(entry) ? "" : entry.month;
	}

	const installmentsLabel = (count) => `${count} ${count === 1 ? "parcela" : "parcelas"}`;

	/** Resumo miúdo da linha: de onde vem o valor daquele mês. */
	function summaryLine(entry) {
		const parts = [];

		if (entry.invoicesInCents > 0)
			parts.push(`faturas ${formatCurrency(entry.invoicesInCents)}`);
		if (entry.debitsInCents > 0) parts.push(`débitos ${formatCurrency(entry.debitsInCents)}`);
		if (entry.installmentCount > 0) parts.push(installmentsLabel(entry.installmentCount));

		if (parts.length > 0) return parts.join(" · ");

		// Mês zerado, mas com fatura já quitada na abertura: dizer "nada
		// comprometido" sem mais nada faria o usuário achar que a fatura sumiu.
		if (entry.cards.length > 0) {
			return entry.cards.length === 1 ? "fatura já paga" : "faturas já pagas";
		}

		return "nada comprometido";
	}

	return {
		currentMonth,
		isOpen,
		CHART_SERIES,
		chartRows,
		chartSummary,
		isPeak,
		toggle,
		installmentsLabel,
		summaryLine,
	};
}
