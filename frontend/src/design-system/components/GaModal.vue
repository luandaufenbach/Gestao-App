<script setup>
/**
 * Casca dos modais de formulário (ROADMAP 1.4).
 *
 * Centrada no desktop, folha que sobe a partir da borda de baixo no celular —
 * o que o readme da skill pede abaixo de 768px. O CSS e o raciocínio da
 * composição estão em `./overlays.css`.
 *
 * Trava a rolagem do fundo enquanto está aberto — ver `useScrollLock`, que
 * explica por que é `position: fixed` e não `overflow: hidden`. Não adiciona
 * fechar no Esc nem armadilha de foco: nenhum dos modais tem isso hoje, e a
 * etapa 1.4 era visual.
 *
 * ── O que ele PROTEGE ────────────────────────────────────────────────
 *
 * Clicar fora fechava na hora e levava junto tudo o que estava digitado. Num
 * formulário de transação isso é o pior tipo de perda: silenciosa, sem aviso,
 * e logo depois do trabalho de preencher. O gesto que causava era o mais fácil
 * de fazer sem querer — um toque ao lado da folha, no celular.
 *
 * Com `dirty`, qualquer tentativa de fechar passa a perguntar antes. Sem
 * `dirty`, nada muda: modal de leitura continua fechando com um toque fora,
 * porque ali não há nada a perder.
 *
 * O que ele ARRUMA sem mudar comportamento é o `aria-labelledby`: cada modal
 * repetia um id escrito à mão (`new-transaction-title`, `pay-invoice-title`…)
 * e dois modais abertos ao mesmo tempo podiam colidir. Agora o id vem do
 * `useId`.
 */
import { ref, useId } from "vue";
import { useScrollLock } from "@/services/useScrollLock";
import GaIcon from "./GaIcon.vue";

const props = defineProps({
  title: { type: String, required: true },
  /** Linha miúda embaixo do título (datas da fatura, por exemplo). */
  subtitle: { type: String, default: "" },
  /** Largura máxima no desktop: 420 / 480 / 580 / 680. */
  size: {
    type: String,
    default: "lg",
    validator: (value) => ["sm", "md", "lg", "xl"].includes(value),
  },
  /**
   * Há algo digitado que se perderia ao fechar?
   *
   * Quem responde é o formulário de dentro — só ele sabe o que é "vazio". O
   * modal não adivinha: sem esta prop, o comportamento é o de sempre.
   */
  dirty: { type: Boolean, default: false },
});

const emit = defineEmits(["close"]);

useScrollLock();

const titleId = useId();
const askingToDiscard = ref(false);

/**
 * Todo caminho de saída passa por aqui — o clique fora e o botão X.
 *
 * Centralizar é o que garante que não exista uma porta desprotegida: antes,
 * cada gesto emitia `close` por conta própria, e bastava esquecer um para a
 * perda voltar.
 */
function requestClose() {
  if (props.dirty) {
    askingToDiscard.value = true;
    return;
  }

  emit("close");
}
</script>

<template>
  <div
    class="ga-modal-wrap"
    role="dialog"
    aria-modal="true"
    :aria-labelledby="titleId"
    @click.self="requestClose"
  >
    <div class="ga-modal" :class="`ga-modal--${size}`">
      <div class="ga-modal__head">
        <div class="ga-modal__titles">
          <h2 :id="titleId" class="ga-modal__title">{{ title }}</h2>
          <p v-if="subtitle" class="ga-modal__subtitle">{{ subtitle }}</p>
        </div>

        <button type="button" aria-label="Fechar" class="ga-modal__close" @click="requestClose">
          <GaIcon name="x" :size="18" />
        </button>
      </div>

      <div class="ga-modal__body">
        <slot />
      </div>

      <div v-if="$slots.footer" class="ga-modal__foot">
        <slot name="footer" />
      </div>

      <!--
        Cobre o modal inteiro em vez de virar uma barra no rodapé: a pergunta
        precisa interromper, não ser mais um elemento que se ignora ao lado do
        botão de salvar. O clique nela não atravessa para o fundo.
      -->
      <div v-if="askingToDiscard" class="ga-modal__guard" @click.stop>
        <p class="ga-modal__guardTitle">Descartar o que você preencheu?</p>
        <p class="ga-modal__guardText">
          O que está escrito aqui não foi salvo e não dá para recuperar depois.
        </p>

        <div class="ga-modal__guardActions">
          <button type="button" class="ga-modal__guardKeep" @click="askingToDiscard = false">
            Continuar preenchendo
          </button>
          <button type="button" class="ga-modal__guardDrop" @click="emit('close')">
            Descartar
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/*
 * Mora aqui, e nao em overlays.css, porque aquele arquivo e o pacote do
 * design system — versionado de fora e sobrescrito a cada exportação.
 */
.ga-modal__guard {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  padding: var(--space-6);
  text-align: center;
  background: var(--surface-card);
  border-radius: var(--radius-sheet);
}

.ga-modal__guardTitle {
  font: var(--type-title);
  color: var(--text-primary);
}

.ga-modal__guardText {
  max-width: 40ch;
  font: var(--type-small);
  color: var(--text-secondary);
}

.ga-modal__guardActions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-2);
  margin-block-start: var(--space-2);
}

.ga-modal__guardKeep,
.ga-modal__guardDrop {
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-button);
  font: var(--type-body-strong);
  cursor: pointer;
}

/* Continuar é o caminho seguro, então é ele que tem o peso visual. */
.ga-modal__guardKeep {
  border: 0;
  background: var(--brand-primary);
  color: var(--text-on-brand);
}

/* Descartar perde dado: fica discreto, nunca como ação principal. */
.ga-modal__guardDrop {
  border: 1px solid var(--border-default);
  background: transparent;
  color: var(--feedback-danger);
}

.ga-modal__guardKeep:focus-visible,
.ga-modal__guardDrop:focus-visible {
  outline: none;
  box-shadow: var(--ring-focus);
}
</style>
