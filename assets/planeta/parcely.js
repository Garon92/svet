// Jak široké a hluboké bývají domy v místech, kde je mapa nemá. Dlouhý obrys z leteckého
// snímku je v Argentině řada domků, v Číně jeden panelák. Jde o odhad podle zvyklostí země.
import { generator } from './prostor.js?v=2d26f6f2';

// Šířka a hloubka jednoho domu i s mezerou, samotná mezera, průměrná výška čtvrti, od které
// se staví ve velkém, a délka takových domů. Všechno v metrech.
const zvyky = [
  ['TWN', 5.4, 16, 0, 15, 22], ['VNM', 5, 16, 0, 20, 22], ['KOR', 12, 12, 1.6, 17, 50], ['PRK', 14, 10, 2, 7.5, 50], ['JPN', 10.5, 11, 1.4, 14, 30], ['CHN HKG MAC', 11, 12, 0, 10, 60],
  ['MAR DZA TUN LBY EGY SYR LBN JOR IRQ IRN TUR SAU YEM OMN ARE QAT KWT BHR PSX ISR AFG PAK', 13, 17, 0, 26, 24],
  ['RUS UKR BLR MDA KAZ KGZ TJK TKM UZB MNG LVA ARM AZE GEO', 15, 14, 4.5, 8.5, 65],
  ['IND BGD NPL LKA BTN THA LAO KHM MMR IDN MYS PHL TLS PNG', 8.5, 14, 0, 24, 24],
  ['GRC MKD ALB BGR ROU HUN HRV BIH MNE KOS CYP CYN', 13, 13, 1.5, 17, 28],
];
const svetadily = {
  asie:[11, 14, 0, 18, 26], evropa:[12, 13, 0, 17, 30], afrika:[13, 12, 2, 20, 24], jizni_amerika:[9.5, 17, 0, 24, 24], severni_amerika:[11, 14, 1, 20, 30], oceanie:[14, 12, 4, 15, 30],
};
export function zvyk(stat, kont) {
  const z = zvyky.find(q => q[0].split(' ').includes(stat));
  return z ? z.slice(1) : svetadily[kont] || svetadily.asie;
}

// Rozdělí obrys na domy vedle sebe. Vstup i výstup je střed, směr a poloviny stran v metrech,
// blok znamená, že na snímku splynulo víc malých střech.
export function rozdelObrys(r, vyska, obvykle, klic) {
  const A = 2 * r.a, B = 2 * r.b, [sirka, hloubka, mezera, vysoko, delka] = obvykle;
  if (A < B) return rozdelObrys({ ...r, a:r.b, b:r.a, co:-r.si, si:r.co }, vyska, obvykle, klic);
  const velke = vyska > vysoko, panel = velke && delka >= 50, k = vyska > 12 ? 1.45 : 1;
  const w = velke ? delka : sirka * k, h = panel ? 25 : velke ? 16 : hloubka * Math.min(1.15, k);
  if (!r.blok && (velke || B > 1.6 * h || A < Math.max(20, 1.7 * w))) return [r];
  const sloupcu = Math.max(1, Math.round(A / w)), rad = r.blok ? Math.max(1, Math.round(B / h)) : 1;
  if (sloupcu * rad < 2) return [r];
  const los = generator(['parcely', klic]), ven = [], spara = panel ? 9 : mezera;
  for (let j = 0; j < rad; j++) {
    const v = Array.from({ length:sloupcu }, () => .78 + .44 * los()), soucet = v.reduce((a, b) => a + b, 0), y = (j + .5) * B / rad - B / 2;
    const b = panel && rad > 1 ? Math.min(6.5, B / rad / 2) : Math.max(2.2, (B / rad - mezera) / 2);
    let x = -A / 2;
    for (const q of v) {
      const s = q / soucet * A, u = x + s / 2;
      x += s;
      ven.push({ ...r, x:r.x + u * r.co - y * r.si, z:r.z + u * r.si + y * r.co, a:Math.max(2.2, (s - (sloupcu > 1 ? spara : 0)) / 2), b, blok:false });
    }
  }
  return ven;
}
