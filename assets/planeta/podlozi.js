// Množství viditelné oblohy odhadujeme z okolních kopců a budov.
// Výpočet ve workeru má pevný počet vzorků na bod i na horách a v centrech měst.
export function okoliTerenu({ size, step, heights }, strecha, kod) {
  const osa = (size - 1) / 2;
  const stiny = new Float32Array(heights.length);
  const relief = new Float32Array(heights);
  const povrchy = new Float32Array(heights.length * 2);
  const stride = size + 1, soucet = new Uint32Array(stride * stride);
  for (let i = 0; i < relief.length; i++) {
    const x = (i % size - osa) * step, z = (Math.floor(i / size) - osa) * step;
    const vrch = strecha(x, z);
    relief[i] = Math.max(vrch, heights[i]);
    const t = (Math.floor(i / size) + 1) * stride + i % size + 1;
    soucet[t] = soucet[t - 1] + soucet[t - stride] - soucet[t - stride - 1] + Number(vrch > heights[i]);
    if (kod[i] === 102) povrchy[i * 2] = 1;
    else if (kod[i] === 50) povrchy[i * 2] = .65;
    else if (!kod[i] && vrch > heights[i]) povrchy[i * 2] = .62;
    if (kod[i] === 101 || kod[i] === 60) povrchy[i * 2 + 1] = 1;
  }
  for (let k = 0; k < heights.length; k++) {
    const x = k % size, z = Math.floor(k / size), h = heights[k];
    // Jen pro mezery v mapě. V husté zástavbě odhadneme povrch dvora
    // z podílu střech v okolí, ale ponecháme zaznamenané parky a zahrady.
    if (!kod[k] && h > 0) {
      const a = Math.max(0, x - 6), b = Math.min(size, x + 7);
      const c = Math.max(0, z - 6), d = Math.min(size, z + 7);
      const budovy = soucet[d * stride + b] - soucet[c * stride + b] - soucet[d * stride + a] + soucet[c * stride + a];
      const podil = budovy / ((b - a) * (d - c));
      povrchy[2 * k] = Math.max(povrchy[2 * k], Math.min(.69, 2.8 * (podil - .08)));
    }
    let zakryti = 0;
    for (const [dx, dz] of smery) {
      let nej = 0;
      for (let r = 1; r <= 16; r *= 2) {
        const a = x + r * dx, b = z + r * dz;
        if (a < 0 || a >= size || b < 0 || b >= size) break;
        const sklon = (relief[a + size * b] - h) / (r * step);
        if (sklon > nej) nej = sklon;
      }
      zakryti += nej / (nej + .85);
    }
    stiny[k] = 1 - .66 * zakryti / smery.length;
  }
  return { stiny, povrchy };
}
const smery = [[1, 0], [0, 1], [-1, 0], [0, -1]];

// Plynule opakovatelné kanály pro barvu, jemný reliéf a zlomy ve skále.
// Vzniknou jednou v zařízení a ve vzdálených mipmapách se průměrují.
let rastr;
export function texturaTerenu() {
  if (rastr) return rastr;
  let stav = 937345;
  const los = () => {
    stav = (Math.imul(stav, 1664525) + 1013904223) >>> 0;
    return stav / 4294967296;
  };
  const n = 256;
  const vrstva = new Float32Array(n * n);
  const zrno = new Float32Array(n * n);
  const pukliny = new Float32Array(n * n);
  for (let r = 1; r <= 32; r *= 2) {
    const m = n / r;
    const pole = Float32Array.from({ length: m * m }, los);
    for (let j = 0; j < n; j++) {
      const z = j / r, b = Math.floor(z), d = (b + 1) % m;
      const v = (z - b) ** 2 * (3 - 2 * (z - b));
      for (let i = 0; i < n; i++) {
        const x = i / r, a = Math.floor(x), c = (a + 1) % m, k = i + n * j;
        const u = (x - a) ** 2 * (3 - 2 * (x - a));
        const f = (1 - v) * ((1 - u) * pole[a + m * b] + u * pole[c + m * b]) +
          v * ((1 - u) * pole[a + m * d] + u * pole[c + m * d]) - .5;
        vrstva[k] += f * Math.sqrt(r);
        zrno[k] += f / Math.sqrt(r);
        if (r >= 4) pukliny[k] += (Math.abs(f) - .18) * r;
      }
    }
  }
  const pixely = new Uint8ClampedArray(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    pixely[4 * i] = 128 + vrstva[i] * 24;
    pixely[4 * i + 1] = 128 + zrno[i] * 153;
    pixely[4 * i + 2] = 128 + pukliny[i] * 10;
    pixely[4 * i + 3] = 255;
  }
  rastr = new Uint8Array(pixely.buffer);
  return rastr;
}
