<template>
  <div class="lp">
    <!-- ── Topo ──────────────────────────────────────────────────── -->
    <header class="lp__topo">
      <div class="lp__container lp__topoLinha">
        <p class="lp__marca">Gestão App</p>

        <nav class="lp__topoAcoes" aria-label="Acesso">
          <!--
            Âncora da própria página, e não RouterLink: o destino é uma seção
            desta mesma rota. Some abaixo de 640px, onde os quatro itens não
            cabem na barra — e onde a página é lida rolando de cima a baixo,
            passando pela seção de preço de qualquer jeito.
          -->
          <a href="#precos" class="lp__topoLink">Preços</a>
          <RouterLink to="/login" class="ga-btn ga-btn--ghost ga-btn--sm">Entrar</RouterLink>
          <RouterLink :to="CRIAR_CONTA" class="ga-btn ga-btn--primary ga-btn--sm">
            Criar conta grátis
          </RouterLink>
        </nav>
      </div>
    </header>

    <main>
      <!-- ── Herói ───────────────────────────────────────────────── -->
      <section class="lp__secao lp__heroi">
        <div class="lp__container lp__heroiCorpo">
          <h1 class="lp__h1">
            Você sabe quanto ganha.
            <em>Sabe quanto ainda vai sair?</em>
          </h1>

          <p class="lp__chamada">
            O Gestão App soma o que você lança e mostra o que já está comprometido nos próximos
            meses — fatura do cartão, parcelas e as contas que se repetem.
            <strong>Sem conectar ao seu banco.</strong>
          </p>

          <ProjecaoInterativa />

          <div class="lp__acoes">
            <RouterLink :to="CRIAR_CONTA" class="ga-btn ga-btn--primary ga-btn--lg">
              Criar conta grátis
            </RouterLink>
            <RouterLink to="/login" class="ga-btn ga-btn--secondary ga-btn--lg">
              Já tenho conta
            </RouterLink>
          </div>

          <p class="lp__risco">{{ RISCO }}</p>
        </div>
      </section>

      <!-- ── Prova visual ────────────────────────────────────────── -->
      <section class="lp__secao lp__secao--clara">
        <div class="lp__container">
          <h2 class="lp__h2">
            Tudo num lugar só.
            <em>Sem planilha.</em>
          </h2>
          <p class="lp__texto lp__texto--centro">
            Saldo do mês, faturas em aberto, para onde o dinheiro foi e o que vem pela frente. Uma
            tela, sem aba escondida e sem fórmula quebrada.
          </p>

          <PainelDemo />
        </div>
      </section>

      <!-- ── Confiança: o que ele NÃO faz ────────────────────────── -->
      <section class="lp__secao">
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
      <section class="lp__secao lp__secao--clara">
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
        </div>
      </section>

      <!-- ── O detalhe da fatura ─────────────────────────────────── -->
      <section class="lp__secao">
        <div class="lp__container lp__duas">
          <div>
            <h2 class="lp__h2 lp__h2--esquerda">
              Comprou em dezembro.
              <em>Cai na fatura de janeiro.</em>
            </h2>

            <p class="lp__texto">
              Se o seu cartão fecha dia 1º e vence dia 8, nada do que você comprar em dezembro é
              cobrado em dezembro. O app sabe disso: a compra entra na fatura que você vai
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
              <strong>15 de dezembro</strong>
            </p>
            <p class="lp__reciboLinha">
              <span>Fecha</span>
              <strong>1º de janeiro</strong>
            </p>
            <p class="lp__reciboLinha">
              <span>Vence</span>
              <strong>8 de janeiro</strong>
            </p>
            <p class="lp__reciboDestaque">
              <GaIcon name="arrow-right" :size="16" />
              Fatura de <strong>janeiro</strong>
            </p>
          </div>
        </div>
      </section>

      <!-- ── Preço ───────────────────────────────────────────────── -->
      <section id="precos" class="lp__secao lp__secao--marca">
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
            está nos
            <RouterLink to="/terms" class="lp__linkInverso">termos de uso</RouterLink>, que valem
            como contrato.
          </p>

          <div class="lp__acoes lp__acoes--centro">
            <!--
              `secondary` (branco sólido), e não `glass`: a skill reserva o
              vidro para cima da IMAGEM de marca, e aqui o fundo é cobalt
              chapado. Branco a 16% sobre azul também seria pouco contraste
              para o botão mais importante da página.
            -->
            <RouterLink :to="CRIAR_CONTA" class="ga-btn ga-btn--secondary ga-btn--lg">
              Criar conta grátis
            </RouterLink>
          </div>

          <p class="lp__risco lp__risco--inverso">{{ RISCO }}</p>
        </div>
      </section>

      <!-- ── Dúvidas ─────────────────────────────────────────────── -->
      <section class="lp__secao lp__secao--clara">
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
      <section class="lp__secao lp__fechamento">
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
            <RouterLink :to="CRIAR_CONTA" class="ga-btn ga-btn--primary ga-btn--lg">
              Criar conta grátis
            </RouterLink>
          </div>

          <p class="lp__risco">{{ RISCO }}</p>
        </div>
      </section>
    </main>

    <footer class="lp__rodape">
      <div class="lp__container lp__rodapeLinha">
        <p class="lp__rodapeMarca">Gestão App</p>

        <nav class="lp__rodapeLinks" aria-label="Documentos e acesso">
          <RouterLink to="/terms">Termos de uso</RouterLink>
          <RouterLink to="/privacy">Política de privacidade</RouterLink>
          <RouterLink to="/login">Entrar</RouterLink>
        </nav>
      </div>
    </footer>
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
import GaIcon from "@/design-system/components/GaIcon.vue";
import { useFormatters } from "@/services/useFormatters";
import PainelDemo from "../components/landing/PainelDemo.vue";
import ProjecaoInterativa from "../components/landing/ProjecaoInterativa.vue";

