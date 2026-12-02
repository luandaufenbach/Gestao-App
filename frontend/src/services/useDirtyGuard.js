import { computed, ref } from "vue";

/**
 * Responde a pergunta que o `GaModal` faz pela prop `dirty`: há algo que se
 * perderia ao fechar?
 *
 * É comparação com um PONTO DE PARTIDA, não "tem conteúdo". A diferença só
 * aparece no formulário de EDIÇÃO, onde os campos já nascem cheios: ali "tem
 * conteúdo" seria sempre verdade, e quem só abriu uma meta para olhar receberia
 * "descartar alterações?" sem ter alterado nada. Ruído assim ensina a clicar em
 * "descartar" no reflexo, e aí a proteção deixa de proteger.
 *
 * Mora aqui, e não dentro de cada formulário, por causa do `markPristine`: a
 * regra de QUANDO remarcar é sutil, cada tela a redescobriria, e esquecê-la não
 * quebra nada de forma visível — só faz a confirmação aparecer na hora errada.
 *
 * @param {() => string} snapshot Estado atual dos campos, serializado. Comparar
 *   duas strings é mais barato e menos sujeito a engano de referência do que
 *   comparar objetos; quem chama decide quais campos entram.
 */
export function useDirtyGuard(snapshot) {
	const baseline = ref(snapshot());

	/**
	 * Marca o estado ATUAL como ponto de partida.
	 *
	 * Chame DEPOIS de preencher os campos, em TODA porta que abre o formulário
	 * — a de criar e a de editar. A view não é remontada a cada abertura, então
	 * o ponto de partida sobrevive ao fechamento: sem remarcar, a segunda
	 * abertura começa comparando com o que ficou da primeira.
	 */
	function markPristine() {
		baseline.value = snapshot();
	}

	return {
		isDirty: computed(() => snapshot() !== baseline.value),
		markPristine,
	};
}
