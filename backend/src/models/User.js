const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { PLAN_IDS } = require("../config/plans");
const { paywallStartsAt, adminEmails } = require("../config/env");
const emailedTokens = require("./plugins/emailedTokens");

/**
 * Dias de cortesia para quem já usava o app antes do paywall.
 *
 * Sessenta e não sete: o que se vende aqui é a leitura do HISTÓRICO — projeção
 * e relatórios de meses. Prazo curto mostraria gráfico vazio para quem acabou
 * de chegar; para quem já tem meses lançados, dois meses são tempo de ver o
 * valor em dois fechamentos de fatura e decidir sem pressa.
 */
const GRACE_DAYS = 60;

const SALT_ROUNDS = 12;

const UserSchema = new mongoose.Schema(
	{
		name: {
			type: String,
			required: [true, "Nome é obrigatório"],
			trim: true,
			maxlength: 120,
		},
		email: {
			type: String,
			required: [true, "E-mail é obrigatório"],
			unique: true,
			trim: true,
			lowercase: true,
			maxlength: 254,
		},
		passwordHash: {
			type: String,
			required: true,
			// Nunca retorna o hash em consultas, a menos que pedido explicitamente
			// com .select("+passwordHash"). Protege contra vazamento acidental
			// em qualquer res.json(user).
			select: false,
		},
		/**
		 * Estado da assinatura (ROADMAP 2.1).
		 *
		 * Três campos e não um: o plano diz O QUE a pessoa comprou, o status diz
		 * SE vale agora, e a validade diz ATÉ QUANDO. Juntar isso num booleano
		 * `isPro` parece mais simples até o primeiro pagamento atrasado, quando
		 * não há onde guardar "era pro, venceu ontem, ainda dá para renovar sem
		 * perder nada".
		 *
		 * Quem decide o acesso é `hasPaidAccess()`, nunca a leitura direta de um
		 * destes campos — ver a regra lá.
		 */
		subscription: {
			plan: {
				type: String,
				// A lista vem do catálogo: plano novo não pode exigir que alguém
				// lembre de editar o enum aqui também.
				enum: PLAN_IDS,
				default: "free",
			},
			status: {
				type: String,
				enum: ["none", "trialing", "active", "past_due", "canceled"],
				default: "none",
			},
			/** Fim do período pago ou do teste. Nulo = não há período em curso. */
			validUntil: {
				type: Date,
				default: null,
			},

			/**
			 * Ids do Asaas (ROADMAP 2.2).
			 *
			 * Guardados porque o webhook chega identificando a assinatura, não o
			 * usuário: sem `subscriptionId` indexado não há como saber de quem é o
			 * pagamento. O `customerId` evita recriar cliente a cada tentativa — a
			 * API do Asaas aceita duplicados sem reclamar, e duplicar cliente
			 * espalha o histórico de cobrança da mesma pessoa em dois cadastros.
			 *
			 * O CPF em si NÃO fica aqui: ele vai para o Asaas e só. Guardá-lo
			 * seria assumir a guarda de um dado sensível que não usamos para nada.
			 */
			customerId: {
				type: String,
				default: null,
			},
			subscriptionId: {
				type: String,
				default: null,
			},

			/**
			 * Cobranças que já concederam dias de acesso.
			 *
			 * Guarda id de COBRANÇA (`pay_...`), não de evento. A unicidade do
			 * `_id` em `WebhookEvent` impede aplicar o mesmo evento duas vezes,
			 * mas não dois eventos diferentes da mesma cobrança: o Asaas emite
			 * `PAYMENT_CONFIRMED` (pago) e depois `PAYMENT_RECEIVED` (saldo
			 * creditado), com ids distintos. Sem esta lista, uma mensalidade
			 * paga concederia 62 dias.
			 *
			 * Só as últimas cobranças, não o histórico: o que precisa ser
			 * reconhecido é o que ainda pode ser reentregue, e a janela de
			 * retentativa do provedor é de 14 dias. O histórico completo vive
			 * em `WebhookEvent`.
			 */
			creditedPaymentIds: {
				type: [String],
				default: [],
			},
		},
	},
	{ timestamps: true }
);

UserSchema.plugin(emailedTokens);

/**
 * Varredura de vencimento: quem está em teste ou ativo e já passou da validade.
 *
 * O filtro parcial deixa de fora todo usuário do plano grátis, que nunca tem
 * `validUntil` — e que é a maior parte da base, por desenho.
 */
UserSchema.index(
	{ "subscription.status": 1, "subscription.validUntil": 1 },
	{ partialFilterExpression: { "subscription.validUntil": { $type: "date" } } }
);

/**
 * Busca do webhook: o Asaas notifica identificando a assinatura, nunca o
 * usuário. Único porque uma assinatura pertence a uma conta só — se duas
 * contas apontarem para a mesma, o pagamento de uma liberaria a outra.
 */
