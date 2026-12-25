// Pás krajiny určuje školní atlas (Ecoregions 2017 © RESOLVE, CC BY 4.0).
// Modely domů a rostlin jsou výtvarný odhad, poloha budov je z mapy.
import { meze, uvnitr, omez, zMapy } from './prostor.js?v=423d6fd3';
import { lhuta } from './sit.js?v=423d6fd3';
import { klima, palmyMesta } from './klima.js?v=423d6fd3';
import { vlaha } from './mapa-travy.js?v=423d6fd3';
import { mistniRaz } from './mistni-raz.js?v=423d6fd3';
import { staveni, barvaMesta, cihlyKraje, dreviny, druhPalmy, podilBaobabu, podilHrazdeni, zpevneni } from './kraje.js?v=423d6fd3';
import { omitkyZeme } from './omitky-zeme.js?v=423d6fd3';
import { obkladKraje } from './stavivo-kraje.js?v=423d6fd3';

let cteni;
export function atlas() {
  if (!cteni) {
    const nacti = async (soubor) => {
      const url = new URL('../../data/' + soubor + '.json', import.meta.url);
      url.search = new URL(import.meta.url).search;
      const cas = lhuta(6000);
      try {
        const odpoved = await fetch(url, { signal: cas.signal });
        if (odpoved.ok) return await odpoved.json();
      } catch {
        // Při výpadku pomocné vrstvy zůstanou dostupné terén, mapa a fyzika.
      } finally { cas.konec(); }
      return null;
    };
    cteni = Promise.all([nacti('biomy'), nacti('staty_hruby'), nacti('jizda'), nacti('klima')])
      .then(([biomy, staty, jizda, teploty]) => ({ biomy, staty, jizda, teploty }));
  }
  return cteni;
}

// Pláště s vnitřními prstenci, včetně ostrovů v cizím území.
const mezePrstencu = new WeakMap();
export function najdi(vrstva, [x, z]) {
  for (const { properties, geometry } of vrstva?.features || []) {
    const polygony = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    for (const p of polygony) {
      if (!mezePrstencu.has(p)) mezePrstencu.set(p, meze(p[0]));
      const { x0, x1, z0, z1 } = mezePrstencu.get(p);
      if (x < x0 || z < z0 || x > x1 || z > z1 || !uvnitr(p[0], x, z)) continue;
      if (!p.some((dira, i) => i > 0 && uvnitr(dira, x, z))) return properties;
    }
  }
  return null;
}

// Typy střech, krytiny a palety omítek. Rozdíly uvnitř jedné země zůstávají
// důležité – na pobřeží Indie a na suché náhorní plošině nepoužíváme stejný profil.
const palety = {
  atlantik: [.24, [0xffe6bc, 0xf6f1db, 0xd69c78, 0x94c8c0, 0xffca7a, 0xe7d9c7], [0xb85d41, 0x957f71, 0xdad7ce]],
  monzun: [.75, [0xfff6d8, 0xffd878, 0x95c6c1, 0xffc7a6, 0xd8ded2], [0xa5422a, 0xc85934, 0x8e4737]],
  vychod: [.74, [0xf4ead5, 0xd5cfbf, 0xe7d7bb, 0xad9180, 0xf5f2ea], [0x45495b, 0x686b79, 0x557886]],
  vysocina: [.45, [0xe3b78f, 0xf8ebc7, 0xc98e69, 0xe3d7c8], [0x93492e, 0xb5643f, 0x75908b, 0xaebabb]],
  stredomori: [.53, [0xfff9e4, 0xeec699, 0xf3e6c6, 0xf1ad8a, 0xeee7d9], [0xc9653b, 0xc15437, 0xe8cda2]],
  suche: [.04, [0xd8b18a, 0xf1d6ad, 0xe6bf94, 0xecdec5, 0xb88358], [0xd9b690, 0xb49274, 0xd5bd9e]],
  sever: [.83, [0x973b2d, 0x8eacae, 0xeec675, 0xdbc0a5, 0xe0e4dd], [0x4f5356, 0x8e4a36, 0x657277]],
  // Omítky změřené na fotkách pražských ulic: dvě třetiny nových nátěrů, hlavně
  // bílé a světle šedé, zbytek starší tvrdé omítky. Poměr drží počet položek.
  stred: [.63, [0xecebe7, 0xeae7e2, 0xe7e6e4, 0xe5e4e2, 0xe7e2d6, 0xe6e0d1, 0xe7dfcb, 0xd4d4d1, 0xc4c4c3, 0xddd6ca, 0xe5dbc4,
    0xe5d1a6, 0xe3c78e, 0xd9bf93, 0xdfc7b3, 0xcbd0bc, 0xcecbce, 0xb5a895, 0xc2b6a5, 0xc5b495, 0xb1aeaa, 0xcec5b5, 0xbaac95, 0xbfbcb8], [0xb84830, 0xd47648, 0x635e65, 0x8e4d3e]],
  zapad: [.41, [0xb17057, 0xe5d6b7, 0xf3e6d5, 0xb5c4c9, 0xcaa789], [0x635c60, 0xa06754, 0x787172]],
  kolonie: [.6, [0xf7f0df, 0xf0dcb4, 0xe3b57e, 0xf3e6cc, 0xd9957a, 0xc8d6cf], [0xb5573a, 0xc4683f, 0xa4503a]],
  tropy: [.56, [0xffd581, 0xeaac87, 0xf5dec2, 0xa4ceaf, 0xeedcd3], [0xba5039, 0xb78d64, 0x94a2a3]],
};

