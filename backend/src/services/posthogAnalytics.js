const { posthogReadKey, posthogProjectId, posthogApiHost } = require("../config/env");

/**
 * Leitura do PostHog para o painel do dono.
 *
 * O painel do PostHog é em inglês e mostra tudo; este serviço traz só o que
 * responde às perguntas da operação, e os rótulos em português são escritos na
 * tela (ver `components/admin/PainelAnalytics.vue`), no mesmo lugar onde já
 * moram `ROTULO_STATUS` e `ROTULO_PLANO`.
 *
 * ── A API ─────────────────────────────────────────────────────────────────
 *
 *   POST {host}/api/projects/{id}/query/
 *   Authorization: Bearer {chave pessoal com escopo query:read}
 *   { "query": { "kind": "HogQLQuery", "query": "SELECT ..." } }
 *
 * A resposta traz `results`, uma lista de LINHAS, cada uma sendo uma lista de
 * valores na ordem do SELECT — não um objeto com nomes. Por isso cada consulta
 * aqui documenta suas colunas e lê por índice.
 *
 * Documentação: https://posthog.com/docs/api/queries
 *
 * ── Por que `/query` e não "Endpoints" ────────────────────────────────────
 *
 * A documentação recomenda Endpoints (consulta salva no PostHog) para
 * qualquer coisa que rode mais de uma vez. O limite do projeto é 2400
 * consultas por hora e 3 simultâneas; aqui é UMA pessoa abrindo UM painel,
 * com cache de 10 minutos na frente — fica em unidades por hora. Se um dia
 * isto virar tela de cliente, aí sim o caminho é Endpoints.
 */

/** Minutos de cache. Dado de funil não muda a decisão de ninguém em 10 min. */
const CACHE_EM_MS = 10 * 60 * 1000;

/** Teto da requisição. O PostHog corta a consulta em 10s; isto é a rede. */
const TIMEOUT_EM_MS = 20_000;

/** Janela padrão do painel, em dias. Também é o tamanho do período anterior. */
const DIAS = 7;

/**
 * O FILTRO QUE NÃO PODE FALTAR, e o motivo dele.
 *
 * Sem isto o painel mente de dois jeitos:
 *
 *   `localhost`   — todo `npm run dev` da máquina do dono entra no funil.
 *   `verificacao` — o `?utm_source=verificacao` que se usa para conferir a
 *                   produção depois de um deploy. É tráfego nosso.
 *
 * O painel do PostHog tem a opção "filter test accounts", que NÃO se aplica a
 * consulta em SQL. Então o filtro é escrito aqui, em toda consulta, e é por
 * isso que ele é uma constante e não texto copiado cinco vezes.
 */
const SO_GENTE_DE_VERDADE = `
	toString(properties.$host) NOT LIKE 'localhost%'
	AND coalesce(toString(properties.utm_source), '') != 'verificacao'
`;

/** `{ em: Date, dados }`. Módulo é singleton no Node, então isto basta. */
let cache = null;

async function consultar(query) {
	const url = `${posthogApiHost}/api/projects/${posthogProjectId}/query/`;

	const resposta = await fetch(url, {
		method: "POST",
		headers: {
			Authorization: `Bearer ${posthogReadKey}`,
			"Content-Type": "application/json",
		},
		body: JSON.stringify({ query: { kind: "HogQLQuery", query } }),
		signal: AbortSignal.timeout(TIMEOUT_EM_MS),
	});

	if (!resposta.ok) {
		// A chave vai no header; o corpo do erro do PostHog não a repete. Ainda
		// assim só o status sobe, porque esta mensagem chega à tela.
		throw new Error(`PostHog respondeu ${resposta.status}`);
	}

	const corpo = await resposta.json();
	return corpo?.results ?? [];
}

/** Primeira coluna da primeira linha, ou `padrao` se a consulta veio vazia. */
const celula = (linhas, indice, padrao = 0) => linhas?.[0]?.[indice] ?? padrao;

