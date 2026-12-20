// Nastavení rodičů, která musí platit hned od startu: profil dítěte, rodičovský zámek (bez internetových věcí),
// skrytá témata, režim pro školní projektor, hlídání přestávky a záznam, co dítě dělalo (týdenní přehled).
// Všechno je jen v tomhle zařízení – nikam se neposílá.
const cti = (k, vychozi = null) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? vychozi; } catch { return vychozi; } };
const zapis = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* soukromé okno */ } };

// ------------------------------------------------------------------ profily dětí
// Klíče, které patří dítěti (pas, deník, kvízy, série, hry, lekce…). Ostatní (zvuky, písmo, mapa) jsou společné.
export const KLICE_DITETE = ['globus-pas', 'globus-pas-zaloha', 'globus-objevuj-posledni', 'globus-objevuj-oblibene', 'globus-objevuj-vyzkousene', 'globus-moje-mapy', 'globus-denik', 'globus-kviz', 'globus-kviz-rekordy', 'globus-kviz-chyby', 'globus-rychle-vysledky', 'globus-kviz-nedavne', 'globus-radia-oblibena', 'globus-znalosti', 'globus-vyprava-rozehrana', 'globus-den',
  'globus-hry', 'globus-lekce', 'globus-souboj', 'globus-souboj-hra', 'globus-souboj-pokrok', 'globus-souboj-chyby', 'globus-souboj-tipy', 'globus-souboj-navod', 'globus-vek',
  'globus-predskolak', 'globus-velka-pismena', 'globus-cti-nahlas', 'globus-kresby', 'globus-raketa', 'globus-radiohra', 'globus-hledano', 'globus-aktivita',
  'globus-pozorovani', 'globus-karticky', 'globus-karticky-hory', 'globus-karticky-meny', 'globus-cile', 'globus-odmena', 'globus-pexeso', 'globus-avatar', 'globus-poklad', 'globus-karticky-vlajky', 'globus-karticky-zvirata', 'globus-karticky-vznik', 'globus-karticky-spz', 'globus-karticky-mista', 'globus-lekce-chyby', 'globus-oblibene', 'globus-plan', 'globus-vzkaz', 'globus-cile-splneno', 'globus-zvirata-videl', 'globus-narozeniny', 'globus-rychle-kvizy', 'globus-lekce-kdy', 'globus-nahlasene', 'globus-pocasi-denik', 'globus-cesta-snu', 'globus-advent', 'globus-kviz-tydne',
  // Každé dítě má vlastní nastavení přístupnosti a čtení (C100) a vlastní rozehraný kvíz (D096).
  'globus-pristupnost', 'globus-pismo-velikost', 'globus-titulky', 'globus-cti-kratce', 'globus-hlas-rychlost', 'globus-kviz-pauza', 'globus-kviz-poslech'];
const KLIC_PROFILY = 'globus-profily';
export const IKONY_PROFILU = ['🦊', '🐻', '🐼', '🦁', '🐸', '🐵', '🦄', '🐙', '🐧', '🐢', '🚀', '⚽'];

export function profily() {
  const d = cti(KLIC_PROFILY, null);
  if (d?.seznam?.length) return d;
  return { aktivni: 'p1', seznam: [{ id: 'p1', jmeno: 'Dítě 1', ikona: '🦊' }] };
}
export const aktivniProfil = () => { const d = profily(); return d.seznam.find((p) => p.id === d.aktivni) || d.seznam[0]; };
// Jméno na tištěný list (J053): jméno z profilu dítěte – výchozí „Dítě 1“ se nevypisuje (řádek zůstane k dopsání).
export const jmenoNaList = () => { const j = aktivniProfil()?.jmeno || ''; return /^Dítě \d+$/.test(j) ? '' : j; };
export const datumNaList = () => new Date().toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric' });
export function ulozProfily(d) { zapis(KLIC_PROFILY, d); }