// Dvě sady instancí na dlaždici. První typ převládá, druhý zohledňuje výšku i vlhkost.
const krajiny = {
  //                      vegetace                   louka    les       skála    hlína
  tropy:    [['prales', 'palma'],                  0x7faf4d, 0x316a41, 0x837c74, 0xc08253],
  savana:   [['akacie', 'listnac'],                0xc6b663, 0x6f9344, 0x9d775d, 0xc47e4d],
  sucho:    [['ker', 'palma'],                     0xe0b874, 0x858c46, 0xb4784f, 0xe3b46e],
  step:     [['listnac', 'ker'],                   0xc5b369, 0x708343, 0x92755f, 0xd0a875],
  mirne:    [['listnac', 'smrk'],                  0x92b555, 0x4f803f, 0x79796e, 0xae8a61],
  more:     [['oliva', 'cypris'],                  0xbab362, 0x6d8748, 0xae9680, 0xc88b5e],
  sever:    [['smrk', 'briza'],                    0x8fa55c, 0x436a4d, 0x777878, 0x9a8b71],
  tundra:   [['ker', 'briza'],                     0xa4a06a, 0x73764d, 0x666464, 0x8d7f69],
  hory:     [['smrk', 'ker'],                      0xa4ad6e, 0x4a7152, 0x85817d, 0xa8947b],
  led:      [['ker', 'smrk'],                      0xdfedf1, 0x829b91, 0x677381, 0xc5c9c4],
};

const pasy = ['', 'tropy', 'savana', 'sever', 'mirne', 'sever', 'sever', 'savana', 'step',
  'savana', 'hory', 'tundra', 'more', 'sucho', 'tropy', 'led'];

const vypravy = {
  rio: ['BRA', 1, 'Tropický deštný les', false],
  kochi: ['IND', 1, 'Tropický deštný les', true],
  naivasha: ['KEN', 7, 'Savana', true],
};

// Zjednodušená hranice atlasu míjí poloostrov Urca i západní břeh Fort Kochi.
// Při přeletu z připravené mapy zachováme na prvních kilometrech stejnou sadu.
const kolemVypravy = [
  [-43.16425, -22.955, 'rio'], [76.242, 9.9655, 'kochi'], [36.4185, -.772, 'naivasha'],
];

