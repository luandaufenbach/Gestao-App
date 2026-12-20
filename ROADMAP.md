# Roteiro

Ordem de implementação até o produto sustentar tráfego pago e assinatura.
Cada item traz o critério de aceite e o agente responsável.

As estimativas são grosseiras e servem para ordenar, não para prometer data.

---

## Estado atual

Marcação lida do código e do histórico de commits, não de um teste de aceite
rodado agora. Onde diz "falta configurar", o código está pronto e o que falta é
uma conta ou uma chave fora do repositório.

O 0.2 é o único item desta lista com **aceite exercido contra produção**: em
02/12/2026 uma senha foi perdida e recuperada de ponta a ponta pelo app, com
e-mail entregue pelo Resend. Os outros continuam marcados por leitura de código.

O 0.3 PARECIA depender só disso, e não dependia — esta linha dizia antes que
faltava "um teste de cinco minutos". O envio sempre funcionou; quebrado estava
o outro lado do fio. `/verify-email` não era uma rota declarada no router, então
o link do e-mail caía no `catch-all`, era redirecionado para `/dashboard` e o
token ia embora sem ser usado: parecia ter dado certo e não gravava nada.

Sobreviveu escondido justamente pelo desenho descrito acima — como nenhuma rota
da API recusa requisição por falta de verificação, nada quebrava visivelmente
quando o estado não era gravado. E o frontend nunca lia `emailVerified`, então
quem não confirmasse também nunca ficava sabendo que havia algo pendente.

Rota, tela e aviso na interface foram ligados em 02/12/2026, exercidos
localmente de ponta a ponta — inclusive link cortado, token repetido e reenvio —
e confirmados em produção no mesmo dia, com um cadastro real.

O domínio `gestaoapp.app.br` foi comprado em 01/12/2026 e está **no ar**, com o
DNS na Cloudflare e TLS emitido pelo Render nos três nomes (raiz, `www` e
`api`). O Registro.br cria todo domínio novo com `v=spf1 -all`, MX nulo e DMARC
`p=reject`, declarando que o domínio não envia nem recebe e-mail. Esses três
**ficaram como estavam**, ao contrário do que esta linha dizia antes: o Resend
pede tudo em subdomínio (`resend._domainkey`, `rsend` e `send`), o DKIM assina
com `d=gestaoapp.app.br` e é o alinhamento do DKIM que satisfaz o `p=reject`.
Não houve registro a remover.

