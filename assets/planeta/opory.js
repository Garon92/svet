// Mapa někdy zná jen horní část stavby: věžák od 16. metru výš nebo horní patro
// Angkor Vatu. Bez spodku by visel ve vzduchu. Díl, který se ničeho nedotýká, proto
// sáhne až na nejbližší střechu pod sebou, nebo dostane podnož až na zem.
import { meze, uvnitr } from './prostor.js?v=32f0e40e';
import { plocha } from './zastavba.js?v=32f0e40e';

const bunka = 48, dosah = .8;
const vrsek = b => b.vyskaOSM || b.h || (b.levels > 0 ? b.levels * 3.2 : 5);
const spodek = b => b.spodek || b.min_height || 0;

function uKraje(p, x, z, r) {
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[j], dx = p[i][0] - ax, dz = p[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    if (Math.hypot(x - ax - t * dx, z - az - t * dz) < r) return true;
  }
  return false;
}
const vDomu = (b, x, z) => uvnitr(b.p, x, z) && !b.diry?.some(p => uvnitr(p, x, z));
const uDomu = (b, x, z) => vDomu(b, x, z) || uKraje(b.p, x, z, dosah) || !!b.diry?.some(p => uKraje(p, x, z, dosah));
const saha = (a, c) => a.p.some(([x, z]) => uDomu(c, x, z));
const dotyk = (a, c) => !(a.x0 > c.x1 + dosah || a.x1 < c.x0 - dosah || a.z0 > c.z1 + dosah || a.z1 < c.z0 - dosah) &&
  (saha(a.b, c.b) || saha(c.b, a.b) || vDomu(c.b, a.x, a.z) && vDomu(a.b, a.x, a.z));

// Body uvnitř půdorysu. Podle nich poznáme, jak velká část dílu leží na jiné stavbě.
function vzorky(a) {
  if (a.vzorky) return a.vzorky;
  const v = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = a.x0 + (i + .5) / 6 * (a.x1 - a.x0), z = a.z0 + (j + .5) / 6 * (a.z1 - a.z0); if (vDomu(a.b, x, z)) v.push([x, z]); }
  return a.vzorky = v.length ? v : [[a.x, a.z]];
}
const kryti = (a, casti) => { const v = vzorky(a); return v.filter(([x, z]) => casti.some(c => x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && vDomu(c.b, x, z))).length / v.length; };
const pesi = new Set(['path', 'footway', 'steps', 'pedestrian', 'cycleway', 'bridleway', 'corridor', 'track', 'platform']);

// Obal bodů, protisměrně
export function obalka(body) {
  const s = [...body].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const pul = r => { const v = []; for (const q of r) { while (v.length > 1 && (v.at(-1)[0] - v.at(-2)[0]) * (q[1] - v.at(-2)[1]) <= (v.at(-1)[1] - v.at(-2)[1]) * (q[0] - v.at(-2)[0])) v.pop(); v.push(q); } v.pop(); return v; };
  return [...pul(s), ...pul(s.reverse())];
}

function vedeCesta(p, cesty) {
  const m = meze(p);
  for (const c of cesty) {
    if (c.most || c.tunel || pesi.has(c.trida)) continue;
    let delka = 0;
    for (let i = 1; i < c.p.length; i++) {
      const [ax, az] = c.p[i - 1], [bx, bz] = c.p[i];
      if (Math.min(ax, bx) > m.x1 || Math.max(ax, bx) < m.x0 || Math.min(az, bz) > m.z1 || Math.max(az, bz) < m.z0) continue;
      const L = Math.hypot(bx - ax, bz - az), n = Math.min(300, Math.ceil(L));
      for (let j = 0; j < n; j++) if (uvnitr(p, ax + (j + .5) / n * (bx - ax), az + (j + .5) / n * (bz - az)) && (delka += L / n) >= 6) return true;
    }
  }
  return false;
}

const prvek = b => { const m = meze(b.p); return { ...m, x: (m.x0 + m.x1) / 2, z: (m.z0 + m.z1) / 2, b, od: spodek(b), do: vrsek(b) }; };
const projdi = (o, fn) => { for (let i = Math.floor((o.x0 - 1) / bunka); i <= Math.floor((o.x1 + 1) / bunka); i++) for (let j = Math.floor((o.z0 - 1) / bunka); j <= Math.floor((o.z1 + 1) / bunka); j++) fn(i * 65536 + j); };