// Střed může ležet v přístavu, přestože většina hratelného území je na souši.
function naPobrezi(vrstva, bod) {
  const zaklad = najdi(vrstva, bod);
  if (zaklad || !vrstva) return zaklad;
  const [lon, lat] = bod, dx = .009 / Math.cos(lat * Math.PI / 180);
  for (const [x, z] of [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, -1], [-1, 1]]) {
    const p = najdi(vrstva, [(lon + x * dx + 540) % 360 - 180, lat + z * .009]);
    if (p) return p;
  }
  return null;
}

// Ostrovy a přístavy, které hrubá mapa krajin vynechává. Porost a domy určí
// pevnina do 33 km, u kraje ledovce je tundra. Dál od ní rozhodne poloha:
// Středozemní moře, Kanárské ostrovy s Madeirou, pobřeží Grónska a ostrovy
// u západní Kanady a Aljašky. Odhad slouží jen vzhledu, v popisu místa ani
// při výběru zvířat se nepoužívá.
const ostrovy = [[-6, 30, 36.6, 44.5, 12], [-18.6, 27.4, -13.3, 33.3, 12], [-73, 59.5, -11, 84, 11], [-138, 48, -122, 60, 5]];
function blizkaKrajina(vrstva, bod) {
  const [lon, lat] = bod, sirka = Math.cos(lat * Math.PI / 180), pul = 1e7 * sirka, okraj = .3 / Math.max(.05, sirka);
  let biom = null, nej = 33000 ** 2;
  for (const { properties, geometry: g } of vrstva?.features || []) {
    for (const [r] of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) {
      if (!mezePrstencu.has(r)) mezePrstencu.set(r, meze(r));
      const { x0, x1, z0, z1 } = mezePrstencu.get(r);
      if (lat < z0 - .3 || lat > z1 + .3 || [-360, 0, 360].every(k => lon + k < x0 - okraj || lon + k > x1 + okraj)) continue;
      let [x, z] = zMapy(bod, r[r.length - 1]);
      for (const q of r) {
        const [u, v] = zMapy(bod, q), dx = u - x, dz = v - z;
        if (Math.abs(dx) < pul) {
          const t = omez(-(x * dx + z * dz) / (dx * dx + dz * dz || 1), 0, 1);
          const d = (x + dx * t) ** 2 + (z + dz * t) ** 2;
          if (d < nej) { nej = d; biom = properties.bid; }
        }
        x = u; z = v;
      }
    }
  }
  if (biom) return biom === 15 ? 11 : biom;
  return ostrovy.find(([x0, z0, x1, z1]) => lon > x0 && lon < x1 && lat > z0 && lat < z1)?.[4] ?? null;
}

// Hrubý atlas někdy vynechá celý obydlený poloostrov. Pro odhad
// dopravy porovnáme vzdálenost ke všem úsekům pobřeží. Druhý stát do
// 12 km od středu je důvodem odhad vynechat, i kdyby byl první blíž.
// Předpokládanou zemi nepoužíváme do cestovního pasu ani pro výběr fauny.
function dopravaNaPobrezi(vrstva,bod) {
  if(!vrstva || Math.abs(bod[1])>=85) return null;
  let stat=null,nej=Infinity;
  for(const {properties:{id},geometry:g} of vrstva.features) {
    for(const p of g.type==='Polygon'?[g.coordinates]:g.coordinates) for(const r of p) {
      const {z0,z1}=mezePrstencu.get(r)||meze(r);
      if(bod[1]<z0-.109 || bod[1]>z1+.109) continue;
      let [x,z]=zMapy(bod,r[r.length-1]);
      for(const q of r) {
        const [u,v]=zMapy(bod,q),dx=u-x,dz=v-z;
        // Při přechodu protilehlého poledníku nemůže čára vést přes střed.
        if(Math.abs(dx)<1e7*Math.cos(bod[1]*Math.PI/180)) {
          const t=omez(-(x*dx+z*dz)/(dx*dx+dz*dz||1),0,1);
          const d=(x+dx*t)**2+(z+dz*t)**2;
          if(d<=12000**2) {
            if(!id || stat && stat!==id) return null;
            stat=id;
            nej=Math.min(nej,d);
          }
        }
        x=u; z=v;
      }
    }
  }
  return nej<=8000**2 ? stat:null;
}

