const crypto = require("node:crypto");
const mongoose = require("mongoose");

const Transaction = require("../models/Transaction");
const { SAVINGS_TYPES } = require("../models/Transaction");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { getMonthRangeUTC, normalizeToUTCDay, addMonthsUTC } = require("../utils/date");
const { cycleForPurchase, cycleLabel } = require("../utils/invoiceCycle");
const { splitIntoInstallments } = require("../utils/money");
const {
	isExpenseType,
	resolveCategory,
	resolveBankCard,
	resolveGoal,
	installmentCycles,
	goalDelta,
	applyGoalDelta,
	assertInvoicePaymentIsValid,
	assertWithdrawalIsCovered,
} = require("../services/transactionService");
const { updateTransactionForUser } = require("../services/transactionUpdate");

const listTransactions = asyncHandler(async (req, res) => {
	const { year, month, type, category, limit } = req.validatedQuery;

	// Toda consulta é obrigatoriamente escopada pelo usuário autenticado (C5).
	const query = { user: req.userId };

	if (year || month) {
		const { start, end } = getMonthRangeUTC(year, month);
		query.date = { $gte: start, $lte: end };
	}
	if (type) query.type = type;
	if (category) query.category = category;

	const transactions = await Transaction.find(query)
		.populate("category", "name color icon")
		// closingDay e dueDay entram na projeção porque a fatura de cada compra é
		// calculada a partir deles, logo abaixo.
		.populate("bankCard", "name bank lastFourDigits color closingDay dueDay")
		.populate("goal", "name color")
		.sort({ date: -1, createdAt: -1 })
		// Teto padrão: antes a rota devolvia a coleção inteira sem limite algum,
		// o que degrada linearmente conforme o histórico cresce (escalabilidade).
		.limit(limit ?? 500)
		.lean();

	return res.json(transactions.map(withInvoice));
});

/**
 * Diz em qual fatura a compra caiu.
 *
 * MOTIVO: a fatura é nomeada pelo mês do VENCIMENTO, não pelo da compra — uma
 * compra de 28 de setembro pode aparecer na "fatura de novembro" e estar
 * certa. Sem a tela dizer isso, o usuário não tem como distinguir a regra
 * funcionando de um lançamento no lugar errado, e um erro de fatura passa
 * despercebido até a cobrança chegar.
 *
 * O cálculo mora AQUI e não no frontend de propósito. Esta regra já causou
 * dois bugs (ver CLAUDE.md); tê-la em dois lugares seria o convite ao terceiro,
 * e o sintoma seria a tela dizendo uma fatura e a cobrança usando outra.
 *
 * `invoiceCycle` gravado tem precedência sobre o cálculo pela data: nas compras
 * parceladas é ele que corrige o encurtamento de dia nos meses curtos.
 */
function withInvoice(transaction) {
	const card = transaction.bankCard;

	if (transaction.type !== "credit" || card?.closingDay == null || card?.dueDay == null) {
		return transaction;
	}

	const cycle = transaction.invoiceCycle ?? cycleForPurchase(transaction.date, card).cycle;

	return { ...transaction, invoiceCycle: cycle, invoiceLabel: cycleLabel(cycle) };
}