/** Přepne na jiné dítě: uloží data současného profilu a načte data druhého (pak se stránka znovu načte). */
export function prepniProfil(id) {
  const d = profily();
  if (id === d.aktivni || !d.seznam.some((p) => p.id === id)) return false;
  const balik = {};
  for (const k of KLICE_DITETE) {
    try {
      const v = localStorage.getItem(k);
      if (v != null) balik[k] = v;
      localStorage.removeItem(k);
    } catch { /* soukromé okno */ }
  }
  zapis(`globus-profil:${d.aktivni}`, balik);
  const novy = cti(`globus-profil:${id}`, {});
  for (const [k, v] of Object.entries(novy)) {
    if (KLICE_DITETE.includes(k)) try { localStorage.setItem(k, v); } catch { /* plné úložiště */ }
  }
  try { localStorage.removeItem(`globus-profil:${id}`); } catch { /* soukromé okno */ }
  d.aktivni = id;
  ulozProfily(d);
  return true;
}
export function smazProfil(id) {
  const d = profily();
  if (id === d.aktivni || d.seznam.length < 2) return false;
  d.seznam = d.seznam.filter((p) => p.id !== id);
  try { localStorage.removeItem(`globus-profil:${id}`); } catch { /* soukromé okno */ }
  ulozProfily(d);
  return true;
}

// ------------------------------------------------------------------ rodičovský zámek
// { pin: SHA-256 hash, bezInternetu: true/false, nastaveni: true/false }
const KLIC_ZAMEK = 'globus-zamek';
export const zamek = () => cti(KLIC_ZAMEK, {});
export const ulozZamek = (z) => zapis(KLIC_ZAMEK, z);
export const bezInternetu = () => !!zamek().bezInternetu;
export const bezOdkazu = () => !!zamek().bezOdkazu;
export const zamcenaNastaveni = () => !!(zamek().pin && zamek().nastaveni);
export async function hashPinu(pin) {
  const data = new TextEncoder().encode(`atlas-svet-globus:${pin}`);
  const h = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(h), (b) => b.toString(16).padStart(2, '0')).join('');
}
export async function overPin(pin) {
  const z = zamek();
  return !z.pin || z.pin === await hashPinu(pin);
}

// ------------------------------------------------------------------ skrytá témata
export const TEMATA_SKRYTI = {
  katastrofy: { nazev: 'Zemětřesení, sopky a katastrofy', akce: ['zemetreseni', 'udalosti', 'vypravaSopky'], vrstvy: ['zemetreseni', 'udalosti'] },
  strasidelne: { nazev: 'Strašidelné pověsti (Drákula, Bílá paní, Golem)', akce: [], vrstvy: [] },
  ohrozena: { nazev: 'Ohrožená zvířata (smutné příběhy)', akce: ['ohrozena'], vrstvy: ['ohrozena'] },
  valky: { nazev: 'Války a dobývání (mapy minulosti, Souboj o mapu)', akce: ['dejiny', 'souboj', 'dvaIpady'], vrstvy: ['dejiny'] },
  hry: {
    nazev: 'Hry a souboje (jen učení: zůstanou lekce, výpravy a kvízy)',
    akce: ['souboj', 'hry', 'pexeso', 'kvarteto', 'skladacka', 'rychlePrsty', 'vysNiz', 'kdoJsem', 'kdoNepatri', 'naSever', 'sibenice', 'slovniFotbal', 'osmismerka', 'balonky', 'odhadniObyvatele', 'seradStaty', 'odhadniVzdalenost', 'hledacka', 'radiohra',
      'cestovatel', 'zivaPlaneta', 'raketa', 'duel', 'dvaIpady', 'turnaj', 'poklad', 'mjz', 'bingo', 'cestaSousedy'],
    vrstvy: [],
  },
  internet: { nazev: 'Věci z internetu (rádia, fotky, Wikipedie)', akce: ['radia', 'radiohra', 'dvaIpady', 'vesmirnyKalendar', 'fotkaDne', 'pocasiDoma'], vrstvy: ['radia', 'commons', 'inat', 'wiki'] },
  // Jednotlivě (J006): jen rádia, jen fotky, nebo jen Wikipedie (články a obrázky v kartách). „Věci z internetu“ skryje všechno.
  radia: { nazev: 'Jen internetová rádia', akce: ['radia', 'radiohra'], vrstvy: ['radia'] },
  fotky: { nazev: 'Jen fotky z internetu (Fotky v okolí, fotka dne)', akce: ['fotkaDne'], vrstvy: ['commons', 'inat'] },
  wikipedie: { nazev: 'Jen Wikipedie (články a obrázky v kartách)', akce: [], vrstvy: ['wiki'] },
};
const KLIC_SKRYT = 'globus-skryt';
export const skrytaTemata = () => cti(KLIC_SKRYT, {});
export const ulozSkryta = (d) => zapis(KLIC_SKRYT, d);
// Rádia, fotky a Wikipedie jsou části „Věcí z internetu“ – skryté jsou i tehdy, když je skrytý celý internet nebo je zámek bez internetu.
const CASTI_INTERNETU = ['radia', 'fotky', 'wikipedie'];
export const skryto = (tema) => !!skrytaTemata()[tema] || ((tema === 'internet' || CASTI_INTERNETU.includes(tema)) && bezInternetu())
  || (CASTI_INTERNETU.includes(tema) && !!skrytaTemata().internet);