const { formatCurrency } = useFormatters();

/**
 * O destino de TODO botão principal.
 *
 * `mode=register` abre a tela já no formulário de criar conta. Sem isso, quem
 * clica em "Criar conta grátis" cai no formulário de ENTRAR e precisa achar o
 * botão que troca de modo — um passo a mais exatamente onde a página inteira
 * existe para não ter passo nenhum.
 */
const CRIAR_CONTA = { path: "/login", query: { mode: "register" } };

/**
 * A linha de quebra de objeção, colada embaixo de cada botão.
 *
 * As três afirmações são verificáveis: criar conta e usar o plano gratuito não
 * custa nada, nenhum campo de cartão de crédito existe em lugar nenhum do app
 * (o Pro é cobrado por Pix), e a exclusão definitiva está em Minha conta.
 *
 * Ela dizia só "Grátis.", o que era falso: existe plano pago, e esconder isso
 * até depois do cadastro é o oposto do que esta página se propõe a ser.
 */
const RISCO = "Criar conta é grátis. Sem cartão de crédito. Você apaga tudo quando quiser.";

/**
 * Os preços do Pro, em centavos.
 *
 * ── Por que estão COPIADOS aqui ───────────────────────────────────────────
 *
 * A fonte da verdade é `backend/src/config/plans.js`, e o catálogo de verdade
 * chega por `GET /subscriptions` — que exige sessão, como toda rota do app.
 * Esta página é pública: quem a lê ainda não tem conta, então não há como
 * consultar o catálogo daqui.
 *
 * Logo, estes dois números são uma cópia, e cópia de preço que envelhece é
 * propaganda enganosa. Mudar o preço no backend OBRIGA a mudar aqui. Quem já
 * entrou vê o catálogo real em /plans, que nunca escreve preço no código.
 */
const PRO_MENSAL_IN_CENTS = 2490;
const PRO_ANUAL_IN_CENTS = 17900;

/** Em centavos, como todo o resto: dividir em reais traria fração de centavo. */
const proAnualPorMesInCents = Math.round(PRO_ANUAL_IN_CENTS / 12);

const descontoAnual = Math.round((1 - PRO_ANUAL_IN_CENTS / (PRO_MENSAL_IN_CENTS * 12)) * 100);

