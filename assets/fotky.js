// Fotky a zajímavosti z veřejných služeb podle toho, kam je glóbus přiblížený.
// Všechny služby jdou volat přímo z prohlížeče (CORS), takže stačí statický web na GitHub Pages.
//   * Wikimedia Commons – fotky s polohou (licence CC / public domain)
//   * česká Wikipedie – články o místech v okolí
//   * iNaturalist – ověřená pozorování zvířat a rostlin s fotkou
import * as maplibregl from './vendor/maplibre-gl/maplibre-gl.mjs';

const SLUZBY = {
  commons: { minZoom: 9, maxRadius: 40000, nazev: 'fotky', zadne: 'žádné fotky v okolí', pocet: [' fotka', ' fotky', ' fotek'] },
  wiki: { minZoom: 8, maxRadius: 60000, nazev: 'články', zadne: 'žádné články v okolí', pocet: [' místo z Wikipedie', ' místa z Wikipedie', ' míst z Wikipedie'] },
  inat: { minZoom: 8, maxRadius: 30000, nazev: 'pozorování', zadne: 'žádná pozorování v okolí', pocet: [' pozorování', ' pozorování', ' pozorování'] },
};
const tvar = (n, [a, b, c]) => n + (n === 1 ? a : n >= 2 && n <= 4 ? b : c);
const bezHtml = (s) => {
  if (!s) return '';
  // DOMParser: z HTML metadat se nic nespustí ani nenačte (na rozdíl od innerHTML v odpojeném divu).
  return (new DOMParser().parseFromString(s, 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim();
};

// Načte JSON; při přetížení služby (Wikimedia občas hlásí „too busy“) to jednou zkusí znovu.
async function nactiJson(url, signal, pokus = 0) {
  try {
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.error) throw new Error(data.error.info || data.error.code || 'chyba služby');
    return data;
  } catch (e) {
    if (e.name === 'AbortError' || pokus >= 1) throw e;
    await new Promise((r) => setTimeout(r, 2500));
    if (signal?.aborted) throw e;
    return nactiJson(url, signal, pokus + 1);
  }
}

function polomer(map, max) {
  const b = map.getBounds();
  const c = map.getCenter();
  const d = c.distanceTo(b.getNorthEast());
  return Math.max(500, Math.min(max, Math.round(d)));
}

function api(base, params) {
  const u = new URL(base);
  Object.entries({ action: 'query', format: 'json', formatversion: 2, origin: '*', ...params }).forEach(([k, v]) => u.searchParams.set(k, v));
  return u;
}

// Vyhledávání s filtrem „nearcoord“ vrací nejzajímavější stránky v celém kruhu
// (ne jen ty nejbližší ke středu), takže fotky pokryjí celý výřez.
// Vzdálenost musí být celé číslo (např. „4km“ nebo „800m“), jinak ji vyhledávání ignoruje.
const blizko = (lat, lng, r) => `nearcoord:${r >= 2000 ? `${Math.round(r / 1000)}km` : `${Math.max(300, Math.round(r))}m`},${lat},${lng}`;
// Pojistka: kdyby služba filtr polohy nepoužila, zahodí se výsledky mimo hledaný kruh.
const vDosahu = (lat, lng, r) => (p) => {
  const dy = (p.lat - lat) * 111320;
  const dx = (p.lng - lng) * 111320 * Math.cos((lat * Math.PI) / 180);
  return Math.hypot(dx, dy) <= r * 1.3 + 500;
};

async function nactiCommons(lat, lng, r, signal) {
  const data = await nactiJson(api('https://commons.wikimedia.org/w/api.php', {
    generator: 'search', gsrsearch: `${blizko(lat, lng, r)} filetype:bitmap`, gsrnamespace: 6, gsrlimit: 50,
    prop: 'coordinates|imageinfo', colimit: 'max', iiprop: 'url|mime', iiurlwidth: 120,
  }), signal);
  return (data.query?.pages || []).flatMap((p) => {
    const ii = p.imageinfo?.[0];
    const co = p.coordinates?.[0];
    if (!ii || !co || !/^image\/(jpeg|png|webp)$/.test(ii.mime)) return [];
    return [{
      druh: 'commons', pageid: p.pageid, lat: co.lat, lng: co.lon, nahled: ii.thumburl,
      velka: ii.thumburl?.replace(/\/120px-/, '/1280px-'), original: ii.url,
      nazev: p.title.replace(/^(File|Soubor):/, '').replace(/\.[a-z]+$/i, '').replace(/_/g, ' '),
      odkaz: ii.descriptionurl, zdroj: 'Wikimedia Commons',
    }];
  }).filter(vDosahu(lat, lng, r));
}

// Popis, autor a licence fotky se načtou až při otevření (je to pomalejší dotaz).
export async function popisFotky(p) {
  const data = await nactiJson(api('https://commons.wikimedia.org/w/api.php', {
    pageids: p.pageid, prop: 'imageinfo', iiprop: 'extmetadata', iiextmetadatalanguage: 'cs',
    iiextmetadatafilter: 'Artist|LicenseShortName|ImageDescription|ObjectName|DateTimeOriginal',
  }));
  const m = data.query?.pages?.[0]?.imageinfo?.[0]?.extmetadata || {};
  return {
    nazev: bezHtml(m.ObjectName?.value) || p.nazev, popis: bezHtml(m.ImageDescription?.value).slice(0, 400),
    autor: bezHtml(m.Artist?.value).slice(0, 120), licence: m.LicenseShortName?.value || '',
    datum: (m.DateTimeOriginal?.value || '').replace(/<[^>]*>/g, '').slice(0, 10),
  };
}

async function nactiWiki(lat, lng, r, signal) {
  const data = await nactiJson(api('https://cs.wikipedia.org/w/api.php', {
    generator: 'search', gsrsearch: blizko(lat, lng, r), gsrnamespace: 0, gsrlimit: 50,
    prop: 'coordinates|pageimages|description', colimit: 'max', piprop: 'thumbnail', pithumbsize: 160, pilimit: 'max',
  }), signal);
  return (data.query?.pages || []).flatMap((p) => {
    const co = p.coordinates?.[0];
    if (!co) return [];
    return [{
      druh: 'wiki', lat: co.lat, lng: co.lon, nahled: p.thumbnail?.source || null,
      nazev: p.title, popis: p.description || '', zdroj: 'Wikipedie',
      odkaz: `https://cs.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`,
    }];
  }).filter(vDosahu(lat, lng, r));
}

async function nactiInat(lat, lng, r, signal) {
  const u = new URL('https://api.inaturalist.org/v1/observations');
  Object.entries({
    lat, lng, radius: Math.max(1, Math.round(r / 1000)), photos: 'true', quality_grade: 'research',
    per_page: 40, locale: 'cs', order: 'desc', order_by: 'votes',
  }).forEach(([k, v]) => u.searchParams.set(k, v));
  const data = await nactiJson(u, signal);
  return (data.results || []).flatMap((o) => {
    const ph = o.photos?.[0];
    const c = o.geojson?.coordinates;
    if (!ph?.url || !c) return [];
    const cesky = o.taxon?.preferred_common_name;
    return [{
      druh: 'inat', lat: c[1], lng: c[0], nahled: ph.url,
      velka: ph.url.replace('/square.', '/large.'), original: ph.url.replace('/square.', '/original.'),
      nazev: cesky ? cesky.charAt(0).toUpperCase() + cesky.slice(1) : o.taxon?.name || 'Pozorování',
      latinsky: o.taxon?.name || '', popis: [o.place_guess, o.observed_on].filter(Boolean).join(' · '),
      autor: ph.attribution || '', licence: (ph.license_code || '').toUpperCase(), odkaz: o.uri, zdroj: 'iNaturalist',
    }];
  });
}
const NACITANI = { commons: nactiCommons, wiki: nactiWiki, inat: nactiInat };
const klicFotky = (x) => String(x.pageid ?? x.odkaz ?? x.nahled);
// Vzdálenost dvou míst v metrech (rovinná přibližka – na desítky kilometrů stačí).
const vzdalenost = (a, b) => Math.hypot((a.lat - b.lat) * 111_320, (a.lng - b.lng) * 111_320 * Math.cos((a.lat * Math.PI) / 180));

export class Fotky {
  constructor(map, { onStav, onOtevri }) {
    this.map = map;
    this.onStav = onStav;
    this.onOtevri = onOtevri;
    this.zapnute = new Set();
    this.znacky = { commons: [], wiki: [], inat: [] };
    this.vysledky = { commons: null, wiki: null, inat: null };
    this.cache = new Map();
    this.abort = {};
    this.timer = null;
    map.on('moveend', () => this.naplanuj());
  }

  nastav(druh, zap) {
    if (zap) this.zapnute.add(druh); else {
      this.zapnute.delete(druh);
      this.vycisti(druh);
      this.abort[druh]?.abort();
      this.vysledky[druh] = null;
    }
    this.naplanuj(0);
  }

  vycisti(druh) {
    for (const m of this.znacky[druh]) m.remove();
    this.znacky[druh] = [];
  }

  naplanuj(ms = 450) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.obnov(), ms);
  }

  async obnov() {
    const z = this.map.getZoom();
    const c = this.map.getCenter();
    const ukoly = [];
    for (const druh of this.zapnute) {
      const s = SLUZBY[druh];
      if (z < s.minZoom) {
        this.vycisti(druh);
        this.vysledky[druh] = null;
        continue;
      }
      const r = polomer(this.map, s.maxRadius);
      const lat = +c.lat.toFixed(3);
      const lng = +c.lng.toFixed(3);
      const klic = `${druh}:${lat}:${lng}:${Math.round(r / 250)}`;
      ukoly.push((async () => {
        try {
          let data = this.cache.get(klic);
          if (!data) {
            this.abort[druh]?.abort();
            const ctl = new AbortController();
            this.abort[druh] = ctl;
            this.vysledky[druh] = 'nacitam';
            this.hlas();
            data = await NACITANI[druh](lat, lng, r, ctl.signal);
            this.cache.set(klic, data);
          }
          if (!this.zapnute.has(druh)) return;
          this.vysledky[druh] = data;
          this.vykresli(druh, data);
        } catch (e) {
          if (e.name !== 'AbortError') {
            this.vysledky[druh] = 'chyba';
            console.warn(druh, e);
          }
        }
        this.hlas();
      })());
    }
    this.hlas();
    await Promise.all(ukoly);
  }

  vykresli(druh, polozky) {
    this.vycisti(druh);
    for (const p of polozky) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `znacka znacka-${druh}`;
      el.title = p.nazev;
      el.setAttribute('aria-label', `${p.nazev} (${p.zdroj})`);
      if (p.nahled) el.style.backgroundImage = `url("${p.nahled.replace(/"/g, '%22')}")`;
      else el.textContent = 'W';
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this.rada = null; // klepnutí na fotku na mapě = listování začne od ní
        this.onOtevri(p);
      });
      // Zvětšení při najetí je na vnitřním tlačítku – vnější prvek polohuje MapLibre.
      const obal = document.createElement('div');
      obal.className = 'znacka-obal';
      obal.append(el);
      const m = new maplibregl.Marker({ element: obal }).setLngLat([p.lng, p.lat]).addTo(this.map);
      this.znacky[druh].push(m);
    }
  }

  // Listování šipkami: fotky kolem místa, kde listování začalo (fotka, na kterou dítě klepnulo), od nejbližší
  // dál – na směru nezáleží. › = další o kousek dál, ‹ = zpátky stejnou cestou. Na konci řady se načtou fotky
  // v širším okolí téhož místa, dokud nějaké jsou.
  zacniRadu(p) {
    this.rada = { druh: p.druh, stred: p, polozky: [p] };
    this.pridejDoRady(Array.isArray(this.vysledky[p.druh]) ? this.vysledky[p.druh] : []);
  }

  // Nové fotky na konec řady – seřazené od nejbližší k místu, kde listování začalo. Vrací, kolik jich přibylo.
  pridejDoRady(nove) {
    const { polozky, stred } = this.rada;
    const zname = new Set(polozky.map(klicFotky));
    const pridat = [...new Map(nove.filter((x) => !zname.has(klicFotky(x))).map((x) => [klicFotky(x), x])).values()];
    pridat.sort((a, b) => vzdalenost(stred, a) - vzdalenost(stred, b));
    polozky.push(...pridat);
    return pridat.length;
  }

  soused(p, smer) {
    if (!this.rada || this.rada.druh !== p.druh || !this.rada.polozky.some((x) => klicFotky(x) === klicFotky(p))) this.zacniRadu(p);
    const pol = this.rada.polozky;
    return pol[pol.findIndex((x) => klicFotky(x) === klicFotky(p)) + smer] || null;
  }

  async dalsi(p, smer) {
    const hned = this.soused(p, smer);
    if (hned || smer < 0) return hned; // na začátku řady zpátky už nic není
    const rada = this.rada;
    // Širší okolí téhož místa: kruh o polovinu větší, než kam řada zatím sahá (aspoň 2 km), pak dvakrát větší…
    let r = Math.max(2000, 1.5 * Math.max(...rada.polozky.map((x) => vzdalenost(rada.stred, x))));
    for (let pokus = 0; pokus < 4 && r <= 200_000; pokus++, r *= 2) {
      const nove = await NACITANI[p.druh](+rada.stred.lat.toFixed(4), +rada.stred.lng.toFixed(4), Math.round(r)).catch(() => []);
      if (this.rada !== rada) return null; // mezitím začalo listování jinde
      if (this.pridejDoRady(nove)) return this.soused(p, 1);
    }
    return null;
  }

  hlas() {
    if (!this.zapnute.size) return this.onStav(null);
    const z = this.map.getZoom();
    const casti = [];
    let daleko = false;
    for (const druh of this.zapnute) {
      const s = SLUZBY[druh];
      const v = this.vysledky[druh];
      if (z < s.minZoom) daleko = true;
      else if (v === 'nacitam') casti.push(`načítám ${s.nazev}…`);
      else if (v === 'chyba') casti.push(`${s.nazev}: služba teď neodpovídá, zkus to za chvíli`);
      else if (Array.isArray(v)) casti.push(v.length ? tvar(v.length, s.pocet) : s.zadne);
    }
    if (daleko && !casti.length) return this.onStav('Přibliž se na město nebo krajinu – pak se ukážou fotky a zajímavosti.');
    this.onStav(casti.join(' · ') + (daleko ? ' · přibliž se víc pro další' : ''));
  }
}
