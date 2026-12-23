// Test v prohlížeči po částech, které na GitHubu běží souběžně: CAST=1/19 … 19/19 node tools/test_casti.cjs
// Každá část = úvod testu z tools/test_web.cjs (server, prohlížeč, načtení glóbu, klidný start, podvržené
// přehrávání zvuku) + svůj souvislý úsek kroků + závěr (žádné chyby v konzoli). Celý test zůstává jeden
// soubor (CAST=1/1 nebo node tools/test_web.cjs spustí celý); tady se z něj jen vyříznou kroky.
// Rozdělení je v CASTI – když nějaký krok hodně naroste, stačí hranici posunout (časy kroků vypisuje
// test do logu jako „(12.3 s)“). Krok, který potřebuje stav z jiné části, si ho musí vyrobit sám.
const fs = require('fs');
const path = require('path');

// Části: od kterého kroku (začátek názvu) do kterého (bez něj; null = do konce) a případně proměnné
// prostředí pro test. Proklikání dlaždic Objevuj je jeden dlouhý krok – dělí se na čtvrtiny (DLAZDICE).
const CASTI = [
  ['načtení glóbu', 'rekordy podle tvaru'],
  ['rekordy podle tvaru', 'živá Země a stroj času'],
  ['živá Země a stroj času', 'ovládání:'],
  ['ovládání:', 'glóbus a mapy: vítr'],
  ['glóbus a mapy: vítr', 'hry a kvízy: věk'],
  ['hry a kvízy: věk', 'učení a obsah:'],
  ['učení a obsah:', 'čtení a ovládání:'],
  ['čtení a ovládání:', 'glóbus a mapa 2:'],
  ['glóbus a mapa 2:', 'vesmír 2:'],
  ['vesmír 2:', 'třetí stovka E+F'],
  ['třetí stovka E+F', 'třetí stovka C+D'],
  ['třetí stovka C+D:', 'třetí stovka C+D 2'],
  ['třetí stovka C+D 2', 'třetí stovka A+B'],
  ['třetí stovka A+B', 'technika: každá dlaždice'],
  ['technika: každá dlaždice', 'odkaz s výzvou', { DLAZDICE: '1/4' }],
  ['technika: každá dlaždice', 'odkaz s výzvou', { DLAZDICE: '2/4' }],
  ['technika: každá dlaždice', 'odkaz s výzvou', { DLAZDICE: '3/4' }],
  ['technika: každá dlaždice', 'odkaz s výzvou', { DLAZDICE: '4/4' }],
  ['odkaz s výzvou', null],
];
const UVOD = ['načtení glóbu', 'klidný start pro nového návštěvníka'];

const [k, n] = String(process.env.CAST || '1/1').split('/').map(Number);
if (!(n === 1 || n === CASTI.length) || !(k >= 1 && k <= n)) {
  console.error(`CAST=${process.env.CAST}: čekám 1/1 nebo k/${CASTI.length}`);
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
const najdi = (nazev) => {
  const i = bloky.findIndex((b) => b.nazev.startsWith(nazev));
  if (i < 0) throw new Error(`Krok „${nazev}“ v test_web.cjs není – oprav CASTI v test_casti.cjs.`);
  return i;
};
const [odNazev, doNazev, prostredi] = n === 1 ? ['načtení glóbu', null, {}] : CASTI[k - 1];
const od = najdi(odNazev);
const doBloku = doNazev ? najdi(doNazev) : bloky.length;
Object.assign(process.env, prostredi || {});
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
