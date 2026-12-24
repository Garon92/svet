// Síně, chodby a brány bez značky uvnitř chrámových a palácových areálů východní Asie.
// Do areálu nevede ulice pro auta. Podle toho jej jde odlišit od obyčejných domů,
// které u malé svatyně stojí hned za zdí a mají vlastní vchod z ulice.
import { omez } from './prostor.js?v=91dc935f';

const proAuta = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'residential', 'unclassified', 'living_street']);
const bezUcelu = new Set([undefined, null, '', 'yes', 'gate', 'gatehouse', 'city_gate', 'pavilion', 'hall', 'corridor', 'historic', 'roof']);
export const brany = new Set(['gate', 'gatehouse', 'city_gate']);
const CTVEREC = 24, DOHLED = 32, DALEKO = 62;

const usecka = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = omez(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
const strana = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const protne = (a, b, c, d) => strana(a, b, c) * strana(a, b, d) < 0 && strana(c, d, a) * strana(c, d, b) < 0;
const obsah = p => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return Math.abs(s) / 2; };

// Mezera mezi dvěma půdorysy a dva body, mezi nimiž je nejužší
function mezera(p, q) {
  let nej = Infinity, od = null, kam = null;
  for (const [a, b] of [[p, q], [q, p]]) for (const v of a) for (let i = 0, j = b.length - 1; i < b.length; j = i++) {
    const m = usecka(v[0], v[1], b[j], b[i]);
    if (m < nej) { nej = m; od = v; kam = [(b[i][0] + b[j][0]) / 2, (b[i][1] + b[j][1]) / 2]; }
  }
  return { m: nej, od, kam };
}
const daleko = (a, b, m) => a.x0 > b.x1 + m || a.x1 < b.x0 - m || a.z0 > b.z1 + m || a.z1 < b.z0 - m;

// Ulice pro auta roztříděné do čtverců: vzdálenost domu od nejbližší a otázka, zda úsečka nějakou kříží
export function mapaUlic(cesty, okraj) {
  const ulice = new Map(), vozovky = cesty.filter(c => proAuta.has(c.trida) && !c.tunel);
  // Okruh, na který se odjinud nedá dojet, je cesta uvnitř areálu. Auta na ni nesmějí.
  const uzavrena = c => c.p.length > 3 && Math.hypot(c.p[0][0] - c.p.at(-1)[0], c.p[0][1] - c.p.at(-1)[1]) < 2 &&
    !vozovky.some(d => d !== c && c.p.some((a, i) => i && d.p.some((b, j) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 3 || j && protne(c.p[i - 1], a, d.p[j - 1], b))));
  for (const c of vozovky) {
    if (uzavrena(c)) continue;
    for (let i = 1; i < c.p.length; i++) {
      const a = c.p[i - 1], b = c.p[i], u0 = Math.min(a[0], b[0]), u1 = Math.max(a[0], b[0]), v0 = Math.min(a[1], b[1]), v1 = Math.max(a[1], b[1]);
      if (okraj && daleko({ x0: u0, x1: u1, z0: v0, z1: v1 }, okraj, DOHLED)) continue;
      for (let i = Math.floor(u0 / CTVEREC); i <= Math.floor(u1 / CTVEREC); i++) for (let j = Math.floor(v0 / CTVEREC); j <= Math.floor(v1 / CTVEREC); j++) { const k = i * 65536 + j; if (!ulice.has(k)) ulice.set(k, []); ulice.get(k).push([a, b, c.w / 2]); }
    }
  }
  const kolem = (u0, v0, u1, v1, f) => { for (let i = Math.floor(u0 / CTVEREC); i <= Math.floor(u1 / CTVEREC); i++) for (let j = Math.floor(v0 / CTVEREC); j <= Math.floor(v1 / CTVEREC); j++) for (const s of ulice.get(i * 65536 + j) || []) f(s); };
  return {
    odUlice(d) {
      let m = DOHLED;
      kolem(d.x0 - m, d.z0 - m, d.x1 + m, d.z1 + m, ([a, b, w]) => { if (m > 0) for (const v of d.p) m = Math.min(m, usecka(v[0], v[1], a, b) - w); });
      return m;
    },
    presUlici(a, b) { let ano = false; kolem(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), ([c, d]) => { if (!ano && protne(a, b, c, d)) ano = true; }); return ano; },
  };
}

