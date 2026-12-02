// Kam o víkendu (H037): předpověď na sobotu a neděli (Open-Meteo) pro domov z deníku (jinak pro Prahu) a tipy
// na výlet v okolí – když bude pršet, nejdřív pod střechu (muzea, vědecká centra, jeskyně), když bude hezky, ven
// (rozhledny, zoo, skály a hory z tipů na výlet). Vzdálenost je vzdušnou čarou.
import { h } from './dom.js?v=3781b1f1';
import { SADY } from './body-vrstvy.js?v=3781b1f1';
import { SADY2 } from './sady2.js?v=3781b1f1';
import { vzdalenost } from './mereni.js?v=3781b1f1';
import { popisPocasi } from './pocasi.js?v=3781b1f1';

const PRAHA = [14.42, 50.09];
const DNY = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'];
const isoDen = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;

// Nejbližší víkend: ve všední den sobota a neděle, v sobotu dnes a zítra, v neděli jen dnes.
export function dnyVikendu(ted = new Date()) {
  const posun = (n) => { const x = new Date(ted); x.setDate(x.getDate() + n); return x; };
  const d = ted.getDay();
  if (d === 0) return [isoDen(ted)];
  return [isoDen(posun(6 - d)), isoDen(posun(7 - d))];
}

// Počasí ve dnech víkendu; „mokro“, když pravděpodobnost srážek je aspoň 60 % nebo má pršet, sněžit či bouřit.
export function pocasiVikendu(daily, dny) {
  return dny.map((den) => {
    const i = daily?.time?.indexOf(den) ?? -1;
    if (i < 0) return null;
    const [ikona, popis, typ] = popisPocasi(daily.weather_code[i]);
    const srazky = Math.round(daily.precipitation_probability_max?.[i] ?? 0);
    return {
      den, ikona, popis, srazky, teplota: Math.round(daily.temperature_2m_max[i]),
      mokro: srazky >= 60 || ['dest', 'snih', 'bourka', 'prehanky'].includes(typ),
    };
  }).filter(Boolean);
}

// Místa na výlet: [název, bod, ikona, sada vrstvy, pod střechou?] – jeskyně jsou pod zemí, takže i do deště.
export function mistaNaVylet(zoo) {
  const out = [];
  for (const b of SADY2.muzeaDeti?.body || []) out.push([b[0], b[1], b[2], 'muzeaDeti', true]);
  for (const b of SADY.vylety?.body || []) out.push([b[0], b[1], b[2], 'vylety', /jeskyn/i.test(b[0])]);
  for (const b of SADY2.rozhledny?.body || []) out.push([b[0], b[1], b[2], 'rozhledny', false]);
  for (const f of zoo?.features || []) out.push([f.properties.n, f.geometry.coordinates, '🦁', 'zoo', false]);
  return out;
}

// Nejbližší místa ke `bod` – `kolik` pod střechou a `kolik` venku, seřazené podle vzdálenosti.
export function nejblizsi(mista, bod, kolik = 3) {
  const s = mista.map(([nazev, b, ikona, sada, uvnitr]) => ({ nazev, bod: b, ikona, sada, uvnitr, km: vzdalenost(bod, b) })).sort((a, b) => a.km - b.km);
  return { uvnitr: s.filter((x) => x.uvnitr).slice(0, kolik), venku: s.filter((x) => !x.uvnitr).slice(0, kolik) };
}

function okno(id, nadpis, popis, ...obsah) {
  let d = document.getElementById(id);
  if (!d) {
    d = h('dialog', { id, class: 'dialog dialog-nastroj', 'aria-labelledby': `${id}-nadpis` });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    document.body.append(d);
  }
  d.replaceChildren(h('div', { class: 'dialog-hlava' }, h('div', {}, h('h2', { id: `${id}-nadpis` }, nadpis), popis ? h('p', {}, popis) : null),
    h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))), h('div', { class: 'nastroj-obsah' }, ...obsah));
  if (!d.open) d.showModal();
  return d;
}

const km = (x) => (x < 10 ? `${String(Math.round(x * 10) / 10).replace('.', ',')} km` : `${Math.round(x)} km`);

/** api: { domov: [délka, šířka] | null, data(soubor), ukaz(sada, bod) } */
export async function otevriVikend(api = {}) {
  const bod = api.domov || PRAHA;
  const kde = api.domov ? 'tvého domova' : 'Prahy';
  const pocasi = h('div', { class: 'vikend-pocasi' }, h('p', { class: 'poznamka' }, '⏳ Načítám předpověď…'));
  const tipy = h('div', { class: 'vikend-tipy' });
  okno('kam-o-vikendu', '🌤️ Kam o víkendu', `Počasí na víkend a tipy na výlet kousek od ${kde}.`, pocasi, tipy,
    api.domov ? null : h('p', { class: 'poznamka' }, '💡 Nastav si v Deníku domov – tipy pak budou kolem tvého domova.'),
    h('p', { class: 'poznamka' }, 'Počasí: Open-Meteo (CC BY 4.0). Vzdálenost je vzdušnou čarou – autem je to o kus dál.'));
  const zoo = await api.data?.('zoo.json').catch(() => null);
  const { uvnitr, venku } = nejblizsi(mistaNaVylet(zoo), bod);
  const seznam = (nadpis, mista) => h('section', { class: 'vikend-skupina' }, h('h3', {}, nadpis), h('div', { class: 'stitky' },
    ...mista.map((m) => h('button', { type: 'button', class: 'stitek vikend-tip', 'data-sada': m.sada, onclick: () => api.ukaz?.(m.sada, m.bod) }, `${m.ikona} ${m.nazev} · ${km(m.km)}`))));
  let dny = [];
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${bod[1].toFixed(2)}&longitude=${bod[0].toFixed(2)}`
      + '&daily=weather_code,temperature_2m_max,precipitation_probability_max&timezone=Europe%2FPrague&forecast_days=8';
    const r = await fetch(url);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    dny = pocasiVikendu((await r.json()).daily, dnyVikendu());
  } catch { /* bez předpovědi aspoň tipy */ }
  if (dny.length) {
    pocasi.replaceChildren(...dny.map((d) => h('p', { class: 'vikend-den' }, h('strong', {}, `${d.ikona} ${DNY[new Date(`${d.den}T12:00`).getDay()]}: `),
      `${d.popis || 'proměnlivo'}, až ${d.teplota} °C, déšť ${d.srazky} %`)));
  } else pocasi.replaceChildren(h('p', { class: 'poznamka' }, navigator.onLine ? 'Předpověď se teď nepodařilo načíst – tipy jsou i tak.' : '📶 Předpověď počasí potřebuje internet – tipy jsou i tak.'));
  const mokro = dny.some((d) => d.mokro);
  tipy.replaceChildren(...(mokro
    ? [seznam('☔ Bude pršet – co třeba pod střechu:', uvnitr), seznam('🌤️ A kdyby se vyčasilo, ven:', venku)]
    : [seznam(dny.length ? '☀️ Bude hezky – hurá ven:' : '🌳 Ven:', venku), seznam('🏛️ Kdyby přece jen pršelo, pod střechu:', uvnitr)]));
}
