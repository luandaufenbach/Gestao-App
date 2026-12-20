<template>
  <footer class="lp__rodape">
    <div class="lp__container lp__rodapeLinha">
      <p class="lp__rodapeMarca">Gestão App</p>

      <nav class="lp__rodapeLinks" aria-label="Documentos e acesso">
        <RouterLink to="/terms">Termos de uso</RouterLink>
        <RouterLink to="/privacy">Política de privacidade</RouterLink>
        <BotaoEntrar posicao="rodape" variante="link" />
      </nav>
    </div>
  </footer>
</template>

<script setup>
import BotaoEntrar from "./BotaoEntrar.vue";
</script>

<style scoped>
/* `.lp__container` repetida de propósito: ver o comentário em TopoLanding.vue. */
.lp__container {
  width: 100%;
  max-width: 1080px;
  margin: 0 auto;
  padding: 0 var(--space-6);
}

.lp__rodape {
  padding: var(--space-8) 0;
  border-top: 1px solid var(--border-subtle);
  background: var(--surface-card);
}

.lp__rodapeLinha {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
}

.lp__rodapeMarca {
  margin: 0;
  font: var(--type-body-strong);
  color: var(--text-secondary);
}

.lp__rodapeLinks {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-5);
  font: var(--type-small);
}

/*
 * `inline-flex` com altura própria, e não texto corrido com área
 * esticada por `::after`: são três links lado a lado, e dois alvos
 * esticados que se sobrepõem fazem o dedo acertar o documento errado.
 * Mesma solução de `.login__legalLink`.
 */
.lp__rodapeLinks a {
  display: inline-flex;
  align-items: center;
  min-height: var(--hit-min);
  color: var(--text-secondary);
}

.lp__rodapeLinks a:hover {
  color: var(--text-link);
}

@media (max-width: 640px) {
  .lp__container {
    padding: 0 var(--page-pad-mobile);
  }
}
</style>
