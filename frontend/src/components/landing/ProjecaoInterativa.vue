<template>
  <div class="play">
    <!--
      O `@input` fica no parágrafo, e não nos quatro campos: `input` borbulha,
      então um listener só cobre renda, gasto, parcelado e número de parcelas.
    -->
    <p class="play__frase" @input="registrarUso">
      Eu ganho
      <CampoNumero v-model="renda" prefixo="R$" exemplo="4200" rotulo="Quanto você ganha por mês" />
      por mês, gasto
      <CampoNumero v-model="gasto" prefixo="R$" exemplo="2800" rotulo="Quanto você gasta por mês" />
      e tenho
      <CampoNumero
        v-model="parcelado"
        prefixo="R$"
        exemplo="2800"
        rotulo="Quanto você tem parcelado no cartão"
      />
      parcelado em
      <CampoNumero
        v-model="parcelas"
        sufixo="x"
        exemplo="10"
        rotulo="Em quantas vezes está parcelado"
        curto
        :min="1"
        :max="24"
        :step="1"
      />
    </p>

    <!--
      `aria-live="polite"` porque o resultado muda enquanto a pessoa digita, e
      quem usa leitor de tela não vê a mudança acontecer. "Polite" espera uma
      pausa na digitação em vez de interromper a cada tecla.
    -->
    <div class="play__saida" aria-live="polite">
      <template v-if="respondeu">
        <p class="play__linha">
          Você acha que sobram
          <strong class="play__aparente">{{ formatCurrency(sobraAparenteInCents) }}</strong>
          por mês.
        </p>

        <p v-if="temParcela" class="play__linha play__linha--destaque">
          <template v-if="sobraRealInCents >= 0">
            Sobram
            <strong class="play__real">{{ formatCurrency(sobraRealInCents) }}</strong
            >, porque <strong>{{ formatCurrency(parcelaInCents) }}</strong> já estão comprometidos
            até <strong>{{ mesFinal }}</strong
            >.
          </template>
          <template v-else>
            Na verdade faltam
            <strong class="play__falta">{{ formatCurrency(-sobraRealInCents) }}</strong> por mês,
            até <strong>{{ mesFinal }}</strong
            >, por causa da parcela de {{ formatCurrency(parcelaInCents) }}.
          </template>
        </p>

        <p v-else class="play__linha play__linha--destaque">
          Falta o parcelado — é dele que vem a diferença.
        </p>
      </template>

      <p v-else class="play__linha play__linha--convite">
        Põe os seus números na frase. A conta aparece aqui.
      </p>
    </div>

    <p class="play__nota">É essa diferença que o app calcula sozinho, com os seus lançamentos.</p>

    <!--
      O botão só existe depois da conta, e é o único da página que aparece
      depois de a pessoa ter feito alguma coisa. Os outros quatro pedem
      cadastro a quem ainda não recebeu nada; este pede a quem acabou de ver o
      próprio número. É a diferença que o `posicao="projecao"` vai medir.
    -->
    <BotaoCriarConta v-if="respondeu" posicao="projecao" texto="Quero isso com os meus gastos" />
  </div>
</template>

<script setup>
/**
 * A conta que a landing page faz antes de pedir qualquer cadastro.
 *
 * ── Por que ela existe ────────────────────────────────────────────────────
 *
 * Um print prova que o app é bonito; esta conta prova que ele serve. A pessoa
 * põe os números dela e vê, em dois segundos, a única coisa que o produto faz
 * melhor que uma planilha: separar o que sobra do que PARECE sobrar, porque a
 * parcela do mês que vem não aparece no extrato de hoje.
 *
 * ── Por que os campos nascem VAZIOS ───────────────────────────────────────
 *
 * Nasciam preenchidos com uma renda mediana e uma parcela comum, e o painel
 * já mostrava o resultado. Parecia melhor: quem não mexesse em nada leria uma
 * demonstração pronta. Na prática o bloco virou ilustração — em 70 visitas
 * pagas de 16 e 17/12/2026, com a página inteira instrumentada, o
 * `calculadora_usada` ficou em ZERO. Ninguém digitou um dígito.
 *
 * Campo preenchido não pede nada, e resposta dada antes da pergunta não
 * desperta curiosidade nenhuma: os números eram de um estranho e a conta já
 * estava feita. Vazio, a frase vira pergunta, e a resposta só aparece quando
 * a pessoa paga três números por ela.
 *
 * O custo é real e foi aceito de propósito: quem não mexer não vê conta
 * nenhuma. Trocamos uma demonstração que ninguém olhava por uma pergunta que
 * exige resposta.
 *
 * ── Centavos, mesmo aqui ──────────────────────────────────────────────────
 *
 * Os campos são em reais porque é o que a pessoa digita, mas toda conta passa
 * para centavos antes de somar. A regra do projeto não abre exceção para
 * marketing: `0.1 + 0.2` continua dando 0.30000000000000004 numa landing page,
 * e um número errado aqui é pior do que no app — é a primeira impressão.
 */
