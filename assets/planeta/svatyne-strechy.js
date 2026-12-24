// Střechy a drobné díly chrámů. Osy jako ve stavebnici: x doprava, y nahoru, z k pozorovateli před průčelím.
const PI = Math.PI;
export const zn = [-1, 1];

// Povrchy, které dokreslí materiál (svatyne-kresba.js).
export const P = Object.freeze({ hladky: 0, kvadry: 1, tasky: 4, sochy: 5, prkna: 6, cihly: 7, zlato: 8, pruhy: 9, kachle: 10,
  vrstvy: 11, dosky: 12, dvere: 13, okno: 14, hlina: 15, rimsy: 16, svetlo: 17, plech: 18, ozdoba: 19, ozdobaModra: 20 });

// Řez prohnutou střechou: t jde od okapu (0) k hřebeni (1), u okapu je sklon mírnější.
export const rez = (t, prohyb) => (1 - prohyb) * t + prohyb * t * t;

// Prohnutá střecha s hřebenem podél x. Polovina délky `a` a hloubky `b` u okapu, `r` je polovina hřebene.
// `stit` říká, v jaké části výšky přejde valba ve svislý štít: 1 valba až k hřebeni, 0 sedlo.
// `zved` zdvihne nároží, `presah` je vzdálenost okapu od zdi.
export function prohnuta(s, { a, b, r, y, h, stit = .5, zved = .2, prohyb = .3, presah = 1, tl = .2, barva, podhled = barva, celo = podhled, hreben = barva,
  konce = 0, povrch = P.tasky, jemne = true, lista = true, rohac = 0 }) {
  const nu = jemne ? 10 : 4, nv = jemne ? 6 : 3;
  // Dílky po výšce se zlomem přesně tam, kde začíná štít.
  const dil = w => stit <= 0 || stit >= 1 ? w : w < .5 ? w * 2 * stit : stit + (w * 2 - 1) * (1 - stit);
  const sx = t => t < stit ? a - (a - r) * t / stit : r, sz = t => b * (1 - t);
  const zdvih = (u, t) => zved * Math.abs(u) ** 3.4 * (1 - t) ** 2;
  // Plocha pod hřebenem sleduje jeho zvednuté konce.
  const vyska = (u, t, celni = 1) => y + h * rez(t, prohyb) + zdvih(u, t) + konce * (celni ? Math.abs(u) ** 2.6 : 1) * t * t;
  s.povrch(povrch);
  for (const k of [0, PI]) s.posun([0, 0, 0], k, () => s.plocha((u, w) => { const t = dil(w), v = 2 * u - 1; return [v * sx(t), vyska(v, t), sz(t)]; }, nu, nv, barva));
  if (stit > 0) for (const k of zn) s.posun([0, 0, 0], k * PI / 2, () => s.plocha((u, w) => { const t = w * stit, v = 2 * u - 1; return [v * sz(t), vyska(v, t, 0), sx(t)]; }, nu, Math.max(2, nv >> 1), barva));
  s.povrch(P.hladky);
  // Okraj a podhled: svislé čelo a šikmá plocha až ke zdi.
  const n = jemne ? 8 : 3;
  for (const [k, A, B] of stit > 0 ? [[0, a, b], [PI, a, b], [PI / 2, b, a], [-PI / 2, b, a]] : [[0, a, b], [PI, a, b]]) s.posun([0, 0, 0], k, () => {
    for (let i = 0; i < n; i++) {
      const u0 = 2 * i / n - 1, u1 = 2 * (i + 1) / n - 1, v0 = vyska(u0, 0), v1 = vyska(u1, 0), c = B - presah, m = A - (stit > 0 ? presah : 0), dovnitr = y + Math.min(.25, h * .06) - tl;
      s.ctyr([u0 * A, v0 - tl, B], [u1 * A, v1 - tl, B], [u1 * A, v1, B], [u0 * A, v0, B], lista ? hreben : barva);
      s.ctyr([u0 * m, dovnitr, c], [u1 * m, dovnitr, c], [u1 * A, v1 - tl, B], [u0 * A, v0 - tl, B], podhled);
    }
  });
  // Štíty na obou koncích hřebene, pod okrajem střechy lem z prken.
  if (stit < 1) for (const k of zn) {
    const t0 = Math.max(0, stit), dovnitr = stit > 0 ? Math.min(.45, r * .2) : presah, x = k * (r - dovnitr), m = jemne ? 5 : 2, yt = t => vyska(1, t);
    // Nároží je zdvižené, uprostřed leží valba níž. Štít proto začíná až pod ní, jinak by tam zela mezera.
    for (let i = 0; i < m; i++) {
      const ta = t0 + (1 - t0) * i / m, tb = t0 + (1 - t0) * (i + 1) / m, ya = i ? yt(ta) - .04 : stit > 0 ? yt(ta) - zdvih(1, ta) - .12 : y - .35, yb = yt(tb) - .04;
      const p = [[x, ya, sz(ta)], [x, ya, -sz(ta)], [x, yb, -sz(tb)], [x, yb, sz(tb)]];
      if (k > 0) s.ctyr(p[0], p[1], p[2], p[3], celo); else s.ctyr(p[1], p[0], p[3], p[2], celo);
      for (const q of zn) {
        const X = k * r, A = [X, yt(ta), q * sz(ta)], B = [X, yt(tb), q * sz(tb)], d = ([u, v, w], o = tl * 1.5) => [u, v - o, w], D = ([, v, w]) => [x, v - .06, w];
        if (jemne) { if (k * q > 0) s.ctyr(d(A), d(B), B, A, podhled); else s.ctyr(d(B), d(A), A, B, podhled); }
        if (k * q > 0) s.ctyr(d(A, .06), D(A), D(B), d(B, .06), podhled); else s.ctyr(D(A), d(A, .06), d(B, .06), D(B), podhled);
      }
    }
  }
  // Hřeben, u čínských a tchajwanských chrámů se na koncích zvedá.
  const vrch = y + h, sir = Math.max(.12, Math.min(.3, b * .045)), hv = Math.max(.16, Math.min(.62, h * .13)), m = konce && jemne ? 8 : konce ? 4 : 1;
  const yh = u => vrch + konce * Math.abs(u) ** 2.6;
  for (let i = 0; i < m; i++) {
    const u0 = 2 * i / m - 1, u1 = 2 * (i + 1) / m - 1, x0 = u0 * (r + konce * .35), x1 = u1 * (r + konce * .35), d0 = yh(u0) - .14, d1 = yh(u1) - .14, t0 = yh(u0) + hv, t1 = yh(u1) + hv;
    for (const q of zn) {
      const p = [[x0, d0, q * sir], [x1, d1, q * sir], [x1, t1, q * sir * .7], [x0, t0, q * sir * .7]];
      if (q > 0) s.ctyr(...p, hreben); else s.ctyr(p[1], p[0], p[3], p[2], hreben);
    }
    s.ctyr([x0, t0, sir * .7], [x1, t1, sir * .7], [x1, t1, -sir * .7], [x0, t0, -sir * .7], hreben);
  }
  for (const k of zn) {
    const x = k * (r + konce * .35), q = hv * (konce ? .9 : 1.25);
    s.kvadr([x - sir * .8, yh(1) - .2, -sir * 1.15], [x + sir * .8, yh(1) + hv + q * .35, sir * 1.15], hreben, { zuz: sir * .12 });
    if (rohac) s.tyc([x, yh(1) + hv, 0], [x - k * rohac * .5, yh(1) + hv + rohac, 0], sir * .8, sir * .2, hreben, { n: 5, vicka: false });
  }
  // Nárožní hřebenáče sledují prohnutí.
  if (jemne && stit > 0) for (const k of zn) for (const q of zn) {
    const N = 4, g = sir * .72;
    let pred;
    for (let i = 0; i <= N; i++) {
      const t = stit * i / N, bod = [k * sx(t), vyska(1, t), q * sz(t)];
      if (pred) {
        const dx = bod[0] - pred[0], dz = bod[2] - pred[2], L = Math.hypot(dx, dz) || 1, nx = -dz / L * g, nz = dx / L * g, H = hv * .55;
        const v = (o, u, y0) => [o[0] + nx * u, o[1] + y0, o[2] + nz * u];
        s.ctyr(v(pred, 1, -.05), v(bod, 1, -.05), v(bod, .7, H), v(pred, .7, H), hreben);
        s.ctyr(v(bod, -1, -.05), v(pred, -1, -.05), v(pred, -.7, H), v(bod, -.7, H), hreben);
        s.ctyr(v(pred, .7, H), v(bod, .7, H), v(bod, -.7, H), v(pred, -.7, H), hreben);
        if (i === 1) s.ctyr(v(pred, -1, -.05), v(pred, 1, -.05), v(pred, .7, H), v(pred, -.7, H), hreben);
      }
      pred = bod;
    }
  }
}

