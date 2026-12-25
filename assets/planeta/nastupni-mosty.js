// Nástupní mosty na letišti: pevná chodba z haly, otočná kruhová hlava a za ní pohyblivý tunel
// na kolech s kabinou u dveří letadla. Kudy vedou, říká mapa. Kde mlčí a letadlo stojí
// čumákem k hale, dokreslí hra most od nejbližší zdi.
import { TYPY, naLetadle, dotykaSe, jeSoukrome } from './letadlo-tvar.js?v=e7a19b01';
import { uvnitr } from './prostor.js?v=e7a19b01';

const vzd = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const mezi = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
const STOJANKA = 3, BLIZKO = 1.5, NEJDAL = 120, TUNEL = 42, CHODBA = 45;

// Domy s obdélníkem kolem, aby se nemusel měřit každý roh haly.
const sObdelnikem = domy => domy.map(b => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of b.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { p: b.p, x0, x1, z0, z1 }; });
const uDomu = (d, [x, z], r) => x > d.x0 - r && x < d.x1 + r && z > d.z0 - r && z < d.z1 + r;
const vDome = (domy, q) => domy.some(d => uDomu(d, q, 0) && uvnitr(d.p, ...q));
function keZdi(q, domy, mez = Infinity) {
  let nej = { d: mez };
  for (const b of domy) if (uDomu(b, q, nej.d)) for (let i = 0; i < b.p.length; i++) {
    const a = b.p[i], c = b.p[(i + 1) % b.p.length], u = [c[0] - a[0], c[1] - a[1]], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * u[0] + (q[1] - a[1]) * u[1]) / (u[0] ** 2 + u[1] ** 2 || 1))), k = mezi(a, c, t), d = vzd(q, k);
    if (d < nej.d) nej = { d, k };
  }
  return nej;
}
// Vede úsečka přes dům? Kousek u obou konců se nepočítá, tam se most domu dotýká.
const pres = (a, b, domy) => { const n = Math.ceil(vzd(a, b) / 2); for (let i = 2; i < n; i++) if (vDome(domy, mezi(a, b, i / n))) return true; return false; };
const doLetadla = (a, b, letadla) => { const n = Math.ceil(vzd(a, b) / 1.5); for (let i = 0; i <= n; i++) { const q = mezi(a, b, i / n); if (letadla.some(l => dotykaSe(l, ...q, 1.35))) return true; } return false; };

