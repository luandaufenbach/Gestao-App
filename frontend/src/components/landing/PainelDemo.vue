<template>
  <figure class="demo">
    <!--
      Moldura de janela: dá ao painel o contexto de "isto é uma tela", sem
      precisar de um print. Os três pontos são decorativos e ficam fora da
      árvore de acessibilidade — um leitor de tela não tem o que fazer com eles.
    -->
    <div class="demo__janela">
      <div class="demo__barra">
        <span class="demo__pontos" aria-hidden="true">
          <i></i><i></i><i></i>
        </span>
        <span class="demo__endereco">gestaoapp.app.br/dashboard</span>
      </div>

      <div class="demo__tela">
        <div class="demo__grade">
          <!-- Saldo ─────────────────────────────────────────────── -->
          <article class="demo__card demo__card--saldo">
            <p class="demo__rotulo">Saldo do mês</p>
            <p class="demo__valor">{{ formatCurrency(saldoInCents) }}</p>

            <dl class="demo__quebra">
              <div v-for="linha in quebra" :key="linha.rotulo" class="demo__quebraItem">
                <dt>{{ linha.rotulo }}</dt>
                <dd :class="linha.positivo ? 'demo__mais' : 'demo__menos'">
                  {{ linha.positivo ? "+" : "−" }} {{ formatCurrency(linha.valorInCents) }}
                </dd>
              </div>
            </dl>
          </article>

          <!-- Faturas ───────────────────────────────────────────── -->
          <article class="demo__card">
            <p class="demo__rotulo">Faturas · Cartão principal</p>

            <ul class="demo__faturas">
              <li v-for="fatura in faturas" :key="fatura.mes" class="demo__fatura">
                <span class="demo__faturaMes">
                  {{ fatura.mes }}
                  <small>{{ fatura.ciclo }}</small>
                </span>

                <span class="demo__faturaDireita">
                  <strong>{{ formatCurrency(fatura.valorInCents) }}</strong>
                  <span class="demo__selo" :class="`demo__selo--${fatura.estado}`">
                    {{ fatura.estado === "paga" ? "Paga" : "Aberta" }}
                  </span>
                </span>
              </li>
            </ul>
          </article>

          <!-- Gastos por categoria ──────────────────────────────── -->
          <article class="demo__card demo__card--donut">
            <p class="demo__rotulo">Gastos por categoria</p>

            <!--
              O GxDonutChart de verdade, o mesmo que o app usa na tela real
              (ver components/CategoryPieChart.vue). Redesenhar o gráfico aqui
              produziria uma imagem que o produto não tem.
            -->
            <GxDonutChart
              :data="categorias"
              :format="formatCurrency"
              :center-value="formatCompactCurrency(totalCategoriasInCents)"
              center-label="Total do mês"
              legend="bottom"
              :size="168"
              aria-label="Gastos por categoria no mês, em dados de exemplo"
            />
          </article>

          <!-- Últimas transações ───────────────────────────────── -->
          <article class="demo__card demo__card--lista">
            <p class="demo__rotulo">Últimas transações</p>

            <ul class="demo__transacoes">
              <li v-for="item in transacoes" :key="item.descricao" class="demo__transacao">
                <span class="demo__ponto" :style="{ background: item.cor }" aria-hidden="true" />

                <span class="demo__transacaoTexto">
                  <strong>{{ item.descricao }}</strong>
                  <small>{{ item.contexto }}</small>
                </span>

                <span class="demo__transacaoValor">− {{ formatCurrency(item.valorInCents) }}</span>
              </li>
            </ul>
          </article>
        </div>
      </div>
    </div>

    <figcaption class="demo__legenda">
      Telas do Gestão App com <strong>dados de exemplo</strong>. Os números são de uma conta
      fictícia criada só para esta página.
    </figcaption>
  </figure>
</template>

