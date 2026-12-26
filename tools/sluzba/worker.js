// Služba Glóbu (Cloudflare Worker) – to, co prohlížeč sám nesmí (cizí server nepovolí čtení z jiné stránky):
//
//  • GET /pisen?u=<adresa vysílání>  →  { "t": "Interpret - Název" } nebo { "t": null }
//    Teď hraje u rádií: rádia posílají název písně přímo v proudu zvuku (ICY metadata „StreamTitle“), jenže prohlížeč
//    si o něj u většiny serverů říct nesmí (nepovolí hlavičku Icy-MetaData). Služba se k rádiu připojí sama, přečte
//    první blok metadat a hned se odpojí. Zvuk nikam neposílá.
//  • GET /letadla?lat=50.1&lon=14.4&r=250  →  { "cas": …, "letadla": [[hex, volací znak, lat, lon, výška m, km/h, směr, typ,
//    popis typu, registrace, kategorie], …] }
//    Skutečná letadla v okruhu r námořních mil (nejvýš 250) z komunitní sítě přijímačů ADS-B: adsb.fi (záložně adsb.lol).
//  • GET /kamery?lat=50.1&lon=14.4&r=100  →  { "kamery": [[id, název, lat, lon, obrázek, město, kód země, stránka kamery,
//    čas snímku], …] }
//    Webkamery v okruhu r km (nejvýš 250) z Windy Webcams API. Potřebuje klíč z https://api.windy.com/keys uložený
//    jako tajemství Workeru (bash tools/sluzba/klic-windy.sh) – klíč se nikdy neposílá do prohlížeče. Bez klíče 503.
//  • GET /kamery?id=1358084658  →  totéž pro jednu kameru (čerstvý snímek – adresa obrázku z Windy platí jen pár minut).
//  • GET /kamery/svet?k=EU  →  { "k": "EU", "kamery": [[id, lat, lon], …] } – nejoblíbenějších nejvýš 1 000 kamer světadílu
//    (EU, AS, AF, NA, SA, OC, AN; bezplatně Windy dovolí posun jen do 1 000) pro přehled na glóbu, bez obrázků. V paměti
//    služby se drží 12 hodin, prohlížeč si odpověď nechá 6 hodin.
//  • GET /kamery/svet?z=cz  →  totéž pro jeden stát (dvoupísmenný kód) – glóbus si ho řekne, když se přiblížíš nad stát.
//
// Nic neukládá a nic neloguje. Odpověď smí číst jen Glóbus (garon.cz a garon92.github.io) a jeho testovací verze na tomhle počítači.
// Nasazení (jednou): cd tools/sluzba && npx wrangler deploy – adresu pak zapsat do assets/sluzba.js (SLUZBA).
// Zkouška na počítači: npx wrangler dev – a pak http://localhost:8787/pisen?u=https://…
import { connect } from 'cloudflare:sockets';

