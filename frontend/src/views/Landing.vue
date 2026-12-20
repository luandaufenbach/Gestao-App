<template>
  <div class="lp">
    <TopoLanding />

    <main>
      <!-- ── Herói ───────────────────────────────────────────────── -->
      <section class="lp__secao lp__heroi" data-secao="heroi">
        <div class="lp__container lp__heroiCorpo">
          <div class="lp__heroiTexto">
            <h1 class="lp__h1">
              Comprou em janeiro.
              <em>Cai na fatura de fevereiro.</em>
            </h1>

            <p class="lp__chamada">
              O Gestão App põe cada compra na fatura em que ela vai ser cobrada, com as parcelas e
              as contas que se repetem já somadas. Você vê o tamanho da fatura enquanto ela ainda
              está sendo montada. <strong>Sem conectar ao seu banco.</strong>
            </p>

            <!--
              O botão vem antes da projeção: com ela na frente ele nascia no pixel
              838 num 375×812, cuja dobra é 812 — nascia fora da tela. Mexeu na
              ordem? Meça: o botão tem que caber inteiro acima de 812px.
            -->
            <div class="lp__acoes">
              <BotaoCriarConta posicao="hero" />
              <BotaoEntrar posicao="hero" texto="Já tenho conta" />
            </div>

            <p class="lp__risco">{{ RISCO }}</p>
          </div>

          <FaturaExemplo />
        </div>
      </section>

      <!-- ── O detalhe da fatura ─────────────────────────────────── -->
      <section class="lp__secao lp__secao--clara" data-secao="fatura">
        <div class="lp__container lp__duas">
          <div>
            <h2 class="lp__h2 lp__h2--esquerda">
              É por isso que a planilha nunca bate.
              <em>Esta aqui bate.</em>
            </h2>

            <p class="lp__texto">
              Se o seu cartão fecha dia 1º e vence dia 5, nada do que você comprar em janeiro é
              cobrado em janeiro. O app sabe disso: a compra entra na fatura que você vai
              <strong>pagar</strong>, não na do mês em que ela aconteceu.
            </p>

            <p class="lp__texto">
              Parece detalhe. É o motivo de a conta nunca bater quando se controla cartão na
              planilha — e de a fatura do app fechar com a do banco, centavo a centavo.
            </p>
          </div>

          <!--
            O mesmo lançamento visto duas vezes: como a pessoa lembra dele e
            como o app o arquiva. É o jeito mais curto de mostrar a regra sem
            explicar a regra.
          -->
          <div class="lp__recibo">
            <p class="lp__reciboLinha">
              <span>Compra</span>
              <strong>15 de janeiro</strong>
            </p>
            <p class="lp__reciboLinha">
              <span>Fecha</span>
              <strong>1º de fevereiro</strong>
            </p>
            <p class="lp__reciboLinha">
              <span>Vence</span>
              <strong>5 de fevereiro</strong>
            </p>
            <p class="lp__reciboDestaque">
              <GaIcon name="arrow-right" :size="16" />
              Fatura de <strong>fevereiro</strong>
            </p>
          </div>
        </div>
      </section>

      <!-- ── Confiança: o que ele NÃO faz ────────────────────────── -->
      <section class="lp__secao" data-secao="privacidade">
        <div class="lp__container lp__estreito">
          <h2 class="lp__h2">
            Ele não pede a senha do seu banco.
            <em>E nunca vai pedir.</em>
          </h2>

          <p class="lp__texto">
            Não há Open Finance, leitura de extrato nem token de banco. Você digita o que entra e o
            que sai. Dá mais trabalho no começo, e é justamente por isso que
            <strong>não existe aqui nada que dê acesso ao seu dinheiro</strong> — nem para nós, nem
            para quem invadisse a sua conta.
          </p>

          <ul class="lp__nao">
            <li v-for="item in NAO_FAZ" :key="item">
              <GaIcon name="x" :size="16" />
              {{ item }}
            </li>
          </ul>
        </div>
      </section>

      <!-- ── Capacidades ─────────────────────────────────────────── -->
      <section class="lp__secao lp__secao--clara" data-secao="quatro-coisas">
        <div class="lp__container">
          <h2 class="lp__h2">
            Quatro coisas, bem feitas.
            <em>Nenhuma a mais.</em>
          </h2>

          <ul class="lp__cards">
            <li v-for="item in CAPACIDADES" :key="item.titulo" class="lp__card">
              <span class="lp__cardIcone" aria-hidden="true">
                <GaIcon :name="item.icone" :size="20" />
              </span>
              <h3 class="lp__cardTitulo">
                {{ item.titulo }}
                <!--
                  O selo nao é enfeite: sem ele esta lista promete de graça um
                  recurso que é pago, e a pessoa só descobre depois de cadastrar.
                -->
                <span v-if="item.pago" class="lp__selo">Pro</span>
              </h3>
              <p class="lp__cardTexto">{{ item.texto }}</p>
            </li>
          </ul>

          <!--
            O painel veio da seção "Tudo num lugar só", que saiu em 20/12: o
            argumento dela — trocar a planilha — é o que todo concorrente diz, e
            gastava uma tela inteira antes de a página ter dito o que o produto
            faz de diferente. O painel em si é a melhor imagem do produto que
            existe, então ficou: aqui ele mostra as quatro capacidades juntas em
            vez de ilustrar uma frase genérica.
          -->
          <PainelDemo />
        </div>
      </section>

      <!-- ── Preço ───────────────────────────────────────────────── -->
      <section id="precos" class="lp__secao lp__secao--marca" data-secao="preco">
        <div class="lp__container">
          <h2 class="lp__h2 lp__h2--inverso">
            O essencial é grátis.
            <em>O que olha para frente é pago.</em>
          </h2>

          <p class="lp__texto lp__texto--inverso lp__texto--centro">
            Anotar, organizar e fechar o mês não custa nada, e não tem teto de lançamentos. O
            <strong>Pro</strong> abre o que projeta o futuro e compara o passado.
          </p>

          <div class="lp__planos">
            <article class="lp__plano">
              <p class="lp__planoNome">Grátis</p>
              <!--
                "R$ 0" escrito, e não formatCurrency(0): isto é um rótulo, não uma
                quantia calculada, e o formatador devolveria "R$ 0,00" — que parece
                preço quebrado ao lado de R$ 24,90. É o mesmo texto que o cartão do
                gratuito já usa na tela /plans.
              -->
              <p class="lp__planoPreco">R$ 0</p>
              <p class="lp__planoNota">para sempre, sem cartão de crédito</p>

              <ul class="lp__planoLista">
                <li v-for="item in PLANO_GRATIS" :key="item">
                  <GaIcon name="check" :size="16" />
                  {{ item }}
                </li>
              </ul>
            </article>

            <article class="lp__plano lp__plano--pro">
              <p class="lp__planoNome">Pro</p>
              <p class="lp__planoPreco">
                {{ formatCurrency(PRO_MENSAL_IN_CENTS) }}<small>/mês</small>
              </p>
              <p class="lp__planoNota">
                ou {{ formatCurrency(PRO_ANUAL_IN_CENTS) }} por ano — sai a
                {{ formatCurrency(proAnualPorMesInCents) }} por mês, {{ descontoAnual }}% menos
              </p>

              <ul class="lp__planoLista">
                <li v-for="item in PLANO_PRO" :key="item">
                  <GaIcon name="check" :size="16" />
                  {{ item }}
                </li>
              </ul>
            </article>
          </div>

          <p class="lp__texto lp__texto--inverso lp__texto--centro">
            <strong>Nada é cobrado sem você contratar.</strong> Você cria a conta, usa o grátis pelo
            tempo que quiser e só assina se a projeção fizer falta. Baixar os seus dados e apagar a
            conta <strong>nunca</strong> ficam atrás do pagamento — isso é direito seu pela LGPD, e
            está nos <RouterLink to="/terms" class="lp__linkInverso">termos de uso</RouterLink>, que
            valem como contrato.
          </p>

          <div class="lp__acoes lp__acoes--centro">
            <!--
              `secondary` (branco sólido), e não `glass`: a skill reserva o
              vidro para cima da IMAGEM de marca, e aqui o fundo é cobalt
              chapado. Branco a 16% sobre azul também seria pouco contraste
              para o botão mais importante da página.
            -->
            <BotaoCriarConta posicao="preco" variante="secondary" />
          </div>

          <p class="lp__risco lp__risco--inverso">{{ RISCO }}</p>
        </div>
      </section>

      <!-- ── Dúvidas ─────────────────────────────────────────────── -->
      <section class="lp__secao lp__secao--clara" data-secao="duvidas">
        <div class="lp__container lp__estreito">
          <h2 class="lp__h2">
            O que costumam perguntar
            <em>antes de criar a conta.</em>
          </h2>

          <!--
            `<details>` nativo: abre e fecha sem uma linha de JavaScript, já vem
            com o papel e o estado certos para leitor de tela, e funciona mesmo
            se o bundle falhar em carregar.
          -->
          <ul class="lp__faq">
            <li v-for="duvida in DUVIDAS" :key="duvida.pergunta">
              <details class="lp__duvida">
                <summary class="lp__pergunta">
                  {{ duvida.pergunta }}
                  <GaIcon name="chevron-down" :size="18" />
                </summary>
                <p class="lp__resposta">{{ duvida.resposta }}</p>
              </details>
            </li>
          </ul>
        </div>
      </section>

      <!-- ── Fechamento ──────────────────────────────────────────── -->
      <section class="lp__secao lp__fechamento" data-secao="fechamento">
        <div class="lp__container lp__estreito">
          <h2 class="lp__h2">
            Você leu até aqui.
            <em>Experimenta.</em>
          </h2>

          <p class="lp__texto lp__texto--centro">
            Criar a conta leva menos tempo do que montar a primeira aba de uma planilha. E se não
            servir para você, apagar tudo são dois cliques.
          </p>

          <div class="lp__acoes lp__acoes--centro">
            <BotaoCriarConta posicao="final" />
          </div>

          <p class="lp__risco">{{ RISCO }}</p>
        </div>
      </section>
    </main>

    <RodapeLanding />
  </div>
