// Stavebnice pro modely památek. Díly se skládají do jediné sítě, barvu nese
// každý vrchol. Osy stavby: x doprava, y nahoru, z k pozorovateli před průčelím.
export function stavebnice(T) {
  const body = [], normaly = [], barvy = [], kameny = [], pevne = [];
  const matice = [new T.Matrix4()], barva = new T.Color();
  const v = new T.Vector3(), n = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3();
  const paleta = new Map();
  // Povrch: 0 hladký, 1 kvádry se spárami, 2 keramické dlaždice, 3 schody ve svahu.
  let povrch = 0;
  // Co je vidět a co postavu zastaví: 0 obojí, 1 jen vidět, 2 jen srážka.
  let rezim = 0;
  const odstin = c => {
    if (c?.isColor) return c;
    if (!paleta.has(c)) paleta.set(c, new T.Color(c));
    return paleta.get(c);
  };
  const smes = (c, d, k) => new T.Color().lerpColors(odstin(c), odstin(d), k);
  const krat = (c, k) => new T.Color().copy(odstin(c)).multiplyScalar(k);

  function vrchol(p, m, c) {
    const M = matice.at(-1);
    v.set(...p).applyMatrix4(M);
    if (rezim !== 1) pevne.push(v.x, v.y, v.z);
    if (rezim === 2) return;
    n.copy(m).transformDirection(M);
    body.push(v.x, v.y, v.z);
    normaly.push(n.x, n.y, n.z);
    barva.copy(odstin(c));
    barvy.push(barva.r, barva.g, barva.b);
    kameny.push(povrch);
  }
  const normala = new T.Vector3();
  function troj(p, q, r, c) {
    a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]);
    normala.crossVectors(a, b);
    if (normala.lengthSq() < 1e-12) return;
    normala.normalize();
    for (const t of [p, q, r]) vrchol(t, normala, c);
  }
  // Vrcholy proti směru hodin při pohledu zvenku.
  function ctyr(p, q, r, s, c) { troj(p, q, r, c); troj(p, r, s, c); }

  // Kvádr mezi dvěma rohy. Zúžení zmenší horní stěnu na obou stranách.
  function kvadr([x0, y0, z0], [x1, y1, z1], c, { zuz = 0, zuzZ = zuz, spodek = false } = {}) {
    const d = [[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0]];
    const h = [[x0 + zuz, y1, z1 - zuzZ], [x1 - zuz, y1, z1 - zuzZ], [x1 - zuz, y1, z0 + zuzZ], [x0 + zuz, y1, z0 + zuzZ]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; ctyr(d[i], d[j], h[j], h[i], c); }
    ctyr(h[0], h[1], h[2], h[3], c);
    if (spodek) ctyr(d[3], d[2], d[1], d[0], c);
  }
  // Hranol nad půdorysem [[x, z], …], body po směru hodin na mapě.
  function hranol(p, y0, y1, c, { horni = p, vrch = c, spodek = false } = {}) {
    let s = 0;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1];
    const q = s > 0 ? p : [...p].reverse(), r = s > 0 ? horni : [...horni].reverse();
    for (let i = 0; i < q.length; i++) {
      const j = (i + 1) % q.length;
      ctyr([q[j][0], y0, q[j][1]], [q[i][0], y0, q[i][1]], [r[i][0], y1, r[i][1]], [r[j][0], y1, r[j][1]], c);
    }
    const viko = (obrys, y, vzhuru, barva) => {
      const u = obrys.map(([x, z]) => new T.Vector2(x, z));
      for (const [i, j, k] of T.ShapeUtils.triangulateShape(u, [])) {
        const t = [i, j, k].map(o => [obrys[o][0], y, obrys[o][1]]);
        const nahoru = (t[1][2] - t[0][2]) * (t[2][0] - t[0][0]) - (t[1][0] - t[0][0]) * (t[2][2] - t[0][2]) > 0;
        troj(t[0], t[nahoru === vzhuru ? 1 : 2], t[nahoru === vzhuru ? 2 : 1], barva);
      }
    };
    if (vrch != null) viko(r, y1, true, vrch);
    // Díl nad průchodem potřebuje i spodní stěnu, jinak by ve srážkách sahal až na zem.
    if (spodek) viko(q, y0, false, c);
  }
  // Hladká plocha daná funkcí dvou parametrů 0–1. Barva může být také funkce,
  // `vynech` podle čtyř rohů dílku rozhodne, kde má v ploše zůstat otvor.
  function plocha(f, nu, nv, c, { obrat = false, vynech } = {}) {
    const P = [], N = [], C = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, w = j / nv, e = 1e-3;
      P.push(f(u, w));
      const p0 = f(Math.max(0, u - e), w), p1 = f(Math.min(1, u + e), w), q0 = f(u, Math.max(0, w - e)), q1 = f(u, Math.min(1, w + e));
      a.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
      b.set(q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]);
      const m = new T.Vector3().crossVectors(a, b);
      // U pólu koule se jeden směr ztratí, použije se bod o kousek vedle.
      if (m.lengthSq() < 1e-14) {
        const w2 = w < .5 ? w + .02 : w - .02, r0 = f(Math.max(0, u - e), w2), r1 = f(Math.min(1, u + e), w2), s0 = f(u, w2 - e), s1 = f(u, w2 + e);
        a.set(r1[0] - r0[0], r1[1] - r0[1], r1[2] - r0[2]);
        b.set(s1[0] - s0[0], s1[1] - s0[1], s1[2] - s0[2]);
        m.crossVectors(a, b);
      }
      N.push(m.normalize().multiplyScalar(obrat ? -1 : 1));
      C.push(typeof c === 'function' ? c(u, w, P.at(-1)) : c);
    }
    const o = nu + 1, t = (i, j, k) => { for (const q of obrat ? [i, k, j] : [i, j, k]) vrchol(P[q], N[q], C[q]); };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const k = i + j * o;
      if (vynech?.(P[k], P[k + 1], P[k + o + 1], P[k + o])) continue;
      t(k, k + 1, k + o + 1); t(k, k + o + 1, k + o);
    }
  }
  // Rotační těleso: profil [[poloměr, výška], …] zdola nahoru, hladce nebo se zlomy.
  // Vlna násobí poloměr podle úhlu a výšky, tak vznikají žebra i řasení látky.
  function rotace(profil, c, { x = 0, z = 0, n: dilu = 24, sx = 1, sz = 1, hladce = false, vlna, od = 0, uhel = 2 * Math.PI, patro = 1, obrat = false } = {}) {
    const bod = (r, y, u, t) => {
      const k = od - u * uhel, w = r * (vlna ? vlna(k, y, t) : 1);
      return [x + w * sx * Math.sin(k), y, z + w * sz * Math.cos(k)];
    };
    if (!hladce) {
      for (let i = 1; i < profil.length; i++) {
        const [r0, y0] = profil[i - 1], [r1, y1] = profil[i];
        plocha((u, w) => bod(r0 + (r1 - r0) * w, y0 + (y1 - y0) * w, 1 - u, w), dilu, patro, c, { obrat });
      }
      return;
    }
    // Křivka prochází všemi body profilu bez zlomů.
    const krivka = new T.CatmullRomCurve3(profil.map(([r, y]) => new T.Vector3(r, y, 0)), false, 'centripetal'), nv = Math.max(patro, (profil.length - 1) * 3);
    const vzorky = krivka.getPoints(nv * 4), kde = new T.Vector3();
    plocha((u, w) => {
      const q = w * (vzorky.length - 1), i = Math.min(vzorky.length - 2, Math.floor(q));
      kde.lerpVectors(vzorky[i], vzorky[i + 1], q - i);
      return bod(Math.max(0, kde.x), kde.y, 1 - u, w);
    }, dilu, nv, c, { obrat });
  }
  function koule([x, y, z], [rx, ry, rz], c, { n: dilu = 20 } = {}) {
    plocha((u, w) => {
      const k = u * 2 * Math.PI, s = (w - .5) * Math.PI;
      return [x + rx * Math.cos(s) * Math.sin(k), y + ry * Math.sin(s), z + rz * Math.cos(s) * Math.cos(k)];
    }, dilu, Math.round(dilu * .6), c);
  }
  // Oblá trubka mezi dvěma body, na koncích jiný poloměr. Zploštění jen do stran.
  const osa = new T.Vector3(), q = new T.Quaternion(), nahoru = new T.Vector3(0, 1, 0);
  function tyc(p, r, r0, r1, c, { n: dilu = 12, vicka = true, zplost = 1, vlna } = {}) {
    osa.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]);
    const delka = osa.length();
    q.setFromUnitVectors(nahoru, osa.normalize());
    v_do(new T.Matrix4().compose(new T.Vector3(...p), q, new T.Vector3(1, 1, 1)), () => {
      rotace([[r0, 0], [r1, delka]], c, { n: dilu, sz: zplost, vlna, patro: vlna ? 8 : 1 });
      if (vicka) { koule([0, 0, 0], [r0, r0 * .7, r0 * zplost], c, { n: dilu }); koule([0, delka, 0], [r1, r1 * .7, r1 * zplost], c, { n: dilu }); }
    });
  }
  // Vše uvnitř funkce se posune, natočí a případně zvětší.
  function v_do(M, f) {
    matice.push(new T.Matrix4().multiplyMatrices(matice.at(-1), M));
    f();
    matice.pop();
  }
  function posun([x, y, z], uhel, f, meritko = 1) {
    v_do(new T.Matrix4().makeRotationY(uhel).scale(new T.Vector3(meritko, meritko, meritko)).setPosition(x, y, z), f);
  }
  function jen(r, f) { const puvodni = rezim; rezim = r; f(); rezim = puvodni; }
  const jenVidet = f => jen(1, f), jenSrazka = f => jen(2, f);
  const natoc = (x, y, z, f) => v_do(new T.Matrix4().makeRotationFromEuler(new T.Euler(x, y, z, 'YXZ')), f);

  // Stěna s otvorem zakončeným obloukem. Vede od bodu k bodu, lícem doprava
  // od směru chůze. Tvar oblouku: 0 rovný překlad, 1 půlkruh, víc než 1 lomený.
  function oblouk({ od, po, y0, y1, sirka, pata, tvar = 1, hloubka = 1, c, spaleta = c, tma, n: dilu = 8, odsad = 0, pevna = tma != null && hloubka > .3 }) {
    const dx = po[0] - od[0], dz = po[1] - od[1], delka = Math.hypot(dx, dz), r = Math.min(sirka, delka) / 2, stred = delka / 2 + odsad;
    const ux = dx / delka, uz = dz / delka, B = (s, y, h) => [od[0] + ux * s + uz * h, y, od[1] + uz * s - ux * h];
    const obrys = [];
    for (let i = 0; i <= dilu; i++) {
      const t = i / dilu * 2 - 1, k = Math.abs(t);
      const vyska = !tvar ? 0 : tvar === 1 ? r * Math.sqrt(Math.max(0, 1 - k * k)) :
        // Dva kruhové oblouky se středy na opačných stranách.
        (() => { const R = r * tvar, q = R - r, s = k * r + q; return Math.sqrt(Math.max(0, R * R - s * s)); })();
      obrys.push([stred + t * r, pata + vyska]);
    }
    const levy = stred - r, pravy = stred + r;
    if (levy > 1e-3) ctyr(B(0, y0, 0), B(levy, y0, 0), B(levy, y1, 0), B(0, y1, 0), c);
    if (delka - pravy > 1e-3) ctyr(B(pravy, y0, 0), B(delka, y0, 0), B(delka, y1, 0), B(pravy, y1, 0), c);
    for (let i = 0; i < dilu; i++) {
      const [s0, v0] = obrys[i], [s1, v1] = obrys[i + 1];
      ctyr(B(s0, v0, 0), B(s1, v1, 0), B(s1, y1, 0), B(s0, y1, 0), c);
      ctyr(B(s0, v0, 0), B(s0, v0, hloubka), B(s1, v1, hloubka), B(s1, v1, 0), spaleta);
      if (tma != null) ctyr(B(s0, y0, hloubka), B(s1, y0, hloubka), B(s1, v1, hloubka), B(s0, v0, hloubka), tma);
    }
    // Tmavá zadní stěna je svislá plocha bez tloušťky. Postavu zastaví pás za ní.
    // Dole pás končí, aby ve spodním patře nezahradil cestu.
    if (pevna) jenSrazka(() => {
      const [p, q, r, t] = [[levy, 0], [pravy, 0], [pravy, .7], [levy, .7]].map(([s, h]) => y => B(s, y, hloubka + h));
      ctyr(p(pata), q(pata), r(pata), t(pata), c); ctyr(t(y0), r(y0), q(y0), p(y0), c);
    });
    ctyr(B(levy, y0, 0), B(levy, y0, hloubka), B(levy, pata, hloubka), B(levy, pata, 0), spaleta);
    ctyr(B(pravy, y0, hloubka), B(pravy, y0, 0), B(pravy, pata, 0), B(pravy, pata, hloubka), spaleta);
  }

  function hotovo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(body, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(normaly, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(barvy, 3));
    g.setAttribute('kamen', new T.Float32BufferAttribute(kameny, 1));
    return g;
  }
  return { troj, ctyr, kvadr, hranol, plocha, rotace, koule, tyc, posun, natoc, oblouk, smes, krat, hotovo, jenVidet, jenSrazka, pevne,
    povrch: k => { povrch = k; }, pocet: () => body.length / 9 };
}
