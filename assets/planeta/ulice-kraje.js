import { losBodu } from './prostor.js?v=ee586d93';
import { ULICE_ZEMI } from './ulice-zeme.js?v=ee586d93';

// Povrch ulic, u kterých ho mapa neuvádí. Rozhodují sousední ulice se známým povrchem, a kde
// žádné nejsou, podíl nezpevněných ulic v zemi a hustota zástavby: v centrech bývá asfalt i tam,
// kde je na vesnici skoro všude hlína. Váhy vyšly z ulic se známým povrchem v 52 městech
// a vesnicích (docs/planeta-ulice.md). U jednotlivé ulice je to pořád odhad.
const omez = (x, a, b) => Math.min(b, Math.max(a, x));
const tabulka = new Map(ULICE_ZEMI.split(';').map(r => [r.slice(0, 3), r.slice(3).split(',').map(v => v / 100)]));
export const podilyUlic = stat => tabulka.get(stat);
// V chudší zemi má auto málokdo, prázdnější je ulice i parkoviště. Auta se soustředí do měst,
// proto odmocnina místo přímé úměry. Odhad z HDP na obyvatele, skutečné počty aut hra nezná.
// Kde chybí statistika ulic, chybí v tabulce i HDP. Mezi chudé země patří tyhle, zbytek jsou bohatá drobná území.
const bezTabulky = { COM:.04, SOL:.03, SAH:.1, KAS:.1 };
export const motorizace = stat => { const v = tabulka.get(stat)?.[6] ?? bezTabulky[stat]; return v === undefined ? 1 : omez(Math.sqrt(v / .3), .2, 1); };

const hlavni = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary']);
const DOSAH = 300, VAHA_ZEME = 1, USTUP = 5.1, HUSTOTA = 1.25, HLAVNI = 2.1;
const logit = p => Math.log(p / (1 - p)), sigma = x => 1 / (1 + Math.exp(-x));
const klic = (x, z, B) => Math.floor(x / B) * 4096 + Math.floor(z / B);

// Podíl nezpevněných ulic podle země a zástavby, bez místních důkazů. Hustota je objem domů
// na metr čtvereční okolí.
export const podilNezpevnenych = (zeme, hustota, hl) =>
  sigma(logit(omez(zeme, .01, .985)) - USTUP * (1 - Math.exp(-hustota / HUSTOTA)) - (hl ? HLAVNI : 0));

// Podíl ulic s chodníkem v zemi platí pro obvyklou zástavbu. Na vsi je chodník vzácnější,
// v bloku domů častější. Hustá tokijská čtvrť je bez něj, protože ho v Japonsku nemívá nikdo.
export function podilChodniku(zeme, hustota) {
  const q = Math.log((hustota + .15) / 1.65);
  return sigma(logit(omez(zeme, .02, .98)) + (q > 0 ? .9 : .6) * q);
}

const delka = p => { let d = 0; for (let i = 1; i < p.length; i++) d += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return d; };
const plocha = p => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return Math.abs(a) / 2; };

function hustotaZastavby({ buildings, vyskyDomu }) {
  const B = 40, sit = new Map();
  for (const b of buildings || []) {
    if (!b.p?.length) continue;
    const [x, z] = b.p[0], h = b.vyskaOSM || b.levels * 3.1 || b.h !== 5 && b.h || .7 * vyskyDomu?.(x, z) || 4, k = klic(x, z, B);
    sit.set(k, (sit.get(k) || 0) + plocha(b.p) * h);
  }
  return (x, z) => {
    let q = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) q += sit.get(klic(x + i * B, z + j * B, B)) || 0;
    return q / (9 * B * B);
  };
}

// Los drží na místě v krajině, takže sousední výřez dojde ke stejnému výsledku. Začátek čáry
// v dlaždici (kotva) se na rozdíl od prvního bodu ulice nemění s okrajem výřezu. Ulice téže
// čtvrti mají část losu společnou, povrch se proto střídá po čtvrtích, ne po jednotlivých ulicích.
function losy(t, [lon, lat]) {
  let [u, v] = t.kotva || [];
  if (u === undefined) {
    const s = (lat - t.p[0][1] / 111320) * Math.PI / 180;
    u = ((lon + t.p[0][0] / (111320 * Math.cos(lat * Math.PI / 180))) / 360 + .5) * 16384;
    v = (.5 - Math.asinh(Math.tan(s)) / (2 * Math.PI)) * 16384;
  }
  const a = Math.round(u * 512), b = Math.round(v * 512), c = Math.floor(u * 8), d = Math.floor(v * 8);
  return {
    sam: n => losBodu(a, b, n),
    ctvrt(n) { const s = .5 * (losBodu(a, b, n) + losBodu(c, d, n + 50)); return s < .5 ? 2 * s * s : 1 - 2 * (1 - s) ** 2; }
  };
}

