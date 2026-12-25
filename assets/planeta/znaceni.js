// Čáry na vozovce a nátěr obrubníků podle země. Zvyklosti zemí jsou odhad, mapa je neuvádí.
import { jizdniPas } from './rady-aut.js?v=0e2abc97';
import { podilyUlic } from './ulice-kraje.js?v=0e2abc97';

const zeme = s => new Set(s.split(' '));
// Žlutá odděluje protisměry skoro v celé Americe, v Norsku a ve východní Asii, jinde bílá.
const zlutyStred = zeme('USA CAN MEX GTM HND SLV NIC CRI PAN CUB DOM HTI PRI COL VEN ECU PER BOL PRY URY ARG BRA NOR CHN KOR TWN THA VNM');
const dvojity = zeme('USA CAN PRI CHN KOR TWN');
const zlutyKraj = zeme('ZAF NAM BWA ZWE LSO SWZ ISR IRL ARE SAU QAT KWT OMN BHR');
const cernobile = zeme('IND BGD LKA NPL EGY JOR IRQ SYR LBN SDN IDN NGA GHA MUS MYS PHL YEM');
const cernozlute = zeme('PAK ARE SAU QAT KWT OMN BHR TUR IRN');
const cervenobile = zeme('MAR DZA TUN THA ISR');
const vodici = zeme('JPN KOR CHN TWN');
const hlavni = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary']);
const kostky = new Set(['sett', 'stone', 'cobblestone', 'unhewn_cobblestone', 'brick', 'paving_stones', 'grass_paver']);
export const BILA = 0xe9e5d7, ZLUTA = 0xd6a62c;

// Pruhy [od, do, barva, kód] napříč vozovkou, kladné jsou vlevo. Kód −5 je přerušovaná čára, −1 plná.
// Čáry pruhů dělí jen místo, které vedle stojících aut zbývá na jízdu. Chodník nebo parkování u kraje čáru vynechá.
export function znaceniVozovky(ulice, w, stat, [vlevo, vpravo] = [0, 0]) {
  const { trida, podtrida, pruhy, jednosmerka, parkovani, rady } = ulice, ven = [], r = w / 2, hl = hlavni.has(trida);
  const [volno, posun] = jizdniPas({ w, rady });
  if (podtrida === 'parking_aisle' || trida === 'path' || kostky.has(ulice.dlazdeni) && !hl) return ven;
  const n = pruhy ?? (volno < 6 ? 1 : volno > 9.6 ? Math.round(volno / 3.5) : 2);
  // V obytné ulici střední čára nebývá. Udaný počet pruhů nebo velká šířka ji prozradí.
  // U počtu pruhů odděleného od skutečné šířky hlídáme fyzickou mez.
  if (volno >= 5.6 && (hl || trida !== 'service' && (pruhy > 2 || volno > 9.6)) && volno / n >= 2.25) for (let l = 1; l < n; l++) {
    const u = volno * (l / n - .5) - posun, osa = !jednosmerka && 2 * l === n, c = osa && zlutyStred.has(stat) ? ZLUTA : BILA;
    if (osa && (n >= 4 || dvojity.has(stat) && trida !== 'tertiary')) for (const s of [-.11, .11]) ven.push([u + s - .052, u + s + .052, c, -1]);
    else ven.push([u - .063, u + .063, c, -5]);
  }
  const kraj = zlutyKraj.has(stat) ? ZLUTA : 0xe0ded3;
  if (w >= 6 && hl && trida !== 'tertiary') for (const str of [-1, 1]) {
    if ((str > 0 ? vlevo : vpravo) || parkovani?.[str > 0 ? 0 : 1] > 0 || rady?.[str > 0 ? 0 : 2]) continue;
    const u = (r - .2) * str;
    ven.push([u - .066, u + .066, kraj, -1]);
  }
  // Na větší ulici v bohatší zemi odděluje stojící auta od jízdního pruhu tenká čára.
  if (hl && rady && volno >= 5 && podilyUlic(stat)?.[6] > .14) for (const str of [-1, 1]) {
    const hloubka = rady[str > 0 ? 0 : 2], u = (r - hloubka) * str;
    if (hloubka) ven.push([u - .05, u + .05, BILA, -1]);
  }
  // Japonská obytná ulice nemívá chodník, chodce chrání jen bílá čára u kraje.
  if (stat === 'JPN' && trida === 'minor' && w >= 3.4 && w < 7) for (const str of [-1, 1]) {
    if ((str > 0 ? vlevo : vpravo) || rady?.[str > 0 ? 0 : 2]) continue;
    const u = (r - .55) * str;
    ven.push([u - .07, u + .07, 0xe0ded3, -1]);
  }
  return ven;
}

// Nátěr obrubníku na hlavní ulici: [barva, kód]. Kód −2 střídá barvu s černou, −1.7 s červenou.
export function obrubnik(stat, trida, los) {
  if (!hlavni.has(trida) || los > .7) return [0xb5b0a7, -1];
  return cernobile.has(stat) ? [0xdedbd0, -2] : cernozlute.has(stat) ? [0xd3a21f, -2] : cervenobile.has(stat) ? [0xdedbd0, -1.7] : [0xb5b0a7, -1];
}

// Žlutý vodicí pás pro nevidomé uprostřed chodníku: vzdálenost od obrubníku, nebo nula.
export const vodiciPas = (stat, trida, sirka) => vodici.has(stat) && hlavni.has(trida) && sirka >= 1.5 ? .16 + .5 * (sirka - .16) : 0;

export const kresbaObrubniku = `
  // Obrubník natřený střídavě po metru dvěma barvami, nátěr je místy odřený.
  float strida=pulsy(.5,patro.y*.5,max(.002,fwidth(patro.y)*.5));
  vec3 natrena=mix(diffuseColor.rgb,patro.x>-1.85 ? vec3(.42,.022,.016) : vec3(.018),strida);
  diffuseColor.rgb=mix(natrena,vec3(.36,.345,.32),.75*smoothstep(.55,.8,noise2(misto.xz*3.1)));`;
