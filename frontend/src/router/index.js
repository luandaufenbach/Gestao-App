import { createRouter, createWebHistory } from "vue-router";
import { useAuth } from "../stores/auth";
import { trackPage } from "../services/analytics";

const routes = [
	{
		path: "/login",
		name: "login",
		// Carregamento sob demanda: a tela de login não precisa estar no bundle
		// principal, e quem já está logado nunca a baixa.
		component: () => import("../views/Login.vue"),
		meta: { public: true },
	},
	{
		path: "/forgot-password",
		name: "forgot-password",
		component: () => import("../views/ForgotPassword.vue"),
		meta: { public: true },
	},
	{
		/**
		 * Destino do link do e-mail: `${APP_URL}/reset-password?token=...`
		 * (ver backend/src/utils/mailer.js). O token vai na query string, e não
		 * no caminho, porque é assim que o mailer já monta o link.
		 */
		path: "/reset-password",
		name: "reset-password",
		component: () => import("../views/ResetPassword.vue"),
		/**
		 * `allowAuthenticated`: esta é a única rota pública que precisa funcionar
		 * COM sessão também. O link do e-mail costuma abrir no navegador onde a
		 * aba antiga segue logada; sem a exceção, o guard mandaria justamente
		 * essa pessoa para o dashboard e a troca de senha seria impossível.
		 */
		meta: { public: true, allowAuthenticated: true },
	},
	{
		/**
		 * Confirmação do e-mail pelo link da mensagem. O caminho e o nome do
		 * parâmetro vêm do mailer: `${APP_URL}/verify-email?token=...`.
		 *
		 * `allowAuthenticated` aqui não é conveniência, é o conserto. O cadastro
		 * já deixa a pessoa logada, então TODO mundo que clica neste link clica
		 * com sessão aberta; sem a exceção, o guard desviaria para o dashboard
		 * justamente quem veio confirmar. Era esse o efeito do defeito anterior,
		 * quando a rota não existia e o `catch-all` engolia o token em silêncio.
		 */
		path: "/verify-email",
		name: "verify-email",
		component: () => import("../views/VerifyEmail.vue"),
		meta: { public: true, allowAuthenticated: true },
	},
	/**
	 * Documentos legais (ROADMAP 0.7).
	 *
	 * Públicas E com `allowAuthenticated`, pela mesma razão das duas condições:
	 * o aceite do roteiro é "links acessíveis ANTES do cadastro", então elas
	 * têm de abrir sem sessão; e quem já está logado também precisa conseguir
	 * reler o que aceitou — sem a exceção, o guard desviaria essa pessoa para o
	 * dashboard, e o link viraria um beco.
	 *
	 * Caminhos em inglês para acompanhar os das outras rotas (`/forgot-password`,
	 * `/reset-password`, `/design-system`); o que o usuário lê é o rótulo do
	 * link, em português.
	 */
	{
		path: "/terms",
		name: "terms",
		component: () => import("../views/Terms.vue"),
		meta: { public: true, allowAuthenticated: true },
	},
	{
		path: "/privacy",
		name: "privacy",
		component: () => import("../views/Privacy.vue"),
		meta: { public: true, allowAuthenticated: true },
	},
	/**
	 * A raiz é a página de apresentação, não mais um redirecionamento.
	 *
	 * Antes era `redirect: "/dashboard"`, e como o dashboard é privado, o guard
	 * mandava todo visitante sem sessão para `/login`. Quem chegasse por um
	 * anúncio era recebido por um formulário pedindo a senha de uma conta que
	 * ainda não existia.
	 *
	 * `public` SEM `allowAuthenticated` é deliberado: o guard já desvia quem tem
	 * sessão para `/dashboard`, então quem usa o app não perde a raiz e esta
	 * página não precisa saber nada sobre autenticação.
	 */
	{
		path: "/",
		name: "landing",
		component: () => import("../views/Landing.vue"),
		meta: { public: true },
	},
	{
		path: "/dashboard",
		name: "dashboard",
		component: () => import("../views/Dashboard.vue"),
	},
	{
		path: "/transactions",
		name: "transactions",
		component: () => import("../views/Transactions.vue"),
	},
	{
		path: "/goals",
		name: "goals",
		component: () => import("../views/Goals.vue"),
	},
	{
		path: "/projection",
		name: "projection",
		component: () => import("../views/Projection.vue"),
	},
	{
		/**
		 * Relatórios de 3 a 12 meses (ROADMAP 1.2). Protegida, como toda rota
		 * que não declara `meta.public`.
		 */
		path: "/reports",
		name: "reports",
		component: () => import("../views/Reports.vue"),
	},
	{
		/**
		 * Planos e assinatura (ROADMAP 2.2). É o destino do aviso de recurso
		 * pago: sem ela, a recusa de 402 não teria para onde apontar.
		 */
		path: "/plans",
		name: "plans",
		component: () => import("../views/Plans.vue"),
	},
	{
		// Exportar e excluir os próprios dados (ROADMAP 0.6). Protegida, como
		// toda rota que não declara `meta.public`.
		path: "/account",
		name: "account",
		component: () => import("../views/Account.vue"),
		// Sem botão de criar na barra inferior: ver `showFab` em GaTabBar.vue.
		meta: { hideFab: true },
	},
	{
		/**
		 * Painel do dono. `meta.admin` faz o guard desviar quem não é — mas quem
		 * MANDA é o servidor: `GET /admin/overview` responde 404 para quem não
		 * está em `ADMIN_EMAILS`. O guard aqui é conveniência, para a tela não
		 * abrir e mostrar um erro; a segurança nunca mora no router.
		 */
		path: "/admin",
		name: "admin",
		component: () => import("../views/Admin.vue"),
		meta: { admin: true, hideFab: true },
	},
	// Antes, uma URL inexistente renderizava uma página em branco sem aviso.
	// Precisa ser a ÚLTIMA rota: ela casa com qualquer caminho.
	{
		path: "/:pathMatch(.*)*",
		redirect: "/dashboard",
	},
];