const UA = 'AtlasSvetaGlobus/1.0 (static educational website)';
// Číst odpověď smí jen Glóbus (a jeho testovací verze na tomhle počítači).
const PUVODY = [/^https:\/\/garon\.cz$/, /^https:\/\/garon92\.github\.io$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
const LIMIT_CASU = 9000; // déle se nečeká – rádio asi nevysílá
const LIMIT_ZVUKU = 400_000; // nejvýš tolik bajtů zvuku do bloku metadat (rádia ho posílají po 8–64 kB)
const LIMIT_HLAVICEK = 16_384;
// Na těchhle portech umí Worker obyčejný fetch; jinde (rádia na portu 8000, 8443…) jen přímé spojení (cloudflare:sockets).
const PORTY_FETCH = new Set([80, 443, 2052, 2053, 2082, 2083, 2086, 2087, 2095, 2096, 8080, 8443, 8880]);
// Na tyhle porty se služba nepřipojí vůbec (pošta, databáze, vzdálená plocha…) – rádio na nich nevysílá.
const ZAKAZANE_PORTY = new Set([0, 21, 22, 23, 25, 53, 110, 111, 135, 139, 143, 445, 465, 587, 993, 995, 1433, 1521, 2049, 3306, 3389, 5432, 5900, 6379, 9200, 11211, 27017]);
const PLAYLIST = /mpegurl|x-scpls|pls\+xml/i;

export default {
  async fetch(pozadavek, env = {}) {
    const puvod = pozadavek.headers.get('Origin') || '';
    const cors = { Vary: 'Origin', ...(PUVODY.some((r) => r.test(puvod)) ? { 'Access-Control-Allow-Origin': puvod } : {}) };
    const json = (data, status = 200, dalsi = {}) => new Response(JSON.stringify(data), {
      status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...dalsi },
    });
    if (pozadavek.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Max-Age': '86400' } });
    if (pozadavek.method !== 'GET') return json({ chyba: 'jen GET' }, 405);
    const url = new URL(pozadavek.url);
    if (url.pathname === '/letadla') return letadla(url.searchParams, json);
    if (url.pathname === '/kamery') return kamery(url.searchParams, json, env.WINDY_KEY);
    if (url.pathname === '/kamery/svet') return kamerySvet(url.searchParams, json, env.WINDY_KEY);
    if (url.pathname !== '/' && url.pathname !== '/pisen') return json({ chyba: 'neznámá služba' }, 404);
    const adresa = url.searchParams.get('u') || '';
    if (!povolena(adresa)) return json({ chyba: 'neplatná adresa' }, 400);
    const stop = new AbortController();
    const casovac = setTimeout(() => stop.abort(), LIMIT_CASU);
    try {
      return json({ t: await nazevPisne(adresa, stop.signal) });
    } catch {
      return json({ t: null });
    } finally {
      clearTimeout(casovac);
    }
  },
};

// Jen veřejné adresy rádií: http(s), bez jména a hesla, ne místní síť ani služby na zakázaných portech.
export function povolena(adresa) {
  if (typeof adresa !== 'string' || adresa.length > 800) return false;
  let u;
  try { u = new URL(adresa); } catch { return false; }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password) return false;
  const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host || host === 'localhost' || /\.(local|localhost|internal|intranet|lan|home|corp|arpa)$/.test(host)) return false;
  if (!host.includes('.') && !host.includes(':')) return false;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    const [a, b] = host.split('.').map(Number);
    if (a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31)
      || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || (a === 198 && (b === 18 || b === 19))) return false;
  }
  if (host.includes(':') && (/^(::|::1|f[cd]|fe[89ab])/.test(host) || host.startsWith('::ffff:'))) return false;
  const port = Number(u.port) || (u.protocol === 'https:' ? 443 : 80);
  return !ZAKAZANE_PORTY.has(port);
}

