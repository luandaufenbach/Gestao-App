/**
 * Prova que o SENTRY_DSN configurado funciona de ponta a ponta.
 *
 * ── Por que existe um script, e não uma linha de comando ──────────────────
 *
 * O DSN é uma URL com `//`, `@` e `?`. Colada direto no PowerShell, ela é
 * interpretada como comando, não como texto — foi o que aconteceu nas duas
 * primeiras tentativas. Aqui o valor sai do `.env`, que é onde ele já deveria
 * estar: nenhum segredo passa pela linha de comando, nem fica no histórico do
 * shell.
 *
 * ── O que ele prova, e o que não prova ────────────────────────────────────
 *
 * Prova: o DSN é válido, a rede chega ao Sentry e o evento é aceito.
 *
 * NÃO prova que o corpo da requisição foi removido — isso é o que a suíte
 * verifica, em `tests/monitoring.test.js`, observando o envelope real em
 * memória. Rode `npm test` para essa parte; este script só olha o encanamento.
 *
 * ── Onde o evento aparece ─────────────────────────────────────────────────
 *
 * No ambiente que estiver no `NODE_ENV` — rodando daqui, `development`. Isso é
 * de propósito: o teste não suja o painel de produção. Se não achar o evento
 * em Issues, tire o filtro de ambiente antes de concluir que não chegou.
 *
 * Uso: node scripts/testSentry.js
 */
const Sentry = require("@sentry/node");
const { sentryDsn, nodeEnv } = require("../src/config/env");
const { initMonitoring, reportServerError, flushMonitoring } = require("../src/config/monitoring");

/** Erro reconhecível no painel, para ninguém confundir com falha de verdade. */
class ErroDeTeste extends Error {
	constructor() {
		super("Evento de teste do Gestão App — ignore, foi disparado de propósito");
		this.name = "ErroDeTeste";
	}
}

async function main() {
	if (!sentryDsn) {
		console.error("SENTRY_DSN está vazio.");
		console.error("Preencha a linha SENTRY_DSN= no backend/.env e rode de novo.");
		process.exitCode = 1;
		return;
	}

	// Nunca imprimir o DSN: a chave de ingestão vive nele.
	console.log(`DSN ........ preenchido (${sentryDsn.length} caracteres)`);
	console.log(`Ambiente ... ${nodeEnv}`);

	if (!initMonitoring()) {
		console.error(
			"initMonitoring() recusou o DSN. Confira se ele começa com https:// e tem @."
		);
		process.exitCode = 1;
		return;
	}

	/**
	 * Requisição falsa com dado sensível de mentira. Ela exercita o mesmo
	 * caminho do `errorHandler`: id do usuário no escopo e rota no contexto.
	 */
	const requisicaoFalsa = {
		userId: "000000000000000000000000",
		method: "POST",
		originalUrl: "/scripts/testSentry",
	};

	const enviado = reportServerError(new ErroDeTeste(), requisicaoFalsa);
	const id = Sentry.lastEventId();

	// `flush` devolve false quando estourou o tempo com fila cheia — ou seja,
	// quando o evento NÃO saiu. É esse o sinal que interessa.
	const esvaziou = await flushMonitoring(5000);

	console.log(`Capturado .. ${enviado}`);
	console.log(`Evento ..... ${id ?? "(sem id)"}`);
	console.log(`Enviado .... ${esvaziou}`);

	if (!enviado || !esvaziou || !id) {
		console.error("\nNão saiu. Verifique a rede e se a chave do projeto ainda está ativa.");
		process.exitCode = 1;
		return;
	}

	console.log(`\nOk. Procure em Issues por "ErroDeTeste", no ambiente ${nodeEnv}.`);
}

main().catch((erro) => {
	console.error(erro);
	process.exitCode = 1;
});