| #         | Item                                     | Estado                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0.1       | Sair do plano gratuito do Render         | **feito e verificado em produção** (02/12/2026) — `0.5c-512mb`; 22 min ocioso e a instância não dormiu (452ms na volta, uptime contínuo)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 0.2       | Recuperação de senha por e-mail          | **feito e verificado em produção** (02/12/2026)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 0.3       | Verificação de e-mail no cadastro        | **feito e verificado em produção** (02/12/2026)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 0.4       | Monitoramento de erro (Sentry)           | **feito e verificado em produção** (04/12/2026) — o log do deploy diz `Monitoramento de erro: ativo`, que é a prova de que o DSN chegou à instância e não só ao painel; corpo da requisição e `Authorization` nunca saem (4 testes). `scripts/testSentry.js` confere o DSN sem expô-lo no shell                                                                                                                                                                                                                                                                                                                                    |
| 0.5       | Analytics de funil                       | **feito e verificado** (04/12/2026) — chave no `.env` e no Render; o pedaço do `posthog-js` só entra no bundle quando ela existe, e passou a aparecer no build (74 entradas no precache, contra 73). Eventos chegando ao painel. `/reset-password?token=…` chega lá como `/reset-password`, **sem o token**. Autocapture, heatmap, web vitals, surveys e gravação de tela travados em código, e não só desmarcados no painel                                                                                                                                                                                                       |
| 0.6       | LGPD: exportar e excluir conta           | feito                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 0.7       | Termos de uso e política de privacidade  | telas feitas e **preenchidas** — responsável, contato e vigência no lugar, zero marcadores. Em 06/12/2026 os dois textos foram alinhados ao 2.x: Asaas declarado como operador, CPF dito com precisão, direito de arrependimento (art. 49 do CDC) escrito. Falta só a revisão jurídica                                                                                                                                                                                                                                                                                                                                             |
| 0.8       | Zerar `npm audit`                        | **refeito em 04/12/2026** — a nota anterior tinha envelhecido: avisos novos trouxeram 1 crítica e 1 alta em CADA pacote, sendo as que importavam `mongoose` (bypass de `sanitizeFilter` e prototype pollution, dependência direta do backend) e `dompurify` (via `posthog-js`, que agora roda no navegador de todo visitante). Depois do `npm audit fix`: 0 críticas e 0 altas nos dois. Restam 4 + 4 moderadas, que só sairiam rebaixando `vite-plugin-pwa` — não vale. **Este item não fica "feito" para sempre:** o número muda sozinho quando um aviso novo é publicado, sem ninguém tocar no código. Reconferir a cada deploy |
| 0.9       | Refresh token com revogação              | feito — acesso de 15 min, sessão de 30 dias revogável, com rotação                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 0.10      | Backup do Mongo com restauração testada  | **feito** — tarefa diária "Gestao App - backup diario" (12:00, `StartWhenAvailable`), verificada rodando; retenção de 30 dias dentro do próprio script; restauração já provada em banco separado. Ressalva honesta: depende da máquina ligada, não é cron em nuvem                                                                                                                                                                                                                                                                                                                                                                 |
| 0.11      | Página de entrada pública                | **feito** — `/` deixou de redirecionar para o login; projeção interativa no topo, painel do app com dados de exemplo e os CTAs em `/login?mode=register`                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 1.1       | Projeção de caixa futura                 | feito                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 1.2       | Relatórios de 3 a 12 meses               | feito                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 1.3       | Tokens, fontes e ícones do design system | feito                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 1.4       | Telas migradas, uma a uma                | feito — nenhum dos 32 `.vue` tem classe utilitária do Tailwind em `class=`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 1.5       | Onboarding do primeiro uso               | feito — guia de 3 passos acima dos cards, some no primeiro lançamento                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 1.6       | Lançamento rápido no celular             | feito — abre com a data de hoje, foco no valor e teclado decimal; os 5 campos cabem sem rolar                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 1.7       | Metas mostram a reserva inteira          | feito — total, com destino e sem destino, e resgate a partir da própria meta                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 2.1       | Planos e estado de assinatura no `User`  | feito                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 2.2       | Gateway de pagamento com Pix             | **feito e homologado em produção** em 08/12/2026 — assinatura criada, Pix pago de verdade, webhook entregue e acesso liberado sozinho. A exclusão de conta já cancela a recorrência no provedor antes de apagar os dados                                                                                                                                                                                                                                                                                                                                                                                                           |
| 2.3       | Paywall por middleware                   | feito — interface trata o 402 e tem tela de planos; falta só ligar `PAYWALL_ENABLED`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 2.4       | Cortesia a quem é anterior ao paywall    | código feito e **desligado por decisão** de 08/12/2026: só quem paga tem acesso. Ver a nota ao fim da Fase 2                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 2.5       | Momento de conversão                     | feito — convite ao voltar um mês que tem lançamentos                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 3.1 a 3.3 | —                                        | **pendente**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 3.4       | Detecção de assinaturas recorrentes      | feito — fica no grátis                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 4.1       | PWA instalável                           | feito                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 4.2 a 5.x | —                                        | **pendente**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

### Como o trabalho é distribuído

O que pode correr em paralelo é o que não disputa arquivo. Hoje: 0.7, 0.8 e 1.2
são independentes entre si — 0.7 e 1.2 só se encostam no `frontend/src/router/index.js`,
onde cada um acrescenta uma rota.

O **1.4 terminou**: nenhuma tela mistura mais o visual antigo com o novo. Por isso
é ele que gera conflito, não quem vier depois. Quem criar tela nova nasce direto nos tokens; quem
encostar num arquivo já migrado tem que escrever na linguagem nova, não em
Tailwind cru — foi o que aconteceu no `GoalsCard.vue`, onde a quebra do total
guardado chegou em Tailwind e teve que virar `.goals__totalSplit`.

A Fase 2 não começa antes de duas decisões que não são técnicas: qual gateway e
o que fica de graça.

---

## Fase 0 — Antes de gastar o primeiro real em anúncio

Nada aqui é funcionalidade. É o que impede a verba de anúncio de ser desperdiçada.

| #    | Item                                    | Aceite                                                                                                | Agente                           |
| ---- | --------------------------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------- |
| 0.1  | Sair do plano gratuito do Render        | Primeira requisição depois de horas parado responde em menos de 2s                                    | —                                |
| 0.2  | Recuperação de senha por e-mail         | Usuário sem acesso recupera a conta sozinho; token expira e é de uso único                            | `backend-api` + `seguranca-lgpd` |
| 0.3  | Verificação de e-mail no cadastro       | Conta não verificada não acumula dados por mais de 7 dias                                             | `backend-api`                    |
| 0.4  | Monitoramento de erro (Sentry)          | Erro 500 em produção chega notificado com stack e usuário afetado                                     | `backend-api`                    |
| 0.5  | Analytics de funil                      | Dá para responder: de 100 cliques no anúncio, quantos cadastram e quantos lançam a primeira transação | `frontend-vue`                   |
| 0.6  | LGPD: exportar e excluir conta          | Usuário baixa os próprios dados em JSON e apaga a conta sem abrir chamado                             | `seguranca-lgpd`                 |
| 0.7  | Termos de uso e política de privacidade | Links acessíveis antes do cadastro                                                                    | —                                |
| 0.8  | Zerar `npm audit`                       | 0 vulnerabilidades altas nos dois pacotes                                                             | `seguranca-lgpd`                 |
| 0.9  | Refresh token com revogação             | Token de acesso curto, sessão renovada sem novo login e revogada no logout                            | `seguranca-lgpd`                 |
| 0.10 | Backup do Mongo com restauração testada | Backup automático ativo e uma restauração já executada em banco separado                              | —                                |
| 0.11 | Página de entrada pública               | Visitante sem conta entende o que o app faz e cria conta sem passar por formulário de senha           | `frontend-vue`                   |