<script setup>
/**
 * O painel do app recriado para a landing page.
 *
 * ── Por que recriado, e não um print ──────────────────────────────────────
 *
 * Um print em PNG tem resolução fixa: fica embaçado em tela retina, pesa
 * centenas de kB e não reflui no celular — justamente onde cai o tráfego de
 * anúncio. Em HTML, a mesma tela fica nítida em qualquer densidade, reorganiza
 * as colunas sozinha e pesa quase nada.
 *
 * O preço disso é o risco de a recriação envelhecer e passar a mostrar algo que
 * o produto não faz mais. Duas defesas: o gráfico é o COMPONENTE REAL do app, e
 * os números saíram da conta fictícia semeada por `backend/scripts/demoServer.js`
 * — quem quiser conferir roda o script e compara lado a lado.
 *
 * A legenda diz "dados de exemplo" porque dizer isso é obrigação, não cortesia:
 * número inventado apresentado como real é publicidade enganosa.
 */
import { computed } from "vue";
import GxDonutChart from "@/design-system/graficos/GxDonutChart.vue";
import { useFormatters } from "@/services/useFormatters";

const { formatCurrency, formatCompactCurrency } = useFormatters();

const saldoInCents = 658130;

const quebra = [
	{ rotulo: "Receitas", valorInCents: 420000, positivo: true },
	{ rotulo: "Despesas", valorInCents: 217620, positivo: false },
	{ rotulo: "Guardado", valorInCents: 40000, positivo: false },
];

/**
 * Janeiro aparece ANTES de dezembro de propósito: é a fatura que está aberta
 * agora, porque o cartão fecha dia 1º. É a regra do mês de vencimento à vista,
 * e é o que a seção seguinte da página explica.
 */
const faturas = [
	{ mes: "Janeiro de 2027", ciclo: "fecha 01/01 · vence 08/01", valorInCents: 41670, estado: "aberta" },
	{ mes: "Dezembro", ciclo: "fecha 01/12 · vence 08/12", valorInCents: 66040, estado: "aberta" },
	{ mes: "Novembro", ciclo: "fecha 01/11 · vence 08/11", valorInCents: 59670, estado: "paga" },
];

/** As cores são as mesmas das categorias padrão (authController DEFAULT_CATEGORIES). */
const categorias = [
	{ label: "Moradia", value: 143740, color: "#0ea5e9" },
	{ label: "Mercado", value: 76250, color: "#22c55e" },
	{ label: "Outros", value: 28000, color: "#94a3b8" },
	{ label: "Combustível", value: 22000, color: "#f59e0b" },
	{ label: "Saúde", value: 9680, color: "#ef4444" },
	{ label: "Lazer", value: 3990, color: "#8b5cf6" },
];

const totalCategoriasInCents = computed(() =>
	categorias.reduce((soma, item) => soma + item.value, 0)
);

const transacoes = [
	{ descricao: "Streaming", contexto: "20/12 · Lazer · fatura jan/2027", valorInCents: 3990, cor: "#8b5cf6" },
	{ descricao: "Farmácia", contexto: "18/12 · Saúde · fatura jan/2027", valorInCents: 9680, cor: "#ef4444" },
	{ descricao: "Notebook", contexto: "15/12 · Outros · fatura jan/2027 · 3/10", valorInCents: 28000, cor: "#94a3b8" },
	{ descricao: "Aluguel", contexto: "10/12 · Moradia", valorInCents: 125000, cor: "#0ea5e9" },
];
</script>

<style scoped>
.demo {
	margin: 0;
	display: flex;
	flex-direction: column;
	gap: var(--space-3);
}

.demo__janela {
	overflow: hidden;
	border: 1px solid var(--border-default);
	border-radius: var(--radius-panel);
	background: var(--surface-card);
	box-shadow: var(--shadow-xl);
}

.demo__barra {
	display: flex;
	align-items: center;
	gap: var(--space-3);
	padding: var(--space-3) var(--space-4);
	border-bottom: 1px solid var(--border-subtle);
	background: var(--surface-sunken);
}

