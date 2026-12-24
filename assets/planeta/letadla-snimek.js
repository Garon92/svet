// Najde na leteckém snímku letadla, která na něm stála, aby jejich modely ve hře
// parkovaly na stejných místech. Trup, křídla a ocas musí být světlejší než zem
// vedle nich. Zkouší se kurs po dvanácti stupních a čtyři velikosti, nálezy se pak zpřesní.
const ROZPETI = [28, 35, 46, 61], RADIUS = 48, POMER = 1.06, HRUD = .13;
const VAHY = [1, 1, 1.3, 1.3, .7, .6, .6, .25], SOUCET = VAHY.reduce((a, b) => a + b);
// Skóre, od kterého je nález letadlem. Volné plochy bez brány potřebují víc.
export const JISTE = 27;

// Body šablony v metrech: u dopředu od přídě (proto záporné), v do strany. Posouvá se
// podle bodu na hrudi trupu. První seznam leží na letadle, druhý na zemi těsně vedle něj.
function sablona(S, L) {
  const kridlo = (s, t) => [-.4 * L - .27 * S * t, s * (2.2 + t * (S / 2 - 2.2))], b = Math.max(5.2, .13 * S);
  const vedle = (s, body) => body.flatMap(t => [.15 * L, -.13 * L].map(d => [kridlo(s, t)[0] + d, kridlo(s, t)[1]]));
  return [
    [[-.06, -.13, -.2, -.27].map(u => [u * L, 0]), [-.07, -.16, -.25].flatMap(u => [[u * L, b], [u * L, -b]])],
    [[-.62, -.7, -.78, -.86].map(u => [u * L, 0]), [-.66, -.74, -.81].flatMap(u => [[u * L, b], [u * L, -b]])],
    ...[-1, 1].map(s => [[.18, .34, .5, .66, .82].map(t => kridlo(s, t)), vedle(s, [.4, .6, .8])]),
    [[[-.945 * L, -.1 * S], [-.945 * L, .1 * S], [-.93 * L, -.05 * S], [-.93 * L, .05 * S]],
      [[-1.06 * L, -.09 * S], [-1.06 * L, .09 * S], [-.945 * L, -.27 * S], [-.945 * L, .27 * S]]],
    ...[-1, 1].map(s => [[.62, .74, .86].map(t => kridlo(s, t)), [1.13, 1.2, 1.27].map(t => kridlo(s, t))]),
    [[-.05, -.08, -.11].map(u => [u * L, 0]), [[.05 * L, 0], [.08 * L, -.03 * S], [.08 * L, .03 * S], [.1 * L, 0]]]
  ];
}
const pamet = new Map();
function posuny(S, L, smer, krok, n) {
  const klic = S.toFixed(1) + '|' + L.toFixed(1) + '|' + smer.toFixed(3) + '|' + n;
  let q = pamet.get(klic);
  if (!q) {
    const c = Math.cos(smer) / krok, s = Math.sin(smer) / krok;
    q = sablona(S, L).map(([uvnitr, vne]) => [uvnitr, vne].map(b => Int32Array.from(b, ([u, v]) => Math.round((u + HRUD * L) * s + v * c) * n + Math.round((u + HRUD * L) * c - v * s))));
    pamet.set(klic, q);
  }
  return q;
}
const A = new Float32Array(12), B = new Float32Array(12);
// Hodnota na dané pozici seřazených vzorků. Vzorků je nejvýš dvanáct, stačí vkládání.
function poradi(pole, svet, i, o, k) {
  const m = o.length;
  for (let a = 0; a < m; a++) {
    const h = svet[i + o[a]];
    let b = a;
    while (b && pole[b - 1] > h) { pole[b] = pole[b - 1]; b--; }
    pole[b] = h;
  }
  return pole[k];
}
function skore(svet, dum, i, q, S, mez) {
  let soucet = 0, nejmin = 99, domu = 0, zeme = 0, slabych = 1;
  for (let g = 0; g < 8; g++) {
    const [uvnitr, vne] = q[g], m = uvnitr.length;
    for (let a = 0; a < m; a++) if (dum[i + uvnitr[a]] && ++domu > 1) return -99;
    const okoli = poradi(B, svet, i, vne, vne.length * 2 / 3 | 0);
    // Na světlém betonu se bílé letadlo liší méně než na asfaltu.
    if (!g) zeme = Math.min(2.2, Math.max(.8, 95 / (255 - okoli)));
    const r = (poradi(A, svet, i, uvnitr, m >> 2) - okoli) * zeme;
    if (g < 4 && r < nejmin) nejmin = r; else if (g === 4 && r + 8 < nejmin) nejmin = r + 8;
    if (nejmin < 1 && --slabych < 0) return -99;
    if (nejmin < 1) nejmin = 99;
    soucet += VAHY[g] * Math.min(42, Math.max(-22, r));
    // Trup rozhodne o většině míst dřív, než přijdou na řadu křídla.
    if (g === 1 && soucet < mez) return -99;
  }
  return soucet / SOUCET * (S / 35) ** .35;
}

