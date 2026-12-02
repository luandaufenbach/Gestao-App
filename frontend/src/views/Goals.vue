<template>
  <div class="goals">
    <header class="goals__head">
      <h1 class="goals__title">Reserva</h1>

      <GaButton variant="primary" @click="openCreate">
        <template #icon>
          <GaIcon name="plus" />
        </template>
        Nova meta
      </GaButton>
    </header>

    <!--
      A reserva INTEIRA, não só a parte etiquetada.
      A meta é uma etiqueta dentro da reserva, não um pote ao lado — é o mesmo
      modelo do card do dashboard. Mostrar só as metas aqui escondia de quem
      guardou sem destino o dinheiro que ele tem: ele não aparecia em tela
      nenhuma desta página.
    -->
    <section v-if="!loading && !error" class="goals__reserve">
      <div class="goals__reserveMain">
        <span class="goals__reserveLabel">Total guardado</span>
        <p class="goals__reserveValue">{{ formatCurrency(savedInCents) }}</p>
      </div>

      <dl class="goals__reserveSplit">
        <div>
          <dt>Com destino</dt>
          <dd>{{ formatCurrency(reservedInGoalsInCents) }}</dd>
        </div>
        <div>
          <dt>Sem destino</dt>
          <dd :class="{ 'goals__reserveFree--alerta': freeInCents < 0 }">
            {{ formatCurrency(freeInCents) }}
          </dd>
        </div>
      </dl>

      <GaButton
        v-if="freeInCents > 0"
        variant="secondary"
        @click="abrirResgate(null)"
      >
        Resgatar sem destino
      </GaButton>
    </section>

    <!--
      Negativo quer dizer que as metas prometem mais do que existe na reserva —
      quase sempre um resgate feito sem baixar a meta correspondente.
    -->
    <GaNote v-if="freeInCents < 0" tone="warning" icon="triangle-alert">
      Suas metas somam mais do que há guardado. Isso costuma acontecer quando se
      resgata dinheiro sem reduzir a meta que o reservava.
    </GaNote>

    <h2 v-if="!loading && !error && goals.length" class="goals__metasTitle">
      Metas <span class="goals__count">({{ goals.length }})</span>
    </h2>

    <p v-if="loading" class="goals__state">Carregando...</p>

    <p v-else-if="error" class="goals__state goals__state--error">{{ error }}</p>

    <!--
      Mesmo ritmo dos cards do dashboard: rótulo pequeno em maiúsculas, o
      número em destaque, e os detalhes miúdos embaixo. Antes o nome vinha em
      text-2xl e o valor em text-4xl — maior que o saldo do mês, que é o
      número mais importante da aplicação inteira.
    -->
    <ul v-else class="goals__grid">
      <li v-for="goal in goals" :key="goal._id" class="goals__card">
        <div class="goals__cardHead">
          <span class="goals__label" :title="goal.name">{{ goal.name }}</span>

          <!--
            Mesmos botões da lista de transações: ícone vazado numa área de
            clique de 32px. As margens negativas encostam os botões no canto
            do card, para que os 32px não aumentem a altura do cabeçalho.
          -->
          <div class="goals__actions">
            <button
              type="button"
              title="Editar"
              aria-label="Editar meta"
              class="goals__action"
              @click="startEdit(goal)"
            >
              <GaIcon name="pencil" :size="16" />
            </button>
            <button
              type="button"
              title="Excluir"
              aria-label="Excluir meta"
              class="goals__action goals__action--danger"
              @click="deleteConfirmation.open(goal._id)"
            >
              <GaIcon name="trash-2" :size="16" />
            </button>
          </div>
        </div>

        <div>
          <p class="goals__value">{{ formatCurrency(goal.currentAmountInCents) }}</p>
          <p class="goals__target">de {{ formatCurrency(goal.targetAmountInCents) }}</p>
        </div>

        <div class="goals__progress">
          <!--
            A COR DA BARRA É DADO, não decoração: é a cor que o usuário
            escolheu para a meta, e é por ela que ele reconhece a meta aqui,
            no card do dashboard e no gráfico. Não vira token. O padrão, para
            meta sem cor, é `--brand-primary`, que é o padrão de
            `.ga-progress__fill` na skill (era `#22c55e` cravado).
          -->
          <div class="goals__bar">
            <div
              class="goals__barFill"
              :style="{
                width: progress(goal) + '%',
                background: goal.color || 'var(--brand-primary)',
              }"
            ></div>
          </div>
          <div class="goals__meta">
            <span>{{ progress(goal) }}% concluído</span>
            <span>{{ goal.deadline ? formatDate(goal.deadline) : "sem prazo" }}</span>
          </div>
        </div>

        <!--
          Resgatar já existia como tipo de transação, mas só para quem soubesse
          procurá-lo numa lista de seis tipos em "Nova transação". Aqui o botão
          fica onde o dinheiro está, e abre o formulário já sabendo o tipo e a
          meta — os dois campos que, errados, tiram dinheiro do lugar errado.
        -->
        <GaButton
          v-if="goal.currentAmountInCents > 0"
          variant="secondary"
          size="sm"
          block
          @click="abrirResgate(goal._id)"
        >
          Resgatar
        </GaButton>
      </li>
    </ul>

    <p v-if="!loading && !error && !goals.length" class="goals__state">
      Nenhuma meta cadastrada.
    </p>

    <!--
      O mesmo modal de "Nova transação", já configurado como resgate. Reusar
      em vez de escrever um formulário próprio mantém uma validação só: um
      segundo formulário divergiria no dia em que a regra mudasse.
    -->
    <NewTransactionalModal
      v-if="resgatando !== false"
      initial-type="withdrawal"
      :initial-goal-id="resgatando ?? ''"
      @transaction-created="aposResgate"
      @close="resgatando = false"
    />

    <ConfirmDialog
      :open="deleteConfirmation.isOpen.value"
      :busy="deleteConfirmation.busy.value"
      title="Excluir meta"
      message="Deseja realmente excluir esta meta?"
      @confirm="deleteConfirmation.confirm()"
      @cancel="deleteConfirmation.close()"
    />

    <GaModal
      v-if="showModal"
      :title="editingId ? 'Editar meta' : 'Nova meta'"
      size="lg"
      :dirty="isDirty"
      @close="closeModal"
    >
      <form id="goal-form" class="goals__form" @submit.prevent="saveGoal">
        <GaField v-slot="{ id }" class="goals__wide" label="Nome">
          <input :id="id" v-model="form.name" type="text" maxlength="120" required />
        </GaField>

        <GaField v-slot="{ id }" label="Valor alvo" variant="number">
          <input :id="id" v-model="form.targetAmount" type="number" min="0" step="0.01" required />
        </GaField>

        <GaField v-slot="{ id }" label="Valor atual" variant="number">
          <input :id="id" v-model="form.currentAmount" type="number" min="0" step="0.01" />
        </GaField>

        <GaField v-slot="{ id }" label="Prazo para concluir" variant="date">
          <input :id="id" v-model="form.deadline" type="date" />
        </GaField>

        <GaField v-slot="{ id }" label="Cor" variant="color">
          <input :id="id" v-model="form.color" type="color" />
        </GaField>

        <p v-if="formError" class="goals__wide goals__formError">{{ formError }}</p>
      </form>

      <template #footer>
        <GaButton variant="secondary" @click="closeModal">Cancelar</GaButton>
        <!-- Rótulo trocado e botão desabilitado: o estado de carregamento que
             o app já usava. A skill não define nenhum. -->
        <GaButton type="submit" form="goal-form" variant="primary" :disabled="saving">
          {{ saving ? "Salvando..." : "Salvar" }}
        </GaButton>
      </template>
    </GaModal>
  </div>
