const mongoose = require("mongoose");

const Transaction = require("../models/Transaction");
const Category = require("../models/Category");
const BankCard = require("../models/BankCard");
const Goal = require("../models/Goal");
const AppError = require("../utils/AppError");
const { cycleForPurchase, shiftCycle } = require("../utils/invoiceCycle");

/**
 * As regras que um lançamento tem de satisfazer antes de ser gravado.
 *
 * ── Por que saiu do controller ────────────────────────────────────────────
 *
 * Nada aqui fala HTTP: não lê `req`, não escreve `res` e não conhece rota.
 * São as invariantes do domínio — a quem a categoria pertence, se a compra
 * no crédito tem cartão, se o resgate cabe na reserva, em que fatura cada
 * parcela cai. Moravam no `transactionController.js` só por proximidade, e
 * eram 214 das 651 linhas dele.
 *
 * A camada já existia: `invoiceService`, `recurringService` e `paidAccess`
 * fazem o mesmo papel para os outros recursos.
 *
 * ── O que cada `assert*` promete ──────────────────────────────────────────
 *
 * Ou passa em silêncio, ou lança `AppError`. Nenhuma devolve booleano: um
 * booleano ignorado por engano deixaria a gravação seguir, e aqui seguir
 * significa dinheiro gravado errado.
 */

const EXPENSE_TYPES = ["debit", "credit"];
const isExpenseType = (type) => EXPENSE_TYPES.includes(type);

/**
 * Confirma que a categoria existe E pertence ao usuário.
 *
 * BUG CORRIGIDO (C6 — regex injection): a versão anterior buscava com
 *   { $regex: `^${category}$`, $options: "i" }
 * montando um regex a partir de texto cru do cliente. Com category = ".*"
 * qualquer categoria dava match; com "(" a query estourava com erro de sintaxe
 * de regex (500); e padrões aninhados abriam espaço para ReDoS.
 *
 * Agora a categoria é um ObjectId (A7) e a busca é por igualdade — não há
 * string interpolada em lugar nenhum.
 */
async function resolveCategory(categoryId, userId) {
	if (!categoryId) return null;

	const category = await Category.findOne({ _id: categoryId, user: userId }).select("_id").lean();

	if (!category) {
		throw AppError.badRequest("Categoria não encontrada");
	}
	return category._id;
}

/**
 * Mesma checagem de posse para o cartão vinculado.
 *
 * `mustBeCredit` é usado nas compras parceladas/no crédito: vincular a compra a
 * um cartão de débito faria a fatura procurá-la num cartão que não tem fatura.
 *
 * Devolve o documento, e não só o `_id`, porque as parcelas precisam do ciclo
 * do cartão (`closingDay`/`dueDay`) para gravar em qual fatura caem.
 */
async function resolveBankCard(bankCardId, userId, { mustBeCredit = false } = {}) {
	if (!bankCardId) return null;

	const card = await BankCard.findOne({ _id: bankCardId, user: userId })
		.select("_id type closingDay dueDay")
		.lean();

	if (!card) {
		throw AppError.badRequest("Cartão não encontrado");
	}
	if (mustBeCredit && card.type !== "credit") {
		throw AppError.badRequest("Compras no crédito precisam de um cartão de crédito");
	}
	return card;
}

/**
 * Em qual fatura cai cada parcela de uma compra parcelada.
 *
 * A primeira sai da data da compra; as seguintes são a aritmética de mês sobre
 * a chave do ciclo, NÃO o ciclo recalculado a partir da data de cada parcela.
 *
 * BUG CORRIGIDO (parcela voltando para a fatura anterior): a data da parcela é
 * encurtada nos meses curtos — 31/01 + 1 mês = 28/02 — e o dia encurtado pode
 * cair exatamente no fechamento do ciclo que a parcela anterior já ocupa. Num
 * cartão que fecha dia 28, uma compra de 31/01 em 3x punha as parcelas 1 e 2
 * na fatura de março e deixava abril vazia.
 *
 * Cartão sem fechamento configurado não monta fatura nenhuma: devolve null em
 * todas as posições e as parcelas seguem sendo localizadas pela data.
 */
function installmentCycles(startDate, count, card) {
	if (!startDate || !card || card.closingDay == null || card.dueDay == null) {
		return Array.from({ length: count }, () => null);
	}

	const first = cycleForPurchase(startDate, card).cycle;

	return Array.from({ length: count }, (_, index) => shiftCycle(first, index));
}

/**
 * Mesma checagem de posse para a meta de destino da reserva.
 */
