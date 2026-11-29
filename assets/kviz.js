// Kvíz „slepá mapa“ přímo na glóbu.
//   * Najdi – zobrazí se název (u vlajek jen vlajka), hráč klikne na mapu.
//   * Poznej – místo se na mapě zvýrazní, hráč vybere správný název ze čtyř možností.
//   * Kde to je? – fotka nebo otázka (rekordy), hráč klikne na mapu; počítá se vzdálenost.
// Témata: státy, hlavní města, vlajky, řeky, pohoří, moře, přírodní krajiny, fotokvíz, rekordy
// + kraje, krajská města, řeky, hory a rekordy Česka.
// Kvíz si pamatuje chyby, umí z nich udělat kolo „Procvič chyby“ a z výsledku výzvu pro kamaráda.
import * as maplibregl from './vendor/maplibre-gl/maplibre-gl.mjs';
import { h } from './dom.js?v=0b7787b1';
import { mluv, tlacitkoHlas, umiCesky, ztlum } from './hlas.js?v=0b7787b1';
import { oblouk, vzdalenost } from './mereni.js?v=0b7787b1';

const POCET_OTAZEK = 10;
const POKUSY = 3;
const MALY_STAT = 5000; // km² – úroveň „bez malých států“ vynechá Vatikán, Monako, ostrůvky…
const REZIMY = {
  najdi: { nazev: 'Najdi na mapě', popis: 'Ukážu název, ty klikneš na mapu.' },
  poznej: { nazev: 'Poznej', popis: 'Ukážu místo, ty vybereš název.' },
  kde: { nazev: 'Kde to je?', popis: 'Ukážu fotku nebo otázku, ty klikneš na mapu.' },
};
const TEMATA = {
  staty: { nazev: 'Státy', skupina: 'svet', urovne: true, zdroj: 'staty', klik: ['stat-vyber-plocha'], b: 6 },
  mesta: { nazev: 'Hlavní města', skupina: 'svet', zdroj: 'mesta', klik: ['hlavni-body'], b: 12, bod: true },
  vlajky: { nazev: 'Vlajky', skupina: 'svet', urovne: true, zdroj: 'staty', klik: ['stat-vyber-plocha'], b: 6 },
  reky: { nazev: 'Řeky', skupina: 'svet', zdroj: 'reky', klik: ['reky-cary'], b: 10 },
  pohori: { nazev: 'Pohoří', skupina: 'svet', zdroj: 'pohori', klik: ['pohori-plochy'], b: 3 },
  more: { nazev: 'Moře a oceány', skupina: 'svet', rezimy: ['poznej'], bod: true },
  krajiny: { nazev: 'Přírodní krajiny', skupina: 'svet', zdroj: 'biomy', klik: ['biomy-plochy'], b: 2, bezOblasti: true },
  foto: { nazev: 'Fotokvíz', skupina: 'svet', rezimy: ['kde'] },
  rekordy: { nazev: 'Rekordy Země', skupina: 'svet', rezimy: ['kde'], bezOblasti: true },
  cz_kraje: { nazev: 'Kraje', skupina: 'cesko', zdroj: 'cz-kraje', klik: ['cz-kraje-plocha'], b: 4 },
  cz_mesta: { nazev: 'Krajská města', skupina: 'cesko', zdroj: 'cz-mesta', klik: ['cz-mesta-body'], b: 12, bod: true },
  cz_reky: { nazev: 'Řeky', skupina: 'cesko', zdroj: 'cz-reky', klik: ['cz-reky-1', 'cz-reky-2'], b: 10 },
  cz_pohori: { nazev: 'Hory', skupina: 'cesko', zdroj: 'cz-pohori', klik: ['cz-pohori-pasy'], b: 3 },
  cz_rekordy: { nazev: 'Rekordy Česka', skupina: 'cesko', rezimy: ['kde'] },
};
const OTAZKA_POZNEJ = {
  staty: 'Co je to za stát?', mesta: 'Které hlavní město svítí?', vlajky: 'Čí je to vlajka?', reky: 'Která řeka svítí žlutě?',
  pohori: 'Které pohoří svítí žlutě?', more: 'Jak se jmenuje moře nebo oceán u kroužku?', cz_kraje: 'Který kraj svítí žlutě?',
  cz_mesta: 'Které krajské město svítí?', cz_reky: 'Která řeka svítí žlutě?', cz_pohori: 'Které hory svítí žlutě?',
  krajiny: 'Která přírodní krajina svítí žlutě?',
};
const RADA_NAJDI = {
  staty: 'Klikni na ten stát na mapě. Můžeš přibližovat a otáčet.',
  mesta: 'Klikni na červenou tečku toho hlavního města.',
  vlajky: 'Klikni na stát, kterému vlajka patří.',
  reky: 'Klikni přímo na modrou čáru řeky.',
  pohori: 'Klikni na hnědou plochu pohoří.',
  cz_kraje: 'Klikni na ten kraj.',
  cz_mesta: 'Klikni na tečku toho města.',
  cz_reky: 'Klikni přímo na modrou čáru řeky.',
  cz_pohori: 'Klikni na hnědou plochu hor.',
  krajiny: 'Klikni někam, kde je tahle krajina.',
};
const MIMO = {
  staty: 'Tady je moře 🌊 – klikni na pevninu.', vlajky: 'Tady je moře 🌊 – klikni na pevninu.',
  mesta: 'Tam žádné hlavní město není – klikni přímo na červenou tečku.', reky: 'Tady žádná řeka není – klikni přímo na modrou čáru.',
  pohori: 'Tady žádné pohoří není – zkus to jinde.', cz_kraje: 'Klikni dovnitř Česka.', cz_mesta: 'Klikni přímo na tečku města.',
  cz_reky: 'Tady žádná řeka není – klikni přímo na modrou čáru.', cz_pohori: 'Tady žádné hory nejsou – zkus to jinde.',
  krajiny: 'Tady je moře 🌊 – klikni na pevninu.',
};
const UROVNE = { lehci: 'Bez malých států', vse: 'Všechny státy' };
const POCHVALY = ['Správně!', 'Výborně!', 'Paráda!', 'Přesně tak!', 'Skvělé!', 'Bezva!'];

