/**
 * Trava a rolagem do fundo enquanto um modal está aberto.
 *
 * O MOTIVO: com a folha de "Nova transação" aberta no celular, o gesto de
 * rolar pegava a página ATRÁS do modal. Quem está preenchendo o formulário
 * encosta o dedo fora do campo, a tela de trás anda, e ao fechar o modal a
 * pessoa está em outro ponto da lista — sem ter pedido nada disso.
 *
 * `position: fixed` no `body`, e não `overflow: hidden`. O overflow sozinho é
 * mais simples, mas o Safari do iPhone o ignora para o gesto de arrastar, e o
 * app é PWA instalado no celular: ali o bug apareceria exatamente igual.
 *
 * O preço do `position: fixed` é que o documento perde a posição de rolagem,
 * então ela é guardada na entrada e reposta na saída. Sem isso, fechar o modal
 * jogaria a pessoa para o topo — trocaria um incômodo por outro pior.
 *
 * A contagem (`abertos`) existe porque dois modais podem se sobrepor: o de
 * pagar fatura abre a partir da tela que já tem outro. Sem contar, o primeiro
 * a fechar destravaria o fundo com o segundo ainda aberto.
 */
import { onMounted, onUnmounted } from "vue";

let abertos = 0;
let scrollY = 0;
let anterior = null;

/** Só o que esta trava mexe — repor o resto apagaria estilo de outra pessoa. */
const PROPRIEDADES = ["position", "top", "left", "right", "width", "overflow", "paddingRight"];

function travar() {
	if (abertos++ > 0) return;

	const body = document.body;
	scrollY = window.scrollY;
	anterior = Object.fromEntries(PROPRIEDADES.map((p) => [p, body.style[p]]));

	/*
	 * No desktop, travar faz a barra de rolagem sumir e a página inteira pula
	 * alguns pixels para a direita atrás do modal. Repor a largura dela como
	 * padding segura o layout no lugar. No celular a barra tem largura zero e
	 * esta conta não faz nada.
	 */
	const barra = window.innerWidth - document.documentElement.clientWidth;
	if (barra > 0) body.style.paddingRight = `${barra}px`;

	body.style.position = "fixed";
	body.style.top = `-${scrollY}px`;
	body.style.left = "0";
	body.style.right = "0";
	body.style.width = "100%";
	body.style.overflow = "hidden";
}

function destravar() {
	if (abertos === 0) return;
	if (--abertos > 0) return;

	Object.assign(document.body.style, anterior);
	anterior = null;

	/*
	 * `instant`, não `smooth`: isto não é uma rolagem que a pessoa pediu, é a
	 * reposição de onde ela já estava. Animar faria a tela deslizar sozinha
	 * depois de fechar o modal, que é justamente o efeito que se quer evitar.
	 */
	window.scrollTo({ top: scrollY, behavior: "instant" });
}

/**
 * Trava enquanto o componente que chama estiver montado.
 *
 * Os modais do app são criados e destruídos com `v-if`, então montar e
 * desmontar já é "abrir" e "fechar": não precisa de prop de estado.
 */
export function useScrollLock() {
	onMounted(travar);
	onUnmounted(destravar);
}
