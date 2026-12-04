<template>
  <div class="dash">
    <div class="dash__head">
      <div class="dash__month">
        <button type="button" aria-label="Mês anterior" class="dash__arrow" @click="previousMonth">
          <GaIcon name="chevron-left" :size="18" />
        </button>
        <span class="dash__monthLabel">{{ monthLabel }}</span>
        <button type="button" aria-label="Próximo mês" class="dash__arrow" @click="nextMonth">
          <GaIcon name="chevron-right" :size="18" />
        </button>
      </div>

      <!--
        No celular o botão é só o "+": com o rótulo inteiro ele não cabia na
        linha da navegação de mês, quebrava para baixo e ficava sozinho e
        desalinhado. O `aria-label` preserva o nome da ação para quem usa
        leitor de tela, já que o texto some.

        O "+" não é mais um círculo escuro dentro de um botão lima: é o ícone
        Lucide `plus` dentro do botão primário do sistema, que já é cobalt.
      -->
      <GaButton
        class="dash__new"
        variant="primary"
        aria-label="Nova transação"
        @click="showModal = true"
      >
        <template #icon>
          <GaIcon name="plus" />
        </template>
        <span class="dash__newLabel">Nova transação</span>
      </GaButton>
    </div>

    <!--
      Guia de primeiro uso: só aparece enquanto a conta não tem lançamento
      nenhum. Fica ACIMA do grid porque é a única coisa nesta tela que um
      usuário novo consegue usar — os seis cards abaixo estão todos vazios.
    -->
    <!--
      O convite ao Pro aparece ao voltar um mês: é quando olhar para trás
      deixa de ser hipótese e vira o que a pessoa está fazendo.
    -->
    <ProInvite :year="selectedYear" :month="selectedMonth" />

    <OnboardingGuide
      ref="onboarding"
      @add-card="openCardForm"
      @add-transaction="showModal = true"
    />

    <div class="dash__grid">
      <div class="dash__col">
        <div class="dash__stats">
          <MonthlyBalanceCard ref="balanceCard" :year="selectedYear" :month="selectedMonth" />
          <InvoicesCard
            ref="invoicesCard"
            :year="selectedYear"
            :month="selectedMonth"
            @open-invoice="openInvoice"
            @pay-invoice="openPayment"
            @open-history="historyCard = $event"
          />
          <GoalsCard ref="goalsCard" />
        </div>

        <!--
          A altura da linha é ditada pelo card de categorias, que lista todas
          as categorias sem cortar. A lista de transações (fit-to-height) se
          estica junto e preenche essa altura com quantas transações couberem.
        -->
        <div class="dash__pair">
          <TransactionsList
            ref="transactionsList"
            :year="selectedYear"
            :month="selectedMonth"
            :limit="40"
            fit-to-height
            @transaction-deleted="refreshAll"
            @transaction-updated="refreshAll"
          />
          <CategoryPieChart ref="pieChart" :year="selectedYear" :month="selectedMonth" />
        </div>
      </div>

      <!--
        align-self: start — a coluna dos cartões tem altura própria. Sem isso
        ela é esticada até a altura da coluna da esquerda e o card fica com um
        vazio enorme embaixo dos cartões.
      -->
      <div class="dash__side">
        <MyCardsCard ref="myCards" />
        <RecurringCard ref="recurringCard" />
      </div>
    </div>

    <NewTransactionalModal
      v-if="showModal"
      :year="selectedYear"
      :month="selectedMonth"
      @transaction-created="handleTransactionCreated"
      @close="showModal = false"
    />

    <InvoiceHistoryModal
      v-if="historyCard"
      :card="historyCard"
      @close="historyCard = null"
      @open-invoice="openInvoiceFromHistory"
    />

    <InvoiceDetailModal
      v-if="detailTarget"
      :card="detailTarget.card"
      :cycle="detailTarget.cycle"
      @close="detailTarget = null"
      @pay="payFromDetail"
    />

    <PayInvoiceModal
      v-if="paymentTarget"
      :card="paymentTarget.card"
      :invoice="paymentTarget.invoice"
      @close="paymentTarget = null"
      @paid="handleInvoicePaid"
    />
  </div>
</template>

<script setup>
/**
 * Dashboard — primeira tela migrada para o design system gestaoApp
 * (ROADMAP 1.4).
 *
 * O comportamento é o mesmo de antes: nenhuma requisição, nenhum estado e
 * nenhum evento mudou. O que mudou é cor, tipografia, raio, sombra e ícone,
 * todos vindos de token.
 *
 * ── Esqueleto de navegação ───────────────────────────────────────────────
 *
 * A casca (`div > Navbar + main`) saiu daqui: a navegação e o `<main>` são do
 * `AppShell`, montado uma vez acima da `<RouterView>`. Esta tela entrega só o
 * conteúdo. As abas de topo (`AppTabs`) deixaram de existir — sidebar no
 * desktop, `GaTabBar` no celular.
 */