// Bílé křídové útesy: západ, jih, východ, sever. Družice je shora skoro nevidí,
// mapa pokryvu je má za obyčejnou skálu.
const krida = [
  [1.17, 51.07, 1.42, 51.2], [1.29, 51.33, 1.46, 51.4], [-.12, 50.72, .3, 50.83], [-1.61, 50.64, -1.47, 50.69],
  [-1.12, 50.65, -1.05, 50.68], [-1.95, 50.63, -1.91, 50.65], [-2.36, 50.6, -2.2, 50.64], [-.21, 54.09, -.06, 54.16],
  [.1, 49.64, .45, 49.79], [.45, 49.74, .9, 49.91], [.9, 49.86, 1.45, 50.12], [1.67, 50.9, 1.74, 50.96],
  [12.5, 54.93, 12.57, 55], [12.42, 55.24, 12.48, 55.34], [13.58, 54.52, 13.7, 54.61], [13.4, 54.66, 13.46, 54.7],
];
export const jeKrida = ([lon, lat]) => krida.some(([z, j, v, s]) => lon >= z && lon <= v && lat >= j && lat <= s);

// Kam až roste les a odkud leží sníh celý rok: [zeměpisná šířka, metry].
// Obojí je nejvýš v suchých horách kolem 25. rovnoběžky. Lhasa ve 3 650 metrech
// má topoly, v Alpách je v téže výšce ledovec. Blízko moře roste les níž než
// uvnitř světadílů: na Fudži končí ve 2 400 metrech, v Tibetu až nad 4 500.
const LES = {
  evropa: [[27, 2800], [31.5, 3000], [34, 2500], [37, 2350], [43, 2350], [46.5, 2350], [47.5, 2150], [48.5, 1750], [49.3, 1620], [50.7, 1330],
    [52, 1120], [55, 900], [57, 800], [61, 1200], [63, 1000], [66, 800], [68.3, 680], [70, 350], [72, 250]],
  uMore: [[15, 3000], [20, 2950], [28, 2300], [36, 2450], [40, 2000], [43.5, 1550], [50, 1000], [56, 900], [60, 650], [66, 350], [72, 250]],
  sever: [[0, 3900], [10, 4000], [19, 4150], [28, 4500], [31, 4500], [36, 3900], [39, 3600], [44, 3000], [49, 2400], [52, 2200],
    [56, 1700], [60, 1400], [64, 1200], [68, 700], [72, 250]],
  jih: [[0, 3900], [10, 4200], [18, 4500], [23, 4200], [30, 3500], [33, 2700], [36, 2050], [40, 1700], [44, 1350], [50, 1100], [55, 650], [60, 250]],
};
const SNIH = {
  afrika: [[0, 5700]],
  sever: [[0, 4900], [10, 5000], [19, 5200], [25, 5500], [31, 5600], [36, 5100], [39.5, 4500], [42, 3900], [44, 3500], [46, 3050], [48, 2850],
    [50, 2700], [56, 2300], [62, 2050], [70, 1700], [75.6, 1450]],
  jih: [[0, 4900], [10, 5000], [15, 5200], [19, 5500], [22, 6100], [27, 6200], [30, 5400], [33, 4700], [36, 3500], [39, 2650], [42, 2250],
    [46, 2050], [50, 1600], [55, 1050], [60, 600], [66, 250]],
};
// Japonsko, Sachalin a Kamčatka, východ Severní Ameriky, Havaj a ostrovy v Atlantiku.
const U_MORE = [[127, 30, 141, 47], [141, 30, 180, 60], [-90, 34, -50, 60], [-165, 15, -150, 30], [-32, 13, -13.3, 40]];
function podleSirky(krivka, sirka) {
  const i = krivka.findIndex(([s]) => s > sirka);
  if (i < 1) return krivka.at(i)[1];
  const [a, dole] = krivka[i - 1], [b, nahore] = krivka[i];
  return dole + (nahore - dole) * (sirka - a) / (b - a);
}
export function vyskovaPasma([lon, lat]) {
  const s = Math.abs(lat), uMore = U_MORE.some(([a, b, c, d]) => lon >= a && lon < c && lat >= b && lat < d);
  const les = lat < 0 ? 'jih' : uMore ? 'uMore' : lon > -25 && lon < 45 && lat > 27 ? 'evropa' : 'sever';
  const snih = lon > -20 && lon < 52 && s < 20 ? 'afrika' : lat < 0 ? 'jih' : 'sever';
  return { hranice: podleSirky(LES[les], s), snih: podleSirky(SNIH[snih], s) };
}

