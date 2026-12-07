// Mapa Glóbusu (dávka 561): všechno, co glóbus umí, jako ostrovní svět. Tři pevniny = tři domovy (🚀 Objevuj,
// 🎯 Hraj, 🛂 Moje), ostrovy = skupiny nabídky, města = dlaždice a vrstvy. Přibližuje se prsty, kolečkem nebo
// tlačítky; klepnutí na ostrov ho přiblíží, klepnutí na město ukáže kartičku se Spustit. Druhy nahoře (Kvízy, Hry,
// Vrstvy, K tisku…) rozsvítí, kde co je. Mapa nic nevysvětluje textem – ukazuje, z čeho se glóbus skládá.
// Načítá se až po otevření (ovladani.js); rozložení se počítá při každém otevření z nabídky (objevuj.js),
// takže sedí i se skrytými tématy a režimem pro předškoláky.
import { h } from './dom.js?v=38675de0';
import { tlacitkoHlas } from './hlas.js?v=38675de0';
import { DOMOVY, NA_GLOBU, OBJEVUJ, PRO_PREDSKOLAKY, VZHLED } from './objevuj.js?v=38675de0';

export const DRUHY = [
  { id: 'kviz', ikona: '🎯', nazev: 'Kvízy', barva: '#3bc9db' },
  { id: 'hra', ikona: '🎲', nazev: 'Hry', barva: '#ff922b' },
  { id: 'vrstva', ikona: '🗺️', nazev: 'Vrstvy', barva: '#74c0fc' },
  { id: 'poznani', ikona: '📖', nazev: 'Poznávání', barva: '#8ce99a' },
  { id: 'tisk', ikona: '🖨️', nazev: 'K tisku', barva: '#e599f7' },
  { id: 'nastroj', ikona: '🧭', nazev: 'Nástroje', barva: '#ffe066' },
  { id: 'moje', ikona: '🛂', nazev: 'Moje', barva: '#ffa8a8' },
];
const DRUH = Object.fromEntries(DRUHY.map((d) => [d.id, d]));
const DRUH_SKUPINY = { kvizy: 'kviz', hry: 'hra', spolu: 'hra', tisk: 'tisk', nastroje: 'nastroj', pas: 'moje', denik: 'moje', plan: 'moje', nastaveni: 'moje' };
export function druhPolozky(klic, skupina) {
  if (skupina === 'tisk' || /^tisk|^listyKTisku$|^stahovani$/.test(klic)) return 'tisk';
  if (skupina === 'kvizy' || /^(kviz|rychly_)|Kviz/.test(klic)) return 'kviz';
  return DRUH_SKUPINY[skupina] || 'poznani';
}
// Souš má barvu krajiny (zelená, písek, louka), popisek a pobřeží barvu domova jako tlačítka v doku.
const PEVNINY = {
  objevuj: { zeme: '#2d6f5e', pobrezi: '#8fe3cf', melcina: '#3fb5a3', popisek: '#7fd3ff' },
  hraj: { zeme: '#94672a', pobrezi: '#ffd98a', melcina: '#e0aa48', popisek: '#ffd166' },
  moje: { zeme: '#44782f', pobrezi: '#c3ec97', melcina: '#79bf4f', popisek: '#9be7b0' },
};
const bezIkony = (t) => String(t).replace(/^\p{Extended_Pictographic}(‍\p{Extended_Pictographic}|️)*\s*/u, '');
const MERITKO = 100; // vrstva s popisky má 100 px na jednotku světa – polohy jsou v celých pixelech, ne v jejich zlomcích
// Přiblížení (px na jednotku světa) → co města ukazují: z1 barevné tečky, z2 ikonky, z3 ikonky s názvem.
// Sousední města jsou nejméně ~0,9 jednotky od sebe – kolečko má 0,62 jednotky (nejvýš 44 px), takže se nepřekrývají.
const LOD = [[27, 'z1'], [80, 'z2'], [Infinity, 'z3']];
const velikostMesta = (k) => Math.max(8, Math.min(44, k * 0.62));

