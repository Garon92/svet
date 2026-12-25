import { omez } from './prostor.js?v=0e2abc97';
import { podilyUlic } from './ulice-kraje.js?v=0e2abc97';

// Šířka vozovky od obrubníku k obrubníku, tedy i s místem pro stojící auta. Mapa ji uvádí jen
// výjimečně. Pravidlo vyšlo z 278 úseků ulic v 84 čtvrtích změřených na leteckých snímcích
// (docs/planeta-ulice.md): rozhoduje místo mezi domy, hustota obyvatel, druh ulice a země.
// U jednotlivé ulice je to odhad, obvyklá chyba je kolem metru a půl.
const TRIDY = { minor:[0, 5.5], tertiary:[.143, 6.5], secondary:[.258, 7.5] };

// O kolik procent jsou ulice v zemi širší než jinde. Čísla do středníku vyšla ze snímků,
// za ním je odhad podle okolních zemí.
const ZEME = new Map();
const ODHAD = '18 QAT KWT OMN,5 IRQ JOR LBN ISR PSE DZA TUN LBY,10 NGA GHA ETH TZA UGA RWA ZMB ZWE MOZ AGO COD CMR CIV SEN BFA NER TCD SDN SSD SOM MWI MDG BWA NAM GIN SLE LBR TGO BEN GAB CAF ERI DJI GMB GNB MRT BDI LSO SWZ,' +
  '4 GTM HND SLV NIC CRI PAN CUB DOM HTI JAM BLZ TTO,-6 ARG URY PRY BOL ECU VEN GUY SUR,-8 BEL LUX CHE AUT IRL PRT GRC CYP MLT,-12 NOR SWE DNK FIN ISL TWN HKG MAC,6 SVK HRV HUN IDN KHM LAO MMR SGP BRN,-15 LTU LVA EST MDA ARM AZE,-10 BGD NPL BTN';
const ZMERENE = '26 KEN,25 SAU,22 ARE,21 MLI,20 YEM,19 USA,18 BGR,12 CZE,17 ITA MAR,16 CAN,13 VNM,11 SVN POL,10 PHL,7 IRN TLS,6 KAZ MEX,3 PRI,2 MYS THA,1 PER,-1 SYR,-2 AUS ZAF,-3 BHR,-4 GBR COG,-6 UKR CHN,-7 DEU,-8 ESP,-9 FRA,-10 GEO,' +
  '-11 ROU EGY NLD,-12 TUR KOS CHL,-13 IND,-17 KOR,-18 LKA,-21 SRB,-22 JPN,-27 COL,-28 RUS,-35 BLR';
for (const s of (ODHAD + ',' + ZMERENE).split(',')) { const [n, ...staty] = s.split(' '); for (const k of staty) ZEME.set(k, n / 100); }
// Mimo souvislou zástavbu platí obvyklá šířka silnice, v Americe a v Austrálii jsou široké i tam.
const VENKOV = { USA:7.4, CAN:7.4, AUS:6.8, NZL:6.8 };

const DALEKO = 26, KROK = 8, B = 24;
const klic = (x, z) => Math.floor(x / B) * 65536 + Math.floor(z / B);
const kvantil = (a, q) => { a.sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(q * a.length))]; };

// Šířka ulice, kde mapa zná jen její druh. Místo mezi domy udáváme, jen když jsou po obou stranách.
export function odhadSirky({ trida, jednosmerka, mezi, lide = -1, stat }) {
  const [vaha, obvykla] = TRIDY[trida], hdp = (podilyUlic(stat)?.[6] ?? .2) * 100, zeme = ZEME.get(stat) || 0;
  const hustota = lide < 0 ? 6000 : lide;
  let w = 1.945 + vaha + (jednosmerka ? .096 : 0) + .074 * Math.log(omez(hustota, 300, 40000) / 8000) + .053 * Math.log(Math.max(1, hdp) / 30) + zeme;
  if (mezi) w += .201 + .48 * Math.log(omez(mezi, 4, 22) / 22);
  // Řídká vesnice ve vzorku nebyla, tam se odhad vrací k obvyklé šířce silnice.
  const mesto = mezi && mezi < 14 ? 1 : omez(Math.log(hustota / 500) / Math.log(6), 0, 1);
  const venkov = (VENKOV[stat] || 5.5) + obvykla - 5.5;
  return Math.exp(mesto * w + (1 - mesto) * Math.log(venkov));
}