const nahodne = (pole) => pole[Math.floor(Math.random() * pole.length)];
function zamichej(pole) {
  const a = [...pole];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function nacti(klic, vychozi) {
  try { return { ...vychozi, ...JSON.parse(localStorage.getItem(klic) || '{}') }; } catch { return { ...vychozi }; }
}
function uloz(klic, hodnota) {
  try { localStorage.setItem(klic, JSON.stringify(hodnota)); } catch { /* soukromé okno */ }
}
const zbyva = (n) => (n === 1 ? 'zbývá 1 pokus' : n >= 2 && n <= 4 ? `zbývají ${n} pokusy` : `zbývá ${n} pokusů`);
const otazek = (n) => (n === 1 ? '1 otázka' : n >= 2 && n <= 4 ? `${n} otázky` : `${n} otázek`);
const cislo = new Intl.NumberFormat('cs-CZ');
// Výzva pro kamaráda: nastavení a otázky zabalené do odkazu (base64url).
const doOdkazu = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const zOdkazu = (t) => JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/')))));

function bboxGeometrie(g) {
  let w = 180, s = 90, e = -180, n = -90;
  const projdi = (c) => {
    if (typeof c[0] === 'number') {
      w = Math.min(w, c[0]); e = Math.max(e, c[0]); s = Math.min(s, c[1]); n = Math.max(n, c[1]);
    } else c.forEach(projdi);
  };
  projdi(g.coordinates);
  return [w, s, e, n];
}

export class Kviz {
  /**
   * @param {object} api – napojení na zbytek stránky:
   *   map, info() → údaje o státech, data(soubor) → Promise s JSON, cesko() → Promise s daty o Česku,
   *   oblasti, zoomCeleZeme(), zapni(tema), vypni(), priletNa(idStatu, maxZoom, oddalit),
   *   priletNaRamecek(bbox, maxZoom, oddalit), posun() → odsazení středu kvůli panelu
   */
  constructor(api) {
    this.api = api;
    this.map = api.map;
    this.panel = document.getElementById('kviz');
    this.otevreny = false; // panel kvízu je vidět
    this.hraje = false; // probíhá kolo – kliknutí do mapy patří kvízu
    this.nastaveni = nacti('globus-kviz', { tema: 'staty', rezim: 'najdi', oblast: '01_Evropa', uroven: 'lehci', vyber: 'vse', predcitat: false });
    if (!TEMATA[this.nastaveni.tema]) this.nastaveni.tema = 'staty';
    this.rekordy = nacti('globus-kviz-rekordy', {});
    this.chybyDb = nacti('globus-kviz-chyby', {});
    this.oznaceno = [];
    this.znacka = null;
    this.cache = {};
    document.addEventListener('keydown', (e) => {
      if (!this.otevreny) return;
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) return this.zavri();
      // Enter na tlačítku „Další“ už tlačítko samo zmáčkne – tady jen když je fokus jinde (např. na mapě).
      if (e.key === 'Enter' && this.vyreseno && this.hraje && !e.target.closest?.('button, input, textarea, a')) {
        e.preventDefault();
        this.dalsi();
      }
    });
  }

  get tema() { return TEMATA[this.nastaveni.tema]; }
  get rezim() {
    const r = this.tema.rezimy || ['najdi', 'poznej'];
    return r.includes(this.nastaveni.rezim) ? this.nastaveni.rezim : r[0];
  }

  // ------------------------------------------------------------ obrazovky
  otevri() {
    this.otevreny = true;
    this.panel.hidden = false;
    document.body.classList.add('kviz-otevreny');
    this.api.zapni(this.nastaveni.tema);
    this.ukazNastaveni();
  }

  zavri() {
    if (!this.otevreny) return;
    this.uklid();
    ztlum();
    this.hraje = false;
    this.otevreny = false;
    this.panel.hidden = true;
    document.body.classList.remove('kviz-otevreny');
    this.api.vypni();
  }

  obrazovka(...obsah) {
    this.panel.replaceChildren(
      h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Ukončit kvíz', onclick: () => this.zavri() }, '×'),
      ...obsah.filter(Boolean));
  }

  async ukazNastaveni() {
    this.hraje = false;
    this.uklid();
    const n = this.nastaveni;
    const zmen = (k, v) => {
      n[k] = v;
      uloz('globus-kviz', n);
      if (k === 'tema') this.api.zapni(v);
      this.ukazNastaveni();
    };
    const volba = (skupina, hodnoty, popisky, klic = skupina) => h('div', { class: `kviz-volby kviz-volby-${klic}`, role: 'radiogroup', 'aria-label': skupina },
      ...Object.entries(hodnoty).map(([k, v]) => h('button', {
        type: 'button', role: 'radio', class: 'kviz-volba', 'aria-checked': String(n[klic] === k || (klic === 'rezim' && this.rezim === k)),
        onclick: () => zmen(klic, k),
      }, typeof v === 'string' ? v : h('span', {}, h('strong', {}, v.nazev), popisky ? h('small', {}, v.popis) : null))));
    const temata = (skupina) => Object.fromEntries(Object.entries(TEMATA).filter(([, t]) => t.skupina === skupina).map(([k, t]) => [k, t.nazev]));
    const rezimy = Object.fromEntries((this.tema.rezimy || ['najdi', 'poznej']).map((r) => [r, REZIMY[r]]));
    const oblasti = Object.fromEntries(Object.entries(this.api.oblasti).filter(([k]) => k !== '08_Cesko').map(([k, o]) => [k, o.nazev]));
    const info = h('p', { class: 'kviz-info' }, 'Připravuji otázky…');
    const chybyPocet = Object.keys(this.chybyDb[n.tema] || {}).length;
    if (n.vyber === 'chyby' && !chybyPocet) n.vyber = 'vse';
    this.obrazovka(
      h('p', { class: 'nadtitul' }, 'Kvíz · slepá mapa'),
      h('h2', {}, 'Co si procvičíme?'),
      h('h3', {}, 'Svět'),
      volba('tema-svet', temata('svet'), false, 'tema'),
      h('h3', {}, 'Česko'),
      volba('tema-cesko', temata('cesko'), false, 'tema'),
      h('h3', {}, 'Jak'),
      volba('rezim', rezimy, true),
      this.tema.skupina === 'svet' && !this.tema.bezOblasti ? h('h3', {}, 'Oblast') : null,
      this.tema.skupina === 'svet' && !this.tema.bezOblasti ? volba('oblast', oblasti) : null,
      this.tema.urovne ? h('h3', {}, 'Obtížnost') : null,
      this.tema.urovne ? volba('uroven', UROVNE) : null,
      chybyPocet ? h('h3', {}, 'Otázky') : null,
      chybyPocet ? volba('vyber', { vse: 'Všechny', chyby: `Procvič chyby (${chybyPocet})` }) : null,
      umiCesky() ? h('label', { class: 'kviz-prepinac' },
        h('input', { type: 'checkbox', checked: n.predcitat, onchange: (e) => { n.predcitat = e.target.checked; uloz('globus-kviz', n); } }),
        ' 🔊 Předčítat otázky nahlas') : null,
      info,
      h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start() }, 'Začít kvíz'));
    try {
      const vsechny = await this.vyberPolozky();
      const rekord = this.rekordy[this.klicRekordu()];
      info.textContent = `${otazek(Math.min(POCET_OTAZEK, vsechny.length))} z ${vsechny.length}${rekord ? ` · tvůj rekord ${rekord.body} z ${rekord.z}` : ''}`;
    } catch (e) {
      console.warn(e);
      info.textContent = 'Data pro kvíz se nepodařilo načíst – zkontroluj připojení.';
    }
  }

  // ------------------------------------------------------------ položky kvízu
  async polozkyTematu(tema) {
    if (this.cache[tema]) return this.cache[tema];
    const info = this.api.info();
    const stat = Object.entries(info).filter(([, s]) => s.stat);
    let out = [];
    if (tema === 'staty' || tema === 'vlajky') {
      out = stat.filter(([, s]) => tema === 'staty' || s.iso2).map(([id, s]) => ({
        id, klic: id, name: s.name, bbox: s.bbox, bod: s.bod, iso2: s.iso2, atlas: s.atlas, rozloha: s.rozloha, mesto: s.mesta?.[0],
      }));
    } else if (tema === 'mesta') {
      const d = await this.api.data('mesta.json');
      out = d.features.filter((f) => f.properties.typ === 'hl' && info[f.properties.id]?.stat).map((f) => {
        const s = info[f.properties.id];
        return { id: f.properties.mid, klic: `${f.properties.id}:${f.properties.name}`, name: f.properties.name, stat: s.name, bod: f.geometry.coordinates, atlas: s.atlas, a3: f.properties.id };
      });
    } else if (tema === 'reky') {
      const d = await this.api.data('reky_rejstrik.json');
      const videne = new Set();
      out = d.filter((r) => r.sr <= 4 && r.rids?.length && !videne.has(r.name) && videne.add(r.name)).map((r) => ({
        id: r.name, klic: r.name, name: r.name, ids: r.rids, bbox: r.bbox, bod: r.bod, atlas: r.atlas, vaha: r.delka,
      }));
    } else if (tema === 'pohori') {
      const d = await this.api.data('pohori.json');
      const videne = new Set();
      out = d.features.filter((f) => f.properties.name && f.properties.sr <= 4 && !videne.has(f.properties.name) && videne.add(f.properties.name)).map((f) => {
        const bbox = bboxGeometrie(f.geometry);
        return { id: f.properties.pid, klic: f.properties.name, name: f.properties.name, bbox, bod: [(bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2], atlas: f.properties.atlas };
      });
    } else if (tema === 'more') {
      const d = await this.api.data('priroda_popisky.json');
      const videne = new Set();
      out = d.features.filter((f) => (f.properties.vrstva === 'ocean' || (f.properties.vrstva === 'more' && f.properties.sr <= 3))
        && !videne.has(f.properties.name) && videne.add(f.properties.name)).map((f) => ({
        id: f.properties.name, klic: f.properties.name, name: f.properties.name, bod: f.geometry.coordinates,
        atlas: f.properties.vrstva === 'ocean' ? Object.keys(this.api.oblasti) : f.properties.atlas, ocean: f.properties.vrstva === 'ocean',
      }));
    } else if (tema === 'krajiny') {
      const [d, b] = await Promise.all([this.api.data('biomy.json'), this.api.data('biomy_body.json')]);
      out = d.features.map((f) => ({
        id: f.properties.bid, klic: f.properties.nazev, name: f.properties.nazev, popis: f.properties.popis,
        bod: b.features.find((x) => x.properties.bid === f.properties.bid)?.geometry.coordinates,
      }));
    } else if (tema === 'foto') {
      // Památky UNESCO s fotkou a českým článkem + zvířata (jen pro celý svět – žijí na více světadílech).
      const [u, z] = await Promise.all([this.api.data('unesco.json'), this.api.data('zvirata.json')]);
      out = u.features.filter((f) => f.properties.foto && f.properties.cesky && f.properties.wiki).map((f) => {
        const pp = f.properties;
        return {
          id: pp.id, klic: `u:${pp.id}`, name: pp.name, body: [f.geometry.coordinates], dosah: 500, druh: 'unesco',
          foto: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(pp.foto)}?width=640`,
          atlas: info[pp.stat]?.atlas || [], stat: info[pp.stat]?.name,
        };
      });
      const zvirata = new Map();
      for (const f of z.features) {
        const pp = f.properties;
        if (!zvirata.has(pp.zid)) zvirata.set(pp.zid, { id: `z${pp.zid}`, klic: `z:${pp.name}`, name: pp.name, body: [], dosah: 1300, druh: 'zvire', wiki: pp.wiki, zije: pp.zije, atlas: ['07_Cely_svet'] });
        zvirata.get(pp.zid).body.push(f.geometry.coordinates);
      }
      out.push(...zvirata.values());
    } else if (tema === 'rekordy' || tema === 'cz_rekordy') {
      const d = await this.api.data('rekordy.json');
      out = d.features.filter((f) => f.properties.skupina === (tema === 'rekordy' ? 'svet' : 'cesko')).map((f) => {
        const pp = f.properties;
        return {
          id: pp.id, klic: pp.id, name: pp.misto, otazka: pp.otazka, body: [f.geometry.coordinates], dosah: pp.polomer,
          hodnota: pp.hodnota, nazev: pp.nazev, ikona: pp.ikona, wiki: pp.wiki,
        };
      });
    } else {
      const cz = await this.api.cesko();
      const body = new Map(cz.popisky.features.map((f) => [`${f.properties.vrstva}:${f.properties.pid ?? f.properties.id}`, f.geometry.coordinates]));
      if (tema === 'cz_kraje') {
        out = cz.kraje.features.map((f) => ({ id: f.properties.id, klic: f.properties.id, name: f.properties.name, bbox: bboxGeometrie(f.geometry), bod: body.get(`kraj:${f.properties.id}`), mesto: f.properties.mesto }));
      } else if (tema === 'cz_mesta') {
        const kraje = new Map(cz.kraje.features.map((f) => [f.properties.id, f.properties.name]));
        out = cz.mesta.features.filter((f) => f.properties.typ !== 'mesto').map((f) => ({
          id: f.properties.cid, klic: f.properties.name, name: f.properties.name, bod: f.geometry.coordinates, kraj: kraje.get(f.properties.kraj), praha: f.properties.typ === 'hl',
        }));
      } else if (tema === 'cz_reky') {
        const pocet = {};
        for (const f of cz.reky.features) pocet[f.properties.name] = (pocet[f.properties.name] || 0) + 1;
        out = cz.reky.features.filter((f) => f.properties.r <= 2 && pocet[f.properties.name] === 1).map((f) => ({
          id: f.properties.rid, klic: f.properties.name, name: f.properties.name, bbox: bboxGeometrie(f.geometry), delka: f.properties.delka, usti: f.properties.usti,
        }));
      } else if (tema === 'cz_pohori') {
        out = cz.pohori.features.filter((f) => f.properties.druh === 'hlavni' && f.properties.r <= 2).map((f) => ({
          id: f.properties.pid, klic: f.properties.name, name: f.properties.name, bbox: bboxGeometrie(f.geometry), bod: body.get(`pohori:${f.properties.pid}`), vrchol: f.properties.vrchol,
        }));
      }
    }
    this.cache[tema] = out;
    return out;
  }

  async vyberPolozky() {
    const { tema, oblast, uroven, vyber } = this.nastaveni;
    let vse = await this.polozkyTematu(tema);
    if (vyber === 'chyby') {
      const chyby = this.chybyDb[tema] || {};
      return vse.filter((p) => chyby[p.klic]);
    }
    if (TEMATA[tema].skupina === 'svet' && !TEMATA[tema].bezOblasti && oblast !== '07_Cely_svet') vse = vse.filter((p) => p.atlas?.includes(oblast));
    if (TEMATA[tema].urovne && uroven === 'lehci') vse = vse.filter((p) => (p.rozloha ?? Infinity) >= MALY_STAT);
    return vse;
  }

  klicRekordu() {
    const { tema, oblast, uroven, vyber } = this.nastaveni;
    const t = TEMATA[tema];
    return [tema, this.rezim, t.skupina === 'svet' ? (t.bezOblasti ? 'svet' : oblast) : 'cesko', t.urovne ? uroven : '', vyber === 'chyby' ? 'chyby' : ''].join('|');
  }

  // ------------------------------------------------------------ hra
  async start() {
    this.pool = await this.polozkyTematu(this.nastaveni.tema);
    this.aktivniVyzva = null;
    if (this.vyzva) {
      // Výzva od kamaráda: přesně stejné otázky ve stejném pořadí.
      const podleKlice = new Map(this.pool.map((p) => [p.klic, p]));
      this.otazky = this.vyzva.k.map((k) => podleKlice.get(k)).filter(Boolean);
      this.vsechny = this.pool;
      this.aktivniVyzva = this.vyzva;
      this.vyzva = null;
    } else {
      this.vsechny = await this.vyberPolozky();
      if (!this.vsechny.length) return;
      // V kole „Procvič chyby“ přijdou nejdřív ty, které se pletou nejvíc.
      const chyby = this.chybyDb[this.nastaveni.tema] || {};
      this.otazky = (this.nastaveni.vyber === 'chyby'
        ? zamichej(this.vsechny).sort((a, b) => (chyby[b.klic] || 0) - (chyby[a.klic] || 0))
        : zamichej(this.vsechny)).slice(0, POCET_OTAZEK);
    }
    if (!this.otazky.length) return;
    this.poradi = 0;
    this.body = 0;
    this.chyby = [];
    this.hraje = true;
    if (this.rezim === 'najdi' || this.rezim === 'kde') this.ukazOblast();
    this.otazka();
  }

  // Odkaz s výzvou: kamarád dostane stejné otázky a uvidí, kolik bodů máš.
  async sdilejVyzvu(stavEl) {
    const n = this.nastaveni;
    const data = { t: n.tema, r: this.rezim, o: n.oblast, u: n.uroven, k: this.otazky.map((p) => p.klic), b: this.body, z: this.otazky.length };
    const url = `${location.origin}${location.pathname}?vyzva=${doOdkazu(data)}`;
    const text = `Zkus kvíz „${this.tema.nazev}“ na Glóbu! Mám ${this.body} z ${this.otazky.length} – překonáš mě?`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Glóbus – výzva', text, url });
        stavEl.textContent = 'Výzva je odeslaná. 👍';
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      stavEl.textContent = 'Odkaz je zkopírovaný – vlož ho kamarádovi do zprávy.';
    } catch (e) {
      if (e?.name === 'AbortError') return;
      stavEl.replaceChildren('Zkopíruj si odkaz: ', h('input', { class: 'kviz-odkaz', value: url, readonly: true, onfocus: (ev) => ev.target.select() }));
    }
  }

  // Otevře kvíz z odkazu s výzvou (?vyzva=…).
  prijmiVyzvu(token) {
    let d;
    try { d = zOdkazu(token); } catch { return false; }
    if (!d || !TEMATA[d.t] || !Array.isArray(d.k) || !d.k.length) return false;
    Object.assign(this.nastaveni, { tema: d.t, rezim: d.r, vyber: 'vse', ...(d.o ? { oblast: d.o } : {}), ...(d.u ? { uroven: d.u } : {}) });
    this.vyzva = d;
    this.otevreny = true;
    this.panel.hidden = false;
    document.body.classList.add('kviz-otevreny');
    this.api.zapni(d.t);
    const t = TEMATA[d.t];
    const oblast = t.skupina === 'cesko' ? 'Česko' : t.bezOblasti ? 'celý svět' : this.api.oblasti[d.o]?.nazev;
    this.obrazovka(
      h('p', { class: 'nadtitul' }, 'Výzva od kamaráda 🤝'),
      h('h2', {}, `${t.nazev}${oblast ? ` · ${oblast}` : ''}`),
      h('p', {}, `Kamarád měl ${d.b} z ${d.z}. Dostaneš úplně stejné otázky – překonáš ho?`),
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start() }, 'Přijmout výzvu'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { this.vyzva = null; this.ukazNastaveni(); } }, 'Ne, díky')));
    return true;
  }

  ukazOblast() {
    const t = this.tema;
    const kod = t.skupina === 'cesko' ? '08_Cesko' : (this.nastaveni.vyber === 'chyby' || t.bezOblasti ? '07_Cely_svet' : this.nastaveni.oblast);
    const o = this.api.oblasti[kod];
    this.map.flyTo({
      center: o.center, zoom: this.api.zoomCeleZeme() + (o.zoom - 1.4), pitch: 0, bearing: 0,
      offset: this.api.posun(), duration: 1600,
    });
  }

  otazka() {
    this.uklid();
    if (this.poradi >= this.otazky.length) return this.vysledek();
    this.cil = this.otazky[this.poradi];
    this.pokusy = 0;
    this.vyreseno = false;
    const tema = this.nastaveni.tema;
    const hlava = h('div', { class: 'kviz-hlava' },
      h('span', {}, `Otázka ${this.poradi + 1} z ${this.otazky.length}`),
      this.pocitadlo = h('span', { class: 'kviz-body' }, `★ ${this.body}`));
    const prubeh = h('div', { class: 'kviz-prubeh', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': this.otazky.length, 'aria-valuenow': this.poradi },
      h('span', { style: `width:${(this.poradi / this.otazky.length) * 100}%` }));
    this.zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' });
    this.tlacitka = h('div', { class: 'kviz-tlacitka' });
    const vlajka = (iso2, velka) => h('img', { class: `vlajka${velka ? ' vlajka-velka' : ''}`, src: `data/vlajky/${iso2}.png`, alt: velka ? 'Vlajka' : '', onerror: (e) => e.target.remove() });

    if (this.rezim === 'kde') {
      const c = this.cil;
      const rekord = tema === 'rekordy' || tema === 'cz_rekordy';
      const nadpis = rekord ? c.otazka : c.druh === 'zvire' ? `Kde žije ${c.name.toLowerCase()}?` : 'Kde je tohle místo?';
      let foto = null;
      if (tema === 'foto') {
        foto = h('img', { class: 'kviz-foto', src: c.foto || '', alt: 'Fotka – kde to je?', onerror: (e) => { e.target.hidden = true; } });
        if (!c.foto && c.wiki) {
          this.api.souhrn(c.wiki).then((sh) => { if (sh?.thumbnail?.source) foto.src = sh.thumbnail.source.replace(/\/\d+px-/, '/640px-'); });
        }
      }
      const napoveda = h('p', { class: 'kviz-napoveda' });
      if (tema === 'foto' && c.druh === 'unesco') {
        this.tlacitka.append(h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: (e) => { napoveda.textContent = `💡 ${c.name}`; e.currentTarget.remove(); } }, '💡 Nápověda'));
      }
      this.tlacitka.append(h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.ukazCil() }, 'Nevím – ukaž mi to'));
      this.zprava.textContent = 'Klikni na mapu tam, kde si myslíš, že to je. Můžeš přibližovat a otáčet.';
      this.obrazovka(hlava, prubeh, foto,
        h('div', { class: 'kviz-ukol' },
          rekord ? h('span', { class: 'kviz-ikona', 'aria-hidden': 'true' }, c.ikona) : null,
          h('div', {}, h('p', { class: 'nadtitul' }, 'Kde to je?'), h('h2', {}, nadpis, tlacitkoHlas(h, nadpis)), napoveda)),
        this.zprava, this.tlacitka);
      if (this.nastaveni.predcitat) mluv(nadpis);
    } else if (this.rezim === 'najdi') {
      const nazev = tema === 'vlajky' ? null : this.cil.name;
      const cteni = tema === 'vlajky' ? 'Čí je to vlajka? Klikni na ten stát.' : `Najdi na mapě: ${this.cil.name}`;
      this.tlacitka.append(h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.ukazCil() }, 'Nevím – ukaž mi to'));
      this.zprava.textContent = RADA_NAJDI[tema];
      this.obrazovka(hlava, prubeh,
        h('div', { class: 'kviz-ukol' },
          (tema === 'staty' || tema === 'vlajky') && this.cil.iso2 ? vlajka(this.cil.iso2, tema === 'vlajky') : null,
          h('div', {},
            h('p', { class: 'nadtitul' }, tema === 'vlajky' ? 'Čí je to vlajka?' : 'Najdi na mapě'),
            nazev ? h('h2', {}, nazev, tlacitkoHlas(h, cteni)) : h('h2', {}, 'Klikni na ten stát', tlacitkoHlas(h, cteni)),
            tema === 'mesta' ? h('p', { class: 'kviz-napoveda' }, `hlavní město státu ${this.cil.stat}`) : null)),
        this.zprava, this.tlacitka);
      if (this.nastaveni.predcitat) mluv(cteni);
    } else {
      this.zvyrazniCil();
      const moznosti = zamichej([this.cil, ...this.rusiveMoznosti(3)]);
      this.volby = h('div', { class: 'kviz-moznosti' }, ...moznosti.map((s) => h('button', {
        type: 'button', class: 'kviz-moznost', 'data-klic': s.klic, onclick: (e) => this.odpoved(s, e.currentTarget),
      }, s.name)));
      const otazka = OTAZKA_POZNEJ[tema];
      this.zprava.textContent = tema === 'vlajky' ? 'Vyber stát, kterému vlajka patří.' : 'Vyber správný název.';
      this.obrazovka(hlava, prubeh,
        h('div', { class: 'kviz-ukol' },
          tema === 'vlajky' && this.cil.iso2 ? vlajka(this.cil.iso2, true) : null,
          h('div', {}, h('p', { class: 'nadtitul' }, 'Poznej'), h('h2', {}, otazka, tlacitkoHlas(h, otazka)))),
        this.zprava, this.volby, this.tlacitka);
      if (this.nastaveni.predcitat) mluv(otazka);
    }
  }

  // Tři špatné možnosti – nejraději ze stejné oblasti, ať to není moc snadné.
  rusiveMoznosti(n) {
    const jine = (pole) => pole.filter((p) => p.klic !== this.cil.klic && p.name !== this.cil.name);
    const blizke = jine(this.vsechny.length >= 4 ? this.vsechny : this.pool);
    const vyber = zamichej(blizke).slice(0, n);
    if (vyber.length < n) vyber.push(...zamichej(jine(this.pool).filter((p) => !vyber.includes(p))).slice(0, n - vyber.length));
    return vyber;
  }

  zvyrazniCil() {
    const t = this.tema;
    const tema = this.nastaveni.tema;
    const c = this.cil;
    if (tema === 'vlajky') return; // vlajka se ukáže v panelu, stát až po odpovědi
    if (this.rezim === 'kde') return this.ukazOdpovedKde(null);
    if (t.zdroj) this.oznac(c, 'cil');
    if (tema === 'krajiny') {
      // Krajina je rozesetá po celém světě – ukázat celou Zemi.
      this.map.flyTo({ center: c.bod || [20, 10], zoom: this.api.zoomCeleZeme() + 0.2, pitch: 0, offset: this.api.posun(), duration: 1500 });
      return;
    }
    if (t.bod || tema === 'staty') this.pulz(c);
    if (tema === 'staty') this.api.priletNa(c.id, 4.8, 1.6);
    else if (c.bbox) this.api.priletNaRamecek(c.bbox, t.skupina === 'cesko' ? 7.5 : 5.5, t.skupina === 'cesko' ? 0.9 : 1.2);
    else if (c.bod) {
      const zoom = tema === 'more' ? (c.ocean ? 1.8 : 3.2) : tema === 'cz_mesta' ? 6.6 : 4.2;
      this.map.flyTo({ center: c.bod, zoom: this.api.zoomCeleZeme() + zoom - 1.4, pitch: 0, offset: this.api.posun(), duration: 1500 });
    }
  }

  // Kliknutí do mapy (jen v režimu „Najdi“).
  klik(e) {
    if (!this.hraje || this.vyreseno) return;
    if (this.rezim === 'kde') return this.ukazOdpovedKde([e.lngLat.lng, e.lngLat.lat]);
    if (this.rezim !== 'najdi') return;
    const t = this.tema;
    const tema = this.nastaveni.tema;
    const vrstvy = t.klik.filter((l) => this.map.getLayer(l));
    if (!vrstvy.length) return;
    const b = t.b;
    const okoli = this.map.queryRenderedFeatures([[e.point.x - b, e.point.y - b], [e.point.x + b, e.point.y + b]], { layers: vrstvy });
    const presne = this.map.queryRenderedFeatures(e.point, { layers: vrstvy });
    const klic = (f) => this.klicFeature(f);
    if (okoli.some((f) => klic(f) === this.idCile())) return this.spravne();
    // U teček vybrat tu nejbližší kliknutí.
    let trefa = presne[0] || okoli[0];
    if (t.bod && okoli.length > 1) {
      const vzd = (f) => {
        const p = this.map.project(f.geometry.coordinates);
        return Math.hypot(p.x - e.point.x, p.y - e.point.y);
      };
      trefa = okoli.slice().sort((a, c) => vzd(a) - vzd(c))[0];
    }
    if (!trefa) {
      // Po prvním přiblížení se dočítají podrobnější hranice – chvíli pak mapa nic nevrací.
      this.zprava.textContent = this.map.isSourceLoaded(t.zdroj) ? MIMO[tema] : 'Chvilku, mapa se ještě dokresluje… klikni znovu.';
      return;
    }
    this.pokusy += 1;
    const jmeno = this.jmenoFeature(trefa);
    this.oznacFeature(trefa, 'spatne', 1100);
    const zbyvaPokusu = POKUSY - this.pokusy;
    const tohle = `Tohle je ${jmeno || 'něco jiného'}.`;
    if (zbyvaPokusu <= 0) this.ukazCil(`${tohle} `);
    else this.zprava.textContent = `${tohle} Zkus to znovu – ${zbyva(zbyvaPokusu)}.`;
  }

  // „Kde to je?“: změří vzdálenost kliknutí od cíle, ukáže čáru a správné místo.
  ukazOdpovedKde(bod) {
    if (this.vyreseno) return;
    this.vyreseno = true;
    const c = this.cil;
    const tema = this.nastaveni.tema;
    const features = [];
    let cil = c.body[0];
    let km = null;
    if (bod) {
      cil = c.body.reduce((a, b) => (vzdalenost(bod, b) < vzdalenost(bod, a) ? b : a));
      km = vzdalenost(bod, cil);
      features.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: oblouk(bod, cil) } });
      features.push({ type: 'Feature', properties: { druh: 'klik' }, geometry: { type: 'Point', coordinates: bod } });
    }
    for (const b of c.body) features.push({ type: 'Feature', properties: { druh: 'cil' }, geometry: { type: 'Point', coordinates: b } });
    this.map.getSource('kviz-pomoc')?.setData({ type: 'FeatureCollection', features });
    const ok = km != null && km <= c.dosah;
    this.zapisChybu(!ok);
    if (ok) {
      this.body += 1;
      this.api.onSpravne?.(tema, c);
    } else this.chyby.push(c);
    this.pocitadlo.textContent = `★ ${this.body}`;
    // Pohled tak, aby bylo vidět kliknutí i cíl.
    const stred = bod ? oblouk(bod, cil)[Math.floor(oblouk(bod, cil).length / 2)] : cil;
    const zoom = Math.min(7, Math.max(this.api.zoomCeleZeme(), Math.log2(15000 / Math.max(km ?? 400, 30))));
    this.map.flyTo({ center: stred, zoom, pitch: 0, offset: this.api.posun(), duration: 1500 });
    const vysvetleni = tema === 'foto'
      ? (c.druh === 'zvire' ? `${c.name} – ${c.zije.toLowerCase()}.` : `${c.name}${c.stat ? ` (${c.stat})` : ''}.`)
      : `${c.nazev}: ${c.name} – ${c.hodnota}.`;
    const kmText = km == null ? null : km < 1 ? 'přesně na místě' : `${cislo.format(Math.round(km))} km`;
    this.zprava.replaceChildren(
      ok ? h('strong', { class: 'kviz-ok' }, `${nahodne(POCHVALY)} ${km < 50 ? 'Skoro přesně!' : `Jen ${kmText} od cíle.`}`)
        : h('strong', {}, km == null ? 'Tady to je:' : `Vedle o ${kmText}.`),
      ' ', vysvetleni);
    this.tlacitkoDalsi();
  }

  idCile() {
    const tema = this.nastaveni.tema;
    return tema === 'reky' || tema === 'cz_reky' ? this.cil.name : this.cil.id;
  }

  klicFeature(f) {
    const tema = this.nastaveni.tema;
    const p = f.properties;
    if (tema === 'staty' || tema === 'vlajky' || tema === 'cz_kraje') return f.id ?? p.id;
    if (tema === 'mesta') return p.mid;
    if (tema === 'reky' || tema === 'cz_reky') return p.name;
    if (tema === 'pohori' || tema === 'cz_pohori') return p.pid;
    if (tema === 'cz_mesta') return p.cid;
    return null;
  }

  jmenoFeature(f) {
    const tema = this.nastaveni.tema;
    if (tema === 'staty' || tema === 'vlajky') return this.api.info()[f.id ?? f.properties.id]?.name;
    if (tema === 'mesta') {
      const s = this.api.info()[f.properties.id];
      return s ? `${f.properties.name} (${s.name})` : f.properties.name;
    }
    if (tema === 'reky' || tema === 'cz_reky') return f.properties.name ? `řeka ${f.properties.name}` : 'jiná řeka';
    return f.properties.name;
  }

  hodnoceni(prvni) {
    const c = this.cil;
    const tema = this.nastaveni.tema;
    const pochvala = h('strong', { class: 'kviz-ok' }, prvni ? nahodne(POCHVALY) : 'Správně, napodruhé to vyšlo!');
    const text = {
      staty: ` ${c.name}${c.mesto ? ` – hlavní město ${c.mesto}.` : '.'}`,
      vlajky: ` Je to vlajka státu ${c.name}${c.mesto ? ` (hlavní město ${c.mesto})` : ''}.`,
      mesta: ` ${c.name} je hlavní město státu ${c.stat}.`,
      cz_kraje: c.id === 'CZ-10' ? ' Praha je hlavní město a zároveň samostatný kraj.' : ` ${c.name} – krajské město ${c.mesto}.`,
      cz_mesta: c.praha ? ' Praha je hlavní město Česka.' : ` ${c.name} je krajské město – ${c.kraj}.`,
      cz_reky: ` ${c.name}${c.delka ? ` – dlouhá asi ${c.delka} km` : ''}${c.usti ? `, vlévá se do: ${c.usti}` : ''}.`,
      cz_pohori: ` ${c.name}${c.vrchol ? ` – nejvyšší vrchol ${c.vrchol}` : ''}.`,
    }[tema] ?? ` ${c.name}.`;
    return [pochvala, text];
  }

  spravne() {
    this.vyreseno = true;
    const napoprve = this.pokusy === 0;
    this.zapisChybu(!napoprve);
    this.api.onSpravne?.(this.nastaveni.tema, this.cil);
    if (napoprve) this.body += 1;
    else this.chyby.push(this.cil);
    this.pocitadlo.textContent = `★ ${this.body}`;
    this.oznac(this.cil, 'spravne');
    this.zprava.replaceChildren(...this.hodnoceni(napoprve));
    this.tlacitkoDalsi();
  }

  ukazCil(uvod = '') {
    if (this.vyreseno) return;
    this.vyreseno = true;
    this.zapisChybu(true);
    this.chyby.push(this.cil);
    const tema = this.nastaveni.tema;
    if (tema === 'vlajky') {
      this.oznac(this.cil, 'cil');
      this.pulz(this.cil);
      this.api.priletNa(this.cil.id, 5.5, 0.8);
    } else {
      this.zvyrazniCil();
    }
    this.zprava.replaceChildren(uvod, h('strong', {}, `${this.cil.name} je tady`), ' – svítí žlutě. Příště to dáš!');
    this.tlacitkoDalsi();
  }

  odpoved(volba, tlacitko) {
    if (this.vyreseno) return;
    this.vyreseno = true;
    const ok = volba.klic === this.cil.klic;
    for (const b of this.volby.querySelectorAll('button')) {
      b.disabled = true;
      if (b.dataset.klic === this.cil.klic) b.classList.add('ok');
    }
    this.zapisChybu(!ok);
    if (ok) {
      this.body += 1;
      this.api.onSpravne?.(this.nastaveni.tema, this.cil);
      this.pocitadlo.textContent = `★ ${this.body}`;
      if (this.tema.zdroj) this.oznac(this.cil, 'spravne');
      this.zprava.replaceChildren(...this.hodnoceni(true));
    } else {
      tlacitko.classList.add('spatne');
      this.chyby.push(this.cil);
      this.zprava.replaceChildren('Kdepak, tohle je ', h('strong', {}, this.cil.name), '.');
    }
    if (this.nastaveni.tema === 'vlajky') {
      this.oznac(this.cil, ok ? 'spravne' : 'cil');
      this.api.priletNa(this.cil.id, 5, 1.2);
    }
    this.tlacitkoDalsi();
  }

  zapisChybu(chyba) {
    const tema = this.nastaveni.tema;
    const db = (this.chybyDb[tema] ||= {});
    const k = this.cil.klic;
    if (chyba) db[k] = (db[k] || 0) + 1;
    else if (db[k]) {
      db[k] -= 1;
      if (db[k] <= 0) delete db[k];
    }
    uloz('globus-kviz-chyby', this.chybyDb);
  }

  tlacitkoDalsi() {
    const posledni = this.poradi + 1 >= this.otazky.length;
    const b = h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.dalsi() }, posledni ? 'Ukázat výsledek' : 'Další otázka →');
    this.tlacitka.replaceChildren(b);
    b.focus({ preventScroll: true });
  }

  dalsi() {
    this.poradi += 1;
    this.otazka();
  }

  vysledek() {
    this.hraje = false;
    this.uklid();
    const z = this.otazky.length;
    const pomer = this.body / z;
    const hvezdy = pomer >= 0.9 ? 3 : pomer >= 0.6 ? 2 : pomer >= 0.3 ? 1 : 0;
    const klic = this.klicRekordu();
    const stary = this.rekordy[klic];
    const novyRekord = !stary || this.body / z > stary.body / stary.z;
    if (novyRekord) {
      this.rekordy[klic] = { body: this.body, z };
      uloz('globus-kviz-rekordy', this.rekordy);
    }
    const hodnoceni = ['Nevadí, zkus to znovu – půjde to líp!', 'Dobrý začátek!', 'Moc pěkné!', 'Jsi mistr zeměpisu!'][hvezdy];
    const t = this.tema;
    const oblast = t.skupina === 'cesko' ? 'Česko' : t.bezOblasti ? 'celý svět' : this.api.oblasti[this.nastaveni.oblast].nazev;
    const zbyvaChyb = Object.keys(this.chybyDb[this.nastaveni.tema] || {}).length;
    if (hvezdy === 3) mluv(hodnoceni);
    this.api.onKonec?.(hvezdy);
    // Výsledek výzvy od kamaráda.
    const v = this.aktivniVyzva;
    const vyzva = v ? h('p', { class: 'kviz-vyzva' }, this.body > v.b ? `🎉 Vyhráváš! Kamarád měl ${v.b} z ${v.z}.`
      : this.body === v.b ? `🤝 Remíza – kamarád měl taky ${v.b} z ${v.z}.` : `Kamarád měl ${v.b} z ${v.z}. Zkus to znovu, třeba ho porazíš!`) : null;
    const stavSdileni = h('p', { class: 'kviz-info' });
    this.obrazovka(
      h('p', { class: 'nadtitul' }, `Kvíz · ${t.nazev} · ${oblast}`),
      h('h2', {}, this.rezim === 'kde' ? `${this.body} z ${z} trefených` : `${this.body} z ${z} napoprvé správně`),
      h('p', { class: 'kviz-hvezdy', 'aria-label': `${hvezdy} ze 3 hvězd` }, '★'.repeat(hvezdy) + '☆'.repeat(3 - hvezdy)),
      h('p', {}, hodnoceni, novyRekord && stary ? ' Nový rekord! 🎉' : ''),
      vyzva,
      this.chyby.length ? h('div', { class: 'kviz-chyby' }, h('p', {}, 'Na tyhle se ještě podívej (klikni a ukážu ti je):'),
        h('div', { class: 'stitky' }, ...this.chyby.map((p) => h('button', { type: 'button', class: 'stitek', onclick: () => this.ukazPolozku(p) }, p.name)))) : null,
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start() }, 'Hrát znovu'),
        zbyvaChyb ? h('button', {
          type: 'button', class: 'tlacitko-sekundarni',
          onclick: () => { this.nastaveni.vyber = 'chyby'; uloz('globus-kviz', this.nastaveni); this.start(); },
        }, `Procvič chyby (${zbyvaChyb})`) : null,
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.ukazNastaveni() }, 'Změnit nastavení')),
      h('button', { type: 'button', class: 'tlacitko-vyzva', onclick: () => this.sdilejVyzvu(stavSdileni) }, '🤝 Vyzvat kamaráda – stejné otázky'),
      stavSdileni);
  }

  ukazPolozku(p) {
    this.uklid();
    if (this.rezim === 'kde') {
      this.map.getSource('kviz-pomoc')?.setData({ type: 'FeatureCollection', features: p.body.map((b) => ({ type: 'Feature', properties: { druh: 'cil' }, geometry: { type: 'Point', coordinates: b } })) });
      this.map.flyTo({ center: p.body[0], zoom: Math.max(this.map.getZoom(), 3.5), offset: this.api.posun(), duration: 1500 });
      return;
    }
    const puvodni = this.cil;
    this.cil = p;
    if (this.nastaveni.tema === 'vlajky' || this.nastaveni.tema === 'staty') {
      this.oznac(p, 'cil');
      this.pulz(p);
      this.api.priletNa(p.id, 5.5, 1);
    } else this.zvyrazniCil();
    this.cil = puvodni;
  }

  // ------------------------------------------------------------ zvýraznění na mapě
  oznac(p, stav, ms = 0) {
    const zdroj = this.tema.zdroj;
    if (!zdroj) return;
    for (const id of p.ids || [p.id]) this.oznacId(zdroj, id, stav, ms);
  }

  oznacFeature(f, stav, ms) {
    const zdroj = this.tema.zdroj;
    const tema = this.nastaveni.tema;
    if (!zdroj) return;
    // Řeky jsou v datech po úsecích – obarvit všechny úseky se stejným jménem, které jsou zrovna vidět.
    if (tema === 'reky' || tema === 'cz_reky') {
      const ids = new Set(this.map.querySourceFeatures(zdroj).filter((x) => x.properties.name === f.properties.name).map((x) => x.id ?? x.properties.rid));
      if (!ids.size) ids.add(f.id);
      for (const id of ids) this.oznacId(zdroj, id, stav, ms);
      return;
    }
    this.oznacId(zdroj, f.id ?? f.properties.id, stav, ms);
  }

  oznacId(zdroj, id, stav, ms) {
    if (id == null) return;
    this.map.setFeatureState({ source: zdroj, id }, { kviz: stav });
    this.oznaceno.push([zdroj, id]);
    if (ms) {
      setTimeout(() => {
        if (this.map.getFeatureState({ source: zdroj, id })?.kviz === stav) this.map.removeFeatureState({ source: zdroj, id }, 'kviz');
      }, ms);
    }
  }

  // Pulzující kroužek – i malý stát nebo město je na glóbu hned vidět.
  pulz(p) {
    this.znacka?.remove();
    const [w, s, e, n] = p.bbox || [0, 0, 0, 0];
    const bod = p.bod || [(w + e) / 2, (s + n) / 2];
    // Animace musí být na vnitřním prvku – MapLibre polohuje značku přes `transform` vnějšího prvku.
    const obal = h('div', { class: 'kviz-pulz-obal', 'aria-hidden': 'true' }, h('div', { class: 'kviz-pulz' }));
    this.znacka = new maplibregl.Marker({ element: obal }).setLngLat(bod).addTo(this.map);
  }

  uklid() {
    for (const [source, id] of this.oznaceno) this.map.removeFeatureState({ source, id }, 'kviz');
    this.oznaceno = [];
    this.map.getSource('kviz-pomoc')?.setData({ type: 'FeatureCollection', features: [] });
    this.znacka?.remove();
    this.znacka = null;
  }
}
