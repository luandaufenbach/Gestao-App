const User = require("../models/User");
const Transaction = require("../models/Transaction");
const { PLANS, findPlan } = require("../config/plans");
const { lerAnalytics } = require("../services/posthogAnalytics");
const asyncHandler = require("../utils/asyncHandler");

/**
 * Painel do dono: uma leitura só, da operação inteira.
 *
 * ── Por que carrega os usuários em vez de agregar no banco ────────────────
 *
 * Quem responde "esta assinatura vale agora?" é `user.hasPaidAccess()`, e quem
 * responde "esta pessoa está na cortesia?" é `user.grandfatheredUntil()`. Essas
 * regras têm sutileza: `past_due` e `canceled` continuam valendo até a data
 * combinada, e a cortesia depende de `createdAt` contra o início do paywall.
 * Reescrevê-las em `$expr` criaria uma SEGUNDA definição de assinatura válida,
 * que passaria a divergir da primeira no dia em que uma das duas mudasse — e
 * divergiria em silêncio, num painel que ninguém confere contra o banco.
 *
 * O próprio model avisa: "Quem decide o acesso é `hasPaidAccess()`, nunca a
 * leitura direta de um destes campos".
 *
 * O preço é carregar a coleção de usuários inteira a cada abertura do painel.
 * Na base atual isso é irrelevante. Quando passar de alguns milhares, o caminho
 * é paginar a LISTA de assinantes e mover só os TOTAIS para uma agregação —
 * nunca duplicar a regra de acesso aqui.
 */

/** Janela que define conta ativa: lançou alguma coisa nos últimos 30 dias. */
const DIAS_DE_ATIVIDADE = 30;

/** Janela do alerta de vencimento, em dias. */
const DIAS_DE_AVISO = 7;

/**
 * Quantas vezes por ano cada ciclo cobra.
 *
 * Mapa explícito, e não conta sobre `daysPerCycle`: 366/31 daria 11,8 e não 12.
 * Ciclo novo no catálogo (semanal, trimestral) precisa entrar AQUI também, ou a
 * receita do plano fica fora da soma — por isso o `?? null` abaixo, que deixa o
 * plano desconhecido de fora em vez de contá-lo errado.
 */
const CICLOS_POR_ANO = { MONTHLY: 12, YEARLY: 1 };

/** Campos da lista de assinantes. Allowlist: campo novo falta, não vaza. */
const comoResumo = (user) => ({
	id: user._id,
	name: user.name,
	email: user.email,
	plan: user.subscription?.plan ?? "free",
	status: user.subscription?.status ?? "none",
	validUntil: user.subscription?.validUntil ?? null,
	createdAt: user.createdAt,
});

const diasAtras = (dias, agora) => new Date(agora.getTime() - dias * 24 * 60 * 60 * 1000);
const diasAFrente = (dias, agora) => new Date(agora.getTime() + dias * 24 * 60 * 60 * 1000);

