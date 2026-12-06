const Transaction = require("../models/Transaction");
const { SAVINGS_TYPES } = require("../models/Transaction");
const AppError = require("../utils/AppError");
const { normalizeToUTCDay } = require("../utils/date");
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
} = require("./transactionService");

/**
 * Editar um lançamento, à vista ou parcelado.
 *
 * ── Por que é um módulo só para isto ──────────────────────────────────────
 *
 * Eram 216 linhas dentro do controller, e não por descuido: editar é a
 * operação com mais casos do app. O tipo pode mudar, e com ele o cartão, a
 * meta, a categoria e a fatura; e se a compra for parcelada, a edição se
 * espalha por todas as parcelas do grupo sem mover as datas.
 *
 * Juntar isto às regras em `transactionService` passaria dos 350 do teto, e
 * são dois papéis: lá ficam as invariantes, aqui a sequência que as usa.
 *
 * ── O contrato ────────────────────────────────────────────────────────────
 *
 * Recebe o corpo JÁ validado pelo Zod (ver validators/transactionValidators)
 * e devolve o documento atualizado, populado. Não conhece `req` nem `res`:
 * o controller continua dono do HTTP.
 */
async function updateTransactionForUser(userId, id, body) {
	const existing = await Transaction.findOne({ _id: id, user: userId });
	if (!existing) {
		throw AppError.notFound("Transação não encontrada");
	}

	const nextType = body.type ?? existing.type;

	/**
	 * Um resgate editado precisa continuar cabendo na reserva.
	 *
	 * Validado ANTES de montar o update, para falhar cedo e sem trabalho à toa.
	 *
	 * `existing._id` é excluído do cálculo para que o valor antigo desta mesma
	 * transação não conte contra ela — do contrário, aumentar um resgate de
	 * R$ 100 para R$ 150 seria comparado com uma reserva que ainda desconta os
	 * R$ 100 originais.
	 */
	if (nextType === "withdrawal") {
		await assertWithdrawalIsCovered(
			userId,
			body.totalValueInCents ?? existing.valueInCents,
			existing._id
		);
	}

	/**
	 * Primeiro resolvemos TUDO que depende do banco, depois montamos o update.
	 *
	 * Separar as duas fases mantém a montagem síncrona e linear: não há como um
	 * `await` no meio deixar o objeto num estado parcial, e o leitor consegue
	 * ver a forma final do update de uma vez só.
	 */
	const nextCard =
		body.bankCard !== undefined
			? await resolveBankCard(body.bankCard, userId, { mustBeCredit: nextType === "credit" })
			: null;

	const nextBankCard = body.bankCard !== undefined ? (nextCard?._id ?? null) : existing.bankCard;

	/**
	 * A meta acompanha o tipo: virar despesa ou receita desfaz o vínculo, do
	 * mesmo jeito que o cartão é zerado ao sair do crédito. Sem isso, um
	 * "guardar" editado para "débito" continuaria contando no progresso de uma
	 * meta com dinheiro que foi gasto.
	 */
	let nextGoal = null;
	if (SAVINGS_TYPES.includes(nextType)) {
		nextGoal = body.goal !== undefined ? await resolveGoal(body.goal, userId) : existing.goal;
	}

	// O ciclo acompanha o tipo: só pagamento de fatura tem fatura para quitar.
	if (nextType === "invoice_payment") {
		await assertInvoicePaymentIsValid(nextBankCard, userId);
	}

	/**
	 * Sem cartão a compra não entra em fatura nenhuma — a mesma regra da criação.
	 * Isso também é o que puxa para a superfície os lançamentos antigos, criados
	 * quando o formulário ainda não tinha o campo: ao editar, o cartão é exigido.
	 */
	if (nextType === "credit" && !nextBankCard) {
		throw AppError.badRequest("Selecione em qual cartão a compra foi feita");
	}

	// A categoria acompanha o tipo: receita e transferências não têm categoria.
	let nextCategory = null;
	if (isExpenseType(nextType)) {
		const categoryId = body.category !== undefined ? body.category : existing.category;
		nextCategory = await resolveCategory(categoryId, userId);

		if (!nextCategory) {
			throw AppError.badRequest("Categoria é obrigatória para débito e crédito");
		}
	}

	let nextDate;
	if (body.date !== undefined) {
		nextDate = normalizeToUTCDay(body.date);
		if (!nextDate) throw AppError.badRequest("Data inválida");
	}

	// Monta o update campo a campo, a partir do body já validado pelo Zod.
	// Nunca repassamos body direto para o banco (A2 — mass assignment).
	const updates = { category: nextCategory };

	if (body.description !== undefined) updates.description = body.description;
	if (body.type !== undefined) updates.type = body.type;
	if (body.bankCard !== undefined) updates.bankCard = nextBankCard;
	// Sempre gravado: mesmo sem `goal` no corpo, mudar o tipo pode ter zerado o vínculo.
	updates.goal = nextGoal;
	if (nextDate) updates.date = nextDate;

	if (nextType === "invoice_payment") {
		if (body.invoiceCycle !== undefined) updates.invoiceCycle = body.invoiceCycle;
	} else {
		updates.invoiceCycle = null;
	}

	const isInstallmentGroup = Boolean(existing.installmentGroupId);

	/**
	 * Transação à vista: atualização direta.
	 */
	if (!isInstallmentGroup) {
		if (body.totalValueInCents !== undefined) {
			updates.valueInCents = body.totalValueInCents;
			// Mantém o total sincronizado com o valor (à vista são o mesmo).
			updates["installment.totalValueInCents"] = body.totalValueInCents;
		}

		const updated = await Transaction.findOneAndUpdate(
			{ _id: existing._id, user: userId },
			updates,
			{ returnDocument: "after", runValidators: true }
		)
			.populate("category", "name color icon")
			.populate("bankCard", "name bank lastFourDigits color")
			.populate("goal", "name color");

		/**
		 * Acerto do progresso: desfaz o efeito antigo, aplica o novo.
		 *
		 * Sempre nesta ordem, e nunca como um delta único: a meta pode ter
		 * mudado, e mesmo quando é a mesma, aplicar a diferença direto passaria
		 * pelo piso do zero com o valor errado.
		 */
		await applyGoalDelta(
			existing.goal,
			userId,
			-goalDelta(existing.type, existing.valueInCents)
		);
		await applyGoalDelta(
			nextGoal,
			userId,
			goalDelta(nextType, body.totalValueInCents ?? existing.valueInCents)
		);

		return updated;
	}

	/**
	 * Compra parcelada.
	 *
	 * BUG CORRIGIDO (C1): a versão anterior recebia `value` (que o front
	 * preenchia com o valor JÁ dividido da parcela) e fazia `value / N` outra
	 * vez, corrompendo o valor a cada edição. Agora o campo é `totalValueInCents`
	 * — o total da compra — e a divisão acontece uma única vez, aqui.
	 *
	 * As datas e o número de cada parcela são preservados: só o rateio muda.
	 */
	const siblings = await Transaction.find({
		user: userId,
		installmentGroupId: existing.installmentGroupId,
	})
		.sort({ "installment.current": 1 })
		.select("_id date");

	// Calcula o rateio uma única vez, não uma vez por parcela.
	const newParcels =
		body.totalValueInCents !== undefined
			? splitIntoInstallments(body.totalValueInCents, siblings.length)
			: null;

	/**
	 * O ciclo gravado em cada parcela só muda quando o CARTÃO muda, porque é o
	 * fechamento dele que define a fatura. Nas outras edições ele é preservado:
	 * as datas não se movem (ver abaixo), então a fatura também não.
	 *
	 * Ao recalcular, a âncora é a data da primeira parcela — a única que nunca
	 * foi encurtada, por ser a data real da compra. Se ela tiver sido excluída
	 * individualmente, a âncora passa a ser a menor parcela restante e pode
	 * estar encurtada; é a aproximação aceita em troca de não recriar o grupo.
	 */
	const nextCycles =
		nextType === "credit" && body.bankCard !== undefined
			? installmentCycles(siblings[0]?.date, siblings.length, nextCard)
			: null;

	const bulkOperations = siblings.map((sibling, index) => {
		const perParcel = { ...updates };

		if (newParcels) {
			perParcel.valueInCents = newParcels[index];
			// O total da compra é o mesmo em todas as parcelas do grupo.
			perParcel["installment.totalValueInCents"] = body.totalValueInCents;
		}

		// `date` nunca é propagada: cada parcela tem o próprio vencimento.
		delete perParcel.date;

		if (nextType === "credit") {
			// `updates.invoiceCycle` vale null para tudo que não é pagamento de
			// fatura; numa parcela isso apagaria a fatura dela.
			if (nextCycles) perParcel.invoiceCycle = nextCycles[index];
			else delete perParcel.invoiceCycle;
		}

		return {
			updateOne: {
				filter: { _id: sibling._id, user: userId },
				update: { $set: perParcel },
			},
		};
	});

	if (bulkOperations.length > 0) {
		await Transaction.bulkWrite(bulkOperations);
	}

	const updated = await Transaction.findById(existing._id)
		.populate("category", "name color icon")
		.populate("bankCard", "name bank lastFourDigits color")
		.populate("goal", "name color");

	return updated;
}

module.exports = { updateTransactionForUser };
