// Barvy letadel. Aerolinky ve hře jsou vymyšlené: domácí mají barvy podle země, ostatní
// jsou odjinud. Žádné skutečné logo ani jméno se nekreslí.
import { jeSoukrome } from './letadlo-tvar.js?v=d3991962';

const DOMACI = 'CZE c8202f 1f3f8f|SVK 1f3f8f c8202f|POL 1c3a78 c8202f|DEU 12305c f2b61c|AUT c8202f f0f0f0|CHE c8202f f0f0f0|HUN b8206a 2a7a4a|GBR 1c2f5e c8202f|IRL 0f7a4a 8fc04a|FRA 1c2f5e c8202f|ESP c8202f f2b61c|PRT 2a7a4a c8202f|ITA 1f7a4a c8202f|NLD 2a8ac8 f07a1f|BEL 1c2f5e c8202f|LUX 5aa0d0 c8202f|DNK c8202f f0f0f0|SWE 1f4f9f f2c81f|NOR c8202f 1c2f5e|FIN 1f4f9f f0f0f0|ISL f2b61c 1c2f5e|EST 1f4f9f 8a9aa8|LVA 8fc04a 1c2f5e|LTU 2a7a4a f2c81f|GRC 1f5fae f0f0f0|TUR c8202f f0f0f0|HRV 1f3f8f c8202f|SRB c8202f 1f3f8f|ROU 1f3f8f f2c81f|BGR 2a7a4a c8202f|UKR 1f5fae f2c81f|RUS 1f4f9f c8202f|USA 1c2f5e c8202f|CAN c8202f f0f0f0|MEX 1c3a78 2a7a4a|CUB 1f3f8f c8202f|BRA 1f7a4a f2c81f|ARG 5aa0d0 f0f0f0|CHL 1c2f5e c8202f|COL c8202f f2c81f|PER c8202f f0f0f0|BOL 2a7a4a f2c81f|ECU 1f3f8f f2c81f|VEN 1f3f8f c8202f|ETH 1f7a4a f2c81f|KEN c8202f 1a1a1c|TZA 2a8ac8 2a7a4a|UGA f2c81f c8202f|NGA 1f7a4a f0f0f0|GHA c8202f f2c81f|ZAF 1f4f8f f28a1f|EGY 1c2f5e c8a24a|MAR c8202f 1f7a4a|DZA c8202f 1f7a4a|TUN c8202f f0f0f0|SEN 1f7a4a f2c81f|ARE c0202a 1f7a4a|QAT 6a1436 a8a8a8|SAU 1f6a4a c8a24a|ISR 1f4f9f f0f0f0|JOR 3a3a44 c8a24a|LBN 1f7a4a c8202f|IRN 1f4f9f c8202f|IRQ 1f7a4a f0f0f0|IND c8202f f28a1f|PAK 1f6a4a c8a24a|BGD 1f7a4a c8202f|LKA 1f4f8f c8202f|NPL c8202f 1f3f8f|THA 5a2a82 c84a9a|VNM 1f5a7a f2c81f|KHM 1f3f8f f2b61c|LAO c84a6a 1f3f8f|MMR 1f3f8f f2c81f|SGP 1c2f5e f2b61c|MYS c8202f 1f3f8f|IDN 1f6a8a 8fc04a|PHL 1f3f8f c8202f|JPN 1c2f5e c8202f|KOR 6ab0d8 c8202f|CHN c8202f 1f3f8f|TWN 5a4a9a c84a6a|HKG 1f6a6a f0f0f0|MNG 1f3f8f c8202f|KAZ 2a8ac8 c8a24a|UZB 2a8ac8 2a7a4a|AUS c8202f f0f0f0|NZL 1a1a1c f0f0f0|FJI 5a3a2a f0f0f0|PNG c8202f f2c81f';
const domaci = new Map(DOMACI.split('|').map(r => { const [stat, a, b] = r.split(' '); return [stat, [parseInt(a, 16), parseInt(b, 16)]]; }));
const SVET = [[0x1f3f8f, 0xf0f0f0], [0xc8202f, 0xf0f0f0], [0xf28a1f, 0xf0f0f0], [0xf2c81f, 0x1c2f5e], [0x1f7a4a, 0xf0f0f0], [0x5a2a82, 0xf2b61c], [0x1f8a9a, 0xf0f0f0], [0x1c2f5e, 0x5aa0d0],
  [0x1a1a1c, 0xc8a24a], [0xd84a8a, 0xf0f0f0], [0x5aa0d0, 0x1c2f5e], [0x6a1436, 0xf0f0f0], [0x8fc04a, 0x1f7a4a], [0x3a3a44, 0xc8202f]];
const BILA = 0xf2f3f4;
const MALE = [[0xc8202f, 0x1c2f5e], [0x1f4f9f, 0x8a9aa8], [0x1c2f5e, 0xc8a24a], [0x1f7a4a, 0xf2c81f], [0xf28a1f, 0x3a3a44], [0x6a1436, 0xc8a24a], [0x3a3a44, 0xc8202f], [0x2a8ac8, 0x1c2f5e]];

const nahoda = (los, k) => { const v = Math.sin(los * 917.13 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
const vyber = (seznam, v) => seznam[Math.min(seznam.length - 1, Math.floor(v * seznam.length))];

// Letadla téže společnosti stojí u sebe, proto o domácí rozhoduje i větší kus letiště.
export function nater({ typ, los, kout = 0, pred = 0, zad = 0 }, stat) {
  const h = k => nahoda(los, k);
  const znaky = (ocas, trup) => [ocas + 16 * trup, los, pred, zad];
  if (typ === 'vrtule') {
    const [a, b] = vyber(MALE, h(1)), trup = h(2) < .68 ? BILA : vyber([0xf0e6c8, 0xd9dde0, 0xc8202f, 0xf2c81f, 0x2a5a9a], h(3));
    return { barvy: [trup, trup === a ? BILA : a, trup === b ? BILA : b, 0], znaky: znaky(h(4) < .5 ? 0 : 7, Math.floor(h(5) * 3)) };
  }
  if (jeSoukrome(typ)) {
    const [a, b] = vyber(MALE, h(1)), trup = h(2) < .78 ? BILA : vyber([0xe9e4d6, 0xc9cdd1, 0x26282c], h(3));
    return { barvy: [trup, h(6) < .55 ? trup : a, b, 0], znaky: znaky(h(4) < .6 ? 0 : 1, h(5) < .45 ? 0 : h(5) < .75 ? 5 : 3) };
  }
  const vlastni = domaci.get(stat), doma = vlastni && h(1) < (kout < .55 ? .78 : .3);
  const [a, b] = doma ? vlastni : vyber(SVET, h(2)), los2 = doma ? nahoda(stat.charCodeAt(0) + stat.charCodeAt(2) * 3.1, 2) : nahoda(a * 1e-7, 3);
  // Jedna společnost má všechna letadla stejná: vzor proto určují její barvy, ne letadlo.
  const vzorOcasu = Math.floor(los2 * 8), v = nahoda(los2, 7), vzorTrupu = v < .36 ? 0 : v < .56 ? 1 : v < .68 ? 2 : v < .75 ? 3 : v < .82 ? 4 : v < .94 ? 5 : 6;
  return { barvy: [BILA, a, b, 0], znaky: znaky(vzorOcasu, vzorTrupu) };
}
