/* Mede a caixa real de cada texto e acusa o que passar da margem segura. */
const puppeteer = require("puppeteer-core");
const fs = require("fs");
const { RAIZ, F, TELAS, CHROME } = require("./caminhos");

const MARG = 88, LARG = 1080, ALT = 1350;

(async () => {
  const b = await puppeteer.launch({
    executablePath: CHROME,
    headless: "new", args: ["--disable-gpu", "--disable-lcd-text"],
  });
  const p = await b.newPage();
  await p.setViewport({ width: LARG, height: ALT });
  let falhas = 0;
  for (const arq of process.argv.slice(2)) {
    await p.goto("file:///" + `${F}/${arq}`.replace(/\\/g, "/"), { waitUntil: "networkidle0" });
    await new Promise((r) => setTimeout(r, 700));
    const caixas = await p.evaluate(() =>
      [...document.querySelectorAll("h1, p.body, .kicker, .li, .top span")].map((e) => {
        // mede a linha, nao o bloco: o bloco e sempre largo e esconde o estouro
        const r = document.createRange(); r.selectNodeContents(e);
        const cs = [...r.getClientRects()];
        const l = Math.min(...cs.map((c) => c.left)), d = Math.max(...cs.map((c) => c.right));
        return { tag: e.tagName + "." + (e.className || "-"), l: Math.round(l), d: Math.round(d),
                 t: Math.round(Math.min(...cs.map((c) => c.top))),
                 f: Math.round(Math.max(...cs.map((c) => c.bottom))) };
      }));
    const ruins = caixas.filter((c) => c.l < MARG - 1 || c.d > LARG - MARG + 1);
    if (ruins.length) {
      falhas++;
      console.log(`  ${arq}`);
      ruins.forEach((c) => console.log(`    ESTOURA  ${c.tag}  x ${c.l}..${c.d}  (limite ${MARG}..${LARG - MARG})`));
    }
  }
  console.log(falhas ? `  ${falhas} slide(s) com estouro` : "  nenhum texto fora da margem segura");
  await b.close();
})();
