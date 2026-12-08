<template>
  <div class="plans">
    <header class="plans__head">
      <h1 class="plans__title">Plano</h1>
      <p class="plans__subtitle">
        Grátis é o presente; pago é o futuro e o passado. Lançar, categorizar, cartões e metas nunca
        deixam de ser gratuitos.
      </p>
    </header>

    <p v-if="loading && !state" class="plans__state">Carregando...</p>

    <template v-else>
      <GaNote v-if="hasPaidAccess" tone="success" icon="check">
        Plano Pro ativo até {{ formatDate(validUntil) }}.
        <template v-if="status === 'canceled'">
          A renovação foi cancelada, e o acesso vale até essa data.
        </template>
      </GaNote>

      <!--
        Quem é anterior ao paywall precisa saber TRÊS coisas: que o acesso
        continua, até quando, e que ninguém vai cobrar sem avisar. Omitir a
        data transformaria a cortesia em susto no dia em que ela acabasse.
      -->
      <GaNote v-else-if="grandfatheredUntil" tone="info" icon="star">
        Você já usava o app antes do plano pago existir, então tudo continua aberto para você até
        {{ formatDate(grandfatheredUntil) }} — sem cobrança e sem cartão. Depois dessa data, os
        recursos do Pro passam a precisar de assinatura; o resto do app segue grátis, como sempre.
      </GaNote>

      <!--
        O aviso de cobrança em aberto carrega o link. Dizer que há dívida e não
        dizer como pagá-la é um beco sem saída, ainda mais porque o botão ao
        lado vira "Cancelar assinatura" para quem já tem cobrança de pé.
      -->
      <GaNote v-else-if="isAwaitingPayment" tone="warning" icon="clock">
        Cobrança criada e ainda não paga.
        <template v-if="invoiceUrl">
          <a class="plans__link" :href="invoiceUrl" target="_blank" rel="noopener noreferrer">
            Abrir a página de pagamento
          </a>
          — o acesso abre assim que o Pix for compensado, o que costuma levar poucos minutos.
        </template>
        <template v-else>
          Não foi possível carregar a página de pagamento agora. Ela fica guardada no provedor:
          recarregue esta tela em alguns minutos para tentar de novo. Não assine outra vez, ou a
          cobrança vai duplicar.
        </template>
      </GaNote>

      <!-- Comparação antes do preço: quem não entende o que ganha não assina. -->
      <section class="plans__grid">
        <article class="plans__card">
          <span class="plans__label">Grátis</span>
          <p class="plans__price">R$ 0</p>
          <p class="plans__cardSub">Para sempre, sem cartão.</p>
        </article>

        <article class="plans__card plans__card--pro">
          <span class="plans__ribbon">Mais completo</span>
          <span class="plans__label plans__label--pro">Pro</span>

          <!--
            O anual vem marcado porque é o que sustenta a aquisição paga: o
            dinheiro entra inteiro no primeiro dia. O mensal existe sobretudo
            como âncora — é contra ele que o desconto do anual aparece.
          -->
          <div class="plans__cycles" role="radiogroup" aria-label="Ciclo de cobrança">
            <button
              v-for="plano in orderedPlans"
              :key="plano.id"
              type="button"
              role="radio"
              :aria-checked="plano.id === selectedPlanId"
              class="plans__cycle"
              :class="{ 'plans__cycle--on': plano.id === selectedPlanId }"
              @click="selectedPlanId = plano.id"
            >
              <span class="plans__cycleHead">
                <span class="plans__cycleName">{{ plano.name }}</span>
                <span v-if="savingsFor(plano)" class="plans__save">
                  -{{ savingsFor(plano) }}%
                </span>
              </span>

              <span class="plans__price">
                {{ formatCurrency(plano.priceInCents) }}
                <span class="plans__per">
                  {{ plano.cycle === "YEARLY" ? "por ano" : "por mês" }}
                </span>
              </span>

              <span v-if="monthlyEquivalent(plano)" class="plans__cardSub">
                equivale a {{ monthlyEquivalent(plano) }} por mês
              </span>
            </button>
          </div>

          <GaButton
            v-if="hasPaidAccess || isAwaitingPayment"
            variant="secondary"
            block
            :disabled="busy"
            @click="askCancel"
          >
            Cancelar assinatura
          </GaButton>
          <GaButton v-else variant="primary" block @click="openForm"> Assinar com Pix </GaButton>
        </article>
      </section>

      <!--
        Tabela de comparação.

        É uma `<table>` de verdade, e não uma grade de divs: são dados
        tabulares, e com `<th scope>` o leitor de tela anuncia "Relatórios,
        Grátis, não incluído" em vez de ler um check solto.

        No celular ela NÃO vira cartões empilhados: a comparação lado a lado é
        a razão de a tabela existir, e empilhada ela perde o sentido. O que
        encolhe são as colunas e a fonte.
      -->
      <section class="plans__compare">
        <h2 class="plans__compareTitle">O que o Pro abre</h2>

        <table class="cmp">
          <thead>
            <tr>
              <th scope="col" class="cmp__feature"></th>
              <th scope="col">Grátis</th>
              <th scope="col" class="cmp__pro">Pro</th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="row in COMPARISON" :key="row.label">
              <th scope="row" class="cmp__feature">
                <span class="cmp__featureName">{{ row.label }}</span>
                <span v-if="row.hint" class="cmp__hint">{{ row.hint }}</span>
              </th>

              <td class="cmp__cell cmp__cell--no">
                <GaIcon name="x" :size="16" />
                <span class="cmp__sr">não incluído</span>
              </td>

              <!-- Recurso ainda não entregue mostra "em breve" no lugar do
                   check: dizer que já existe é vender o que o app não faz. -->
              <td v-if="row.soon" class="cmp__cell">
                <span class="cmp__soon">em breve</span>
              </td>
              <td v-else class="cmp__cell cmp__cell--yes">
                <GaIcon name="check" :size="16" />
                <span class="cmp__sr">incluído</span>
              </td>
            </tr>
          </tbody>
        </table>

        <p class="cmp__free">
          Todo o resto é grátis para sempre: lançamentos sem limite, categorias, cartões, metas,
          compras parceladas, dashboard do mês e a fatura do ciclo atual.
        </p>

        <!--
          Reversão de risco logo abaixo da tabela, que é onde a objeção aparece.
          Os três pontos são verificáveis no próprio app: o cancelamento é o
          botão acima, o Pix não guarda cartão e exportar/excluir é do grátis.
        -->
        <ul class="plans__reassure">
          <li>
            <GaIcon name="check" :size="15" />
            Cancela quando quiser, pelo próprio app — o acesso vale até o fim do período já pago.
          </li>
          <li>
            <GaIcon name="check" :size="15" />
            Pagamento por Pix. Nenhum cartão fica salvo conosco.
          </li>
          <li>
            <GaIcon name="check" :size="15" />
            Exportar e excluir seus dados continua no grátis, assinando ou não.
          </li>
        </ul>
      </section>

      <!--
        O CPF é exigência da API do provedor, não nossa. Dizer isso na tela
        evita a leitura de que estamos coletando documento por capricho.
      -->
      <section v-if="showForm && !hasPaidAccess" ref="formSection" class="plans__form">
        <h2 class="plans__formTitle">Dados para a cobrança</h2>

        <GaField
          v-slot="{ id }"
          label="CPF ou CNPJ"
          :tone="formError ? 'error' : 'default'"
          :hint="
            formError || 'Exigido pelo Asaas para emitir a cobrança. Não fica guardado conosco.'
          "
        >
          <input
            :id="id"
            ref="cpfInput"
            v-model="cpfCnpj"
            type="text"
            inputmode="numeric"
            placeholder="000.000.000-00"
            @keyup.enter="submit"
          />
        </GaField>

        <GaButton variant="primary" :disabled="busy" @click="submit">
          {{ busy ? "Gerando cobrança..." : "Gerar Pix" }}
        </GaButton>
      </section>

      <p v-if="error" class="plans__state plans__state--error">{{ error }}</p>
    </template>

    <ConfirmDialog
      :open="confirmingCancel"
      :busy="busy"
      title="Cancelar assinatura"
      :message="cancelMessage"
      confirm-label="Cancelar assinatura"
      @confirm="doCancel"
      @cancel="confirmingCancel = false"
    />
  </div>
