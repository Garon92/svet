// Kalkulačka letu přes časová pásma: „Když odletíme z Prahy v 10:00, kolik bude hodin v Tokiu, až přistaneme?“
// Doba letu se odhadne podle vzdálenosti (850 km/h + půl hodiny na vzlet a přistání).
import { h } from './dom.js?v=d7b2d24b';
import { ctiSam } from './hlas.js?v=d7b2d24b';

export const MESTA_CASU = [
  ['Praha', 50.08, 14.42, 'Europe/Prague'], ['Londýn', 51.51, -0.13, 'Europe/London'], ['Lisabon', 38.72, -9.14, 'Europe/Lisbon'],
  ['Reykjavík', 64.15, -21.9, 'Atlantic/Reykjavik'], ['Moskva', 55.75, 37.62, 'Europe/Moscow'], ['Istanbul', 41.01, 28.98, 'Europe/Istanbul'],
  ['Káhira', 30.04, 31.24, 'Africa/Cairo'], ['Nairobi', -1.29, 36.82, 'Africa/Nairobi'], ['Kapské Město', -33.92, 18.42, 'Africa/Johannesburg'],
  ['Dubaj', 25.2, 55.27, 'Asia/Dubai'], ['Dillí', 28.61, 77.21, 'Asia/Kolkata'], ['Bangkok', 13.75, 100.5, 'Asia/Bangkok'],
  ['Peking', 39.9, 116.4, 'Asia/Shanghai'], ['Tokio', 35.69, 139.69, 'Asia/Tokyo'], ['Sydney', -33.87, 151.21, 'Australia/Sydney'],
  ['Auckland', -36.85, 174.76, 'Pacific/Auckland'], ['Honolulu', 21.31, -157.86, 'Pacific/Honolulu'], ['Los Angeles', 34.05, -118.24, 'America/Los_Angeles'],
  ['Mexiko', 19.43, -99.13, 'America/Mexico_City'], ['New York', 40.71, -74, 'America/New_York'], ['Rio de Janeiro', -22.9, -43.2, 'America/Sao_Paulo'],
  ['Buenos Aires', -34.6, -58.38, 'America/Argentina/Buenos_Aires'],
];
const RAD = Math.PI / 180;
export function vzdalenostKm([la1, lo1], [la2, lo2]) {
  const d = Math.sin(((la2 - la1) * RAD) / 2) ** 2 + Math.cos(la1 * RAD) * Math.cos(la2 * RAD) * Math.sin(((lo2 - lo1) * RAD) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(d));
}
export const dobaLetu = (km) => km / 850 + 0.5;

// Místní datum a čas v pásmu jako celé minuty (bere v úvahu letní čas).
function mistniMinuty(tz, okamzik) {
  const casti = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
    .formatToParts(okamzik).filter((p) => p.type !== 'literal').map((p) => [p.type, Number(p.value)]));
  return Date.UTC(casti.year, casti.month - 1, casti.day, casti.hour, casti.minute) / 60000;
}
// Kolik minut je pásmo před UTC. Vteřiny se zahazují na obou stranách, jinak by rozdíl nevyšel na celé minuty.
const posunMinut = (tz, okamzik) => mistniMinuty(tz, okamzik) - Math.floor(okamzik.getTime() / 60000);