// Obyvatelé na km² z mřížky po sto metrech, plynule mezi jejími body. Sousední svět má mřížku jinak položenou.
function lideKolem(mrizka, x, z) {
  if (!mrizka) return -1;
  const u = x / 100 + 15.5, v = z / 100 + 15.5;
  let s = 0, n = 0;
  for (let i = Math.floor(u); i <= Math.floor(u) + 1; i++) for (let j = Math.floor(v); j <= Math.floor(v) + 1; j++) {
    const h = mrizka[omez(i, 0, 31) + 32 * omez(j, 0, 31)], w = (1 - Math.abs(u - i)) * (1 - Math.abs(v - j));
    if (h >= 0) { s += w * h; n += w; }
  }
  return n > .2 ? s / n : -1;
}

const vhodna = t => TRIDY[t.trida] && !t.most && !t.tunel && !t.koleje && !(t.w === 3.8 && !t.pruhy && !t.sirkaZMapy) && t.p?.length > 1 &&
  !['parking_aisle', 'driveway', 'alley', 'pedestrian'].includes(t.podtrida);
const pesky = t => t.trida === 'path' && !t.most && !t.tunel && !t.koleje && !t.sirkaZMapy && t.p?.length > 1 && ['pedestrian', 'footway', undefined].includes(t.podtrida);

// Stěny domů v síti po 24 metrech. Dílům, které začínají ve výšce, se ulice nevyhýbá.
function stenyDomu({ buildings, vyskyDomu }) {
  const sit = new Map();
  for (const b of buildings || []) {
    if (!(b.p?.length > 2) || b.spodek > 2.4 || b.min_height > 2.4 || b.nosnikMostu || b.kamen) continue;
    const [x, z] = b.p[0], v = b.vyskaOSM || b.levels * 3.1 || b.h !== 5 && b.h || .8 * vyskyDomu?.(x, z) || 5;
    for (let i = 0, j = b.p.length - 1; i < b.p.length; j = i++) {
      const [x, z] = b.p[j], [u, w] = b.p[i], s = [x, z, u - x, w - z, v > 9.5];
      for (let a = Math.floor(Math.min(x, u) / B); a <= Math.floor(Math.max(x, u) / B); a++)
        for (let c = Math.floor(Math.min(z, w) / B); c <= Math.floor(Math.max(z, w) / B); c++) {
          const k = a * 65536 + c;
          if (!sit.has(k)) sit.set(k, []);
          sit.get(k).push(s);
        }
    }
  }
  // Vzdálenost nejbližší stěny v daném směru a jestli patří vysokému domu.
  return (x, z, nx, nz) => {
    let nej = DALEKO, vysoky = false, minule;
    for (let t = 0; t <= DALEKO; t += B / 2) {
      const k = klic(x + nx * Math.min(t, DALEKO), z + nz * Math.min(t, DALEKO));
      if (k === minule) continue;
      minule = k;
      for (const [px, pz, a, b, v] of sit.get(k) || []) {
        const d = nx * b - nz * a;
        if (Math.abs(d) < 1e-9) continue;
        const r = ((px - x) * b - (pz - z) * a) / d, s = ((px - x) * nz - (pz - z) * nx) / d;
        if (r > 0 && r < nej && s >= 0 && s <= 1) { nej = r; vysoky = v; }
      }
      if (nej < t - B / 2) break;
    }
    return nej < DALEKO ? [nej, vysoky] : undefined;
  };
}

