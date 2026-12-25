// Krov nad pravoúhlým půdorysem. Půdorys se rozloží na největší vepsané obdélníky, každý
// dostane vlastní hřeben a okapy a střecha je v každém místě ta nejvyšší z nich. Křídla,
// přístavky a nárožní domy tak mají úžlabí a nároží jako ve skutečnosti.
// V řadě domů vede hřeben od jedné společné zdi ke druhé, štít ke společné zdi nepatří.

// Zalomení zdi do téhle hloubky střecha překlene, kratší hrany do rozkladu nevstoupí.
const ZALOMENI = .6, HRANA = .5;
// Kolik obvodu musí jít dvěma na sebe kolmými směry a o kolik radiánů se hrana smí odchýlit.
const PRAVOUHLOST = .8, ODCHYLKA = .23;
const NEJVIC_CAR = 15, NEJVIC_DILU = 12, NIC = 1e-7;
// Pultová střecha přístavku u společné zdi bývá mírnější než hlavní.
const PULT = .62;
// Polovalba začíná v polovině výšky štítu. Mansarda se láme ve třetině rozponu, dole je
// strmá a nahoře skoro plochá.
const POLOVALBA = .52, LOM = .34, STRMA = 2, MIRNA = .5;

const CTVRT = Math.PI / 2;
const odchylka = (a, b) => { const d = (a - b) / CTVRT; return (d - Math.round(d)) * CTVRT; };

// Část vypuklého mnohoúhelníku, kde a·u + b·v + c ≥ 0.
function orizni(q, [a, b, c]) {
  const ven = [];
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
    const [u, v] = q[j], [r, s] = q[i], f = a * u + b * v + c, g = a * r + b * s + c;
    if (f * g < 0) { const t = f / (f - g); ven.push([u + (r - u) * t, v + (s - v) * t]); }
    if (g >= 0) ven.push(q[i]);
  }
  return ven.length > 2 ? ven : [];
}
function plocha(q) {
  let s = 0;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) s += q[j][0] * q[i][1] - q[i][0] * q[j][1];
  return Math.abs(s) / 2;
}
const prusecik = ([a, b, c], [d, e, f]) => { const k = a * e - b * d; return [(b * f - e * c) / k, (d * c - a * f) / k]; };
const rozdil = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const stejna = r => Math.abs(r[0]) + Math.abs(r[1]) < NIC && Math.abs(r[2]) < 1e-5;

