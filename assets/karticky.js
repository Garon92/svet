// Kartičky na opakování hlavních měst (Leitnerovy krabičky): co umíš, posune se do další krabičky a ukáže se
// až za pár dní; co nevíš, vrátí se do první a přijde hned zítra. Každý den jen pár kartiček.
import { h } from './dom.js?v=8227aeca';
import { mluv } from './hlas.js?v=8227aeca';
import { oslava, zvuk } from './efekty.js?v=8227aeca';

const KLICE = { mesta: 'globus-karticky', vlajky: 'globus-karticky-vlajky', hory: 'globus-karticky-hory', meny: 'globus-karticky-meny' };
// Sady kartiček (F053): nadpis okna, otázka a odpověď podle státu.
const SADY = {
  mesta: { nadpis: '🗂️ Kartičky – hlavní města', ma: (s) => s.mesta?.[0] && s.mesta[0] !== s.name, otazka: (s) => `Hlavní město státu ${s.name}?`, odpoved: (s) => s.mesta[0] },
  vlajky: { nadpis: '🗂️ Kartičky – vlajky', ma: (s) => !!s.iso2, otazka: () => 'Čí je tahle vlajka?', odpoved: (s) => s.name },
  hory: { nadpis: '⛰️ Kartičky – nejvyšší hory', ma: (s) => !!s.vrchol?.nazev, otazka: (s) => `Nejvyšší hora státu ${s.name}?`,
    odpoved: (s) => `${s.vrchol.nazev}${s.vrchol.vyska ? ` (${new Intl.NumberFormat('cs-CZ').format(s.vrchol.vyska)} m)` : ''}` },
  meny: { nadpis: '💰 Kartičky – měny', ma: (s) => !!s.meny?.[0], otazka: (s) => `Jakou měnou se platí ve státě ${s.name}?`, odpoved: (s) => s.meny[0] },
};
const ZA_DNI = [0, 1, 3, 7, 14, 30]; // krabička → za kolik dní znovu
const NA_DEN = 10;
const dnes = () => Math.floor(Date.now() / 86400000);
const nacti = (druh = 'mesta') => { try { return JSON.parse(localStorage.getItem(KLICE[druh]) || '{}'); } catch { return {}; } };
const uloz = (d, druh = 'mesta') => { try { localStorage.setItem(KLICE[druh], JSON.stringify(d)); } catch { /* plné úložiště */ } };

/** Kartičky na dnes: nejdřív ty, které jsou na řadě, pak nové (velké státy napřed). */
export function kartickyNaDnes(info, d = nacti(), druh = 'mesta', pocet = NA_DEN) {
  const staty = Object.entries(info).filter(([, s]) => s.stat && (SADY[druh] || SADY.mesta).ma(s))
    .sort((a, b) => (b[1].obyvatel || 0) - (a[1].obyvatel || 0));
  const naRade = staty.filter(([id]) => d[id] && d[id].dalsi <= dnes()).map(([id]) => id);
  const nove = staty.filter(([id]) => !d[id]).map(([id]) => id);
  return [...naRade, ...nove].slice(0, pocet);
}

