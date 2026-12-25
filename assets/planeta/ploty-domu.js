// Zdi, ploty a živé ploty kolem domů. Hranice pozemků odhadne pozemky.js, druh plotu zvyklosti
// země (ploty-zeme.js). Každý plot má do ulice branku nebo vrata, aby se k domu dalo dojít.
import { generator, klicMista, omez, uvnitr } from './prostor.js?v=bfd31c0c';
import { typ } from './ctvrt.js?v=bfd31c0c';
import { podilyUlic } from './ulice-kraje.js?v=bfd31c0c';
import { rozdelPozemky } from './pozemky.js?v=bfd31c0c';
import { zvykPlotu, vyberPlot, druhyPlotu } from './ploty-zeme.js?v=bfd31c0c';
import { vjezdyDomu, PRICKA } from './vjezdy.js?v=bfd31c0c';

const DIL = 256, KUS = 5, U_ZDI = .55, ZATKA = 1.7;
const rodinne = new Set([typ.omitka, typ.cihla, typ.drevo, typ.veranda, typ.hlineny, typ.posuvne, typ.radovy, typ.vila,
  typ.okenice, typ.statek, typ.zdeny, typ.dvorec, typ.bungalov, typ.novy, typ.prosty]);
// Zeď a plný plot jsou neprůhledné. Těsně před okny by nikdo takový nepostavil.
const plne = new Set(['omitka', 'tvarnice', 'cihla', 'hlina', 'kamen', 'dilce', 'plech', 'vlnity', 'prkna', 'lamely', 'rakos']);

// Obydlí s vlastním pozemkem. Činžáky, úřady, haly ani obchodní domy vlastní plot do ulice nemají.
export function maPozemek({ d, S }) {
  return S >= 24 && S <= 450 && d.vyska >= 2 && d.vyska <= 11.8 && rodinne.has(d.arch) && !d.zed && !d.clanek && !d.svatyne &&
    !d.obchodniDum && !d.bytovy && !d.rada && !d.sklenik && !d.sportovniHala && !d.pamatka;
}

// Odečte od volných úseků jeden interval.
const odecti = (volne, [a, b]) => volne.flatMap(([s, t]) => b <= s || a >= t ? [[s, t]] : [[s, a], [b, t]].filter(([s, t]) => t - s > .02));

// Kde úsečka prochází domem nebo se táhne těsně podél jeho zdi. Vpředu a vzadu může být jiný odstup.
function uDomu(volne, l, p, vlevo, vpravo) {
  const n = p.length, pruseky = [];
  let podel;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const x = p[j][0] - l.ax, z = p[j][1] - l.az, u = p[i][0] - l.ax, v = p[i][1] - l.az;
    const s = x * l.ux + z * l.uz, t = u * l.ux + v * l.uz, a = x * l.uz - z * l.ux, b = u * l.uz - v * l.ux;
    if (a > 0 !== b > 0) pruseky.push(s + (t - s) * a / (a - b));
    if (Math.min(a, b) > -vpravo && Math.max(a, b) < vlevo && Math.abs(a - b) < .3 * Math.abs(t - s) && Math.abs(t - s) > 2.2)
      (podel ??= []).push([Math.min(s, t) - .05, Math.max(s, t) + .05]);
  }
  pruseky.sort((a, b) => a - b);
  for (let i = 1; i < pruseky.length; i += 2) volne = odecti(volne, [pruseky[i - 1], pruseky[i]]);
  for (const u of podel || []) volne = odecti(volne, u);
  return volne;
}

