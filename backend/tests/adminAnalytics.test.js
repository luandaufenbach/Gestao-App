import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import request from "supertest";
import { createRequire } from "node:module";

/**
 * Medição de uso no painel do dono (`GET /admin/analytics`).
 *
 * Arquivo separado do tests/admin.test.js pelo mesmo motivo que o
 * adminDesligado.test.js existe: `config/env.js` lê o ambiente UMA vez, no
 * carregamento. Aqui a chave de leitura existe; lá ela não existe, e é lá que
 * se prova o caminho "não configurado".
 *
 * O PostHog é substituído no `fetch` global, como o Asaas já é em
 * tests/subscription.test.js. Não é mock de conveniência: a resposta imita o
 * formato real da API, que devolve LINHAS como listas de valores na ordem do
 * SELECT, e não objetos com nomes. Mock que inventa formato testa a si mesmo.
 */
const EMAIL_DO_DONO = "dono@exemplo.com";

process.env.ADMIN_EMAILS = EMAIL_DO_DONO;
process.env.POSTHOG_READ_KEY = "phx_chave_de_teste";
process.env.POSTHOG_PROJECT_ID = "999999";

const require = createRequire(import.meta.url);
const app = require("../src/app");
const { limparCache } = require("../src/services/posthogAnalytics");

/** Uma linha de oito colunas: agora e antes, para quatro medidas. */
const VISAO_GERAL = [[306, 12, 354, 22, 497, 40, 300, 10]];

const FUNIL = [
	["heroi", 1, 240],
	["preco", 6, 26],
];

const MARCOS = [
	["secao_vista", 238, 521],
	["cta_clicado", 3, 5],
];

const ORIGENS = [
	["instagram", 293],
	["direto", 14],
];

const REGIOES = [
	["São Paulo", "São Paulo", 18],
	["", "", 14],
];

/** O SQL de cada consulta, para o mock responder a linha certa a cada uma. */
const QUAL_CONSULTA = [
	["$geoip_city_name", REGIOES],
	["secao_vista", FUNIL],
	["NOT startsWith(event, '$')", MARCOS],
	["'direto'", ORIGENS],
	["uniqIf(person_id", VISAO_GERAL],
];

/** Todo SQL que o serviço enviou, para conferir o que ele pergunta. */
let consultasEnviadas = [];

function mockPostHog({ falhar = false } = {}) {
	consultasEnviadas = [];

	return vi.spyOn(globalThis, "fetch").mockImplementation(async (url, options) => {
		const sql = JSON.parse(options.body).query.query;
		consultasEnviadas.push(sql);

		if (falhar) return new Response("erro interno", { status: 500 });

		const achada = QUAL_CONSULTA.find(([marca]) => sql.includes(marca));
		return new Response(JSON.stringify({ results: achada ? achada[1] : [] }), { status: 200 });
	});
}

const criarConta = async (email) => {
	const { body } = await request(app)
		.post("/auth/register")
		.send({ name: "Teste", email, password: "senha1234" })
		.expect(201);

	return body.token;
};

const analytics = (token) =>
	request(app).get("/admin/analytics").set("Authorization", `Bearer ${token}`);

let token;

beforeEach(async () => {
	limparCache();
	token = await criarConta(EMAIL_DO_DONO);
});

afterEach(() => vi.restoreAllMocks());

describe("quem entra", () => {
	it("recusa sem token", async () => {
		mockPostHog();
		await request(app).get("/admin/analytics").expect(401);
	});

	it("responde 404 para quem não é dono, como o resto do painel", async () => {
		mockPostHog();
		const outra = await criarConta("qualquer@exemplo.com");

		await analytics(outra).expect(404);
		expect(consultasEnviadas).toHaveLength(0);
	});
});

