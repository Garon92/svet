// Kolik metrů měří na zdi jedno pole oken a jedno patro. Shader by to musel odhadovat z rozdílu
// sousedních pixelů a zblízka by mu zaokrouhlovací chyba roztřásla hrany oken i odsazení skla.
// Rozměr se vejde do jednoho bajtu, krok je jedno procento. Nula znamená, že rozměr neznáme.
const NEJMENE = .8, ROZSAH = Math.log(12);
export const kodMiry = m => m > 0 && Number.isFinite(m) ? Math.max(1, Math.min(255, Math.round(255 * Math.log(m / NEJMENE) / ROZSAH))) : 0;
export const miraZKodu = k => NEJMENE * Math.exp(k / 255 * ROZSAH);

// Vrací čtveřice bajtů: pořadí vrstvy, šířku pole, výšku patra a kód balkonů (balkony.js).
// Trojúhelníky zdí mají kladné souřadnice, první pole oken a druhá patra.
export function miraSten(pozice, uv, poradi, balkony = []) {
  const n = pozice.length / 3, ven = new Uint8Array(4 * n);
  for (let i = 0; i < n; i++) ven[4 * i] = poradi[i];
  for (const [od, do_, kod] of balkony) for (let i = od; i < do_; i++) ven[4 * i + 3] = kod;
  for (let i = 0; i + 2 < n; i += 3) {
    if (!(uv[2 * i] >= 0)) continue;
    const a = 3 * i, b = a + 3, c = a + 6;
    const x1 = pozice[b] - pozice[a], y1 = pozice[b + 1] - pozice[a + 1], z1 = pozice[b + 2] - pozice[a + 2];
    const x2 = pozice[c] - pozice[a], y2 = pozice[c + 1] - pozice[a + 1], z2 = pozice[c + 2] - pozice[a + 2];
    // Vodorovný směr podél zdi vychází z její normály.
    const nx = y1 * z2 - z1 * y2, nz = x1 * y2 - y1 * x2, d = Math.hypot(nx, nz);
    if (d < 1e-6) continue;
    const s1 = (z1 * nx - x1 * nz) / d, s2 = (z2 * nx - x2 * nz) / d, det = s1 * y2 - s2 * y1;
    if (Math.abs(det) < 1e-6) continue;
    const u1 = uv[2 * i + 2] - uv[2 * i], u2 = uv[2 * i + 4] - uv[2 * i];
    const v1 = uv[2 * i + 3] - uv[2 * i + 1], v2 = uv[2 * i + 5] - uv[2 * i + 1];
    const pole = kodMiry(Math.abs(det / (u1 * y2 - u2 * y1))), patro = kodMiry(Math.abs(det / (s1 * v2 - s2 * v1)));
    for (let k = i; k < i + 3; k++) { ven[4 * k + 1] = pole; ven[4 * k + 2] = patro; }
  }
  return ven;
}

export const miraVrcholu = `
  // Kód nula nechá běžné rozměry.
  miraZdi=vec3(mix(vec2(3.2),${NEJMENE}*exp(poradi.yz*${(ROZSAH / 255).toFixed(8)}),step(vec2(.5),poradi.yz)),poradi.w);`;
