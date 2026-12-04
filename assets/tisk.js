// Vlastní mapa k tisku z toho, co je právě vidět na glóbu: slepá mapa, mapa s názvy,
// nebo pracovní list s čísly (2. strana k doplnění, 3. strana řešení). Výstup PDF na A4 / PNG.
import { dataUrl } from './styl.js?v=5ebfca0b';
import { $, h } from './dom.js?v=5ebfca0b';
import { sCtenimDialogu } from './dialog-cteni.js?v=5ebfca0b';

const A4 = { w: 3508, h: 2480 };   // A4 na šířku, 300 DPI (na výšku jsou rozměry prohozené)
const OKRAJ = 59;                   // 5 mm
const PATA = 64;
const MAX_CISEL = 40;
const OBSAH = { sit: 'Zeměpisná síť', reky: 'Řeky', jezera: 'Jezera a nádrže', mesta: 'Tečky hlavních měst', kraje: 'Hranice krajů Česka' };
const POPISKY = { cisla: 'Čísla – pracovní list', nazvy: 'Názvy – mapa s názvy', nic: 'Nic – slepá mapa' };
const STRANA = { sirka: 'A4 na šířku', vyska: 'A4 na výšku' };
const CO = {
  staty: 'Státy', mesta: 'Hlavní města', reky: 'Řeky',
  cz_kraje: 'Kraje Česka', cz_mesta: 'Krajská města', cz_reky: 'Řeky Česka', cz_pohori: 'Pohoří Česka',
};

let d3p = null;
export function nactiD3() {
  const skript = (src) => new Promise((ok, chyba) => {
    const s = document.createElement('script');
    s.src = new URL(src, import.meta.url).href;
    s.onload = ok;
    s.onerror = chyba;
    document.head.append(s);
  });
  if (!d3p) d3p = skript('./vendor/d3/d3-array.min.js').then(() => skript('./vendor/d3/d3-geo.min.js')).then(() => window.d3);
  return d3p;
}

const json = (f) => fetch(dataUrl(f)).then((r) => r.json());

// d3-geo chce vnější obrys po směru hodinových ručiček (GeoJSON má opačně) – jinak by jezero
// znamenalo „celý svět kromě jezera“ a přebarvilo celou mapu.
export function otoc(fc) {
  const plocha = (ring) => {
    let s = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) s += (ring[i][0] - ring[j][0]) * (ring[i][1] + ring[j][1]);
    return s; // > 0 = po směru hodinových ručiček
  };
  const polygon = (rings) => rings.map((r, i) => ((plocha(r) > 0) === (i === 0) ? r : r.slice().reverse()));
  for (const f of fc.features) {
    const g = f.geometry;
    if (g?.type === 'Polygon') g.coordinates = polygon(g.coordinates);
    else if (g?.type === 'MultiPolygon') g.coordinates = g.coordinates.map(polygon);
  }
  return fc;
}

// Černobílý tisk: barvy na odstíny šedi podle jasu (jak je vidí oko) – tiskárna nebere barevný inkoust.
function naSedou(ctx) {
  const { width: w, height: hh } = ctx.canvas;
  const obr = ctx.getImageData(0, 0, w, hh);
  const d = obr.data;
  for (let i = 0; i < d.length; i += 4) {
    const y = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    d[i] = y;
    d[i + 1] = y;
    d[i + 2] = y;
  }
  ctx.putImageData(obr, 0, 0);
}

export class Tisk {
  /** @param {object} api – map, info() → údaje o státech, cesko() → Promise s daty o Česku */
  constructor(api) {
    this.api = api;
    this.dialog = $('#tisk');
    this.nahled = $('#tisk-nahled');
    this.stav = $('#tisk-stav');
    this.volby = { obsah: { sit: true, reky: true, jezera: true, mesta: true, kraje: true }, popisky: 'cisla', co: 'staty', nadpis: '', strana: 'sirka', barvy: 'barevne' };
    this.data = null;
    for (const id of ['#tisk-hotove', '#tisk-pdf', '#tisk-png']) sCtenimDialogu($(id));
    $('#tisk-pdf').addEventListener('click', () => this.stahni('pdf'));
    $('#tisk-png').addEventListener('click', () => this.stahni('png'));
  }