**O 0.1 vem primeiro.** Hoje a aplicação dorme e a primeira visita espera cerca de
50 segundos. Anúncio que cai em tela parada perde o visitante antes de qualquer
funcionalidade existir.

**O 0.11 nasceu de um buraco que nenhum item cobria.** Os dez primeiros itens
preparam a infraestrutura para receber tráfego pago, mas `/` redirecionava para
`/dashboard` — e o guard mandava quem não tinha sessão para `/login`. O anúncio
mais bem feito do mundo entregaria o visitante a um formulário pedindo a senha
de uma conta que ele não tinha. Não adianta a instância não dormir (0.1) se a
tela que ela serve rápido é a errada.

**Já coberto, não vira item.** O limite de tentativas no login, no cadastro e na
recuperação existe (`authLimiter`, 10 por 15 minutos em `routes/auth.js`), e a
exclusão da conta com os dados é o 0.6.

**O 0.9 e o 0.10 eram o que faltava de segurança, e os dois estão feitos.** O
0.10 era o mais urgente porque já existem dados financeiros de gente real no
Atlas e não havia cópia nenhuma — e o aceite exigia a restauração executada, não
só o backup ativado, porque backup que nunca foi restaurado é crença. **Uma
linha anterior daqui dizia que ele "não depende de código": dependia.** Faltava
a retenção; sem ela a cópia vira um acúmulo indefinido de dado pessoal de gente
que talvez já tenha pedido exclusão.

**O 0.9 troca um prazo ruim nos dois sentidos.** O JWT de hoje vale sete dias:
token roubado continua válido por uma semana sem revogação possível, e quem não
foi roubado é deslogado a cada sete dias. Acesso curto com renovação resolve os
dois lados, e é pré-requisito para cobrar — a partir do 2.x existe dado de
pagamento atrás dessa sessão.

### Primeiro teste pago — como ler, decidido em 14/12/2026

A campanha de lançamento (Instagram/Feed, Post 08 impulsionado) termina em
**20/12/2026**. Esta seção existe para que a leitura do resultado não dependa
de ninguém lembrar do que foi combinado.

**O que o 0.5 não cobria.** Entre o `$pageview` e o `cadastro_concluido` não
havia evento nenhum. Com 27 visitas pagas e zero cadastros, não dava para
separar "ninguém se interessou" de "ninguém chegou a ver a oferta" — que pedem
conserto em lugares opostos da página. Daí os três eventos abaixo.

| evento              | propriedades     | o que responde        |
| ------------------- | ---------------- | --------------------- |
| `secao_vista`       | `secao`, `ordem` | até onde leu          |
| `cta_clicado`       | `posicao`        | quis, e de que altura |
| `calculadora_usada` | nenhuma          | mexeu na projeção     |

A calculadora saiu da página em 20/12 e `calculadora_usada` não dispara mais.
No lugar entraram dois eventos na tela de cadastro, que era o buraco: entre
`cta_clicado` e `cadastro_concluido` não havia nada, e 9 pessoas sumiram ali.

| evento             | propriedades           | o que responde               |
| ------------------ | ---------------------- | ---------------------------- |
| `cadastro_tentado` | nenhuma                | chegou a enviar o formulário |
| `cadastro_falhou`  | `motivo` (código HTTP) | o servidor recusou           |

`motivo` leva o código e nunca a mensagem: o texto de validação pode conter o
e-mail digitado, e isso não vai para analytics.

**O mapa da landing durante o teste de dezembro**, na ordem em que `ordem`
numerava. É por esta tabela que se lê qualquer número desta seção:

| 1       | 2              | 3             | 4               | 5        | 6       | 7         | 8            |
| ------- | -------------- | ------------- | --------------- | -------- | ------- | --------- | ------------ |
| `heroi` | `sem-planilha` | `privacidade` | `quatro-coisas` | `fatura` | `preco` | `duvidas` | `fechamento` |

