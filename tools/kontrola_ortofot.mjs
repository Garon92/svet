// Týdenní kontrola služeb, od kterých si Živá planeta bere letecké snímky.
// Od každého jednu dlaždici na zkušebním místě: přijde obrázek a smí ho
// zobrazit cizí stránka? Hra výpadek přežije, vezme souseda nebo družici.
// Změnu adresy nebo podmínek ale musí někdo zjistit, ostrý snímek by jinak
// v celé zemi potichu zmizel.
//   node tools/kontrola_ortofot.mjs [zdroj …]
import { readFile } from 'node:fs/promises';
import { ORTOFOTA, adresa, mapovy } from '../assets/planeta/ortofota.js';
import { dlazdice } from '../assets/planeta/letecky-mapa.js';

// Berlínský firewall odmítá popis programu se středníkem.
const WEB = 'https://garon92.github.io', UA = 'AtlasSvetaGlobus/1.0 (static educational website)';
const mista = JSON.parse(await readFile(new URL('./planeta-ortofota.json', import.meta.url), 'utf8'));
const vyber = process.argv.slice(2);
let fronta = Object.keys(ORTOFOTA).filter(id => !vyber.length || vyber.includes(id));

async function zkus(id) {
  const zdroj = ORTOFOTA[id], [x, y] = dlazdice(mista[id].vzorek, 15).map(Math.floor);
  const r = await fetch(adresa(zdroj, 15, x, y, mapovy(zdroj) ? 2 : 1), { headers: { 'User-Agent': UA, Origin: WEB, Referer: WEB + '/' }, signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const povoleno = r.headers.get('access-control-allow-origin');
  if (povoleno !== '*' && povoleno !== WEB) throw new Error('cizí stránka snímek nesmí číst');
  const b = new Uint8Array(await r.arrayBuffer());
  const obraz = b[0] === 0xff && b[1] === 0xd8 || b[0] === 0x89 && b[1] === 0x50 || String.fromCharCode(...b.slice(0, 4)) === 'RIFF';
  if (!obraz) throw new Error('místo obrázku přišlo ' + (r.headers.get('content-type') || 'něco jiného'));
  if (b.length < 2500) throw new Error(`prázdný obrázek (${b.length} B)`);
  return b.length;
}

// Úřední servery mívají krátké odstávky. Neúspěch se počítá až napotřetí.
const chyby = {};
for (const pauza of [0, 20000, 60000]) {
  if (!fronta.length) break;
  await new Promise(ok => setTimeout(ok, pauza));
  const znovu = [], cekaji = [...fronta];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let id; (id = cekaji.shift());) {
      try { console.log(`✓ ${id} · ${ORTOFOTA[id].nazev} (${Math.round(await zkus(id) / 1024)} kB)`); delete chyby[id]; }
      catch (e) { chyby[id] = e.cause?.code || e.message; znovu.push(id); }
    }
  }));
  fronta = znovu;
}
for (const [id, proc] of Object.entries(chyby)) console.log(`✗ ${id} · ${ORTOFOTA[id].nazev}: ${proc} · podmínky: ${ORTOFOTA[id].odkaz}`);
if (fronta.length) process.exitCode = 1;
else console.log('Všechny služby odpovídají.');