// Strmá sedlová střecha s hřebenem podél z a prohnutými boky, jaké mají thajské a laoské chrámy.
// Pole má lem v jiné barvě, na štítech jsou zlaté lišty a rohy.
export function sedlova(s, { a, z0, z1, y, h, prohyb = .42, zved = 0, barva, lem, lista, stit, ozdoba = P.ozdoba, tl = .16, jemne = true, roh = 1, povrch = P.tasky }) {
  const L = z1 - z0, stred = (z0 + z1) / 2, nv = jemne ? 6 : 3, okraj = Math.min(.09, .7 / L);
  const bod = (k, z, t) => [k * a * (1 - t), y + h * rez(t, prohyb) + zved * (1 - t) ** 2 * Math.abs((z - stred) / (L / 2)) ** 3, z];
  s.povrch(povrch);
  for (const k of zn) {
    const pas = (u0, u1, t0, t1, c, n) => s.plocha((u, w) => bod(k, k > 0 ? z1 - L * (u0 + (u1 - u0) * u) : z0 + L * (u0 + (u1 - u0) * u), t0 + (t1 - t0) * w), zved ? 4 : 1, n, c);
    if (lem != null && jemne) {
      pas(0, okraj, 0, 1, lem, nv); pas(1 - okraj, 1, 0, 1, lem, nv);
      pas(okraj, 1 - okraj, 0, .12, lem, 1); pas(okraj, 1 - okraj, .12, 1, barva, nv);
    } else pas(0, 1, 0, 1, barva, nv);
  }
  s.povrch(P.hladky);
  for (const k of zn) {
    s.ctyr(...(k > 0 ? [[a, y - tl, z1], [a, y - tl, z0], [a, y, z0], [a, y, z1]] : [[-a, y - tl, z0], [-a, y - tl, z1], [-a, y, z1], [-a, y, z0]]), lista ?? barva);
    s.ctyr(...(k > 0 ? [[a, y - tl, z0], [a, y - tl, z1], [0, y - tl + .02, z1], [0, y - tl + .02, z0]] : [[-a, y - tl, z1], [-a, y - tl, z0], [0, y - tl + .02, z0], [0, y - tl + .02, z1]]), 0x5b2f22);
  }
  for (const q of zn) {
    const z = q > 0 ? z1 : z0, m = nv;
    if (stit != null) {
      // Uvnitř ornament, po obvodu zlatý rám
      const d = z - q * .3, C = [0, y + h * .24, d], obrys = [];
      for (let i = 0; i <= m; i++) { const A = bod(q, z, i / m); obrys.push([A[0], i ? A[1] - .03 : y - tl, d]); }
      for (let i = m - 1; i >= 0; i--) { const A = bod(-q, z, i / m); obrys.push([A[0], i ? A[1] - .03 : y - tl, d]); }
      const ram = lista == null || a < 1.6 ? 1 : .84, vnitrek = obrys.map(o => [o[0] * ram, C[1] + (o[1] - C[1]) * ram, d]);
      for (let i = 0; i < obrys.length; i++) {
        const j = (i + 1) % obrys.length;
        s.povrch(ozdoba); s.troj(C, vnitrek[i], vnitrek[j], stit);
        if (ram < 1) { s.povrch(P.zlato); s.ctyr(obrys[i], obrys[j], vnitrek[j], vnitrek[i], lista); }
      }
      s.povrch(P.hladky);
    }
    if (lista == null || !jemne) continue;
    s.povrch(P.zlato);
    for (const k of zn) {
      let pred;
      for (let i = 0; i <= m; i++) {
        const A = bod(k, z, i / m), v = Math.min(.6, Math.max(.24, .05 * a)), d = .1;
        if (pred) {
          const o = [[pred[0], pred[1] - v * .4], [A[0], A[1] - v * .4], [A[0], A[1] + v * .6], [pred[0], pred[1] + v * .6]];
          for (const [zz, ven] of [[z + d, 1], [z - d, -1]]) {
            const p = o.map(([X, Y]) => [X, Y, zz]);
            if (ven * k < 0) s.ctyr(p[0], p[1], p[2], p[3], lista); else s.ctyr(p[1], p[0], p[3], p[2], lista);
          }
          const hore = [[pred[0], pred[1] + v * .6, z + d], [A[0], A[1] + v * .6, z + d], [A[0], A[1] + v * .6, z - d], [pred[0], pred[1] + v * .6, z - d]];
          if (k < 0) s.ctyr(...hore, lista); else s.ctyr(hore[1], hore[0], hore[3], hore[2], lista);
          // Podhled mezi lištou a štítem, jinak by tudy prosvítala obloha
          const zp = Math.max(z, z - q * .32), zz = Math.min(z, z - q * .32), dole = [[pred[0], pred[1] - .02, zp], [A[0], A[1] - .02, zp], [A[0], A[1] - .02, zz], [pred[0], pred[1] - .02, zz]];
          s.povrch(P.hladky); if (k > 0) s.ctyr(...dole, 0x6d2c20); else s.ctyr(dole[1], dole[0], dole[3], dole[2], 0x6d2c20); s.povrch(P.zlato);
        }
        pred = A;
      }
      // Zahnutý konec u okapu
      if (roh) s.tyc([k * a, y, z], [k * (a + .5 * roh), y + .62 * roh, z], .11, .03, lista, { n: 4, vicka: false });
    }
    // Štíhlý roh na vrcholu štítu
    if (roh) {
      const v = y + h, R = roh;
      s.tyc([0, v, z], [0, v + .8 * R, z + q * .55 * R], .13, .09, lista, { n: 5, vicka: false });
      s.tyc([0, v + .8 * R, z + q * .55 * R], [0, v + 1.7 * R, z + q * .3 * R], .09, .02, lista, { n: 5, vicka: false });
    }
    s.povrch(P.hladky);
  }
}