/**
 * A divisão entre grátis e pago.
 *
 * Não é escolha de marketing: é o que o backend faz. O grátis é a lista de
 * tudo que nenhum middleware barra; o Pro é exatamente o que `requirePaidPlan`
 * protege (projeção, relatórios de 3 a 12 meses) mais os ciclos futuros de
 * fatura, filtrados item a item em `bankCardController`.
 *
 * Em uma frase: grátis é o presente, pago é o futuro e o passado.
 */
const PLANO_GRATIS = [
	"Lançamentos à vontade, sem teto",
	"Categorias, cartões e metas",
	"O mês corrente e a fatura do ciclo atual",
	"As cobranças que se repetem, detectadas sozinhas",
	"Baixar seus dados e apagar a conta",
];

const PLANO_PRO = [
	"Tudo o que está no grátis",
	"A projeção dos próximos meses",
	"Relatórios de 3 a 12 meses",
	"As faturas dos ciclos que ainda vão fechar",
];

const NAO_FAZ = [
	"Não pede a senha nem o token do seu banco",
	"Não importa extrato e não usa Open Finance",
	"Não movimenta, não investe e não guarda dinheiro",
	"Não vende seus dados e não tem anunciante",
];

const CAPACIDADES = [
	{
		icone: "credit-card",
		titulo: "A fatura que bate com a do banco",
		texto:
			"Fechamento, vencimento, parcelas e pagamento. A compra entra na fatura em que será cobrada, não na do mês em que aconteceu.",
	},
	{
		icone: "trending-up",
		titulo: "O que ainda vai sair",
		pago: true,
		texto:
			"Seis meses à frente, somando faturas em aberto e as parcelas que você já assumiu. O gasto de hoje que só dói em abril aparece em abril.",
	},
	{
		icone: "repeat",
		titulo: "As cobranças que se repetem",
		texto:
			"O app encontra sozinho o que aparece todo mês com a mesma descrição e valor parecido, e soma quanto isso custa por mês.",
	},
	{
		icone: "target",
		titulo: "Quanto falta para a meta",
		texto:
			"Você define o quanto quer juntar e até quando. Cada valor guardado abate do que falta, sem precisar de uma conta separada.",
	},
];

const DUVIDAS = [
	{
		pergunta: "Preciso conectar a conta do meu banco?",
		resposta:
			"Não, e não dá nem se você quiser. O app não tem integração bancária: tudo o que aparece na tela foi digitado por você. É mais trabalho, e é o que garante que nenhuma credencial sua exista aqui.",
	},
	{
		pergunta: "É grátis mesmo? Onde está a pegadinha?",
		resposta:
			"Não tem pegadinha, mas tem parte paga, e é melhor você saber agora. Lançar, organizar e fechar o mês é grátis para sempre, sem teto de lançamentos e sem pedir cartão. O plano Pro custa R$ 24,90 por mês e abre o que olha para frente e para trás: a projeção dos próximos meses, os relatórios de 3 a 12 meses e as faturas dos ciclos que ainda vão fechar. Nada é cobrado sem você contratar.",
	},
	{
		pergunta: "Se eu parar de pagar o Pro, perco os meus dados?",
		resposta:
			"Não. A conta volta para o plano gratuito e todos os seus lançamentos continuam lá, inteiros. O que você deixa de ver são as telas do Pro — a projeção, os relatórios longos e as faturas futuras. Baixar os seus dados e apagar a conta são gratuitos em qualquer plano, sempre.",
	},
	{
		pergunta: "Preciso lançar tudo, todo dia?",
		resposta:
			"Não. As contas que se repetem são detectadas sozinhas depois de alguns meses, e as parcelas são criadas de uma vez quando você lança a compra. O trabalho é maior no primeiro mês e cai bastante depois.",
	},
	{
		pergunta: "Serve para quem tem renda variável?",
		resposta:
			"Serve, e talvez seja onde ajuda mais. A projeção não chuta o quanto você vai ganhar: ela mostra o que já está comprometido para sair. Saber o quanto precisa entrar é metade do problema resolvido.",
	},
	{
		pergunta: "Consigo apagar minha conta e os dados?",
		resposta:
			"Sim, em Minha conta, sem precisar pedir para ninguém. A exclusão apaga a conta e todo o histórico na hora, e não tem como desfazer. Antes disso, dá para baixar tudo em um arquivo.",
	},
	{
		pergunta: "Funciona no celular?",
		resposta:
			"Funciona, e é onde o app foi pensado para ser usado: lançar na hora da compra leva alguns segundos. Dá para instalar na tela de início, sem passar por loja de aplicativo.",
	},
];
</script>