export function plotyDomu({ data, domy, cesty, profil, teren, voda, obraz, body, zabrano }) {
  const stat = profil.stat || profil.odhadJizdy, sucho = profil.pas === 'sucho', zvyk = zvykPlotu(stat, sucho);
  // Dvůr za zdí mívá vrata i tam, kde k domu nevede zpevněný vjezd. Tabulka počítá HDP ve statisících dolarů.
  const bohatstvi = 100 * (podilyUlic(stat)?.[6] ?? .2), sVraty = zvyk.dvur ? .7 * omez(.25 + .55 * Math.log10(bohatstvi / 2), .2, .92) : 0;
  const pole = (x, z) => Math.floor(x / 64) * 1024 + Math.floor(z / 64);
  const bloky = new Map(), dily = new Map(), bezPlotu = [...(data.bezPlotu || []).map(p => ({ p })),
    ...(data.hriste || []).filter(b => b.typ !== 'playground' || b.plot), ...(data.parkoviste || [])];
  for (const b of bezPlotu) if (b.x0 === undefined) for (const [x, z] of b.p) {
    b.x0 = Math.min(b.x0 ?? x, x); b.x1 = Math.max(b.x1 ?? x, x); b.z0 = Math.min(b.z0 ?? z, z); b.z1 = Math.max(b.z1 ?? z, z);
  }
  // Zaparkovaná auta na vyznačených místech plot neprotne.
  const auta = new Map();
  for (const s of data.stani || []) {
    const c = pole(s.x, s.z);
    (auta.get(c) || auta.set(c, []).get(c)).push(s);
  }
  // Hřiště a parkoviště po stejných čtvercích, ať je každá čára nehledá všechna.
  const plochy = new Map();
  for (const b of bezPlotu) for (let i = Math.floor((b.x0 - 1.5) / 64); i <= Math.floor((b.x1 + 1.5) / 64); i++) for (let j = Math.floor((b.z0 - 1.5) / 64); j <= Math.floor((b.z1 + 1.5) / 64); j++)
    (plochy.get(i * 1024 + j) || plochy.set(i * 1024 + j, []).get(i * 1024 + j)).push(b);
  const start = data.posunSveta?.[0] || data.posunSveta?.[1] ? undefined : data.spawn;
  // V některých zemích se zahrady neplotí skoro nikdy.
  const obvykle = [...zvyk.predni, ...zvyk.zadni].some(q => q.druh !== 'nic');
  let deleni;
  const priprav = () => deleni ??= rozdelPozemky({ domy, cesty, vhodny:maPozemek, dvur:zvyk.dvur, odstup:zvyk.odstup });

  // Kde ploty zakreslili lidé, odhad nepřidáváme. Rozhoduje, kolik metrů jich v okolí připadá na dům.
  const zmereno = new Map(), mapa = new Map();
  for (const { p, druh } of data.ploty || []) if (druh !== 'quay' && druh !== 'retaining_wall') for (let i = 1; i < p.length; i++) {
    const [x, z] = p[i - 1], dx = p[i][0] - x, dz = p[i][1] - z, len = Math.hypot(dx, dz), n = Math.ceil(len / 8);
    for (let k = 0; k < n; k++) {
      const c = pole(x + dx * (k + .5) / n, z + dz * (k + .5) / n), u = { x, z, ux:dx / len, uz:dz / len, len };
      zmereno.set(c, (zmereno.get(c) || 0) + len / n);
      const m = mapa.get(c) || mapa.set(c, new Map()).get(c);
      m.set(p[i], u);
    }
  }
  const zakresleno = (x, z) => {
    if (!zmereno.size) return false;
    let metru = 0, domu = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const c = pole(x + 64 * i, z + 64 * j);
      metru += zmereno.get(c) || 0;
      domu += pocty.get(c) || 0;
    }
    return metru > 60 && metru > 9 * domu;
  };
  // Přetíná spojnice dvou bodů plot, který je v mapě?
  const plotVMape = ([ax, az], [bx, bz]) => {
    if (!zmereno.size) return false;
    const u = bx - ax, v = bz - az;
    for (const k of new Set([pole(ax, az), pole((ax + bx) / 2, (az + bz) / 2), pole(bx, bz)])) for (const q of mapa.get(k)?.values() || []) {
      const D = u * q.uz - v * q.ux, X = q.x - ax, Z = q.z - az;
      if (Math.abs(D) < 1e-6) continue;
      const s = (X * q.uz - Z * q.ux) / D, t = (X * v - Z * u) / D;
      if (s > 0 && s < 1 && t > 0 && t < q.len) return true;
    }
    return false;
  };
  const vjezdy = vjezdyDomu({ data, stat, cesty, deleni:priprav, obraz, teren, voda, pricka:!!zvyk.pricka, body, plot:plotVMape, zabrano });
  const pocty = new Map();
  if (zmereno.size) for (const d of domy) if (d.vyska <= 11.8) {
    const c = pole((d.x0 + d.x1) / 2, (d.z0 + d.z1) / 2);
    pocty.set(c, (pocty.get(c) || 0) + 1);
  }

  function vOkoli(sit, x0, z0, x1, z1) {
    const ven = new Set();
    for (let i = Math.floor(x0 / 64); i <= Math.floor(x1 / 64); i++) for (let j = Math.floor(z0 / 64); j <= Math.floor(z1 / 64); j++)
      for (const b of sit.get(i * 1024 + j) || []) ven.add(b);
    return ven;
  }

  function zarid(P) {
    const { d, q } = P, los = generator(['ploty', Math.round((d.styl || 0) * 1e7), Math.round(10 * P.S)]);
    // Sousedé se napodobují, ve čtvrti proto část plotů vychází stejně.
    const ctvrt = generator(['ctvrt', ...klicMista(data, q.x, q.z, 150)]), [a, b, c, e] = [ctvrt(), ctvrt(), ctvrt(), ctvrt()];
    const jako = los() < .42, h = los();
    P.predni = vyberPlot(zvyk.predni, jako ? a : los(), .3 * b + .7 * h);
    P.zadni = zvyk.kolem ? P.predni : vyberPlot(zvyk.zadni, los() < .42 ? c : los(), .3 * e + .7 * los());
    P.los = los;
    P.barva = { styl:d.odstin ?? d.styl ?? .5, dum:d, los:los() };
    // Krámek v přízemí musí být z ulice přístupný.
    if (d.obchody?.length || d.prodejna) P.predni = { druh:'nic', h:0 };
  }

  function sloh(l) {
    const { A, B, osa } = l;
    if (osa) {
      if (/^(rail|motorway)/.test(osa.t.trida)) return A.zadni;
      return l.predni || zvyk.kolem ? A.predni : A.predni.druh !== 'nic' && A.los() < .5 ? A.predni : A.zadni;
    }
    const kdo = l.majitel = B && (B.d.styl || 0) < (A.d.styl || 0) ? B : A;
    if (!l.predni || zvyk.kolem) return kdo.zadni;
    // Mezi dvěma předzahrádkami bývá nízký plůtek, kde se plotí i do ulice.
    if (kdo.predni.druh === 'nic' || kdo.los() < .35) return { druh:'nic' };
    const h = Math.min(kdo.zadni.h, kdo.predni.h + .1);
    return plne.has(kdo.zadni.druh) && h < 1.4 ? kdo.predni : { druh:kdo.zadni.druh, h };
  }

  // Volné části linie: mimo domy, vodu, hřiště, parkoviště a ploty, které už v mapě jsou.
  function volneUseky(l, druh) {
    let volne = [[0, l.len]];
    const plny = plne.has(druh), { ax, az, ux, uz, len } = l, bx = ax + ux * len, bz = az + uz * len;
    const x0 = Math.min(ax, bx) - 1.5, x1 = Math.max(ax, bx) + 1.5, z0 = Math.min(az, bz) - 1.5, z1 = Math.max(az, bz) + 1.5;
    // Vlastní dům od uliční zdi dál, od sousedovy zdi stačí, aby neležela přímo na ní.
    const dum = l.osa ? (l.A.q.x - ax) * uz - (l.A.q.z - az) * ux > 0 : undefined;
    for (const d of deleni.domyU(x0, z0, x1, z1)) {
      if (d.x0 > x1 || d.x1 < x0 || d.z0 > z1 || d.z1 < z0) continue;
      const k = plny && l.osa && !l.pricka ? 1.15 : U_ZDI;
      volne = uDomu(volne, l, d.p, dum ? k : U_ZDI, dum === false ? k : U_ZDI);
      if (!volne.length) return volne;
    }
    if (plochy.size) for (const b of vOkoli(plochy, x0, z0, x1, z1)) {
      if (b.x0 > x1 || b.x1 < x0 || b.z0 > z1 || b.z1 < z0) continue;
      const n = Math.ceil(len / 1.2);
      for (let i = 0; i < n; i++) if (uvnitr(b.p, ax + ux * len * (i + .5) / n, az + uz * len * (i + .5) / n)) volne = odecti(volne, [len * i / n, len * (i + 1) / n]);
    }
    if (zmereno.size) {
      const vedle = new Set();
      for (let t = 0; t <= len + 32; t += 32) for (const u of mapa.get(pole(ax + ux * Math.min(t, len), az + uz * Math.min(t, len)))?.values() || []) vedle.add(u);
      for (const u of vedle) {
        if (Math.abs(u.ux * ux + u.uz * uz) < .9) continue;
        const s = (u.x - ax) * ux + (u.z - az) * uz, t = s + u.len * (u.ux * ux + u.uz * uz), od = Math.abs((u.x + u.ux * u.len / 2 - ax) * uz - (u.z + u.uz * u.len / 2 - az) * ux);
        if (od < 2.6) volne = odecti(volne, [Math.min(s, t) - .3, Math.max(s, t) + .3]);
      }
    }
    if (auta.size) for (let i = Math.floor((x0 - 3) / 64); i <= Math.floor((x1 + 3) / 64); i++) for (let j = Math.floor((z0 - 3) / 64); j <= Math.floor((z1 + 3) / 64); j++)
      for (const s of auta.get(i * 1024 + j) || []) {
        // Úsečka v souřadnicích auta, délka 5,2 m a šířka 2,2 m i s rezervou.
        const X = ax - s.x, Z = az - s.z, p = X * s.dx + Z * s.dz, q = X * s.dz - Z * s.dx, u = ux * s.dx + uz * s.dz, v = ux * s.dz - uz * s.dx;
        const pas = (h, k, r) => Math.abs(k) < 1e-6 ? Math.abs(h) < r ? [-Infinity, Infinity] : [1, 0] : [(-r * Math.sign(k) - h) / k, (r * Math.sign(k) - h) / k];
        const [a, b] = pas(p, u, 2.7), [c, d] = pas(q, v, 1.15);
        if (Math.min(b, d) > Math.max(a, c)) volne = odecti(volne, [Math.max(a, c), Math.min(b, d)]);
      }
    if (start) {
      const t = (start[0] - ax) * ux + (start[1] - az) * uz, d = Math.abs((start[0] - ax) * uz - (start[1] - az) * ux);
      if (d < ZATKA) volne = odecti(volne, [t - ZATKA, t + ZATKA]);
    }
    if (voda) {
      const n = Math.ceil(len / 3);
      for (let i = 0; i < n; i++) if (voda(ax + ux * len * (i + .5) / n, az + uz * len * (i + .5) / n) > 0) volne = odecti(volne, [len * i / n, len * (i + 1) / n]);
    }
    return volne;
  }

  // Kudy vede vjezd, tam plot není. Interval měříme podél linie.
  function mimoVjezd(l) {
    const V = l.A.vjezd, { nx, nz } = l.A.celo, tx = -nz, tz = nx, k = l.ux * tx + l.uz * tz;
    if (Math.abs(k) < .3) return;
    const u = l.ax * tx + l.az * tz - l.A.q.x * tx - l.A.q.z * tz, a = (V.u - V.W / 2 - u) / k, b = (V.u + V.W / 2 - u) / k;
    l.volne = odecti(l.volne, [Math.min(a, b) - .04, Math.max(a, b) + .04]);
  }

  // Vjezd a branka v uliční linii pozemku. Branka je naproti dveřím, vrata tam, kudy vede vjezd.
  function brany(P, linie) {
    const { nx, nz } = P.celo, { q, vjezd:V } = P, tx = -nz, tz = nx;
    if (V) {
      for (const l of linie) mimoVjezd(l);
      const [[bx, bz], [ax, az]] = V.rohy.slice(2);
      P.vjezdy = [{ ax, az, bx, bz }];
    }
    const useky = linie.flatMap(l => l.volne.map(([a, b]) => {
      const u = x => (l.ax + l.ux * x) * tx + (l.az + l.uz * x) * tz;
      return { l, a, b, u:u(a), v:u(b) };
    }));
    if (!useky.length) return;
    const stred = q.x * tx + q.z * tz, pul = Math.abs(q.a * tx + q.b * tz) > .7 ? q.r : q.s;
    const od = Math.min(...useky.map(s => Math.min(s.u, s.v))), po = Math.max(...useky.map(s => Math.max(s.u, s.v)));
    const los = P.los, vlozit = (cil, sirka, druh) => {
      let nej = Infinity, kam;
      for (const s of useky) if (s.b - s.a > sirka + .5) {
        const k = Math.abs(s.v - s.u) / (s.b - s.a), smer = Math.sign(s.v - s.u) || 1;
        if (k < .5) continue;
        const t = omez(s.a + (cil - s.u) * smer / k, s.a + sirka / 2 + .25, s.b - sirka / 2 - .25), o = Math.abs(s.u + (t - s.a) * k * smer - cil);
        if (o < nej) { nej = o; kam = { s, t }; }
      }
      if (!kam) return;
      const { s, t } = kam, i = useky.indexOf(s);
      let a = t - sirka / 2, b = t + sirka / 2;
      // Úzkou mezeru mezi domy zavře branka celou, vedle ní by zbyl jen pahýl plotu.
      if (a - s.a < .75) a = s.a;
      if (s.b - b < .75) b = s.b;
      (s.l.brany ??= []).push({ a, b, druh:b - a > 1.9 ? 'vrata' : druh });
      const bod = x => s.u + (s.v - s.u) * (x - s.a) / (s.b - s.a);
      useky.splice(i, 1, { ...s, b:a, v:bod(a) }, { ...s, a:b, u:bod(b) });
      return true;
    };
    // Kde příjezd k domu už v mapě je, dostane vrata mezera, kterou v linii nechal.
    const razene = [...useky].sort((a, b) => Math.min(a.u, a.v) - Math.min(b.u, b.v));
    let vjezd = !!V;
    if (!V) for (let i = 1; i < razene.length; i++) {
      const A = razene[i - 1], B = razene[i], w = Math.min(B.u, B.v) - Math.max(A.u, A.v);
      if (w < 2.2 || w > 6 || A.l.osa !== B.l.osa) continue;
      const p = A.v > A.u ? A.b : A.a, r = B.v > B.u ? B.a : B.b;
      (P.vjezdy ??= []).push({ ax:A.l.ax + A.l.ux * p, az:A.l.az + A.l.uz * p, bx:B.l.ax + B.l.ux * r, bz:B.l.az + B.l.uz * r });
      vjezd = true;
    }
    const L = stred - pul - od, R = po - stred - pul, sirsi = Math.max(L, R);
    if (!vjezd && po - od > 8.5 && los() < sVraty) {
      const cil = sirsi > 2.6 ? (L > R ? od + L / 2 : po - R / 2) : stred + (los() < .5 ? -1 : 1) * pul * .55;
      vjezd = vlozit(cil, 2.9 + .7 * los(), 'vrata');
    }
    vlozit(stred + (los() - .5) * pul * .9, 1.1 + .15 * los(), 'branka');
  }

  function blok(cislo) {
    if (bloky.has(cislo)) return bloky.get(cislo);
    const { pozemky, linie } = priprav().spocti(cislo), kusy = [], ulicni = new Map();
    bloky.set(cislo, kusy);
    vjezdy.blok(cislo);
    if (!obvykle || !pozemky.some(P => P.oploceny)) return kusy;
    for (const P of pozemky) if (P.oploceny) {
      P.zakresleny = zakresleno(P.q.x, P.q.z);
      zarid(P);
    }
    const pridej = l => {
      l.len = Math.hypot(l.bx - l.ax, l.bz - l.az);
      if (l.len < .4 || l.A.zakresleny) return;
      l.ux = (l.bx - l.ax) / l.len; l.uz = (l.bz - l.az) / l.len;
      l.sloh ??= sloh(l);
      l.majitel ??= l.A;
      if (l.sloh.druh === 'nic') return;
      l.volne = volneUseky(l, l.sloh.druh);
      if (!l.volne.length) return;
      const { A } = l;
      if (l.osa && A.celo && (l.predni || zvyk.kolem) && Math.abs(l.ux * A.celo.nx + l.uz * A.celo.nz) < .7) (ulicni.get(A) || ulicni.set(A, []).get(A)).push(l);
      // Dvůr uvnitř bloku má vchod aspoň od souseda.
      else if (!A.celo && !l.pricka && l.len > 2.4 && !(A.vchod?.len > l.len)) A.vchod = l;
      return true;
    };
    const hotove = linie.filter(pridej);
    // Dům na trávníku má zahradu vzadu. Od ulice ji zavírá krátký plot s brankou vedle domu.
    if (zvyk.pricka) for (const P of pozemky) if (P.oploceny && P.celo && P.zadni.druh !== 'nic' && !P.zakresleny) {
      const { nx, nz, kam } = P.celo, c = kam - PRICKA, l = { A:P, predni:false, pricka:true, sloh:P.zadni };
      const u = primkou(P.p, nx, nz, c);
      if (!u) continue;
      [l.ax, l.az, l.bx, l.bz] = u;
      if (!pridej(l)) continue;
      if (P.vjezd?.konec < -PRICKA) mimoVjezd(l);
      if (!l.volne.length) continue;
      const nejsirsi = l.volne.reduce((a, b) => b[1] - b[0] > a[1] - a[0] ? b : a), t = (nejsirsi[0] + nejsirsi[1]) / 2;
      // Úsek přes celou šířku zahrady není příčka, tam dům do řezu nezasahuje.
      if (nejsirsi[1] - nejsirsi[0] > 9) continue;
      if (nejsirsi[1] - nejsirsi[0] > 1.5) l.brany = [{ a:t - .5, b:t + .5, druh:'branka' }];
      hotove.push(l);
    }
    for (const [P, L] of ulicni) brany(P, L);
    for (const P of pozemky) if (P.vchod) {
      const [a, b] = P.vchod.volne.reduce((a, b) => b[1] - b[0] > a[1] - a[0] ? b : a), t = (a + b) / 2;
      if (b - a > 1.6) (P.vchod.brany ??= []).push({ a:t - .55, b:t + .55, druh:'branka' });
    }
    for (const P of pozemky) if (P.oploceny && !P.zakresleny && P.predni.druh !== 'nic') for (const d of P.domy) d.predzahradka = true;
    for (const l of hotove) rozsekej(l, kusy);
    for (const [P] of ulicni) for (const v of P.vjezdy || []) if (P.los() < zvyk.vrata) brana(P, v, 'vrata', kusy, true);
    const zbylo = bezPahylu(kusy);
    bloky.set(cislo, zbylo);
    return zbylo;
  }

  // Pár metrů plotu má smysl jen mezi dvěma domy nebo ploty. Jinde z něj zbyl pahýl u rohu domu.
  function bezPahylu(kusy) {
    const NEJKRATSI = 3.2, uzly = new Map(), skupina = kusy.map((_, i) => i);
    const kdo = i => { while (skupina[i] !== i) i = skupina[i] = skupina[skupina[i]]; return i; };
    // Kusy jedné čáry na sebe navazují, sousedy hledáme jen na jejích koncích.
    const uzel = (u, v) => u * 65536 + v;
    kusy.forEach((q, i) => {
      if (q.navazuje) skupina[kdo(i)] = kdo(i - 1);
      for (const [x, z] of [q.a, q.b]) {
        const k = uzel(Math.round(x * 2), Math.round(z * 2)), c = { x, z, i }, u = uzly.get(k);
        if (u) u.push(c); else uzly.set(k, [c]);
      }
    });
    kusy.forEach((q, i) => { for (const [ma, [x, z]] of [[!q.navazuje, q.a], [!kusy[i + 1]?.navazuje, q.b]]) if (ma) {
      const u = Math.round(x * 2), v = Math.round(z * 2);
      for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) for (const c of uzly.get(uzel(u + j, v + k)) || [])
        if ((c.x - x) ** 2 + (c.z - z) ** 2 < .16) skupina[kdo(c.i)] = kdo(i);
    } });
    const delky = new Map(), clenove = new Map();
    kusy.forEach((q, i) => {
      const k = kdo(i);
      delky.set(k, (delky.get(k) || 0) + Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]));
      (clenove.get(k) || clenove.set(k, []).get(k)).push(q);
    });
    const kratke = new Set([...delky].filter(([, d]) => d < NEJKRATSI).map(([k]) => k));
    if (!kratke.size) return kusy;
    const kUsecce = (x, z, [a, b], [c, d]) => {
      const u = c - a, v = d - b, t = omez(((x - a) * u + (z - b) * v) / (u * u + v * v || 1), 0, 1);
      return Math.hypot(x - a - t * u, z - b - t * v);
    };
    const opora = (x, z, k) => {
      for (const d of deleni.domyU(x - 1, z - 1, x + 1, z + 1)) if (d.p.some((a, i) => kUsecce(x, z, a, d.p[(i + 1) % d.p.length]) < U_ZDI + .3)) return d;
      const i = kusy.findIndex((q, i) => Math.abs(q.a[0] - x) < 8 && Math.abs(q.a[1] - z) < 8 && kdo(i) !== k && kUsecce(x, z, q.a, q.b) < .4);
      return i < 0 ? undefined : kdo(i);
    };
    for (const k of kratke) {
      const L = clenove.get(k), konce = L.flatMap(q => [q.a, q.b]).filter((a, i, vse) => vse.every((b, j) => i === j || Math.hypot(a[0] - b[0], a[1] - b[1]) > .4));
      const opory = new Set(konce.map(([x, z]) => opora(x, z, k)));
      if (opory.size > 1 && !opory.has(undefined)) kratke.delete(k);
    }
    return kusy.filter((_, i) => !kratke.has(kdo(i)));
  }

  // Průsečík konvexní buňky s přímkou n·x=c.
  function primkou(p, nx, nz, c) {
    const body = [];
    for (let i = 0; i < p.length; i++) {
      const A = p[i], B = p[(i + 1) % p.length], s = A[0] * nx + A[1] * nz - c, t = B[0] * nx + B[1] * nz - c;
      if (s > 0 !== t > 0) body.push(A[0] + (B[0] - A[0]) * s / (s - t), A[1] + (B[1] - A[1]) * s / (s - t));
    }
    return body.length === 4 ? body : undefined;
  }

  function brana(P, { ax, az, bx, bz }, druh, kusy, sloupky) {
    const y0 = teren(ax, az), y1 = teren(bx, bz), w = Math.hypot(bx - ax, bz - az);
    if (y0 <= .05 || y1 <= .05 || w < .7 || Math.abs(y1 - y0) > .25 * w) return;
    const { celo } = P, otevrena = P.los() < (druh === 'branka' ? .16 : .1);
    kusy.push({ a:[ax, az], b:[bx, bz], y0, y1, druh, sloh:P.predni.druh === 'nic' ? P.zadni.druh : P.predni.druh, h:P.predni.h || P.zadni.h, w,
      barva:P.barva, otevrena, dovnitr:celo ? [-celo.nx, -celo.nz] : undefined, sloupek0:sloupky, sloupek1:sloupky });
  }

  function rozsekej(l, kusy) {
    const { ax, az, ux, uz, sloh:{ druh, h }, majitel } = l, bod = t => [ax + ux * t, az + uz * t];
    const brany = (l.brany || []).filter(g => l.volne.some(([a, b]) => g.a > a - .01 && g.b < b + .01));
    let volne = l.volne;
    const uvnitr = Math.sign((majitel.q.x - ax) * uz - (majitel.q.z - az) * ux) || 1;
    for (const g of brany) {
      volne = odecti(volne, [g.a, g.b]);
      const [x0, z0] = bod(g.a), [x1, z1] = bod(g.b), zavrena = majitel.los() < (g.druh === 'branka' ? zvyk.branka : zvyk.vrata);
      if (zavrena || l.pricka) brana(majitel, { ax:x0, az:z0, bx:x1, bz:z1 }, g.druh, kusy);
    }
    for (const [a, b] of volne) {
      if (b - a < .35) continue;
      const n = Math.ceil((b - a) / KUS), y = [], uBrany = t => brany.some(g => Math.abs(g.a - t) < .03 || Math.abs(g.b - t) < .03);
      for (let i = 0; i <= n; i++) y.push(teren(...bod(a + (b - a) * i / n)));
      let navazuje = false;
      for (let i = 0; i < n; i++) {
        const s = a + (b - a) * i / n, t = a + (b - a) * (i + 1) / n;
        if (y[i] <= .05 || y[i + 1] <= .05 || Math.abs(y[i] - y[i + 1]) > .8 * (t - s) + .35) { navazuje = false; continue; }
        kusy.push({ a:bod(s), b:bod(t), y0:y[i], y1:y[i + 1], druh, h, barva:majitel.barva, prubeh:s, navazuje, dalsi:i < n - 1,
          sloupek0:!i && uBrany(s), sloupek1:i === n - 1 && uBrany(t), uvnitr, linie:l });
        navazuje = true;
      }
    }
  }

  return {
    // Kusy plotů v jednom díle krajiny. Spočítají se, až když je díl potřeba.
    dil(a, b) {
      const k = a * 1000 + b;
      if (dily.has(k)) return dily.get(k);
      const x0 = a * DIL, z0 = b * DIL, ven = [];
      for (const cislo of priprav().kolem(x0, z0, x0 + DIL, z0 + DIL)) for (const q of blok(cislo)) {
        const x = (q.a[0] + q.b[0]) / 2, z = (q.a[1] + q.b[1]) / 2;
        if (Math.floor(x / DIL) === a && Math.floor(z / DIL) === b) ven.push(q);
      }
      dily.set(k, ven);
      return ven;
    },
    // Uliční hranice zahrad. Odhadnuté parkování za chodníkem do nich nepatří, ani když je nezavírá plot.
    hranice(a, b) {
      const x0 = a * DIL, z0 = b * DIL, ven = [];
      for (const cislo of priprav().kolem(x0, z0, x0 + DIL, z0 + DIL)) for (const l of priprav().spocti(cislo).linie) {
        const x = (l.ax + l.bx) / 2, z = (l.az + l.bz) / 2;
        if (l.predni && l.osa && l.A?.oploceny && Math.floor(x / DIL) === a && Math.floor(z / DIL) === b) ven.push(l.ax, l.az, l.bx, l.bz);
      }
      return Float32Array.from(ven);
    },
    zvyk, obvykle, vjezdy,
  };
}

