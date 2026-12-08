// Webkamery (živě): žluté body – webkamery hor, sopek, hvězdáren a polárních stanic, které dávají poslední snímek volně
// (data/kamery.json, L005: pevná adresa obrázku na serveru provozovatele, bez klíče, u každé kamery kdo snímek dává
// a s jakou licencí), tisíce kamer z otevřených dat silničních správ a hlídek lesů (data/kamery_svet.json z
// tools/kamery_svet.py – Španělsko, Finsko, Island, Londýn, Britská Kolumbie, Hongkong, Nový Zéland, Kalifornie; víc
// pohledů z jednoho místa, dopravní kamery jdou v legendě schovat) a kamery Windy Webcams API přes službu Glóbusu (tools/sluzba – klíč
// k Windy zůstává ve službě, do prohlížeče se nedostane; bez klíče služba odpoví 503 a Windy se do znovunačtení vynechá).
// Klepnutí ukáže poslední snímek kamery. Obrázky Windy podle jejích podmínek musí vést na stránku kamery – proto se při
// zamčených odkazech ven (Pro rodiče) neukazují; volné kamery se ukážou i tak, jen bez odkazu.
import { h } from './dom.js?v=aa012258';
import { SLUZBA } from './sluzba.js?v=aa012258';
import { bezOdkazu } from './rodice-zaklad.js?v=aa012258';

export const ZOOM_KAMERY = 4.5; // od tohoto přiblížení se načítají kamery v okolí středu mapy (okruh nejvýš 250 km)
const ZOOM_STATU = 3.5; // od tohoto přiblížení se načte až 1 000 nejoblíbenějších kamer státu pod středem mapy
const SVETADILY = ['EU', 'AS', 'AF', 'NA', 'SA', 'OC', 'AN']; // přehled kamer Windy po světadílech (až 1 000 na světadíl)
const MAX_KAMER = 800; // víc jich mapa nedrží – nejdéle nevidané se zapomenou
const STARE = 6 * 60_000; // adresa obrázku z Windy platí jen pár minut – starší kamera se před otevřením načte znovu
const PAMET = 15 * 60_000; // kde se kamery hledaly, tam se čtvrt hodiny znovu nehledá (kamery se nehýbou; šetří se limit služby)
const NA_DOTAZ = 50; // tolik kamer služba vrátí nejvýš – ty nejbližší ke středu
const RAD = Math.PI / 180;
const MALA = ['any', ['==', ['get', 's'], 1], ['==', ['get', 'o'], 1]]; // malý bod: přehled Windy a otevřená data