// Čtvercová nebo obdélná stanová střecha s přesahem a mírným prohnutím.
export function stan(s, { a, b = a, y, h, vrch = 0, prohyb = .25, barva, okraj = barva, podhled = okraj, tl = .16, presah = 0, povrch = P.tasky, jemne = true, zved = 0 }) {
  const nv = prohyb && jemne ? 4 : 1, nu = zved && jemne ? 6 : 1, k = t => 1 - t * (1 - vrch);
  s.povrch(povrch);
  for (const [u, A, B] of [[0, a, b], [PI, a, b], [PI / 2, b, a], [-PI / 2, b, a]]) s.posun([0, 0, 0], u, () => {
    s.povrch(povrch);
    s.plocha((p, t) => [(2 * p - 1) * A * k(t), y + h * rez(t, prohyb) + zved * Math.abs(2 * p - 1) ** 3 * (1 - t) ** 2, B * k(t)], nu, nv, barva);
    s.povrch(P.hladky);
    for (let i = 0; i < nu; i++) {
      const p0 = 2 * i / nu - 1, p1 = 2 * (i + 1) / nu - 1, v = p => y + zved * Math.abs(p) ** 3, c = B - presah, m = A - presah;
      s.ctyr([p0 * A, v(p0) - tl, B], [p1 * A, v(p1) - tl, B], [p1 * A, v(p1), B], [p0 * A, v(p0), B], okraj);
      if (presah) s.ctyr([p0 * m, y - tl + .05, c], [p1 * m, y - tl + .05, c], [p1 * A, v(p1) - tl, B], [p0 * A, v(p0) - tl, B], podhled);
    }
  });
  if (vrch) s.ctyr([-a * vrch, y + h, b * vrch], [a * vrch, y + h, b * vrch], [a * vrch, y + h, -b * vrch], [-a * vrch, y + h, -b * vrch], barva);
}

