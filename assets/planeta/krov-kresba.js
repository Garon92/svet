// Krov zblízka i z dálky: zeď nad okapem ve stejném zdivu jako stěna pod ní, okna ve štítech,
// žlaby, podbití a kraje štítů. Samotné svahy kreslí domy.js ze stejné sítě, po které se chodí.
import { osazeni } from './ctvrt.js?v=ee586d93';
import { krovDomu, sklonKrovu } from './strechy.js?v=ee586d93';
import { stenyKrovu, okrajeKrovu } from './krov.js?v=ee586d93';
import { poleSteny } from './pruceli.js?v=ee586d93';
import { BEZ_OKEN, svepomoc } from './slepa-pole.js?v=ee586d93';

// Zeď nad okapem. zdi = stěny tak, jak se nakreslily, podle pořadí hran. Plná zeď pokračuje svým
// zdivem, zeď s okny průčelím bez oken.
export function stitove(d, zdi, bod, c, nahoz, pole) {
  const k = krovDomu(d), m = sklonKrovu(d), { y } = d, o = osazeni(d);
  let slepe = false;
  for (const { i, usek:[od, a, do_, b] } of stenyKrovu(k)) {
    const f = zdi[i];
    if (!f) continue;
    const dx = f.xx - f.x, dz = f.zz - f.z, barva = f.kod && f.pozarni && nahoz || c;
    const n = f.kod ? 0 : poleSteny(d, f, o).n, u0 = 1024 * o.arch + (Math.floor((d.stylSekce ?? d.styl) * 137) + i * 17) % 193;
    if (!f.kod !== slepe) pole?.((slepe = !f.kod) ? BEZ_OKEN : 0);
    const roh = (t, h) => bod(f.x + dx * t, y + h * m, f.z + dz * t, barva, f.kod ? -f.kod : u0 + n * t, f.kod ? 12.5 : o.posun + o.patra + h * m / o.krok, 1);
    if (a > .001) { roh(od, 0); roh(od, a); roh(do_, b); }
    if (b > .001) { roh(od, 0); roh(do_, b); roh(do_, 0); }
  }
  if (slepe) pole?.(0);
}

const lista = [0xe9e6dd, 0xe9e6dd, 0x5d4837, 0x46392f, 0x8c9092, 0xd8d2c2], zlaby = [0x8f9496, 0x6e5a4b, 0xc9c8c2, 0x55585a];

// Okraje střechy u blízkých domů. Vrací, kolik jich nakreslil.
export function kresliOkraje(d, bod, barva, stat, zbyva) {
  const k = krovDomu(d), m = sklonKrovu(d), { y, krov:{ presah, presahStitu }, styl } = d, okraje = okrajeKrovu(k);
  if (okraje.length > zbyva) return zbyva;
  const L = barva(lista[Math.floor(styl * 53.7 % 1 * lista.length)]), Z = barva(zlaby[Math.floor(styl * 91.3 % 1 * zlaby.length)]);
  const zlab = svepomoc(stat) < .4, konce = new Map(), klic = ([x, z]) => Math.round(x * 50) + ',' + Math.round(z * 50);
  for (const e of okraje) if (e.okap) for (const t of [e.a, e.b]) konce.set(klic(t), (konce.get(klic(t)) || 0) + 1);
  const ctverec = (a, b, c, e, barva, jas) => { for (const q of [a, b, c, a, c, e]) bod(q[0], q[1], q[2], barva, -1, 0, jas); };
  for (const { a, b, ha, hb, nx, nz, okap } of okraje) {
    const A = y + ha * m, B = y + hb * m;
    // Bod okraje posunutý o s dovnitř a o v dolů.
    const p = (konec, s, v) => konec ? [b[0] + nx * s, B - v, b[1] + nz * s] : [a[0] + nx * s, A - v, a[1] + nz * s];
    if (!okap) {
      ctverec(p(0, 0, -.02), p(1, 0, -.02), p(1, 0, .17), p(0, 0, .17), L, .92);
      if (presahStitu > .1) ctverec(p(0, 0, .17), p(1, 0, .17), p(1, presahStitu, .17), p(0, presahStitu, .17), L, .5);
      continue;
    }
    const dno = zlab ? .1 : .13;
    if (zlab) {
      ctverec(p(0, -.11, .015), p(1, -.11, .015), p(1, -.09, .1), p(0, -.09, .1), Z, .95);
      ctverec(p(0, -.09, .1), p(1, -.09, .1), p(1, 0, .11), p(0, 0, .11), Z, .55);
      ctverec(p(0, -.11, .015), p(1, -.11, .015), p(1, 0, .05), p(0, 0, .05), Z, .3);
    } else ctverec(p(0, 0, 0), p(1, 0, 0), p(1, 0, dno), p(0, 0, dno), L, .85);
    ctverec(p(0, 0, dno), p(1, 0, dno), p(1, presah, dno), p(0, presah, dno), L, .5);
    // Kde okap nenavazuje na další, je vidět bok podbití.
    for (const [t, i] of [[a, 0], [b, 1]]) if (konce.get(klic(t)) === 1) ctverec(p(i, 0, 0), p(i, 0, dno), p(i, presah, dno), p(i, presah, -presah * m), L, .8);
  }
  return okraje.length;
}
