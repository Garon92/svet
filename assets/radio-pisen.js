// Teď hraje (Rádia světa): jak se jmenuje písnička, která v rádiu právě hraje – s obalem alba a odkazy do Spotify
// a YouTube (otevřou se v novém okně). Název písně posílá rádio samo a glóbus se na něj ptá podle toho, kde stanice vysílá:
//  • velké platformy rádií mají veřejné rozhraní: Triton (StreamTheWorld), Zeno, Radio.co, Radiojar a laut.fm,
//  • ostatní rádia posílají název přímo ve vysílání (ICY metadata „StreamTitle“). Prohlížeč si o něj smí říct jen
//    u některých serverů – proto se nejdřív zeptá malé služby glóbu (Cloudflare Worker, tools/sluzba),
//    která se k rádiu připojí, přečte jen název písně a hned se odpojí.
// Písničku ověří katalog iTunes (pak má obal). Když ji nezná (třeba menší česká kapela), ukáže se text z rádia – ale jen
// když vypadá jako „Interpret – Název“, ne jako zprávy, pořad, reklama nebo název rádia. Odkazy do Spotify a YouTube
// pak hledají podle textu. Rádio, které názvy písní neposílá, to po chvíli řekne.
// Nikam se neposílá nic o dítěti: jen adresa vysílání a název písně.
import { SLUZBA } from './sluzba.js?v=85f2a9bf';

const INTERVAL = 20_000; // jak často se ptát na novou písničku
// Šetření dotazů (služba Glóbusu má denní limit): u písničky, které jsme viděli začátek a katalog zná její délku,
// se další dotaz pošle až kousek před jejím koncem; rádio, které dlouho nic neposílá, a skrytá stránka se ptají řidčeji.
const REZERVA = 30_000; // ptát se začne o tolik dřív, než by písnička měla skončit (v rádiu bývá kratší verze)
const CEKANI_MAX = 5 * 60_000; // nejdéle tak dlouho se čeká na konec známé písničky
const POMALU = 60_000; // rádio, které dvě minuty nic neposlalo, a skrytá stránka (zamčený iPad)
const VELMI_POMALU = 3 * 60_000; // rádio, které skoro čtvrt hodiny nic neposlalo – název asi vůbec neposílá
const PRODLEVA = 2500; // první dotaz až po chvíli poslechu – rychlé přepínání ⏭ nic nestahuje
const LIMIT_DOTAZU = 12_000;
const LIMIT_PROUDU = 200_000; // přímé čtení vysílání: nejvýš tolik bajtů, než přijde blok s názvem

// Kde stanice vysílá (podle adresy streamu) → platforma a její číslo stanice.
export function platforma(url) {
  let u;
  try { u = new URL(url); } catch { return null; }
  const host = u.hostname.toLowerCase();
  const cesta = u.pathname;
  const posledni = decodeURIComponent(cesta.split('/').filter(Boolean).pop() || '');
  // Triton Digital: …/livestream-redirect/EVROPA2AAC.aac nebo 12345.live.streamtheworld.com/VIRGIN_RADIO_SC
  if (/(^|\.)streamtheworld\.com$/.test(host) || /\/livestream-redirect\//.test(cesta)) {
    const mount = posledni.replace(/\.(mp3|aac|m3u8?|pls|flv)$/i, '').replace(/_SC$/i, '');
    return /^[A-Z0-9_]{2,60}$/i.test(mount) ? { druh: 'triton', id: mount.toUpperCase() } : null;
  }
  // Zeno: stream.zeno.fm/abc123 nebo stream-156.zeno.fm/abc123?zs=…
  if (/(^|\.)zeno\.fm$/.test(host) && /^[a-z0-9]{6,40}$/i.test(posledni)) return { druh: 'zeno', id: posledni };
  // Radio.co: s4.radio.co/sf3aa4c25a/listen
  const rc = /(^|\.)radio\.co$/.test(host) && cesta.match(/\/(s[0-9a-f]{6,16})(\/|$)/i);
  if (rc) return { druh: 'radioco', id: rc[1] };
  // Radiojar: n05.radiojar.com/fkyxx4q35k0uv
  if (/(^|\.)radiojar\.com$/.test(host) && /^[a-z0-9]{6,40}$/i.test(posledni)) return { druh: 'radiojar', id: posledni };
  // laut.fm: stream.laut.fm/deutscherrap nebo jmeno.stream.laut.fm/jmeno
  const lf = /(^|\.)laut\.fm$/.test(host) && cesta.split('/').filter(Boolean)[0];
  if (lf && /^[a-z0-9_.-]{1,60}$/i.test(lf)) return { druh: 'lautfm', id: lf.toLowerCase() };
  return null;
}