<style scoped>
.lp {
	min-height: 100dvh;
	background: var(--bg-app);
	color: var(--text-primary);
}

.lp__container {
	width: 100%;
	max-width: 1080px;
	margin: 0 auto;
	padding: 0 var(--space-6);
}

.lp__estreito {
	max-width: 720px;
}

/* ── Topo ──────────────────────────────────────────────────────── */

.lp__topo {
	position: sticky;
	top: 0;
	z-index: var(--z-sticky);
	border-bottom: 1px solid var(--border-subtle);
	/* Fundo opaco, e não translúcido: o painel de demonstração passa por baixo
	   e um blur deixaria o texto do topo ilegível sobre os números. */
	background: var(--surface-card);
}

.lp__topoLinha {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: var(--space-4);
	height: var(--topbar-height);
}

.lp__marca {
	margin: 0;
	font: var(--fw-semibold) var(--fs-title) / 1 var(--font-display);
	letter-spacing: var(--ls-title);
}

.lp__topoAcoes {
	display: flex;
	align-items: center;
	gap: var(--space-2);
}

.lp__topoLink {
	display: inline-flex;
	align-items: center;
	height: var(--control-sm);
	padding: 0 var(--space-2);
	font: var(--fw-medium) var(--fs-caption) / 1 var(--font-ui);
	color: var(--text-secondary);
	text-decoration: none;
	border-radius: var(--radius-control);
}

.lp__topoLink:hover {
	color: var(--text-link);
}

/* ── Seções ────────────────────────────────────────────────────── */

.lp__secao {
	padding: clamp(var(--space-12), 8vw, var(--space-20)) 0;
	/* O topo é sticky: sem isto a âncora de #precos para o título embaixo dele. */
	scroll-margin-top: var(--topbar-height);
}

.lp__secao--clara {
	background: var(--surface-card);
	border-block: 1px solid var(--border-subtle);
}

.lp__secao--marca {
	background: var(--surface-brand);
}

.lp__heroi {
	padding-top: clamp(var(--space-10), 6vw, var(--space-16));
}

.lp__heroiCorpo {
	display: flex;
	max-width: 880px;
	flex-direction: column;
	gap: var(--space-6);
}

/*
 * Manchete no padrão do design system: afirmação simples e remate em itálico
 * cobalt. O itálico é sintético (a Outfit não tem corte itálico próprio), o que
 * a skill prevê para palavra de destaque.
 */
.lp__h1 {
	margin: 0;
	font: var(--fw-medium) clamp(34px, 6vw, 60px) / 1.05 var(--font-display);
	letter-spacing: var(--ls-display);
}

.lp__h1 em,
.lp__h2 em {
	display: block;
	color: var(--text-brand);
	font-style: italic;
}

.lp__h2 {
	margin: 0 0 var(--space-4);
	font: var(--fw-medium) clamp(26px, 4vw, 40px) / 1.1 var(--font-display);
	letter-spacing: var(--ls-heading);
	text-align: center;
}

.lp__h2--esquerda {
	text-align: left;
}

.lp__h2--inverso {
	color: var(--text-on-brand);
}

.lp__h2--inverso em {
	color: var(--accent);
}

.lp__chamada {
	margin: 0;
	max-width: 62ch;
	font: var(--type-body-lg);
	font-size: clamp(16px, 2vw, 19px);
	color: var(--text-secondary);
}

.lp__texto {
	margin: 0 0 var(--space-4);
	font: var(--type-body-lg);
	color: var(--text-secondary);
}

.lp__texto--centro {
	margin-inline: auto;
	margin-bottom: var(--space-8);
	max-width: 60ch;
	text-align: center;
}

.lp__texto--inverso {
	color: rgba(255, 255, 255, 0.88);
}

.lp__linkInverso {
	color: var(--text-on-brand);
	text-decoration: underline;
	text-underline-offset: 3px;
}

/* ── Ações e a linha de risco ──────────────────────────────────── */

