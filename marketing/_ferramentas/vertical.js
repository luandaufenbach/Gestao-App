/* Checa o eixo vertical: texto passando da base, e cabecalho encostando no aparelho. */
const puppeteer = require("puppeteer-core");
const { RAIZ, F, TELAS, CHROME } = require("./caminhos");

const ALT = 1350, FOLGA = 24;
(async () => {
  const b = await puppeteer.launch({
    executablePath: CHROME,
    headless: "new", args: ["--disable-gpu", "--disable-lcd-text"],
  });
  const p = await b.newPage();
  await p.setViewport({ width: 1080, height: ALT });
  let falhas = 0;
  for (const arq of process.argv.slice(2)) {
    await p.goto("file:///" + `${F}/${arq}`.replace(/\\/g, "/"), { waitUntil: "networkidle0" });
    await new Promise((r) => setTimeout(r, 450));
    const r = await p.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const cx = (e) => (e ? e.getBoundingClientRect() : null);
      const head = cx(q(".head")), fone = cx(q(".iphone")), h1 = cx(q("h1"));
      // um retangulo por FRAGMENTO (o <em> conta a parte): linha = topo distinto
      const linhas = q("h1") ? new Set([...(() => { const r = document.createRange();
        r.selectNodeContents(q("h1")); return r.getClientRects(); })()]
        .map((c) => Math.round(c.top / 8))).size : 0;
      return { head: head && Math.round(head.bottom), fone: fone && Math.round(fone.top),
               h1alt: h1 && Math.round(h1.height), linhas };
    });
    const erros = [];
    if (r.head > ALT - 20) erros.push(`cabecalho termina em ${r.head}, fora do quadro`);
    if (r.fone !== null && r.head !== null && r.fone - r.head < FOLGA)
      erros.push(`so ${r.fone - r.head}px entre texto e aparelho (minimo ${FOLGA})`);
    if (r.linhas > 3) erros.push(`titulo quebrou em ${r.linhas} linhas`);
    if (erros.length) { falhas++; console.log(`  ${arq}`); erros.forEach((e) => console.log(`    ${e}`)); }
  }
  console.log(falhas ? `  ${falhas} slide(s) com problema vertical` : "  eixo vertical limpo nos 35");
  await b.close();
})();
