const js = require("@eslint/js");
const globals = require("globals");

const quality = require("../eslint-rules/index.cjs");

/**
 * ESLint flat config para o backend (CommonJS + Node).
 *
 * As regras foram escolhidas para pegar defeitos reais, não para impor estilo —
 * disso cuida o Prettier. Em especial, `require-await` e `no-return-await`
 * apontam exatamente o tipo de descuido que existia nos controllers antigos.
 */
module.exports = [
	{
		ignores: ["node_modules/**", "coverage/**", ".sandbox-data/**"],
	},
	js.configs.recommended,
	{
		files: ["**/*.js"],
		languageOptions: {
			ecmaVersion: 2023,
			sourceType: "commonjs",
			globals: {
				...globals.node,
			},
		},
		rules: {
			"no-unused-vars": [
				"error",
				{
					// Middlewares de erro do Express exigem 4 parâmetros, mesmo
					// quando `next` não é usado.
					argsIgnorePattern: "^_|^next$",
					varsIgnorePattern: "^_",
				},
			],
			// Promises não aguardadas eram uma fonte silenciosa de erros perdidos.
			"no-async-promise-executor": "error",
			"require-atomic-updates": "error",
			eqeqeq: ["error", "smart"],
			"no-console": "off",
		},
	},
	{
		/**
		 * Quality gates copiados do toolkit. Ficam em `eslint-rules/` na RAIZ,
		 * não aqui: o frontend usa as mesmas três regras, e duas cópias do mesmo
		 * código divergem na primeira atualização que alguém esquecer de repetir.
		 *
		 * Escopo `src/` só: script solto e arquivo de config não são o código
		 * que um orçamento de tamanho tem o que dizer sobre.
		 *
		 * As severidades abaixo não foram escolhidas, foram MEDIDAS. Portão que
		 * já nasce vermelho por causa de código que existia antes não é portão,
		 * é ruído que alguém desliga na primeira sexta-feira. Então regra com
		 * violação entra em "warn" com a contagem anotada, e só promove para
		 * "error" quando essa contagem chegar a zero.
		 */
		files: ["src/**/*.js"],
		plugins: { quality },
		rules: {
			/**
			 * baseline 04/12/2026: 3 arquivos — transactionController.js (652),
			 * dashboardController.js (470), models/User.js (383).
			 *
			 * Zerado em 04/12/2026, e por isso promovido a "error": teto que avisa e
			 * não impede vira mais um aviso numa lista de avisos. Os testes seguem em
			 * "warn" pelo bloco do fim do arquivo, que é o último a casar com eles.
			 */
			"quality/max-lines": ["error", { max: 350 }],
			/**
			 * DÍVIDA RASTREADA, decidida em 04/12/2026: fica em "warn" e não será
			 * zerada agora. Zerar significa criar um adaptador de log, que é
			 * funcionalidade nova num app que mexe com dinheiro — muda toda linha
			 * de log em produção e pede revisão própria, não entra de carona numa
			 * limpeza de lint. O aviso fica de propósito, como lembrete visível.
			 *
			 * baseline 04/12/2026: 18 chamadas em 5 arquivos — server.js (8),
			 * database/index.js (4), utils/mailer.js (3), config/env.js (2),
			 * middlewares/errorHandler.js (1).
			 *
			 * Não é preciosismo: sem adaptador, todo log sai como texto solto no
			 * stdout do Render — sem nível, sem id de requisição, sem como juntar
			 * duas linhas do mesmo erro. É o que falta para o Sentry do 0.4 ter
			 * contexto em vez de só a exceção.
			 *
			 * O `no-console: "off"` acima continua de propósito: quem policia
			 * console agora é esta regra, que ao contrário da do core sabe
			 * distinguir arquivo de teste de arquivo de produção.
			 *
			 * `logger` entra em inglês porque a frase da regra é em inglês e vem
			 * do arquivo copiado, que não se edita: "Use a log adapter instead
			 * of console.error()".
			 */
			"quality/no-direct-console": ["warn", { logger: "a log adapter" }],
		},
	},
	{
		// Os testes usam ESM e os globais do Vitest.
		files: ["tests/**/*.js", "vitest.config.mjs"],
		languageOptions: {
			sourceType: "module",
			globals: {
				...globals.node,
				...globals.vitest,
			},
		},
	},
	{
		/**
		 * O mesmo orçamento nos testes, em "warn" e com `includeTests`.
		 *
		 * Vem DEPOIS do bloco que liga a regra, e isso é obrigatório: para um
		 * arquivo que casa com os dois, o flat config aplica o último: um "off"
		 * ou um "warn" colocado antes seria sobrescrito sem aviso nenhum.
		 *
		 * DÍVIDA RASTREADA, decidida em 04/12/2026: fica em "warn". Quebrar
		 * arquivo de teste move fixture entre arquivos, e é onde um teste some
		 * sem ninguém notar — some do arquivo e some da suíte. O ganho é
		 * cosmético e o risco cai justo na rede que segura todo o resto.
		 *
		 * baseline 04/12/2026: 6 arquivos — invoices (810), auth (696),
		 * account (504), transactions (385), projection (360), reports (353).
		 */
		files: ["tests/**/*.js"],
		plugins: { quality },
		rules: {
			"quality/max-lines": ["warn", { max: 350, includeTests: true }],
		},
	},
];
