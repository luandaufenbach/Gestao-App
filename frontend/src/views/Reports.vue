<template>
  <div class="rep">
    <header class="rep__head">
      <div class="rep__headText">
        <h1 class="rep__title">Relatórios</h1>
        <p class="rep__subtitle">
          Como foram os últimos meses, até o mês atual: evolução, categorias e variação.
        </p>
      </div>

      <!--
        Seletor de janela. `aria-pressed` e não `aria-current`: são botões que
        mudam o conteúdo da própria tela, não links para outro lugar.
      -->
      <div class="rep__windows" role="group" aria-label="Tamanho da janela">
        <button
          v-for="option in REPORT_WINDOWS"
          :key="option"
          type="button"
          class="rep__window"
          :class="{ 'rep__window--active': option === months }"
          :aria-pressed="option === months"
          @click="setMonths(option)"
        >
          {{ option }} meses
        </button>
      </div>
    </header>

    <p v-if="loading" class="rep__state">Carregando...</p>

    <PaywallNotice
      v-else-if="paywalled"
      title="Relatórios fazem parte do Pro"
      feature="relatorios"
      :message="error"
    />

    <p v-else-if="error" class="rep__state rep__state--error">{{ error }}</p>

    <template v-else>
      <!-- Mesmo ritmo dos cards do dashboard: rótulo miúdo em maiúsculas, o
           número em destaque, composição embaixo. -->
      <section class="rep__total">
        <div class="rep__totalHead">
          <span class="rep__label">Nos últimos {{ months }} meses</span>
          <span class="rep__labelIcon">
            <GaIcon name="trending-up" :size="16" />
          </span>
        </div>

        <p class="rep__totalValue" :class="resultClass(totals.netResultInCents)">
          {{ formatCurrency(totals.netResultInCents) }}
        </p>
        <p class="rep__totalCaption">
          resultado do período: receita menos despesa, mês a mês somado
        </p>

        <dl class="rep__lines">
          <div class="rep__line">
            <dt>Receita</dt>
            <dd>{{ formatCurrency(totals.incomeInCents) }}</dd>
          </div>
          <div class="rep__line">
            <dt>Despesa</dt>
            <dd>{{ formatCurrency(totals.expenseInCents) }}</dd>
          </div>
          <div class="rep__line">
            <dt>Despesa média por mês</dt>
            <dd>{{ formatCurrency(totals.averageExpenseInCents) }}</dd>
          </div>
        </dl>

        <!--
          O aviso é o que impede a leitura errada: este número NÃO é saldo em
          conta. A compra no crédito conta no mês em que foi feita, e o
          pagamento da fatura não conta de novo.
        -->
        <GaNote tone="info" icon="info">
          Despesa aqui é por <strong>competência</strong>: a compra no crédito pesa no mês em que
          foi feita, e o pagamento da fatura não conta outra vez. Para saber quando o dinheiro sai
          da conta, veja a projeção.
        </GaNote>
      </section>

      <section v-if="isEmpty" class="rep__empty">
        <p class="rep__emptyTitle">Nenhuma receita ou despesa nos últimos {{ months }} meses.</p>
        <p class="rep__emptyText">
          Lance receitas e despesas para o relatório ter o que comparar. Com dois meses de
          histórico, a variação mês a mês já aparece.
        </p>
      </section>

      <template v-else>
        <!--
          ── Evolução por mês ─────────────────────────────────────────────

          A moldura é a do sistema (`gx-card`), e não um card inventado aqui:
          título como PERGUNTA em sentence case, subtítulo com período e
          escopo, legenda acima do gráfico — a anatomia que o README da camada
          `graficos/` define. O `gx-card` também declara `container-type`, que
          é o que faz as consultas `@container` do `charts.css` valerem.
        -->
        <section class="gx-card" aria-label="Receita e despesa por mês">
          <div class="gx-card__head">
            <div class="gx-card__titles">
              <h2 class="gx-card__title">Receita e despesa por mês</h2>
              <p class="gx-card__sub">últimos {{ months }} meses · por competência</p>
            </div>
          </div>

          <!--
            Legenda clicável: esconde a série sem tirá-la da legenda, que é o
            comportamento que o sistema especifica. Com receita e despesa na
            mesma escala, isolar uma das duas é o jeito de ler o mês em que a
            despesa encostou na receita.
          -->
          <SeriesLegend
            :series="evolutionSeries"
            :hidden="evolutionHidden"
            @toggle="toggle(evolutionHidden, $event)"
          />

          <div class="gx-card__body">
            <GxColumnChart
              :data="evolutionRows"
              :series="evolutionSeries"
              :hidden="evolutionHidden"
              mode="grouped"
              :y-format="formatCompactCurrency"
              :aria-label="`Receita e despesa de cada mês. ${evolutionSummary}`"
            />
          </div>
        </section>

        <!-- ── Comparativo por categoria ──────────────────────────────── -->
        <section class="gx-card" aria-label="Para onde o dinheiro foi">
          <div class="gx-card__head">
            <div class="gx-card__titles">
              <h2 class="gx-card__title">Para onde o dinheiro foi</h2>
              <p class="gx-card__sub">despesa por categoria, mês a mês</p>
            </div>
          </div>

          <template v-if="chartCategories.length">
            <!-- Esta legenda carrega também o total da janela de cada
                 categoria, que o gráfico não mostra — é o `gx-legend__val`. -->
            <SeriesLegend
              :series="categorySeries"
              :hidden="categoryHidden"
              show-total
              @toggle="toggle(categoryHidden, $event)"
            />

            <div class="gx-card__body">
              <GxColumnChart
                :data="categoryRows"
                :series="categorySeries"
                :hidden="categoryHidden"
                mode="stacked"
                :y-format="formatCompactCurrency"
                :aria-label="`Despesa por categoria em cada mês. ${categoriesSummary}`"
              />
            </div>
          </template>

          <p v-else class="rep__nothing">Nenhuma despesa com categoria no período.</p>
        </section>

        <!-- ── Variação mês a mês ─────────────────────────────────────── -->
        <section class="rep__card">
          <div class="rep__cardHead">
            <span class="rep__label">Variação mês a mês</span>
          </div>

          <ul class="rep__months">
            <li v-for="item in series" :key="item.month" class="rep__month">
              <div class="rep__monthTop">
                <span class="rep__monthLabel">
                  {{ item.label }}
                  <span v-if="item.month === currentMonth" class="rep__currentTag"
                    >(mês atual)</span
                  >
                </span>

                <span class="rep__monthEnd">
                  <span
                    class="rep__monthValue"
                    :class="{ 'rep__monthValue--zero': item.expenseInCents === 0 }"
                  >
                    {{ formatCurrency(item.expenseInCents) }}
                  </span>
                  <!--
                    Gasto que SUBIU é vermelho e gasto que CAIU é verde: aqui a
                    cor fala do bolso, não do sinal do número.
                  -->
                  <span class="rep__delta" :class="deltaClass(item.change.expenseInCents)">
                    {{ deltaLabel(item.change) }}
                  </span>
                </span>
              </div>

              <!-- Barra de proporção: a régua é o mês de maior despesa. -->
              <div class="rep__bar">
                <div class="rep__barFill" :style="{ width: barPercent(item) + '%' }"></div>
              </div>

              <p class="rep__monthSummary">{{ summaryLine(item) }}</p>
            </li>
          </ul>
        </section>
      </template>
    </template>

    <!--
      O FAB da barra inferior abre "Nova transação": esta tela é de leitura e
      não tem ação de criar própria. Criar um lançamento MUDA a série, então o
      `load()` roda depois — sem ele a tela ficaria mostrando o número velho.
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
 * Relatórios de 3 a 12 meses (ROADMAP 1.2).
 *
 * Três perguntas, uma por seção, na ordem em que se olha:
 *
 *   evolução por mês        receita, despesa e resultado de cada mês
 *   comparativo por categoria  para onde o dinheiro foi, mês a mês
 *   variação mês a mês      subiu ou caiu em relação ao mês anterior
 *
 * ── Por que é tela própria, e não card no dashboard ──────────────────────
 *
 * Pelo mesmo motivo da projeção: o dashboard é governado pela navegação de
 * mês, e esta série não é — ela termina sempre no mês corrente, porque
 * `GET /reports/monthly` não aceita year/month. Um card que ignorasse as setas
 * de mês ao lado de cinco que as obedecem pareceria quebrado.
 *
 * ── Competência, não caixa ───────────────────────────────────────────────
 *
 * A despesa de cada mês é a do mês da COMPRA, incluindo o crédito, e o
 * pagamento de fatura não entra. É a pergunta "quanto a minha vida custou em
 * setembro". A projeção responde a outra, "quando o dinheiro sai da conta", e
 * por isso conta a fatura no mês do vencimento. Misturar as duas contaria o
 * mesmo gasto duas vezes — ver o cabeçalho do `reportController.js`.
 *
 * ── Os gráficos saíram do canvas ─────────────────────────────────────────
 *
 * Os dois eram Chart.js em canvas, e canvas não resolve `var(--token)`: seis
 * cores do design system estavam copiadas à mão como hexa aqui dentro. Agora
 * são `GxColumnChart`, da camada `graficos/` do design system, em SVG — o
 * token vale direto e o tema escuro vem junto.
 *
 * ── O resultado deixou de ser linha no gráfico ────────────────────────────
 *
 * A evolução mostrava receita e despesa em barras e o resultado numa linha por
 * cima. O `ColumnChart` da skill não tem série de linha, e o `ComboChart`, que
 * tem, é para volume × TAXA com dois eixos — não é o caso de um resultado em
 * reais no mesmo eixo das barras.
 *
 * O número não se perdeu: ele é o valor grande do card do topo e aparece mês a
 * mês na linha de resumo da seção "Variação mês a mês".
 *
 * As cores das CATEGORIAS continuam não sendo token: vêm do backend, de cada
 * categoria cadastrada pelo usuário, e é isso que casa a faixa da barra com a
 * bolinha da legenda.
 */