// Hrany v natočené soustavě a čáry, na kterých leží zdi. Čára vede po vnějším líci.
function rozbor(p, spolecne) {
  const n = p.length, hrany = [];
  let obsah = 0, obvod = 0;
  for (let i = 0; i < n; i++) {
    const [x, z] = p[i], [u, v] = p[(i + 1) % n], l = Math.hypot(u - x, v - z);
    obsah += x * v - u * z;
    obvod += l;
    hrany.push({ i, l, dx: u - x, dz: v - z, uhel: Math.atan2(v - z, u - x) });
  }
  const strana = Math.sign(obsah);
  let uhel = 0, shoda = 0;
  for (const k of hrany.slice().sort((a, b) => b.l - a.l).slice(0, 6)) {
    let s = 0, posun = 0;
    for (const e of hrany) {
      const o = odchylka(e.uhel, k.uhel);
      if (Math.abs(o) < ODCHYLKA) { s += e.l; posun += o * e.l; }
    }
    if (s > shoda + .01) { shoda = s; uhel = k.uhel + posun / s; }
  }
  if (!strana || shoda < PRAVOUHLOST * obvod) return;
  const c = Math.cos(uhel), s = Math.sin(uhel), q = p.map(([x, z]) => [x * c + z * s, z * c - x * s]);
  const skupiny = [[[], []], [[], []]], sikme = [];
  for (const e of hrany) {
    if (e.l < .02) continue;
    const du = e.dx * c + e.dz * s, dv = e.dz * c - e.dx * s, a = q[e.i], b = q[(e.i + 1) % n];
    // Rovnice zdi, kladná uvnitř domu.
    const nu = -dv / e.l * strana, nv = du / e.l * strana;
    e.rovina = [nu, nv, -(nu * a[0] + nv * a[1])];
    e.spolecna = spolecne.includes(e.i);
    if (Math.abs(odchylka(e.uhel, uhel)) >= ODCHYLKA) { if (e.l >= .7) sikme.push({ ...e, stred: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }); continue; }
    if (e.l < HRANA) continue;
    const osa = Math.abs(du) > Math.abs(dv) ? 1 : 0, k = 1 - osa;
    skupiny[osa][(osa ? nv : nu) > 0 ? 0 : 1].push({ ...e, du, dv, a, b, m: (a[osa] + b[osa]) / 2, od: Math.min(a[k], b[k]), do_: Math.max(a[k], b[k]) });
  }
  const cary = skupiny.map(dvoje => dvoje.flatMap((seznam, zpet) => {
    seznam.sort((a, b) => a.m - b.m);
    const ven = [];
    for (const e of seznam) {
      if (!ven.length || e.m - ven.at(-1)[0].m > ZALOMENI) ven.push([]);
      ven.at(-1).push(e);
    }
    return ven.map(hrany => {
      let du = 0, dv = 0, m = 0, l = 0, c = Infinity;
      for (const e of hrany) { du += e.du; dv += e.dv; m += e.m * e.l; l += e.l; }
      const d = Math.hypot(du, dv), nu = -dv / d * strana, nv = du / d * strana;
      for (const e of hrany) for (const t of [e.a, e.b]) c = Math.min(c, nu * t[0] + nv * t[1]);
      return { zpet: !!zpet, m: m / l, hrany, rovina: [nu, nv, -c] };
    });
  }).sort((a, b) => a.m - b.m));
  if (cary.some(k => k.length < 2 || k.length > NEJVIC_CAR)) return;
  return { q, c, s, cary, sikme };
}

function uvnitr(q, u, v) {
  let ven = false;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
    const [a, b] = q[i], [d, e] = q[j];
    if (b > v !== e > v && u < (d - a) * (v - b) / (e - b) + a) ven = !ven;
  }
  return ven;
}

// Největší vepsané obdélníky, které dohromady pokryjí celý půdorys. Nejdřív hlavní hmota.
function obdelniky({ q, cary: [U, V] }) {
  const nu = U.length - 1, nv = V.length - 1, sloupce = [], R = [];
  for (let i = 0; i < nu; i++) {
    let m = 0;
    for (let j = 0; j < nv; j++) if (uvnitr(q, (U[i].m + U[i + 1].m) / 2, (V[j].m + V[j + 1].m) / 2)) m |= 1 << j;
    sloupce.push(m);
  }
  for (let a = 0; a < nu; a++) {
    let m = -1;
    for (let b = a; b < nu && (m &= sloupce[b]); b++) for (let j = 0; j < nv; j++) {
      if (!(m >> j & 1)) continue;
      const od = j;
      while (j + 1 < nv && m >> (j + 1) & 1) j++;
      const beh = ((1 << (j - od + 1)) - 1) << od;
      if (a && (sloupce[a - 1] & beh) === beh || b + 1 < nu && (sloupce[b + 1] & beh) === beh) continue;
      const W = U[b + 1].m - U[a].m, H = V[j + 1].m - V[od].m;
      R.push({ a, b, beh, u: [U[a], U[b + 1]], v: [V[od], V[j + 1]], W, H, vaha: W * H * Math.min(W, H) });
    }
  }
  R.sort((a, b) => b.vaha - a.vaha);
  const zbyva = sloupce.slice(), ven = [];
  for (const r of R) {
    let nove = 0, tlustka = 0;
    for (let i = r.a; i <= r.b; i++) for (let j = 0; j < nv; j++) if (zbyva[i] & r.beh & 1 << j) {
      const w = U[i + 1].m - U[i].m, h = V[j + 1].m - V[j].m;
      nove += w * h;
      tlustka = Math.max(tlustka, Math.min(w, h));
    }
    // Úzký pruh u zdi zakryje přesah sousedního dílu.
    if (nove < 1.2 || tlustka < .45) continue;
    if (ven.length === NEJVIC_DILU) return;
    for (let i = r.a; i <= r.b; i++) zbyva[i] &= ~r.beh;
    ven.push(r);
  }
  return ven.length ? ven : undefined;
}