const json = async (url, signal) => {
  const r = await fetch(url, { signal, cache: 'no-store' });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

// Platformy rádií: vrací { umelec, titul }, text „Interpret - Název“, nebo null (teď nic nehraje).
const PLATFORMY = {
  async triton(mount, signal) {
    // Některé AAC proudy mají metadata pod jménem bez „AAC“.
    for (const m of [...new Set([mount, mount.replace(/_?AAC$/, '')])].filter(Boolean)) {
      const r = await fetch(`https://np.tritondigital.com/public/nowplaying?mountName=${encodeURIComponent(m)}&numberToFetch=1&eventType=track`, { signal, cache: 'no-store' });
      if (!r.ok) continue;
      const xml = new DOMParser().parseFromString(await r.text(), 'text/xml');
      const vlastnost = (n) => xml.querySelector(`nowplaying-info property[name="${n}"]`)?.textContent.trim() || '';
      if (vlastnost('cue_title')) return { titul: vlastnost('cue_title'), umelec: vlastnost('track_artist_name') };
    }
    return null;
  },
  async radioco(id, signal) {
    return (await json(`https://public.radio.co/stations/${id}/status`, signal))?.current_track?.title || null;
  },
  async radiojar(id, signal) {
    const j = await json(`https://www.radiojar.com/api/stations/${id}/now_playing/`, signal);
    return j?.title ? { titul: j.title, umelec: j.artist || '' } : null;
  },
  async lautfm(id, signal) {
    const j = await json(`https://api.laut.fm/station/${encodeURIComponent(id)}/current_song`, signal);
    return j?.title ? { titul: j.title, umelec: j.artist?.name || '' } : null;
  },
};

// Přímé čtení vysílání v prohlížeči: server musí dovolit hlavičku Icy-MetaData (jinak fetch selže na CORS).
// Délku bloku zvuku (icy-metaint) server prohlížeči často neukáže – proto se v proudu hledá rovnou „StreamTitle='“.
const VZOR = new TextEncoder().encode("StreamTitle='");
const KONEC = new TextEncoder().encode("';");
export async function ctiVysilani(url, signal) {
  const r = await fetch(url, { headers: { 'Icy-MetaData': '1' }, signal, cache: 'no-store' });
  if (!r.ok || !r.body) throw new Error(`HTTP ${r.status}`);
  const ctecka = r.body.getReader();
  try {
    let buf = new Uint8Array(0);
    let celkem = 0;
    for (;;) {
      const { value, done } = await ctecka.read();
      if (done) return null;
      celkem += value.length;
      const spojeno = new Uint8Array(buf.length + value.length);
      spojeno.set(buf);
      spojeno.set(value, buf.length);
      buf = spojeno;
      const i = najdi(buf, VZOR);
      if (i >= 0) {
        // Název končí „';“ – blok metadat má nejvýš 255 × 16 bajtů. Dekóduje se jen název (za blokem je zase zvuk).
        const j = najdi(buf, KONEC, i + VZOR.length);
        if (j >= 0) return dekoduj(buf.subarray(i + VZOR.length, j)).trim() || null;
        if (buf.length - i > 4080 || celkem > LIMIT_PROUDU) return null;
        continue;
      }
      if (celkem > LIMIT_PROUDU) throw new Error('vysílání bez názvu písně');
      buf = buf.subarray(Math.max(0, buf.length - VZOR.length)); // stačí konec – vzor může začít na hranici
    }
  } finally {
    ctecka.cancel().catch(() => {});
  }
}

function najdi(buf, vzor, od = 0) {
  outer: for (let i = od; i <= buf.length - vzor.length; i += 1) {
    for (let k = 0; k < vzor.length; k += 1) if (buf[i + k] !== vzor[k]) continue outer;
    return i;
  }
  return -1;
}

function dekoduj(b) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { /* starší rádia: latin1 */ }
  return new TextDecoder('windows-1252').decode(b);
}

// Porovnávání názvů: bez diakritiky, velikosti písmen a interpunkce (funguje i pro azbuku, japonštinu…).
export const zaklad = (x) => String(x || '').normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// Jádro názvu: bez závorek („(Radio Edit)“, „[2011 Remaster]“) a hostů („feat. …“).
const bezPrivesku = (x) => String(x || '').replace(/\s*[([{].*?[)\]}]/g, '').replace(/\s+(feat\.?|ft\.?|featuring)\s.*$/i, '').trim();
const jadro = (x) => zaklad(bezPrivesku(x)).replace(/^the /, '');

