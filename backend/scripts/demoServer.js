/**
 * Servidor de DEMONSTRAÇÃO: o app inteiro rodando contra um banco descartável,
 * com uma conta fictícia já povoada.
 *
 * Existe para produzir os prints da landing page. A landing mostra telas reais
 * do produto, não maquete desenhada — e telas reais precisam de dados dentro.
 *
 * A proteção contra produção não é disciplina, é construção: este script NUNCA
 * lê MONGO_URI. Ele sobe um mongodb-memory-server e aponta o app para lá antes
 * de carregar qualquer módulo que leia configuração. Não existe forma de
 * apontá-lo para o Atlas sem reescrevê-lo — e é assim que tem que ser, porque
 * o .env local aponta para o banco de 11 pessoas de verdade.
 *
 * A semeadura é feita PELA API, não escrevendo documentos direto no banco. O
 * ciclo de fatura, o rateio das parcelas e toda regra de negócio saem da
 * lógica real do app; dado montado na mão passaria por cima justamente das
 * regras que os prints precisam demonstrar.
 *
 *   node scripts/demoServer.js      (sobe em localhost:3000 e fica rodando)
 *
 * Depois: npm --prefix ../frontend run dev -- --port 5174
 * e entre com o e-mail e a senha impressos no terminal.
 */
const crypto = require("node:crypto");
const { MongoMemoryServer } = require("mongodb-memory-server");

const PORTA = 3000;
const CONTA = { name: "Marina Alves", email: "marina@exemplo.com", password: "demo12345" };

/** Datas ancoradas em hoje: rodar em abril ou em dezembro dá o mesmo print. */
const HOJE = new Date();

/**
 * Dia `dia` do mês, `mesesAtras` meses atrás, em UTC.
 *
 * Date.UTC com mês fora do intervalo normaliza sozinho (mês -1 vira dezembro do
 * ano anterior), que é exatamente o que se quer ao voltar no calendário.
 */
function data(mesesAtras, dia) {
	const d = new Date(Date.UTC(HOJE.getUTCFullYear(), HOJE.getUTCMonth() - mesesAtras, dia));
	return d.toISOString().slice(0, 10);
}

const reais = (valor) => Math.round(valor * 100);