// Co leží na jedné straně obdélníku: jak velkou část tvoří zeď, zda je společná se
// sousedem a jestli zeď pokračuje i za jeho roh.
function strana(r, osa, konec) {
  const cara = r[osa ? 'v' : 'u'][konec], [od, do_] = r[osa ? 'u' : 'v'].map(c => c.m), k = konec ? -1 : 1;
  const vlastni = cara.zpet === !!konec ? cara : null;
  let zdi = 0, sdilene = 0, a = Infinity, b = -Infinity;
  const hrany = [];
  for (const e of vlastni?.hrany || []) {
    const l = Math.min(do_, e.do_) - Math.max(od, e.od);
    if (l < .2) continue;
    hrany.push(e.i);
    zdi += l; a = Math.min(a, e.od); b = Math.max(b, e.do_);
    if (e.spolecna) sdilene += l;
  }
  const podil = zdi / Math.max(.1, do_ - od), dal = a < od - .8 || b > do_ + .8;
  return { rovina: vlastni?.rovina || (osa ? [0, k, -k * cara.m] : [k, 0, -k * cara.m]),
    hrany, podil, soused: podil > .4 && sdilene >= .5 * zdi, konec: podil > .85 && !dal, dal: podil > .85 && dal, delka: do_ - od };
}

// Rozvrh střechy: díly s okapy, štíty a společnými zdmi. konec = volný konec hřebene je 'stit',
// 'polovalba' nebo 'valba'. smer = známý směr hřebene v radiánech, napric = hřeben hlavní hmoty
// jde přes její delší stranu.
function rozvrh(R, z, { konec = 'stit', smer, napric }) {
  const dily = [], hlavni = R[0], pul = r => Math.min(r.W, r.H) / 2;
  for (const r of R) {
    const S = [[strana(r, 0, 0), strana(r, 0, 1)], [strana(r, 1, 0), strana(r, 1, 1)]], jeHlavni = r === hlavni;
    const sousedu = S.map(d => d.filter(s => s.soused).length), delsi = r.W >= r.H ? 0 : 1;
    // Hřeben podél osy 0 má konce na stranách osy 0.
    const postav = (osa, uprav) => {
      const konce = S[osa].map(s => {
        if (s.soused) return 'zed';
        const volny = s.delka > 2.4 && (s.konec || s.dal && jeHlavni && R.every(o => o === r || pul(r) > 1.15 * pul(o)));
        return volny && konec !== 'valba' ? konec : 'okap';
      });
      const boky = S[1 - osa].map(s => s.soused && !jeHlavni && S[1 - osa].filter(q => q.soused).length === 1 ? 'zed' : 'okap');
      const typy = [];
      typy[osa] = konce; typy[1 - osa] = boky;
      if (typy.flat().every(t => t !== 'okap')) typy[1 - osa] = ['okap', 'okap'];
      uprav?.(typy);
      const okapu = typy.flat().filter(t => t === 'okap').length;
      dily.push({ r, osa, pul: pul(r), strany: [[0, 0], [1, 0], [0, 1], [1, 1]].map(([o, k]) => ({ typ: typy[o][k], soused: S[o][k].soused, rovina: S[o][k].rovina, hrany: S[o][k].hrany, sklon: okapu === 1 ? PULT : 1 })) });
    };
    let osa = delsi;
    if (jeHlavni && smer !== undefined) osa = Math.abs(Math.cos(smer - Math.atan2(z.s, z.c))) > .707 ? 0 : 1;
    else if (jeHlavni && napric !== undefined) osa = napric ? 1 - delsi : delsi;
    else if (sousedu[0] !== sousedu[1] && (jeHlavni ? Math.max(...sousedu) === 2 || Math.max(r.W, r.H) < 2.4 * Math.min(r.W, r.H) : Math.max(...sousedu) === 2)) osa = sousedu[0] > sousedu[1] ? 0 : 1;
    else if (jeHlavni && sousedu[0] === 1 && sousedu[1] === 1) {
      // Nárožní dům řady: hřeben přijde od jednoho souseda, zatočí a odejde ke druhému.
      // Do obou ulic má okap, ve vnitřním rohu klesá do dvora.
      for (const o of [0, 1]) postav(o, typy => {
        typy[o] = S[o].map(s => s.soused ? 'zed' : 'okap');
        typy[1 - o] = ['okap', 'okap'];
      });
      continue;
    }
    postav(osa);
  }
  return dily;
}