// Stezky (dávka 562): pět zastávek napříč mapou – něco na glóbu, poznávání, kvíz, hra, sbírka nebo list k tisku.
// Pro toho, kdo neví, kde začít. Zastávka má ✓, když už ji dítě zkusilo (stejné ✓ jako na mapě); po návratu ze
// spuštěné zastávky ukáže mapa rovnou další. Zastávky, které na mapě nejsou (skrytá témata, režim pro malé), se
// přeskočí; stezka s méně než třemi se nenabízí.
export const STEZKY = [
  { id: 'mali', ikona: '🧸', nazev: 'Pro malé', zastavky: ['pexeso', 'balonky', 'omalovanka', 'kvizZvuky', 'krmeniZvirat'] },
  { id: 'zvirata', ikona: '🐾', nazev: 'Zvířata', zastavky: ['vrstva:zvirata', 'kartickyZvirata', 'kvizZvirata', 'zavodZvirat', 'sbirkaZvirat'] },
  { id: 'svet', ikona: '🌍', nazev: 'Kolem světa', zastavky: ['nahodnyStat', 'hrySveta', 'rychly_najdiVlajku', 'cestovatel', 'pas'] },
  { id: 'cesko', ikona: '🇨🇿', nazev: 'Česko', zastavky: ['vrstva:kraje', 'vrstva:hrady', 'vypravaKraje', 'rychly_krajKde', 'tiskKraju'] },
  { id: 'vesmir', ikona: '🚀', nazev: 'Vesmír', zastavky: ['planety', 'mesic', 'issZivot', 'vesmirKviz', 'raketa'] },
  { id: 'pravek', ikona: '🦕', nazev: 'Dinosauři a dávné časy', zastavky: ['pravek', 'rychly_dinosauri', 'dinoExpedice', 'casovaOsa', 'seradUdalosti'] },
];
// Hladká čára přes body (Catmull–Rom jako kubické Bézierovy křivky).
function hladkaCara(body) {
  const f = (v) => v.toFixed(3);
  let d = `M${f(body[0][0])} ${f(body[0][1])}`;
  for (let i = 0; i < body.length - 1; i += 1) {
    const [p0, p1, p2, p3] = [body[i - 1] || body[i], body[i], body[i + 1], body[i + 2] || body[i + 1]];
    d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

// ------------------------------------------------------------------ data: pevniny → (provincie) → ostrovy → města
function postavSvet(api) {
  const jenMale = !!api.jenMale?.();
  const polozky = (seznam, skupina) => seznam
    .filter((p) => p[3] !== 'mapaGlobusu' && api.maAkci(p[3]) && (!jenMale || PRO_PREDSKOLAKY.has(p[3])))
    .map(([ikona, nazev, popis, klic]) => ({ klic, ikona, nazev: bezIkony(nazev), popis, druh: druhPolozky(klic, skupina) }));
  return DOMOVY.map((d) => {
    const deti = [];
    for (const s of OBJEVUJ.filter((x) => x.domov === d.id)) {
      const nazev = bezIkony(s.nazev);
      if (s.podskupiny) {
        const ostrovy = s.podskupiny.map((p, i) => ({ typ: 'ostrov', id: `${s.id}-${i}`, ikona: s.ikona, nazev: p.nazev, stranka: `skupina:${s.id}`, mesta: polozky(p.polozky, s.id) }))
          .filter((o) => o.mesta.length);
        if (ostrovy.length > 1) deti.push({ typ: 'provincie', id: s.id, ikona: s.ikona, nazev, stranka: `skupina:${s.id}`, deti: ostrovy });
        else if (ostrovy.length) deti.push({ ...ostrovy[0], id: s.id, nazev });
      } else {
        const mesta = polozky(s.polozky, s.id);
        if (mesta.length) deti.push({ typ: 'ostrov', id: s.id, ikona: s.ikona, nazev, stranka: `skupina:${s.id}`, mesta });
      }
    }
    if (d.id === 'objevuj' && !jenMale) {
      const skupiny = [...NA_GLOBU.map((g) => ({ id: g.id, ikona: g.ikona, nazev: g.nazev, vrstvy: g.vrstvy })), { id: 'vzhled', ikona: '⚙️', nazev: 'Vzhled mapy', vrstvy: VZHLED }];
      const ostrovy = skupiny.map((g) => ({
        typ: 'ostrov', id: `vrstvy-${g.id}`, ikona: g.ikona, nazev: g.nazev, stranka: `vrstvy:${g.id}`,
        mesta: g.vrstvy.map((id) => {
          const v = api.vrstva(id);
          return v && { klic: `vrstva:${id}`, vrstva: id, ikona: v.ikona, nazev: bezIkony(v.nazev), popis: '', druh: 'vrstva' };
        }).filter(Boolean),
      })).filter((o) => o.mesta.length);
      if (ostrovy.length) deti.push({ typ: 'provincie', id: 'vrstvy', ikona: '🗺️', nazev: 'Vrstvy mapy', stranka: 'objevuj', deti: ostrovy });
    }
    return { typ: 'pevnina', id: d.id, ikona: d.ikona, nazev: d.nazev, stranka: d.id, barvy: PEVNINY[d.id], deti };
  }).filter((p) => p.deti.length);
}

// ------------------------------------------------------------------ rozložení
// Pseudonáhoda podle id – stejný ostrov má pokaždé stejný tvar.
function nahoda(seme) {
  let x = 2166136261;
  for (const c of String(seme)) x = Math.imul(x ^ c.charCodeAt(0), 16777619);
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) | 0;
    return ((x >>> 0) % 1_000_000) / 1_000_000;
  };
}
const ZLATY_UHEL = Math.PI * (3 - Math.sqrt(5));
const KROK = 0.62; // slunečnicové rozmístění: sousední města ~1,1 jednotky od sebe
// Ostrov: města ve slunečnici, pobřeží = zvlněný ovál kolem nich (natažený a otočený podle id).
function rozlozOstrov(o) {
  const r = nahoda(o.id);
  const n = o.mesta.length;
  const krajni = KROK * Math.sqrt(Math.max(0, n - 0.4));
  const R = Math.max(1.15, krajni + 0.72);
  const a = 1 + 0.16 * r();
  const fi = r() * Math.PI;
  const [cos, sin] = [Math.cos(fi), Math.sin(fi)];
  const tvar = (x, y) => [(x * a) * cos - (y / a) * sin, (x * a) * sin + (y / a) * cos];
  o.mesta.forEach((m, i) => {
    const rr = KROK * Math.sqrt(i + 0.6);
    const t = i * ZLATY_UHEL + fi;
    [m.x, m.y] = tvar(rr * Math.cos(t), rr * Math.sin(t));
  });
  const vlny = [2, 3, 5, 8].map((f, j) => [f, (0.055 - j * 0.011) * (0.55 + r()), r() * 2 * Math.PI]);
  const nejmene = (krajni + 0.5) / R;
  o.obrys = Array.from({ length: 84 }, (_, i) => {
    const t = (i / 84) * 2 * Math.PI;
    const k = Math.max(nejmene, 1 + vlny.reduce((s, [f, amp, ph]) => s + amp * Math.sin(f * t + ph), 0));
    return tvar(R * k * Math.cos(t), R * k * Math.sin(t));
  });
  o.r = Math.max(...o.obrys.map(([x, y]) => Math.hypot(x, y)));
}
// Kruhy (děti) těsně k sobě, co nejblíž středu; sklon [x, y] = jak moc se vyhýbat směru (na výšku obrazovky víc
// nahoru a dolů než do stran).
function zabal(deti, mezera, [sx, sy] = [1, 1]) {
  const polozene = [];
  for (const d of [...deti].sort((a, b) => b.r - a.r)) {
    if (!polozene.length) { d.cx = 0; d.cy = 0; polozene.push(d); continue; }
    let nej = null;
    const zkus = (x, y) => {
      for (const p of polozene) if (Math.hypot(x - p.cx, y - p.cy) < p.r + d.r + mezera - 1e-6) return;
      const v = Math.hypot(x * sx, y * sy);
      if (!nej || v < nej.v) nej = { x, y, v };
    };
    for (const p of polozene) {
      const A = p.r + d.r + mezera;
      for (let i = 0; i < 36; i += 1) zkus(p.cx + A * Math.cos((i / 36) * 2 * Math.PI), p.cy + A * Math.sin((i / 36) * 2 * Math.PI));
      for (const q of polozene) {
        if (q === p) continue;
        const B = q.r + d.r + mezera;
        const dx = q.cx - p.cx;
        const dy = q.cy - p.cy;
        const D = Math.hypot(dx, dy);
        if (!D || D > A + B || D < Math.abs(A - B)) continue;
        const s = (A * A - B * B + D * D) / (2 * D);
        const v = Math.sqrt(Math.max(0, A * A - s * s));
        const [mx, my] = [p.cx + (s * dx) / D, p.cy + (s * dy) / D];
        zkus(mx - (v * dy) / D, my + (v * dx) / D);
        zkus(mx + (v * dy) / D, my - (v * dx) / D);
      }
    }
    d.cx = nej.x;
    d.cy = nej.y;
    polozene.push(d);
  }
  // Střed obalu = střed obdélníku kolem dětí.
  const x0 = Math.min(...deti.map((d) => d.cx - d.r));
  const x1 = Math.max(...deti.map((d) => d.cx + d.r));
  const y0 = Math.min(...deti.map((d) => d.cy - d.r));
  const y1 = Math.max(...deti.map((d) => d.cy + d.r));
  for (const d of deti) { d.cx -= (x0 + x1) / 2; d.cy -= (y0 + y1) / 2; }
  return Math.max(...deti.map((d) => Math.hypot(d.cx, d.cy) + d.r));
}
// Absolutní polohy (od kořene dolů) a obdélník kolem pobřeží každého uzlu.
function umisti(uzel, x, y) {
  uzel.x = x;
  uzel.y = y;
  if (uzel.typ === 'ostrov') {
    for (const m of uzel.mesta) { m.sx = x + m.x; m.sy = y + m.y; }
    uzel.pobrezi = uzel.obrys.map(([a, b]) => [x + a, y + b]);
    uzel.ramec = ramec(uzel.pobrezi);
    return uzel.ramec;
  }
  const r = uzel.deti.map((d) => umisti(d, x + d.cx, y + d.cy));
  uzel.ramec = [Math.min(...r.map((q) => q[0])), Math.min(...r.map((q) => q[1])), Math.max(...r.map((q) => q[2])), Math.max(...r.map((q) => q[3]))];
  return uzel.ramec;
}
const ramec = (body) => [Math.min(...body.map((b) => b[0])), Math.min(...body.map((b) => b[1])), Math.max(...body.map((b) => b[0])), Math.max(...body.map((b) => b[1]))];
// Celý svět tak, aby se na obrazovku (pomer = šířka / výška) vešel co největší: pevnina si vybere tvar (sklon
// rozmístění ostrovů) a tři pevniny se postaví do řady, do sloupce nebo dvě a jedna – vyhraje největší přiblížení.
const SKLONY = [0.6, 0.74, 0.87, 1, 1.15, 1.35, 1.65];
const MEZI_PEVNINAMI = 2.2;
function rozestav(rozmery, poradi, druh) {
  // rozmery[i] = [šířka, výška]; vrátí středy obdélníků a celkový rozměr.
  const g = MEZI_PEVNINAMI;
  const [a, b, c] = poradi.map((i) => rozmery[i]);
  const stredy = [];
  let w;
  let hh;
  if (druh === 'rada' || druh === 'sloupec') {
    const vodorovne = druh === 'rada';
    const delka = poradi.reduce((s, i) => s + rozmery[i][vodorovne ? 0 : 1], 0) + g * (poradi.length - 1);
    let pos = -delka / 2;
    for (const i of poradi) {
      const [rw, rh] = rozmery[i];
      stredy[i] = vodorovne ? [pos + rw / 2, 0] : [0, pos + rh / 2];
      pos += (vodorovne ? rw : rh) + g;
    }
    w = vodorovne ? delka : Math.max(...poradi.map((i) => rozmery[i][0]));
    hh = vodorovne ? Math.max(...poradi.map((i) => rozmery[i][1])) : delka;
  } else if (druh === 'dve-nahore' || druh === 'dve-dole') {
    const horni = a[0] + g + b[0];
    const radaV = Math.max(a[1], b[1]);
    w = Math.max(horni, c[0]);
    hh = radaV + g + c[1];
    const yRady = druh === 'dve-nahore' ? -hh / 2 + radaV / 2 : hh / 2 - radaV / 2;
    const yTreti = druh === 'dve-nahore' ? hh / 2 - c[1] / 2 : -hh / 2 + c[1] / 2;
    stredy[poradi[0]] = [-horni / 2 + a[0] / 2, yRady];
    stredy[poradi[1]] = [horni / 2 - b[0] / 2, yRady];
    stredy[poradi[2]] = [0, yTreti];
  } else {
    const sloupec = a[1] + g + b[1];
    const sloupecS = Math.max(a[0], b[0]);
    hh = Math.max(sloupec, c[1]);
    w = sloupecS + g + c[0];
    const xSl = druh === 'dve-vlevo' ? -w / 2 + sloupecS / 2 : w / 2 - sloupecS / 2;
    const xTreti = druh === 'dve-vlevo' ? w / 2 - c[0] / 2 : -w / 2 + c[0] / 2;
    stredy[poradi[0]] = [xSl, -sloupec / 2 + a[1] / 2];
    stredy[poradi[1]] = [xSl, sloupec / 2 - b[1] / 2];
    stredy[poradi[2]] = [xTreti, 0];
  }
  return { stredy, w, hh };
}
const permutace = (n) => (n <= 1 ? [[0]] : permutace(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])));
function rozlozSvet(pevniny, pomer) {
  const ostrovy = [];
  const projdi = (u) => { if (u.typ === 'ostrov') ostrovy.push(u); else u.deti.forEach(projdi); };
  pevniny.forEach(projdi);
  ostrovy.forEach(rozlozOstrov);
  // Každá pevnina: rozmístění ostrovů pro každý sklon (poloha dětí a obdélník kolem jejich kruhů).
  const varianty = pevniny.map((p) => {
    for (const d of p.deti) if (d.typ === 'provincie') d.r = zabal(d.deti, 0.5) + 0.3;
    return SKLONY.map((sk) => {
      zabal(p.deti, 1.2, [sk, 1 / sk]);
      const x0 = Math.min(...p.deti.map((d) => d.cx - d.r));
      const x1 = Math.max(...p.deti.map((d) => d.cx + d.r));
      const y0 = Math.min(...p.deti.map((d) => d.cy - d.r));
      const y1 = Math.max(...p.deti.map((d) => d.cy + d.r));
      return { poloha: p.deti.map((d) => [d.cx, d.cy]), rozmer: [x1 - x0 + 1, y1 - y0 + 1] };
    });
  });
  const druhy = pevniny.length === 3 ? ['rada', 'sloupec', 'dve-nahore', 'dve-dole', 'dve-vlevo', 'dve-vpravo'] : ['rada', 'sloupec'];
  let nej = null;
  for (let v = 0; v < SKLONY.length; v += 1) {
    const rozmery = varianty.map((x) => x[v].rozmer);
    for (const poradi of permutace(pevniny.length)) {
      for (const druh of druhy) {
        const r = rozestav(rozmery, poradi, druh);
        const k = Math.min(pomer / r.w, 1 / r.hh);
        if (!nej || k > nej.k * 1.0001) nej = { k, v, r };
      }
    }
  }
  pevniny.forEach((p, i) => {
    varianty[i][nej.v].poloha.forEach(([x, y], j) => { p.deti[j].cx = x; p.deti[j].cy = y; });
    [p.cx, p.cy] = nej.r.stredy[i];
  });
  for (const p of pevniny) umisti(p, p.cx, p.cy);
  return { ostrovy, ramec: [Math.min(...pevniny.map((p) => p.ramec[0])), Math.min(...pevniny.map((p) => p.ramec[1])), Math.max(...pevniny.map((p) => p.ramec[2])), Math.max(...pevniny.map((p) => p.ramec[3]))] };
}
// Hladká uzavřená křivka (Catmull-Rom → Bézier) – pobřeží ostrova.
function cesta(body, zvetseni = 1, stred = null) {
  const [sx, sy] = stred || [0, 0];
  const b = body.map(([x, y]) => [sx + (x - sx) * zvetseni, sy + (y - sy) * zvetseni]);
  const n = b.length;
  const f = (v) => v.toFixed(3);
  let d = `M${f(b[0][0])} ${f(b[0][1])}`;
  for (let i = 0; i < n; i += 1) {
    const [p0, p1, p2, p3] = [b[(i - 1 + n) % n], b[i], b[(i + 1) % n], b[(i + 2) % n]];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return `${d}Z`;
}

// ------------------------------------------------------------------ mapa
const SVG = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}) => {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
};
let dialog = null;
let aktivni = null; // běžící mapa (jen jedna)
export const aktivniMapa = () => aktivni;

