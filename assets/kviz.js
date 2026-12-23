// Kvíz „slepá mapa“ přímo na glóbu.
//   * Najdi – zobrazí se název (u vlajek jen vlajka), hráč klikne na mapu.
//   * Poznej – místo se na mapě zvýrazní, hráč vybere správný název ze čtyř možností.
//   * Kde to je? – fotka nebo otázka (rekordy), hráč klikne na mapu; počítá se vzdálenost.
// Témata: státy, hlavní města, vlajky, řeky, pohoří, moře, přírodní krajiny, fotokvíz, rekordy
// + kraje, krajská města, řeky, hory a rekordy Česka.
// Kvíz si pamatuje chyby, umí z nich udělat kolo „Procvič chyby“ a z výsledku výzvu pro kamaráda.
import * as maplibregl from './vendor/maplibre-gl/maplibre-gl.mjs';
import { h, ostrejsiNahled, popisekFotky, souborCommons, vlna } from './dom.js?v=9bdad19e';
import { castiPrvku, ctiNahlas, ctiPrvek, mluv, mluvJazykem, sHlasem, tlacitkoHlas, umiCesky, umiJazyk, ztlum } from './hlas.js?v=9bdad19e';
import { anglicky, jinakAnglicky } from './anglicky.js?v=9bdad19e';
import { hlavniCasti, oblouk, vzdalenost } from './mereni.js?v=9bdad19e';
import { souradniceText } from './styl.js?v=9bdad19e';
import { oslava, zvuk } from './efekty.js?v=9bdad19e';
import { SVATKY, datumSvatku } from './kultura.js?v=9bdad19e';
import { JAZYKY, SATELIT_MISTA } from './kvizdata.js?v=9bdad19e';
import { aktivita, dnesKlic } from './rodice-zaklad.js?v=9bdad19e';

const POCET_OTAZEK = 10;
const KLIC_NEDAVNE = 'globus-kviz-nedavne';
// Co už umím: { ISO3: { ok, chyba } } ze všech kvízů, kde je odpovědí stát (vrstva „Co už umím“).
const KLIC_ZNALOSTI = 'globus-znalosti';
const POKUSY = 3;
const MALY_STAT = 5000; // km² – úroveň „bez malých států“ vynechá Vatikán, Monako, ostrůvky…
const REZIMY = {
  najdi: { nazev: 'Najdi na mapě', popis: 'Ukážu název, ty klikneš na mapu.' },
  poznej: { nazev: 'Poznej', popis: 'Ukážu místo, ty vybereš název.' },
  kde: { nazev: 'Kde to je?', popis: 'Ukážu fotku nebo otázku, ty klikneš na mapu.' },
  stopy: { nazev: 'Stopovačka', popis: 'Papoušek Kuba létá po světě – podle stop hádáš, kde přistál.' },
};
export const TEMATA = {
  staty: { nazev: 'Státy', skupina: 'svet', urovne: true, zdroj: 'staty', klik: ['stat-vyber-plocha'], b: 6 },
  mesta: { nazev: 'Hlavní města', skupina: 'svet', zdroj: 'mesta', klik: ['hlavni-body'], b: 12, bod: true },
  vlajky: { nazev: 'Vlajky', skupina: 'svet', urovne: true, zdroj: 'staty', klik: ['stat-vyber-plocha'], b: 6 },
  reky: { nazev: 'Řeky', skupina: 'svet', zdroj: 'reky', klik: ['reky-cary'], b: 10 },
  pohori: { nazev: 'Pohoří', skupina: 'svet', zdroj: 'pohori', klik: ['pohori-plochy'], b: 3 },
  more: { nazev: 'Moře a oceány', skupina: 'svet', rezimy: ['poznej'], bod: true },
  krajiny: { nazev: 'Přírodní krajiny', skupina: 'svet', zdroj: 'biomy', klik: ['biomy-plochy'], b: 2, bezOblasti: true },
  foto: { online: true, nazev: 'Fotokvíz', skupina: 'svet', rezimy: ['kde'] },
  rekordy: { nazev: 'Rekordy Země', skupina: 'svet', rezimy: ['kde'], bezOblasti: true },
  siluety: { nazev: 'Obrysy států', skupina: 'svet', urovne: true, zdroj: 'staty', klik: ['stat-vyber-plocha'], b: 6, rezimy: ['poznej', 'najdi'] },
  hymny: { online: true, nazev: 'Hymny', skupina: 'svet', zdroj: 'staty', klik: ['stat-vyber-plocha'], b: 6, rezimy: ['poznej', 'najdi'] },
  anglicky: { nazev: 'Anglicky 🔤', skupina: 'svet', urovne: true, zdroj: 'staty', klik: ['stat-vyber-plocha'], b: 6, rezimy: ['najdi', 'poznej'] },
  jidla: { nazev: 'Jídla světa 🍽️', skupina: 'svet', zdroj: 'staty', klik: ['stat-vyber-plocha'], b: 6, rezimy: ['poznej', 'najdi'], bezOblasti: true },
  svatky: { nazev: 'Svátky světa 🎉', skupina: 'svet', zdroj: 'staty', klik: ['stat-vyber-plocha'], b: 6, rezimy: ['poznej', 'najdi'], bezOblasti: true },
  sousede: { nazev: 'Sousedé 🤝', skupina: 'svet', zdroj: 'staty', klik: ['stat-vyber-plocha'], b: 6, rezimy: ['poznej', 'najdi'] },
  jazyky: { nazev: 'Jazyky 🗣️', skupina: 'svet', zdroj: 'staty', klik: ['stat-vyber-plocha'], b: 6, rezimy: ['poznej', 'najdi'], bezOblasti: true },
  satelit: { online: true, nazev: 'Satelitní hádanka 🛰️', skupina: 'svet', zdroj: 'staty', klik: ['stat-vyber-plocha'], b: 6, rezimy: ['poznej'], bezOblasti: true },
  souradnice: { nazev: 'Souřadnice', skupina: 'svet', rezimy: ['kde'], bezOblasti: true },
  dinosauri: { nazev: 'Dinosauři 🦖', skupina: 'svet', rezimy: ['kde'], bezOblasti: true },
  zvirata: { online: true, nazev: 'Kde žije zvíře? 🦁', skupina: 'svet', rezimy: ['kde'], bezOblasti: true },
  obrysy: { nazev: 'Obrysy řek, ostrovů, hor a poloostrovů 🏝️', skupina: 'svet', rezimy: ['poznej'], bezOblasti: true },
  souhvezdi: { nazev: 'Souhvězdí ✨', skupina: 'svet', rezimy: ['poznej'], bezOblasti: true, pocet: 8 },
  zvuky: { online: true, nazev: 'Zvuky zvířat 🔊', skupina: 'svet', rezimy: ['poznej'], bezOblasti: true, pocet: 8 },
  mestaFoto: { online: true, nazev: 'Hlavní města podle fotky 📸', skupina: 'svet', rezimy: ['poznej'], bezOblasti: true, pocet: 8 },
  stopy: { nazev: 'Stopovačka 🦜', skupina: 'svet', zdroj: 'staty', klik: ['stat-vyber-plocha'], b: 6, rezimy: ['stopy'], bezOblasti: true, pocet: 6 },
  cz_kraje: { nazev: 'Kraje', skupina: 'cesko', zdroj: 'cz-kraje', klik: ['cz-kraje-plocha'], b: 4 },
  cz_mesta: { nazev: 'Krajská města', skupina: 'cesko', zdroj: 'cz-mesta', klik: ['cz-mesta-body'], b: 12, bod: true },
  cz_reky: { nazev: 'Řeky', skupina: 'cesko', zdroj: 'cz-reky', klik: ['cz-reky-1', 'cz-reky-2'], b: 10 },
  cz_pohori: { nazev: 'Hory', skupina: 'cesko', zdroj: 'cz-pohori', klik: ['cz-pohori-pasy'], b: 3 },
  dejiny: { nazev: 'Mapy minulosti 📜', skupina: 'svet', rezimy: ['poznej'], bezOblasti: true, pocet: 8 },
  planety: { nazev: 'Planety 🪐', skupina: 'svet', rezimy: ['poznej'], bezOblasti: true, pocet: 8 },
  cz_rekordy: { nazev: 'Rekordy Česka', skupina: 'cesko', rezimy: ['kde'] },
  cz_hrady: { online: true, nazev: 'Hrady a zámky', skupina: 'cesko', rezimy: ['poznej'] },
  cz_mestaFoto: { online: true, nazev: 'Česká města podle fotky 📸', skupina: 'cesko', rezimy: ['poznej'], pocet: 8 },
  // Slavné stavby podle fotky (D029): stavby z vrstvy Slavné stavby světa – po odpovědi glóbus přiletí až k nim.
  stavbyFoto: { online: true, nazev: 'Slavné stavby podle fotky 📸', skupina: 'svet', rezimy: ['poznej'], bezOblasti: true, pocet: 8 },
};
const OTAZKA_POZNEJ = {
  dejiny: 'Která říše nebo stát svítí žlutě?', planety: 'Které vesmírné těleso to je?', obrysy: 'Co má tenhle tvar?', souhvezdi: 'Které souhvězdí to je?', zvuky: 'Které zvíře takhle zní?', mestaFoto: 'Které hlavní město je na fotce?', cz_mestaFoto: 'Které město je na fotce?', stavbyFoto: 'Která slavná stavba je na fotce?',
  staty: 'Co je to za stát?', mesta: 'Které hlavní město svítí?', vlajky: 'Čí je to vlajka?', reky: 'Která řeka svítí žlutě?',
  pohori: 'Které pohoří svítí žlutě?', more: 'Jak se jmenuje moře nebo oceán u kroužku?', cz_kraje: 'Který kraj svítí žlutě?',
  cz_mesta: 'Které krajské město svítí?', cz_reky: 'Která řeka svítí žlutě?', cz_pohori: 'Které hory svítí žlutě?',
  krajiny: 'Která přírodní krajina svítí žlutě?', siluety: 'Čí je to obrys?', hymny: 'Čí je to hymna?', jidla: 'Odkud je tohle jídlo?', svatky: 'Kde se slaví tenhle svátek?', sousede: 'Kdo je soused?', jazyky: 'Kde se mluví tímhle jazykem?', satelit: 'Ve kterém státě je tohle místo?', anglicky: 'Jak se tenhle stát řekne anglicky?', cz_hrady: 'Který hrad nebo zámek je na fotce?',
};
const RADA_NAJDI = {
  staty: 'Klikni na ten stát na mapě. Můžeš přibližovat a otáčet.',
  mesta: 'Klikni na červenou tečku toho hlavního města.',
  vlajky: 'Klikni na stát, kterému vlajka patří.',
  reky: 'Klikni přímo na modrou čáru řeky.',
  pohori: 'Klikni na hnědou plochu pohoří.',
  cz_kraje: 'Klikni na ten kraj.',
  cz_mesta: 'Klikni na tečku toho města.',
  cz_reky: 'Klikni přímo na modrou čáru řeky.',
  cz_pohori: 'Klikni na hnědou plochu hor.',
  krajiny: 'Klikni někam, kde je tahle krajina.',
  siluety: 'Klikni na stát, který má tenhle obrys.',
  hymny: 'Poslechni si hymnu a klikni na stát, kterému patří.',
  jidla: 'Klikni na stát, odkud to jídlo je.',
  svatky: 'Klikni na stát, kde se ten svátek slaví.',
  sousede: 'Klikni na kterýkoli stát, který s ním sousedí.',
  jazyky: 'Klikni na stát, kde je to hlavní jazyk.',
  anglicky: 'Klikni na stát, který se anglicky jmenuje takhle.',
  stopy: 'Klikni na stát, kde si myslíš, že papoušek přistál.',
};
const MIMO = {
  staty: 'Tady je moře 🌊 – klikni na pevninu.', vlajky: 'Tady je moře 🌊 – klikni na pevninu.',
  mesta: 'Tam žádné hlavní město není – klikni přímo na červenou tečku.', reky: 'Tady žádná řeka není – klikni přímo na modrou čáru.',
  pohori: 'Tady žádné pohoří není – zkus to jinde.', cz_kraje: 'Klikni dovnitř Česka.', cz_mesta: 'Klikni přímo na tečku města.',
  cz_reky: 'Tady žádná řeka není – klikni přímo na modrou čáru.', cz_pohori: 'Tady žádné hory nejsou – zkus to jinde.',
  krajiny: 'Tady je moře 🌊 – klikni na pevninu.',
  siluety: 'Tady je moře 🌊 – klikni na pevninu.', hymny: 'Tady je moře 🌊 – klikni na pevninu.', jidla: 'Tady je moře 🌊 – klikni na pevninu.', svatky: 'Tady je moře 🌊 – klikni na pevninu.', sousede: 'Tady je moře 🌊 – klikni na pevninu.', jazyky: 'Tady je moře 🌊 – klikni na pevninu.', anglicky: 'Tady je moře 🌊 – klikni na pevninu.',
  stopy: 'Tady je moře 🌊 – papoušek přistál na pevnině.',
};
// Témata, kde se klikají / poznávají státy.
const STATNI = new Set(['staty', 'vlajky', 'siluety', 'hymny', 'stopy', 'jidla', 'anglicky', 'svatky', 'sousede', 'jazyky', 'satelit']);
// Témata, kde je nápověda v panelu (vlajka, obrys, hymna) a stát se na mapě ukáže až po odpovědi.
const SKRYTY_CIL = new Set(['vlajky', 'siluety', 'hymny', 'cz_hrady', 'jidla', 'svatky', 'sousede', 'jazyky', 'planety', 'obrysy', 'souhvezdi', 'zvuky', 'mestaFoto', 'cz_mestaFoto', 'stavbyFoto']);
// Známá souhvězdí pro kvíz (zkratky jako v datech oblohy).
const ZNAMA_SOUHVEZDI = ['UMa', 'UMi', 'Ori', 'Cas', 'Leo', 'Sco', 'Cyg', 'Lyr', 'Aql', 'Tau', 'Gem', 'Vir', 'Sgr', 'Ari', 'Peg', 'And', 'Per', 'Aur', 'CMa',
  'Cru', 'Dra', 'Her', 'Boo', 'Cen', 'Cnc', 'Lib', 'Cap', 'Aqr', 'Psc', 'Cep'];
