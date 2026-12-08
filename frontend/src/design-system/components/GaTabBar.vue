<script setup>
/**
 * Barra de abas inferior do celular, com o FAB de "+" no meio.
 *
 * Porte em Vue de `components/navigation/TabBar.jsx` da skill
 * `gestaoapp-design`, com o CSS de `components/navigation/navigation.css`
 * (`.ga-tabbar*`). Ela é o que o `readme.md` pede abaixo de 768px, no lugar das
 * abas de topo: "bottom TabBar with center '+'", alvos de 44px, ícones de 20.
 *
 * O `AppTabs.vue` — as abas de topo que esta barra substitui — explicava por que
 * a troca não tinha sido feita antes: o FAB precisa de uma ação de criar por
 * tela, e três das quatro telas ainda não estavam migradas. Agora estão, e o
 * arquivo saiu.
 *
 * ── Diferenças de API em relação ao React ────────────────────────────────
 *
 * - Lá cada item é um `<button>` com `value` e um `onChange` que o pai
 *   interpreta. Aqui os destinos são ROTAS, então cada item é um `RouterLink`
 *   com `to`, e o estado ativo (classe + `aria-current="page"`) vem do próprio
 *   vue-router. Mesma razão explicada no `GaNavItem`.
 * - `onAdd` virou o evento `add`; `addLabel` continua sendo o nome acessível do
 *   FAB, que muda com a tela (ver `stores/pageAction.js`).
 * - `floating` não foi portado: é a variante de barra solta com margem e
 *   sombra, e esta é encostada na borda inferior da janela.
 *
 * ── Por que o FAB NÃO fica na fileira ───────────────────────────────────
 *
 * O `TabBar.jsx` divide os itens em torno do botão com `ceil(n / 2)` antes e o
 * resto depois. Isso centra o botão só quando a quantidade é PAR. O app tem
 * CINCO destinos, então a conta dava 3 de um lado e 2 do outro, e o "+" ficava
 * 31px à direita do centro — perto o bastante do meio para parecer defeito, e
 * foi exatamente assim que apareceu num vídeo de uso real.
 *
 * Centrar mantendo o botão na fileira não cabe: com o "+" ocupando 46px, os
 * três itens da esquerda ficariam com 47,5px e "Transações" (53,1px) e
 * "Dashboard" (52,5px) seriam cortados. Medido na fonte real, a 375px.
 *
 * Tirar um destino resolveria a largura, mas quem paga perderia um atalho.
 * Então o botão sai da fileira: os cinco itens dividem a barra em partes
 * iguais e o "+" flutua centralizado acima dela, preso ao meio da barra e não
 * à contagem de itens. Fica centrado com qualquer quantidade, par ou ímpar.
 *
 * Ele flutua ACIMA da barra, sem encostar — com cinco itens o centro cai em
 * cima do terceiro ("Reserva"), e um botão sobreposto taparia o ícone dele.
 * A folga para o conteúdo que rola por baixo está no `.shell__main`.
 */
import { RouterLink } from "vue-router";
import GaIcon from "./GaIcon.vue";

defineProps({
  /** `[{ to, label, icon }]`. O `icon` é um nome Lucide. */
  items: { type: Array, default: () => [] },
  /** Nome acessível do FAB: a ação de criar da tela atual. */
  addLabel: { type: String, required: true },
  /**
   * Mostra o botão central.
   *
   * Em "Minha conta" ele some: a tela é de exportar e excluir os próprios
   * dados, e um botão flutuante de criar transação ali não tem relação com a
   * tarefa. Esconder não faz a barra pular de layout porque Conta NÃO é uma
   * aba — chega pelo ícone da barra de topo, e os quatro destinos continuam
   * os mesmos em todas as telas que têm aba.
   */
  showFab: { type: Boolean, default: true },
});

defineEmits(["add"]);
</script>

<template>
  <nav class="ga-tabbar">
    <button
      v-if="showFab"
      type="button"
      class="ga-tabbar__fab"
      :aria-label="addLabel"
      :title="addLabel"
      @click="$emit('add')"
    >
      <GaIcon name="plus" :size="22" :stroke-width="2.25" />
    </button>

    <RouterLink
      v-for="item in items"
      :key="item.to"
      :to="item.to"
      class="ga-tabbar__item"
      active-class="ga-tabbar__item--active"
    >
      <GaIcon :name="item.icon" :size="20" />
      <span>{{ item.label }}</span>
    </RouterLink>
  </nav>
