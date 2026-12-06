<template>
  <header class="lp__topo">
    <div class="lp__container lp__topoLinha">
      <p class="lp__marca">Gestão App</p>

      <nav class="lp__topoAcoes" aria-label="Acesso">
        <!--
          Âncora da própria página, e não RouterLink: o destino é uma seção
          desta mesma rota. Some abaixo de 640px, onde os quatro itens não
          cabem na barra — e onde a página é lida rolando de cima a baixo,
          passando pela seção de preço de qualquer jeito.
        -->
        <a href="#precos" class="lp__topoLink">Preços</a>
        <RouterLink to="/login" class="ga-btn ga-btn--ghost ga-btn--sm">Entrar</RouterLink>
        <RouterLink :to="CRIAR_CONTA" class="ga-btn ga-btn--primary ga-btn--sm">
          Criar conta grátis
        </RouterLink>
      </nav>
    </div>
  </header>
</template>

<script setup>
/**
 * A barra fixa do topo da página pública.
 *
 * Separada de `views/Landing.vue` porque é moldura, não conteúdo: ela não
 * argumenta nada, só dá saída para entrar e para o preço. O que a página diz
 * está nas seções; o que ela oferece de navegação está aqui e no rodapé.
 */
import { CRIAR_CONTA } from "./conteudo";
</script>

<style scoped>
/*
 * `.lp__container` está repetida aqui e no rodapé, de propósito.
 *
 * O estilo da Landing é `scoped`, e `scoped` não atravessa fronteira de
 * componente: a marca de escopo do pai cai apenas na raiz do filho, então uma
 * regra do pai para o `<div>` de dentro não chegaria. Como esta é a única
 * classe compartilhada que o topo usa, repetir onze linhas sai mais barato do
 * que tornar a folha inteira global — o que mudaria a especificidade de todos
 * os seletores e os colocaria para disputar com o CSS do design system.
 */
.lp__container {
  width: 100%;
  max-width: 1080px;
  margin: 0 auto;
  padding: 0 var(--space-6);
}

.lp__topo {
  position: sticky;
  top: 0;
  z-index: var(--z-sticky);
  border-bottom: 1px solid var(--border-subtle);
  /* Fundo opaco, e não translúcido: o painel de demonstração passa por baixo
	   e um blur deixaria o texto do topo ilegível sobre os números. */
  background: var(--surface-card);
}

.lp__topoLinha {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  height: var(--topbar-height);
}

.lp__marca {
  margin: 0;
  font: var(--fw-semibold) var(--fs-title) / 1 var(--font-display);
  letter-spacing: var(--ls-title);
}

.lp__topoAcoes {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.lp__topoLink {
  display: inline-flex;
  align-items: center;
  height: var(--control-sm);
  padding: 0 var(--space-2);
  font: var(--fw-medium) var(--fs-caption) / 1 var(--font-ui);
  color: var(--text-secondary);
  text-decoration: none;
  border-radius: var(--radius-control);
}

.lp__topoLink:hover {
  color: var(--text-link);
}

@media (max-width: 640px) {
  .lp__container {
    padding: 0 var(--page-pad-mobile);
  }

  .lp__topoLink {
    display: none;
  }
}
</style>
