/**
 * Encaixa o titulo na quebra pretendida.
 *
 * A quebra que o texto pede esta escrita nele: cada <br> e uma linha nova. Se o
 * corpo for grande demais a linha transborda e aparece uma quebra que ninguem
 * pediu ("Comprou dia 2 de / setembro?"). Aqui o corpo desce de 2 em 2px ate as
 * linhas reais baterem com as pretendidas.
 */
const puppeteer = require("puppeteer-core");
const fs = require("fs");
const { RAIZ, F, TELAS, CHROME } = require("./caminhos");


(async () => {
  const b = await puppeteer.launch({
    executablePath: CHROME,
    headless: "new", args: ["--disable-gpu", "--disable-lcd-text"],
  });
  const p = await b.newPage();
  await p.setViewport({ width: 1080, height: 1350 });
  let mexidos = 0;

  for (const arq of process.argv.slice(2)) {
    const html = fs.readFileSync(`${F}/${arq}`, "utf8");
    const h1 = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [, ""])[1];
    const querido = (h1.match(/<br\s*\/?>/gi) || []).length + 1;

    await p.goto("file:///" + `${F}/${arq}`.replace(/\\/g, "/"), { waitUntil: "networkidle0" });
    await new Promise((r) => setTimeout(r, 400));

    const medir = () => p.evaluate(() => {
      const e = document.querySelector("h1");
      const r = document.createRange(); r.selectNodeContents(e);
      const px = parseFloat(getComputedStyle(e).fontSize);
      // agrupa por topo com tolerancia de meia linha: o <em> tem caixa propria
      const tops = [...r.getClientRects()].map((c) => c.top).sort((a, c) => a - c);
      const linhas = tops.filter((t, i) => i === 0 || t - tops[i - 1] > px * 0.5).length;
      return { linhas, px };
    });

    let { linhas, px } = await medir();
    if (linhas <= querido) continue;

    const inicial = px;
    while (linhas > querido && px > inicial * 0.62) {
      px -= 2;
      await p.evaluate((v) => { document.querySelector("h1").style.fontSize = v + "px"; }, px);
      ({ linhas } = await medir());
    }
    if (linhas > querido) { console.log(`  ${arq}: nao coube nem em ${px}px — deixei como estava`); continue; }

    fs.writeFileSync(`${F}/${arq}`,
      html.replace(/<h1([^>]*)>/, `<h1$1 style="font-size:${px}px">`), "utf8");
    console.log(`  ${arq}: ${inicial}px -> ${px}px  (${querido} linha${querido > 1 ? "s" : ""})`);
    mexidos++;
  }
  console.log(`  ${mexidos} titulo(s) reajustado(s)`);
  await b.close();
})();
