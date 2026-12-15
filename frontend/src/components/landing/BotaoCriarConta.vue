<template>
  <RouterLink
    :to="CRIAR_CONTA"
    :class="`ga-btn ga-btn--${variante} ga-btn--${tamanho}`"
    @click="trackEvent('cta_clicado', { posicao })"
  >
    Criar conta grátis
  </RouterLink>
</template>

<script setup>
/**
 * O botão de criar conta, nos quatro lugares em que a página pública o repete:
 * topo, primeira dobra, seção de privacidade e fim.
 *
 * ── Por que virou componente agora ───────────────────────────────────────
 *
 * Enquanto era só um link, repetir não custava nada. Com o `cta_clicado` passa
 * a custar: o evento precisa dizer DE ONDE veio o clique, e quatro cópias da
 * mesma chamada são quatro lugares para alguém mexer em três e esquecer o
 * quarto — e um `posicao` errado não quebra nada, só mente no painel.
 *
 * O destino e o texto também param de poder divergir entre as quatro.
 */
import { trackEvent } from "@/services/analytics";
import { CRIAR_CONTA } from "./conteudo";

defineProps({
  /** De onde na página veio o clique. Vai cru para o evento. */
  posicao: { type: String, required: true },
  /** `primary` em fundo claro; `secondary` em cima do cobalt chapado. */
  variante: { type: String, default: "primary" },
  /** `sm` na barra do topo, `lg` no corpo da página. */
  tamanho: { type: String, default: "lg" },
});
</script>
