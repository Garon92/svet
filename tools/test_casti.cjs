// Test v prohlížeči po částech, které na GitHubu běží souběžně: CAST=1/4 … 4/4 node tools/test_casti.cjs
// Každá část = úvod testu z tools/test_web.cjs (server, prohlížeč, načtení glóbu, průvodce, podvržené
// přehrávání zvuku) + svůj souvislý úsek kroků + závěr (žádné chyby v konzoli). Celý test zůstává jeden
// soubor (test_web.cjs jde dál spustit celý); tady se z něj jen vyříznou kroky.
// Hranice částí jsou začátky kroků v HRANICE – když nějaký krok hodně naroste, stačí hranici posunout
// (časy kroků vypisuje test do logu jako „(12.3 s)“).
const fs = require('fs');
const path = require('path');

const HRANICE = [
  'hry a kvízy: věk',          // část 2 začíná tímhle krokem
  'glóbus a mapa 2:',          // část 3
  'technika: každá dlaždice',  // část 4
];
const UVOD = ['načtení glóbu', 'průvodce pro nového návštěvníka'];

const [k, n] = String(process.env.CAST || '1/1').split('/').map(Number);
if (!(n === 1 || n === HRANICE.length + 1) || !(k >= 1 && k <= n)) {
  console.error(`CAST=${process.env.CAST}: čekám 1/1 nebo k/${HRANICE.length + 1}`);
  process.exit(2);
}

const zdroj = fs.readFileSync(path.join(__dirname, 'test_web.cjs'), 'utf8').split('\n');
const jeKrok = (l) => /^ {4}krok\(['`]/.test(l);
const nazev = (l) => l.replace(/^ {4}krok\(['`]/, '');
const prvni = zdroj.findIndex(jeKrok);
const zaver = zdroj.findIndex((l) => /^ {4}ocekavej\(chyby\.length === 0/.test(l));
if (prvni < 0 || zaver < 0) throw new Error('V test_web.cjs nejde najít kroky nebo závěr.');

const bloky = [];
for (let i = prvni; i < zaver;) {
  let j = i + 1;
  while (j < zaver && !jeKrok(zdroj[j])) j += 1;
  bloky.push({ nazev: nazev(zdroj[i]), radky: zdroj.slice(i, j) });
  i = j;
}
const zacatky = [0, ...HRANICE.map((h) => {
  const i = bloky.findIndex((b) => b.nazev.startsWith(h));
  if (i < 0) throw new Error(`Krok „${h}“ v test_web.cjs není – oprav HRANICE v test_casti.cjs.`);
  return i;
}), bloky.length];
const od = n === 1 ? 0 : zacatky[k - 1];
const doBloku = n === 1 ? bloky.length : zacatky[k];
const uvod = bloky.filter((b, i) => i < od && UVOD.some((u) => b.nazev.startsWith(u)));
const moje = bloky.slice(od, doBloku);

// Kroky dál v testu počítají s podvrženým přehráváním (rádio, hymny, zvuky) – nastaví ho krok s rádii.
// Část, která ten krok nemá, si ho podvrhne hned po úvodu (nic nehraje a nic se nestahuje).
const podvrh = od > 0 ? [
  '    await page.evaluate(() => {',
  "      HTMLMediaElement.prototype.play = function play() { setTimeout(() => this.dispatchEvent(new Event('playing')), 30); return Promise.resolve(); };",
  '      HTMLMediaElement.prototype.load = function load() {};',
  '    });',
] : [];

const skript = [
  ...zdroj.slice(0, prvni),
  ...uvod.flatMap((b) => b.radky),
  ...podvrh,
  ...moje.flatMap((b) => b.radky),
  ...zdroj.slice(zaver),
].join('\n');
console.log(`Část ${k}/${n}: ${moje.length} kroků (${moje[0]?.nazev.slice(0, 40)} … ${moje[moje.length - 1]?.nazev.slice(0, 40)})`);
// Soubor vedle test_web.cjs (cesty k webu se počítají od tools/); tečka = nejde do webu ani do gitu.
const soubor = path.join(__dirname, `.test_cast_${k}.cjs`);
fs.writeFileSync(soubor, skript);
// SESTAVIT=1: jen sestavit (na kontrolu), nespouštět.
if (!process.env.SESTAVIT) {
  process.on('exit', () => { try { fs.unlinkSync(soubor); } catch { /* nic */ } });
  require(soubor);
}
