<template>
  <GaModal
    :title="`Faturas · ${card.bank || card.name}`"
    subtitle="Confira em que ciclo cada compra foi parar"
    size="lg"
    @close="emit('close')"
  >
    <p v-if="loading" class="hist__state">Carregando...</p>

    <p v-else-if="error" class="hist__state hist__state--error">{{ error }}</p>

    <p v-else-if="!invoices.length" class="hist__state">Nenhuma fatura neste cartão ainda.</p>

    <ul v-else class="hist__list">
      <li v-for="invoice in invoices" :key="invoice.cycle">
        <button type="button" class="hist__row" @click="emit('open-invoice', invoice.cycle)">
          <span class="hist__month">{{ invoice.label }}</span>

          <span class="hist__dates">
            fecha {{ dia(invoice.closingDate) }} · vence {{ dia(invoice.dueDate) }}
          </span>

          <span class="hist__total">{{ formatCurrency(invoice.totalInCents) }}</span>

          <span class="hist__badge" :class="`hist__badge--${invoice.status}`">
            {{ STATUS_LABELS[invoice.status] }}
          </span>
        </button>
      </li>
    </ul>
  </GaModal>
</template>

<script setup>
/**
 * Histórico completo de faturas de um cartão.
 *
 * MOTIVO: o card do dashboard mostra três faturas, e isso é proposital — é um
 * painel de relance. Mas quem desconfia de um lançamento na fatura errada
 * precisa olhar para trás, e três não bastam.
 *
 * ── Por que modal, e não dentro do card ──────────────────────────────
 *
 * Expandir o card foi a primeira tentativa e quebrou o dashboard: os cards
 * vivem numa linha de grid que estica todos até a altura do mais alto, e o
 * card de metas usa `useFitToHeight` para crescer a lista e preencher o que
 * sobra. Abrir vinte e quatro faturas esticava a linha, o card vizinho crescia
 * junto, e ao recolher a linha não voltava — sobrava um bloco branco.
 *
 * O modal flutua: não participa da linha do grid e não tem como alterá-la.
 */
import { ref, onMounted } from "vue";
import GaModal from "@/design-system/components/GaModal.vue";
import { getCardInvoices } from "@/services/api";
import { useFormatters } from "../services/useFormatters";

const props = defineProps({
  card: { type: Object, required: true },
});

const emit = defineEmits(["close", "open-invoice"]);

const { formatCurrency, formatDate } = useFormatters();

/** Teto da rota: dois anos cobrem com folga qualquer conferência. */
const HISTORY_LIMIT = 24;

/**
 * Corta a cauda de ciclos que nunca tiveram compra.
 *
 * Faturas vazias NO MEIO ficam, e de propósito: um mês zerado entre dois com
 * movimento pode ser exatamente a pista de que um lançamento foi parar no ciclo
 * vizinho — é o sinal que a pessoa veio procurar aqui.
 *
 * Já a fileira de vazios ANTES da primeira compra é anterior ao uso do cartão.
 * Não diz nada, e enterra o que diz.
 *
 * A lista vem da mais recente para a mais antiga, então o corte é no fim.
 */
function ateAUltimaComMovimento(lista) {
  const ultima = lista.findLastIndex((invoice) => invoice.totalInCents > 0);

  // Nenhuma compra ainda: mostra só o ciclo corrente, para a tela não ficar vazia.
  return ultima === -1 ? lista.slice(0, 1) : lista.slice(0, ultima + 1);
}

const invoices = ref([]);
const loading = ref(true);
const error = ref("");

/** Só o dia e o mês: o ano já está no rótulo da fatura, ao lado. */
const dia = (data) => formatDate(data).slice(0, 5);

const STATUS_LABELS = {
  vazia: "sem compras",
  aberta: "aberta",
  parcial: "parcial",
  paga: "paga",
  vencida: "vencida",
};

onMounted(async () => {
  try {
    const data = await getCardInvoices(props.card._id, { limit: HISTORY_LIMIT });

    invoices.value = ateAUltimaComMovimento(data.invoices ?? []);
  } catch (err) {
    error.value = err.displayMessage ?? "Erro ao carregar o histórico";
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.hist__state {
  padding: var(--space-6) 0;
  font: var(--type-small);
  color: var(--text-tertiary);
  text-align: center;
}

.hist__state--error {
  color: var(--feedback-danger);
}

.hist__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

/*
 * Grade de quatro colunas: mês, datas, valor e situação. Alinhar em colunas,
 * e não empilhar como no card, é o que permite varrer o histórico de cima a
 * baixo comparando valores — que é o gesto de quem procura uma fatura errada.
 */
.hist__row {
  display: grid;
  grid-template-columns: 1fr auto auto auto;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  padding: var(--space-2-5) var(--space-3);
  border: 0;
  border-radius: var(--radius-control);
  background: transparent;
  text-align: start;
  cursor: pointer;
}

.hist__row:hover {
  background: var(--surface-hover);
}

.hist__row:focus-visible {
  outline: none;
  box-shadow: var(--ring-focus);
}

.hist__month {
  font: var(--type-body-strong);
  color: var(--text-primary);
}

.hist__dates {
  font: var(--type-caption);
  color: var(--text-tertiary);
  white-space: nowrap;
}

.hist__total {
  font: var(--type-body-strong);
  color: var(--text-primary);
  white-space: nowrap;
}

.hist__badge {
  padding: 0 var(--space-2);
  border-radius: var(--radius-pill);
  font: var(--type-micro);
  white-space: nowrap;
}

.hist__badge--vazia {
  background: var(--status-todo-bg);
  color: var(--status-todo);
}

.hist__badge--aberta {
  background: var(--status-progress-bg);
  color: var(--status-progress);
}

.hist__badge--parcial {
  background: var(--feedback-warning-bg);
  color: var(--feedback-warning);
}

.hist__badge--paga {
  background: var(--feedback-success-bg);
  color: var(--feedback-success);
}

.hist__badge--vencida {
  background: var(--feedback-danger-bg);
  color: var(--feedback-danger);
}

/* No celular a linha vira duas: mês e valor em cima, detalhes embaixo. */
@media (max-width: 560px) {
  .hist__row {
    grid-template-columns: 1fr auto;
    gap: var(--space-1) var(--space-2);
  }

  .hist__dates {
    grid-row: 2;
    grid-column: 1;
  }

  .hist__badge {
    grid-row: 2;
    grid-column: 2;
    justify-self: end;
  }
}
</style>