import { ref, useTemplateRef } from "vue";
import GaButton from "../design-system/components/GaButton.vue";
import GaIcon from "../design-system/components/GaIcon.vue";
import MonthlyBalanceCard from "../components/cards/MonthlyBalanceCard.vue";
import InvoicesCard from "../components/cards/InvoicesCard.vue";
import InvoiceDetailModal from "../components/InvoiceDetailModal.vue";
import PayInvoiceModal from "../components/PayInvoiceModal.vue";
import GoalsCard from "../components/cards/GoalsCard.vue";
import CategoryPieChart from "../components/CategoryPieChart.vue";
import MyCardsCard from "../components/cards/MyCardsCard.vue";
import RecurringCard from "../components/cards/RecurringCard.vue";
import TransactionsList from "../components/TransactionsList.vue";
import NewTransactionalModal from "../components/NewTransactionalModal.vue";
import OnboardingGuide from "../components/OnboardingGuide.vue";
import InvoiceHistoryModal from "../components/InvoiceHistoryModal.vue";
import ProInvite from "../components/ProInvite.vue";
import { useMonthNavigation } from "../services/useMonthNavigation";
import { definePageAction } from "../stores/pageAction";

const showModal = ref(false);

// O FAB central da barra inferior abre o mesmo modal do botão do cabeçalho.
definePageAction({ label: "Nova transação", run: () => (showModal.value = true) });

/** { cardId, cycle } da fatura aberta em detalhe, ou null. */
const detailTarget = ref(null);

/** { card, invoice } do pagamento em andamento, ou null. */
const paymentTarget = ref(null);

const transactionsList = useTemplateRef("transactionsList");
const balanceCard = useTemplateRef("balanceCard");
const invoicesCard = useTemplateRef("invoicesCard");
const goalsCard = useTemplateRef("goalsCard");
const recurringCard = useTemplateRef("recurringCard");
const pieChart = useTemplateRef("pieChart");
/** Cartão cujo histórico de faturas está aberto, ou null. */
const historyCard = ref(null);

const onboarding = useTemplateRef("onboarding");
const myCards = useTemplateRef("myCards");

/**
 * BUG CORRIGIDO (A5 — requisições duplicadas):
 *
 * Antes, previousMonth/nextMonth chamavam refreshAll() logo depois de mudar o
 * mês. Só que os cards JÁ observam as props year/month e recarregam sozinhos
 * (ver useCardFetch). Resultado: cada clique de navegação disparava DUAS
 * requisições por card — cinco cards, dez requisições por clique.
 *
 * Agora a troca de mês apenas altera o estado; os filhos reagem via props.
 * O refreshAll() ficou reservado para o que as props não cobrem: uma
 * transação criada ou excluída, que muda os totais sem mudar o mês.
 */
const { selectedYear, selectedMonth, monthLabel, previousMonth, nextMonth } = useMonthNavigation();

function refreshAll() {
  transactionsList.value?.loadTransactions();
  balanceCard.value?.refetch();
  invoicesCard.value?.refetch();
  goalsCard.value?.refetch();
  // Um lançamento novo pode fechar o terceiro mês de uma assinatura.
  recurringCard.value?.refetch();
  pieChart.value?.refetch();
  // O guia de primeiro uso some no lançamento que acabou de nascer.
  onboarding.value?.refetch();
}

/**
 * Abre o cadastro de cartão a pedido do guia de primeiro uso. A própria card
 * cuida de rolar até o formulário — ela é quem conhece o próprio DOM.
 */
function openCardForm() {
  myCards.value?.openForm();
}

function handleTransactionCreated() {
  showModal.value = false;
  refreshAll();
}

function openInvoice(target) {
  detailTarget.value = target;
}

/**
 * Do histórico direto para o detalhe da fatura escolhida.
 *
 * O histórico FECHA antes de o detalhe abrir: dois modais empilhados dividem
 * o foco e deixam dois "fechar" na tela, e quem clicou numa fatura quer olhar
 * aquela fatura, não voltar para a lista.
 */
function openInvoiceFromHistory(cycle) {
  const card = historyCard.value;
  historyCard.value = null;
  detailTarget.value = { card, cycle };
}

function openPayment({ card, invoice }) {
  paymentTarget.value = { card, invoice };
}

/** Vindo do detalhe: fecha o detalhe e abre o pagamento no lugar. */
function payFromDetail(invoice) {
  const { card } = detailTarget.value;
  detailTarget.value = null;
  paymentTarget.value = { card, invoice };
}

function handleInvoicePaid() {
  paymentTarget.value = null;
  detailTarget.value = null;
  refreshAll();
}
</script>

<style scoped src="./Dashboard.css"></style>
