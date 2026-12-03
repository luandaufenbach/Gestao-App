<template>
  <div class="lp">
    <!-- ── Topo ──────────────────────────────────────────────────── -->
    <header class="lp__topo">
      <div class="lp__container lp__topoLinha">
        <p class="lp__marca">Gestão App</p>

        <nav class="lp__topoAcoes" aria-label="Acesso">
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
              <h3 class="lp__cardTitulo">{{ item.titulo }}</h3>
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
      <section class="lp__secao lp__secao--marca">
        <div class="lp__container lp__estreito">
          <h2 class="lp__h2 lp__h2--inverso">
            Grátis hoje.
            <em>E avisado antes, se isso mudar.</em>
          </h2>

          <p class="lp__texto lp__texto--inverso">
            Não existe cobrança no sistema: nenhuma tela de pagamento, nenhum cartão pedido. Se um
            dia houver plano pago, o preço e a data serão informados
            <strong>antes</strong> de passarem a valer — e exportar ou apagar os seus dados continua
            de graça em qualquer cenário.
          </p>

          <p class="lp__texto lp__texto--inverso">
            Isso não é promessa de página de vendas: está escrito nos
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
import PainelDemo from "../components/landing/PainelDemo.vue";
import ProjecaoInterativa from "../components/landing/ProjecaoInterativa.vue";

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
 * As três afirmações são verificáveis: não há cobrança no backend, nenhum
 * campo de cartão existe, e a exclusão definitiva está em Minha conta.
 */
const RISCO = "Grátis. Sem cartão de crédito. Você apaga tudo quando quiser.";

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
			"É grátis, e não há cobrança nenhuma no sistema hoje. Se um dia existir plano pago, o preço e a data serão avisados antes de valer, e você continuará podendo exportar e apagar seus dados de graça. Está nos termos de uso.",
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

/* ── Seções ────────────────────────────────────────────────────── */

.lp__secao {
	padding: clamp(var(--space-12), 8vw, var(--space-20)) 0;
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

.lp__rodapeLinks a {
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

	.lp__acoes :deep(.ga-btn),
	.lp__acoes > a {
		width: 100%;
	}
}
</style>