  // Strana s mapou: A4 na šířku, nebo na výšku (seznam k doplnění a řešení je vždy na šířku).
  rozmery() {
    return this.volby.strana === 'vyska' ? { w: A4.h, h: A4.w } : A4;
  }

  // Pohled na glóbu převedený na střed a body okraje obrazovky (podle nich se mapa nastaví).
  zachytPohled() {
    const m = this.api.map;
    const c = m.getCanvas();
    const w = c.clientWidth;
    const hh = c.clientHeight;
    const body = [];
    for (let i = 0; i <= 8; i++) {
      for (const [x, y] of [[(w * i) / 8, 0], [(w * i) / 8, hh], [0, (hh * i) / 8], [w, (hh * i) / 8]]) {
        const ll = m.unproject([x, y]);
        if (ll && Number.isFinite(ll.lng) && Number.isFinite(ll.lat)) body.push([ll.lng, ll.lat]);
      }
    }
    const s = m.getCenter();
    return { stred: [s.lng, s.lat], zoom: m.getZoom(), body, pomer: w / Math.max(1, hh) };
  }

  async otevri() {
    this.pohled = this.zachytPohled();
    // Obrazovka na výšku (iPad na výšku, telefon) → i stránka na výšku, ať je výřez na papíře co největší.
    this.volby.strana = this.pohled.pomer < 1 ? 'vyska' : 'sirka';
    const [lng, lat] = this.pohled.stred;
    this.vCesku = this.pohled.zoom >= 5.2 && lng > 11.5 && lng < 19.5 && lat > 48 && lat < 51.6;
    if (this.vCesku && !this.volby.co.startsWith('cz_')) this.volby.co = 'cz_kraje';
    if (!this.vCesku && this.volby.co.startsWith('cz_')) this.volby.co = 'staty';
    this.vykresliVolby();
    this.dialog.showModal();
    this.stav.textContent = 'Připravuji náhled…';
    try {
      await this.pripravData();
      this.prekresli();
    } catch (e) {
      console.error(e);
      this.stav.textContent = 'Náhled se nepodařilo připravit – zkontroluj připojení k internetu.';
    }
  }

  vykresliVolby() {
    const v = this.volby;
    const zmena = () => this.prekresli();
    const skupina = (nadpis, ...deti) => h('fieldset', { class: 'tisk-skupina' }, h('legend', {}, nadpis),
      ...deti.map((d) => sCtenimDialogu(d, d.matches('label') ? `${nadpis}. ${d.textContent.trim()}` : nadpis)));
    const radio = (jmeno, hodnoty, aktualni, nastav) => Object.entries(hodnoty).map(([k, popis]) => h('label', { class: 'tisk-volba' },
      h('input', { type: 'radio', name: jmeno, value: k, checked: aktualni === k, onchange: () => { nastav(k); zmena(); } }), ' ', popis));
    const co = Object.fromEntries(Object.entries(CO).filter(([k]) => this.vCesku || !k.startsWith('cz_')));
    $('#tisk-volby').replaceChildren(
      skupina('Na mapě bude',
        ...Object.entries(OBSAH).filter(([k]) => k !== 'kraje' || this.vCesku).map(([k, popis]) => h('label', { class: 'tisk-volba' },
          h('input', { type: 'checkbox', checked: v.obsah[k], onchange: (e) => { v.obsah[k] = e.target.checked; zmena(); } }), ' ', popis))),
      skupina('Stránka', ...radio('tisk-strana', STRANA, v.strana, (k) => { v.strana = k; })),
      skupina('Barvy', ...radio('tisk-barvy', { barevne: 'Barevně', cernobile: 'Černobíle – šetří barvu v tiskárně' }, v.barvy, (k) => { v.barvy = k; })),
      skupina('Popisky', ...radio('tisk-popisky', POPISKY, v.popisky, (k) => { v.popisky = k; })),
      skupina('Co popsat nebo očíslovat', ...radio('tisk-co', co, v.co, (k) => { v.co = k; })),
      skupina('Nadpis (nepovinný)', h('input', {
        type: 'text', class: 'tisk-nadpis', 'aria-label': 'Nadpis mapy', maxlength: 60, value: v.nadpis, placeholder: this.vCesku ? 'Třeba: Kraje Česka' : 'Třeba: Sousedé Česka',
        oninput: (e) => { v.nadpis = e.target.value; clearTimeout(this.cekani); this.cekani = setTimeout(zmena, 300); },
      })));
  }

