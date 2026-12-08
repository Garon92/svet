// Dnes večer na obloze: co uvidíš z místa, kde jsi (podle „Kde jsem?“), jinak z Prahy – kdy se setmí, které
// planety svítí a kde, Měsíc a jeho fáze na měsíc dopředu, přelety vesmírné stanice ISS (kdy, odkud kam, jak vysoko)
// a nejbližší zatmění Slunce a Měsíce. Počítá se v zařízení (astronomy-engine a satellite.js, obojí MIT);
// z internetu se stahuje jen dráha ISS (wheretheiss.at) – poloha pozorovatele se nikam neposílá.
import { h } from './dom.js?v=d3009a58';

const RAD = Math.PI / 180;
let astroP = null;
export function nactiAstronomy() {
  astroP ||= new Promise((ok, chyba) => {
    if (window.Astronomy) {
      ok(window.Astronomy);
      return;
    }
    const s = document.createElement('script');
    s.src = 'assets/vendor/astronomy/astronomy.browser.min.js';
    s.onload = () => ok(window.Astronomy);
    s.onerror = (e) => {
      astroP = null;
      chyba(e);
    };
    document.head.append(s);
  });
  return astroP;
}

const PLANETY = [['Venus', 'Venuše', 'nejjasnější „hvězda“ – svítí bíle'], ['Jupiter', 'Jupiter', 'jasný, bílý a klidně svítí'],
  ['Mars', 'Mars', 'načervenalý'], ['Saturn', 'Saturn', 'nažloutlý; dalekohledem uvidíš prstence'], ['Mercury', 'Merkur', 'těžko k nalezení – je blízko Slunce']];
const STRANY = ['na severu', 'na severovýchodě', 'na východě', 'na jihovýchodě', 'na jihu', 'na jihozápadě', 'na západě', 'na severozápadě'];
const strana = (az) => STRANY[Math.round((((az % 360) + 360) % 360) / 45) % 8];
const vyska = (alt) => (alt < 15 ? 'nízko nad obzorem' : alt < 45 ? 'v půlce cesty k nejvyššímu bodu oblohy' : 'vysoko na obloze');
const cas = (d) => d.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });
const datum = (d) => d.toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'numeric' });
const datumRok = (d) => d.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' });
const FAZE = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'];
export const fazeEmoji = (uhel) => FAZE[Math.round((((uhel % 360) + 360) % 360) / 45) % 8];
const fazeNazev = (u) => (u < 12 || u >= 348 ? 'nov – Měsíc není vidět' : u < 80 ? 'dorůstající srpek' : u < 100 ? 'první čtvrť' : u < 168 ? 'dorůstá'
  : u < 192 ? 'úplněk' : u < 260 ? 'couvá' : u < 280 ? 'poslední čtvrť' : 'couvající srpek');
const CTVRTE = ['🌑 nov', '🌓 první čtvrť', '🌕 úplněk', '🌗 poslední čtvrť'];
const DRUH_SLUNCE = { partial: 'částečné', annular: 'prstencové', total: 'úplné' };
const DRUH_MESICE = { penumbral: 'polostínové (skoro neznatelné)', partial: 'částečné', total: 'úplné – Měsíc zčervená' };

function poloha(A, telo, cas2, pozorovatel) {
  const eq = A.Equator(telo, cas2, pozorovatel, true, true);
  return A.Horizon(cas2, pozorovatel, eq.ra, eq.dec, 'normal');
}

// Planety nad obzorem v daném čase (nejjasnější první).
function planety(A, pozorovatel, cas2) {
  const out = [];
  for (const [telo, nazev, popis] of PLANETY) {
    const hor = poloha(A, telo, cas2, pozorovatel);
    if (hor.altitude > 7) out.push({ nazev, popis, alt: hor.altitude, az: hor.azimuth, jas: A.Illumination(telo, cas2).mag });
  }
  return out.sort((a, b) => a.jas - b.jas);
}

