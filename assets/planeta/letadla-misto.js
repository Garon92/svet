// Která letadla na letišti stojí. Místo, směr a velikost jsou z leteckého snímku, sousední
// svět převezme už nalezená, aby se při přeletu nic nepohnulo ani nepřebarvilo.
import { spojDrahy } from './letiste.js?v=423d6fd3';
import { letadlaNaSnimku } from './letadla-snimek.js?v=423d6fd3';
import { TYPY, dotykaSe, naLetadle, smerLetadla } from './letadlo-tvar.js?v=423d6fd3';
import { stopyLetadel, zahladLetadla } from './letadla-stopy.js?v=423d6fd3';
import { uvnitr, vPlose } from './prostor.js?v=423d6fd3';

const SVET = 1024;

function delnik(zprava) {
  let w, cas, konec;
  const vysledek = new Promise(ok => { konec = v => { clearTimeout(cas); w?.terminate(); ok(v); }; }), adresa = new URL('./letadla-delnik.js', import.meta.url);
  adresa.search = new URL(import.meta.url).search;
  cas = setTimeout(() => konec(null), 15000);
  try {
    w = new Worker(adresa, { type: 'module' });
    w.onmessage = ({ data }) => konec(data);
    w.onerror = () => konec(null);
    w.postMessage(zprava, [zprava.ukol[0].rgba.buffer]);
  } catch { konec(null); }
  return { vysledek, posli: nalezene => w?.postMessage({ nalezene }) };
}
// Podle předloh hledá jedno vlákno, podle ramen kříže druhé. Když druhé selže, první to udělá samo.
function hledani([obraz, letiste, stavby]) {
  if (typeof Worker !== 'function') return letadlaNaSnimku(obraz, letiste, stavby);
  const kopie = () => ({ ...obraz, rgba: obraz.rgba.slice() }), hlavni = delnik({ ukol: [kopie(), letiste, stavby] });
  if (letiste.plochy.length) delnik({ ukol: [kopie(), letiste, stavby], jenKrize: true }).vysledek.then(hlavni.posli);
  return hlavni.vysledek;
}

// Příď nesmí zajet do zdi. Snímek má bod po metru a půl a budova na něm bývá nakloněná.
function odstup(a, domy) {
  const [dx, dz] = smerLetadla(a), kousek = 1;
  for (let k = 0; k <= 9; k++) {
    const b = { ...a, x: a.x - dx * k * kousek, z: a.z - dz * k * kousek }, mista = [[0, -2.5], [0, 0], [-1.2, 1.5], [1.2, 1.5]].map(([v, o]) => naLetadle(b, v, o));
    if (!mista.some(([x, z]) => domy.some(d => x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1 && uvnitr(d.p, x, z)))) return b;
  }
  return null;
}

// Domy, které na stojánce obkreslil ze snímku počítač, bývají právě letadla.
function vDosahu(buildings, rozsah, apron) {
  const domy = [];
  for (const b of buildings) {
    const { p } = b, [x0, x1, z0, z1] = [0, 1].flatMap(s => [Math.min(...p.map(q => q[s])), Math.max(...p.map(q => q[s]))]);
    if (x1 < rozsah[0] || x0 > rozsah[2] || z1 < rozsah[1] || z0 > rozsah[3] || (b.vyskaOSM || b.h || 5) < 3 || b.vida && vPlose(apron, (x0 + x1) / 2, (z0 + z1) / 2)) continue;
    domy.push({ p, x0, x1, z0, z1, nahore: b.spodek > 3 });
  }
  return domy;
}

// První polovina práce potřebuje jen mapu a snímek, začíná proto hned, jak dorazí. Vrací slib.
export async function prohledejSnimek({ letiste: l, buildings }, obraz, uspora) {
  if (!l || !obraz || !l.plochy.some(q => q.druh === 'apron' || q.druh === 'aerodrome')) return null;
  const { rgba, n, krok, dx, dz } = obraz, druhu = d => l.plochy.filter(q => q.druh === d).map(q => ({ p: q.p })), pul = n * krok / 2, dosah = uspora ? 560 : 1e4, apron = druhu('apron');
  const rozsah = [Math.max(-dosah, -pul - dx), Math.max(-dosah, -pul - dz), Math.min(dosah, pul - dx), Math.min(dosah, pul - dz)];
  // Barvy se mezitím ladí, dlaždice pro oko hráče mají ale původní.
  const surovy = { rgba: rgba.slice(), n, krok, dx, dz };
  const nove = await hledani([surovy, { plochy: apron, arealy: druhu('aerodrome'), pojezdy: l.pojezdy.map(({ p }) => ({ p })), drahy: spojDrahy(l.drahy).map(({ a, b }) => ({ a, b })),
    brany: l.brany.map(({ x, z }) => ({ x, z })), velke: l.brany.length > 3, rozsah }, vDosahu(buildings, rozsah, apron.map(a => a.p)).map(d => d.p)]);
  return nove && { nove, rozsah, surovy, apron: apron.map(a => a.p) };
}

