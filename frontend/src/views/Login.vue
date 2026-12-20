<template>
  <AuthShell
    :title="isRegister ? 'Criar conta' : 'Entrar'"
    :subtitle="
      isRegister ? 'Comece pela fatura do cartão — é onde o dinheiro some.' : 'Bem-vindo de volta.'
    "
  >
    <!--
      A promessa, só no modo de criar conta. Quem chega aqui vindo de anúncio
      tocou num botão quatro segundos atrás e caía numa tela que não repetia
      nada do que o anúncio prometeu — nome do produto, três campos e um botão.
      Quem vem entrar já é cliente e não precisa ser convencido de novo.

      Duas linhas, do jeito que o readme da skill define manchete: afirmação
      simples + remate em itálico. Sobre cobalt o remate é zest.
    -->
    <template v-if="isRegister" #pitch>
      <p class="login__pitch">
        Sua fatura fecha e a surpresa vem depois.
        <em>Aqui você vê antes.</em>
      </p>
    </template>
    <!--
      Aviso de volta da troca de senha. Sem ele a pessoa cai no login sem
      saber se a troca deu certo — e tenta trocar de novo com um token que
      já foi consumido.
    -->
    <GaNote v-if="passwordWasReset" tone="success" icon="circle-check">
      Senha trocada. Entre com a senha nova.
    </GaNote>

    <!--
      Volta da exclusão da conta. Sem o aviso, quem acabou de apagar a conta
      cai numa tela de login idêntica à de sempre e não sabe se a exclusão
      aconteceu — e tenta entrar de novo com a conta que já não existe.
    -->
    <GaNote v-if="accountWasDeleted" tone="neutral" icon="circle-check">
      Conta excluída. Seus dados foram apagados e este e-mail está livre para um cadastro novo.
    </GaNote>

    <form class="login__form" @submit.prevent="submit">
      <GaField v-if="isRegister" v-slot="{ id }" label="Nome">
        <input
          :id="id"
          v-model="form.name"
          name="name"
          type="text"
          autocomplete="name"
          autocapitalize="words"
          enterkeyhint="next"
          required
        />
      </GaField>

      <GaField v-slot="{ id }" label="E-mail">
        <input
          :id="id"
          v-model="form.email"
          name="email"
          type="email"
          inputmode="email"
          autocomplete="email"
          autocapitalize="none"
          autocorrect="off"
          spellcheck="false"
          enterkeyhint="next"
          required
        />
      </GaField>

      <div class="login__password">
        <CampoSenha v-model="form.password" :registro="isRegister" />

        <!--
          O link só aparece no modo de entrar: quem está criando a conta
          ainda não tem senha para esquecer.
        -->
        <p v-if="!isRegister" class="login__forgot">
          <RouterLink to="/forgot-password" class="login__link">Esqueci minha senha</RouterLink>
        </p>
      </div>

      <p v-if="errorMessage" class="login__error" role="alert" aria-live="polite">
        {{ errorMessage }}
      </p>

      <!--
        Tamanho `lg` e largura inteira: é a ação principal da tela, e o
        `Button.prompt.md` da skill manda usar `lg` nessa posição no celular.
        O rótulo trocado com o botão desabilitado é o estado de carregamento que
        o app já usava — a skill não define nenhum, e nada foi inventado aqui.
      -->
      <GaButton type="submit" variant="primary" size="lg" block :disabled="loading">
        {{ loading ? "Aguarde…" : isRegister ? "Criar conta" : "Entrar" }}
      </GaButton>

      <!--
        O anúncio prometia "Grátis para começar. Sem cartão." e a tela do
        cadastro não repetia nenhum dos dois. A dúvida que trava o dedo em cima
        do botão é essa, e ela precisa estar ONDE o dedo está — não no rodapé.
      -->
      <p v-if="isRegister" class="login__tranquiliza">
        Grátis para começar. Sem cartão de crédito.
      </p>
    </form>

    <template #footer>
      {{ isRegister ? "Já tem uma conta?" : "Ainda não tem conta?" }}
      <button type="button" class="login__toggle" @click="toggleMode">
        {{ isRegister ? "Entrar" : "Criar conta" }}
      </button>

      <AuthLegal :aceite="isRegister" />
    </template>
  </AuthShell>