async function nazevPisne(adresa, signal, hloubka = 0) {
  if (hloubka > 4) return null;
  const u = new URL(adresa);
  if (/\.m3u8$/i.test(u.pathname)) return null; // HLS: název v proudu není
  const port = Number(u.port) || (u.protocol === 'https:' ? 443 : 80);
  let spojeni = null;
  if (PORTY_FETCH.has(port)) {
    try {
      spojeni = await presFetch(u, signal);
    } catch (e) {
      if (signal.aborted) throw e; // jinak třeba „ICY 200 OK“, kterému fetch nerozumí – zkusí se přímé spojení
    }
  }
  if (!spojeni) spojeni = await primo(u, signal);
  try {
    const { kod, hlavicky, ctecka } = spojeni;
    if (kod >= 300 && kod < 400 && hlavicky.get('location')) {
      const dal = new URL(hlavicky.get('location'), u).href;
      return povolena(dal) ? nazevPisne(dal, signal, hloubka + 1) : null;
    }
    if (kod !== 200) return null;
    if (PLAYLIST.test(hlavicky.get('content-type') || '') || /\.(m3u|pls)$/i.test(u.pathname)) {
      const text = dekoduj(await ctecka.vezmi(20_000));
      if (/#EXT-X-/.test(text)) return null; // HLS
      const dal = text.match(/^\s*(?:File\d+\s*=\s*)?(https?:\/\/\S+)/im)?.[1];
      return dal && povolena(dal) ? nazevPisne(dal, signal, hloubka + 1) : null;
    }
    const metaint = Number(hlavicky.get('icy-metaint'));
    if (!Number.isInteger(metaint) || metaint < 1 || metaint > LIMIT_ZVUKU / 2) return null; // rádio název neposílá
    // První blok metadat přijde po `metaint` bajtech zvuku; když je prázdný, zkusí se ještě další.
    for (let blok = 0; blok < 2; blok += 1) {
      await ctecka.preskoc(metaint);
      const delka = (await ctecka.vezmi(1))[0];
      if (delka == null) return null;
      if (delka > 0) return streamTitle(dekoduj(await ctecka.vezmi(delka * 16)));
    }
    return null;
  } finally {
    spojeni.zavri();
  }
}

async function presFetch(u, signal) {
  const r = await fetch(u.href, { headers: { 'Icy-MetaData': '1', 'User-Agent': UA, Accept: '*/*' }, redirect: 'manual', signal });
  const hlavicky = new Map([...r.headers].map(([k, v]) => [k.toLowerCase(), v]));
  const cteni = r.body ? r.body.getReader() : null;
  return { kod: r.status, hlavicky, ctecka: ctecka(cteni), zavri: () => { cteni?.cancel().catch(() => {}); } };
}

// Přímé spojení (TCP, u https s TLS): rozumí i odpovědi „ICY 200 OK“ starých serverů SHOUTcast a jiným portům.
async function primo(u, signal) {
  const tls = u.protocol === 'https:';
  const port = Number(u.port) || (tls ? 443 : 80);
  const soket = connect({ hostname: u.hostname, port }, { secureTransport: tls ? 'on' : 'off', allowHalfOpen: false });
  const zavri = () => { soket.close().catch(() => {}); };
  signal.addEventListener('abort', zavri, { once: true });
  const zapis = soket.writable.getWriter();
  await zapis.write(new TextEncoder().encode(`GET ${u.pathname || '/'}${u.search} HTTP/1.0\r\nHost: ${u.host}\r\nUser-Agent: ${UA}\r\nAccept: */*\r\nIcy-MetaData: 1\r\nConnection: close\r\n\r\n`));
  zapis.releaseLock();
  const c = ctecka(soket.readable.getReader());
  const hlava = await c.hlavicky();
  const [radek, ...ostatni] = hlava.split(/\r?\n/);
  const kod = Number(radek.match(/^(?:HTTP\/\d(?:\.\d)?|ICY)\s+(\d{3})/i)?.[1]) || 0;
  const hlavicky = new Map();
  for (const r of ostatni) {
    const i = r.indexOf(':');
    if (i > 0) hlavicky.set(r.slice(0, i).trim().toLowerCase(), r.slice(i + 1).trim());
  }
  return { kod, hlavicky, ctecka: c, zavri };
}

// Čtení proudu po kouscích: vezmi n bajtů, přeskoč n bajtů (bez kopírování zvuku), hlavičky do prázdného řádku.
function ctecka(cteni) {
  let buf = new Uint8Array(0);
  let celkem = 0;
  let konec = !cteni;
  async function dalsi() {
    if (konec) return false;
    const { value, done } = await cteni.read();
    if (done || !value) {
      konec = true;
      return false;
    }
    celkem += value.length;
    if (celkem > LIMIT_ZVUKU) throw new Error('příliš mnoho dat');
    if (!buf.length) buf = value;
    else {
      const spojeno = new Uint8Array(buf.length + value.length);
      spojeno.set(buf);
      spojeno.set(value, buf.length);
      buf = spojeno;
    }
    return true;
  }
  return {
    async vezmi(n) {
      while (buf.length < n && await dalsi());
      const x = buf.slice(0, n);
      buf = buf.subarray(Math.min(n, buf.length));
      return x;
    },
    async preskoc(n) {
      let zbyva = n;
      while (zbyva > 0) {
        if (!buf.length && !(await dalsi())) return;
        const k = Math.min(zbyva, buf.length);
        buf = buf.subarray(k);
        zbyva -= k;
      }
    },
    async hlavicky() {
      for (;;) {
        const s = latin1(buf.subarray(0, LIMIT_HLAVICEK));
        const m = /\r?\n\r?\n/.exec(s);
        if (m) {
          buf = buf.subarray(m.index + m[0].length);
          return s.slice(0, m.index);
        }
        if (buf.length > LIMIT_HLAVICEK || !(await dalsi())) throw new Error('bez hlaviček');
      }
    },
  };
}

export function streamTitle(text) {
  const s = text.replace(/\0+$/, '');
  const i = s.indexOf("StreamTitle='");
  if (i < 0) return null;
  const zbytek = s.slice(i + 13);
  const j = zbytek.search(/';\s*(?:Stream\w*=|$)/);
  const t = (j >= 0 ? zbytek.slice(0, j) : zbytek.replace(/';?\s*$/, '')).trim();
  return t || null;
}

function latin1(b) {
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return s;
}

function dekoduj(b) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return latin1(b); }
}

// ---------------------------------------------------------------- letadla (ADS-B)
const ZDROJE_LETADEL = [
  // adsb.fi Open Data: zdarma pro nekomerční použití, nejvýš 1 dotaz za sekundu.
  { nazev: 'adsb.fi', url: (lat, lon, r) => `https://opendata.adsb.fi/api/v2/lat/${lat}/lon/${lon}/dist/${r}`, pole: 'aircraft' },
  // adsb.lol (ODbL): záloha, když adsb.fi neodpovídá.
  { nazev: 'adsb.lol', url: (lat, lon, r) => `https://api.adsb.lol/v2/point/${lat}/${lon}/${r}`, pole: 'ac' },
];

async function letadla(parametry, json) {
  const lat = Number(parametry.get('lat'));
  const lon = Number(parametry.get('lon'));
  const r = Math.round(Number(parametry.get('r') || 250));
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && r >= 5 && r <= 250)) return json({ chyba: 'neplatné místo' }, 400);
  // Zaokrouhlení: sousední dotazy (posunutá mapa) dostanou stejnou odpověď z mezipaměti Cloudflare.
  const la = (Math.round(lat * 4) / 4).toFixed(2);
  const lo = (Math.round(lon * 4) / 4).toFixed(2);
  for (const zdroj of ZDROJE_LETADEL) {
    try {
      const odpoved = await fetch(zdroj.url(la, lo, r), {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
        cf: { cacheTtl: 5, cacheEverything: true },
      });
      if (!odpoved.ok) continue;
      const data = await odpoved.json();
      const seznam = (data?.[zdroj.pole] || []).map(letadlo).filter(Boolean).slice(0, 2500);
      return json({ cas: Date.now(), zdroj: zdroj.nazev, letadla: seznam }, 200, { 'Cache-Control': 'public, max-age=5' });
    } catch { /* zkusí se další zdroj */ }
  }
  return json({ cas: Date.now(), zdroj: null, letadla: [] });
}

