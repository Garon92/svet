// Chrámy, mešity a svatyně podle víry a země. Víru, polohu a půdorys známe z mapy,
// tvar je odhad podle zvyklostí kraje. Rozhodování a jeho meze popisuje docs/planeta-svatyne.md.
import { generator, omez, meze } from './prostor.js?v=ee586d93';
import { stavebnice } from './stavebnice.js?v=ee586d93';
import * as asie from './svatyne-modely.js?v=ee586d93';
import { mesita, gurudvara, kraje } from './svatyne-mesity.js?v=ee586d93';
import { clenoveArealu, mapaUlic, brany as jeBrana } from './svatyne-arealy.js?v=ee586d93';
import { pagoda, vezovaPagoda, pagodaZDilu, jeStihla, maPagody } from './svatyne-pagody.js?v=ee586d93';
import { zed } from './ucel.js?v=ee586d93';

const stavitele = { ...asie, mesita, gurudvara, pagoda };

// Mešity podle zemí. Kosovo, Severní Kypr, Palestina a Jižní Súdán mají kódy jako v atlasu.
const mesity = {};
for (const [kraj, staty] of Object.entries({
  osman: 'TUR BIH ALB KOS MKD BGR CYP CYN GRC ROU SRB MNE HRV',
  egypt: 'EGY SDN PSX JOR SYR LBN ISR LBY',
  maghreb: 'MAR DZA TUN SAH MRT',
  zaliv: 'SAU ARE QAT BHR KWT OMN IRQ',
  jemen: 'YEM',
  persie: 'IRN AFG TJK UZB TKM AZE KAZ KGZ',
  mughal: 'PAK IND BGD NPL LKA MDV BTN MMR',
  nusantara: 'IDN MYS BRN SGP PHL THA KHM VNM LAO TLS',
  afrika: 'SEN GMB GNB GIN SLE LBR CIV GHA TGO BEN NGA CMR CAF SDS ETH ERI DJI SOM SOL KEN UGA RWA BDI TZA MOZ MWI ZMB ZWE BWA NAM ZAF LSO SWZ MDG COM MUS SYC COG COD GAB GNQ AGO CPV STP MLI NER BFA TCD',
})) for (const s of staty.split(' ')) mesity[s] = kraj;
// Jaký díl mešit v Sahelu je z hlíny. V Ghaně, na Pobřeží slonoviny a v Nigérii jen na severu.
const hlinene = { MLI: .6, NER: .45, BFA: .4, TCD: .35, GHA: .3, CIV: .3, NGA: .22, GIN: .08 };
const odSeveru = { GHA: 8, CIV: 8, NGA: 11 };

// Která víra staví v zemi chrámy, když ji mapa u stavby neuvádí
const domaci = { JPN: 'buddhist', KOR: 'buddhist', PRK: 'buddhist', CHN: 'buddhist', MNG: 'buddhist', TWN: 'taoist', HKG: 'taoist', MAC: 'taoist', VNM: 'vietnamese_folk',
  THA: 'buddhist', LAO: 'buddhist', KHM: 'buddhist', MMR: 'buddhist', LKA: 'buddhist', BTN: 'buddhist', IND: 'hindu', NPL: 'hindu', BGD: 'hindu', IDN: 'hindu', MUS: 'hindu', FJI: 'hindu' };
const jmena = { buddhist: 'Buddhistický chrám', taoist: 'Taoistický chrám', confucian: 'Konfuciánský chrám', vietnamese_folk: 'Vietnamská svatyně', caodaism: 'Kaodaistický chrám', tenrikyo: 'Chrám tenrikjó', chinese_folk: 'Čínský chrám' };
const cinske = new Set(['TWN', 'HKG', 'MAC', 'SGP', 'MYS', 'THA', 'IDN', 'PHL', 'KHM', 'MMR', 'BRN']);
const vat = new Set(['THA', 'LAO', 'KHM', 'MMR']);

const tibetska = (stat, lon, lat) => stat === 'BTN' || stat === 'CHN' && (lon < 97 && lat < 37 || lon < 102.8 && lat > 29 && lat < 35.6) ||
  stat === 'IND' && (lat > 32 && lon > 75.8 && lon < 79.8 || lat > 27.05 && lat < 28.2 && lon > 88 && lon < 88.95 || lat > 27.2 && lon > 91.6 && lon < 93) || stat === 'NPL' && lat > 28.15;

