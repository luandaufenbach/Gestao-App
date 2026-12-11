const { appUrl, mailProvider, mailApiKey, mailFrom } = require("../config/env");

/**
 * Adaptador de envio de e-mail — não é uma integração.
 *
 * O objetivo é que os fluxos que dependem de e-mail — recuperação de senha e
 * verificação de endereço — funcionem de ponta a ponta sem depender de contrato
 * com provedor nenhum. Enquanto MAIL_PROVIDER estiver vazio, o link é apenas
 * registrado no console: dá para testar o fluxo inteiro em desenvolvimento,
 * copiando o link do terminal.
 *
 * Quando houver provedor, só a função `deliver` muda (ver PONTO DE EXTENSÃO
 * abaixo). Nem o controller nem as rotas precisam saber qual provedor é.
 */

/** Monta um link do frontend com o token na query. A tela é do frontend, não da API. */
function buildTokenUrl(path, token) {
	// Remove barras finais de APP_URL para não gerar "//reset-password".
	const base = appUrl.replace(/\/+$/, "");
	return `${base}/${path}?token=${encodeURIComponent(token)}`;
}

/** Link da tela de redefinição de senha. */
function buildPasswordResetUrl(token) {
	return buildTokenUrl("reset-password", token);
}

/** Link da tela de confirmação de e-mail. */
function buildEmailVerificationUrl(token) {
	return buildTokenUrl("verify-email", token);
}

/**
 * Teto de espera do provedor, em milissegundos.
 *
 * Não é precaução genérica: `sendEmailVerification` é chamado DENTRO de
 * POST /auth/register. Sem teto, um provedor que aceita a conexão e não
 * responde pendura o cadastro — e o `catch` de quem chama nunca roda, porque
 * esperar não lança. O erro viraria lentidão, que é mais difícil de ver.
 */
const MAIL_TIMEOUT_MS = 10_000;

/**
 * Envio pelo Resend (MAIL_PROVIDER=resend).
 *
 * Documentação: https://resend.com/docs — POST /emails, autenticado por
 * `Authorization: Bearer`, com { from, to, subject, text }.
 *
 * O corpo vai em TEXTO PURO, e é de propósito: é o que os dois e-mails deste
 * arquivo montam, e um link de redefinição não ganha nada com HTML — ganha
 * peso e pontuação de spam.
 *
 * O domínio de `MAIL_FROM` precisa estar verificado no Resend, com os
 * registros SPF e DKIM publicados no DNS. Sem isso a API aceita a chave e
 * recusa o envio: é o 403 mais comum ao configurar.
 */
