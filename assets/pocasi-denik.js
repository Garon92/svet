// Deník počasí (F065): dítě každý den zapíše, jaké je venku počasí – obrázek, teplota a vítr – a vidí přehled
// posledního týdne. Jako pozorování počasí v prvouce. Ukládá se jen v tomhle zařízení (posledních 60 dní).
import { h } from './dom.js?v=4f41d4ac';
import { ctiSam } from './hlas.js?v=4f41d4ac';

const KLIC = 'globus-pocasi-denik';
export const POCASI = [['slunce', '☀️', 'slunečno'], ['polojasno', '⛅', 'polojasno'], ['zatazeno', '☁️', 'zataženo'], ['dest', '🌧️', 'prší'],
  ['bourka', '⛈️', 'bouřka'], ['snih', '❄️', 'sněží'], ['mlha', '🌫️', 'mlha']];
export const VITR = [['bezvetri', '🍃', 'skoro nefouká'], ['vitr', '💨', 'fouká'], ['vichr', '🌪️', 'silný vítr']];
const DNY = ['ne', 'po', 'út', 'st', 'čt', 'pá', 'so'];

export function nactiDenik() {
  try { return JSON.parse(localStorage.getItem(KLIC) || '{}') || {}; } catch { return {}; }
}
export const denKlic = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// Zápis jednoho dne (sloučí se s tím, co už je zapsané); starší než 60 dní se smažou.
export function zapisDen(den, zaznam) {
  const d = nactiDenik();
  d[den] = { ...(d[den] || {}), ...zaznam };
  const klice = Object.keys(d).sort();
  for (const k of klice.slice(0, Math.max(0, klice.length - 60))) delete d[k];
  try { localStorage.setItem(KLIC, JSON.stringify(d)); } catch { /* plné úložiště */ }
  return d[den];
}
// Posledních n dní (od nejstaršího) – i dny bez zápisu, ať je vidět, kdy se zapomnělo.
export function posledniDny(n = 7, od = new Date()) {
  const d = nactiDenik();
  return Array.from({ length: n }, (_, i) => {
    const den = new Date(od.getFullYear(), od.getMonth(), od.getDate() - (n - 1 - i));
    return { den, klic: denKlic(den), zaznam: d[denKlic(den)] || null };
  });
}
// Krátké shrnutí týdne: kolikrát jaké počasí a nejteplejší a nejchladnější den.
export function shrnutiTydne(dny) {
  const zapsane = dny.filter((x) => x.zaznam?.pocasi);
  if (!zapsane.length) return 'Zatím tu není žádný zápis – začni dneškem!';
  const pocty = POCASI.map(([k, ikona, nazev]) => [ikona, nazev, zapsane.filter((x) => x.zaznam.pocasi === k).length]).filter((x) => x[2]);
  const teploty = zapsane.map((x) => x.zaznam.teplota).filter((t) => typeof t === 'number');
  const casti = [`Zapsáno ${zapsane.length} ${zapsane.length === 1 ? 'den' : zapsane.length < 5 ? 'dny' : 'dní'} ze 7: ${pocty.map(([ik, n, p]) => `${ik} ${n} ${p}×`).join(', ')}.`];
  if (teploty.length) casti.push(`Nejtepleji ${Math.max(...teploty)} °C, nejchladněji ${Math.min(...teploty)} °C.`);
  return casti.join(' ');
}

export function otevriDenikPocasi() {
  let d = document.getElementById('pocasi-denik');
  if (!d) {
    d = h('dialog', { id: 'pocasi-denik', class: 'dialog dialog-nastroj', 'aria-labelledby': 'pocasi-denik-nadpis' });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    document.body.append(d);
  }
  const vykresli = () => {
    const dnes = denKlic();
    const z = nactiDenik()[dnes] || {};
    const volba = (seznam, klic, popis) => h('div', { class: 'kviz-volby pocasi-volby', role: 'radiogroup', 'aria-label': popis },
      ...seznam.map(([k, ikona, nazev]) => h('button', {
        type: 'button', role: 'radio', class: 'kviz-volba pocasi-volba', 'data-hodnota': k, 'aria-checked': String(z[klic] === k),
        onclick: () => { zapisDen(dnes, { [klic]: k }); vykresli(); ctiSam(nazev); },
      }, h('span', { class: 'pocasi-ikona', 'aria-hidden': 'true' }, ikona), nazev)));
    const teplota = typeof z.teplota === 'number' ? z.teplota : null;
    const nastavTeplotu = (t) => { zapisDen(dnes, { teplota: Math.max(-30, Math.min(45, t)) }); vykresli(); };
    const dny = posledniDny(7);
    d.replaceChildren(
      h('div', { class: 'dialog-hlava' },
        h('div', {}, h('h2', { id: 'pocasi-denik-nadpis' }, '🌦️ Deník počasí'), h('p', {}, 'Podívej se z okna a zapiš, jaké je dnes počasí.')),
        h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
      h('div', { class: 'nastroj-obsah' },
        h('h3', {}, 'Jaké je dnes počasí?'), volba(POCASI, 'pocasi', 'Počasí'),
        h('h3', {}, 'Kolik je stupňů?'),
        h('div', { class: 'pocasi-teplota' },
          h('button', { type: 'button', class: 'tlacitko-sekundarni pocasi-minus', 'aria-label': 'O stupeň méně', onclick: () => nastavTeplotu((teplota ?? 10) - 1) }, '−'),
          h('output', { class: 'pocasi-stupne', 'aria-live': 'polite' }, teplota === null ? '? °C' : `${teplota} °C`),
          h('button', { type: 'button', class: 'tlacitko-sekundarni pocasi-plus', 'aria-label': 'O stupeň více', onclick: () => nastavTeplotu((teplota ?? 10) + 1) }, '+')),
        h('p', { class: 'poznamka' }, 'Teplotu najdeš na teploměru za oknem – nebo ji odhadni.'),
        h('h3', {}, 'Fouká vítr?'), volba(VITR, 'vitr', 'Vítr'),
        h('h3', {}, 'Posledních 7 dní'),
        h('ol', { class: 'pocasi-tyden' }, ...dny.map(({ den, zaznam }) => {
          const p = POCASI.find((x) => x[0] === zaznam?.pocasi);
          const v = VITR.find((x) => x[0] === zaznam?.vitr);
          return h('li', { class: zaznam ? 'zapsano' : 'prazdne' },
            h('span', { class: 'pocasi-den' }, `${DNY[den.getDay()]} ${den.getDate()}. ${den.getMonth() + 1}.`),
            h('span', { class: 'pocasi-ikona', title: p?.[2] || 'nezapsáno' }, p?.[1] || '·'),
            h('span', {}, typeof zaznam?.teplota === 'number' ? `${zaznam.teplota} °C` : ''),
            h('span', { title: v?.[2] || '' }, v?.[1] || ''));
        })),
        h('p', { class: 'pocasi-shrnuti' }, shrnutiTydne(dny))));
  };
  vykresli();
  if (!d.open) d.showModal();
}