// Přelety ISS na 3 dny dopředu: stanice nad 15° a vidět je (pozorovatel ve tmě, ISS na slunci).
async function preletyIss(A, pozorovatel) {
  const sat = await import('./vendor/satellite/satelit.js');
  const r = await fetch('https://api.wheretheiss.at/v1/satellites/25544/tles');
  if (!r.ok) throw new Error(`TLE ${r.status}`);
  const { line1, line2 } = await r.json();
  const satrec = sat.twoline2satrec(line1, line2);
  const misto = { latitude: pozorovatel.latitude * RAD, longitude: pozorovatel.longitude * RAD, height: 0.3 };
  const prelety = [];
  let pas = null;
  const zacatek = Date.now();
  for (let t = zacatek; t < zacatek + 3 * 86_400_000 && prelety.length < 5; t += 20_000) {
    const d = new Date(t);
    const pv = sat.propagate(satrec, d);
    if (!pv?.position) continue;
    const pohled = sat.ecfToLookAngles(misto, sat.eciToEcf(pv.position, sat.gstime(d)));
    const elev = pohled.elevation / RAD;
    if (elev > 10) {
      pas ||= { zacatek: d, odkud: pohled.azimuth / RAD, max: 0, vidět: false };
      if (elev > pas.max) Object.assign(pas, { max: elev, tMax: d });
      Object.assign(pas, { konec: d, kam: pohled.azimuth / RAD });
      if (!pas.vidět) {
        const naSlunci = sat.shadowFraction(sat.sunPos(sat.jday(d)).rsun, pv.position) < 0.5;
        if (naSlunci && poloha(A, 'Sun', A.MakeTime(d), pozorovatel).altitude < -6) pas.vidět = true;
      }
    } else if (pas) {
      if (pas.max >= 15 && pas.vidět) prelety.push(pas);
      pas = null;
    }
  }
  return prelety.slice(0, 4);
}

function zatmeni(A, pozorovatel) {
  const ted = A.MakeTime(new Date());
  const slunecni = [];
  let z = A.SearchLocalSolarEclipse(ted, pozorovatel);
  for (let i = 0; i < 8 && z && slunecni.length < 2; i += 1) {
    if (z.peak.altitude > 0) slunecni.push(z);
    z = A.NextLocalSolarEclipse(z.peak.time, pozorovatel);
  }
  const mesicni = [];
  let m = A.SearchLunarEclipse(ted);
  for (let i = 0; i < 10 && m && mesicni.length < 2; i += 1) {
    if (m.kind !== 'penumbral' && poloha(A, 'Moon', m.peak, pozorovatel).altitude > 0) mesicni.push(m);
    m = A.NextLunarEclipse(m.peak);
  }
  return { slunecni, mesicni };
}

const SCHEMA = `<svg viewBox="0 0 320 120" role="img" aria-label="Zatmění Slunce a Měsíce: Slunce, Měsíc a Země v jedné řadě">
  <defs><radialGradient id="nebe-slunce"><stop offset="0" stop-color="#fff3b0"/><stop offset="1" stop-color="#ffb02e"/></radialGradient></defs>
  <circle cx="34" cy="34" r="22" fill="url(#nebe-slunce)"/><circle cx="150" cy="34" r="6" fill="#c8c8c8"/><circle cx="270" cy="34" r="16" fill="#4f86d8"/>
  <path d="M150 28 L270 31 L270 37 L150 40 Z" fill="rgba(0,0,0,0.55)"/>
  <text x="160" y="64" fill="#e8eef8" font-size="11" text-anchor="middle">Zatmění Slunce: Měsíc zakryje Slunce</text>
  <circle cx="34" cy="96" r="12" fill="url(#nebe-slunce)"/><circle cx="170" cy="96" r="14" fill="#4f86d8"/><circle cx="276" cy="96" r="6" fill="#b5553a"/>
  <path d="M170 82 L290 90 L290 102 L170 110 Z" fill="rgba(0,0,0,0.45)"/>
  <text x="160" y="118" fill="#e8eef8" font-size="11" text-anchor="middle">Zatmění Měsíce: Měsíc je ve stínu Země</text>
</svg>`;