**O mapa VIGENTE**, depois da remontagem de 20/12. São sete, e `fatura` subiu
da 5ª para a 2ª:

| 1       | 2        | 3             | 4               | 5       | 6         | 7            |
| ------- | -------- | ------------- | --------------- | ------- | --------- | ------------ |
| `heroi` | `fatura` | `privacidade` | `quatro-coisas` | `preco` | `duvidas` | `fechamento` |

Os quatro CTA ficam em `topo` e `hero` (seção 1), `preco` (seção 5) e `final`
(seção 7).

**Número de dezembro não se compara com número de janeiro sem traduzir a
`ordem` primeiro.** "Chegou à 5" queria dizer `fatura` e agora quer dizer
`preco`.

**Leia por `max(ordem)` por pessoa, nunca por contagem de cada seção.** Num
flick de celular o `IntersectionObserver` perde entrada e uma seção do meio
pode não disparar; pelo máximo isso não importa, porque ter visto a 6ª prova
que passou da 5ª. Contagem por seção subestima as do meio.

**A amostra.** Sobraram R$ 118,68 de R$ 150, a R$ 0,85 por visita: **~140
visitas** até 20/12. Os eventos só contam a partir de 15/12 — as 37
visualizações anteriores não têm mapa.

**As linhas**, contra essas ~140 visitas:

|              | `cta_clicado` | `secao_vista` | `calculadora_usada` |
| ------------ | ------------- | ------------- | ------------------- |
| não acontece | ≤ 2           | ≤ 2           | ≤ 2                 |
| acontece     | ≥ 14          | ≥ 14          | ≥ 14                |

O piso de 2 é derivado: com 140 visitas, observar 2 ou menos tem ~2,5% de
chance se a taxa real fosse 5%. O corte de 14 (10%) é proposta, não referência
de mercado — não existe base histórica destes eventos para derivar melhor.

**O que cada combinação decide:**

| leu  | clicou | está quebrado        | mexer em                             |
| ---- | ------ | -------------------- | ------------------------------------ |
| ≤ 2  | ≤ 2    | ninguém viu a oferta | anúncio: criativo, promessa, público |
| ≥ 14 | ≤ 2    | leram e não quiseram | a oferta e o texto                   |
| ≥ 14 | ≥ 14   | travaram no cadastro | o formulário de criar conta          |
| ≤ 2  | ≥ 14   | converteram sem ler  | nada — a página é longa demais       |

A última linha não é absurda: o CTA do herói fica acima da dobra, e a página
tem 8,8 telas num aparelho de 375×812.

**Nenhuma linha decide sobre cadastro, e isso é deliberado.** A base real é 1
cadastro — o outro que aparecia no histórico foi um teste em `localhost`, hoje
excluído pelo filtro de contas de teste do PostHog. Com essa base, 140 visitas
não separam um funil que funciona de um quebrado: seriam precisas ~230, mais
do que o orçamento. A pergunta que o teste responde não é "continuar?", é
"qual dos quatro consertar primeiro?".

**Duas correções de medição que valem para sempre:**

- Tráfego de `localhost` entrava no funil de produção. O filtro de contas de
  teste agora exclui, com expressão à prova de nulo — evento de backend não
  tem `$host`, e um filtro ingênuo derrubaria o `assinatura_paga` em silêncio.
- A Meta renderiza o destino do anúncio a partir dos data centers dela
  (Luleå, Clonee, Forest City, Prineville), com UA de navegador real e a UTM
  da campanha. São ~13% da contagem paga. Desconte antes de ler.

**Não mexer na campanha até 20/12.** Alterar criativo, público ou orçamento no
meio invalida a contagem.

---

### Primeiro teste pago — o resultado, lido em 20/12/2026

R$ 140,36 de R$ 150. Alcance 10.802, **390 visualizações da página** a R$ 0,36
cada — quase o triplo das ~140 visitas que a seção acima projetava, porque a
visita saiu a R$ 0,36 e não a R$ 0,85. O denominador veio maior que o
planejado, então a leitura é mais forte, não mais fraca.

O PostHog contou 374 pessoas em `instagram/cpc`, **366 delas no Brasil**. O
desconto de ~13% de data center da Meta que a seção acima manda aplicar NÃO se
repetiu: foram 8 pessoas fora do país, 2,1%. Aplicar os 13% às cegas teria
tirado 40 visitas reais da conta — o desconto se confere, não se assume.

**O funil, sobre as 366:**

|                               | pessoas |
| ----------------------------- | ------- |
| abriram a página              | 366     |
| rolaram além da primeira tela | 127     |
| passaram da metade            | 55      |
| chegaram no preço (seção 6)   | 35      |
| leram até o fim               | 14      |
| chegaram em `/login`          | 9       |
| criaram conta                 | **0**   |