async function deliverViaResend({ to, subject, text }) {
	if (!mailApiKey || !mailFrom) {
		// Falha explícita em vez de uma requisição que o Resend recusaria com
		// 401: a causa real é configuração ausente, e a mensagem precisa dizer
		// qual. Mesmo critério do cliente do Asaas.
		throw new Error(
			"MAIL_PROVIDER=resend exige MAIL_API_KEY e MAIL_FROM" +
				(mailApiKey ? "" : " (MAIL_API_KEY está vazia)") +
				(mailFrom ? "" : " (MAIL_FROM está vazia)")
		);
	}

	let response;

	try {
		response = await fetch("https://api.resend.com/emails", {
			method: "POST",
			headers: {
				Authorization: `Bearer ${mailApiKey}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({ from: mailFrom, to, subject, text }),
			signal: AbortSignal.timeout(MAIL_TIMEOUT_MS),
		});
	} catch (error) {
		// Rede fora do ar e estouro do teto chegam os dois aqui, como exceção.
		// A `cause` preserva o erro original: a mensagem resumida vai para o log
		// de quem chama, e o stack de rede continua disponível para depurar.
		throw new Error(`Resend inacessível: ${error?.message ?? error}`, { cause: error });
	}

	if (!response.ok) {
		/**
		 * O erro vem como { name, message }. A mensagem é o que distingue chave
		 * inválida de domínio não verificado de remetente recusado — as três
		 * coisas que de fato acontecem na configuração, e que sem ela virariam
		 * um "falhou" indistinguível no log.
		 */
		const payload = await response.json().catch(() => null);

		throw new Error(
			`Resend respondeu ${response.status}` + (payload?.message ? `: ${payload.message}` : "")
		);
	}

	return { delivered: true, provider: "resend" };
}

/**
 * PONTO DE EXTENSÃO — envio real.
 *
 * Para plugar outro provedor, acrescente o ramo correspondente e nada mais:
 * nem o controller nem as rotas sabem qual provedor é. O `resend` acima é o
 * modelo — uma requisição, um teto de espera, um contrato de erro.
 *
 * O mesmo vale para SES (via @aws-sdk/client-ses) ou SMTP (via nodemailer):
 * uma função nova aqui, mais as variáveis de ambiente em config/env.js.
 *
 * Contrato: lançar em caso de falha. Quem chama trata (ver sendPasswordResetEmail).
 */
async function deliver({ to, subject, text }) {
	if (!mailProvider) {
		// Modo desenvolvimento: sem provedor configurado, o "envio" é um log.
		// É o que permite testar o fluxo inteiro sem contratar provedor — basta
		// copiar o link do terminal. Também é o que o teste automatizado observa.
		console.log(
			`[mailer] Nenhum MAIL_PROVIDER configurado; e-mail não enviado.\n` +
				`[mailer] Para: ${to}\n` +
				`[mailer] Assunto: ${subject}\n` +
				`[mailer] ${text}`
		);
		return { delivered: false, reason: "sem-provedor" };
	}

	if (mailProvider === "resend") return deliverViaResend({ to, subject, text });

	// Provedor configurado mas não implementado. Falhar explicitamente é melhor
	// que fingir envio: um MAIL_PROVIDER escrito errado em produção precisa
	// aparecer no log, não virar silêncio.
	throw new Error(`MAIL_PROVIDER="${mailProvider}" não tem implementação em utils/mailer.js`);
}

/**
 * Envia o e-mail de recuperação de senha.
 *
 * NUNCA lança. Uma falha de envio não pode quebrar a resposta de
 * /auth/forgot-password: a rota responde sempre a mesma coisa, e um erro
 * propagado aqui transformaria o tempo (ou o status) da resposta em um detector
 * de quais e-mails existem na base.
 *
 * Devolve o link gerado, para que o chamador possa registrá-lo em
 * desenvolvimento. O token em claro não é persistido em lugar nenhum.
 */
async function sendPasswordResetEmail({ to, token }) {
	const resetUrl = buildPasswordResetUrl(token);
	const subject = "Recuperação de senha — Gestão App";
	const text =
		`Você pediu para redefinir sua senha.\n\n` +
		`Abra o link abaixo para escolher uma nova senha. Ele vale por 1 hora e só\n` +
		`pode ser usado uma vez:\n\n${resetUrl}\n\n` +
		`Se não foi você, ignore este e-mail: sua senha atual continua valendo.`;

	try {
		const result = await deliver({ to, subject, text });
		return { resetUrl, ...result };
	} catch (error) {
		console.error("[mailer] falha ao enviar e-mail de recuperação", {
			to,
			provider: mailProvider || "nenhum",
			message: error?.message,
		});
		return { resetUrl, delivered: false, reason: "erro-no-envio" };
	}
}

/**
 * Envia o e-mail de verificação de endereço.
 *
 * NUNCA lança, mesmo contrato do `sendPasswordResetEmail` e pelo mesmo motivo
 * levado um passo adiante: esta função é chamada dentro de
 * `POST /auth/register`. Um erro propagado daqui faria o cadastro responder 500
 * DEPOIS de a conta já estar criada no banco — o usuário veria falha, tentaria
 * de novo e receberia "já existe uma conta com esse e-mail", sem ter nenhuma
 * forma de entrar. Provedor fora do ar não pode custar a conta; custa só o
 * e-mail, que o usuário pede de novo em /auth/resend-verification.
 *
 * Devolve o link gerado, para que o chamador possa registrá-lo em
 * desenvolvimento. O token em claro não é persistido em lugar nenhum.
 */
async function sendEmailVerification({ to, token }) {
	const verificationUrl = buildEmailVerificationUrl(token);
	/**
	 * O texto tem duas tarefas, e a primeira é não parecer um portão.
	 *
	 * O cadastro não depende desta confirmação, e um e-mail pedindo para
	 * confirmar, que chega depois de a pessoa já estar dentro, passa a
	 * impressão contrária. Daí a primeira linha. O motivo vem depois: este
	 * endereço é o único caminho de volta, e o custo de um endereço errado
	 * não aparece agora — aparece na senha perdida, meses depois.
	 */
	const subject = "Confirme seu e-mail — Gestão App";
	const text =
		`Bem-vindo ao Gestão App. Sua conta já está ativa: você não precisa\n` +
		`confirmar nada para começar a usar.\n\n` +
		`Vale confirmar porque este endereço é o seu caminho de volta. Se um dia\n` +
		`você esquecer a senha, é por aqui que recupera o acesso — e só por aqui.\n\n` +
		`O link abaixo vale por 24 horas e só pode ser usado uma vez:\n\n${verificationUrl}\n\n` +
		`Se não foi você quem se cadastrou, ignore este e-mail.`;

	try {
		const result = await deliver({ to, subject, text });
		return { verificationUrl, ...result };
	} catch (error) {
		console.error("[mailer] falha ao enviar e-mail de verificação", {
			to,
			provider: mailProvider || "nenhum",
			message: error?.message,
		});
		return { verificationUrl, delivered: false, reason: "erro-no-envio" };
	}
}

module.exports = {
	sendPasswordResetEmail,
	buildPasswordResetUrl,
	sendEmailVerification,
	buildEmailVerificationUrl,
};
