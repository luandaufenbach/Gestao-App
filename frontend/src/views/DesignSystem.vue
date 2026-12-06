<script setup>
import { ref } from "vue";
/**
 * Página de amostra da fundação do design system (ROADMAP 1.3).
 *
 * Fica FORA do fluxo do app: a rota `/design-system` não aparece em nenhum
 * menu e nenhuma tela leva até ela. Serve para conferir tokens, fontes e o
 * botão sem tocar nas telas de produção.
 *
 * Por que rota do Vue e não um HTML estático em `public/`: um arquivo
 * estático não passa pelo Vite nem pelo PostCSS, então provaria o CSS dele,
 * não o do app. Aqui o que se vê é exatamente a cascata que a etapa 1.4 vai
 * encontrar — mesmo build, mesmas layers, mesma ordem de import. A rota é
 * carregada sob demanda, então não entra no bundle de quem não abre a página.
 *
 * Os nomes de raio (`--radius-md`, `--radius-lg`…) pertencem ao Tailwind
 * enquanto as telas antigas usarem `rounded-*` (ver `design-system/index.css`),
 * então esta página usa só `--radius-pill`, que não tem conflito. Raio entra
 * na amostra quando a etapa 1.4 liberar os nomes.
 */
import GaButton from "../design-system/components/GaButton.vue";
import GaIcon from "../design-system/components/GaIcon.vue";
import GxColumnChart from "../design-system/graficos/GxColumnChart.vue";
import GxDonutChart from "../design-system/graficos/GxDonutChart.vue";
import { ICON_NAMES } from "../design-system/icons";
import {
  VARIANTS,
  SIZES,
  RAMPS,
  SEMANTIC,
  TYPE_STYLES,
  demoCurrency,
  demoCompact,
  DEMO_ROWS,
  DEMO_SERIES,
  DEMO_STACK,
  DEMO_STACK_ROWS,
  DEMO_DONUT,
} from "./designSystemDemo";

/* Estado da legenda clicável da amostra. */
const demoHidden = ref([]);
const demoToggle = (key) => {
  const i = demoHidden.value.indexOf(key);
  if (i >= 0) demoHidden.value.splice(i, 1);
  else demoHidden.value.push(key);
};
</script>

