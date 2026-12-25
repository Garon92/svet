// Samo podnebí neřekne, jak se kde staví a co tam roste. Ploché střechy spojují
// Maroko se Samarkandem, v Cuscu stojí bílé domy s taškou a v Utahu obyčejné
// americké domy. Styl, krytiny, omítky i dřeviny jsou odhad podle polohy.

// Omítky států počítá tools/build_planeta_omitky.mjs ze značek v mapě. Tady zůstávají
// jen kraje, které se od zbytku své země liší.
const bila = [0xf8f4e9, 0xf1e9d8, 0xfbf8f0, 0xe9dcc3, 0xf4eddd];
const kamenna = [0xe9dcc0, 0xdfcda8, 0xf1e8d4, 0xd8c297, 0xe6d6b5];
const vapno = [0xf7f1e3, 0xf2e6cd, 0xe8cfa6, 0xf5ead6, 0xdcb68a];
// Sahel mimo hliněné domy: nátěr vybledlý sluncem a prachem, holý cement.
const sahel = [0xd9c6a5, 0xcdb895, 0xe5d9c1, 0xc8a47e, 0xbdb6a8, 0xd8bd93, 0xe8dfcd, 0xb7b1a3];
const plechove = [0xa7a6a2, 0x8f6a55, 0x9a9890, 0x8a959a, 0xb0a99c];
// Na střechách francouzských měst břidlice, taška a zinek.
const bridlicne = [0x5f636b, 0x7d8087, 0x9a5f49, 0x6b6e75];

// Kód státu -> [styl, podíl šikmých střech, omítky, krytiny]. Co chybí, doplní omítky země a paleta stylu.
const zeme = {};
function skupina(staty, ...udaje) { for (const s of staty.split(' ')) zeme[s] = udaje; }
skupina('DZA EGY ERI DJI SOM YEM IRQ IRN AFG PAK TKM UZB TJK SAH SOL', 'suche');
skupina('MLI NER TCD BFA MRT SDN', 'suche', .1, null, plechove);
skupina('LBY TUN SAU OMN ARE QAT BHR KWT', 'suche', .04);
skupina('JOR PSX ISR SYR MLT MAR', 'suche', .08);
skupina('TUR CYP CYN LBN ITA ESP PRT GRC HRV SMR VAT', 'stredomori');
skupina('MEX', 'kolonie', .14);
skupina('CUB DOM PRI PAN VEN NIC HND SLV CRI', 'kolonie', .5);
skupina('GTM COL ECU PER BOL PRY', 'kolonie', .78);
skupina('ARG URY CHL', 'kolonie', .3);
skupina('CZE SVK POL AUT DEU CHE HUN SVN ROU', 'stred');
skupina('UKR BLR LTU LVA EST MDA RUS SRB BIH MKD BGR KOS MNE ALB LUX LIE', 'stred');
skupina('ISL NOR SWE FIN ALD', 'sever');
skupina('GBR IRL NLD BEL DNK FRO IMN JEY GGY', 'zapad', .8);
skupina('FRA', 'zapad', .88, null, bridlicne);
skupina('KAZ KGZ KAB MNG', 'zapad', .62);
skupina('JPN KOR TWN PRK CHN', 'vychod');
skupina('LKA IDN MYS THA VNM PHL KHM LAO MMR BRN TLS SGP', 'monzun');
skupina('IND BGD', 'monzun', .12);
skupina('NPL', 'monzun', .3);
skupina('KEN UGA TZA RWA ETH BDI', 'vysocina');
skupina('BTN', 'vysocina', .9);
skupina('AUS NZL NAM BWA LSO SWZ', 'zapad');