// `kotvy` jsou stavby, u nichž chrám nebo palác uvádí sama mapa: { d, vzor }. Vrátí mapu
// dům → { vzor, skupina, kotva }. Skupina je jeden areál a má společné barvy.
// `jeVez` pozná štíhlou věž, která může být pagodou a smí stát dál od ostatních síní.
export function clenoveArealu(domy, podle, cesty, kotvy, jeVez = () => false) {
  const clenove = new Map();
  if (!kotvy.length) return clenove;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const { d } of kotvy) { x0 = Math.min(x0, d.x0); x1 = Math.max(x1, d.x1); z0 = Math.min(z0, d.z0); z1 = Math.max(z1, d.z1); }
  const okraj = { x0: x0 - 260, x1: x1 + 260, z0: z0 - 260, z1: z1 + 260 }, { odUlice, presUlici } = mapaUlic(cesty, okraj);

  // Domy podle čtverců, aby se v husté čtvrti neporovnával každý s každým
  const sit = new Map(), kandidati = [], jeKotva = new Set(kotvy.map(k => k.d));
  const naSiti = (sit, d, m, f) => { for (let i = Math.floor((d.x0 - m) / CTVEREC); i <= Math.floor((d.x1 + m) / CTVEREC); i++) for (let j = Math.floor((d.z0 - m) / CTVEREC); j <= Math.floor((d.z1 + m) / CTVEREC); j++) { const k = i * 65536 + j; f(k, sit.get(k)); } };
  const vloz = (sit, d, q) => naSiti(sit, d, 0, (k, s) => { if (s) s.push(q); else sit.set(k, [q]); });
  for (const d of domy) {
    if (jeKotva.has(d) || daleko(d, okraj, 0)) continue;
    const b = podle.get(d.p);
    if (b && !b.rodic && !b.spodek) vloz(sit, d, d);
    if (!b || !bezUcelu.has(b.typ) || b.vira || b.rodic || b.spodek || b.levels > 3 || b.kamen || b.hrad || b.material === 'stone' || d.naTele || d.schody || d.podchod && !d.pruchod && b.typ !== 'roof' || d.zdroj === 'vyska' && d.vyska > 24 && !jeVez(d)) continue;
    const m2 = obsah(d.p) - (d.diry || []).reduce((s, q) => s + obsah(q), 0), dlouhy = Math.max(d.x1 - d.x0, d.z1 - d.z0);
    // Chodba je úzká i tehdy, když obíhá celé nádvoří.
    const chodba = m2 < .4 * dlouhy * dlouhy;
    if (m2 >= 12 && (b.typ !== 'roof' || chodba && dlouhy > 14)) kandidati.push({ d, m2, chodba, strecha: b.typ === 'roof', vez: jeVez(d) });
  }
  const uzly = new Map();
  for (const k of kandidati) vloz(uzly, k.d, k);
  // Dům v souvislé řadě malých domů patří k nákupní ulici, i když do ní auta nesmějí.
  const maly = q => { const m2 = obsah(q.p), l = Math.max(q.x1 - q.x0, q.z1 - q.z0); return m2 > 14 && m2 < 450 && m2 > .3 * l * l; }, sousede = new Map();
  const vedle = d => {
    let v = sousede.get(d);
    if (!v) { v = new Set(); naSiti(sit, d, 5, (_, s) => { for (const q of s || []) if (q !== d && v.size < 2 && !v.has(q) && !daleko(q, d, 5) && maly(q) && mezera(q.p, d.p).m < 5) v.add(q); }); sousede.set(d, v); }
    return v;
  };
  // Krajní dům řady má jediného souseda, zato ten jich má víc.
  const vRade = k => k.rada ??= !k.chodba && k.m2 < 300 && (vedle(k.d).size > 1 || [...vedle(k.d)].some(q => !jeKotva.has(q) && mezera(q.p, k.d.p).m < 1.2 && vedle(q).size > 1));
  const volne = kotvy.map(k => ({ ...k }));
  for (const prvni of volne) {
    if (prvni.je) continue;
    prvni.je = true;
    const skupina = podle.get(prvni.d.p)?.id ?? volne.indexOf(prvni), fronta = [{ ...prvni, od: prvni.d, pevny: true }];
    clenove.set(prvni.d, { vzor: prvni.vzor, skupina, kotva: true });
    for (let i = 0; i < fronta.length && clenove.size < 1600; i++) {
      const m = fronta[i], palac = !!m.vzor.palac;
      for (const k of volne) {
        if (k.je || daleko(k.d, m.d, 48)) continue;
        const g = mezera(k.d.p, m.d.p);
        if (g.m > 48 || g.m > .5 && presUlici(g.od, g.kam)) continue;
        k.je = true;
        clenove.set(k.d, { vzor: k.vzor, skupina, kotva: true });
        fronta.push({ d: k.d, vzor: k.vzor, od: k.d, pevny: true });
      }
      const blizko = new Set();
      naSiti(uzly, m.d, DALEKO, (_, s) => { for (const k of s || []) if (!k.je && !(k.ulice < 9)) blizko.add(k); });
      for (const k of blizko) {
        if (daleko(k.d, m.d, DALEKO) || !palac && daleko(k.d, m.od, 90)) continue;
        k.ulice ??= odUlice(k.d);
        // Ve Vietnamu stojí svatyně přímo mezi domy, tam patří k areálu jen přilehlé chodby.
        const dosah = k.ulice < 9 ? -1 : k.strecha ? 4 : k.vez ? k.ulice > 16 ? DALEKO : 34 : palac && k.ulice > 16 ? 48 : m.vzor.stavitel === 'vietnam' ? k.chodba ? 1.5 : -1 : k.ulice > 30 ? k.m2 > 300 ? DALEKO : k.m2 > 90 ? 48 : 30 : k.ulice > 16 && k.m2 > 90 ? 34 : 3;
        if (dosah < 0 || daleko(k.d, m.d, dosah)) continue;
        const g = mezera(k.d.p, m.d.p);
        if (g.m > dosah || g.m > .5 && presUlici(g.od, g.kam) || !palac && !(m.pevny && g.m < .6 && k.ulice > 30) && vRade(k)) continue;
        k.je = true;
        clenove.set(k.d, { vzor: m.vzor, skupina, kotva: false });
        fronta.push({ d: k.d, vzor: m.vzor, od: m.od, pevny: k.chodba });
      }
    }
  }
  // Pagoda stává stranou v zahradě, proto se hledá o kus dál než ostatní stavby.
  for (const k of kandidati) {
    if (k.je || !k.vez || (k.ulice ??= odUlice(k.d)) < 9) continue;
    let nej = 110, u = null;
    for (const [d, c] of clenove) { if (daleko(d, k.d, nej)) continue; const g = mezera(k.d.p, d.p); if (g.m < nej && !presUlici(g.od, g.kam)) { nej = g.m; u = c; } }
    if (u) { k.je = true; clenove.set(k.d, { vzor: u.vzor, skupina: u.skupina, kotva: false }); }
  }
  // Kdo je v areálu nejrozlehlejší, určí sloh neoznačených staveb: v buddhistickém chrámu
  // s malou šintoistickou svatyní uvnitř nebudou chodby červené.
  const vahy = new Map();
  for (const [d, c] of clenove) if (c.kotva) { const k = c.vzor.stavitel, v = vahy.get(c.skupina) || {}; v[k] ??= { m2: 0, vzor: c.vzor }; v[k].m2 += obsah(d.p); vahy.set(c.skupina, v); }
  for (const c of clenove.values()) if (!c.kotva) c.vzor = Object.values(vahy.get(c.skupina)).reduce((a, b) => b.m2 > a.m2 ? b : a).vzor;
  return clenove;
}
