<template>
  <!--
    Medida de leitura mais curta que as telas de dados: aqui tudo é texto, e
    linha de aviso com 1200px de largura não se lê. O `max-width` é desta tela,
    e não da casca — as outras quatro usam a largura inteira do conteúdo.
  -->
  <div class="acc">
    <header class="acc__head">
      <h1 class="acc__title">Minha conta</h1>
      <p class="acc__subtitle">
        <template v-if="user">{{ user.name }} · {{ user.email }}</template>
        <template v-else>Seus dados e o fim da conta.</template>
      </p>
    </header>

    <!-- ── E-mail de acesso ────────────────────────────────── -->
    <!--
      Estado permanente, nos dois sentidos. A casca já avisa de passagem quem não
      confirmou — e se esconde nesta rota, ver `AppShell` —, mas ela nunca diz nada
      a quem confirmou. E "meu caminho de recuperação está de pé?" é exatamente o
      tipo de pergunta que se vem fazer nesta tela.
    -->
    <section class="acc__card">
      <div class="acc__cardHead">
        <span class="acc__label">E-mail de acesso</span>
        <span class="acc__labelIcon">
          <GaIcon name="mail" :size="16" />
        </span>
      </div>

      <p class="acc__text">
        É por este endereço que você recupera o acesso se esquecer a senha. Não existe outro caminho
        de volta para a conta.
      </p>

      <GaNote v-if="emailResent" tone="success" icon="mail" title="Enviamos outro e-mail">
        Abra a mensagem mais recente e clique no link. Ele vale por 24 horas.
      </GaNote>

      <GaNote
        v-else-if="emailPending"
        tone="warning"
        icon="triangle-alert"
        title="E-mail não confirmado"
      >
        Confirmar não é obrigatório para usar o app, mas sem isso a recuperação de senha não tem
        para onde mandar o link.

        <span class="acc__noteActions">
          <GaButton variant="secondary" size="sm" :disabled="emailResending" @click="resendEmail">
            {{ emailResending ? "Enviando..." : "Enviar outro e-mail" }}
          </GaButton>
        </span>
      </GaNote>

      <GaNote
        v-else-if="emailVerified"
        tone="success"
        icon="circle-check"
        title="E-mail confirmado"
      >
        Confirmado em {{ formatDate(emailVerifiedAt) }}.
      </GaNote>
    </section>

    <!-- ── Exportar ────────────────────────────────────────── -->
    <section class="acc__card">
      <div class="acc__cardHead">
        <span class="acc__label">Exportar meus dados</span>
        <span class="acc__labelIcon">
          <GaIcon name="download" :size="16" />
        </span>
      </div>

      <p class="acc__text">
        Um arquivo JSON com seu cadastro, suas transações, categorias, metas e cartões — tudo o que
        esta conta guarda.
      </p>

      <div>
        <!-- Rótulo trocado e botão desabilitado: o estado de carregamento
             que o app já usava. A skill não define nenhum. -->
        <GaButton variant="primary" :disabled="exporting" @click="handleExport">
          <template #icon>
            <GaIcon name="download" />
          </template>
          {{ exporting ? "Gerando..." : "Baixar meus dados" }}
        </GaButton>
      </div>

      <!--
        Estado indeterminado, sem porcentagem: a resposta é streaming e não
        traz `Content-Length`, então qualquer barra com número seria inventada.
      -->
      <p v-if="exporting" class="acc__hint">
        O arquivo é montado na hora e pode demorar alguns segundos. Não feche esta aba.
      </p>

      <GaNote v-else-if="exportedFilename" tone="success" icon="circle-check">
        Arquivo baixado: <span class="acc__filename">{{ exportedFilename }}</span>
      </GaNote>

      <GaNote v-if="exportError" tone="danger" icon="triangle-alert">
        {{ exportError }}
      </GaNote>
    </section>

    <!-- ── Excluir ─────────────────────────────────────────── -->
    <!-- Fio vermelho: o card inteiro avisa do que se trata antes de qualquer leitura. -->
    <section class="acc__card acc__card--danger">
      <div class="acc__cardHead">
        <span class="acc__label acc__label--danger">Excluir minha conta</span>
        <span class="acc__labelIcon acc__labelIcon--danger">
          <GaIcon name="trash-2" :size="16" />
        </span>
      </div>

      <p class="acc__text">
        Apaga a conta e todo o histórico: transações, categorias, metas e cartões.
        <strong class="acc__strong">Não há como desfazer</strong> e não existe cópia de segurança
        para pedir depois.
      </p>

      <GaNote tone="warning" icon="info">
        Baixe seus dados antes, no card acima. Depois da exclusão não dá mais para exportar nada.
      </GaNote>

      <!--
        DUAS ETAPAS, e a migração não encurtou nenhuma delas. O primeiro
        clique só ABRE o formulário; a exclusão em si exige a senha atual
        digitada, e o botão fica desabilitado enquanto o campo está vazio. Um
        botão solto que apagasse tudo no primeiro toque é toque errado de dedo
        em 375px.

        Os dois botões usam a variante `danger` do sistema, que é VAZADA —
        fio vermelho sobre branco, não bloco vermelho. É o que o
        `Dialog.prompt.md` da skill prescreve para ação irreversível, e deixa
        o botão final MENOS chamativo do que o `bg-red-600` de antes, não
        mais.
      -->
      <div v-if="!confirming">
        <GaButton variant="danger" @click="startConfirming">
          <template #icon>
            <GaIcon name="trash-2" />
          </template>
          Quero excluir minha conta
        </GaButton>
      </div>

      <form v-else class="acc__confirm" @submit.prevent="submitDelete">
        <!--
          A segunda etapa se anuncia como etapa: o quadradinho vermelho com a
          lixeira é o `.ga-dialog--danger .ga-dialog__icon` da skill, trazido
          para dentro da tela. Sem ele as duas etapas ficariam parecidas, e é
          justamente a diferença entre elas que protege o usuário.
        -->
        <div class="acc__confirmHead">
          <span class="acc__confirmIcon">
            <GaIcon name="trash-2" :size="20" />
          </span>
          <p class="acc__confirmTitle">Confirme com a sua senha atual para excluir.</p>
        </div>

        <GaField v-slot="{ id }" label="Senha atual">
          <input
            :id="id"
            ref="passwordInput"
            v-model="password"
            :type="revealed ? 'text' : 'password'"
            autocomplete="current-password"
            required
          />
          <!--
            O conjunto de 74 ícones da skill não tem "olho cortado", e
            desenhar um ícone novo é o que o design system existe para
            evitar. O estado vai no `aria-pressed`, no fundo tingido do botão
            e no próprio campo, que mostra a senha em texto quando ligado.
            Mesma decisão de ResetPassword.vue, que explica por extenso.
          -->
          <button
            type="button"
            :aria-label="revealed ? 'Ocultar senha' : 'Mostrar senha'"
            :aria-pressed="revealed"
            class="acc__reveal"
            :class="{ 'acc__reveal--on': revealed }"
            @click="revealed = !revealed"
          >
            <GaIcon name="eye" :size="16" />
          </button>
        </GaField>

        <GaNote v-if="deleteError" tone="danger" icon="triangle-alert">
          {{ deleteError }}
        </GaNote>

        <!-- Em 375px os dois botões empilham; "Cancelar" vem por último, mas
             à mão — é o que `column-reverse` garante. -->
        <div class="acc__confirmActions">
          <GaButton variant="ghost" :disabled="deleting" @click="cancelConfirming">
            Cancelar
          </GaButton>
          <GaButton type="submit" variant="danger" :disabled="deleting || !password">
            {{ deleting ? "Excluindo..." : "Excluir conta definitivamente" }}
          </GaButton>
        </div>
      </form>
    </section>
  </div>
