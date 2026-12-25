// Kresba vjezdů a garážových vrat. Kudy vjezd vede, rozhoduje vjezdy.js.
import { barvaUlice } from './ulice-data.js?v=423d6fd3';
import { GARAZOVE, kodDveri } from './dvere.js?v=423d6fd3';

// Zpevněný pruh od domu k chodníku nebo k silnici. Leží na terénu stejně jako ulice.
export function kresliVjezd(V, krok, { bod, barva, teren, orez, rozdelPruh }) {
  const { rohy:[a, b], paty:[levy, pravy], W } = V, [kod, odstin] = barvaUlice(V.povrch, 0x6b6c6d, -3), c = barva(odstin), n = W / 32;
  const sirka = kod === -3 ? .25 : kod <= -79 ? .42 : n, sypky = kod <= -79;
  const plocha = (p, c, jas) => rozdelPruh(p, krok, cast => {
    const q = orez ? orez(cast) : cast, pridej = ([x, z, u, v, y]) => bod(x, teren(x, z) + y, z, c, u, v, jas);
    for (let i = 2; i < q.length; i++) { pridej(q[0]); pridej(q[i - 1]); pridej(q[i]); }
  });
  plocha([[...a, kod - sirka, 0, .05], [...b, kod + sirka, 0, .05], [...pravy.slice(0, 2), kod + sirka, pravy[2], .05], [...levy.slice(0, 2), kod - sirka, levy[2], .05]], c, V.odstin);
  if (sypky || V.los < .45) return;
  // Část vjezdů lemuje úzký betonový obrubník.
  const [tx, tz] = [(b[0] - a[0]) / W, (b[1] - a[1]) / W], lem = barva(0xa39f95);
  for (const [p, q, s] of [[a, levy, -.07], [b, pravy, .07]]) {
    const r = [[p[0], p[1], -1, 0, .053], [p[0] + s * tx, p[1] + s * tz, -1, 0, .053], [q[0] + s * tx, q[1] + s * tz, -1, 0, .053], [q[0], q[1], -1, 0, .053]];
    plocha(s < 0 ? r.reverse() : r, lem, 1);
  }
}

// Vrata garáže v průčelí. Druh i barvu určuje zvyk země, kresbu křídla má na starosti dvere.js.
const bila = [0xe8e6df, 0xdfd9cb], rady = {
  // Sekční vrata s kazetami, s vodorovnými prolisy, výklopná se svislými lamelami a roleta. Čtyři podíly a barvy.
  amerika:[[.86, .1, .02, .02], [...bila, ...bila, 0xcbbfa9, 0x6a4c38, 0x55585a]],
  britanie:[[.1, .22, .58, .1], [...bila, 0x3f4346, 0x2c4334, 0x5d4030]],
  evropa:[[.12, .56, .22, .1], [...bila, 0x6b4a34, 0x4a4e51, 0x8c8f90]],
  jih:[[.08, .3, .3, .32], [0x5c4130, 0x3c4a41, 0x8a8c8b, 0xd9d5ca, 0x6e4a2f]],
  japonsko:[[0, .06, .04, .9], [0x9a9c9b, 0xb4b3ac, 0x6f6e6b, 0xc9c5ba]],
  latina:[[.12, .2, .48, .2], [0xe2ded3, 0x5a3d2b, 0x2f3130, 0x7b7d7a, 0x6d4a32]],
};
const podle = new Map(Object.entries({ amerika:'USA CAN AUS NZL', britanie:'GBR IRL', jih:'ITA ESP PRT GRC MLT CYP TUR ISR MAR TUN DZA', japonsko:'JPN KOR TWN',
  latina:'MEX GTM SLV HND CRI PAN COL ECU PER BOL CHL ARG URY PRY BRA VEN ZAF NAM BWA' }).flatMap(([k, v]) => v.split(' ').map(s => [s, k])));
export function vrataGaraze(d, f, stat, bod, barva, teren, okoli) {
  const g = d.vrataGaraze, x = f.x + f.ux * g.s, z = f.z + f.uz * g.s, zem = teren(x, z), vyska = Math.min(2.2, d.y - zem - .3);
  if (vyska < 1.85) return;
  const [podily, barvy] = rady[podle.get(stat) || 'evropa'];
  let zbyva = (g.los * 7.31) % 1, druh = 0;
  while (druh < 3 && (zbyva -= podily[druh]) > 0) druh++;
  const c = barva(barvy[Math.floor(g.los * 53.7 % 1 * barvy.length)]), ram = barva(g.los > .5 ? 0xd9d5ca : 0x6d6c68);
  const roh = (t, y, r, c, u, v, jas) => bod(f.x + f.ux * t + f.nx * r, zem + y, f.z + f.uz * t + f.nz * r, c, u, v, jas);
  const deska = (c, l, r, y, b, ven, kod, jas) => {
    const P = (t, y, i, j) => roh(t, y, ven, c, kod === -1 ? -1 : kod + (i - .5) * .4, kod === -1 ? 0 : j, jas);
    P(l, y, 0, 0); P(l, b, 0, 1); P(r, b, 1, 1); P(r, b, 1, 1); P(r, y, 1, 0); P(l, y, 0, 0);
  };
  const l = g.s - g.w / 2, r = g.s + g.w / 2;
  deska(ram, l - .09, r + .09, -.25, vyska + .09, .035, -1, .94);
  // Druh vrat nese náhodné číslo, zbytek čísla mění podobu uvnitř druhu.
  okoli?.dvere?.(...kodDveri({ druh:GARAZOVE, los:(druh + .03 + g.los * 31 % 1 * .94) / 4 }, g.w / 4, vyska + .06));
  deska(c, l, r, -.06, vyska, .06, -21, 1);
  okoli?.dvere?.(0, 0);
}
