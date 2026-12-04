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
import { onMounted, ref, computed } from "vue";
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
import { useGoalForm } from "../services/useGoalForm";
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

const { formatCurrency, formatDate, calculateProgress } = useFormatters();

const deleteConfirmation = useDeleteConfirmation(remove);

const {
  showModal,
  editingId,
  saving,
  formError,
  form,
  isDirty,
  openCreate,
  startEdit,
  saveGoal,
  closeModal,
} = useGoalForm({ create: createNew, update });

const progress = (goal) => calculateProgress(goal.currentAmountInCents, goal.targetAmountInCents);

// O FAB central da barra inferior abre o mesmo modal do botão "Nova meta".
definePageAction({ label: "Nova meta", run: openCreate });

onMounted(() => {
  loadGoals();
  carregarReserva();
});
</script>

<style scoped src="./Goals.css"></style>