**Contra as linhas fixadas em 14/12:**

| evento              | linha | real                 |                         |
| ------------------- | ----- | -------------------- | ----------------------- |
| `secao_vista`       | ≥ 14  | 55                   | acontece                |
| `cta_clicado`       | ≥ 14  | 4 pessoas, 6 eventos | nem uma coisa nem outra |
| `calculadora_usada` | ≥ 14  | 0                    | não acontece            |

Pela tabela de decisão: **leram e não quiseram** — mexer na oferta e no texto.

**O que o teste provou, e é o que ele valeu.** 366 visitas, zero cadastros.
Pela regra de três, o teto de 95% para a taxa de cadastro é **0,82%**. Todo o
planejamento foi feito em cima de 4,88%, a taxa dos 41 visitantes orgânicos. A
chance de ver zero cadastro em 366 visitas, se a taxa real fosse 5%, é de ~7
em 1 bilhão; 1% está rejeitado com ~97% de confiança.

**A taxa do tráfego orgânico não transfere para o tráfego pago frio.** É a
conclusão forte do teste, e ela derruba a base de todos os cálculos de custo
por cliente feitos até aqui. Quem chega por busca ou indicação já quer; quem
chega por anúncio foi interrompido.

**Dois defeitos de medição que o teste revelou:**

- `entrar_clicado` fechou a campanha em ZERO, e isso era mentira. O evento
  existia só no herói; o topo e o rodapé tinham, cada um, a SUA cópia crua do
  `RouterLink`, sem evento nenhum. É daí que vem a diferença entre 9 pessoas
  em `/login` e 4 `cta_clicado`: metade entrou pela porta não instrumentada.
  Corrigido em 20/12 — um componente só, com `posicao`, nos três lugares.
- Uma pessoa disparou `cta_clicado` três vezes em 0,26 s. Isso não é defeito
  de evento: é alguém batendo no botão porque nada visível aconteceu.

**O que o teste NÃO decide.** Com 9 pessoas chegando ao cadastro e nenhuma
terminando, não dá para separar "formulário quebrado" de "amostra pequena":
se a conclusão real fosse 30%, ver 0 em 9 ainda teria 4% de chance. O número
aponta onde olhar primeiro; não prova o defeito.

**Decidido: não recarregar a verba na página atual.** Outros R$ 150 contra o
mesmo texto comprariam o mesmo teto de 0,8% com mais casas decimais. A próxima
verba só depois de refazer a landing e a tela de cadastro.

### O que foi refeito, em 20/12

**A tela de cadastro abria no formulário errado.** Sem `mode` na URL ela abria
em ENTRAR, pedindo a senha de uma conta que não existia, para gente que tinha
acabado de chegar de um anúncio. Agora, se o aparelho nunca entrou, ela abre em
CRIAR CONTA. A leitura do `localStorage` é protegida porque ele LANÇA em
navegador embutido de aplicativo — que é de onde veio o tráfego inteiro.

**A landing passou a liderar pela fatura.** Era "Você sabe quanto ganha / Sabe
quanto ainda vai sair?", uma pergunta genérica de app de finanças. Agora é
"Comprou em janeiro / Cai na fatura de fevereiro", que é a única coisa que o
app faz e nenhum concorrente faz igual.

**A calculadora saiu.** Zero usos em 366 visitas. Ela ocupava a primeira tela
pedindo quatro números a quem tinha acabado de tocar num anúncio. No lugar
ficou um painel estático mostrando a fatura PRONTA, com as compras de janeiro
dentro da fatura de fevereiro: mesma mensagem, esforço nenhum.

**A seção "Tudo num lugar só. Sem planilha." saiu.** O argumento é o que todo
concorrente diz, e gastava uma tela inteira antes de a página explicar o que o
produto faz de diferente. O painel de demonstração dela sobreviveu, ilustrando
as capacidades.

**O que isto NÃO conserta.** Nada disso foi testado contra tráfego pago ainda.
A hipótese é que o problema era a oferta e o texto, que é o que a tabela de
decisão apontou — não é fato. A próxima verba é que diz.

---

## Fase 1 — Valor visível antes do paywall

Precisa existir algo que justifique a cobrança no momento em que ela for ligada.

| #   | Item                       | Aceite                                                                                           | Agente                         |
| --- | -------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------ |
| 1.1 | Projeção de caixa futura   | Tela mostra quanto já está comprometido nos próximos 6 meses, somando parcelas e faturas futuras | `backend-api` + `frontend-vue` |
| 1.2 | Relatórios de 3 a 12 meses | Evolução por mês, comparativo por categoria e variação mês a mês                                 | `backend-api` + `frontend-vue` |

