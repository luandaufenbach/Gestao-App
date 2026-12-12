# Conteúdo gestaoApp

Tudo segue o design system do app: Outfit nos títulos, Plus Jakarta Sans no
corpo, Cobalt #2E44F0 nas ações, Zest #D4F55A só nas vitórias, canvas Cloud.
Os PNG já saem no tamanho certo — não redimensione nem passe por filtro.

## Os sete posts

| # | Pasta | O que é | Vende |
| --- | --- | --- | --- |
| 01 | `post-01-carrossel-a-fatura-que-engana` | 5 slides, 1 com iPhone | núcleo (grátis) |
| 02 | `post-02-carrossel-lancar-em-segundos` | 5 slides, 2 com iPhone | núcleo (grátis) |
| 03 | `post-03-carrossel-meta-nao-e-desejo` | 4 slides, 1 com iPhone | núcleo (grátis) |
| 04 | `post-04-carrossel-o-mes-inteiro` | 5 slides, 3 com iPhone | núcleo (grátis) |
| 05 | `post-05-carrossel-o-banco-e-um-retrovisor` | 4 slides, 1 com iPhone | núcleo (grátis) |
| 06 | `post-06-carrossel-o-que-nao-fazemos` | 3 slides | confiança |
| 07 | `post-07-carrossel-projecao-pro` | 4 slides, 3 com iPhone | **Pro (pago)** |
| 08 | `post-08-carrossel-por-dentro-do-app` | 5 slides, 3 com iPhone | núcleo (grátis) |

Carrosséis e post único: PNG 1080×1350, prontos.
Overlays de vídeo: PNG 1080×1920 com fundo transparente.
Cada pasta tem `legenda.txt` com texto e hashtags.

## Calendário sugerido — quatro semanas

| Semana | Terça | Sexta |
| --- | --- | --- |
| 1 | **01** carrossel da fatura | **06** o que não fazemos |
| 2 | **02** vídeo do lançamento | **03** carrossel de metas |
| 3 | **05** carrossel do retrovisor | **04** vídeo do mês inteiro |
| 4 | **07** vídeo da projeção | repique do 01 em stories |

Dois por semana sustenta. Sete numa semana e nada por vinte dias, não.

Comece pelo **01**: ensina algo que a pessoa não sabia e que incomoda. Post que
ensina é post que salva, e salvamento é o sinal que mais empurra alcance hoje.

O **06** vem cedo de propósito. Perfil novo não tem prova social nenhuma, e
admitir uma limitação compra mais confiança que qualquer elogio a si mesmo.

## Grátis e pago — a linha que não pode borrar

O paywall do app protege duas rotas: a projeção de caixa e os relatórios de 3 a
12 meses. Ele é ligado por variável no painel do Render, fora do repositório, e
pode mudar de estado.

Por isso os posts 01 a 06 **nunca citam recurso pago** e podem dizer "comece de
graça" sem risco. O 07 é o único que fala de Pro, com preço, e nele a palavra
"grátis" não aparece em lugar nenhum.

Se um dia o paywall mudar, só o 07 precisa ser revisto.

## Antes de rodar anúncio

Espere ter pelo menos quatro posts no ar. Perfil vazio recebendo tráfego pago
queima dinheiro: a pessoa clica, chega num perfil sem nada e vai embora sem
seguir e sem baixar.

E quando rodar: o **07 não vai para público frio**. Ele mostra preço, e preço
para quem não sabe o que é o produto espanta. Guarde-o para retargeting.

## A conta de gravação

Os três vídeos precisam de gravação de tela do app real, que só você pode fazer.
Antes de gravar o primeiro, **crie uma conta só para isso**, com lançamentos
plausíveis.

Não é frescura: gravar com a sua conta publica seu salário, seus gastos e seus
hábitos para sempre. Dez minutos de trabalho resolvem para todos os vídeos
daqui pra frente — e o post 07, que mostra projeção, é o mais exposto de todos.

## Para editar e gerar de novo

O conteúdo de cada slide está em `_fonte/*.html`. Edite o texto direto no HTML e
rode:

```
chrome --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=1080,1350 --screenshot=saida.png arquivo.html
```

Para overlays: `--window-size=1080,1920` mais
`--default-background-color=00000000`, que é o que mantém o fundo transparente.

## A pasta `_telas`

São capturas do app **rodando de verdade**, em 1170×2532 (retina 3x), feitas
contra uma conta de demonstração com dados fictícios. Nenhum dado real foi
usado, e o servidor da demonstração nunca toca o banco de produção — ele usa um
MongoDB em memória e não lê a variável `MONGO_URI`.

A conta é a do `backend/scripts/demoServer.js`: Marina Alves, quatro meses de
histórico, cartão que fecha dia 1 e vence dia 8, uma meta com aportes mensais e
uma compra em 10 parcelas que se estende até agosto de 2027.

Para gerar de novo:

```
cd backend && node scripts/demoServer.js
cd frontend && npm run dev -- --port 5174
```

E entre com marina@exemplo.com / demo12345.

**Atenção ao PostHog:** o `frontend/.env` tem a chave de produção. Antes de
clicar pelo app em desenvolvimento, crie um `frontend/.env.local` com
`VITE_POSTHOG_KEY=` vazio, senão o clique de teste vira evento no funil real.

## A regra da clareza

Quem vê o anúncio não conhece o produto. Por isso **todo carrossel diz o que o
gestaoApp é antes de defender qualquer tese** — nada de abrir com uma ideia
abstrata e só explicar o produto no fim.

Na prática: o primeiro slide é uma frase que um estranho entende sozinho, e o
slide do meio mostra a tela do app provando a frase. Se um slide não passa no
teste "alguém que nunca ouviu falar entende isto?", ele é reescrito.

## A carcaça de iPhone

Está em `_fonte/base.css`, na seção `.iphone`. Tela de 352×762 — razão 0,462, a
mesma do iPhone de 390×844 — com ilha dinâmica, barra de status e botões
laterais.

As capturas do app são gravadas em **390×789**, e não em 390×844, de propósito:
os 55px que faltam viram a barra de status na moldura. Se gravar em 844, a ilha
dinâmica cobre o cabeçalho do app.

Duas armadilhas já encontradas, se for recapturar:

- O backend só libera CORS para a origem `localhost:5174`. Se o Vite subir em
  outra porta, o `/auth/me` morre no preflight, o app limpa o token e você
  captura a tela de login sem perceber. Confira a porta antes.
- O `--window-size` do Chrome headless **não** define a largura de layout da
  página. Use controle de viewport de verdade (o script em `shot/`), senão o
  conteúdo sai cortado na direita.

## Como os vídeos foram feitos

Não são maquete nem montagem: é o app rodando contra a conta de demonstração,
dirigido automaticamente, gravado em 1080x1920 dentro da carcaça de iPhone.

No vídeo 02 a despesa é lançada de verdade — tipo, categoria, valor, descrição,
salvar. O saldo na tela cai de R$ 5.920,90 para R$ 5.833,50, exatamente os
R$ 87,40 lançados. O que o vídeo afirma, o app faz.

Os scripts ficaram em `shot/` no diretório de trabalho temporário: `gravar.js`
(o gravador) e `roteiros.js` (os passos de cada vídeo). Precisam de **ffmpeg**
no sistema e de `puppeteer-core`.

### Duas armadilhas da gravação

- **Verifique que a ação deu certo antes de anunciar que deu.** A primeira
  versão do vídeo 02 mostrava a cartela "Pronto, já entrou" por cima de um
  formulário travado no erro "Informe uma descrição". O gravador agora espera o
  modal fechar e aborta a gravação se ele não fechar.
- **A página de gravação mora na mesma origem do app.** Ao procurar o iframe,
  é preciso excluir o `mainFrame`, senão você dirige a própria moldura em vez
  do aplicativo.

## Ordem de publicação

O primeiro post é o **08**, e ele vai fixado no perfil.