</template>

<script setup>
/**
 * Tela de planos (ROADMAP 2.2 e 2.3).
 *
 * É o destino do `PaywallNotice`: sem ela, a recusa de um recurso pago não
 * tinha para onde apontar e o paywall virava beco sem saída.
 *
 * O preço NÃO está escrito aqui. Vem de `catalog`, que o backend devolve a
 * partir de `config/plans.js` — número de preço em duas fontes diverge no dia
 * em que uma das duas muda, e quem descobre é o cliente.
 */
import { onMounted } from "vue";
import GaNote from "@/design-system/components/GaNote.vue";
import GaButton from "@/design-system/components/GaButton.vue";
import GaField from "@/design-system/components/GaField.vue";
import GaIcon from "@/design-system/components/GaIcon.vue";
import ConfirmDialog from "../components/ConfirmDialog.vue";
import { useSubscription } from "../stores/subscription";
import { useFormatters } from "../services/useFormatters";
import { useSubscriptionFlow } from "../services/useSubscriptionFlow";
import { trackEvent } from "../services/analytics";

/**
 * Tabela de comparação.
 *
 * ── Por que só quatro linhas ─────────────────────────────────────────────
 *
 * A primeira versão tinha treze, agrupadas, e nove delas traziam check nos
 * dois lados. Linha igual nas duas colunas não decide nada: ela só empurra a
 * decisão para baixo da dobra, e a pessoa desiste antes de chegar lá.
 *
 * Aqui ficam APENAS as diferenças. O que é grátis nos dois planos virou uma
 * frase abaixo da tabela — continua dito, e dito em um quinto do espaço.
 *
 * ── A regra que não muda ─────────────────────────────────────────────────
 *
 * Nenhuma linha promete o que o app não faz. A foto do cupom fiscal está no
 * ROADMAP (3.1 a 3.3) e NÃO está implementada: a coluna Pro mostra "em breve",
 * não um check. Quem assina e não encontra o recurso pede o dinheiro de volta
 * e não volta mais. Quando existir, é só apagar o `soon`.
 */