function dialog() {
  let d = document.getElementById('nebe');
  if (d) return d;
  d = h('dialog', { id: 'nebe', class: 'dialog dialog-nebe', 'aria-labelledby': 'nebe-nadpis' },
    h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', { id: 'nebe-nadpis' }, '🌙 Dnes večer na obloze'), h('p', { class: 'nebe-misto' })),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nebe-obsah' }));
  document.body.append(d);
  return d;
}

/** bod = [délka, šířka] pozorovatele, kde = „z Prahy“ / „z místa, kde jsi“ */
export async function otevriNebe({ bod, kde }) {
  const d = dialog();
  const obsah = d.querySelector('.nebe-obsah');
  d.querySelector('.nebe-misto').textContent = `Co uvidíš ${kde} (počítá se v tomhle zařízení). Nikdy se nedívej přímo do Slunce!`;
  obsah.replaceChildren(h('p', { class: 'poznamka' }, 'Počítám, kde co na obloze je…'));
  if (!d.open) d.showModal();
  let A;
  try {
    A = await nactiAstronomy();
  } catch {
    obsah.replaceChildren(h('p', {}, 'Výpočet se nenačetl – zkus to znovu s připojením k internetu.'));
    return;
  }
  const pozorovatel = new A.Observer(bod[1], bod[0], 250);
  const ted = new Date();
  const poledne = new Date(ted);
  poledne.setHours(12, 0, 0, 0);
  const zapad = A.SearchRiseSet('Sun', pozorovatel, -1, poledne, 1);
  // Bez západu Slunce je buď polární den (Slunce pořád nad obzorem), nebo polární noc (pořád pod ním).
  const polarniDen = !zapad && poloha(A, 'Sun', A.MakeTime(poledne), pozorovatel).altitude > 0;
  const tma = A.SearchAltitude('Sun', pozorovatel, -1, poledne, 1, -6);
  // Večer: chvíli po setmění (nebo hned, když už je tma), ráno: chvíli před rozedněním.
  const vecer = new Date(Math.max(ted.getTime(), (tma?.date?.getTime() || ted.getTime()) + 45 * 60_000));
  const svitani = A.SearchAltitude('Sun', pozorovatel, +1, vecer, 1, -6);
  const rano = svitani ? new Date(svitani.date.getTime() - 45 * 60_000) : null;
  const vecerni = planety(A, pozorovatel, A.MakeTime(vecer));
  const ranni = rano ? planety(A, pozorovatel, A.MakeTime(rano)).filter((p) => !vecerni.some((v) => v.nazev === p.nazev)) : [];
  const uhel = A.MoonPhase(vecer);
  const mesic = poloha(A, 'Moon', A.MakeTime(vecer), pozorovatel);
  const osvetleni = Math.round(A.Illumination('Moon', vecer).phase_fraction * 100);
  const vychodMesice = A.SearchRiseSet('Moon', pozorovatel, +1, ted, 1);
  const planetaRadek = (p) => h('li', {}, h('strong', {}, p.nazev), ` – ${strana(p.az)}, ${vyska(p.alt)}. ${p.popis[0].toUpperCase()}${p.popis.slice(1)}.`);

  // Fáze Měsíce na 30 dní (každý večer ve 21 h) a nejbližší čtvrti.
  const dny = [];
  for (let i = 0; i < 30; i += 1) {
    const den = new Date(ted);
    den.setDate(den.getDate() + i);
    den.setHours(21, 0, 0, 0);
    dny.push(h('div', { class: `nebe-den${i === 0 ? ' dnes' : ''}`, title: fazeNazev(A.MoonPhase(den)) },
      h('span', { class: 'nebe-faze', 'aria-hidden': 'true' }, fazeEmoji(A.MoonPhase(den))), h('small', {}, i === 0 ? 'dnes' : `${den.getDate()}.`)));
  }
  const ctvrte = [];
  let q = A.SearchMoonQuarter(ted);
  for (let i = 0; i < 4 && q; i += 1) {
    ctvrte.push(h('li', {}, `${CTVRTE[q.quarter]}: ${datum(q.time.date)} v ${cas(q.time.date)}`));
    q = A.NextMoonQuarter(q);
  }
  const { slunecni, mesicni } = zatmeni(A, pozorovatel);
  const iss = h('div', {}, h('p', { class: 'poznamka' }, 'Počítám přelety vesmírné stanice…'));

  obsah.replaceChildren(
    h('section', { class: 'nebe-cast' }, h('h3', {}, '🌇 Kdy se setmí'),
      h('p', {}, zapad ? `Slunce zapadá v ${cas(zapad.date)}${tma ? `, tma je asi od ${cas(tma.date)}` : ''}.` : polarniDen ? 'Dnes Slunce nezapadá (polární den).' : 'Dnes Slunce vůbec nevyjde (polární noc) – tma je celý den, nanejvýš kolem poledne trochu svítá.')),
    h('section', { class: 'nebe-cast' }, h('h3', {}, `🪐 Planety večer (kolem ${cas(vecer)})`),
      vecerni.length ? h('ul', {}, ...vecerni.map(planetaRadek)) : h('p', {}, 'Večer teď nad obzorem žádná jasná planeta není.'),
      ranni.length ? h('p', { class: 'poznamka' }, `Ráno před rozedněním (kolem ${cas(rano)}) uvidíš i: ${ranni.map((p) => `${p.nazev} ${strana(p.az)}`).join(', ')}.`) : null,
      h('p', { class: 'poznamka' }, 'Planety poznáš tak, že nemrkají jako hvězdy – svítí klidně.')),
    h('section', { class: 'nebe-cast' }, h('h3', {}, `${fazeEmoji(uhel)} Měsíc: ${fazeNazev(uhel)}`),
      h('p', {}, mesic.altitude > 0
        ? `Večer je ${strana(mesic.azimuth)}, ${vyska(mesic.altitude)}; osvětlený z ${osvetleni} %.`
        : `Večer je pod obzorem${vychodMesice ? ` – vyjde v ${cas(vychodMesice.date)}` : ''}; osvětlený z ${osvetleni} %.`),
      h('div', { class: 'nebe-dny', role: 'list', 'aria-label': 'Fáze Měsíce na 30 dní' }, ...dny),
      h('ul', { class: 'nebe-ctvrte' }, ...ctvrte)),
    h('section', { class: 'nebe-cast' }, h('h3', {}, '🛰️ Vesmírná stanice ISS'), iss),
    h('section', { class: 'nebe-cast' }, h('h3', {}, '🌘 Zatmění, která odsud uvidíš'),
      h('div', { class: 'nebe-schema', innerHTML: SCHEMA }),
      h('ul', {},
        ...slunecni.map((z) => h('li', {}, `☀️ ${DRUH_SLUNCE[z.kind] || ''} zatmění Slunce – ${datumRok(z.peak.time.date)} v ${cas(z.peak.time.date)}, zakryto ${Math.round(z.obscuration * 100)} % Slunce. Jen se speciálními brýlemi!`)),
        ...mesicni.map((m) => h('li', {}, `🌕 ${DRUH_MESICE[m.kind] || ''} zatmění Měsíce – ${datumRok(m.peak.date)} v ${cas(m.peak.date)}.`))),
      !slunecni.length && !mesicni.length ? h('p', {}, 'V nejbližších letech odsud žádné zatmění vidět nebude.') : null));

  preletyIss(A, pozorovatel).then((prelety) => {
    iss.replaceChildren(prelety.length
      ? h('ul', {}, ...prelety.map((p) => h('li', {}, h('strong', {}, `${datum(p.zacatek)} v ${cas(p.zacatek)}`),
        ` – objeví se ${strana(p.odkud)}, nejvýš ${Math.round(p.max)}° nad obzorem, zmizí ${strana(p.kam)} (asi ${Math.max(1, Math.round((p.konec - p.zacatek) / 60_000))} min).`)))
      : h('p', {}, 'V příštích třech dnech ISS odsud večer ani ráno vidět nebude.'),
    h('p', { class: 'poznamka' }, 'ISS vypadá jako jasná hvězda, která rychle a klidně pluje přes oblohu – nebliká jako letadlo.'));
  }).catch(() => {
    iss.replaceChildren(h('p', {}, 'Dráha ISS se teď nenačetla (potřebuje internet).'));
  });
}