UserSchema.index(
	{ "subscription.subscriptionId": 1 },
	{
		unique: true,
		partialFilterExpression: { "subscription.subscriptionId": { $type: "string" } },
	}
);

/**
 * A ÚNICA regra de acesso pago. Todo o resto do código pergunta aqui.
 *
 * Vale quando o período em curso ainda não venceu. `past_due` e `canceled`
 * continuam valendo até a data combinada: quem pagou o mês tem o mês, mesmo
 * que a renovação falhe ou que o cancelamento seja pedido no dia 2.
 *
 * Sem `validUntil` não há acesso pago — é o estado de quem nunca assinou.
 */
/**
 * Até quando este usuário tem cortesia por ser anterior ao paywall, ou `null`.
 *
 * Separado de `hasPaidAccess` de propósito: quem está na cortesia NÃO tem
 * assinatura. Misturar os dois faria a tela de planos anunciar "Pro ativo até"
 * sem data nenhuma, e faria o app achar que já recebeu um dinheiro que nunca
 * entrou.
 */
UserSchema.methods.grandfatheredUntil = function grandfatheredUntil() {
	if (!paywallStartsAt) return null;
	if (!this.createdAt || this.createdAt >= paywallStartsAt) return null;

	const fim = new Date(paywallStartsAt);
	fim.setUTCDate(fim.getUTCDate() + GRACE_DAYS);

	return fim;
};

/**
 * A pergunta que os recursos pagos fazem: posso abrir isto para esta pessoa?
 *
 * É a soma de "pagou" com "é de antes do paywall e ainda está na cortesia".
 * Todo portão de recurso pago pergunta AQUI; `hasPaidAccess` responde outra
 * coisa — se existe assinatura em dia — e serve para a tela de planos.
 */
UserSchema.methods.mayUsePaidFeatures = function mayUsePaidFeatures(now = new Date()) {
	if (this.hasPaidAccess(now)) return true;

	const cortesia = this.grandfatheredUntil();

	return Boolean(cortesia && cortesia > now);
};

UserSchema.methods.hasPaidAccess = function hasPaidAccess(now = new Date()) {
	const { status, validUntil } = this.subscription ?? {};
	if (!validUntil) return false;
	if (status === "none") return false;
	return validUntil.getTime() > now.getTime();
};

/**
 * Define a senha do usuário já aplicando o hash.
 * Concentrar o hashing aqui garante que nenhum controller grave senha em claro.
 */
UserSchema.methods.setPassword = async function setPassword(plainPassword) {
	this.passwordHash = await bcrypt.hash(plainPassword, SALT_ROUNDS);
};

/** Compara uma senha em claro com o hash armazenado. */
UserSchema.methods.verifyPassword = function verifyPassword(plainPassword) {
	if (!this.passwordHash) return Promise.resolve(false);
	return bcrypt.compare(plainPassword, this.passwordHash);
};

/** Representação segura para enviar ao cliente. */
UserSchema.methods.toPublicJSON = function toPublicJSON() {
	return {
		id: this._id,
		name: this.name,
		email: this.email,
		createdAt: this.createdAt,
		/**
		 * O booleano é o que a interface consome; a data vai junto para que ela
		 * possa dizer desde quando, sem uma segunda rota.
		 *
		 * Usuário criado antes deste campo existir não tem `emailVerifiedAt` no
		 * documento, então aqui ele vira `false`/`null` — e NÃO perde acesso a
		 * nada por isso: nenhuma rota recusa por falta de verificação. Ver a nota
		 * de compatibilidade em controllers/authController.js.
		 */
		subscription: {
			plan: this.subscription?.plan ?? "free",
			status: this.subscription?.status ?? "none",
			validUntil: this.subscription?.validUntil ?? null,
			// A interface não deve repetir a regra de acesso: ela pergunta e pronto.
			hasPaidAccess: this.hasPaidAccess(),
		},
		/**
		 * Se esta conta abre o painel do dono (ver middlewares/requireAdmin.js).
		 *
		 * Vai no payload para que a interface não precise SONDAR a rota para
		 * descobrir — um 404 de teste a cada carregamento, só para decidir se
		 * mostra um item de menu. Para todo mundo isto é `false`, e saber que
		 * não se é administrador não informa nada a ninguém.
		 *
		 * Depende de `email` estar na projeção: numa consulta que o omita vira
		 * `false`, que é o lado seguro de errar.
		 */
		isAdmin: Boolean(this.email && adminEmails.includes(this.email)),
		emailVerified: this.isEmailVerified(),
		emailVerifiedAt: this.emailVerifiedAt ?? null,
	};
};

module.exports = mongoose.model("User", UserSchema);
