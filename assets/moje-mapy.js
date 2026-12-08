// Moje mapy (dávka 560): uložené sady vrstev – co je na glóbu zapnuté, podklad a barevná mapa – na jedno klepnutí.
// Pamatují se jen v tomhle prohlížeči (každé dítě má svoje, viz KLICE_DITETE v rodice-zaklad.js). Do mobilu nebo
// jiného počítače je přenese odkaz nebo QR kód (?mapa=…) – data jsou přímo v odkazu, žádný server ani přihlášení.
import { rozbal, zabal } from './denik.js?v=b7ca7403';

export const KLIC_MAP = 'globus-moje-mapy';
export const NEJVIC_MAP = 12;

const ID = /^[\w-]{1,40}$/;
const noveId = () => Math.random().toString(36).slice(2, 9);
const platna = (m) => !!m && typeof m === 'object' && Array.isArray(m.vrstvy) && m.vrstvy.every((id) => typeof id === 'string' && ID.test(id));

// Jen bezpečné hodnoty – z úložiště i z cizího odkazu (název je vždycky jen text, nikdy HTML).
function vycisti(m) {
  return {
    id: typeof m.id === 'string' && /^[a-z0-9]{4,12}$/.test(m.id) ? m.id : noveId(),
    nazev: String(m.nazev ?? '').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Moje mapa',
    vrstvy: [...new Set(m.vrstvy)].slice(0, 300),
    podklad: typeof m.podklad === 'string' && ID.test(m.podklad) ? m.podklad : null,
    tema: typeof m.tema === 'string' && ID.test(m.tema) ? m.tema : null,
  };
}

export function nactiMapy() {
  try {
    const d = JSON.parse(localStorage.getItem(KLIC_MAP) || '[]');
    return Array.isArray(d) ? d.filter(platna).map(vycisti).slice(0, NEJVIC_MAP) : [];
  } catch { return []; }
}
export function ulozMapy(mapy) {
  try {
    if (mapy.length) localStorage.setItem(KLIC_MAP, JSON.stringify(mapy.map(vycisti)));
    else localStorage.removeItem(KLIC_MAP);
    return true;
  } catch { return false; }
}
export const novaMapa = (m) => ({ ...vycisti(m), id: noveId() });

// Stejná mapa = stejné zapnuté vrstvy (z těch, které jde přepínat), stejná barevná mapa a podklad
// (mapa bez podkladu – Čistý glóbus – sedí na jakýkoli).
export function stejnaMapa(a, b, prepinace) {
  const klic = (m) => m.vrstvy.filter((id) => prepinace.has(id)).sort().join('|');
  return klic(a) === klic(b) && (a.tema || null) === (b.tema || null) && (!a.podklad || !b.podklad || a.podklad === b.podklad);
}

// Název z toho, co je proti výchozí mapě navíc: „Fotky z Wikimedia Commons a Rádia světa“, „…a další 2“.
const kratce = (nazev) => String(nazev).replace(/^\p{Extended_Pictographic}️?\s*/u, '').split(/ – | \(/)[0].trim();
export function navicProti(mapa, vychozi) {
  const zap = new Set(vychozi.vrstvy);
  return { navic: mapa.vrstvy.filter((id) => !zap.has(id)), bez: vychozi.vrstvy.filter((id) => !mapa.vrstvy.includes(id)) };
}
export function nazevMapy(mapa, vychozi, popis, temaNazev = null) {
  const { navic, bez } = navicProti(mapa, vychozi);
  const jmena = [...(temaNazev ? [kratce(temaNazev)] : []), ...navic.map((id) => popis(id)?.nazev).filter(Boolean).map(kratce)];
  if (jmena.length) return jmena.length > 2 ? `${jmena.slice(0, 2).join(', ')} a další ${jmena.length - 2}` : jmena.join(' a ');
  const chybi = bez.map((id) => popis(id)?.nazev).filter(Boolean).map((n) => kratce(n).toLowerCase());
  if (chybi.length) return `Bez: ${chybi.slice(0, 2).join(', ')}${chybi.length > 2 ? '…' : ''}`;
  return 'Moje mapa';
}

// Odkaz pro jiné zařízení: ?mapa=… (zkomprimované, stejně jako přenos pasu).
export async function odkazMapy(mapa) {
  const kod = await zabal({ v: 1, n: mapa.nazev, z: mapa.vrstvy, ...(mapa.podklad ? { p: mapa.podklad } : {}), ...(mapa.tema ? { t: mapa.tema } : {}) });
  return `${location.origin}${location.pathname}?mapa=${kod}`;
}
export async function prectiOdkazMapy(kod) {
  try {
    const d = await rozbal(String(kod));
    if (d?.v !== 1 || !Array.isArray(d.z)) return null;
    const m = { nazev: d.n, vrstvy: d.z, podklad: d.p, tema: d.t };
    return platna(m) ? novaMapa(m) : null;
  } catch { return null; }
}
