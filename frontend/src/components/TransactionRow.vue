<template>
  <!--
    Quatro filhos diretos, não dois blocos aninhados: são as células de um
    grid, e é o grid que decide onde cada uma cai em cada largura. No celular
    a legenda precisa ocupar a faixa inteira, até debaixo do valor, e célula
    presa dentro de um wrapper não alcança a coluna do vizinho.
  -->
  <li class="trow">
    <span
      class="trow__tile"
      :class="`trow__tile--${style.tone}`"
      :title="formatType(transaction.type)"
    >
      <GaIcon :name="style.icon" :size="16" :class="style.spin ? 'trow__flip' : undefined" />
    </span>

    <p class="trow__desc">{{ transaction.description }}</p>

    <!--
      A legenda é um flex de duas partes porque as duas têm prioridades
      diferentes quando falta espaço: a primeira encurta, a segunda não.
    -->
    <p class="trow__meta">
      <span class="trow__metaText"
        >{{ formatDate(transaction.date) }} · {{ formatSource(transaction)
        }}<template v-if="showType"> · {{ formatType(transaction.type) }}</template></span
      >
      <!--
        Em qual fatura a compra caiu. É a única forma de alguém perceber
        um lançamento na fatura errada antes da cobrança chegar — e de
        entender que novembro cair em dezembro é a regra, não um defeito.

        Elemento próprio, e não mais texto no meio da frase, porque era o
        ÚLTIMO pedaço da legenda: quando ela não cabia, a reticência comia
        exatamente este rótulo e nada mais. Agora quem encurta é a parte da
        esquerda — ver `flex-shrink: 0` no CSS.
      -->
      <span v-if="faturaCurta" class="trow__invoice">· fatura {{ faturaCurta }}</span>
      <span v-if="transaction.installment?.total > 1" class="trow__installment">
        {{ transaction.installment.current }}/{{ transaction.installment.total }}
      </span>
    </p>

    <div class="trow__end">
      <span
        class="trow__amount"
        :class="isInflow(transaction.type) ? 'trow__amount--in' : 'trow__amount--out'"
      >
        {{ amountSign(transaction.type) }} {{ formatCurrency(transaction.valueInCents) }}
      </span>

      <!--
        Botões "fantasma": o ícone continua discreto, mas a área de clique
        deixa de ser os 16px do próprio desenho — que no celular exigia mira.
        O fundo no hover mostra qual dos dois vai ser acionado.
      -->
      <div class="trow__actions">
        <button
          type="button"
          aria-label="Editar transação"
          title="Editar"
          class="trow__action"
          @click="emit('edit', transaction)"
        >
          <GaIcon name="pencil" :size="16" />
        </button>
        <button
          type="button"
          aria-label="Excluir transação"
          title="Excluir"
          class="trow__action trow__action--danger"
          @click="emit('delete', transaction)"
        >
          <GaIcon name="trash-2" :size="16" />
        </button>
      </div>
    </div>
  </li>
</template>

<script setup>
/**
 * Uma linha de transação, do jeito que o dashboard desenha.
 *
 * MOTIVO: a marcação da linha existia duas vezes — no card do dashboard e na
 * página de Transações — e as duas cópias já tinham divergido de escala. A
 * página usava text-xl na descrição e text-3xl no valor, contra text-sm em
 * ambos no dashboard, o que fazia as duas telas parecerem de aplicativos
 * diferentes. Com um componente só, elas não têm como divergir de novo.
 *
 * ── MIGRAÇÃO (ROADMAP 1.4) ────────────────────────────────────────────────
 *
 * Esta linha é compartilhada: o dashboard a usa via TransactionsList e a tela
 * de Transações a usa direto. A tela de Transações NÃO foi migrada nesta
 * etapa, então ela passa a mostrar linhas no desenho novo dentro do chrome
 * antigo. Isso é consequência conhecida e está no relatório da etapa; a
 * alternativa — duplicar a linha para preservar a tela antiga — desfaria
 * exatamente a unificação que o parágrafo acima descreve.
 *
 * A COR AQUI É INFORMAÇÃO, não paleta: verde é entrada e vermelho é saída.
 * O valor segue `isInflow` (receita e resgate entram; o resto sai), do mesmo
 * jeito que antes, e o que mudou é só de onde a cor vem:
 *
 *   antes                  depois                           o que significa
 *   text-emerald-600  ->   --feedback-success (green-600)    entra no saldo
 *   text-red-500      ->   --feedback-danger  (red-500)      sai do saldo
 *
 * `amountColor` de `useFormatters` devolvia essas duas classes do Tailwind e
 * deixou de ser usado por este componente — é o último consumidor dele. A
 * função foi mantida lá porque `services/` está fora do escopo desta etapa;
 * remover fica para a segunda metade.
 */
