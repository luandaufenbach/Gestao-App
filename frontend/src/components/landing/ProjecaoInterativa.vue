<template>
  <div class="play">
    <!--
      O `@input` fica no parágrafo, e não nos quatro campos: `input` borbulha,
      então um listener só cobre renda, gasto, parcelado e número de parcelas.
    -->
    <p class="play__frase" @input="registrarUso">
      Eu ganho
      <span class="play__campo">
        <span class="play__prefixo">R$</span>
        <input
          v-model.number="renda"
          class="play__input"
          type="number"
          min="0"
          step="100"
          inputmode="numeric"
          aria-label="Quanto você ganha por mês, em reais"
        />
      </span>
      por mês, gasto
      <span class="play__campo">
        <span class="play__prefixo">R$</span>
        <input
          v-model.number="gasto"
          class="play__input"
          type="number"
          min="0"
          step="100"
          inputmode="numeric"
          aria-label="Quanto você gasta por mês, em reais"
        />
      </span>
      e tenho
      <span class="play__campo">
        <span class="play__prefixo">R$</span>
        <input
          v-model.number="parcelado"
          class="play__input"
          type="number"
          min="0"
          step="100"
          inputmode="numeric"
          aria-label="Quanto você tem parcelado no cartão, em reais"
        />
      </span>
      parcelado em
      <span class="play__campo play__campo--curto">
        <input
          v-model.number="parcelas"
          class="play__input play__input--curto"
          type="number"
          min="1"
          max="24"
          step="1"
          inputmode="numeric"
          aria-label="Em quantas vezes está parcelado"
        />
        <span class="play__sufixo">x</span>
      </span>
    </p>

    <!--
      `aria-live="polite"` porque o resultado muda enquanto a pessoa digita, e
      quem usa leitor de tela não vê a mudança acontecer. "Polite" espera uma
      pausa na digitação em vez de interromper a cada tecla.
    -->
    <div class="play__saida" aria-live="polite">
      <p class="play__linha">
        Você acha que sobram
        <strong class="play__aparente">{{ formatCurrency(sobraAparenteInCents) }}</strong>
        por mês.
      </p>

      <p v-if="temParcela" class="play__linha play__linha--destaque">
        <template v-if="sobraRealInCents >= 0">
          Sobram
          <strong class="play__real">{{ formatCurrency(sobraRealInCents) }}</strong
          >, porque <strong>{{ formatCurrency(parcelaInCents) }}</strong> já estão comprometidos até
          <strong>{{ mesFinal }}</strong
          >.
        </template>
        <template v-else>
          Na verdade faltam
          <strong class="play__falta">{{ formatCurrency(-sobraRealInCents) }}</strong> por mês, até
          <strong>{{ mesFinal }}</strong
          >, por causa da parcela de {{ formatCurrency(parcelaInCents) }}.
        </template>
      </p>

      <p v-else class="play__linha play__linha--destaque">
        Sem parcela nenhuma, sobra o que sobra. Preencha o parcelado para ver a diferença.
      </p>
    </div>

    <p class="play__nota">É essa diferença que o app calcula sozinho, com os seus lançamentos.</p>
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
 * É a mesma ideia da projeção (views/Projection.vue), reduzida ao mínimo que
 * cabe numa frase — sem login, sem lançamento, sem explicação.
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

const { formatCurrency } = useFormatters();

/**
 * `calculadora_usada`: uma vez por visita, na primeira tecla.
 *
 * Esta conta é a única coisa da página com que dá para interagir, e até agora
 * ela não contava nada. No funil, quem digitava o próprio salário e via a
 * diferença aparecer era idêntico a quem fechou a aba na primeira dobra.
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

/**
 * Valores iniciais: uma renda mediana brasileira e um parcelamento comum.
 *
 * Eles importam mais do que parece. Quem não mexe em nada lê o resultado
 * destes números, então eles precisam produzir uma diferença visível entre o
 * aparente e o real — com parcela pequena demais, a demonstração não demonstra.
 */
const renda = ref(4200);
const gasto = ref(2800);
const parcelado = ref(2800);
const parcelas = ref(10);

/** Campo vazio vira 0, e não NaN: `v-model.number` entrega string vazia. */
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
}

.play__frase {
  margin: 0;
  font: var(--fw-medium) clamp(20px, 3.2vw, 30px) / 1.75 var(--font-display);
  letter-spacing: var(--ls-title);
  color: var(--text-primary);
}

/* O campo é inline para a frase continuar sendo uma frase, e não um formulário. */
.play__campo {
  display: inline-flex;
  align-items: baseline;
  gap: 2px;
  padding: 2px var(--space-3);
  border: 1px solid var(--cobalt-200);
  border-radius: var(--radius-pill);
  background: var(--cobalt-50);
  color: var(--brand-primary);
  transition: border-color var(--dur-fast) var(--ease-out);
}

.play__campo:focus-within {
  border-color: var(--border-focus);
  box-shadow: var(--ring-focus);
}

.play__prefixo,
.play__sufixo {
  font-size: 0.7em;
  font-weight: var(--fw-medium);
  opacity: 0.75;
}

.play__input {
  width: 4.2ch;
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: center;
  /* Campo numérico com largura de 4 caracteres não comporta a setinha. */
  appearance: textfield;
  -moz-appearance: textfield;
}

.play__input::-webkit-outer-spin-button,
.play__input::-webkit-inner-spin-button {
  margin: 0;
  appearance: none;
}

.play__input:focus {
  outline: none;
}

.play__campo--curto {
  padding-right: var(--space-2);
}

.play__input--curto {
  width: 2.2ch;
}

.play__saida {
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

  /*
	 * Os 44px da regra do celular. Sem isto o campo fica em 40px, que é a
	 * caixa da fonte — e estes são os elementos MAIS tocados da página:
	 * a conta do herói só acontece se o dedo acertar o número.
	 *
	 * O padding vai nos dois lados para a linha de base não escorregar: o
	 * pill alinha prefixo e sufixo por `baseline`, e crescer só para baixo
	 * desalinharia o "R$" do número.
	 */
  .play__input {
    min-height: var(--hit-min);
    padding-block: 2px;
  }

  .play__saida {
    padding: var(--space-4);
  }
}
</style>
