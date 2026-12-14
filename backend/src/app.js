const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const { corsOrigins, isTest } = require("./config/env");
const authenticate = require("./middlewares/auth");
const { errorHandler, notFoundHandler } = require("./middlewares/errorHandler");

const authRoutes = require("./routes/auth");
const categoriesRoutes = require("./routes/categories");
const transactionsRoutes = require("./routes/transactions");
const dashboardRoutes = require("./routes/dashboard");
const reportsRoutes = require("./routes/reports");
const goalsRoutes = require("./routes/goals");
const bankCardsRoutes = require("./routes/bankCards");
const accountRoutes = require("./routes/account");
const subscriptionsRoutes = require("./routes/subscriptions");
const adminRoutes = require("./routes/admin");
const { handleAsaasWebhook } = require("./controllers/subscriptionController");

const app = express();

// Necessário para o rate limiter identificar o IP real atrás de um proxy
// (Render, Railway, nginx). Confia apenas no primeiro salto.
app.set("trust proxy", 1);

// Cabeçalhos de segurança (CSP, X-Frame-Options, HSTS...). A API não serve
// HTML, então a CSP padrão do helmet não atrapalha nada.
app.use(helmet());

/**
 * CORS restrito a uma allowlist.
 *
 * MOTIVO (C5): antes era `app.use(cors())`, que libera QUALQUER origem. Somado
 * à ausência de autenticação, isso permitia que qualquer site aberto no
 * navegador do usuário lesse e apagasse os dados dele.
 *
 * As origens permitidas vêm de CORS_ORIGINS no .env.
 */
app.use(
	cors({
		origin(origin, callback) {
			// Requisições sem Origin (curl, apps mobile, health checks) passam.
			if (!origin) return callback(null, true);
			if (corsOrigins.includes(origin)) return callback(null, true);

			/**
			 * Origem não permitida: respondemos SEM os cabeçalhos de CORS, em vez
			 * de lançar um erro.
			 *
			 * Lançar aqui fazia o middleware de erro devolver 500 e registrar um
			 * stack trace a cada requisição de origem desconhecida — ou seja, um
			 * cliente qualquer conseguia poluir o log do servidor. O navegador já
			 * bloqueia a resposta pela ausência dos cabeçalhos, que é exatamente
			 * o comportamento desejado.
			 */
			return callback(null, false);
		},
		/**
		 * Sem isto, o JavaScript do frontend não enxerga o Content-Disposition.
		 * Entre origens diferentes — e em produção o site e a API são origens
		 * diferentes — o navegador só expõe uma lista curta de cabeçalhos. O
		 * download de /account/export perderia o nome real do arquivo.
		 */
		exposedHeaders: ["Content-Disposition"],
		credentials: true,
	})
);

// Limite explícito de tamanho do corpo, para não depender do padrão implícito.
app.use(express.json({ limit: "100kb" }));

// Limite global de requisições, uma rede de proteção contra abuso automatizado.
// As rotas de credenciais têm um limite bem mais apertado (ver routes/auth.js).
app.use(
	rateLimit({
		windowMs: 15 * 60 * 1000,
		max: 1000,
		standardHeaders: true,
		legacyHeaders: false,
		skip: () => isTest,
	})
);

// Health check público, útil para monitoramento e deploy.
app.get("/health", (req, res) => res.json({ status: "ok", uptime: process.uptime() }));

app.use("/auth", authRoutes);

/**
 * Webhook do Asaas: público por necessidade — quem chama é o provedor, que não
 * tem token nosso. A autenticidade é verificada dentro do handler, pelo header
 * `asaas-access-token`, e o endpoint recusa tudo enquanto esse segredo não
 * estiver configurado.
 *
 * Fica aqui em cima, e não dentro de `/subscriptions`, para que a exceção à
 * regra de "toda rota nasce protegida" seja visível neste arquivo em vez de
 * escondida num router.
 */
app.post("/webhooks/asaas", handleAsaasWebhook);

/**
 * A partir daqui, tudo exige autenticação.
 *
 * Aplicar o middleware no nível do app (e não rota a rota) garante que
 * nenhum endpoint novo nasça acidentalmente desprotegido — é seguro por padrão.
 */
app.use("/categories", authenticate, categoriesRoutes);
app.use("/transactions", authenticate, transactionsRoutes);
app.use("/dashboard", authenticate, dashboardRoutes);
app.use("/reports", authenticate, reportsRoutes);
app.use("/goals", authenticate, goalsRoutes);
app.use("/bank-cards", authenticate, bankCardsRoutes);

/**
 * Direitos do titular pela LGPD: exportar e excluir a própria conta.
 * As duas rotas têm limite de requisição próprio (ver routes/account.js).
 */
app.use("/account", authenticate, accountRoutes);
app.use("/subscriptions", authenticate, subscriptionsRoutes);

/**
 * Painel do dono. Fechado por `ADMIN_EMAILS`, que vazio desliga a rota
 * inteira — para quem não é administrador ela responde 404, e não 403.
 */
app.use("/admin", authenticate, adminRoutes);

// Precisam vir por último, nesta ordem.
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