</template>

<!-- Sem `scoped`: ver o comentário do `GaNavItem`. -->
<style>
/* Cópia de `.ga-tabbar*` de `components/navigation/navigation.css` da skill. */
.ga-tabbar {
  /* Âncora do FAB, que é absoluto e se prende ao MEIO da barra. */
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-around;
  gap: var(--space-1);
  min-height: var(--tabbar-height);
  /*
	 * `8px 10px calc(10px + env(safe-area-inset-bottom))` na skill. A barra do
	 * sistema (iPhone com gesto, Android com barra de navegação) fica POR CIMA
	 * do rodapé da janela; sem o `env()` os rótulos ficariam embaixo dela.
	 */
  padding: var(--space-2) var(--space-2-5) calc(var(--space-2-5) + env(safe-area-inset-bottom));
  background: var(--surface-card);
  border-top: 1px solid var(--border-subtle);
}

.ga-tabbar__item {
  flex: 1;
  /*
	 * Sem isto, `flex: 1` não garante larguras iguais: o mínimo automático de
	 * um item flex é o tamanho do seu conteúdo, então um rótulo comprido
	 * ("Transações") empurraria os vizinhos e a fileira voltaria a ficar
	 * torta. Com `min-width: 0` o rótulo pode encolher e os cinco ficam
	 * exatamente do mesmo tamanho.
	 */
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  /* O alvo de 44px que o readme pede no celular. */
  min-height: var(--hit-min);
  border: 0;
  background: none;
  color: var(--text-tertiary);
  /* 10.5px é literal na skill: o rótulo da aba é menor que `--fs-micro`. */
  font: var(--fw-medium) 10.5px / 1 var(--font-ui);
  text-align: center;
  text-decoration: none;
  cursor: pointer;
  transition: color var(--dur-fast) var(--ease-out);
}
.ga-tabbar__item:hover {
  text-decoration: none;
}
.ga-tabbar__item--active {
  color: var(--text-primary);
}
.ga-tabbar__item--active .ga-icon {
  color: var(--brand-primary);
}

.ga-tabbar__fab {
  /*
	 * Preso ao meio da BARRA, não à contagem de itens: `left: 50%` mais o
	 * `translateX(-50%)` põem o centro do botão no centro exato, com cinco
	 * destinos ou com qualquer outro número.
	 *
	 * `bottom: 100%` o apoia na borda de cima da barra; o `--space-3` separa
	 * os dois. Ele não entra na barra porque, com cinco itens, o meio cai em
	 * cima do terceiro e o botão taparia o ícone.
	 */
  position: absolute;
  left: 50%;
  bottom: calc(100% + var(--space-3));
  transform: translateX(-50%);
  width: 46px;
  height: 46px;
  border-radius: var(--radius-lg);
  border: 0;
  background: var(--brand-primary);
  color: var(--text-on-brand);
  box-shadow: var(--shadow-brand);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition:
    transform var(--dur-fast) var(--ease-out),
    background var(--dur-fast) var(--ease-out);
}
.ga-tabbar__fab:hover {
  background: var(--brand-primary-hover);
}
.ga-tabbar__fab:active {
  /*
	 * O `translateX` precisa ser repetido: `transform` troca o valor inteiro,
	 * e deixar só o `scale` jogaria o botão de volta para a direita no toque —
	 * justamente o defeito que esta mudança corrige, aparecendo de novo a cada
	 * clique.
	 */
  transform: translateX(-50%) scale(0.92);
}

/*
 * ACRESCENTADO À SKILL — foco.
 *
 * O `navigation.css` não traz regra de foco para a barra. Mesma regra do
 * readme ("focus = cobalt border + 3px soft cobalt ring") usada no `GaButton`,
 * com os tokens. No item, o anel vai POR DENTRO: a barra tem 72px de altura e
 * um anel para fora seria cortado pela borda da janela.
 */
.ga-tabbar__item:focus-visible {
  outline: none;
  border-radius: var(--radius-md);
  box-shadow: inset var(--ring-focus);
}
.ga-tabbar__fab:focus-visible {
  outline: none;
  box-shadow: var(--shadow-brand), var(--ring-focus);
}
</style>
