// Změř stín (F064): praktický úkol venku. Dítě změří tyč a její stín, glóbus z toho spočítá, jak vysoko je Slunce,
// a porovná to s výpočtem pro dnešní čas a místo (domov z deníku, jinak Praha).
import { h } from './dom.js?v=8d0538d8';
import { ctiSam } from './hlas.js?v=8d0538d8';

const RAD = Math.PI / 180;
// Výška Slunce nad obzorem ve stupních (zjednodušený astronomický výpočet – na desetiny stupně přesně).
export function vyskaSlunceStupne([lon, lat], t = new Date()) {
  const n = t.getTime() / 864e5 + 2440587.5 - 2451545.0;
  const L = (280.460 + 0.9856474 * n) % 360;
  const g = ((357.528 + 0.9856003 * n) % 360) * RAD;
  const lambda = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * RAD;
  const eps = (23.439 - 0.0000004 * n) * RAD;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda));
  const dec = Math.asin(Math.sin(eps) * Math.sin(lambda));
  const gmst = (((18.697374558 + 24.06570982441908 * n) % 24) + 24) % 24;
  const H = (gmst * 15 + lon) * RAD - ra;
  return Math.asin(Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos(H)) / RAD;
}
// Výška Slunce z naměřené tyče a stínu.
export const uhelZeStinu = (vyska, stin) => Math.atan2(vyska, stin) / RAD;

const PRAHA = { n: 'Praha', bod: [14.42, 50.087] };
const cas = (d) => d.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });

// Obrázek: tyč, stín a paprsek Slunce s úhlem.
function obrazek(uhel) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 220 120');
  svg.setAttribute('class', 'stin-obrazek');
  svg.setAttribute('aria-hidden', 'true');
  const u = Math.max(8, Math.min(80, uhel || 35)) * RAD;
  const vyska = 70;
  const stin = Math.min(180, vyska / Math.tan(u));
  const x0 = 20 + Math.min(180, stin);
  svg.innerHTML = `<line x1="10" y1="100" x2="210" y2="100" stroke="#8a6d3b" stroke-width="3"/>`
    + `<line x1="${x0}" y1="100" x2="${x0}" y2="${100 - vyska}" stroke="#ffd166" stroke-width="5" stroke-linecap="round"/>`
    + `<line x1="${x0 - stin}" y1="100" x2="${x0}" y2="100" stroke="#333" stroke-width="7" stroke-linecap="round" opacity="0.75"/>`
    + `<line x1="${x0 - stin}" y1="100" x2="${x0 + 40 * Math.cos(u)}" y2="${100 - vyska - 40 * Math.sin(u)}" stroke="#ffb703" stroke-width="2" stroke-dasharray="4 3"/>`
    + `<text x="${x0 + 44 * Math.cos(u)}" y="${100 - vyska - 44 * Math.sin(u)}" font-size="18">☀️</text>`
    + `<text x="${x0 - stin + 24}" y="95" font-size="11" fill="#ffd166">${Math.round(uhel || 0)}°</text>`;
  return svg;
}

export function otevriMereniStinu({ domov = null } = {}) {
  const misto = domov?.bod ? domov : PRAHA;
  let d = document.getElementById('mereni-stinu');
  if (!d) {
    d = h('dialog', { id: 'mereni-stinu', class: 'dialog dialog-nastroj', 'aria-labelledby': 'mereni-stinu-nadpis' });
    document.body.append(d);
  }
  const vyska = h('input', { type: 'number', min: '1', max: '1000', step: '1', inputmode: 'numeric', class: 'stin-vstup', 'aria-label': 'Výška tyče v centimetrech', placeholder: 'třeba 100' });
  const stin = h('input', { type: 'number', min: '1', max: '5000', step: '1', inputmode: 'numeric', class: 'stin-vstup', 'aria-label': 'Délka stínu v centimetrech', placeholder: 'třeba 150' });
  const vysledek = h('div', { class: 'stin-vysledek', 'aria-live': 'polite' });
  const spocitej = () => {
    const v = Number(vyska.value);
    const s = Number(stin.value);
    const ted = new Date();
    const skutecna = vyskaSlunceStupne(misto.bod, ted);
    if (!(v > 0) || !(s > 0)) {
      vysledek.replaceChildren(h('p', {}, 'Napiš obě čísla – jak je tyč vysoká a jak dlouhý je její stín (v centimetrech).'));
      return;
    }
    const nameril = uhelZeStinu(v, s);
    const rozdil = Math.abs(nameril - skutecna);
    const hodnoceni = skutecna < 2 ? 'Slunce je teď moc nízko nebo už zapadlo – měř přes den, když svítí.'
      : rozdil <= 3 ? `🎉 Výborně – liší se jen o ${Math.round(rozdil)}°, skoro přesně!`
        : rozdil <= 8 ? `👍 Dobré měření, liší se o ${Math.round(rozdil)}°.`
          : `🤔 Liší se o ${Math.round(rozdil)}°. Zkus to znovu – stála tyč rovně? Měřil(a) jsi stín až k jeho konci?`;
    const ocekavany = skutecna > 2 ? Math.round(v / Math.tan(skutecna * RAD)) : null;
    const text = `Podle tvého stínu je Slunce ${Math.round(nameril)}° nad obzorem. Podle výpočtu je teď (${cas(ted)}) nad místem ${misto.n} ${Math.round(skutecna)}°. ${hodnoceni}`;
    vysledek.replaceChildren(obrazek(nameril), h('p', {}, text),
      ocekavany ? h('p', { class: 'poznamka' }, `Kdyby bylo měření přesné, měl by stín tvé tyče měřit asi ${ocekavany} cm.`) : '');
    ctiSam(text);
  };
  d.replaceChildren(
    h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', { id: 'mereni-stinu-nadpis' }, '📏 Změř stín'), h('p', {}, 'Jak vysoko je Slunce? Zjistíš to venku s metrem.')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah' },
      h('ol', { class: 'stin-postup' },
        h('li', {}, 'Na slunci postav rovně tyč, hůl nebo deštník (nebo se postav ty) a změř, jak je vysoký.'),
        h('li', {}, 'Změř délku stínu – od paty tyče až k jeho konci.'),
        h('li', {}, 'Napiš obě čísla v centimetrech a klepni na Spočítat.')),
      h('div', { class: 'stin-vstupy' },
        h('label', {}, 'Výška tyče (cm) ', vyska), h('label', {}, 'Délka stínu (cm) ', stin)),
      h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start stin-spocitej', onclick: spocitej }, 'Spočítat ▶')),
      vysledek,
      h('p', { class: 'poznamka' }, `🧭 Tip: v poledne je stín nejkratší a ukazuje ${misto.bod[1] > 23.44 ? 'k severu' : misto.bod[1] < -23.44 ? 'k jihu' : 'podle ročního období k severu nebo k jihu'}. V Česku bývá poledne v zimě kolem 12:00, v létě kvůli letnímu času kolem 13:00. Počítá se pro: ${misto.n}.`)));
  if (!d.open) d.showModal();
  return { spocitej };
}
