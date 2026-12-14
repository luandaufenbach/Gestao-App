import { describe, it, expect } from "vitest";
import request from "supertest";
import { createRequire } from "node:module";

/**
 * Painel do dono com `ADMIN_EMAILS` vazio.
 *
 * Arquivo separado do tests/admin.test.js porque `config/env.js` lê o ambiente
 * UMA vez, no carregamento: os dois valores da variável não cabem no mesmo
 * módulo. O vitest isola cada arquivo, então aqui a aplicação nasce com o
 * painel desligado.
 *
 * O que se prova: o padrão seguro é mesmo o padrão. Uma instalação que não
 * configurou nada não expõe dado pessoal de usuário nenhum, nem para quem
 * acabou de criar a conta e se consideraria dono dela.
 */
process.env.ADMIN_EMAILS = "";

const require = createRequire(import.meta.url);
const app = require("../src/app");
const { adminEmails } = require("../src/config/env");

describe("ADMIN_EMAILS vazio", () => {
	it("não deixa ninguém entrar, nem o dono", async () => {
		const { body } = await request(app)
			.post("/auth/register")
			.send({ name: "Dono", email: "dono@exemplo.com", password: "senha1234" })
			.expect(201);

		await request(app)
			.get("/admin/overview")
			.set("Authorization", `Bearer ${body.token}`)
			.expect(404);
	});

	it("lê a variável vazia como lista vazia, e não como um e-mail em branco", async () => {
		// `"".split(",")` devolve `[""]`: sem o `.filter(Boolean)` de
		// config/env.js, a lista teria um item e um usuário sem e-mail passaria.
		expect(adminEmails).toEqual([]);
	});
});