// Hrubá mapa krajin vede deštný les i podél somálské pouště a Washington má za step. Kolik vody
// příroda opravdu má, řekne podnebí: pod pětinou možného výparu je poušť, pod polovinou deštný
// les neroste a tam, kde srážky výpar pokryjí celý, stojí běžné stromy. Hranice jsou odhad.
export function pasPodleSrazek(pas, podnebi) {
  if (!podnebi || !['tropy', 'savana', 'mirne', 'step', 'more', 'sucho'].includes(pas)) return pas;
  const v = vlaha(podnebi);
  if (v < .18) return 'sucho';
  if (pas === 'tropy' && v < .5) return 'savana';
  if (pas === 'mirne' && v < .35) return 'step';
  if (pas === 'sucho' && v > .5) return podnebi.zima > 12 ? 'savana' : 'step';
  if (pas === 'step' && v > 1) return 'mirne';
  return pas;
}

export function oblast(bod, lokalita, vrstvy = {}, nadMorem = 0) {
  const [lon, lat] = bod;
  const pasmo = Math.abs(lat);
  const blizko = kolemVypravy.find(([x, y]) => Math.hypot(lon - x, lat - y) < .045);
  let [stat, biom, nazev, vlevo] = vypravy[lokalita] || vypravy[blizko?.[2]] || [];
  let odhadJizdy=null;
  if (!stat) {
    stat = najdi(vrstvy.staty, bod)?.id || null;
    if(!stat) odhadJizdy=dopravaNaPobrezi(vrstvy.staty,bod);
    const kraj = naPobrezi(vrstvy.biomy, bod);
    // Hrubá mapa pobřeží Antarktidy některé ostrovy vynechává. Je to led.
    biom = kraj?.bid || (lat<-60 ? 15 : null);
    nazev = kraj?.nazev || (lat<-60 ? 'Led a skály' : null);
    const strana = vrstvy.jizda?.[stat||odhadJizdy];
    vlevo = strana ? strana === 'L' : null;
  }
  // Hrubá výšková pásma jsou herní odhad. Střed i jednotlivé body terénu
  // porovnáváme v metrech nad mořem, i když voda v údolí leží vysoko v horách.
  const { hranice, snih } = vyskovaPasma(bod);
  const vyskovyPas = nadMorem > snih ? 15 : nadMorem > hranice && biom !== 15 ? 10 : null;
  if (vyskovyPas) {
    biom = vyskovyPas;
    nazev = biom === 15 ? 'Led a skály' : 'Horské louky a pastviny';
  }
  const podnebi = klima(vrstvy.teploty, bod, nadMorem);
  const pasMapy = pasy[biom || blizkaKrajina(vrstvy.biomy, bod)] || (pasmo > 70 ? 'tundra' : pasmo > 57 ? 'sever' : pasmo < 24 ? 'tropy' : 'mirne');
  // Srážky opravují jen přírodu. Styl domů drží širší kraj, hliněné domy v Santa Fe stojí i nad stepí.
  const pas = pasPodleSrazek(pasMapy, podnebi);
  const [styl, ...mistni] = staveni(stat || odhadJizdy, pasMapy, bod, nadMorem);
  const [podil, omitky, krytiny, cihlyMesta] = barvaMesta(bod) || [], cihly = cihlyMesta || cihlyKraje(stat || odhadJizdy, styl);
  const zeme = [, omitkyZeme(stat || odhadJizdy)];
  const [valba, fasady, strechy] = palety[styl].map((v, i) => [podil, omitky, krytiny][i] ?? mistni[i] ?? zeme[i] ?? v);
  const [zaklad, louka, les, skala, hlina] = krajiny[pas];
  const [prvni, druhy, podilDruhe] = dreviny(zaklad, pas, Number(biom), styl, bod, nadMorem);
  const obklad = obkladKraje(stat || odhadJizdy, bod, nadMorem, !!omitky && !cihlyMesta), raz = mistniRaz(stat || odhadJizdy, styl, podnebi, bod);
  // V kamenném kraji zbude na holé cihly a tvárnice méně domů.
  if (raz?.neomitka && obklad?.kamen > .3) raz.neomitka = [raz.neomitka[0] * (1 - obklad.kamen), raz.neomitka[1]];
  return { bod: [lon, lat], stat, odhadJizdy, biom, nazev, vlevo, pas, prales: Number(biom) === 1 && prvni === 'prales', region: styl, valba, fasady, strechy, cihly, obklad, hrazdene: podilHrazdeni(bod), vyskovyPas: !!vyskovyPas,
    stromy: [prvni, druhy], podilDruhe, baobaby: podilBaobabu(pas, bod, nadMorem), podnebi,
    palmyMesta: palmyMesta(podnebi, stat || odhadJizdy, styl, nadMorem), palma: druhPalmy(pas, bod), zpevneni: zpevneni(stat || odhadJizdy, styl), raz, louka, les, skala, hlina, hranice, snih };
}

