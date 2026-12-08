// Mapy ke stažení: tiskové mapy (PNG ve vysokém rozlišení a PDF na A4) podle oblastí z mapy/katalog.json,
// zvětšený náhled a „Ukázat na glóbu“. Modul se načte až při prvním otevření (z app.js).
import { posunNaMape } from './vyrez-mapy.js?v=b7ca7403';
import { $, h } from './dom.js?v=b7ca7403';
import { sCtenimDialogu } from './dialog-cteni.js?v=b7ca7403';
import { tlacitkoHlas } from './hlas.js?v=b7ca7403';

// Slepé a obrysové mapy jsou přesně na A4 (na šířku nebo na výšku) – náhled se pak neořezává.
const jeA4 = (m) => m.format?.startsWith('A4');

/** @param {object} api – map, katalogMap(), cislo1, zastavOtaceni(), oblasti, zoomCeleZeme(), ceskoBbox */
export async function otevriStahovani(api, slozka = '07_Cely_svet', soubor) {
  const d = $('#stahovani');
  if (!d.open) {
    d.showModal();
    d.querySelector('.stahovani-obsah').scrollTop = 0;
  }
  const vyber = $('#stahovani-oblast');
  const mrizka = $('#stahovani-mapy');
  const ukazat = $('#stahovani-ukazat');
  sCtenimDialogu(vyber.closest('label'), () => vyber.selectedOptions[0]?.textContent || 'Oblast');
  sCtenimDialogu($('#stahovani-vlastni'));
  let k;
  try {
    if (!vyber.options.length) mrizka.textContent = 'Načítám mapy…';
    k = await api.katalogMap();
  } catch {
    vyber.disabled = true;
    ukazat.hidden = true;
    mrizka.replaceChildren(h('div', {}, h('p', { role: 'status' }, 'Mapy se nepodařilo načíst.'),
      sCtenimDialogu(h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => otevriStahovani(api, slozka, soubor) }, 'Zkusit znovu'))));
    return;
  }
  const oblast = k.oblasti.find((o) => o.slozka === slozka) || k.oblasti[0];
  if (!vyber.options.length) vyber.replaceChildren(...k.oblasti.map((o) => h('option', { value: o.slozka }, o.nazev)));
  vyber.disabled = false;
  vyber.value = oblast.slozka;
  vyber.onchange = () => otevriStahovani(api, vyber.value);
  const mb = (x) => `${api.cislo1.format(x)} MB`;
  const mapy = [...oblast.mapy].sort((a, b) => Number(jeA4(b)) - Number(jeA4(a)));
  mrizka.replaceChildren(...mapy.map((m) => h('article', { class: `mapa-karta druh-${m.druh}${jeA4(m) ? ' a4' : ''}` },
    sCtenimDialogu(h('button', {
      type: 'button', class: 'mapa-nahled', 'aria-label': `Zvětšit náhled: ${m.nazev} – ${oblast.nazev}`,
      onclick: () => ukazNahled(m, oblast),
    }, h('img', { src: m.nahled, alt: '', loading: 'lazy', width: 480, height: 320 }))),
    h('div', { class: 'mapa-text' }, h('h3', {}, m.nazev),
      h('p', {}, m.popis), h('p', { class: 'meta' }, jeA4(m) ? m.format : `30 × 20 cm · ${m.dpi} DPI`)),
    h('div', { class: 'mapa-tlacitka' },
      m.pdf ? sCtenimDialogu(h('a', { class: 'tlacitko-stahnout', href: m.pdf, download: '', 'aria-label': `${m.nazev} – stáhnout PDF na A4` }, `PDF · ${mb(m.pdf_mb)}`)) : null,
      sCtenimDialogu(h('a', { class: `tlacitko-stahnout${m.pdf ? ' druhotne' : ''}`, href: m.png, download: '', 'aria-label': `${m.nazev} – stáhnout PNG` }, `PNG · ${mb(m.png_mb)}`))))));
  ukazat.hidden = false;
  ukazat.onclick = () => {
    d.close();
    api.zastavOtaceni();
    const o = api.oblasti[oblast.slozka];
    api.map?.flyTo({ center: o.center, offset: oblast.slozka === '07_Cely_svet' ? [0, 0] : posunNaMape(api.map), zoom: api.zoomCeleZeme() + (o.zoom - 1.4), pitch: 0, bearing: 0, duration: 1800 });
  };
  ukazat.textContent = `Ukázat ${api.oblasti[oblast.slozka]?.koho || oblast.nazev} na glóbu`;
  sCtenimDialogu(ukazat);
  if (soubor && d.open) {
    const i = mapy.findIndex((m) => m.png === soubor);
    if (i !== -1) {
      mrizka.children[i].querySelector('.mapa-nahled').focus();
      ukazNahled(mapy[i], oblast);
    }
  }
}

function ukazNahled(m, oblast) {
  const d = $('#foto');
  $('#foto-obsah').replaceChildren(h('figure', {},
    h('img', { src: m.nahled_velky, alt: `${m.nazev} – ${oblast.nazev}` }),
    h('figcaption', {},
      h('h3', { id: 'foto-nazev' }, `${m.nazev} – ${oblast.nazev}`),
      tlacitkoHlas(h, `${m.nazev}. ${oblast.nazev}. ${m.popis}`, 'Přečíst popis mapy'),
      h('p', {}, m.popis),
      h('p', { class: 'autor' }, `Tiskový soubor ${m.px} px, ${m.dpi} DPI${jeA4(m) ? ` – přesně na ${m.format}, mapa až ke krajům papíru` : ''}. Náhled je zmenšený.`),
      h('p', { class: 'mapa-tlacitka' },
        m.pdf ? sCtenimDialogu(h('a', { class: 'tlacitko-stahnout', href: m.pdf, download: '' }, 'Stáhnout PDF na A4')) : null,
        sCtenimDialogu(h('a', { class: `tlacitko-stahnout${m.pdf ? ' druhotne' : ''}`, href: m.png, download: '' }, 'Stáhnout PNG'))))));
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