// Plot zakreslený v mapě nebo kolem hřiště dostane podobu obvyklou v zemi. Materiál z mapy má přednost.
const zdene = new Set(['omitka', 'tvarnice', 'cihla', 'hlina', 'kamen', 'dilce']), lehke = new Set(['pletivo', 'panely', 'mriz', 'plech', 'vlnity', 'prkna', 'lamely', 'planky', 'zaluzie']);
export function plotyZMapy(oploceni, data, profil) {
  const kusy = [], zbytek = [], podoby = new Map(), stat = profil.stat || profil.odhadJizdy, zvyk = zvykPlotu(stat, profil.pas === 'sucho');
  const zVyberu = (jen, a) => {
    const pole = [...zvyk.zadni, ...zvyk.predni].filter(q => jen.has(q.druh)), soucet = pole.reduce((s, q) => s + q.vaha, 0);
    return soucet > .04 && vyberPlot(pole.map(q => ({ ...q, vaha:q.vaha / soucet })), a, 0).druh;
  };
  function podoba({ druh, material = '', forma = '', h, linie }) {
    const los = generator(['mapa', ...klicMista(data, ...linie.p[0], 2)]), a = los(), sloh =
      druh === 'hedge' ? 'zivy' : druh === 'latky' ? h > 1.45 ? 'prkna' : 'planky' : druh === 'mriz' ? 'mriz' :
      druh === 'wall' ? /brick/.test(material) ? 'cihla' : /stone/.test(material) ? 'kamen' : /concrete|block/.test(material) ? 'tvarnice' : zVyberu(zdene, a) || 'omitka' :
      /chain_link|wire|mesh|netting/.test(forma) || h > 2.4 ? 'pletivo' : zVyberu(lehke, a) || (a < .5 ? 'pletivo' : 'panely');
    return { sloh, barva:{ styl:los(), los:los() } };
  }
  for (const b of oploceni) {
    if (b.malba || !b.linie || b.h > 5.2 || !['wall', 'hedge', 'latky', 'mriz', 'fence'].includes(b.druh)) { zbytek.push(b); continue; }
    const k = b.linie.zdroj || b.linie;
    if (!podoby.has(k)) podoby.set(k, podoba(b));
    const { sloh, barva } = podoby.get(k);
    kusy.push({ ...b, druh:sloh, barva, sloupek0:b.brana0, sloupek1:b.brana1, zMapy:!b.odhad });
  }
  return { kusy, zbytek };
}

// Kolize: branky a vrata jsou průchozí, všechno ostatní pevné. Vedle branky plot ustoupí, aby se dalo pohodlně projít.
export const kolizePozemku = kusy => Float32Array.from(kusy.filter(q => q.druh !== 'vrata' && q.druh !== 'branka').flatMap(({ a, b, y0, y1, druh, h, sloupek0, sloupek1 }) => {
  const r = druhyPlotu[druh].tl / 2, len = Math.hypot(b[0] - a[0], b[1] - a[1]), od = sloupek0 ? Math.min(r + .1, len / 2) / len : 0, po = sloupek1 ? 1 - Math.min(r + .1, len / 2) / len : 1;
  const bod = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  return [...bod(od), ...bod(po), y0 + (y1 - y0) * od, y0 + (y1 - y0) * po, h, r];
}));
