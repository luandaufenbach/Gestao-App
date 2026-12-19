<template>
  <section class="anl">
    <div class="anl__head">
      <h2 class="anl__title">Medição de uso</h2>
      <p class="anl__sub">
        <template v-if="dados?.configurado && !dados?.erro">
          Últimos {{ dados.periodoEmDias }} dias, comparados com os
          {{ dados.periodoEmDias }} anteriores.
          <span v-if="dados.doCache" class="anl__cache">Leitura em cache.</span>
        </template>
        <template v-else>O que o PostHog mede, aqui dentro e em português.</template>
      </p>
    </div>

    <p v-if="carregando" class="anl__aviso">Lendo o PostHog…</p>

    <!--
      Os três estados que não são "deu certo" têm tratamento próprio, e nenhum
      deles derruba o resto do painel: medição é informativa, a operação não.
    -->
    <GaNote v-else-if="!dados?.configurado" tone="info" icon="info" title="Medição não configurada">
      Falta a chave de leitura do PostHog no servidor. Crie uma chave pessoal com o escopo
      <code>query:read</code> e preencha <code>POSTHOG_READ_KEY</code> e
      <code>POSTHOG_PROJECT_ID</code>.
    </GaNote>

    <GaNote v-else-if="dados.erro" tone="warning" icon="triangle-alert" title="Sem medição agora">
      {{ dados.erro }}
      <span class="anl__acoes">
        <GaButton variant="secondary" size="sm" @click="carregar">Tentar de novo</GaButton>
      </span>
    </GaNote>

    <template v-else>
      <!-- ── Os quatro números ─────────────────────────────── -->
      <div class="anl__stats">
        <article v-for="n in numeros" :key="n.rotulo" class="anl__stat">
          <span class="anl__statLabel">{{ n.rotulo }}</span>
          <strong class="anl__statValue">{{ n.valor }}</strong>
          <span class="anl__statFoot" :data-tom="n.tom">{{ n.variacao }}</span>
        </article>
      </div>

      <div class="anl__grid">
        <!-- ── Até onde desceram na página ─────────────────── -->
        <section class="anl__card">
          <div class="anl__cardHead">
            <span class="anl__label">Até onde leram a página</span>
            <GaIcon name="trending-up" :size="16" />
          </div>

          <p v-if="!dados.funilDaPagina.length" class="anl__vazio">
            Ninguém chegou à página de entrada no período.
          </p>

          <ol v-else class="anl__barras">
            <li v-for="passo in funil" :key="passo.secao" class="anl__barra">
              <span class="anl__barraTopo">
                <span>{{ passo.rotulo }}</span>
                <span class="anl__barraNum">
                  {{ passo.pessoas }}
                  <small>{{ passo.porcento }}%</small>
                </span>
              </span>
              <span class="anl__trilho">
                <span class="anl__preenche" :style="{ width: passo.porcento + '%' }" />
              </span>
            </li>
          </ol>
        </section>

        <!-- ── O que fizeram ───────────────────────────────── -->
        <section class="anl__card">
          <div class="anl__cardHead">
            <span class="anl__label">O que fizeram</span>
            <GaIcon name="circle-check" :size="16" />
          </div>

          <p v-if="!marcos.length" class="anl__vazio">
            Nenhum marco disparado. Quem chegou só leu a página.
          </p>

          <dl v-else class="anl__lista">
            <div v-for="m in marcos" :key="m.evento" class="anl__linha">
              <dt>{{ m.rotulo }}</dt>
              <dd>{{ m.pessoas }}</dd>
            </div>
          </dl>
        </section>

        <!-- ── De onde vieram ──────────────────────────────── -->
        <section class="anl__card">
          <div class="anl__cardHead">
            <span class="anl__label">De onde vieram</span>
            <GaIcon name="external-link" :size="16" />
          </div>
          <dl class="anl__lista">
            <div v-for="o in origens" :key="o.origem" class="anl__linha">
              <dt>{{ o.rotulo }}</dt>
              <dd>{{ o.pessoas }}</dd>
            </div>
          </dl>
        </section>

        <!-- ── Onde estão ──────────────────────────────────── -->
        <section class="anl__card">
          <div class="anl__cardHead">
            <span class="anl__label">Onde estão</span>
            <GaIcon name="globe" :size="16" />
          </div>
          <dl class="anl__lista">
            <div v-for="r in regioes" :key="r.chave" class="anl__linha">
              <dt>{{ r.rotulo }}</dt>
              <dd>{{ r.pessoas }}</dd>
            </div>
          </dl>
          <!--
            O aviso não é decoração. Quem lê "Criciúma 7" tende a concluir que
            sete pessoas estão em Criciúma, e o dado não diz isso: ele diz que
            sete IPs resolveram para lá, o que em celular costuma apontar a
            central da operadora.
          -->
          <p class="anl__nota">Estimado pelo IP, por cidade. Não é a posição de ninguém.</p>
        </section>
      </div>
    </template>
  </section>
</template>

<script setup>
/**
 * Medição de uso no painel do dono.
 *
 * Componente à parte da `Admin.vue` por duas razões. A primeira é tamanho: a
 * tela já tem 233 linhas e o limite do projeto é 350. A segunda importa mais —
 * este bloco carrega SOZINHO, numa requisição própria. O overview lê o Mongo e
 * responde na hora; isto depende de um servidor nos Estados Unidos, e uma
 * demora dele não pode segurar a tela da operação.
 *
 * Os rótulos em português moram aqui, junto dos `ROTULO_*` que a Admin.vue já
 * tem. O servidor manda os nomes crus — `heroi`, `cta_clicado` —, e traduzir na
 * exibição mantém o backend ignorante de como a tela chama as coisas.
 */