/** Je akce (klíč z Objevuj) nebo vrstva skrytá? */
export function skrytaAkce(klic) {
  return Object.entries(TEMATA_SKRYTI).some(([t, d]) => skryto(t) && d.akce.includes(klic));
}
export function skrytaVrstva(id) {
  return Object.entries(TEMATA_SKRYTI).some(([t, d]) => skryto(t) && d.vrstvy.includes(id));
}
// Strašidelné body pověstí (vynechají se, když jsou strašidelné pověsti skryté).
export const STRASIDELNE = ['Drákula', 'Bílá paní', 'Golem', 'Krysař z Hamelnu'];

// ------------------------------------------------------------------ školní projektor
export const projektor = () => {
  try { return new URLSearchParams(location.search).has('projektor') || localStorage.getItem('globus-projektor') === '1'; } catch { return false; }
};

// ------------------------------------------------------------------ týdenní přehled (co dítě dělalo)
const KLIC_AKTIVITA = 'globus-aktivita';
export const dnesKlic = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function zapisAktivitu(co, n = 1) {
  const a = cti(KLIC_AKTIVITA, {});
  const den = (a[dnesKlic()] ||= {});
  den[co] = (den[co] || 0) + n;
  queueMicrotask(() => document.dispatchEvent(new CustomEvent('globus-aktivita', { detail: { co, den: { ...den } } })));
  // Jen posledních 35 dní.
  const klice = Object.keys(a).sort();
  for (const k of klice.slice(0, Math.max(0, klice.length - 35))) delete a[k];
  zapis(KLIC_AKTIVITA, a);
}
export const aktivita = () => cti(KLIC_AKTIVITA, {});
// Nové razítko v pasu: který stát přibyl (pro „Co se naučil/a tento týden“ v přehledu pro rodiče).
export function zapisNovyStat(id) {
  const a = cti(KLIC_AKTIVITA, {});
  const den = (a[dnesKlic()] ||= {});
  den.noveStaty = [...(den.noveStaty || []).filter((x) => x !== id), id].slice(-60);
  zapis(KLIC_AKTIVITA, a);
}
// Co dítě nově objevilo (K221): zvířata, rostliny a přečtené krátké historie států – jména po dnech pro týdenní přehled
// rodičů a počet v aktivitě pro cíle na týden („Objev 5 zvířat“, „Historie 10 států“ – K231, K232). Volá se jen při
// prvním objevu (pas.objev vrací true jen poprvé).
const SEZNAM_OBJEVU = { zvirata: 'noveZvirata', rostliny: 'noveRostliny', historie: 'noveHistorie' };
export function zapisObjevDne(druh, nazev) {
  const k = SEZNAM_OBJEVU[druh];
  if (!k || !nazev) return false;
  const a = cti(KLIC_AKTIVITA, {});
  const den = (a[dnesKlic()] ||= {});
  if ((den[k] || []).includes(nazev)) return false;
  den[k] = [...(den[k] || []), nazev].slice(-40);
  den[druh] = (den[druh] || 0) + 1;
  zapis(KLIC_AKTIVITA, a);
  queueMicrotask(() => document.dispatchEvent(new CustomEvent('globus-aktivita', { detail: { co: druh, den: { ...den } } })));
  return true;
}

// ------------------------------------------------------------------ přestávka
const KLIC_PRESTAVKA = 'globus-prestavka';
export const limitPrestavky = () => Number(cti(KLIC_PRESTAVKA, 0)) || 0; // minut, 0 = vypnuto
export const nastavLimitPrestavky = (m) => zapis(KLIC_PRESTAVKA, Number(m) || 0);
let minut = 0;
let hlidac = null;
/** Počítá minuty, kdy je stránka vidět; po limitu zavolá onPrestavka(). */
export function hlidejPrestavku(onPrestavka) {
  clearInterval(hlidac);
  hlidac = setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    minut += 0.5;
    if (Math.round(minut * 2) % 2 === 0) zapisAktivitu('minuty', 1);
    const limit = limitPrestavky();
    if (limit && minut >= limit) {
      minut = 0;
      onPrestavka();
    }
  }, 30_000);
}
export const vynulujPrestavku = () => { minut = 0; };
