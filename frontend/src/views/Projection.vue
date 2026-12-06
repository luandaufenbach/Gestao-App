<template>
  <div class="proj">
    <header class="proj__head">
      <h1 class="proj__title">Projeção de caixa</h1>
      <p class="proj__subtitle">
        O que já está comprometido daqui para a frente, começando pelo mês atual.
      </p>
    </header>

    <p v-if="loading" class="proj__state">Carregando...</p>

    <PaywallNotice
      v-else-if="paywalled"
      title="Projeção faz parte do Pro"
      feature="projecao"
      :message="error"
    />

    <p v-else-if="error" class="proj__state proj__state--error">{{ error }}</p>

    <template v-else>
      <!--
        Mesmo ritmo dos cards do dashboard: rótulo pequeno em maiúsculas, o
        número em destaque, detalhes miúdos embaixo.
      -->
      <section class="proj__total">
        <div class="proj__totalHead">
          <span class="proj__label">A sair nos próximos {{ months }} meses</span>
          <span class="proj__labelIcon">
            <GaIcon name="calendar-days" :size="16" />
          </span>
        </div>

        <p class="proj__totalValue">{{ formatCurrency(totalCommittedInCents) }}</p>

        <dl class="proj__lines">
          <div class="proj__line">
            <dt>Faturas de cartão</dt>
            <dd>{{ formatCurrency(totalInvoicesInCents) }}</dd>
          </div>
          <div class="proj__line">
            <dt>Débitos agendados</dt>
            <dd>{{ formatCurrency(totalDebitsInCents) }}</dd>
          </div>
        </dl>

        <!--
          O aviso é a parte mais importante da tela.
          Sem ele o número grande é lido como saldo ou como gasto do mês, e
          aí a projeção passa a informar o contrário do que calcula.
        -->
        <GaNote tone="warning" icon="info">
          Isto é dinheiro que <strong>ainda vai sair</strong>: faturas em aberto e lançamentos no
          débito já marcados para o futuro. Não é o seu saldo, e não é o que você já gastou.
        </GaNote>
      </section>

      <!--
        Estado vazio honesto. A série vem completa e zerada quando não há
        compromisso nenhum, então desenhar as barras daria seis retângulos
        vazios — um gráfico dizendo "zero" sem explicar nada.
      -->
      <section v-if="isEmpty" class="proj__empty">
        <p class="proj__emptyTitle">Nada comprometido nos próximos meses.</p>
        <p class="proj__emptyText">
          Você não tem fatura em aberto nem lançamento no débito com data futura. Compras parceladas
          e faturas aparecem aqui no mês em que vencem.
        </p>
      </section>

      <template v-else>
        <!--
          O que a lista abaixo não responde: a FORMA da janela. A lista é boa
          para "quanto sai em março" e péssima para "qual mês pesa mais" — a
          barrinha de proporção dentro de cada linha compara com o pico, mas
          não deixa ver os seis meses de uma vez.

          Empilhado porque a coluna é a soma de duas coisas de naturezas
          diferentes: a fatura que fecha e o débito já agendado. Separá-las é o
          que mostra de onde vem o mês pesado.
        -->
        <section class="proj__card">
          <div class="proj__cardHead">
            <span class="proj__label">A sair, mês a mês</span>
          </div>

          <GxColumnChart
            :data="chartRows"
            :series="CHART_SERIES"
            mode="stacked"
            :y-format="formatCompactCurrency"
            :aria-label="`Valor a sair em cada um dos próximos ${months} meses. ${chartSummary}`"
          />

          <ul class="proj__legend">
            <li class="proj__legendItem">
              <span class="proj__swatch proj__swatch--invoices"></span>
              Faturas de cartão
            </li>
            <li class="proj__legendItem">
              <span class="proj__swatch proj__swatch--debits"></span>
              Débitos agendados
            </li>
          </ul>
        </section>

        <ul class="proj__list">
          <li v-for="entry in series" :key="entry.month" class="proj__month">
            <!--
            A linha inteira é o botão: a área de clique passa dos 44px de
            altura em qualquer tela, inclusive em volta da seta.
          -->
            <button
              type="button"
              class="proj__row"
              :aria-expanded="isOpen(entry)"
              @click="toggle(entry)"
            >
              <div class="proj__rowTop">
                <span class="proj__monthLabel">
                  {{ entry.label }}
                  <span v-if="entry.month === currentMonth" class="proj__current">(mês atual)</span>
                </span>

                <span class="proj__rowEnd">
                  <span
                    class="proj__amount"
                    :class="{ 'proj__amount--zero': entry.committedInCents === 0 }"
                  >
                    {{ formatCurrency(entry.committedInCents) }}
                  </span>
                  <GaIcon
                    name="chevron-down"
                    :size="16"
                    :class="['proj__chev', { 'proj__chev--open': isOpen(entry) }]"
                  />
                </span>
              </div>

              <!-- Barra de proporção: a régua é o mês mais pesado da janela. -->
              <div class="proj__bar">
                <div
                  class="proj__barFill"
                  :class="{ 'proj__barFill--peak': isPeak(entry) }"
                  :style="{ width: barPercent(entry) + '%' }"
                ></div>
              </div>

              <p class="proj__summary">{{ summaryLine(entry) }}</p>
            </button>

            <div v-if="isOpen(entry)" class="proj__detail">
              <section v-if="entry.cards.length">
                <h2 class="proj__sectionTitle">
                  <GaIcon name="credit-card" :size="14" />
                  Faturas por cartão
                </h2>

                <ul class="proj__cards">
                  <li v-for="card in entry.cards" :key="card.cardId" class="proj__card">
                    <div class="proj__cardMain">
                      <!-- A cor é do cartão, escolhida pelo usuário: é dado. O
                         padrão segue o de "Meus cartões" (`--ink-900`). -->
                      <span
                        class="proj__dot"
                        :style="{ background: card.color || 'var(--ink-900)' }"
                      ></span>
                      <div class="proj__cardText">
                        <p class="proj__cardName">
                          {{ card.name }}
                          <span v-if="card.lastFourDigits" class="proj__cardDigits">
                            ····{{ card.lastFourDigits }}
                          </span>
                        </p>
                        <p class="proj__cardMeta">
                          vence {{ formatDate(card.dueDate) }}
                          <template v-if="card.installmentCount > 0">
                            · {{ installmentsLabel(card.installmentCount) }}
                          </template>
                        </p>
                      </div>
                    </div>

                    <div class="proj__cardEnd">
                      <p
                        class="proj__cardValue"
                        :class="{ 'proj__amount--zero': card.committedInCents === 0 }"
                      >
                        {{ formatCurrency(card.committedInCents) }}
                      </p>
                      <!--
                      Fatura quitada chega com committedInCents zero. Ela fica
                      na lista com o selo: some da projeção sem explicação, o
                      usuário procura a fatura que sabe que existe.
                    -->
                      <span v-if="card.committedInCents === 0" class="proj__paid">paga</span>
                      <p v-else-if="card.paidInCents > 0" class="proj__cardMeta">
                        de {{ formatCurrency(card.totalInCents) }}
                      </p>
                    </div>
                  </li>
                </ul>
              </section>

              <section v-if="entry.debitsInCents > 0">
                <h2 class="proj__sectionTitle">
                  <!-- Mesmo ícone de saída no débito da lista de transações: a
                     `arrow-up` girada meia volta. Ver TransactionRow.vue. -->
                  <GaIcon name="arrow-up" :size="14" class="proj__flip" />
                  Débitos agendados
                </h2>
                <div class="proj__debits">
                  <!--
                  Texto curto de propósito: em 375px a versão longa ocupava
                  três linhas e empurrava o valor para o canto.
                -->
                  <p class="proj__debitsText">No débito, com data neste mês e ainda por sair.</p>
                  <p class="proj__debitsValue">{{ formatCurrency(entry.debitsInCents) }}</p>
                </div>
              </section>

              <p v-if="!entry.cards.length && entry.debitsInCents === 0" class="proj__nothing">
                Nada comprometido neste mês.
              </p>
            </div>
          </li>
        </ul>
      </template>
    </template>

    <!--
      O FAB da barra inferior abre "Nova transação" aqui: esta tela não tem ação
      de criar própria, e "Nova transação" é a ação principal do app. Ver
      `stores/pageAction.js`. Sem ano/mês, o modal já sugere a data de hoje —
      que é o certo, porque a projeção começa sempre no mês corrente e não
      obedece a nenhuma navegação de mês.
    -->
    <NewTransactionalModal
      v-if="showNewTransaction"
      @close="showNewTransaction = false"
      @transaction-created="handleTransactionCreated"
    />
  </div>