</template>

<script setup>
/**
 * Reserva.
 *
 * MIGRADA para o design system gestaoApp (ROADMAP 1.4). Nenhuma requisição,
 * nenhum estado e nenhum evento mudou. O que mudou de significado:
 *
 * - "Nova meta" era `bg-lime-400` com um círculo escuro em volta do "+". Ação
 *   no sistema é cobalt, e o botão é o `GaButton` com o ícone Lucide `plus` —
 *   o mesmo desenho do botão de nova transação do dashboard, que já foi
 *   migrado.
 * - O valor guardado era `text-emerald-600`. Esse verde NÃO era sinal: é um
 *   saldo parcial, não entra nem sai de lugar nenhum. Virou tinta, exatamente
 *   como o total guardado do card de metas do dashboard, pelo mesmo motivo.
 * - O botão "Salvar" do modal era `bg-emerald-500`, verde de conclusão para
 *   uma ação que é só salvar. Virou o primário cobalt.
 * - Os dois ícones de linha saíram do Heroicons: PencilSquare -> `pencil`,
 *   Trash -> `trash-2`, os mesmos da linha de transação migrada.
 *
 * A BARRA DE PROGRESSO NÃO MUDA DE COR. Ela usa a cor da própria meta,
 * escolhida pelo usuário: isso é dado, não paleta. Só o padrão de quem nunca
 * escolheu saiu de `#22c55e` para `--brand-primary`, que é o padrão da skill.
 *
 * ── Esqueleto de navegação ───────────────────────────────────────────────
 *
 * A casca (`div > Navbar + main`) saiu daqui: a navegação e o `<main>` são do
 * `AppShell`. É a única tela cuja ação de criar NÃO é "Nova transação": o FAB
 * da barra inferior abre "Nova meta".
 */
