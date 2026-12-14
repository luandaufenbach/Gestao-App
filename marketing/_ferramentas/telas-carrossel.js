/**
 * Captura as telas que faltam para os carrosseis 02, 04 e 07.
 *
 * Formato 390x789 em 3x: a altura e menor que os 844 do iPhone de proposito,
 * porque os 55px restantes viram a barra de status na moldura. Gravar em 844
 * faz a ilha dinamica cobrir o cabecalho do app.
 */
const puppeteer = require("puppeteer-core");
const { RAIZ, F, TELAS, CHROME } = require("./caminhos");

const BASE = "http://localhost:5174"; // unica origem liberada no CORS do backend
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

  const abrir = async (rota) => {
    await page.goto(BASE + rota, { waitUntil: "networkidle0", timeout: 45000 });
    await espera(2500);
  };
  const rolarAte = async (texto) => {
    const ok = await page.evaluate((t) => {
      const re = new RegExp("^\\s*" + t + "\\s*$", "i");
      const el = [...document.querySelectorAll("*")].find((e) => e.children.length === 0 && re.test(e.textContent));
      if (!el) return false;
      const card = el.closest("section,article") || el.parentElement.parentElement;
      window.scrollTo(0, Math.max(0, card.getBoundingClientRect().top + window.scrollY - 14));
      return true;
    }, texto);
    await espera(1200);
    return ok;
  };

  // ---------- 02: o formulario preenchido, e o saldo depois ----------
  await abrir("/dashboard");
  const saldoAntes = await page.evaluate(() => {
    const m = document.body.innerText.match(/SALDO DO M[ÊE]S\s*\n?\s*(R\$[\d.,\s]+)/i);
    return m ? m[1].trim() : "?";
  });
  await page.screenshot({ path: `${OUT}/ip-dashboard-antes.png` });
  console.log("  saldo antes: " + saldoAntes);

  await page.evaluate(() => {
    const a = [...document.querySelectorAll("button,a[role=button]")];
    a.find((e) => /nova transa/i.test((e.getAttribute("aria-label") || e.textContent || "").trim())).click();
  });
  await espera(1500);
  const selects = await page.$$("select");
  const opts = (el) => el.evaluate((s) => [...s.options].map((o) => ({ v: o.value, t: o.textContent.trim() })));
  const tipos = await opts(selects[0]);
  await selects[0].select((tipos.find((o) => /d[eé]bito/i.test(o.t)) || tipos[1]).v);
  await espera(400);
  const cats = await opts(selects[1]);
  await selects[1].select((cats.find((o) => /mercado/i.test(o.t)) || cats[1]).v);
  await espera(400);
  const valor = await page.$('input[type="number"]');
  await valor.click();
  await valor.type("87.40", { delay: 40 });
  const desc = await page.$("textarea");
  await desc.click();
  await desc.type("Mercado da semana", { delay: 25 });
  await espera(700);
  await page.screenshot({ path: `${OUT}/ip-form-preenchido.png` });
  console.log("  formulario preenchido capturado");

  await page.evaluate(() => {
    [...document.querySelectorAll("button")].find((e) => /salvar/i.test(e.textContent)).click();
  });
  // so segue se o modal realmente fechou
  let fechou = false;
  for (let i = 0; i < 24; i++) {
    await espera(250);
    const aberto = await page.evaluate(() =>
      [...document.querySelectorAll("h1,h2,h3,legend")].some((e) => /nova transa/i.test(e.textContent)),
    );
    if (!aberto) { fechou = true; break; }
  }
  if (!fechou) throw new Error("o formulario nao fechou: a despesa nao foi salva");
  await espera(1800);
  const saldoDepois = await page.evaluate(() => {
    const m = document.body.innerText.match(/SALDO DO M[ÊE]S\s*\n?\s*(R\$[\d.,\s]+)/i);
    return m ? m[1].trim() : "?";
  });
  await page.screenshot({ path: `${OUT}/ip-dashboard-depois.png` });
  console.log(`  saldo depois: ${saldoDepois}  (era ${saldoAntes})`);
  if (saldoAntes === saldoDepois) throw new Error("o saldo nao mudou: a captura nao prova nada");

  // ---------- 04: o dashboard rolado ate o valor guardado ----------
  console.log("  rolou ate VALOR GUARDADO TOTAL: " + (await rolarAte("VALOR GUARDADO TOTAL")));
  await page.screenshot({ path: `${OUT}/ip-guardado.png` });

  // ---------- 07: projecao e planos ----------
  await abrir("/projection");
  await page.screenshot({ path: `${OUT}/ip-projection.png` });
  console.log("  rolou ate A SAIR, MÊS A MÊS: " + (await rolarAte("A SAIR, MÊS A MÊS")));
  await page.screenshot({ path: `${OUT}/ip-projection-meses.png` });

  await abrir("/plans");
  await page.screenshot({ path: `${OUT}/ip-planos.png` });
  console.log("  projecao e planos capturados");

  await b.close();
})().catch((e) => { console.error("  ERRO: " + e.message); process.exit(1); });