// Křivka hladce prochází danými body, t běží od prvního k poslednímu.
export const krivka = p => t => {
  const n = p.length - 1, q = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(q), u = q - i, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)];
  return [0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u)).map((v, k) => k ? v : Math.max(0, v));
};

// Kopule na válcovém bubnu. Tvar: polokoule, cibule, lomená nebo nízká, `zebra` je počet žeber.
const tvary = {
  polokoule: [[1, 0], [.985, .16], [.92, .37], [.79, .58], [.58, .79], [.3, .94], [0, 1]],
  cibule: [[.9, 0], [1.05, .12], [1.13, .27], [1.08, .45], [.86, .64], [.52, .81], [.2, .93], [0, 1.06]],
  lomena: [[.98, 0], [1.03, .16], [1, .36], [.86, .58], [.6, .79], [.28, .95], [0, 1.05]],
  kuzel: [[1, 0], [.82, .24], [.5, .56], [.2, .84], [0, 1]],
};
export function kopule(s, { x = 0, z = 0, y, r, h = r, tvar = 'polokoule', barva, buben = 0, barvaBubnu = barva, okna, zebra = 0, jemne = true, povrch = P.hladky, hrot, mesic = false }) {
  const n = jemne ? 22 : 10;
  if (buben) {
    s.rotace([[r * 1.02, y - .3], [r * 1.02, y + buben - .12], [r * 1.09, y + buben - .1], [r * 1.09, y + buben + .06], [r * .98, y + buben + .08]], barvaBubnu, { x, z, n: jemne ? 20 : 10 });
    if (okna != null && jemne) {
      const m = Math.max(6, Math.min(16, Math.round(r * 2.4)));
      s.povrch(P.okno);
      for (let i = 0; i < m; i++) s.posun([x, 0, z], (i + .5) / m * 2 * PI, () => {
        const w = Math.min(.42, r * .11), d = y + buben * .18, u = y + buben * .72, R = r * 1.035;
        s.ctyr([-w, d, R], [w, d, R], [w, u, R], [-w, u, R], okna); s.troj([-w, u, R], [w, u, R], [0, u + w * 1.1, R], okna);
      });
      s.povrch(P.hladky);
    }
  }
  s.povrch(povrch);
  // Hladký obrys z několika bodů. U žebrované báně se poloměr mírně vlní.
  const p = tvary[tvar].map(([a, b]) => [a * r, y + buben + b * h]), f = krivka(p), nu = zebra && jemne ? zebra * 2 : n;
  s.plocha((u, w) => {
    const [q, v] = f(w), k = u * 2 * PI, m = q * (zebra && jemne ? 1 + .04 * Math.cos(k * zebra) * (1 - w) : 1);
    return [x + m * Math.sin(k), v, z + m * Math.cos(k)];
  }, nu, jemne ? 10 : 5, barva);
  s.povrch(P.hladky);
  if (hrot != null) hrotice(s, x, p.at(-1)[1] - .04, z, Math.max(.5, r * .3), hrot, mesic, jemne);
}

