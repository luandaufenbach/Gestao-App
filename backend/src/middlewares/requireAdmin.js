const User = require("../models/User");
const AppError = require("../utils/AppError");
const { adminEmails } = require("../config/env");

/**
 * Portão do painel do dono.
 *
 * Responde 404, e não 403, para quem não é administrador. Um 403 confirma duas
 * coisas de uma vez: que a rota existe e que ela guarda algo que vale a pena —
 * exatamente o que quem está sondando a API ainda não sabe. Mesma decisão, e
 * pelo mesmo motivo, do `invalidToken()` em `middlewares/auth.js`.
 *
 * Com `ADMIN_EMAILS` vazio NINGUÉM passa, nem o dono. Ver a nota em
 * `config/env.js`: o painel lê dado pessoal de todos os usuários, e isso não
 * pode ligar sozinho.
 *
 * Roda sempre DEPOIS de `authenticate`, de quem depende para ter `req.userId`.
 */
const naoExiste = () => AppError.notFound("Recurso não encontrado");

async function requireAdmin(req, res, next) {
	if (adminEmails.length === 0) {
		return next(naoExiste());
	}

	let user;

	try {
		user = await User.findById(req.userId).select("email").lean();
	} catch (error) {
		// Banco fora do ar é problema do servidor. Um 404 aqui mandaria o dono
		// procurar defeito na rota, e o erro real sumiria do log.
		return next(error);
	}

	/**
	 * Comparação direta porque os dois lados já chegam em minúsculas: o schema
	 * do User grava `email` com `lowercase: true`, e `config/env.js` normaliza a
	 * lista. Sem essas duas garantias, `Luan@...` no painel do Render deixaria o
	 * dono de fora do próprio painel.
	 */
	if (!user || !adminEmails.includes(user.email)) {
		return next(naoExiste());
	}

	return next();
}

module.exports = requireAdmin;