.demo__pontos {
	display: inline-flex;
	gap: var(--space-1-5);
}

.demo__pontos i {
	width: 10px;
	height: 10px;
	border-radius: var(--radius-pill);
	background: var(--border-strong);
}

.demo__endereco {
	font: var(--type-caption);
	color: var(--text-tertiary);
}

.demo__tela {
	padding: var(--space-4);
	background: var(--bg-app);
}

.demo__grade {
	display: grid;
	gap: var(--space-3);
	grid-template-columns: repeat(2, minmax(0, 1fr));
}

.demo__card {
	display: flex;
	flex-direction: column;
	gap: var(--space-3);
	padding: var(--card-pad-sm);
	border: 1px solid var(--border-subtle);
	border-radius: var(--radius-card);
	background: var(--surface-card);
}

.demo__card--donut {
	align-items: center;
}

.demo__rotulo {
	margin: 0;
	font: var(--type-label);
	letter-spacing: var(--ls-label);
	text-transform: uppercase;
	color: var(--text-tertiary);
}

.demo__valor {
	margin: 0;
	font: var(--type-stat);
	letter-spacing: var(--ls-heading);
	color: var(--feedback-success);
}

.demo__quebra {
	display: flex;
	flex-direction: column;
	gap: var(--space-1-5);
	margin: 0;
}

.demo__quebraItem {
	display: flex;
	justify-content: space-between;
	gap: var(--space-3);
	font: var(--type-small);
}

.demo__quebraItem dt {
	color: var(--text-secondary);
}

.demo__quebraItem dd {
	margin: 0;
	font-weight: var(--fw-medium);
}

.demo__mais {
	color: var(--feedback-success);
}

.demo__menos {
	color: var(--text-primary);
}

.demo__faturas,
.demo__transacoes {
	display: flex;
	flex-direction: column;
	gap: var(--space-2-5);
	margin: 0;
	padding: 0;
	list-style: none;
}

.demo__fatura {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: var(--space-3);
}

.demo__faturaMes {
	display: flex;
	flex-direction: column;
	font: var(--type-body-strong);
	color: var(--text-primary);
}

.demo__faturaMes small {
	font: var(--type-caption);
	color: var(--text-tertiary);
}

.demo__faturaDireita {
	display: flex;
	align-items: center;
	gap: var(--space-2);
	font: var(--type-body-strong);
}

.demo__selo {
	padding: 2px var(--space-2);
	border-radius: var(--radius-pill);
	font: var(--type-micro);
	letter-spacing: var(--ls-label);
	text-transform: uppercase;
}

.demo__selo--aberta {
	background: var(--feedback-info-bg);
	color: var(--feedback-info);
}

.demo__selo--paga {
	background: var(--feedback-success-bg);
	color: var(--feedback-success);
}

.demo__transacao {
	display: flex;
	align-items: center;
	gap: var(--space-3);
}

.demo__ponto {
	flex: none;
	width: 8px;
	height: 8px;
	border-radius: var(--radius-pill);
}

.demo__transacaoTexto {
	display: flex;
	min-width: 0;
	flex: 1;
	flex-direction: column;
}

.demo__transacaoTexto strong {
	font: var(--type-body-strong);
	color: var(--text-primary);
}

.demo__transacaoTexto small {
	overflow: hidden;
	font: var(--type-caption);
	color: var(--text-tertiary);
	text-overflow: ellipsis;
	white-space: nowrap;
}

.demo__transacaoValor {
	font: var(--type-body-strong);
	color: var(--text-primary);
	white-space: nowrap;
}

.demo__legenda {
	font: var(--type-small);
	color: var(--text-tertiary);
	text-align: center;
}

@media (max-width: 760px) {
	.demo__grade {
		grid-template-columns: minmax(0, 1fr);
	}

	/* No celular, a lista longa é a primeira coisa a sair: o argumento é o
	   saldo e a fatura, não o extrato. */
	.demo__card--lista {
		display: none;
	}
}
</style>
