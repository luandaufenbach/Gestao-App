<script setup>
/**
 * Seletor do design system gestaoApp.
 *
 * ── ACRESCENTADO À SKILL, não é porte ────────────────────────────────────
 *
 * O `Select` da skill é um `<select>` NATIVO embelezado. O `Select.prompt.md`
 * diz isso com todas as letras — "dropdown using the native select (best on
 * mobile) with a chevron" — e o `forms.css` dela estiliza SÓ o controle
 * fechado: a caixa, a seta e os estados de foco/erro/desabilitado. A skill
 * inteira não tem um único padrão de menu flutuante: nenhum `role="listbox"`,
 * nenhum `role="option"`, nenhum `aria-activedescendant`, nenhum
 * `aria-expanded`. Conferido com grep na pasta inteira.
 *
 * Então este componente é ACRÉSCIMO, no mesmo sentido dos blocos
 * "ACRESCENTADO À SKILL" do `forms.css`: o que existe lá é reaproveitado sem
 * mudar nada (a caixa é o `GaField`, que é o `.ga-input`), e o que a skill não
 * desenha — o painel — é montado só com tokens dela. Nenhuma cor, raio,
 * espaçamento, sombra, duração ou camada foi inventada aqui; a lista está no
 * bloco de CSS em `./forms.css`.
 *
 * ── Híbrido: menu próprio no desktop, nativo no celular ──────────────────
 *
 * Acima de 768px o controle é um `<button role="combobox">` com painel
 * próprio. Abaixo, é o `<select>` nativo de sempre, com o mesmo visual
 * fechado.
 *
 * O motivo é que as duas pontas têm problemas opostos. No desktop, o menu do
 * `<select>` é desenhado pelo Windows: fonte do sistema, sem raio, sem a cor
 * de seleção do sistema, e nada disso aceita CSS. No celular, o nativo abre a
 * roleta do iOS e o seletor em folha do Android, que são melhores do que
 * qualquer painel que a gente desenhe e são exatamente o que a skill chama de
 * "best on mobile". Trocar os dois pelo mesmo painel pioraria metade dos
 * casos.
 *
 * O corte sai de `--bp-tablet`, lido do próprio token em tempo de execução —
 * `@media` não aceita `var()`, e repetir "768" aqui em JS seria um número
 * solto fora do sistema. Sem o token legível (CSS ainda não aplicado, por
 * exemplo), a consulta fica inválida, não casa, e o componente cai no
 * `<select>` nativo: a degradação segura é sempre a do controle do navegador.
 *
 * ── Contrato de `v-model` ────────────────────────────────────────────────
 *
 * O MESMO do `<select>` que ele substitui: o valor emitido é o `value` da
 * opção, com o tipo que ela declara. Por isso as telas perderam o modificador
 * `.number` do `v-model` — ele não existe para componente (o Vue só o aplica
 * em controle nativo, e num componente ele chega como `modelModifiers`, para
 * o componente aplicar). Aqui a opção de mês já declara `value: 1..12` como
 * número, então o estado da tela continua recebendo número. O tipo é
 * preservado também no ramo nativo: `v-model` em `<select>` lê o `_value` que
 * o Vue grava no `<option>`, e não a string do DOM.
 *
 * A comparação com o valor atual é estrita (`===`), como a do `<select>`, e a
 * emissão só acontece quando o valor muda de fato — nenhum `watch` de tela
 * dispara por escolher de novo a opção que já estava marcada.
 */
import { computed, onBeforeUnmount, ref } from "vue";
import GaField from "./GaField.vue";
import GaSelectMenu from "./GaSelectMenu.vue";
import { tokenPx } from "./anchoredPanel";

const props = defineProps({
  /** Valor atual. Comparado com `option.value` por `===`, como no `<select>`. */
  modelValue: { type: [String, Number], default: "" },
  /**
   * Opções, na forma do `Select.jsx` da skill: string (rótulo = valor) ou
   * `{ value, label, disabled }`. A opção vazia de "selecione..." é uma opção
   * como as outras, com `value: ""` — igual ao `<option value="">` de antes.
   */
  options: { type: Array, required: true },
  /** Rótulo visível. Repassado ao `GaField`. */
  label: { type: String, default: "" },
  /** Nome acessível quando não há rótulo visível (os filtros de Transações). */
  ariaLabel: { type: String, default: "" },
  hint: { type: String, default: "" },
  tone: {
    type: String,
    default: "default",
    validator: (value) => ["default", "warning", "error"].includes(value),
  },
  size: {
    type: String,
    default: "md",
    validator: (value) => ["sm", "md"].includes(value),
  },
  disabled: { type: Boolean, default: false },
});

const emit = defineEmits(["update:modelValue"]);

/* ── O corte entre os dois controles ────────────────────────────────────── */

/**
 * `(min-width: NaNpx)` é consulta inválida: nunca casa. É de propósito — sem o
 * token, o componente usa o `<select>` nativo em qualquer largura.
 */
const mediaQuery =
  typeof window !== "undefined"
    ? window.matchMedia(`(min-width: ${tokenPx("--bp-tablet")}px)`)
    : null;

const ownMenu = ref(Boolean(mediaQuery?.matches));

function onMediaChange(event) {
  ownMenu.value = event.matches;
  // Nada a fechar aqui: trocar de ramo desmonta o `GaSelectMenu`, e é o
  // desmonte dele que solta o painel e os ouvintes globais.
}

mediaQuery?.addEventListener("change", onMediaChange);

/* ── Opções ─────────────────────────────────────────────────────────────── */

const opts = computed(() =>
  props.options.map((raw) => {
    const option = raw !== null && typeof raw === "object" ? raw : { value: raw, label: raw };
    const label = String(option.label ?? option.value ?? "");

    return {
      value: option.value,
      label,
      disabled: Boolean(option.disabled),
    };
  })
);


/** O ramo nativo continua com `v-model`, para o Vue cuidar do tipo via `_value`. */
const nativeValue = computed({
  get: () => props.modelValue,
  set: (value) => commitValue(value),
});

function commitValue(value) {
  if (value !== props.modelValue) emit("update:modelValue", value);
}

onBeforeUnmount(() => mediaQuery?.removeEventListener("change", onMediaChange));
</script>

<template>
  <GaField
    v-slot="{ id, labelId }"
    :label="label"
    :hint="hint"
    :tone="tone"
    :size="size"
    :disabled="disabled"
    select
  >
    <!-- Celular: o controle do sistema, com o visual fechado do `.ga-input`. -->
    <select
      v-if="!ownMenu"
      :id="id"
      v-model="nativeValue"
      :aria-label="label ? undefined : ariaLabel"
      :disabled="disabled"
    >
      <option
        v-for="(option, index) in opts"
        :key="index"
        :value="option.value"
        :disabled="option.disabled"
      >
        {{ option.label }}
      </option>
    </select>

    <GaSelectMenu
      v-else
      :field-id="id"
      :label-id="labelId"
      :model-value="modelValue"
      :options="opts"
      :label="label"
      :aria-label="ariaLabel"
      :disabled="disabled"
      @update:model-value="commitValue"
    />
  </GaField>
</template>