// Jedno letadlo zkráceně: [hex, volací znak, lat, lon, výška v metrech (0 = na zemi), rychlost km/h, směr °, typ, popis
// typu, registrace, kategorie]. Polohy starší než minuta se vynechají.
export function letadlo(a) {
  if (typeof a?.lat !== 'number' || typeof a?.lon !== 'number' || (typeof a.seen_pos === 'number' && a.seen_pos > 60)) return null;
  // Auta a překážky na letištích (kategorie C, typ GND/TWR) nejsou letadla.
  if (/^C/i.test(String(a.category || '')) || /^(GND|TWR)$/i.test(String(a.t || ''))) return null;
  const stopy = a.alt_baro === 'ground' ? 0 : typeof a.alt_geom === 'number' ? a.alt_geom : typeof a.alt_baro === 'number' ? a.alt_baro : null;
  const smer = typeof a.track === 'number' ? a.track : typeof a.true_heading === 'number' ? a.true_heading : null;
  const text = (x, n) => String(x ?? '').trim().slice(0, n);
  return [
    text(a.hex, 8), text(a.flight, 10), Math.round(a.lat * 1e4) / 1e4, Math.round(a.lon * 1e4) / 1e4,
    stopy == null ? null : Math.max(0, Math.round(stopy * 0.3048)), typeof a.gs === 'number' ? Math.round(a.gs * 1.852) : null,
    smer == null ? null : Math.round(smer), text(a.t, 6), text(a.desc, 60), text(a.r, 12), text(a.category, 3),
  ];
}

