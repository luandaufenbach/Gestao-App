<script setup>
/**
 * O menu próprio do `GaSelect`, usado só no desktop.
 *
 * ── Por que é um componente, e não um ramo do `GaSelect` ─────────────────
 *
 * O `GaSelect` é dois controles: no celular o `<select>` do sistema, no
 * desktop este menu. O primeiro são vinte linhas de `<option>`; o segundo é
 * um `role="listbox"` com painel teleportado, foco preso, protocolo de
 * teclado da WAI-ARIA e salto por letra — e eram 300 das 568 linhas do
 * arquivo, carregadas também por quem nunca as vê.
 *
 * O que fica no pai: as props públicas, a normalização das opções e a
 * consulta de mídia que escolhe entre os dois. Trocar de ramo DESMONTA este
 * componente, e é o desmonte que fecha o painel e solta os ouvintes — girar
 * o aparelho com o menu aberto não deixa painel órfão na tela.
 *
 * A geometria do painel está em `./anchoredPanel.js`; aqui fica o que é da
 * lista: qual opção está ativa, o que cada tecla faz e o que é emitido.
 */
import { computed, nextTick, ref, useId, watch } from "vue";
import GaIcon from "./GaIcon.vue";
import { useAnchoredPanel } from "./anchoredPanel";

const props = defineProps({
  /** Opções JÁ normalizadas pelo `GaSelect`: `{ value, label, disabled, search }`. */
  options: { type: Array, required: true },
  modelValue: { type: [String, Number], default: "" },
  /** `id` que o `GaField` deu ao controle, para o `<label>` apontar certo. */
  fieldId: { type: String, required: true },
  labelId: { type: String, default: "" },
  label: { type: String, default: "" },
  ariaLabel: { type: String, default: "" },
  disabled: { type: Boolean, default: false },
});

const emit = defineEmits(["update:modelValue"]);

/**
 * Chave de busca para o salto por letra: sem acento, em minúsculas, e sem os
 * sinais que algumas opções trazem na frente do nome ("★ Nubank"). Sem isso,
 * digitar "n" não acharia o cartão favorito.
 */
function searchKey(label) {
  return String(label)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/^[^a-z0-9]+/, "");
}

/**
 * A lista do pai com a chave de busca somada: o salto por letra é daqui, e
 * só ele usa a chave — o `<select>` nativo do pai não tem como usá-la.
 */
const opts = computed(() =>
  props.options.map((option) => ({ ...option, search: searchKey(option.label) }))
);

const selectedIndex = computed(() => opts.value.findIndex((o) => o.value === props.modelValue));

/**
 * Vazio quando o valor atual não está na lista. É o que o `<select>` nativo
 * faz na mesma situação — mostra o controle em branco —, e não um texto de
 * reserva inventado aqui.
 */
const selectedLabel = computed(() =>
  selectedIndex.value >= 0 ? opts.value[selectedIndex.value].label : ""
);

/* ── Identificadores ────────────────────────────────────────────────────── */

const uid = useId();
const listId = `${uid}-list`;
const optionId = (index) => `${uid}-opt-${index}`;

/* ── Abertura, posição e foco ───────────────────────────────────────────── */

const open = ref(false);
const activeIndex = ref(-1);
const triggerEl = ref(null);

const {
  panelEl,
  panelStyle,
  updatePosition,
  keepInsideViewport,
  bindGlobalListeners,
  unbindGlobalListeners,
} = useAnchoredPanel(triggerEl, () => closeMenu(false));

function firstEnabled(from, step) {
  for (let i = from; i >= 0 && i < opts.value.length; i += step) {
    if (!opts.value[i].disabled) return i;
  }
  return -1;
}

function scrollActiveIntoView() {
  if (activeIndex.value < 0) return;
  panelEl.value
    ?.querySelector(`#${CSS.escape(optionId(activeIndex.value))}`)
    ?.scrollIntoView({ block: "nearest" });
}

function openMenu(key) {
  if (props.disabled || open.value) return;

  activeIndex.value =
    selectedIndex.value >= 0 && !opts.value[selectedIndex.value].disabled
      ? selectedIndex.value
      : firstEnabled(0, 1);

  if (key === "Home") activeIndex.value = firstEnabled(0, 1);
  if (key === "End") activeIndex.value = firstEnabled(opts.value.length - 1, -1);

  open.value = true;
  updatePosition();
  bindGlobalListeners();

  nextTick(() => {
    keepInsideViewport();
    scrollActiveIntoView();
  });
}

/**
 * `restoreFocus` existe por um caso só: fechar por perda de foco. Devolver o
 * foco ali arrancaria de volta o foco que acabou de ir para outro lugar.
 */
function closeMenu(restoreFocus = true) {
  if (!open.value) return;

  open.value = false;
  activeIndex.value = -1;
  unbindGlobalListeners();

  if (restoreFocus) triggerEl.value?.focus();
}

function choose(index) {
  const option = opts.value[index];
  if (!option || option.disabled) return;

  emit("update:modelValue", option.value);
  closeMenu();
}

/** O mouse por cima de uma opção a torna a ativa, como em todo menu. */
function hover(index) {
  if (!opts.value[index]?.disabled) activeIndex.value = index;
}

