<template>
  <span class="campo" :class="{ 'campo--curto': curto }">
    <span v-if="prefixo" class="campo__fixo">{{ prefixo }}</span>
    <input
      :value="modelValue"
      :class="['campo__input', { 'campo__input--curto': curto }]"
      :min="min"
      :max="max"
      :step="step"
      :placeholder="exemplo"
      :aria-label="rotulo"
      type="number"
      inputmode="numeric"
      @input="aoDigitar"
    />
    <span v-if="sufixo" class="campo__fixo">{{ sufixo }}</span>
  </span>
</template>

<script setup>
/**
 * Um número editável dentro de uma frase corrida.
 *
 * Nasceu de quatro cópias do mesmo bloco de onze linhas dentro da
 * `ProjecaoInterativa`. Quando os campos passaram a nascer vazios, cada cópia
 * precisaria ganhar placeholder e a conversão de "" para `null` — quatro
 * lugares para alguém arrumar três e esquecer o quarto.
 *
 * ── Vazio é `null`, nunca `0` ────────────────────────────────────────────
 *
 * A página precisa separar "não respondeu" de "respondeu zero", porque é esse
 * estado que decide se a conta aparece. `v-model.number` não serve: num
 * `type="number"` ele entrega string vazia, que vira `0` na primeira soma e
 * faz a conta nascer respondida — exatamente o que estamos desfazendo aqui.
 */
defineProps({
  modelValue: { type: Number, default: null },
  /** Rótulo para leitor de tela: a frase visível é corrida e não serve. */
  rotulo: { type: String, required: true },
  /** O cinza dentro do campo. É ele que faz o campo parecer campo. */
  exemplo: { type: String, default: "" },
  prefixo: { type: String, default: "" },
  sufixo: { type: String, default: "" },
  /** Dois caracteres em vez de quatro, para o número de parcelas. */
  curto: { type: Boolean, default: false },
  min: { type: [String, Number], default: 0 },
  max: { type: [String, Number], default: undefined },
  step: { type: [String, Number], default: 100 },
});

const emit = defineEmits(["update:modelValue"]);

function aoDigitar(evento) {
  const cru = evento.target.value;
  emit("update:modelValue", cru === "" ? null : Number(cru));
}
</script>

<style scoped>
/* Inline para a frase continuar sendo uma frase, e não um formulário. */
.campo {
  display: inline-flex;
  align-items: baseline;
  gap: 2px;
  padding: 2px var(--space-3);
  border: 1px solid var(--cobalt-200);
  border-radius: var(--radius-pill);
  background: var(--cobalt-50);
  color: var(--brand-primary);
  transition: border-color var(--dur-fast) var(--ease-out);
}

.campo:focus-within {
  border-color: var(--border-focus);
  box-shadow: var(--ring-focus);
}

.campo--curto {
  padding-right: var(--space-2);
}

.campo__fixo {
  font-size: 0.7em;
  font-weight: var(--fw-medium);
  opacity: 0.75;
}

.campo__input {
  width: 4.2ch;
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: center;
  /* Campo numérico com largura de 4 caracteres não comporta a setinha. */
  appearance: textfield;
  -moz-appearance: textfield;
}

.campo__input--curto {
  width: 2.2ch;
}

.campo__input::-webkit-outer-spin-button,
.campo__input::-webkit-inner-spin-button {
  margin: 0;
  appearance: none;
}

.campo__input:focus {
  outline: none;
}

/*
 * O placeholder é mais apagado que o texto digitado, mas não tanto que suma:
 * ele é a única pista de que ali se escreve. Abaixo de 0.45 ele vira ruído no
 * cobalt-50 do pill.
 */
.campo__input::placeholder {
  color: var(--brand-primary);
  opacity: 0.45;
}

@media (max-width: 640px) {
  /*
   * Os 44px da regra do celular. Sem isto o campo fica em 40px, que é a caixa
   * da fonte — e estes são os elementos MAIS tocados da página: a conta do
   * herói só acontece se o dedo acertar o número.
   *
   * O padding vai nos dois lados para a linha de base não escorregar: o pill
   * alinha prefixo e sufixo por `baseline`, e crescer só para baixo
   * desalinharia o "R$" do número.
   */
  .campo__input {
    min-height: var(--hit-min);
    padding-block: 2px;
  }
}
</style>
