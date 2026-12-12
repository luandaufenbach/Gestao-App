/**
 * Onde tudo mora, resolvido a partir deste arquivo.
 *
 * Os scripts nasceram com caminho absoluto de uma maquina so. Agora o material
 * vive no repositorio, entao o unico jeito de funcionar em qualquer clone e
 * resolver pelo __dirname.
 *
 * O Chrome pode estar em outro lugar: exporte CHROME_BIN para apontar.
 */
const path = require("path");
const fs = require("fs");

const RAIZ = path.resolve(__dirname, "..");

const candidatos = [
  process.env.CHROME_BIN,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].filter(Boolean);

const CHROME = candidatos.find((c) => { try { return fs.existsSync(c); } catch { return false; } });
if (!CHROME) {
  console.error("Chrome nao encontrado. Aponte com: set CHROME_BIN=caminho\\para\\chrome.exe");
  process.exit(1);
}

module.exports = { RAIZ, F: path.join(RAIZ, "_fonte"), TELAS: path.join(RAIZ, "_fonte", "telas"), CHROME };
