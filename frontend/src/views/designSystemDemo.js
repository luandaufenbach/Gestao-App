/*
 * Tudo que a página de conferência do design system EXIBE: as variantes do
 * botão, as rampas de cor, a tabela de tipografia e os números fabricados
 * dos gráficos.
 *
 * ── Por que num arquivo à parte ─────────────────────────────────────────
 *
 * Nada aqui é lógica da página. São listas que não mudam, não vêm de
 * requisição nenhuma e não dependem de estado — e eram 175 das 608 linhas
 * do `DesignSystem.vue`, empurrando para baixo a parte que de fato monta a
 * amostra.
 *
 * Mesmo arranjo do `components/landing/conteudo.js`: o conteúdo sai do
 * componente, o componente fica com o que ele faz.
 *
 * ── A ordem importa ─────────────────────────────────────────────────────
 *
 * Os formatadores vêm antes das séries porque elas os referenciam, e `const`
 * não sofre içamento utilizável.
 */

const VARIANTS = [
	{ name: "primary", label: "Ação principal da tela" },
	{ name: "secondary", label: "Ação ao lado da principal" },
	{ name: "accent", label: "Concluir, finalizar" },
	{ name: "dark", label: "Chamada forte" },
	{ name: "ghost", label: "Ação discreta" },
	{ name: "danger", label: "Ação destrutiva" },
	{ name: "glass", label: "Sobre imagem de marca" },
];

const SIZES = ["sm", "md", "lg"];