// Plochy střechy v natočené soustavě: mnohoúhelník a rovina [a, b, c], výška = a·u + b·v + c
// v násobcích sklonu. Přesahy pokračují pod úroveň okapu.
function svahy(dily, z, { presah = 0, presahStitu = 0, lomena }) {
  for (const d of dily) {
    const [L, D, P, H] = d.strany.map(s => {
      const [a, b, c] = s.rovina;
      return [a, b, c + (s.typ === 'zed' || s.soused ? 0 : s.typ === 'okap' ? presah : presahStitu)];
    });
    d.meze = [L, D, P, H];
    d.telo = [prusecik(L, D), prusecik(D, P), prusecik(P, H), prusecik(H, L)];
    d.roviny = d.strany.flatMap((s, m) => {
      const [a, b, c] = s.rovina, svah = (k, o) => ({ m, r: [a * k, b * k, c * k + o] });
      if (s.typ === 'polovalba') return [svah(1, POLOVALBA * d.pul)];
      if (s.typ !== 'okap') return [];
      return lomena ? [svah(STRMA, 0), svah(MIRNA, (STRMA - MIRNA) * LOM * d.pul)] : [svah(s.sklon, 0)];
    });
    // Zkosené nároží. Krátké střechu jen seřízne, delší má vlastní svah.
    for (const e of z.sikme) {
      const [a, b, c] = e.rovina, venku = d.telo.filter(([u, v]) => a * u + b * v + c < -.05).length;
      if (venku !== 1 || d.meze.some(([a, b, c]) => a * e.stred[0] + b * e.stred[1] + c < -.1)) continue;
      const mez = [a, b, c + (e.spolecna ? 0 : presah)];
      d.meze.push(mez);
      if (e.l > 1.6 && !e.spolecna) d.roviny.push({ m: d.meze.length - 1, r: e.rovina });
    }
    for (const m of d.meze.slice(4)) d.telo = orizni(d.telo, m);
    const u = d.telo.map(t => t[0]), v = d.telo.map(t => t[1]);
    d.box = [Math.min(...u), Math.max(...u), Math.min(...v), Math.max(...v)];
  }
  const ven = [];
  dily.forEach((d, i) => d.roviny.forEach((a, k) => {
    let telo = d.telo;
    d.roviny.forEach((b, l) => {
      if (l === k || !telo.length) return;
      const r = rozdil(b.r, a.r);
      if (stejna(r)) { if (l < k) telo = []; } else telo = orizni(telo, r);
    });
    if (plocha(telo) < 1e-3) return;
    let casti = [telo];
    dily.forEach((o, j) => {
      if (j === i || !casti.length || o.box[0] > d.box[1] || o.box[1] < d.box[0] || o.box[2] > d.box[3] || o.box[3] < d.box[2]) return;
      // Kde je druhý díl vyšší, tahle plocha není vidět. Takové místo je vždy vypuklé.
      const meze = o.meze.slice();
      for (const b of o.roviny) {
        const r = rozdil(b.r, a.r);
        if (!stejna(r)) meze.push(r); else if (j > i) return;
      }
      casti = casti.flatMap(q => {
        let vnitrek = q;
        for (const m of meze) if (!(vnitrek = orizni(vnitrek, m)).length) break;
        if (plocha(vnitrek) < 1e-3) return [q];
        const zbytky = [];
        for (const m of meze) {
          const mimo = orizni(q, [-m[0], -m[1], -m[2]]);
          if (plocha(mimo) > 1e-3) { zbytky.push(mimo); q = orizni(q, m); }
        }
        return zbytky;
      });
    });
    for (const telo of casti) ven.push({ telo, r: a.r, d, m: a.m });
  }));
  return ven;
}