O 1.1 é o melhor retorno do roteiro inteiro: os dados **já existem** no banco. Uma
compra em 5x nasce como cinco transações datadas, e `invoiceCycle.js` já sabe em qual
fatura cada uma cai. Falta consulta e tela.

---

## Fase 1.5 — Design system

| #   | Item                                     | Aceite                                                                        | Agente          |
| --- | ---------------------------------------- | ----------------------------------------------------------------------------- | --------------- |
| 1.3 | Tokens, fontes e ícones do design system | Tokens CSS e fontes locais carregando; um componente base migrado             | `design-system` |
| 1.4 | Telas migradas, uma a uma                | Nenhuma tela mistura o visual antigo com o novo                               | `design-system` |
| 1.5 | Onboarding do primeiro uso               | Conta nova chega ao primeiro lançamento sem passar por tela vazia             | `frontend-vue`  |
| 1.6 | Lançamento rápido no celular             | Registrar um gasto no celular leva menos de 15 segundos, da abertura ao salvo | `frontend-vue`  |

A skill `gestaoapp-design` está em `.claude/skills/gestaoapp-design/`. Os componentes
dela são React; o projeto é Vue — o trabalho é portar padrão, não copiar arquivo.

Não bloqueia a Fase 0: cold start, recuperação de senha e monitoramento valem mais que
aparência. Mas vale **antes** de ligar o paywall — a tela de pagamento é onde o visual
vira conversão ou desistência.

---

## Fase 2 — Monetização

| #    | Item                                    | Aceite                                                                                                               | Agente                                                         |
| ---- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| 2.1  | Planos e estado de assinatura no `User` | Campo de plano, status e validade, com índice                                                                        | **feito**                                                      |
| 2.2  | Gateway de pagamento com Pix            | Assinatura criada, renovada e cancelada; webhook idempotente                                                         | **feito** — homologado em produção em 08/12/2026               |
| 2.2b | Exclusão de conta encerra a recorrência | Apagar a conta cancela a assinatura no provedor ANTES de apagar o `subscriptionId`; falha do provedor não apaga nada | **feito** em 06/12/2026                                        |
| 2.3  | Paywall por middleware                  | Recurso pago recusa com 402 e mensagem clara; recurso grátis continua aberto                                         | **feito** — falta só ligar `PAYWALL_ENABLED`                   |
| 2.4  | Cortesia a quem é anterior ao paywall   | Quem já usava não perde acesso de um dia para o outro, e sabe até quando                                             | **feito**, e **não será usado** — ver a nota ao fim desta fase |
| 2.5  | Momento de conversão                    | O convite ao Pro aparece quando o histórico torna o recurso útil, não antes                                          | `frontend-vue`                                                 |
| 2.6  | Táticas de preço na tela de planos      | Âncora, isca, preço quebrado e diluição aplicados; selo no anual sem afirmar popularidade                            | `frontend-vue` — ver a seção ao fim desta fase                 |

No Brasil, Pix é obrigatório. Asaas e Mercado Pago atendem; cartão recorrente sozinho
reduz muito a conversão.

### O que fica grátis — decidido

**Grátis é o presente; pago é o futuro e o passado.**

| Grátis                      | Pago                                                |
| --------------------------- | --------------------------------------------------- |
| Lançar transações, sem teto | Projeção de caixa (`GET /dashboard/projection`)     |
| Categorias, cartões e metas | Relatórios de 3 a 12 meses (`GET /reports/monthly`) |
| Dashboard do mês corrente   | Faturas de ciclos futuros                           |
| Fatura do ciclo atual       | Leitura do cupom fiscal, quando existir (3.1)       |

O raciocínio: o grátis entrega o hábito diário, que é o que prende; o pago entrega
a resposta que ninguém mais dá. A divisão também cai quase pronta no código — são
três endpoints distintos, não uma regra espalhada por controller.

**Nunca atrás do paywall**, aconteça o que acontecer com a assinatura: ler o próprio
histórico, exportar os dados e excluir a conta. Os dois últimos são direito do titular
pela LGPD (artigo 18), e cobrar por eles seria ilegal, não só feio. Isso vale com o
paywall ligado, desligado ou vencido, e não depende do 2.4.

O risco assumido: quem só quer anotar gasto nunca paga. É aceitável porque essa pessoa
não ia pagar em nenhum dos modelos, e de graça ela traz as outras.

### A cortesia do 2.4 não será usada — decidido em 08/12/2026

O 2.4 dá 60 dias de acesso pago a quem criou conta antes do paywall. O código está
pronto e testado (`backend/tests/paywallCortesia.test.js`) e **fica desligado**: só
quem paga tem acesso ao recurso pago, sem período de transição.

Não exige mudar código. `grandfatheredUntil()` começa com `if (!paywallStartsAt)
return null`, então basta deixar `PAYWALL_STARTS_AT` vazia e ligar `PAYWALL_ENABLED`.
O mecanismo fica no lugar, inerte, e a decisão se reverte preenchendo a data.

