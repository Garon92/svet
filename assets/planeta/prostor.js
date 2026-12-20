// Pravotočivá soustava v metrech. +X je východ, +Z jih, Y výška nad hladinou.
export const DIL = 256;
export const MEZ = 1000;
export const omez = (x, a, b) => Math.min(b, Math.max(a, x));
export const klic = (x, z) => x + ',' + z;
export const metry = (lat) => 111320 * Math.cos(lat * Math.PI / 180);
const RAD = Math.PI / 180;
const delka = (lon) => ((lon % 360 + 540) % 360) - 180;
// Mapové dlaždice používají místní metry. Na polárních čepičkách měříme
// vzdálenost přímo od pólu, aby i přelet přes 90° měl spojitý průběh.
export function doMapy([lon, lat], x, z) {
  if (Math.abs(lat) <= 85) return [delka(lon + x / metry(lat)), lat - z / 111320];
  const s = Math.sign(lat), r = (90 - Math.abs(lat)) * 111320 + z * s;
  return [delka(lon + Math.atan2(x, r) / RAD), s * (90 - Math.hypot(x, r) / 111320)];
}
export function zMapy([lon, lat], [a, b]) {
  const d = delka(a - lon);
  if (Math.abs(lat) <= 85) return [d * metry(lat), (lat - b) * 111320];
  const s = Math.sign(lat), r = (90 - s * b) * 111320;
  return [r * Math.sin(d * RAD), s * (r * Math.cos(d * RAD) - (90 - Math.abs(lat)) * 111320)];
}

// Vrací výšku na přesně stejném trojúhelníku jako vykreslená síť (úhlopříčka SV–JZ).
export function povrch({ size, step, heights }) {
  const stred = (size - 1) / 2;
  return (x, z) => {
    const a = omez(stred + x / step, 0, size - 1);
    const b = omez(stred + z / step, 0, size - 1);
    const i = Math.min(size - 2, Math.floor(a)), j = Math.min(size - 2, Math.floor(b));
    const k = i + j * size, u = a - i, v = b - j;
    return u + v <= 1
      ? heights[k] * (1 - u - v) + heights[k + 1] * u + heights[k + size] * v
      : heights[k + size + 1] * (u + v - 1) + heights[k + 1] * (1 - v) + heights[k + size] * (1 - u);
  };
}

export function uvnitr(p, x, z) {
  let ano = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i], [c, d] = p[j];
    if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) ano = !ano;
  }
  return ano;
}

export function meze(p) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const [x, z] of p) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    z0 = Math.min(z0, z); z1 = Math.max(z1, z);
  }
  return { x0, x1, z0, z1 };
}

function vyskaStitu(b, x, z) {
  // Na každé stěně valbové střechy výška roste lineárně od okapu k vrcholu.
  const dx = (b.x0 + b.x1) / 2 - x, dz = (b.z0 + b.z1) / 2 - z;
  for (let i = 0; i < b.p.length; i++) {
    const [u, v] = b.p[i], [a, c] = b.p[(i + 1) % b.p.length];
    const t = (a - x) * (v - z) - (c - z) * (u - x);
    const r = (u - x) * dz - (v - z) * dx;
    const l = dx * (c - z) - dz * (a - x);
    const soucet = t + r + l;
    if (soucet && t / soucet >= 0 && r / soucet >= 0 && l / soucet >= 0) return 1.4 * t / soucet;
  }
  return 0;
}

// Malé buňky i pro dlouhé budovy. Kolize zůstávají při všech úrovních detailu.
export function indexBudov(budovy) {
  const bunky = new Map(), bunka = (x) => Math.floor(x / 32);
  for (const b of budovy) {
    for (let x = bunka(b.x0); x <= bunka(b.x1); x++) for (let z = bunka(b.z0); z <= bunka(b.z1); z++) {
      const i = klic(x, z);
      if (!bunky.has(i)) bunky.set(i, []);
      bunky.get(i).push(b);
    }
  }
  return (x, z) => {
    let vrch = -Infinity;
    const blizke = bunky.get(klic(bunka(x), bunka(z)));
    if (blizke) for (const b of blizke) {
      if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && b.y + 1.4 > vrch && uvnitr(b.p, x, z)) {
        vrch = Math.max(vrch, b.y + (b.stit ? vyskaStitu(b, x, z) : 0));
      }
    }
    return vrch;
  };
}

export function generator(s) {
  let stav = 2166136261;
  for (const znak of '1/' + s) stav = Math.imul(stav ^ znak.charCodeAt(0), 16777619);
  return () => {
    stav = (Math.imul(stav, 1664525) + 1013904223) >>> 0;
    return stav / 4294967296;
  };
}