/**
 * Visitantes, sessões, telas e duração, no período e no período anterior.
 *
 * Uma consulta só, com `uniqIf`, em vez de duas: a comparação precisa das duas
 * janelas lidas do mesmo jeito, e dois SELECTs separados divergem no dia em
 * que alguém editar um e esquecer o outro.
 *
 * Colunas: visitantes, visitantesAntes, sessoes, sessoesAntes, telas,
 *          telasAntes, novos, novosAntes
 */
async function lerVisaoGeral() {
	const agora = `timestamp >= now() - INTERVAL ${DIAS} DAY`;
	const antes = `timestamp >= now() - INTERVAL ${DIAS * 2} DAY AND timestamp < now() - INTERVAL ${DIAS} DAY`;

	const linhas = await consultar(`
		SELECT
			uniqIf(person_id, ${agora}),
			uniqIf(person_id, ${antes}),
			uniqIf(properties.$session_id, ${agora}),
			uniqIf(properties.$session_id, ${antes}),
			countIf(event = '$pageview' AND ${agora}),
			countIf(event = '$pageview' AND ${antes}),
			uniqIf(person_id, ${agora} AND properties.$is_identified = false),
			uniqIf(person_id, ${antes} AND properties.$is_identified = false)
		FROM events
		WHERE timestamp >= now() - INTERVAL ${DIAS * 2} DAY AND ${SO_GENTE_DE_VERDADE}
	`);

	const par = (i) => ({ agora: celula(linhas, i), antes: celula(linhas, i + 1) });

	return {
		visitantes: par(0),
		sessoes: par(2),
		telas: par(4),
		novos: par(6),
	};
}

/**
 * Até onde a pessoa desceu na página de entrada.
 *
 * Sai do evento `secao_vista`, que o `IntersectionObserver` da landing dispara
 * com `secao` e `ordem`. A ordem vem do próprio evento, e não de uma lista
 * fixa aqui: seção nova na página aparece no painel sozinha.
 *
 * Colunas: secao, ordem, pessoas
 */
async function lerFunilDaPagina() {
	const linhas = await consultar(`
		SELECT
			toString(properties.secao),
			min(toInt(properties.ordem)),
			uniq(person_id)
		FROM events
		WHERE event = 'secao_vista'
			AND timestamp >= now() - INTERVAL ${DIAS} DAY
			AND ${SO_GENTE_DE_VERDADE}
		GROUP BY toString(properties.secao)
		ORDER BY min(toInt(properties.ordem))
	`);

	return linhas.map(([secao, ordem, pessoas]) => ({ secao, ordem, pessoas }));
}

/**
 * Os marcos do funil: quantas pessoas dispararam cada evento de produto.
 *
 * Lista aberta, e não os sete marcos escritos à mão: evento novo no
 * `analytics.js` do front aparece aqui sem ninguém lembrar de editar este
 * arquivo. Os eventos internos do PostHog (`$pageview`, `$identify`) ficam de
 * fora — eles não são marco, são infraestrutura.
 *
 * Colunas: evento, pessoas, total
 */
async function lerMarcos() {
	const linhas = await consultar(`
		SELECT event, uniq(person_id), count()
		FROM events
		WHERE timestamp >= now() - INTERVAL ${DIAS} DAY
			AND NOT startsWith(event, '$')
			AND ${SO_GENTE_DE_VERDADE}
		GROUP BY event
		ORDER BY uniq(person_id) DESC
	`);

	return linhas.map(([evento, pessoas, total]) => ({ evento, pessoas, total }));
}

/**
 * De onde as pessoas vieram, pelo `utm_source` da campanha.
 *
 * Colunas: origem, pessoas
 */
async function lerOrigens() {
	const linhas = await consultar(`
		SELECT
			coalesce(nullIf(toString(properties.utm_source), ''), 'direto'),
			uniq(person_id)
		FROM events
		WHERE event = '$pageview'
			AND timestamp >= now() - INTERVAL ${DIAS} DAY
			AND ${SO_GENTE_DE_VERDADE}
		GROUP BY 1
		ORDER BY 2 DESC
		LIMIT 10
	`);

	return linhas.map(([origem, pessoas]) => ({ origem, pessoas }));
}

