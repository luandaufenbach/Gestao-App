/**
 * Cópia de segurança do banco inteiro, em arquivos locais (ROADMAP 0.10).
 *
 * MOTIVO: o cluster do Atlas está no tier gratuito, onde não existe backup
 * automático. Há dados financeiros de gente real ali e, hoje, nenhuma cópia.
 * Este script é o caminho que não depende de upgrade nem de instalar nada:
 * roda com o que o projeto já tem.
 *
 * Grava **Extended JSON**, não JSON comum. É o que preserva os tipos do
 * MongoDB: `JSON.stringify` transformaria `ObjectId` e `Date` em texto, e a
 * restauração devolveria documentos com os tipos errados — datas que não
 * entram em intervalo de mês, referências que não casam com nenhum `_id`. Um
 * backup que não restaura direito é pior que nenhum, porque dá confiança.
 *
 * LIMITE, dito com todas as letras: é uma exportação lógica, coleção por
 * coleção, não um snapshot instantâneo. Se alguém gravar DURANTE a cópia, o
 * conjunto pode ficar levemente desencontrado entre coleções. No volume deste
 * app é desprezível; numa base movimentada, não seria.
 *
 *   node scripts/backup.js                 (grava em ./backups/<data>)
 *   node scripts/backup.js --out /caminho  (grava onde você mandar)
 *
 * Ao final apaga as cópias vencidas, porque backup que só acumula vira dado
 * pessoal parado de gente que talvez já tenha pedido exclusão. O prazo está em
 * RETENCAO_DIAS e é o MESMO que a política de privacidade promete — mudar um
 * sem o outro transforma o texto legal em mentira.
 */
require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");
const mongoose = require("mongoose");
const { EJSON } = require("bson");
const { mongoUri } = require("../src/config/env");
const { applyDnsServers } = require("../src/database");

/** Ver a nota sobre a política de privacidade no topo do arquivo. */
const RETENCAO_DIAS = 30;

/**
 * Nome de pasta que ESTE script gera: carimbo UTC com os dois-pontos e o ponto
 * trocados por hífen, porque o Windows os recusa em nome de arquivo.
 */
const PADRAO_CARIMBO = /^(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z$/;

function destino() {
	const indice = process.argv.indexOf("--out");
	const base =
		indice !== -1 && process.argv[indice + 1]
			? process.argv[indice + 1]
			: path.join(__dirname, "..", "backups");

	const carimbo = new Date().toISOString().replace(/[:.]/g, "-");

	return { base, pasta: path.join(base, carimbo) };
}

/**
 * Apaga as cópias vencidas de dentro de `base`.
 *
 * A idade sai do NOME da pasta, não da data de modificação do sistema de
 * arquivos: copiar ou sincronizar a pasta renova o mtime, e aí uma cópia de
 * seis meses se passaria por nova e nunca venceria.
 *
 * Só remove o que casa com PADRAO_CARIMBO, e só diretório. É um apagamento
 * recursivo sobre um caminho que pode vir do `--out` — o que não tiver a cara
 * de uma cópia nossa fica onde está.
 */
function limpaVencidas(base) {
	const limite = Date.now() - RETENCAO_DIAS * 24 * 60 * 60 * 1000;
	let apagadas = 0;

	for (const nome of fs.readdirSync(base)) {
		const partes = PADRAO_CARIMBO.exec(nome);
		if (!partes) continue;

		const alvo = path.join(base, nome);
		if (!fs.statSync(alvo).isDirectory()) continue;

		const [, dia, hora, minuto, segundo, milissegundo] = partes;
		const instante = Date.parse(`${dia}T${hora}:${minuto}:${segundo}.${milissegundo}Z`);
		if (Number.isNaN(instante) || instante >= limite) continue;

		fs.rmSync(alvo, { recursive: true, force: true });
		apagadas += 1;
	}

	return apagadas;
}

async function main() {
	applyDnsServers();
	await mongoose.connect(mongoUri);

	const { base, pasta } = destino();
	fs.mkdirSync(pasta, { recursive: true });

	const colecoes = await mongoose.connection.db.listCollections().toArray();
	let total = 0;

	for (const { name } of colecoes) {
		const documentos = await mongoose.connection.db.collection(name).find({}).toArray();

		fs.writeFileSync(
			path.join(pasta, `${name}.json`),
			EJSON.stringify(documentos, null, 2, { relaxed: false })
		);

		console.log(`${name}: ${documentos.length} documento(s)`);
		total += documentos.length;
	}

	console.log(`\n${total} documento(s) em ${colecoes.length} coleção(ões).`);
	console.log(`Gravado em: ${pasta}`);

	const apagadas = limpaVencidas(base);
	if (apagadas > 0) {
		console.log(`Retenção: ${apagadas} cópia(s) com mais de ${RETENCAO_DIAS} dias apagada(s).`);
	}
	console.log(`\nRestaure com: node scripts/restore.js --from "${pasta}" --uri <uri> --apply`);
	console.log("A URI é obrigatória e nunca vem do .env — ver o topo de restore.js.");

	await mongoose.disconnect();
}

main().catch((error) => {
	console.error("Falhou:", error.message);
	process.exit(1);
});