// Podoba svatyně: který stavitel, jeho volby, jméno na kartě a orientace průčelí.
// `strana` říká, zda se vchází z dlouhé strany, `smer` kam se průčelí obvykle dívá.
// Obří „shrine“ v Japonsku je ve skutečnosti buddhistický chrám, třeba Tódai-dži v Naře.
export function podoba({ vira, typ, stat, bod: [lon, lat], los, zBodu, m2, stihly, kulata }) {
  const hala = (stavitel, nazev, volby = {}) => ({ stavitel, nazev, strana: 'dlouha', smer: [0, 1], ...volby });
  const v = typ === 'mosque' || vira === 'muslim' ? 'muslim' : !vira || vira === 'multifaith' ? (typ === 'temple' || typ === 'pagoda' || typ === 'stupa' ? domaci[stat] : typ === 'shrine' && stat === 'JPN' ? m2 > 1500 ? 'buddhist' : 'shinto' : vira) : vira;
  if (v === 'muslim') {
    if (stat === 'CHN') return lon < 97 ? { stavitel: 'mesita', kraj: 'persie', nazev: 'Mešita', strana: '', kMekce: true } : hala('cina', 'Mešita', { modlitebna: true });
    let kraj = mesity[stat];
    // Jinde mívá modlitebna obyčejný dům. Mešitou je jen stavba, kterou tak značí sama mapa.
    if (!kraj) { if (zBodu || m2 < 160) return null; kraj = 'zaliv'; }
    if (los < (hlinene[stat] || 0) && lat > (odSeveru[stat] ?? -90)) kraj = 'sahel';
    return { stavitel: 'mesita', kraj, nazev: 'Mešita', strana: '', kMekce: true };
  }
  if (v === 'sikh') return stat === 'IND' || stat === 'PAK' || !zBodu ? { stavitel: 'gurudvara', nazev: 'Sikhský chrám gurudvára', strana: '', smer: [1, 0] } : null;
  if (v === 'jain') return stat === 'IND' || !zBodu ? { stavitel: 'nagara', mramor: true, nazev: 'Džinistický chrám', strana: 'kratka', smer: [1, 0] } : null;
  if (v === 'shinto') return stat === 'JPN' ? hala('sinto', 'Šintoistická svatyně', { cervena: los < .34 }) : null;
  // Staré chrámové kraje mají svůj sloh: Jáva tmavé čandi, Angkor khmerské věže, Bagan cihly.
  const candi = { stavitel: 'candi', nazev: 'Kamenný chrám čandi', strana: '', smer: [1, 0] };
  if ((v === 'hindu' || v === 'buddhist' && stihly || !vira && typ === 'temple') && stat === 'KHM' && lon > 103.5 && lon < 104.4 && lat > 13.15 && lat < 13.75 && m2 < 1400) return { stavitel: 'prasat', nazev: 'Khmerský chrám', strana: '', smer: [1, 0] };
  if (v === 'buddhist' && stat === 'MMR' && lon > 94.8 && lon < 94.98 && lat > 21.08 && lat < 21.24) return kulata || stihly && los < .25 ? { stavitel: 'stupa', cihla: true, nazev: 'Stúpa', strana: '', smer: [1, 0] } : { stavitel: 'bagan', nazev: 'Baganský chrám', strana: '', smer: [1, 0] };
  if (v === 'buddhist' && stihly && stat === 'IDN' && lon > 109 && lon < 114.3 && lat < -6.6) return candi;
  if (v === 'hindu') {
    if (stat === 'NPL' && lat > 27.3) return los < .84 ? { stavitel: 'nepal', nazev: 'Hinduistický chrám', strana: '', smer: [0, 1] } : { stavitel: 'nagara', mramor: true, nazev: 'Hinduistický chrám', strana: 'kratka', smer: [1, 0] };
    if (stat === 'IDN' && lon > 109 && lon < 114.3 && lat < -6.6) return candi;
    if (stat === 'IDN') return lon > 114.3 && lon < 117 && lat < -7.9 ? { stavitel: 'bali', nazev: 'Balijský chrám', strana: '', smer: [0, 1] } : { stavitel: 'dravida', nazev: 'Hinduistický chrám', strana: 'kratka', smer: [1, 0] };
    if (stat === 'IND' && lat < 12.75 && lon < 77.15 && lon > 74.8 && !(lat > 10.3 && lon > 76.9)) return hala('kerala', 'Hinduistický chrám', { strana: 'kratka', smer: [1, 0] });
    if (stat === 'IND' && lat < 16.3 || ['LKA', 'SGP', 'MYS', 'MMR', 'THA'].includes(stat)) return { stavitel: 'dravida', nazev: 'Hinduistický chrám', strana: 'kratka', smer: [1, 0] };
    return domaci[stat] === 'hindu' || !zBodu ? { stavitel: 'nagara', nazev: 'Hinduistický chrám', strana: 'kratka', smer: [1, 0] } : null;
  }
  if (!jmena[v]) return null;
  const nazev = jmena[v];
  if (stat === 'JPN') return hala('japonsko', nazev);
  if (stat === 'KOR' || stat === 'PRK') return hala('korea', nazev);
  if (v !== 'vietnamese_folk' && cinske.has(stat) && !(v === 'buddhist' && vat.has(stat))) return hala('cina', nazev, { minnan: true, strana: 'ulice' });
  if (v === 'buddhist' && tibetska(stat, lon, lat)) return { stavitel: stihly && m2 < 420 && stat !== 'BTN' ? 'stupa' : 'tibet', nazev: stihly && m2 < 420 && stat !== 'BTN' ? 'Stúpa' : 'Buddhistický klášter', strana: 'dlouha', smer: [0, 1] };
  if (stat === 'CHN') return hala('cina', nazev, { minnan: lat < 26.6 && lon > 110.5 });
  if (stat === 'MNG') return los < .5 ? hala('cina', nazev) : hala('tibet', 'Buddhistický klášter');
  if (stat === 'VNM') return hala('vietnam', nazev, { strana: 'ulice' });
  if (vat.has(stat)) return kulata || stihly && (stat === 'MMR' ? los < .6 : los < .22) ? { stavitel: 'stupa', nazev: 'Stúpa', strana: '', smer: [1, 0] } : { stavitel: 'vat', nazev, strana: 'kratka', smer: [1, 0] };
  if (stat === 'LKA') return stihly ? { stavitel: 'stupa', nazev: 'Stúpa', strana: '', smer: [1, 0] } : hala('cejlon', nazev);
  if (stat === 'NPL') return kulata || stihly && los < .4 ? { stavitel: 'stupa', nazev: 'Stúpa', strana: '', smer: [1, 0] } : { stavitel: 'nepal', nazev, strana: '', smer: [0, 1] };
  if (stat === 'IND' || stat === 'BGD') return stihly ? { stavitel: 'stupa', nazev: 'Stúpa', strana: '', smer: [1, 0] } : null;
  if (stat === 'RUS' && !zBodu) return hala('cina', nazev);
  return null;
}

const obsah = p => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return Math.abs(s) / 2; };
const vMnohouhelniku = (p, x, z) => { let u = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) u = !u; return u; };

