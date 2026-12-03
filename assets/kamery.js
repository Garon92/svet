// Webkamery (živě): zblízka žluté body – webkamery v okolí středu mapy z Windy Webcams API přes službu Glóbu
// (tools/sluzba – klíč k Windy zůstává ve službě, do prohlížeče se nedostane). Klepnutí ukáže poslední snímek kamery.
// Obrázky patří windy.com a podle jejích podmínek musí každý vést na stránku kamery – proto se při zamčených
// odkazech ven (Pro rodiče) obrázky neukazují.
import { h } from './dom.js?v=c7aa6bba';
import { SLUZBA } from './sluzba.js?v=c7aa6bba';
import { bezOdkazu } from './rodice-zaklad.js?v=c7aa6bba';

export const ZOOM_KAMERY = 4.5; // od tohoto přiblížení se načítají kamery v okolí středu mapy (okruh nejvýš 250 km)
const MAX_KAMER = 800; // víc jich mapa nedrží – nejdéle nevidané se zapomenou
const STARE = 6 * 60_000; // adresa obrázku z Windy platí jen pár minut – starší kamera se před otevřením načte znovu
const RAD = Math.PI / 180;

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
    this.priPohybu = () => {
      clearTimeout(this.cekani);
      this.cekani = setTimeout(() => this.nacti(), 600);
    };
  }

  data() {
    return {
      type: 'FeatureCollection',
      features: [...this.kamery.values()].map((k) => ({ type: 'Feature', properties: { id: k.id, nazev: k.nazev }, geometry: { type: 'Point', coordinates: [k.lon, k.lat] } })),
    };
  }

  pridejVrstvy() {
    if (this.map.getSource('kamery')) return;
    this.map.addSource('kamery', { type: 'geojson', data: this.data() });
    this.map.addLayer({
      id: 'kamery', type: 'circle', source: 'kamery',
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 4.5, 8, 7, 12, 9],
        'circle-color': '#ffd43b', 'circle-stroke-color': '#1b1e2b', 'circle-stroke-width': 1.5,
      },
    });
  }

  // Kamery v okolí středu mapy (nebo zadaného místa) – přidají se k už známým.
  async nacti(okoli) {
    if (!this.zapnuto || !this.sluzba || this.api.bezInternetu?.()) return;
    let dotaz = okoli;
    if (!dotaz) {
      if (this.map.getZoom() < ZOOM_KAMERY || document.hidden) return;
      const c = this.map.getCenter();
      const b = this.map.getBounds();
      dotaz = { lat: c.lat, lon: c.lng, r: Math.max(20, Math.min(250, Math.round(vzdalenostKm([c.lng, c.lat], [b.getEast(), b.getNorth()])))) };
    }
    this.ovladac?.abort();
    const ovladac = new AbortController();
    this.ovladac = ovladac;
    const limit = setTimeout(() => ovladac.abort(), 15_000);
    try {
      const odpoved = await fetch(`${this.sluzba}kamery?lat=${dotaz.lat.toFixed(2)}&lon=${dotaz.lon.toFixed(2)}&r=${dotaz.r}`, { signal: ovladac.signal });
      const j = await odpoved.json();
      if (!odpoved.ok && !j?.kamery?.length) throw new Error(j?.chyba || String(odpoved.status));
      const ted = Date.now();
      for (const [id, nazev, lat, lon, obrazek, mesto, zeme, odkaz, cas] of j.kamery || []) {
        this.kamery.delete(id); // na konec – nejnověji viděné
        this.kamery.set(id, { id, nazev, lat, lon, obrazek, mesto, zeme, odkaz, cas, nacteno: ted });
      }
      for (const id of this.kamery.keys()) {
        if (this.kamery.size <= MAX_KAMER) break;
        this.kamery.delete(id);
      }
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
    this.nacti();
    this.api.zobrazStav?.('📷 Webkamery: přibliž se nad nějaké místo – žluté body jsou kamery. Klepni na kameru a uvidíš, jak to tam teď vypadá.', 7000);
  }

  // Česky pojmenovaná země podle kódu (cz → Česko); stát má přednost před zámořským územím se stejným kódem.
  zeme(x) {
    if (!/^[a-z]{2}$/.test(x || '')) return x || '';
    const v = Object.values(this.api.info?.() || {}).filter((s) => s.iso2 === x);
    return (v.find((s) => !s.sov) || v[0])?.name || x.toUpperCase();
  }

  // Karta kamery: název, místo a poslední snímek (odkaz na stránku kamery na windy.com, v novém okně).
  async karta(id) {
    let k = this.kamery.get(String(id));
    if (!k) return;
    if (Date.now() - k.nacteno > STARE) {
      await this.nacti({ lat: k.lat, lon: k.lon, r: 20 });
      k = this.kamery.get(String(id)) || k;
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