// Průměr okolí ve čtverci o straně 2r + 1, počítaný klouzavě po řádcích a sloupcích.
function rozmaz(svet, n, r) {
  const a = new Float32Array(n * n), b = new Float32Array(n * n), w = 2 * r + 1;
  for (let j = 0; j < n; j++) for (let i = -r, s = 0; i < n + r; i++) {
    if (i + r < n) s += svet[j * n + i + r];
    if (i - r - 1 >= 0) s -= svet[j * n + i - r - 1];
    if (i >= 0 && i < n) a[j * n + i] = s / w;
  }
  for (let i = 0; i < n; i++) for (let j = -r, s = 0; j < n + r; j++) {
    if (j + r < n) s += a[(j + r) * n + i];
    if (j - r - 1 >= 0) s -= a[(j - r - 1) * n + i];
    if (j >= 0 && j < n) b[j * n + i] = s / w;
  }
  return b;
}

// Jeden nebo víc obrysů v bodech rastru, díry se tím vynechají samy.
export function vypln(obrysy, sirka, vyska, zapis) {
  let z0 = Infinity, z1 = -Infinity;
  for (const p of obrysy) for (const [, y] of p) { z0 = Math.min(z0, y); z1 = Math.max(z1, y); }
  for (let j = Math.max(0, Math.ceil(z0)); j <= Math.min(vyska - 1, z1); j++) {
    const pruseciky = [];
    for (const p of obrysy) for (let a = 0, b = p.length - 1; a < p.length; b = a++) {
      const [x, y] = p[a], [u, v] = p[b];
      if (y > j !== v > j) pruseciky.push(x + (j - y) / (v - y) * (u - x));
    }
    pruseciky.sort((a, b) => a - b);
    for (let a = 0; a + 1 < pruseciky.length; a += 2)
      for (let i = Math.max(0, Math.ceil(pruseciky[a])); i <= Math.min(sirka - 1, pruseciky[a + 1]); i++) zapis(j * sirka + i);
  }
}
export function podelCary(p, polomer, sirka, vyska, zapis) {
  for (let a = 1; a < p.length; a++) {
    const [x, y] = p[a - 1], [u, v] = p[a], kroku = Math.max(1, Math.ceil(Math.hypot(u - x, v - y) / polomer * 1.6));
    for (let k = 0; k <= kroku; k++) kruh(x + (u - x) * k / kroku, y + (v - y) * k / kroku, polomer, sirka, vyska, zapis);
  }
}
function kruh(x, y, r, sirka, vyska, zapis) {
  for (let j = Math.max(0, Math.ceil(y - r)); j <= Math.min(vyska - 1, y + r); j++) {
    const d = Math.sqrt(r * r - (j - y) ** 2);
    for (let i = Math.max(0, Math.ceil(x - d)); i <= Math.min(sirka - 1, x + d); i++) zapis(j * sirka + i);
  }
}