// Obrázek souhvězdí z čar (rektascenze a deklinace) – hvězdy jako tečky.
function obrysSouhvezdi(cary) {
  const body = cary.flat();
  const ra0 = body[0][0];
  const narovnej = (ra) => (((ra - ra0 + 540) % 360) - 180);
  const dec0 = body.reduce((a, b) => a + b[1], 0) / body.length;
  const k = Math.cos((dec0 * Math.PI) / 180);
  const proj = ([ra, dec]) => [-narovnej(ra) * k, -dec];
  const p = cary.map((c) => c.map(proj));
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const c of p) for (const [x, y] of c) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const m = 240 / Math.max(x1 - x0, y1 - y0, 1e-6);
  const xy = ([x, y]) => [(x - x0) * m + 10, (y - y0) * m + 10];
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${((x1 - x0) * m + 20).toFixed(1)} ${((y1 - y0) * m + 20).toFixed(1)}`);
  svg.setAttribute('class', 'kviz-silueta kviz-souhvezdi');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Souhvězdí');
  const cesta = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  cesta.setAttribute('d', p.map((c) => `M${c.map((b) => xy(b).map((v) => v.toFixed(1)).join(',')).join('L')}`).join(''));
  svg.append(cesta);
  const videne = new Set();
  for (const c of p) for (const b of c) {
    const [x, y] = xy(b);
    const klic = `${Math.round(x)},${Math.round(y)}`;
    if (videne.has(klic)) continue;
    videne.add(klic);
    const kruh = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    kruh.setAttribute('cx', x.toFixed(1));
    kruh.setAttribute('cy', y.toFixed(1));
    kruh.setAttribute('r', '4');
    svg.append(kruh);
  }
  return svg;
}
// Rychlé prsty: kolik toho najdeš za minutu (jen témata, kde se klepe na mapu).
const RYCHLE = new Set(['staty', 'mesta', 'vlajky', 'anglicky', 'cz_kraje', 'cz_mesta']);
const MINUTA = 60_000;
// Obrysy: řeky, ostrovy a pohoří (ostrov = část státu, ve které leží bod; Irsko i se Severním Irskem ze Spojeného království).
const OBRYSY_REKY = ['Nil', 'Amazonka', 'Mississippi', 'Dunaj', 'Volha', 'Rýn', 'Labe', "Jang-c'-ťiang", 'Ganga', 'Mekong', 'Kongo', 'Niger', 'Zambezi',
  'Lena', 'Jenisej', 'Amur', 'Paraná', 'Indus', 'Eufrat', 'Dněpr', 'Yukon', 'Colorado', 'Seina', 'Temže', 'Odra', 'Visla', 'Pád', 'Rhôna'];
const OBRYSY_OSTROVY = [['Island', 'ISL', [-19, 65]], ['Madagaskar', 'MDG', [46.8, -19]], ['Grónsko', 'GRL', [-41, 72]], ['Velká Británie', 'GBR', [-2, 54]],
  ['Irsko', 'IRL', [-8, 53], [['GBR', [-7, 54.7]]]], ['Sicílie', 'ITA', [14, 37.5]], ['Sardinie', 'ITA', [9, 40]], ['Korsika', 'FRA', [9.1, 42.1]], ['Kréta', 'GRC', [24.9, 35.2]],
  ['Kypr', 'CYP', [33, 35]], ['Srí Lanka', 'LKA', [80.7, 7.8]], ['Kuba', 'CUB', [-79, 21.6]], ['Tasmánie', 'AUS', [146.5, -42]], ['Honšú', 'JPN', [138, 36]],
  ['Tchaj-wan', 'TWN', [121, 23.7]], ['Jamajka', 'JAM', [-77.3, 18.1]], ['Nový Zéland – Jižní ostrov', 'NZL', [170.5, -43.8]], ['Mallorca', 'ESP', [3, 39.6]]];
const OBRYSY_POHORI = ['Alpy', 'Himálaj', 'Andy', 'Skalnaté hory', 'Karpaty', 'Ural', 'Pyreneje', 'Kavkaz', 'Apeniny', 'Skandinávské pohoří', 'Altaj', 'Ťan-šan', 'Appalačské pohoří', 'Velké předělové pohoří', 'Atlas'];
// Poloostrovy (D021): obrys složený z největší části každého státu, který na poloostrově leží.
const OBRYSY_POLOOSTROVY = [['Pyrenejský poloostrov', ['ESP', 'PRT']], ['Apeninský poloostrov', ['ITA']], ['Skandinávský poloostrov', ['NOR', 'SWE']],
  ['Arabský poloostrov', ['SAU', 'YEM', 'OMN', 'ARE', 'QAT', 'KWT']], ['Korejský poloostrov', ['PRK', 'KOR']], ['Jutský poloostrov (dánská část)', ['DNK']],
  ['Malá Asie (Anatolie)', ['TUR']]];
// Fotka hledaného místa po odpovědi (D089) – u témat, kde otázka fotku neukazovala (náhled z článku na Wikipedii).
const FOTKA_PO_ODPOVEDI = new Set(['mesta', 'reky', 'pohori']);
const IKONA_OBRYSU = { 'řeka': '〰️', ostrov: '🏝️', 'pohoří': '⛰️', poloostrov: '🧭' };
// Normalizace pro odpověď hlasem: bez diakritiky, malá písmena, jen písmena a čísla.
const bezDiakritiky = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function podobnost(a, b) {
  if (!a || !b) return 99;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j += 1) d[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) for (let j = 1; j <= b.length; j += 1) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
// Týdenní rodinný turnaj: body hráčů z rodinného kvízu se sčítají za týden (pondělí–neděle).
const KLIC_TURNAJ = 'globus-turnaj';
export function tydenTed(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const den = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - den);
  const zacatek = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return `${t.getUTCFullYear()}-T${String(Math.ceil(((t - zacatek) / 86400000 + 1) / 7)).padStart(2, '0')}`;
}
export function nactiTurnaj() {
  let d;
  try { d = JSON.parse(localStorage.getItem(KLIC_TURNAJ) || '{}'); } catch { d = {}; }
  const tyden = tydenTed();
  if (d.tyden !== tyden) {
    // Nový týden: vítěz minulého se zapamatuje, body se vynulují.
    const minuly = Object.entries(d.hraci || {}).sort((a, b) => b[1].body - a[1].body)[0];
    d = { tyden, hraci: {}, minule: minuly ? { jmeno: minuly[0], body: minuly[1].body, tyden: d.tyden } : d.minule || null };
  }
  return d;
}
export function zapisTurnaj(hraci) {
  const d = nactiTurnaj();
  const nejvic = Math.max(...hraci.map((x) => x.body));
  for (const x of hraci) {
    const z = (d.hraci[x.jmeno] ||= { body: 0, vyhry: 0, her: 0 });
    z.body += x.body;
    z.her += 1;
    if (x.body === nejvic) z.vyhry += 1;
  }
  try { localStorage.setItem(KLIC_TURNAJ, JSON.stringify(d)); } catch { /* soukromé okno */ }
  return d;
}
export function tabulkaTurnaje(h, d = nactiTurnaj()) {
  const poradi = Object.entries(d.hraci).sort((a, b) => b[1].body - a[1].body || b[1].vyhry - a[1].vyhry);
  const medaile = ['🥇', '🥈', '🥉'];
  return h('div', { class: 'turnaj' },
    h('h3', {}, '🏆 Rodinný turnaj tohoto týdne'),
    poradi.length ? h('ol', { class: 'kviz-tabulka turnaj-tabulka' }, ...poradi.map(([jmeno, z], i) => h('li', {},
      h('span', {}, `${medaile[i] || '🎖️'} ${jmeno}`), h('strong', {}, `${z.body} b.`), h('small', {}, ` ${z.vyhry}× vítěz z ${z.her}`))))
      : h('p', { class: 'poznamka' }, 'Zatím nikdo nehrál. Zahrajte si rodinný kvíz (2–4 hráči) – body se sčítají celý týden.'),
    d.minule ? h('p', { class: 'poznamka' }, `Minulý týden vyhrál(a) ${d.minule.jmeno} (${d.minule.body} b.).`) : null);
}
// Diplom pro vítěze rodinného turnaje (E071): vede-li někdo tento týden, je diplom jeho, jinak vítěze minulého týdne.
export function htmlDiplomuTurnaje(d = nactiTurnaj()) {
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const poradi = Object.entries(d.hraci || {}).sort((a, b) => b[1].body - a[1].body || b[1].vyhry - a[1].vyhry);
  const vitez = poradi.length ? { jmeno: poradi[0][0], body: poradi[0][1].body, tyden: d.tyden } : d.minule;
  if (!vitez) return null;
  const [rok, t] = String(vitez.tyden || '').split('-T');
  const medaile = ['🥇', '🥈', '🥉'];
  const tabulka = poradi.length > 1 ? `<table>${poradi.map(([jmeno, z], i) => `<tr><td>${medaile[i] || '🎖️'} ${esc(jmeno)}</td><td>${z.body} b.</td></tr>`).join('')}</table>` : '';
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Diplom – rodinný turnaj</title><style>
@page{size:A4 landscape;margin:12mm}body{font-family:Georgia,"Times New Roman",serif;color:#2b2112;margin:0}
.ram{border:6mm double #c9a227;border-radius:6mm;height:178mm;box-sizing:border-box;padding:10mm;text-align:center;display:flex;flex-direction:column;justify-content:center;gap:4mm}
.pohar{font-size:60px;line-height:1}h1{font-size:46px;margin:0;color:#8a6d12;letter-spacing:4px}.text{font-size:19px;margin:0}
.jmeno{font-size:40px;font-weight:700;border-bottom:1px solid #c9a227;padding:0 12mm 2mm;margin:2mm auto 0}
table{margin:3mm auto 0;border-collapse:collapse;font-family:system-ui,-apple-system,sans-serif;font-size:14px}td{padding:1.2mm 6mm;border-bottom:1px solid #e5d9b0;text-align:left}
.pata{font-size:12px;color:#7a6a40;margin:3mm 0 0}</style></head><body><div class="ram">
<div class="pohar">🏆</div><h1>DIPLOM</h1><p class="text">pro vítěze rodinného turnaje v zeměpisu</p>
<p class="jmeno">${esc(vitez.jmeno)}</p><p class="text">${bodu(vitez.body)}${t ? ` · ${Number(t)}. týden roku ${rok}` : ''}</p>${tabulka}
<p class="pata">Glóbus – atlas světa česky · ${new Date().toLocaleDateString('cs-CZ')}</p></div></body></html>`;
}
// Název svátku (u čínského Nového roku záleží na roce).
const jmenoSv = (s) => (typeof s.n === 'function' ? s.n(new Date().getFullYear()) : s.n);
// Přečte anglický název anglickým hlasem (když ho zařízení má).
const tlacitkoAnglicky = (text) => (umiJazyk('en') ? h('button', {
  type: 'button', class: 'tlacitko-hlas viditelne', title: 'Přečíst anglicky', 'aria-label': 'Přečíst anglicky',
  onclick: (e) => { e.stopPropagation(); mluvJazykem(text, 'en-GB'); },
}, '🔊') : null);
const SVETADILY = {
  evropa: 'Evropa', asie: 'Asie', afrika: 'Afrika', severni_amerika: 'Severní Amerika', jizni_amerika: 'Jižní Amerika', oceanie: 'Austrálie a Oceánie',
};
const JAZYKY_OPRAVY = { Putonghua: 'čínština', 'severokorejský standardní jazyk': 'korejština', novořečtina: 'řečtina' };
// Jen české názvy jazyků (ve Wikidatech občas zbude anglický).
const jazykCesky = (j) => JAZYKY_OPRAVY[j] || (/^[a-záčďéěíňóřšťúůýž]+$/.test(j) ? j : null);
const bodu = (n) => (n === 1 ? '1 bod' : n >= 2 && n <= 4 ? `${n} body` : `${n} bodů`);
const zemi = (n) => (n === 1 ? '1 zemi' : n >= 2 && n <= 4 ? `${n} země` : `${n} zemí`);

// Leží bod uvnitř (Multi)polygonu? Pravidlo sudý–lichý, díry se odečtou samy.
function vPolygonu(polygony, [x, y]) {
  let uvnitr = false;
  for (const polygon of polygony) {
    for (const ring of polygon) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) uvnitr = !uvnitr;
      }
    }
  }
  return uvnitr;
}

// Obrys státu jako obrázek SVG (jednoduché zobrazení kolem středu státu – na malý obrázek stačí).
export function silueta(geometrie) {
  const { stred, casti } = hlavniCasti(geometrie.type === 'Polygon' ? [geometrie.coordinates] : geometrie.coordinates);
  const k = Math.cos((stred[1] * Math.PI) / 180);
  const proj = ([x, y]) => [(((x - stred[0] + 540) % 360) - 180) * k, -y];
  const body = casti.map((polygon) => polygon.map((ring) => ring.map(proj)));
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const polygon of body) for (const [x, y] of polygon[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const meritko = 260 / Math.max(x1 - x0, ((y1 - y0) * 260) / 170, 1e-6);
  const d = body.map((polygon) => polygon.map((ring) => `M${ring.map(([x, y]) => `${((x - x0) * meritko).toFixed(1)},${((y - y0) * meritko).toFixed(1)}`).join('L')}Z`).join('')).join('');
  const w = (x1 - x0) * meritko;
  const hh = (y1 - y0) * meritko;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `${(-10).toFixed(0)} -10 ${(w + 20).toFixed(1)} ${(hh + 20).toFixed(1)}`);
  svg.setAttribute('class', 'kviz-silueta');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Obrys státu');
  const cesta = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  cesta.setAttribute('d', d);
  cesta.setAttribute('fill-rule', 'evenodd');
  svg.append(cesta);
  return svg;
}
// Obrys řeky (čáry) jako obrázek SVG – stejné zobrazení jako u obrysů států.
function obrysCary(geometrie) {
  const cary = geometrie.type === 'LineString' ? [geometrie.coordinates] : geometrie.coordinates;
  const vse = cary.flat();
  const xs = vse.map((b) => b[0]);
  const ys = vse.map((b) => b[1]);
  const stred = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const k = Math.cos((stred[1] * Math.PI) / 180);
  const proj = ([x, y]) => [(((x - stred[0] + 540) % 360) - 180) * k, -y];
  const body = cary.map((c) => c.map(proj));
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const c of body) for (const [x, y] of c) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const meritko = 260 / Math.max(x1 - x0, ((y1 - y0) * 260) / 170, 1e-6);
  const d = body.map((c) => `M${c.map(([x, y]) => `${((x - x0) * meritko).toFixed(1)},${((y - y0) * meritko).toFixed(1)}`).join('L')}`).join('');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `-10 -10 ${((x1 - x0) * meritko + 20).toFixed(1)} ${((y1 - y0) * meritko + 20).toFixed(1)}`);
  svg.setAttribute('class', 'kviz-silueta kviz-silueta-cara');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Obrys řeky');
  const cesta = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  cesta.setAttribute('d', d);
  svg.append(cesta);
  return svg;
}
const UROVNE = { lehci: 'Bez malých států', vse: 'Všechny státy' };
const POCHVALY = ['Správně!', 'Výborně!', 'Paráda!', 'Přesně tak!', 'Skvělé!', 'Bezva!'];
// Vlajky, které se pletou – v kvízu vlajek (od 8 let) přijde mezi možnostmi aspoň jedna, ať se dítě naučí je rozlišit.
const PODOBNE_VLAJKY = [
  ['ROU', 'TCD', 'AND', 'MDA'], ['IDN', 'MCO', 'POL', 'SGP'], ['IRL', 'CIV', 'ITA', 'MEX'], ['NLD', 'LUX', 'HRV', 'RUS', 'SVK', 'SVN', 'SRB', 'PRY'],
  ['AUS', 'NZL', 'FJI', 'TUV'], ['SEN', 'MLI', 'GIN', 'CMR'], ['NOR', 'ISL', 'DNK', 'SWE', 'FIN', 'FRO'], ['COL', 'ECU', 'VEN'], ['HTI', 'LIE'],
  ['BEL', 'DEU'], ['AUT', 'LVA', 'LBN'], ['SLV', 'NIC', 'HND', 'GTM', 'ARG'], ['JOR', 'PSX', 'PSE', 'SDN', 'ARE', 'KWT'], ['SYR', 'IRQ', 'EGY', 'YEM'],
  ['BGR', 'HUN', 'IRN', 'TJK'], ['LTU', 'BOL', 'GHA', 'ETH'], ['CZE', 'PHL', 'CUB', 'PRI', 'BHS'], ['CHN', 'VNM'], ['JPN', 'BGD', 'PLW', 'LAO'],
  ['USA', 'LBR', 'MYS', 'URY'], ['NGA', 'NER', 'IND'], ['TUR', 'TUN'], ['GRC', 'ISR'], ['UKR', 'SWE'], ['EST', 'BWA'], ['ESP', 'COG'],
];

const nahodne = (pole) => pole[Math.floor(Math.random() * pole.length)];
function zamichej(pole) {
  const a = [...pole];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function nacti(klic, vychozi) {
  try { return { ...vychozi, ...JSON.parse(localStorage.getItem(klic) || '{}') }; } catch { return { ...vychozi }; }
}
function uloz(klic, hodnota) {
  try { localStorage.setItem(klic, JSON.stringify(hodnota)); } catch { /* soukromé okno */ }
}
// Rozehraný kvíz (D096): otázky a stav po zavření uprostřed – příště jde pokračovat (nejdéle 14 dní).
const PAUZA = 'globus-kviz-pauza';
const zbyva = (n) => (n === 1 ? 'zbývá 1 pokus' : n >= 2 && n <= 4 ? `zbývají ${n} pokusy` : `zbývá ${n} pokusů`);
// Čas kvízu (D070): „1:05“ – minuty a sekundy.
const casKvizu = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
// Kvíz Hymny (D053): hymna hraje jen krátkou ukázku – na poznání stačí, celá se pustí tlačítkem.
export const UKAZKA_HYMNY_S = 20;
const otazek = (n) => (n === 1 ? '1 otázka' : n >= 2 && n <= 4 ? `${n} otázky` : `${n} otázek`);
const cislo = new Intl.NumberFormat('cs-CZ');
// Výzva pro kamaráda: nastavení a otázky zabalené do odkazu (base64url).
export const doOdkazu = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const zOdkazu = (t) => JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/')))));

function bboxGeometrie(g) {
  let w = 180, s = 90, e = -180, n = -90;
  const projdi = (c) => {
    if (typeof c[0] === 'number') {
      w = Math.min(w, c[0]); e = Math.max(e, c[0]); s = Math.min(s, c[1]); n = Math.max(n, c[1]);
    } else c.forEach(projdi);
  };
  projdi(g.coordinates);
  return [w, s, e, n];
}

// ------------------------------------------------------------ vzdálenost od tvaru rekordu
function vKruhu(bod, kruh) {
  let uvnitr = false;
  for (let i = 0, j = kruh.length - 1; i < kruh.length; j = i, i += 1) {
    const [xi, yi] = kruh[i];
    const [xj, yj] = kruh[j];
    if ((yi > bod[1]) !== (yj > bod[1]) && bod[0] < ((xj - xi) * (bod[1] - yi)) / (yj - yi) + xi) uvnitr = !uvnitr;
  }
  return uvnitr;
}
const plochy = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []);
const cary = (g) => (g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' || g.type === 'Polygon' ? g.coordinates
  : g.type === 'MultiPolygon' ? g.coordinates.flat() : []);

/** Nejbližší místo tvaru ke kliknutí: { km, bod }. Uvnitř plochy je km = 0 a bod = kliknutí. */
export function nejblizeTvaru(bod, g) {
  if (plochy(g).some((p) => vKruhu(bod, p[0]) && !p.slice(1).some((d) => vKruhu(bod, d)))) return { km: 0, bod };
  let nej = { km: Infinity, bod: null };
  for (const cara of cary(g)) {
    for (let i = 0; i < cara.length; i += 1) {
      const a = cara[i];
      const b = cara[i + 1] || a;
      // Úsek zjemnit po 0,2° – stačí to na přesnost a je to rychlé.
      const kroku = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / 0.2));
      for (let s = 0; s < kroku; s += 1) {
        const p = [a[0] + ((b[0] - a[0]) * s) / kroku, a[1] + ((b[1] - a[1]) * s) / kroku];
        const km = vzdalenost(bod, p);
        if (km < nej.km) nej = { km, bod: p };
      }
    }
  }
  return nej;
}

// Graf týdne (D010): kolik otázek dítě zodpovědělo za posledních 7 dní (ze záznamu aktivity) a kolik správně.
function grafTydne() {
  const a = aktivita();
  const dny = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const x = a[dnesKlic(d)] || {};
    return { d, n: x.otazky || 0, ok: x.spravne || 0 };
  });
  const celkem = dny.reduce((s, x) => s + x.n, 0);
  if (!celkem) return null;
  const spravne = dny.reduce((s, x) => s + x.ok, 0);
  const max = Math.max(...dny.map((x) => x.n));
  const zkratka = (d) => ['ne', 'po', 'út', 'st', 'čt', 'pá', 'so'][d.getDay()];
  return h('div', { class: 'kviz-tyden', role: 'img', 'aria-label': `Za posledních 7 dní ${otazek(celkem)}, ${Math.round((100 * spravne) / celkem)} % správně.` },
    h('div', { class: 'kviz-tyden-sloupce', 'aria-hidden': 'true' }, ...dny.map((x, i) => h('div', { class: `kviz-tyden-den${i === 6 ? ' dnes' : ''}`, title: otazek(x.n) },
      h('span', { class: 'kviz-tyden-sloupec', style: `--v:${(x.n / max).toFixed(3)}` }), h('small', {}, zkratka(x.d))))),
    h('p', { class: 'poznamka' }, `📈 Za týden ${otazek(celkem)}, ${Math.round((100 * spravne) / celkem)} % správně.`));
}

