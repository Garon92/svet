// Kartičky na opakování hlavních měst (Leitnerovy krabičky): co umíš, posune se do další krabičky a ukáže se
// až za pár dní; co nevíš, vrátí se do první a přijde hned zítra. Každý den jen pár kartiček.
import { h } from './dom.js?v=5ebfca0b';
import { mluv, tlacitkoHlas } from './hlas.js?v=5ebfca0b';
import { sCtenimDialogu } from './dialog-cteni.js?v=5ebfca0b';
import { oslava, zvuk } from './efekty.js?v=5ebfca0b';
import { PROSTREDI, rokSamostatnosti } from './kvizy-vrstvy.js?v=5ebfca0b';

const KLICE = { mesta: 'globus-karticky', vlajky: 'globus-karticky-vlajky', hory: 'globus-karticky-hory', meny: 'globus-karticky-meny',
  zvirata: 'globus-karticky-zvirata', vznik: 'globus-karticky-vznik', spz: 'globus-karticky-spz', mista: 'globus-karticky-mista' };
// Sady kartiček (F053): nadpis okna, otázka a odpověď podle státu.
const SADY = {
  mesta: { nadpis: '🗂️ Kartičky – hlavní města', ma: (s) => s.mesta?.[0] && s.mesta[0] !== s.name, otazka: (s) => `Hlavní město státu ${s.name}?`, odpoved: (s) => s.mesta[0] },
  vlajky: { nadpis: '🗂️ Kartičky – vlajky', ma: (s) => !!s.iso2, otazka: () => 'Čí je tahle vlajka?', odpoved: (s) => s.name },
  hory: { nadpis: '⛰️ Kartičky – nejvyšší hory', ma: (s) => !!s.vrchol?.nazev, otazka: (s) => `Nejvyšší hora státu ${s.name}?`,
    odpoved: (s) => `${s.vrchol.nazev}${s.vrchol.vyska ? ` (${new Intl.NumberFormat('cs-CZ').format(s.vrchol.vyska)} m)` : ''}` },
  meny: { nadpis: '💰 Kartičky – měny', ma: (s) => !!s.meny?.[0], otazka: (s) => `Jakou měnou se platí ve státě ${s.name}?`, odpoved: (s) => s.meny[0] },
  // Sady z dat vrstev (K185–K187, K200): položky { id, otazka, odpoved, ikona, pozn } se načtou až při otevření.
  zvirata: {
    nadpis: '🐾 Kartičky – kde žijí zvířata',
    nacti: async ({ data }) => {
      const z = new Map();
      for (const f of (await data('zvirata.json'))?.features || []) if (!z.has(f.properties.name)) z.set(f.properties.name, f.properties);
      return [...z.values()].map((p) => ({ id: p.name, ikona: p.ikona, otazka: `Kde žije ${p.name}?`, odpoved: p.zije, pozn: PROSTREDI[p.biom] || '' }));
    },
  },
  vznik: {
    nadpis: '📅 Kartičky – rok vzniku států',
    nacti: async ({ info }) => {
      const { HISTORIE_STATU } = await import('./historie-statu.js?v=5ebfca0b');
      return Object.entries(HISTORIE_STATU).filter(([id]) => info[id]?.stat).map(([id, t]) => [id, rokSamostatnosti(t)]).filter(([, r]) => r)
        .sort((a, b) => (info[b[0]].obyvatel || 0) - (info[a[0]].obyvatel || 0))
        .map(([id, r]) => ({ id, iso2: info[id].iso2, otazka: `Od kterého roku je ${info[id].name} samostatný stát?`, odpoved: String(r) }));
    },
  },
  spz: {
    nadpis: '🚗 Kartičky – staré SPZ okresů',
    nacti: async () => {
      const { SPZ_OKRESU } = await import('./okresy-spz.js?v=5ebfca0b');
      const nebo = (k) => (k.length > 1 ? `${k.slice(0, -1).join(', ')} nebo ${k.at(-1)}` : k[0]);
      return Object.entries(SPZ_OKRESU).sort((a, b) => a[0].localeCompare(b[0], 'cs'))
        .map(([okres, [kody]]) => ({ id: okres, ikona: '🚗', otazka: `Ze kterého okresu bylo auto se starou SPZ ${nebo(kody)}?`, odpoved: `okres ${okres}` }));
    },
  },
  mista: {
    nadpis: '🌋 Kartičky – gejzíry, majáky a orloje',
    nacti: async () => {
      const { SADY2 } = await import('./sady2.js?v=5ebfca0b');
      return ['gejziry', 'majaky', 'orloje'].flatMap((k) => SADY2[k]?.body || []).map((b) => {
        const [kde, ...co] = String(b[5] || '').split(' · ');
        return { id: b[0], ikona: b[2], otazka: `${b[0]} – kde to je?`, odpoved: kde.trim(), pozn: co.join(' · ').trim() };
      }).filter((p) => p.odpoved);
    },
  },
};
// Kartičky státu (hlavní města, vlajky, hory, měny): velké státy napřed.
const polozkyStatu = (info, sada) => Object.entries(info).filter(([, s]) => s.stat && sada.ma(s))
  .sort((a, b) => (b[1].obyvatel || 0) - (a[1].obyvatel || 0))
  .map(([id, s]) => ({ id, iso2: s.iso2, otazka: sada.otazka(s), odpoved: sada.odpoved(s) }));
