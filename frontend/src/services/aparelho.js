/**
 * O que este aparelho já fez, e que muda o que a próxima tela mostra.
 *
 * Hoje guarda um fato só: se alguma entrada ou cadastro já foi concluído aqui.
 * É o que decide qual dos dois formulários a tela de `/login` abre quando a
 * URL não manda — ver `views/Login.vue`.
 *
 * ── Por que não mora no `stores/auth.js` ─────────────────────────────────
 *
 * Porque não é sessão. A sessão morre no `logout`; este fato não, e é
 * justamente depois do logout que ele importa — quem saiu continua sendo
 * alguém que já tem conta, e tem de continuar vendo "entrar".
 *
 * ── Por que todo acesso vai dentro de try/catch ──────────────────────────
 *
 * `localStorage` LANÇA, e não devolve nulo, quando o navegador bloqueia o
 * armazenamento: modo privado, cookies de terceiros desligados, e os
 * navegadores embutidos em aplicativos — que é de onde vinha todo o tráfego
 * pago. Deixar escapar daqui derrubaria a tela de entrar inteira, para
 * economizar uma preferência. O custo de perder a marca é um padrão pior numa
 * tela; o custo de não tratar é a tela não abrir.
 */

const JA_ENTROU = "ga:ja-entrou";

/** Alguma entrada ou cadastro já foi concluído neste aparelho? */
export function jaEntrouNesteAparelho() {
	try {
		return localStorage.getItem(JA_ENTROU) === "1";
	} catch {
		// Sem armazenamento, todo visitante parece novo. É o lado seguro do erro.
		return false;
	}
}

/** Registra que acabou de acontecer. Chamado depois do sucesso, nunca antes. */
export function marcarQueEntrou() {
	try {
		localStorage.setItem(JA_ENTROU, "1");
	} catch {
		// Sem armazenamento: o padrão volta a ser "criar conta". Aceitável.
	}
}