// Mapa vede nástupní most jako pěší chodbu nebo lávku: jeden konec má v hale, druhý na stojánce
// slepý. Úseky spojíme do sítě a od slepých konců hledáme cestu zpět k hale.
function mostyZMapy(data, druh, haly, uStani) {
  const uzly = [], mriz = new Map(), cesty = (data.roads || []).filter(t => (t.trida === 'path' || t.trida === 'pedestrian') && !t.koleje && !(t.vrstva < 0) && t.podtrida !== 'steps' && t.p.some(([x, z]) => druh(x, z) === STOJANKA));
  const uzel = ([x, z]) => {
    const i = Math.floor(x / 2), j = Math.floor(z / 2);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const k of mriz.get(a * 65536 + b) || []) if (vzd(uzly[k].q, [x, z]) < .8) return k;
    const k = uzly.push({ q: [x, z], s: new Map() }) - 1, klic = i * 65536 + j;
    if (mriz.has(klic)) mriz.get(klic).push(k); else mriz.set(klic, [k]);
    return k;
  };
  for (const t of cesty) for (let i = 1; i < t.p.length; i++) {
    const a = uzel(t.p[i - 1]), b = uzel(t.p[i]);
    if (a !== b) { uzly[a].s.set(b, t); uzly[b].s.set(a, t); }
  }
  const kHale = u => u.zed ??= vDome(haly, u.q) ? { d: 0 } : keZdi(u.q, haly, CHODBA);
  const nalezene = [], pouzite = new Set();
  uzly.forEach((u, start) => {
    if (u.s.size !== 1 || Math.max(...u.q.map(Math.abs)) > 1270 || druh(...u.q) !== STOJANKA || kHale(u).d < 6) return;
    const fronta = [[0, start, -1]], odkud = new Map(), zpet = k => { const cesta = [k]; while (odkud.get(k) >= 0) cesta.push(k = odkud.get(k)); return cesta; };
    let nej = start;
    while (fronta.length) {
      let m = 0;
      for (let i = 1; i < fronta.length; i++) if (fronta[i][0] < fronta[m][0]) m = i;
      const [L, k, z] = fronta.splice(m, 1)[0];
      if (odkud.has(k)) continue;
      odkud.set(k, z);
      const { d } = kHale(uzly[k]);
      if (d < kHale(uzly[nej]).d) nej = k;
      if (d < BLIZKO) { nalezene.push({ L, cesta: zpet(k) }); return; }
      for (const n of uzly[k].s.keys()) { const d = L + vzd(uzly[k].q, uzly[n].q); if (d < NEJDAL && !odkud.has(n)) fronta.push([d, n, k]); }
    }
    // Někde mapa zná jen pohyblivý tunel. Pevnou chodbu od nejbližší zdi k němu doplníme.
    const cesta = zpet(nej), zed = kHale(uzly[nej]);
    if (nej !== start && zed.d < Math.min(CHODBA, kHale(u).d - 4) && cesta.some((k, i) => { const t = i && uzly[k].s.get(cesta[i - 1]); return t && (t.most || t.podtrida === 'corridor'); })) nalezene.push({ L: 0, cesta, zed: zed.k });
  });
  const mosty = [], obsazene = new Set();
  for (const { cesta, zed } of nalezene.sort((a, b) => a.L - b.L)) {
    // Dva mosty z jedné chodby: druhý začíná až u rozdvojení.
    let od = 0;
    cesta.forEach((k, i) => { if (i < cesta.length - 1 && obsazene.has(k)) od = i; });
    const zbytek = cesta.slice(od), p = zbytek.map(k => uzly[k].q);
    if (!obsazene.has(zbytek[0]) && !kHale(uzly[zbytek[0]]).d) { let a = 0, b = 1; for (let i = 0; i < 12; i++) { const f = (a + b) / 2; if (vDome(haly, mezi(p[0], p[1], f))) a = f; else b = f; } p[0] = mezi(p[0], p[1], b); }
    if (!uStani(p.at(-1))) continue;
    for (let i = 1; i < cesta.length; i++) pouzite.add(uzly[cesta[i]].s.get(cesta[i - 1]));
    cesta.forEach(k => obsazene.add(k));
    // Místo, kde na pevnou chodbu navazuje pohyblivý tunel, zůstane v ose vždycky.
    mosty.push(zed && !od ? [zed, ...zlomy(p)] : zlomy(p, zbytek.map(k => uzly[k].s.size > 2)));
  }
  // Chodba na letišti není chodník. Ani ta, ke které jsme halu nenašli.
  for (const t of cesty) if (t.podtrida === 'corridor' && t.p.every(q => druh(...q) === STOJANKA || vDome(haly, q))) pouzite.add(t);
  if (pouzite.size) data.roads = data.roads.filter(t => !pouzite.has(t));
  return mosty;
}
// Body, které jen dělí rovný úsek, vynechá. Rozdvojení chodby zůstane.
export function zlomy(p, nechat = [], mez = .12) {
  const ven = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const a = ven.at(-1), b = p[i], c = p[i + 1], [u, v] = [[b[0] - a[0], b[1] - a[1]], [c[0] - b[0], c[1] - b[1]]], l = Math.hypot(...u) * Math.hypot(...v);
    if (nechat[i] || l && Math.abs(u[0] * v[1] - u[1] * v[0]) / l > mez) ven.push(b);
  }
  return [...ven, p.at(-1)];
}
// Poslední díl mostu je pohyblivý tunel z otočné hlavy, před ní vede pevná chodba.
function naHlavu(p) {
  const osa = [...p];
  while (osa.length > 2 && vzd(osa.at(-1), osa.at(-2)) < 9) osa.splice(-2, 1);
  const L = vzd(osa.at(-1), osa.at(-2));
  if (L > TUNEL) osa.splice(-1, 0, mezi(osa.at(-2), osa.at(-1), 1 - TUNEL / L));
  else if (osa.length < 3 && L > 12) osa.splice(1, 0, mezi(osa[0], osa[1], 1.9 / L));
  return osa;
}

