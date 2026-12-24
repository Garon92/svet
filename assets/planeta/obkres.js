// Doplní domy, které mapa nemá. Připraví snímek celého výřezu, rozdělí ho mezi
// pomocná vlákna a z obdélníků udělá stavby. Kde domy chybí, rozhoduje chybejici-domy.js.
import { BODU, BUNKA, KROK, POLOMER, kdeChybi, kdeZbyva, naDomy, porovnej, prekladiste, rozdel, sitStrech, volnaMista, vyrizni } from './chybejici-domy.js?v=d3991962';
import { dlazdice, umisteni } from './letecky-mapa.js?v=d3991962';
import { bezPrekryvu, obkresli } from './obkres-strech.js?v=d3991962';
import { ORTOFOTA, adresa, jePrazdna } from './ortofota.js?v=d3991962';
import { lhuta } from './sit.js?v=d3991962';
import { nacti } from './snimky.js?v=d3991962';
import { zvyk } from './parcely.js?v=d3991962';

// Napůl zmapované město poznáme podle aspoň čtyř buněk, kde volná plocha vypadá jako střechy.
const Z = 16, NEJVIC = 20000, VEDLE = 8, MESTO = 4, OKOLI = 40;

// Uprostřed je snímek, který už hra má, kolem něj dlaždice o stupeň hrubší.
// Stahují se jen ty, bez kterých by některá z buněk zůstala bez obrazu.
async function obraz(origin, orto, bunky, signal) {
  const platno = new OffscreenCanvas(BODU, BODU).getContext('2d', { willReadFrequently:true }), { zaklad, misto } = umisteni(origin, Z, 1, orto?.zdroj === 'esri' ? orto.obraz.posun : undefined), m = misto[2];
  const vnitrni = orto?.obraz, kryto = vnitrni && ((x, z) => {
    const i = Math.floor(vnitrni.n / 2 + (x + vnitrni.dx) / vnitrni.krok), j = Math.floor(vnitrni.n / 2 + (z + vnitrni.dz) / vnitrni.krok), p = 4 * (j * vnitrni.n + i);
    return i >= 0 && j >= 0 && i < vnitrni.n && j < vnitrni.n && vnitrni.rgba[p + 3] > 0 && vnitrni.rgba[p] + vnitrni.rgba[p + 1] + vnitrni.rgba[p + 2] > 6;
  });
  const dlazdic = new Map();
  for (const b of bunky) for (let x = b.i * BUNKA - OKOLI; x <= (b.i + 1) * BUNKA + OKOLI; x += 52) for (let z = b.j * BUNKA - OKOLI; z <= (b.j + 1) * BUNKA + OKOLI; z += 52) {
    if (Math.max(Math.abs(x), Math.abs(z)) > BODU / 2 * KROK || kryto?.(x, z)) continue;
    const a = Math.floor(misto[0] + x * m), c = Math.floor(misto[1] + z * m);
    dlazdic.set(a + ',' + c, [a, c]);
  }
  await Promise.all([...dlazdic.values()].slice(0, 64).map(async ([a, c]) => {
    try {
      const soubor = await nacti(adresa(ORTOFOTA.esri, Z, zaklad[0] + a, zaklad[1] + c), signal, 240000, 'image/');
      if (jePrazdna('esri', soubor)) return;
      const o = await createImageBitmap(soubor), d = 1 / m / KROK;
      platno.drawImage(o, BODU / 2 + (a - misto[0]) * d, BODU / 2 + (c - misto[1]) * d, d, d);
      o.close();
    } catch { /* Bez téhle dlaždice se kus výřezu nedokreslí. */ }
  }));
  if (vnitrni) {
    const w = vnitrni.n, k = vnitrni.krok / KROK, o = new OffscreenCanvas(w, w);
    o.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(vnitrni.rgba.buffer, vnitrni.rgba.byteOffset, vnitrni.rgba.byteLength), w, w), 0, 0);
    platno.drawImage(o, BODU / 2 - vnitrni.dx / KROK - w / 2 * k, BODU / 2 - vnitrni.dz / KROK - w / 2 * k, w * k, w * k);
  }
  return { rgba:platno.getImageData(0, 0, BODU, BODU).data, dlazdic:dlazdic.size };
}