// Nejtěsnější obdélník kolem půdorysu: směr první strany, obě délky a střed.
export function obdelnik(p) {
  let nej = Infinity, r = null;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const l = Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]);
    if (l < .8) continue;
    const u = (p[i][0] - p[j][0]) / l, v = (p[i][1] - p[j][1]) / l;
    let a0 = Infinity, a1 = -Infinity, c0 = Infinity, c1 = -Infinity;
    for (const [x, z] of p) { const a = x * u + z * v, c = z * u - x * v; a0 = Math.min(a0, a); a1 = Math.max(a1, a); c0 = Math.min(c0, c); c1 = Math.max(c1, c); }
    const s = (a1 - a0) * (c1 - c0);
    if (s >= nej - 1e-6) continue;
    nej = s;
    const a = (a0 + a1) / 2, c = (c0 + c1) / 2;
    r = { u, v, a: a1 - a0, c: c1 - c0, x: a * u - c * v, z: a * v + c * u };
  }
  return r;
}

// Císařské a královské paláce Asie mají stejné síně jako chrámy, v Číně a Vietnamu se žlutými střechami.
const palace = { JPN: ['japonsko'], KOR: ['korea'], PRK: ['korea'], CHN: ['cina', { taska: 0xc08c3c }], VNM: ['vietnam', { taska: 0xb8893c }],
  THA: ['vat'], KHM: ['vat'], LAO: ['vat'], MMR: ['vat'] };
const palacova = stat => palace[stat] && { stavitel: palace[stat][0], palac: true, nazev: 'Palácová síň', strana: palace[stat][0] === 'vat' ? 'kratka' : 'dlouha', smer: [0, 1], ...palace[stat][1] };
// Sloh, kterým se staví i neoznačené síně a chodby uvnitř areálu
const areal = new Set(['japonsko', 'sinto', 'cina', 'korea', 'vietnam', 'jagura']);

// Rozloží členitý půdorys na obdélníky: hlavní síň a nižší křídla. Nádvoří zůstane volné.
export function rozloz(p, diry = [], nejvys = 7) {
  const o = obdelnik(p);
  if (!o) return null;
  const cista = obsah(p) - diry.reduce((s, d) => s + obsah(d), 0), cely = { x: o.x, z: o.z, a: o.a, c: o.c };
  if (cista > .8 * o.a * o.c) return { osa: o, dily: [cely], podil: 1 };
  const nx = omez(Math.round(o.a / .9), 5, 44), nz = omez(Math.round(o.c / .9), 5, 44), A = o.a / nx, C = o.c / nz, mapa = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = (i + .5) * A - o.a / 2, c = (j + .5) * C - o.c / 2, x = o.x + a * o.u - c * o.v, z = o.z + a * o.v + c * o.u;
    if (vMnohouhelniku(p, x, z) && !diry.some(d => vMnohouhelniku(d, x, z))) mapa[i + j * nx] = 1;
  }
  const dily = [], vyska = new Int32Array(nx);
  let pokryto = 0;
  for (let k = 0; k < nejvys; k++) {
    let nej = 0, r = null;
    vyska.fill(0);
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) vyska[i] = mapa[i + j * nx] ? vyska[i] + 1 : 0;
      for (let i = 0; i < nx; i++) for (let m = i, h = Infinity; m < nx; m++) {
        h = Math.min(h, vyska[m]);
        if (!h) break;
        const s = (m - i + 1) * A * h * C, uzky = Math.min((m - i + 1) * A, h * C), cena = s * omez(uzky / 5, .35, 1);
        if (cena > nej) { nej = cena; r = [i, j - h + 1, m, j, s, uzky]; }
      }
    }
    if (!r || r[5] < 1.9 || r[4] < Math.max(6, .035 * cista)) break;
    const [i0, j0, i1, j1, s] = r, a = ((i0 + i1 + 1) / 2) * A - o.a / 2, c = ((j0 + j1 + 1) / 2) * C - o.c / 2;
    dily.push({ x: o.x + a * o.u - c * o.v, z: o.z + a * o.v + c * o.u, a: (i1 - i0 + 1) * A, c: (j1 - j0 + 1) * C });
    pokryto += s;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) mapa[i + j * nx] = 0;
  }
  return { osa: o, dily, podil: pokryto / cista };
}