const COMPARISON = [
  {
    label: "Relatórios de 3 a 12 meses",
    hint: "evolução, categorias e variação mês a mês",
  },
  {
    label: "Projeção de caixa",
    hint: "quanto ainda vai sair nos próximos meses",
  },
  {
    label: "Faturas de ciclos futuros",
    hint: "o que as parcelas já comprometeram",
  },
  {
    label: "Compra por foto do cupom fiscal",
    hint: "lê o QR da NFC-e e lança sozinho",
    soon: true,
  },
];

const { formatCurrency, formatDate } = useFormatters();
const {
  state,
  loading,
  error,
  hasPaidAccess,
  status,
  validUntil,
  grandfatheredUntil,
  isAwaitingPayment,
  load,
} = useSubscription();

const {
  showForm,
  cpfCnpj,
  formError,
  busy,
  invoiceUrl,
  confirmingCancel,
  orderedPlans,
  selectedPlanId,
  savingsFor,
  monthlyEquivalent,
  cancelMessage,
  submit,
  formSection,
  cpfInput,
  openForm,
  askCancel,
  doCancel,
} = useSubscriptionFlow();

onMounted(() => {
  load({ force: true }).catch(() => {});
  trackEvent("planos_abertos");
});
</script>

<style scoped src="./Plans.css"></style>