// Bez pomocných vláken se počítá tady, jen o něco déle.
function vypocet(uloha) {
  if (typeof Worker !== 'function') return obkresli(uloha);
  return new Promise(ok => {
    let w;
    const adresaVlakna = new URL('./obkres-delnik.js', import.meta.url), konec = v => { clearTimeout(cas); w?.terminate(); ok(v); }, cas = setTimeout(() => konec(null), 20000);
    adresaVlakna.search = new URL(import.meta.url).search;
    try {
      w = new Worker(adresaVlakna, { type:'module' });
      w.onmessage = ({ data }) => konec(data);
      w.onerror = () => konec(null);
      w.postMessage(uloha, [uloha.rgba.buffer, uloha.volno.buffer]);
    } catch { konec(null); }
  });
}

// Buňku bez snímku, třeba po výpadku sítě, si hra nepamatuje jako hotovou a příště ji zkusí znovu.
export function maSnimek(rgba, { i, j }) {
  const d = BUNKA / KROK, u = (i + POLOMER) * d, v = (j + POLOMER) * d;
  let ano = 0;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (rgba[4 * (Math.floor(v + (y + .5) * d / 8) * BODU + Math.floor(u + (x + .5) * d / 8)) + 3] > 0) ano++;
  return ano > 57;
}

// Obkreslí střechy v daných buňkách. Hotové jsou obrysy z předchozího kola, přes ně se nic nestaví.
async function projdi(data, s, bunky, { mi, mj, stat, vyska }, hotove = []) {
  const cas = lhuta(2600);
  let o;
  try { o = await obraz(data.origin, data.orto, bunky, cas.signal); } catch { return null; /* Bez snímku zůstane mapa, jaká je. */ }
  finally { cas.konec(); }
  const volno = volnaMista(data), pul = BUNKA / KROK / 2, dily = rozdel(bunky);
  const vysledky = await Promise.all(dily.map(d => vypocet({ rgba:vyrizni(o.rgba, BODU, d.u0, d.v0, d.n, 4), volno:vyrizni(volno, BODU, d.u0, d.v0, d.n), n:d.n, krok:KROK,
    dx:(BODU / 2 - d.n / 2 - d.u0) * KROK, dz:(BODU / 2 - d.n / 2 - d.v0) * KROK, strechy:s, sit:data.size, step:data.step, sever:data.origin[1] < 0 ? -1 : 1, pul,
    bunky:d.bunky.map(b => ({ u:(b.i + POLOMER) * 2 * pul + pul - d.u0, v:(b.j + POLOMER) * 2 * pul + pul - d.v0, cil:b.cil * 4 * pul * pul, overit:b.overit })) })));
  const naVyrez = (k, jmeno) => (vysledky[k]?.[jmeno] || []).map(r => ({ ...r, u:r.u + dily[k].u0, v:r.v + dily[k].v0 }));
  const prvni = bezPrekryvu(dily.flatMap((d, k) => naVyrez(k, 'prvni')), hotove), strechy = [...prvni, ...bezPrekryvu(dily.flatMap((d, k) => naVyrez(k, 'dalsi')), [...hotove, ...prvni])];
  const podle = new Map(bunky.map(b => [klic(b), []]));
  for (const r of strechy) podle.get((Math.floor(r.u / 2 / pul) - POLOMER) + ',' + (Math.floor(r.v / 2 / pul) - POLOMER))?.push(r);
  const zvlast = prekladiste(podle, data), zdejsi = { obvykle:zvyk(stat?.id, stat?.kont), vyska };
  return { strechy, dlazdic:o.dlazdic, platnych:vysledky.reduce((a, v) => a + (v?.platnych || 0), 0), hotove:dily.flatMap((d, k) => vysledky[k] ? d.bunky.map(b => ({ i:b.i, j:b.j, nove:!maSnimek(o.rgba, b),
    domy:naDomy(podle.get(klic(b)), { i:b.i + mi * VEDLE, j:b.j + mj * VEDLE }, zvlast.get(klic(b)), zdejsi) })) : []) };
}

