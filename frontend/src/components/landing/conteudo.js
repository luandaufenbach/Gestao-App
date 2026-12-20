/**
 * O texto da página pública (`views/Landing.vue`) e os preços que ela anuncia.
 *
 * ── Por que é um módulo à parte ───────────────────────────────────────────
 *
 * Isto não é configuração nem utilitário: é a cópia da página, e ela muda por
 * motivo diferente do resto. Trocar uma pergunta do FAQ ou corrigir o preço é
 * mexer no que o produto PROMETE; mexer no `.vue` é mexer em como aquilo é
 * desenhado. Separados, dá para revisar a promessa sem ler template.
 *
 * ── O que isto obriga ─────────────────────────────────────────────────────
 *
 * Cada afirmação daqui tem que continuar verdadeira contra o código:
 *
 *   - os preços ............. backend/src/config/plans.js
 *   - o que é pago .......... requirePaidPlan, em backend/src/middlewares/
 *   - apagar e exportar ..... backend/src/controllers/accountController.js
 *   - o que não é cobrado ... frontend/src/views/Terms.vue
 *
 * Preço escrito em dois lugares que divergem é propaganda enganosa, não
 * inconsistência de código. Se mudar lá, muda aqui — e nos termos.
 */

/**
 * O destino de TODO botão principal da página.
 *
 * `mode=register` abre a tela já no formulário de criar conta. Sem isso, quem
 * clica em "Criar conta grátis" cai no formulário de ENTRAR e precisa achar o
 * botão que troca de modo — um passo a mais exatamente onde a página inteira
 * existe para não ter passo nenhum.
 *
 * Mora aqui, e não no `.vue`, porque três seções e o topo apontam para ele:
 * um destino só, num lugar só.
 */
export const CRIAR_CONTA = { path: "/login", query: { mode: "register" } };

/**
 * O destino dos três links "Entrar"/"Já tenho conta".
 *
 * ── Por que ele CARREGA `mode=login` ──────────────────────────────────────
 *
 * Apontava para `/login` puro, e isso virou bug no dia em que a tela passou a
 * escolher o formulário sozinha quando a URL não diz nada. A escolha dela é
 * "nunca entrou neste aparelho? então é gente nova, abre em CRIAR CONTA" — o
 * que é certo para quem chega sem intenção declarada (link direto, favorito),
 * e errado aqui, porque clicar em "Já tenho conta" É a intenção declarada.
 *
 * O efeito era os dois botões da página caírem no MESMO formulário para todo
 * visitante novo, que é exatamente quem vem de anúncio.
 *
 * A regra: quem sabe o que quer, diz. O palpite da tela é só para quem chega
 * calado.
 */
export const ENTRAR = { path: "/login", query: { mode: "login" } };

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
export const RISCO = "Criar conta é grátis. Sem cartão de crédito. Você apaga tudo quando quiser.";

/**
 * A fatura de exemplo do herói, desenhada por `FaturaExemplo.vue`.
 *
 * Os números são INVENTADOS e o painel diz isso na legenda. O que não é
 * inventado é o comportamento que eles ilustram: compras feitas em janeiro
 * aparecendo numa fatura de fevereiro, porque é em fevereiro que elas são
 * cobradas. Essa é a regra de `backend/src/utils/invoiceCycle.js`, e é o
 * motivo de a página inteira liderar por aqui.
 *
 * `resto` existe para a soma não mentir: três linhas não fecham o total, e um
 * painel que parecesse completo estaria errado na aritmética.
 */
export const FATURA_EXEMPLO = {
	mes: "fevereiro",
	fecha: "01/02",
	vence: "05/02",
	itens: [
		{ descricao: "Mercado", quando: "28 de janeiro", valorInCents: 31240 },
		{
			descricao: "Tênis",
			quando: "12 de janeiro",
			parcela: "2 de 10",
			valorInCents: 8990,
		},
		{ descricao: "Streaming", quando: "todo mês", valorInCents: 2790 },
	],
	resto: "e mais 14 lançamentos",
	totalInCents: 234790,
};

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
export const PRO_MENSAL_IN_CENTS = 2490;
export const PRO_ANUAL_IN_CENTS = 17900;

/** Em centavos, como todo o resto: dividir em reais traria fração de centavo. */
export const proAnualPorMesInCents = Math.round(PRO_ANUAL_IN_CENTS / 12);

export const descontoAnual = Math.round(
	(1 - PRO_ANUAL_IN_CENTS / (PRO_MENSAL_IN_CENTS * 12)) * 100
);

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
export const PLANO_GRATIS = [
	"Lançamentos à vontade, sem teto",
	"Categorias, cartões e metas",
	"O mês corrente e a fatura do ciclo atual",
	"As cobranças que se repetem, detectadas sozinhas",
	"Baixar seus dados e apagar a conta",
];

export const PLANO_PRO = [
	"Tudo o que está no grátis",
	"A projeção dos próximos meses",
	"Relatórios de 3 a 12 meses",
	"As faturas dos ciclos que ainda vão fechar",
];

export const NAO_FAZ = [
	"Não pede a senha nem o token do seu banco",
	"Não importa extrato e não usa Open Finance",
	"Não movimenta, não investe e não guarda dinheiro",
	"Não vende seus dados e não tem anunciante",
];

export const CAPACIDADES = [
	{
		icone: "credit-card",
		titulo: "A fatura que bate com a do banco",
		texto: "Fechamento, vencimento, parcelas e pagamento. A compra entra na fatura em que será cobrada, não na do mês em que aconteceu.",
	},
	{
		icone: "trending-up",
		titulo: "O que ainda vai sair",
		pago: true,
		texto: "Seis meses à frente, somando faturas em aberto e as parcelas que você já assumiu. O gasto de hoje que só dói em abril aparece em abril.",
	},
	{
		icone: "repeat",
		titulo: "As cobranças que se repetem",
		texto: "O app encontra sozinho o que aparece todo mês com a mesma descrição e valor parecido, e soma quanto isso custa por mês.",
	},
	{
		icone: "target",
		titulo: "Quanto falta para a meta",
		texto: "Você define o quanto quer juntar e até quando. Cada valor guardado abate do que falta, sem precisar de uma conta separada.",
	},
];

export const DUVIDAS = [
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
