// Pro rodiče: přehled pokroku (z dat v tomhle prohlížeči) a vlastní kvízy – hrát hned nebo poslat odkazem.
import { h } from './dom.js?v=27f8bd49';
import { TEMATA, doOdkazu } from './kviz.js?v=27f8bd49';

const EU = ['BEL', 'BGR', 'CZE', 'DNK', 'EST', 'FIN', 'FRA', 'HRV', 'IRL', 'ITA', 'CYP', 'LTU', 'LVA', 'LUX', 'HUN', 'MLT', 'DEU', 'NLD', 'POL',
  'PRT', 'AUT', 'ROU', 'GRC', 'SVK', 'SVN', 'ESP', 'SWE'];
const SVETADILY = {
  evropa: 'Evropa', asie: 'Asie', afrika: 'Afrika', severni_amerika: 'Severní Amerika', jizni_amerika: 'Jižní Amerika', oceanie: 'Austrálie a Oceánie',
};
const TEMATA_VLASTNI = { staty: 'Státy na mapě', vlajky: 'Vlajky', mesta: 'Hlavní města', anglicky: 'Anglické názvy' };
const zamichej = (pole) => {
  const a = [...pole];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const nacti = (klic) => {
  try { return JSON.parse(localStorage.getItem(klic) || '{}'); } catch { return {}; }
};

export class Rodice {
  /** @param {object} api – info(), data(soubor), cesko(), pas, denni, skola, denik, hraj(vyzva), zpet() */
  constructor(api) {
    this.api = api;
    this.vybrane = new Set();
    this.tema = 'staty';
    this.rezim = 'najdi';
  }

  // Jméno položky kvízu podle klíče (státy jsou kódy, hlavní města „KÓD:jméno“, jinde přímo jméno).
  nazev(tema, klic) {
    const info = this.api.info();
    if (['staty', 'vlajky', 'siluety', 'hymny', 'stopy', 'jidla', 'anglicky'].includes(tema)) return info[klic]?.name || klic;
    if (tema === 'mesta') return klic.split(':').slice(1).join(':');
    return klic.replace(/^[a-z]:/, '');
  }

  prehled() {
    const rekordy = nacti('globus-kviz-rekordy');
    const chyby = nacti('globus-kviz-chyby');
    const pas = this.api.pas.souhrn();
    const lekce = this.api.skola?.souhrn() || { hotovo: 0, tri: 0, celkem: 0 };
    const vysledky = Object.entries(rekordy).map(([klic, r]) => {
      const [tema, rezim, oblast] = klic.split('|');
      return { nazev: `${TEMATA[tema]?.nazev || tema}${oblast && oblast !== 'svet' && oblast !== 'cesko' ? ` · ${oblast.replace(/^\d+_/, '').replace(/_/g, ' ')}` : ''}`, rezim, pomer: r.body / Math.max(1, r.z), r };
    }).sort((a, b) => b.pomer - a.pomer);
    const plete = Object.entries(chyby).flatMap(([tema, polozky]) => Object.entries(polozky).map(([klic, n]) => ({ tema, klic, n })))
      .sort((a, b) => b.n - a.n).slice(0, 12);
    return h('section', { class: 'rodice-prehled' },
      h('h3', {}, '📊 Přehled'),
      h('div', { class: 'rodice-karty' },
        h('div', {}, h('strong', {}, `${pas.staty}/${pas.celkem}`), h('small', {}, 'objevených států')),
        h('div', {}, h('strong', {}, `${lekce.hotovo}/${lekce.celkem}`), h('small', {}, `lekcí ve Škole (${lekce.tri}× na 3 hvězdy)`)),
        h('div', {}, h('strong', {}, `${this.api.denni?.nejdelsi || 0}`), h('small', {}, 'nejdelší série otázek dne')),
        h('div', {}, h('strong', {}, `${this.api.denik?.mista.length || 0}`), h('small', {}, 'míst v deníku'))),
      h('h4', {}, 'Nejlepší výsledky v kvízech'),
      vysledky.length ? h('ul', { class: 'rodice-seznam' }, ...vysledky.slice(0, 12).map((v) => h('li', {},
        h('span', {}, v.nazev), h('strong', {}, `${v.r.body} z ${v.r.z}`)))) : h('p', { class: 'poznamka' }, 'Zatím žádný dohraný kvíz.'),
      h('h4', {}, 'Co se nejčastěji plete'),
      plete.length ? h('div', { class: 'stitky' }, ...plete.map((x) => h('span', { class: 'stitek', title: TEMATA[x.tema]?.nazev || x.tema },
        `${this.nazev(x.tema, x.klic)} · ${TEMATA[x.tema]?.nazev || x.tema}`)))
        : h('p', { class: 'poznamka' }, 'Zatím nic – nebo se všechno daří. 😊'),
      h('p', { class: 'poznamka' }, 'Údaje jsou jen v tomhle prohlížeči. Na procvičení chyb má kvíz tlačítko „Procvič chyby“.'));
  }

  // Klíče kvízu pro vybrané státy.
  async klice() {
    const ids = [...this.vybrane];
    if (this.tema !== 'mesta') return ids;
    const d = await this.api.data('mesta.json');
    return d.features.filter((f) => f.properties.typ === 'hl' && this.vybrane.has(f.properties.id)).map((f) => `${f.properties.id}:${f.properties.name}`);
  }

  async vytvor(nazev) {
    const k = zamichej(await this.klice()).slice(0, 30);
    if (k.length < 4) return null;
    return { t: this.tema, r: this.rezim, k, b: null, z: k.length, vlastni: nazev || 'Vlastní kvíz' };
  }

  vlastniKviz(el) {
    const info = this.api.info();
    const staty = Object.entries(info).filter(([, s]) => s.stat).sort(([, a], [, b]) => a.name.localeCompare(b.name, 'cs'));
    const pocet = h('strong', {});
    const nazev = h('input', { type: 'text', class: 'denik-poznamka', maxlength: 60, placeholder: 'Název kvízu (třeba „Státy EU na test“)' });
    const stavEl = h('p', { class: 'poznamka' });
    const zaskrtnuti = new Map();
    const obnov = () => {
      pocet.textContent = `${this.vybrane.size} vybráno`;
      for (const [id, cb] of zaskrtnuti) cb.checked = this.vybrane.has(id);
    };
    const sada = (ids, jmeno) => h('button', {
      type: 'button', class: 'stitek', onclick: () => { this.vybrane = new Set(ids.filter((id) => info[id]?.stat)); nazev.value = jmeno; obnov(); },
    }, jmeno);
    const velke = staty.filter(([, s]) => s.rozloha).sort(([, a], [, b]) => b.rozloha - a.rozloha).slice(0, 15).map(([id]) => id);
    const vyberSelect = (moznosti, hodnota, zmena) => h('select', { class: 'tema-vyber', onchange: (e) => zmena(e.target.value) },
      ...Object.entries(moznosti).map(([k, v]) => h('option', { value: k, selected: k === hodnota }, v)));
    const skupiny = Object.entries(SVETADILY).map(([kont, jmeno]) => {
      const v = staty.filter(([, s]) => s.kont === kont);
      return h('details', { class: 'rodice-kontinent' },
        h('summary', {}, `${jmeno} (${v.length})`),
        h('div', { class: 'stitky' },
          h('button', { type: 'button', class: 'stitek', onclick: () => { v.forEach(([id]) => this.vybrane.add(id)); obnov(); } }, '+ celý světadíl'),
          h('button', { type: 'button', class: 'stitek', onclick: () => { v.forEach(([id]) => this.vybrane.delete(id)); obnov(); } }, '− zrušit')),
        h('div', { class: 'rodice-staty' }, ...v.map(([id, s]) => {
          const cb = h('input', { type: 'checkbox', onchange: (e) => { if (e.target.checked) this.vybrane.add(id); else this.vybrane.delete(id); obnov(); } });
          zaskrtnuti.set(id, cb);
          return h('label', {}, cb, ` ${s.name}`);
        })));
    });
    const hraj = async (poslat) => {
      const d = await this.vytvor(nazev.value.trim());
      if (!d) { stavEl.textContent = 'Vyber aspoň 4 státy.'; return; }
      if (!poslat) { this.api.hraj(d); return; }
      const url = `${location.origin}${location.pathname}?vyzva=${doOdkazu(d)}`;
      try {
        if (navigator.share) await navigator.share({ title: d.vlastni, text: `Kvíz na Glóbu: ${d.vlastni}`, url });
        else { await navigator.clipboard.writeText(url); stavEl.textContent = 'Odkaz je zkopírovaný – pošli ho dítěti nebo třídě.'; }
      } catch (e) {
        if (e?.name !== 'AbortError') stavEl.replaceChildren('Zkopíruj si odkaz: ', h('input', { class: 'kviz-odkaz', value: url, readonly: true, onfocus: (ev) => ev.target.select() }));
      }
    };
    obnov();
    return h('section', { class: 'rodice-vlastni' },
      h('h3', {}, '🧩 Vlastní kvíz'),
      h('p', { class: 'poznamka' }, 'Vyber státy (třeba co se probírá ve škole), téma a režim. Kvíz jde hrát hned, nebo ho pošli odkazem – na druhém zařízení se otevře se stejnými otázkami.'),
      h('div', { class: 'stitky' },
        sada(EU, 'Státy Evropské unie'), sada(['DEU', 'POL', 'SVK', 'AUT', 'HUN'], 'Česko a okolí'), sada(velke, 'Největší státy světa'),
        sada(staty.filter(([, s]) => s.kont === 'evropa').map(([id]) => id), 'Celá Evropa')),
      h('div', { class: 'rodice-volby' },
        h('label', {}, 'Téma ', vyberSelect(TEMATA_VLASTNI, this.tema, (v) => { this.tema = v; })),
        h('label', {}, 'Režim ', vyberSelect({ najdi: 'Najdi na mapě', poznej: 'Poznej (4 možnosti)' }, this.rezim, (v) => { this.rezim = v; }))),
      nazev,
      h('p', {}, pocet, ' · otázek bude nejvýš 30'),
      ...skupiny,
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => hraj(false) }, '▶ Hrát teď'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => hraj(true) }, '🔗 Poslat odkaz')),
      stavEl);
  }

  vykresli(el, navic = null) {
    el.replaceChildren(
      h('div', { class: 'dialog-hlava' },
        h('div', {}, h('h2', {}, '👪 Pro rodiče'), h('p', {}, 'Jak se dítěti daří, vlastní kvízy, profily dětí, zámek, přestávky a soukromí.')),
        h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
      h('div', { class: 'pas-telo' },
        this.prehled(),
        this.vlastniKviz(el),
        ...(navic?.() || []),
        h('p', { class: 'pas-pata' }, h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => this.api.zpet() }, '← Zpět do pasu'))));
  }
}