export async function najdiLetadla(data, { mrizka: [mi, mj] = [0, 0], minule, uspora, nalez } = {}) {
  const o = data.orto?.obraz, prevzate = (minule?.mista || []).map(a => ({ ...a, x: a.x - (mi - minule.mrizka[0]) * SVET, z: a.z - (mj - minule.mrizka[1]) * SVET }))
    .filter(a => Math.max(Math.abs(a.x), Math.abs(a.z)) < 1230);
  const hotovo = await (nalez || prohledejSnimek(data, o, uspora));
  if (!hotovo) return prevzate.length ? { mrizka: [mi, mj], mista: prevzate } : null;
  // Hledač znal jen domy z mapy. Kde mezitím přibyl dům odjinud, tam letadlo nestálo.
  const { nove, surovy, apron } = hotovo, [kx, kz] = o ? [o.dx - surovy.dx, o.dz - surovy.dz] : [0, 0], rozsah = hotovo.rozsah.map((v, i) => v - (i % 2 ? kz : kx));
  // Hledání začalo dřív, než se snímek srovnal s mapou.
  if (kx || kz) { for (const a of nove) { a.x -= kx; a.z -= kz; } surovy.dx += kx; surovy.dz += kz; }
  const domy = vDosahu(data.buildings, rozsah, apron), pod = a => domy.some(d => a.x > d.x0 && a.x < d.x1 && a.z > d.z0 && a.z < d.z1 && uvnitr(d.p, a.x, a.z));
  // Co prohledal předchozí svět, platí dál. Druhý výřez má body jinde a mohl by se splést jinak.
  const znam = minule?.rozsah && (() => { const [sx, sz] = [(mi - minule.mrizka[0]) * SVET, (mj - minule.mrizka[1]) * SVET], [x0, z0, x1, z1] = minule.rozsah; return a => a.x > x0 - sx + 45 && a.x < x1 - sx - 45 && a.z > z0 - sz + 45 && a.z < z1 - sz - 45; })();
  const mista = [...prevzate], male = a => a.typ === 'vrtule';
  // Malá letadla přijdou na řadu poslední, protože za ně hledač někdy vezme ocas velkého.
  for (const a of nove.sort((a, b) => male(a) - male(b))) {
    if (znam?.(a) || pod(a) || mista.some(b => Math.hypot(a.x - b.x, a.z - b.z) < .4 * (TYPY[a.typ].rozpeti * a.meritko + TYPY[b.typ].rozpeti * b.meritko) || male(a) && !male(b) && dotykaSe(b, a.x, a.z, 4))) continue;
    const t = TYPY[a.typ], posun = (t.stred - t.L / 2) * a.meritko, [dx, dz] = smerLetadla(a), b = odstup({ ...a, x: a.x + dx * posun, z: a.z + dz * posun }, domy.filter(d => !d.nahore));
    if (!b) continue;
    // Letadla jedné společnosti stojí u sebe, proto má svou náhodu i kus letiště kolem.
    const X = b.x + mi * SVET, Z = b.z + mj * SVET;
    mista.push({ ...b, los: los(X, Z), kout: los(Math.floor(X / 330) * 4, Math.floor(Z / 330) * 4) });
  }
  const vysledek = { mrizka: [mi, mj], rozsah, mista };
  if (!mista.length) return vysledek;
  const stopy = stopyLetadel(surovy, mista, domy);
  if (o) zahladLetadla(o, stopy);
  // Dlaždice pro oko hráče leží dál tam, kde je vydavatel vyfotil.
  const [px, pz] = o?.posun || [0, 0];
  return { ...vysledek, zaplaty: zahladLetadla(surovy, stopy).map(z => ({ ...z, x0: z.x0 + px, z0: z.z0 + pz })) };
}
// Náhoda podle místa na Zemi: stejné letadlo má pokaždé stejné barvy.
export function los(x, z) {
  let h = Math.imul(Math.round(x / 4), 374761393) + Math.imul(Math.round(z / 4), 668265263) | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