// ---------------------------------------------------------------- webkamery (Windy)
async function kamery(parametry, json, klic) {
  if (!klic) return json({ chyba: 'webkamery nejsou nastavené', kamery: [] }, 503);
  if (parametry.has('id')) return jednaKamera(parametry.get('id'), json, klic);
  const lat = Number(parametry.get('lat'));
  const lon = Number(parametry.get('lon'));
  const r = Math.round(Number(parametry.get('r') || 100));
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && r >= 5 && r <= 250)) return json({ chyba: 'neplatné místo' }, 400);
  // Zaokrouhlení středu (0,25° ≈ do 28 km) a okruhu po 25 km: sousední dotazy dostanou stejnou odpověď z mezipaměti.
  const la = (Math.round(lat * 4) / 4).toFixed(2);
  const lo = (Math.round(lon * 4) / 4).toFixed(2);
  const okruh = Math.min(250, Math.ceil((r + 20) / 25) * 25);
  try {
    const odpoved = await fetch(`https://api.windy.com/webcams/api/v3/webcams?nearby=${la},${lo},${okruh}&limit=50&include=images,location,urls`, {
      headers: { 'x-windy-api-key': klic, 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
      // Obrázky mají v adrese klíč platný jen pár minut – odpověď se proto drží nejvýš 4 minuty.
      cf: { cacheTtl: 240, cacheEverything: true },
    });
    if (!odpoved.ok) return json({ chyba: `windy ${odpoved.status}`, kamery: [] }, 502);
    const data = await odpoved.json();
    const seznam = (data?.webcams || []).map(kamera).filter(Boolean);
    return json({ cas: Date.now(), kamery: seznam }, 200, { 'Cache-Control': 'public, max-age=60' });
  } catch {
    return json({ chyba: 'windy neodpovídá', kamery: [] }, 502);
  }
}

