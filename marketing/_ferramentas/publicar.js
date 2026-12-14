const fs = require("fs");
const path = require("path");
const { RAIZ: OUT, F } = require("./caminhos");

const TELAS = {
  "ip-dashboard":
    "o painel do app em dezembro de 2026, com saldo do mês de R$ 5.920,90 aberto em saldo anterior, receitas, despesas no débito, guardado e fatura paga, e abaixo as faturas do cartão: janeiro de 2027 em aberto, dezembro e novembro pagas",
  "ip-dashboard-antes":
    "o painel do app em dezembro de 2026, com saldo do mês de R$ 5.920,90 aberto em saldo anterior, receitas, despesas no débito, guardado e fatura paga",
  "ip-dashboard-depois":
    "o painel do app em dezembro de 2026, com o saldo do mês em R$ 5.833,50, já descontado o gasto que acabou de ser lançado",
  "ip-form-preenchido":
    "o formulário Nova transação aberto sobre o painel, preenchido com tipo Débito, data 12/12/2026, categoria Mercado, valor 87,40 e descrição Mercado da semana",
  "ip-faturas":
    "o cartão de faturas do app: janeiro de 2027 em aberto com R$ 416,70, dezembro paga com R$ 660,40 e novembro paga com R$ 596,70, cada uma com a data em que fecha e vence",
  "ip-guardado":
    "o painel do app rolado até o valor guardado total de R$ 1.600,00, com quatro depósitos seguidos de R$ 400,00, de setembro a dezembro de 2026, todos para a reserva de emergência",
  "ip-metas":
    "a tela Reserva do app, com total guardado de R$ 1.600,00 e a meta Reserva de emergência em R$ 1.600,00 de R$ 10.000,00, barra de progresso em 16% concluído e prazo 20/10/2027",
  "ip-transacoes":
    "a lista de transações de dezembro de 2026, com filtros de mês, ano, tipo e categoria no topo, e três compras no crédito — Streaming de R$ 39,90 em 20/12, Farmácia de R$ 96,80 em 18/12 e Notebook de R$ 280,00 em 15/12, na parcela 3 de 10 — todas marcadas com o rótulo fatura jan/2027",
  "ip-projection":
    "a tela de projeção de caixa do app, com o saldo previsto para os próximos meses",
  "ip-projection-meses":
    "a tela de projeção rolada até a seção A sair, mês a mês, com o valor já comprometido de cada mês seguinte",
  "ip-planos":
    "a tela de planos do app: o plano grátis em R$ 0 e o Pro em duas opções, anual por R$ 179,00 (equivalente a R$ 14,92 por mês) e mensal por R$ 24,90",
};

const limpar = (s) =>
  s.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")
   .replace(/\s+([.,;:!?])/g, "$1").trim();
const pontuar = (s) => (/[.!?:]$/.test(s) ? s : s + ".");

const posts = [...new Set(fs.readdirSync(F).filter((f) => /^post-\d+.*-s\d+\.html$/.test(f))
  .map((f) => f.replace(/-s\d+\.html$/, "")))].sort();

let maior = 0;
for (const post of posts) {
  const slides = fs.readdirSync(F).filter((f) => f.startsWith(post + "-s")).sort();
  const linhas = [];
  slides.forEach((f, i) => {
    const html = fs.readFileSync(path.join(F, f), "utf8");
    const semCelular = html.replace(/<div class="iphone"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/g, "");
    const kicker = limpar((semCelular.match(/<div class="kicker">([\s\S]*?)<\/div>/) || [, ""])[1]);
    const h1 = limpar((semCelular.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [, ""])[1]);
    const body = limpar((semCelular.match(/<p class="body">([\s\S]*?)<\/p>/) || [, ""])[1]);
    const itens = [...semCelular.matchAll(/<li[^>]*>([\s\S]*?)<\/li>|<div class="li">([\s\S]*?)<\/div>/g)]
      .map((m) => limpar(m[1] || m[2] || "").replace(/^[\u2715\u2713\u00d7]\s*/, ""))
      .filter(Boolean);
    const tela = (html.match(/src="telas\/([^."]+)\.png"/) || [])[1];

    const partes = [];
    if (kicker) partes.push(pontuar(kicker));
    if (h1) partes.push(pontuar(h1));
    if (itens.length) partes.push(itens.map(pontuar).join(" "));
    if (body) partes.push(pontuar(body));
    const texto = partes.join(" ");

    const alt = tela
      ? `Slide de texto "${texto}" e, abaixo, um iPhone mostrando ${TELAS[tela] || tela}.`
      : `Slide de texto "${texto}"`;
    maior = Math.max(maior, alt.length);
    linhas.push(`[${String(i + 1).padStart(2, "0")}]  ${alt.length} caracteres\n${alt}\n`);
  });

  const legenda = fs.readFileSync(path.join(OUT, post, "legenda.txt"), "utf8").trim();
  fs.writeFileSync(
    path.join(OUT, post, "publicar.txt"),
    `===========================================================\n  ${post}\n` +
    `===========================================================\n\n` +
    `--- LEGENDA ---\nColar inteiro no campo de legenda. Os pontos isolados empurram\nas hashtags para baixo do "mais", para elas não poluírem a leitura.\n\n${legenda}\n\n\n` +
    `--- TEXTO ALTERNATIVO ---\nUm por slide, na ordem. No app: toque na imagem já selecionada;\nno computador: Configurações avançadas, Texto alternativo.\nO campo aceita 1.000 caracteres.\n\n` +
    linhas.join("\n") +
    `\n--- LOCALIZAÇÃO ---\n\nBrasil\n\n\n--- OS OUTROS CAMPOS ---\n\nMarcar pessoas: ninguém.\nColaboradores: ninguém.\nCompartilhar no Facebook: só se a página existir e for a mesma marca.\nDesativar comentários: não — comentário é sinal de alcance e é onde\n  a dúvida aparece.\nOcultar contagem de curtidas: não.\n`,
    "utf8",
  );
  console.log(`  ${post}: ${slides.length} textos`);
}
console.log(`  maior texto alternativo: ${maior} caracteres (limite 1.000)`);