// Hrot s koulemi, u mešit zakončený půlměsícem.
export function hrotice(s, x, y, z, h, barva, mesic = true, jemne = true) {
  s.povrch(P.zlato);
  s.rotace([[h * .1, y - .1], [h * .05, y + h * .1], [h * .13, y + h * .22], [h * .045, y + h * .36], [h * .09, y + h * .47], [h * .03, y + h * .58], [.012, y + h * (mesic ? .78 : 1.1)]], barva, { x, z, n: jemne ? 8 : 4 });
  if (mesic && jemne) {
    // Srpek otevřený nahoru, uprostřed nejširší.
    const r = h * .2, Y = y + h * .78 + r, n = 8, bod = (i, k, q) => { const u = PI / 2 + .45 + (2 * PI - .9) * i / n, w = r * (1 - k * .36 * Math.sin(PI * i / n)); return [x + w * Math.cos(u), Y + w * Math.sin(u), z + q]; };
    for (let i = 0; i < n; i++) for (const q of zn) { const p = [bod(i, 0, .02 * q), bod(i + 1, 0, .02 * q), bod(i + 1, 1, .02 * q), bod(i, 1, .02 * q)]; if (q < 0) s.ctyr(...p, barva); else s.ctyr(p[1], p[0], p[3], p[2], barva); }
  }
  s.povrch(P.hladky);
}

// Hranatý sloup s patkou a hlavicí.
export function sloup(s, x, z, y0, y1, r, barva, patka) {
  s.kvadr([x - r, y0, z - r], [x + r, y1, z + r], barva);
  if (patka != null) s.kvadr([x - r * 1.5, y0, z - r * 1.5], [x + r * 1.5, y0 + r * 1.3, z + r * 1.5], patka);
}

// Schodiště před vstupem, stoupá k stavbě.
export function schody(s, { x = 0, z, w, y, n = Math.max(2, Math.round(y / .17)), hl = .3, barva }) {
  for (let i = 0; i < n; i++) s.kvadr([x - w / 2, i ? y * i / n - .02 : -.6, z], [x + w / 2, y * (i + 1) / n, z + hl * (n - i)], barva);
}