</template>

<script setup>
/**
 * Entrar / criar conta.
 *
 * MIGRADA para o design system gestaoApp (ROADMAP 1.4). Nenhuma requisição,
 * nenhum estado e nenhum evento mudou. O que mudou de significado:
 *
 * - O botão de enviar era `bg-lime-400` com texto escuro — o antigo verde de
 *   ação. Ação no sistema é cobalt, e é o `GaButton` que a desenha.
 * - Os dois links (`esqueci minha senha`, `criar conta`) eram
 *   `text-emerald-600`. Verde no sistema quer dizer entrada ou conclusão;
 *   link e foco são cobalt (`--text-link`).
 * - O anel de foco dos campos era `focus:ring-lime-300`; virou o anel cobalt
 *   de 3px do sistema, que agora vem do próprio `.ga-input`.
 * - Os dois avisos de volta (senha trocada, conta excluída) viraram `GaNote`.
 *   O primeiro é conclusão (verde); o segundo é constatação, não conquista, e
 *   fica neutro — era `bg-slate-50`, e segue sem sinal.
 */
import { ref, reactive, computed } from "vue";
import { RouterLink, useRouter, useRoute } from "vue-router";
import GaButton from "@/design-system/components/GaButton.vue";
import GaField from "@/design-system/components/GaField.vue";
import GaNote from "@/design-system/components/GaNote.vue";
import AuthLegal from "../components/AuthLegal.vue";
import AuthShell from "../components/AuthShell.vue";
import CampoSenha from "../components/CampoSenha.vue";
import { trackEvent } from "../services/analytics";
import { jaEntrouNesteAparelho, marcarQueEntrou } from "../services/aparelho";
import { useAuth } from "../stores/auth";

const router = useRouter();
const route = useRoute();
const { login, register, loading } = useAuth();

/**
 * Qual dos dois formulários abre.
 *
 * `?mode=register` e `?mode=login` mandam, e são o que a landing usa. Sem
 * nenhum dos dois, o padrão ANTIGO era sempre ENTRAR — e isso custou caro.
 *
 * Na leitura final do primeiro teste pago, nove pessoas vindas de anúncio
 * chegaram em `/login`; só quatro tinham clicado em "Criar conta grátis". As
 * outras entraram pelos links "Entrar" do topo e do rodapé, que apontam para
 * `/login` sem parâmetro nenhum — e caíram num formulário pedindo a senha de
 * uma conta que não existia. Para quem chegou de anúncio há quatro segundos,
 * isso é um beco sem saída.
 *
 * Agora o padrão segue o aparelho: quem nunca entrou aqui vê "criar conta";
 * quem já entrou vê "entrar". O erro cai do lado do visitante novo, que é quem
 * não tem como se recuperar dele — o cliente antigo acha o botão de trocar.
 */
const mode = ref(
  route.query.mode === "register"
    ? "register"
    : route.query.mode === "login"
      ? "login"
      : jaEntrouNesteAparelho()
        ? "login"
        : "register"
);
const errorMessage = ref("");

const isRegister = computed(() => mode.value === "register");

/** `?reset=1` é posto por ResetPassword.vue depois de trocar a senha. */
const passwordWasReset = computed(() => route.query.reset === "1");

/** `?deleted=1` é posto por Account.vue depois de excluir a conta. */
const accountWasDeleted = computed(() => route.query.deleted === "1");

const form = reactive({ name: "", email: "", password: "" });

/*
 * Trocar de formulário reescreve a URL junto.
 *
 * Sem isso o estado só existia na memória do componente: quem abrisse
 * `/login?mode=register`, clicasse em "Entrar" e recarregasse — ou voltasse
 * pelo app instalado, que restaura a última URL — era jogado de volta ao
 * cadastro sem ter pedido. `replace` e não `push` porque trocar de aba do
 * mesmo formulário não é um passo de navegação: com `push`, o "voltar" do
 * celular ficaria preso alternando entre os dois.
 */