// Hrubá mapa krajin řadí k tundře i zalesněné pobřeží Aljašky nebo severu Norska.
// Kde les pokrývá aspoň desetinu souše, vyrostou skutečné stromy, ne jen keře:
// v Evropě hlavně břízy, jinde jehličnany. Název krajiny by tam neseděl.
export function lesVTundre(profil, kod, lon) {
  if (profil.pas !== 'tundra') return;
  let les = 0, sous = 0;
  for (const t of kod) if (t !== 80) { sous++; if (t === 10) les++; }
  if (!les || les < sous * .1) return;
  const [stromy, louka, porost, skala, hlina] = krajiny.sever;
  Object.assign(profil, { pas: 'sever', nazev: null, louka, les: porost, skala, hlina,
    stromy: lon > -30 && lon < 60 ? [...stromy].reverse() : stromy });
}

// Zprůměrovaná výška dlaždice ubírá ostrému vrcholu přes sto metrů.
// Nejbližší uzel sítě přiblížíme známé výšce a opravu plynule utlumíme
// v okolí, aby pro pohyb, mapu i vykreslení platil stejný reliéf.
export function upravEverest({ meta, origin, step, size, heights, waterLevel }) {
  if (!meta || meta.zaloha) return false;
  const [x, z] = zMapy(origin, [86 + 55 / 60 + 31 / 3600, 27 + 59 / 60 + 17 / 3600]);
  const i = Math.round(x / step) + (size - 1) / 2, j = Math.round(z / step) + (size - 1) / 2;
  if (i < 0 || j < 0 || i >= size || j >= size) return false;
  const rozdil = 8848.86 - (heights[j * size + i] + waterLevel);
  if (!(rozdil > 0 && rozdil < 250)) return false;
  const dosah = Math.ceil(300 / step);
  for (let b = Math.max(0, j - dosah); b <= Math.min(j + dosah, size - 1); b++) {
    for (let a = Math.max(0, i - dosah); a <= Math.min(i + dosah, size - 1); a++) {
      const d = Math.hypot(a - i, b - j) * step / 300;
      if (d >= 1) continue;
      const k = b * size + a;
      // Původní maximum bývá posunuté. Plynule přidáme výšku až po
      // vrchol, bez vodorovné plošiny u nejvyššího uzlu.
      const cil = 8848.86 - waterLevel - 105 * d;
      heights[k] = Math.max(heights[k], Math.min(cil, heights[k] + rozdil * (1 - d) ** 2));
    }
  }
  return true;
}