// Místa slavná svou barvou: poloha, dosah v km, podíl šikmých střech, omítky,
// případně krytiny a režné cihly.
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
  [2.345, 48.859, 9, .9, [0xe8dcc0, 0xe2d3b3, 0xeee3cb, 0xd8c9a8, 0xddd0b4], [0x7d858b, 0x8b9298, 0x6d7479, 0x5c6168]], // Paříž
  [1.444, 43.603, 5, .85, [0xd99a7c, 0xcf8a6a, 0xe5b394, 0xc97f60, 0xecd3b4], undefined, [0xc07a5c, 0xb56c50, 0xcb8b6c]], // Toulouse
  [7.27, 43.702, 5, .6, [0xe9a879, 0xf0c48c, 0xe58f6e, 0xf3d9a8, 0xf3ead6]],               // Nice
  [12.484, 41.897, 8, .5, [0xd9a066, 0xe0b27c, 0xcf8a5a, 0xe8c79a, 0xc97b52, 0xead9bd]],   // Řím
  [11.343, 44.494, 4, .85, [0xd08a58, 0xc97548, 0xe0a870, 0xb9623f, 0xe6c08c]],            // Bologna
  [11.254, 43.77, 5, .9, [0xe9d3a0, 0xe3c58c, 0xf0e2bf, 0xdcb87c, 0xeadcc0]],              // Florencie
  [12.334, 45.437, 3, .92, [0xc9705a, 0xe0a27c, 0xe8c99a, 0xb95f4c, 0xefdfc2]],            // Benátky
  [9.19, 45.465, 7, .6, [0xe3cf9f, 0xdcc089, 0xcfc3a8, 0xe9dcc0, 0xd2a878]],               // Milán
  [-9.137, 38.714, 6, .85, [0xf2e3c2, 0xe9b7a0, 0xf4e9d2, 0xa9c0c6, 0xf0cf8c, 0xeef0ea]],  // Lisabon
  [-8.613, 41.145, 4, .85, [0xe9dfca, 0xa7bcc6, 0xd9b36b, 0xc9705a, 0xf2ead6, 0xb7c7b0]],  // Porto
  [16.37, 48.209, 8, .85, [0xefe3c6, 0xe8dcc0, 0xf2ead6, 0xdfd0ae, 0xe9d7a8, 0xd9d3c4]],   // Vídeň
  [4.895, 52.372, 5, .85, [0xe9e4d6, 0x55504a, 0x8a5a45, 0xd9cdb4], [0x5a4640, 0x6d5a50, 0x8a4a38, 0x4a4b50], [0x6e4a3a, 0x7d5443, 0x5c4137, 0x8b5e49, 0x4e3a33]], // Amsterdam
  [-.125, 51.507, 17, .75, [0xf1eee4, 0xe9e3d2, 0xf5f2ea, 0xdcd3bf], [0x5b5f66, 0x6e6a68, 0x8a5a48], [0xa58a63, 0x94785a, 0xb39a74, 0x86694f, 0x8f4f3a, 0x7d6650]], // Londýn
  [-3.19, 55.95, 6, .85, [0xa39a88, 0x958b79, 0xb3a995, 0x8b8272, 0xc2b8a4], [0x5b5f66, 0x6a6c72], [0xa39a88, 0x958b79, 0xb3a995, 0x8b8272]], // Edinburgh
  [-2.36, 51.382, 4, .85, [0xe0cb9d, 0xd8bf8c, 0xe8d7b0], [0x5b5f66, 0x6e6a68], [0xe0cb9d, 0xd8bf8c, 0xe8d7b0]], // Bath
  [9.99, 53.55, 9, .75, [0xeee9dc, 0xe3dccb, 0xf2efe6], [0x8a4a38, 0x5a5d63, 0x74514a], [0x7a4335, 0x8b4b3a, 0x6b3c32, 0x9a5a45]], // Hamburk
  [12.583, 55.68, 2.4, .85, [0xc9563c, 0xe0a83e, 0x7c98a3, 0xe8dcc4, 0xb5694a, 0xefe9da]],    // Kodaň
  [18.07, 59.327, 5, .85, [0xd99a4e, 0xe3b464, 0xc97547, 0xe8cf9b, 0xcf8d5b, 0xeadfc6]],   // Stockholm
  [30.32, 59.935, 8, .75, [0xe8cf8f, 0xd9c7a3, 0xbfcdb8, 0xe6b7a0, 0xf0e6cf, 0xb9c6cf]],   // Petrohrad
  [35.22, 31.777, 8, .1, [0xe4d3ab, 0xdcc798, 0xece0c2, 0xe0cfa6], undefined, [0xcfae80, 0xc29f70, 0xd9bc90]], // Jeruzalém
  [-73.965, 40.745, 14, .06, [0xd8cdb6, 0xc9bda5, 0xb8a78c, 0xe2dac8, 0x8a6552], [0x5f6063, 0x74716d], [0x7d4636, 0x93543f, 0x6b3d31, 0xb08d6a, 0xc2a57e, 0x8a6a55]], // New York
  [-71.065, 42.356, 5, .2, [0xd8cdb6, 0xe5dccb, 0xc2b49b], [0x5f6063, 0x74716d], [0x8a4a38, 0x9c5a44, 0x7a4032, 0xa8674e]], // Boston
  [-122.437, 37.765, 8, .3, [0xe9dcc8, 0xb8c7cf, 0xd9c4a5, 0xcdb9b0, 0xa9b8a3, 0xf1ece0, 0xd7a68c]], // San Francisco
  [-58.39, -34.605, 9, .08, [0xe6ddc9, 0xd9ccb2, 0xf0e8d7, 0xcfc6b5, 0xd8c7a0]],           // Buenos Aires
];