  async pripravData() {
    if (!this.data) {
      const [d3, staty, reky, jezera, mesta, popisky, rejstrik] = await Promise.all([
        nactiD3(), json('staty.json'), json('reky_vse.json'), json('jezera_vse.json'), json('mesta.json'), json('staty_popisky.json'), json('reky_rejstrik.json'),
      ]);
      this.d3 = d3;
      this.data = { staty: otoc(staty), reky, jezera: otoc(jezera), mesta, popisky, rejstrik };
    }
    if (this.vCesku && !this.data.cesko) {
      const cz = await this.api.cesko();
      // Kopie – data o Česku sdílí i mapa a kvíz a ty potřebují původní směr obrysů.
      this.data.cesko = { ...cz, vody: otoc(structuredClone(cz.vody)) };
    }
  }

  prekresli() {
    if (!this.data) return;
    const c = this.nahled;
    const A = this.rozmery();
    const naVysku = A.h > A.w;
    if (c.width !== (naVysku ? 496 : 702)) {
      c.width = naVysku ? 496 : 702;
      c.height = naVysku ? 702 : 496;
    }
    c.classList.toggle('na-vysku', naVysku);
    const k = c.width / A.w;
    const ctx = c.getContext('2d');
    ctx.setTransform(k, 0, 0, k, 0, 0);
    const vysledek = this.kresliMapu(ctx, 1);
    const n = vysledek.polozky.length;
    this.stav.textContent = this.volby.popisky === 'nic' ? 'Slepá mapa bez popisků.'
      : n ? `${n} ${n === 1 ? 'popisek' : n < 5 ? 'popisky' : 'popisků'}${this.volby.popisky === 'cisla' ? ' – v PDF bude i list k doplnění a řešení' : ''}.`
        : 'V tomhle výřezu nic takového není – zkus jinou volbu nebo jiný výřez.';
  }

  // Kreslí celou stranu s mapou do souřadnic A4 při 300 DPI.
  kresliMapu(ctx) {
    const { d3, data, volby, pohled } = this;
    const A = this.rozmery();
    const nadpis = volby.nadpis.trim();
    const top = OKRAJ + (nadpis ? 150 : 0);
    const W = A.w - 2 * OKRAJ;
    const H = A.h - top - OKRAJ - PATA;
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, A.w, A.h);
    if (nadpis) {
      ctx.fillStyle = '#1f2937';
      ctx.font = '700 78px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(nadpis, OKRAJ + 10, OKRAJ + 70);
    }
    ctx.translate(OKRAJ, top);
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();