</template>

<script setup>
/**
 * Minha conta: exportação e exclusão de dados (ROADMAP 0.6, LGPD).
 *
 * Tela própria, e não um quinto destino da navegação: no celular ela é
 * alcançada pelo ícone de conta na barra de topo, e no desktop pelo rodapé da
 * sidebar. A `GaTabBar` tem quatro abas e o FAB central, e uma quinta aba
 * repetiria o aperto de largura das abas de topo que ela substituiu — isto não
 * é uma tela de uso diário, é uma tela que se visita uma vez.
 *
 * ── MIGRADA para o design system gestaoApp (ROADMAP 1.4) ─────────────────
 *
 * Nenhuma requisição, nenhum estado e nenhum evento mudou, e NENHUMA DAS DUAS
 * ETAPAS da exclusão ficou mais fácil de acionar — ver o comentário no
 * template, que lista as travas uma por uma.
 *
 * O que mudou de significado:
 *
 * - "Baixar meus dados" era `bg-lime-400` com um círculo escuro em volta do
 *   ícone. Exportar não é destrutivo, é a ação da seção: primário cobalt.
 * - Os dois botões de exclusão eram `border-red-200 text-red-600` (o primeiro)
 *   e `bg-red-600 text-white` (o segundo). Os dois passam a ser a variante
 *   `danger` do `GaButton`, vazada, que é a que a skill prescreve para ação
 *   irreversível.
 * - Os três avisos (exportado, erro, "baixe antes") viraram `GaNote`: verde de
 *   conclusão, vermelho de erro e laranja de atenção, nas mesmas famílias de
 *   antes.
 * - Os ícones saíram do Heroicons: ArrowDownTray -> `download`, CheckCircle ->
 *   `circle-check`, ExclamationTriangle -> `triangle-alert`, InformationCircle
 *   -> `info`, Trash -> `trash-2`, Eye -> `eye`.
 *
 * ── Esqueleto de navegação ───────────────────────────────────────────────
 *
 * A casca (`div > Navbar + main`) saiu daqui: a navegação e o `<main>` são do
 * `AppShell`. Esta tela é a única da casca que NÃO registra ação de criar —
 * exportar e excluir dados não tem "novo" nenhum, e o FAB da barra inferior
 * cai no modal de "Nova transação" da própria casca. Ver
 * `stores/pageAction.js`.
 *
 * O `max-width` de leitura ficou, porque é desta tela e não da casca.
 */