import { computed, ref } from "vue";
import { trackEvent } from "@/services/analytics";
import { useFormatters } from "@/services/useFormatters";
import BotaoCriarConta from "./BotaoCriarConta.vue";
import CampoNumero from "./CampoNumero.vue";

const { formatCurrency } = useFormatters();

/**
 * `calculadora_usada`: uma vez por visita, na primeira tecla.
 *
 * ── Sem propriedade nenhuma, e isso é requisito ──────────────────────────
 *
 * Os campos são renda, gasto e dívida parcelada de uma pessoa real. A regra do
 * analytics já diz que evento não carrega valor nem descrição; aqui ela pesa
 * mais do que no resto do app, porque quem digita isto nem conta tem — não
 * aceitou termo nenhum e não há nada prometido de volta. A pergunta que
 * interessa é binária: mexeu ou não mexeu.
 */
let usoRegistrado = false;

function registrarUso() {
  if (usoRegistrado) return;
  usoRegistrado = true;
  trackEvent("calculadora_usada");
}

const renda = ref(null);
const gasto = ref(null);
const parcelado = ref(null);
const parcelas = ref(null);

/**
 * A conta só aparece com renda E gasto respondidos: com um só, "quanto sobra"
 * não tem resposta, e mostrar metade da conta ensinaria que o painel responde
 * antes da hora — que é o hábito que esta versão está desfazendo.
 *
 * O parcelado fica de fora de propósito. Ele é o terceiro passo, e deixar a
 * conta aparecer sem ele é o que cria o gancho: o painel mostra o número
 * aparente e diz que falta o parcelado para ver a diferença.
 */
const respondeu = computed(() => renda.value !== null && gasto.value !== null);

/** Campo vazio vira 0 na soma, e não NaN. */
const emCentavos = (valor) => Math.round((Number(valor) || 0) * 100);

const sobraAparenteInCents = computed(() => emCentavos(renda.value) - emCentavos(gasto.value));

const quantidadeParcelas = computed(() => {
  const n = Math.trunc(Number(parcelas.value) || 0);
  return Math.min(Math.max(n, 1), 24);
});

const temParcela = computed(() => emCentavos(parcelado.value) > 0);

/**
 * Arredonda para o centavo — é assim que o app rateia parcela de verdade
 * (ver o cálculo em transactionController). Dividir sem arredondar deixaria
 * fração de centavo passeando pela soma.
 */
const parcelaInCents = computed(() =>
  temParcela.value ? Math.round(emCentavos(parcelado.value) / quantidadeParcelas.value) : 0
);

const sobraRealInCents = computed(() => sobraAparenteInCents.value - parcelaInCents.value);

/**
 * Último mês em que a parcela ainda pesa.
 *
 * Em UTC e pelo dia 1º, como todo cálculo de mês do projeto: montar a data no
 * fuso local jogaria o dia 1º para o mês anterior em todo o Brasil, e o texto
 * mostraria um mês a menos.
 */
const mesFinal = computed(() => {
  const hoje = new Date();
  const alvo = new Date(
    Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth() + quantidadeParcelas.value - 1, 1)
  );

  return alvo.toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
});
</script>

<style scoped>
.play {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  align-items: flex-start;
}

.play__frase {
  margin: 0;
  font: var(--fw-medium) clamp(20px, 3.2vw, 30px) / 1.75 var(--font-display);
  letter-spacing: var(--ls-title);
  color: var(--text-primary);
}

.play__saida {
  align-self: stretch;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-5) var(--space-6);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-panel);
  background: var(--surface-card);
  box-shadow: var(--shadow-sm);
}

.play__linha {
  margin: 0;
  font: var(--type-body-lg);
  color: var(--text-secondary);
}

.play__linha--destaque {
  font-size: var(--fs-subtitle);
  color: var(--text-primary);
}

/* O convite ocupa o lugar da conta, então herda o peso dela: a caixa não pode
   parecer um aviso apagado, ela é a chamada para a ação. */
.play__linha--convite {
  font-size: var(--fs-subtitle);
  color: var(--text-primary);
}

/* Riscado: o número que a pessoa achava que tinha. */
.play__aparente {
  color: var(--text-tertiary);
  text-decoration: line-through;
  text-decoration-thickness: 1px;
}

.play__real {
  color: var(--brand-primary);
}

.play__falta {
  color: var(--feedback-danger);
}

.play__nota {
  margin: 0;
  font: var(--type-small);
  color: var(--text-tertiary);
}

@media (max-width: 640px) {
  .play__frase {
    line-height: 2;
  }

  .play__saida {
    padding: var(--space-4);
  }
}
</style>