// Osy ostatních cest. Vozovka nesmí zasáhnout do protisměru vedeného zvlášť ani na chodník s vlastní osou.
function sousedniOsy(roads) {
  const sit = new Map(), dosah = 15;
  for (const t of roads) {
    if (t.most || t.tunel || t.koleje || t.podtrida === 'steps' || !(t.p?.length > 1)) continue;
    const auta = t.trida !== 'path' && t.trida !== 'track';
    for (let i = 1; i < t.p.length; i++) {
      const [x, z] = t.p[i - 1], [u, v] = t.p[i], d = Math.hypot(u - x, v - z);
      if (d < .5) continue;
      const s = { t, x, z, dx:(u - x) / d, dz:(v - z) / d, d, auta };
      for (let a = Math.floor((Math.min(x, u) - dosah) / B); a <= Math.floor((Math.max(x, u) + dosah) / B); a++)
        for (let c = Math.floor((Math.min(z, v) - dosah) / B); c <= Math.floor((Math.max(z, v) + dosah) / B); c++) {
          const k = a * 65536 + c;
          if (!sit.has(k)) sit.set(k, []);
          sit.get(k).push(s);
        }
    }
  }
  return (t, x, z, dx, dz) => {
    const volno = [Infinity, Infinity];
    for (const s of sit.get(klic(x, z)) || []) {
      if (s.t === t || (s.t.vrstva || 0) !== (t.vrstva || 0) || Math.abs(s.dx * dx + s.dz * dz) < .94) continue;
      const u = (x - s.x) * s.dx + (z - s.z) * s.dz;
      if (u < -1 || u > s.d + 1) continue;
      const bok = (s.x + s.dx * u - x) * dz - (s.z + s.dz * u - z) * dx, d = Math.abs(bok);
      if (d < 1.2 || d > dosah) continue;
      const mez = !s.auta ? d - Math.max(.9, s.t.w / 2 + .06) : TRIDY[s.t.trida] ? d / 2 - .25 : d - s.t.w / 2 - .4;
      volno[bok > 0 ? 0 : 1] = Math.min(volno[bok > 0 ? 0 : 1], mez);
    }
    return volno;
  };
}

// Vzorky po osmi metrech od začátku celé ulice, ne od okraje výřezu. Sousední svět tak měří totéž.
function zmer(t, stena, soused, mokro) {
  const v = [];
  let ujeto = -(KROK - (t.usek?.[0] || 0) % KROK) % KROK, od = 0;
  for (let i = 1; i < t.p.length; i++) {
    const [x, z] = t.p[i - 1], a = t.p[i][0] - x, b = t.p[i][1] - z, d = Math.hypot(a, b), dx = a / d, dz = b / d;
    if (!(d > .01)) continue;
    let s = ujeto < 0 ? -ujeto : (KROK - ujeto % KROK) % KROK;
    // Krátká ulice by jinak zůstala bez jediného vzorku.
    if (!v.length && i === t.p.length - 1 && s >= d) s = d / 2;
    for (; s < d; s += KROK) {
      const px = x + dx * s, pz = z + dz * s, volno = soused(t, px, pz, dx, dz);
      const boky = [1, -1].map(k => stena(px, pz, dz * k, -dx * k));
      if (mokro) for (const k of [0, 1]) for (let r = 2; r < 9; r += 1.4)
        if (mokro(px + dz * (k ? -r : r), pz - dx * (k ? -r : r))) { volno[k] = Math.min(volno[k], Math.max(t.w / 2, r - 1.4)); break; }
      v.push({ d:od + s, boky, volno });
    }
    ujeto += d; od += d;
  }
  return v;
}

// Vzdálenost, do které překážka zasahuje na dané části délky ulice. Osamělý vystouplý roh ulici nezúží.
const kdeZacina = (a, podil) => kvantil(a.map(v => v ?? Infinity), podil);

// Co je mezi domy: vzdálenost stěn vlevo a vpravo, jak souvislé jsou a jestli patří vysokým domům.
function strana(vzorky, k) {
  const stena = vzorky.filter(v => v.boky[k]), n = vzorky.length || 1;
  if (!stena.length) return { podil:0 };
  const d = stena.map(v => v.boky[k][0]);
  return { podil:stena.length / n, blizko:kdeZacina(vzorky.map(v => v.boky[k]?.[0]), .15), nejbliz:Math.min(...d), obvykle:kvantil(d, .28), vysoke:stena.filter(v => v.boky[k][1]).length / stena.length };
}

