import { describe, it, expect, vi, afterEach } from "vitest";
import { createRequire } from "node:module";

/**
 * Envio real de e-mail pelo Resend (ROADMAP 0.2 e 0.3).
 *
 * As três variáveis precisam existir ANTES do primeiro require da aplicação —
 * `config/env.js` as lê no carregamento, e `utils/mailer.js` as desestrutura
 * no dele. Mesmo motivo e mesmo truque do tests/paywallCortesia.test.js: a
 * atribuição vem primeiro, e o `createRequire` adia o carregamento (um
 * `import` seria içado para antes destas linhas).
 *
 * O que é dublado aqui é só o `fetch`, como no tests/subscription.test.js:
 * não existe forma de provar uma chamada HTTP a terceiro sem interceptá-la, e
 * bater no Resend de verdade tornaria a suíte dependente de rede e de chave.
 * O banco não entra nesta história — o mailer não toca no Mongo.
 */
process.env.MAIL_PROVIDER = "resend";
process.env.MAIL_API_KEY = "re_chave_de_teste";
process.env.MAIL_FROM = "Gestão App <nao-responda@exemplo.test>";
process.env.APP_URL = "https://app.exemplo.test";

const require = createRequire(import.meta.url);
const { sendPasswordResetEmail, sendEmailVerification } = require("../src/utils/mailer");

/** Resposta de sucesso do Resend: 200 com o id da mensagem. */
const aceita = () =>
	vi.spyOn(globalThis, "fetch").mockResolvedValue({
		ok: true,
		status: 200,
		json: async () => ({ id: "f1b2c3d4-0000-0000-0000-000000000000" }),
	});

/** Resposta de recusa: o formato { name, message } que a API devolve no erro. */
const recusa = (status, message) =>
	vi.spyOn(globalThis, "fetch").mockResolvedValue({
		ok: false,
		status,
		json: async () => ({ name: "validation_error", message }),
	});

const corpoEnviado = (fetchMock) => JSON.parse(fetchMock.mock.calls[0][1].body);

afterEach(() => {
	vi.restoreAllMocks();
});

describe("mailer: envio pelo Resend", () => {
	it("manda o e-mail de recuperação com o link do frontend", async () => {
		const fetchMock = aceita();

		const resultado = await sendPasswordResetEmail({
			to: "pessoa@exemplo.test",
			token: "token-em-claro",
		});

		expect(resultado.delivered).toBe(true);
		expect(resultado.provider).toBe("resend");

		const [url, options] = fetchMock.mock.calls[0];
		expect(String(url)).toBe("https://api.resend.com/emails");
		expect(options.method).toBe("POST");
		expect(options.headers.Authorization).toBe("Bearer re_chave_de_teste");

		const corpo = corpoEnviado(fetchMock);
		expect(corpo.from).toBe("Gestão App <nao-responda@exemplo.test>");
		expect(corpo.to).toBe("pessoa@exemplo.test");

		// O link precisa sair com o APP_URL de produção, não com localhost: é o
		// defeito que o render.yaml tinha, e o único jeito de a pessoa trocar a
		// senha de fato.
		expect(corpo.text).toContain(
			"https://app.exemplo.test/reset-password?token=token-em-claro"
		);
		expect(resultado.resetUrl).toContain("https://app.exemplo.test/reset-password");
	});

	it("manda o e-mail de verificação com o link do frontend", async () => {
		const fetchMock = aceita();

		const resultado = await sendEmailVerification({
			to: "nova@exemplo.test",
			token: "token-de-verificacao",
		});

		expect(resultado.delivered).toBe(true);

		const corpo = corpoEnviado(fetchMock);
		expect(corpo.text).toContain(
			"https://app.exemplo.test/verify-email?token=token-de-verificacao"
		);
	});

	it("envia o corpo em texto puro, sem HTML", async () => {
		const fetchMock = aceita();
		await sendPasswordResetEmail({ to: "pessoa@exemplo.test", token: "t" });

		const corpo = corpoEnviado(fetchMock);
		expect(corpo.text).toBeTypeOf("string");
		expect(corpo.html).toBeUndefined();
	});

	it("desiste depois do teto de espera, em vez de pendurar o cadastro", async () => {
		const fetchMock = aceita();
		await sendEmailVerification({ to: "nova@exemplo.test", token: "t" });

		// A ausência deste sinal é o que faria POST /auth/register ficar preso
		// esperando um provedor que não responde — sem lançar, sem log, sem fim.
		const { signal } = fetchMock.mock.calls[0][1];
		expect(signal).toBeInstanceOf(AbortSignal);
	});
});

describe("mailer: falha do provedor não derruba o fluxo", () => {
	/**
	 * O contrato das duas funções é NUNCA lançar, e cada uma tem o seu motivo:
	 * em /auth/forgot-password um erro propagado viraria detector de quais
	 * e-mails existem na base; em /auth/register faria o cadastro responder 500
	 * DEPOIS de a conta já existir, deixando a pessoa sem conseguir entrar nem
	 * se cadastrar de novo.
	 */
	it("recusa do Resend vira resultado, não exceção", async () => {
		recusa(403, "The gestaoapp.app.br domain is not verified.");

		const resultado = await sendPasswordResetEmail({
			to: "pessoa@exemplo.test",
			token: "token-em-claro",
		});

		expect(resultado.delivered).toBe(false);
		expect(resultado.reason).toBe("erro-no-envio");
		// O link continua sendo devolvido: é o que permite recuperar a conta por
		// outro caminho enquanto o provedor está mal configurado.
		expect(resultado.resetUrl).toContain("/reset-password?token=token-em-claro");
	});

	it("rede fora do ar vira resultado, não exceção", async () => {
		vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("getaddrinfo ENOTFOUND"));

		const resultado = await sendEmailVerification({
			to: "nova@exemplo.test",
			token: "token-de-verificacao",
		});

		expect(resultado.delivered).toBe(false);
		expect(resultado.reason).toBe("erro-no-envio");
		expect(resultado.verificationUrl).toContain("/verify-email");
	});
});