.lp__acoes {
	display: flex;
	flex-wrap: wrap;
	gap: var(--space-3);
}

.lp__acoes--centro {
	justify-content: center;
}

.lp__risco {
	margin: 0;
	font: var(--type-small);
	color: var(--text-tertiary);
}

.lp__acoes--centro + .lp__risco {
	text-align: center;
	margin-top: var(--space-3);
}

.lp__risco--inverso {
	color: rgba(255, 255, 255, 0.72);
}

/* ── Lista do que não faz ──────────────────────────────────────── */

.lp__nao {
	display: grid;
	gap: var(--space-3);
	margin: var(--space-6) 0 0;
	padding: 0;
	list-style: none;
}

.lp__nao li {
	display: flex;
	align-items: center;
	gap: var(--space-3);
	padding: var(--space-3) var(--space-4);
	border: 1px solid var(--border-subtle);
	border-radius: var(--radius-card);
	background: var(--surface-card);
	font: var(--type-body);
	color: var(--text-primary);
}

.lp__nao :deep(svg) {
	flex: none;
	color: var(--feedback-danger);
}

/* ── Cards de capacidade ───────────────────────────────────────── */

.lp__cards {
	display: grid;
	gap: var(--space-4);
	margin: 0;
	padding: 0;
	list-style: none;
	grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
}

.lp__card {
	display: flex;
	flex-direction: column;
	gap: var(--space-2);
	padding: var(--space-6);
	border: 1px solid var(--border-subtle);
	border-radius: var(--radius-panel);
	background: var(--bg-app);
}

.lp__cardIcone {
	display: inline-flex;
	width: 40px;
	height: 40px;
	align-items: center;
	justify-content: center;
	margin-bottom: var(--space-2);
	border-radius: var(--radius-control);
	background: var(--brand-primary-soft);
	color: var(--brand-primary);
}

.lp__cardTitulo {
	margin: 0;
	font: var(--type-subtitle);
}

.lp__cardTexto {
	margin: 0;
	font: var(--type-body);
	color: var(--text-secondary);
}

.lp__selo {
	display: inline-block;
	margin-left: var(--space-2);
	padding: 2px var(--space-2);
	border-radius: var(--radius-pill);
	background: var(--brand-primary);
	color: var(--text-on-brand);
	font: var(--fw-semibold) var(--fs-caption) / 1.4 var(--font-ui);
	letter-spacing: 0.02em;
	/* O titulo é maior; sem isto o selo estica a linha do cabeçalho. */
	vertical-align: middle;
}

/* ── Preço: os dois planos ─────────────────────────────────────── */

.lp__planos {
	display: grid;
	gap: var(--space-4);
	margin-bottom: var(--space-8);
	/* 320px para os dois cartões caberem lado a lado nos 1080px do container e
	   empilharem sozinhos no celular, sem media query. */
	grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
}

.lp__plano {
	display: flex;
	flex-direction: column;
	gap: var(--space-1);
	padding: var(--space-6);
	border-radius: var(--radius-panel);
	/*
	  Cartão branco sobre o cobalt chapado da seção, e não vidro: a skill
	  reserva o vidro para cima da IMAGEM de marca, e aqui o fundo é cor
	  sólida. Branco translúcido também deixaria o preço com pouco contraste,
	  que é justamente o número que precisa ser lido sem esforço.
	*/
	background: var(--surface-card);
	color: var(--text-primary);
}

/* O pago é o recomendado: aro de destaque, sem mudar a cor de fundo. */
.lp__plano--pro {
	box-shadow: 0 0 0 2px var(--accent);
}

.lp__planoNome {
	margin: 0;
	font: var(--type-body-strong);
	color: var(--text-secondary);
	text-transform: uppercase;
	letter-spacing: 0.08em;
}

.lp__planoPreco {
	margin: 0;
	font: var(--fw-semibold) clamp(32px, 5vw, 44px) / 1.1 var(--font-display);
	letter-spacing: var(--ls-display);
	color: var(--text-primary);
}

.lp__planoPreco small {
	font: var(--type-body);
	color: var(--text-secondary);
}

.lp__planoNota {
	margin: 0 0 var(--space-4);
	font: var(--type-small);
	color: var(--text-tertiary);
}