// Pod věžákem vede silnice, zeď by ji přehradila. Stojí tedy na sloupech.
function sloupy(b, cesty) {
  const od = spodek(b), a = Math.min(2.4, .7 + .045 * od), m = meze(b.p), X = (m.x0 + m.x1) / 2, Z = (m.z0 + m.z1) / 2, k = Math.max(1, Math.ceil(b.p.length / 8)), ven = [];
  for (let i = 0; i < b.p.length; i += k) {
    const [px, pz] = b.p[i], L = Math.hypot(X - px, Z - pz) || 1, s = Math.min(.4 * L, a * 1.3), x = px + (X - px) / L * s, z = pz + (Z - pz) / L * s;
    if (ven.some(q => Math.hypot(q[0] - x, q[1] - z) < 5) || cesty.some(c => !c.most && !c.tunel && c.p.length > 1 && uCary(c.p, x, z, (c.w || 5) / 2 + a))) continue;
    ven.push([x, z]);
  }
  return ven.length < 3 ? [] : ven.map(([x, z], i) => ({ id: 'sloup/' + i + '/' + b.id, p: [[x - a / 2, z - a / 2], [x + a / 2, z - a / 2], [x + a / 2, z + a / 2], [x - a / 2, z + a / 2]], h: od, tvar: 'flat', material: 'concrete' }));
}
const uCary = (p, x, z, r) => { for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], dx = p[i][0] - ax, dz = p[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - ax - t * dx, z - az - t * dz) < r) return true; } return false; };

export function podepriDily(budovy, cesty = []) {
  const visute = budovy.filter(b => spodek(b) > 2.5 && vrsek(b) > spodek(b) + .1 && b.p.length > 2);
  if (!visute.length) return 0;
  const bunky = new Map();
  // Stačí domy kolem zvýšených dílů, celé město procházet nemusíme.
  const horni = visute.map(prvek), kolem = new Set();
  for (const o of horni) projdi(o, k => kolem.add(k));
  const vse = [...horni];
  for (const b of budovy) if (!(spodek(b) > 2.5) && b.p.length > 2) { const o = prvek(b); let blizko = false; projdi(o, k => { blizko ||= kolem.has(k); }); if (blizko) vse.push(o); }
  for (const o of vse) projdi(o, k => { if (!bunky.has(k)) bunky.set(k, []); bunky.get(k).push(o); });
  const sousedi = new Map(), okoli = o => {
    let v = sousedi.get(o);
    if (!v) { v = []; projdi(o, k => { for (const c of bunky.get(k) || []) if (c !== o && c.videl !== o) { c.videl = o; if (dotyk(o, c)) v.push(c); } }); sousedi.set(o, v); }
    return v;
  };
  const drzi = (c, o) => c.do >= o.od - 1.2 && c.od <= o.do + .3;
  const oprene = new Set(vse.filter(o => !(o.od > 2.5))), fronta = [];
  for (const o of horni) if (okoli(o).some(c => oprene.has(c) && drzi(c, o))) fronta.push(o);
  while (fronta.length) { const o = fronta.pop(); if (oprene.has(o)) continue; oprene.add(o); for (const c of okoli(o)) if (!oprene.has(c) && c.od > 2.5 && drzi(o, c)) fronta.push(c); }

  let n = 0;
  const hotove = new Set();
  for (const o of horni) {
    if (oprene.has(o) || hotove.has(o)) continue;
    // Celý visící shluk najednou
    const shluk = [], q = [o]; hotove.add(o);
    while (q.length) { const a = q.pop(); shluk.push(a); for (const c of okoli(a)) if (!oprene.has(c) && !hotove.has(c) && (drzi(a, c) || drzi(c, a))) { hotove.add(c); q.push(c); } }
    const patka = shluk.filter(a => !okoli(a).some(c => shluk.includes(c) && c.od < a.od - .5 && c.do >= a.od - 1.2));
    // Tenká deska je přístřešek na sloupech, které mapa nezná.
    if (!shluk.some(a => a.do - a.od > 2)) continue;
    // Nejvyšší střecha, na které díl leží aspoň polovinou
    const pod = patka.map(a => { const c = okoli(a).filter(q => q.do < a.od && !shluk.includes(q)).sort((p, q) => q.do - p.do); let i = 0; while (i < c.length && kryti(a, c.slice(0, i + 1)) < .5) i++; return c[i]?.do || 0; });
    const dolni = Math.min(...patka.map(a => a.od)), naZem = patka.filter((a, i) => !pod[i]);
    if (naZem.length > 1 && dolni > 5.5) {
      const p = obalka(naZem.flatMap(a => a.b.p)), m2 = naZem.reduce((s, a) => s + plocha(a.b.p), 0), hlavni = naZem.reduce((a, c) => plocha(c.b.p) > plocha(a.b.p) ? c : a).b;
      if (p.length > 2 && plocha(p) < 2.6 * m2 && plocha(p) > 30 && !vedeCesta(p, cesty)) {
        const nova = { id: 'podnoz/' + hlavni.id, p, h: dolni, tvar: 'flat' };
        for (const k of ['typ', 'subtype', 'material', 'barva', 'omitka', 'kodStaviva', 'rodic', 'rodicTyp', 'rodicSubtype', 'vira', 'start', 'zdroj']) if (hlavni[k] != null) nova[k] = hlavni[k];
        budovy.push(nova); n++;
        for (const [i, a] of patka.entries()) if (a.od > dolni + .5) { a.b.spodek = pod[i] ? Math.max(0, pod[i] - .3) : dolni - .3; delete a.b.min_height; n++; }
        continue;
      }
    }
    for (const [i, a] of patka.entries()) {
      if (!pod[i] && vedeCesta(a.b.p, cesty)) { const s = a.od > 5.5 ? sloupy(a.b, cesty) : []; budovy.push(...s); n += !!s.length; continue; }
      a.b.spodek = pod[i] ? Math.max(0, pod[i] - .3) : 0; delete a.b.min_height; n++;
    }
  }
  return n;
}