// Letiště: plochy a pojezdy z mapy, brany jsou body u terminálů. Stavby jsou obrysy
// v metrech, světové souřadnice x na východ a z na jih.
export function najdiLetadla({ rgba, n, krok, dx, dz }, { plochy = [], pojezdy = [], brany = [] }, stavby, mez = JISTE) {
  const bod = ([x, z]) => [n / 2 + (x + dx) / krok - .5, n / 2 + (z + dz) / krok - .5];
  const maska = new Uint8Array(n * n), dum = new Uint8Array(n * n), svet = new Uint8Array(n * n);
  for (const a of plochy) {
    const p = a.p.map(bod);
    vypln([p], n, n, k => { maska[k] = 1; });
    podelCary([...p, p[0]], 12 / krok, n, n, k => { maska[k] = 1; });
  }
  for (const c of pojezdy) podelCary(c.p.map(bod), 22 / krok, n, n, k => { maska[k] = 1; });
  for (const b of brany) kruh(...bod([b.x, b.z]), 82 / krok, n, n, k => { maska[k] = 1; });
  for (const p of stavby) vypln([p.map(bod)], n, n, k => { dum[k] = 1; });
  // Letadla jsou bílá, beton bývá žlutavý. Nejslabší barva je proto odliší líp než jas.
  for (let k = 0, i = 0; k < n * n; k++, i += 4) {
    const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
    svet[k] = .5 * Math.min(r, g, b) + .5 * (.299 * r + .587 * g + .114 * b);
  }
  const kraj = Math.ceil(RADIUS / krok * 1.6), nalezy = [], okoli = rozmaz(svet, n, 9), hrudi = [];
  for (let j = kraj; j < n - kraj; j += 2) for (let i = kraj; i < n - kraj; i += 2) {
    const k = j * n + i;
    if (maska[k] && !dum[k] && svet[k] > 95 && svet[k] - okoli[k] > .11 * (255 - okoli[k])) hrudi.push(k);
  }
  // Letadlo u terminálu k němu stojí čelem. Opačný směr je možný, ale vzácný.
  const kDomu = (i, smer, L) => {
    const c = Math.cos(smer) / krok, s = Math.sin(smer) / krok;
    let q = dum[i + Math.round((HRUD * L + 3) * s) * n + Math.round((HRUD * L + 3) * c)] ? .6 : 1;
    for (const d of [6, 12, 18, 24, 30]) if (dum[i + Math.round((HRUD * L + d) * s) * n + Math.round((HRUD * L + d) * c)]) { q *= 1.35; break; }
    for (const d of [6, 12, 18, 24, 30]) if (dum[i - Math.round(((1 - HRUD) * L + d) * s) * n - Math.round(((1 - HRUD) * L + d) * c)]) { q *= .8; break; }
    return q;
  };
  for (const S of ROZPETI) for (let h = 0; h < 30; h++) {
    const smer = h * Math.PI / 15, L = S * POMER, q = posuny(S, L, smer, krok, n);
    for (const k of hrudi) {
      let v = skore(svet, dum, k, q, S, 14);
      if (v > 6 && (v *= kDomu(k, smer, L)) > .5 * mez) nalezy.push([v, k, smer, S, L]);
    }
  }
  nalezy.sort((a, b) => b[0] - a[0]);
  // Stejné letadlo se ozve mnohokrát, v podobném směru a poloze stačí nejlepší dvě velikosti.
  const hrube = [];
  for (const a of nalezy) {
    if (hrube.length >= 260) break;
    const x = a[1] % n, y = a[1] / n | 0;
    if (hrube.every(b => Math.abs(b[1] % n - x) > 5 || Math.abs((b[1] / n | 0) - y) > 5 || Math.abs(b[3] - a[3]) > 12 || Math.cos(b[2] - a[2]) < .88)) hrube.push(a);
  }
  const zkus = (nej, k, smer, S, L) => {
    const v = skore(svet, dum, k, posuny(S, L, smer, krok, n), S, 14);
    if (v < 6 || v * 1.35 <= nej[0]) return nej;
    const w = v * kDomu(k, smer, L);
    return w > nej[0] ? [w, k, smer, S, L] : nej;
  };
  // Nejdřív směr a poloha, potom velikost a štíhlost, nakonec ještě jednou poloha.
  const doladPolohu = (a, h, d) => {
    let nej = a;
    for (let s = -h; s <= h; s++) for (let y = -d; y <= d; y++) for (let x = -d; x <= d; x++)
      if (s || y || x) nej = zkus(nej, a[1] + y * n + x, a[2] + s * .07, a[3], a[4]);
    return nej;
  };
  const jemne = hrube.map(a => {
    let nej = doladPolohu(a, 2, 1);
    const [, k, smer, S] = nej;
    for (const m of [.84, .92, 1, 1.1]) for (const stihlost of [.98, 1.1]) for (const d of [-2, 0, 2])
      nej = zkus(nej, k + Math.round(d * Math.sin(smer)) * n + Math.round(d * Math.cos(smer)), smer, S * m, S * m * stihlost);
    return doladPolohu(nej, 1, 1);
  }).sort((a, b) => b[0] - a[0]);
  const letadla = [];
  for (const [v, k, smer, S, L] of jemne) {
    if (v < mez) break;
    const x = (k % n + .5 - n / 2) * krok - dx + HRUD * L * Math.cos(smer), z = ((k / n | 0) + .5 - n / 2) * krok - dz + HRUD * L * Math.sin(smer), sx = x - .45 * L * Math.cos(smer), sz = z - .45 * L * Math.sin(smer);
    if (letadla.every(b => Math.hypot(b.sx - sx, b.sz - sz) > .42 * (b.rozpeti + S))) letadla.push({ x, z, sx, sz, smer, rozpeti:S, delka:L, jistota:v });
  }
  pamet.clear();
  letadla.hrudi = hrudi.length;
  return letadla;
}
