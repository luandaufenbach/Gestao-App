import js from "@eslint/js";
import pluginVue from "eslint-plugin-vue";
import skipFormatting from "@vue/eslint-config-prettier/skip-formatting";
import globals from "globals";

import quality from "../eslint-rules/index.cjs";

/**
 * ESLint flat config para o frontend (Vue 3 + ESM).
 *
 * O conjunto `vue/recommended` teria pego, sozinho, dois dos problemas
 * encontrados nesta revisão:
 *   - o import deprecado de `defineExpose` a partir de "vue" (bug A10);
 *   - o `PencilIcon` importado e nunca usado em Transactions.vue (M5).
 */
export default [
	{
		// `dev-dist` é o service worker que o vite-plugin-pwa gera para o dev
		// server. Código gerado, fora do nosso controle e nunca versionado.
		ignores: ["node_modules/**", "dist/**", "dev-dist/**"],
	},
	js.configs.recommended,
	...pluginVue.configs["flat/recommended"],
	// Desliga as regras de formatação para não brigar com o Prettier.
	skipFormatting,
	{
		files: ["**/*.{js,vue}"],
		languageOptions: {
			ecmaVersion: "latest",
			sourceType: "module",
			globals: {
				...globals.browser,
			},
		},
		rules: {
			"no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
			// O projeto usa nomes de um só termo já consolidados (navbar.vue).
			"vue/multi-word-component-names": "off",
			"vue/no-v-html": "error",

			/*
			 * Nome usado no template e não definido no script.
			 *
			 * O JavaScript do `<script setup>` já é checado: variável inexistente
			 * ali é erro. O TEMPLATE não era. Um `:to="ENTRAR"` sem o import vira
			 * `undefined` silencioso — o `RouterLink` aponta para "/", o build passa
			 * e a tela abre; só o destino está errado.
			 *
			 * Foi assim que, em 20/12, os dois botões da landing passaram a levar o
			 * visitante novo para o MESMO formulário. Nada acusou: nem o lint, nem o
			 * build, nem a conferência por screenshot — que testou as duas telas de
			 * destino forçando a URL, e por isso nunca clicou no link quebrado.
			 *
			 * A regra não vem no `vue/recommended`. Ligada à mão, e limpa em todo o
			 * `src/` no dia em que entrou.
			 */
			"vue/no-undef-properties": "error",
			"vue/require-default-prop": "off",

			/**
			 * Formatação de template é responsabilidade exclusiva do Prettier.
			 *
			 * Estas regras do eslint-plugin-vue reposicionam atributos por conta
			 * própria e produzem um resultado que o Prettier depois desfaz — as
			 * duas ferramentas ficam brigando pelo mesmo arquivo. Desligadas aqui,
			 * o ESLint cuida só de defeitos e o Prettier só de formato.
			 */
			"vue/first-attribute-linebreak": "off",
			"vue/max-attributes-per-line": "off",
			"vue/singleline-html-element-content-newline": "off",
			"vue/html-self-closing": "off",
			"vue/html-indent": "off",
			"vue/html-closing-bracket-newline": "off",
			"vue/attributes-order": "off",
		},
	},
	{
		/**
		 * Quality gates copiados do toolkit, em `eslint-rules/` na raiz —
		 * as mesmas três regras que o backend usa. Ver backend/eslint.config.js
		 * para o critério de severidade: contagem medida, não opinião.
		 */
		files: ["src/**/*.{js,vue}"],
		plugins: { quality },
		rules: {
			/**
			 * baseline 04/12/2026: 18 arquivos, o maior deles Landing.vue com 1003.
			 * Zerado em 04/12/2026, e por isso promovido a "error": teto que avisa e
			 * não impede vira mais um aviso numa lista de avisos.
			 *
			 * Um `wc -l` acha um arquivo a mais, e a diferença não é defeito de
			 * contagem: a regra isenta Privacy.vue (448) porque o `<script setup>` dele
			 * é só um import, e um programa sem instrução executável é tratado como
			 * módulo de repasse. A heurística foi escrita para barril de TypeScript e
			 * num SFC ela erra o alvo, porque ali o conteúdo está no template. Na
			 * prática: view estática cresce sem teto. Não dá para consertar aqui sem
			 * editar a regra copiada, o que anularia a cópia byte a byte.
			 *
			 * ── A única isenção ──────────────────────────────────────────────────
			 *
			 * `GxColumnChart.vue` (380) é PORTE do `ColumnChart.jsx` da skill, e o
			 * `design-system/index.css` promete que cada componente portado tem um
			 * arquivo só, com a lista do que ficou de fora no cabeçalho — é assim que
			 * uma atualização da skill pode ser conferida arquivo a arquivo. Parti-lo
			 * quebraria a correspondência que torna o porte auditável, e trocar uma
			 * garantia de revisão por trinta linhas é mau negócio.
			 */
			"quality/max-lines": [
				"error",
				{ max: 350, ignore: ["design-system/graficos/GxColumnChart.vue"] },
			],
			/**
			 * Zero violações hoje, então nasce em "error" — é o único dos dois
			 * que já é portão de verdade, e o que ele segura é o console.log de
			 * depuração que passaria batido numa revisão.
			 *
			 * Num app de finanças a consequência é concreta: no navegador o
			 * console é visível a quem abre o DevTools, e o objeto que está à mão
			 * na hora de depurar costuma ser justamente o lançamento, com valor
			 * e descrição.
			 */
			"quality/no-direct-console": ["error", { logger: "a visible error state" }],
		},
	},
	{
		// Arquivos de configuração rodam no Node, não no navegador.
		files: ["*.config.js", "*.config.cjs", "postcss.config.cjs"],
		languageOptions: {
			globals: {
				...globals.node,
			},
		},
	},
];