// Kartičky k vystřižení (F055): vlevo otázka, vpravo odpověď – přeložit podél čárkované čáry a je z toho oboustranná kartička.
// Na papír přijde hlavně to, co dítě ještě neumí (na řadě a nové, pak nejnižší krabičky).
export function htmlTiskuKarticek(info, druh = 'mesta', n = 12) {
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sada = SADY[druh] || SADY.mesta;
  const d = nacti(druh);
  const ids = kartickyNaDnes(info, d, druh, n);
  if (ids.length < n) ids.push(...Object.keys(d).filter((id) => info[id] && sada.ma(info[id]) && !ids.includes(id)).sort((a, b) => (d[a].k || 0) - (d[b].k || 0)).slice(0, n - ids.length));
  const karty = ids.map((id) => {
    const s = info[id];
    return `<div class="k"><div class="p">${s.iso2 ? `<img src="data/vlajky/${s.iso2}.png" alt="">` : ''}<p>${esc(sada.otazka(s))}</p></div><div class="z"><p>${esc(sada.odpoved(s))}</p></div></div>`;
  }).join('');
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Kartičky k vystřižení</title><style>
@page{size:A4;margin:10mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#111;margin:0}
h1{font-size:18px;margin:0 0 2mm}.navod{font-size:12px;color:#444;margin:0 0 4mm}.mrizka{display:grid;grid-template-columns:1fr 1fr;gap:4mm}
.k{display:grid;grid-template-columns:1fr 1fr;height:38mm;border:1.5px dashed #999;border-radius:3mm;break-inside:avoid;page-break-inside:avoid}
.p,.z{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:2mm 3mm;gap:1.5mm}
.p{border-right:1px dashed #bbb}.p img{height:12mm;border:1px solid #ccc}.p p{margin:0;font-size:13px}.z p{margin:0;font-size:16px;font-weight:700}
</style></head><body><h1>${esc(sada.nadpis)} – k vystřižení</h1><p class="navod">✂️ Vystřihni kartičku po čárkované čáře a přelož ji napůl dozadu – otázka bude z jedné strany,
odpověď z druhé. Pak se ptej sám sebe nebo kamaráda.</p><div class="mrizka">${karty}</div></body></html>`;
}

export function otevriKarticky({ info, druh = 'mesta' }) {
  let okno = document.getElementById('karticky');
  if (!okno) {
    okno = h('dialog', { id: 'karticky', class: 'dialog dialog-nastroj', 'aria-labelledby': 'karticky-nadpis' });
    okno.addEventListener('click', (e) => { if (e.target === okno) okno.close(); });
    document.body.append(okno);
  }
  const d = nacti(druh);
  const fronta = kartickyNaDnes(info, d, druh);
  const sada = SADY[druh] || SADY.mesta;
  let umel = 0;
  const telo = h('div', { class: 'nastroj-obsah' });
  okno.replaceChildren(
    h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', { id: 'karticky-nadpis' }, sada.nadpis), h('p', {}, 'Každý den pár kartiček. Co umíš, přijde zase až za pár dní.')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    telo,
    h('p', { class: 'karticky-tisk' }, h('button', {
      type: 'button', class: 'tlacitko-sekundarni', onclick: () => import('./tisk-kraje.js?v=8227aeca').then((m) => m.tiskniHtml(htmlTiskuKarticek(info, druh))),
    }, '🖨️ Kartičky k vystřižení')));
  const krabicky = () => {
    const pocty = [0, 0, 0, 0, 0, 0];
    for (const x of Object.values(nacti(druh))) pocty[Math.min(5, x.k)] += 1;
    return h('p', { class: 'karticky-krabicky' }, ...pocty.slice(1).map((n, i) => h('span', { title: `Krabička ${i + 1}` }, `📦${i + 1}: ${n}`)));
  };
  const ukaz = (i) => {
    if (i >= fronta.length) {
      if (fronta.length && umel === fronta.length) oslava();
      telo.replaceChildren(h('h3', {}, fronta.length ? `Hotovo! Uměl(a) jsi ${umel} z ${fronta.length}.` : 'Na dnes nic – přijď zítra!'), krabicky(),
        h('p', { class: 'poznamka' }, 'Krabička 5 = umíš to výborně. Zítra tu budou další kartičky.'));
      return;
    }
    const id = fronta[i];
    const s = info[id];
    const otocit = h('button', { type: 'button', class: 'tlacitko-start' }, '🔄 Otočit');
    const karta = h('div', { class: 'karticka' }, s.iso2 ? h('img', { class: 'vlajka vlajka-velka', src: `data/vlajky/${s.iso2}.png`, alt: '' }) : null,
      h('p', { class: 'karticka-otazka' }, sada.otazka(s)));
    const tlacitka = h('div', { class: 'kviz-tlacitka' }, otocit);
    otocit.addEventListener('click', () => {
      const odpoved = sada.odpoved(s);
      karta.append(h('p', { class: 'karticka-odpoved' }, odpoved));
      mluv(odpoved);
      const posun = (umi) => {
        const dd = nacti(druh);
        const k = umi ? Math.min(5, (dd[id]?.k || 0) + 1) : 1;
        dd[id] = { k, dalsi: dnes() + ZA_DNI[k] };
        uloz(dd, druh);
        if (umi) umel += 1;
        zvuk(umi ? 'ok' : 'chyba');
        ukaz(i + 1);
      };
      tlacitka.replaceChildren(h('button', { type: 'button', class: 'tlacitko-start', onclick: () => posun(true) }, '✅ Věděl(a) jsem'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => posun(false) }, '🤔 Nevěděl(a)'));
    });
    telo.replaceChildren(h('p', { class: 'poznamka' }, `Kartička ${i + 1} z ${fronta.length}`), karta, tlacitka, krabicky());
  };
  ukaz(0);
  if (!okno.open) okno.showModal();
}