<template>
  <div class="ds">
    <header class="ds__head">
      <p class="ds__eyebrow">Design system gestaoApp</p>
      <h1 class="ds__h1">Fundação</h1>
      <p class="ds__lead">
        Tokens, fontes e o botão base. Página fora do fluxo do app, para conferir a fundação sem
        mexer nas telas.
      </p>
    </header>

    <section class="ds__section">
      <h2 class="ds__h2">Botão</h2>
      <p class="ds__note">
        Passe o mouse para ver o estado de hover, pressione para a escala de 0,97 e use Tab para o
        foco: borda cobalt e anel de 3px.
      </p>

      <div class="ds__rows">
        <div v-for="variant in VARIANTS" :key="variant.name" class="ds__row">
          <div class="ds__rowHead">
            <span class="ds__rowName">{{ variant.name }}</span>
            <span class="ds__rowHint">{{ variant.label }}</span>
          </div>
          <div class="ds__samples" :class="{ 'ds__samples--onBrand': variant.name === 'glass' }">
            <GaButton v-for="size in SIZES" :key="size" :variant="variant.name" :size="size">
              Nova transação
            </GaButton>
            <GaButton :variant="variant.name" disabled>Desabilitado</GaButton>
          </div>
        </div>
      </div>

      <h3 class="ds__h3">Largura total</h3>
      <div class="ds__block">
        <GaButton variant="primary" size="lg" block>Salvar transação</GaButton>
      </div>

      <h3 class="ds__h3">Com ícone</h3>
      <p class="ds__note">
        Os ícones entram por slot e herdam o tamanho do botão: 14, 16 e 18 pixels.
      </p>
      <div class="ds__samples">
        <GaButton v-for="size in SIZES" :key="size" :size="size">
          <template #icon>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          </template>
          Nova transação
        </GaButton>
        <GaButton variant="secondary">
          Avançar
          <template #iconRight>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </template>
        </GaButton>
      </div>
    </section>

    <section class="ds__section">
      <h2 class="ds__h2">Ícones</h2>
      <p class="ds__note">
        Os {{ ICON_NAMES.length }} ícones Lucide do sistema, traço 1,75 e cantos redondos. Tamanhos
        da escala: 12–14 em metadados, 16–17 em navegação e botões, 20 na barra de abas.
      </p>
      <div class="ds__icons">
        <div v-for="name in ICON_NAMES" :key="name" class="ds__icon">
          <GaIcon :name="name" :size="20" />
          <span class="ds__swatchName">{{ name }}</span>
        </div>
      </div>

      <h3 class="ds__h3">Escala de tamanho</h3>
      <div class="ds__samples">
        <GaIcon v-for="size in [12, 14, 16, 17, 20, 24]" :key="size" name="target" :size="size" />
      </div>
    </section>

    <section class="ds__section">
      <h2 class="ds__h2">Cor</h2>
      <div v-for="ramp in RAMPS" :key="ramp.name" class="ds__ramp">
        <h3 class="ds__h3">{{ ramp.name }}</h3>
        <div class="ds__swatches">
          <div v-for="step in ramp.steps" :key="step" class="ds__swatch">
            <div class="ds__chip" :style="{ background: `var(--${step})` }"></div>
            <span class="ds__swatchName">{{ step }}</span>
          </div>
        </div>
      </div>

      <h3 class="ds__h3">Aliases semânticos</h3>
      <div v-for="group in SEMANTIC" :key="group.group" class="ds__ramp">
        <p class="ds__groupName">{{ group.group }}</p>
        <div class="ds__swatches">
          <div v-for="name in group.names" :key="name" class="ds__swatch">
            <div class="ds__chip" :style="{ background: `var(--${name})` }"></div>
            <span class="ds__swatchName">{{ name }}</span>
          </div>
        </div>
      </div>
    </section>

    <section class="ds__section">
      <h2 class="ds__h2">Tipografia</h2>
      <p class="ds__note">
        Outfit em títulos, números e interface. Plus Jakarta Sans em texto corrido.
      </p>
      <div class="ds__types">
        <div v-for="style in TYPE_STYLES" :key="style.token" class="ds__type">
          <div class="ds__typeMeta">
            <span class="ds__rowName">{{ style.token }}</span>
            <span class="ds__rowHint">{{ style.spec }}</span>
          </div>
          <p class="ds__typeSample" :style="{ font: `var(--${style.token})` }">
            {{ style.sample }}
          </p>
        </div>
      </div>
    </section>

    <section class="ds__section">
      <h2 class="ds__h2">Gráficos</h2>
      <p class="ds__note">
        Camada <code>graficos/</code> da skill, portada do JSX para Vue. SVG, tokens
        <code>--chart-*</code> e classes <code>gx-</code>. Passe o ponteiro nas colunas e nas
        fatias.
      </p>

      <h3 class="ds__h3">Card do sistema, com legenda clicável</h3>
      <!--
        Esta é a moldura que as telas usam: `gx-card` com título como pergunta,
        subtítulo de período e escopo, legenda acima do gráfico. Clique nos
        itens da legenda para esconder a série.
      -->
      <section class="gx-card" aria-label="Receita e despesa por mês">
        <div class="gx-card__head">
          <div class="gx-card__titles">
            <h4 class="gx-card__title">Receita e despesa por mês</h4>
            <p class="gx-card__sub">últimos 6 meses · por competência</p>
          </div>
        </div>

        <div class="gx-card__legend">
          <div class="gx-legend">
            <button
              v-for="item in DEMO_SERIES"
              :key="item.key"
              type="button"
              class="gx-legend__item"
              :aria-pressed="!demoHidden.includes(item.key)"
              @click="demoToggle(item.key)"
            >
              <span class="gx-legend__sw" :style="{ '--c': item.color }"></span>
              <span class="gx-legend__label">{{ item.label }}</span>
            </button>
          </div>
        </div>

        <div class="gx-card__body">
          <GxColumnChart
            :data="DEMO_ROWS"
            :series="DEMO_SERIES"
            :hidden="demoHidden"
            mode="grouped"
            :y-format="demoCompact"
            aria-label="Exemplo de receita e despesa em seis meses."
          />
        </div>
      </section>

      <h3 class="ds__h3">Colunas empilhadas</h3>
      <div class="ds__chart">
        <GxColumnChart
          :data="DEMO_STACK_ROWS"
          :series="DEMO_STACK"
          mode="stacked"
          :y-format="demoCompact"
          aria-label="Exemplo de despesa por categoria em seis meses."
        />
      </div>

      <h3 class="ds__h3">Coluna única com realce no período atual</h3>
      <div class="ds__chart">
        <GxColumnChart
          :data="DEMO_STACK_ROWS"
          :series="[{ key: 'c0', label: 'Mercado', format: demoCurrency }]"
          :highlight="DEMO_STACK_ROWS.length - 1"
          :y-format="demoCompact"
          aria-label="Exemplo de gasto com mercado, com o mês atual em destaque."
        />
      </div>

      <h3 class="ds__h3">Rosca</h3>
      <div class="ds__chart">
        <!-- `center-value` compacto: a fonte do centro é fixa em 26px e o
             valor cheio não cabe no furo. -->
        <GxDonutChart
          :data="DEMO_DONUT"
          :format="demoCurrency"
          :center-value="demoCompact(DEMO_DONUT.reduce((s, i) => s + i.value, 0))"
          center-label="Despesa"
          aria-label="Exemplo de distribuição por categoria."
        />
      </div>
    </section>
  </div>
</template>

<style scoped src="./DesignSystem.css"></style>