// Text z rádia → { umelec, titul } (nebo null, když to písnička být nemůže).
export function rozdel(x, nazevStanice = '') {
  if (!x) return null;
  if (typeof x === 'object') return x.titul && x.umelec ? { umelec: String(x.umelec).trim(), titul: String(x.titul).trim() } : null;
  const t = String(x).replace(/^\s*(now playing|nowplaying|now|np|on air|teď hraje|právě hraje|práve hrá)\s*[:\-–]\s*/i, '').replace(/\s+/g, ' ').trim();
  if (t.length < 3 || t.length > 180) return null;
  if (/https?:|www\.|\.(com|net|org|cz|sk|de|fm|ru|br)\b/i.test(t)) return null; // web rádia, reklama
  if (nazevStanice && zaklad(t) === zaklad(nazevStanice)) return null;
  // Některá rádia posílají „Název~Interpret~~rok~kód“ – stačí první dva údaje (pořadí ověří katalog).
  if (/~/.test(t) && !/\s~\s/.test(t)) {
    const [x1, x2] = t.split('~').map((x) => x.trim()).filter(Boolean);
    return x1 && x2 ? { umelec: x2, titul: x1 } : null;
  }
  const m = t.match(/^(.+?)\s+[-–—~|]\s+(.+)$/) || t.match(/^(.+?)\s*[–—]\s*(.+)$/);
  // Bez interpreta se písnička ověřit nedá (a bývá to název pořadu nebo „Live“) – na nic se neptá.
  return m && m[2].trim() ? { umelec: m[1].trim(), titul: m[2].trim() } : null;
}

// Je výsledek z iTunes opravdu tahle písnička? Název i interpret musí v textu z rádia být (v jakémkoli pořadí –
// některá rádia posílají „Název - Interpret“).
export function sedi(vysledek, p) {
  const text = ` ${zaklad(`${p.umelec} ${p.titul}`)} `.replace(/ the /g, ' ');
  const titul = jadro(vysledek?.trackName);
  const umelec = jadro(String(vysledek?.artistName || '').split(/,|&| and | x | feat\.?| ft\.?/i)[0]);
  return titul.length >= 2 && umelec.length >= 2 && text.includes(` ${titul} `) && text.includes(` ${umelec} `);
}

async function najdiVKatalogu(p, signal) {
  const dotaz = `${bezPrivesku(p.umelec)} ${bezPrivesku(p.titul)}`.replace(/\s+/g, ' ').trim().slice(0, 120);
  if (dotaz.length < 3) return null;
  // Český obchod zná i české písničky; když nic, zkusí se americký (tam je skoro všechno ostatní).
  for (const zeme of ['cz', 'us']) {
    const j = await json(`https://itunes.apple.com/search?term=${encodeURIComponent(dotaz)}&media=music&entity=song&limit=10&country=${zeme}`, signal);
    const shoda = (j?.results || []).find((x) => (!x.kind || x.kind === 'song') && sedi(x, p));
    if (shoda) return shoda;
  }
  return null;
}

// Text z rádia, který katalog nezná: ukáže se jen, když vypadá jako písnička. Pořady, zprávy, reklama a jméno rádia ne
// (stačí slovo jako „zprávy“, „ranní“, „radio“ nebo slovo z názvu stanice). Přívěsky v závorkách („(Radio Edit)“) se nepočítají.
const PORAD = /\b(zprávy|zpravy|počasí|pocasi|doprava|reklama|repríza|repriza|pořad|porad|vysílání|vysilani|rozhovor|moderuj\w*|studio|live|show|jingle|news|weather|traffic|advert\w*|commercial|podcast|program\w*|rádio|radio|fm|ranní|ranni|odpolední|odpoledni|večerní|vecerni|noční|nocni|hitparáda|hitparada|magazín|magazin|sport\w*|mix|playlist|nonstop|non stop|unknown|neznám\w*|neznam\w*|untitled|instrumental)\b/i;
export function vypadaJakoPisen(p, nazevStanice = '') {
  if (!p) return false;
  const u = bezPrivesku(p.umelec);
  const t = bezPrivesku(p.titul);
  if (u.length < 2 || t.length < 2 || u.length > 60 || t.length > 80 || zaklad(u) === zaklad(t)) return false;
  if (!/\p{L}\p{L}/u.test(u) || !/\p{L}\p{L}/u.test(t) || PORAD.test(`${u} ${t}`)) return false;
  const text = ` ${zaklad(`${u} ${t}`)} `;
  return !zaklad(nazevStanice).split(' ').filter((w) => w.length >= 4).some((w) => text.includes(` ${w} `));
}
export function pisenZTextu(p) {
  const hledat = `${bezPrivesku(p.umelec)} ${bezPrivesku(p.titul)}`.replace(/\s+/g, ' ').trim();
  return {
    titul: p.titul, umelec: p.umelec, obal: null, hledat, overeno: false,
    spotify: `https://open.spotify.com/search/${encodeURIComponent(hledat)}`,
    youtube: `https://www.youtube.com/results?search_query=${encodeURIComponent(hledat)}`,
  };
}