// Pěšina v zeleni bez údaje mívá stejný povrch jako známé pěšiny kolem ní. Kde žádné nejsou, bývá
// asfaltová nebo mlatová, v zemi s hliněnými ulicemi hliněná. Dlažba z městských chodníků tam nepatří.
const DRUHY_PESIN = { asphalt:'asphalt', chipseal:'asphalt', concrete:'concrete', 'concrete:plates':'concrete', paving_stones:'paving_stones', brick:'paving_stones',
  sett:'sett', stone:'sett', cobblestone:'sett', unhewn_cobblestone:'sett', compacted:'compacted', fine_gravel:'compacted', gravel:'compacted', pebblestone:'compacted',
  dirt:'dirt', ground:'dirt', grass:'dirt', mud:'dirt' };
const SYPKE = new Set(['compacted', 'dirt']), PESI = new Set([undefined, 'footway', 'pedestrian', 'path']);
function povrchyPesin({ roads, cover, size, step, origin }, nezpevnene) {
  if (!cover || !size) return;
  const zelen = (x, z) => [10, 20, 30, 40, 41, 90].includes(cover[(size * size - 1) / 2 + Math.round(x / step) + size * Math.round(z / step)]);
  const B = 175, znama = new Map(), nezname = [];
  for (const t of roads) {
    if (t.trida !== 'path' || t.koleje || t.most || t.chodnik || !PESI.has(t.podtrida) || !(t.p?.length > 1)) continue;
    const [x, z] = t.p[t.p.length >> 1], druh = DRUHY_PESIN[t.dlazdeni];
    if (!zelen(x, z)) continue;
    if (!t.dlazdeni && t.povrch !== 'unpaved') nezname.push({ t, x, z });
    else if (druh && !t.odhadPovrchu) {
      const k = klic(x, z, B);
      if (!znama.has(k)) znama.set(k, []);
      znama.get(k).push({ x, z, druh, w: Math.min(200, delka(t.p)) });
    }
  }
  for (const { t, x, z } of nezname) {
    const vahy = nezpevnene > .5 ? { asphalt:15, compacted:30, dirt:60 } : { asphalt:60, compacted:45 };
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (const s of znama.get(klic(x + i * B, z + j * B, B)) || [])
      vahy[s.druh] = (vahy[s.druh] || 0) + s.w * Math.exp(-((s.x - x) ** 2 + (s.z - z) ** 2) / DOSAH ** 2);
    // Převažující druh dostane víc, než je jeho podíl. Pěšiny jednoho parku se obvykle neliší.
    const pevna = t.povrch === 'paved' || t.zpevneno, vyber = Object.entries(vahy).filter(([d]) => !pevna || !SYPKE.has(d)).map(([d, v]) => [d, v ** 1.6]);
    let c = losy(t, origin).ctvrt(5) * vyber.reduce((s, v) => s + v[1], 0);
    const druh = (vyber.find(v => (c -= v[1]) < 0) || vyber[0])[0];
    t.dlazdeni = druh;
    t.povrch = SYPKE.has(druh) ? 'unpaved' : 'paved';
    if (SYPKE.has(druh)) t.odhadPovrchu = true;
  }
}

