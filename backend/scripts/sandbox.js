/**
 * Sobe o backend para homologar a assinatura no sandbox do Asaas (ROADMAP 2.2).
 *
 * POR QUE ESTE SCRIPT EXISTE, e não um simples `npm run dev`:
 *
 *   O backend/.env desta máquina aponta para o banco de PRODUÇÃO, com dados
 *   financeiros de usuários reais (ver CLAUDE.md). Homologar a assinatura exige
 *   criar conta, assinar, receber webhook e conferir estado — tudo escrita.
 *   Fazer isso contra aquele banco é inaceitável, e depender de lembrar de
 *   trocar a URI à mão é pedir para errar uma vez.
 *
 *   Então aqui o ambiente é outro: lê backend/.env.sandbox em vez do .env, sobe
 *   um MongoDB local próprio e RECUSA INICIAR se a URI não for local. A trava é
 *   o ponto do script; o resto é conveniência.
 *
 * COMO USAR
 *
 *   1. Cole a chave do sandbox em ASAAS_API_KEY, em backend/.env.sandbox.
 *   2. node scripts/sandbox.js
 *   3. Exponha a porta à internet para o Asaas alcançar o webhook, e cadastre
 *      a URL do túnel + /webhooks/asaas no painel do Asaas.
 *
 * O banco vive em backend/.sandbox-data/ e PERSISTE entre execuções: o usuário
 * de teste e a assinatura continuam lá depois de um Ctrl+C. Para começar do
 * zero, apague esse diretório.
 */
const fs = require("node:fs");
const net = require("node:net");
const path = require("node:path");

const BACKEND_DIR = path.join(__dirname, "..");
const ENV_FILE = path.join(BACKEND_DIR, ".env.sandbox");
const DATA_DIR = path.join(BACKEND_DIR, ".sandbox-data");

/** Encerra com mensagem, sem rastro de pilha: a causa é configuração, não bug. */
function abortar(mensagem) {
	console.error(`\n  ${mensagem}\n`);
	process.exit(1);
}

if (!fs.existsSync(ENV_FILE)) {
	abortar(
		"backend/.env.sandbox não existe.\n" +
			"  Ele não vem no git de propósito. Copie de outra máquina ou recrie."
	);
}

/**
 * `override: true` é essencial: sem ele, uma variável já presente no ambiente
 * do shell venceria o arquivo, e a trava abaixo passaria a conferir o valor
 * errado.
 */
require("dotenv").config({ path: ENV_FILE, override: true });

/**
 * A TRAVA. Nada aqui deve poder falar com um banco que não seja o local.
 *
 * Vale contra o erro realista: alguém copia a MONGO_URI do .env para o
 * .env.sandbox "só para testar uma coisa" e esquece. O config/env.js não tem
 * como saber a diferença — para ele toda URI é igual.
 */
const URI_LOCAL = /^mongodb:\/\/(127\.0\.0\.1|localhost):/;

if (!URI_LOCAL.test(process.env.MONGO_URI || "")) {
	abortar(
		"MONGO_URI do .env.sandbox não é local, e por isso nada foi iniciado.\n" +
			`  Valor lido: ${process.env.MONGO_URI || "(vazio)"}\n` +
			"  Esperado:   mongodb://127.0.0.1:27018/gestao_sandbox"
	);
}

/** A segunda trava: chave de sandbox na API que cobra de verdade é dinheiro real. */
if (process.env.ASAAS_ENV === "production") {
	abortar(
		"ASAAS_ENV=production no .env.sandbox. Isso aponta para a API que cobra\n  de verdade. Deixe a variável VAZIA para usar o sandbox."
	);
}

if (!process.env.ASAAS_API_KEY) {
	console.warn(
		"\n  AVISO: ASAAS_API_KEY está vazia. O backend sobe, mas a rota de\n" +
			"  assinatura vai recusar com mensagem clara. Cole a chave do sandbox\n" +
			"  (começa com $aact_hmlg_) em backend/.env.sandbox.\n"
	);
}

/** Há algo escutando nesta porta? Decide se precisamos subir um mongod. */
function portaOcupada(porta) {
	return new Promise((resolve) => {
		const servidor = net
			.createServer()
			.once("error", () => resolve(true))
			.once("listening", () => servidor.close(() => resolve(false)))
			.listen(porta, "127.0.0.1");
	});
}

/**
 * Sobe um mongod só se a porta da MONGO_URI estiver livre.
 *
 * Quem já tem MongoDB instalado na máquina (o caso desta aqui, serviço do
 * Windows na 27017) aponta a URI para ele e este passo não faz nada: o banco
 * `gestao_sandbox` nasce no primeiro insert e fica separado do resto. Quem não
 * tem ganha um mongod próprio, do binário que o mongodb-memory-server já mantém
 * em cache para a suíte de testes — nada novo para instalar.
 *
 * Se a porta estiver ocupada por algo que NÃO é MongoDB, o `connectDB` falha
 * logo em seguida com o erro do mongoose, que diz o que é.
 */
async function garantirBanco(porta) {
	if (await portaOcupada(porta)) {
		console.log(`  Banco:   usando o MongoDB que já escuta na porta ${porta}.`);
		return;
	}

	fs.mkdirSync(DATA_DIR, { recursive: true });

	const { MongoMemoryServer } = require("mongodb-memory-server");

	console.log("  Subindo um MongoDB de teste...");

	/**
	 * `dbPath` é a diferença em relação ao uso nos testes: aqui o banco grava em
	 * disco e sobrevive ao fim do processo, porque homologar assinatura é uma
	 * sessão de várias etapas e perder o usuário de teste a cada Ctrl+C é atrito
	 * sem motivo.
	 */
	const mongo = await MongoMemoryServer.create({
		instance: { port: porta, dbPath: DATA_DIR, storageEngine: "wiredTiger" },
	});

	const encerrar = () => mongo.stop({ doCleanup: false }).catch(() => {});

	process.on("SIGINT", encerrar);
	process.on("SIGTERM", encerrar);
	process.on("exit", encerrar);

	console.log(`  Banco:   mongod próprio na porta ${porta} (dados em backend/.sandbox-data/)`);
}

async function main() {
	const porta = Number(new URL(process.env.MONGO_URI).port) || 27017;

	await garantirBanco(porta);

	console.log(`  Webhook: POST http://localhost:${process.env.PORT}/webhooks/asaas`);
	console.log("  Paywall: LIGADO — é o que o teste precisa verificar.\n");
	console.log("  Para o Asaas alcançar o webhook, exponha a porta e cadastre");
	console.log("  <URL-do-tunel>/webhooks/asaas no painel dele.\n");

	require("../src/server");
}

main().catch((error) => {
	abortar(`Falha ao preparar o ambiente de sandbox: ${error.message}`);
});