const sadaDruhu = (druh) => SADY[druh] || SADY.mesta;
const ZA_DNI = [0, 1, 3, 7, 14, 30]; // krabička → za kolik dní znovu
const NA_DEN = 10;
const dnes = () => Math.floor(Date.now() / 86400000);
const nacti = (druh = 'mesta') => { try { return JSON.parse(localStorage.getItem(KLICE[druh]) || '{}'); } catch { return {}; } };
const uloz = (d, druh = 'mesta') => { try { localStorage.setItem(KLICE[druh], JSON.stringify(d)); } catch { /* plné úložiště */ } };

/** Kartičky na dnes: nejdřív ty, které jsou na řadě, pak nové (velké státy napřed). Sady z dat vrstev si položky předají. */
export function kartickyNaDnes(info, d = nacti(), druh = 'mesta', pocet = NA_DEN, polozky = null) {
  const sada = sadaDruhu(druh);
  const ids = (polozky || polozkyStatu(info, sada.ma ? sada : SADY.mesta)).map((p) => p.id);
  const naRade = ids.filter((id) => d[id] && d[id].dalsi <= dnes());
  const nove = ids.filter((id) => !d[id]);
  return [...naRade, ...nove].slice(0, pocet);
}

// Kartičky k vystřižení (F055): vlevo otázka, vpravo odpověď – přeložit podél čárkované čáry a je z toho oboustranná kartička.
// Na papír přijde hlavně to, co dítě ještě neumí (na řadě a nové, pak nejnižší krabičky).
export function htmlTiskuKarticek(info, druh = 'mesta', n = 12, polozky = null) {
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sada = sadaDruhu(druh);
  const vse = polozky || polozkyStatu(info, sada.ma ? sada : SADY.mesta);
  const podleId = new Map(vse.map((p) => [p.id, p]));
  const d = nacti(druh);
  const ids = kartickyNaDnes(info, d, druh, n, vse);
  if (ids.length < n) ids.push(...Object.keys(d).filter((id) => podleId.has(id) && !ids.includes(id)).sort((a, b) => (d[a].k || 0) - (d[b].k || 0)).slice(0, n - ids.length));
  const karty = ids.map((id) => {
    const p = podleId.get(id);
    const obr = p.iso2 ? `<img src="data/vlajky/${p.iso2}.png" alt="">` : p.ikona ? `<span class="i">${esc(p.ikona)}</span>` : '';
    return `<div class="k"><div class="p">${obr}<p>${esc(p.otazka)}</p></div><div class="z"><p>${esc(p.odpoved)}</p>${p.pozn ? `<small>${esc(p.pozn)}</small>` : ''}</div></div>`;
  }).join('');
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Kartičky k vystřižení</title><style>
@page{size:A4;margin:10mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#111;margin:0}
h1{font-size:18px;margin:0 0 2mm}.navod{font-size:12px;color:#444;margin:0 0 4mm}.mrizka{display:grid;grid-template-columns:1fr 1fr;gap:4mm}
.k{display:grid;grid-template-columns:1fr 1fr;height:38mm;border:1.5px dashed #999;border-radius:3mm;break-inside:avoid;page-break-inside:avoid}
.p,.z{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:2mm 3mm;gap:1.5mm}
.p{border-right:1px dashed #bbb}.p img{height:12mm;border:1px solid #ccc}.p .i{font-size:26px;line-height:1}.p p{margin:0;font-size:13px}.z p{margin:0;font-size:16px;font-weight:700}.z small{font-size:11px;color:#555}
</style></head><body><h1>${esc(sada.nadpis)} – k vystřižení</h1><p class="navod">✂️ Vystřihni kartičku po čárkované čáře a přelož ji napůl dozadu – otázka bude z jedné strany,
odpověď z druhé. Pak se ptej sám sebe nebo kamaráda.</p><div class="mrizka">${karty}</div></body></html>`;
}

// Kartičky k vystřižení rovnou z okna Listy k tisku (K207) – i sady z dat vrstev (staré SPZ, kde žijí zvířata…).
export async function htmlKarticekDruhu({ info, druh = 'mesta', data = null }) {
  const sada = sadaDruhu(druh);
  const cti = data || ((soubor) => fetch(`data/${soubor}`).then((r) => r.json()));
  const polozky = sada.nacti ? await sada.nacti({ info, data: cti }) : null;
  return htmlTiskuKarticek(info, druh, 12, polozky);
}

export async function otevriKarticky({ info, druh = 'mesta', data = null }) {
  const sada = sadaDruhu(druh);
  const cti = data || ((soubor) => fetch(`data/${soubor}`).then((r) => r.json()));
  const polozky = sada.nacti ? await sada.nacti({ info, data: cti }).catch(() => []) : polozkyStatu(info, sada);
  const podleId = new Map(polozky.map((p) => [p.id, p]));
  let okno = document.getElementById('karticky');
  if (!okno) {
    okno = h('dialog', { id: 'karticky', class: 'dialog dialog-nastroj', 'aria-labelledby': 'karticky-nadpis' });
    document.body.append(okno);
  }
  const d = nacti(druh);
  const fronta = kartickyNaDnes(info, d, druh, NA_DEN, polozky);
  let umel = 0;
  const telo = h('div', { class: 'nastroj-obsah' });
  okno.replaceChildren(
    h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', { id: 'karticky-nadpis' }, sada.nadpis), h('p', {}, 'Každý den pár kartiček. Co umíš, přijde zase až za pár dní.')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    telo,
    h('p', { class: 'karticky-tisk' }, h('button', {
      type: 'button', class: 'tlacitko-sekundarni', onclick: () => import('./tisk-kraje.js?v=5ebfca0b').then((m) => m.tiskniHtml(htmlTiskuKarticek(info, druh, 12, polozky))),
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
    const p = podleId.get(id);
    const otocit = h('button', { type: 'button', class: 'tlacitko-start' }, '🔄 Otočit');
    const karta = h('div', { class: 'karticka' }, p.iso2 ? h('img', { class: 'vlajka vlajka-velka', src: `data/vlajky/${p.iso2}.png`, alt: '' })
      : p.ikona ? h('span', { class: 'karticka-ikona', 'aria-hidden': 'true' }, p.ikona) : null,
      h('p', { class: 'karticka-otazka' }, p.otazka), tlacitkoHlas(h, p.otazka, 'Přečíst otázku'));
    const tlacitka = h('div', { class: 'kviz-tlacitka' }, sCtenimDialogu(otocit, 'Otočit kartičku'));
    otocit.addEventListener('click', () => {
      const odpoved = p.odpoved;
      karta.append(h('p', { class: 'karticka-odpoved' }, odpoved));
      if (p.pozn) karta.append(h('p', { class: 'karticka-pozn' }, p.pozn));
      karta.append(tlacitkoHlas(h, [odpoved, p.pozn].filter(Boolean).join('. '), 'Přečíst odpověď'));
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
      tlacitka.replaceChildren(sCtenimDialogu(h('button', { type: 'button', class: 'tlacitko-start', onclick: () => posun(true) }, '✅ Věděl(a) jsem')),
        sCtenimDialogu(h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => posun(false) }, '🤔 Nevěděl(a)')));
    });
    telo.replaceChildren(h('p', { class: 'poznamka' }, `Kartička ${i + 1} z ${fronta.length}`), karta, tlacitka, krabicky());
  };
  ukaz(0);
  if (!okno.open) okno.showModal();
}