import { onMounted, reactive, ref, computed } from "vue";
import GaButton from "@/design-system/components/GaButton.vue";
import GaField from "@/design-system/components/GaField.vue";
import GaIcon from "@/design-system/components/GaIcon.vue";
import GaModal from "@/design-system/components/GaModal.vue";
import GaNote from "@/design-system/components/GaNote.vue";
import ConfirmDialog from "../components/ConfirmDialog.vue";
import NewTransactionalModal from "../components/NewTransactionalModal.vue";
import { getTotalSavedMoney } from "@/services/api";
import { useGoals } from "../services/useGoals";
import { useFormatters } from "../services/useFormatters";
import { useDeleteConfirmation } from "../services/useDeleteConfirmation";
import { useDirtyGuard } from "../services/useDirtyGuard";
import { definePageAction } from "../stores/pageAction";

const { goals, loading, error, loadGoals, createNew, update, remove } = useGoals();

/**
 * A reserva inteira, a parte etiquetada e a parte livre.
 *
 * O total vem do backend porque ele é a SOMA DOS MOVIMENTOS (guardou menos
 * resgatou), não a soma das metas: dinheiro guardado sem destino não está em
 * meta nenhuma e some se calculado a partir delas.
 *
 * O livre é a diferença, e pode ser NEGATIVO — quando as metas prometem mais
 * do que há guardado. Isso não é erro de conta, é o retrato de um resgate
 * feito sem baixar a meta, e a tela precisa dizer em vez de esconder.
 */
const savedInCents = ref(0);

const reservedInGoalsInCents = computed(() =>
  goals.value.reduce((total, goal) => total + (goal.currentAmountInCents ?? 0), 0)
);

const freeInCents = computed(() => savedInCents.value - reservedInGoalsInCents.value);

/** Meta do resgate em curso: id, `null` para a parte sem destino, ou false. */
const resgatando = ref(false);

function abrirResgate(goalId) {
  resgatando.value = goalId;
}

async function carregarReserva() {
  try {
    const data = await getTotalSavedMoney();
    savedInCents.value = data.savedInCents ?? 0;
  } catch {
    // O total é complemento: falha aqui não derruba a lista de metas.
    savedInCents.value = 0;
  }
}

/** Resgate concluído: a reserva e as metas mudaram, as duas recarregam. */
async function aposResgate() {
  resgatando.value = false;
  await Promise.all([loadGoals(), carregarReserva()]);
}
const {
  formatCurrency,
  formatDate,
  formatDateForInput,
  calculateProgress,
  parseCurrencyToCents,
  centsToInputValue,
} = useFormatters();

const deleteConfirmation = useDeleteConfirmation(remove);

const showModal = ref(false);
const editingId = ref("");
const saving = ref(false);
const formError = ref("");

// Os campos de valor ficam em reais (como o usuário digita) e só viram
// centavos no envio — ver useFormatters.parseCurrencyToCents (C7).
const form = reactive({
  name: "",
  targetAmount: "0.00",
  currentAmount: "0.00",
  deadline: "",
  color: "#22c55e",
});

// A pergunta que o GaModal faz antes de fechar. O ponto de partida e remarcado
// nas DUAS portas que abrem este formulario: openCreate e startEdit.
const { isDirty, markPristine } = useDirtyGuard(() => JSON.stringify(form));