describe("leitura", () => {
	it("monta os quatro números com o período anterior ao lado", async () => {
		mockPostHog();

		const { body } = await analytics(token).expect(200);

		expect(body.configurado).toBe(true);
		expect(body.periodoEmDias).toBe(7);
		expect(body.visaoGeral.visitantes).toEqual({ agora: 306, antes: 12 });
		expect(body.visaoGeral.sessoes).toEqual({ agora: 354, antes: 22 });
		expect(body.visaoGeral.telas).toEqual({ agora: 497, antes: 40 });
		expect(body.visaoGeral.novos).toEqual({ agora: 300, antes: 10 });
	});

	it("devolve funil, marcos, origens e regiões com os nomes crus", async () => {
		mockPostHog();

		const { body } = await analytics(token).expect(200);

		// Crus de propósito: traduzir é trabalho da tela, não do servidor.
		expect(body.funilDaPagina[0]).toEqual({ secao: "heroi", ordem: 1, pessoas: 240 });
		expect(body.marcos).toContainEqual({ evento: "cta_clicado", pessoas: 3, total: 5 });
		expect(body.origens[0]).toEqual({ origem: "instagram", pessoas: 293 });
		expect(body.regioes[0]).toEqual({ estado: "São Paulo", cidade: "São Paulo", pessoas: 18 });
	});

	/**
	 * O filtro é a diferença entre um painel e um painel que mente.
	 *
	 * Sem ele entram o `npm run dev` da máquina do dono e o
	 * `?utm_source=verificacao` usado para conferir a produção depois de cada
	 * deploy — tráfego nosso, contado como cliente. A opção "filter test
	 * accounts" do painel do PostHog NÃO se aplica a consulta em SQL, então o
	 * filtro tem de estar escrito em TODAS as cinco.
	 */
	it("exclui localhost e tráfego de verificação em toda consulta", async () => {
		mockPostHog();
		await analytics(token).expect(200);

		expect(consultasEnviadas).toHaveLength(5);

		for (const sql of consultasEnviadas) {
			expect(sql).toContain("NOT LIKE 'localhost%'");
			expect(sql).toContain("!= 'verificacao'");
		}
	});

	it("autentica com a chave pessoal, e não com a de captura", async () => {
		mockPostHog();
		await analytics(token).expect(200);

		const [, opcoes] = globalThis.fetch.mock.calls[0];
		expect(opcoes.headers.Authorization).toBe("Bearer phx_chave_de_teste");
	});
});

describe("cache", () => {
	it("não refaz as consultas na segunda abertura do painel", async () => {
		mockPostHog();

		await analytics(token).expect(200);
		const { body } = await analytics(token).expect(200);

		expect(consultasEnviadas).toHaveLength(5);
		expect(body.doCache).toBe(true);
		expect(body.visaoGeral.visitantes.agora).toBe(306);
	});

	/**
	 * Duas aberturas ao mesmo tempo passariam as duas pelo teste do cache antes
	 * de qualquer uma o preencher. Guardando o resultado seriam DEZ consultas
	 * contra um limite de três simultâneas; guardando a promessa, são cinco.
	 */
	it("atende duas chamadas simultâneas com uma ida só à rede", async () => {
		mockPostHog();

		await Promise.all([analytics(token).expect(200), analytics(token).expect(200)]);

		expect(consultasEnviadas).toHaveLength(5);
	});
});

describe("quando o PostHog falha", () => {
	it("devolve o aviso sem derrubar o painel", async () => {
		mockPostHog({ falhar: true });

		const { body } = await analytics(token).expect(200);

		expect(body.erro).toBeTruthy();
		expect(body.visaoGeral).toBeUndefined();
	});

	it("não guarda a falha no cache: a chamada seguinte tenta de novo", async () => {
		const espiao = mockPostHog({ falhar: true });

		await analytics(token).expect(200);
		espiao.mockRestore();
		mockPostHog();

		const { body } = await analytics(token).expect(200);

		expect(body.erro).toBeUndefined();
		expect(body.visaoGeral.visitantes.agora).toBe(306);
	});
});
