# Material de Instagram — onde isto parou

Última atualização: 12/12/2026.

Esta pasta tem o material de lançamento da conta `@gestaoapp` no Instagram:
oito carrosséis prontos para publicar, a foto de perfil, as legendas com texto
alternativo, e as ferramentas que conferem as peças antes de subir.

Nada aqui é maquete. Todas as telas de celular são capturas do app rodando,
feitas contra o `backend/scripts/demoServer.js`, que sobe o produto inteiro
contra um banco em memória com uma conta fictícia povoada pela própria API.

## Estado

| | |
| --- | --- |
| Carrosséis prontos | 8 (35 imagens, todas 1080×1350) |
| Foto de perfil | `_perfil/avatar-cobalt.png`, 1080×1080 |
| Legendas + texto alternativo | um `publicar.txt` por post |
| Publicado até agora | post 08, **com as imagens antigas** |

O post 08 que está no ar saiu antes da revisão visual. As imagens no perfil são
a versão velha; as desta pasta são a nova. O Instagram não troca imagem de
carrossel publicado — para subir esta versão é preciso apagar aquele post e
publicar de novo.

## Decisões já tomadas

Para não reabrir o que já foi resolvido:

**O post 08 é o primeiro, e vai fixado no perfil.** Uma conta nova não tem
contexto; quem cai no perfil lê o post de cima como se fosse a descrição do
produto. O 08 é o único que diz em uma frase o que o app é e mostra três telas
reais provando. A ordem completa, com o motivo de cada posição, está no
`LEIA-PRIMEIRO.md`.

**O post 07 é o último.** É a única peça que fala de preço, e preço para quem
nunca ouviu falar do produto queima o público. Ele é retargeting.

**A palavra "grátis" não aparece no post 07.** Ele fala de Pro; misturar as duas
coisas na mesma peça confunde.

**O avatar é o par "gA" derivado do wordmark.** O design system do projeto diz
textualmente que não existe logo do gestaoApp — a marca é o wordmark em Outfit
SemiBold. O "gA" repete a assinatura dele (g minúsculo, A maiúsculo). Se um dia
existir um símbolo de marca de verdade, ele substitui isto.

**Localização "Brasil", não uma cidade.** Não há loja física, e marcar cidade
enviesa a entrega inicial para aquela região — o contrário do que se quer num
produto vendido no país inteiro.

**Comentários ficam ligados.** Nesta fase, saber o que confunde quem nunca viu
o produto vale mais do que evitar comentário chato.

## Como publicar

Pelo computador, em instagram.com, com os arquivos saindo direto desta pasta.
Os PNG já estão em 1080×1350, que é o tamanho nativo do Instagram: não há
redimensionamento do lado deles, que é onde texto fino borra.

Não mande os arquivos para o celular por WhatsApp nem por Telegram em modo foto
— chegam recomprimidos. Se precisar do celular, use Drive, anexo de e-mail ou
cabo.

Cada pasta de post tem um `publicar.txt` com a legenda pronta para colar, o
texto alternativo de cada slide na ordem, e os demais campos.

## Como mexer nas peças

As peças são HTML renderizado pelo Chrome headless. A fonte está em `_fonte/`:
um arquivo por slide, mais o `insta.css` com o padrão visual.

```bash
cd marketing/_ferramentas
npm install

# renderiza um slide (repita para os outros)
"$CHROME_BIN" --headless --disable-gpu --disable-lcd-text --hide-scrollbars \
  --force-device-scale-factor=1 --window-size=1080,1350 \
  --screenshot=../post-08-carrossel-por-dentro-do-app/01.png \
  ../_fonte/post-08-carrossel-por-dentro-do-app-s01.html
```

### As conferências, que não confiam no olho

Rode as três antes de publicar qualquer peça alterada:

```bash
cd marketing/_ferramentas
node margens.js  ../_fonte/post-0*-s0*.html    # texto fora da margem de 88px
node ajustar.js  ../_fonte/post-0*-s0*.html    # quebra de linha que o texto não pediu
node vertical.js ../_fonte/post-0*-s0*.html    # texto colidindo com o aparelho
node publicar.js                                # regera os publicar.txt
```

O `ajustar.js` não só acusa: ele reduz o corpo do título de 2 em 2px até as
linhas reais baterem com os `<br>` que o texto pede, e grava o tamanho no HTML.

Foi assim que apareceram dois defeitos que passaram batido na inspeção visual: o
endereço do slide de fecho ia até 1043px com a margem em 992, e um título
quebrava em "Comprou dia 2 de / setembro?", quebra que ninguém pediu.

### Recapturar as telas do app

```bash
# terminal 1
cd backend && node scripts/demoServer.js        # banco em memória, porta 3000

# terminal 2 — a porta 5174 não é opcional: é a única origem liberada no CORS
cd frontend && npx vite --port 5174 --strictPort

# terminal 3
cd marketing/_ferramentas && node recapturar.js <token>
```

**Antes de clicar pelo app em desenvolvimento, crie `frontend/.env.local` com
`VITE_POSTHOG_KEY=` vazio.** O `frontend/.env` tem a chave de produção; sem o
override, cada clique da demonstração vira evento no funil real. O arquivo é
ignorado pelo git. Apague-o quando terminar.

Conta da demonstração: `marina@exemplo.com` / `demo12345` (está no
`backend/scripts/demoServer.js`, é descartável e só existe em memória).

## O que falta

- Apagar e republicar o post 08 com as imagens novas.
- Trocar a foto de perfil, que hoje é o "G" automático do Instagram.
- Publicar os outros sete, na ordem do `LEIA-PRIMEIRO.md`.
- Os posts 02, 04 e 07 têm um `_kit-de-gravacao/` com roteiro plano a plano e
  cartelas em PNG transparente, caso um dia valha filmar as telas no celular.
  Nada ali está pronto para publicar; é material de apoio.

## Um aviso sobre peso

Os PNG renderizados estão versionados porque são o que se publica, e
re-renderizá-los exige Chrome headless com a configuração certa. Mas cada
regeração grava blobs novos no histórico — os slides de fundo de marca têm
cerca de 1 MB cada. Não comite a pasta inteira a cada ajuste; comite só as
peças que mudaram.
