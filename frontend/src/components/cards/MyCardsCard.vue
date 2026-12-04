<template>
  <div class="cards">
    <span class="cards__label">Meus cartões</span>

    <div class="cards__stack">
      <div
        v-for="card in bankCards"
        :key="card._id"
        class="cards__card"
        :style="{ background: card.color || 'var(--ink-900)' }"
      >
        <div class="cards__cardTop">
          <span class="cards__bank">{{ card.bank || card.name }}</span>
          <div class="cards__cardTopEnd">
            <span class="cards__kind">
              {{ card.type === "credit" ? "Crédito" : "Débito" }}
            </span>
            <!--
              Favorito: o cartão que vem selecionado no card de Faturas e no
              formulário de transação. Um por vez — marcar outro troca.
            -->
            <button
              type="button"
              class="cards__star"
              :class="{ 'cards__star--on': card.starred }"
              :aria-pressed="Boolean(card.starred)"
              :aria-label="card.starred ? 'Remover dos favoritos' : 'Marcar como favorito'"
              :title="card.starred ? 'Cartão favorito' : 'Marcar como favorito'"
              :disabled="starringId === card._id"
              @click="toggleStar(card)"
            >
              <GaIcon name="star" :size="16" />
            </button>
          </div>
        </div>

        <p class="cards__digits">•••• •••• •••• {{ card.lastFourDigits }}</p>

        <div class="cards__cardFoot">
          <span class="cards__name">{{ card.name }}</span>
          <button
            type="button"
            class="cards__remove"
            title="Remover cartão"
            aria-label="Remover cartão"
            @click="deleteConfirmation.open(card._id)"
          >
            <GaIcon name="x" :size="14" />
          </button>
        </div>
      </div>

      <p v-if="!loading && !bankCards.length" class="cards__empty">Nenhum cartão adicionado</p>
    </div>

    <p v-if="errorMessage || error" class="cards__error">{{ errorMessage || error }}</p>

    <!-- `.ga-card--dashed.ga-card--interactive` da skill: o "criar" é tracejado
         e o hover dele é cobalt, não verde. -->
    <button type="button" class="cards__add" @click="toggleForm">
      <GaIcon name="plus" :size="16" />
      Adicionar cartão
    </button>

    <form v-if="showForm" ref="formElement" class="cards__form" @submit.prevent="saveCard">
      <h3 class="cards__formTitle">Novo cartão</h3>

      <input
        v-model="form.name"
        type="text"
        placeholder="Nome (ex: Nubank Black)"
        maxlength="60"
        class="cards__input"
      />
      <input
        v-model="form.bank"
        type="text"
        placeholder="Banco (ex: Nubank)"
        maxlength="60"
        class="cards__input"
      />
      <input
        v-model="form.lastFourDigits"
        type="text"
        maxlength="4"
        inputmode="numeric"
        placeholder="Últimos 4 dígitos"
        class="cards__input"
      />

      <!--
        `aria-label` porque este campo nunca teve rótulo: os outros do
        formulário se explicam pelo `placeholder`, e um `<select>` não tem
        placeholder. Sem ele o leitor de tela anuncia um seletor sem nome. É
        invisível de propósito — pôr um rótulo visível só aqui desalinharia o
        campo dos outros cinco.
      -->
      <GaSelect v-model="form.type" :options="CARD_TYPE_OPTIONS" aria-label="Tipo do cartão" />

      <!--
        Só cartão de crédito tem fatura. Sem estes dois dias, as compras não
        podem ser agrupadas por ciclo e o card de Faturas fica sem o que mostrar.
      -->
      <div v-if="form.type === 'credit'" class="cards__days">
        <div>
          <label for="card-closing" class="cards__fieldLabel">Fecha dia</label>
          <input
            id="card-closing"
            v-model.number="form.closingDay"
            type="number"
            min="1"
            max="31"
            placeholder="01"
            class="cards__input"
          />
        </div>
        <div>
          <label for="card-due" class="cards__fieldLabel">Vence dia</label>
          <input
            id="card-due"
            v-model.number="form.dueDay"
            type="number"
            min="1"
            max="31"
            placeholder="05"
            class="cards__input"
          />
        </div>
      </div>

      <div class="cards__colorRow">
        <label for="card-color" class="cards__fieldLabel">Cor:</label>
        <input id="card-color" v-model="form.color" type="color" class="cards__color" />
      </div>

      <div class="cards__formActions">
        <GaButton variant="secondary" block @click="showForm = false">Cancelar</GaButton>
        <!--
          Estado de carregamento: a skill não define nenhum, e nada foi
          inventado aqui. Continua o padrão do app — o rótulo vira
          "Salvando..." e o botão fica desabilitado.
        -->
        <GaButton type="submit" variant="primary" block :disabled="saving">
          {{ saving ? "Salvando..." : "Salvar" }}
        </GaButton>
      </div>
    </form>

    <ConfirmDialog
      :open="deleteConfirmation.isOpen.value"
      :busy="deleteConfirmation.busy.value"
      title="Remover cartão"
      message="As transações vinculadas serão mantidas, apenas desvinculadas deste cartão."
      confirm-label="Remover"
      @confirm="deleteConfirmation.confirm()"
      @cancel="deleteConfirmation.close()"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import GaButton from "@/design-system/components/GaButton.vue";
