<template>
  <AuthShell :title="title">
    <div class="verify__body">
      <GaNote :tone="note.tone" :icon="note.icon" :title="note.title">
        {{ note.text }}
      </GaNote>

      <!--
        `.ga-btn` direto no RouterLink, e não o `GaButton` com `href`: o botão
        vira `<a href>` quando recebe `href`, e aí recarrega a página inteira em
        vez de navegar pelo router. Mesmo caso da ResetPassword.
      -->
      <RouterLink
        v-if="state === 'ok'"
        :to="isAuthenticated ? '/dashboard' : '/login'"
        class="ga-btn ga-btn--primary ga-btn--lg ga-btn--block"
      >
        {{ isAuthenticated ? "Voltar para o app" : "Entrar na conta" }}
      </RouterLink>

      <!--
        Reenviar só aparece com sessão: a rota não recebe endereço no corpo, é
        a sessão que diz para quem mandar. Sem ela, o caminho é entrar primeiro.
      -->
      <GaButton
        v-else-if="canResend && isAuthenticated"
        variant="primary"
        size="lg"
        block
        :disabled="resending"
        @click="resend"
      >
        {{ resending ? "Enviando..." : "Enviar outro e-mail" }}
      </GaButton>

      <RouterLink
        v-else-if="canResend"
        to="/login"
        class="ga-btn ga-btn--primary ga-btn--lg ga-btn--block"
      >
        Entrar na conta
      </RouterLink>
    </div>
  </AuthShell>
</template>

<script setup>
/**
 * Confirmação do endereço de e-mail pelo link que chegou por e-mail.
 *
 * ── Por que esta tela existe ─────────────────────────────────────────────
 *
 * O backend já tinha tudo: rota, token com hash, validade de 24h e limite de
 * requisições. O que faltava era o outro lado do fio — `/verify-email` não era
 * uma rota declarada no router, então o link do e-mail caía no `catch-all`,
 * era redirecionado para `/dashboard` e o token ia embora sem ser usado.
 * Parecia ter dado certo e não verificava nada.
 *
 * Passou despercebido porque nenhuma rota da API recusa requisição por falta de
 * verificação (ver a nota em controllers/authController.js): como nada depende
 * do estado, nada quebrava visivelmente quando ele não era gravado.
 *
 * ── Confirma sozinha, ao abrir ────────────────────────────────────────────
 *
 * Não há formulário. A ResetPassword tem um porque precisa da senha nova; aqui
 * não falta dado nenhum — a pessoa já clicou no link, e pedir um segundo clique
 * para confirmar o primeiro só adiciona um passo onde alguém desiste.
 */
import { computed, onMounted, ref } from "vue";
import { RouterLink, useRoute } from "vue-router";
import GaButton from "@/design-system/components/GaButton.vue";
import GaNote from "@/design-system/components/GaNote.vue";
import AuthShell from "../components/AuthShell.vue";
import { resendVerification, verifyEmail } from "@/services/api";
import { useAuth } from "../stores/auth";

const route = useRoute();
const { isAuthenticated, refreshUser } = useAuth();

/**
 * O token vem na query, como o mailer monta o link:
 * `${APP_URL}/verify-email?token=...`.
 *
 * Pode ser um array quando o parâmetro aparece duas vezes na URL; aí não é
 * confiável e a tela trata como ausente. Mesma leitura da ResetPassword.
 */
const token = computed(() => (typeof route.query.token === "string" ? route.query.token : ""));

/** verificando | ok | falhou | sem-token | reenviado */
const state = ref("verificando");
const failMessage = ref("");
const resending = ref(false);

/** Reenviar faz sentido em tudo que não é sucesso nem espera. */
const canResend = computed(() => state.value === "falhou" || state.value === "sem-token");

const title = computed(
  () =>
    ({
      verificando: "Confirmando seu e-mail",
      ok: "E-mail confirmado",
      falhou: "Não foi possível confirmar",
      "sem-token": "Link incompleto",
      reenviado: "E-mail enviado",
    })[state.value]
);

const note = computed(
  () =>
    ({
      verificando: {
        tone: "info",
        icon: "clock",
        title: "Um instante",
        text: "Estamos confirmando seu endereço.",
      },
      ok: {
        tone: "success",
        icon: "circle-check",
        title: "Tudo certo",
        text: "Este endereço agora está confirmado. Nada mais é preciso fazer.",
      },
      falhou: {
        tone: "danger",
        icon: "triangle-alert",
        title: "Link inválido ou vencido",
        text: failMessage.value,
      },
      "sem-token": {
        tone: "warning",
        icon: "triangle-alert",
        title: "Falta o código de confirmação",
        text:
          "Este endereço chegou sem o código de confirmação. Alguns programas de e-mail cortam o " +
          "link em duas linhas — abra o link inteiro ou peça outro.",
      },
      reenviado: {
        tone: "success",
        icon: "mail",
        title: "Verifique sua caixa de entrada",
        text: "Abra a mensagem mais recente e clique no link. Ele vale por 24 horas.",
      },
    })[state.value]
);

onMounted(async () => {
  if (!token.value) {
    state.value = "sem-token";
    return;
  }

  try {
    await verifyEmail({ token: token.value });

    /**
     * Relê a conta ANTES de mostrar o sucesso. O `user` do store é uma cópia do
     * que veio no login: sem esta linha, quem acabou de confirmar voltaria para
     * o app e ainda encontraria o aviso de "confirme seu e-mail" na tela.
     *
     * Falha aqui não é falha da confirmação, que já foi gravada no servidor —
     * por isso o erro é engolido. No pior caso o aviso some na próxima vez que
     * a aplicação abrir, porque o `restoreSession` relê o mesmo estado.
     */
    try {
      await refreshUser();
    } catch {
      // Ver acima: a confirmação já valeu.
    }

    state.value = "ok";
  } catch (error) {
    // Token inválido, expirado e já usado chegam com a mesma mensagem — o
    // backend não distingue de propósito, para não contar se o token existiu.
    failMessage.value =
      error.displayMessage ?? "Este link não vale mais. Peça outro para confirmar seu endereço.";
    state.value = "falhou";
  }
});

async function resend() {
  resending.value = true;

  try {
    const response = await resendVerification();

    /**
     * A rota responde `emailVerified: true` quando já estava confirmado — caso
     * de quem clicou no link antigo depois de já ter confirmado pelo novo.
     * Mostrar "enviamos outro e-mail" aí seria mentira.
     */
    state.value = response?.emailVerified ? "ok" : "reenviado";
  } catch (error) {
    failMessage.value = error.displayMessage ?? "Não foi possível enviar outro e-mail agora.";
    state.value = "falhou";
  } finally {
    resending.value = false;
  }
}
</script>

<style scoped>
.verify__body {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
</style>
