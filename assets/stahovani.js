// Mapy ke stažení: tiskové mapy (PNG ve vysokém rozlišení a PDF na A4) podle oblastí z mapy/katalog.json,
// zvětšený náhled a „Ukázat na glóbu“. Modul se načte až při prvním otevření (z app.js).
import { $, h } from './dom.js?v=3680b01a';

const NOVE_DRUHY = ['slepa_mapa', 'obrysova_mapa', 'slepa_mapa_vyskova'];
let katalog = null;
// Slepé a obrysové mapy jsou přesně na A4 (na šířku nebo na výšku) – náhled se pak neořezává.
const jeA4 = (m) => m.format?.startsWith('A4');

function nactiKatalog(api) {
  katalog ||= fetch(`mapy/katalog.json${api.verzeDat}`).then((r) => r.json()).catch((e) => { katalog = null; throw e; });
  return katalog;
}

/** @param {object} api – map, verzeDat, cislo1, zastavOtaceni(), oblasti, zoomCeleZeme(), ceskoBbox */
export async function otevriStahovani(api, slozka = '07_Cely_svet') {
  const d = $('#stahovani');
  if (!d.open) d.showModal();
  const k = await nactiKatalog(api);
  const zalozky = $('#stahovani-zalozky');
  zalozky.replaceChildren(...k.oblasti.map((o) => h('button', {
    type: 'button', role: 'tab', class: 'zalozka', 'aria-selected': String(o.slozka === slozka),
    onclick: () => otevriStahovani(api, o.slozka),
  }, o.nazev)));
  const oblast = k.oblasti.find((o) => o.slozka === slozka) || k.oblasti[0];
  const mb = (x) => `${api.cislo1.format(x)} MB`;
  $('#stahovani-mapy').replaceChildren(...oblast.mapy.map((m) => h('article', { class: `mapa-karta druh-${m.druh}${jeA4(m) ? ' a4' : ''}` },
    h('button', {
      type: 'button', class: 'mapa-nahled', 'aria-label': `Zvětšit náhled: ${m.nazev} – ${oblast.nazev}`,
      onclick: () => ukazNahled(m, oblast),
    }, h('img', { src: m.nahled, alt: '', loading: 'lazy', width: 480, height: 320 }),
    NOVE_DRUHY.includes(m.druh) || oblast.slozka === '08_Cesko' ? h('span', { class: 'novinka' }, 'nové') : null),
    h('div', { class: 'mapa-text' }, h('h4', {}, m.nazev), h('p', {}, m.popis), h('p', { class: 'meta' }, `${m.px} px · ${m.dpi} DPI · ${m.format || '3 : 2'}`)),
    h('div', { class: 'mapa-tlacitka' },
      h('a', { class: 'tlacitko-stahnout', href: m.png, download: '' }, `PNG · ${mb(m.png_mb)}`),
      m.pdf ? h('a', { class: 'tlacitko-stahnout druhotne', href: m.pdf, download: '' }, `PDF na A4 · ${mb(m.pdf_mb)}`) : null))));
  $('#stahovani-ukazat').onclick = () => {
    d.close();
    api.zastavOtaceni();
    const o = api.oblasti[oblast.slozka];
    api.map?.flyTo({ center: o.center, zoom: api.zoomCeleZeme() + (o.zoom - 1.4), pitch: 0, bearing: 0, duration: 1800 });
  };
  $('#stahovani-ukazat').textContent = `Ukázat ${api.oblasti[oblast.slozka]?.koho || oblast.nazev} na glóbu`;
}

function ukazNahled(m, oblast) {
  const d = $('#foto');
  $('#foto-obsah').replaceChildren(h('figure', {},
    h('img', { src: m.nahled_velky, alt: `${m.nazev} – ${oblast.nazev}` }),
    h('figcaption', {},
      h('h3', {}, `${m.nazev} – ${oblast.nazev}`),
      h('p', {}, m.popis),
      h('p', { class: 'autor' }, `Tiskový soubor ${m.px} px, ${m.dpi} DPI${jeA4(m) ? ` – přesně na ${m.format}, mapa až ke krajům papíru` : ''}. Náhled je zmenšený.`),
      h('p', { class: 'mapa-tlacitka' },
        h('a', { class: 'tlacitko-stahnout', href: m.png, download: '' }, 'Stáhnout PNG'),
        m.pdf ? h('a', { class: 'tlacitko-stahnout druhotne', href: m.pdf, download: '' }, 'Stáhnout PDF na A4') : null))));
  d.showModal();
}

// Otevře oblast podle toho, kam se glóbus zrovna dívá (Česko zblízka, jinak nejbližší oblast, zdálky celý svět).
export function otevriMapyKeStazeni(api) {
  const { map } = api;
  const z = map?.getZoom() ?? 0;
  let sl = '07_Cely_svet';
  if (map && z > api.zoomCeleZeme() + 0.7) {
    const c = map.getCenter();
    const [w, s, e, n] = api.ceskoBbox;
    if (z > 5 && c.lng > w && c.lng < e && c.lat > s && c.lat < n) sl = '08_Cesko';
    else {
      let best = Infinity;
      for (const [k, o] of Object.entries(api.oblasti)) {
        if (k === '07_Cely_svet' || k === '08_Cesko') continue;
        const d = Math.hypot(((c.lng - o.center[0] + 540) % 360) - 180, c.lat - o.center[1]);
        if (d < best) { best = d; sl = k; }
      }
    }
  }
  return otevriStahovani(api, sl);
}