/**
 * Onde as pessoas estão, AGREGADO por cidade — nunca por pessoa.
 *
 * É deduzido do IP pelo PostHog, não enviado pelo app, e a política de
 * privacidade declara exatamente isso desde 18/12/2026.
 *
 * O agregado é deliberado: ligar localização a uma conta identificada é tratar
 * dado pessoal de um jeito que esta tela não precisa. O painel responde "onde
 * está caindo a verba", e para isso cidade com contagem basta. Se um dia
 * alguém quiser a coluna por assinante, isso é decisão de privacidade, não de
 * produto, e passa pela política antes do código.
 *
 * Colunas: estado, cidade, pessoas
 */
async function lerRegioes() {
	const linhas = await consultar(`
		SELECT
			toString(properties.$geoip_subdivision_1_name),
			toString(properties.$geoip_city_name),
			uniq(person_id)
		FROM events
		WHERE event = '$pageview'
			AND timestamp >= now() - INTERVAL ${DIAS} DAY
			AND ${SO_GENTE_DE_VERDADE}
		GROUP BY 1, 2
		ORDER BY 3 DESC
		LIMIT 8
	`);

	return linhas.map(([estado, cidade, pessoas]) => ({ estado, cidade, pessoas }));
}

/** Há chave e projeto configurados? Sem isso o painel nem tenta a rede. */
const estaConfigurado = () => Boolean(posthogReadKey && posthogProjectId);

/**
 * As cinco consultas, em SEQUÊNCIA e não em `Promise.all`.
 *
 * O limite do projeto é de 3 consultas simultâneas; cinco de uma vez entrariam
 * na fila do PostHog, que espera até 30 segundos antes de cancelar. Em série
 * são cinco idas rápidas, e o cache faz isso acontecer no máximo seis vezes
 * por hora.
 */
async function buscarTudo() {
	return {
		configurado: true,
		periodoEmDias: DIAS,
		lidoEm: new Date().toISOString(),
		visaoGeral: await lerVisaoGeral(),
		funilDaPagina: await lerFunilDaPagina(),
		marcos: await lerMarcos(),
		origens: await lerOrigens(),
		regioes: await lerRegioes(),
	};
}

/**
 * Tudo o que o painel mostra, numa leitura.
 *
 * ── Por que o cache guarda a PROMESSA, e não o resultado ──────────────────
 *
 * Guardando o resultado, duas aberturas do painel ao mesmo tempo passariam as
 * duas pelo teste do cache (nenhuma das duas o preencheu ainda), disparariam
 * DEZ consultas e escreveriam por cima uma da outra. Dez simultâneas contra um
 * limite de três é fila garantida, e o ESLint acusa isso como
 * `require-atomic-updates`.
 *
 * Guardando a promessa, a escrita acontece ANTES de qualquer `await`: a
 * segunda chamada encontra a mesma promessa em andamento e espera nela. Uma
 * ida à rede, dois atendidos.
 *
 * A falha não fica no cache. Sem o `catch` abaixo, um erro de rede ficaria
 * guardado por dez minutos e o painel insistiria em mostrá-lo mesmo depois de
 * a rede voltar.
 */
function lerAnalytics() {
	if (!estaConfigurado()) {
		return Promise.resolve({ configurado: false, periodoEmDias: DIAS });
	}

	if (cache && Date.now() - cache.em < CACHE_EM_MS) {
		return cache.promessa.then((dados) => ({ ...dados, doCache: true }));
	}

	const promessa = buscarTudo();
	cache = { em: Date.now(), promessa };

	promessa.catch(() => {
		// Só se ninguém tiver substituído o cache nesse meio-tempo.
		if (cache?.promessa === promessa) cache = null;
	});

	return promessa.then((dados) => ({ ...dados, doCache: false }));
}

/** Só para os testes: o cache é de módulo e sobreviveria entre eles. */
function limparCache() {
	cache = null;
}

module.exports = { lerAnalytics, limparCache, estaConfigurado };