// data.letiste.mosty = [{ osa: [zeď, …, hlava, kabina], smer, prah, trup, odhad }]
export function pripravNastup(data, druh, krabice = []) {
  const l = data.letiste, haly = sObdelnikem(data.buildings.filter(b => b.typ === 'terminal' && b.p.length > 2)), letadla = data.letadla?.mista || [], pocty = { zMapy: 0, uLetadla: 0, odhad: 0 };
  l.mosty = []; l.chodby = []; l.haly = haly.map(o => o.p);
  // Krabička u brány, která se haly nedotýká, je obyčejný domek obsluhy.
  const chodby = [], zbyva = krabice.map(b => ({ b, o: sObdelnikem([b])[0] }));
  for (let dal = haly.length > 0; dal;) {
    dal = false;
    for (const k of zbyva) if (!k.ano && k.b.p.some(q => keZdi(q, [...haly, ...chodby], 2).d < 2)) { k.ano = dal = true; chodby.push(k.o); }
  }
  for (const { b, ano } of zbyva) if (!ano) { b.letiste = b.odhadUcelu = true; b.typ = 'industrial'; data.buildings.push(b); }
  if (!haly.length) return pocty;
  // Místo u levých dveří, kam most přijede. Kabina stojí 2,3 m od trupu.
  const dvere = [];
  for (const a of letadla) {
    const t = TYPY[a.typ], m = a.meritko;
    if (t.male || jeSoukrome(a.typ) || a.typ === 'turbo') continue;
    [t.dvere[0], ...(t.R > 2.5 ? [t.dvere[2]] : [])].forEach((o, druhe) => {
      const k = naLetadle(a, -(t.R + 2.3 / m), o), u = naLetadle(a, 0, o), D = vzd(k, u);
      dvere.push({ a, druhe, k, vlevo: [(k[0] - u[0]) / D, (k[1] - u[1]) / D], prah: t.prah * m, trup: [t.R * m, (t.osa - t.prah) * m] });
    });
  }
  const zleva = (d, q) => (q[0] - d.k[0]) * d.vlevo[0] + (q[1] - d.k[1]) * d.vlevo[1] > .12 * vzd(q, d.k);
  const uStani = q => letadla.some(a => vzd([a.x, a.z], q) < 45) || l.brany.some(g => vzd([g.x, g.z], q) < 42) || l.pojezdy.some(({ p }) => p.some((b, i) => i && vzd(q, mezi(p[i - 1], b, .5)) < 160 && keZdi(q, [{ p: [p[i - 1], b], x0: -1e5, x1: 1e5, z0: -1e5, z1: 1e5 }]).d < 45));
  for (const p of mostyZMapy(data, druh, haly, uStani)) {
    const q = [...p], konec = q.length > 2 && vzd(q.at(-1), q.at(-2)) < 7 ? q.pop() : null, k = konec || q.at(-1), osa = naHlavu(q), od = osa.at(-2);
    const d = dvere.filter(d => !d.most && vzd(d.k, k) < 17 && zleva(d, od) && vzd(od, d.k) > 7 && vzd(od, d.k) < TUNEL + 10 && !pres(od, d.k, haly) && !doLetadla(od, d.k, letadla)).sort((a, b) => vzd(a.k, k) - vzd(b.k, k))[0];
    if (d) { osa[osa.length - 1] = d.k; d.most = true; }
    else {
      // Zaparkovaný most uhne letadlu, které mapa nezná: tunel se zasune.
      let L = vzd(od, osa.at(-1));
      const cil = osa.at(-1), cely = L;
      while (L > 9 && doLetadla(od, mezi(od, cil, L / cely), letadla)) L -= 2;
      if (L <= 9) continue;
      osa[osa.length - 1] = mezi(od, cil, L / cely);
    }
    l.mosty.push(sKabinou(osa, d, d ? null : konec, false));
    pocty.zMapy++; if (d) pocty.uLetadla++;
  }
  // Zbylá letadla čumákem u haly: most vede od nejbližší vhodné zdi nebo z konce chodby.
  const steny = [...chodby.map(o => ({ ...o, sleva: 9 })), ...haly.map(o => ({ ...o, sleva: 0 }))];
  for (const d of dvere) if (!d.most && !d.druhe) {
    const mista = [];
    for (const b of steny) if (uDomu(b, d.k, 46)) for (let i = 0; i < b.p.length; i++) {
      const p = b.p[i], q = b.p[(i + 1) % b.p.length], n = Math.max(1, Math.round(vzd(p, q) / 4));
      for (let j = 0; j < n; j++) {
        const s = mezi(p, q, (j + .5) / n), L = vzd(s, d.k);
        if (L > 12 && L < 46 && zleva(d, s)) mista.push({ s, L, cena: Math.abs(L - 24) - b.sleva });
      }
    }
    const s = mista.sort((a, b) => a.cena - b.cena).slice(0, 60).find(({ s, L }) => !pres(s, d.k, haly) && !doLetadla(mezi(s, d.k, 3 / L), d.k, letadla) && !l.mosty.some(m => vzd(m.osa.at(-2), s) < 5));
    if (!s) continue;
    l.mosty.push(sKabinou([s.s, mezi(s.s, d.k, 3.4 / s.L), d.k], d, null, true));
    d.most = true; pocty.odhad++; pocty.uLetadla++;
  }
  for (const d of dvere) if (d.most && !d.druhe) d.a.most = true;
  // Kde mapa zná osu mostu, obrys téhož mostu už se nekreslí.
  l.chodby = chodby.filter(o => !l.mosty.some(m => !m.odhad && m.osa.some((q, i) => i && [.25, .5, .75].some(f => vDome([o], mezi(m.osa[i - 1], q, f)))))).map(o => o.p);
  return pocty;
}
function sKabinou(osa, d, konec, odhad) {
  const k = osa.at(-1), od = osa.at(-2), v = d ? d.vlevo.map(q => -q) : konec ? [konec[0] - k[0], konec[1] - k[1]] : [k[0] - od[0], k[1] - od[1]], D = Math.hypot(...v) || 1;
  return { osa, smer: [v[0] / D, v[1] / D], prah: d?.prah || 3.3, trup: d?.trup, odhad };
}

