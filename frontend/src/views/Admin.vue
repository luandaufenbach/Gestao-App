<template>
  <div class="adm">
    <header class="adm__head">
      <h1 class="adm__title">Painel</h1>
      <p class="adm__subtitle">
        <template v-if="data">Lido em {{ formatDateTime(data.geradoEm) }}</template>
        <template v-else>Visão geral da operação.</template>
      </p>
    </header>

    <GaNote v-if="erro" tone="danger" icon="triangle-alert" title="Não deu para carregar">
      {{ erro }}
      <span class="adm__noteActions">
        <GaButton variant="secondary" size="sm" :disabled="carregando" @click="carregar">
          Tentar de novo
        </GaButton>
      </span>
    </GaNote>

    <p v-else-if="carregando" class="adm__loading">Carregando…</p>

    <template v-else-if="data">
      <!-- ── Os quatro números ─────────────────────────────── -->
      <!--
        Quatro e não dez: painel que mostra tudo não destaca nada. Estes são os
        que mudam a decisão da semana — quantas contas existem, quantas estão
        vivas, quantas pagam e quanto entra.
      -->
      <section class="adm__stats">
        <article class="adm__stat">
          <span class="adm__statLabel">Contas</span>
          <strong class="adm__statValue">{{ data.contas.total }}</strong>
          <span class="adm__statFoot">+{{ data.contas.novasEm30Dias }} em 30 dias</span>
        </article>

        <article class="adm__stat">
          <span class="adm__statLabel">Ativas</span>
          <strong class="adm__statValue">{{ data.contas.ativasEm30Dias }}</strong>
          <span class="adm__statFoot">lançaram em 30 dias</span>
        </article>

        <article class="adm__stat">
          <span class="adm__statLabel">Com acesso pago</span>
          <strong class="adm__statValue">{{ data.assinaturas.comAcessoPago }}</strong>
          <span class="adm__statFoot">
            <template v-if="data.assinaturas.emCortesia">
              + {{ data.assinaturas.emCortesia }} em cortesia
            </template>
            <template v-else>ninguém em cortesia</template>
          </span>
        </article>

        <article class="adm__stat adm__stat--accent">
          <span class="adm__statLabel">Receita no ano</span>
          <strong class="adm__statValue">{{ formatCurrency(receitaAnual) }}</strong>
          <!--
            A média mensal é derivada aqui, na exibição, e não no servidor:
            17900/12 não é inteiro, e dinheiro no projeto é inteiro em centavos.
            Dividir na tela é o mesmo caminho de toda conversão para reais.
          -->
          <span class="adm__statFoot">≈ {{ formatCurrency(mediaMensal) }} por mês</span>
        </article>
      </section>

      <!-- ── Quem vence logo ───────────────────────────────── -->
      <GaNote
        v-if="data.vencendoEm7Dias.length"
        tone="warning"
        icon="calendar-days"
        :title="tituloVencimento"
      >
        <ul class="adm__vencendo">
          <li v-for="pessoa in data.vencendoEm7Dias" :key="pessoa.id">
            {{ pessoa.name }} — {{ formatDate(pessoa.validUntil) }}
          </li>
        </ul>
      </GaNote>

      <!-- ── Distribuições ─────────────────────────────────── -->
      <div class="adm__grid">
        <section class="adm__card">
          <div class="adm__cardHead">
            <span class="adm__label">Por plano</span>
            <span class="adm__labelIcon"><GaIcon name="layout-grid" :size="16" /></span>
          </div>
          <dl class="adm__list">
            <div v-for="linha in porPlano" :key="linha.chave" class="adm__listRow">
              <dt>{{ linha.rotulo }}</dt>
              <dd>{{ linha.total }}</dd>
            </div>
          </dl>
        </section>

        <section class="adm__card">
          <div class="adm__cardHead">
            <span class="adm__label">Por status</span>
            <span class="adm__labelIcon"><GaIcon name="credit-card" :size="16" /></span>
          </div>
          <dl class="adm__list">
            <div v-for="linha in porStatus" :key="linha.chave" class="adm__listRow">
              <dt>{{ linha.rotulo }}</dt>
              <dd>{{ linha.total }}</dd>
            </div>
          </dl>
        </section>
      </div>

      <!-- ── Assinantes ────────────────────────────────────── -->
      <section class="adm__card">
        <div class="adm__cardHead">
          <span class="adm__label">Assinantes com acesso válido</span>
          <span class="adm__labelIcon"><GaIcon name="circle-check" :size="16" /></span>
        </div>

        <p v-if="!data.assinantes.length" class="adm__empty">
          Nenhuma assinatura em dia ainda. Assim que a primeira entrar, ela aparece aqui com o plano
          e a data de vencimento.
        </p>

        <ul v-else class="adm__pessoas">
          <li v-for="pessoa in data.assinantes" :key="pessoa.id" class="adm__pessoa">
            <span class="adm__pessoaNome">{{ pessoa.name }}</span>
            <span class="adm__pessoaEmail">{{ pessoa.email }}</span>
            <span class="adm__pessoaPlano">{{ rotuloDePlano(pessoa.plan) }}</span>
            <span class="adm__pessoaStatus" :data-status="pessoa.status">
              {{ ROTULO_STATUS[pessoa.status] ?? pessoa.status }}
            </span>
            <span class="adm__pessoaData">até {{ formatDate(pessoa.validUntil) }}</span>
          </li>
        </ul>
      </section>
    </template>

    <!--
      Fora do `v-else-if="data"`: a medição carrega sozinha, e uma falha do
      overview não pode levar junto o único bloco que não depende dele.
    -->
    <PainelAnalytics />
  </div>