// Kudy ulice pokračuje za křižovatkou nebo za okrajem dlaždice. Bez vyrovnání by se obrubník lámal u každého domu.
function navaznosti(ulice) {
  const uzly = new Map(), konce = [];
  for (const u of ulice) for (const k of [0, 1]) {
    const p = u.t.p, n = p.length - 1, a = p[k ? n : 0];
    let j = 1;
    while (j < n && Math.hypot(p[k ? n - j : j][0] - a[0], p[k ? n - j : j][1] - a[1]) < 4) j++;
    const b = p[k ? n - j : j], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    const konec = { u, x:a[0], z:a[1], dx:(a[0] - b[0]) / d, dz:(a[1] - b[1]) / d }, id = Math.round(a[0]) * 65536 + Math.round(a[1]);
    if (!uzly.has(id)) uzly.set(id, []);
    uzly.get(id).push(konec);
    konce.push(konec);
  }
  for (const k of konce) {
    let nej = .87;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of uzly.get((Math.round(k.x) + i) * 65536 + Math.round(k.z) + j) || []) {
      if (q.u === k.u || Math.hypot(q.x - k.x, q.z - k.z) > .6) continue;
      const smer = -(k.dx * q.dx + k.dz * q.dz);
      if (smer > nej) { nej = smer; k.dal = q; }
    }
  }
  for (const k of konce) if (k.dal?.dal === k) k.u.sousedi.push(k.dal.u);
}

const zaokrouhli = w => Math.round(w * 2) / 2;