/** Spočítá přílet: odlet v hodina:minuta místního času odletového města (dnes). */
export function spocitejLet(z, kam, hodina, minuta) {
  const ted = new Date();
  // Odlet dnes v zadaný místní čas; „dnes“ podle kalendáře odletového města, na druhém konci světa může být jiný den.
  const pulnoc = Math.floor(mistniMinuty(z[3], ted) / 1440) * 1440;
  const odletUtc = new Date((pulnoc + hodina * 60 + minuta - posunMinut(z[3], ted)) * 60000);
  const km = vzdalenostKm([z[1], z[2]], [kam[1], kam[2]]);
  const minut = Math.round(dobaLetu(km) * 60);
  const prilet = new Date(odletUtc.getTime() + minut * 60000);
  const rozdil = (posunMinut(kam[3], prilet) - posunMinut(z[3], odletUtc)) / 60;
  const fmt = (d, tz) => d.toLocaleString('cs-CZ', { timeZone: tz, weekday: 'long', hour: '2-digit', minute: '2-digit' });
  const denOdlet = new Intl.DateTimeFormat('en-CA', { timeZone: z[3] }).format(odletUtc);
  const denPrilet = new Intl.DateTimeFormat('en-CA', { timeZone: kam[3] }).format(prilet);
  const posunDne = Math.round((Date.parse(denPrilet) - Date.parse(denOdlet)) / 86400000);
  return { km, minut, odlet: fmt(odletUtc, z[3]), prilet: fmt(prilet, kam[3]), rozdil, posunDne };
}

export function otevriLetovyCas() {
  let d = document.getElementById('letovy-cas');
  if (!d) {
    d = h('dialog', { id: 'letovy-cas', class: 'dialog dialog-nastroj', 'aria-labelledby': 'letovy-cas-nadpis' });
    document.body.append(d);
  }
  const volba = (vychozi) => h('select', { class: 'tema-vyber' }, ...MESTA_CASU.map((m, i) => h('option', { value: i, selected: m[0] === vychozi }, m[0])));
  const odkud = volba('Praha');
  const kam = volba('Tokio');
  const cas = h('input', { type: 'time', value: '10:00', class: 'tema-vyber', 'aria-label': 'Čas odletu' });
  const vysledek = h('div', { class: 'letovy-vysledek', 'aria-live': 'polite' });
  const spocitej = () => {
    const [hh, mm] = (cas.value || '10:00').split(':').map(Number);
    const z = MESTA_CASU[odkud.value];
    const k = MESTA_CASU[kam.value];
    if (z === k) { vysledek.textContent = 'Vyber dvě různá města.'; return; }
    const r = spocitejLet(z, k, hh, mm);
    const o = Math.abs(r.rozdil);
    const slovo = o === 1 ? 'hodinu' : o < 5 || !Number.isInteger(o) ? 'hodiny' : 'hodin';
    const rozdil = o === 0 ? 'mají stejný čas jako' : `mají o ${String(o).replace('.', ',')} ${slovo} ${r.rozdil > 0 ? 'víc' : 'míň'} než`;
    const text = `✈️ Let ${z[0]} → ${k[0]} je dlouhý asi ${Math.round(r.km / 100) * 100} km a trvá asi ${Math.floor(r.minut / 60)} h ${r.minut % 60} min. Odlet: ${r.odlet} (${z[0]}). Přílet: ${r.prilet} místního času${r.posunDne > 0 ? ' – to už je další den!' : r.posunDne < 0 ? ' – ještě předchozího dne!' : '.'} V ${k[0] === 'Praha' ? 'Praze' : 'cíli'} ${rozdil} v ${z[0] === 'Praha' ? 'Praze' : 'místě odletu'}.`;
    vysledek.textContent = text;
    ctiSam(text, { zpozdeni: 200 });
  };
  for (const el of [odkud, kam, cas]) el.addEventListener('change', spocitej);
  d.replaceChildren(
    h('div', { class: 'dialog-hlava' },
      h('h2', { id: 'letovy-cas-nadpis' }, '🕐 Let přes časová pásma'),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah' },
      h('div', { class: 'letovy-formular' }, h('label', {}, 'Odkud ', odkud), h('label', {}, 'Kam ', kam), h('label', {}, 'Odlet v ', cas)),
      vysledek,
      h('p', { class: 'poznamka' }, 'Země se točí – na východě je dřív ráno. Proto když letíš na východ, hodiny se posunou dopředu, a když na západ, můžeš přiletět „dřív, než jsi odletěl“.')));
  spocitej();
  if (!d.open) d.showModal();
}
