import { onBeforeUnmount, ref } from "vue";

/**
 * Dois valores do sistema precisam existir em JS, não em CSS: o ponto de corte
 * do `matchMedia` e a folga entre o controle e o painel, que entra no cálculo
 * de posição. Ler do token é o que impede os dois de virarem número solto.
 */
export function tokenPx(name) {
	if (typeof window === "undefined") return NaN;
	const raw = getComputedStyle(document.documentElement).getPropertyValue(name);
	const parsed = Number.parseFloat(raw);
	return Number.isFinite(parsed) ? parsed : NaN;
}

/**
 * Um painel preso a uma caixa: posiciona, mantém dentro da janela e some
 * sozinho quando o usuário clica fora, rola ou redimensiona.
 *
 * ── Por que é um módulo à parte ──────────────────────────────────────────
 *
 * Nada aqui sabe o que o painel mostra. São três contas de geometria e três
 * ouvintes globais, e era metade do que fazia o `GaSelect.vue` passar de 500
 * linhas — misturado com o protocolo de teclado da lista, que é outro
 * assunto inteiro.
 *
 * Recebe o elemento âncora e o que fazer para sumir; devolve o `ref` do
 * painel e o estilo a aplicar nele. Os ouvintes são soltos no
 * `onBeforeUnmount` do componente que chamou, então esquecer de desligá-los
 * deixou de ser possível.
 */
export function useAnchoredPanel(anchor, dismiss) {
	const panelEl = ref(null);
	const panelStyle = ref({});

	const GAP = tokenPx("--space-2");
	const gap = Number.isFinite(GAP) ? GAP : 0;

	/** A caixa, e não o botão: o painel se alinha ao `.ga-input` inteiro. */
	function boxRect() {
		const trigger = anchor.value;
		if (!trigger) return null;
		return (trigger.closest(".ga-input") ?? trigger).getBoundingClientRect();
	}

	/**
	 * Posição fixa calculada a partir da caixa, com o painel teleportado para o
	 * `<body>`: é isso que o tira do `overflow` do card e do corpo rolável do
	 * modal. A camada é `--z-tooltip` (80), acima de `--z-modal` (60) e do
	 * diálogo de confirmação (70), então nenhum `z-index` solto é necessário.
	 *
	 * O painel abre para baixo e vira para cima só quando sobra mais espaço
	 * acima. A altura máxima é o espaço disponível menos a folga, então ele nunca
	 * passa da borda da janela e quem define quantas linhas aparecem é a janela,
	 * não um número escolhido a dedo.
	 */
	function updatePosition() {
		const rect = boxRect();
		if (!rect) return;

		const below = Math.max(0, window.innerHeight - rect.bottom - gap);
		const above = Math.max(0, rect.top - gap);
		const dropUp = above > below;

		panelStyle.value = {
			left: `${rect.left}px`,
			minWidth: `${rect.width}px`,
			maxWidth: `${Math.max(0, window.innerWidth - gap * 2)}px`,
			maxHeight: `${dropUp ? above : below}px`,
			...(dropUp
				? { bottom: `${window.innerHeight - rect.top + gap}px` }
				: { top: `${rect.bottom + gap}px` }),
		};
	}

	/**
	 * Segunda passada, depois que o painel existe: ele cresce com o conteúdo (o
	 * rótulo da opção não pode ser cortado, senão não se distinguem as opções),
	 * então a borda direita só é conhecida depois de medir.
	 */
	function keepInsideViewport() {
		const panel = panelEl.value;
		const rect = boxRect();
		if (!panel || !rect) return;

		const width = panel.getBoundingClientRect().width;
		const overflow = rect.left + width - (window.innerWidth - gap);
		if (overflow > 0) {
			panelStyle.value = {
				...panelStyle.value,
				left: `${Math.max(gap, rect.left - overflow)}px`,
			};
		}
	}

	function onPointerDown(event) {
		const inside =
			panelEl.value?.contains(event.target) ||
			anchor.value?.closest(".ga-input")?.contains(event.target);

		if (!inside) dismiss();
	}

	/**
	 * Captura, para pegar também a rolagem do corpo do modal e das listas internas
	 * — eventos de `scroll` não sobem na fase de bolha. A rolagem DENTRO do painel
	 * é a exceção óbvia: ela é o que faz a lista longa funcionar.
	 */
	function onScroll(event) {
		if (panelEl.value?.contains(event.target)) return;
		dismiss();
	}

	function onResize() {
		dismiss();
	}

	function bindGlobalListeners() {
		document.addEventListener("pointerdown", onPointerDown, true);
		window.addEventListener("scroll", onScroll, true);
		window.addEventListener("resize", onResize);
	}

	function unbindGlobalListeners() {
		document.removeEventListener("pointerdown", onPointerDown, true);
		window.removeEventListener("scroll", onScroll, true);
		window.removeEventListener("resize", onResize);
	}

	onBeforeUnmount(unbindGlobalListeners);

	return {
		panelEl,
		panelStyle,
		updatePosition,
		keepInsideViewport,
		bindGlobalListeners,
		unbindGlobalListeners,
	};
}