    const svet = pohled.zoom < 2.2 || pohled.body.length < 8;
    const proj = svet
      ? d3.geoOrthographic().rotate([-pohled.stred[0], -pohled.stred[1]]).clipAngle(90).fitExtent([[30, 30], [W - 30, H - 30]], { type: 'Sphere' })
      : d3.geoAzimuthalEqualArea().rotate([-pohled.stred[0], -pohled.stred[1]]).clipAngle(150).fitExtent([[0, 0], [W, H]], { type: 'MultiPoint', coordinates: pohled.body });
    proj.clipExtent([[-10, -10], [W + 10, H + 10]]);
    const path = d3.geoPath(proj, ctx);
    const meritkoKm = (proj.scale() / 6371); // px na km u středu
    const z = pohled.zoom;
    const kresli = (features, styl) => {
      ctx.beginPath();
      for (const f of features) path(f);
      if (styl.fill) { ctx.fillStyle = styl.fill; ctx.fill(); }
      if (styl.stroke) {
        ctx.strokeStyle = styl.stroke;
        ctx.lineWidth = styl.width || 2;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.setLineDash(styl.dash || []);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    };

    ctx.fillStyle = svet ? '#ffffff' : '#d6ecf8';
    ctx.fillRect(0, 0, W, H);
    kresli([{ type: 'Sphere' }], { fill: '#d6ecf8' });
    if (volby.obsah.sit) {
      const krok = z < 3 ? 20 : z < 5 ? 10 : z < 7 ? 5 : 1;
      kresli([d3.geoGraticule().step([krok, krok])()], { stroke: '#a9cfe6', width: 2.2 });
    }
    kresli(data.staty.features, { fill: '#ffffff' });
    const cz = this.vCesku ? data.cesko : null;
    if (volby.obsah.jezera) {
      const maxSr = z < 3 ? 3 : z < 4.5 ? 6 : 12;
      const jezera = data.jezera.features.filter((f) => (f.properties.sr ?? 9) <= maxSr);
      kresli(jezera, { fill: '#d6ecf8', stroke: '#5a96c4', width: 2 });
      if (cz) kresli(cz.vody.features, { fill: '#d6ecf8', stroke: '#5a96c4', width: 2 });
    }
    if (volby.obsah.reky) {
      const maxSr = z < 3 ? 3 : z < 4 ? 5 : z < 5.5 ? 7 : 12;
      const reky = data.reky.features.filter((f) => f.properties.sr <= maxSr);
      kresli(reky.filter((f) => f.properties.sr <= 4), { stroke: '#3c8cc8', width: 4.5 });
      kresli(reky.filter((f) => f.properties.sr > 4), { stroke: '#3c8cc8', width: 3 });
      if (cz) {
        const maxR = z < 6.2 ? 1 : z < 7.3 ? 2 : 3;
        kresli(cz.reky.features.filter((f) => f.properties.r === 1), { stroke: '#3c8cc8', width: 5 });
        kresli(cz.reky.features.filter((f) => f.properties.r > 1 && f.properties.r <= maxR), { stroke: '#3c8cc8', width: 3.2 });
      }
    }
    if (cz && volby.obsah.kraje) kresli(cz.hranice.features, { stroke: '#7a7a7a', width: 3, dash: [14, 9] });
    kresli(data.staty.features, { stroke: '#3a3a3a', width: svet ? 2.4 : 3.6 });
    kresli([{ type: 'Sphere' }], { stroke: '#7f9db3', width: 3 });

    const info = this.api.info();
    const viditelny = (lnglat) => {
      if (d3.geoDistance(lnglat, pohled.stred) > (svet ? 1.52 : 2.2)) return null;
      const p = proj(lnglat);
      return p && p[0] > 25 && p[0] < W - 25 && p[1] > 25 && p[1] < H - 25 ? p : null;
    };
    if (volby.obsah.mesta) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1f1f1f';
      ctx.lineWidth = 4;
      const mesta = cz ? cz.mesta.features.filter((f) => f.properties.typ !== 'mesto') : data.mesta.features.filter((f) => f.properties.typ === 'hl' && info[f.properties.id]?.stat);
      for (const f of mesta) {
        const p = viditelny(f.geometry.coordinates);
        if (!p) continue;
        ctx.beginPath();
        ctx.arc(p[0], p[1], f.properties.typ === 'hl' ? 15 : 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    const polozky = volby.popisky === 'nic' ? [] : this.vyberPolozky({ proj, path, viditelny, info, W, H, meritkoKm });
    this.kresliPopisky(ctx, polozky, volby.popisky);
    ctx.restore();
    // Rámeček a pata
    ctx.strokeStyle = '#b8b8b8';
    ctx.lineWidth = 3;
    ctx.strokeRect(OKRAJ, top, W, H);
    ctx.fillStyle = '#7a7a7a';
    ctx.font = '400 30px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('Glóbus – atlas světa česky · garon92.github.io/svet · data Natural Earth, OpenStreetMap', OKRAJ, A.h - OKRAJ - PATA / 2 + 8);
    if (volby.barvy === 'cernobile') naSedou(ctx);
    return { polozky };
  }

  vyberPolozky({ proj, path, viditelny, info, W, H }) {
    const { data, volby } = this;
    const cz = data.cesko;
    const out = [];
    const pridej = (name, p, vaha) => { if (p) out.push({ name, x: p[0], y: p[1], vaha }); };
    const naReke = (features) => {
      // Bod uprostřed nejdelšího viditelného úseku řeky.
      let best = null;
      for (const f of features) {
        const lines = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates;
        for (const line of lines) {
          let run = [];
          const zkus = () => { if (run.length > (best?.length || 0)) best = run; run = []; };
          for (const ll of line) {
            const p = viditelny(ll);
            if (p) run.push(p); else zkus();
          }
          zkus();
        }
      }
      return best && best.length >= 4 ? best[Math.floor(best.length / 2)] : null;
    };
    const co = volby.co;
    if (co === 'staty') {
      const plochy = new Map(data.staty.features.map((f) => [f.properties.id, f]));
      for (const f of data.popisky.features) {
        const s = info[f.properties.id];
        if (!s || !(s.stat || (s.rozloha || 0) > 50000)) continue;
        const plocha = plochy.get(f.properties.id);
        if (plocha && path.area(plocha) < 2500) continue;   // tak malé, že by číslo nebylo kam dát
        pridej(s.name, viditelny(f.geometry.coordinates), s.rozloha || 0);
      }
    } else if (co === 'mesta') {
      for (const f of data.mesta.features) {
        const s = info[f.properties.id];
        if (f.properties.typ === 'hl' && s?.stat) pridej(f.properties.name, viditelny(f.geometry.coordinates), f.properties.pop);
      }
    } else if (co === 'reky') {
      const podleRid = new Map(data.reky.features.map((f) => [f.properties.rid, f]));
      const maxSr = this.pohled.zoom < 3 ? 2 : this.pohled.zoom < 4.5 ? 4 : 6;
      for (const r of data.rejstrik) {
        if (r.sr > maxSr) continue;
        pridej(r.name, naReke(r.rids.map((id) => podleRid.get(id)).filter(Boolean)), -r.sr);
      }
    } else if (cz && co === 'cz_kraje') {
      for (const f of cz.popisky.features) if (f.properties.vrstva === 'kraj') pridej(f.properties.name, viditelny(f.geometry.coordinates), 1);
    } else if (cz && co === 'cz_mesta') {
      for (const f of cz.mesta.features) if (f.properties.typ !== 'mesto') pridej(f.properties.name, viditelny(f.geometry.coordinates), f.properties.pop);
    } else if (cz && co === 'cz_reky') {
      const jmena = new Set();
      for (const f of cz.reky.features) {
        if (f.properties.r > 2 || jmena.has(f.properties.name)) continue;
        jmena.add(f.properties.name);
        pridej(f.properties.name, naReke([f]), -f.properties.r);
      }
    } else if (cz && co === 'cz_pohori') {
      for (const f of cz.popisky.features) if (f.properties.vrstva === 'pohori' && f.properties.r <= 2) pridej(f.properties.name, viditelny(f.geometry.coordinates), -f.properties.r);
    }
    // Nejdůležitější první; čísla, která by se překrývala, se vynechají.
    out.sort((a, b) => b.vaha - a.vaha);
    const vybrane = [];
    for (const p of out) {
      if (vybrane.length >= MAX_CISEL) break;
      if (vybrane.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 80)) continue;
      vybrane.push(p);
    }
    // Číslovat po řádcích shora dolů a zleva doprava, ať se v listu dobře hledá.
    const radek = H / 6;
    vybrane.sort((a, b) => Math.floor(a.y / radek) - Math.floor(b.y / radek) || a.x - b.x);
    vybrane.forEach((p, i) => { p.cislo = i + 1; });
    void W;
    return vybrane;
  }

  kresliPopisky(ctx, polozky, druh) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of polozky) {
      if (druh === 'cisla') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 31, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#d4542b';
        ctx.stroke();
        ctx.fillStyle = '#1f1f1f';
        ctx.font = '800 36px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
        ctx.fillText(String(p.cislo), p.x, p.y + 1);
      } else {
        ctx.font = '700 40px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 10;
        ctx.strokeStyle = 'rgba(255,255,255,0.92)';
        ctx.strokeText(p.name, p.x, p.y);
        ctx.fillStyle = '#1f2937';
        ctx.fillText(p.name, p.x, p.y);
      }
    }
    ctx.textAlign = 'start';
  }

  // Druhá a třetí strana pracovního listu: čísla k doplnění a řešení.
  kresliSeznam(ctx, polozky, reseni) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, A4.w, A4.h);
    const nadpis = this.volby.nadpis.trim() || CO[this.volby.co];
    ctx.fillStyle = '#1f2937';
    ctx.textBaseline = 'middle';
    ctx.font = '700 78px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(reseni ? `${nadpis} – řešení` : nadpis, OKRAJ + 40, OKRAJ + 90);
    ctx.font = '400 44px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#555555';
    ctx.fillText(reseni ? 'Zkontroluj, jak ti to šlo.' : 'Napiš ke každému číslu z mapy správný název.', OKRAJ + 40, OKRAJ + 190);
    const sloupce = polozky.length > 28 ? 3 : polozky.length > 12 ? 2 : 1;
    const naSloupec = Math.ceil(polozky.length / sloupce);
    const sirka = (A4.w - 2 * OKRAJ - 80) / sloupce;
    const radek = Math.min(130, (A4.h - 420) / Math.max(naSloupec, 1));
    polozky.forEach((p, i) => {
      const x = OKRAJ + 40 + Math.floor(i / naSloupec) * sirka;
      const y = 330 + (i % naSloupec) * radek;
      ctx.fillStyle = '#d4542b';
      ctx.font = '800 46px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(`${p.cislo}.`, x, y);
      if (reseni) {
        ctx.fillStyle = '#1f2937';
        ctx.font = '500 46px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
        ctx.fillText(p.name, x + 100, y);
      } else {
        ctx.strokeStyle = '#9a9a9a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + 100, y + 22);
        ctx.lineTo(x + sirka - 60, y + 22);
        ctx.stroke();
      }
    });
  }

  async stahni(format) {
    if (!this.data) return;
    const tlacitka = [$('#tisk-pdf'), $('#tisk-png')];
    for (const b of tlacitka) b.disabled = true;
    this.stav.textContent = 'Kreslím mapu v plném rozlišení…';
    await new Promise((r) => setTimeout(r, 30));
    try {
      const strana = (A = A4) => {
        const c = document.createElement('canvas');
        c.width = A.w;
        c.height = A.h;
        return c;
      };
      const mapa = strana(this.rozmery());
      const { polozky } = this.kresliMapu(mapa.getContext('2d'));
      const jmeno = (this.volby.nadpis.trim() || `mapa-${CO[this.volby.co]}`).toLowerCase()
        .normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mapa';
      if (format === 'png') {
        const blob = await new Promise((ok) => mapa.toBlob(ok, 'image/png'));
        uloz(blob, `${jmeno}.png`);
      } else {
        const stranky = [mapa];
        if (this.volby.popisky === 'cisla' && polozky.length) {
          for (const reseni of [false, true]) {
            const s = strana();
            this.kresliSeznam(s.getContext('2d'), polozky, reseni);
            stranky.push(s);
          }
        }
        this.stav.textContent = 'Skládám PDF…';
        const pdf = await vytvorPdf(stranky, this.volby.nadpis.trim() || 'Mapa z glóbu');
        uloz(pdf, `${jmeno}.pdf`);
      }
      this.stav.textContent = 'Hotovo – soubor je ve stažených souborech.';
    } catch (e) {
      console.error(e);
      this.stav.textContent = 'Soubor se nepodařilo vytvořit. Zkus menší výřez nebo jiný prohlížeč.';
    } finally {
      for (const b of tlacitka) b.disabled = false;
    }
  }
}

