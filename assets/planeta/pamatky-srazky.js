// Srážky s modely památek. Svislice v místě hráče protne trojúhelníky modelu
// a z jejich horních a dolních stran vznikne podlaha a strop. Dá se tak projít
// pod obloukem i mezi kameny, zeď ale nepustí.
const BUNKA = 4, POSUN = 2048;

// Trojúhelníky v místních osách stavby, devět čísel na každý.
export function srazkyModelu(body) {
  const bunky = new Map(), id = (i, j) => (i + POSUN) * 2 * POSUN + j + POSUN;
  for (let o = 0; o < body.length; o += 9) {
    const ax = body[o], az = body[o + 2], bx = body[o + 3], bz = body[o + 5], cx = body[o + 6], cz = body[o + 8];
    // Svislá stěna nemá v půdorysu plochu, zastoupí ji horní strana zdi.
    if (Math.abs((bx - ax) * (cz - az) - (cx - ax) * (bz - az)) < 1e-5) continue;
    const i1 = Math.floor(Math.max(ax, bx, cx) / BUNKA), j0 = Math.floor(Math.min(az, bz, cz) / BUNKA), j1 = Math.floor(Math.max(az, bz, cz) / BUNKA);
    for (let i = Math.floor(Math.min(ax, bx, cx) / BUNKA); i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const k = id(i, j), v = bunky.get(k);
      if (v) v.push(o); else bunky.set(k, [o]);
    }
  }
  let mx = NaN, mz = NaN, useky = [];
  // Plné úseky svislice seshora dolů, každý má spodek a vrch.
  function sloupec(x, z) {
    if (x === mx && z === mz) return useky;
    mx = x; mz = z; useky = [];
    const v = bunky.get(id(Math.floor(x / BUNKA), Math.floor(z / BUNKA)));
    if (!v) return useky;
    const zasahy = [];
    for (const o of v) {
      const ax = body[o] - x, az = body[o + 2] - z, bx = body[o + 3] - x, bz = body[o + 5] - z, cx = body[o + 6] - x, cz = body[o + 8] - z;
      const a = bx * cz - cx * bz, b = cx * az - ax * cz, c = ax * bz - bx * az, s = a + b + c;
      if (s > 0 ? a < 0 || b < 0 || c < 0 : a > 0 || b > 0 || c > 0) continue;
      zasahy.push([(a * body[o + 1] + b * body[o + 4] + c * body[o + 7]) / s, s < 0 ? 1 : -1]);
    }
    // Ve stejné výšce napřed končí horní těleso, potom začíná spodní.
    zasahy.sort((p, q) => q[0] - p[0] || p[1] - q[1]);
    let hloubka = 0, vrch = 0;
    for (const [y, smer] of zasahy) {
      if (smer > 0) { if (!hloubka++) vrch = y; }
      else if (hloubka && !--hloubka) useky.push([y, vrch]);
    }
    if (hloubka) useky.push([-Infinity, vrch]);
    return useky;
  }
  return {
    // Nejvyšší podlaha, na kterou postava dosáhne. Co má spodek nad hlavou, to nevadí.
    podlaha(x, z, y = Infinity, vyska = 1.8) {
      for (const [spodek, vrch] of sloupec(x, z)) if (spodek <= y + vyska - .001) return vrch;
      return -Infinity;
    },
    strop(x, z, y) {
      let s = Infinity;
      for (const [spodek] of sloupec(x, z)) if (spodek > y) s = spodek;
      return s;
    },
  };
}