const vzdalenostKm = ([lon1, lat1], [lon2, lat2]) => {
  const a = Math.sin(((lat2 - lat1) * RAD) / 2) ** 2 + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(((lon2 - lon1) * RAD) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
};

class Kamery {
  constructor(api) {
    this.api = api;
    this.map = api.map;
    this.sluzba = SLUZBA;
    this.zapnuto = false;
    this.kamery = new Map(); // id → { id, nazev, lat, lon, obrazek, mesto, zeme, odkaz, cas, nacteno }
    this.volne = []; // webkamery bez klíče z data/kamery.json: { n, s, b: [lon, lat], o, w, z, u, l, m, p }
    this.otevrene = []; // kamery z otevřených dat (data/kamery_svet.json): { z: zdroj, id: text nebo seznam pohledů, lat, lon, n }
    this.bezDopravy = (() => { // dopravní kamery schované (legenda) – zařízení si to pamatuje
      try {
        return localStorage.getItem('globus-kamery-bez-dopravy') === '1';
      } catch {
        return false;
      }
    })();
    this.windy = true; // false = služba nemá klíč Windy (503) – do znovunačtení se kamery Windy nehledají
    this.svet = new Map(); // id → [lat, lon] – přehled kamer Windy (světadíly a státy) bez obrázků; snímek až v kartě
    this.staty = new Set(); // dvoupísmenné kódy států, jejichž kamery se už načetly
    this.oblasti = []; // { lat, lon, km, cas } – kde už se kamery nedávno hledaly
    this.priPohybu = () => {
      clearTimeout(this.cekani);
      this.cekani = setTimeout(() => {
        this.nacti();
        this.nactiStat();
      }, 600);
    };
  }

  data() {
    return {
      type: 'FeatureCollection',
      features: [
        ...this.volne.map((k, i) => ({ type: 'Feature', properties: { id: `v${i}`, nazev: k.n, v: 1 }, geometry: { type: 'Point', coordinates: k.b } })),
        ...this.otevrene.map((k, i) => ({ type: 'Feature', properties: { id: `o${i}`, nazev: k.n, o: 1, d: k.z.d ? 1 : 0 }, geometry: { type: 'Point', coordinates: [k.lon, k.lat] } })),
        ...[...this.kamery.values()].map((k) => ({ type: 'Feature', properties: { id: k.id, nazev: k.nazev }, geometry: { type: 'Point', coordinates: [k.lon, k.lat] } })),
        ...[...this.svet].filter(([id]) => !this.kamery.has(id)).map(([id, [lat, lon]]) => ({ type: 'Feature', properties: { id, s: 1 }, geometry: { type: 'Point', coordinates: [lon, lat] } })),
      ],
    };
  }

  pridejVrstvy() {
    if (this.map.getSource('kamery')) return;
    this.map.addSource('kamery', { type: 'geojson', data: this.data() });
    this.map.addLayer({
      id: 'kamery', type: 'circle', source: 'kamery',
      paint: {
        // Volné kamery jsou vidět i z dálky větší, tisíce kamer z přehledu Windy a z otevřených dat menší (ať se glóbus nezaplní).
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, ['case', ['==', ['get', 'v'], 1], 5, MALA, 2.2, 3],
          4, ['case', ['==', ['get', 'v'], 1], 6, MALA, 3.5, 4.5], 8, 7, 12, 9],
        'circle-color': '#ffd43b', 'circle-stroke-color': '#1b1e2b',
        'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 2, ['case', MALA, 0.6, 1.5], 6, 1.5],
      },
    });
    this.filtrDopravy();
  }

  // Dopravní kamery u silnic jdou schovat (řádek legendy) – zůstanou hory, města, sopky, hvězdárny a lesy.
  nastavDopravu(ukazat) {
    this.bezDopravy = !ukazat;
    this.filtrDopravy();
  }

  filtrDopravy() {
    if (this.map.getLayer('kamery')) this.map.setFilter('kamery', this.bezDopravy ? ['!=', ['get', 'd'], 1] : null);
  }

  // Kamery v okolí středu mapy (nebo zadaného místa) – přidají se k už známým.
  async nacti(okoli) {
    if (!this.zapnuto || !this.sluzba || this.windy === false || this.api.bezInternetu?.()) return;
    let dotaz = okoli;
    if (!dotaz) {
      if (this.map.getZoom() < ZOOM_KAMERY || document.hidden) return;
      const c = this.map.getCenter();
      const b = this.map.getBounds();
      dotaz = { lat: c.lat, lon: c.lng, r: Math.max(20, Math.min(250, Math.round(vzdalenostKm([c.lng, c.lat], [b.getEast(), b.getNorth()])))) };
      if (this.pokryto(dotaz)) return; // tady se nedávno hledalo – kamery už na mapě jsou
    }
    this.ovladac?.abort();
    const ovladac = new AbortController();
    this.ovladac = ovladac;
    const limit = setTimeout(() => ovladac.abort(), 15_000);
    try {
      const odpoved = await fetch(`${this.sluzba}kamery?lat=${dotaz.lat.toFixed(2)}&lon=${dotaz.lon.toFixed(2)}&r=${dotaz.r}`, { signal: ovladac.signal });
      const j = await odpoved.json();
      // Služba bez klíče Windy (503 „webkamery nejsou nastavené“): kamery Windy se do znovunačtení nehledají, volné zůstanou.
      if (odpoved.status === 503 && /nastaven/.test(j?.chyba || '')) {
        this.windy = false;
        return;
      }
      if (!odpoved.ok && !j?.kamery?.length) throw new Error(j?.chyba || String(odpoved.status));
      const ted = Date.now();
      const nalezene = j.kamery || [];
      for (const [id, nazev, lat, lon, obrazek, mesto, zeme, odkaz, cas] of nalezene) {
        this.kamery.delete(id); // na konec – nejnověji viděné
        this.kamery.set(id, { id, nazev, lat, lon, obrazek, mesto, zeme, odkaz, cas, nacteno: ted });
      }
      // Plná odpověď = jen kamery nejbližší ke středu: prohledáno je tedy jen do vzdálenosti té nejvzdálenější.
      const km = nalezene.length >= NA_DOTAZ ? Math.max(0, ...nalezene.map(([, , lat, lon]) => vzdalenostKm([dotaz.lon, dotaz.lat], [lon, lat]))) : dotaz.r;
      this.oblasti.push({ lat: dotaz.lat, lon: dotaz.lon, km, cas: ted });
      let zapomenuto = 0;
      for (const [id, k] of this.kamery) {
        if (this.kamery.size <= MAX_KAMER) break;
        zapomenuto = Math.max(zapomenuto, k.nacteno);
        this.kamery.delete(id);
      }
      // Oblasti, ze kterých se nějaká kamera zapomněla, se příště prohledají znovu.
      if (zapomenuto) this.oblasti = this.oblasti.filter((o) => o.cas > zapomenuto);
      this.chyb = 0;
      this.map.getSource('kamery')?.setData(this.data());
      if (!okoli && !(j.kamery || []).length && !this.reklPrazdno) {
        this.reklPrazdno = true;
        this.api.zobrazStav?.('📷 Tady poblíž žádná webkamera není – zkus jiné místo, třeba hory nebo velké město.', 5000);
      }
    } catch {
      if (ovladac.signal.aborted && this.ovladac !== ovladac) return; // nahrazeno novějším dotazem
      this.chyb = (this.chyb || 0) + 1;
      if (this.chyb === 2) this.api.sluzbaNejde?.('Webkamery');
    } finally {
      clearTimeout(limit);
    }
  }

  // Leží celý hledaný okruh v oblasti, kde se kamery nedávno hledaly?
  pokryto(d) {
    const ted = Date.now();
    this.oblasti = this.oblasti.filter((o) => ted - o.cas < PAMET);
    return this.oblasti.some((o) => vzdalenostKm([o.lon, o.lat], [d.lon, d.lat]) + d.r <= o.km);
  }

  nastav(zap) {
    this.zapnuto = zap;
    clearTimeout(this.cekani);
    this.ovladac?.abort();
    this.map.off('moveend', this.priPohybu);
    if (!zap) {
      if (this.map.getLayer('kamery')) this.map.setLayoutProperty('kamery', 'visibility', 'none');
      return;
    }
    this.pridejVrstvy();
    this.map.setLayoutProperty('kamery', 'visibility', 'visible');
    this.map.on('moveend', this.priPohybu);
    this.reklPrazdno = false;
    this.nactiVolne();
    this.nactiOtevrene();
    this.nactiSvet();
    this.nacti();
    this.nactiStat();
    this.api.zobrazStav?.('📷 Webkamery: žluté body jsou kamery po celém světě – když se přiblížíš, přibudou další. Klepni na kameru a uvidíš, jak to tam teď vypadá.', 7000);
  }

  // Přehled kamer Windy po světadílech (nejoblíbenějších až 1 000 na světadíl) – jednou při prvním zapnutí vrstvy.
  async nactiSvet() {
    if (this.svetNacten || !this.sluzba || this.windy === false || this.api.bezInternetu?.()) return;
    this.svetNacten = true;
    await Promise.all(SVETADILY.map((k) => this.nactiPrehled(`k=${k}`)));
  }

  // Přiblížení nad stát: až 1 000 jeho nejoblíbenějších kamer (každý stát jednou za návštěvu stránky).
  async nactiStat() {
    if (!this.zapnuto || !this.sluzba || this.windy === false || this.map.getZoom() < ZOOM_STATU || document.hidden || this.api.bezInternetu?.()) return;
    const c = this.map.getCenter();
    const id = await this.api.statNaMiste?.([c.lng, c.lat]).catch(() => null);
    const stat = this.api.info?.()?.[id];
    if (!stat?.iso2 || this.staty.has(stat.iso2)) return;
    this.staty.add(stat.iso2);
    const n = await this.nactiPrehled(`z=${stat.iso2}`);
    if (n > 0 && this.zapnuto) {
      const slovo = n === 1 ? 'Přibyla 1 webkamera' : n < 5 ? `Přibyly ${n} webkamery` : `Přibylo ${n} webkamer`;
      this.api.zobrazStav?.(`📷 ${slovo} – ${stat.name}.`, 4000);
    }
  }

  // Jeden přehled (světadíl nebo stát) – body [id, lat, lon] se přidají ke známým. Vrátí, kolik jich přibylo.
  async nactiPrehled(dotaz) {
    try {
      const odpoved = await fetch(`${this.sluzba}kamery/svet?${dotaz}`);
      const j = await odpoved.json();
      if (odpoved.status === 503 && /nastaven/.test(j?.chyba || '')) {
        this.windy = false;
        return 0;
      }
      let n = 0;
      for (const [id, lat, lon] of j?.kamery || []) {
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) continue;
        if (!this.svet.has(String(id)) && !this.kamery.has(String(id))) n += 1;
        this.svet.set(String(id), [lat, lon]);
      }
      clearTimeout(this.kresleni);
      this.kresleni = setTimeout(() => this.map.getSource('kamery')?.setData(this.data()), 100);
      return n;
    } catch {
      return 0;
    }
  }

  // Jedna kamera Windy podle id – čerstvý snímek pro kartu (adresa obrázku z Windy platí jen pár minut).
  async nactiJednu(id) {
    if (!this.sluzba) return;
    try {
      const odpoved = await fetch(`${this.sluzba}kamery?id=${encodeURIComponent(id)}`);
      const j = await odpoved.json();
      for (const [kid, nazev, lat, lon, obrazek, mesto, zeme, odkaz, cas] of j?.kamery || []) {
        this.kamery.set(String(kid), { id: String(kid), nazev, lat, lon, obrazek, mesto, zeme, odkaz, cas, nacteno: Date.now() });
      }
    } catch {
      /* bez služby zůstane starší snímek */
    }
  }

  // Webkamery bez klíče (data/kamery.json) – načtou se jednou, při prvním zapnutí vrstvy.
  async nactiVolne() {
    if (!this.volne.length) {
      try {
        this.volne = (await this.api.data('kamery.json'))?.kamery || [];
      } catch {
        return;
      }
    }
    this.map.getSource('kamery')?.setData(this.data());
  }

  // Kamery z otevřených dat silničních správ a hlídek lesů (data/kamery_svet.json) – jednou, při prvním zapnutí vrstvy.
  async nactiOtevrene() {
    if (!this.otevrene.length) {
      try {
        const d = await this.api.data('kamery_svet.json');
        const otevrene = [];
        for (const z of d?.zdroje || []) {
          for (const [id, lat, lon, n] of z.kamery || []) otevrene.push({ z, id, lat, lon, n });
        }
        this.otevrene = otevrene;
      } catch {
        return;
      }
    }
    this.map.getSource('kamery')?.setData(this.data());
  }

  // Výška Slunce nad obzorem ve stupních (přibližně, bez rovnice času – na pár stupňů přesně): jestli je u kamery noc.
  vyskaSlunce(lat, lon, cas = Date.now()) {
    const rok = new Date(cas).getUTCFullYear();
    const den = (cas - Date.UTC(rok, 0, 0)) / 86_400_000;
    const deklinace = -23.44 * Math.cos(((2 * Math.PI) / 365) * (den + 10)) * RAD;
    const hodinovyUhel = (((cas / 3_600_000) % 24) + lon / 15 - 12) * 15 * RAD;
    const f = lat * RAD;
    return Math.asin(Math.sin(f) * Math.sin(deklinace) + Math.cos(f) * Math.cos(deklinace) * Math.cos(hodinovyUhel)) / RAD;
  }

  // Karta volné webkamery (data/kamery.json).
  kartaVolne(i) {
    if (this.volne[i]) this.kartaKamery(this.volne[i]);
  }

  // Karta kamery z otevřených dat (data/kamery_svet.json): adresa obrázku ze šablony zdroje, víc pohledů z jednoho místa.
  kartaOtevrena(i) {
    const k = this.otevrene[i];
    if (!k) return;
    const { z } = k;
    const pohledy = (Array.isArray(k.id) ? k.id : [k.id]).map((id) => z.o.replace('{id}', encodeURIComponent(id)));
    this.kartaKamery({ n: k.n, s: z.s, b: [k.lon, k.lat], o: pohledy[0], pohledy, w: z.w, z: z.z, l: z.l, m: z.m, p: z.p });
  }

  // Karta webkamery bez klíče: název, stát, popis, poslední snímek (adresa s časem zaokrouhleným na obnovu kamery – prohlížeč
  // ani server nevrátí starý snímek z mezipaměti) a kdo snímek dává, s licencí. V noci upozorní, že obrázek bývá tmavý.
  // Víc pohledů z jednoho místa (k.pohledy) se přepíná tlačítky 👁️ 1, 2, 3…
  kartaKamery(k) {
    const { otevriInfo, hlavicka } = this.api;
    const odkazy = !bezOdkazu();
    const m = Math.max(1, k.m || 10);
    const cas = Math.floor(Date.now() / (m * 60_000)) * m * 60_000;
    const adresa = (o) => `${o}${o.includes('?') ? '&' : '?'}t=${cas}`;
    const pohledy = k.pohledy?.length ? k.pohledy : [k.o];
    const kazdych = m === 1 ? 'každou minutu' : m === 60 ? 'každou hodinu' : m % 60 === 0 && m < 300 ? `každé ${m / 60} hodiny` : m % 60 === 0 ? `každých ${m / 60} hodin`
      : m < 5 ? `každé ${m} minuty` : `každých ${m} minut`;
    const stat = this.api.info?.()?.[k.s]?.name || '';
    const casti = [hlavicka('Webkamera – živě', `📷 ${k.n}`, `Webkamera ${k.n}`)];
    if (stat) casti.push(h('p', { class: 'popis-mista' }, stat));
    if (k.p) casti.push(h('p', {}, k.p));
    if (this.vyskaSlunce(k.b[1], k.b[0]) < -6) casti.push(h('p', { class: 'poznamka kamera-noc' }, '🌙 Tam je teď noc – obrázek může být skoro černý. Podívej se, až tam bude den.'));
    const obr = h('img', { src: adresa(pohledy[0]), alt: `Webkamera ${k.n}`, referrerpolicy: 'no-referrer', decoding: 'async' });
    const text = `Snímek se obnovuje asi ${kazdych}${odkazy ? ' – klepni na obrázek a otevře se stránka kamery' : ''}.`;
    const popisek = h('figcaption', {}, text);
    obr.addEventListener('error', () => { popisek.textContent = 'Obrázek z kamery se teď nepodařilo načíst – zkus to za chvíli.'; });
    obr.addEventListener('load', () => { popisek.textContent = text; });
    casti.push(h('figure', { class: 'kamera-foto' }, odkazy ? h('a', { href: k.w, target: '_blank', rel: 'noopener' }, obr) : obr, popisek));
    if (pohledy.length > 1) {
      const tlacitka = pohledy.map((o, j) => h('button', {
        type: 'button', class: 'tlacitko-sekundarni', 'aria-pressed': String(j === 0), 'aria-label': `Pohled ${j + 1} z ${pohledy.length}`,
        onclick: () => {
          obr.src = adresa(o);
          tlacitka.forEach((b, x) => b.setAttribute('aria-pressed', String(x === j)));
        },
      }, `👁️ ${j + 1}`));
      casti.push(h('div', { class: 'kamera-pohledy', role: 'group', 'aria-label': 'Pohledy kamery' }, h('span', {}, 'Další pohledy z tohoto místa:'), ...tlacitka));
    }
    const zdroj = k.u && !k.z.includes(k.u) ? `${k.z} – ${k.u}` : k.z;
    casti.push(h('p', { class: 'poznamka kamera-zdroj' }, 'Snímek: ', odkazy ? h('a', { href: k.w, target: '_blank', rel: 'noopener' }, zdroj) : zdroj, k.l ? ` (${k.l})` : ''));
    otevriInfo(...casti);
  }

  // Česky pojmenovaná země podle kódu (cz → Česko); stát má přednost před zámořským územím se stejným kódem.
  zeme(x) {
    if (!/^[a-z]{2}$/.test(x || '')) return x || '';
    const v = Object.values(this.api.info?.() || {}).filter((s) => s.iso2 === x);
    return (v.find((s) => !s.sov) || v[0])?.name || x.toUpperCase();
  }

  // Karta kamery: název, místo a poslední snímek (odkaz na stránku kamery na windy.com, v novém okně).
  async karta(id) {
    if (/^v\d+$/.test(String(id))) return this.kartaVolne(Number(String(id).slice(1)));
    if (/^o\d+$/.test(String(id))) return this.kartaOtevrena(Number(String(id).slice(1)));
    let k = this.kamery.get(String(id));
    // Kamera z přehledu (zatím bez snímku) nebo se snímkem starším než pár minut – čerstvý snímek zvlášť.
    if (!k || Date.now() - k.nacteno > STARE) {
      await this.nactiJednu(String(id));
      k = this.kamery.get(String(id)) || k;
    }
    if (!k) {
      this.api.zobrazStav?.('📷 Tahle webkamera teď neodpovídá – zkus jinou.', 4000);
      return;
    }
    const { otevriInfo, hlavicka } = this.api;
    const odkazy = !bezOdkazu();
    const ven = (href, text) => (odkazy ? h('a', { href, target: '_blank', rel: 'noopener' }, text) : text);
    const misto = [k.mesto, this.zeme(k.zeme)].filter(Boolean).join(', ');
    const cas = k.cas ? new Date(k.cas).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' }) : '';
    const casti = [hlavicka('Webkamera – živě', `📷 ${k.nazev || 'Webkamera'}`, `Webkamera ${k.nazev}`)];
    if (misto) casti.push(h('p', { class: 'popis-mista' }, misto));
    if (odkazy) {
      const obr = h('img', { src: k.obrazek, alt: `Webkamera ${k.nazev}`, referrerpolicy: 'no-referrer' });
      const popisek = h('figcaption', {}, `${cas ? `Snímek z ${cas}. ` : ''}Klepni na obrázek – na windy.com uvidíš, jak se tu měnil celý den.`);
      obr.addEventListener('error', () => { popisek.textContent = 'Obrázek z kamery se teď nepodařilo načíst – zkus to za chvíli.'; }, { once: true });
      casti.push(h('figure', { class: 'kamera-foto' }, h('a', { href: k.odkaz, target: '_blank', rel: 'noopener' }, obr), popisek));
    } else {
      casti.push(h('p', { class: 'poznamka' }, 'Obrázek z kamery se ukáže, až rodiče povolí odkazy ven – obrázky patří windy.com a musí na ni vést.'));
    }
    casti.push(h('p', { class: 'poznamka' }, 'Webkamery poskytuje ', ven('https://www.windy.com/', 'windy.com'), ' · ', ven('https://www.windy.com/webcams/add', 'přidat novou kameru')));
    otevriInfo(...casti);
  }
}

export function vytvor(api) {
  return new Kamery(api);
}