// Doplní šířku ulicím, u kterých ji mapa neuvádí. Vrátí záznam o stěnách pro chodníky.
export function sirkyUlic(data, stat, mokro) {
  const { roads, buildings } = data, zaznam = new Map();
  if (!roads?.length || !buildings?.length) return zaznam;
  const stena = stenyDomu(data), soused = sousedniOsy(roads), ulice = [];
  for (const t of roads) {
    const auta = vhodna(t);
    if (!auta && !pesky(t)) continue;
    const vzorky = zmer(t, stena, soused, mokro);
    if (!vzorky.length) continue;
    const [l, r] = [strana(vzorky, 0), strana(vzorky, 1)], mezi = Math.min(l.podil, r.podil) >= .45 && l.obvykle + r.obvykle <= 30 ? l.obvykle + r.obvykle : 0;
    if (!auta) {
      // Pěší ulička mezi domy je dlážděná od zdi ke zdi.
      if (mezi && Math.min(l.podil, r.podil) >= .6 && mezi <= (t.podtrida === 'pedestrian' ? 17 : 4.6)) {
        const w = Math.min(2 * Math.min(l.blizko, r.blizko) + .1, mezi - .2, 12);
        if (w > t.w) { t.w = Math.round(w * 10) / 10; t.odhadSirky = true; }
      }
      continue;
    }
    const delka = t.p.reduce((s, p, i) => i ? s + Math.hypot(p[0] - t.p[i - 1][0], p[1] - t.p[i - 1][1]) : 0, 0);
    const p = t.p[t.p.length >> 1], obydleno = vzorky.filter(v => v.boky[0] || v.boky[1]).length / vzorky.length;
    const lide = lideKolem(data.populace, ...p);
    ulice.push({ t, vzorky, l, r, mezi, delka, lide, obec:obydleno >= .3 || lide > 1500, sousedi:[], vaha:Math.min(120, delka) * (mezi ? 1 : .35),
      odhad:Math.log(t.sirkaZMapy ? t.w : odhadSirky({ ...t, mezi, lide, stat })) });
  }
  navaznosti(ulice);
  for (const u of ulice) u.w = u.odhad;
  for (let k = 0; k < 4; k++) {
    for (const u of ulice) {
      let s = u.vaha * u.odhad, n = u.vaha;
      for (const q of u.sousedi) if (q.t.trida === u.t.trida && !q.t.jednosmerka === !u.t.jednosmerka) { const v = .6 * Math.min(u.vaha + 20, q.vaha + 20); s += v * q.w; n += v; }
      u.dalsi = s / n;
    }
    for (const u of ulice) u.w = u.dalsi;
  }
  let zmeneno = 0;
  for (const u of ulice) {
    const { t, l, r, mezi, vzorky } = u, puvodni = t.w;
    // Šířku uvedenou v mapě neměníme, ulice jen vydá svědectví o sousedních domech.
    if (t.sirkaZMapy) { zaznam.set(t, u); continue; }
    // Mezi poli nic o ulici nevíme a zůstává obvyklá šířka silnice.
    let w = u.obec ? Math.exp(u.w) : Math.max(t.w, TRIDY[t.trida][1]);
    if (t.pruhy) w = Math.max(w, t.pruhy * 2.9);
    // V úzké ulici sahá dlažba od zdi ke zdi a chodník se do ní nevejde.
    if (mezi && mezi < 7 && (w < 5.2 || w > mezi - 1)) { w = mezi - .3; u.odZdi = true; }
    const domy = [l, r].map(s => s.podil ? s.blizko - (u.odZdi ? .12 : .35) : Infinity);
    // Krátká spojka na křižovatce má šířku ulic, které spojuje.
    const jine = u.delka < 25 ? [Infinity] : [0, 1].map(k => kdeZacina(vzorky.map(v => v.volno[k]), .25));
    const mez = 2 * Math.min(...domy, ...jine);
    w = zaokrouhli(w);
    if (w > mez) w = Math.max(Math.floor(mez * 2) / 2, Math.min(puvodni, 3));
    // Kvůli jednomu vystouplému domu se ulice nezúží, ale rozšířit ji přes něj také nejde.
    const roh = 2 * Math.min(...[l, r].map(s => s.podil ? s.nejbliz : Infinity));
    if (w > roh && w > puvodni) w = Math.max(puvodni, Math.floor(roh * 2) / 2);
    t.w = w;
    t.odhadSirky = true;
    if (Math.abs(w - puvodni) > .3) zmeneno++;
    zaznam.set(t, u);
  }
  if (data.meta) data.meta.odhadSirek = zmeneno;
  return zaznam;
}

// Chodník mezi obrubníkem a průčelím. V bloku domů sahá až ke zdi, před domky zbude předzahrádka.
export function sirkyChodniku(zaznam) {
  for (const [t, u] of zaznam) {
    // Kde se chodí po vozovce u zdi, to potřebuje vědět i život v ulicích.
    if (u.odZdi) t.odZdi = true;
    if (!(t.w >= 5) || t.povrch === 'unpaved') continue;
    for (let i = 1, od = 0, do_; i < t.p.length; i++, od = do_) {
      do_ = od + Math.hypot(t.p[i][0] - t.p[i - 1][0], t.p[i][1] - t.p[i - 1][1]);
      const ted = t.kraje?.[i] || [1.53, 1.53];
      if (u.odZdi) { (t.kraje ??= {})[i] = [0, 0]; continue; }
      const blizke = u.vzorky.filter(v => v.d > od - 13 && v.d < do_ + 13), vzorky = blizke.length > 2 ? blizke : u.vzorky;
      const nove = ted.map((sirka, k) => {
        if (sirka < .4) return sirka;
        const { podil, obvykle, vysoke } = strana(vzorky, k), mezera = obvykle - t.w / 2;
        if (!(podil >= .5)) return sirka;
        if (mezera < 1.75) return Math.round(10 * Math.max(.6, mezera)) / 10;
        return Math.round(10 * (vysoke > .5 ? mezera <= 5 ? mezera : 3.5 : mezera <= 2.4 ? mezera : 1.8)) / 10;
      });
      if (nove[0] !== 1.53 || nove[1] !== 1.53) (t.kraje ??= {})[i] = nove;
    }
  }
}
