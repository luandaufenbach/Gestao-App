<script setup>
/**
 * Termos de uso e política de privacidade, no pé das telas de fora da sessão
 * (ROADMAP 0.7).
 *
 * Os dois documentos precisam estar alcançáveis ANTES do cadastro, e `/login`
 * é a única tela por onde todo visitante passa — entrar e criar conta são o
 * MESMO componente, alternado por um modo, então um rodapé só cobre as duas.
 *
 * A frase de aceite aparece apenas no modo de criar conta, porque é ali que o
 * aceite acontece; os links ficam sempre, porque ler antes de decidir não
 * deveria exigir clicar em "Criar conta" primeiro.
 *
 * ── Por que saiu do `Login.vue` ──────────────────────────────────────────
 *
 * Por tamanho, em 20/12: com a promessa e o campo de senha novos, o arquivo
 * passou das 350 linhas do `quality/max-lines`. Este bloco foi o primeiro a
 * sair porque é o mais independente de todos — não lê nem escreve nada do
 * formulário, e as outras duas telas de fora da sessão podem passar a usá-lo
 * sem levar nada junto.
 */
defineProps({
  /** Mostra a frase de aceite. Só a tela de criar conta liga. */
  aceite: { type: Boolean, default: false },
});
</script>

<template>
  <p v-if="aceite" class="authLegal__intro">Ao criar a conta você aceita:</p>
  <p class="authLegal__links">
    <RouterLink to="/terms" class="authLegal__link">Termos de uso</RouterLink>
    <span class="authLegal__sep" aria-hidden="true">·</span>
    <RouterLink to="/privacy" class="authLegal__link">Política de privacidade</RouterLink>
  </p>
</template>

<style scoped>
.authLegal__intro {
  margin-top: var(--space-4);
  font: var(--type-caption);
  color: var(--text-tertiary);
}

.authLegal__links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0 var(--space-2);
  margin-top: var(--space-1);
}

/*
 * `inline-flex` com altura própria, e não texto corrido com a área clicável
 * esticada por `::after` como os outros links desta tela: dois alvos esticados
 * lado a lado se sobrepõem, e o dedo acerta o documento errado.
 */
.authLegal__link {
  display: inline-flex;
  align-items: center;
  /* Os 44px da regra do celular vêm da própria altura do link. */
  min-height: var(--hit-min);
  padding: 0 var(--space-1);
  font: var(--fw-medium) var(--fs-caption) / 1.4 var(--font-ui);
  color: var(--text-secondary);
  text-decoration: none;
  border-radius: var(--radius-sm);
}
.authLegal__link:hover {
  color: var(--text-link);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.authLegal__sep {
  color: var(--text-tertiary);
}
</style>