import { computed } from "vue";
import GaIcon from "../design-system/components/GaIcon.vue";
import { useFormatters } from "../services/useFormatters";

const props = defineProps({
  transaction: { type: Object, required: true },
  /**
   * Mostra o tipo na legenda. Ligado na página de Transações, onde a lista
   * mistura todos os tipos; desligado no dashboard, onde o ícone já basta e o
   * espaço é curto.
   */
  showType: { type: Boolean, default: false },
});

const emit = defineEmits(["edit", "delete"]);

const MESES_CURTOS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

/**
 * A fatura em forma curta: "dez/2026".
 *
 * O backend manda o rótulo por extenso ("dezembro de 2026"), que é o certo
 * para um título de fatura mas longo demais para a linha miúda, onde divide
 * espaço com data, cartão, tipo e parcela. Aqui ela é um detalhe de conferência,
 * não o assunto.
 *
 * Sai do `invoiceCycle` ("2026-12"), não de recalcular nada: a regra de qual
 * fatura é do backend e precisa continuar sendo de um lugar só.
 */
const faturaCurta = computed(() => {
  const cycle = props.transaction.invoiceCycle;
  if (!cycle || !props.transaction.invoiceLabel) return "";

  const [ano, mes] = cycle.split("-");

  return `${MESES_CURTOS[Number(mes) - 1]}/${ano}`;
});

const { formatCurrency, formatDate, formatSource, formatType, amountSign, isInflow } =
  useFormatters();

/**
 * Um ícone por tipo, todos do mesmo conjunto — agora Lucide, traço 1,75, o
 * conjunto do design system.
 *
 * Antes eram emojis (💳 🏦 🧾) misturados com setas de texto (↑ ↓ ↩). Emoji
 * muda de desenho em cada sistema operacional e não segue a cor definida no
 * CSS; misturado com caracteres de texto, dava à lista cara de protótipo.
 * Depois virou Heroicons 20 sólido, e agora Lucide de contorno.
 *
 * A tradução de Heroicons para Lucide não é um-para-um, porque o conjunto de
 * 74 ícones da skill é fechado:
 *
 *   income           ArrowUpIcon              -> arrow-up
 *   debit            ArrowDownIcon            -> arrow-up girado 180°
 *   credit           CreditCardIcon           -> credit-card
 *   savings          ArchiveBoxArrowDownIcon  -> download
 *   withdrawal       ArrowUturnLeftIcon       -> upload
 *   invoice_payment  DocumentCheckIcon        -> circle-check
 *
 * Não existe `arrow-down` no conjunto da skill. Em vez de desenhar um ícone
 * novo — que é justamente o que o design system existe para evitar — a seta de
 * saída é a `arrow-up` girada meia volta em CSS: mesmo traço, mesma ponta,
 * mesmo peso. `download`/`upload` formam o par de entrada e saída da reserva,
 * que antes eram dois ícones sem relação visual entre si.
 */
const TYPE_STYLES = {
  income: { icon: "arrow-up", tone: "in" },
  debit: { icon: "arrow-up", tone: "out", spin: true },
  credit: { icon: "credit-card", tone: "card" },
  savings: { icon: "download", tone: "saved" },
  // O caminho de volta da reserva para a conta.
  withdrawal: { icon: "upload", tone: "withdrawn" },
  invoice_payment: { icon: "circle-check", tone: "card" },
};

const style = computed(
  () => TYPE_STYLES[props.transaction.type] ?? { icon: "circle", tone: "neutral" }
);
</script>

<style scoped src="./TransactionRow.css"></style>