function uloz(blob, jmeno) {
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: jmeno });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// --------------------------------------------------------------------------- PDF
// Každá strana je jeden obrázek přes celou A4 (text i čísla jsou v obrázku, takže čeština vypadá všude stejně).
async function obrazekStrany(canvas) {
  const { width: w, height: hh } = canvas;
  if ('CompressionStream' in window) {
    const rgba = canvas.getContext('2d').getImageData(0, 0, w, hh).data;
    const rgb = new Uint8Array(w * hh * 3);
    for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
      rgb[j] = rgba[i];
      rgb[j + 1] = rgba[i + 1];
      rgb[j + 2] = rgba[i + 2];
    }
    const data = new Uint8Array(await new Response(new Blob([rgb]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
    return { w, h: hh, data, filtr: 'FlateDecode' };
  }
  const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.92));
  return { w, h: hh, data: new Uint8Array(await blob.arrayBuffer()), filtr: 'DCTDecode' };
}

async function vytvorPdf(stranky, titul) {
  const enc = new TextEncoder();
  const casti = [];
  let delka = 0;
  const offsety = [];
  const pis = (x) => {
    const b = typeof x === 'string' ? enc.encode(x) : x;
    casti.push(b);
    delka += b.length;
  };
  const objekt = (cislo, telo, stream) => {
    offsety[cislo] = delka;
    pis(`${cislo} 0 obj\n${telo}`);
    if (stream) {
      pis('\nstream\n');
      pis(stream);
      pis('\nendstream');
    }
    pis('\nendobj\n');
  };
  pis('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  const n = stranky.length;
  const kids = stranky.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  objekt(1, '<< /Type /Catalog /Pages 2 0 R >>');
  objekt(2, `<< /Type /Pages /Kids [${kids}] /Count ${n} >>`);
  for (let i = 0; i < n; i++) {
    const img = await obrazekStrany(stranky[i]);
    const [PW, PH] = img.w > img.h ? [841.89, 595.28] : [595.28, 841.89];   // A4 na šířku / na výšku
    const p = 3 + i * 3;
    objekt(p, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 ${p + 1} 0 R >> >> /Contents ${p + 2} 0 R >>`);
    objekt(p + 1, `<< /Type /XObject /Subtype /Image /Width ${img.w} /Height ${img.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /${img.filtr} /Length ${img.data.length} >>`, img.data);
    const obsah = enc.encode(`q ${PW} 0 0 ${PH} 0 0 cm /Im0 Do Q`);
    objekt(p + 2, `<< /Length ${obsah.length} >>`, obsah);
  }
  const infoCislo = 3 + n * 3;
  const hex = [...titul].map((ch) => ch.charCodeAt(0).toString(16).padStart(4, '0')).join('').toUpperCase();
  objekt(infoCislo, `<< /Title <FEFF${hex}> /Producer (Globus - atlas sveta cesky) >>`);
  const xref = delka;
  pis(`xref\n0 ${infoCislo + 1}\n0000000000 65535 f \n`);
  for (let i = 1; i <= infoCislo; i++) pis(`${String(offsety[i]).padStart(10, '0')} 00000 n \n`);
  pis(`trailer\n<< /Size ${infoCislo + 1} /Root 1 0 R /Info ${infoCislo} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(casti, { type: 'application/pdf' });
}