export class Kviz {
  /**
   * @param {object} api – napojení na zbytek stránky:
   *   map, info() → údaje o státech, data(soubor) → Promise s JSON, cesko() → Promise s daty o Česku,
   *   oblasti, zoomCeleZeme(), zapni(tema), vypni(), priletNa(idStatu, maxZoom, oddalit),
   *   priletNaRamecek(bbox, maxZoom, oddalit), posun() → odsazení středu kvůli panelu,
   *   zoomProSirku(zoom, lat) → zoom vyrovnaný na zeměpisnou šířku (glóbus u pólů jinak vypadá větší),
   *   ukazPravek(ma, dinosaurus) → pravěká Země v době dinosaura
   */
  constructor(api) {
    this.api = api;
    this.map = api.map;
    this.panel = document.getElementById('kviz');
    // Přepnutí aplikace nebo zamčení iPadu (E082, B096): časovače kvízu se pozastaví – čas běží dál, až se dítě vrátí.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.pauzaOd = performance.now(); return; }
      if (!this.pauzaOd) return;
      const pauza = performance.now() - this.pauzaOd;
      this.pauzaOd = null;
      if (this.konecCasu) this.konecCasu += pauza;
      if (this.konecOtazky) this.konecOtazky += pauza;
    });
    this.otevreny = false; // panel kvízu je vidět
    this.hraje = false; // probíhá kolo – kliknutí do mapy patří kvízu
    this.nastaveni = nacti('globus-kviz', { tema: 'staty', rezim: 'najdi', oblast: '01_Evropa', uroven: 'lehci', vyber: 'vse', odpocet: 'ne', casovka: 'ne', jazyk: 'cs', predcitat: false, hraci: '1', jmena: [] });
    if (!Array.isArray(this.nastaveni.jmena)) this.nastaveni.jmena = [];
    if (!TEMATA[this.nastaveni.tema]) this.nastaveni.tema = 'staty';
    this.rekordy = nacti('globus-kviz-rekordy', {});
    this.chybyDb = nacti('globus-kviz-chyby', {});
    this.oznaceno = [];
    this.znacka = null;
    this.cache = {};
    document.addEventListener('keydown', (e) => {
      if (!this.otevreny || document.querySelector('dialog[open]')) return; // klávesy patří otevřenému oknu, ne kvízu pod ním
      if (e.key === 'Escape') return this.zavri();
      if (/^[1-4]$/.test(e.key) && this.hraje && !this.vyreseno && this.volby?.isConnected && !e.target.closest?.('input, textarea')) {
        const b = this.volby.querySelectorAll('.kviz-moznost')[Number(e.key) - 1];
        if (b) { e.preventDefault(); b.click(); }
        return;
      }
      // Enter na tlačítku „Další“ už tlačítko samo zmáčkne – tady jen když je fokus jinde (např. na mapě).
      if (e.key === 'Enter' && this.vyreseno && this.hraje && !e.target.closest?.('button, input, textarea, a')) {
        e.preventDefault();
        this.dalsi();
      }
    });
  }

  get tema() { return TEMATA[this.nastaveni.tema]; }
  get rezim() {
    const r = this.tema.rezimy || ['najdi', 'poznej'];
    return r.includes(this.nastaveni.rezim) ? this.nastaveni.rezim : r[0];
  }

  // ------------------------------------------------------------ obrazovky
  otevri() {
    this.otevreny = true;
    this.panel.hidden = false;
    document.body.classList.add('kviz-otevreny');
    this.api.zapni(this.nastaveni.tema);
    this.ukazNastaveni();
  }

  zavri() {
    if (!this.otevreny) return;
    this.ulozPauzu();
    clearInterval(this.casovacRychle);
    clearInterval(this.casovacOtazky);
    this.uklid();
    this.trasa = [];
    this.nakresliTrasu();
    ztlum();
    this.hraje = false;
    this.otevreny = false;
    this.panel.hidden = true;
    document.body.classList.remove('kviz-otevreny');
    this.api.vypni();
  }

  // Kvíz zavřený uprostřed si počká (D096) – jen pro jednoho hráče, ne u minutovky, ∞ ani výzvy od kamaráda.
  ulozPauzu() {
    if (!this.hraje || this.hraci || this.casovka || this.nekonecnyBezi || this.aktivniVyzva || !this.otazky?.length) return;
    const dalsi = this.poradi + (this.vyreseno ? 1 : 0);
    if (dalsi === 0 || dalsi >= this.otazky.length) return;
    const n = this.nastaveni;
    uloz(PAUZA, {
      t: n.tema, r: this.rezim, o: n.oblast, u: n.uroven, v: n.vyber, k: this.otazky.map((p) => p.klic),
      p: dalsi, b: this.body, s: this.serie, ch: this.chyby.map((p) => p.klic), cas: Date.now(),
    });
  }

  pauza() {
    const d = nacti(PAUZA, {});
    if (!Array.isArray(d.k) || !d.k.length || !TEMATA[d.t] || !(d.p < d.k.length) || Date.now() - (d.cas || 0) > 14 * 864e5) return null;
    return d;
  }

  zahodPauzu() {
    try { localStorage.removeItem(PAUZA); } catch { /* soukromé okno */ }
  }

  pokracuj(d) {
    Object.assign(this.nastaveni, { tema: d.t, rezim: d.r, vyber: d.v || 'vse', ...(d.o ? { oblast: d.o } : {}), ...(d.u ? { uroven: d.u } : {}) });
    uloz('globus-kviz', this.nastaveni);
    this.api.zapni(d.t);
    this.pokracovani = d;
    this.zahodPauzu();
    this.start();
  }

  obrazovka(...obsah) {
    this.panel.replaceChildren(
      h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Ukončit kvíz', onclick: () => this.zavri() }, '×'),
      ...obsah.filter(Boolean));
  }

  async ukazNastaveni() {
    this.hraje = false;
    this.uklid();
    const n = this.nastaveni;
    const zmen = (k, v) => {
      n[k] = v;
      uloz('globus-kviz', n);
      if (k === 'tema') this.api.zapni(v);
      this.ukazNastaveni();
    };
    const volba = (skupina, hodnoty, popisky, klic = skupina) => h('div', { class: `kviz-volby kviz-volby-${klic}`, role: 'radiogroup', 'aria-label': skupina },
      ...Object.entries(hodnoty).map(([k, v]) => h('button', {
        type: 'button', role: 'radio', class: 'kviz-volba', 'aria-checked': String(n[klic] === k || (klic === 'rezim' && this.rezim === k)),
        onclick: () => zmen(klic, k),
      }, typeof v === 'string' || v instanceof Node ? v : h('span', {}, h('strong', {}, v.nazev), popisky ? h('small', {}, v.popis) : null))));
    // U tématu nejlepší dosažené hvězdy (ze všech oblastí a obtížností) – ať je vidět, co už jde a co zkusit.
    const hvezdyTematu = (tema) => Object.entries(this.rekordy).reduce((nej, [klic, r]) => {
      // Starší rekordy (z doby, kdy kvíz měl jen státy) mají klíč bez tématu: „najdi|02_Afrika|vse“.
      const t = TEMATA[klic.split('|')[0]] ? klic.split('|')[0] : 'staty';
      if (t !== tema || !r?.z) return nej;
      const p = r.body / r.z;
      return Math.max(nej, p >= 0.9 ? 3 : p >= 0.6 ? 2 : p >= 0.3 ? 1 : 0);
    }, 0);
    const temata = (skupina) => Object.fromEntries(Object.entries(TEMATA).filter(([, t]) => t.skupina === skupina).map(([k, t]) => {
      const hv = hvezdyTematu(k);
      // Bez internetu u témat s fotkami a nahrávkami 📶 – nepůjdou.
      const bezSite = t.online && !navigator.onLine ? h('span', { class: 'kviz-bez-site', title: 'Potřebuje internet' }, ' 📶') : null;
      return [k, hv || bezSite ? h('span', {}, t.nazev, hv ? h('span', { class: 'kviz-hvezdy', title: `Nejlepší výsledek: ${hv} ${hv === 1 ? 'hvězda' : 'hvězdy'}` }, ` ${'★'.repeat(hv)}`) : null, bezSite) : t.nazev];
    }));
    const rezimy = Object.fromEntries((this.tema.rezimy || ['najdi', 'poznej']).map((r) => [r, REZIMY[r]]));
    const oblasti = Object.fromEntries(Object.entries(this.api.oblasti).filter(([k]) => k !== '08_Cesko').map(([k, o]) => [k, o.nazev]));
    const info = h('p', { class: 'kviz-info' }, 'Připravuji otázky…');
    const bezSite = this.tema.online && !navigator.onLine
      ? h('p', { class: 'poznamka kviz-varovani' }, '📶 Tohle téma potřebuje internet (fotky a nahrávky se stahují). Bez něj vyber jiné.') : null;
    const chybyPocet = Object.keys(this.chybyDb[n.tema] || {}).length;
    n.pocet = { 5: 'pet', 20: 'dvacet' }[n.pocet] || n.pocet || 'normal';
    // „∞ do první chyby“ je jen pro jednoho hráče.
    if (n.pocet === 'nekonecno' && this.pocetHracu() > 1) n.pocet = 'normal';
    // Rychlé prsty běží na minutu – počet otázek tam nehraje roli.
    const sCasovkou = this.rezim === 'najdi' && RYCHLE.has(n.tema) && n.casovka === 'ano';
    if (n.vyber === 'chyby' && !chybyPocet) n.vyber = 'vse';
    // „▶ Hrát hned“ nahoře (D098): zapamatované nastavení, ať se nemusí rolovat dolů k „Začít kvíz“.
    const oblastHned = this.tema?.skupina === 'cesko' ? 'Česko' : this.tema?.bezOblasti ? null : this.api.oblasti[n.oblast]?.nazev;
    const pauza = this.pauza();
    this.obrazovka(
      h('p', { class: 'nadtitul' }, 'Kvíz · slepá mapa'),
      pauza ? h('div', { class: 'kviz-pauza' },
        h('p', {}, h('strong', {}, '⏸️ Rozehraný kvíz: '), `${TEMATA[pauza.t].nazev} – otázka ${pauza.p + 1} z ${pauza.k.length}, ★ ${pauza.b}`),
        h('div', { class: 'kviz-pauza-tlacitka' },
          h('button', { type: 'button', class: 'kviz-pokracovat', onclick: () => this.pokracuj(pauza) }, '▶ Pokračovat'),
          h('button', { type: 'button', class: 'tlacitko-sekundarni kviz-zahodit', onclick: () => { this.zahodPauzu(); this.ukazNastaveni(); } }, 'Zahodit'))) : null,
      h('div', { class: 'kviz-hned' },
        h('button', { type: 'button', class: 'tlacitko-start kviz-hned-start', onclick: () => this.start() }, '▶ Hrát hned'),
        h('small', {}, [this.tema?.nazev, REZIMY[this.rezim]?.nazev, oblastHned].filter(Boolean).join(' · '))),
      h('h2', {}, 'Co si procvičíme?'),
      h('h3', {}, 'Svět'),
      volba('tema-svet', temata('svet'), false, 'tema'),
      h('h3', {}, 'Česko'),
      volba('tema-cesko', temata('cesko'), false, 'tema'),
      h('h3', {}, 'Jak'),
      volba('rezim', rezimy, true),
      this.tema.skupina === 'svet' && !this.tema.bezOblasti ? h('h3', {}, 'Oblast') : null,
      this.tema.skupina === 'svet' && !this.tema.bezOblasti ? volba('oblast', oblasti) : null,
      this.tema.urovne ? h('h3', {}, 'Obtížnost') : null,
      this.tema.urovne ? volba('uroven', UROVNE) : null,
      this.rezim === 'poznej' ? h('h3', {}, 'Na čas') : null,
      this.rezim === 'poznej' ? volba('odpocet', { ne: 'Bez času', ano: '⏱ 15 sekund na otázku' }) : null,
      this.rezim === 'najdi' && RYCHLE.has(n.tema) ? h('h3', {}, 'Na čas') : null,
      this.rezim === 'najdi' && RYCHLE.has(n.tema) ? volba('casovka', { ne: 'Bez času', ano: '⏱ Rychlé prsty – kolik najdeš za minutu' }) : null,
      sCasovkou ? null : h('h3', {}, 'Kolik otázek'),
      // Klíče nesmí být čísla – ta by objekt seřadil dopředu (5, 20, normálně…).
      sCasovkou ? null : volba('pocet', {
        pet: '5 – rychlovka', normal: `${this.tema.pocet || POCET_OTAZEK} – normálně`, dvacet: '20 – dlouhý kvíz',
        ...(this.pocetHracu() === 1 ? { nekonecno: '∞ do první chyby' } : {}),
      }),
      chybyPocet ? h('h3', {}, 'Otázky') : null,
      chybyPocet ? volba('vyber', { vse: 'Všechny', chyby: `Procvič chyby (${chybyPocet})` }) : null,
      // Dvojjazyčný kvíz (D085): u států i anglický název – učí se mimochodem i angličtina.
      this.dvojjazycneTema() ? h('h3', {}, 'Jazyk') : null,
      this.dvojjazycneTema() ? volba('jazyk', { cs: 'Česky', oba: '🇨🇿 + 🇬🇧 Česky i anglicky' }) : null,
      h('h3', {}, 'Kolik vás hraje?'),
      volba('hraci', { 1: 'Jen já', 2: '2 hráči', 3: '3 hráči', 4: '4 hráči' }, false, 'hraci'),
      this.pocetHracu() > 1 ? h('div', { class: 'kviz-jmena' }, ...Array.from({ length: this.pocetHracu() }, (_, i) => h('div', { class: 'kviz-jmeno-radek' }, h('input', {
        type: 'text', class: `denik-poznamka hrac-${i}`, maxlength: 16, value: n.jmena[i] || '', placeholder: `Hráč ${i + 1}`, 'aria-label': `Jméno hráče ${i + 1}`,
        oninput: (e) => { n.jmena[i] = e.target.value; uloz('globus-kviz', n); },
      }),
      // Handicap pro mladší (E072): za správnou odpověď dvojnásobek bodů, ať má šanci i proti starším.
      h('label', { class: 'kviz-mladsi', title: 'Mladší hráč dostane za každou správnou odpověď dvojnásobek bodů' },
        h('input', { type: 'checkbox', checked: !!n.mladsi?.[i], onchange: (e) => { n.mladsi = [...(n.mladsi || [])]; n.mladsi[i] = e.target.checked; uloz('globus-kviz', n); } }),
        ' 👶 ×2'))),
      h('p', { class: 'poznamka' }, 'Hráči se střídají – každý dostane stejný počet otázek. Tablet si předávejte. 👶 ×2 = mladší hráč dostává dvojnásobek bodů.')) : null,
      umiCesky() ? h('label', { class: 'kviz-prepinac' },
        h('input', { type: 'checkbox', checked: n.predcitat, onchange: (e) => { n.predcitat = e.target.checked; uloz('globus-kviz', n); } }),
        ' 🔊 Předčítat otázky nahlas') : null,
      bezSite,
      info,
      grafTydne(),
      h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start() }, 'Začít kvíz'));
    try {
      const vsechny = await this.vyberPolozky();
      const rekord = this.rekordy[this.klicRekordu()];
      info.textContent = this.nekonecny()
        ? `∞ otázky, dokud neodpovíš špatně (${vsechny.length} v tématu)${rekord ? ` · tvůj rekord ${rekord.body} v řadě` : ''}`
        : `${otazek(Math.min(this.pocetOtazek() * this.pocetHracu(), vsechny.length))} z ${vsechny.length}${rekord ? ` · tvůj rekord ${rekord.body} z ${rekord.z}` : ''}`;
    } catch (e) {
      console.warn(e);
      info.textContent = 'Data pro kvíz se nepodařilo načíst – zkontroluj připojení.';
    }
  }

  // ------------------------------------------------------------ položky kvízu
  async polozkyTematu(tema) {
    const klicCache = `${tema}|${this.api.vek?.() || ''}`;
    if (this.cache[klicCache]) return this.cache[klicCache];
    const info = this.api.info();
    const stat = Object.entries(info).filter(([, s]) => s.stat);
    let out = [];
    if (STATNI.has(tema)) {
      let staty = stat;
      if (tema === 'vlajky') staty = staty.filter(([, s]) => s.iso2);
      if (tema === 'hymny') staty = staty.filter(([, s]) => s.hymna?.mp3 || s.hymna?.ogg);
      if (tema === 'anglicky') staty = staty.filter(([id, s]) => jinakAnglicky(id, s));
      // Papoušek létá jen do větších a známějších států.
      if (tema === 'stopy') staty = staty.filter(([, s]) => s.mesta?.length && (s.obyvatel || 0) >= 1e6 && (s.rozloha || 0) >= MALY_STAT);
      if (this.api.vek?.() === '5-7' && tema !== 'sousede') {
        const velke = staty.filter(([, s]) => (s.obyvatel || 0) >= 10e6 || (s.rozloha || 0) >= 300_000);
        if (velke.length >= 20) staty = velke;
      }
      out = staty.map(([id, s]) => ({
        id, klic: id, name: s.name, bbox: s.bbox, bod: s.bod, iso2: s.iso2, atlas: s.atlas, rozloha: s.rozloha, mesto: s.mesta?.[0], hymna: s.hymna,
        en: anglicky(id, s),
      }));
      if (tema === 'siluety' || tema === 'stopy') {
        const geo = await this.api.data('staty_hruby.json');
        const tvary = new Map(geo.features.map((f) => [f.properties.id, f.geometry]));
        for (const p of out) p.tvar = tvary.get(p.id);
        out = out.filter((p) => p.tvar);
      }
      if (tema === 'stopy') await this.pripravStopy(out);
      if (tema === 'jidla') {
        const d = await this.api.data('jidla.json');
        const podleStatu = new Map(d.features.map((f) => [f.properties.id, f.properties]));
        const videne = new Map();
        out = out.filter((p) => {
          const j = podleStatu.get(p.id);
          if (!j) return false;
          if (videne.has(j.n)) {
            videne.get(j.n).taky.push(p.id);
            return false;
          }
          Object.assign(p, { jidlo: j, taky: [] });
          videne.set(j.n, p);
          return true;
        });
      }
      if (tema === 'svatky') {
        // Ke každému státu jeden jeho svátek – jen ty, které se slaví v pár státech (a ne v Česku, to by bylo moc snadné).
        const svatky = new Map();
        for (const s of zamichej(SVATKY)) {
          if (!s.staty?.length || s.staty.length > 3 || s.staty.includes('CZE') || svatky.has(s.staty[0])) continue;
          svatky.set(s.staty[0], s);
        }
        out = out.filter((p) => svatky.has(p.id)).map((p) => Object.assign(p, { svatek: svatky.get(p.id), taky: svatky.get(p.id).staty.slice(1) }));
      }
      if (tema === 'sousede') {
        // Otázka je o státu X (svítí modře), správně je kterýkoli jeho soused – cílem je jeden z nich, ostatní platí taky.
        const podleId = new Map(out.map((p) => [p.id, p]));
        const vysledek = [];
        for (const p of out) {
          const sousede = (info[p.id].sousede || []).filter((x) => podleId.has(x));
          if (!sousede.length) continue;
          const cil = podleId.get(sousede[Math.floor(Math.random() * sousede.length)]);
          vysledek.push({
            ...cil, atlas: p.atlas, rozloha: p.rozloha, zadani: { id: p.id, name: p.name, iso2: p.iso2 }, sousedeZadani: sousede,
            taky: sousede.filter((x) => x !== cil.id), nesmi: [p.id],
          });
        }
        out = vysledek;
      }
      if (tema === 'jazyky') {
        const podleId = new Map(out.map((p) => [p.id, p]));
        out = JAZYKY.filter(([id]) => podleId.has(id)).map(([id, jazyk, taky = []]) => ({ ...podleId.get(id), jazyk, taky }));
      }
      if (tema === 'satelit') {
        const podleId = new Map(out.map((p) => [p.id, p]));
        out = SATELIT_MISTA.filter((m) => podleId.has(m.stat)).map((m) => ({ ...podleId.get(m.stat), misto: m }));
      }
    } else if (tema === 'mesta') {
      const d = await this.api.data('mesta.json');
      out = d.features.filter((f) => f.properties.typ === 'hl' && info[f.properties.id]?.stat).map((f) => {
        const s = info[f.properties.id];
        return { id: f.properties.mid, klic: `${f.properties.id}:${f.properties.name}`, name: f.properties.name, stat: s.name, bod: f.geometry.coordinates, atlas: s.atlas, a3: f.properties.id, wiki: f.properties.wiki };
      });
    } else if (tema === 'reky') {
      const d = await this.api.data('reky_rejstrik.json');
      const videne = new Set();
      out = d.filter((r) => r.sr <= 4 && r.rids?.length && !videne.has(r.name) && videne.add(r.name)).map((r) => ({
        id: r.name, klic: r.name, name: r.name, ids: r.rids, bbox: r.bbox, bod: r.bod, atlas: r.atlas, vaha: r.delka, wiki: r.wiki,
      }));
    } else if (tema === 'pohori') {
      const d = await this.api.data('pohori.json');
      // Stejně se jmenuje i víc pohoří (Sierra Nevada je v USA i ve Španělsku, Kordillery v Peru i v Kolumbii).
      // Otázka je na jméno jedna, správně je kterékoli z nich a po odpovědi svítí všechna.
      const podleJmena = new Map();
      for (const { properties: p, geometry } of d.features.filter((f) => f.properties.name && f.properties.sr <= 4).sort((x, y) => x.properties.sr - y.properties.sr)) {
        const bbox = bboxGeometrie(geometry);
        const misto = { id: p.pid, bbox, bod: [(bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2], atlas: p.atlas || [], wiki: p.wiki };
        podleJmena.set(p.name, [...(podleJmena.get(p.name) || []), misto]);
      }
      out = [...podleJmena].map(([name, mista]) => ({
        ...mista[0], klic: name, name, mista, ids: mista.map((m) => m.id), taky: mista.map((m) => m.id), atlas: [...new Set(mista.flatMap((m) => m.atlas))],
      }));
    } else if (tema === 'more') {
      const d = await this.api.data('priroda_popisky.json');
      const videne = new Set();
      out = d.features.filter((f) => (f.properties.vrstva === 'ocean' || (f.properties.vrstva === 'more' && f.properties.sr <= 3))
        && !videne.has(f.properties.name) && videne.add(f.properties.name)).map((f) => ({
        id: f.properties.name, klic: f.properties.name, name: f.properties.name, bod: f.geometry.coordinates,
        atlas: f.properties.vrstva === 'ocean' ? Object.keys(this.api.oblasti) : f.properties.atlas, ocean: f.properties.vrstva === 'ocean',
      }));
    } else if (tema === 'krajiny') {
      const [d, b] = await Promise.all([this.api.data('biomy.json'), this.api.data('biomy_body.json')]);
      out = d.features.map((f) => ({
        id: f.properties.bid, klic: f.properties.nazev, name: f.properties.nazev, popis: f.properties.popis,
        bod: b.features.find((x) => x.properties.bid === f.properties.bid)?.geometry.coordinates,
      }));
    } else if (tema === 'foto') {
      // Památky UNESCO s fotkou a českým článkem + zvířata (jen pro celý svět – žijí na více světadílech).
      const [u, z] = await Promise.all([this.api.data('unesco.json'), this.api.data('zvirata.json')]);
      out = u.features.filter((f) => f.properties.foto && f.properties.cesky && f.properties.wiki).map((f) => {
        const pp = f.properties;
        return {
          id: pp.id, klic: `u:${pp.id}`, name: pp.name, body: [f.geometry.coordinates], dosah: 500, druh: 'unesco',
          foto: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(pp.foto)}?width=640`,
          atlas: info[pp.stat]?.atlas || [], stat: info[pp.stat]?.name,
        };
      });
      const zvirata = new Map();
      for (const f of z.features) {
        const pp = f.properties;
        if (!zvirata.has(pp.zid)) zvirata.set(pp.zid, { id: `z${pp.zid}`, klic: `z:${pp.name}`, name: pp.name, body: [], dosah: 1300, druh: 'zvire', wiki: pp.wiki, zije: pp.zije, atlas: ['07_Cely_svet'] });
        zvirata.get(pp.zid).body.push(f.geometry.coordinates);
      }
      out.push(...zvirata.values());
    } else if (tema === 'zvirata') {
      // Kde žije zvíře: fotka z Wikipedie, klepne se kamkoli, kde žije (zvířata mají víc míst).
      const z = await this.api.data('zvirata.json');
      const zvirata = new Map();
      for (const f of z.features) {
        const pp = f.properties;
        if (!zvirata.has(pp.zid)) zvirata.set(pp.zid, { id: `z${pp.zid}`, klic: `z:${pp.name}`, name: pp.name, body: [], dosah: 1300, druh: 'zvire', wiki: pp.wiki, zije: pp.zije, ikona: pp.ikona, atlas: ['07_Cely_svet'] });
        zvirata.get(pp.zid).body.push(f.geometry.coordinates);
      }
      out = [...zvirata.values()];
    } else if (tema === 'obrysy') {
      const [r, g, p] = await Promise.all([this.api.data('reky.json'), this.api.data('staty_hruby.json'), this.api.data('pohori.json')]);
      const reky = new Map();
      for (const f of r.features) {
        const n = f.properties.name;
        if (!OBRYSY_REKY.includes(n)) continue;
        const cary = f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : [f.geometry.coordinates];
        if (!reky.has(n)) reky.set(n, []);
        reky.get(n).push(...cary);
      }
      for (const [n, cary] of reky) out.push({ id: `r-${n}`, klic: `o:r:${n}`, name: n, druhObrysu: 'řeka', tvar: { type: 'MultiLineString', coordinates: cary } });
      const staty = new Map(g.features.map((f) => [f.properties.id, f.geometry]));
      const castStatu = (id, bod) => {
        const geo = staty.get(id);
        if (!geo) return null;
        const casti = geo.type === 'Polygon' ? [geo.coordinates] : geo.coordinates;
        return casti.find((poly) => vPolygonu([poly], bod)) || (casti.length === 1 ? casti[0] : null);
      };
      for (const [n, id, bod, navic = []] of OBRYSY_OSTROVY) {
        const cast = castStatu(id, bod);
        const dalsi = navic.map(([id2, bod2]) => castStatu(id2, bod2)).filter(Boolean);
        if (cast) out.push({ id: `o-${n}`, klic: `o:o:${n}`, name: n, druhObrysu: 'ostrov', tvar: dalsi.length ? { type: 'MultiPolygon', coordinates: [cast, ...dalsi] } : { type: 'Polygon', coordinates: cast } });
      }
      for (const f of p.features) {
        const n = f.properties.name;
        if (OBRYSY_POHORI.includes(n) && !out.some((x) => x.name === n)) out.push({ id: `p-${n}`, klic: `o:p:${n}`, name: n, druhObrysu: 'pohoří', tvar: f.geometry });
      }
      const nejvetsi = (geo) => (geo.type === 'Polygon' ? geo.coordinates : geo.coordinates.reduce((a, b) => (b[0].length > a[0].length ? b : a)));
      for (const [n, ids] of OBRYSY_POLOOSTROVY) {
        const casti = ids.map((id) => staty.get(id)).filter(Boolean).map(nejvetsi);
        if (casti.length === ids.length) out.push({ id: `po-${n}`, klic: `o:po:${n}`, name: n, druhObrysu: 'poloostrov', tvar: { type: 'MultiPolygon', coordinates: casti } });
      }
    } else if (tema === 'zvuky') {
      const [z, zv] = await Promise.all([this.api.data('zvuky.json'), this.api.data('zvirata.json')]);
      const ikony = new Map(zv.features.map((f) => [f.properties.wiki, f.properties.ikona]));
      const jmena = new Map(zv.features.map((f) => [f.properties.wiki, f.properties.name]));
      // I zvířata, která nejsou na mapě (G045): jméno a ikona jsou přímo v datech zvuků.
      out = Object.entries(z).filter(([w, v]) => jmena.has(w) || v.n).map(([w, v]) => ({ id: w, klic: `zv:${w}`, name: jmena.get(w) || v.n, ikona: ikony.get(w) || v.i, mp3: v.mp3, puvodni: v.puvodni }));
    } else if (tema === 'cz_mestaFoto') {
      // Města Česka (krajská a nad 20 000 obyvatel) – fotka z článku na Wikipedii.
      const d = await this.api.data('cesko_mesta.json');
      out = d.features.filter((f) => f.properties.wiki).map((f) => ({ id: `cmf${f.properties.cid}`, klic: `cmf:${f.properties.name}`, name: f.properties.name, wiki: f.properties.wiki, bod: f.geometry.coordinates }));
    } else if (tema === 'stavbyFoto') {
      const { SADY2 } = await import('./sady2.js?v=9bdad19e');
      out = (SADY2.slavneStavby?.body || []).filter((b) => b[4]).map((b, i) => ({ id: `sf${i}`, klic: `sf:${b[0]}`, name: b[0], wiki: b[4], bod: b[1], kde: b[5] }));
    } else if (tema === 'mestaFoto') {
      out = stat.filter(([, s]) => (s.obyvatel || 0) >= 3e6 && s.mesta?.[0] && s.mesta[0] !== s.name).map(([id, s]) => ({ id, klic: `mf:${id}`, name: s.mesta[0], stat: s.name, iso2: s.iso2 }));
    } else if (tema === 'souhvezdi') {
      const d = await this.api.data('obloha.json');
      out = d.souhvezdi.filter((x) => ZNAMA_SOUHVEZDI.includes(x.id) && x.cary?.length).map((x) => ({
        id: x.id, klic: `s:${x.id}`, name: x.n.replace(/\u2005/g, ' '), cary: x.cary,
      }));
    } else if (tema === 'cz_hrady') {
      // Nejznámější hrady a zámky (podle počtu článků na Wikipedii), každý s fotkou – nejmenším 40 nejznámějších,
      // běžně 80, od 11 let 150 (D043, H059).
      const d = await this.api.data('hrady.json');
      const vekHrace = this.api.vek?.();
      out = d.features.slice(0, vekHrace === '5-7' ? 40 : vekHrace === '11+' ? 150 : 80).map((f) => {
        const pp = f.properties;
        return {
          id: pp.hid, klic: `h:${pp.q}`, name: pp.n[0].toUpperCase() + pp.n.slice(1), bod: f.geometry.coordinates, kraj: pp.krajNazev, typ: pp.typ,
          foto: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(pp.foto)}?width=640`,
        };
      });
    } else if (tema === 'dinosauri') {
      const d = await this.api.data('dinosauri.json');
      out = d.features.filter((f) => !f.properties.jine).map((f) => {
        const pp = f.properties;
        return {
          id: pp.did, klic: `d:${pp.n}`, name: pp.n, otazka: `Kde se našel ${pp.n.toLowerCase()}?`, body: [f.geometry.coordinates], dosah: 1500,
          ikona: pp.ikona, misto: pp.misto, stat: pp.stat, ma: pp.ma, era: pp.era,
        };
      });
    } else if (tema === 'souradnice') {
      // Průsečíky zeměpisné sítě (po 15°) blízko nějakého hlavního města.
      const d = await this.api.data('mesta.json');
      const mesta = d.features.filter((f) => f.properties.typ === 'hl' && info[f.properties.id]?.stat);
      for (let lat = -60; lat <= 75; lat += 15) {
        for (let lon = -165; lon <= 180; lon += 15) {
          const b = [lon, lat];
          let nej = null;
          let km = Infinity;
          for (const f of mesta) {
            const v = vzdalenost(b, f.geometry.coordinates);
            if (v < km) { km = v; nej = f; }
          }
          if (km > 900) continue;
          const text = `${souradniceText(lat, 'sirka')} a ${souradniceText(lon, 'delka')}`;
          out.push({
            id: `${lat},${lon}`, klic: `s:${lat},${lon}`, name: text, otazka: `Najdi místo: ${text}`, body: [b], dosah: 500,
            mesto: nej.properties.name, stat: info[nej.properties.id].name, km: Math.round(km),
          });
        }
      }
    } else if (tema === 'dejiny') {
      // Známé státy a říše z map minulosti (tools/build_dejiny_staty.py) – žlutě přes dnešní státy.
      const d = await this.api.data('dejiny_kviz.json');
      out = d.features.map((f) => {
        const pp = f.properties;
        return { id: `${pp.rok}:${pp.id}`, klic: `${pp.rok}:${pp.n}`, name: pp.n, rok: pp.rok, parta: pp.rok, tvar: f.geometry, dnes: pp.dnes, body: [] };
      });
    } else if (tema === 'planety') {
      out = Object.entries(this.api.planety || {}).map(([id, p]) => ({ id, klic: id, name: p.nazev, obrazek: p.obrazek, uvod: p.uvod, ikona: p.ikona }));
    } else if (tema === 'rekordy' || tema === 'cz_rekordy') {
      // Řeka, stát, jezero nebo poušť se hledá podle skutečného tvaru (kliknout jde kamkoli na ně), hora nebo vodopád bodem.
      const [d, tv] = await Promise.all([this.api.data('rekordy.json'), this.api.data('rekordy_tvary.json').catch(() => null)]);
      const tvary = new Map((tv?.features || []).map((f) => [f.properties.id, f]));
      out = d.features.filter((f) => f.properties.skupina === (tema === 'rekordy' ? 'svet' : 'cesko')).map((f) => {
        const pp = f.properties;
        const tvar = tvary.get(pp.id);
        return {
          id: pp.id, klic: pp.id, name: pp.misto, otazka: pp.otazka, body: [f.geometry.coordinates], dosah: tvar ? tvar.properties.tol : pp.polomer,
          tvar: tvar?.geometry, hodnota: pp.hodnota, nazev: pp.nazev, ikona: pp.ikona, wiki: pp.wiki,
        };
      });
    } else {
      const cz = await this.api.cesko();
      const body = new Map(cz.popisky.features.map((f) => [`${f.properties.vrstva}:${f.properties.pid ?? f.properties.id}`, f.geometry.coordinates]));
      if (tema === 'cz_kraje') {
        out = cz.kraje.features.map((f) => ({ id: f.properties.id, klic: f.properties.id, name: f.properties.name, bbox: bboxGeometrie(f.geometry), bod: body.get(`kraj:${f.properties.id}`), mesto: f.properties.mesto }));
      } else if (tema === 'cz_mesta') {
        const kraje = new Map(cz.kraje.features.map((f) => [f.properties.id, f.properties.name]));
        out = cz.mesta.features.filter((f) => f.properties.typ !== 'mesto').map((f) => ({
          id: f.properties.cid, klic: f.properties.name, name: f.properties.name, bod: f.geometry.coordinates, kraj: kraje.get(f.properties.kraj), praha: f.properties.typ === 'hl',
        }));
      } else if (tema === 'cz_reky') {
        const pocet = {};
        for (const f of cz.reky.features) pocet[f.properties.name] = (pocet[f.properties.name] || 0) + 1;
        out = cz.reky.features.filter((f) => f.properties.r <= 2 && pocet[f.properties.name] === 1).map((f) => ({
          id: f.properties.rid, klic: f.properties.name, name: f.properties.name, bbox: bboxGeometrie(f.geometry), delka: f.properties.delka, usti: f.properties.usti,
        }));
      } else if (tema === 'cz_pohori') {
        out = cz.pohori.features.filter((f) => f.properties.druh === 'hlavni' && f.properties.r <= 2).map((f) => ({
          id: f.properties.pid, klic: f.properties.name, name: f.properties.name, bbox: bboxGeometrie(f.geometry), bod: body.get(`pohori:${f.properties.pid}`), vrchol: f.properties.vrchol,
        }));
      }
    }
    this.cache[klicCache] = out;
    return out;
  }

  async vyberPolozky() {
    const { tema, oblast, uroven, vyber } = this.nastaveni;
    let vse = await this.polozkyTematu(tema);
    if (vyber === 'chyby') {
      const chyby = this.chybyDb[tema] || {};
      return vse.filter((p) => chyby[p.klic]);
    }
    if (TEMATA[tema].skupina === 'svet' && !TEMATA[tema].bezOblasti && oblast !== '07_Cely_svet') vse = vse.filter((p) => p.atlas?.includes(oblast));
    if (TEMATA[tema].urovne && uroven === 'lehci') vse = vse.filter((p) => (p.rozloha ?? Infinity) >= MALY_STAT);
    // Ze stejnojmenných pohoří ukázat to, které leží ve zvolené oblasti.
    return vse.map((p) => (p.mista?.length > 1 ? { ...p, ...p.mista.find((m) => m.atlas.includes(oblast)) } : p));
  }

  klicRekordu(nekonecny = this.nekonecny()) {
    const { tema, oblast, uroven, vyber } = this.nastaveni;
    const t = TEMATA[tema];
    return [tema, this.rezim, t.skupina === 'svet' ? (t.bezOblasti ? 'svet' : oblast) : 'cesko', t.urovne ? uroven : '', vyber === 'chyby' ? 'chyby' : '',
      ...(nekonecny ? ['nekonecno'] : [])].join('|');
  }

  // ------------------------------------------------------------ hra
  async start() {
    // Dvojí klepnutí na „Začít“ / „Hrát znovu“ nesmí spustit kvíz dvakrát (výběr otázek čeká na data).
    if (this.startuje) return;
    this.startuje = true;
    try {
      await this.spust();
    } finally {
      this.startuje = false;
    }
  }

  async spust() {
    this.pool = await this.polozkyTematu(this.nastaveni.tema);
    this.aktivniVyzva = null;
    const pokr = this.pokracovani;
    this.pokracovani = null;
    const podleKlice = pokr ? new Map(this.pool.map((p) => [p.klic, p])) : null;
    if (pokr) {
      // Rozehraný kvíz (D096): stejné otázky ve stejném pořadí.
      this.otazky = pokr.k.map((k) => podleKlice.get(k)).filter(Boolean);
      this.vsechny = await this.vyberPolozky();
      if (this.vsechny.length < 4) this.vsechny = this.pool;
    } else if (this.vyzva) {
      // Výzva od kamaráda: přesně stejné otázky ve stejném pořadí.
      const podleKlice = new Map(this.pool.map((p) => [p.klic, p]));
      this.otazky = this.vyzva.k.map((k) => podleKlice.get(k)).filter(Boolean);
      this.vsechny = this.pool;
      this.aktivniVyzva = this.vyzva;
      this.vyzva = null;
    } else {
      this.vsechny = await this.vyberPolozky();
      if (!this.vsechny.length) return;
      // V kole „Procvič chyby“ přijdou nejdřív ty, které se pletou nejvíc.
      const chyby = this.chybyDb[this.nastaveni.tema] || {};
      this.otazky = (this.nastaveni.vyber === 'chyby'
        ? zamichej(this.vsechny).sort((a, b) => (chyby[b.klic] || 0) - (chyby[a.klic] || 0))
        : this.napredNove(zamichej(this.vsechny))).slice(0, this.pocetOtazek() * this.pocetHracu());
      if (this.nastaveni.vyber !== 'chyby') this.otazky = this.promichejSvetadily(this.otazky);
      // U „∞ do první chyby“ se zapamatují až otázky, které opravdu přišly (na konci kvízu).
      if (!this.nekonecny()) this.zapamatujPolozene();
    }
    if (!this.otazky.length) return;
    clearInterval(this.casovacRychle);
    this.casovka = this.nastaveni.casovka === 'ano' && this.rezim === 'najdi' && RYCHLE.has(this.nastaveni.tema) && !this.aktivniVyzva && !pokr
      && this.pocetHracu() === 1 && this.nastaveni.vyber !== 'chyby';
    if (this.casovka) {
      this.otazky = zamichej(this.vsechny);
      this.konecCasu = performance.now() + MINUTA;
      this.casovacRychle = setInterval(() => this.tikni(), 250);
    }
    const pocet = this.aktivniVyzva || pokr ? 1 : this.pocetHracu();
    // Nevyplněné jméno = „Hráč 1“, „Hráč 2“… (pole jmen může být kratší než počet hráčů).
    this.hraci = pocet > 1 ? Array.from({ length: pocet }, (_, i) => ({ jmeno: (this.nastaveni.jmena[i] || '').trim() || `Hráč ${i + 1}`, body: 0, mladsi: !!this.nastaveni.mladsi?.[i] })) : null;
    if (this.hraci) this.otazky = this.otazky.slice(0, Math.floor(this.otazky.length / pocet) * pocet);
    this.poradi = 0;
    this.body = 0;
    this.serie = 0;
    this.chyby = [];
    this.nekonecnyBezi = this.nekonecny() && !this.casovka && !this.aktivniVyzva && !pokr;
    if (pokr) {
      this.poradi = Math.min(pokr.p, this.otazky.length - 1);
      this.body = pokr.b || 0;
      this.serie = pokr.s || 0;
      this.chyby = (pokr.ch || []).map((k) => podleKlice.get(k)).filter(Boolean);
    }
    this.polovickaPouzita = false;
    this.zacatekKvizu = Date.now();
    this.hraje = true;
    this.trasa = [];
    this.nakresliTrasu();
    if (this.rezim !== 'poznej') this.ukazOblast();
    this.otazka();
  }

  // ------------------------------------------------------------ odpočet na otázku (Poznej, 15 s)
  spustOdpocet() {
    clearInterval(this.casovacOtazky);
    if (this.nastaveni.odpocet !== 'ano' || this.rezim !== 'poznej' || !this.volby || this.casovka) return;
    const pruh = h('div', { class: 'kviz-odpocet', role: 'progressbar', 'aria-label': 'Zbývající čas' }, h('span', {}));
    this.volby.before(pruh);
    this.konecOtazky = performance.now() + 15_000;
    this.casovacOtazky = setInterval(() => {
      if (document.hidden) return;
      const zbyva = Math.max(0, this.konecOtazky - performance.now());
      pruh.firstChild.style.width = `${(zbyva / 15_000) * 100}%`;
      if (zbyva > 0 && !this.vyreseno) return;
      clearInterval(this.casovacOtazky);
      if (!this.vyreseno && this.hraje) this.ukazCil('⏱ Čas vypršel. ');
    }, 100);
  }

  // ------------------------------------------------------------ rychlé prsty (minuta)
  tikni() {
    if (document.hidden) return;
    const zbyva = Math.max(0, Math.ceil((this.konecCasu - performance.now()) / 1000));
    if (this.casEl) this.casEl.textContent = `⏱ ${zbyva} s`;
    if (zbyva > 0 || !this.hraje) return;
    clearInterval(this.casovacRychle);
    this.vysledek();
  }

  vysledekCasovky() {
    clearInterval(this.casovacRychle);
    const klic = `rychle|${this.nastaveni.tema}|${this.nastaveni.oblast}|${this.nastaveni.uroven}`;
    const stary = this.rekordy[klic]?.body || 0;
    const novy = this.body > stary;
    if (novy) {
      this.rekordy[klic] = { body: this.body, z: 0 };
      uloz('globus-kviz-rekordy', this.rekordy);
    }
    const text = this.body >= 15 ? 'To jsou rychlé prsty! ⚡' : this.body >= 8 ? 'Výborně!' : 'Příště to bude rychlejší!';
    if (novy && stary) oslava();
    this.api.onRychle?.(this.body);
    mluv(`Za minutu jsi našel ${this.body}. ${text}`);
    this.obrazovka(
      h('p', { class: 'nadtitul' }, `⏱ Rychlé prsty · ${this.tema.nazev}`),
      h('h2', {}, `Za minutu: ${this.body}`),
      h('p', {}, text, novy && stary ? ` Nový rekord (předtím ${stary})! 🎉` : stary ? ` Tvůj rekord je ${stary}.` : ''),
      this.chyby.length ? h('div', { class: 'kviz-chyby' }, h('p', {}, 'Přeskočené (klikni a ukážu ti je):'),
        h('div', { class: 'stitky' }, ...this.chyby.map((p) => h('button', { type: 'button', class: 'stitek', onclick: () => this.ukazPolozku(p) }, p.name)))) : null,
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start() }, '↺ Hrát znovu'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.ukazNastaveni() }, 'Změnit nastavení')));
  }

  // 🎤 Odpověď hlasem v režimu „Poznej“ (jen kde prohlížeč umí rozpoznávat řeč).
  tlacitkoHlasem(moznosti) {
    const Rozpoznani = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Rozpoznani || !this.tlacitka) return;
    const en = this.nastaveni.tema === 'anglicky';
    const tl = h('button', { type: 'button', class: 'tlacitko-sekundarni kviz-hlasem', 'aria-label': 'Odpovědět hlasem' }, '🎤 Řeknu to');
    tl.addEventListener('click', () => {
      if (this.vyreseno) return;
      const r = new Rozpoznani();
      r.lang = en ? 'en-GB' : 'cs-CZ';
      r.maxAlternatives = 5;
      tl.classList.add('posloucha');
      tl.textContent = '🎤 Poslouchám…';
      r.onresult = (e) => {
        const prepisy = Array.from(e.results[e.results.length - 1] || [], (x) => bezDiakritiky(x.transcript));
        const shoda = this.najdiHlasem(prepisy, moznosti, en);
        if (shoda) {
          const b = [...this.volby.querySelectorAll('.kviz-moznost')].find((x) => x.dataset.klic === shoda.klic);
          if (b) this.odpoved(shoda, b);
        } else this.zprava.textContent = `🎤 Slyšel jsem „${prepisy[0] || '…'}“ – to mezi možnostmi není. Zkus to znovu, nebo klepni.`;
      };
      r.onend = () => {
        tl.classList.remove('posloucha');
        tl.textContent = '🎤 Řeknu to';
      };
      r.onerror = r.onend;
      try { r.start(); } catch { r.onend(); }
    });
    this.tlacitka.append(tl);
  }

  // Která možnost zazněla? Celé jméno v přepisu, nebo skoro stejné slovo (překlep rozpoznávání).
  najdiHlasem(prepisy, moznosti, en = false) {
    const jmeno = (m) => bezDiakritiky(en ? m.en : m.name);
    for (const t of prepisy) {
      const presne = moznosti.find((m) => jmeno(m) && (` ${t} `).includes(` ${jmeno(m)} `));
      if (presne) return presne;
    }
    let nej = null;
    for (const t of prepisy) {
      for (const m of moznosti) {
        const j = jmeno(m);
        const d = Math.min(podobnost(t, j), ...t.split(' ').map((slovo) => podobnost(slovo, j)));
        if (d <= Math.max(1, Math.floor(j.length / 4)) && (!nej || d < nej.d)) nej = { m, d };
      }
    }
    return nej?.m || null;
  }

  // Obrys po odpovědi: tvar se ukáže na glóbu žlutě a glóbus k němu přiletí.
  ukazObrys() {
    const c = this.cil;
    this.map.getSource('kviz-pomoc')?.setData({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: { druh: 'tvar' }, geometry: c.tvar }] });
    const [w, so, e, n] = bboxGeometrie(c.tvar);
    this.api.priletNaRamecek([w, so, e, n], 6, 0.6);
  }

  // ------------------------------------------------------------ více hráčů na jednom zařízení
  pocetHracu() { return Math.min(4, Math.max(1, Number(this.nastaveni.hraci) || 1)); }
  hrac() { return this.hraci ? this.hraci[this.poradi % this.hraci.length] : null; }
  pricti(n) {
    this.body += n;
    const hrac = this.hrac();
    if (hrac) hrac.body += hrac.mladsi ? 2 * n : n;
    this.ukazSerii();
  }

  ukazSerii() {
    if (!this.pocitadlo) return;
    const hrac = this.hrac();
    const serie = !hrac && this.serie >= 3 ? ` · 🔥 ${this.serie}` : '';
    this.pocitadlo.textContent = `★ ${hrac ? hrac.body : this.body}${serie}`;
    if (serie) this.pocitadlo.title = `${this.serie}× správně v řadě`;
  }

  // ------------------------------------------------------------ stopovačka s papouškem
  // Ke každému státu připraví stopy: památky UNESCO, zvířata, která tam žijí, a hlavní město (poloha papouška).
  async pripravStopy(staty) {
    const [u, z, m] = await Promise.all([this.api.data('unesco.json'), this.api.data('zvirata.json'), this.api.data('mesta.json')]);
    const podleId = new Map(staty.map((p) => [p.id, p]));
    for (const p of staty) Object.assign(p, { pamatky: [], zvirata: new Set() });
    for (const f of u.features) {
      const pp = f.properties;
      if (pp.cesky && pp.name.length <= 50) podleId.get(pp.stat)?.pamatky.push(pp.name);
    }
    for (const f of z.features) {
      const [x, y] = f.geometry.coordinates;
      for (const p of staty) {
        const [w, s, e, n] = p.bbox || [];
        if (x >= w && x <= e && y >= s && y <= n && vPolygonu(p.tvar.type === 'Polygon' ? [p.tvar.coordinates] : p.tvar.coordinates, [x, y])) {
          p.zvirata.add(`${f.properties.ikona} ${f.properties.name.toLowerCase()}`);
        }
      }
    }
    for (const f of m.features) {
      if (f.properties.typ === 'hl' && podleId.has(f.properties.id) && !podleId.get(f.properties.id).bodMesta) podleId.get(f.properties.id).bodMesta = f.geometry.coordinates;
    }
  }

  // Stopy od nejtěžší po nejlehčí: 1. světadíl a jazyk, 2. zajímavost (památka, zvíře, hora, měna), 3. sousedé.
  stopyPro(p) {
    const info = this.api.info();
    const s = info[p.id] || {};
    const jazyk = (s.jazyky || []).map(jazykCesky).find(Boolean);
    const prvni = [['🌍', 'Světadíl', SVETADILY[s.kont] || '—']];
    if (jazyk) prvni.push(['🗣️', 'Jazyk', jazyk]);
    const zajimave = [
      ...p.pamatky.map((x) => ['🏛️', 'Památka', x]),
      ...[...p.zvirata].map((x) => ['🐾', 'Žije tam', x]),
    ];
    if (s.vrchol?.nazev) zajimave.push(['⛰️', 'Nejvyšší hora', `${s.vrchol.nazev}${s.vrchol.vyska ? ` (${cislo.format(s.vrchol.vyska)} m)` : ''}`]);
    if (!zajimave.length && s.meny?.length) zajimave.push(['💰', 'Platí se', s.meny[0]]);
    const sousede = (s.sousede || []).filter((id) => info[id]?.stat).map((id) => info[id].name);
    const treti = sousede.length
      ? ['🤝', 'Sousedí s', sousede.slice(0, 5).join(', ')]
      : ['🏝️', 'Hranice', `Po souši nesousedí s žádným státem. Hlavní město začíná na „${(p.mesto || '?')[0]}“.`];
    return [prvni, zamichej(zajimave).slice(0, 1), [treti]];
  }

  // Ukáže stopy až po úroveň `uroven` (1–3).
  ukazStopy(uroven) {
    const polozky = this.stopy.slice(0, uroven).flat();
    this.stopyEl.replaceChildren(...polozky.map(([ikona, nazev, hodnota], i) => h('li', { class: i >= this.ukazaneStopy ? 'nova' : '' },
      h('span', { class: 'stopa-ikona', 'aria-hidden': 'true' }, ikona), h('span', {}, h('small', {}, nazev), hodnota))));
    this.ukazaneStopy = polozky.length;
  }

  // Kudy papoušek letěl: oblouky mezi nalezenými státy + papoušek na posledním místě.
  nakresliTrasu() {
    const body = this.trasa || [];
    const features = body.map((b) => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: b } }));
    for (let i = 1; i < body.length; i++) features.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: oblouk(body[i - 1], body[i]) } });
    this.map.getSource('stopy-trasa')?.setData({ type: 'FeatureCollection', features });
    if (!body.length) {
      this.papousek?.remove();
      this.papousek = null;
      return;
    }
    if (!this.papousek) {
      const el = h('div', { class: 'papousek-obal', 'aria-hidden': 'true' }, h('div', { class: 'papousek' }, '🦜'));
      this.papousek = new maplibregl.Marker({ element: el, anchor: 'bottom' });
    }
    this.papousek.setLngLat(body[body.length - 1]).addTo(this.map);
  }

  pristalTady() {
    const c = this.cil;
    const [w, s, e, n] = c.bbox || [0, 0, 0, 0];
    this.trasa.push(c.bodMesta || c.bod || [(w + e) / 2, (s + n) / 2]);
    this.nakresliTrasu();
  }

  // Odkaz s výzvou: kamarád dostane stejné otázky a uvidí, kolik bodů máš.
  async sdilejVyzvu(stavEl) {
    const n = this.nastaveni;
    const data = { t: n.tema, r: this.rezim, o: n.oblast, u: n.uroven, k: this.otazky.map((p) => p.klic), b: this.body, z: this.otazky.length, ...(this.trvani ? { s: this.trvani } : {}) };
    const url = `${location.origin}${location.pathname}?vyzva=${doOdkazu(data)}`;
    const text = `Zkus kvíz „${this.tema.nazev}“ na Glóbusu! Mám ${this.body} z ${this.otazky.length}${this.trvani ? ` za ${casKvizu(this.trvani)}` : ''} – překonáš mě?`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Glóbus – výzva', text, url });
        stavEl.textContent = 'Výzva je odeslaná. 👍';
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      stavEl.textContent = 'Odkaz je zkopírovaný – vlož ho kamarádovi do zprávy.';
    } catch (e) {
      if (e?.name === 'AbortError') return;
      stavEl.replaceChildren('Zkopíruj si odkaz: ', h('input', { class: 'kviz-odkaz', value: url, readonly: true, onfocus: (ev) => ev.target.select() }));
    }
  }

  // Otevře kvíz z odkazu s výzvou (?vyzva=…).
  prijmiVyzvu(token) {
    let d;
    try { d = zOdkazu(token); } catch { return false; }
    if (!d || !TEMATA[d.t] || !Array.isArray(d.k) || !d.k.length) return false;
    Object.assign(this.nastaveni, { tema: d.t, rezim: d.r, vyber: 'vse', ...(d.o ? { oblast: d.o } : {}), ...(d.u ? { uroven: d.u } : {}) });
    this.vyzva = d;
    this.otevreny = true;
    this.panel.hidden = false;
    document.body.classList.add('kviz-otevreny');
    this.api.zapni(d.t);
    const t = TEMATA[d.t];
    const oblast = t.skupina === 'cesko' ? 'Česko' : t.bezOblasti ? 'celý svět' : this.api.oblasti[d.o]?.nazev;
    const vlastni = d.vlastni ? String(d.vlastni).slice(0, 60) : null;
    this.obrazovka(
      h('p', { class: 'nadtitul' }, vlastni ? 'Kvíz připravený pro tebe 🎒' : 'Výzva od kamaráda 🤝'),
      h('h2', {}, vlastni || `${t.nazev}${oblast ? ` · ${oblast}` : ''}`),
      h('p', {}, vlastni ? `${t.nazev} – ${otazek(d.k.length)}. Hodně štěstí!` : `Kamarád měl ${d.b} z ${d.z}${d.s > 0 ? ` za ${casKvizu(d.s)}` : ''}. Dostaneš úplně stejné otázky – překonáš ho?`),
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start() }, vlastni ? 'Začít' : 'Přijmout výzvu'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { this.vyzva = null; this.ukazNastaveni(); } }, 'Ne, díky')));
    return true;
  }

  // Další otázka „Najdi“, „Kde to je?“ nebo stopovačka: zpátky na přehled oblasti.
  prehled() {
    const t = this.tema;
    const celySvet = t.skupina !== 'cesko' && (this.nastaveni.vyber === 'chyby' || t.bezOblasti || this.nastaveni.oblast === '07_Cely_svet');
    if (!celySvet) return this.ukazOblast();
    // Celý svět: oddálit na celou Zemi, ale glóbus neotáčet jinam – dítě ví, kde právě je.
    const c = this.map.getCenter();
    const lat = Math.max(-15, Math.min(35, c.lat));
    const zoom = this.api.zoomProSirku?.(this.api.zoomCeleZeme(), lat) ?? this.api.zoomCeleZeme();
    this.map.flyTo({ center: [c.lng, lat], zoom, pitch: 0, bearing: 0, offset: this.api.posun(), duration: 1400 });
  }

  ukazOblast() {
    const t = this.tema;
    const kod = t.skupina === 'cesko' ? '08_Cesko' : (this.nastaveni.vyber === 'chyby' || t.bezOblasti ? '07_Cely_svet' : this.nastaveni.oblast);
    const o = this.api.oblasti[kod];
    this.map.flyTo({
      center: o.center, zoom: this.api.zoomCeleZeme() + (o.zoom - 1.4), pitch: 0, bearing: 0,
      offset: this.api.posun(), duration: 1600,
    });
  }

  otazka() {
    this.uklid();
    clearTimeout(this.casovacSatelit);
    if (this.poradi >= this.otazky.length) return this.vysledek();
    this.cil = this.otazky[this.poradi];
    this.pokusy = 0;
    this.vyreseno = false;
    const tema = this.nastaveni.tema;
    if (this.poradi > 0 && ['najdi', 'kde', 'stopy'].includes(this.rezim)) this.prehled();
    const hrac = this.hrac();
    const hlava = h('div', { class: 'kviz-hlava' },
      this.casovka ? (this.casEl = h('span', { class: 'kviz-cas' }, `⏱ ${Math.max(0, Math.ceil((this.konecCasu - performance.now()) / 1000))} s`))
        : hrac ? h('span', { class: `kviz-hrac hrac-${this.hraci.indexOf(hrac)}` }, `Na řadě: ${hrac.jmeno}`)
          : h('span', {}, this.nekonecnyBezi ? `Otázka ${this.poradi + 1} · ∞ do první chyby` : `Otázka ${this.poradi + 1} z ${this.otazky.length}`),
      this.pocitadlo = h('span', { class: 'kviz-body' }, `★ ${hrac ? hrac.body : this.body}`));
    const prubeh = h('div', { class: 'kviz-prubeh', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': this.otazky.length, 'aria-valuenow': this.poradi },
      h('span', { style: `width:${(this.poradi / this.otazky.length) * 100}%` }));
    this.zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' });
    this.tlacitka = h('div', { class: 'kviz-tlacitka' });
    const vlajka = (iso2, velka) => h('img', { class: `vlajka${velka ? ' vlajka-velka' : ''}`, src: `data/vlajky/${iso2}.png`, alt: velka ? 'Vlajka' : '', onerror: (e) => e.target.remove() });
    // Nápověda v panelu: vlajka, obrys státu nebo hymna.
    const media = () => {
      if (tema === 'vlajky' && this.cil.iso2) return vlajka(this.cil.iso2, true);
      if (tema === 'siluety') return silueta(this.cil.tvar);
      if (tema === 'zvuky') {
        this.audio = h('audio', { class: 'kviz-hymna', controls: true, preload: 'auto', 'data-titulek': '🔊 Poslouchej – které zvíře to je?' },
          h('source', { src: this.cil.mp3, type: 'audio/mpeg' }), h('source', { src: this.cil.puvodni }));
        return h('div', { class: 'kviz-hymna-obal' }, this.audio);
      }
      if (tema === 'mestaFoto' || tema === 'cz_mestaFoto' || tema === 'stavbyFoto') {
        // Když se fotka nenačte (bez internetu, článek bez fotky), otázka by neměla zadání – místo ní hláška a nápověda (G088).
        const c = this.cil;
        const obal = h('div', { class: 'kviz-jidlo' });
        const nejde = () => {
          foto.hidden = true;
          if (obal.querySelector('.foto-nejde') || this.cil !== c) return;
          obal.append(h('p', { class: 'poznamka foto-nejde' }, navigator.onLine ? '📷 Fotku se nepodařilo načíst. Nápověda: ' : '📶 Fotky potřebují internet. Nápověda: ',
            h('strong', {}, tema === 'mestaFoto' ? `hlavní město státu ${c.stat}` : `začíná na ${c.name[0]}`), '.'));
        };
        const foto = h('img', { class: 'kviz-foto', alt: tema === 'mestaFoto' ? 'Fotka hlavního města' : tema === 'stavbyFoto' ? 'Fotka stavby' : 'Fotka města', hidden: true, onerror: nejde });
        obal.append(foto);
        this.api.souhrn(c.wiki || c.name).then((sh) => {
          const src = ostrejsiNahled(sh) || sh?.originalimage?.source;
          if (!src) { nejde(); return; }
          foto.src = src;
          foto.hidden = false;
        }).catch(nejde);
        return obal;
      }
      if (tema === 'souhvezdi') {
        return h('div', { class: 'kviz-obrys' }, obrysSouhvezdi(this.cil.cary), h('p', { class: 'poznamka' }, '✨ Hvězdy spojené čarami – jako v dalekohledu.'));
      }
      if (tema === 'obrysy') {
        return h('div', { class: 'kviz-obrys' }, this.cil.druhObrysu === 'řeka' ? obrysCary(this.cil.tvar) : silueta(this.cil.tvar),
          h('p', { class: 'poznamka' }, `${IKONA_OBRYSU[this.cil.druhObrysu]} Je to ${this.cil.druhObrysu}.`));
      }
      if (tema === 'planety') return h('div', { class: 'kviz-planeta', role: 'img', 'aria-label': 'Povrch vesmírného tělesa', style: `background-image:url(${this.cil.obrazek})` });
      if (tema === 'cz_hrady') return h('div', { class: 'kviz-foto-obal' }, h('img', { class: 'kviz-foto', src: this.cil.foto, alt: 'Fotka hradu nebo zámku', onerror: (e) => { e.target.hidden = true; } }), popisekFotky(souborCommons(this.cil.foto)));
      if (tema === 'jidla') {
        const j = this.cil.jidlo;
        const foto = h('img', { class: 'kviz-foto', alt: j.n, hidden: true, onerror: (e) => { e.target.hidden = true; } });
        this.api.souhrn(j.wiki).then((sh) => {
          if (!sh?.thumbnail?.source) return;
          foto.src = sh.thumbnail.source;
          foto.hidden = false;
        });
        return h('div', { class: 'kviz-jidlo' }, h('p', { class: 'kviz-jidlo-nazev' }, h('span', { 'aria-hidden': 'true' }, j.ikona), ` ${j.n}`), foto);
      }
      if (tema === 'svatky') {
        const s = this.cil.svatek;
        const d = datumSvatku(s, new Date().getFullYear());
        return h('div', { class: 'kviz-jidlo' }, h('p', { class: 'kviz-jidlo-nazev' }, h('span', { 'aria-hidden': 'true' }, s.ikona), ` ${jmenoSv(s)}`),
          d ? h('p', { class: 'poznamka' }, `Slaví se ${s.pribl ? 'asi ' : ''}${d.getDate()}. ${d.getMonth() + 1}.`) : null);
      }
      if (tema === 'sousede') {
        const z = this.cil.zadani;
        const n = this.cil.sousedeZadani.length;
        return h('div', { class: 'kviz-jidlo' }, h('p', { class: 'kviz-jidlo-nazev' }, z.iso2 ? vlajka(z.iso2, false) : null, ` ${z.name}`),
          h('p', { class: 'poznamka' }, `má ${n} ${n === 1 ? 'souseda' : 'sousedů'} – na mapě svítí modře`));
      }
      if (tema === 'jazyky') {
        const p = this.api.pozdrav?.(this.cil.id);
        return h('div', { class: 'kviz-jidlo' }, h('p', { class: 'kviz-jidlo-nazev' }, h('span', { 'aria-hidden': 'true' }, '🗣️'), ` ${this.cil.jazyk}`),
          p ? h('p', { class: 'poznamka' }, 'Pozdrav: „', h('span', { lang: p.jazyk }, p.text), `“${p.prepis ? ` (čti ${p.prepis})` : ''}`) : null);
      }
      if (tema === 'hymny') {
        const hy = this.cil.hymna || {};
        const zdroje = [hy.mp3 ? h('source', { src: hy.mp3, type: 'audio/mpeg' }) : null, hy.ogg ? h('source', { src: hy.ogg, type: 'audio/ogg' }) : null].filter(Boolean);
        const audio = h('audio', { class: 'kviz-hymna', controls: true, preload: 'auto', 'data-titulek': '🎵 Hraje hymna – poznáš které země?' }, ...zdroje);
        this.audio = audio;
        const obal = h('div', { class: 'kviz-hymna-obal' }, audio);
        // Krátká ukázka: po 20 s se zastaví a nabídne „Pustit celou“ (nebo znovu od začátku).
        let cela = false;
        audio.addEventListener('timeupdate', () => {
          if (cela || audio.currentTime < UKAZKA_HYMNY_S) return;
          audio.pause();
          if (obal.querySelector('.hymna-cela')) return;
          obal.append(h('div', { class: 'info-tlacitka hymna-cela' },
            h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { cela = true; obal.querySelector('.hymna-cela')?.remove(); audio.play().catch(() => {}); } }, '▶ Pustit hymnu celou'),
            h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { obal.querySelector('.hymna-cela')?.remove(); audio.currentTime = 0; audio.play().catch(() => {}); } }, '↺ Znovu od začátku')));
        });
        // Hymny jsou na Wikimedia Commons – bez internetu se nenačtou, tak to aspoň řekne.
        zdroje.at(-1)?.addEventListener('error', () => {
          if (!obal.querySelector('.zvuk-chyba')) obal.append(h('p', { class: 'poznamka zvuk-chyba' }, navigator.onLine ? '🔇 Hymnu se nepodařilo přehrát – zkus další otázku.' : '📴 Hymny potřebují internet – teď se nenačtou.'));
        });
        return obal;
      }
      return null;
    };

    if (this.rezim === 'stopy') {
      this.stopy = this.stopyPro(this.cil);
      this.ukazaneStopy = 0;
      this.stopyEl = h('ul', { class: 'stopy-seznam' });
      this.ukazStopy(1);
      const nadpis = this.poradi === 0 ? 'Papoušek Kuba uletěl ze zoo! Kde přistál?' : 'Kuba zase odletěl. Kde přistál teď?';
      this.tlacitka.append(h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.ukazCil() }, 'Nevím – ukaž mi to'));
      this.zprava.textContent = `${RADA_NAJDI.stopy} Hned napoprvé dostaneš 3 body, po další stopě 2, pak 1.`;
      this.obrazovka(hlava, prubeh,
        h('div', { class: 'kviz-ukol' }, h('span', { class: 'kviz-ikona', 'aria-hidden': 'true' }, '🦜'),
          h('div', {}, h('p', { class: 'nadtitul' }, 'Stopovačka'), h('h2', {}, nadpis, tlacitkoHlas(h, `${nadpis} ${this.stopy[0].map((x) => `${x[1]}: ${x[2]}`).join('. ')}`)))),
        this.stopyEl, this.zprava, this.tlacitka);
      if (this.cist()) mluv(`${nadpis} ${this.stopy[0].map((x) => `${x[1]}: ${x[2]}`).join('. ')}`);
    } else if (this.rezim === 'kde') {
      const c = this.cil;
      const rekord = tema === 'rekordy' || tema === 'cz_rekordy';
      const nadpis = rekord || tema === 'souradnice' || tema === 'dinosauri' ? c.otazka : c.druh === 'zvire' ? `Kde žije ${c.name.toLowerCase()}?` : 'Kde je tohle místo?';
      let foto = null;
      if (tema === 'foto' || tema === 'zvirata') {
        const img = h('img', { class: 'kviz-foto', src: c.foto || '', alt: tema === 'zvirata' ? `Fotka: ${c.name}` : 'Fotka – kde to je?', onerror: (e) => { e.target.hidden = true; } });
        // Autor a licence fotky (G087) pod fotkou – jméno souboru se nikde neukazuje, jen odkaz na jeho stránku.
        const zdroj = h('div', { class: 'kviz-foto-zdroj' });
        const podepis = (url) => { const p = popisekFotky(souborCommons(url)); if (p) zdroj.replaceChildren(p); };
        if (c.foto) podepis(c.foto);
        if (!c.foto && c.wiki) {
          this.api.souhrn(c.wiki).then((sh) => { if (sh?.thumbnail?.source) { img.src = ostrejsiNahled(sh); podepis(sh.thumbnail.source); } });
        }
        foto = h('div', { class: 'kviz-foto-obal' }, img, zdroj);
      }
      const napoveda = h('p', { class: 'kviz-napoveda' });
      if (tema === 'foto' && c.druh === 'unesco') {
        this.tlacitka.append(h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: (e) => { napoveda.textContent = `💡 ${c.name}`; e.currentTarget.remove(); } }, '💡 Nápověda'));
      }
      this.tlacitka.append(h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.ukazCil() }, 'Nevím – ukaž mi to'));
      this.zprava.textContent = tema === 'souradnice'
        ? 'Rovnoběžky (s. š. a j. š.) vedou vodorovně, poledníky (v. d. a z. d.) od pólu k pólu. Klikni na místo, kde se ty dvě čáry kříží.'
        : 'Klikni na mapu tam, kde si myslíš, že to je. Můžeš přibližovat a otáčet.';
      const otazkaEl = h('h2', {}, nadpis, tlacitkoHlas(h, nadpis));
      this.obrazovka(hlava, prubeh, foto,
        h('div', { class: 'kviz-ukol' },
          rekord || tema === 'souradnice' || tema === 'dinosauri' ? h('span', { class: 'kviz-ikona', 'aria-hidden': 'true' }, c.ikona || '🧭') : null,
          h('div', {}, h('p', { class: 'nadtitul' }, 'Kde to je?'), otazkaEl, napoveda)),
        this.zprava, this.tlacitka);
      // Titulky (C015): čtená slova se zvýrazňují.
      if (this.cist() && !ctiPrvek(otazkaEl)) mluv(nadpis);
    } else if (this.rezim === 'najdi') {
      const skryty = SKRYTY_CIL.has(tema);
      const en = tema === 'anglicky';
      const nazev = skryty ? null : en ? this.cil.en : this.cil.name;
      const cteni = skryty ? `${OTAZKA_POZNEJ[tema]}${tema === 'jidla' ? ` ${this.cil.jidlo.n}.` : tema === 'svatky' ? ` ${jmenoSv(this.cil.svatek)}.` : ''} Klikni na ten stát.` : `Najdi na mapě: ${this.cil.name}`;
      if (this.casovka) {
        this.tlacitka.append(h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { this.chyby.push(this.cil); this.dalsi(); } }, 'Přeskočit ⏭'));
      } else {
        this.tlacitka.append(h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.ukazCil() }, 'Nevím – ukaž mi to'),
          // Odpověď ze seznamu (C021): se čtečkou obrazovky (VoiceOver), nebo když se nedaří trefit malý stát.
          h('button', { type: 'button', class: 'tlacitko-sekundarni kviz-seznam-tl', onclick: (e) => this.seznamMoznosti(e.currentTarget) }, '☰ Vybrat ze seznamu'));
      }
      this.zprava.textContent = this.casovka ? '⏱ Najdi jich co nejvíc za minutu!' : RADA_NAJDI[tema];
      const napoveda = skryty ? media() : tema === 'staty' && this.cil.iso2 ? vlajka(this.cil.iso2, false) : null;
      this.obrazovka(hlava, prubeh,
        h('div', { class: `kviz-ukol${skryty && tema !== 'vlajky' ? ' kviz-ukol-sloupec' : ''}` },
          napoveda,
          h('div', {},
            h('p', { class: 'nadtitul' }, skryty ? OTAZKA_POZNEJ[tema] : en ? 'Najdi na mapě – anglicky' : 'Najdi na mapě'),
            nazev ? h('h2', { lang: en ? 'en' : null }, nazev, en ? null : this.anglickyNazev(this.cil), en ? tlacitkoAnglicky(this.cil.en) : tlacitkoHlas(h, cteni))
              : h('h2', {}, this.textOtazky(true) || 'Klikni na ten stát', tlacitkoHlas(h, this.textOtazky(true) || cteni)),
            tema === 'mesta' ? h('p', { class: 'kviz-napoveda' }, `hlavní město státu ${this.cil.stat}`) : null)),
        this.zprava, this.tlacitka);
      if (this.cist() && tema !== 'hymny') {
        if (en) mluvJazykem(this.cil.en, 'en-GB');
        else mluv(this.textOtazky(true) || cteni);
      }
      this.ukazZadani();
    } else {
      this.zvyrazniCil();
      // Předškolák vybírá ze dvou možností, mladší děti ze tří, ostatní ze čtyř.
      const predskolak = document.body.classList.contains('predskolak');
      const moznosti = zamichej([this.cil, ...this.rusiveMoznosti(predskolak ? 1 : this.api.vek?.() === '5-7' ? 2 : 3)]);
      // 🔊 u každé možnosti – kdo ještě nečte, si ji nechá přečíst (anglické názvy anglickým hlasem).
      this.volby = h('div', { class: 'kviz-moznosti' }, ...moznosti.map((s) => sHlasem(h('button', {
        type: 'button', class: 'kviz-moznost', 'data-klic': s.klic, lang: tema === 'anglicky' ? 'en' : null, onclick: (e) => this.odpoved(s, e.currentTarget),
      }, tema === 'anglicky' ? s.en : s.name, tema === 'anglicky' ? null : this.anglickyNazev(s)), tema === 'anglicky' ? { text: s.en, jazyk: 'en-GB' } : s.name)));
      const otazka = this.textOtazky() || OTAZKA_POZNEJ[tema];
      const cteniPoznej = tema === 'jidla' ? `${otazka} ${this.cil.jidlo.n}.` : tema === 'svatky' ? `${otazka} ${jmenoSv(this.cil.svatek)}.` : otazka;
      this.zprava.textContent = {
        vlajky: 'Vyber stát, kterému vlajka patří.', siluety: 'Vyber stát, který má tenhle obrys.', hymny: 'Poslechni si hymnu a vyber stát.',
        cz_hrady: 'Vyber správný název – po odpovědi ti ho ukážu na mapě.', cz_mestaFoto: 'Vyber správné město – po odpovědi ti ukážu, kde leží.', stavbyFoto: 'Vyber správnou stavbu – po odpovědi ti ukážu, kde stojí.', jidla: 'Vyber stát, odkud to jídlo je.', svatky: 'Vyber stát, kde se ten svátek slaví.',
        sousede: 'Vyber stát, který s ním sousedí.', jazyky: 'Vyber stát, kde se tak mluví.',
        satelit: 'Takhle to místo vypadá z vesmíru. Můžeš přibližovat a oddalovat – názvy jsou schované.',
        dejiny: 'Žlutě svítí, kam sahal stát nebo říše v té době – přes dnešní státy. Vyber správný název.',
        planety: 'Takhle vypadá povrch. Vyber, které vesmírné těleso to je.',
      }[tema] || 'Vyber správný název.';
      const napoveda = SKRYTY_CIL.has(tema) ? media() : null;
      this.obrazovka(hlava, prubeh,
        h('div', { class: `kviz-ukol${napoveda && tema !== 'vlajky' ? ' kviz-ukol-sloupec' : ''}` },
          napoveda,
          h('div', {}, h('p', { class: 'nadtitul' }, tema === 'satelit' ? '🛰️ Pohled z vesmíru' : 'Poznej'), h('h2', {}, otazka, tlacitkoHlas(h, cteniPoznej)))),
        this.zprava, this.volby, this.tlacitka);
      this.tlacitka.replaceChildren(h('button', { type: 'button', class: 'tlacitko-sekundarni kviz-nevim', onclick: () => this.ukazCil() }, 'Nevím – ukaž mi to'),
        !this.polovickaPouzita && moznosti.length >= 3 ? h('button', {
          type: 'button', class: 'tlacitko-sekundarni kviz-polovicka', title: 'Jednou za kvíz: vyřadí polovinu špatných odpovědí', onclick: (e) => this.polovicka(e.currentTarget),
        }, '✂️ Polovička') : '');
      this.tlacitkoHlasem(moznosti);
      if (this.cist() && tema !== 'hymny') mluv(cteniPoznej);
      this.ukazZadani();
    }
    // Hymna hraje hned (kliknutí na „Začít“ / „Další“ prohlížeč bere jako souhlas s přehráním).
    if (tema === 'hymny' || tema === 'zvuky') this.audio?.play().catch(() => {});
    this.spustOdpocet();
  }

  // Otázky, ve kterých je jméno nebo slovo z položky (soused státu X, hlavní jazyk) – jinak null.
  // Česky i anglicky (D085): jen u kvízů se státy (kromě samotného kvízu Anglicky), anglický název jen když se liší.
  dvojjazycneTema() { return STATNI.has(this.nastaveni.tema) && this.nastaveni.tema !== 'anglicky'; }

  anglickyNazev(p) {
    if (this.nastaveni.jazyk !== 'oba' || !this.dvojjazycneTema() || !p?.en || !p.name) return null;
    const bez = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z]/g, '');
    return bez(p.en) === bez(p.name) ? null : h('small', { class: 'kviz-en', lang: 'en' }, p.en);
  }

  textOtazky(najdi = false) {
    const c = this.cil;
    const tema = this.nastaveni.tema;
    if (tema === 'sousede') return najdi ? `Najdi souseda státu ${c.zadani.name}` : `Který stát sousedí se státem ${c.zadani.name}?`;
    if (tema === 'jazyky') return najdi ? `Najdi stát, kde je hlavním jazykem ${c.jazyk}` : `Ve kterém státě je hlavním jazykem ${c.jazyk}?`;
    if (tema === 'dejiny') return `Rok ${c.rok}: která říše nebo stát svítí žlutě?`;
    return null;
  }

  // Mapy minulosti: které dnešní státy na tom území leží.
  dnesText(c) {
    const info = this.api.info();
    const jmena = (c.dnes || []).map((id) => info[id]?.name).filter(Boolean);
    return jmena.length ? ` Dnes je tu: ${jmena.join(', ')}.` : '';
  }

  // Tři špatné možnosti – nejraději ze stejné oblasti, ať to není moc snadné.
  // Ať se v dalších kvízech neopakují pořád stejné otázky: co přišlo nedávno (po tématech, posledních
  // 40), dá se na konec zamíchaného seznamu – nejdřív přijdou ty, které dítě dlouho nevidělo.
  napredNove(seznam) {
    const nedavne = new Set(nacti(KLIC_NEDAVNE, {})[this.nastaveni.tema] || []);
    return [...seznam.filter((p) => !nedavne.has(p.klic)), ...seznam.filter((p) => nedavne.has(p.klic))];
  }

  // Ve světovém kvízu ať nejdou tři otázky ze stejného světadílu za sebou (pětkrát Afrika by nebavilo).
  promichejSvetadily(seznam) {
    const info = this.api.info?.() || {};
    const kont = (p) => info[p.id]?.kont;
    if (new Set(seznam.map(kont).filter(Boolean)).size < 2) return seznam;
    const zbyva = [...seznam];
    const out = [];
    while (zbyva.length) {
      const a = out[out.length - 1];
      const b = out[out.length - 2];
      const stejne = a && b && kont(a) && kont(a) === kont(b);
      const i = stejne ? zbyva.findIndex((p) => kont(p) !== kont(a)) : 0;
      out.push(zbyva.splice(Math.max(0, i), 1)[0]);
    }
    return out;
  }

  zapamatujPolozene() {
    const vse = nacti(KLIC_NEDAVNE, {});
    const tema = this.nastaveni.tema;
    const nove = this.otazky.map((p) => p.klic);
    // Z menšího tématu (třeba 12 položek) si pamatovat jen část – jinak by „nové“ došly hned.
    const kolik = Math.min(40, Math.max(nove.length, Math.floor(this.vsechny.length * 0.6)));
    vse[tema] = [...new Set([...nove, ...(vse[tema] || [])])].slice(0, kolik);
    uloz(KLIC_NEDAVNE, vse);
  }

  // Kolik otázek: volba 5 / normálně / 20 (normálně = podle tématu, většinou 10).
  pocetOtazek() {
    if (this.nekonecny()) return Infinity;
    const p = { pet: 5, dvacet: 20 }[this.nastaveni.pocet] ?? Number(this.nastaveni.pocet);
    return p > 0 ? p : (this.tema.pocet || POCET_OTAZEK);
  }

  // „∞ do první chyby“: otázky jdou, dokud dítě neodpoví špatně (jen jeden hráč, ne v Rychlých prstech a výzvě).
  nekonecny() {
    return this.nastaveni.pocet === 'nekonecno' && this.pocetHracu() === 1 && this.nastaveni.vyber !== 'chyby';
  }

  rusiveMoznosti(n) {
    // Vlajky: jedna až dvě vlajky, které se s cílem pletou (Rumunsko × Čad…) – pro nejmenší ne.
    if (this.nastaveni.tema === 'vlajky' && this.api.vek?.() !== '5-7') {
      const skupina = new Set(PODOBNE_VLAJKY.filter((g) => g.includes(this.cil.id)).flat());
      const podobne = zamichej(this.pool.filter((p) => skupina.has(p.id) && p.id !== this.cil.id)).slice(0, Math.min(2, n));
      if (podobne.length) {
        const ostatni = zamichej((this.vsechny.length >= 4 ? this.vsechny : this.pool).filter((p) => p.klic !== this.cil.klic && !podobne.includes(p))).slice(0, n - podobne.length);
        return [...podobne, ...ostatni];
      }
    }
    // U jídel ne státy, kde se totéž jídlo běžně jí taky (pirohy i na Slovensku).
    const jine = (pole) => pole.filter((p) => p.klic !== this.cil.klic && p.name !== this.cil.name && !this.cil.jidlo?.jinde?.includes(p.id)
      && !this.cil.taky?.includes(p.id) && !this.cil.nesmi?.includes(p.id) && (!this.cil.druhObrysu || p.druhObrysu === this.cil.druhObrysu));
    // Mapy minulosti: špatné možnosti nejdřív ze stejného roku (jinak by se dalo hádat podle doby).
    const stejne = (pole) => (this.cil.parta != null && pole.filter((p) => p.parta === this.cil.parta).length >= 4 ? pole.filter((p) => p.parta === this.cil.parta) : pole);
    const blizke = jine(stejne(this.vsechny.length >= 4 ? this.vsechny : this.pool));
    const vyber = zamichej(blizke).slice(0, n);
    if (vyber.length < n) vyber.push(...zamichej(jine(this.pool).filter((p) => !vyber.includes(p))).slice(0, n - vyber.length));
    return vyber;
  }

  // U sousedů svítí modře stát, o kterém je otázka, a glóbus k němu přiletí.
  ukazZadani() {
    if (this.nastaveni.tema !== 'sousede' || !this.cil?.zadani) return;
    this.oznac(this.cil.zadani, 'zadani');
    this.api.priletNa(this.cil.zadani.id, 4.6, 1.6);
  }

  zvyrazniCil() {
    const t = this.tema;
    const tema = this.nastaveni.tema;
    const c = this.cil;
    if (tema === 'satelit') {
      // Satelitní hádanka: místo zblízka, bez názvů a hranic.
      this.map.flyTo({ center: c.misto.bod, zoom: c.misto.zoom, pitch: 0, bearing: 0, offset: this.api.posun(), duration: 2600 });
      return;
    }
    if (tema === 'dejiny' && c.tvar) {
      this.map.getSource('kviz-pomoc')?.setData({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: { druh: 'tvar' }, geometry: c.tvar }] });
      const [w, s, e, n] = bboxGeometrie(c.tvar);
      if (e - w >= 180) this.map.flyTo({ center: [(w + e) / 2, Math.max(-30, Math.min(55, (s + n) / 2))], zoom: this.api.zoomCeleZeme(), pitch: 0, bearing: 0, offset: this.api.posun(), duration: 1500 });
      else this.api.priletNaRamecek([w, s, e, n], 5.5, 0.5);
      return;
    }
    if (SKRYTY_CIL.has(tema)) return; // vlajka / obrys / hymna je v panelu, stát se ukáže až po odpovědi
    if (this.rezim === 'kde') return this.nakresliKde(c, null);
    if (t.zdroj) this.oznac(c, 'cil');
    if (tema === 'krajiny') {
      // Krajina je rozesetá po celém světě – ukázat celou Zemi.
      this.map.flyTo({ center: c.bod || [20, 10], zoom: this.api.zoomCeleZeme() + 0.2, pitch: 0, offset: this.api.posun(), duration: 1500 });
      return;
    }
    if (t.bod || tema === 'staty') this.pulz(c);
    if (tema === 'staty') this.api.priletNa(c.id, 4.8, 1.6);
    else if (c.bbox) this.api.priletNaRamecek(c.bbox, t.skupina === 'cesko' ? 7.5 : 5.5, t.skupina === 'cesko' ? 0.9 : 1.2);
    else if (c.bod) {
      const zoom = tema === 'more' ? (c.ocean ? 1.8 : 3.2) : tema === 'cz_mesta' ? 6.6 : 4.2;
      this.map.flyTo({ center: c.bod, zoom: this.api.zoomCeleZeme() + zoom - 1.4, pitch: 0, offset: this.api.posun(), duration: 1500 });
    }
  }

  // Kliknutí do mapy (jen v režimu „Najdi“).
  klik(e) {
    if (!this.hraje || this.vyreseno) return;
    if (this.rezim === 'kde') return this.ukazOdpovedKde([e.lngLat.lng, e.lngLat.lat]);
    if (this.rezim !== 'najdi' && this.rezim !== 'stopy') return;
    const t = this.tema;
    const tema = this.nastaveni.tema;
    const vrstvy = t.klik.filter((l) => this.map.getLayer(l));
    if (!vrstvy.length) return;
    // Prst je méně přesný než myš – na dotykovém displeji se počítá větší okolí (u ploch víc než u teček měst).
    const b = matchMedia('(pointer: coarse)').matches ? Math.round(t.b * (t.bod ? 1.4 : 2.2)) : t.b;
    const okoli = this.map.queryRenderedFeatures([[e.point.x - b, e.point.y - b], [e.point.x + b, e.point.y + b]], { layers: vrstvy });
    const presne = this.map.queryRenderedFeatures(e.point, { layers: vrstvy });
    const klic = (f) => this.klicFeature(f);
    if (okoli.some((f) => klic(f) === this.idCile() || this.cil.taky?.includes(klic(f)))) return this.spravne();
    if (this.casovka) {
      // Rychlé prsty: vedle = jen krátce ukázat, co to je, a hledat dál (pokusy se nepočítají).
      const vedle = presne[0] || okoli[0];
      if (vedle) {
        zvuk('chyba');
        this.oznacFeature(vedle, 'spatne', 700);
        this.zprava.textContent = `To je ${this.jmenoFeature(vedle) || 'něco jiného'} – hledej dál!`;
      }
      return;
    }
    // U teček vybrat tu nejbližší kliknutí.
    let trefa = presne[0] || okoli[0];
    if (t.bod && okoli.length > 1) {
      const vzd = (f) => {
        const p = this.map.project(f.geometry.coordinates);
        return Math.hypot(p.x - e.point.x, p.y - e.point.y);
      };
      trefa = okoli.slice().sort((a, c) => vzd(a) - vzd(c))[0];
    }
    if (!trefa) {
      // Po prvním přiblížení se dočítají podrobnější hranice – chvíli pak mapa nic nevrací.
      this.zprava.textContent = this.map.isSourceLoaded(t.zdroj) ? MIMO[tema] : 'Chvilku, mapa se ještě dokresluje… klikni znovu.';
      return;
    }
    this.pokusy += 1;
    zvuk('chyba');
    const jmeno = this.jmenoFeature(trefa);
    this.oznacFeature(trefa, 'spatne', 1100);
    const zbyvaPokusu = POKUSY - this.pokusy;
    // Jídlo, které znají i v kliknutém státě: poradit, že hledáme, odkud pochází.
    const takyTady = tema === 'jidla' && this.cil.jidlo?.jinde?.includes(klic(trefa)) ? ' I tady to jídlo znají, ale hledáme, odkud pochází.' : '';
    const tohle = `Tohle je ${jmeno || 'něco jiného'}.${takyTady}`;
    if (zbyvaPokusu <= 0) this.ukazCil(`${tohle} `);
    else if (this.rezim === 'stopy') {
      this.ukazStopy(this.pokusy + 1);
      this.zprava.textContent = `${tohle} Papoušek tam není – přibyla další stopa. Zkus to znovu (${zbyva(zbyvaPokusu)}).`;
    } else this.zprava.textContent = `${tohle} Zkus to znovu – ${zbyva(zbyvaPokusu)}.`;
    if (this.cist()) mluv(this.zprava.textContent);
  }

  // Najdi na mapě ze seznamu (C021): správná odpověď a pět dalších; špatná volba ubere pokus jako klepnutí vedle.
  seznamMoznosti(tlacitko) {
    if (this.vyreseno || this.seznamEl?.isConnected) return;
    tlacitko?.remove();
    const en = this.nastaveni.tema === 'anglicky';
    const moznosti = zamichej([this.cil, ...this.rusiveMoznosti(5)]);
    this.seznamEl = h('div', { class: 'kviz-moznosti kviz-seznam', role: 'group', 'aria-label': 'Vyber ze seznamu' }, ...moznosti.map((p) => h('button', {
      type: 'button', class: 'kviz-moznost', 'data-klic': p.klic, lang: en ? 'en' : null, onclick: (e) => this.vyberZeSeznamu(p, e.currentTarget),
    }, en ? p.en : p.name)));
    this.tlacitka.before(this.seznamEl);
    this.seznamEl.querySelector('button')?.focus();
  }

  vyberZeSeznamu(p, tlacitko) {
    if (this.vyreseno) return;
    const vsechna = () => this.seznamEl.querySelectorAll('.kviz-moznost');
    if (p.klic === this.cil.klic) {
      tlacitko.classList.add('ok');
      for (const b of vsechna()) b.disabled = true;
      this.spravne();
      return;
    }
    this.pokusy += 1;
    zvuk('chyba');
    tlacitko.disabled = true;
    tlacitko.classList.add('spatne');
    this.oznac(p, 'spatne', 1100);
    const zbyvaPokusu = POKUSY - this.pokusy;
    const tohle = `${this.nastaveni.tema === 'anglicky' ? p.en : p.name} to není.`;
    if (zbyvaPokusu <= 0) {
      for (const b of vsechna()) {
        b.disabled = true;
        if (b.dataset.klic === this.cil.klic) b.classList.add('ok');
      }
      this.ukazCil(`${tohle} `);
    } else this.zprava.textContent = `${tohle} Zkus to znovu – ${zbyva(zbyvaPokusu)}.`;
    if (this.cist()) mluv(this.zprava.textContent);
  }

  // „Kde to je?“: změří vzdálenost kliknutí od cíle (u řek, států a pouští od jejich tvaru) a ukáže správné místo.
  ukazOdpovedKde(bod) {
    if (this.vyreseno) return;
    this.vyreseno = true;
    const c = this.cil;
    const tema = this.nastaveni.tema;
    const km = this.nakresliKde(c, bod);
    const ok = km != null && km <= c.dosah;
    zvuk(ok ? 'ok' : 'chyba');
    this.zapisChybu(!ok);
    if (ok) {
      this.pricti(1);
      this.api.onSpravne?.(tema, c);
    } else this.chyby.push(c);
    const kmText = km == null ? null : km < 1 ? 'přesně na místě' : `${cislo.format(Math.round(km))} km`;
    const pochvala = km === 0 && c.tvar ? 'Přesně tam!' : km < 50 ? 'Skoro přesně!' : `Jen ${kmText} od cíle.`;
    this.zprava.replaceChildren(
      ok ? h('strong', { class: 'kviz-ok' }, `${nahodne(POCHVALY)} ${pochvala}`)
        : h('strong', {}, km == null ? 'Tady to je:' : `Vedle o ${kmText}.`),
      ' ', this.vysvetleniKde(c));
    this.tlacitkoDalsi();
  }

  vysvetleniKde(c) {
    const tema = this.nastaveni.tema;
    return vlna(tema === 'foto' || tema === 'zvirata'
      ? (c.druh === 'zvire' ? `${c.name} – ${c.zije.toLowerCase()}.` : `${c.name}${c.stat ? ` (${c.stat})` : ''}.`)
      : tema === 'souradnice' ? `${c.name}: nejblíž odtud je hlavní město ${c.mesto} (${c.stat}), asi ${cislo.format(c.km)} km.`
        : tema === 'dinosauri' ? `${c.name} – naleziště ${c.misto} (${c.stat}), žil asi před ${c.ma} miliony let.`
          : `${c.nazev}: ${c.name} – ${c.hodnota}.`);
  }

  // Nakreslí cíl (bod nebo celý tvar), kliknutí a čáru mezi nimi, natočí kameru. Vrací vzdálenost v km (null bez kliknutí).
  nakresliKde(c, bod) {
    const features = [];
    let cil = c.body[0];
    let km = null;
    if (c.tvar) {
      features.push({ type: 'Feature', properties: { druh: 'tvar' }, geometry: c.tvar });
      if (bod) ({ km, bod: cil } = nejblizeTvaru(bod, c.tvar));
    } else if (bod) {
      cil = c.body.reduce((a, b) => (vzdalenost(bod, b) < vzdalenost(bod, a) ? b : a));
      km = vzdalenost(bod, cil);
    }
    const ok = km != null && km <= c.dosah;
    if (bod && km > 0) {
      features.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: oblouk(bod, cil) } });
      if (c.tvar) features.push({ type: 'Feature', properties: { druh: 'cil' }, geometry: { type: 'Point', coordinates: cil } });
    }
    if (!c.tvar) for (const b of c.body) features.push({ type: 'Feature', properties: { druh: 'cil' }, geometry: { type: 'Point', coordinates: b } });
    if (bod) features.push({ type: 'Feature', properties: { druh: ok ? 'klik-ok' : 'klik' }, geometry: { type: 'Point', coordinates: bod } });
    this.map.getSource('kviz-pomoc')?.setData({ type: 'FeatureCollection', features });
    this.kameraNaCil(c, cil, bod, km);
    return km;
  }

  // Po odpovědi musí být vždy vidět cíl (celý tvar); kliknutí jen tehdy, když je blízko – jinak by byl cíl za obzorem.
  kameraNaCil(c, cil, bod, km) {
    const cz = this.tema.skupina === 'cesko';
    let [w, s, e, n] = c.tvar ? bboxGeometrie(c.tvar) : [cil[0], cil[1], cil[0], cil[1]];
    if (bod && km > 0 && km < (cz ? 400 : 2500)) {
      w = Math.min(w, bod[0]);
      s = Math.min(s, bod[1]);
      e = Math.max(e, bod[0]);
      n = Math.max(n, bod[1]);
    }
    const posun = this.api.posun();
    const naSirku = (zoom, lat) => this.api.zoomProSirku?.(zoom, lat) ?? zoom;
    if (e - w >= 180) {
      // Přes půl světa (Tichý oceán, Rusko): celá Země nad cílem.
      const stred = c.body[0];
      this.map.flyTo({ center: stred, zoom: naSirku(this.api.zoomCeleZeme(), stred[1]), pitch: 0, bearing: 0, offset: posun, duration: 1500 });
    } else if (e - w < 0.02 && n - s < 0.02) {
      const zoom = cz ? 8 : this.api.zoomCeleZeme() + 1.2;
      this.map.flyTo({ center: cil, zoom: naSirku(zoom, cil[1]), pitch: 0, bearing: 0, offset: posun, duration: 1500 });
    } else this.api.priletNaRamecek([w, s, e, n], cz ? 9.5 : 6, cz ? 0.3 : 0.4);
  }

  idCile() {
    const tema = this.nastaveni.tema;
    return tema === 'reky' || tema === 'cz_reky' ? this.cil.name : this.cil.id;
  }

  klicFeature(f) {
    const tema = this.nastaveni.tema;
    const p = f.properties;
    if (STATNI.has(tema) || tema === 'cz_kraje') return f.id ?? p.id;
    if (tema === 'mesta') return p.mid;
    if (tema === 'reky' || tema === 'cz_reky') return p.name;
    if (tema === 'pohori' || tema === 'cz_pohori') return p.pid;
    if (tema === 'cz_mesta') return p.cid;
    return null;
  }

  jmenoFeature(f) {
    const tema = this.nastaveni.tema;
    if (tema === 'anglicky') {
      const id = f.id ?? f.properties.id;
      const s = this.api.info()[id];
      return s ? `${s.name} (anglicky ${anglicky(id, s)})` : null;
    }
    if (STATNI.has(tema)) return this.api.info()[f.id ?? f.properties.id]?.name;
    if (tema === 'mesta') {
      const s = this.api.info()[f.properties.id];
      return s ? `${f.properties.name} (${s.name})` : f.properties.name;
    }
    if (tema === 'reky' || tema === 'cz_reky') return f.properties.name ? `řeka ${f.properties.name}` : 'jiná řeka';
    return f.properties.name;
  }

  hodnoceni(prvni) {
    const c = this.cil;
    const tema = this.nastaveni.tema;
    const pochvala = h('strong', { class: 'kviz-ok' }, prvni ? nahodne(POCHVALY) : 'Správně, napodruhé to vyšlo!');
    const text = {
      staty: ` ${c.name}${c.mesto ? ` – hlavní město ${c.mesto}.` : '.'}`,
      vlajky: ` Je to vlajka státu ${c.name}${c.mesto ? ` (hlavní město ${c.mesto})` : ''}.`,
      siluety: ` Tenhle obrys má ${c.name}${c.mesto ? ` – hlavní město ${c.mesto}` : ''}.`,
      hymny: ` Byla to hymna státu ${c.name}${c.hymna?.nazev ? ` – ${c.hymna.nazev}` : ''}.`,
      mesta: ` ${c.name} je hlavní město státu ${c.stat}.`,
      cz_kraje: c.id === 'CZ-10' ? ' Praha je hlavní město a zároveň samostatný kraj.' : ` ${c.name} – krajské město ${c.mesto}.`,
      cz_mesta: c.praha ? ' Praha je hlavní město Česka.' : ` ${c.name} je krajské město – ${c.kraj}.`,
      cz_reky: ` ${c.name}${c.delka ? ` – dlouhá asi ${c.delka} km` : ''}${c.usti ? `, vlévá se do: ${c.usti}` : ''}.`,
      cz_pohori: ` ${c.name}${c.vrchol ? ` – nejvyšší vrchol ${c.vrchol}` : ''}.`,
      cz_hrady: ` ${c.name} – ${c.typ}, ${c.kraj}.`,
      jidla: c.jidlo ? ` ${c.name}: ${c.jidlo.n.toLowerCase()} – ${c.jidlo.popis}.` : ` ${c.name}.`,
      svatky: c.svatek ? ` ${jmenoSv(c.svatek)} – ${c.svatek.kde}. ${c.svatek.co || ''}` : ` ${c.name}.`,
      sousede: c.zadani ? ` ${c.zadani.name} sousedí se státy: ${c.sousedeZadani.map((id) => this.api.info()[id]?.name).filter(Boolean).join(', ')}.` : ` ${c.name}.`,
      jazyky: c.jazyk ? ` ${c.jazyk.charAt(0).toUpperCase()}${c.jazyk.slice(1)} je hlavním jazykem: ${c.name}.` : ` ${c.name}.`,
      satelit: c.misto ? ` ${c.misto.nazev} – ${c.name}.` : ` ${c.name}.`,
      anglicky: ` ${c.name} se anglicky řekne ${c.en}.`,
      dejiny: ` ${c.name} v roce ${c.rok}.${this.dnesText(c)}`,
      planety: ` ${c.name}: ${c.uvod || ''}`,
    }[tema] ?? ` ${c.name}.`;
    // Vlajka státu (D006) – obrázek k odpovědi pomáhá zapamatovat si stát. U kvízu vlajek už vlajka v panelu je.
    const iso2 = tema !== 'vlajky' ? c.iso2 : null;
    const vlajka = iso2 ? h('img', { class: 'kviz-vlajka-odpoved', src: `data/vlajky/${iso2}.png`, alt: `Vlajka – ${c.stat || c.name}`, onerror: (e) => e.target.remove() }) : null;
    return [pochvala, vlna(text), vlajka];
  }

  spravne() {
    this.vyreseno = true;
    zvuk('ok');
    const napoprve = this.pokusy === 0;
    this.zapisChybu(!napoprve);
    this.api.onSpravne?.(this.nastaveni.tema, this.cil);
    this.oznac(this.cil, 'spravne');
    if (this.rezim === 'stopy') {
      const ziskano = Math.max(1, 3 - this.pokusy);
      this.pricti(ziskano);
      if (!napoprve) this.chyby.push(this.cil);
      this.pristalTady();
      const c = this.cil;
      this.zprava.replaceChildren(h('strong', { class: 'kviz-ok' }, `Našel jsi ho! +${bodu(ziskano)} 🦜`),
        ` Kuba je tady: ${c.name}${c.mesto ? ` – hlavní město ${c.mesto}` : ''}.`);
      this.api.priletNa(c.id, 5, 1.4);
      this.tlacitkoDalsi();
      return;
    }
    if (napoprve) this.pricti(1);
    else this.chyby.push(this.cil);
    if (this.casovka) {
      this.zprava.textContent = '✅';
      setTimeout(() => { if (this.hraje && this.casovka) this.dalsi(); }, 300);
      return;
    }
    this.zprava.replaceChildren(...this.hodnoceni(napoprve));
    this.tlacitkoDalsi();
  }

  ukazCil(uvod = '') {
    if (this.vyreseno) return;
    // Otázka s možnostmi (Poznej): jako špatná odpověď – správná možnost se označí, jen bez zvuku chyby.
    if (this.rezim === 'poznej' && this.volby?.isConnected) {
      this.odpoved(null, null, uvod);
      return;
    }
    this.vyreseno = true;
    this.zapisChybu(true);
    this.chyby.push(this.cil);
    const tema = this.nastaveni.tema;
    if (tema === 'obrysy') this.ukazObrys();
    else if (tema === 'souhvezdi' || tema === 'zvuky') { /* nic na glóbu */ }
    else if (tema === 'cz_mestaFoto' || tema === 'stavbyFoto') this.ukazMestoCeska(tema === 'stavbyFoto' ? 15 : 8.5);
    else if (tema === 'mestaFoto') this.api.priletNa(this.cil.id, 5, 1.2);
    else if (SKRYTY_CIL.has(tema) || tema === 'stopy') {
      this.oznac(this.cil, 'cil');
      this.pulz(this.cil);
      this.api.priletNa(this.cil.id, 5.5, 0.8);
    } else {
      this.zvyrazniCil();
    }
    if (tema === 'stopy') {
      this.pristalTady();
      this.zprava.replaceChildren(uvod, h('strong', {}, `Kuba byl tady: ${this.cil.name}`), ' – svítí žlutě. Už zase letí dál…');
    } else if (this.rezim === 'kde') this.zprava.replaceChildren(uvod, h('strong', {}, 'Tady to je:'), ' ', this.vysvetleniKde(this.cil));
    else this.zprava.replaceChildren(uvod, h('strong', {}, `${this.cil.name} je tady`), ' – svítí žlutě. Příště to dáš!');
    this.tlacitkoDalsi();
  }

  // Česká města (a slavné stavby) podle fotky: po odpovědi glóbus ukáže, kde to místo leží.
  ukazMestoCeska(zoom = 8.5) {
    if (!this.cil?.bod) return;
    this.pulz(this.cil);
    this.map.flyTo({ center: this.cil.bod, zoom, pitch: 0, offset: this.api.posun(), duration: 1500 });
  }

  // ✂️ Polovička (jednou za kvíz): vyřadí polovinu špatných možností – ze 4 zůstanou 2.
  polovicka(tlacitko) {
    if (this.vyreseno || this.polovickaPouzita) return;
    const spatne = zamichej([...this.volby.querySelectorAll('.kviz-moznost')].filter((b) => b.dataset.klic !== this.cil.klic));
    for (const b of spatne.slice(0, Math.floor((spatne.length + 1) / 2))) {
      b.disabled = true;
      b.classList.add('vyrazena');
    }
    this.polovickaPouzita = true;
    tlacitko?.remove();
    zvuk('dilek');
  }

  // volba = null: „Nevím“ nebo vypršel čas (uvod = proč) – ukáže se správná možnost bez zvuku chyby.
  odpoved(volba, tlacitko, uvod = '') {
    if (this.vyreseno) return;
    this.vyreseno = true;
    const ok = !!volba && volba.klic === this.cil.klic;
    if (volba) zvuk(ok ? 'ok' : 'chyba');
    for (const b of this.volby.querySelectorAll('.kviz-moznost')) {
      b.disabled = true;
      if (b.dataset.klic === this.cil.klic) b.classList.add('ok');
    }
    this.zapisChybu(!ok);
    if (ok) {
      this.pricti(1);
      this.api.onSpravne?.(this.nastaveni.tema, this.cil);
      if (this.tema.zdroj) this.oznac(this.cil, 'spravne');
      this.zprava.replaceChildren(...this.hodnoceni(true));
      if (this.serie >= 5 && this.serie % 5 === 0 && !this.hraci) this.zprava.append(h('strong', { class: 'kviz-serie' }, ` 🔥 ${this.serie}× v řadě!`));
    } else {
      tlacitko?.classList.add('spatne');
      this.chyby.push(this.cil);
      this.zprava.replaceChildren(...(volba ? ['Kdepak, tohle je '] : [uvod, 'Správně je ']), h('strong', {}, this.cil.name), volba ? '.' : '. Příště to dáš!',
        this.nastaveni.tema === 'dejiny' ? this.dnesText(this.cil) : this.nastaveni.tema === 'planety' ? vlna(` ${this.cil.uvod || ''}`) : '');
    }
    if (this.nastaveni.tema === 'cz_hrady') {
      this.pulz(this.cil);
      this.map.flyTo({ center: this.cil.bod, zoom: 9, pitch: 0, offset: this.api.posun(), duration: 1500 });
    } else if (this.nastaveni.tema === 'sousede') {
      this.oznac(this.cil, ok ? 'spravne' : 'cil');
    } else if (this.nastaveni.tema === 'obrysy') {
      this.ukazObrys();
    } else if (this.nastaveni.tema === 'souhvezdi' || this.nastaveni.tema === 'zvuky') {
      // nic na glóbu
    } else if (this.nastaveni.tema === 'cz_mestaFoto' || this.nastaveni.tema === 'stavbyFoto') {
      this.ukazMestoCeska(this.nastaveni.tema === 'stavbyFoto' ? 15 : 8.5);
    } else if (this.nastaveni.tema === 'mestaFoto') {
      this.api.priletNa(this.cil.id, 5, 1.2);
    } else if (SKRYTY_CIL.has(this.nastaveni.tema)) {
      this.oznac(this.cil, ok ? 'spravne' : 'cil');
      this.api.priletNa(this.cil.id, 5, 1.2);
    } else if (this.nastaveni.tema === 'satelit') {
      // Po chvíli ukázat, kde to místo na Zemi je.
      const c = this.cil;
      this.casovacSatelit = setTimeout(() => { if (this.cil === c && this.hraje) this.api.priletNa(c.id, 4.5, 1.4); }, 1800);
    }
    this.tlacitkoDalsi();
  }

  zapisChybu(chyba) {
    this.api.onOdpoved?.(!chyba);
    // 🔥 Série správných odpovědí v řadě (ukazuje se u bodů, od 3 v řadě).
    this.serie = chyba ? 0 : (this.serie || 0) + 1;
    this.ukazSerii();
    if (chyba && this.nekonecnyBezi) this.otazky.length = this.poradi + 1;
    if (chyba && this.nastaveni.vyber === 'chyby' && !this.hraci && !this.casovka && !this.cil.znovu) {
      this.otazky.splice(Math.min(this.otazky.length, this.poradi + 3), 0, { ...this.cil, znovu: true });
    }
    const tema = this.nastaveni.tema;
    const db = (this.chybyDb[tema] ||= {});
    const k = this.cil.klic;
    if (chyba) db[k] = (db[k] || 0) + 1;
    else if (db[k]) {
      db[k] -= 1;
      if (db[k] <= 0) delete db[k];
    }
    uloz('globus-kviz-chyby', this.chybyDb);
    const idStatu = this.cil.id;
    if (typeof idStatu === 'string' && this.api.info?.()[idStatu]?.stat) {
      const znalosti = nacti(KLIC_ZNALOSTI, {});
      const z = (znalosti[idStatu] ||= { ok: 0, chyba: 0 });
      if (chyba) z.chyba += 1;
      else z.ok += 1;
      uloz(KLIC_ZNALOSTI, znalosti);
      this.api.onZnalost?.(idStatu, z);
    }
  }

  // Předčítat otázky a vysvětlení: volba v kvízu, nebo režim „Čti mi nahlas“ v horní liště.
  cist() { return this.nastaveni.predcitat || ctiNahlas(); }

  fotkaOdpovedi() {
    const c = this.cil;
    if (!FOTKA_PO_ODPOVEDI.has(this.nastaveni.tema) || !c?.wiki || this.casovka || !this.api.souhrn) return;
    const zprava = this.zprava;
    this.api.souhrn(c.wiki).then((sh) => {
      const src = sh?.thumbnail?.source;
      if (!src || this.cil !== c || !zprava?.isConnected || zprava.parentElement?.querySelector('.kviz-foto-odpovedi')) return;
      zprava.after(h('figure', { class: 'kviz-foto-odpovedi' },
        h('img', { src: ostrejsiNahled(sh), alt: `Fotka: ${c.name}`, onerror: (e) => e.currentTarget.closest('figure')?.remove() }),
        // Zdroj (D088): odkaz na článek na Wikipedii – tam se dá dočíst víc.
        h('figcaption', {}, `📷 ${c.name} · `, h('a', { href: sh.content_urls?.desktop?.page || `https://cs.wikipedia.org/wiki/${encodeURIComponent(c.wiki.replace(/ /g, '_'))}`,
          target: '_blank', rel: 'noopener', class: 'odkaz' }, 'víc na Wikipedii ↗'))));
    }).catch(() => {});
  }

  tlacitkoDalsi() {
    this.fotkaOdpovedi();
    const posledni = this.poradi + 1 >= this.otazky.length;
    const b = h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.dalsi() }, posledni ? 'Ukázat výsledek' : 'Další otázka →');
    this.tlacitka.replaceChildren(b);
    b.focus({ preventScroll: true });
    // Vysvětlení po odpovědi: 🔊 k přečtení (a v režimu čtení se přečte samo).
    const vysvetleni = castiPrvku(this.zprava);
    if (vysvetleni.length) {
      this.zprava.append(' ', tlacitkoHlas(h, () => castiPrvku(this.zprava), 'Přečíst vysvětlení'));
      if (this.cist()) mluv(vysvetleni);
    }
  }

  dalsi() {
    this.poradi += 1;
    this.otazka();
  }

  vysledek() {
    this.trvani = this.zacatekKvizu ? Math.round((Date.now() - this.zacatekKvizu) / 1000) : null;
    this.hraje = false;
    this.uklid();
    if (this.casovka) return this.vysledekCasovky();
    if (this.hraci) return this.vysledekHracu();
    const z = this.otazky.length;
    const stopy = this.rezim === 'stopy';
    const pomer = this.body / (stopy ? 3 * z : z);
    let hvezdy = pomer >= 0.9 ? 3 : pomer >= 0.6 ? 2 : pomer >= 0.3 ? 1 : 0;
    const klic = this.klicRekordu(this.nekonecnyBezi);
    const stary = this.rekordy[klic];
    const zMax = stopy ? 3 * z : z;
    // ∞ do první chyby: hvězdy a rekord podle toho, kolik správně v řadě (ne podle poměru).
    const nekonecny = this.nekonecnyBezi;
    if (nekonecny) hvezdy = this.body >= 15 ? 3 : this.body >= 7 ? 2 : this.body >= 3 ? 1 : 0;
    const novyRekord = !stary || (nekonecny ? this.body > stary.body : this.body / zMax > stary.body / stary.z);
    if (nekonecny) this.zapamatujPolozene();
    if (novyRekord) {
      this.rekordy[klic] = { body: this.body, z: zMax };
      uloz('globus-kviz-rekordy', this.rekordy);
    }
    const hodnoceni = ['Nevadí, zkus to znovu – půjde to líp!', 'Dobrý začátek!', 'Moc pěkné!', 'Jsi mistr zeměpisu!'][hvezdy];
    // Shrnutí na glóbu: místa z kvízu svítí zeleně (povedlo se) a červeně (ještě se podívat) – do dalšího kola.
    const spatne = new Set(this.chyby.map((p) => p.klic));
    const naGlobu = this.tema.zdroj && !stopy && this.rezim !== 'kde' ? this.otazky : [];
    for (const p of naGlobu) this.oznac(p, spatne.has(p.klic) ? 'spatne' : 'spravne');
    const ramce = naGlobu.map((p) => p.bbox).filter((b) => Array.isArray(b) && b.length === 4);
    if (ramce.length) {
      const [w, so, e, n] = [Math.min(...ramce.map((b) => b[0])), Math.min(...ramce.map((b) => b[1])), Math.max(...ramce.map((b) => b[2])), Math.max(...ramce.map((b) => b[3]))];
      if (e - w < 180) this.api.priletNaRamecek([w, so, e, n], 5, 0.4);
    }
    const t = this.tema;
    const oblast = t.skupina === 'cesko' ? 'Česko' : t.bezOblasti ? 'celý svět' : this.api.oblasti[this.nastaveni.oblast].nazev;
    const zbyvaChyb = Object.keys(this.chybyDb[this.nastaveni.tema] || {}).length;
    // Nadpis výsledku – v režimu Čti mi nahlas se přečte i s hodnocením („8 z 10 napoprvé správně. Moc pěkné!“).
    const nadpisVysledku = nekonecny ? (this.chyby.length ? `🔥 ${this.body} správně v řadě` : `🏆 Všech ${z} bez chyby!`)
      : stopy ? `${bodu(this.body)} z ${3 * z}` : this.rezim === 'kde' ? `${this.body} z ${z} trefených` : `${this.body} z ${z} napoprvé správně`;
    if (hvezdy === 3) oslava();
    if (this.cist()) mluv(`${nadpisVysledku.replace(/^\p{Extended_Pictographic}\s*/u, '')}. ${hodnoceni}`);
    else if (hvezdy === 3) mluv(hodnoceni);
    this.api.onKonec?.(hvezdy, this.nastaveni.tema);
    // Výsledek výzvy od kamaráda.
    const v = this.aktivniVyzva;
    const vyzva = v?.vlastni ? h('p', { class: 'kviz-vyzva' }, `🎒 Kvíz „${String(v.vlastni).slice(0, 60)}“ je hotový.`)
      : v ? h('p', { class: 'kviz-vyzva' }, this.body > v.b ? `🎉 Vyhráváš! Kamarád měl ${v.b} z ${v.z}.`
      // Stejně bodů: rozhodne čas (když ho výzva má).
      : this.body === v.b && v.s > 0 && this.trvani && this.trvani < v.s ? `🎉 Stejně bodů, ale jsi rychlejší – ${casKvizu(this.trvani)} proti ${casKvizu(v.s)}!`
      : this.body === v.b ? `🤝 Remíza – kamarád měl taky ${v.b} z ${v.z}${v.s > 0 ? ` (za ${casKvizu(v.s)})` : ''}.` : `Kamarád měl ${v.b} z ${v.z}. Zkus to znovu, třeba ho porazíš!`) : null;
    const stavSdileni = h('p', { class: 'kviz-info' });
    // Úkol od učitele (vlastní kvíz odkazem): výsledek jde poslat zpátky odkazem.
    const ukol = v?.vlastni ? (() => {
      const jmeno = h('input', { type: 'text', class: 'denik-poznamka', maxlength: 24, placeholder: 'Tvoje jméno (nepovinné)', 'aria-label': 'Jméno pro učitele' });
      const stav = h('p', { class: 'kviz-info', 'aria-live': 'polite' });
      return h('div', { class: 'kviz-ukol-vysledek' }, h('p', {}, '📋 Je to úkol? Pošli výsledek učiteli nebo rodiči:'), jmeno,
        h('button', {
          type: 'button', class: 'tlacitko-sekundarni', onclick: async () => {
            const url = await this.api.onVysledekUkolu?.({ nazev: v.vlastni, body: this.body, z, chyby: this.chyby.map((p) => p.name), jmeno: jmeno.value.trim() });
            if (!url) return;
            try {
              if (navigator.share) await navigator.share({ title: `Výsledek: ${v.vlastni}`, url });
              else { await navigator.clipboard.writeText(url); stav.textContent = '✓ Odkaz s výsledkem je zkopírovaný – pošli ho.'; }
            } catch (e) {
              if (e?.name !== 'AbortError') stav.replaceChildren('Zkopíruj odkaz: ', h('input', { class: 'kviz-odkaz', value: url, readonly: true, onfocus: (ev) => ev.target.select() }));
            }
          },
        }, '📤 Poslat výsledek'), stav);
    })() : null;
    this.obrazovka(
      h('p', { class: 'nadtitul' }, `Kvíz · ${t.nazev} · ${oblast}`),
      h('h2', {}, nadpisVysledku),
      nekonecny ? h('p', {}, this.chyby.length ? `Kvíz „∞ do první chyby“ skončil u ${z}. otázky.${stary && !novyRekord ? ` Tvůj rekord je ${stary.body} v řadě.` : ''}` : 'Celé téma bez jediné chyby – úžasné!') : null,
      stopy ? h('p', {}, `Papoušek Kuba navštívil ${zemi(z)} – celou jeho cestu vidíš na glóbu.`) : null,
      h('p', { class: 'kviz-hvezdy', 'aria-label': `${hvezdy} ze 3 hvězd` }, '★'.repeat(hvezdy) + '☆'.repeat(3 - hvezdy)),
      h('p', {}, hodnoceni, novyRekord && stary ? ' Nový rekord! 🎉' : ''),
      naGlobu.length ? h('p', { class: 'poznamka kviz-shrnuti' }, '🌍 Na glóbu svítí zeleně, co se povedlo, a červeně, na co se ještě podívat.') : null,
      vyzva,
      ukol,
      this.chyby.length ? h('div', { class: 'kviz-chyby' }, h('p', {}, 'Na tyhle se ještě podívej (klikni a ukážu ti je):'),
        h('div', { class: 'stitky' }, ...this.chyby.map((p) => h('button', { type: 'button', class: 'stitek', onclick: () => this.ukazPolozku(p) }, p.name)))) : null,
      this.nastaveni.tema === 'dinosauri' && this.api.ukazPravek ? h('div', { class: 'kviz-chyby' },
        h('p', {}, '🦕 Jak tehdy vypadala Země? Klikni a glóbus se vrátí do doby dinosaura:'),
        h('div', { class: 'stitky' }, ...[...new Map(this.otazky.map((p) => [p.name, p])).values()].map((p) => h('button', {
          type: 'button', class: 'stitek', onclick: () => { this.zavri(); this.api.ukazPravek(p.era ?? p.ma, p.name); },
        }, `${p.ikona || '🦕'} ${p.name}`)))) : null,
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start() }, '↺ Hrát znovu'),
        zbyvaChyb ? h('button', {
          type: 'button', class: 'tlacitko-sekundarni',
          onclick: () => { this.nastaveni.vyber = 'chyby'; uloz('globus-kviz', this.nastaveni); this.start(); },
        }, `Procvič chyby (${zbyvaChyb})`) : null,
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.ukazNastaveni() }, 'Změnit nastavení')),
      h('button', { type: 'button', class: 'tlacitko-vyzva', onclick: () => this.sdilejVyzvu(stavSdileni) }, '🤝 Vyzvat kamaráda – stejné otázky'),
      stavSdileni,
      this.api.coDal?.(this.nastaveni.tema));
    if (stopy && this.trasa?.length) {
      const xs = this.trasa.map((b) => b[0]);
      const ys = this.trasa.map((b) => b[1]);
      this.api.priletNaRamecek([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], 3.5, 0.4);
    }
  }

  // Tabulka pro rodinný kvíz.
  vysledekHracu() {
    const poradi = [...this.hraci].sort((a, b) => b.body - a.body);
    const nejvic = poradi[0].body;
    const vitezove = poradi.filter((x) => x.body === nejvic);
    const medaile = ['🥇', '🥈', '🥉', '🎖️'];
    const text = vitezove.length > 1 ? `Remíza! ${vitezove.map((x) => x.jmeno).join(' a ')} mají stejně bodů.` : `Vyhrává ${vitezove[0].jmeno}! 🎉`;
    mluv(text);
    oslava();
    const turnaj = zapisTurnaj(this.hraci);
    this.obrazovka(
      h('p', { class: 'nadtitul' }, `Rodinný kvíz · ${this.tema.nazev}`),
      h('h2', {}, text),
      h('ol', { class: 'kviz-tabulka' }, ...poradi.map((x, i) => h('li', { class: `hrac-${this.hraci.indexOf(x)}` },
        h('span', {}, `${x.body === nejvic ? '🥇' : medaile[Math.min(i, 3)]} ${x.jmeno}`), h('strong', {}, `${bodu(x.body)}`)))),
      tabulkaTurnaje(h, turnaj),
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start() }, '↺ Hrát znovu'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.ukazNastaveni() }, 'Změnit nastavení')));
  }

  ukazPolozku(p) {
    this.uklid();
    if (this.rezim === 'kde') {
      this.nakresliKde(p, null);
      return;
    }
    const puvodni = this.cil;
    this.cil = p;
    if (STATNI.has(this.nastaveni.tema)) {
      this.oznac(p, 'cil');
      this.pulz(p);
      this.api.priletNa(p.id, 5.5, 1);
    } else this.zvyrazniCil();
    this.cil = puvodni;
  }

  // ------------------------------------------------------------ zvýraznění na mapě
  oznac(p, stav, ms = 0) {
    const zdroj = this.tema.zdroj;
    if (!zdroj) return;
    for (const id of p.ids || [p.id]) this.oznacId(zdroj, id, stav, ms);
  }

  oznacFeature(f, stav, ms) {
    const zdroj = this.tema.zdroj;
    const tema = this.nastaveni.tema;
    if (!zdroj) return;
    // Řeky jsou v datech po úsecích – obarvit všechny úseky se stejným jménem, které jsou zrovna vidět.
    if (tema === 'reky' || tema === 'cz_reky') {
      const ids = new Set(this.map.querySourceFeatures(zdroj).filter((x) => x.properties.name === f.properties.name).map((x) => x.id ?? x.properties.rid));
      if (!ids.size) ids.add(f.id);
      for (const id of ids) this.oznacId(zdroj, id, stav, ms);
      return;
    }
    this.oznacId(zdroj, f.id ?? f.properties.id, stav, ms);
  }

  oznacId(zdroj, id, stav, ms) {
    if (id == null) return;
    this.map.setFeatureState({ source: zdroj, id }, { kviz: stav });
    this.oznaceno.push([zdroj, id]);
    if (ms) {
      setTimeout(() => {
        if (this.map.getFeatureState({ source: zdroj, id })?.kviz === stav) this.map.removeFeatureState({ source: zdroj, id }, 'kviz');
      }, ms);
    }
  }

  // Pulzující kroužek – i malý stát nebo město je na glóbu hned vidět.
  pulz(p) {
    this.znacka?.remove();
    const [w, s, e, n] = p.bbox || [0, 0, 0, 0];
    const bod = p.bod || [(w + e) / 2, (s + n) / 2];
    // Animace musí být na vnitřním prvku – MapLibre polohuje značku přes `transform` vnějšího prvku.
    const obal = h('div', { class: 'kviz-pulz-obal', 'aria-hidden': 'true' }, h('div', { class: 'kviz-pulz' }));
    this.znacka = new maplibregl.Marker({ element: obal }).setLngLat(bod).addTo(this.map);
  }

  uklid() {
    this.audio?.pause();
    this.audio = null;
    for (const [source, id] of this.oznaceno) this.map.removeFeatureState({ source, id }, 'kviz');
    this.oznaceno = [];
    this.map.getSource('kviz-pomoc')?.setData({ type: 'FeatureCollection', features: [] });
    this.znacka?.remove();
    this.znacka = null;
  }
}