</template>

<script setup>
/**
 * Projeção de caixa (ROADMAP 1.1).
 *
 * Tela própria, e não um card no dashboard, por um motivo concreto: o
 * dashboard inteiro é governado pela navegação de mês, e esta série NÃO é —
 * ela começa sempre no mês corrente, pois `GET /dashboard/projection` não
 * aceita year/month. Um card que ignorasse as setas de mês ao lado de cinco
 * que as obedecem pareceria quebrado. Além disso a abertura por mês (faturas
 * por cartão + débitos) precisa de altura, que a grade do dashboard não tem.
 *
 * ── MIGRADA para o design system gestaoApp (ROADMAP 1.4) ─────────────────
 *
 * Nenhuma requisição, nenhum estado e nenhum evento mudou. As cores que
 * COMUNICAM, e de onde vieram:
 *
 *   antes                        depois                      o que diz
 *   bg-amber-500 (barra do pico) --orange-500                o mês mais pesado
 *   bg-amber-300 (demais barras) --orange-100                os outros meses
 *   amber-50/amber-900 (aviso)   GaNote tone="warning"       atenção
 *   text-emerald-700 ("paga")    --feedback-success          concluída
 *   text-slate-300 (valor zero)  --text-tertiary             zero ainda é dado
 *
 * Laranja continua laranja: é o sinal de atenção do sistema, e é o mesmo que o
 * card de faturas usa na barra de "parcial". A escala do sistema não tem
 * `orange-300`, então o degrau claro é o `--orange-100` — a diferença entre as
 * duas barras continua legível porque o trilho é cinza (`--ink-100`), frio, e
 * as duas barras são quentes.
 *
 * O selo "paga" era texto laranja-esverdeado solto em 10px; virou a pílula
 * `.ga-badge--sm` com os mesmos tokens do selo "paga" do card de faturas, que
 * já havia sido migrado. Dois lugares, um desenho.
 *
 * Os cinco ícones saíram do Heroicons para o conjunto Lucide da skill:
 * CalendarDays -> calendar-days, InformationCircle -> info, ChevronDown ->
 * chevron-down, CreditCard -> credit-card. BanknotesIcon não tem equivalente
 * nos 74 ícones da skill; "débito agendado" é a mesma coisa que a saída no
 * débito da lista de transações, então usa o mesmo desenho de lá: a `arrow-up`
 * girada meia volta.
 *
 * ── Esqueleto de navegação ───────────────────────────────────────────────
 *
 * A casca (`div > Navbar + main`) saiu daqui: a navegação e o `<main>` são do
 * `AppShell`.
 *
 * O FAB da barra inferior do celular precisa de uma ação de criar por tela, e
 * esta é a tela que não tem uma: a projeção é leitura de uma série que o
 * backend monta a partir do que já existe. A ação registrada é "Nova
 * transação", a principal do app — ver `stores/pageAction.js`. Criar um débito
 * com data futura MUDA esta série, então o `load()` roda depois de criar; sem
 * ele a tela ficaria mostrando o número velho e pareceria quebrada.
 */
