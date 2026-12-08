// Cesta snů (F067): dítě si z karet států poskládá cestu přes víc míst (až 8 zastávek). Glóbus ji nakreslí
// obloukem, spočítá kilometry a jak dlouho by se letělo. Ukládá se jen v tomhle zařízení (ke každému dítěti zvlášť).
import { h, sTvarem } from './dom.js?v=b7674fff';
import { dobaCesty, oblouk, vzdalenost } from './mereni.js?v=b7674fff';
import { ctiSam } from './hlas.js?v=b7674fff';

const KLIC = 'globus-cesta-snu';
export const MAX_ZASTAVEK = 8;
const cislo = new Intl.NumberFormat('cs-CZ');

export function nactiCestu() {
  try { const d = JSON.parse(localStorage.getItem(KLIC) || '[]'); return Array.isArray(d) ? d : []; } catch { return []; }
}
function ulozCestu(z) {
  try { localStorage.setItem(KLIC, JSON.stringify(z.slice(0, MAX_ZASTAVEK))); } catch { /* plné úložiště */ }
}
/** misto = { nazev, bod: [délka, šířka], ikona? } → počet zastávek; 0 = už v cestě je, −1 = cesta je plná. */
export function pridejMisto(misto) {
  const z = nactiCestu();
  if (z.some((x) => x.nazev === misto.nazev)) return 0;
  if (z.length >= MAX_ZASTAVEK) return -1;
  z.push({ nazev: misto.nazev, bod: misto.bod.map((x) => Math.round(x * 1000) / 1000), ikona: misto.ikona || '📍' });
  ulozCestu(z);
  return z.length;
}
export const useky = (z = nactiCestu()) => z.slice(1).map((m, i) => ({ od: z[i], do: m, km: vzdalenost(z[i].bod, m.bod) }));
export const celkemKm = (z = nactiCestu()) => useky(z).reduce((a, u) => a + u.km, 0);

// Čára cesty a očíslované zastávky na glóbu (vrstvy se přidají při prvním použití).
const ZDROJ = 'cesta-snu';
export function nakresliCestu(map, z = nactiCestu()) {
  if (!map) return;
  const data = {
    type: 'FeatureCollection', features: [
      ...useky(z).map((u) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: oblouk(u.od.bod, u.do.bod, 2) } })),
      ...z.map((m, i) => ({ type: 'Feature', properties: { cislo: String(i + 1), nazev: m.nazev }, geometry: { type: 'Point', coordinates: m.bod } })),
    ],
  };
  if (map.getSource(ZDROJ)) { map.getSource(ZDROJ).setData(data); return; }
  map.addSource(ZDROJ, { type: 'geojson', data });
  map.addLayer({ id: 'cesta-snu-cara', type: 'line', source: ZDROJ, filter: ['==', ['geometry-type'], 'LineString'],
    paint: { 'line-color': '#ff9f1c', 'line-width': 3.5, 'line-dasharray': [2, 1.4] } });
  map.addLayer({ id: 'cesta-snu-body', type: 'circle', source: ZDROJ, filter: ['==', ['geometry-type'], 'Point'],
    paint: { 'circle-radius': 11, 'circle-color': '#ff9f1c', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 } });
  map.addLayer({ id: 'cesta-snu-cisla', type: 'symbol', source: ZDROJ, filter: ['==', ['geometry-type'], 'Point'],
    layout: { 'text-field': ['get', 'cislo'], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-allow-overlap': true, 'text-ignore-placement': true },
    paint: { 'text-color': '#1b1b1b' } });
}
export function smazNaMape(map) {
  map?.getSource(ZDROJ)?.setData({ type: 'FeatureCollection', features: [] });
}