// Jedna kamera podle id – čerstvý snímek pro kartu (kamera z přehledu světadílu, nebo snímek starší než pár minut).
async function jednaKamera(id, json, klic) {
  if (!/^\d{5,12}$/.test(String(id))) return json({ chyba: 'neplatná kamera', kamery: [] }, 400);
  try {
    const odpoved = await fetch(`https://api.windy.com/webcams/api/v3/webcams/${id}?include=images,location,urls`, {
      headers: { 'x-windy-api-key': klic, 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
      cf: { cacheTtl: 240, cacheEverything: true },
    });
    if (!odpoved.ok) return json({ chyba: `windy ${odpoved.status}`, kamery: [] }, odpoved.status === 404 ? 404 : 502);
    const k = kamera(await odpoved.json());
    return json({ cas: Date.now(), kamery: k ? [k] : [] }, 200, { 'Cache-Control': 'public, max-age=60' });
  } catch {
    return json({ chyba: 'windy neodpovídá', kamery: [] }, 502);
  }
}

// Přehled kamer světadílu (nebo státu): nejoblíbenější podle Windy, po 50 (nejvýš 20 dotazů, po pěti najednou – Windy
// se nezatěžuje).
const SVETADILY = ['EU', 'AS', 'AF', 'NA', 'SA', 'OC', 'AN'];
const PAMET_SVETA = 12 * 3_600_000;
const svet = new Map(); // světadíl → { cas, telo } – v paměti služby (sdílí ji dotazy, které běží na stejném stroji)
async function kamerySvet(parametry, json, klic) {
  if (!klic) return json({ chyba: 'webkamery nejsou nastavené', kamery: [] }, 503);
  const z = String(parametry.get('z') || '').toUpperCase();
  const k = z ? '' : String(parametry.get('k') || '').toUpperCase();
  if (z ? !/^[A-Z]{2}$/.test(z) : !SVETADILY.includes(k)) return json({ chyba: 'neznámý světadíl nebo stát', kamery: [] }, 400);
  const filtr = z ? `countries=${z}` : `continents=${k}`;
  const klicPameti = z || k;
  const hlavicky = { 'Cache-Control': 'public, max-age=21600' };
  const ulozeno = svet.get(klicPameti);
  if (ulozeno && Date.now() - ulozeno.cas < PAMET_SVETA) return json(ulozeno.telo, 200, hlavicky);
  const stranka = async (posun) => {
    const odpoved = await fetch(`https://api.windy.com/webcams/api/v3/webcams?${filtr}&sortKey=popularity&sortDirection=desc&limit=50&offset=${posun}&include=location`, {
      headers: { 'x-windy-api-key': klic, 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(10_000),
      cf: { cacheTtl: 43_200, cacheEverything: true },
    });
    if (!odpoved.ok) throw new Error(String(odpoved.status));
    return odpoved.json();
  };
  try {
    const prvni = await stranka(0);
    const celkem = Math.min(1000, Number(prvni?.total) || 0);
    const posuny = [];
    for (let o = 50; o < celkem; o += 50) posuny.push(o);
    const stranky = [prvni];
    for (let i = 0; i < posuny.length; i += 5) stranky.push(...await Promise.all(posuny.slice(i, i + 5).map((o) => stranka(o).catch(() => null))));
    const videne = new Set();
    const kamery = [];
    for (const st of stranky) {
      for (const w of st?.webcams || []) {
        const b = bodKamery(w);
        if (b && !videne.has(b[0])) {
          videne.add(b[0]);
          kamery.push(b);
        }
      }
    }
    const telo = { cas: Date.now(), ...(z ? { z: z.toLowerCase() } : { k }), kamery };
    if (kamery.length) svet.set(klicPameti, { cas: Date.now(), telo });
    return json(telo, 200, hlavicky);
  } catch {
    return json({ chyba: 'windy neodpovídá', kamery: [] }, 502);
  }
}

// Kamera pro přehled světadílu: [id, lat, lon] – jen fungující, souřadnice na 3 desetinná místa (asi 100 m).
export function bodKamery(w) {
  const m = w?.location || {};
  const lat = Number(m.latitude);
  const lon = Number(m.longitude);
  const id = String(w?.webcamId ?? w?.id ?? '').replace(/\D/g, '');
  if (!id || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || (w.status && w.status !== 'active')) return null;
  return [id, Math.round(lat * 1e3) / 1e3, Math.round(lon * 1e3) / 1e3];
}

// Jedna kamera zkráceně: [id, název, lat, lon, obrázek (https), město, kód země (cz; když chybí, název země), stránka kamery
// na windy.com, čas snímku (ms)].
// Jen kamery, které teď fungují a mají obrázek.
export function kamera(w) {
  const m = w?.location || {};
  const lat = Number(m.latitude);
  const lon = Number(m.longitude);
  const https = (x) => (typeof x === 'string' && /^https:\/\//.test(x) ? x : null);
  const obrazek = https(w?.images?.current?.preview) || https(w?.images?.current?.thumbnail);
  const id = String(w?.webcamId ?? w?.id ?? '').replace(/\D/g, '');
  if (!id || !obrazek || !Number.isFinite(lat) || !Number.isFinite(lon) || (w.status && w.status !== 'active')) return null;
  const text = (x, n) => String(x ?? '').trim().slice(0, n);
  const cas = Date.parse(w.lastUpdatedOn || '');
  return [id, text(w.title, 90), Math.round(lat * 1e4) / 1e4, Math.round(lon * 1e4) / 1e4, obrazek, text(m.city, 50), m.country_code ? text(m.country_code, 2).toLowerCase() : text(m.country, 50),
    https(w.urls?.detail) || `https://www.windy.com/webcams/${id}`, Number.isFinite(cas) ? cas : null];
}