import GaIcon from "@/design-system/components/GaIcon.vue";
import GaSelect from "@/design-system/components/GaSelect.vue";
import { useBankCards } from "@/stores/bankCards";
import { useDeleteConfirmation } from "@/services/useDeleteConfirmation";
import { useBankCardForm } from "@/services/useBankCardForm";
import ConfirmDialog from "../ConfirmDialog.vue";

/**
 * A lista de cartões vem da store, não de um composable próprio.
 *
 * Existiam duas implementações da mesma coisa: services/useBankCards (estado
 * local, só aqui) e stores/bankCards (singleton, no formulário de transação).
 * Com estados separados, cadastrar um cartão aqui não o fazia aparecer no
 * formulário até recarregar a página. Agora as duas telas olham para a mesma
 * lista, que é o que a store sempre se propôs a ser.
 *
 * MIGRADO para o design system gestaoApp (ROADMAP 1.4):
 *
 * - O "✕" de remover era o caractere de texto; virou o ícone Lucide `x`.
 * - A estrela do favorito era `text-amber-300`. Virou `--accent` (zest), a cor
 *   que a skill reserva para destaque e conquista — é o único lugar desta
 *   etapa em que o zest aparece. O desenho preenchido vem de CSS (`fill`), já
 *   que o conjunto da skill só traz a estrela de contorno.
 * - O botão "Adicionar cartão" tinha hover verde; agora é cobalt, como toda
 *   ação. Os campos tinham anel de foco `ring-green-400`; agora é a borda
 *   cobalt com anel de 3px, a regra de foco do sistema.
 * - A cor padrão do cartão era `#1e293b` (slate-800, da paleta antiga). Virou
 *   `#141823`, que é o `--ink-900`. É só o padrão do seletor: a cor escolhida
 *   pelo usuário continua intocada, e a de quem já tem cartão salvo também.
 *
 * ── Etapa do GaSelect ────────────────────────────────────────────────────
 *
 * O seletor de tipo virou `GaSelect`. Ele era o outro controle do app fora do
 * padrão mesmo fechado: usava `.cards__input--select`, uma caixa local de
 * `padding: 8px 12px` que imitava o `.ga-input` sem ser ele — altura diferente
 * (a do sistema são 40px, `--control-md`), e sem a seta `chevron-down`, então
 * ficava indistinguível dos três campos de texto logo acima. Agora é a caixa
 * do sistema, com a seta.
 *
 * PENDENTE, e deliberadamente fora desta etapa: os cinco `<input>` deste
 * formulário continuam em `.cards__input`, que é cópia local dos valores do
 * sistema (raio `--radius-control`, fio `--border-default`, foco cobalt) e não
 * o `.ga-input` do `GaField`. Trocá-los muda a altura dos cinco campos e o
 * espaçamento do formulário inteiro, que é mais do que esta etapa pediu.
 */
const {
  cards: bankCards,
  loading,
  error,
  load: loadBankCards,
  create: createNew,
  setStarred,
  remove,
} = useBankCards();
const deleteConfirmation = useDeleteConfirmation(remove);

const {
  showForm,
  formElement,
  saving,
  errorMessage,
  CARD_TYPE_OPTIONS,
  form,
  toggleForm,
  saveCard,
  openForm,
} = useBankCardForm(createNew);

/** Id do cartão com a estrela sendo salva, para travar cliques repetidos. */
const starringId = ref(null);

async function toggleStar(card) {
  errorMessage.value = "";
  starringId.value = card._id;

  try {
    await setStarred(card._id, !card.starred);
  } catch (err) {
    errorMessage.value = err.displayMessage ?? "Erro ao atualizar o cartão favorito.";
  } finally {
    starringId.value = null;
  }
}

onMounted(loadBankCards);

defineExpose({ openForm });
</script>

<style scoped src="./MyCardsCard.css"></style>
