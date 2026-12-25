// Komíny na šikmých střechách. Mapa je zná jen výjimečně, proto jejich podíl, místo a podobu
// určují zvyky země (odhad). Britský stojí na hřebeni u společné zdi a nese řadu nástavců,
// český vyrůstá uvnitř střechy kousek od hřebene, italský je malý, omítnutý a má stříšku.
import { hrebenDomu } from './strechy.js?v=ee586d93';
import { typ } from './ctvrt.js?v=ee586d93';

// Podíl domů s komínem a jeho druh: p = u zdi s řadou nástavců, z = u zdi se dvěma nástavci, k = u štítu,
// c = cihlový uvnitř střechy, o = omítnutý nebo oplechovaný, m = malý se stříškou.
const zvyky = new Map([
  ['p', 'GBR.8 IRL.82 IMN.8 JEY.75 GGY.75'], ['z', 'FRA.74 BEL.66 LUX.6 NLD.5'], ['k', 'USA.42 CAN.4 AUS.34 NZL.4 ZAF.22'],
  ['c', 'DNK.66 DEU.8 POL.82 LTU.85 LVA.85 EST.8 RUS.66 BLR.76 UKR.76 MDA.8 ROU.76 BGR.8 SRB.8 MKD.74 KOS.74 KAZ.55 KGZ.6 TUR.55 ARM.4 GEO.4 AZE.34 UZB.3 PRK.5 MNG.4 ARG.34 URY.4 CHL.3 CZE.84 SVK.8 HUN.84'],
  ['o', 'AUT.8 CHE.8 LIE.8 SVN.8 HRV.7 BIH.8 MNE.7 SWE.74 NOR.74 FIN.6 FRO.3 ISL.14 ALB.4'], ['m', 'ITA.72 SMR.7 VAT.5 ESP.44 AND.6 PRT.6 GRC.5 CYP.34 MCO.4 LBN.2'],
].flatMap(([druh, zeme]) => zeme.split(' ').map(z => [z.slice(0, 3), [+z.slice(3), druh]])));
const zvykyKraje = { stred: [.8, 'c'], sever: [.7, 'o'] };

export function zvykKominu(stat, region, sirka = 50) {
  // Na jihu Francie se staví a topí jako v Itálii.
  if (stat === 'FRA' && sirka < 44.6) return [.6, 'm'];
  // Na severu Číny se topí pod postelí, na jihu komíny nejsou.
  if (stat === 'CHN') return sirka > 34.5 ? [.4, 'c'] : [0, 'c'];
  return zvyky.get(stat) || !stat && zvykyKraje[region] || [0, 'c'];
}

const bez = new Set([typ.hala, typ.dvorec, typ.novy, typ.sklo, typ.obchod, typ.kancelare, typ.chram]);
const los = (d, k) => d.styl * k % 1;

// Navrhne komíny domu s krovem. Každý má místo, směr delší strany, půlky stran, výšku vršku a počet nástavců.
export function kominyDomu(d, [podil, druh]) {
  const hreben = d.krov && !bez.has(d.arch) && hrebenDomu(d);
  if (!hreben || (d.krov.rada ?? los(d, 57.31)) > podil || los(d, 57.31) > .93) return [];
  let [x0, z0, typ0, x1, z1, typ1] = hreben, L = Math.hypot(x1 - x0, z1 - z0);
  const h2 = los(d, 331.7), h3 = los(d, 1931.3), vrch = d.y + d.hreben, ven = [];
  // Domy v řadě mají komín na stejné straně, i když je každý nakreslený z jiného rohu.
  if ((x1 - x0) * .9 + (z1 - z0) * .43 < 0) [x0, z0, typ0, x1, z1, typ1] = [x1, z1, typ1, x0, z0, typ0];
  const tx = L > .05 ? (x1 - x0) / L : 1, tz = L > .05 ? (z1 - z0) / L : 0;
  const uZdi = druh === 'p' || druh === 'z' || druh === 'k', stena = t => t === 'zed' || t === 'stit';
  if (uZdi && (stena(typ0) || stena(typ1))) {
    const s = druh === 'p' ? .24 : druh === 'z' ? .22 : .27, r = Math.min(d.hreben * .5, druh === 'p' ? .44 + .34 * h2 : druh === 'z' ? .36 + .26 * h2 : .36 + .2 * h2);
    const vys = druh === 'p' ? .85 + .35 * h3 : druh === 'z' ? .55 + .35 * h3 : .7 + .3 * h3;
    const konec = (x, z, t, o) => { const u = s + (t === 'zed' ? .02 : .32); ven.push({ x: x + o * tx * u, z: z + o * tz * u, dx: -tz, dz: tx, r, s, vrch: vrch + vys, hlavic: druh === 'k' ? 1 : druh === 'z' ? 2 : Math.max(2, Math.round(2 * r / .36)) }); };
    const oba = L > 13 || typ0 === 'stit' && typ1 === 'stit' && L > 7 && h2 < .3;
    if (stena(typ0)) konec(x0, z0, typ0, 1);
    if (stena(typ1) && (oba || !stena(typ0))) konec(x1, z1, typ1, -1);
    if (L > 22) ven.push({ ...ven[0], x: (x0 + x1) / 2, z: (z0 + z1) / 2 });
    return ven;
  }
  const n = L < 13 ? L > 7.5 && h2 < .16 ? 2 : 1 : Math.min(4, Math.round(L / 11)), maly = druh === 'm', plast = druh === 'o';
  const r = maly ? .21 + .08 * h2 : plast ? .29 + .14 * h2 : .27 + .14 * h2, s = maly ? .2 : plast ? .26 : .23, bok = (h3 < .5 ? -1 : 1) * (.2 + .7 * los(d, 773.9));
  for (let i = 0; i < n; i++) {
    // V řadě stojí komín blízko společné zdi, u volného domu uprostřed.
    const t = n === 1 ? stena(typ0) && typ0 === 'zed' ? Math.min(.8, L / 2) : L * (.28 + .44 * h2) : L * ((i + .5) / n + (h2 - .5) * .2 / n);
    ven.push({ x: x0 + tx * t - tz * bok, z: z0 + tz * t + tx * bok, dx: tx, dz: tz, r, s, vrch: vrch + (maly ? .3 + .35 * h3 : plast ? .45 + .35 * h3 : .55 + .35 * h3), hlavic: maly ? -1 : plast ? 0 : 1 });
  }
  return ven;
}
