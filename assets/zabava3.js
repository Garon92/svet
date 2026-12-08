// Zábava 3 (třetí stovka): pohlednice z cest, snímek glóbu, sbírka zvířat, zimní sníh, narozeniny, vtip dne,
// samolepky ze Školy, kolo štěstí, omalovánka vlajek a diplom Cestovatel roku, Česko v číslech, okno Listy k tisku.
import { h, sTvarem, vMilionech } from './dom.js?v=57d77630';
import { mluv, tlacitkoHlas } from './hlas.js?v=57d77630';
import { oslava, zvuk } from './efekty.js?v=57d77630';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const cti = (k, v = null) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? v; } catch { return v; } };
const zapis = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* soukromé okno */ } };
const denCislo = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
const klid = () => document.body.classList.contains('p-klid') || document.body.classList.contains('p-bezAnimaci') || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function okno(id, nadpis, popis, ...obsah) {
  let d = document.getElementById(id);
  if (!d) {
    d = h('dialog', { id, class: 'dialog dialog-nastroj', 'aria-labelledby': `${id}-nadpis` });
    document.body.append(d);
  }
  d.replaceChildren(h('div', { class: 'dialog-hlava' }, h('div', {}, h('h2', { id: `${id}-nadpis` }, nadpis), popis ? h('p', {}, popis) : null),
    h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))), h('div', { class: 'nastroj-obsah' }, ...obsah));
  if (!d.open) d.showModal();
  return d;
}
function tisk(html) {
  const ram = document.createElement('iframe');
  ram.className = 'tisk-ramec';
  ram.setAttribute('aria-hidden', 'true');
  ram.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.append(ram);
  ram.contentDocument.open();
  ram.contentDocument.write(html);
  ram.contentDocument.close();
  setTimeout(() => { try { ram.contentWindow.print(); } catch { /* nic */ } setTimeout(() => ram.remove(), 60_000); }, 600);
  return ram;
}

// ------------------------------------------------------------------ pohlednice z cest
// Motivy pohlednice (E095): obrázek na přední straně a barva pozadí.
const MOTIVY = {
  vlajka: ['🏳️ Vlajka', '', '#eef6ff'], hory: ['⛰️ Hory', '⛰️🌲🏔️', '#e6f4e3'], more: ['🏖️ Moře', '🏖️🌊⛵', '#e0f4ff'],
  zvirata: ['🦁 Zvířata', '🦁🐘🦒', '#fff3d6'], mesto: ['🏙️ Město', '🏙️🏰🎡', '#f1e9ff'], vesmir: ['🚀 Vesmír', '🚀🌍🌙', '#e7ebfb'],
};
export function otevriPohlednici({ info, id }) {
  const s = info[id];
  if (!s) return null;
  const text = h('textarea', { class: 'denik-poznamka', rows: 3, maxlength: 200, placeholder: 'Ahoj babi, tady je krásně…', 'aria-label': 'Text pohlednice' });
  const komu = h('input', { type: 'text', class: 'denik-poznamka', maxlength: 60, placeholder: 'Komu (třeba: Babička a děda)', 'aria-label': 'Komu' });
  const podpis = h('input', { type: 'text', class: 'denik-poznamka', maxlength: 40, placeholder: 'Podpis (tvoje jméno)', 'aria-label': 'Podpis' });
  const vlajka = s.iso2 ? new URL(`data/vlajky/${s.iso2}.png`, location.href).href : '';
  let motiv = 'vlajka';
  const obrazek = h('div', { class: 'pohlednice-motiv', 'aria-hidden': 'true' });
  const nahled = h('div', { class: 'pohlednice-nahled' }, obrazek, s.iso2 ? h('img', { src: `data/vlajky/${s.iso2}.png`, alt: '' }) : null, h('strong', {}, `Pozdrav z ${s.mesta?.[0] || s.name}!`));
  const motivy = h('div', { class: 'stitky pohlednice-motivy', role: 'radiogroup', 'aria-label': 'Motiv pohlednice' });
  const ukazMotiv = () => {
    obrazek.textContent = MOTIVY[motiv][1];
    nahled.style.background = MOTIVY[motiv][2];
    for (const b of motivy.children) b.setAttribute('aria-checked', String(b.dataset.motiv === motiv));
  };
  motivy.append(...Object.entries(MOTIVY).map(([k, [nazev]]) => h('button', {
    type: 'button', class: 'stitek', role: 'radio', 'data-motiv': k, onclick: () => { motiv = k; ukazMotiv(); },
  }, nazev)));
  ukazMotiv();
  okno('pohlednice', `💌 Pohlednice – ${s.name}`, 'Vyber obrázek, napiš pozdrav z cesty a vytiskni si pohlednici.',
    nahled, motivy, komu, text, podpis,
    h('div', { class: 'kviz-tlacitka' }, h('button', {
      type: 'button', class: 'tlacitko-start', onclick: () => {
        window.globus && (window.globus.poslednaPohlednice = tisk(`<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Pohlednice</title><style>
@page{size:A5 landscape;margin:8mm}body{font-family:system-ui,sans-serif;margin:0;display:grid;grid-template-columns:1fr 1fr;gap:8mm;height:120mm}
.obrazek{display:grid;place-items:center;align-content:center;border:3px solid #ffcf5a;border-radius:10px;background:${MOTIVY[motiv][2]};text-align:center;padding:6mm}
.obrazek img{width:${motiv === 'vlajka' ? 70 : 30}%;border:1px solid #ccc}.motiv{font-size:64px;line-height:1.1}
.obrazek h1{font-size:24px;margin:4mm 0 0}.text{position:relative;border-left:1px dashed #999;padding-left:8mm;font-size:15px;line-height:1.5;display:flex;flex-direction:column}
.zprava{white-space:pre-wrap;margin:0}.podpis{margin:3mm 0 0;font-style:italic}.znamka{position:absolute;top:0;right:0;width:22mm;height:26mm;border:1.5px dashed #999;
display:grid;place-items:center;font-size:10px;color:#999}.adresa{margin-top:auto}.adresa p{border-bottom:1px solid #999;height:8mm;margin:0;font-size:14px}
</style></head><body><div class="obrazek">${MOTIVY[motiv][1] ? `<div class="motiv">${MOTIVY[motiv][1]}</div>` : ''}${vlajka ? `<img src="${esc(vlajka)}" alt="">` : ''}<h1>Pozdrav z ${esc(s.mesta?.[0] || s.name)}!</h1><p>${esc(s.name)}</p></div>
<div class="text"><div class="znamka">známka</div><p class="zprava" style="margin-right:26mm">${esc(text.value || 'Ahoj! Posílám pozdrav z cesty po glóbu.')}</p>
<p class="podpis">${esc(podpis.value || '')}</p><div class="adresa"><p>${esc(komu.value || '')}</p><p></p><p></p></div></div></body></html>`));
      },
    }, '🖨️ Vytisknout pohlednici')));
  return s;
}

