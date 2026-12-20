<script setup>
/**
 * A fatura de exemplo do herói da página pública.
 *
 * ── O que ela substituiu, e por quê ──────────────────────────────────────
 *
 * Aqui ficava a calculadora interativa. Na campanha de dezembro ela teve ZERO
 * usos em 366 visitas — nem um dígito digitado. O pedido era alto demais para
 * o momento: quem acabou de tocar num anúncio não vai preencher quatro campos
 * sobre o próprio dinheiro num site que não conhece.
 *
 * O lugar é o mesmo e o trabalho é o oposto. Em vez de PEDIR os números da
 * pessoa para mostrar o que o app faz, mostra o resultado pronto. Zero esforço
 * do visitante, e a promessa do título deixa de ser afirmação e vira imagem:
 * uma compra de janeiro aparecendo numa fatura de fevereiro.
 *
 * ── Por que diz "Exemplo", em letra pequena mas legível ──────────────────
 *
 * Porque é. Um painel desenhado como produto, sem rótulo, é confundido com
 * dado real — e nesta página, que fala de dinheiro de quem a lê, isso seria
 * mentir sobre a origem do número.
 *
 * ── Por que os valores vêm em centavos ───────────────────────────────────
 *
 * Mesma regra do resto do app: dinheiro é inteiro, e a conversão para reais só
 * acontece na exibição, pelo `formatCurrency`. Escrever "R$ 2.347,90" direto no
 * template abriria a primeira exceção à regra justamente na vitrine.
 */
import { FATURA_EXEMPLO } from "./conteudo";
import { useFormatters } from "@/services/useFormatters";
import GaIcon from "@/design-system/components/GaIcon.vue";

const { formatCurrency } = useFormatters();
</script>

<template>
  <figure class="fatura">
    <div class="fatura__painel">
      <header class="fatura__topo">
        <span class="fatura__icone"><GaIcon name="credit-card" :size="18" /></span>
        <div>
          <p class="fatura__titulo">Fatura de {{ FATURA_EXEMPLO.mes }}</p>
          <p class="fatura__meta">
            fecha {{ FATURA_EXEMPLO.fecha }} · vence {{ FATURA_EXEMPLO.vence }}
          </p>
        </div>
        <span class="fatura__selo">em aberto</span>
      </header>

      <ul class="fatura__lista">
        <li v-for="item in FATURA_EXEMPLO.itens" :key="item.descricao" class="fatura__linha">
          <span class="fatura__desc">
            {{ item.descricao }}
            <span v-if="item.parcela" class="fatura__parcela">{{ item.parcela }}</span>
            <span class="fatura__quando">{{ item.quando }}</span>
          </span>
          <span class="fatura__valor">{{ formatCurrency(item.valorInCents) }}</span>
        </li>
        <li class="fatura__linha fatura__linha--resto">
          <span class="fatura__desc">{{ FATURA_EXEMPLO.resto }}</span>
        </li>
      </ul>

      <footer class="fatura__rodape">
        <span class="fatura__totalRotulo">Total até agora</span>
        <span class="fatura__total">{{ formatCurrency(FATURA_EXEMPLO.totalInCents) }}</span>
      </footer>
    </div>

    <figcaption class="fatura__legenda">
      Exemplo. As compras de janeiro estão na fatura de fevereiro, que é quando elas serão cobradas.
    </figcaption>
  </figure>
</template>

<style scoped>
.fatura {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  width: 100%;
  max-width: 420px;
}

/* Painel, e não card: no herói ele flutua sobre o fundo, então leva o raio
   maior e a sombra que o readme reserva para o que paira. */
.fatura__painel {
  background: var(--surface-card);
  border-radius: var(--radius-panel);
  box-shadow: var(--shadow-lg);
  padding: var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.fatura__topo {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

/* O ladrilho tingido em que os ícones moram nos cards de dado, conforme o
   readme da skill. */
.fatura__icone {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--radius-md);
  background: var(--brand-primary-soft);
  color: var(--brand-primary);
}

.fatura__titulo {
  font: var(--fw-semibold) var(--fs-body) / 1.3 var(--font-display);
}
.fatura__meta {
  font: var(--type-caption);
  color: var(--text-tertiary);
}

.fatura__selo {
  margin-left: auto;
  flex: none;
  padding: 4px 10px;
  border-radius: var(--radius-pill);
  background: var(--feedback-info-bg);
  color: var(--feedback-info);
  font: var(--fw-medium) var(--fs-micro) / 1.4 var(--font-ui);
}

.fatura__lista {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  list-style: none;
}

.fatura__linha {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-3);
}

.fatura__desc {
  /* `min-width: 0` é o que permite o texto encurtar em vez de empurrar o valor
     para fora do painel num aparelho estreito. */
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--space-2);
  font: var(--type-small);
  color: var(--text-primary);
}

.fatura__quando {
  font: var(--type-caption);
  color: var(--text-tertiary);
}

.fatura__parcela {
  padding: 2px 6px;
  border-radius: var(--radius-sm);
  background: var(--surface-sunken);
  color: var(--text-secondary);
  font: var(--fw-medium) var(--fs-micro) / 1.4 var(--font-ui);
}

.fatura__valor {
  flex: none;
  font: var(--fw-medium) var(--fs-small) / 1.4 var(--font-ui);
  /* Alinha as casas decimais de uma coluna de números. */
  font-variant-numeric: tabular-nums;
}

.fatura__linha--resto .fatura__desc {
  font: var(--type-caption);
  color: var(--text-tertiary);
}

.fatura__rodape {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-3);
  padding-top: var(--space-4);
  border-top: 1px solid var(--border-subtle);
}

.fatura__totalRotulo {
  font: var(--type-small);
  color: var(--text-secondary);
}

.fatura__total {
  font: var(--fw-semibold) var(--fs-stat) / 1 var(--font-display);
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.fatura__legenda {
  font: var(--type-caption);
  color: var(--text-tertiary);
  text-wrap: pretty;
}
</style>