const progress = (goal) => calculateProgress(goal.currentAmountInCents, goal.targetAmountInCents);

function resetForm() {
  Object.assign(form, {
    name: "",
    targetAmount: "0.00",
    currentAmount: "0.00",
    deadline: "",
    color: "#22c55e",
  });
  editingId.value = "";
  formError.value = "";
}

function openCreate() {
  resetForm();
  markPristine();
  showModal.value = true;
}

// O FAB central da barra inferior abre o mesmo modal do botão "Nova meta".
definePageAction({ label: "Nova meta", run: openCreate });

function startEdit(goal) {
  editingId.value = goal._id;
  Object.assign(form, {
    name: goal.name ?? "",
    targetAmount: centsToInputValue(goal.targetAmountInCents),
    currentAmount: centsToInputValue(goal.currentAmountInCents),
    // formatDateForInput lê a data em UTC, evitando o off-by-one-day que o
    // toISOString() sobre uma data local produzia (C2).
    deadline: formatDateForInput(goal.deadline),
    color: goal.color ?? "#22c55e",
  });
  formError.value = "";
  markPristine();
  showModal.value = true;
}

async function saveGoal() {
  formError.value = "";

  const targetInCents = parseCurrencyToCents(form.targetAmount);
  const currentInCents = parseCurrencyToCents(form.currentAmount);

  if (targetInCents === null || currentInCents === null) {
    formError.value = "Informe valores numéricos válidos.";
    return;
  }
  if (targetInCents < 0 || currentInCents < 0) {
    formError.value = "Os valores não podem ser negativos.";
    return;
  }

  const payload = {
    name: form.name.trim(),
    targetAmountInCents: targetInCents,
    currentAmountInCents: currentInCents,
    color: form.color,
    deadline: form.deadline || null,
  };

  saving.value = true;

  try {
    if (editingId.value) {
      await update(editingId.value, payload);
    } else {
      await createNew(payload);
    }
    closeModal();
  } catch (err) {
    // Antes o erro só ia para o console.error e o modal fechava como se
    // tivesse dado certo.
    formError.value = err.displayMessage ?? "Erro ao salvar meta.";
  } finally {
    saving.value = false;
  }
}

function closeModal() {
  showModal.value = false;
  resetForm();
}

onMounted(() => {
  loadGoals();
  carregarReserva();
});
</script>

<style scoped>
/*
 * A casca saiu: `min-height`, fundo, cor, `max-width`, `margin` e os dois
 * `padding` com breakpoint moram no `AppShell`.
 */
.goals {
	display: flex;
	flex-direction: column;
	gap: var(--space-6);
}

.goals__head {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: var(--space-3);
}
.goals__title {
	font: var(--type-page-title);
	letter-spacing: var(--ls-heading);
}
/* Seção dentro da tela, não a tela: um degrau abaixo do `goals__title`. */
.goals__metasTitle {
	font: var(--type-title);
	letter-spacing: var(--ls-heading);
}

.goals__count {
	color: var(--text-tertiary);
	font-variant-numeric: tabular-nums;
}

.goals__state {
	padding: var(--space-8) 0;
	text-align: center;
	font: var(--type-small);
	color: var(--text-tertiary);
}
.goals__state--error {
	color: var(--feedback-danger);
}

