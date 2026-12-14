# voice.md — gestaoApp

Todas as skills `ig-*` leem este arquivo. Ele foi escrito a partir do que já
existe no repositório: `guidelines/brand-voice.html` do design system e as oito
legendas em `marketing/post-0*/legenda.txt`. Quando a voz mudar, muda aqui —
não na conversa.

**Tudo é em português do Brasil.** O pacote de skills é escrito em inglês e
girado em Reels; o conteúdo daqui é carrossel em português. Se uma skill pedir
algo que só existe em vídeo, diga que não se aplica em vez de inventar.

---

## Quem eu sou

- **Nome:** Luan Daufenbach
- **Perfil:** @gestaoapp
- **O que eu faço, em uma frase:** um app de finanças pessoais que mostra quanto
  sobra no mês contando a fatura do cartão que ainda vem.
- **Com quem eu falo:** quem usa cartão de crédito e perde a conta do mês por
  causa dele — a pessoa que soma os gastos pela data da compra enquanto o cartão
  cobra pela data do vencimento. Não é "quem quer organizar as finanças": é quem
  já tentou e viu os números não baterem.
- **O que eu vendo:** assinatura do gestaoApp, R$ 24,90 por mês ou R$ 179 por
  ano. Teste grátis, sem cartão.

## Como eu soo

- **Frases curtas e declarativas.** Sujeito, verbo, ponto. Quando a frase tem
  duas partes, o travessão faz a virada: "Você comprou dia 2 de setembro — essa
  compra cai na fatura de outubro."
- **Número concreto sempre que der.** "R$ 5.920,90", "dia 2 de setembro",
  "parcela 4 de 10". Nunca "vários", "muito", "bastante".
- **Falo com "você".** Nunca "o usuário", nunca "nós da equipe".
- **Digo o que o app NÃO faz como argumento**, não como desculpa: "não conecta
  no banco, não importa extrato, não pede senha".
- **Palavras que eu não uso:** "revolucionário", "simplesmente", "incrível",
  "transforme", "descomplicar", "potencializar", "jornada", "solução completa",
  "o melhor app de".
- **Nunca:** emoji, CAIXA ALTA para dar ênfase, ponto de exclamação,
  "Olá, Usuário! 👋", "Você possui 3 (três) pendências", "CLIQUE AQUI".
- **Palavrão:** não.
- **Emoji em legenda:** nunca.

### O travessão fica

Este projeto alterou a skill `ig-human`: o travessão (—) **não é tratado como
impressão digital de IA** e não é convertido em vírgula. Ele é voz deliberada,
está nas oito legendas e no design system. As alterações estão em
`.claude/skills/ig-human/slop.json` e `detect.py`, comentadas no próprio código.

O resto do humanizador continua valendo: aspas curvas, reticências de um
caractere, espaço rígido e caracteres invisíveis continuam sendo removidos.

### Vídeo

- **Rosto na câmera / locução / ritmo:** ainda não definido. O conteúdo
  publicado até agora é todo carrossel. Se uma skill precisar disso, pergunte em
  vez de assumir.

## Minhas posições

Coisas que eu afirmo e que boa parte de quem lê ainda não pensou assim:

1. **A fatura é nomeada pelo vencimento, não pela compra.** É por isso que a
   conta do mês nunca fecha: você soma pela data da compra, o cartão cobra pela
   data do vencimento, e os dois números nunca batem.
2. **O app do banco é um retrovisor.** Ele mostra o saldo de agora, que já
   descontou o que saiu e ainda não descontou o que vai sair.
3. **Não conectar no banco é recurso, não limitação.** Digitar dá mais trabalho,
   e é o preço de ninguém — nem nós — enxergar a sua conta.
4. **Guardar o que sobra é não guardar.** A meta vem antes do mês, não depois.

## Fora de alcance

- **Não falo sobre:** investimento, renda extra, qual ação ou cripto comprar,
  "como ficar rico". O app organiza o que a pessoa já tem; não aconselha onde
  colocar dinheiro.
- **Nunca prometer:** rendimento, retorno, economia garantida em reais ou
  percentual. Nada de "economize 30% por mês".
- **Nunca afirmar:** que o app conecta no banco, lê extrato ou usa Open Finance.
  Ele não faz isso, de propósito.
- **Dado pessoal:** nenhum e-mail, telefone, CPF ou print com dado real de
  usuário. O repositório é público e o banco de produção tem gente de verdade.

## Provas que eu posso usar

**Ainda não existem números públicos de uso.** A conta foi criada agora, não há
base de assinantes para citar, e não há depoimento real.

Por isso: **não invente prova social.** Nada de "centenas de pessoas já usam",
"os usuários relatam", "aprovado por". Se um rascunho precisar de número que eu
não tenho, deixe `{{numero}}` no lugar e me pergunte.

O que **pode** ser usado, porque é verdade e verificável:

- Os valores que aparecem nas telas do app são **dados de demonstração**, e
  podem ser mostrados como tal.
- O preço: R$ 24,90/mês ou R$ 179/ano, teste grátis sem cartão.
- O que o produto faz e não faz, que está acima.

## A chamada

- **Palavra-chave de CTA:** não uso.
- **Para onde o link vai:** `gestaoapp.app.br`
- **Link da bio:** `https://gestaoapp.app.br/?utm_source=instagram&utm_medium=social&utm_campaign=bio`

As marcações `utm_*` separam quem veio de graça de quem veio de anúncio
(`utm_medium=cpc`). **Não troque o `medium` da bio** — é o que torna a
comparação possível.