// Hrázděné domy ve starých jádrech: poloha, dosah v km a odhad podílu. Mapa jich zná
// jen pár tisíc. První shoda platí, velká města po válečném bombardování proto stojí napřed.
const hrazdene = [
  [9.49, 51.31, 5, .03], [9.735, 52.37, 9, .02], [10.525, 52.265, 5, .12], [8.68, 50.11, 10, .03], [9.18, 48.775, 8, .03],
  [9.93, 49.79, 4, .03], [9.22, 49.14, 3, .02], [8.7, 48.89, 3, .02], [11.08, 49.45, 6, .1], [8.55, 52.02, 5, .06],
  [8.4, 49.01, 7, .02], [8.47, 49.49, 9, .02], [7.85, 47.995, 5, .04], [11.03, 50.98, 3, .3], [12.37, 51.34, 12, 0], [13.4, 52.5, 40, 0],
  [10.3, 51.85, 95, .42],   // jižní Dolní Sasko a Harc
  [9.7, 51, 75, .42],       // severní Hesensko a západní Durynsko
  [8.8, 50.55, 55, .4],     // střední Hesensko
  [9, 49.75, 45, .34],      // Mohan a Odenwald
  [9.3, 48.75, 72, .32],    // Württembersko
  [10.6, 49.5, 75, .2],     // Franky
  [8.1, 48.35, 32, .24],    // Schwarzwald
  [9.5, 47.72, 42, .17],    // Bodamské jezero a Horní Švábsko
  [7.4, 50.2, 58, .26],     // Mosela, Porýní a Eifel
  [6.3, 50.55, 20, .24], [8.7, 51.85, 55, .26], [7.75, 51.1, 42, .15], [10, 53.1, 52, .12],
  [7.45, 48.25, 48, .5], [7.8, 48.8, 30, .45], // Alsasko
  [4.075, 48.297, 3, .5],   // Troyes
  [.6, 49.25, 58, .26],     // Normandie
  [-1.68, 48.112, 2, .3], [-2.76, 47.657, 2, .3], [-2.046, 48.454, 2, .35], [-1.21, 48.124, 2, .35], [-4.1, 47.996, 2, .25], [-3.83, 48.577, 2, .3], // Bretaň
  [-2.72, 52.55, 58, .11], [-1.75, 52.22, 34, .1], [.8, 52, 46, .1], [.7, 51.15, 44, .06], [-1.08, 53.96, 1.5, .1], // Anglie
  [10.2, 55.3, 62, .1], [13.7, 55.6, 46, .1], // Fyn, Jutsko a Skåne
  [9, 47.6, 36, .2],        // severovýchod Švýcarska
  [12.37, 50.08, 12, .1], [14.5, 50.93, 17, .12], // Chebsko a Šluknovsko
];
export function podilHrazdeni([lon, lat]) {
  const s = Math.cos(lat * Math.PI / 180) * 111.32;
  return hrazdene.find(([x, y, r]) => Math.hypot((lon - x) * s, (lat - y) * 110.57) < r)?.[3] || 0;
}