// ------------------------------------------------------------------ snímek glóbu
// Snímek glóbu s rámečkem a popiskem (E094): obrázek mapy, pod ním „Můj glóbus · datum“ (a případně vlastní popisek).
export function snimekSRameckem(platno, popisek = '') {
  const okraj = 24;
  const pata = 64;
  const c = document.createElement('canvas');
  c.width = platno.width + 2 * okraj;
  c.height = platno.height + 2 * okraj + pata;
  const g = c.getContext('2d');
  g.fillStyle = '#0d1524';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#ffcf5a';
  g.fillRect(okraj - 4, okraj - 4, platno.width + 8, platno.height + 8);
  g.drawImage(platno, okraj, okraj);
  g.fillStyle = '#ffffff';
  g.font = `bold ${Math.round(pata * 0.42)}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  g.textBaseline = 'middle';
  g.fillText(`🌍 ${popisek || 'Můj glóbus'} · ${new Date().toLocaleDateString('cs-CZ')}`, okraj, platno.height + 2 * okraj + pata / 2 - 4);
  return c;
}

export function snimekGlobu(map, popisek = '') {
  return new Promise((ok) => {
    let hotovo = false;
    // Na pomalém zařízení se snímek nemusí vykreslit hned – pak glóbus požádat o překreslení znovu.
    setTimeout(() => { if (!hotovo) map.triggerRepaint(); }, 4000);
    map.once('render', () => {
      hotovo = true;
      try {
        const url = snimekSRameckem(map.getCanvas(), popisek).toDataURL('image/png');
        const a = h('a', { href: url, download: `globus-${new Date().toISOString().slice(0, 10)}.png` });
        document.body.append(a);
        a.click();
        setTimeout(() => a.remove(), 1000);
        ok(url);
      } catch { ok(null); }
    });
    map.triggerRepaint();
  });
}

// ------------------------------------------------------------------ sbírka zvířat
const KLIC_ZVIRATA = 'globus-zvirata-videl';
export const videnaZvirata = () => cti(KLIC_ZVIRATA, []);
export function zapisZvire(nazev) {
  const v = videnaZvirata();
  if (v.includes(nazev)) return false;
  zapis(KLIC_ZVIRATA, [...v, nazev]);
  return true;
}
// Sbírka po prostředích (K108, K109): každé zvíře jen jednou, štítky prostředí s barvou jako na mapě a počítadlem.
export function otevriSbirkuZvirat({ zvirata, ukaz, prostredi = {}, filtr = null, vytiskni = null }) {
  const v = new Set(videnaZvirata());
  const jednou = new Map();
  for (const z of zvirata) if (!jednou.has(z.name)) jednou.set(z.name, z);
  const vsechna = [...jednou.values()];
  const kolik = (seznam) => `${seznam.filter((z) => v.has(z.name)).length} z ${seznam.length}`;
  const biomy = Object.keys(prostredi).filter((b) => vsechna.some((z) => z.biom === b));
  const otevri = (f) => otevriSbirkuZvirat({ zvirata, ukaz, prostredi, filtr: f, vytiskni });
  const zobrazena = filtr ? vsechna.filter((z) => z.biom === filtr) : vsechna;
  const stitky = biomy.length ? h('div', { class: 'stitky sbirka-filtr', role: 'group', 'aria-label': 'Prostředí' },
    h('button', { type: 'button', class: 'stitek', 'aria-pressed': String(!filtr), onclick: () => otevri(null) }, `🌍 Všechna · ${kolik(vsechna)}`),
    ...biomy.map((b) => h('button', { type: 'button', class: 'stitek', 'data-biom': b, 'aria-pressed': String(filtr === b), onclick: () => otevri(b) },
      h('span', { class: 'krajina-barva', style: `background:${prostredi[b][0]}` }), ` ${prostredi[b][1]} · ${kolik(vsechna.filter((z) => z.biom === b))}`))) : null;
  okno('sbirka-zvirat', '🐾 Moje sbírka zvířat', `Máš ${kolik(vsechna)} zvířat. Zvíře přibude, když otevřeš jeho kartu na glóbu.`, stitky,
    h('div', { class: 'album' }, ...zobrazena.map((z) => (v.has(z.name)
      ? h('button', { type: 'button', class: 'album-vlajka sbirka-zvire', 'data-biom': z.biom || '', onclick: () => ukaz?.(z) }, h('span', { class: 'sbirka-ikona', 'aria-hidden': 'true' }, z.ikona), h('small', {}, z.name))
      : h('span', { class: 'album-vlajka chybi', 'data-biom': z.biom || '', title: 'Ještě neobjeveno' }, h('span', { 'aria-hidden': 'true' }, '?'), h('small', {}, '…'))))),
    // Sbírka na papír (K213): zaškrtnutá zvířata, která už jsou objevená, po prostředích.
    vytiskni ? h('p', { class: 'karticky-tisk' }, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => vytiskni() }, '🖨️ Vytisknout sbírku')) : null);
}

// ------------------------------------------------------------------ zimní sníh
export function snih(trvani = 6000) {
  // Sníh patří k sezónní výzdobě – vypíná se stejným přepínačem v Nastavení.
  let vyzdoba = true;
  try { vyzdoba = localStorage.getItem('globus-sezona') !== '0'; } catch { /* soukromé okno */ }
  if (klid() || !vyzdoba) return null;
  const m = new Date().getMonth();
  if (![11, 0, 1].includes(m)) return null;
  const el = h('div', { class: 'snih', 'aria-hidden': 'true' }, ...Array.from({ length: 36 }, (_, i) => h('span', {
    style: `left:${(i * 37) % 100}%;animation-delay:${(i % 9) * 0.35}s;animation-duration:${4 + (i % 5)}s;font-size:${10 + (i % 4) * 4}px`,
  }, '❄')));
  document.body.append(el);
  setTimeout(() => el.remove(), trvani);
  return el;
}

// ------------------------------------------------------------------ narozeniny
const KLIC_NAROZENINY = 'globus-narozeniny';
export const narozeniny = () => cti(KLIC_NAROZENINY, null); // { den, mesic }
export function sekceNarozeniny() {
  const n = narozeniny();
  const pole = h('input', { type: 'date', class: 'tema-vyber', 'aria-label': 'Datum narozenin', value: n ? `2000-${String(n.mesic).padStart(2, '0')}-${String(n.den).padStart(2, '0')}` : '' });
  pole.addEventListener('change', () => {
    const [, m, d] = (pole.value || '').split('-').map(Number);
    zapis(KLIC_NAROZENINY, m && d ? { den: d, mesic: m } : null);
  });
  return h('section', { class: 'rodice-sekce' }, h('h3', {}, '🎂 Narozeniny dítěte'),
    h('p', { class: 'poznamka' }, 'V den narozenin glóbus popřeje a vystřelí konfety (rok se neukládá).'), pole);
}
export function jsouNarozeniny(d = new Date()) {
  const n = narozeniny();
  return !!n && n.den === d.getDate() && n.mesic === d.getMonth() + 1;
}

// ------------------------------------------------------------------ vtip dne
export const VTIPY = [
  'Které moře je nejlínější? Přece Mrtvé – jen tak leží a nikam neteče!', 'Proč má Itálie tvar boty? Aby mohla kopat do Sicílie.',
  'Jak se jmenuje nejlínější řeka? Ta, co pořád jen teče z kopce.', 'Co řekl oceán pláži? Nic – jen zamával.',
  'Proč je Grónsko bílé? Protože zapomnělo, že je „zelená země“.', 'Která země je nejmlsnější? Čokoládové Švýcarsko!',
  'Proč astronauti nechodí na diskotéku? Protože tam není atmosféra.', 'Co dělá sopka, když se nudí? Láva si to.',
  'Jaký je rozdíl mezi glóbusem a míčem? S glóbusem se nekope – s ním se cestuje!', 'Proč si Saturn nebere hodinky? Má přece prstýnky.',
  'Které město má nejvíc zubů? Praha – má přece hrad i zub času.', 'Proč Měsíc nikdy nemá hlad? Protože je pořád v úplňku… někdy.',
  'Jak se pozdraví dvě hory? Zdravím, tady vrchol!', 'Kam chodí ryby do školy? Přece do mořské akademie u korálového útesu.',
  'Proč tučňáci nežijí na severním pólu? Protože by je tam lední medvědi chtěli obejmout.', 'Co je nejrychlejší na světě? Myšlenka – za vteřinu jsi v Austrálii!',
  'Která řeka se nejvíc směje? Ta, co má hodně zátočin – je pořád v dobrém rozmaru.', 'Proč je poušť tak suchá? Protože jí nikdo nenosí deštník.',
];
export const vtipDne = (d = new Date()) => VTIPY[denCislo(d) % VTIPY.length];
export function otevriVtip() {
  const v = vtipDne();
  // Vtipy z minulých dní (týden zpátky) – kdo nějaký propásl, může si ho přečíst.
  const dnes = new Date();
  const archiv = h('details', { class: 'hadanka-archiv vtip-archiv' }, h('summary', {}, '📅 Vtipy z minulých dní'),
    h('ul', {}, ...Array.from({ length: 6 }, (_, k) => k + 1).map((i) => {
      const d = new Date(dnes.getFullYear(), dnes.getMonth(), dnes.getDate() - i);
      const text = vtipDne(d);
      const den = i === 1 ? 'včera' : d.toLocaleDateString('cs-CZ', { weekday: 'long' });
      return h('li', {}, h('small', {}, `${den}: `), text, ' ', tlacitkoHlas(h, text, `Přečíst vtip: ${den}`));
    })));
  const ctiVtip = tlacitkoHlas(h, v, 'Přečíst vtip', { napis: '🔊 Přečíst vtip' });
  ctiVtip.classList.add('vtip-precist');
  okno('vtip-dne', '😄 Zeměpisný vtip dne', 'Každý den jiný.', h('p', { class: 'hadanka-otazka' }, v),
    h('div', { class: 'kviz-tlacitka' }, ctiVtip), archiv);
  mluv(v);
  return v;
}

// ------------------------------------------------------------------ kolik dní zbývá? (E100)
// Odpočet do svátků, prázdnin a narozenin (když je rodič zadal) – seřazeno od nejbližšího.
export async function otevriOdpocet() {
  const { velikonoce } = await import('./kultura.js?v=57d77630');
  const dnes = new Date();
  dnes.setHours(0, 0, 0, 0);
  const dalsi = (mesic, den) => {
    const x = new Date(dnes.getFullYear(), mesic - 1, den);
    return x < dnes ? new Date(dnes.getFullYear() + 1, mesic - 1, den) : x;
  };
  const pondeli = (rok) => { const v = velikonoce(rok); return new Date(v.getFullYear(), v.getMonth(), v.getDate() + 1); };
  const vel = pondeli(dnes.getFullYear()) < dnes ? pondeli(dnes.getFullYear() + 1) : pondeli(dnes.getFullYear());
  const n = narozeniny();
  const udalosti = [
    ['🎅', 'Mikuláš', dalsi(12, 5)], ['🎄', 'Štědrý den', dalsi(12, 24)], ['🎆', 'Silvestr', dalsi(12, 31)], ['👑', 'Tři králové', dalsi(1, 6)],
    ['🐣', 'Velikonoční pondělí', vel], ['🧹', 'Pálení čarodějnic', dalsi(4, 30)], ['🎈', 'Den dětí', dalsi(6, 1)], ['🌞', 'Letní prázdniny', dalsi(7, 1)],
    ['🐴', 'Svatý Martin', dalsi(11, 11)], n ? ['🎂', 'Tvoje narozeniny', dalsi(n.mesic, n.den)] : null,
  ].filter(Boolean).map(([ikona, nazev, datum]) => ({ ikona, nazev, datum, dni: Math.round((datum - dnes) / 864e5) })).sort((a, b) => a.dni - b.dni);
  const kdy = (x) => (x === 0 ? 'dnes! 🎉' : x === 1 ? 'zítra' : `za ${x} ${x >= 2 && x <= 4 ? 'dny' : 'dní'}`);
  okno('odpocet', '⏳ Kolik dní zbývá?', 'Do svátků, prázdnin a narozenin – od nejbližšího.',
    h('ul', { class: 'odpocet-seznam' }, ...udalosti.map((u) => h('li', { class: u.dni === 0 ? 'dnes' : null },
      h('span', { class: 'odpocet-ikona', 'aria-hidden': 'true' }, u.ikona),
      h('span', {}, h('strong', {}, u.nazev), h('small', {}, u.datum.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long' }))),
      h('b', { class: 'odpocet-dni' }, kdy(u.dni))))),
    n ? null : h('p', { class: 'poznamka' }, 'Narozeniny jde zadat v Nastavení – pak tu bude i odpočet do nich.'));
  mluv(`${udalosti[0].nazev} je ${kdy(udalosti[0].dni).replace(' 🎉', '')}.`);
  return udalosti;
}

// ------------------------------------------------------------------ samolepky ze Školy
export function otevriSamolepky({ lekce, hvezdy }) {
  const maji = lekce.filter((l) => hvezdy[l.id]).length;
  okno('samolepky', '🌟 Samolepky ze Školy', `Máš ${maji} z ${lekce.length}. Zlatá samolepka = lekce na tři hvězdy.`,
    h('div', { class: 'album' }, ...lekce.map((l) => (hvezdy[l.id]
      ? h('figure', { class: `album-vlajka samolepka${hvezdy[l.id] === 3 ? ' zlata' : ''}`, title: l.nazev }, h('span', { 'aria-hidden': 'true' }, l.ikona), h('figcaption', {}, l.nazev))
      : h('figure', { class: 'album-vlajka chybi', title: l.nazev }, h('span', { 'aria-hidden': 'true' }, '?'), h('figcaption', {}, l.nazev))))));
}

// ------------------------------------------------------------------ kolo štěstí
// Kolo štěstí „Co budeme hrát?“: pole jsou činnosti (klíče akcí z Objevuj – skrytá témata se sem nedostanou).
const AKTIVITY_KOLA = [
  ['🎯', 'Kvíz', 'kviz'], ['🗺️', 'Výprava', 'vypravy'], ['🕵️', 'Kdo jsem?', 'kdoJsem'], ['☀️', 'Otázka dne', 'den'],
  ['🃏', 'Pexeso', 'pexeso'], ['🔍', 'Kdo sem nepatří?', 'kdoNepatri'], ['🚀', 'Přistání s raketou', 'raketa'], ['⬆️', 'Výš nebo níž?', 'vysNiz'],
  // Dávka 538 (K105, K125): nové rychlé kvízy a Zvíře na mapě. Na kolo se vejde 8 polí – vybírají se napřeskáčku.
  ['🦁', 'Kvíz o zvířatech', 'rychly_pravdaLezZvirata'], ['🌸', 'Kvíz o rostlinách', 'rychly_kdyKvete'], ['📜', 'Kvíz z historie', 'rychly_historieStatu'],
  ['🐾', 'Zvíře na mapě', 'kvizZvirata'],
];
export function kolo({ info, onCil, akce = null, druh = 'staty' }) {
  const hraci = druh === 'akce' && akce;
  const staty = Object.entries(info).filter(([, s]) => s.stat && s.iso2 && (s.obyvatel || 0) > 5e5);
  const dostupne = hraci ? AKTIVITY_KOLA.filter(([, , k]) => akce[k]) : [];
  const naKolo = [...dostupne].sort(() => Math.random() - 0.5).slice(0, 8);
  const vyber = hraci ? Array.from({ length: 8 }, (_, i) => naKolo[i % naKolo.length])
    : Array.from({ length: 8 }, () => staty[Math.floor(Math.random() * staty.length)]);
  const vysledek = Math.floor(Math.random() * 8);
  const kruh = h('div', { class: 'kolo', 'aria-hidden': 'true' }, ...vyber.map((x, i) => h('span', { class: 'kolo-dil', style: `--i:${i}` },
    hraci ? h('span', { class: 'kolo-ikona' }, x[0]) : h('img', { src: `data/vlajky/${x[1].iso2}.png`, alt: '' }))));
  const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' }, hraci ? 'Zatoč a kolo vybere, co budeme hrát!' : 'Zatoč a uvidíš, kam poletíme!');
  const zatoc = h('button', { type: 'button', class: 'tlacitko-start' }, '🎡 Zatočit');
  zatoc.addEventListener('click', () => {
    zatoc.disabled = true;
    const otacky = 4 * 360 + (360 - vysledek * 45);
    kruh.style.transition = klid() ? 'none' : 'transform 3s cubic-bezier(.2,.8,.2,1)';
    kruh.style.transform = `rotate(${otacky}deg)`;
    setTimeout(() => {
      zvuk('ok');
      if (hraci) {
        const [ikona, nazev, klic] = vyber[vysledek];
        zprava.textContent = `🎉 Hrajeme: ${ikona} ${nazev}!`;
        mluv(`Hrajeme: ${nazev}!`);
        if (window.globus) window.globus.koloAkce = klic;
        setTimeout(() => { document.getElementById('kolo-stesti')?.close(); akce[klic]?.(); }, 1200);
        return;
      }
      const [id, s] = vyber[vysledek];
      zprava.textContent = `🎉 Letíme do země ${s.name}!`;
      mluv(`Letíme do země ${s.name}!`);
      if (window.globus) window.globus.koloCil = id;
      setTimeout(() => { document.getElementById('kolo-stesti')?.close(); onCil?.(id); }, 1200);
    }, klid() ? 50 : 3100);
  });
  const prepnout = akce ? h('div', { class: 'kviz-volby kolo-druh', role: 'radiogroup', 'aria-label': 'Co kolo vybírá' },
    ...[['staty', '🌍 Kam poletíme?'], ['akce', '🎲 Co budeme hrát?']].map(([k, text]) => h('button', {
      type: 'button', class: 'kviz-volba', role: 'radio', 'aria-checked': String(k === druh),
      onclick: () => { if (k !== druh) window.globus && (window.globus.posledniKolo = kolo({ info, onCil, akce, druh: k })); },
    }, text))) : null;
  okno('kolo-stesti', '🎡 Kolo štěstí', hraci ? 'Nevíš, co hrát? Ať rozhodne kolo!' : 'Kam se dnes podíváme?', prepnout,
    h('div', { class: 'kolo-obal' }, h('span', { class: 'kolo-ukazatel', 'aria-hidden': 'true' }, '▼'), kruh), zatoc, zprava);
  return { druh: hraci ? 'akce' : 'staty', vyber: vyber.map((x) => (hraci ? x[2] : x[0])), vysledek };
}

// ------------------------------------------------------------------ omalovánka vlajek (jednoduché trikolóry)
// [stát, směr pruhů ('v' svislé / 'h' vodorovné), barvy]
export const OMALOVANKY = [
  ['FRA', 'v', ['#0055a4', '#ffffff', '#ef4135']], ['ITA', 'v', ['#009246', '#ffffff', '#ce2b37']], ['IRL', 'v', ['#169b62', '#ffffff', '#ff883e']],
  ['BEL', 'v', ['#000000', '#fae042', '#ed2939']], ['ROU', 'v', ['#002b7f', '#fcd116', '#ce1126']], ['NGA', 'v', ['#008751', '#ffffff', '#008751']],
  ['MLI', 'v', ['#14b53a', '#fcd116', '#ce1126']], ['CIV', 'v', ['#f77f00', '#ffffff', '#009e60']], ['DEU', 'h', ['#000000', '#dd0000', '#ffce00']],
  ['NLD', 'h', ['#ae1c28', '#ffffff', '#21468b']], ['RUS', 'h', ['#ffffff', '#0039a6', '#d52b1e']], ['BGR', 'h', ['#ffffff', '#00966e', '#d62612']],
  ['HUN', 'h', ['#cd2a3e', '#ffffff', '#436f4d']], ['EST', 'h', ['#0072ce', '#000000', '#ffffff']], ['LTU', 'h', ['#fdb913', '#006a44', '#c1272d']],
  ['AUT', 'h', ['#ed2939', '#ffffff', '#ed2939']], ['YEM', 'h', ['#ce1126', '#ffffff', '#000000']], ['GAB', 'h', ['#009e60', '#fcd116', '#3a75c4']],
  ['ARM', 'h', ['#d90012', '#0033a0', '#f2a800']], ['TCD', 'v', ['#002664', '#fecb00', '#c60c30']], ['GIN', 'v', ['#ce1126', '#fcd116', '#009460']],
  ['LUX', 'h', ['#ed2939', '#ffffff', '#00a1de']], ['SLE', 'h', ['#1eb53a', '#ffffff', '#0072c6']], ['PER', 'v', ['#d91023', '#ffffff', '#d91023']],
  ['BOL', 'h', ['#d52b1e', '#f9e300', '#007934']],
];
// Česká jména barev pro vytištěnou omalovánku (nejbližší barva podle odstínu).
const JMENA_BAREV = [['#ffffff', 'bílá'], ['#000000', 'černá'], ['#d0102a', 'červená'], ['#f59a1a', 'oranžová'], ['#fcd116', 'žlutá'],
  ['#009a49', 'zelená'], ['#0039a6', 'modrá'], ['#00a1de', 'světle modrá']];
const jmenoBarvy = (hex) => {
  const c = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
  const [r, g, b] = c(hex);
  return JMENA_BAREV.map(([x, n]) => { const [r2, g2, b2] = c(x); return [Math.hypot(r - r2, g - g2, b - b2), n]; }).sort((a, z) => a[0] - z[0])[0][1];
};

// Omalovánka na papír: A4 se šesti prázdnými vlajkami (pruhy k vybarvení), pod každou název státu. Barvy si dítě musí
// pamatovat – pro kontrolu jsou vzhůru nohama dole.
export function tiskOmalovanek({ info }) {
  const vyber = [...OMALOVANKY].sort(() => Math.random() - 0.5).slice(0, 6);
  const vlajky = vyber.map(([id, smer, barvy]) => `<div class="kus"><div class="vlajka ${smer}">${barvy.map(() => '<div class="pruh"></div>').join('')}</div>`
    + `<p class="jmeno">${esc(info[id]?.name || id)}</p></div>`).join('');
  const reseni = vyber.map(([id, , barvy]) => `${esc(info[id]?.name || id)}: ${barvy.map(jmenoBarvy).join(' – ')}`).join(' · ');
  return tisk(`<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Vybarvi vlajky</title><style>
@page{size:A4;margin:12mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;margin:0}h1{font-size:24px;margin:0 0 2mm}
.uvod{margin:0 0 6mm;color:#444}.mrizka{display:grid;grid-template-columns:1fr 1fr;gap:9mm 12mm}.vlajka{display:flex;height:44mm;border:1.6px solid #000}
.vlajka.v{flex-direction:row}.vlajka.h{flex-direction:column}.pruh{flex:1;border:0.8px solid #000}.jmeno{font-size:17px;font-weight:700;margin:2mm 0 0}
.reseni{transform:rotate(180deg);font-size:11px;color:#555;margin-top:8mm;border-top:1px dashed #999;padding-top:2mm}.pata{margin-top:4mm;font-size:11px;color:#777}</style></head><body>
<h1>🖍️ Vybarvi vlajky</h1><p class="uvod">Vybarvi pruhy správnými barvami – pamatuješ si je? Barvy jsou vzhůru nohama dole, podívej se až potom. Víš, kde ty státy leží? Najdi je na glóbu!</p>
<div class="mrizka">${vlajky}</div><p class="reseni">${reseni}</p><p class="pata">Glóbus – atlas světa česky</p></body></html>`);
}
const PALETA = ['#ffffff', '#000000', '#ce1126', '#ef4135', '#ff883e', '#f77f00', '#fcd116', '#fae042', '#ffce00', '#169b62', '#009246', '#14b53a', '#008751', '#00966e', '#436f4d', '#0055a4', '#002b7f', '#0039a6', '#21468b', '#0072ce', '#3a75c4', '#00a1de'];
// Vlajky s tvary (E031): česká s klínem, severské kříže a kruhy. Díly jsou SVG – pozdější leží navrch (kříž přes podklad).
// Barvy jsou z palety, ať jde vlajku vybarvit přesně.
const kriz = (x1, x2, y1, y2) => `M${x1} 0H${x2}V${y1}H30V${y2}H${x2}V20H${x1}V${y2}H0V${y1}H${x1}Z`;
const kruh = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const CELA = 'M0 0H30V20H0Z';
export const OMALOVANKY_TVARY = [
  ['CZE', '0 0 30 20', [['M0 0H30V10H0Z', '#ffffff'], ['M0 10H30V20H0Z', '#ce1126'], ['M0 0L15 10L0 20Z', '#21468b']]],
  ['DNK', '0 0 30 20', [[CELA, '#ce1126'], [kriz(9, 12, 8.5, 11.5), '#ffffff']]],
  ['SWE', '0 0 30 20', [[CELA, '#0072ce'], [kriz(9, 12.5, 8, 12), '#ffce00']]],
  ['FIN', '0 0 30 20', [[CELA, '#ffffff'], [kriz(8, 13, 7.5, 12.5), '#002b7f']]],
  ['NOR', '0 0 30 20', [[CELA, '#ce1126'], [kriz(8, 14, 7, 13), '#ffffff'], [kriz(9.5, 12.5, 8.5, 11.5), '#002b7f']]],
  ['ISL', '0 0 30 20', [[CELA, '#0055a4'], [kriz(8, 14, 7, 13), '#ffffff'], [kriz(9.5, 12.5, 8.5, 11.5), '#ce1126']]],
  ['CHE', '0 0 20 20', [['M0 0H20V20H0Z', '#ce1126'], ['M8 4H12V8H16V12H12V16H8V12H4V8H8Z', '#ffffff']]],
  ['JPN', '0 0 30 20', [[CELA, '#ffffff'], [kruh(15, 10, 6), '#ce1126']]],
  ['BGD', '0 0 30 20', [[CELA, '#008751'], [kruh(13.5, 10, 6), '#ef4135']]],
  ['LAO', '0 0 30 20', [['M0 0H30V5H0Z', '#ce1126'], ['M0 5H30V15H0Z', '#002b7f'], ['M0 15H30V20H0Z', '#ce1126'], [kruh(15, 10, 4), '#ffffff']]],
  ['PLW', '0 0 30 20', [[CELA, '#00a1de'], [kruh(13, 10, 6), '#ffce00']]],
];
const podobne = (a, b) => {
  const c = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
  const [p, q] = [c(a), c(b)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 90;
};
export function omalovanka({ info, stat = null }) {
  const vse = [...OMALOVANKY.map(([id, smer, barvy]) => ({ id, smer, barvy })),
    ...OMALOVANKY_TVARY.map(([id, vb, dily]) => ({ id, vb, dily, barvy: dily.map((d) => d[1]) }))];
  const vlajka = (stat && vse.find((x) => x.id === stat)) || vse[Math.floor(Math.random() * vse.length)];
  const { id, smer, barvy } = vlajka;
  const s = info[id];
  let barva = PALETA[2];
  let pruhy;
  let platno;
  if (vlajka.dily) {
    // Tvary: díly jako SVG cesty, na začátku bílé s obrysem.
    const NS = 'http://www.w3.org/2000/svg';
    platno = document.createElementNS(NS, 'svg');
    platno.setAttribute('viewBox', vlajka.vb);
    platno.setAttribute('class', `omalovanka-svg${vlajka.vb === '0 0 20 20' ? ' ctverec' : ''}`);
    pruhy = vlajka.dily.map(([d], i) => {
      const p = document.createElementNS(NS, 'path');
      for (const [k, v] of Object.entries({ d, fill: '#ffffff', class: 'omalovanka-dil', tabindex: '0', role: 'button', 'aria-label': `Díl ${i + 1}`, 'data-i': String(i) })) p.setAttribute(k, v);
      p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); p.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
      platno.append(p);
      return p;
    });
  } else {
    pruhy = barvy.map((_, i) => h('button', { type: 'button', class: 'omalovanka-pruh', 'data-i': i, 'aria-label': `Pruh ${i + 1}`, style: 'background:#ffffff' }));
    platno = h('div', { class: `omalovanka-vlajka ${smer === 'v' ? 'svisle' : 'vodorovne'}` }, ...pruhy);
  }
  const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' }, `Vybarvi vlajku: ${s?.name || id}. Vyber barvu a klepni na ${vlajka.dily ? 'díl vlajky' : 'pruh'}.`);
  for (const p of pruhy) {
    p.addEventListener('click', () => {
      if (vlajka.dily) p.setAttribute('fill', barva);
      else p.style.background = barva;
      p.dataset.barva = barva;
    });
  }
  const paleta = h('div', { class: 'omalovanka-paleta', role: 'radiogroup', 'aria-label': 'Barvy' }, ...PALETA.map((b) => h('button', {
    type: 'button', class: `omalovanka-barva${b === barva ? ' vybrana' : ''}`, style: `background:${b}`, 'aria-label': `Barva ${b}`, 'data-barva': b,
    onclick: (e) => { barva = b; for (const x of paleta.children) x.classList.toggle('vybrana', x === e.currentTarget); },
  })));
  const zkontroluj = () => {
    const ok = pruhy.every((p, i) => p.dataset.barva && podobne(p.dataset.barva, barvy[i]));
    zprava.replaceChildren(ok ? '🎉 Přesně tak vypadá!' : '🤔 Skoro – podívej se na skutečnou vlajku:', s?.iso2 ? h('img', { class: 'vlajka', src: `data/vlajky/${s.iso2}.png`, alt: s.name }) : '');
    zvuk(ok ? 'ok' : 'chyba');
    if (ok) oslava();
    window.globus && (window.globus.omalovankaOk = ok);
    return ok;
  };
  okno('omalovanka', '🖍️ Omalovánka vlajek', 'Pamatuješ si, jak vlajka vypadá?',
    platno, paleta,
    h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: zkontroluj }, '✔ Hotovo'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => omalovanka({ info }) }, '↺ Jiná vlajka'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni omalovanka-tisk', onclick: () => { if (window.globus) window.globus.poslednaOmalovankaTisk = tiskOmalovanek({ info }); } }, '🖨️ Vytisknout k vybarvení')), zprava);
  return { id, barvy, zkontroluj };
}

// ------------------------------------------------------------------ diplom Cestovatel roku
export function diplomRoku({ jmeno, ikona, staty, odznaky, celkemOdznaku }) {
  const rok = new Date().getFullYear();
  return tisk(`<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Cestovatel roku ${rok}</title><style>
body{font-family:Georgia,serif;text-align:center;margin:18mm;border:8px double #c9a227;padding:14mm}h1{font-size:44px;margin:4mm 0;color:#8a6d00}
p{font-size:20px}.velke{font-size:64px;margin:0}</style></head><body><p class="velke">${esc(ikona || '🌍')}🏆</p><h1>Cestovatel roku ${rok}</h1>
<p>Tento diplom získává <strong>${esc(jmeno || 'cestovatel')}</strong></p><p>za ${esc(sTvarem(Number(staty) || 0, 'objevený stát', 'objevené státy', 'objevených států'))} a ${esc(odznaky)} z ${esc(celkemOdznaku)} odznaků na Glóbusu.</p>
<p style="font-size:14px;color:#666">${new Date().toLocaleDateString('cs-CZ')} · Glóbus – atlas světa česky</p></body></html>`);
}

// ------------------------------------------------------------------ Seznam států (C074): místo mapy přehled všech států
// s filtrem podle světadílu, hledáním a řazením – pro čtečky obrazovky i pro děti, které chtějí listovat.
const SVETADILY_SEZNAMU = [['', 'Všechny'], ['evropa', 'Evropa'], ['asie', 'Asie'], ['afrika', 'Afrika'], ['severni_amerika', 'Severní Amerika'],
  ['jizni_amerika', 'Jižní Amerika'], ['oceanie', 'Austrálie a Oceánie']];
export function otevriSeznamStatu({ info, objevene = {}, ukaz }) {
  const cislo = new Intl.NumberFormat('cs-CZ');
  const bezDia = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const vse = Object.entries(info).filter(([, s]) => s.stat).map(([id, s]) => ({ id, ...s }));
  let svetadil = '';
  let razeni = 'abeceda';
  const hledat = h('input', { type: 'search', class: 'seznam-hledat', placeholder: 'Najdi stát nebo hlavní město…', 'aria-label': 'Hledat v seznamu států', autocomplete: 'off' });
  const pocet = h('p', { class: 'seznam-pocet', 'aria-live': 'polite' });
  const seznam = h('ul', { class: 'seznam-statu' });
  const vykresli = () => {
    const dotaz = bezDia(hledat.value.trim());
    const vyber = vse.filter((s) => (!svetadil || s.kont === svetadil) && (!dotaz || bezDia(`${s.name} ${s.mesta?.[0] || ''}`).includes(dotaz)))
      .sort(razeni === 'velikost' ? (a, b) => (b.rozloha || 0) - (a.rozloha || 0) : razeni === 'lide' ? (a, b) => (b.obyvatel || 0) - (a.obyvatel || 0)
        : (a, b) => a.name.localeCompare(b.name, 'cs'));
    seznam.replaceChildren(...vyber.map((s, i) => h('li', {}, h('button', { type: 'button', class: 'seznam-stat', onclick: () => ukaz(s.id) },
      razeni !== 'abeceda' ? h('span', { class: 'seznam-poradi' }, `${i + 1}.`) : null,
      s.iso2 ? h('img', { src: `data/vlajky/${s.iso2}.png`, alt: '', loading: 'lazy' }) : h('span', { class: 'seznam-bez-vlajky' }),
      h('span', { class: 'seznam-jmeno' }, h('strong', {}, s.name, objevene[s.id] ? ' ✓' : ''), s.mesta?.[0] ? h('small', {}, s.mesta[0]) : null),
      h('small', { class: 'seznam-udaj' }, razeni === 'velikost' ? `${cislo.format(Math.round(s.rozloha || 0))} km²`
        : razeni === 'lide' ? `${cislo.format(Math.round((s.obyvatel || 0) / 1e5) / 10)} mil.` : '')))));
    pocet.textContent = `${vyber.length} ${vyber.length === 1 ? 'stát' : vyber.length >= 2 && vyber.length <= 4 ? 'státy' : 'států'}`
      + `${svetadil ? ` · ${SVETADILY_SEZNAMU.find((x) => x[0] === svetadil)[1]}` : ''} · ✓ = máš v pasu`;
  };
  hledat.addEventListener('input', vykresli);
  const skupina = (popisek, volby, ziskej, nastav) => h('div', { class: 'stitky', role: 'group', 'aria-label': popisek }, ...volby.map(([k, n]) => {
    const b = h('button', { type: 'button', class: 'stitek', 'aria-pressed': String(ziskej() === k), onclick: () => {
      nastav(k);
      for (const x of b.parentNode.children) x.setAttribute('aria-pressed', String(x === b));
      vykresli();
    } }, n);
    return b;
  }));
  okno('seznam-statu', '📋 Seznam států', 'Všechny státy světa – vyber světadíl, seřaď je a klepnutím se ukáže karta státu.',
    hledat,
    skupina('Světadíl', SVETADILY_SEZNAMU, () => svetadil, (k) => { svetadil = k; }),
    skupina('Řazení', [['abeceda', '🔤 Podle abecedy'], ['velikost', '📏 Podle velikosti'], ['lide', '👥 Podle počtu lidí']], () => razeni, (k) => { razeni = k; }),
    pocet, seznam);
  vykresli();
  return seznam;
}

// ------------------------------------------------------------------ Česko v číslech (K153)
// Kolik nás je, kolik je obcí, měst, okresů a krajů (spočítané z dat obcí – Wikidata) a co je u nás nej. Karta s tlačítkem
// přiletí na místo (ukaz) nebo zapne vrstvu (vrstva).
export function otevriCeskoVCislech({ obce, ukaz, vrstva }) {
  const seznam = obce?.obce || [];
  const c = (x) => Math.round(x).toLocaleString('cs-CZ');
  const lidi = seznam.reduce((a, o) => a + (o[3] || 0), 0);
  const obydlene = seznam.filter((o) => o[3] > 0);
  const nejvetsi = obydlene.reduce((a, o) => (o[3] > a[3] ? o : a), obydlene[0]);
  const nejmensi = obydlene.reduce((a, o) => (o[3] < a[3] ? o : a), obydlene[0]);
  const mest = seznam.filter((o) => o[6] >= 2).length;
  const mestysu = seznam.filter((o) => o[6] === 1).length;
  const karty = [
    ['👥', 'Obyvatel', `asi ${vMilionech(lidi / 1e6)}`,
      nejvetsi?.[0] === 'Praha' ? `Asi každý ${Math.round(lidi / nejvetsi[3])}. z nich bydlí v Praze.` : ''],
    ['📐', 'Rozloha', '78 871 km²', 'Od západu na východ asi 490 km, od severu na jih asi 280 km.'],
    ['🗺️', 'Kraje', `${(obce?.kraje || []).length} krajů`, 'Praha je hlavní město a zároveň samostatný kraj.', ['vrstva', 'kraje']],
    ['🚗', 'Okresy', `${(obce?.okresy || []).length} okresů a Praha`, 'Okresy měly na starých SPZ svoje písmena – třeba BN je Benešov.', ['vrstva', 'okresy']],
    ['🏡', 'Obce', `${c(seznam.length)} obcí`, `Z toho ${c(mest)} měst a ${c(mestysu)} městysů – ostatní jsou vesnice.`],
    nejvetsi ? ['🏙️', 'Největší město', nejvetsi[0], `${c(nejvetsi[3])} obyvatel`, ['bod', [nejvetsi[1], nejvetsi[2]], 10], 'mesto'] : null,
    nejmensi ? ['🏠', 'Nejmenší obec', nejmensi[0], `jen ${c(nejmensi[3])} obyvatel`, ['bod', [nejmensi[1], nejmensi[2]], 12], 'obec'] : null,
    ['🏔️', 'Nejvyšší hora', 'Sněžka', '1 603 m nad mořem – v Krkonoších na hranici s Polskem.', ['bod', [15.7397, 50.736], 11], 'snezka'],
    ['⬇️', 'Nejnižší místo', 'Hřensko', 'Hladina Labe, kde opouští Česko – jen asi 115 m nad mořem.', ['bod', [14.2453, 50.8747], 12], 'hrensko'],
    ['🏞️', 'Nejdelší řeka', 'Vltava', 'Asi 430 km – od Šumavy přes Prahu až do Labe u Mělníka.', ['vrstva', 'reky'], 'vltava'],
    ['⛵', 'Největší vodní plocha', 'Lipno', '48,7 km² – lidé mu říkají jihočeské moře.', ['bod', [14.12, 48.69], 10], 'lipno'],
    ['🧭', 'Sousedé', '4 státy', 'Německo, Polsko, Slovensko a Rakousko. Hranice s nimi měří dohromady asi 2 290 km.'],
  ].filter(Boolean);
  const cteni = karty.map(([, nadpis, hodnota, pozn]) => `${nadpis}: ${hodnota}. ${pozn}`).join(' ');
  return okno('cesko-v-cislech', '🇨🇿 Česko v číslech', 'Kolik nás je, kolik máme obcí a okresů a co je u nás nej. Karty s tlačítkem ti ukážou místo na mapě.',
    h('div', { class: 'cesko-cisla' }, ...karty.map(([ikona, nadpis, hodnota, pozn, akce, id]) => {
      const obsah = [h('span', { class: 'cesko-cisla-ikona', 'aria-hidden': 'true' }, ikona), h('small', {}, nadpis), h('strong', {}, hodnota), pozn ? h('span', {}, pozn) : null];
      if (!akce) return h('div', { class: 'cesko-cisla-karta' }, ...obsah);
      return h('button', { type: 'button', class: 'cesko-cisla-karta', 'data-cil': id || akce[1], onclick: () => (akce[0] === 'vrstva' ? vrstva(akce[1]) : ukaz(akce[1], akce[2])) },
        ...obsah, h('span', { class: 'cesko-cisla-akce' }, akce[0] === 'vrstva' ? '🗺️ Ukázat na mapě' : '📍 Ukázat'));
    })),
    h('div', { class: 'kviz-tlacitka' }, tlacitkoHlas(h, cteni, 'Přečíst Česko v číslech', { napis: '🔊 Přečíst' })),
    h('p', { class: 'poznamka' }, 'Obce a počty obyvatel podle Wikidat – čísla se rok od roku trochu mění.'));
}

// ------------------------------------------------------------------ listy k tisku (dávka 540)
// Pracovní listy, plakáty a kartičky z dat glóbu – každý na A4. tiskni(akce) list sestaví a otevře tisk.
export const LISTY_K_TISKU = [
  ['🖍️ Vlajky k vybarvení', [
    ['tiskVlajekEvropa', '🌍', 'Vlajky Evropy', '45 vlajek, 6 na stránku – barvy si dítě musí pamatovat'],
    ['tiskVlajekAsie', '🌏', 'Vlajky Asie', '48 vlajek k vybarvení'],
    ['tiskVlajekAfrika', '🌍', 'Vlajky Afriky', '54 vlajek k vybarvení'],
    ['tiskVlajekSevAmerika', '🌎', 'Vlajky Severní a Střední Ameriky', '23 vlajek k vybarvení'],
    ['tiskVlajekJizAmerika', '🌎', 'Vlajky Jižní Ameriky', '12 vlajek k vybarvení'],
    ['tiskVlajekOceanie', '🌏', 'Vlajky Austrálie a Oceánie', '14 vlajek k vybarvení'],
  ]],
  ['📝 Testy s klíčem', [
    ['tiskTestHistorie', '📜', 'Test: krátká historie států', '12 otázek a klíč pro učitele – každý test jiný'],
    ['tiskTestZvirat', '🐾', 'Test: zvířata světa', 'Kde žijí, co jedí, které je větší – s klíčem'],
    ['tiskTestRostlin', '🌱', 'Test: rostliny světa a Česka', 'Kde rostou a kdy kvetou – s klíčem'],
  ]],
  ['🐾 Zvířata', [
    ['tiskZvirataProstredi', '🐾', 'Kde žijí zvířata? Spoj čarou', 'Osm zvířat a osm prostředí – s klíčem'],
    ['tiskCoJi', '🍽️', 'Co jí zvíře?', 'Býložravec, masožravec, hmyzožravec, nebo všežravec – s klíčem'],
    ['tiskKarticekZvirat', '✂️', 'Kartičky zvířat k vystřižení', 'Velikost, váha, potrava a prostředí – na řazení i kvarteto'],
    ['tiskPlakatuZvirat', '🌍', 'Plakát: zvířata světa podle prostředí', 'Savany, pralesy, pouště, moře, hory…'],
    ['tiskSbirkyZvirat', '☑️', 'Moje sbírka zvířat', 'Která zvířata už máš objevená – a která tě čekají'],
  ]],
  ['🌷 Příroda', [
    ['tiskRostlinCeska', '🌷', 'Kdy kvetou vzácné rostliny Česka', 'Kalendář kvetení na celý rok'],
    ['tiskGejziru', '⛲', 'Plakát: gejzíry a horké prameny', 'Old Faithful, Strokkur, Karlovy Vary…'],
  ]],
  ['🇨🇿 Česko', [
    ['tiskOkresu', '🗺️', 'Okresy Česka k vybarvení', 'Slepá mapa 77 okresů s písmeny starých SPZ'],
    ['tiskKarticekSpz', '🚗', 'Staré SPZ – kartičky k vystřižení', 'Písmena na jedné straně, okres na druhé'],
    ['tiskTrojmezi', '🔺', 'Trojmezí Česka', 'Kde se potkávají hranice tří států – s řešením'],
    ['tiskMehoOkresu', '🏡', 'Můj okres', 'Obrys okresu, kde bydlíš, se sousedy a okresním městem'],
  ]],
  ['🌐 Svět', [
    ['tiskSportu', '🏅', 'Odkud jsou sporty a hry?', 'Fotbal, šachy, lego… – s řešením'],
    ['tiskMoreStatu', '🌊', 'Bez moře, na ostrově, nebo u moře?', 'Státy s vlajkami – s klíčem'],
    ['tiskHodin', '🕰️', 'Orloje a hodiny – nakresli ručičky', 'Šest ciferníků a klíč'],
  ]],
];
export function otevriListyKTisku({ tiskni }) {
  const sekce = LISTY_K_TISKU.map(([nadpis, listy]) => h('section', { class: 'listy-tisk' }, h('h3', {}, nadpis),
    h('div', { class: 'listy-tisk-mriz' }, ...listy.map(([akce, ikona, nazev, popis]) => h('button', {
      type: 'button', class: 'listy-tisk-list', 'data-akce': akce, onclick: () => tiskni(akce),
    }, h('span', { class: 'listy-tisk-ikona', 'aria-hidden': 'true' }, ikona), h('strong', {}, nazev), h('small', {}, popis))))));
  const tema = h('select', { id: 'listy-k-tisku-tema', onchange: () => sekce.forEach((s, i) => { s.hidden = tema.value !== '' && tema.value !== String(i); }) },
    h('option', { value: '' }, 'Všechna témata'), ...LISTY_K_TISKU.map(([nadpis], i) => h('option', { value: i }, nadpis.slice(nadpis.indexOf(' ') + 1))));
  return okno('listy-k-tisku', '🖨️ Listy k tisku', 'Pracovní listy, plakáty a kartičky na A4. Úkoly mají klíč pro rodiče – na další stránce, nebo vzhůru nohama dole.',
    h('div', { class: 'list-tema' }, h('label', { for: tema.id }, 'Téma'), tema), ...sekce,
    h('p', { class: 'poznamka' }, 'Tip: v okně tisku jde místo tiskárny vybrat „Uložit jako PDF“.'));
}