/**
 * Otevře Mapu Glóbusu.
 * api: maAkci(klic), vrstva(id) → { nazev, ikona } | null, zapnuta(id), prepniVrstvu(id, zap), spust(klic, zpet),
 *   oblibene() → [klic], prepniOblibenou(klic), vyzkousene() → Set, doNabidky(stranka), jenMale(), oznam(text, ms, klik)
 * volby: cil (stránka Listu, odkud se mapa otevřela – „📍 Tady jsi“), pohled (návrat po spuštění: { cx, cy, k, mesto, filtr }),
 *   zavreno(jak) – zavolá se po zavření ('zavrit' = ✕ nebo Esc, 'spusteno' = spuštěná dlaždice)
 */
export function otevriMapuGlobusu(api, volby = {}) {
  aktivni?.zrus();
  if (!dialog) {
    dialog = h('dialog', { id: 'mapa-globusu', class: 'mapa-globusu', 'aria-labelledby': 'mg-nadpis' });
    document.body.append(dialog);
  }
  // Kolik místa mapa bude mít (stejně jako v CSS: na telefonu celá obrazovka, jinak okno) bez horní lišty.
  const celaObrazovka = innerWidth <= 700 || innerHeight <= 520;
  const sirka = celaObrazovka ? innerWidth : Math.min(1180, innerWidth - 32);
  const vyska = (celaObrazovka ? innerHeight : Math.min(820, innerHeight - 32)) - (innerWidth <= 700 ? 100 : 96);
  const pomer = sirka / Math.max(200, vyska);
  const pevniny = postavSvet(api);
  const { ostrovy, ramec: ramecSveta } = rozlozSvet(pevniny, pomer);
  const mesta = ostrovy.flatMap((o) => o.mesta.map((m) => Object.assign(m, { ostrov: o })));
  const rodic = new Map();
  for (const p of pevniny) for (const d of p.deti) {
    rodic.set(d, p);
    if (d.typ === 'provincie') for (const o of d.deti) rodic.set(o, d);
  }
  const cestaUzlu = (u) => { const c = []; for (let x = u; x; x = rodic.get(x)) c.unshift(x); return c; };
  // ✓ = co dítě samo spustilo nebo zaplo (vrstvy zapnuté od začátku se nepočítají – ty jen svítí jako zapnuté).
  const vyzkousene = new Set(api.vyzkousene?.() || []);
  const oblibene = new Set(api.oblibene?.() || []);
  const hotovo = (m) => vyzkousene.has(m.klic);

  // ---------------------------------------------------------------- kostra okna
  const nadpis = h('h2', { id: 'mg-nadpis', tabindex: '-1' }, h('span', { 'aria-hidden': 'true' }, '🗺️ '), 'Mapa Glóbusu');
  const zavritTl = h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Zavřít', title: 'Zavřít', onclick: () => zavri('zavrit') }, '×');
  const pocty = Object.fromEntries(DRUHY.map((d) => [d.id, mesta.filter((m) => m.druh === d.id).length]));
  let filtr = volby.pohled?.filtr || null;
  const filtrTl = (id, ikona, nazev, pocet) => h('button', {
    type: 'button', class: 'mg-druh', 'data-filtr': id || '', 'aria-pressed': String((filtr || '') === (id || '')),
    style: id && DRUH[id] ? `--barva-druhu:${DRUH[id].barva}` : null,
    onclick: () => { ukonciStezku({ tise: true }); nastavFiltr(filtr === id || !id ? null : id, true); },
  }, ikona ? h('span', { 'aria-hidden': 'true' }, ikona) : null, ` ${nazev} `, h('span', { class: 'mg-pocet' }, String(pocet)));
  const pocetHotovych = () => mesta.filter(hotovo).length;
  const druhy = h('div', { class: 'mg-druhy', role: 'toolbar', 'aria-label': 'Co je na mapě' },
    filtrTl(null, null, 'Všechno', mesta.length),
    ...DRUHY.filter((d) => pocty[d.id]).map((d) => filtrTl(d.id, d.ikona, d.nazev, pocty[d.id])),
    oblibene.size ? filtrTl('oblibene', '⭐', 'Oblíbené', mesta.filter((m) => oblibene.has(m.klic)).length) : null,
    pocetHotovych() ? filtrTl('hotovo', '✓', 'Vyzkoušené', pocetHotovych()) : null);
  const svg = s('svg', { class: 'mg-svg', 'aria-hidden': 'true' });
  const svet = s('g');
  svg.append(svet);
  const vrstva = h('div', { class: 'mg-vrstva' });
  const pohled = h('div', { class: 'mg-pohled', tabindex: '0', role: 'group', 'aria-roledescription': 'mapa', 'aria-label': 'Mapa: táhni, přibližuj, šipky a + −' }, svg, vrstva);
  const karta = h('div', { class: 'mg-karta', role: 'region', 'aria-label': 'Vybrané místo', hidden: true });
  const cestaTl = h('button', { type: 'button', class: 'mg-kde', hidden: true, title: 'Otevřít v nabídce' });
  const napoveda = h('p', { class: 'mg-napoveda', 'aria-hidden': 'true' }, '👆 táhni · 🤏 přibliž · klepni na ostrov');
  const ovladaniTl = h('div', { class: 'mg-zoom' },
    h('button', { type: 'button', 'aria-label': 'Přiblížit', title: 'Přiblížit', onclick: () => zoomStred(1.8) }, '+'),
    h('button', { type: 'button', 'aria-label': 'Oddálit', title: 'Oddálit', onclick: () => zoomStred(1 / 1.8) }, '−'),
    h('button', { type: 'button', 'aria-label': 'Celá mapa', title: 'Celá mapa', onclick: () => letNa(ramecSveta) }, '⤢'));
  const hlas = tlacitkoHlas(h, () => 'Mapa Glóbusu', 'Přečíst nadpis');
  // 🧭 Stezky: nabídka stezek; během stezky „🐾 Zvířata ✕“ – klepnutím stezka skončí.
  const stezkyTl = h('button', { type: 'button', class: 'mg-stezky-tl', 'aria-expanded': 'false', onclick: () => (stezka ? ukonciStezku() : prepniNabidkuStezek()) });
  const nabidkaStezek = h('div', { class: 'mg-karta mg-stezky', role: 'region', 'aria-label': 'Stezky', hidden: true });
  dialog.replaceChildren(
    pohled,
    h('div', { class: 'mg-horni' },
      h('div', { class: 'mg-hlava dialog-hlava' }, h('div', { class: 'mg-hlava-text' }, nadpis, hlas), stezkyTl, h('form', { method: 'dialog' }, zavritTl)),
      druhy),
    napoveda, cestaTl, ovladaniTl, karta, nabidkaStezek);

  // ---------------------------------------------------------------- moře, mělčiny, pevniny
  const melciny = s('g', { class: 'mg-melciny' });
  const zeme = s('g', { class: 'mg-zeme' });
  for (const p of pevniny) {
    const tonuti = s('g', { opacity: '0.16' });
    const melcina = s('g', { opacity: '0.5' });
    for (const o of ostrovy.filter((x) => cestaUzlu(x)[0] === p)) {
      tonuti.append(s('path', { d: cesta(o.pobrezi, 1.85, [o.x, o.y]), fill: p.barvy.melcina }));
      melcina.append(s('path', { d: cesta(o.pobrezi, 1.24, [o.x, o.y]), fill: p.barvy.melcina }));
      const ostrovEl = s('path', { d: cesta(o.pobrezi), class: 'mg-ostrov', fill: p.barvy.zeme, stroke: p.barvy.pobrezi, 'data-ostrov': o.id });
      o.el = ostrovEl;
      zeme.append(ostrovEl);
    }
    melciny.append(tonuti, melcina);
  }
  svet.append(melciny, zeme);

  // ---------------------------------------------------------------- města a popisky (HTML, stejná velikost při každém přiblížení)
  const popisky = [];
  const dejPopisek = (u, uroven) => {
    const [x0, y0, x1] = u.ramec;
    const el = h('button', {
      type: 'button', class: `mg-popisek mg-${uroven}`, 'data-uzel': u.id,
      style: `left:${((x0 + x1) / 2) * MERITKO}px;top:${(y0 - (uroven === 'pevnina' ? 0.5 : 0.12)) * MERITKO}px${u.barvy ? `;--barva-pevniny:${u.barvy.popisek}` : ''}`,
      onclick: () => vyber(u),
    }, h('span', { 'aria-hidden': 'true' }, `${u.ikona} `), u.nazev, h('span', { class: 'mg-pocet', hidden: true }));
    u.popisek = el;
    popisky.push({ u, el, uroven, sirka: (u.nazev.length + 3) * (uroven === 'pevnina' ? 13 : uroven === 'provincie' ? 9.5 : 8) + 18, vyska: uroven === 'pevnina' ? 34 : 26 });
    return el;
  };
  const prvky = [];
  for (const p of pevniny) {
    prvky.push(dejPopisek(p, 'pevnina'));
    for (const d of p.deti) {
      prvky.push(dejPopisek(d, d.typ === 'provincie' ? 'provincie' : 'ostrov'));
      if (d.typ === 'provincie') for (const o of d.deti) prvky.push(dejPopisek(o, 'ostrov'));
    }
  }
  for (const m of mesta) {
    const druh = DRUH[m.druh];
    m.el = h('button', {
      type: 'button', class: 'mg-mesto', 'data-klic': m.klic, 'data-druh': m.druh,
      style: `left:${m.sx * MERITKO}px;top:${m.sy * MERITKO}px;--barva-druhu:${druh.barva}`,
      'aria-label': `${m.nazev} – ${druh.nazev}`,
      onclick: () => (lod < 2 ? letNa(m.ostrov.ramec, { mesto: m }) : ukazKartu(m)),
    }, h('span', { class: 'mg-ikona', 'aria-hidden': 'true' }, m.ikona), h('span', { class: 'mg-nazev' }, m.nazev));
    m.el.classList.toggle('mg-hotovo', !!hotovo(m));
    m.el.classList.toggle('mg-oblibene', oblibene.has(m.klic));
    m.el.classList.toggle('mg-zapnuto', !!(m.vrstva && api.zapnuta?.(m.vrstva)));
    prvky.push(m.el);
  }
  vrstva.replaceChildren(...prvky);

  // ---------------------------------------------------------------- pohled: posun a přiblížení
  let k = 1;
  let tx = 0;
  let ty = 0;
  let lod = 0; // 0 = ještě nenastaveno – první vykreslení nastaví data-lod
  let kMin = 0.5;
  const K_MAX = 170;
  const rozmer = () => [pohled.clientWidth || innerWidth, pohled.clientHeight || innerHeight];
  const horniOkraj = () => (dialog.querySelector('.mg-druhy')?.getBoundingClientRect().bottom || 90) - dialog.getBoundingClientRect().top;
  function vykresli() {
    svet.setAttribute('transform', `matrix(${k} 0 0 ${k} ${tx} ${ty})`);
    vrstva.style.transform = `translate(${tx}px, ${ty}px) scale(${k / MERITKO})`;
    vrstva.style.setProperty('--ik', String(MERITKO / k));
    vrstva.style.setProperty('--mesto', `${velikostMesta(k).toFixed(1)}px`);
    const novyLod = LOD.findIndex(([hranice]) => k < hranice) + 1;
    if (novyLod !== lod) {
      lod = novyLod;
      dialog.dataset.lod = LOD[lod - 1][1];
    }
    planujPopisky();
  }
  // Popisky: větší celky přednost, žádný přes jiný; ostrov až když je na obrazovce dost velký.
  let popiskyCekaji = 0;
  function planujPopisky() {
    if (popiskyCekaji) return;
    popiskyCekaji = requestAnimationFrame(() => { popiskyCekaji = 0; rozmistiPopisky(); });
  }
  function rozmistiPopisky() {
    const [w] = rozmer();
    const obsazeno = [];
    const poradi = { pevnina: 0, provincie: 1, ostrov: 2 };
    for (const p of [...popisky].sort((a, b) => poradi[a.uroven] - poradi[b.uroven])) {
      const sirkaUzlu = (p.u.ramec[2] - p.u.ramec[0]) * k;
      let vidim = p.uroven === 'pevnina' ? sirkaUzlu < 2.4 * w
        : p.uroven === 'provincie' ? sirkaUzlu >= 70 && sirkaUzlu < 2.6 * w : sirkaUzlu >= 40;
      if (vidim) {
        const x = ((p.u.ramec[0] + p.u.ramec[2]) / 2) * k + tx;
        const y = (p.u.ramec[1] - (p.uroven === 'pevnina' ? 0.5 : 0.12)) * k + ty;
        const r = [x - p.sirka / 2, y - p.vyska, x + p.sirka / 2, y];
        vidim = !obsazeno.some((q) => r[0] < q[2] && q[0] < r[2] && r[1] < q[3] && q[1] < r[3]);
        if (vidim) obsazeno.push(r);
      }
      p.el.classList.toggle('mg-skryty', !vidim);
    }
    aktualizujKde();
  }
  function nastavPohled(cx, cy, nk) {
    const [w, hh] = rozmer();
    const horni = horniOkraj();
    k = Math.min(K_MAX, Math.max(kMin, nk));
    tx = w / 2 - cx * k;
    ty = horni + (hh - horni) / 2 - cy * k;
    vykresli();
  }
  const stred = () => {
    const [w, hh] = rozmer();
    const horni = horniOkraj();
    return [(w / 2 - tx) / k, (horni + (hh - horni) / 2 - ty) / k];
  };
  const pohledNa = ([x0, y0, x1, y1], okraj = 0.12) => {
    const [w, hh] = rozmer();
    const horni = horniOkraj();
    const dole = karta.hidden ? 70 : Math.min(hh * 0.45, karta.offsetHeight + 24);
    const nk = Math.min((w * (1 - 2 * okraj)) / Math.max(0.5, x1 - x0), ((hh - horni - dole) * (1 - 2 * okraj)) / Math.max(0.5, y1 - y0));
    return [(x0 + x1) / 2, (y0 + y1) / 2 + (dole - 70) / 2 / Math.max(nk, 0.1), nk];
  };
  let animace = 0;
  const bezPohybu = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function letNa(r, { mesto = null } = {}) {
    const [cx, cy, nk] = pohledNa(r);
    if (mesto) ukazKartu(mesto, { bezLetu: true });
    animuj(cx, cy, Math.min(nk, mesto ? 60 : K_MAX));
  }
  function animuj(cx, cy, nk) {
    cancelAnimationFrame(animace);
    const [sx, sy] = stred();
    const sk = k;
    if (bezPohybu) return nastavPohled(cx, cy, nk);
    const t0 = performance.now();
    const krok = (t) => {
      const p = Math.min(1, (t - t0) / 480);
      const e = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
      nastavPohled(sx + (cx - sx) * e, sy + (cy - sy) * e, Math.exp(Math.log(sk) + (Math.log(Math.max(kMin, nk)) - Math.log(sk)) * e));
      if (p < 1) animace = requestAnimationFrame(krok);
    };
    animace = requestAnimationFrame(krok);
  }
  function zoomKolem(px, py, faktor) {
    cancelAnimationFrame(animace);
    const nk = Math.min(K_MAX, Math.max(kMin, k * faktor));
    const wx = (px - tx) / k;
    const wy = (py - ty) / k;
    k = nk;
    tx = px - wx * k;
    ty = py - wy * k;
    vykresli();
  }
  function zoomStred(faktor) {
    const [cx, cy] = stred();
    animuj(cx, cy, k * faktor);
  }
  const vyber = (u) => { schovejNapovedu(); letNa(u.ramec); };

  // Kde jsem: ostrov nejblíž středu obrazovky (až po přiblížení) → „📍 Hraj › Kvízy › Česko“, klepnutím do nabídky.
  let kde = null;
  function aktualizujKde() {
    const [cx, cy] = stred();
    let nej = null;
    if (k >= 16) {
      for (const o of ostrovy) {
        const v = Math.hypot(o.x - cx, o.y - cy) - o.r;
        if (!nej || v < nej.v) nej = { o, v };
      }
    }
    const o = nej && nej.v < 2 ? nej.o : null;
    if (o === kde) return;
    kde = o;
    cestaTl.hidden = !o;
    if (o) {
      cestaTl.replaceChildren(h('span', { 'aria-hidden': 'true' }, '📍 '), cestaUzlu(o).map((u) => u.nazev).join(' › '), h('span', { class: 'mg-kde-nabidka', 'aria-hidden': 'true' }, ' ☰'));
      cestaTl.setAttribute('aria-label', `Otevřít v nabídce: ${cestaUzlu(o).map((u) => u.nazev).join(', ')}`);
      cestaTl.onclick = () => { zavri('nabidka'); api.doNabidky?.(o.stranka); };
    }
  }

  // ---------------------------------------------------------------- filtr druhů
  function nastavFiltr(id, letet = false) {
    filtr = id;
    for (const tl of druhy.querySelectorAll('.mg-druh')) tl.setAttribute('aria-pressed', String((tl.dataset.filtr || '') === (id || '')));
    const sedi = (m) => !id || (id === 'stezka' ? zastavky.includes(m) : id === 'oblibene' ? oblibene.has(m.klic) : id === 'hotovo' ? !!hotovo(m) : m.druh === id);
    const vybrana = mesta.filter(sedi);
    for (const m of mesta) m.el.classList.toggle('mg-tlumene', !!id && !sedi(m));
    dialog.classList.toggle('mg-s-filtrem', !!id);
    for (const p of popisky) {
      const n = id ? (p.u.typ === 'ostrov' ? p.u.mesta : cestaPod(p.u)).filter(sedi).length : 0;
      const el = p.el.querySelector('.mg-pocet');
      // Na stezce počty nejsou potřeba – zastávky mají svá čísla.
      el.hidden = !id || id === 'stezka' || (p.uroven === 'pevnina' && !n);
      el.textContent = String(n);
      p.el.classList.toggle('mg-tlumene', !!id && !n);
    }
    for (const o of ostrovy) o.el.classList.toggle('mg-tlumene', !!id && !o.mesta.some(sedi));
    if (letet) zavriKartu({ fokus: false });
    if (letet && vybrana.length) letNa(ramec(vybrana.map((m) => [m.sx, m.sy])).map((v, i) => v + (i < 2 ? -1.2 : 1.2)));
    else if (letet && !id) letNa(ramecSveta);
  }
  const cestaPod = (u) => (u.typ === 'ostrov' ? u.mesta : u.deti.flatMap(cestaPod));

  // ---------------------------------------------------------------- kartička města
  let vybrane = null;
  function ukazKartu(m, { bezLetu = false } = {}) {
    schovejNapovedu();
    vybrane?.el.classList.remove('mg-vybrane');
    vybrane = m;
    m.el.classList.add('mg-vybrane');
    const druh = DRUH[m.druh];
    const poradi = stezka ? zastavky.indexOf(m) : -1;
    const cestaText = poradi >= 0 ? `${stezka.ikona} ${stezka.nazev} · zastávka ${poradi + 1} z ${zastavky.length}`
      : cestaUzlu(m.ostrov).map((u) => `${u.ikona} ${u.nazev}`).join(' › ');
    const dalsi = poradi >= 0 ? zastavky[poradi + 1] : null;
    const zapnuta = m.vrstva && api.zapnuta?.(m.vrstva);
    const hvezda = h('button', {
      type: 'button', class: 'mg-hvezda', 'aria-pressed': String(oblibene.has(m.klic)), 'aria-label': 'Oblíbené', title: 'Oblíbené',
      onclick: () => {
        api.prepniOblibenou?.(m.klic);
        if (oblibene.has(m.klic)) oblibene.delete(m.klic); else oblibene.add(m.klic);
        hvezda.setAttribute('aria-pressed', String(oblibene.has(m.klic)));
        m.el.classList.toggle('mg-oblibene', oblibene.has(m.klic));
      },
    }, '⭐');
    const tlacitka = m.vrstva ? [
      h('button', { type: 'button', class: 'tlacitko-start', onclick: () => ukazNaGlobu(m) }, '▶ Ukázat na glóbu'),
      h('button', {
        type: 'button', class: 'tlacitko-sekundarni mg-prepinac', 'aria-pressed': String(!!zapnuta),
        onclick: (e) => {
          const zap = !api.zapnuta?.(m.vrstva);
          if (api.prepniVrstvu?.(m.vrstva, zap) === false) return;
          e.currentTarget.setAttribute('aria-pressed', String(zap));
          e.currentTarget.textContent = zap ? '✅ Zapnuto' : '➕ Zapnout';
          if (zap) vyzkousene.add(m.klic);
          m.el.classList.toggle('mg-zapnuto', zap);
          m.el.classList.toggle('mg-hotovo', hotovo(m));
        },
      }, zapnuta ? '✅ Zapnuto' : '➕ Zapnout'),
    ] : [h('button', { type: 'button', class: 'tlacitko-start', onclick: () => spust(m) }, '▶ Spustit')];
    karta.replaceChildren(...[
      h('div', { class: 'mg-karta-hlava' },
        h('span', { class: 'mg-karta-ikona', 'aria-hidden': 'true' }, m.ikona),
        h('div', { class: 'mg-karta-text' },
          h('p', { class: poradi >= 0 ? 'mg-karta-cesta mg-karta-stezka' : 'mg-karta-cesta' }, cestaText),
          h('h3', {}, m.nazev, ' ', h('span', { class: 'mg-karta-druh', style: `--barva-druhu:${druh.barva}` }, `${druh.ikona} ${druh.nazev}`))),
        tlacitkoHlas(h, () => [m.nazev, m.popis].filter(Boolean).join('. '), 'Přečíst'),
        h('button', { type: 'button', class: 'zavrit mg-karta-zavrit', 'aria-label': 'Zavřít kartičku', onclick: () => zavriKartu() }, '×')),
      m.popis ? h('p', { class: 'mg-karta-popis' }, m.popis) : null,
      h('div', { class: 'mg-karta-tlacitka' }, ...tlacitka, m.vrstva ? null : hvezda,
        dalsi ? h('button', { type: 'button', class: 'tlacitko-sekundarni mg-dalsi', onclick: () => ukazKartu(dalsi) }, '⏭ Další zastávka') : null),
    ].filter(Boolean)); // replaceChildren by z null udělal text „null“
    nabidkaStezek.hidden = true;
    stezkyTl.setAttribute('aria-expanded', 'false');
    karta.hidden = false;
    if (!bezLetu) {
      // Město nesmí zůstat pod kartičkou ani mimo obrazovku: když je moc dole, nahoře nebo do strany, mapa se posune.
      const [w, hh] = rozmer();
      const x = m.sx * k + tx;
      const y = m.sy * k + ty;
      const hranice = hh - karta.offsetHeight - 30;
      if (y > hranice || y < horniOkraj() || x < 24 || x > w - 24) animuj(m.sx, m.sy + (karta.offsetHeight / 2) / k, Math.max(k, stezka ? k : 40));
    }
  }
  function zavriKartu({ fokus = true } = {}) {
    if (karta.hidden) return;
    karta.hidden = true;
    vybrane?.el.classList.remove('mg-vybrane');
    const v = vybrane;
    vybrane = null;
    if (fokus) v?.el.focus({ preventScroll: true });
  }
  const ulozPohled = (m) => {
    const [cx, cy] = stred();
    return { cx, cy, k, mesto: m?.klic || null, filtr: filtr === 'stezka' ? null : filtr, stezka: stezka?.id || null, pomer };
  };

  // ---------------------------------------------------------------- stezky
  let stezka = null;
  let zastavky = [];
  let stezkaCara = null;
  const mistaStezky = (st) => st.zastavky.map((klic) => mesta.find((m) => m.klic === klic)).filter(Boolean);
  const nabizeneStezky = () => STEZKY.map((st) => ({ st, mista: mistaStezky(st) })).filter((x) => x.mista.length >= 3);
  function popisStezek() {
    stezkyTl.replaceChildren(...[h('span', { 'aria-hidden': 'true' }, stezka ? stezka.ikona : '🧭'), h('span', { class: 'mg-stezky-napis' }, ` ${stezka ? stezka.nazev : 'Stezky'}`),
      stezka ? h('span', { class: 'mg-stezky-konec', 'aria-hidden': 'true' }, ' ✕') : null].filter(Boolean)); // null by byl text „null“
    stezkyTl.setAttribute('aria-label', stezka ? `Ukončit stezku ${stezka.nazev}` : 'Stezky – kudy začít');
    stezkyTl.classList.toggle('mg-stezka-bezi', !!stezka);
  }
  function prepniNabidkuStezek(ukaz = nabidkaStezek.hidden) {
    stezkyTl.setAttribute('aria-expanded', String(ukaz));
    if (!ukaz) { nabidkaStezek.hidden = true; return; }
    zavriKartu({ fokus: false });
    schovejNapovedu();
    const radky = nabizeneStezky().map(({ st, mista }) => {
      const hotovych = mista.filter(hotovo).length;
      return h('button', {
        type: 'button', class: 'mg-stezka', 'data-stezka': st.id, onclick: () => zacniStezku(st),
        'aria-label': `${st.nazev}: ${mista.map((m) => m.nazev).join(', ')}. Hotovo ${hotovych} z ${mista.length}.`,
      }, h('span', { class: 'mg-stezka-ikona', 'aria-hidden': 'true' }, st.ikona),
      h('span', { class: 'mg-stezka-text' }, h('strong', {}, st.nazev),
        h('span', { class: 'mg-stezka-zastavky', 'aria-hidden': 'true' }, ...mista.map((m) => h('span', { class: hotovo(m) ? 'mg-hotova' : null }, m.ikona)))),
      h('span', { class: 'mg-stezka-stav', 'aria-hidden': 'true' }, hotovych === mista.length ? '🎉' : `${hotovych}/${mista.length}`));
    });
    nabidkaStezek.replaceChildren(...[
      h('div', { class: 'mg-karta-hlava' },
        h('span', { class: 'mg-karta-ikona', 'aria-hidden': 'true' }, '🧭'),
        h('div', { class: 'mg-karta-text' }, h('h3', {}, 'Stezky – kudy začít'), h('p', { class: 'mg-karta-cesta' }, 'Pět zastávek po celé mapě. ✓ = tam už jsi byl.')),
        tlacitkoHlas(h, () => ['Stezky – kudy začít', ...nabizeneStezky().map(({ st }) => st.nazev)].join('. '), 'Přečíst'),
        h('button', { type: 'button', class: 'zavrit mg-karta-zavrit', 'aria-label': 'Zavřít stezky', onclick: () => { prepniNabidkuStezek(false); stezkyTl.focus({ preventScroll: true }); } }, '×')),
      h('div', { class: 'mg-stezky-seznam' }, ...radky),
      api.maAkci?.('prohlidka') ? h('button', {
        type: 'button', class: 'tlacitko-sekundarni mg-prohlidka-tl',
        onclick: () => { zavri('spusteno'); api.spust?.('prohlidka', () => otevriMapuGlobusu(api, { ...volby, cil: null })); },
      }, '👋 Prohlídka za minutu – co je kde na glóbu') : null,
    ].filter(Boolean));
    nabidkaStezek.hidden = false;
    nabidkaStezek.querySelector('.mg-stezka')?.focus({ preventScroll: true });
  }
  // Začne stezku: čára přes očíslované zastávky, ostatní města ztlumená, kartička první nevyzkoušené zastávky.
  // po = klíč zastávky, ze které se dítě vrací (už vyzkoušená → další v pořadí; všechny hotové → 🎉).
  function zacniStezku(st, { bezLetu = false, po = null } = {}) {
    ukonciStezku({ tise: true });
    nabidkaStezek.hidden = true;
    stezkyTl.setAttribute('aria-expanded', 'false');
    stezka = st;
    zastavky = mistaStezky(st);
    stezkaCara = s('path', { class: 'mg-stezka-cara', d: hladkaCara(zastavky.map((m) => [m.sx, m.sy])) });
    svet.append(stezkaCara);
    zastavky.forEach((m, i) => {
      m.el.dataset.zastavka = String(i + 1);
      m.el.append(h('span', { class: 'mg-cislo', 'aria-hidden': 'true' }, String(i + 1)));
    });
    nastavFiltr('stezka');
    popisStezek();
    if (!bezLetu) letNa(ramec(zastavky.map((m) => [m.sx, m.sy])).map((v, i) => v + (i < 2 ? -1.6 : 1.6)));
    const odkud = zastavky.findIndex((m) => m.klic === po);
    if (odkud >= 0 && !hotovo(zastavky[odkud])) return ukazKartu(zastavky[odkud], { bezLetu: true });
    const dalsi = [...zastavky.slice(odkud + 1), ...zastavky.slice(0, Math.max(0, odkud + 1))].find((m) => !hotovo(m));
    if (dalsi) ukazKartu(dalsi, { bezLetu: odkud < 0 });
    else if (odkud >= 0) ukazKonecStezky();
    else ukazKartu(zastavky[0], { bezLetu: true });
  }
  function ukonciStezku({ tise = false } = {}) {
    if (!stezka) return;
    stezkaCara?.remove();
    stezkaCara = null;
    for (const m of zastavky) { delete m.el.dataset.zastavka; m.el.querySelector('.mg-cislo')?.remove(); }
    stezka = null;
    zastavky = [];
    popisStezek();
    if (!tise) { zavriKartu({ fokus: false }); nastavFiltr(null); stezkyTl.focus({ preventScroll: true }); }
  }
  function ukazKonecStezky() {
    vybrane?.el.classList.remove('mg-vybrane');
    vybrane = null;
    karta.replaceChildren(
      h('div', { class: 'mg-karta-hlava' },
        h('span', { class: 'mg-karta-ikona', 'aria-hidden': 'true' }, '🎉'),
        h('div', { class: 'mg-karta-text' }, h('p', { class: 'mg-karta-cesta mg-karta-stezka' }, `${stezka.ikona} ${stezka.nazev}`), h('h3', {}, 'Stezka je hotová!')),
        tlacitkoHlas(h, () => `Stezka ${stezka?.nazev || ''} je hotová!`, 'Přečíst'),
        h('button', { type: 'button', class: 'zavrit mg-karta-zavrit', 'aria-label': 'Zavřít kartičku', onclick: () => zavriKartu() }, '×')),
      h('p', { class: 'mg-stezka-zastavky mg-stezka-hotova', 'aria-hidden': 'true' }, ...zastavky.map((m) => h('span', { class: 'mg-hotova' }, m.ikona))),
      h('div', { class: 'mg-karta-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => { ukonciStezku({ tise: true }); nastavFiltr(null); prepniNabidkuStezek(true); } }, '🧭 Další stezka'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => ukonciStezku() }, 'Konec stezky')));
    nabidkaStezek.hidden = true;
    karta.hidden = false;
    karta.querySelector('.tlacitko-start')?.focus({ preventScroll: true });
  }
  function spust(m) {
    const navrat = ulozPohled(m);
    zavri('spusteno');
    api.spust(m.klic, () => otevriMapuGlobusu(api, { ...volby, cil: null, pohled: navrat }));
  }
  function ukazNaGlobu(m) {
    const navrat = ulozPohled(m);
    if (!api.zapnuta?.(m.vrstva) && api.prepniVrstvu?.(m.vrstva, true) === false) return;
    zavri('spusteno');
    api.oznam?.(`✅ ${m.nazev} – klepni sem a vrátíš se na mapu Glóbusu.`, 6000, () => otevriMapuGlobusu(api, { ...volby, cil: null, pohled: navrat }));
  }

  // ---------------------------------------------------------------- gesta
  const prsty = new Map();
  let tah = null;
  let tazeno = false;
  pohled.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    prsty.set(e.pointerId, { x: e.clientX, y: e.clientY });
    tazeno = false;
    cancelAnimationFrame(animace);
    if (prsty.size === 1) tah = { x: e.clientX, y: e.clientY, tx, ty, id: e.pointerId, chyceno: false };
    else { tah = null; stiskPrstu = pinchStav(); }
  });
  let stiskPrstu = null;
  const pinchStav = () => {
    const [a, b] = [...prsty.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, k, tx, ty };
  };
  pohled.addEventListener('pointermove', (e) => {
    if (!prsty.has(e.pointerId)) return;
    prsty.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = pohled.getBoundingClientRect();
    if (prsty.size >= 2 && stiskPrstu) {
      const [a, b] = [...prsty.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const mx = (a.x + b.x) / 2 - r.left;
      const my = (a.y + b.y) / 2 - r.top;
      const s0 = stiskPrstu;
      const nk = Math.min(K_MAX, Math.max(kMin, s0.k * (d / Math.max(1, s0.d))));
      const wx = (s0.mx - r.left - s0.tx) / s0.k;
      const wy = (s0.my - r.top - s0.ty) / s0.k;
      k = nk;
      tx = mx - wx * k;
      ty = my - wy * k;
      tazeno = true;
      schovejNapovedu();
      vykresli();
      return;
    }
    if (!tah || tah.id !== e.pointerId) return;
    const dx = e.clientX - tah.x;
    const dy = e.clientY - tah.y;
    if (!tah.chyceno && Math.hypot(dx, dy) < 7) return;
    if (!tah.chyceno) {
      tah.chyceno = true;
      tazeno = true;
      schovejNapovedu();
      try { pohled.setPointerCapture(e.pointerId); } catch { /* prst už je pryč */ }
      pohled.classList.add('mg-taha');
    }
    tx = tah.tx + dx;
    ty = tah.ty + dy;
    vykresli();
  });
  const konecPrstu = (e) => {
    prsty.delete(e.pointerId);
    if (prsty.size < 2) stiskPrstu = null;
    if (prsty.size === 1) {
      const [[id, p]] = [...prsty.entries()];
      tah = { x: p.x, y: p.y, tx, ty, id, chyceno: true };
    } else if (!prsty.size) {
      tah = null;
      pohled.classList.remove('mg-taha');
    }
  };
  pohled.addEventListener('pointerup', konecPrstu);
  pohled.addEventListener('pointercancel', konecPrstu);
  // Klepnutí po tahu není klepnutí na město ani ostrov.
  pohled.addEventListener('click', (e) => {
    if (tazeno) { e.stopPropagation(); e.preventDefault(); tazeno = false; return; }
    const ostrov = e.target.closest?.('.mg-ostrov');
    if (ostrov) vyber(ostrovy.find((o) => o.id === ostrov.dataset.ostrov));
  }, true);
  svg.addEventListener('click', (e) => {
    const ostrov = e.target.closest?.('[data-ostrov]');
    if (ostrov && !tazeno) vyber(ostrovy.find((o) => o.id === ostrov.dataset.ostrov));
  });
  pohled.addEventListener('wheel', (e) => {
    e.preventDefault();
    schovejNapovedu();
    const r = pohled.getBoundingClientRect();
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    zoomKolem(e.clientX - r.left, e.clientY - r.top, Math.exp(-dy * (e.ctrlKey ? 0.012 : 0.0022)));
  }, { passive: false });
  pohled.addEventListener('dblclick', (e) => {
    const r = pohled.getBoundingClientRect();
    if (e.target.closest('.mg-mesto, .mg-popisek')) return;
    const wx = (e.clientX - r.left - tx) / k;
    const wy = (e.clientY - r.top - ty) / k;
    animuj(wx, wy, k * 2);
  });
  pohled.addEventListener('keydown', (e) => {
    if (e.target !== pohled) return;
    const posun = 80;
    const akce = { ArrowLeft: () => { tx += posun; vykresli(); }, ArrowRight: () => { tx -= posun; vykresli(); },
      ArrowUp: () => { ty += posun; vykresli(); }, ArrowDown: () => { ty -= posun; vykresli(); },
      '+': () => zoomStred(1.6), '=': () => zoomStred(1.6), '-': () => zoomStred(1 / 1.6), 0: () => letNa(ramecSveta) }[e.key];
    if (akce) { e.preventDefault(); akce(); }
  });
  let napovedaVidet = true;
  function schovejNapovedu() {
    if (!napovedaVidet) return;
    napovedaVidet = false;
    napoveda.classList.add('mg-pryc');
  }

  // ---------------------------------------------------------------- otevření a zavření
  const naZmenuVelikosti = () => { kMin = Math.min(pohledNa(ramecSveta)[2] * 0.7, 6); vykresli(); };
  addEventListener('resize', naZmenuVelikosti);
  let zavrenoJak = 'zavrit';
  function zavri(jak) {
    zavrenoJak = jak;
    if (dialog.open) dialog.close();
  }
  const priZavreni = () => {
    dialog.removeEventListener('close', naZavreni);
    removeEventListener('resize', naZmenuVelikosti);
    cancelAnimationFrame(animace);
    if (aktivni === ovladac) aktivni = null;
    volby.zavreno?.(zavrenoJak);
  };
  // Událost „close“ chodí až po chvilce – když se mapa mezitím otevřela znovu (klepnutí na oznámení hned po
  // zavření), patří ještě tomu dřívějšímu zavření a nová mapa ji přejde.
  function naZavreni() { if (!dialog.open) priZavreni(); }
  dialog.addEventListener('close', naZavreni);
  // Esc nejdřív zavře kartičku, až pak mapu.
  dialog.onkeydown = (e) => {
    if (e.key !== 'Escape') return;
    if (!nabidkaStezek.hidden) { e.preventDefault(); prepniNabidkuStezek(false); stezkyTl.focus({ preventScroll: true }); } else if (!karta.hidden) { e.preventDefault(); zavriKartu(); }
  };
  dialog.oncancel = (e) => { if (!karta.hidden || !nabidkaStezek.hidden) e.preventDefault(); };
  const ovladac = {
    zrus: priZavreni,
    get pohled() { const [cx, cy] = stred(); return { cx, cy, k, lod: LOD[lod - 1][1] }; },
    mesta, ostrovy, pevniny, vyber: (id) => { const u = [...pevniny, ...pevniny.flatMap((p) => p.deti), ...ostrovy].find((x) => x.id === id); if (u) vyber(u); },
    ukazKartu: (klic) => { const m = mesta.find((x) => x.klic === klic); if (m) ukazKartu(m); },
    nastavFiltr: (id) => nastavFiltr(id, true),
    get stezka() { return stezka ? { id: stezka.id, zastavky: zastavky.map((m) => m.klic) } : null; },
    zacniStezku: (id) => { const st = STEZKY.find((x) => x.id === id); if (st) zacniStezku(st); },
    ukazStezky: () => prepniNabidkuStezek(true),
    // Krátký text místo nápovědy dole (konec prohlídky) – zmizí s prvním pohybem jako nápověda.
    napoveda: (text) => { napoveda.textContent = text; napoveda.classList.remove('mg-pryc'); napovedaVidet = true; },
  };
  aktivni = ovladac;
  if (!dialog.open) dialog.showModal();
  kMin = Math.min(pohledNa(ramecSveta)[2] * 0.7, 6);
  // Začátek: návrat po spuštění (stejný pohled a kartička), nebo „📍 Tady jsi“ (odkud se mapa otevřela), nebo celý svět.
  const p = volby.pohled;
  const cil = volby.cil && [...pevniny, ...pevniny.flatMap((x) => x.deti), ...ostrovy].find((u) => u.stranka === volby.cil);
  const mestoZpet = p?.mesto && mesta.find((x) => x.klic === p.mesto);
  if (p && Math.abs(p.pomer - pomer) < 0.01) nastavPohled(p.cx, p.cy, p.k);
  else if (mestoZpet) nastavPohled(mestoZpet.sx, mestoZpet.sy, p.k);
  else if (cil && cil.typ !== 'pevnina') nastavPohled(...pohledNa(cil.ramec, 0.16));
  else nastavPohled(...pohledNa(ramecSveta, 0.04));
  if (filtr) nastavFiltr(filtr);
  if (cil) cil.popisek?.classList.add('mg-tady');
  popisStezek();
  const stezkaZpet = p?.stezka && STEZKY.find((x) => x.id === p.stezka);
  if (stezkaZpet) zacniStezku(stezkaZpet, { bezLetu: true, po: p.mesto });
  else if (p?.mesto) {
    const m = mesta.find((x) => x.klic === p.mesto);
    if (m) { ukazKartu(m, { bezLetu: true }); m.el.focus({ preventScroll: true }); }
  } else nadpis.focus({ preventScroll: true });
  if (p) schovejNapovedu();
  return ovladac;
}