async function resolveGoal(goalId, userId) {
	if (!goalId) return null;

	const goal = await Goal.findOne({ _id: goalId, user: userId }).select("_id").lean();

	if (!goal) {
		throw AppError.badRequest("Meta não encontrada");
	}
	return goal._id;
}

/** Quanto a transação soma (guardar) ou tira (resgatar) do progresso da meta. */
function goalDelta(type, valueInCents) {
	if (type === "savings") return valueInCents;
	if (type === "withdrawal") return -valueInCents;
	return 0;
}

/**
 * Move o progresso da meta.
 *
 * A meta é a caixinha com nome: o dinheiro continua na mesma reserva, a meta
 * só registra quanto dela está reservado para aquele objetivo. Por isso o
 * total guardado do dashboard não muda em nada com este vínculo — ele segue
 * saindo de savings menos withdrawal, com ou sem meta.
 *
 * O $max com 0 é um piso: resgatar de uma meta mais do que ela acumulou zera o
 * progresso em vez de deixá-lo negativo. E o update é por pipeline, não um
 * read-modify-write em JS, para que leitura e escrita aconteçam no mesmo
 * comando — dois lançamentos simultâneos não se sobrescrevem.
 */
async function applyGoalDelta(goalId, userId, deltaInCents) {
	if (!goalId || !deltaInCents) return;

	await Goal.updateOne(
		{ _id: goalId, user: userId },
		[
			{
				$set: {
					currentAmountInCents: {
						$max: [0, { $add: ["$currentAmountInCents", deltaInCents] }],
					},
				},
			},
		],
		// O Mongoose 9 exige a flag para aceitar um array como update; sem ela o
		// pipeline é recusado em runtime.
		{ updatePipeline: true }
	);
}

/**
 * Valida um pagamento de fatura.
 *
 * O cartão precisa ser de crédito E ter o ciclo configurado — sem os dias de
 * fechamento e vencimento não existe fatura para pagar.
 */
async function assertInvoicePaymentIsValid(bankCardId, userId) {
	const card = await BankCard.findOne({ _id: bankCardId, user: userId });

	if (!card) {
		throw AppError.badRequest("Cartão não encontrado");
	}
	if (card.type !== "credit") {
		throw AppError.badRequest("Apenas cartões de crédito têm fatura");
	}
	if (!card.hasInvoiceCycle()) {
		throw AppError.badRequest(
			"Configure o dia de fechamento e o de vencimento do cartão antes de registrar pagamentos."
		);
	}

	return card;
}

/**
 * Saldo atual da reserva: tudo que foi guardado menos tudo que foi resgatado.
 *
 * @param {string} userId
 * @param {string} [excludeId] - Transação a ignorar. Usado na edição, para que a
 *   própria transação sendo alterada não conte no saldo contra o qual ela é
 *   validada.
 */
async function getNetSavings(userId, excludeId) {
	const match = {
		user: new mongoose.Types.ObjectId(String(userId)),
		type: { $in: ["savings", "withdrawal"] },
	};

	if (excludeId) {
		match._id = { $ne: new mongoose.Types.ObjectId(String(excludeId)) };
	}

	const [result] = await Transaction.aggregate([
		{ $match: match },
		{
			$group: {
				_id: null,
				total: {
					$sum: {
						$cond: [
							{ $eq: ["$type", "savings"] },
							"$valueInCents",
							{ $multiply: ["$valueInCents", -1] },
						],
					},
				},
			},
		},
	]);

	return result?.total ?? 0;
}

const formatCents = (cents) =>
	(cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/**
 * Impede resgatar mais do que existe guardado.
 *
 * Sem isso o saldo da reserva ficaria negativo, o que não significa nada: você
 * não pode tirar da poupança dinheiro que nunca colocou. Melhor recusar na hora,
 * com o valor disponível na mensagem, do que exibir um número sem sentido.
 */
async function assertWithdrawalIsCovered(userId, valueInCents, excludeId) {
	const available = await getNetSavings(userId, excludeId);

	if (valueInCents > available) {
		throw AppError.badRequest(
			`Você tem ${formatCents(available)} guardado e está tentando resgatar ${formatCents(
				valueInCents
			)}.`
		);
	}
}

module.exports = {
	isExpenseType,
	resolveCategory,
	resolveBankCard,
	resolveGoal,
	installmentCycles,
	goalDelta,
	applyGoalDelta,
	assertInvoicePaymentIsValid,
	assertWithdrawalIsCovered,
};
