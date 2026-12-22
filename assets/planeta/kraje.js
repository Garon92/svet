// Samo podnebí neřekne, jak se kde staví a co tam roste. Ploché střechy spojují
// Maroko se Samarkandem, v Cuscu stojí bílé domy s taškou a v Utahu obyčejné
// americké domy. Styl, krytiny, omítky i dřeviny jsou odhad podle polohy.

const bila = [0xf8f4e9, 0xf1e9d8, 0xfbf8f0, 0xe9dcc3, 0xf4eddd];
const kamenna = [0xe9dcc0, 0xdfcda8, 0xf1e8d4, 0xd8c297, 0xe6d6b5];
const pestra = [0xf0c06a, 0xd98568, 0xf6e7cb, 0xc97560, 0x9cc3bb, 0xefcf9c];
const vapno = [0xf7f1e3, 0xf2e6cd, 0xe8cfa6, 0xf5ead6, 0xdcb68a];
const hlinena = [0xc99a6b, 0xb98658, 0xd7ad7e, 0xc08a5c, 0xe0bd92];

// Kód státu -> [styl, podíl šikmých střech, omítky, krytiny]. Co chybí, doplní paleta.
const zeme = {};
function skupina(staty, ...udaje) { for (const s of staty.split(' ')) zeme[s] = udaje; }
skupina('DZA EGY ERI DJI SOM YEM IRQ IRN AFG PAK TKM UZB TJK SAH SOL', 'suche');
skupina('MLI NER TCD BFA MRT SDN', 'suche', .03, hlinena);
skupina('LBY TUN SAU OMN ARE QAT BHR KWT', 'suche', .04, bila);
skupina('JOR PSX ISR SYR MLT MAR', 'suche', .08, kamenna);
skupina('TUR CYP CYN LBN ITA ESP PRT GRC HRV SMR VAT', 'stredomori');
skupina('MEX', 'kolonie', .14, pestra);
skupina('CUB DOM PRI PAN VEN NIC HND SLV CRI', 'kolonie', .5, pestra);
skupina('GTM COL ECU PER BOL PRY', 'kolonie', .78, vapno);
skupina('ARG URY CHL', 'kolonie', .3);
skupina('CZE SVK POL AUT DEU CHE HUN SVN ROU', 'stred');
skupina('UKR BLR LTU LVA EST MDA RUS SRB BIH MKD BGR KOS MNE ALB LUX LIE', 'stred');
skupina('ISL NOR SWE FIN ALD', 'sever');
skupina('GBR IRL NLD BEL DNK FRO IMN JEY GGY', 'zapad', .8);
skupina('KAZ KGZ KAB MNG', 'zapad', .62, [0xf2eee2, 0xe8dcc0, 0xd8e0dc, 0xe2d0ae, 0xf5f2ea]);
skupina('JPN KOR TWN PRK CHN', 'vychod');
skupina('LKA IDN MYS THA VNM PHL KHM LAO MMR BRN TLS SGP', 'monzun');
skupina('IND BGD', 'monzun', .12);
skupina('NPL', 'monzun', .3, [0xb5694a, 0xc98a63, 0xe9dcc3, 0xd9a878, 0xc27a58]);
skupina('KEN UGA TZA RWA ETH BDI', 'vysocina');
skupina('BTN', 'vysocina', .9, bila);
skupina('AUS NZL NAM BWA LSO SWZ', 'zapad');