/* ── Teclado ────────────────────────────────────────────────────────────── */

function move(delta) {
  const next = firstEnabled(activeIndex.value + delta, delta);
  // Sem volta ao começo da lista, como o `<select>` nativo.
  if (next >= 0) {
    activeIndex.value = next;
    nextTick(scrollActiveIntoView);
  }
}

function moveTo(index) {
  if (index < 0) return;
  activeIndex.value = index;
  nextTick(scrollActiveIntoView);
}

/**
 * Salto por letra, no comportamento do `<select>` nativo: a tecla leva para a
 * PRÓXIMA opção que começa com ela, e repetir a tecla percorre as opções que
 * começam igual. Não há acumulação de texto digitado, logo não há tempo de
 * espera — nenhuma duração precisou ser inventada para isto.
 *
 * A segunda passada procura a letra em qualquer posição do rótulo, para as
 * opções cujo nome útil não está no começo ("Fatura paga", "Sem categoria").
 */
function jumpTo(char) {
  const needle = searchKey(char);
  const total = opts.value.length;
  if (!needle || !total) return;

  const from = activeIndex.value < 0 ? 0 : activeIndex.value;

  for (const test of [
    (option) => option.search.startsWith(needle),
    (option) => option.search.includes(needle),
  ]) {
    for (let step = 1; step <= total; step += 1) {
      const index = (from + step) % total;
      const option = opts.value[index];
      if (!option.disabled && test(option)) {
        moveTo(index);
        return;
      }
    }
  }
}

function isTypedChar(event) {
  return event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
}

function onKeydown(event) {
  const { key } = event;

  if (!open.value) {
    if (["ArrowDown", "ArrowUp", "Enter", " ", "Home", "End"].includes(key)) {
      event.preventDefault();
      openMenu(key);
      return;
    }

    if (isTypedChar(event)) {
      event.preventDefault();
      openMenu();
      jumpTo(key);
    }

    return;
  }

  switch (key) {
    case "Escape":
      event.preventDefault();
      closeMenu();
      return;

    /*
     * Foco preso: com o painel aberto, o Tab confirma a opção ativa e fecha em
     * vez de pular para o campo seguinte. É o que o `<select>` do Windows faz,
     * e é o que mantém o foco dentro do controle enquanto há painel na tela —
     * sem isso o foco iria para um campo escondido ATRÁS do painel.
     */
    case "Tab":
    case "Enter":
    case " ":
      event.preventDefault();
      choose(activeIndex.value);
      return;

    case "ArrowDown":
      event.preventDefault();
      move(1);
      return;

    case "ArrowUp":
      event.preventDefault();
      move(-1);
      return;

    case "Home":
      event.preventDefault();
      moveTo(firstEnabled(0, 1));
      return;

    case "End":
      event.preventDefault();
      moveTo(firstEnabled(opts.value.length - 1, -1));
      return;

    default:
      if (isTypedChar(event)) {
        event.preventDefault();
        jumpTo(key);
      }
  }
}

/** Lista que muda com o painel aberto (as categorias chegam por GET). */
watch(opts, (list) => {
  if (!open.value) return;
  if (activeIndex.value >= list.length) activeIndex.value = firstEnabled(list.length - 1, -1);
});

watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) closeMenu(false);
  }
);
</script>

<template>
  <button
    :id="fieldId"
    ref="triggerEl"
    type="button"
    class="ga-select__trigger"
    role="combobox"
    aria-haspopup="listbox"
    :aria-expanded="open"
    :aria-controls="listId"
    :aria-activedescendant="open && activeIndex >= 0 ? optionId(activeIndex) : undefined"
    :aria-labelledby="label ? labelId : undefined"
    :aria-label="label ? undefined : ariaLabel"
    :disabled="disabled"
    @click="open ? closeMenu() : openMenu()"
    @keydown="onKeydown"
    @blur="closeMenu(false)"
  >
    <span class="ga-select__value">{{ selectedLabel }}</span>
  </button>

  <!--
    Para o `<body>`: dentro do card ou do modal, o painel seria cortado
    pelo `overflow` deles. Com `position: fixed` e `--z-tooltip`, a
    posição não depende de nenhum ancestral.
  -->
  <Teleport to="body">
    <div
      v-if="open"
      :id="listId"
      ref="panelEl"
      class="ga-select__panel"
      role="listbox"
      :style="panelStyle"
      :aria-labelledby="label ? labelId : undefined"
      :aria-label="label ? undefined : ariaLabel"
      @mousedown.prevent
    >
      <div
        v-for="(option, index) in opts"
        :id="optionId(index)"
        :key="index"
        class="ga-select__opt"
        :class="{
          'ga-select__opt--active': index === activeIndex,
          'ga-select__opt--selected': index === selectedIndex,
        }"
        role="option"
        :aria-selected="index === selectedIndex"
        :aria-disabled="option.disabled || undefined"
        @click="choose(index)"
        @mousemove="hover(index)"
      >
        <span class="ga-select__optLabel">{{ option.label }}</span>
        <GaIcon v-if="index === selectedIndex" name="check" :size="16" />
      </div>
    </div>
  </Teleport>
</template>