/** api: { map, priletNa(bbox) } */
export function otevriCestuSnu(api = {}) {
  let d = document.getElementById('cesta-snu');
  if (!d) {
    d = h('dialog', { id: 'cesta-snu', class: 'dialog dialog-nastroj', 'aria-labelledby': 'cesta-snu-nadpis' });
    document.body.append(d);
  }
  const vykresli = () => {
    const z = nactiCestu();
    const us = useky(z);
    const km = celkemKm(z);
    const posun = (i, o) => { const n = nactiCestu(); const [x] = n.splice(i, 1); n.splice(i + o, 0, x); ulozCestu(n); vykresli(); nakresliCestu(api.map); };
    const odeber = (i) => { const n = nactiCestu(); n.splice(i, 1); ulozCestu(n); vykresli(); nakresliCestu(api.map); };
    d.replaceChildren(
      h('div', { class: 'dialog-hlava' },
        h('div', {}, h('h2', { id: 'cesta-snu-nadpis' }, '✈️ Cesta snů'), h('p', {}, 'Kam by ses vydal(a)? Přidávej místa z karty státu tlačítkem „✈️ Do cesty snů“.')),
        h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
      h('div', { class: 'nastroj-obsah' },
        z.length ? h('ol', { class: 'cesta-snu-seznam' }, ...z.map((m, i) => h('li', {},
          h('span', { class: 'cesta-snu-cislo' }, String(i + 1)), h('strong', {}, `${m.ikona} ${m.nazev}`),
          i > 0 ? h('small', {}, ` · ${cislo.format(Math.round(us[i - 1].km / 10) * 10)} km`) : h('small', {}, ' · start'),
          h('span', { class: 'cesta-snu-tlacitka' },
            h('button', { type: 'button', class: 'tlacitko-sekundarni', 'aria-label': `Posunout ${m.nazev} dřív`, disabled: i === 0, onclick: () => posun(i, -1) }, '↑'),
            h('button', { type: 'button', class: 'tlacitko-sekundarni', 'aria-label': `Posunout ${m.nazev} později`, disabled: i === z.length - 1, onclick: () => posun(i, 1) }, '↓'),
            h('button', { type: 'button', class: 'tlacitko-sekundarni cesta-snu-odebrat', 'aria-label': `Odebrat ${m.nazev}`, onclick: () => odeber(i) }, '✕')))))
          : h('p', { class: 'poznamka' }, 'Zatím je cesta prázdná. Otevři kartu státu, třeba Francie, a klepni na „✈️ Do cesty snů“.'),
        z.length > 1 ? h('p', { class: 'cesta-snu-souhrn' },
          `Celkem ${cislo.format(Math.round(km / 10) * 10)} km – letadlem asi ${dobaCesty(km).letadlo} (bez přestupů).`,
          km > 40_075 ? ' To je víc než jednou kolem celé Země!' : km > 20_000 ? ' To je víc než půlka cesty kolem Země!' : km > 17_000 ? ' To je skoro půlka cesty kolem Země!' : '') : null,
        h('div', { class: 'kviz-tlacitka' },
          z.length > 1 ? h('button', { type: 'button', class: 'tlacitko-start cesta-snu-ukazat', onclick: () => {
            nakresliCestu(api.map);
            const lon = z.map((m) => m.bod[0]);
            const lat = z.map((m) => m.bod[1]);
            api.priletNa?.([Math.min(...lon), Math.min(...lat), Math.max(...lon), Math.max(...lat)]);
            d.close();
            ctiSam(`Cesta snů má ${sTvarem(z.length, 'zastávku', 'zastávky', 'zastávek')} a ${Math.round(km / 100) * 100} kilometrů.`);
          } }, '🗺️ Ukázat na glóbu') : null,
          // Smazat celou cestu až na druhé klepnutí – ať o ni dítě nepřijde omylem.
          z.length ? h('button', { type: 'button', class: 'tlacitko-sekundarni cesta-snu-smazat', onclick: (e) => {
            const b = e.currentTarget;
            if (b.dataset.potvrdit !== '1') {
              b.dataset.potvrdit = '1';
              b.textContent = '🗑️ Opravdu? Klepni znovu';
              setTimeout(() => { if (b.isConnected) { b.dataset.potvrdit = ''; b.textContent = '🗑️ Začít znovu'; } }, 3000);
              return;
            }
            ulozCestu([]);
            smazNaMape(api.map);
            vykresli();
          } }, '🗑️ Začít znovu') : null)));
  };
  vykresli();
  if (!d.open) d.showModal();
}