const createTransaction = asyncHandler(async (req, res) => {
	const { type, description, totalValueInCents, date, installments } = req.body;
	const userId = req.userId;

	const categoryId = isExpenseType(type)
		? await resolveCategory(req.body.category, userId)
		: null;
	const card = await resolveBankCard(req.body.bankCard, userId, {
		mustBeCredit: type === "credit",
	});
	const bankCardId = card?._id ?? null;
	// Guardar sem meta é o caso comum: o dinheiro vai para a reserva geral.
	const goalId = SAVINGS_TYPES.includes(type) ? await resolveGoal(req.body.goal, userId) : null;

	if (type === "withdrawal") {
		await assertWithdrawalIsCovered(userId, totalValueInCents);
	}

	if (type === "invoice_payment") {
		await assertInvoicePaymentIsValid(bankCardId, userId);
	}

	// Ancora a data em meia-noite UTC para que o dia gravado seja exatamente
	// o dia escolhido pelo usuário, em qualquer fuso de servidor (C2).
	const startDate = normalizeToUTCDay(date);
	if (!startDate) {
		throw AppError.badRequest("Data inválida");
	}

	const base = {
		user: userId,
		type,
		description,
		category: categoryId,
		bankCard: bankCardId,
		goal: goalId,
		// Só pagamentos de fatura carregam ciclo; o validador já garante isso.
		invoiceCycle: type === "invoice_payment" ? req.body.invoiceCycle : null,
	};

	// Caminho simples: transação à vista.
	if (installments === 1) {
		const created = await Transaction.create({
			...base,
			valueInCents: totalValueInCents,
			date: startDate,
			// À vista, o total da compra é o próprio valor da transação.
			installment: { total: 1, current: 1, totalValueInCents },
			installmentGroupId: null,
		});

		await applyGoalDelta(goalId, userId, goalDelta(type, totalValueInCents));

		return res.status(201).json(created);
	}

	/**
	 * Compra parcelada.
	 *
	 * BUG CORRIGIDO (C7): antes o valor de cada parcela era `value / total`,
	 * gravando dízimas (R$100 em 3x = 33.333333333333336) e a soma das parcelas
	 * nunca fechava com o total. splitIntoInstallments distribui o resto em
	 * centavos inteiros, garantindo soma exata.
	 *
	 * BUG CORRIGIDO (C4): o loop anterior fazia N awaits sequenciais de create().
	 * insertMany é uma única ida ao banco.
	 */
	/**
	 * Daqui para baixo não há meta a acertar: só compras no crédito podem ser
	 * parceladas (o validador recusa o resto), e crédito não aceita meta.
	 */
	const parcels = splitIntoInstallments(totalValueInCents, installments);
	const installmentGroupId = crypto.randomUUID();
	const cycles = installmentCycles(startDate, installments, card);

	const documents = parcels.map((valueInCents, index) => ({
		...base,
		valueInCents,
		// addMonthsUTC trata o estouro de dia: 31/01 + 1 mês vira 28/02,
		// e não 03/03 como faria o setMonth() nativo.
		date: addMonthsUTC(startDate, index),
		// E porque a data é encurtada, ela não serve para dizer em que fatura a
		// parcela cai: o ciclo é gravado. Ver installmentCycles.
		invoiceCycle: cycles[index],
		installment: { total: installments, current: index + 1, totalValueInCents },
		installmentGroupId,
	}));

	const created = await Transaction.insertMany(documents, { ordered: true });

	return res.status(201).json({
		installmentGroupId,
		totalValueInCents,
		installments,
		transactions: created,
	});
});

const updateTransaction = asyncHandler(async (req, res) => {
	const updated = await updateTransactionForUser(req.userId, req.params.id, req.body);

	return res.json(updated);
});

const deleteTransaction = asyncHandler(async (req, res) => {
	const userId = req.userId;
	const { scope } = req.validatedQuery;

	const target = await Transaction.findOne({ _id: req.params.id, user: userId });
	if (!target) {
		throw AppError.notFound("Transação não encontrada");
	}

	/**
	 * BUG CORRIGIDO (C3): antes, excluir qualquer parcela apagava o grupo
	 * inteiro automaticamente, enquanto a UI perguntava apenas "excluir esta
	 * transação?". Agora o escopo é explícito e o padrão ("single") é o menos
	 * destrutivo — apagar o grupo exige ?scope=group.
	 */
	if (scope === "group" && target.installmentGroupId) {
		const result = await Transaction.deleteMany({
			user: userId,
			installmentGroupId: target.installmentGroupId,
		});

		return res.json({
			message: "Compra parcelada removida",
			deletedCount: result.deletedCount,
		});
	}

	await Transaction.deleteOne({ _id: target._id, user: userId });

	/**
	 * Devolve o valor ao progresso da meta.
	 *
	 * Só aqui, e não no ramo do grupo acima: lançamento com meta é sempre
	 * guardar/resgatar, e esses nunca são parcelados — não existe grupo de
	 * parcelas com meta para desfazer.
	 */
	await applyGoalDelta(target.goal, userId, -goalDelta(target.type, target.valueInCents));

	return res.json({ message: "Transação removida", deletedCount: 1 });
});

module.exports = {
	listTransactions,
	createTransaction,
	updateTransaction,
	deleteTransaction,
};

// Exportado para reuso nas agregações do dashboard.
module.exports.toObjectId = (id) => new mongoose.Types.ObjectId(String(id));