// Největší kruh uvnitř půdorysu nese kopuli, minarety patří k vypuklým rohům.
function vrsek(p, diry, o) {
  let nej = null;
  const hrana = (x, z) => { let m = Infinity; for (const q of [p, ...diry]) for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const dx = q[i][0] - q[j][0], dz = q[i][1] - q[j][1], t = omez(((x - q[j][0]) * dx + (z - q[j][1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); m = Math.min(m, Math.hypot(x - q[j][0] - t * dx, z - q[j][1] - t * dz)); } return m; };
  for (let j = 1; j < 14; j++) for (let i = 1; i < 14; i++) {
    const a = (i / 14 - .5) * o.a, c = (j / 14 - .5) * o.c, x = o.x + a * o.u - c * o.v, z = o.z + a * o.v + c * o.u;
    if (!vMnohouhelniku(p, x, z) || diry.some(d => vMnohouhelniku(d, x, z))) continue;
    const r = hrana(x, z) - .04 * Math.hypot(x - o.x, z - o.z);
    if (!nej || r > nej.r) nej = { x, z, r };
  }
  return nej;
}

// Harmandir Sáhib v Amritsaru stojí uprostřed jezera a horní patra má pozlacená.
const zlatyChram = ([lon, lat], { x, z }) => Math.hypot((lon - 74.87651) * 94800 + x, (lat - 31.61998) * 110900 - z) < 45;

const jeSvatyne = new Set(['mosque', 'temple', 'shrine', 'pagoda', 'stupa', 'religious', 'place_of_worship']);
const jednolite = new Set(['pagoda', 'nagara', 'stupa', 'bali', 'nepal', 'vat', 'candi', 'bagan', 'prasat']);
const nejvic = { jagura: 2200, candi: 1800, bagan: 4200, prasat: 1400, nepal: 620, bali: 420, nagara: 1900, sinto: 1700, korea: 2200, mesita: 9000, dravida: 9000, gurudvara: 5200, tibet: 5200, stupa: 9000 };

const velke = new Set(['japonsko', 'cina', 'korea']);

// Hradní věž a korejský trůnní sál jsou v mapě nakreslené po patrech nad sebou. Místo nich
// se postaví jeden model se stejným obrysem, počtem pater a výškou.
function zPater(dily, podle, stat, rodic) {
  const zem = Math.min(...dily.map(d => d.min)), vrch = Math.max(...dily.map(d => d.y + (d.hreben || 0))), rng = generator(['svatyne', rodic]);
  const zaklad = { stat, los: rng(), los2: rng(), znama: vrch - zem, cely: true, hlavni: true, strana: 'dlouha', smer: [0, 1] };
  if (rodic.startsWith('tensu/')) {
    const sokl = dily.find(d => podle.get(d.p).typ === 'pedestal'), zdi = dily.filter(d => podle.get(d.p).typ === 'mixed_use').sort((a, b) => a.y - b.y);
    if (!sokl || zdi.length < 2) return null;
    const o = obdelnik(zdi[0].p), nula = sokl.y - sokl.vyska;
    return { d: sokl, svatyne: { ...zaklad, stavitel: 'tensu', nazev: 'Japonský hrad', m2: o.a * o.c, nula, osa: o, dil: { x: o.x, z: o.z, a: o.a, c: o.c }, patra: zdi.map(d => { const q = obdelnik(d.p); return { k: Math.sqrt(q.a * q.c / (o.a * o.c)), od: d.min - nula, do: d.y - nula }; }) } };
  }
  const nej = dily.reduce((a, d) => obsah(d.p) > obsah(a.p) ? d : a), o = obdelnik(nej.p), m2 = obsah(nej.p);
  if (m2 < .8 * o.a * o.c || dily.some(d => d.x0 < nej.x0 - 1.5 || d.x1 > nej.x1 + 1.5 || d.z0 < nej.z0 - 1.5 || d.z1 > nej.z1 + 1.5)) return null;
  return { d: nej, svatyne: { ...zaklad, ...palacova(stat), dvojita: dily.length > 4, m2, osa: o, dil: { x: o.x, z: o.z, a: o.a, c: o.c } } };
}

// Svatyně s jednoduchým půdorysem dostanou vlastní model. Členitý chrám se rozloží na síně,
// u členité mešity zůstanou zdi z mapy a přibudou kopule s minaretem.
export function rozdelSvatyne(domy, budovy, profil, bod, cesty = []) {
  const stat = profil.stat || profil.odhadJizdy, podle = new Map(budovy.map(b => [b.p, b])), ven = [];
  if (!stat) return domy;
  // Mapa označí za rodinu i kostel z jediného dílu. Skutečně složený je až ten, který má dílů víc.
  const rodiny = new Map();
  for (const b of budovy) if (b.rodic) rodiny.set(b.rodic, (rodiny.get(b.rodic) || 0) + 1);
  const slozena = b => b.rodic ? b.rodic !== 'omt/' + b.id || rodiny.get(b.rodic) > 1 : b.rodicTyp && b.rodicTyp !== b.typ;
  const vychodni = maPagody(stat), pg = (d, b, m2, o, clen) => vychodni ? vezovaPagoda(d, b, { stat, lat: bod[1], los: generator(['pagoda', b.id])(), m2, o, clen, klid: () => (ulice ||= mapaUlic(cesty)).odUlice(d) }) : null;
  let ulice = null;
  const navrhy = new Map(), kotvy = [], palacovy = new Set(['palace', 'castle']), celky = new Map(), misto = new Map(), pryc = new Set();
  for (const d of domy) {
    const b = podle.get(d.p);
    if (!b?.rodic || !(rodiny.get(b.rodic) > 2) || !(b.rodic.startsWith('tensu/') || ['KOR', 'PRK'].includes(stat) && palacovy.has(b.rodicTyp || b.typ))) continue;
    if (!celky.has(b.rodic)) celky.set(b.rodic, []);
    celky.get(b.rodic).push(d);
  }
  const skladane = new Map();
  if (vychodni) for (const d of domy) { const b = podle.get(d.p); if (b?.rodic && rodiny.get(b.rodic) >= 7 && !celky.has(b.rodic)) { if (!skladane.has(b.rodic)) skladane.set(b.rodic, []); skladane.get(b.rodic).push(d); } }
  for (const [rodic, dily] of skladane) {
    const rng = generator(['pagoda', rodic]), los = rng(), q = pagodaZDilu(dily, { stat, lat: bod[1], los, obdelnik, obsah });
    if (!q) continue;
    for (const d of dily) pryc.add(d);
    misto.set(q.d, { ...q.volby, stat, los, los2: rng(), m2: q.m2, znama: 0, cely: true, hlavni: true, osa: q.o, dil: { x: q.o.x, z: q.o.z, a: q.o.a, c: q.o.c } });
  }
  for (const [rodic, dily] of celky) {
    const q = zPater(dily, podle, stat, rodic);
    if (q) { for (const d of dily) pryc.add(d); misto.set(q.d, q.svatyne); }
  }
  for (const d of domy) {
    const b = podle.get(d.p);
    if (!b || b.typ === 'church') continue;
    const cizi = slozena(b) || b.spodek || b.kamen || b.drik || b.prstenec || d.podchod && !(d.pruchod && jeBrana.has(b.typ)) || d.naTele || d.schody || b.zvoniceVez || b.zvoniceLod || ['dome', 'onion', 'round'].includes(b.tvar);
    const svata = b.vira || jeSvatyne.has(b.typ), hradni = b.hrad && stat === 'JPN' && !b.rodic, sidlo = !b.hrad && palace[stat] && (palacovy.has(b.typ) || palacovy.has(b.rodicTyp));
    const obrys = vychodni && !cizi && !hradni && !sidlo && obdelnik(d.p), vez = obrys && pg(d, b, obsah(d.p), obrys, false);
    if (vez) {
      navrhy.set(d, { b, m2: obsah(d.p), o: obrys, jak: () => vez });
      kotvy.push({ d, vzor: { stavitel: palace[stat]?.[0] || 'cina', nazev: 'Síň chrámového areálu', strana: 'dlouha', smer: [0, 1] } });
      continue;
    }
    if (!svata && !hradni && !sidlo) {
      // Slavný pavilon bez uvedené víry prozradí areál, sám zůstane podle mapy.
      if (d.zed === zed.pavilon && palace[stat]) kotvy.push({ d, vzor: b.rodic && stat === 'CHN' ? palacova(stat) : { stavitel: palace[stat][0], nazev: 'Síň chrámového areálu', strana: 'dlouha', smer: [0, 1] } });
      continue;
    }
    const m2 = obsah(d.p) - (d.diry || []).reduce((s, q) => s + obsah(q), 0), o = obdelnik(d.p);
    if (!o || m2 < 11) continue;
    const stihly = Math.min(o.a, o.c) / Math.max(o.a, o.c) > .8 && m2 > .7 * o.a * o.c;
    // Osmiúhelník nebo kruh patří v buddhistických zemích stúpě.
    const podil = m2 / (o.a * o.c), kulata = d.p.length >= 8 && !d.diry?.length && Math.min(o.a, o.c) > .9 * Math.max(o.a, o.c) && podil > .74 && podil < .9;
    const udaje = { vira: b.vira, typ: b.typ, stat, bod, zBodu: b.viraZBodu, m2, stihly, kulata };
    const jak = hradni ? () => ({ stavitel: 'jagura', nazev: 'Hradní věž jagura', strana: 'dlouha', smer: [0, 1] }) : svata ? los => podoba({ ...udaje, los }) : () => palacova(stat);
    const zkusmo = jak(.5);
    if (!cizi && !(b.hrad && !hradni)) navrhy.set(d, { b, m2, o, jak });
    if (zkusmo && areal.has(zkusmo.stavitel) && m2 > 30) kotvy.push({ d, vzor: zkusmo });
  }
  const clenove = clenoveArealu(domy, podle, cesty, kotvy, d => { if (!vychodni || d.vyska < 7) return false; const o = obdelnik(d.p); return !!o && jeStihla(d, o, obsah(d.p)); });
  // Mohutná podezdívka palácové brány je holá barevná zeď. Domem s okny by byla jen podle výšky.
  const palacove = [...clenove].filter(([, c]) => c.vzor.palac).map(([d]) => d);
  if (palacove.length) for (const d of domy) {
    const b = podle.get(d.p);
    if (!b || b.typ || b.rodic || b.levels || b.omitka == null || d.vyska < 8 || !['model', 'vyska'].includes(d.zdroj) || clenove.has(d) && !d.podchod) continue;
    if (palacove.some(q => q.x0 < d.x1 + 30 && q.x1 > d.x0 - 30 && q.z0 < d.z1 + 30 && q.z1 > d.z0 - 30)) { d.zed = zed.hradba; d.arch = 0; d.patra = d.obklad = undefined; clenove.delete(d); }
  }
  // Největší stavba areálu je hlavní síň, jen před ní stojí lucerny nebo brána.
  const vudci = new Map(), stredy = new Map();
  for (const [d, c] of clenove) {
    const m2 = obsah(d.p) - (d.diry || []).reduce((s, q) => s + obsah(q), 0), o = obdelnik(d.p), x = (d.x0 + d.x1) / 2, z = (d.z0 + d.z1) / 2;
    if (o && m2 > .7 * o.a * o.c && Math.max(o.a, o.c) < 2.4 * Math.min(o.a, o.c) && m2 > (vudci.get(c.skupina)?.m2 || 240)) vudci.set(c.skupina, { d, m2 });
    if (c.kotva) { const s = stredy.get(c.skupina) || [0, 0, 0]; s[0] += x * m2; s[1] += z * m2; s[2] += m2; stredy.set(c.skupina, s); }
  }
  for (const d of domy) {
    if (misto.has(d)) { ven.push({ ...d, diry: undefined, podchod: false, vchody: undefined, svatyne: misto.get(d) }); continue; }
    if (pryc.has(d)) continue;
    const c = clenove.get(d), b = podle.get(d.p), n = navrhy.get(d) || c && !c.kotva && { b, m2: obsah(d.p) - (d.diry || []).reduce((s, q) => s + obsah(q), 0), o: obdelnik(d.p) };
    if (!n?.o) { ven.push(d); continue; }
    const { m2, o } = n, rng = generator(['svatyne', b.id]), vlastni = rng(), los2 = rng(), los = c ? generator(['areal', c.skupina])() : vlastni;
    const vezClen = !n.jak && c && pg(d, b, m2, o, true);
    let t = n.jak ? n.jak(los) : vezClen ? { ...vezClen, clenem: true, clen: true } : { ...c.vzor, clenem: true, clen: vudci.get(c.skupina)?.d !== d, nazev: c.vzor.palac || c.vzor.stavitel === 'jagura' ? c.vzor.nazev : c.vzor.modlitebna ? 'Síň u mešity' : 'Síň chrámového areálu', ...(c.vzor.stavitel === 'sinto' && { cervena: los < .34 }) };
    // Modlitebna v činžáku nebo ve věžáku zůstane domem.
    const vysoka = t?.stavitel !== 'pagoda' && d.zdroj === 'vyska' && d.vyska + d.hreben > (t?.stavitel === 'mesita' ? 34 : t?.stavitel === 'dravida' || t?.stavitel === 'tibet' ? 40 : Math.max(24, .8 * Math.sqrt(m2)));
    const nejvys = velke.has(t?.stavitel) && m2 > .78 * o.a * o.c ? 5600 : nejvic[t?.stavitel] || 3400;
    if (!t || vysoka || m2 > (t.clen ? 6400 : nejvys)) { ven.push(d); continue; }
    if (t.clen) {
      // Boční síně se dívají do nádvoří, síně na ose areálu k jihu.
      const [x, z, w] = stredy.get(c.skupina) || [0, 0, 1], dx = x / w - (d.x0 + d.x1) / 2, dz = z / w - (d.z0 + d.z1) / 2;
      if (Math.abs(dx) > Math.abs(dz)) t.smer = [Math.sign(dx), 0];
    }
    // Střecha na sloupech kolem nádvoří zůstane otevřená, dá se pod ní projít.
    if (b.typ === 'roof' && t.clenem) Object.assign(t, { otevrena: true, nazev: 'Krytá chodba' });
    if (jeBrana.has(b.typ) && areal.has(t.stavitel)) Object.assign(t, { nazev: 'Brána', brana: true, clen: true, volna: !!d.pruchod, svetla: d.pruchod ? d.min : 0 });
    if (t.stavitel === 'gurudvara' && zlatyChram(bod, o)) Object.assign(t, { zlaty: true, nazev: 'Zlatý chrám' });
    const spolecne = { ...t, stat, los, los2, m2, znama: d.zdroj === 'vyska' ? d.vyska + d.hreben : 0 };
    if (t.stavitel === 'mesita' || t.stavitel === 'gurudvara') {
      const plna = m2 > .84 * o.a * o.c && Math.max(o.a, o.c) < 3.6 * Math.min(o.a, o.c) && !d.diry?.length;
      const v = !plna && vrsek(d.p, d.diry || [], o);
      if (!plna && !(v?.r > 1.6)) { ven.push(d); continue; }
      d.svatyne = { ...spolecne, cely: plna, osa: o, dil: { x: o.x, z: o.z, a: o.a, c: o.c }, vrsek: v, hlavni: true };
      ven.push(d);
      continue;
    }
    const r = (jednolite.has(t.stavitel) || t.brana) && m2 > .56 * o.a * o.c && !d.diry?.length ? { osa: o, dily: [{ x: o.x, z: o.z, a: o.a, c: o.c }], podil: 1 } : rozloz(d.p, d.diry, t.clen ? 16 : 7);
    if (!r || !r.dily.length || r.podil < .62) { ven.push(d); continue; }
    r.dily.forEach((q, i) => {
      const roh = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([k, l]) => { const a = k * q.a / 2, c = l * q.c / 2; return [q.x + a * o.u - c * o.v, q.z + a * o.v + c * o.u]; });
      const cast = i || r.dily.length > 1 || m2 < .97 * o.a * o.c ? { ...d, ...meze(roh), p: roh, diry: undefined, vchody: undefined, obchody: undefined, fotosteny: undefined } : d;
      const chodba = areal.has(t.stavitel) && !t.brana && !t.otevrena && Math.min(q.a, q.c) < 9 && Math.max(q.a, q.c) > 3.4 * Math.min(q.a, q.c);
      cast.svatyne = { ...spolecne, cely: true, osa: o, dil: q, hlavni: !i, ...(chodba && (t.clenem || i) && { chodba, nazev: t.stavitel === 'jagura' ? 'Chodba na hradbách' : 'Krytá chodba' }) };
      ven.push(cast);
    });
  }
  brany(ven, podle, stat);
  return ven;
}

// Vysoké brány gopuram má mapa jako obyčejné budovy bez značky. Prozradí je výška, půdorys
// a chrám hned vedle. Sousedům, kterým hra výšku jen odhadla podle nich, věž nepatří.
function brany(domy, podle, stat) {
  const chramy = domy.filter(d => d.svatyne?.stavitel === 'dravida' && d.svatyne.m2 > 220);
  if (!chramy.length) return;
  for (const d of domy) {
    const b = podle.get(d.p);
    if (!b || d.svatyne || b.typ || b.vira || b.rodic || b.spodek || b.kamen || d.podchod && !d.pruchod || !(d.vyska >= 12)) continue;
    const x = (d.x0 + d.x1) / 2, z = (d.z0 + d.z1) / 2;
    let chram = null, vzd = 95;
    for (const c of chramy) { const v = Math.hypot(Math.max(c.x0 - x, 0, x - c.x1), Math.max(c.z0 - z, 0, z - c.z1)); if (v < vzd) { vzd = v; chram = c; } }
    const m2 = chram && obsah(d.p), o = chram && m2 > 50 && m2 < 950 && obdelnik(d.p);
    if (!o) continue;
    if (d.zdroj === 'podobne' || d.zdroj === 'ghsl') { d.y -= d.vyska - 5; d.vyska = 5; continue; }
    if (!['vyska', 'model'].includes(d.zdroj) || d.vyska < .9 * Math.sqrt(m2) || m2 < .8 * o.a * o.c || Math.max(o.a, o.c) > 2.7 * Math.min(o.a, o.c)) continue;
    const sx = x - (chram.x0 + chram.x1) / 2, sz = z - (chram.z0 + chram.z1) / 2, L = Math.hypot(sx, sz) || 1, rng = generator(['svatyne', b.id]);
    d.svatyne = { stavitel: 'gopura', nazev: 'Chrámová brána gopuram', strana: 'dlouha', smer: [sx / L, sz / L], volna: !!d.pruchod, stat, los: rng(), los2: rng(), m2, znama: d.vyska, cely: true, osa: o, dil: { x: o.x, z: o.z, a: o.a, c: o.c }, hlavni: true };
  }
}

// Azimut k Mekce jako vektor na mapě (x východ, z jih)
export function kMekce([lon, lat]) {
  const f = Math.PI / 180, L = (39.8262 - lon) * f, a = lat * f, b = 21.4225 * f, x = Math.sin(L) * Math.cos(b), y = Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(L), q = Math.hypot(x, y) || 1;
  return [x / q, -y / q];
}

// Kam se průčelí dívá, kolik je před ním místa, kde leží podlaha a jak vysoké jsou zdi
export function osadSvatyne(domy, bod, { teren, strecha, uCesty }) {
  let hlavni = null;
  for (const d of domy) {
    const s = d.svatyne;
    if (!s) continue;
    const { osa: { u, v }, dil: q } = s, zem = [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([k, l]) => teren(q.x + k * q.a / 2 * u - l * q.c / 2 * v, q.z + k * q.a / 2 * v + l * q.c / 2 * u));
    const y0 = s.nula ?? (s.cely ? Math.max(...zem) + .04 : d.min + 1.5), strany = [[u, v, q.c, q.a], [-u, -v, q.c, q.a], [-v, u, q.a, q.c], [v, -u, q.a, q.c]];
    const m = s.kMekce && kMekce(bod), smer = m ? [-m[0], -m[1]] : s.smer;
    const volno = (fx, fz, l) => { let t = .6; for (; t < 13; t += .7) { const x = q.x + fx * (l / 2 + t), z = q.z + fz * (l / 2 + t); if (strecha(x, z) > teren(x, z) + .5 || teren(x, z) <= .05) break; } return t - .6; };
    const kUlici = (fx, fz, l, max) => { for (let t = .4; t < Math.min(13, max + .8); t += .8) if (uCesty(q.x + fx * (l / 2 + t), q.z + fz * (l / 2 + t), .2)) return t; return 99; };
    let nej = null;
    for (const [fx, fz, w, l] of strany) {
      const pred = volno(fx, fz, l), ulice = kUlici(fx, fz, l, pred), ctverec = Math.abs(w / l - 1) < .14;
      let bodu = .55 * (fx * smer[0] + fz * smer[1]) + .75 * Math.min(1, pred / 6) + (ulice < 99 ? s.strana === 'ulice' ? 1.1 : .45 : 0) - (pred < 1.2 && ulice > 90 ? .9 : 0);
      if (!ctverec && s.strana === 'dlouha') bodu += w > l ? 1.2 : 0;
      if (!ctverec && s.strana === 'kratka') bodu += w < l ? 1.6 : 0;
      if (m) bodu += .5 * (fx * smer[0] + fz * smer[1]);
      // Křídlo se drží směru hlavní síně, hřeben má podél delší strany.
      if (!s.hlavni) bodu = (w >= l * .98 ? 2 : 0) + (hlavni ? fx * hlavni[0] + fz * hlavni[1] : 0);
      if (!nej || bodu > nej.bodu) nej = { bodu, fx, fz, w, l, pred: Math.min(pred, ulice - .5) };
    }
    if (s.hlavni) hlavni = [nej.fx, nej.fz];
    const { fx, fz, w, l } = nej, p = Math.sqrt(w * l), mesitaH = s.znama ? omez(s.znama * .72, 3.4, 17) : omez(3.4 + .21 * p, 3.6, 13) * (s.kraj === 'sahel' ? .8 : 1);
    Object.assign(s, { x: q.x, z: q.z, y: y0, fx, fz, w, l, h: s.stavitel === 'gopura' ? s.znama : s.cely ? mesitaH : Math.max(2.6, d.y - y0), pred: Math.max(0, s.hlavni && !s.clen ? nej.pred : 0), dolu: Math.max(.6, y0 - Math.min(...zem) + .5) });
    if (!s.cely) {
      // Body z mapy do os stavby
      const doOs = (x, z) => [(x - s.x) * fz - (z - s.z) * fx, (x - s.x) * fx + (z - s.z) * fz], { x, z, r } = s.vrsek, n = d.p.length;
      s.stred = doOs(x, z); s.polomer = r;
      let plocha2 = 0; for (let i = 0, j = n - 1; i < n; j = i++) plocha2 += d.p[j][0] * d.p[i][1] - d.p[i][0] * d.p[j][1];
      s.rohy = d.p.map(([x, z], i) => {
        const [a, b] = d.p[(i + n - 1) % n], [c, e] = d.p[(i + 1) % n], la = Math.hypot(a - x, b - z) || 1, lc = Math.hypot(c - x, e - z) || 1, ax = (a - x) / la, az = (b - z) / la, cx = (c - x) / lc, cz = (e - z) / lc, kriz = ((x - a) * (e - z) - (z - b) * (c - x)) * Math.sign(plocha2);
        const o = Math.min(1.5, .3 * Math.min(la, lc)) + .3;
        return { bod: doOs(x + (ax + cx) * o, z + (az + cz) * o), dobry: kriz > 0 && la > 2.4 && lc > 2.4 && Math.abs(ax * cx + az * cz) < .5, vaha: doOs(x, z)[1] };
      }).filter(q => q.dobry).sort((a, b) => b.vaha - a.vaha).map(q => q.bod);
      // Portál patří na dlouhou volnou stěnu, nejraději směrem do ulice.
      let nej = null;
      for (let i = 0; i < n; i++) {
        const [x0, z0] = d.p[i], [x1, z1] = d.p[(i + 1) % n], L = Math.hypot(x1 - x0, z1 - z0);
        if (L < 4.6) continue;
        const k = Math.sign(plocha2) / L, nx = (z1 - z0) * k, nz = (x0 - x1) * k, X = (x0 + x1) / 2, Z = (z0 + z1) / 2;
        let volne = 0, ulice = 0;
        for (let t = .8; t < 9; t += .8) { if (strecha(X + nx * t, Z + nz * t) > teren(X + nx * t, Z + nz * t) + .5) break; volne = t; if (uCesty(X + nx * t, Z + nz * t, .2)) { ulice = 1; break; } }
        const zem = teren(X + nx * .8, Z + nz * .8) - y0, bodu = Math.min(L, 24) / 12 + .8 * (nx * fx + nz * fz) + (ulice ? .7 : 0) + volne / 9;
        if (volne < 1.6 || Math.abs(zem) > .45 * s.h || nej?.bodu >= bodu) continue;
        const o = doOs(s.x + nx, s.z + nz);
        nej = { bodu, bod: doOs(X, Z), uhel: Math.atan2(o[0], o[1]), delka: L, zem };
      }
      if (nej) s.portal = nej;
      d.stit = false; d.hreben = 0; d.plocha = true; d.modelStrechy = undefined; d.krov = undefined; d.barvaBane = undefined;
      const zdi = kraje[s.kraj]?.zdi || [0xf2eee5]; d.omitka = zdi[Math.min(zdi.length - 1, Math.floor(s.los * zdi.length))];
      d.krytina = undefined; d.letecky = false;
      continue;
    }
    // Strop průchodu známe z mapy, brána nad ním musí končit výš.
    if (s.svetla) s.svetla = omez(s.svetla - y0, 2.4, 9);
    // Srážky a stání na střeše se řídí výškou zdí modelu.
    const vysky = hmota(s);
    d.y = y0 + vysky.okap;
    if (s.otevrena) d.min = y0 + vysky.okap - .3;
    else if (!s.volna) d.min = y0 - s.dolu;
    d.vyska = vysky.okap; d.hreben = vysky.hreben; d.stit = vysky.hreben > .4;
    d.sedlo = undefined; d.modelStrechy = undefined; d.krov = undefined; d.nastavby = undefined; d.dosah = undefined; d.plocha = !d.stit; d.patra = undefined;
  }
}

// Přibližná výška okapu a hřebene, podle ní se chodí po střeše a zastavuje o zeď
function hmota({ stavitel, w, l, h, svetla, patra, dvojita, znama, vez }) {
  const m = Math.min(w, l);
  if (stavitel === 'pagoda') return { okap: .66 * vez, hreben: .08 * vez };
  if (patra) return { okap: patra.at(-1).do, hreben: .3 * m * patra.at(-1).k };
  if (dvojita) return { okap: .55 * znama, hreben: .4 * znama };
  if (stavitel === 'mesita' || stavitel === 'gurudvara') return { okap: h, hreben: 0 };
  if (stavitel === 'jagura') { const q = asie.miryJagury(w, l); return { okap: q.zed + q.plast + q.patro, hreben: q.sklon * m * (q.patro ? .74 : 1) }; }
  if (stavitel === 'vat') return { okap: omez(.25 + .055 * w, .45, 1.6) + omez(1.6 + .24 * w, 2.7, 8), hreben: .62 * w };
  if (stavitel === 'stupa') return { okap: m * .22, hreben: m * .6 };
  if (stavitel === 'candi' || stavitel === 'prasat') return { okap: .8 * m, hreben: .7 * m };
  if (stavitel === 'bagan') return { okap: .38 * m, hreben: .6 * m };
  if (stavitel === 'nagara') return { okap: 2.4 + .16 * m, hreben: .5 * m };
  if (stavitel === 'gopura') return { okap: h * .28, hreben: h * .6 };
  if (stavitel === 'dravida') return { okap: omez(2.6 + .05 * w, 2.9, 5), hreben: 0 };
  if (stavitel === 'tibet') return { okap: omez(2.8 + m * .32, 3.6, 13), hreben: 0 };
  if (stavitel === 'nepal') return { okap: 2 + .4 * m, hreben: .5 * m };
  if (stavitel === 'bali') return { okap: 1 + .5 * m, hreben: .8 * m };
  return { okap: Math.max(omez(2 + .19 * m, 2.2, 8.5) + .13 * Math.max(0, m - 34), svetla ? svetla + .4 : 0), hreben: .36 * m };
}

// Postaví svatyně jednoho dílu a vrátí společná pole. Blízko plné modely, dál hrubší.
export function postavSvatyne(T, domy, detail, { px = 0, pz = 0 } = {}) {
  const seznam = domy.filter(d => d.svatyne?.y != null);
  if (!seznam.length) return null;
  const vzd = d => (d.svatyne.x - px) ** 2 + (d.svatyne.z - pz) ** 2, kusy = [], predmety = [];
  seznam.sort((a, b) => vzd(a) - vzd(b));
  let vrcholu = 0, rozpocet = detail ? 150000 : 26000;
  for (const d of seznam) {
    const q = d.svatyne, s = stavebnice(T), jemne = detail && rozpocet > 0;
    s.jenVidet(() => stavitele[q.stavitel](s, { ...q, jemne }));
    const g = s.hotovo(), n = g.attributes.position.count;
    if (!n) continue;
    predmety.push({ druh: 'svatyne', nazev: q.nazev, stavitel: q.stavitel, kraj: q.kraj, palac: q.palac, brana: q.brana, chodba: q.chodba || q.otevrena, clen: q.clenem, modlitebna: q.modlitebna, od: vrcholu / 3, do: (vrcholu + n) / 3 });
    kusy.push([q, g, n]);
    vrcholu += n; rozpocet -= n / 3;
  }
  const pozice = new Float32Array(vrcholu * 3), normaly = new Float32Array(vrcholu * 3), barvy = new Float32Array(vrcholu * 3), vzor = new Float32Array(vrcholu * 3);
  let o = 0;
  for (const [q, g, n] of kusy) {
    const p = g.attributes.position.array, m = g.attributes.normal.array, k = g.attributes.kamen.array, { fx, fz } = q;
    barvy.set(g.attributes.color.array, o * 3);
    for (let i = 0; i < n; i += 3) {
      // Osy vzoru: vodorovně podél plochy a po spádu, v souřadnicích stavby.
      const a = i * 3, ux = p[a + 3] - p[a], uy = p[a + 4] - p[a + 1], uz = p[a + 5] - p[a + 2], wx = p[a + 6] - p[a], wy = p[a + 7] - p[a + 1], wz = p[a + 8] - p[a + 2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
      const r = Math.hypot(nx, nz), tx = r > .16 ? nz / r : 1, tz = r > .16 ? -nx / r : 0, bx = -tz * ny * -1, by = nz * tx - nx * tz, bz = -(tx * ny);
      for (let j = i; j < i + 3; j++) {
        const e = j * 3, f = (o + j) * 3, x = p[e], y = p[e + 1], z = p[e + 2];
        pozice[f] = q.x + x * fz + z * fx; pozice[f + 1] = q.y + y; pozice[f + 2] = q.z - x * fx + z * fz;
        normaly[f] = m[e] * fz + m[e + 2] * fx; normaly[f + 1] = m[e + 1]; normaly[f + 2] = -m[e] * fx + m[e + 2] * fz;
        vzor[f] = x * tx + z * tz; vzor[f + 1] = r > .16 ? x * bx + y * by + z * bz : z; vzor[f + 2] = k[j];
      }
    }
    o += n;
  }
  return { pozice, normaly, barvy, vzor, predmety };
}