const RAMPS = [
	{
		name: "Cobalt — ação e foco",
		steps: [25, 50, 100, 200, 300, 400, 500, 600, 700, 800, 900].map((s) => `cobalt-${s}`),
	},
	{
		name: "Zest — conclusão e conquista",
		steps: [50, 100, 200, 300, 400, 500, 600, 700, 800].map((s) => `zest-${s}`),
	},
	{
		name: "Ink — neutros",
		steps: [0, 25, 50, 75, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map(
			(s) => `ink-${s}`
		),
	},
	{
		name: "Sinais",
		steps: [
			"red-50",
			"red-100",
			"red-500",
			"red-600",
			"red-700",
			"orange-50",
			"orange-100",
			"orange-500",
			"orange-600",
			"orange-700",
			"green-50",
			"green-100",
			"green-500",
			"green-600",
			"green-700",
			"violet-50",
			"violet-100",
			"violet-500",
			"violet-600",
			"sky-50",
			"sky-500",
			"sky-600",
			"lime-500",
		],
	},
];

const SEMANTIC = [
	{
		group: "Superfícies",
		names: [
			"bg-app",
			"bg-sidebar",
			"surface-card",
			"surface-sunken",
			"surface-hover",
			"surface-selected",
			"surface-inverse",
			"surface-brand",
			"surface-accent",
		],
	},
	{
		group: "Bordas",
		names: ["border-subtle", "border-default", "border-strong", "border-focus"],
	},
	{
		group: "Texto",
		names: [
			"text-primary",
			"text-secondary",
			"text-tertiary",
			"text-disabled",
			"text-link",
			"text-brand",
		],
	},
	{
		group: "Marca",
		names: [
			"brand-primary",
			"brand-primary-hover",
			"brand-primary-press",
			"brand-primary-soft",
			"accent",
			"accent-hover",
			"accent-soft",
		],
	},
	{
		group: "Retorno ao usuário",
		names: ["feedback-danger", "feedback-warning", "feedback-success", "feedback-info"],
	},
];

const TYPE_STYLES = [
	{ token: "type-display", spec: "Outfit 500 · 88 / 1.0", sample: "88" },
	{ token: "type-h1", spec: "Outfit 500 · 48 / 1.05", sample: "Tarefas simples" },
	{ token: "type-heading", spec: "Outfit 500 · 32 / 1.2", sample: "Saldo do mês" },
	{ token: "type-page-title", spec: "Outfit 500 · 26 / 1.15", sample: "Minhas transações" },
	{ token: "type-title", spec: "Outfit 500 · 20 / 1.3", sample: "Cartão de crédito" },
	{ token: "type-subtitle", spec: "Outfit 500 · 17 / 1.3", sample: "Fatura de novembro" },
	{
		token: "type-body-lg",
		spec: "Plus Jakarta Sans 400 · 16 / 1.55",
		sample: "Texto corrido usa Plus Jakarta Sans. A ação de cada tela responde à pergunta: o que eu faço agora?",
	},
	{
		token: "type-body",
		spec: "Outfit 400 · 14 / 1.45",
		sample: "Texto de interface, com acentuação: ação, coração, três.",
	},
	{
		token: "type-body-strong",
		spec: "Outfit 500 · 14 / 1.45",
		sample: "Texto de interface em destaque",
	},
	{ token: "type-small", spec: "Outfit 400 · 13 / 1.45", sample: "Observação secundária" },
	{ token: "type-caption", spec: "Outfit 400 · 12 / 1.4", sample: "qui, 9 out · 10:00" },
	{ token: "type-micro", spec: "Outfit 500 · 11 / 1.3", sample: "3 vencem hoje" },
	{ token: "type-stat", spec: "Outfit 500 · 32 / 1", sample: "R$ 8.175,00" },
];

/*
 * Formatadores locais, e não o `useFormatters`: aquele é um composable da
 * aplicação, e esta página precisa abrir sem sessão nem store.
 *
 * Declarados ANTES dos dados porque as séries os referenciam: `const` não
 * sofre içamento utilizável, e usá-los acima daria erro já no carregamento.
 */
const demoCurrency = (cents) =>
	(cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/*
 * Mesma configuração do `formatCompactCurrency` do app, de propósito: uma
 * versão simplificada arredondava 1500 e 2000 para o mesmo "2k" e a amostra
 * exibia um eixo com dois ticks iguais, defeito que o app não tem.
 */
const compact = new Intl.NumberFormat("pt-BR", {
	style: "currency",
	currency: "BRL",
	notation: "compact",
	maximumFractionDigits: 1,
});

const demoCompact = (cents) => compact.format(cents / 100);

/*
 * Dados de exemplo dos gráficos, em CENTAVOS como no resto do projeto.
 *
 * Esta página abre sem backend, então os números são fixos. "set" tem despesa
 * maior que receita de propósito: é o mês que mostra a coluna vermelha
 * passando a verde.
 *
 * O `GxColumnChart` recebe LINHAS, e não séries paralelas — uma linha por
 * coluna, com uma chave por série. É o contrato do `ColumnChart` da skill.
 */
const DEMO_MONTHS = ["abr/26", "mai/26", "jun/26", "jul/26", "ago/26", "set/26"];

const RECEITA = [420_000, 435_000, 420_000, 510_000, 420_000, 398_000];
const DESPESA = [312_000, 389_000, 296_000, 344_000, 401_000, 452_000];

const DEMO_ROWS = DEMO_MONTHS.map((label, i) => ({
	label,
	receita: RECEITA[i],
	despesa: DESPESA[i],
}));

/*
 * Verde e vermelho aqui são BOM e RUIM, não direção — regra de cores
 * semânticas do README da skill.
 */
const DEMO_SERIES = [
	{ key: "receita", label: "Receita", color: "var(--chart-positive)", format: demoCurrency },
	{ key: "despesa", label: "Despesa", color: "var(--chart-negative)", format: demoCurrency },
];

/*
 * Sem `color`, a série pega a paleta categórica na ordem fixa
 * `--chart-1…8` — cobalto, laranja, violeta, lima. É assim que o sistema
 * manda colorir categoria que não tem cor própria.
 */
const DEMO_CATEGORIES = [
	{ label: "Mercado", values: [120_000, 142_000, 98_000, 131_000, 155_000, 168_000] },
	{ label: "Transporte", values: [62_000, 71_000, 58_000, 66_000, 74_000, 88_000] },
	{ label: "Casa", values: [88_000, 112_000, 92_000, 94_000, 118_000, 126_000] },
	{ label: "Lazer", values: [42_000, 64_000, 48_000, 53_000, 54_000, 70_000] },
];

const DEMO_STACK = DEMO_CATEGORIES.map((item, index) => ({
	key: `c${index}`,
	label: item.label,
	format: demoCurrency,
}));

const DEMO_STACK_ROWS = DEMO_MONTHS.map((label, monthIndex) => {
	const row = { label };
	DEMO_CATEGORIES.forEach((item, index) => {
		row[`c${index}`] = item.values[monthIndex];
	});
	return row;
});

const DEMO_DONUT = DEMO_CATEGORIES.map((item) => ({
	label: item.label,
	value: item.values.reduce((sum, value) => sum + value, 0),
}));

export {
	VARIANTS,
	SIZES,
	RAMPS,
	SEMANTIC,
	TYPE_STYLES,
	demoCurrency,
	demoCompact,
	DEMO_ROWS,
	DEMO_SERIES,
	DEMO_STACK,
	DEMO_STACK_ROWS,
	DEMO_DONUT,
};