.lp__planoLista {
	display: grid;
	gap: var(--space-3);
	margin: 0;
	padding: 0;
	list-style: none;
}

.lp__planoLista li {
	display: flex;
	align-items: flex-start;
	gap: var(--space-3);
	font: var(--type-body);
	color: var(--text-primary);
}

.lp__planoLista :deep(svg) {
	flex: none;
	/* Alinha o traço do visto com a primeira linha do texto, não com o topo. */
	margin-top: 4px;
	color: var(--feedback-success);
}

/* ── Fatura: duas colunas ──────────────────────────────────────── */

.lp__duas {
	display: grid;
	gap: clamp(var(--space-6), 5vw, var(--space-12));
	align-items: center;
	grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
}

.lp__recibo {
	display: flex;
	flex-direction: column;
	gap: var(--space-3);
	padding: var(--space-6);
	border: 1px solid var(--border-subtle);
	border-radius: var(--radius-panel);
	background: var(--surface-card);
	box-shadow: var(--shadow-md);
}

.lp__reciboLinha {
	display: flex;
	justify-content: space-between;
	gap: var(--space-4);
	margin: 0;
	font: var(--type-body);
	color: var(--text-secondary);
}

.lp__reciboLinha strong {
	color: var(--text-primary);
}

.lp__reciboDestaque {
	display: flex;
	align-items: center;
	gap: var(--space-2);
	margin: var(--space-1) 0 0;
	padding-top: var(--space-4);
	border-top: 1px solid var(--border-subtle);
	font: var(--type-subtitle);
	color: var(--text-brand);
}

/* ── Dúvidas ───────────────────────────────────────────────────── */

.lp__faq {
	display: flex;
	flex-direction: column;
	gap: var(--space-2);
	margin: 0;
	padding: 0;
	list-style: none;
}

.lp__duvida {
	border: 1px solid var(--border-subtle);
	border-radius: var(--radius-card);
	background: var(--bg-app);
}

.lp__pergunta {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: var(--space-4);
	padding: var(--space-4) var(--space-5);
	cursor: pointer;
	font: var(--type-body-strong);
	font-size: var(--fs-body-lg);
	list-style: none;
}

.lp__pergunta::-webkit-details-marker {
	display: none;
}

.lp__pergunta :deep(svg) {
	flex: none;
	color: var(--text-tertiary);
	transition: transform var(--dur-fast) var(--ease-out);
}

.lp__duvida[open] .lp__pergunta :deep(svg) {
	transform: rotate(180deg);
}

.lp__resposta {
	margin: 0;
	padding: 0 var(--space-5) var(--space-5);
	font: var(--type-body-lg);
	color: var(--text-secondary);
}

/* ── Rodapé ────────────────────────────────────────────────────── */

.lp__fechamento {
	text-align: center;
}

.lp__rodape {
	padding: var(--space-8) 0;
	border-top: 1px solid var(--border-subtle);
	background: var(--surface-card);
}

.lp__rodapeLinha {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: var(--space-4);
}

.lp__rodapeMarca {
	margin: 0;
	font: var(--type-body-strong);
	color: var(--text-secondary);
}

.lp__rodapeLinks {
	display: flex;
	flex-wrap: wrap;
	gap: var(--space-5);
	font: var(--type-small);
}

/*
 * `inline-flex` com altura própria, e não texto corrido com área
 * esticada por `::after`: são três links lado a lado, e dois alvos
 * esticados que se sobrepõem fazem o dedo acertar o documento errado.
 * Mesma solução de `.login__legalLink`.
 */
.lp__rodapeLinks a {
	display: inline-flex;
	align-items: center;
	min-height: var(--hit-min);
	color: var(--text-secondary);
}

.lp__rodapeLinks a:hover {
	color: var(--text-link);
}

@media (prefers-reduced-motion: reduce) {
	.lp__pergunta :deep(svg) {
		transition: none;
	}
}

@media (max-width: 640px) {
	.lp__container {
		padding: 0 var(--page-pad-mobile);
	}

	.lp__topoLink {
		display: none;
	}

	.lp__acoes :deep(.ga-btn),
	.lp__acoes > a {
		width: 100%;
	}
}
</style>