// Styl stavění na daném místě. Bez známého státu rozhodne podnebí.
export function staveni(stat, pas, [lon, lat], nadMorem = 0) {
  const kraj = zeme[stat], sucho = pas === 'sucho', tropy = pas === 'tropy' || pas === 'savana';
  // Tibet, Ladak a Mustang: bílé domy s plochou střechou. Pod Everestem kámen a plech.
  if (lat > 27.4 && lat < 37 && lon > 75.5 && lon < 103 && nadMorem > 2500)
    return stat === 'NPL' && lat < 28.4 ? ['vysocina', .85, null, [0x4a7391, 0x5b8767, 0x93492e, 0xaebabb]] : ['suche', .04, bila];
  switch (stat) {
    // Na jihu Francie je oranžová taška, u Středozemního moře i ploché střechy.
    case 'FRA':
      if (pas === 'more') return ['stredomori'];
      if (lat < 45.4) return ['zapad', .9, null, [0xc9744f, 0xb8653f, 0xd38a62]];
      break;
    // Adobe patří k Novému Mexiku a teplým nížinám, ne k celému suchému západu.
    case 'USA':
      if (sucho) return [lat < 37 && lon > -109.1 || lat < 36.5 && nadMorem < 1200 ? 'suche' : 'zapad'];
      if (pas === 'more') return lat > 37 ? ['zapad', .35] : ['kolonie', .5, vapno];
      if (tropy && lon > -130) return ['zapad'];
      break;
    case 'EGY': return ['suche'];
    case 'TUR': if (lat < 37.7 && lon > 36.6) return ['suche', .06, kamenna]; break;
    case 'MNE': case 'ALB': case 'BIH': if (pas === 'more') return ['stredomori']; break;
    case 'NGA': case 'BEN': case 'CMR': case 'SEN': if (lat > (stat === 'SEN' ? 15 : 11)) return ['suche', stat === 'NGA' ? .6 : .45, sahel, plechove]; break;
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
      if (lat < -2 && lon > -42) return ['kolonie', .8];
      break;
    case 'ZAF': if (pas !== 'more' && !tropy) return ['zapad']; break;
    case 'MDG': return ['tropy'];
    // Dřevěné domy s barevným plechem jižně od Puerto Monttu.
    case 'CHL': case 'ARG': if (lat < -40) return ['sever', .85, null, [0x8c3f33, 0x4c7a68, 0x5b7f96, 0x9aa2a4]]; break;
  }
  if (kraj?.[0] === 'kolonie') {
    // Amazonie zůstane u dřeva a plechu, na suchém pobřeží neprší.
    if (tropy && nadMorem < 700 && lon > -77 && lon < -48 && lat < 4 && lat > -17) return ['tropy'];
    if (sucho) return ['kolonie', .08];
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

// Odstíny režných cihel. Od Persie po Střední Asii se pálí béžové, v Nizozemsku tmavé.
// Na východě Evropy se staví hlavně z bílých vápenopískových, v Dánsku i ze žlutých.
const cihlyZemi = {};
for (const [staty, barvy] of [
  ['NLD BEL', [0x7d4f3e, 0x8e5a45, 0x6d4538, 0x9c6a50, 0x74503f, 0xa87b5c]],
  ['RUS UKR BLR KAZ MDA LTU LVA', [0xd6d1c5, 0xcec8bb, 0xdcd8ce, 0xd0c4ae, 0xa66248, 0xb27050, 0xc6a37c]],
  ['DNK', [0xc8ad7d, 0xa3593f, 0xd0b88b, 0x99503d, 0xb7784f, 0xc4a56f]], ['SWE FIN NOR EST', [0x9a5541, 0xc3a57a, 0xa86750, 0xb8926c, 0xcfc3aa, 0x8b5140]],
  ['DEU', [0x7e4737, 0x8e4f3d, 0x9b5c46, 0x70412f, 0xa8694e, 0xb48a66]], ['USA CAN', [0x8b4c3a, 0x9c5b45, 0x7f4c3c, 0xa8715b, 0xb08e6d, 0xb99b7e]],
  ['AUS NZL ZAF NAM', [0xa3593f, 0xb46b4c, 0xc7a47b, 0x8b5341, 0xceb28b, 0x9b5b46]], ['COL VEN ECU', [0xb8683f, 0xc0754b, 0xaa5d3b, 0xc7835b]],
]) for (const s of staty.split(' ')) cihlyZemi[s] = barvy;
export function cihlyKraje(stat, styl) {
  if (styl === 'suche') return [0xcfae80, 0xc29f70, 0xd9bc90, 0xbd9565, 0xe0c69c, 0xc9a677];
  const mistni = cihlyZemi[stat];
  if (mistni) return mistni;
  return [0x8f4f3a, 0xac6749, 0x884530, 0xb98562, 0x9f4b39, 0xbc7056];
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
  // Na mexické náhorní plošině rostou mezi listnáči borovice, akácie až níž.
  if (pas === 'savana' && (amerika || lon > 60)) return amerika && lat > 14 && nadMorem > 1500 ? ['listnac', 'borovice', .2] : ['listnac', 'akacie'];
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
  if (pas === 'mirne' && amerika && lat < 37 && nadMorem < 900) return ['listnac', 'borovice', .3];
  if (pas === 'mirne' && lon > 75 && lon < 100 && lat < 32) return ['listnac', 'borovice', .4];
  if (pas === 'mirne' && (styl === 'vychod' || lon > 34 && lon < 75 && lat < 39)) return ['listnac', 'borovice'];
  if (pas === 'more' && (jih || amerika)) return ['oliva', 'listnac'];
  return zaklad;
}

// Vějířové palmy dávají ráz Kalifornii a rýžovým polím Kambodže, datlovníky suchým
// krajům a nábřežím Středozemí. Jinde je nejběžnější palma kokosová.
export function druhPalmy(pas, [lon, lat]) {
  if (lon > -125 && lon < -108.5 && lat > 22 && lat < 42 || lon > 101.5 && lon < 107.7 && lat > 10 && lat < 15.5) return 'vejir';
  return pas === 'sucho' || pas === 'more' ? 'datle' : 'kokos';
}

// Čím bývá zpevněná zem mezi domy. Pořadí: žulové kostky, betonové desky, asfalt,
// udusaná hlína, cihly, štěrk, čtvercové dlaždice a šedá zámková dlažba. Podíly
// jsou odhad, mapa zná povrch jen u části cest.
const zem = {
  stred: [.28, .1, .28, .02, .05, .06, .05, .16],
  sever: [.14, .1, .38, .02, .04, .14, .04, .14],
  zapad: [.14, .16, .38, .02, .08, .1, .06, .06],
  britanie: [.08, .26, .34, 0, .16, .08, .04, .04],
  nizozemi: [.1, .06, .12, 0, .5, .04, .1, .08],
  amerika: [0, .46, .4, .02, .05, .05, .02, 0],
  stredomori: [.2, .16, .26, .06, .04, .06, .16, .06],
  kolonie: [.07, .42, .1, .17, .05, .03, .13, .03],
  indie: [.01, .26, .08, .38, .13, .04, .06, .04],
  monzun: [0, .48, .1, .13, .05, .03, .16, .05],
  japonsko: [.01, .3, .44, .03, .02, .1, .06, .04],
  vychod: [.02, .3, .14, .06, .08, .02, .24, .14],
  tropy: [0, .18, .07, .55, .04, .1, .02, .04],
  suche: [.03, .18, .12, .4, .05, .03, .13, .06],
  sahel: [0, .05, .01, .9, 0, .02, .01, .01],
  zaliv: [0, .14, .14, .2, .11, .02, .13, .26],
  step: [.01, .22, .3, .3, .02, .05, .04, .06],
  jih: [0, .2, .15, .41, .1, .06, .02, .06],
  vychodni: [.02, .12, .43, .18, .01, .06, .04, .14],
};
// Chodníky mají v celém místě jeden druh a barvu, opět odhad podle země.
const chodniky = {
  stred: [0, 0xc3bdb0], sever: [6, 0xb8b4ab], zapad: [6, 0xbbb5a9], britanie: [1, 0xb5b0a5], nizozemi: [6, 0xb3aea4], amerika: [1, 0xbcb7ab],
  stredomori: [6, 0xbdb19f], kolonie: [1, 0xb4ada0], indie: [7, 0xb08d79], monzun: [6, 0xb39c8b], japonsko: [7, 0xaca79e], vychod: [6, 0xaca69b],
  tropy: [1, 0xaaa090], suche: [6, 0xbfad93], sahel: [1, 0xb7a283], zaliv: [7, 0xb89e87], step: [2, 0x85817a], jih: [1, 0xb0a899], vychodni: [2, 0x84817c],
};
const zemStatu = {};
for (const [druh, staty] of Object.entries({
  britanie: 'GBR IRL IMN JEY GGY', nizozemi: 'NLD BEL', amerika: 'USA CAN AUS NZL', indie: 'IND BGD NPL PAK LKA', japonsko: 'JPN',
  sahel: 'MLI NER TCD BFA MRT SDN SDS SOM', zaliv: 'ARE QAT KWT BHR SAU OMN', step: 'KAZ KGZ MNG TKM UZB TJK', vychodni: 'RUS UKR BLR MDA', jih: 'ZAF NAM BWA LSO SWZ ZWE',
})) for (const s of staty.split(' ')) zemStatu[s] = druh;
export function zpevneni(stat, styl) {
  const druh = zemStatu[stat] || (zem[styl] ? styl : styl === 'atlantik' ? 'kolonie' : styl === 'vysocina' ? 'tropy' : 'zapad');
  const dvory = zem[druh];
  // Veřejná prostranství jsou v celé čtvrti stejná: v Evropě kostky, jinde dlaždice.
  const namesti = { stred: 0, sever: 0, zapad: 0, stredomori: 0, nizozemi: 4, britanie: 1, amerika: 1, japonsko: 6, sahel: 3, indie: 6, zaliv: 7, step: 7, vychodni: 7 }[druh] ?? 6;
  // Portugalská calçada je z drobných světlých vápencových kostek, v Paříži se chodí po asfaltu.
  const [chodnik, chodnikBarva] = { PRT: [0, 0xd8d2c4], FRA: [2, 0x8f8b85] }[stat] || chodniky[druh];
  return { dvory, namesti, volno: dvory.indexOf(Math.max(...dvory)), chodnik, chodnikBarva };
}