// Každý díl si bere výšku země pod sebou. Na svahu pak věžák stál o metr až pět nad vlastní
// podnoží, nebo se do ní zabořil. Horní díl proto převezme nulu od stavby, na které stojí.
export function dosedniDily(dvojice) {
  const horni = dvojice.filter(([b, d]) => spodek(b) > 2.5 && d.podchod && !d.pristresek && !d.stadion).map(([b, d]) => Object.assign(prvek(b), { d }));
  if (!horni.length) return 0;
  const kolem = new Set(), bunky = new Map();
  for (const o of horni) projdi(o, k => kolem.add(k));
  for (const [b, d] of dvojice) { const o = Object.assign(prvek(b), { d }); projdi(o, k => { if (kolem.has(k)) { if (!bunky.has(k)) bunky.set(k, []); bunky.get(k).push(o); } }); }
  // Výška nad mořem, od které se počítají výšky dílu v mapě
  const nula = o => o.d.y - o.d.vyska - (o.d.podchod ? o.od : 0);
  let n = 0;
  for (const a of horni.sort((p, q) => p.od - q.od)) {
    const pod = new Set();
    projdi(a, k => { for (const c of bunky.get(k) || []) if (c.d !== a.d && c.od < a.od - .5 && c.do >= a.od - 1.2 && c.x0 < a.x1 && c.x1 > a.x0 && c.z0 < a.z1 && c.z1 > a.z0) pod.add(c); });
    let opora, nej = .12;
    for (const c of pod) { const k = kryti(a, [c]) + (c.do < a.od + 1.2 ? .01 : 0); if (k > nej) { nej = k; opora = c; } }
    if (!opora) continue;
    let posun = nula(opora) - nula(a);
    // Stavba pod dílem vyšla nižší, než uvádí mapa
    if (Math.abs(opora.do - a.od) <= 1.2 && !(opora.d.hreben > .5)) posun = Math.min(posun, opora.d.y - a.d.min - .04);
    if (Math.abs(posun) < .04 || Math.abs(posun) > 30) continue;
    a.d.min += posun; a.d.y += posun; n++;
  }
  return n;
}
