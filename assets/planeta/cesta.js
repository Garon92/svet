// Posouváme vždy o celé díly. Když se hráč otočí, vrací se ke stejnému středu a stejnému osivu.
import { DIL, doMapy, zMapy } from './prostor.js?v=b0e06344';
const KROK = DIL * 4;
const pol = (m) => Math.abs(m.origin[1]) > 85;

export function zacatek(m) {
  return { ...m, mrizka: [0, 0], puvod: m.origin, startovni: m };
}

export function soused(m, p) {
  // Na rychlý přelet zbývají před předáním jen sekundy.
  const predstih = p.leti && p.rychlost > 65;
  const mez = predstih ? 312 : 445;
  if (Math.max(Math.abs(p.x), Math.abs(p.z)) < (predstih ? 375 : 532)) return null;
  const x = Math.abs(p.x) > mez ? Math.sign(p.x) : 0;
  const z = Math.abs(p.z) > mez ? Math.sign(p.z) : 0;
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

// Ověříme i druhou osu. Než se stáhnou podklady, může hráč změnit směr.
export function prechod(m, p, novy) {
  if (Math.max(Math.abs(p.x), Math.abs(p.z)) < 846) return false;
  const [x, z] = mistniBod(m, p, novy);
  return Math.max(Math.abs(x), Math.abs(z)) < 735;
}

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
