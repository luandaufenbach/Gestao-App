<template>
  <div class="gx-card__legend">
    <div class="gx-legend">
      <button
        v-for="item in series"
        :key="item.key"
        type="button"
        class="gx-legend__item"
        :aria-pressed="!hidden.includes(item.key)"
        @click="emit('toggle', item.key)"
      >
        <!-- A cor vem da série: num gráfico de categoria ela é escolhida pelo
             usuário, então é dado, e não token da paleta. -->
        <span class="gx-legend__sw" :style="{ '--c': item.color }"></span>
        <span class="gx-legend__label">{{ item.label }}</span>
        <span v-if="showTotal" class="gx-legend__val">
          {{ formatCurrency(item.totalInCents) }}
        </span>
      </button>
    </div>
  </div>
</template>

<script setup>
/**
 * Legenda clicável de um gráfico: esconde a série sem tirá-la da legenda, que
 * é o comportamento que o sistema especifica.
 *
 * ── Por que é um componente ───────────────────────────────────────────────
 *
 * A tela de relatórios tinha este bloco escrito duas vezes, idêntico salvo por
 * um `<span>`. Duas cópias do mesmo controle divergem na primeira correção que
 * alguém fizer em só uma delas — e aqui a divergência seria de acessibilidade,
 * que é a parte que ninguém revisa olhando a tela.
 *
 * ── O que ele não decide ──────────────────────────────────────────────────
 *
 * Não guarda quem está escondido: recebe a lista e emite o clique. Quem manda
 * é a tela, porque a legenda é dela — o gráfico só recebe `hidden` e desenha o
 * que sobrou. É o mesmo contrato do `ColumnChart` da skill.
 *
 * Não tem `<style>` de propósito: `gx-card__legend`, `gx-legend` e as classes
 * filhas são globais, de `design-system/graficos/charts.css`.
 */
import { useFormatters } from "../../services/useFormatters";

defineProps({
  /** `{ key, label, color }`, mais `totalInCents` quando `showTotal`. */
  series: { type: Array, required: true },
  /** As chaves escondidas no momento. */
  hidden: { type: Array, required: true },
  /**
   * Mostra o total da série ao lado do rótulo. Usado pelo gráfico empilhado,
   * onde cada faixa é de um mês e o total da janela não aparece em lugar nenhum.
   */
  showTotal: { type: Boolean, default: false },
});

const emit = defineEmits(["toggle"]);

const { formatCurrency } = useFormatters();
</script>