import { ref, onMounted } from "vue";
import GaIcon from "@/design-system/components/GaIcon.vue";
import GaNote from "@/design-system/components/GaNote.vue";
import GxColumnChart from "@/design-system/graficos/GxColumnChart.vue";
import NewTransactionalModal from "../components/NewTransactionalModal.vue";
import PaywallNotice from "../components/PaywallNotice.vue";
import SeriesLegend from "../components/reports/SeriesLegend.vue";
import { useFormatters } from "../services/useFormatters";
import { useReports, REPORT_WINDOWS } from "../services/useReports";
import { useReportsView } from "../services/useReportsView";
import { definePageAction } from "../stores/pageAction";

const { formatCurrency, formatCompactCurrency } = useFormatters();

const {
  months,
  series,
  totals,
  chartCategories,
  loading,
  error,
  paywalled,
  isEmpty,
  peakExpenseInCents,
  load,
  setMonths,
} = useReports();

const {
  currentMonth,
  evolutionSummary,
  categoriesSummary,
  evolutionRows,
  evolutionSeries,
  categorySeries,
  categoryRows,
  evolutionHidden,
  categoryHidden,
  toggle,
  barPercent,
  resultClass,
  deltaClass,
  deltaLabel,
  summaryLine,
} = useReportsView({ series, chartCategories, peakExpenseInCents });

/** Modal de "Nova transação", aberto só pelo FAB da barra inferior. */
const showNewTransaction = ref(false);

definePageAction({
  label: "Nova transação",
  run: () => (showNewTransaction.value = true),
});

function handleTransactionCreated() {
  showNewTransaction.value = false;
  load();
}


onMounted(load);
</script>

<style scoped src="./Reports.css"></style>