// Písnička pro přehrávač: název, interpret, obal (u alb označených „explicit“ bez obalu) a text pro hledání.
export function pisenZKatalogu(x) {
  const explicitni = x.trackExplicitness === 'explicit' || x.collectionExplicitness === 'explicit';
  const obal = !explicitni && /^https:\/\//.test(x.artworkUrl100 || '') ? x.artworkUrl100.replace(/\/100x100bb\./, '/200x200bb.') : null;
  const hledat = `${x.artistName} ${bezPrivesku(x.trackName)}`;
  return {
    titul: x.trackName, umelec: x.artistName, obal, hledat,
    spotify: `https://open.spotify.com/search/${encodeURIComponent(hledat)}`,
    youtube: `https://www.youtube.com/results?search_query=${encodeURIComponent(hledat)}`,
  };
}

export class TedHraje {
  /** @param {(pisen: object | null) => void} naZmenu – nová písnička (nebo null: teď nic, co by se dalo najít) */
  constructor(naZmenu) {
    this.naZmenu = naZmenu;
    this.sluzba = SLUZBA;
    this.prodleva = PRODLEVA;
    this.stanice = null; // { id, url, nazev }
    this.pisen = null;
    this.klic = null; // poslední text z rádia (zaklad)
    this.katalog = new Map(); // text → nalezená písnička (nebo null) – na stejnou se iTunes neptá dvakrát
    this.bezPrima = new Set(); // servery, které přímé čtení nedovolí
    this.bezZeno = new Set(); // stanice Zeno, kde nefunguje jejich rozhraní (pak jako ostatní rádia)
    this.poradi = 0;
    this.konec = 0; // kdy asi skončí písnička, které jsme viděli začátek (0 = nevíme)
    this.prazdnych = 0; // kolikrát po sobě rádio nic neposlalo
    this.minule = 0; // kdy se poslal minulý dotaz
    this.chyb = 0; // kolikrát po sobě se nepodařilo zeptat
    this.bezNazvu = false; // rádio už potřetí po sobě neposlalo nic, co by byla písnička
    this.bezNazvuOd = 0;
  }

  sleduj(s) {
    if (this.stanice && this.stanice.id === s.id && this.stanice.url === s.url) return;
    this.zastav();
    this.stanice = s;
    this.casovac = setTimeout(() => this.zjisti(s), this.prodleva);
  }

  zastav() {
    clearTimeout(this.casovac);
    this.zeno?.close();
    this.zeno = null;
    this.ovladac?.abort();
    this.ovladac = null;
    this.stanice = null;
    this.klic = null;
    this.konec = 0;
    this.prazdnych = 0;
    this.minule = 0;
    this.chyb = 0;
    this.bezNazvu = false;
    if (this.pisen) {
      this.pisen = null;
      this.naZmenu(null);
    }
  }

  async zjisti(s) {
    if (this.stanice !== s) return;
    const z = platforma(s.url);
    if (z?.druh === 'zeno' && !this.bezZeno.has(z.id) && typeof EventSource !== 'undefined') return this.poslouchejZeno(z.id, s);
    const cas = Date.now();
    let x = null;
    let odpoved = true;
    try {
      x = await this.zeptejSe(z, s);
      this.chyb = 0;
    } catch {
      // Rádio ani služba teď neodpovídají – zkusí se to příště; písnička se schová až po třech nezdarech po sobě.
      odpoved = (this.chyb += 1) >= 3;
    }
    if (this.stanice !== s) return;
    if (odpoved) {
      await this.zpracuj(x, s, this.minule);
      this.minule = cas;
    }
    if (this.stanice === s) this.casovac = setTimeout(() => this.zjisti(s), this.dalsiDotaz());
  }

