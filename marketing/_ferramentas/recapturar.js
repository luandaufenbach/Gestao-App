/**
 * Recaptura a tela de transacoes com o codigo de hoje, depois dos PRs #17/#18.
 *
 * O ponto da captura e o rotulo da fatura: antes ele era cortado por reticencia
 * e o slide nao provava a frase. Aqui o script MEDE se ele esta cortado e aborta
 * se estiver, porque um print que nao prova nada nao vale a pena publicar.
 */
const puppeteer = require("puppeteer-core");
const { RAIZ, F, TELAS, CHROME } = require("./caminhos");

const BASE = "http://localhost:5174";
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const b = await puppeteer.launch({
    executablePath: CHROME,
    headless: "new",
    args: ["--disable-gpu", "--disable-lcd-text"],
  });
  const page = await b.newPage();
  await page.setViewport({ width: 390, height: 789, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await page.goto(BASE + "/login", { waitUntil: "domcontentloaded" });
  await page.evaluate((t) => localStorage.setItem("gf:token", t), process.argv[2]);

  await page.goto(BASE + "/transactions", { waitUntil: "networkidle0", timeout: 45000 });
  await espera(2500);

  const diag = await page.evaluate(() => {
    const sel = document.querySelectorAll(".trow__invoice");
    return {
      quantos: sel.length,
      // scrollWidth > clientWidth = o texto nao cabe e esta cortado
      cortados: [...sel].filter((e) => e.scrollWidth > e.clientWidth + 1).length,
      exemplos: [...sel].slice(0, 4).map((e) => e.textContent.trim()),
      visiveis: [...sel].filter((e) => e.getBoundingClientRect().top < 789).length,
    };
  });
  console.log("  rotulos de fatura na pagina: " + diag.quantos);
  console.log("  cortados por reticencia:     " + diag.cortados);
  console.log("  visiveis sem rolar:          " + diag.visiveis);
  console.log("  exemplos: " + JSON.stringify(diag.exemplos));

  if (diag.quantos === 0) throw new Error("nenhum rotulo de fatura na tela: a captura nao prova nada");
  if (diag.cortados > 0) throw new Error(diag.cortados + " rotulo(s) ainda cortado(s): a correcao nao pegou");

  // leva um lancamento de credito para o alto da tela, para ele aparecer no slide
  const rolou = await page.evaluate(() => {
    const alvo = document.querySelector(".trow__invoice");
    if (!alvo) return false;
    const linha = alvo.closest("li,[class*='trow'],article") || alvo;
    linha.scrollIntoView({ block: "center" });
    return true;
  });
  await espera(1200);
  console.log("  rolou ate um lancamento de credito: " + rolou);

  await page.screenshot({ path: OUT + "/ip-transacoes.png" });
  console.log("  ip-transacoes.png gravado");

  const texto = await page.evaluate(() => document.body.innerText);
  const m = texto.match(/fatura \w+\/\d{4}/g);
  console.log("  rotulos no texto da pagina: " + JSON.stringify([...new Set(m || [])].slice(0, 5)));

  await b.close();
})().catch((e) => {
  console.error("  FALHOU: " + e.message);
  process.exit(1);
});