Quem não assinar perde, no instante em que o paywall subir, a projeção de caixa, os
relatórios de 3 a 12 meses e as faturas de ciclos futuros. Continua com tudo da coluna
"Grátis" acima, mais exportar e excluir a conta, que nunca entram no paywall.

O risco assumido: tirar recurso de quem já usava, sem transição, gera cancelamento e
reclamação. Está escrito aqui para que a cortesia desligada seja lida como escolha, e
não como esquecimento a ser "consertado".

---

### Táticas de preço — valores do projeto, decidido em 14/12/2026

Sete táticas conhecidas de precificação, registradas aqui para serem aplicadas
conforme a oportunidade aparecer — não de uma vez, e não todas. Cinco entram
como estão. Três entram mudadas, e o motivo de cada mudança está escrito junto,
porque decisão sem motivo volta a ser discutida daqui a três meses.

**Antes de tudo, a ordem.** Todas estas táticas agem sobre quem CHEGA na tela de
planos. Em 14/12/2026, da primeira campanha paga, 27 pessoas visitaram o site e
**nenhuma** abriu os planos. Mexer no preço antes de alguém ver o preço é
otimizar uma tela vazia. Isto é 2.6, depois que o funil entregar gente no
paywall — não antes.

| #   | Tática                        | Onde cai no gestaoApp                                                                         |
| --- | ----------------------------- | --------------------------------------------------------------------------------------------- |
| a   | Âncora de preço               | O tier caro da Fase 5 entra em cima, e os R$ 24,90 passam a ser lidos como o barato           |
| b   | Plano isca                    | O mensal já é a isca do anual: 12 × R$ 24,90 = R$ 298,80 contra R$ 179. Falta mostrar a conta |
| c   | Preço quebrado                | R$ 179 → R$ 177 lê como "cento e setenta". O mensal já é quebrado                             |
| d   | Preço diluído                 | R$ 179/ano = R$ 14,92/mês = **R$ 0,49 por dia**, ao lado do total, nunca no lugar dele        |
| e   | Selo no plano de maior margem | No anual: à vista, sem churn mensal e com menos taxa de gateway                               |
| f   | Teste grátis com cartão       | Possível, com ressalvas abaixo                                                                |
| g   | Taxas que aparecem no caminho | **Não entra**                                                                                 |

#### (e) O selo vai no anual — mas não escrito "Mais popular"

Destacar o plano de maior margem é prática normal e fica. O que não fica é a
palavra.

"Mais popular" é afirmação de fato sobre o que outros compradores fizeram. Se o
anual não for o mais vendido, é informação falsa sobre o produto — publicidade
enganosa pelo artigo 37 do CDC, e a frase está num site público, versionado,
fácil de conferir contra o próprio banco.

"Recomendado" e "Melhor custo-benefício" são opinião do vendedor, fazem o mesmo
serviço visual e não afirmam nada verificável. O selo chama a mesma atenção e
não dá a ninguém um print para reclamar. **Custo comercial da troca: zero.**

Se um dia o anual virar de fato o mais vendido, "Mais popular" passa a ser
verdade e pode ser usado. Aí é só uma consulta.

#### (f) Teste com cartão: a mecânica fica, a aposta no esquecimento não

Pedir cartão para liberar 7 dias é padrão de mercado e filtra curioso — fica
disponível como opção.

O que não entra no projeto é desenhar o cancelamento para falhar: esconder o
botão, exigir contato humano, não avisar antes da cobrança. No Brasil cancelar
precisa ser tão fácil quanto assinar, e esta regra já está do nosso lado no
2.2b, que cancela a recorrência no provedor antes de apagar qualquer coisa.
Um aviso por e-mail no sexto dia é o que separa "7 dias grátis" de armadilha.

**Ressalva de sequência, e esta é a que importa agora:** hoje a bio, a landing e
as oito legendas prometem "teste grátis, **sem cartão**". E o problema atual do
funil é zero cadastro em 27 visitas — ou seja, o topo. Exigir cartão agora
estreita ainda mais o topo e obriga a reescrever a promessa em todo lugar. Só
faz sentido quando o problema for qualidade do cadastro, e não falta dele.

#### (g) Taxa que aparece no caminho — não entra, e não é só por regra

Duas razões, e a segunda sozinha já resolve.

Primeira: assinatura plana não tem taxa para revelar. Não há entrega, serviço
nem embalagem. Inventar uma linha no checkout para depois "absorvê-la" seria
criar o problema para vender a solução.

Segunda: preço que cresce enquanto a pessoa avança é exatamente o que o artigo
31 do CDC proíbe — preço total, à vista, antes da decisão. É o tipo de coisa que
rende processo em app de delivery, e lá existe uma taxa real para justificar.