function toggleMode() {
  const novo = isRegister.value ? "login" : "register";
  mode.value = novo;
  errorMessage.value = "";
  router.replace({ query: { ...route.query, mode: novo } });
}

async function submit() {
  errorMessage.value = "";

  /*
   * O buraco que o primeiro teste pago deixou sem resposta: nove pessoas
   * chegaram nesta tela e nenhuma criou conta, e não havia como separar
   * "tentou e o formulário recusou" de "olhou e foi embora". São estados que
   * se consertam em lugares opostos. O par tentou/falhou responde isso.
   *
   * `motivo` leva o código HTTP, nunca a mensagem: o texto de erro de
   * validação pode conter o e-mail digitado, e e-mail não sai desta máquina.
   */
  if (isRegister.value) trackEvent("cadastro_tentado");

  try {
    if (isRegister.value) {
      await register({ name: form.name, email: form.email, password: form.password });
    } else {
      await login({ email: form.email, password: form.password });
    }

    marcarQueEntrou();

    // Volta para onde o usuário tentou ir antes de ser barrado pelo guard.
    const redirect = typeof route.query.redirect === "string" ? route.query.redirect : "/dashboard";
    router.replace(redirect);
  } catch (error) {
    if (isRegister.value) {
      trackEvent("cadastro_falhou", { motivo: error.status ?? "sem-resposta" });
    }

    // displayMessage já concatena os detalhes de validação vindos do Zod.
    errorMessage.value = error.displayMessage ?? "Não foi possível concluir. Tente novamente.";
  }
}
</script>

<style scoped>
/* ── A promessa, sobre o fundo cobalt da casca ─────────────────────────── */

/*
 * Mora aqui e não no `AuthShell` porque é CONTEÚDO, não moldura: a casca serve
 * às três telas de fora da sessão e só esta tem o que prometer. O CSS alcança
 * o elemento mesmo ele sendo desenhado dentro do slot da casca — conteúdo de
 * slot é compilado no escopo de quem o escreve, não no de quem o recebe.
 */
.login__pitch {
  margin: 0;
  font: var(--fw-medium) var(--fs-body-lg) / 1.35 var(--font-display);
  letter-spacing: -0.015em;
  color: rgba(255, 255, 255, 0.94);
  text-wrap: balance;
}

/*
 * O remate em itálico, na própria linha. Zest, e não branco, porque é a regra
 * de manchete do readme: o remate é cobalt sobre claro e zest sobre azul.
 * Contraste do #d4f55a sobre o cobalt do fundo passa folgado em 4.5:1.
 */
.login__pitch em {
  display: block;
  font-style: italic;
  color: var(--zest-400);
}

.login__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.login__password {
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
}
.login__forgot {
  text-align: right;
  font: var(--type-caption);
}

.login__link,
.login__toggle {
  font: var(--fw-semibold) var(--fs-caption) / 1.4 var(--font-ui);
  color: var(--text-link);
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
  text-decoration: none;
  border-radius: var(--radius-sm);
}
.login__toggle {
  font-size: var(--fs-small);
}
.login__link:hover,
.login__toggle:hover {
  color: var(--brand-primary-hover);
  text-decoration: underline;
  text-underline-offset: 3px;
}

/*
 * Alvo de toque: o link tem 17px de altura de linha; o `::after` estica a área
 * clicável para os 44px da regra do celular sem empurrar o layout.
 */
@media (max-width: 767px) {
  .login__link,
  .login__toggle {
    position: relative;
  }
  .login__link::after,
  .login__toggle::after {
    content: "";
    position: absolute;
    /* O retângulo de um elemento em linha é a caixa da FONTE (15px aqui),
		   não a entrelinha: 15 + 2 × 15 passa dos 44px da regra. Medido. */
    inset: -15px -8px;
  }
}

.login__error {
  font: var(--type-small);
  color: var(--feedback-danger);
}

/* ── A linha que tira o medo, embaixo do botão ─────────────────────────── */

.login__tranquiliza {
  margin-top: calc(var(--space-1) * -1);
  text-align: center;
  font: var(--type-caption);
  color: var(--text-tertiary);
}
</style>
