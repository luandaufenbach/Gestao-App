import { ref, computed } from "vue";
import { useFormatters } from "./useFormatters";

/**
 * O recorte dos dados do relatório para o que a tela desenha.
 *
 * ── Por que saiu da view ──────────────────────────────────────────────────
 *
 * O `useReports` já diz, no próprio cabeçalho, que o composable fica com o
 * recorte dos dados para os gráficos e que a view cuida só de desenhar. A
 * `Reports.vue` tinha deixado de cumprir isso: eram quase duzentas linhas de
 * derivação morando no `<script setup>`, entre o modal e o `onMounted`.
 *
 * Não foi para dentro do `useReports` porque lá são outras 161 linhas, e as
 * duas somadas passariam do teto de 350 — trocaria uma violação por outra.
 * São dois papéis distintos de qualquer forma: um busca, este traduz.
 *
 * ── O que ele NÃO faz ─────────────────────────────────────────────────────
 *
 * Não busca nada e não guarda o que veio da rede. Recebe os refs do
 * `useReports` e devolve derivações; o que ele tem de estado próprio são as
 * duas listas de séries escondidas pela legenda, que são da tela.
 */
export function useReportsView({ series, chartCategories, peakExpenseInCents }) {
	const { formatCurrency } = useFormatters();

	/**
	 * Mês corrente em UTC, no formato do campo `month` da resposta.
	 *
	 * Em UTC pelo motivo de sempre: no fuso local todo dia 1º cai no mês anterior
	 * e a marca "(mês atual)" iria para a linha errada.
	 */
	const currentMonth = computed(() => {
		const now = new Date();
		return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
	});

	/**
	 * Rótulo curto do eixo: "nov/26".
	 *
	 * O `label` que vem do backend é "novembro de 2026" — doze desses no eixo não
	 * cabem em 375px de jeito nenhum. Mesmo abreviado, o `GxColumnChart` desenha um
	 * rótulo a cada dois no celular quando a janela passa de seis meses.
	 */
	const MONTH_ABBR = [
		"jan",
		"fev",
		"mar",
		"abr",
		"mai",
		"jun",
		"jul",
		"ago",
		"set",
		"out",
		"nov",
		"dez",
	];

	function shortLabel(month) {
		const [year, monthNumber] = String(month).split("-");
		return `${MONTH_ABBR[Number(monthNumber) - 1] ?? month}/${year.slice(2)}`;
	}

	/* O rótulo do eixo agora vai dentro de cada linha de dados, em `label` — o
		 `GxColumnChart` lê do próprio dado, não de uma lista paralela. */

	const evolutionSummary = computed(() =>
		series.value
			.map(
				(item) =>
					`${item.label}: receita ${formatCurrency(item.incomeInCents)}, despesa ${formatCurrency(
						item.expenseInCents
					)}, resultado ${formatCurrency(item.netResultInCents)}`
			)
			.join(". ")
	);

	const categoriesSummary = computed(() =>
		chartCategories.value
			.map((item) => `${item.category}: ${formatCurrency(item.totalInCents)} no período`)
			.join(", ")
	);

	/**
	 * ── Formatação dos eixos ──────────────────────────────────────────────────
	 *
	 * Os formatos nomeados do `chartCore` (`currency`, `currencyCompact`) esperam
	 * REAIS, e aqui tudo trafega em centavos. Por isso vão funções: a divisão por
	 * 100 continua acontecendo num lugar só, no `useFormatters`.
	 *
	 * O eixo usa o compacto e o tooltip o valor cheio — o `GxColumnChart` aceita
	 * um formato por série justamente para isso.
	 */
	const evolutionRows = computed(() =>
		series.value.map((item) => ({
			label: shortLabel(item.month),
			receita: item.incomeInCents,
			despesa: item.expenseInCents,
		}))
	);

	/**
	 * Verde e vermelho aqui significam BOM e RUIM, não direção — é a regra de
	 * cores semânticas da skill. Receita que entra é positiva, despesa é negativa,
	 * e por isso os tokens são `--chart-positive` e `--chart-negative`, e não duas
	 * cores da paleta categórica.
	 */
	const evolutionSeries = [
		{ key: "receita", label: "Receita", color: "var(--chart-positive)", format: formatCurrency },
		{ key: "despesa", label: "Despesa", color: "var(--chart-negative)", format: formatCurrency },
	];

	/**
	 * Comparativo por categoria, EMPILHADO: a altura da coluna é a despesa total
	 * do mês, e cada faixa é uma categoria. Lado a lado, doze meses × seis
	 * categorias dariam 72 barras de dois pixels em 375px.
	 *
	 * As chaves são posicionais (`c0`, `c1`…) porque o nome da categoria pode
	 * conter qualquer coisa e viraria chave de objeto frágil.
	 */
	const categorySeries = computed(() =>
		chartCategories.value.map((item, index) => ({
			key: `c${index}`,
			label: item.category,
			// Cor da categoria, escolhida pelo usuário: é dado, não token da paleta.
			color: item.color,
			format: formatCurrency,
			// Só a legenda usa: é o total da categoria na janela inteira, que o
			// gráfico não mostra porque lá cada faixa é de um mês.
			totalInCents: item.totalInCents,
		}))
	);

	/**
	 * Séries escondidas pela legenda, uma lista por gráfico.
	 *
	 * Ficam aqui e não dentro do `GxColumnChart` porque a legenda é da TELA — o
	 * componente recebe `hidden` e desenha o que sobrou, sem saber quem clicou.
	 * É o mesmo contrato do `ColumnChart` da skill.
	 */
	const evolutionHidden = ref([]);
	const categoryHidden = ref([]);

	/**
	 * Recebe o ARRAY, não o ref: no template o ref já chega desembrulhado, e
	 * `list.value` seria `undefined`. Mutar o array direto é reativo, porque o
	 * `ref` embrulha o conteúdo também.
	 */
	function toggle(list, key) {
		const index = list.indexOf(key);
		if (index >= 0) list.splice(index, 1);
		else list.push(key);
	}

	const categoryRows = computed(() =>
		series.value.map((item, monthIndex) => {
			const row = { label: shortLabel(item.month) };

			// `monthlyInCents` já vem alinhado posição por posição com a série, então
			// o índice do mês serve direto, sem procurar por chave.
			chartCategories.value.forEach((category, index) => {
				row[`c${index}`] = category.monthlyInCents[monthIndex] ?? 0;
			});

			return row;
		})
	);

	/** Largura da barra do mês, de 0 a 100, relativa ao mês de maior despesa. */
	function barPercent(item) {
		const expense = item?.expenseInCents ?? 0;
		if (peakExpenseInCents.value <= 0 || expense <= 0) return 0;

		// Piso de 2%: sem ele, um mês pequeno ao lado de um mês muito grande
		// arredonda para largura zero, visualmente igual a "não gastei nada".
		return Math.max(2, Math.round((expense / peakExpenseInCents.value) * 100));
	}

	const resultClass = (value) => (value > 0 ? "rep__value--up" : value < 0 ? "rep__value--down" : "");

	/** Gasto que subiu é ruim; gasto que caiu é bom. */
	const deltaClass = (value) =>
		value > 0 ? "rep__delta--worse" : value < 0 ? "rep__delta--better" : "rep__delta--flat";

	/**
	 * Rótulo da variação da despesa.
	 *
	 * O percentual vem `null` quando o mês anterior foi zero — não existe
	 * percentual a partir de zero. Nesse caso mostramos o valor, que é o dado que
	 * existe, em vez de um "+100%" inventado.
	 */
	function deltaLabel(change) {
		const value = change?.expenseInCents ?? 0;

		if (value === 0) return "sem mudança";

		const signal = value > 0 ? "+" : "−";
		const percent = change?.expensePercent;

		if (percent === null || percent === undefined) {
			return `${signal}${formatCurrency(Math.abs(value))}`;
		}

		return `${signal}${Math.abs(percent).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
	}

	/** Resumo miúdo da linha: de onde veio o número daquele mês. */
	function summaryLine(item) {
		const parts = [`receita ${formatCurrency(item.incomeInCents)}`];

		if (item.creditExpenseInCents > 0) {
			parts.push(`crédito ${formatCurrency(item.creditExpenseInCents)}`);
		}
		if (item.debitExpenseInCents > 0) {
			parts.push(`débito ${formatCurrency(item.debitExpenseInCents)}`);
		}

		parts.push(`resultado ${formatCurrency(item.netResultInCents)}`);

		return parts.join(" · ");
	}

	return {
		currentMonth,
		evolutionSummary,
		categoriesSummary,
		evolutionRows,
		evolutionSeries,
		categorySeries,
		categoryRows,
		evolutionHidden,
		categoryHidden,
		toggle,
		barPercent,
		resultClass,
		deltaClass,
		deltaLabel,
		summaryLine,
	};
}