A prima legítima disso fica disponível: **adicional opcional**, com preço na
mesma tela do plano, somado na frente da pessoa. Isso é venda, não surpresa.

#### Risco assumido

Âncora, isca, preço quebrado e diluição movem a escolha de quem já decidiu
comprar. Nenhuma delas faz alguém querer o produto. Se a tela de planos continuar
recebendo zero visita, as sete juntas valem zero — e o trabalho que move o número
hoje está na Fase 0 e no 2.5, não aqui.

---

## Fase 3 — O diferencial

| #   | Item                                | Aceite                                                                           | Agente                      |
| --- | ----------------------------------- | -------------------------------------------------------------------------------- | --------------------------- |
| 3.1 | Leitura do QR code do cupom fiscal  | Foto do cupom vira compra com itens separados, após confirmação do usuário       | `fiscal-nfce`               |
| 3.2 | Fallback por OCR                    | Cupom cuja chave não resolve ainda gera um rascunho editável                     | `fiscal-nfce`               |
| 3.3 | Anti-duplicata por chave de acesso  | A mesma nota lançada duas vezes é recusada                                       | `fiscal-nfce` + `qa-testes` |
| 3.4 | Detecção de assinaturas recorrentes | App identifica cobranças mensais repetidas e mostra o total comprometido por mês | **feito**                   |

O 3.1 é a aposta. Ler a chave de acesso devolve a nota **item a item**: deixa de ser
"R$ 320 no mercado" e vira "R$ 47 em refrigerante no mês". Nenhum concorrente grande
faz isso hoje.

Risco a validar antes de construir: cada SEFAZ estadual tem portal próprio, não há API
federal única e gratuita, e raspagem quebra. **Faça uma prova de conceito com cupons
reais de um estado só antes de comprometer o roteiro.** Se a taxa de acerto não passar
de 80%, o recurso vira promessa quebrada e é melhor não vendê-lo.

---

## Fase 4 — Retenção

| #   | Item                        | Aceite                                                                       | Agente                           |
| --- | --------------------------- | ---------------------------------------------------------------------------- | -------------------------------- |
| 4.1 | PWA instalável              | App instala na tela inicial e abre sem barra do navegador                    | **feito**                        |
| 4.2 | Notificações push           | "Sua fatura fecha em 3 dias" chega no celular                                | `frontend-vue` + `backend-api`   |
| 4.3 | Alertas proativos           | Gasto acima da média e fatura prestes a fechar disparam aviso                | `backend-api`                    |
| 4.4 | Conta compartilhada (casal) | Duas contas enxergam o mesmo conjunto de lançamentos, com autoria preservada | `backend-api` + `seguranca-lgpd` |

Push é mais barato que WhatsApp para aviso iniciado pelo app, que é o caso de 4.3.
WhatsApp só compensa para mensagem iniciada pelo usuário.

O 4.4 mexe no escopo por usuário, que hoje é a garantia de isolamento entre contas.
Exige revisão de segurança dedicada, não é só um campo novo.

---

## Fase 5 — Tier caro

| #   | Item                           | Aceite                                                        | Agente        |
| --- | ------------------------------ | ------------------------------------------------------------- | ------------- |
| 5.1 | Open Finance (Pluggy ou Belvo) | Extrato sincroniza sozinho e concilia com lançamentos manuais | `backend-api` |

Custa por conexão ativa. Só faz sentido com assinatura já validada: é o recurso que
justifica o plano mais caro, não o que atrai o primeiro usuário.

---

## Ordem resumida

```
0.1 → 0.10 → 0.2 → 0.4 → 0.5 → 1.1 → 1.5 → 1.6 → 0.6 → 0.7 → 0.9 → 2.x → 3.1 → 3.4 → 4.x → 5.1
```

A projeção de caixa (1.1) entra antes da cobrança porque o paywall precisa ter o que
vender. O cupom fiscal (3.1) entra depois da cobrança porque é o recurso mais caro de
construir e o que mais pode falhar na validação.

O backup (0.10) subiu para o segundo lugar porque o risco já existe: há dados reais
no banco agora, e a ordem anterior o deixava para depois do anúncio. Feito em
02/12/2026, com 413 documentos de 11 usuários na primeira cópia.

O onboarding (1.5) e o lançamento no celular (1.6) entram depois do 1.1 e antes do
paywall. O motivo é o mesmo nos dois: tráfego pago que chega a um dashboard vazio, ou
a um formulário ruim no celular, não vira assinatura — e aí o 2.x cobra por um valor
que o usuário ainda não viu. Controle de gasto se faz no celular, na hora da compra;
se esse caminho for ruim, o resto do roteiro não é aproveitado.
