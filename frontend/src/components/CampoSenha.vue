<script setup>
/**
 * O campo de senha das telas de fora da sessão, com o botão de mostrar.
 *
 * ── Por que o botão de mostrar existe ────────────────────────────────────
 *
 * No celular a pessoa digita oito caracteres obedecendo a uma regra de letra e
 * número, num teclado que troca de página entre as duas, sem ver nada do que
 * saiu. Erra, o formulário recusa, e ela desiste — e do lado de cá isso chega
 * como um cadastro que não aconteceu, sem nenhuma pista do motivo.
 *
 * ── Por que é texto, e não um ícone de olho ──────────────────────────────
 *
 * O kit de ícones da skill tem `eye` e NÃO tem `eye-off`. Um olho sozinho não
 * diz qual é o estado atual: mostra a senha, ou indica que ela está mostrada?
 * Duas palavras não têm essa ambiguidade, e não exigem inventar um ícone fora
 * do conjunto Lucide que o resto do app usa.
 *
 * `aria-pressed` carrega o estado para o leitor de tela, que não vê o rótulo
 * mudar de lugar nenhum.
 */
import { ref } from "vue";
import GaField from "@/design-system/components/GaField.vue";

defineProps({
  /**
   * Modo de criar conta. Muda a dica (a regra da senha só vale ao criar) e o
   * `autocomplete` — `new-password` faz o gerenciador de senhas OFERECER uma
   * senha nova, `current-password` faz ele preencher a que já existe.
   */
  registro: { type: Boolean, default: false },
});

const senha = defineModel({ type: String, required: true });

const visivel = ref(false);
</script>

<template>
  <GaField
    v-slot="{ id }"
    label="Senha"
    :hint="registro ? 'Mínimo de 8 caracteres, com pelo menos uma letra e um número.' : ''"
  >
    <input
      :id="id"
      v-model="senha"
      name="password"
      :type="visivel ? 'text' : 'password'"
      :autocomplete="registro ? 'new-password' : 'current-password'"
      enterkeyhint="go"
      required
    />

    <button
      type="button"
      class="campoSenha__mostrar"
      :aria-pressed="visivel"
      @click="visivel = !visivel"
    >
      {{ visivel ? "Ocultar" : "Mostrar" }}
    </button>
  </GaField>
</template>

<style scoped>
/*
 * Vive DENTRO da `.ga-input`, que é flex com gap — o mesmo lugar em que o
 * `GaField` põe a seta do select. `align-self: stretch` faz o botão ocupar a
 * altura real da caixa, que no celular são os 44px que o `forms.css` garante;
 * com altura própria ele ficaria menor que o alvo de toque da regra.
 */
.campoSenha__mostrar {
  flex: none;
  align-self: stretch;
  display: inline-flex;
  align-items: center;
  margin-right: -4px;
  padding: 0 var(--space-2);
  font: var(--fw-semibold) var(--fs-caption) / 1 var(--font-ui);
  color: var(--text-secondary);
  background: none;
  border: 0;
  border-radius: var(--radius-sm);
  cursor: pointer;
}
.campoSenha__mostrar:hover {
  color: var(--text-link);
}
</style>