  // Za jak dlouho se zeptat znovu (ms).
  dalsiDotaz() {
    const zbyva = this.konec - REZERVA - Date.now();
    let za = zbyva > INTERVAL ? Math.min(CEKANI_MAX, zbyva) : INTERVAL;
    if (this.prazdnych >= 18) za = VELMI_POMALU;
    else if (this.prazdnych >= 6) za = POMALU;
    if (typeof document !== 'undefined' && document.hidden) za = Math.max(za, POMALU);
    return za;
  }

  async zeptejSe(z, s) {
    const ovladac = new AbortController();
    this.ovladac = ovladac;
    const limit = setTimeout(() => ovladac.abort(), LIMIT_DOTAZU);
    try {
      if (z && PLATFORMY[z.druh]) return await PLATFORMY[z.druh](z.id, ovladac.signal);
      if (this.sluzba) {
        try {
          const j = await json(`${this.sluzba}pisen?u=${encodeURIComponent(s.url)}`, ovladac.signal);
          return j?.t || null;
        } catch (e) {
          if (ovladac.signal.aborted) throw e; // služba neodpověděla včas – zkusí se to příště
        }
      }
      if (this.bezPrima.has(s.url)) return null;
      try {
        return await ctiVysilani(s.url, ovladac.signal);
      } catch (e) {
        if (!ovladac.signal.aborted) this.bezPrima.add(s.url); // server přímé čtení nedovolí
        throw e;
      }
    } finally {
      clearTimeout(limit);
    }
  }

  // Zeno posílá novou písničku samo (server-sent events), ptát se dokola není potřeba.
  poslouchejZeno(id, s) {
    let chyb = 0;
    const es = new EventSource(`https://api.zeno.fm/mounts/metadata/subscribe/${encodeURIComponent(id)}`);
    this.zeno = es;
    es.onmessage = (e) => {
      chyb = 0;
      let t = null;
      try { t = JSON.parse(e.data)?.streamTitle || null; } catch { /* poškozená zpráva */ }
      if (this.stanice === s) this.zpracuj(t, s);
    };
    es.onerror = () => {
      if ((chyb += 1) < 3) return; // EventSource se zkouší připojit znovu sám
      es.close();
      this.bezZeno.add(id);
      if (this.stanice === s && this.zeno === es) this.zjisti(s);
    };
  }

  async zpracuj(x, s, predchozi = 0) {
    const p = rozdel(x, s.nazev);
    const klic = p ? zaklad(`${p.umelec} ${p.titul}`) : '';
    this.prazdnych = klic ? 0 : this.prazdnych + 1;
    // Potřetí po sobě nic (asi minuta poslechu): přehrávač na chvíli napíše, že tohle rádio název písně neposílá.
    const bez = !klic && this.prazdnych >= 3;
    if (bez !== this.bezNazvu) {
      this.bezNazvu = bez;
      this.bezNazvuOd = bez ? Date.now() : 0;
      if (!this.pisen) this.naZmenu(null);
    }
    if (klic === this.klic) return; // pořád stejná písnička
    // Jedna písnička vystřídala jinou: začala až po minulém dotazu – podle délky z katalogu se pozná, kdy asi skončí.
    const zacala = this.klic && klic && predchozi ? predchozi : 0;
    this.klic = klic;
    this.konec = 0;
    const poradi = ++this.poradi; // starší dotaz, který doběhne později, už nic nepřepíše
    let nalez = null;
    if (p) {
      if (this.katalog.has(klic)) nalez = this.katalog.get(klic);
      else {
        try {
          nalez = await najdiVKatalogu(p);
          this.katalog.set(klic, nalez);
          if (this.katalog.size > 200) this.katalog.delete(this.katalog.keys().next().value);
        } catch {
          if (poradi === this.poradi) this.klic = null; // katalog neodpověděl – příště znovu
          return;
        }
      }
    }
    if (this.stanice !== s || poradi !== this.poradi) return;
    const delka = Number(nalez?.trackTimeMillis) || 0;
    if (zacala && delka >= 60_000 && delka <= 10 * 60_000) this.konec = zacala + delka;
    const pisen = nalez ? pisenZKatalogu(nalez) : vypadaJakoPisen(p, s.nazev) ? pisenZTextu(p) : null;
    if ((pisen?.hledat || null) === (this.pisen?.hledat || null)) return;
    this.pisen = pisen;
    this.naZmenu(pisen);
  }
}
