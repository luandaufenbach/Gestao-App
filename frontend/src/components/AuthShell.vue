<script setup>
/**
 * Casca das três telas de fora da sessão: entrar/criar conta, esqueci a senha
 * e criar senha nova (ROADMAP 1.4).
 *
 * MOTIVO ORIGINAL: as três tinham a MESMA casca copiada linha a linha — o
 * centralizador de tela cheia, o quadrado verde com um "G", o nome do produto
 * e o card branco. Trinta linhas iguais em três arquivos, que já haviam
 * divergido no padding do card (`p-8` no login, `p-6 sm:p-8` nas outras duas).
 *
 * ── O que mudou em 20/12, e por quê ──────────────────────────────────────
 *
 * Esta tela estava desenhada como CHROME DE APLICATIVO: tela Cloud chapada,
 * card branco com fio de cabelo e `--shadow-xs`. É o tratamento certo para as
 * telas de dentro, onde a moldura não pode competir com os números.
 *
 * Só que esta não é uma tela de dentro. É a PRIMEIRA tela de quem veio de um
 * anúncio, e o readme da skill separa os dois casos: "app = flat Cloud; brand
 * moments = a fluted-glass sky, com halos radiais de cobalt". Tratar um
 * momento de marca com a moldura do app é o que fazia a tela parecer crua —
 * não faltava enfeite, faltava a moldura certa.
 *
 * O degradê por cima da imagem é halo radial, e não cortina de cima a baixo:
 * a imagem é periwinkle clara, branco sobre ela não passa em 4.5:1, e uma
 * cortina forte o bastante para resolver isso apagava a textura inteira —
 * sobrava azul-marinho chapado, que é um fundo qualquer. O halo escurece só
 * onde há texto e deixa a vidraça aparecer no resto.
 *
 * Na leitura final do primeiro teste pago, NOVE pessoas vindas de anúncio
 * chegaram aqui e NENHUMA criou conta. Isso não prova que a moldura é a causa
 * (com 9 pessoas nada se prova), mas a página não dava nenhum motivo para
 * preencher: nome do produto, três campos vazios e um botão.
 *
 * ── `100dvh`, e não `100vh` ──────────────────────────────────────────────
 *
 * `100vh` no celular é a altura da janela COM a barra do navegador recolhida.
 * No navegador de dentro do Instagram — que é por onde vinha todo o tráfego
 * pago — a barra não recolhe, e `100vh` passa da tela: o conteúdo centralizado
 * nasce cortado e a página pula ao primeiro toque. `100dvh` é a altura real
 * do momento. O `100vh` fica antes como reserva para quem não conhece `dvh`.
 */
defineProps({
  /** Sem título, o card só mostra o conteúdo (o estado "link incompleto"). */
  title: { type: String, default: "" },
  subtitle: { type: String, default: "" },
});
</script>

<template>
  <div class="auth">
    <main class="auth__inner">
      <header class="auth__brandBlock">
        <p class="auth__brand">Gestão App</p>
        <!--
          A promessa. Só o login preenche, e só no modo de criar conta: quem
          veio trocar a senha já é cliente e não precisa ser convencido.
        -->
        <slot name="pitch" />
      </header>

      <section class="auth__card">
        <header v-if="title" class="auth__head">
          <h1 class="auth__title">{{ title }}</h1>
          <p v-if="subtitle" class="auth__subtitle">{{ subtitle }}</p>
        </header>

        <slot />

        <footer v-if="$slots.footer" class="auth__foot">
          <slot name="footer" />
        </footer>
      </section>
    </main>
  </div>
</template>

<style scoped>
.auth {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  /*
   * `env(safe-area-inset-*)` cobre o entalhe e a barra inferior do iPhone. Sem
   * isso, em tela cheia o card encosta na faixa do gesto de voltar.
   */
  padding: calc(var(--space-8) + env(safe-area-inset-top)) var(--page-pad-mobile)
    calc(var(--space-8) + env(safe-area-inset-bottom));
  /*
   * O momento de marca da skill: a fluted-glass sky por baixo, e um degradê
   * cobalt por cima para garantir o contraste do texto branco — a imagem
   * sozinha é periwinkle clara, e branco sobre ela não passa em 4.5:1.
   */
  background-color: var(--cobalt-700);
  background-image:
    radial-gradient(
      100% 52% at 50% 10%,
      rgba(17, 24, 102, 0.82) 0%,
      rgba(17, 24, 102, 0.34) 58%,
      rgba(17, 24, 102, 0) 100%
    ),
    linear-gradient(180deg, rgba(28, 41, 168, 0.22) 0%, rgba(17, 24, 102, 0.5) 100%),
    var(--image-sky);
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}

.auth__inner {
  width: 100%;
  /* 420px: a largura de leitura confortável do card, não a da tela. */
  max-width: 420px;
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.auth__brandBlock {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  text-align: center;
}

/* A marca em momento de página: Outfit SemiBold, tracking fechado, como a
   `.ga-wordmark` da navbar — maior, e em branco porque aqui o fundo é cobalt. */
.auth__brand {
  font: var(--fw-semibold) var(--fs-page-title) / 1 var(--font-display);
  letter-spacing: -0.025em;
  color: #fff;
}

/* `.ga-card` da skill, promovido a painel: num momento de marca o card flutua
   sobre o fundo, então ganha o raio de painel e a sombra `xl` que o readme
   reserva para os cartões flutuantes. O fio de cabelo sai — sobre cobalt ele
   não separa nada, só suja a borda. */
.auth__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  padding: var(--card-pad);
  border-radius: var(--radius-panel);
  background: var(--surface-card);
  box-shadow: var(--shadow-xl);
}
@media (min-width: 640px) {
  .auth__card {
    padding: 28px;
  }
}

.auth__head {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}
.auth__title {
  font: var(--type-title);
  letter-spacing: var(--ls-title);
}
.auth__subtitle {
  font: var(--type-small);
  color: var(--text-secondary);
}

.auth__foot {
  text-align: center;
  font: var(--type-small);
  color: var(--text-secondary);
}
</style>