// Místa slavná svou barvou: poloha, dosah v km, podíl šikmých střech, omítky.
const barevna = [
  [73.022, 26.298, 2.2, .03, [0x7fa9d8, 0x9cc0e4, 0x6c98cc, 0xb9d3ea, 0xe3ecf2]],          // Džódhpur
  [75.825, 26.923, 3, .04, [0xd98f76, 0xe2a48a, 0xcf8269, 0xe8b69c]],                      // Džajpur
  [-5.269, 35.169, 1.6, .5, [0x7fb0de, 0xa5c9e8, 0x6b9fd4, 0xdbe8f1]],                     // Šafšáwan
  [-7.989, 31.63, 9, .02, [0xcf9272, 0xc4825f, 0xdba585, 0xd59b7c]],                       // Marrákeš
  [12.417, 45.485, .8, .9, [0xe4574f, 0xf2b63c, 0x4f9bd0, 0x6fb56a, 0xee8f4a, 0xb06ab3]],  // Burano
  [-71.62, -33.045, 3, .45, [0xe4745a, 0xf2c14e, 0x5fa7c9, 0x8cbf6a, 0xe9e1cf, 0xc98bb9]], // Valparaíso
  [-68.933, 12.106, 1.4, .9, [0xf2b63c, 0xe4745a, 0x6db3cf, 0xf3e3c1, 0x9ccf9a]],          // Willemstad
  [-89.017, 20.932, 1.5, .05, [0xf0b73a, 0xf4c65a, 0xeaa92c]],                             // Izamal
  [25.2, 37, 105, .05, [0xfcfbf6, 0xf7f4ec, 0xffffff, 0xf1ece0]],                          // Kyklady
];

// Styl stavění na daném místě. Bez známého státu rozhodne podnebí.
export function staveni(stat, pas, [lon, lat], nadMorem = 0) {
  const kraj = zeme[stat], sucho = pas === 'sucho', tropy = pas === 'tropy' || pas === 'savana';
  // Tibet, Ladak a Mustang: bílé domy s plochou střechou. Pod Everestem kámen a plech.
  if (lat > 27.4 && lat < 37 && lon > 75.5 && lon < 103 && nadMorem > 2500)
    return stat === 'NPL' && lat < 28.4 ? ['vysocina', .85, null, [0x4a7391, 0x5b8767, 0x93492e, 0xaebabb]] : ['suche', .04, bila];
  switch (stat) {
    // Adobe patří k Novému Mexiku a teplým nížinám, ne k celému suchému západu.
    case 'USA':
      if (sucho) return [lat < 37 && lon > -109.1 || lat < 36.5 && nadMorem < 1200 ? 'suche' : 'zapad'];
      if (pas === 'more') return lat > 37 ? ['zapad', .35] : ['kolonie', .5, vapno];
      if (tropy && lon > -130) return ['zapad'];
      break;
    case 'EGY': return ['suche'];
    case 'TUR': if (lat < 37.7 && lon > 36.6) return ['suche', .06, kamenna]; break;
    case 'MNE': case 'ALB': case 'BIH': if (pas === 'more') return ['stredomori']; break;
    case 'NGA': case 'BEN': case 'CMR': case 'SEN': if (lat > (stat === 'SEN' ? 15 : 11)) return ['suche', .05, hlinena]; break;
    case 'RUS': if (pas === 'sever' || pas === 'tundra') return ['sever']; break;
    case 'CHN': if (sucho) return ['suche']; break;
    case 'KEN': case 'UGA': case 'TZA': case 'RWA': case 'ETH': case 'BDI': if (sucho) return ['suche']; break;
    case 'IND':
      if (sucho) return ['suche'];
      // Kérala, Goa a pobřeží Konkanu mají pálenou tašku, horská městečka plech.
      if (lat < 13 && lon < 77.3 || lat < 19.3 && lon < 74.6 || nadMorem > 1200) return ['monzun'];
      break;
    case 'AUS': if (tropy) return ['tropy']; break;
    case 'BRA':
      if (lat < -16 && lon > -52) return ['atlantik'];
      if (lat < -2 && lon > -42) return ['kolonie', .8, pestra];
      break;
    case 'ZAF': if (pas !== 'more' && !tropy) return ['zapad']; break;
    case 'MDG': return ['tropy'];
    // Dřevěné domy s barevným plechem jižně od Puerto Monttu.
    case 'CHL': case 'ARG': if (lat < -40) return ['sever', .85, null, [0x8c3f33, 0x4c7a68, 0x5b7f96, 0x9aa2a4]]; break;
  }
  if (kraj?.[0] === 'kolonie') {
    // Amazonie zůstane u dřeva a plechu, na suchém pobřeží neprší.
    if (tropy && nadMorem < 700 && lon > -77 && lon < -48 && lat < 4 && lat > -17) return ['tropy'];
    if (sucho) return ['kolonie', .08, kraj[2]];
    if (tropy && nadMorem < 600) return ['kolonie', kraj[1], pestra];
  }
  if (kraj) return kraj;
  if (sucho) return ['suche'];
  if (tropy) return ['tropy'];
  if (pas === 'sever' || pas === 'tundra') return ['sever'];
  return [pas === 'more' ? 'stredomori' : 'zapad'];
}