// Zdi nad úrovní okapu: štíty, společné zdi a zálivy pod přesahem. Pro každou hranu
// půdorysu úseky [od, výška, do, výška] v podílech její délky.
function steny(z, plochy) {
  const { q } = z, n = q.length, ven = [];
  let obsah = 0;
  for (let i = 0; i < n; i++) obsah += q[i][0] * q[(i + 1) % n][1] - q[(i + 1) % n][0] * q[i][1];
  const k = .015 * Math.sign(obsah);
  for (let i = 0; i < n; i++) {
    const [a, b] = q[i], [c, d] = q[(i + 1) % n], du = c - a, dv = d - b, l = Math.hypot(du, dv);
    if (l < .05) continue;
    const u = a - dv / l * k, v = b + du / l * k, useky = [];
    for (const { telo, r } of plochy) {
      let od = 0, do_ = 1;
      const smer = Math.sign((telo[1][0] - telo[0][0]) * (telo[2][1] - telo[0][1]) - (telo[2][0] - telo[0][0]) * (telo[1][1] - telo[0][1])) || 1;
      for (let j = 0, m = telo.length - 1; j < telo.length && od < do_; m = j++) {
        const [e, f] = telo[m], ex = telo[j][0] - e, ey = telo[j][1] - f;
        const g = smer * (ex * (v - f) - ey * (u - e)), h = smer * (ex * dv - ey * du);
        if (Math.abs(h) < 1e-9) { if (g < 0) do_ = 0; } else if (h > 0) od = Math.max(od, -g / h); else do_ = Math.min(do_, -g / h);
      }
      if ((do_ - od) * l < .02) continue;
      // Výška přímo nad zdí. Bod posunutý dovnitř jen vybral správný svah.
      const vyska = t => r[0] * (a + du * t) + r[1] * (b + dv * t) + r[2];
      useky.push([od, vyska(od), do_, vyska(do_)]);
    }
    useky.sort((a, b) => a[0] - b[0]);
    const spojene = [];
    for (const u of useky) {
      const m = spojene.at(-1);
      // Navazující kousky téže roviny tvoří jednu stěnu.
      if (m && Math.abs(m[2] - u[0]) * l < .03 && Math.abs((m[3] - m[1]) / (m[2] - m[0]) - (u[3] - u[1]) / (u[2] - u[0])) < .002 * l) { m[2] = u[2]; m[3] = u[3]; } else spojene.push(u);
    }
    for (const u of spojene) if (Math.max(u[1], u[3]) > .05) ven.push({ i, usek: u.map((h, j) => j % 2 ? Math.max(0, h) : h) });
  }
  return ven;
}

