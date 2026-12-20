<template>
  <RouterLink to="/login" :class="classe" @click="trackEvent('entrar_clicado', { posicao })">
    {{ texto }}
  </RouterLink>
</template>

<script setup>
/**
 * O link para entrar numa conta que já existe, nos três lugares da página
 * pública em que ele aparece: topo, herói e rodapé.
 *
 * ── Por que ele ganhou evento próprio ─────────────────────────────────────
 *
 * Ele era um `RouterLink` cru, sem rastreio nenhum, e isso escondeu o que mais
 * importava em 17/12: das três pessoas vindas de anúncio que chegaram em
 * `/login` naquele dia, DUAS entraram por aqui, e uma delas sem ter rolado um
 * pixel da página. No painel esses cliques não existiam — `cta_clicado` ficava
 * em um, e a conclusão fácil era "ninguém clica em nada".
 *
 * ── Por que o `posicao` passou a existir, em 20/12 ────────────────────────
 *
 * A versão anterior não tinha a propriedade, e o comentário dela justificava a
 * ausência dizendo que o botão aparecia "num lugar só". Era falso: o topo e o
 * rodapé tinham, cada um, a SUA cópia crua do link, sem evento nenhum.
 *
 * O preço disso apareceu na leitura final do teste pago. Nove pessoas vindas
 * de anúncio chegaram em `/login` e só quatro `cta_clicado` foram gravados; a
 * diferença saiu pelos dois links não rastreados, e `entrar_clicado` fechou a
 * campanha inteira em ZERO — não porque ninguém clicou, mas porque o único
 * lugar instrumentado era o herói.
 *
 * Três cópias de um link é o mesmo defeito que `BotaoCriarConta` já resolvia
 * do seu lado: quem mexe em duas esquece a terceira, e o painel passa a mentir
 * sem quebrar nada. Agora há um componente só, e `posicao` diz de onde veio.
 *
 * ── Por que NÃO é um `cta_clicado` com outra `posicao` ────────────────────
 *
 * Porque a pergunta que o `cta_clicado` responde é "qual dos quatro lugares da
 * página convence a criar conta", e ela se compara entre as posições. Jogar
 * aqui dentro um clique de intenção diferente — entrar numa conta que já
 * existe — contamina exatamente essa comparação.
 *
 * ── O que este evento revelou, e que o código ainda não conserta ──────────
 *
 * `/login` sem `?mode=register` abre o formulário de ENTRAR. Quem vem de
 * anúncio e toca aqui cai numa tela pedindo a senha de uma conta que não tem —
 * o mesmo defeito que esta landing page existe para corrigir, de volta por uma
 * porta lateral. O rastreio mede o tamanho do buraco; não o tapa.
 */
import { computed } from "vue";
import { trackEvent } from "@/services/analytics";

const props = defineProps({
  /** De onde na página veio o clique: `topo`, `hero` ou `rodape`. */
  posicao: { type: String, required: true },
  /**
   * O rótulo. O herói diz a frase inteira porque disputa a atenção com o botão
   * principal ao lado; topo e rodapé são navegação, e cabem em uma palavra.
   */
  texto: { type: String, default: "Entrar" },
  /**
   * `secondary` ao lado do CTA principal, `ghost` na barra do topo e `link` no
   * rodapé — onde não é botão nenhum, e quem pinta é o CSS do próprio rodapé.
   *
   * O `link` funciona porque o `<a>` renderizado é a RAIZ deste componente, e
   * só a raiz herda a marca de escopo do pai. Um seletor `scoped` do rodapé
   * alcança este elemento; não alcançaria nada que estivesse dentro dele.
   */
  variante: { type: String, default: "secondary" },
  /** `sm` na barra do topo, `lg` no corpo da página. Ignorado pelo `link`. */
  tamanho: { type: String, default: "lg" },
});

const classe = computed(() =>
  props.variante === "link" ? null : `ga-btn ga-btn--${props.variante} ga-btn--${props.tamanho}`
);
</script>