export function barvaMesta([lon, lat]) {
  const s = Math.cos(lat * Math.PI / 180) * 111.32;
  return barevna.find(([x, y, r]) => Math.hypot((lon - x) * s, (lat - y) * 110.57) < r)?.slice(3);
}

// Podíl baobabů mezi vyššími stromy: západ Madagaskaru, africká savana
// a příbuzný druh na severozápadě Austrálie.
export function podilBaobabu(pas, [lon, lat], nadMorem = 0) {
  if (lon > 43 && lon < 48.2 && lat > -25.7 && lat < -12) return ['sucho', 'savana'].includes(pas) && nadMorem < 700 ? .8 : 0;
  if (pas !== 'savana' || nadMorem > 1200) return 0;
  return lon > -17.7 && lon < 41 && lat > -25 && lat < 16 ? .07 : lon > 122 && lon < 131.5 && lat > -19 && lat < -13.5 ? .12 : 0;
}

// Dvojice z tabulky krajin sedí na většinu pásma. Palma ale neroste v Utahu ani
// v Gobi, smrk v Andách a akácie s plochou korunou je hlavně africká. Třetí
// hodnota je podíl druhé dřeviny, bez ní ho určí pásmo a výška.
export function dreviny(zaklad, pas, biom, styl, [lon, lat], nadMorem = 0) {
  const amerika = lon < -30, australie = lon > 110 && lat < -10, jih = lat < 0;
  const afrika = lon > -20 && lon < 52 && lat < 24;
  // Datlové háje podél Nilu a kolem Marrákeše.
  if (pas !== 'hory' && lon > 29 && lon < 34.5 && lat > 16 && lat < 31.7) return ['listnac', 'palma', .6];
  if (pas === 'more' && lon > -12 && lon < 0 && lat < 32.6 && lat > 28) return ['oliva', 'palma', .4];
  if (pas === 'sucho') {
    if (australie) return ['ker', 'listnac'];
    if (afrika && lat < 14 || lon > 69 && lon < 80 && lat < 31) return ['ker', 'akacie'];
    // Datlovník snese pouštní zimu jen v nížině. V horách ho nahradí místní stromy.
    if (nadMorem < 1300 && Math.abs(lat) + Math.max(0, nadMorem) / 140 < 40.3) return ['ker', 'palma'];
    return ['ker', amerika && lat > 24 ? 'smrk' : afrika || lon > 34 && lon < 56 && lat < 24 ? 'akacie' : 'listnac'];
  }
  if (pas === 'savana' && (amerika || lon > 60)) return ['listnac', 'akacie'];
  if (pas === 'hory') {
    if (amerika && lat > 14 && lat < 32) return ['borovice', 'ker'];
    if (lat < 23.5 || lon > 34 && lon < 72 && lat < 41 || styl === 'suche') return ['listnac', 'ker'];
  }
  // Vlhký tropický les atlas vede i v Dillí, v Kuej-jangu a v Quitu.
  if (pas === 'tropy' && biom === 1) {
    if (nadMorem > 2550) return ['listnac', 'ker'];
    if (lat > 22 && nadMorem > 1200) return ['listnac', 'borovice'];
    if (lat > 20.5 && lon > 70 && lon < 92) return ['listnac', 'palma', .1];
  }
  if (pas === 'sever' && biom === 3) return ['borovice', 'listnac'];
  if (pas === 'sever' && biom === 5 && amerika && lon > -100 && lat < 38 && nadMorem < 900) return ['borovice', 'listnac'];
  if (pas === 'mirne' && jih) return ['listnac', 'smrk', .15];
  if (pas === 'mirne' && lon > 75 && lon < 100 && lat < 32) return ['listnac', 'borovice', .4];
  if (pas === 'mirne' && (styl === 'vychod' || lon > 34 && lon < 75 && lat < 39)) return ['listnac', 'borovice'];
  if (pas === 'more' && (jih || amerika)) return ['oliva', 'listnac'];
  return zaklad;
}
