// Posouváme vždy o celé díly. Když se hráč otočí, vrací se ke stejnému středu a stejnému osivu.
import { DIL, MEZ, doMapy, zMapy } from './prostor.js?v=ee586d93';
const KROK = DIL * 4;
// Na kolik sekund cesty dopředu se rozhoduje. Zhruba tak dlouho se sousední svět chystá.
const PREDSTIH = 8;
// O kolik metrů musí být střed dalšího světa blíž než střed toho dnešního. Hráč, který přechází
// sem a tam u hranice, díky tomu svět nemění pokaždé.
const NASKOK = 100;
const pol = (m) => Math.abs(m.origin[1]) > 85;
const odStredu = (x, z) => Math.max(Math.abs(x), Math.abs(z));

export function zacatek(m) {
  return { ...m, mrizka: [0, 0], puvod: m.origin, startovni: m };
}

// Vyhlazená rychlost ze skutečné dráhy, platí pro chůzi, auto i let kterýmkoli směrem.
// Po pauze nebo skoku na jiné místo se měří znovu od nuly. Nejrychlejší let má 120 m/s.
export function zmerRychlost([a, b], minule, ted) {
  const dt = minule ? (ted.t - minule.t) / 1000 : 0;
  if (dt <= 0) return [a, b];
  const x = ted.x - minule.x, z = ted.z - minule.z;
  if (dt > .5 || Math.hypot(x, z) > 150 * dt + 3) return [0, 0];
  const k = 1 - Math.exp(-dt / .4);
  return [a + (x / dt - a) * k, b + (z / dt - b) * k];
}

// Kde hráč při dnešní rychlosti v metrech za sekundu bude, než se sousední svět připraví.
export const predpoved = (p, [x, z]) => ({ x: p.x + x * PREDSTIH, z: p.z + z * PREDSTIH });
const keKraji = (x, rychlost) => rychlost ? (MEZ - x * Math.sign(rychlost)) / Math.abs(rychlost) : Infinity;

// Svět, který by měl hráče převzít. Z možných sousedů vyhraje ten, ve kterém hráč nejdéle
// vydrží, při stejné výdrži bližší. Při šikmém letu je to často svět přes roh.
export function soused(m, p, rychlost = [0, 0]) {
  const { x: a, z: b } = predpoved(p, rychlost);
  let nej;
  for (const [i, j] of [[Math.sign(a), 0], [0, Math.sign(b)], [Math.sign(a), Math.sign(b)]]) {
    const u = a - i * KROK, v = b - j * KROK, r = odStredu(u, v);
    if (r + NASKOK > odStredu(a, b)) continue;
    const vydrz = Math.min(20, keKraji(u, rychlost[0]), keKraji(v, rychlost[1]));
    if (!nej || vydrz > nej.vydrz + .5 || vydrz > nej.vydrz - .5 && r < nej.r) nej = { x: i, z: j, vydrz, r };
  }
  if (!nej) return null;
  const { x, z } = nej;
  const mrizka = [m.mrizka[0] + x, m.mrizka[1] + z];
  const origin = doMapy(m.origin, x * KROK, z * KROK);
  // Po dlouhé cestě kolem rovnoběžek není stejný součet metrů vždy
  // stejným bodem na kouli. Startovní balíček musí být opravdu na dosah.
  if (!mrizka[0] && !mrizka[1] && Math.hypot(...zMapy(m.puvod, origin)) < 100) return zacatek(m.startovni);
  return { id: 'online', nazev: 'Na cestě', smer: 0, origin, mrizka, puvod: m.puvod, startovni: m.startovni };
}

export function mistniBod(m, p, novy) {
  return zMapy(novy.origin, doMapy(m.origin, p.x, p.z));
}

// Ověříme i druhou osu. Než se stáhnou podklady, může hráč změnit směr. Mění se co nejdřív:
// u kraje dnešního světa by město končilo pár set metrů před hráčem a chyběly by mu podrobnosti.
export const prechod = (m, p, novy) => odStredu(...mistniBod(m, p, novy)) + NASKOK <= odStredu(p.x, p.z);

export function prenes(m, stary, novy, pohyb, rozdilHladin) {
  const p = pohyb.p, [x, z] = mistniBod(m, stary, novy);
  // Při přechodu podchodem zachováme výšku hráče vůči spodní hraně stavby.
  const prenesenaY = stary.y + rozdilHladin;
  const zem = pohyb.zem(x, z, prenesenaY);
  const strop = pohyb.strop(x, z, prenesenaY);
  const voda = pohyb.zem.nadVodou ? pohyb.zem.nadVodou(x,z,zem) : zem <= 0;
  const leti = stary.leti || !!voda;
  const minimum = zem + (leti ? 1.4 : 0);
  const y = stary.stoji && !leti ? zem : Math.max(zem, Math.min(strop - 1.81, Math.max(minimum, prenesenaY)));
  let smer = stary.smer;
  if (pol(m) || pol(novy)) {
    const [u, v] = mistniBod(m, { x: stary.x + Math.sin(smer), z: stary.z - Math.cos(smer) }, novy);
    smer = Math.atan2(u - x, z - v);
  }
  Object.assign(p, stary, { x, z, y, vyska: y - zem, smer, leti, stoji: !leti && stary.stoji,
    pristava: stary.pristava && !voda });
  pohyb.pokracuj();
}