export function doplnPovrchyUlic(data, profil, hustota = hustotaZastavby(data)) {
  const stat = profil.stat || profil.odhadJizdy, zeme = tabulka.get(stat);
  if (!zeme || !data.roads?.length || !data.origin) return;
  const [nezp, hlina, beton, dlazba, kostky, chodnik] = zeme, B = 100;
  const sucho = profil.pas === 'sucho' && Math.abs(data.origin[1]) < 36;
  const sypky = (los, podil = hlina) => los.ctvrt(2) < podil ? sucho ? 'sand' : 'dirt' : 'compacted';
  const ulice = [], znama = new Map();
  for (const t of data.roads) {
    if (t.koleje || t.most || !t.p || t.p.length < 2) continue;
    const [x, z] = t.p[t.p.length >> 1], hl = hlavni.has(t.trida);
    if (t.trida === 'track' || t.trida === 'path') {
      // Polní a lesní cesta bez údaje má povrch z hlíny nebo štěrku. V obci to u pěšiny neplatí.
      if (t.povrch === 'paved' || t.zpevneno) { t.povrch = 'paved'; continue; }
      if (t.trida === 'path' && !t.povrch && !(t.podtrida === 'path' && !t.dlazdeni && hustota(x, z) < .12)) continue;
      t.povrch = 'unpaved';
      if (!t.dlazdeni || t.dlazdeni === 'unpaved') { t.dlazdeni = sypky(losy(t, data.origin), Math.max(.55, hlina)); t.odhadPovrchu = true; }
      continue;
    }
    if (!t.povrch && !t.zpevneno) { ulice.push({ t, x, z, hl }); continue; }
    if (t.povrch === 'unpaved' && (!t.dlazdeni || t.dlazdeni === 'unpaved')) { t.dlazdeni = sypky(losy(t, data.origin)); t.odhadPovrchu = true; }
    const k = klic(x, z, B);
    if (!znama.has(k)) znama.set(k, []);
    znama.get(k).push({ x, z, hl, w: Math.min(3, delka(t.p) / 80), hlina: t.povrch === 'unpaved', druh: t.dlazdeni });
  }
  const n = Math.ceil(DOSAH * 1.7 / B), cihly = stat === 'NLD' || stat === 'BEL';
  let nezpevnenych = 0, bezChodniku = 0;
  for (const { t, x, z, hl } of ulice) {
    const h = hustota(x, z), los = losy(t, data.origin);
    let vse = VAHA_ZEME, nezpevnene = VAHA_ZEME * podilNezpevnenych(nezp, h, hl), znameDruhy = 6, vBetonu = 6 * beton, vDlazbe = 6 * dlazba, vKostkach = 6 * kostky;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const s of znama.get(klic(x + i * B, z + j * B, B)) || []) {
      if (s.hl !== hl) continue;
      const w = s.w * Math.exp(-((s.x - x) ** 2 + (s.z - z) ** 2) / DOSAH ** 2);
      vse += w;
      if (s.hlina) nezpevnene += w;
      else if (s.druh) {
        znameDruhy += w;
        if (s.druh.startsWith('concrete')) vBetonu += w;
        else if (s.druh === 'paving_stones' || s.druh === 'brick') vDlazbe += w;
        else if (s.druh === 'sett' || s.druh.includes('cobblestone')) vKostkach += w;
      }
    }
    if (los.ctvrt(1) < nezpevnene / vse) {
      t.povrch = 'unpaved';
      t.dlazdeni = sypky(los);
      t.odhadPovrchu = true;
      nezpevnenych++;
      continue;
    }
    // Hlavní silnice bývá asfaltová i ve čtvrti s dlážděnými ulicemi. Betonové jsou obě.
    const c = los.ctvrt(3) * znameDruhy, kamen = !hl && t.trida !== 'busway';
    if (c < vBetonu * (hl ? .7 : 1)) t.dlazdeni = 'concrete';
    else if (kamen && c < vBetonu + vDlazbe) t.dlazdeni = cihly ? 'brick' : 'paving_stones';
    else if (kamen && c < vBetonu + vDlazbe + vKostkach) t.dlazdeni = 'sett';
  }
  // Chodník má v obytné ulici jen část zemí.
  for (const t of data.roads) {
    if (t.trida !== 'minor' || t.koleje || t.most || t.chodnikZMapy || t.chodnikPovrch || t.povrch === 'unpaved' || !(t.w >= 5) || t.p?.length < 2) continue;
    const [x, z] = t.p[t.p.length >> 1];
    if (losy(t, data.origin).sam(4) > podilChodniku(chodnik, hustota(x, z))) { t.chodnikZMapy = [-1, -1]; bezChodniku++; }
  }
  // Pěšina i parkoviště mezi hliněnými ulicemi jsou také hliněné a nemají čáry.
  const hlinene = hlinenaCtvrt(data.roads);
  for (const p of data.parkoviste || []) if (!p.povrch && p.p?.length && hlinene(...p.p[0]) > .5) p.povrch = sucho ? 'sand' : 'compacted';
  for (const t of data.roads) {
    if (t.trida !== 'path' || t.koleje || t.most || t.podtrida === 'steps' || t.povrch || t.zpevneno || t.dlazdeni || !(t.p?.length > 1)) continue;
    if (hlinene(...t.p[t.p.length >> 1]) > .5) { t.povrch = 'unpaved'; t.dlazdeni = sypky(losy(t, data.origin)); t.odhadPovrchu = true; }
  }
  povrchyPesin(data, nezp);
  if (data.meta) data.meta.odhadPovrchu = { neznamych: ulice.length, nezpevnenych, bezChodniku };
}

// Podíl hliněných ulic v okolí místa. Dvory a prostranství mezi domy mívají stejný povrch jako
// ulice před nimi. Bez ulic poblíž platí podíl z celého výřezu.
export function hlinenaCtvrt(roads) {
  const B = 50, sit = new Map();
  let vse = 0, hlinene = 0;
  for (const t of roads || []) {
    if (t.koleje || t.most || t.trida === 'path' || t.trida === 'track' || !(t.p?.length > 1)) continue;
    const h = t.povrch === 'unpaved';
    for (let i = 1; i < t.p.length; i++) {
      const [x, z] = t.p[i - 1], dx = t.p[i][0] - x, dz = t.p[i][1] - z, l = Math.hypot(dx, dz), n = Math.ceil(l / 25);
      for (let j = 0; j < n; j++) {
        const k = klic(x + dx * (j + .5) / n, z + dz * (j + .5) / n, B), b = sit.get(k) || [0, 0];
        b[0] += l / n; if (h) b[1] += l / n;
        sit.set(k, b);
      }
      vse += l; if (h) hlinene += l;
    }
  }
  const celkem = vse ? hlinene / vse : 0;
  const podil = (x, z) => {
    let a = 0, b = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const c = sit.get(klic(x + i * B, z + j * B, B)), w = i || j ? .4 : 1;
      if (c) { a += c[0] * w; b += c[1] * w; }
    }
    return a ? b / a : celkem;
  };
  return Object.assign(podil, { celkem });
}
