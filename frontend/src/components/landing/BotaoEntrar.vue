<template>
  <RouterLink
    to="/login"
    class="ga-btn ga-btn--secondary ga-btn--lg"
    @click="trackEvent('entrar_clicado')"
  >
    Já tenho conta
  </RouterLink>
</template>

<script setup>
/**
 * O botão secundário do herói, para quem já usa o app.
 *
 * ── Por que ele ganhou evento próprio ─────────────────────────────────────
 *
 * Ele era um `RouterLink` cru, sem rastreio nenhum, e isso escondeu o que mais
 * importava em 17/12: das três pessoas vindas de anúncio que chegaram em
 * `/login` naquele dia, DUAS entraram por aqui, e uma delas sem ter rolado um
 * pixel da página. No painel esses cliques não existiam — `cta_clicado` ficava
 * em um, e a conclusão fácil era "ninguém clica em nada".
 *
 * ── Por que NÃO é um `cta_clicado` com outra `posicao` ────────────────────
 *
 * Porque a pergunta que o `cta_clicado` responde é "qual dos quatro lugares da
 * página convence a criar conta", e ela se compara entre as posições. Jogar
 * aqui dentro um clique de intenção diferente — entrar numa conta que já
 * existe — contamina exatamente essa comparação.
 *
 * Sem propriedade nenhuma: o botão aparece num lugar só, e `posicao` seria um
 * campo que nunca varia.
 *
 * ── O que este evento vai revelar, e que o código não conserta ────────────
 *
 * `/login` sem `?mode=register` abre o formulário de ENTRAR. Quem vem de
 * anúncio e toca aqui cai numa tela pedindo a senha de uma conta que não tem —
 * o mesmo defeito que esta landing page existe para corrigir, de volta por uma
 * porta lateral. O rastreio mede o tamanho do buraco; não o tapa.
 */
import { trackEvent } from "@/services/analytics";
</script>