import { onMounted } from "vue";
import GaIcon from "@/design-system/components/GaIcon.vue";
import GxColumnChart from "@/design-system/graficos/GxColumnChart.vue";
import GaNote from "@/design-system/components/GaNote.vue";
import NewTransactionalModal from "../components/NewTransactionalModal.vue";
import PaywallNotice from "../components/PaywallNotice.vue";
import { useFormatters } from "../services/useFormatters";
import { useProjection } from "../services/useProjection";
import { useProjectionView } from "../services/useProjectionView";
import { useNewTransactionAction } from "../stores/pageAction";

const { formatCurrency, formatCompactCurrency, formatDate } = useFormatters();

const {
  months,
  series,
  loading,
  error,
  paywalled,
  load,
  totalCommittedInCents,
  totalInvoicesInCents,
  totalDebitsInCents,
  peakInCents,
  isEmpty,
  barPercent,
} = useProjection();

const {
  currentMonth,
  isOpen,
  CHART_SERIES,
  chartRows,
  chartSummary,
  isPeak,
  toggle,
  installmentsLabel,
  summaryLine,
} = useProjectionView({ series, peakInCents });

const { showNewTransaction, handleTransactionCreated } = useNewTransactionAction(load);

onMounted(load);
</script>

<style scoped src="./Projection.css"></style>