/**
 * Amostra da fundação do design system (ROADMAP 1.3). SÓ EM DESENVOLVIMENTO.
 *
 * Não aparece em nenhum menu: é página de conferência, chegada só por URL.
 * Pública e com `allowAuthenticated` porque precisa abrir dos dois jeitos —
 * sem sessão, para olhar a fundação sem backend nenhum, e com sessão, sem que
 * o guard desvie para o dashboard.
 *
 * ── Por que não vai para produção ────────────────────────────────────────
 *
 * O `vite-plugin-pwa` PRÉ-CARREGA todo chunk do build. Medido no `dist/sw.js`:
 * `DesignSystem-*.js` e `DesignSystem-*.css` estavam na lista, ou seja, todo
 * usuário com o app instalado baixava a página interna de conferência.
 *
 * O `import()` fica dentro do `if` de propósito: o Vite troca
 * `import.meta.env.DEV` por `false` no build, o ramo morre e o Rollup não gera
 * o chunk. Mover a rota para fora do array também importa — ela tem que entrar
 * ANTES do catch-all, senão `/design-system` cairia no redirect do dashboard.
 */
if (import.meta.env.DEV) {
	routes.splice(routes.length - 1, 0, {
		path: "/design-system",
		name: "design-system",
		component: () => import("../views/DesignSystem.vue"),
		meta: { public: true, allowAuthenticated: true },
	});
}

const router = createRouter({
	history: createWebHistory(),
	routes,
});

/**
 * Guard de autenticação.
 *
 * Rotas são protegidas por padrão: só passam sem sessão as que declaram
 * `meta.public`. Assim, uma rota nova nasce protegida, e não o contrário.
 */
router.beforeEach(async (to) => {
	const { isAuthenticated, initialized, restoreSession, user } = useAuth();

	// Na primeira navegação, revalida o token guardado no localStorage.
	if (!initialized.value) {
		await restoreSession();
	}

	if (to.meta.public) {
		// Quem já está logado não precisa ver a tela de login — exceto nas rotas
		// que valem com e sem sessão (ver `allowAuthenticated` em /reset-password).
		if (to.meta.allowAuthenticated) return true;

		return isAuthenticated.value ? { path: "/dashboard" } : true;
	}

	if (!isAuthenticated.value) {
		// Guarda o destino para retomar depois do login.
		return { path: "/login", query: to.fullPath !== "/" ? { redirect: to.fullPath } : {} };
	}

	/**
	 * Painel do dono: quem não é administrador é mandado ao dashboard.
	 *
	 * Desvia em vez de mostrar "acesso negado" pelo mesmo motivo do 404 no
	 * servidor (ver middlewares/requireAdmin.js): uma tela de negativa confirma
	 * que a rota existe e que guarda algo.
	 */
	if (to.meta.admin && !user.value?.isAdmin) {
		return { path: "/dashboard" };
	}

	return true;
});

/**
 * Primeiro passo do funil: a visita.
 *
 * Manda `to.path`, não `to.fullPath`. A diferença não é estética — o fullPath
 * de /reset-password e /verify-email carrega o token na query, e ele não pode
 * sair do navegador (ver `stripQuery` em services/analytics.js).
 */
router.afterEach((to) => {
	trackPage(to.path);
});

export default router;