/* ── Cards das metas ───────────────────────────────────────────────────── */
.goals__grid {
	display: grid;
	grid-template-columns: 1fr;
	gap: var(--grid-gap);
	margin: 0;
	padding: 0;
	list-style: none;
}
@media (min-width: 640px) {
	.goals__grid {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
}
@media (min-width: 1280px) {
	.goals__grid {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
}

/* `.ga-card` da skill, igual aos cards do dashboard. */
.goals__card {
	display: flex;
	flex-direction: column;
	gap: var(--space-3);
	min-width: 0;
	padding: var(--card-pad);
	border: 1px solid var(--border-subtle);
	border-radius: var(--radius-card);
	background: var(--surface-card);
	box-shadow: var(--shadow-xs);
}

.goals__cardHead {
	display: flex;
	align-items: flex-start;
	justify-content: space-between;
	gap: var(--space-2);
}
.goals__label {
	min-width: 0;
	font: var(--type-label);
	letter-spacing: var(--ls-label);
	text-transform: uppercase;
	color: var(--text-tertiary);
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.goals__actions {
	display: flex;
	align-items: center;
	flex-shrink: 0;
	margin: -6px -6px 0 0;
}

/* `.ga-iconbtn--ghost` da skill, igual aos botões da linha de transação. */
.goals__action {
	position: relative;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	width: 32px;
	height: 32px;
	flex-shrink: 0;
	border: 0;
	border-radius: var(--radius-md);
	background: transparent;
	color: var(--text-tertiary);
	cursor: pointer;
	transition:
		background var(--dur-fast) var(--ease-out),
		color var(--dur-fast) var(--ease-out),
		transform var(--dur-fast) var(--ease-out);
}
.goals__action:hover {
	background: var(--surface-sunken);
	color: var(--text-primary);
}
.goals__action:active {
	transform: scale(0.94);
}
.goals__action--danger:hover {
	background: var(--feedback-danger-bg);
	color: var(--feedback-danger);
}
.goals__action:focus-visible {
	outline: none;
	box-shadow: var(--ring-focus);
}
/* Alvo de 44px no celular, sem engordar o cabeçalho do card. */
@media (max-width: 767px) {
	.goals__action::after {
		content: "";
		position: absolute;
		inset: -6px;
	}
}

/*
 * O valor guardado é um stat, não um sinal — ver o comentário do script. 24px
 * é o tamanho de `.ga-stat--compact` da skill, o mesmo dos cards do dashboard.
 */
.goals__value {
	font: var(--fw-medium) 24px / 1 var(--font-display);
	letter-spacing: -0.02em;
	color: var(--text-primary);
	font-variant-numeric: tabular-nums;
}
.goals__target {
	margin-top: var(--space-1);
	font: var(--type-small);
	color: var(--text-tertiary);
	font-variant-numeric: tabular-nums;
}

.goals__progress {
	display: flex;
	flex-direction: column;
	gap: var(--space-1-5);
}
/* `.ga-progress` da skill, 8px como a barra que já existia. */
.goals__bar {
	width: 100%;
	height: 8px;
	border-radius: var(--radius-pill);
	background: var(--ink-100);
	overflow: hidden;
}
.goals__barFill {
	height: 100%;
	border-radius: inherit;
	transition: width var(--dur-slow) var(--ease-out);
}
.goals__meta {
	display: flex;
	justify-content: space-between;
	gap: var(--space-2);
	font: var(--type-caption);
	color: var(--text-tertiary);
	font-variant-numeric: tabular-nums;
}

/* ── Formulário do modal ───────────────────────────────────────────────── */
.goals__form {
	display: grid;
	grid-template-columns: 1fr;
	gap: var(--space-4);
}
@media (min-width: 640px) {
	.goals__form {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
	.goals__wide {
		grid-column: 1 / -1;
	}
}

.goals__formError {
	font: var(--type-small);
	color: var(--feedback-danger);
}
.goals__reserve {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-4) var(--space-6);
  padding: var(--space-5) var(--space-6);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-card);
  background: var(--surface-card);
  box-shadow: var(--shadow-xs);
}

.goals__reserveMain {
  display: flex;
  flex-direction: column;
  gap: var(--space-0-5);
}

.goals__reserveLabel {
  font: var(--type-label);
  letter-spacing: var(--ls-label);
  text-transform: uppercase;
  color: var(--text-tertiary);
}

.goals__reserveValue {
  font: var(--type-stat);
  color: var(--text-primary);
}

/* As duas partes da mesma reserva, lado a lado: e a leitura que explica o
   total acima — com destino mais sem destino da o todo. */
.goals__reserveSplit {
  display: flex;
  gap: var(--space-6);
}

.goals__reserveSplit dt {
  font: var(--type-caption);
  color: var(--text-tertiary);
}

.goals__reserveSplit dd {
  font: var(--type-body-strong);
  color: var(--text-primary);
}

/* Negativo e sinal de meta prometendo mais do que existe, nao saldo ruim. */
.goals__reserveFree--alerta {
  color: var(--feedback-danger);
}

/* O botao de resgate encosta na direita quando sobra largura. */
.goals__reserve > :last-child:not(.goals__reserveSplit) {
  margin-inline-start: auto;
}
</style>