</template>

<script setup>
/**
 * Painel do dono (`/admin`).
 *
 * Só abre para quem está em `ADMIN_EMAILS` no servidor. A rota do router já
 * recusa quem não é, mas quem manda é o backend: para todo o resto
 * `GET /admin/overview` responde 404, e é por isso que o guard do router é
 * conveniência, não segurança.
 *
 * Uma requisição só, sem filtro nem paginação. É de propósito: a pergunta que
 * esta tela responde é "como está a operação agora", e ela cabe inteira numa
 * leitura. Quando a base crescer, o que pagina é a LISTA de assinantes —
 * nunca os totais.
 */
import { ref, computed, onMounted } from "vue";
import GaButton from "@/design-system/components/GaButton.vue";
import GaIcon from "@/design-system/components/GaIcon.vue";
import GaNote from "@/design-system/components/GaNote.vue";
import PainelAnalytics from "../components/admin/PainelAnalytics.vue";
// Por nome, nunca `import * as api`: com o namespace, uma função que não existe
// vira `undefined` em tempo de execução e o build não acusa nada.
import { getAdminOverview } from "../services/api";
import { useFormatters } from "../services/useFormatters";

const { formatCurrency, formatDate } = useFormatters();

const data = ref(null);
const erro = ref("");
const carregando = ref(true);

/** Rótulos em português para o que o banco guarda em inglês. */
const ROTULO_STATUS = {
  none: "Sem assinatura",
  trialing: "Em teste",
  active: "Ativa",
  past_due: "Pagamento atrasado",
  canceled: "Cancelada",
};

const ROTULO_PLANO = {
  free: "Grátis",
  pro: "Pro (plano antigo)",
};

/**
 * Nome do plano pelo catálogo que o servidor mandou, e não por um mapa fixo
 * aqui: plano novo no `config/plans.js` precisa aparecer nesta tela sem exigir
 * que alguém lembre de editá-la também.
 */
function rotuloDePlano(id) {
  const doCatalogo = data.value?.catalogo?.find((plano) => plano.id === id);
  return doCatalogo?.name ?? ROTULO_PLANO[id] ?? id;
}

const receitaAnual = computed(() => data.value?.assinaturas.receitaAnualizadaInCents ?? 0);
const mediaMensal = computed(() => Math.round(receitaAnual.value / 12));

/** `{ pro_anual: 2 }` -> `[{ chave, rotulo, total }]`, do maior para o menor. */
const distribuir = (mapa, rotular) =>
  Object.entries(mapa ?? {})
    .map(([chave, total]) => ({ chave, total, rotulo: rotular(chave) }))
    .sort((a, b) => b.total - a.total);

const porPlano = computed(() => distribuir(data.value?.assinaturas.porPlano, rotuloDePlano));

const porStatus = computed(() =>
  distribuir(data.value?.assinaturas.porStatus, (chave) => ROTULO_STATUS[chave] ?? chave)
);

const tituloVencimento = computed(() => {
  const total = data.value?.vencendoEm7Dias.length ?? 0;
  return total === 1 ? "1 assinatura vence em 7 dias" : `${total} assinaturas vencem em 7 dias`;
});

/** Data e hora da leitura. O resto da tela usa `formatDate`, que é só o dia. */
const formatDateTime = (iso) => {
  const quando = new Date(iso);
  if (Number.isNaN(quando.getTime())) return String(iso);
  return quando.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
};

async function carregar() {
  carregando.value = true;
  erro.value = "";

  try {
    data.value = await getAdminOverview();
  } catch (e) {
    // `displayMessage` vem do `ApiError`: é a mensagem já pronta para a tela.
    erro.value = e.displayMessage ?? "Tente de novo em alguns instantes.";
  } finally {
    carregando.value = false;
  }
}

onMounted(carregar);
</script>

<style scoped src="./Admin.css"></style>