// Celý krov, nebo undefined, když půdorys pravoúhlý není. Výšky jsou v metrech při sklonu 45°,
// rozpon je nejvyšší z nich. Kdo střechu kreslí, vynásobí je skutečným sklonem.
//   spolecne     hrany půdorysu, ke kterým přiléhá jiný dům
//   konec        'stit', 'polovalba' nebo 'valba' na volných koncích hřebene
//   lomena       mansarda
//   presah       vyložení okapů, presahStitu u štítů, v metrech
export function krov(p, volby = {}) {
  if (p.length < 4 || p.length > 64) return;
  const z = rozbor(p, volby.spolecne || []), R = z && obdelniky(z);
  if (!R) return;
  const dily = rozvrh(R, z, volby), plochy = svahy(dily, z, volby);
  let rozpon = 0;
  for (const { telo, r } of plochy) for (const [u, v] of telo) rozpon = Math.max(rozpon, r[0] * u + r[1] * v + r[2]);
  if (!(rozpon > .3)) return;
  return { rozpon, plochy, dily, z, svet: ([u, v]) => [u * z.c - v * z.s, u * z.s + v * z.c] };
}

export const stenyKrovu = k => steny(k.z, k.plochy);

// Volné štíty: rohy zdi pod nimi, výška vrcholu a hrany půdorysu, které nesou.
export function stityKrovu({ dily, svet }) {
  const ven = [];
  for (const { strany, pul } of dily) strany.forEach((s, i) => {
    if (s.typ !== 'stit' && s.typ !== 'polovalba') return;
    // Strany jdou dokola, sousední k téhle jsou ta před ní a za ní.
    const vedle = [strany[(i + 3) % 4], strany[(i + 1) % 4]];
    ven.push({ a: svet(prusecik(s.rovina, vedle[0].rovina)), b: svet(prusecik(s.rovina, vedle[1].rovina)), vyska: pul, hrany: s.hrany });
  });
  return ven;
}

// Hřeben hlavní hmoty: oba konce, a jestli končí u společné zdi, ve štítu, nebo valbou. Valba ho zkrátí.
export function hrebenKrovu({ dily: [d], svet }) {
  const o = d.osa, konce = [d.strany[o ? 1 : 0], d.strany[o ? 3 : 2]], boky = [d.strany[o ? 0 : 1], d.strany[o ? 2 : 3]];
  const stred = boky[0].rovina.map((k, i) => k - boky[1].rovina[i]);
  const p = konce.map(({ typ, rovina: [a, b, c] }) => prusecik([a, b, c - d.pul * (typ === 'okap' ? 1 : typ === 'polovalba' ? 1 - POLOVALBA : 0)], stred));
  // Nad čtvercem se valby potkají v jediném bodě.
  const [zed, proti] = konce.map(s => prusecik(s.rovina, stred));
  if ((p[1][0] - p[0][0]) * (proti[0] - zed[0]) + (p[1][1] - p[0][1]) * (proti[1] - zed[1]) <= 0) p[0] = p[1] = [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2];
  return konce.map((s, i) => ({ bod: svet(p[i]), typ: s.typ }));
}

// Viditelné okraje střechy: okap nebo šikmý kraj štítu, od bodu k bodu s výškou, a směr dovnitř.
export function okrajeKrovu({ plochy, svet, z }) {
  const ven = [];
  for (const { telo, r, d, m } of plochy) for (let i = 0, j = telo.length - 1; i < telo.length; j = i++) {
    const a = telo[j], b = telo[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < .12) continue;
    const k = d.meze.findIndex(([x, y, c]) => Math.abs(x * a[0] + y * a[1] + c) < 1e-6 && Math.abs(x * b[0] + y * b[1] + c) < 1e-6);
    if (k < 0) continue;
    const s = d.strany[k], h = q => r[0] * q[0] + r[1] * q[1] + r[2], [x, y] = d.meze[k];
    if (s && (s.typ === 'zed' || s.soused)) continue;
    ven.push({ a: svet(a), b: svet(b), ha: h(a), hb: h(b), nx: x * z.c - y * z.s, nz: x * z.s + y * z.c, okap: k === m });
  }
  return ven;
}