A razão é que uma conta nova não tem contexto nenhum. Quem cai no perfil lê o
post de cima como se fosse a descrição do produto, e o 08 é o único que faz as
duas coisas ao mesmo tempo: diz em uma frase o que o app é — "um app para
controlar o seu dinheiro" — e mostra três telas reais provando. Os outros seis
abrem com uma premissa, o que só funciona para quem já sabe do que se trata.

A ordem sugerida, e o porquê de cada posição:

| Ordem | Post | Papel |
| --- | --- | --- |
| 1 | 08 — por dentro do app | O que é. Fixado no perfil. |
| 2 | 06 — o que não fazemos | O que **não** é. Trava a objeção de privacidade cedo. |
| 3 | 01 — a fatura que engana | O insight mais compartilhável do conjunto. |
| 4 | 02 — lançar em segundos | Prova de esforço: mostra o saldo mudando. |
| 5 | 05 — o banco é um retrovisor | Compara com o que a pessoa já usa. |
| 6 | 03 — guardar o que sobra | Amplia para metas. |
| 7 | 04 — o mês inteiro | Aprofunda o que o 08 só apresentou. |
| 8 | 07 — projeção (Pro) | Só depois de haver público. Não é peça para público frio. |

O espaçamento não é decorativo. Três posts usam a tela do dashboard (04, 05 e
08) e dois usam a de faturas (01 e 08); a ordem acima separa cada repetição por
pelo menos um post, para o feed não parecer o mesmo print três vezes.

O **07 fica por último de propósito**. Ele é a única peça que fala de preço, e
peça de preço para quem nunca ouviu falar do produto queima o público. Use-o
como retargeting, quando já houver gente seguindo.

### O slide de fecho se repete em seis posts

É de propósito — a mesma cartela azul com `gestaoapp.app.br` cria reconhecimento.
Mas por isso mesmo não publique dois carrosséis no mesmo dia: o último quadro
seria idêntico duas vezes seguidas na grade.

## O padrão visual das peças

As peças saem de `_fonte/insta.css`, que foi reescrito a partir do design system
do projeto, não de CSS improvisado. Três regras valem para qualquer peça nova:

**Nada de fundo quase-preto.** O `#141823` some dentro da interface escura do
Instagram — a peça fica sem borda e parece print cortado. Momento de marca usa
o "fluted-glass sky" do sistema (`bg-sky.png`), ou cobalt sólido.

**Zest só sobre azul.** O sistema reserva zest para vitória, 4% do uso, e o par
de acento é cobalt sobre claro / zest sobre azul. Zest sobre fundo escuro está
fora do padrão.

**O conteúdo ocupa o quadro.** Slide de texto centraliza e preenche; slide com
celular põe o cabeçalho em cima e deixa o aparelho sangrar pela base. O que não
pode é a peça terminar em vazio enquanto a vizinha vai até a borda — lado a lado
elas parecem de tamanhos diferentes.

O aparelho tem 500px de largura (eram 374). A tela do app ficou 34% maior, que
era o problema de legibilidade: em 374px o texto dentro do app não se lia.

### Conferência automática

Três scripts rodam sobre os 35 slides antes de publicar, e nenhum deles confia
no olho:

| O que mede | Como |
| --- | --- |
| Margem segura | caixa de cada linha de texto no DOM, limite 88px |
| Quebra de linha | linhas reais contra os `<br>` que o texto pede; reduz o corpo até bater |
| Colisão vertical | folga entre o fim do texto e o topo do aparelho |

O estouro do endereço no slide de fecho (ia até 1043px, com limite em 992) só
apareceu porque foi medido.

## Foto de perfil

`_perfil/avatar-cobalt.png`, 1080×1080.

O design system diz textualmente que **não existe logo do gestaoApp** — a marca
é só o wordmark em Outfit SemiBold. O avatar é o par "gA" derivado dele, que
repete a assinatura do wordmark (g minúsculo, A maiúsculo), em cobalt sólido.
Centralizado medindo a caixa real da tinta: o descendente do "g" joga o conjunto
para baixo, então o centro geométrico não é o óptico.

Se um dia existir um símbolo de marca de verdade, ele substitui isto.