async function main() {
	const mongo = await MongoMemoryServer.create();

	// ANTES de qualquer require do app: env.js valida no carregamento, e o
	// dotenv não sobrescreve variável que já existe no processo.
	process.env.MONGO_URI = mongo.getUri("gestao_demo");
	process.env.JWT_SECRET = crypto.randomBytes(48).toString("hex");
	process.env.PORT = String(PORTA);
	process.env.NODE_ENV = "development";
	process.env.CORS_ORIGINS = "http://localhost:5173,http://localhost:5174";
	process.env.APP_URL = "http://localhost:5174";

	const mongoose = require("mongoose");
	const app = require("../src/app");

	await mongoose.connect(process.env.MONGO_URI);
	const servidor = app.listen(PORTA);
	await new Promise((ok) => servidor.once("listening", ok));

	// Sem prefixo /api: as rotas do app.js são montadas na raiz.
	const base = `http://127.0.0.1:${PORTA}`;
	let token = null;

	async function chamar(metodo, caminho, corpo) {
		const resposta = await fetch(base + caminho, {
			method: metodo,
			headers: {
				"Content-Type": "application/json",
				...(token ? { Authorization: `Bearer ${token}` } : {}),
			},
			body: corpo ? JSON.stringify(corpo) : undefined,
		});

		const dados = await resposta.json().catch(() => ({}));
		if (!resposta.ok) {
			throw new Error(`${metodo} ${caminho} -> ${resposta.status} ${JSON.stringify(dados)}`);
		}
		return dados;
	}

	const cadastro = await chamar("POST", "/auth/register", CONTA);
	token = cadastro.token;

	/**
	 * Marca o e-mail como confirmado direto no banco, e não pelo link.
	 *
	 * O token só existe dentro do e-mail, que aqui é impresso no terminal. E
	 * sem confirmar, o AppShell mostra a faixa de "confirme seu e-mail" em
	 * cima de toda tela — justamente no print que vai para a landing page.
	 */
	await mongoose.connection.db
		.collection("users")
		.updateOne({ email: CONTA.email }, { $set: { emailVerifiedAt: new Date() } });

	// As categorias padrão nascem com a conta (ver DEFAULT_CATEGORIES).
	const categorias = await chamar("GET", "/categories");
	const lista = categorias.categories ?? categorias.data ?? categorias;
	const cat = Object.fromEntries(lista.map((c) => [c.name, c._id ?? c.id]));

	/**
	 * Fecha dia 1 e vence dia 8 de propósito: é a configuração que torna
	 * visível a regra de que a fatura leva o nome do mês do VENCIMENTO, que é
	 * justamente o que a landing page vai destacar.
	 */
	const cartao = await chamar("POST", "/bank-cards", {
		name: "Cartão principal",
		lastFourDigits: "4821",
		type: "credit",
		limitInCents: reais(5000),
		closingDay: 1,
		dueDay: 8,
		color: "#2E44F0",
		starred: true,
	});
	const cartaoId = cartao.bankCard?._id ?? cartao.bankCard?.id ?? cartao._id ?? cartao.id;

	const meta = await chamar("POST", "/goals", {
		name: "Reserva de emergência",
		targetAmountInCents: reais(10000),
		currentAmountInCents: 0,
		color: "#2E44F0",
		deadline: data(-10, 20),
		description: "Seis meses de despesa guardados.",
	});
	const metaId = meta.goal?._id ?? meta.goal?.id ?? meta._id ?? meta.id;

	const lancamentos = [];
	const add = (t) => lancamentos.push(t);

	for (let m = 3; m >= 0; m -= 1) {
		add({
			type: "income",
			description: "Salário",
			totalValueInCents: reais(4200),
			date: data(m, 5),
			category: cat["Outros"],
		});
		add({
			type: "debit",
			description: "Aluguel",
			totalValueInCents: reais(1250),
			date: data(m, 10),
			category: cat["Moradia"],
		});
		add({
			type: "debit",
			description: "Mercado do mês",
			totalValueInCents: reais(486.3),
			date: data(m, 6),
			category: cat["Mercado"],
		});
		add({
			type: "debit",
			description: "Luz e água",
			totalValueInCents: reais(187.4),
			date: data(m, 12),
			category: cat["Moradia"],
		});
		add({
			type: "debit",
			description: "Combustível",
			totalValueInCents: reais(220),
			date: data(m, 14),
			category: cat["Combustível"],
		});
		add({
			type: "credit",
			description: "Farmácia",
			totalValueInCents: reais(96.8),
			date: data(m, 18),
			category: cat["Saúde"],
			bankCard: cartaoId,
		});
		add({
			type: "credit",
			description: "Streaming",
			totalValueInCents: reais(39.9),
			date: data(m, 20),
			category: cat["Lazer"],
			bankCard: cartaoId,
		});
		add({
			type: "savings",
			description: "Guardar do mês",
			totalValueInCents: reais(400),
			date: data(m, 7),
			goal: metaId,
		});
	}

	// Variações que tiram o cheiro de planilha gerada.
	add({
		type: "income",
		description: "Freela de fim de semana",
		totalValueInCents: reais(850),
		date: data(1, 22),
		category: cat["Outros"],
	});
	add({
		type: "debit",
		description: "Padaria",
		totalValueInCents: reais(32.5),
		date: data(0, 2),
		category: cat["Mercado"],
	});
	add({
		type: "debit",
		description: "Jantar fora",
		totalValueInCents: reais(128),
		date: data(1, 16),
		category: cat["Lazer"],
	});
	add({
		type: "credit",
		description: "Mercado no crédito",
		totalValueInCents: reais(243.7),
		date: data(0, 1),
		category: cat["Mercado"],
		bankCard: cartaoId,
	});
	add({
		type: "credit",
		description: "Consulta",
		totalValueInCents: reais(180),
		date: data(2, 9),
		category: cat["Saúde"],
		bankCard: cartaoId,
	});

	// Parcelado: o caso que a projeção existe para enxergar.
	add({
		type: "credit",
		description: "Notebook",
		totalValueInCents: reais(2800),
		date: data(2, 15),
		category: cat["Outros"],
		bankCard: cartaoId,
		installments: 10,
	});

	for (const lancamento of lancamentos) {
		await chamar("POST", "/transactions", lancamento);
	}

	/**
	 * Quita as faturas já vencidas.
	 *
	 * Sem isto a Marina aparece com "VENCIDA" em vermelho no print principal da
	 * landing page: o app estaria certo, mas a imagem venderia descontrole.
	 *
	 * Os ciclos saem da própria API, pelo status, e não de uma lista fixa —
	 * amanhã o calendário vira e uma lista fixa pagaria a fatura errada.
	 */
	const faturas = await chamar("GET", `/bank-cards/${cartaoId}/invoices?limit=12`);
	const listaFaturas = faturas.invoices ?? faturas.data ?? faturas;
	let quitadas = 0;

	for (const fatura of listaFaturas) {
		const ciclo = fatura.cycle ?? fatura.cycleKey;
		if (fatura.status !== "vencida" || !fatura.totalInCents) continue;

		await chamar("POST", "/transactions", {
			type: "invoice_payment",
			description: "Pagamento da fatura",
			totalValueInCents: fatura.totalInCents,
			// Vence no dia 8, conforme o cartão criado acima.
			date: `${ciclo}-08`,
			bankCard: cartaoId,
			invoiceCycle: ciclo,
		});
		quitadas += 1;
	}

	console.log("");
	console.log("  Servidor de demonstração no ar.");
	console.log("");
	console.log(`  API ......... http://localhost:${PORTA}`);
	console.log(`  E-mail ...... ${CONTA.email}`);
	console.log(`  Senha ....... ${CONTA.password}`);
	console.log(`  Lançamentos . ${lancamentos.length}`);
	console.log(`  Faturas ..... ${quitadas} quitada(s)`);
	console.log("");
	console.log("  Banco em memória, descartado ao encerrar. Ctrl+C para sair.");
	console.log("");

	const encerrar = async () => {
		servidor.close();
		await mongoose.disconnect();
		await mongo.stop();
		process.exit(0);
	};

	process.on("SIGINT", encerrar);
	process.on("SIGTERM", encerrar);
}

main().catch((erro) => {
	console.error("Falhou:", erro.message);
	process.exit(1);
});