const getOverview = asyncHandler(async (req, res) => {
	const agora = new Date();

	/**
	 * `select` explícito: o painel não precisa dos ids do Asaas nem da lista de
	 * cobranças já creditadas. São chaves de outro sistema e de nada servem numa
	 * visão geral — trazê-las só aumentaria o estrago de um vazamento deste
	 * endpoint.
	 */
	const users = await User.find()
		.select(
			"name email createdAt subscription.plan subscription.status subscription.validUntil"
		)
		.sort({ createdAt: -1 });

	const porStatus = {};
	const porPlano = {};
	let comAcessoPago = 0;
	let emCortesia = 0;
	let receitaAnualizadaInCents = 0;
	const assinantes = [];
	const vencendo = [];

	const limiteDeAviso = diasAFrente(DIAS_DE_AVISO, agora);

	for (const user of users) {
		const plano = user.subscription?.plan ?? "free";
		const status = user.subscription?.status ?? "none";

		porPlano[plano] = (porPlano[plano] ?? 0) + 1;
		porStatus[status] = (porStatus[status] ?? 0) + 1;

		const temAcesso = user.hasPaidAccess(agora);

		if (temAcesso) {
			comAcessoPago += 1;
			assinantes.push(comoResumo(user));

			const validUntil = user.subscription?.validUntil;
			if (validUntil && validUntil <= limiteDeAviso) {
				vencendo.push(comoResumo(user));
			}
		}

		/**
		 * Cortesia é contada à parte de propósito: quem está nela NÃO assinou.
		 * Somar os dois faria o painel anunciar receita que nunca entrou — é a
		 * mesma confusão que `grandfatheredUntil()` existe para evitar.
		 */
		const cortesia = user.grandfatheredUntil();
		if (!temAcesso && cortesia && cortesia > agora) {
			emCortesia += 1;
		}

		/**
		 * Receita recorrente conta só `active`. `trialing` ainda não pagou,
		 * `past_due` falhou a renovação e `canceled` não renova — os três têm
		 * acesso, e nenhum dos três é dinheiro previsto para o próximo ciclo.
		 */
		if (status === "active") {
			const catalogo = findPlan(plano);
			const ciclos = catalogo ? (CICLOS_POR_ANO[catalogo.cycle] ?? null) : null;

			if (ciclos !== null) {
				receitaAnualizadaInCents += catalogo.priceInCents * ciclos;
			}
		}
	}

	/**
	 * `distinct` e não `countDocuments`: a pergunta é quantas PESSOAS lançaram,
	 * não quantos lançamentos houve — quem registrou trinta compras num sábado é
	 * uma conta ativa, não trinta.
	 *
	 * Pelo `createdAt` e não pelo `date`: `date` é a data do GASTO, que em compra
	 * parcelada e em projeção aponta para o futuro. Atividade é quando a pessoa
	 * abriu o app e digitou, que é o que `createdAt` guarda.
	 */
	const ativos = await Transaction.distinct("user", {
		createdAt: { $gte: diasAtras(DIAS_DE_ATIVIDADE, agora) },
	});

	return res.json({
		geradoEm: agora,
		contas: {
			total: users.length,
			novasEm7Dias: users.filter((u) => u.createdAt >= diasAtras(7, agora)).length,
			novasEm30Dias: users.filter((u) => u.createdAt >= diasAtras(30, agora)).length,
			ativasEm30Dias: ativos.length,
		},
		assinaturas: {
			comAcessoPago,
			emCortesia,
			porStatus,
			porPlano,
			/**
			 * Anualizada e não mensal: 17900/12 não é inteiro, e dinheiro aqui é
			 * inteiro em centavos. A divisão por 12, se a tela quiser mostrar
			 * média mensal, acontece na exibição — como toda conversão de dinheiro
			 * neste projeto.
			 */
			receitaAnualizadaInCents,
		},
		vencendoEm7Dias: vencendo,
		assinantes,
		catalogo: Object.values(PLANS).map(({ id, name, priceInCents, cycle }) => ({
			id,
			name,
			priceInCents,
			cycle,
		})),
	});
});

/**
 * Medição de uso, lida do PostHog (`GET /admin/analytics`).
 *
 * Endpoint SEPARADO do `/overview`, de propósito. O overview é uma leitura do
 * Mongo e responde em milissegundos; isto são cinco idas a um servidor nos
 * Estados Unidos. Juntos, uma lentidão ou uma queda do PostHog deixaria o dono
 * sem ver a própria operação — que é a parte que importa e não depende dele.
 *
 * Falha de terceiro não vira 500: a tela recebe `{ erro }` e mostra o aviso no
 * lugar do bloco, com o resto do painel intacto. O `console.error` fica porque
 * é o único rastro de uma chave errada ou vencida.
 */
const getAnalytics = asyncHandler(async (req, res) => {
	try {
		res.json(await lerAnalytics());
	} catch (e) {
		console.error("Painel: falha ao ler o PostHog —", e.message);
		res.json({ configurado: true, erro: "Não deu para ler o PostHog agora." });
	}
});

module.exports = { getOverview, getAnalytics };