const klic = b => b.i + ',' + b.j;
// Leží celá buňka i s okolím na snímku, který už hra má?
const naSnimku = (o, b) => o && Math.max(Math.abs((b.i + .5) * BUNKA + o.dx), Math.abs((b.j + .5) * BUNKA + o.dz)) + BUNKA / 2 + OKOLI <= o.n * o.krok / 2;

// Vrátí počet přidaných domů. Buňky, které už prošel sousední výřez, převezme beze změny,
// aby se hráči na rozhraní nic nepřestavělo. Úsporný režim dokreslí jen blízké okolí.
export async function dokresli(data, podil, { mrizka:[mi, mj] = [0, 0], minule, stat, vyska, uspora } = {}) {
  const misto = NEJVIC - data.buildings.length;
  if (!podil || !data.meta || data.meta.zaloha || misto < 100) return 0;
  const s = sitStrech(podil, data), vse = porovnej(data, s), hotove = [], kde = { mi, mj, stat, vyska };
  const zname = new Map((minule?.bunky || []).map(b => [klic(b), b]));
  for (const b of vse) {
    const z = zname.get((b.i + mi * VEDLE) + ',' + (b.j + mj * VEDLE));
    if (z) hotove.push({ i:b.i, j:b.j, domy:z.domy.map(d => ({ ...d, p:d.p.map(([x, y]) => [x - (mi - minule.mrizka[0]) * VEDLE * BUNKA, y - (mj - minule.mrizka[1]) * VEDLE * BUNKA]) })) });
  }
  const mam = new Set(hotove.map(klic)), blizko = r => b => Math.hypot(b.i + .5, b.j + .5) < r, nove = b => !mam.has(klic(b));
  const prazdne = kdeChybi(vse), chybi = prazdne.filter(nove), tusene = prazdne.length ? [] : kdeZbyva(vse).filter(nove), plan = new Set([...chybi, ...tusene].map(klic));
  for (const b of vse) if (nove(b) && !plan.has(klic(b))) hotove.push({ i:b.i, j:b.j, domy:[] });
  let zEsri = minule?.zEsri && hotove.some(b => b.domy.length), zbytek = !!minule?.zbytek;
  const pridej = v => { if (v) { hotove.push(...v.hotove); zEsri ||= v.dlazdic > 0; } };
  if (chybi.length) pridej(await projdi(data, s, uspora ? chybi.filter(blizko(5.5)) : chybi, kde));
  if (tusene.length) {
    // Nejdřív jen na snímku, který už tu je. Když se tam volná plocha střechám nepodobá,
    // je mapa nejspíš úplná a okolí se ani nestahuje.
    const cast = tusene.filter(blizko(uspora ? 5.5 : 9)), uvnitr = zbytek ? cast : cast.filter(b => naSnimku(data.orto?.obraz, b));
    const v = uvnitr.length >= (zbytek ? 1 : MESTO) ? await projdi(data, s, uvnitr, kde) : null;
    zbytek ||= v?.platnych >= MESTO;
    if (zbytek) {
      pridej(v);
      const dal = cast.filter(b => !uvnitr.includes(b));
      if (dal.length) pridej(await projdi(data, s, dal, kde, v.strechy));
    } else if (data.orto?.obraz) for (const b of tusene) hotove.push({ i:b.i, j:b.j, domy:[] });
  }
  data.obkres = { mrizka:[mi, mj], zEsri, zbytek, bunky:hotove.filter(b => !b.nove).map(b => ({ i:b.i + mi * VEDLE, j:b.j + mj * VEDLE, domy:b.domy })) };
  // Od středu ven, na okraji hustého města může dojít rozpočet na stavby.
  const domy = hotove.sort((a, b) => Math.hypot(a.i + .5, a.j + .5) - Math.hypot(b.i + .5, b.j + .5)).flatMap(b => b.domy).slice(0, misto);
  if (!domy.length) return 0;
  data.buildings = data.buildings.concat(domy.map(d => ({ ...d })));
  if (zEsri) data.meta.obkresEsri = 1;
  return data.meta.obkres = domy.length;
}