import { ref, nextTick } from "vue";
import { useRouter } from "vue-router";
import GaButton from "@/design-system/components/GaButton.vue";
import GaField from "@/design-system/components/GaField.vue";
import GaIcon from "@/design-system/components/GaIcon.vue";
import GaNote from "@/design-system/components/GaNote.vue";
import { useAuth } from "../stores/auth";
import { useAccount } from "../services/useAccount";
import { useEmailVerification } from "../services/useEmailVerification";
import { useFormatters } from "../services/useFormatters";

const router = useRouter();
const { user, logout } = useAuth();

const {
  exporting,
  exportError,
  exportedFilename,
  downloadExport,
  deleting,
  deleteError,
  removeAccount,
} = useAccount();

const { formatDate } = useFormatters();

const {
  pending: emailPending,
  verified: emailVerified,
  verifiedAt: emailVerifiedAt,
  resending: emailResending,
  resent: emailResent,
  resend: resendEmail,
} = useEmailVerification();

const confirming = ref(false);
const password = ref("");
const revealed = ref(false);
// Mesmo padrão do ConfirmDialog.vue: ref(null) com o nome igual ao do template.
const passwordInput = ref(null);

const handleExport = () => downloadExport();

async function startConfirming() {
  confirming.value = true;
  // O formulário só existe depois do v-if; o foco precisa do tick.
  await nextTick();
  passwordInput.value?.focus();
}

function cancelConfirming() {
  confirming.value = false;
  password.value = "";
  revealed.value = false;
  deleteError.value = "";
}

async function submitDelete() {
  const removed = await removeAccount(password.value);

  // Senha errada volta aqui: a conta está intacta e o usuário fica na tela com
  // a mensagem do servidor. Nada de sessão derrubada (ver logoutOn401 em api.js).
  if (!removed) {
    password.value = "";
    return;
  }

  /**
   * O token já morreu no servidor. Sem descartar a sessão local, ele ficaria no
   * localStorage e a próxima tela quebraria com 401 — inclusive o guard de
   * rota, que revalida o token guardado ao abrir a aplicação.
   */
  logout();
  router.replace({ path: "/login", query: { deleted: "1" } });
}
</script>

<style scoped src="./Account.css"></style>