const SEDA = 0xc9cccd, TMAVA = 0x4a4f53, KOV = 0x8b9195, SKLO = 0x5f7680, ZLUTA = 0xd8a521, MECH = 0x2b2d30;
// Kresba do dlaždice. Tunel je zblízka i z dálky stejný, schody, kola a zábradlí jen zblízka.
export function kresliMost(m, detail, { bod, barva, teren, pevny }) {
  const troj = (a, b, c, odstin, kod = -1) => { for (const p of [a, b, c]) bod(...p, odstin, kod, 0); };
  const ctyr = (a, b, c, d, odstin, kod) => { troj(a, b, c, odstin, kod); troj(a, c, d, odstin, kod); };
  const B = c => barva(c), kabina = m.osa.at(-1), hlava = m.osa.at(-2), L = vzd(hlava, kabina), u = [(kabina[0] - hlava[0]) / L, (kabina[1] - hlava[1]) / L];
  const yK = teren(...kabina) + m.prah, yH = Math.max(teren(...hlava) + 3.9, yK - .1 * L);
  // Kvádr podél osy a→b: šířka w, podlaha y0 → y1, výška h. Stěny mají okenní pás s příčkami.
  const kvadr = (a, b, w, y0, y1, h, { okna = false, cela = 3, c = SEDA } = {}) => {
    const D = vzd(a, b), d = [(b[0] - a[0]) / D, (b[1] - a[1]) / D], q = (t, s, v) => [a[0] + d[0] * D * t - d[1] * s * w / 2, y0 + (y1 - y0) * t + v, a[1] + d[1] * D * t + d[0] * s * w / 2];
    ctyr(q(0, -1, h), q(0, 1, h), q(1, 1, h), q(1, -1, h), B(0xb9bdbf)); ctyr(q(0, 1, 0), q(0, -1, 0), q(1, -1, 0), q(1, 1, 0), B(TMAVA));
    if (cela & 1) ctyr(q(0, 1, 0), q(0, 1, h), q(0, -1, h), q(0, -1, 0), B(c));
    if (cela & 2) ctyr(q(1, -1, 0), q(1, -1, h), q(1, 1, h), q(1, 1, 0), B(c));
    for (const s of [-1, 1]) {
      const stena = (t0, t1, v0, v1, odstin, ven = 0, kod) => { const k = s * (1 + ven), p = [q(t0, k, v0), q(t1, k, v0), q(t1, k, v1), q(t0, k, v1)]; ctyr(...(s > 0 ? p.reverse() : p), B(odstin), kod); };
      if (!okna) { stena(0, 1, 0, h, c); continue; }
      stena(0, 1, 0, .3 * h, c); stena(0, 1, .3 * h, .78 * h, SKLO, 0, -22); stena(0, 1, .78 * h, h, c);
      const n = Math.max(1, Math.round(D / 1.7));
      if (detail) for (let i = 0; i <= n; i++) stena(Math.max(0, (i - .035) / n), Math.min(1, (i + .035) / n), 0, h, 0xaab0b3, .018);
      if (detail) stena(0, 1, 0, .1, TMAVA, .02);
    }
  };
  const valec = (x, z, r, y0, y1, odstin, n, vrsek) => {
    const k = (i, y) => [x + Math.cos(i * 2 * Math.PI / n) * r, y, z + Math.sin(i * 2 * Math.PI / n) * r];
    for (let i = 0; i < n; i++) { ctyr(k(i + 1, y0), k(i, y0), k(i, y1), k(i + 1, y1), B(odstin)); if (vrsek) { troj(k(i + 1, y1), k(i, y1), [x, y1 + .12, z], B(0xb9bdbf)); troj(k(i, y0), k(i + 1, y0), [x, y0, z], B(TMAVA)); } }
  };
  const naOse = (t, s = 0) => [hlava[0] + u[0] * t - u[1] * s, hlava[1] + u[1] * t + u[0] * s];
  // Pevná chodba od haly k otočné hlavě, po sloupech.
  for (let i = 0; i + 2 < m.osa.length; i++) {
    const [a, b] = [m.osa[i], m.osa[i + 1]], D = vzd(a, b);
    if (D > .8) kvadr(a, b, 2.5, yH, yH, 2.9, { okna: true, cela: 0 });
    for (let t = 9; t < D - 4; t += 12) { const x = a[0] + (b[0] - a[0]) * t / D, z = a[1] + (b[1] - a[1]) * t / D; valec(x, z, .3, teren(x, z) - .3, yH, KOV, detail ? 6 : 4); }
  }
  valec(...hlava, 2.15, yH - .25, yH + 3.05, SEDA, detail ? 14 : 6, true);
  valec(...hlava, .62, teren(...hlava) - .3, yH - .2, KOV, detail ? 10 : 4);
  // Dva díly tunelu zasunuté do sebe, zadní je užší.
  const y = t => yH + (yK - yH) * Math.min(1, t / (L - 1.4)), pul = Math.max(4, .56 * L);
  kvadr(naOse(1.7), naOse(pul), 2.05, y(1.7) + .12, y(pul) + .12, 2.5, { okna: true, cela: 0 });
  kvadr(naOse(pul - 1.3), naOse(L - 1.2), 2.5, y(pul - 1.3), y(L - 1.2), 2.85, { okna: true });
  // Kabina natočená k letadlu a měch, který se přitiskne kolem dveří.
  const [sx, sz] = m.smer, K = (o, s, v) => [kabina[0] + sx * o - sz * s, yK + v, kabina[1] + sz * o + sx * s], k2 = (o, s = 0) => { const q = K(o, s, 0); return [q[0], q[2]]; };
  valec(...kabina, 1.75, yK - .2, yK + 2.95, SEDA, detail ? 12 : 6, true);
  kvadr(k2(-.2), k2(1.35), 3.1, yK - .12, yK - .12, 2.95, { c: 0xd5d8d9 });
  // Skládaný měch se přitiskne na oblý trup, nahoře proto sahá dál než u podlahy.
  const V = 2.3, dosah = v => m.trup ? Math.min(3.5, m.trup[0] + 2.34 - Math.sqrt(Math.max(0, m.trup[0] ** 2 - (v - m.trup[1]) ** 2))) : 1.75;
  for (const [a, b] of [[[1.38, 0], [1.38, V]], [[-1.38, V], [-1.38, 0]], [[1.38, V], [-1.38, V]]]) for (let i = 0; i < 4; i++) {
    const q = (f, p, k) => K(1.35 + (dosah(p[1]) - 1.35) * f, p[0] * k, p[1] * (p[1] ? k : 1)), r = 1.06, f = i / 4;
    if (!detail) { if (!i) { const p = [q(0, a, 1), q(1, a, 1), q(1, b, 1), q(0, b, 1)]; ctyr(...p, B(MECH)); ctyr(...p.reverse(), B(MECH)); } continue; }
    for (const [c0, c1, k0, k1, c] of [[f, f + .125, 1, r, MECH], [f + .125, f + .25, r, 1, 0x3b3d41]]) { ctyr(q(c0, a, k0), q(c1, a, k1), q(c1, b, k1), q(c0, b, k0), B(c)); ctyr(q(c0, b, k0), q(c1, b, k1), q(c1, a, k1), q(c0, a, k0), B(c)); }
  }
  ctyr(K(1.35, -1.5, -.04), K(1.35, 1.5, -.04), K(dosah(0) - .1, 1.5, -.04), K(dosah(0) - .1, -1.5, -.04), B(ZLUTA));
  // Zvedací portál s koly nese přední díl.
  const kolo = Math.max(pul + 1, L - 5.2), yT = y(kolo), P = (t, s, v) => { const q = naOse(t, s); return [q[0], teren(...naOse(kolo)) + v, q[1]]; }, yZ = teren(...naOse(kolo)), hKol = yT - yZ;
  const hranol = (t, s, wt, ws, v0, v1, c) => {
    const r = [[-wt, -ws], [wt, -ws], [wt, ws], [-wt, ws]].map(([a, b]) => [t + a, s + b]);
    for (let i = 0; i < 4; i++) { const [a, b] = [r[i], r[(i + 1) % 4]]; ctyr(P(...b, v0), P(...a, v0), P(...a, v1), P(...b, v1), B(c)); }
    ctyr(P(...r[3], v1), P(...r[2], v1), P(...r[1], v1), P(...r[0], v1), B(c));
  };
  for (const s of [-1.62, 1.62]) hranol(kolo, s, .17, .17, .55, hKol + 2.6, 0xa7adb0);
  if (detail) hranol(kolo, 0, .2, 1.8, Math.max(.8, hKol - .5), hKol - .12, KOV);
  hranol(kolo, 0, .3, 1.9, .42, .78, ZLUTA);
  pevny?.push({ x: hlava[0], z: hlava[1], r: .75, y: teren(...hlava), h: yH - teren(...hlava) });
  for (const s of [-1.62, 1.62]) { const [x, z] = naOse(kolo, s); pevny?.push({ x, z, r: .5, y: yZ, h: hKol }); }
  for (let t = 1.5; t < L; t += 2) { const [x, z] = naOse(t); pevny?.push({ x, z, r: 1.15, y: y(t) - .1, h: 2.9 }); }
  if (!detail) return;
  for (const s of [-1.05, 1.05]) for (const strana of [-1, 1]) {
    const n = 12, k = (i, r, o) => P(kolo + Math.cos(i * 2 * Math.PI / n) * r, s + strana * o, .5 + Math.sin(i * 2 * Math.PI / n) * r);
    for (let i = 0; i < n; i++) {
      const [a, b, c] = [k(i, .5, .2), k(i + 1, .5, .2), k(i, 0, .2)];
      strana > 0 ? troj(a, b, c, B(0x1d1e20)) : troj(b, a, c, B(0x1d1e20));
      if (strana > 0) ctyr(k(i, .5, .2), k(i, .5, -.2), k(i + 1, .5, -.2), k(i + 1, .5, .2), B(0x232426));
    }
  }
  // Služební schody z kabiny dolů na plochu.
  const st = 1.62, schodu = Math.max(6, Math.round(m.prah / .24)), bok = u[0] * sz - u[1] * sx > 0 ? -1 : 1, zac = naOse(L - 1.6, bok * st), dolu = m.prah * 1.15;
  const S = (t, s, v) => [zac[0] - u[0] * t - u[1] * bok * s, v, zac[1] - u[1] * t + u[0] * bok * s], yS = t => yK - m.prah * t / dolu;
  for (let i = 0; i < schodu; i++) {
    const t = dolu * i / schodu, t1 = dolu * (i + .8) / schodu, v = yS(dolu * (i + .5) / schodu), p = [S(t, 0, v), S(t1, 0, v), S(t1, .95, v), S(t, .95, v)];
    ctyr(...p, B(KOV)); ctyr(...[...p].reverse(), B(KOV));
  }
  for (const s of [0, .95]) for (const [v0, v1] of [[-.14, .1], [.95, 1.02], [.5, .54]]) {
    const p = [S(0, s, yS(0) + v0), S(dolu, s, yS(dolu) + v0), S(dolu, s, yS(dolu) + v1), S(0, s, yS(0) + v1)];
    ctyr(...p, B(v0 < 0 ? TMAVA : ZLUTA)); ctyr(...[...p].reverse(), B(v0 < 0 ? TMAVA : ZLUTA));
  }
  for (const s of [0, .95]) for (let t = 0; t <= dolu; t += dolu / 4) { const p = [S(t, s, yS(t)), S(t + .05, s, yS(t)), S(t + .05, s, yS(t) + 1), S(t, s, yS(t) + 1)]; ctyr(...p, B(ZLUTA)); ctyr(...[...p].reverse(), B(ZLUTA)); }
}
// Chodba z mapy na sloupech: obrys, jakou má v mapě, jen zvednutý nad plochu.
export function kresliChodbu(p, detail, { bod, barva, teren, trojuhelniky }) {
  let plocha = 0;
  p.forEach(([x, z], i) => { const [a, b] = p[(i + 1) % p.length]; plocha += x * b - a * z; });
  const kruh = plocha > 0 ? p : [...p].reverse(), y = Math.max(...p.map(q => teren(...q))) + 3.85, h = 2.95, B = c => barva(c);
  const ctyr = (a, b, c, d, odstin, kod = -1) => { for (const q of [a, b, c, a, c, d]) bod(...q, odstin, kod, 0); };
  kruh.forEach((a, i) => {
    const b = kruh[(i + 1) % kruh.length], D = vzd(a, b), pas = (v0, v1, c, kod, t0 = 0, t1 = 1, ven = 0) => {
      const n = [(b[1] - a[1]) / D * ven, -(b[0] - a[0]) / D * ven], q = (t, v) => [a[0] + (b[0] - a[0]) * t + n[0], y + v, a[1] + (b[1] - a[1]) * t + n[1]];
      ctyr(q(t1, v0), q(t0, v0), q(t0, v1), q(t1, v1), B(c), kod);
    };
    if (D < .2) return;
    pas(0, .9, SEDA); pas(.9, 2.3, SKLO, -22); pas(2.3, h, SEDA);
    if (detail) { const n = Math.max(1, Math.round(D / 1.8)); for (let j = 0; j <= n; j++) pas(0, h, 0xaab0b3, -1, Math.max(0, (j - .035) / n), Math.min(1, (j + .035) / n), .02); }
    if (D > 5) for (const t of D > 14 ? [.25, .75] : [.5]) {
      const x = a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / D * .5, z = a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / D * .5, y0 = teren(x, z) - .3, r = .22, q = (i, v) => [x + [r, r, -r, -r][i & 3], v, z + [-r, r, r, -r][i & 3]];
      for (let j = 0; j < 4; j++) ctyr(q(j + 1, y0), q(j, y0), q(j, y), q(j + 1, y), B(KOV));
    }
  });
  for (const t of trojuhelniky(p)) { const [a, b, c] = t, nahoru = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0, v = nahoru ? [a, b, c] : [a, c, b]; for (const q of v) bod(q[0], y + h, q[1], B(0xb9bdbf), -1, 0); for (const q of [...v].reverse()) bod(q[0], y, q[1], B(TMAVA), -1, 0); }
}