import { ref, computed, onMounted } from "vue";
import GaButton from "@/design-system/components/GaButton.vue";
import GaIcon from "@/design-system/components/GaIcon.vue";
import GaNote from "@/design-system/components/GaNote.vue";
// Por nome, nunca `import * as api`: com o namespace, uma função que não existe
// vira `undefined` em tempo de execução e o build não acusa nada.
import { getAdminAnalytics } from "../../services/api";

const dados = ref(null);
const carregando = ref(true);

/** As seções da página de entrada, na linguagem de quem lê o painel. */
const ROTULO_SECAO = {
  heroi: "Topo da página",
  "sem-planilha": "Por que não planilha",
  privacidade: "O que não fazemos",
  "quatro-coisas": "O que o app faz",
  fatura: "A fatura",
  preco: "Preço",
  duvidas: "Dúvidas",
  fechamento: "Fechamento",
};

/** Os marcos do funil. Evento sem rótulo aparece cru, e não some da lista. */
const ROTULO_EVENTO = {
  cta_clicado: "Clicou em criar conta",
  entrar_clicado: "Clicou em “Já tenho conta”",
  calculadora_usada: "Usou a calculadora",
  cadastro_concluido: "Criou conta",
  transacao_criada: "Lançou uma transação",
  planos_abertos: "Abriu a tela de planos",
  paywall_visto: "Esbarrou num recurso pago",
  convite_pro_visto: "Viu o convite ao Pro",
  convite_pro_clicado: "Clicou no convite ao Pro",
  assinatura_iniciada: "Começou a assinar",
};

const ROTULO_ORIGEM = {
  direto: "Direto (sem campanha)",
  instagram: "Instagram",
  facebook: "Facebook",
};

/**
 * A variação contra o período anterior.
 *
 * Quando o período anterior é zero não existe porcentagem — dividir por zero
 * daria `Infinity`, que apareceria na tela como "∞%". Nesse caso o texto diz o
 * que de fato aconteceu: não havia com o que comparar.
 */
function variacao(agora, antes) {
  if (!antes) return { variacao: agora ? "sem base anterior" : "nada ainda", tom: "neutro" };

  const pct = Math.round(((agora - antes) / antes) * 100);
  if (pct === 0) return { variacao: "igual ao período anterior", tom: "neutro" };

  return {
    variacao: `${pct > 0 ? "+" : ""}${pct}% vs. ${antes}`,
    tom: pct > 0 ? "alta" : "baixa",
  };
}

const numeros = computed(() => {
  const v = dados.value?.visaoGeral;
  if (!v) return [];

  return [
    {
      rotulo: "Visitantes",
      valor: v.visitantes.agora,
      ...variacao(v.visitantes.agora, v.visitantes.antes),
    },
    { rotulo: "Sessões", valor: v.sessoes.agora, ...variacao(v.sessoes.agora, v.sessoes.antes) },
    { rotulo: "Telas vistas", valor: v.telas.agora, ...variacao(v.telas.agora, v.telas.antes) },
    { rotulo: "Sem conta", valor: v.novos.agora, ...variacao(v.novos.agora, v.novos.antes) },
  ];
});

/**
 * O funil com a barra proporcional à PRIMEIRA seção, não ao maior valor.
 *
 * A primeira é o topo da página, por onde todo mundo passa: é ela que responde
 * "de cada 100 que chegaram, quantos desceram até aqui". Normalizar pelo maior
 * daria sempre 100% na primeira barra e esconderia a queda.
 */
const funil = computed(() => {
  const passos = dados.value?.funilDaPagina ?? [];
  const base = passos[0]?.pessoas || 1;

  return passos.map((p) => ({
    ...p,
    rotulo: ROTULO_SECAO[p.secao] ?? p.secao,
    porcento: Math.round((p.pessoas / base) * 100),
  }));
});

/** `secao_vista` fica de fora: ele já é o funil do card ao lado. */
const marcos = computed(() =>
  (dados.value?.marcos ?? [])
    .filter((m) => m.evento !== "secao_vista")
    .map((m) => ({ ...m, rotulo: ROTULO_EVENTO[m.evento] ?? m.evento }))
);

const origens = computed(() =>
  (dados.value?.origens ?? []).map((o) => ({ ...o, rotulo: ROTULO_ORIGEM[o.origem] ?? o.origem }))
);

/** Cidade vazia é visita cujo IP não resolveu. Ela conta, e precisa de nome. */
const regioes = computed(() =>
  (dados.value?.regioes ?? []).map((r) => ({
    ...r,
    chave: `${r.estado}|${r.cidade}`,
    rotulo: r.cidade ? `${r.cidade}, ${r.estado}` : "Não identificado",
  }))
);

async function carregar() {
  carregando.value = true;

  try {
    dados.value = await getAdminAnalytics();
  } catch (e) {
    // O servidor já devolve `{ erro }` quando o PostHog falha; isto aqui cobre
    // o caso de a própria requisição não chegar lá.
    dados.value = { configurado: true, erro: e.displayMessage ?? "Não deu para ler a medição." };
  } finally {
    carregando.value = false;
  }
}

onMounted(carregar);
</script>

<style scoped src="./PainelAnalytics.css"></style>