</template>

<script setup>
/**
 * Página pública de entrada (`/`).
 *
 * ── Por que ela existe ────────────────────────────────────────────────────
 *
 * Até aqui, `/` redirecionava para `/dashboard`, e o guard mandava quem não
 * tinha sessão para `/login`. Ou seja: todo visitante novo — inclusive o que
 * viesse de um anúncio pago — era recebido por um formulário pedindo a senha de
 * uma conta que ele não tinha. Não havia nenhuma tela que explicasse o que o
 * produto faz antes de exigir cadastro.
 *
 * ── A regra que faz isto funcionar ────────────────────────────────────────
 *
 * A rota é `public` SEM `allowAuthenticated`. Isso é deliberado: o guard já
 * desvia quem tem sessão para `/dashboard`, então quem usa o app nunca mais vê
 * esta página, e ninguém precisa de código extra para isso.
 *
 * ── Honestidade, que aqui é requisito e não estilo ────────────────────────
 *
 * Nada nesta página afirma número de usuários, depoimento ou prêmio. O painel
 * de demonstração diz, na própria legenda, que são dados de exemplo. Tudo o que
 * se promete sobre preço e exclusão de dados é o que os termos de uso já
 * garantem — se um mudar, o outro tem que mudar junto.
 */
import { onMounted, onUnmounted } from "vue";
import GaIcon from "@/design-system/components/GaIcon.vue";
import { observarSecoes } from "@/services/analytics";
import { useFormatters } from "@/services/useFormatters";
import BotaoCriarConta from "../components/landing/BotaoCriarConta.vue";
import BotaoEntrar from "../components/landing/BotaoEntrar.vue";
import PainelDemo from "../components/landing/PainelDemo.vue";
import FaturaExemplo from "../components/landing/FaturaExemplo.vue";
import RodapeLanding from "../components/landing/RodapeLanding.vue";
import TopoLanding from "../components/landing/TopoLanding.vue";
import {
  CAPACIDADES,
  DUVIDAS,
  NAO_FAZ,
  PLANO_GRATIS,
  PLANO_PRO,
  PRO_ANUAL_IN_CENTS,
  PRO_MENSAL_IN_CENTS,
  RISCO,
  descontoAnual,
  proAnualPorMesInCents,
} from "../components/landing/conteudo";

const { formatCurrency } = useFormatters();

/**
 * `secao_vista`: até onde a pessoa leu, seção a seção.
 *
 * Entre o `$pageview` e o `cadastro_concluido` não existia evento nenhum. A
 * primeira campanha paga trouxe 27 pessoas e zero cadastros, e não havia como
 * separar "ninguém se interessou" de "ninguém chegou a ver a oferta" — que
 * pedem conserto em lugares opostos da página.
 *
 * Um marco único na metade do documento dizia só "leu ou não leu". A seção
 * mais funda vista sai de um `max()` sobre este evento, e aí a pergunta vira
 * ONDE parou — que é o que aponta qual pedaço reescrever.
 */
let pararDeObservar;

onMounted(() => {
  pararDeObservar = observarSecoes(".lp__secao");
});

onUnmounted(() => pararDeObservar?.());
</script>

<style scoped src="./Landing.css"></style>
