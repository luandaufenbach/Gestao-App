/* Le RGB bruto na entrada padrao e devolve a caixa da tinta clara. */
const [, , L, A] = process.argv.map(Number.parseFloat);
const larg = Number(process.argv[2]), alt = Number(process.argv[3]);
const pedacos = [];
process.stdin.on("data", (c) => pedacos.push(c)).on("end", () => {
  const d = Buffer.concat(pedacos);
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < alt; y++) for (let x = 0; x < larg; x++) {
    const i = (y * larg + x) * 3;
    if (d[i] > 200 && d[i + 1] > 200 && d[i + 2] > 200) {
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  console.log(`    tinta ${w}x${h} em x ${x0}..${x1}, y ${y0}..${y1}`);
  console.log(`    corrigir: translate(${Math.round((larg - w) / 2 - x0)}px, ${Math.round((alt - h) / 2 - y0)}px)`);
  console.log(`    maior dimensao ocupa ${(Math.max(w, h) / larg * 100).toFixed(0)}% do quadro`);
});
