// Čím si lidé v které zemi oplocují dům. V Sahelu stojí kolem dvora zeď, v Americe je trávník
// před domem otevřený a prkenný plot až za ním, v Británii nízká zídka vpředu a dřevěné dílce
// vzadu. Skupiny a jejich podíly jsou odhad podle zvyklostí. Rozdíly mezi zeměmi ve skupině
// doplňují statistiky oplocení v OpenStreetMap (ploty-podily.js).
import { omez } from './prostor.js?v=0e2abc97';
import { PLOTY_ZEMI } from './ploty-podily.js?v=0e2abc97';

// Druhy oplocení: třída a druh ve statistice, obvyklá výška, tloušťka a jméno na kartě.
const PLOT = 0, ZED = 1, KER = 2, PLETIVO = 3, MRIZ = 4, DREVO = 5, BETON = 6, PLECH = 7;
export const druhyPlotu = {
  omitka:{ stat:[ZED], h:[1.8, 2.4], tl:.18, jmeno:'Omítnutá zeď' },
  tvarnice:{ stat:[ZED, BETON], h:[1.8, 2.3], tl:.15, jmeno:'Zeď z tvárnic' },
  cihla:{ stat:[ZED], h:[1.7, 2.3], tl:.22, jmeno:'Cihlová zeď' },
  hlina:{ stat:[ZED], h:[1.6, 2.2], tl:.36, jmeno:'Hliněná zeď' },
  kamen:{ stat:[ZED], h:[1.1, 1.7], tl:.36, jmeno:'Kamenná zeď' },
  dilce:{ stat:[PLOT, BETON], h:[1.7, 2], tl:.06, jmeno:'Betonový plot' },
  zidka:{ stat:[ZED], h:[.45, .95], tl:.2, jmeno:'Nízká zídka' },
  zidkaMriz:{ stat:[ZED, MRIZ], h:[1.4, 1.9], tl:.18, jmeno:'Zídka s mříží' },
  zidkaPlanky:{ stat:[PLOT, DREVO], h:[1.2, 1.5], tl:.18, jmeno:'Zídka s plaňkami' },
  plech:{ stat:[PLOT, PLECH], h:[1.75, 2.05], tl:.03, jmeno:'Plechový plot' },
  vlnity:{ stat:[PLOT, PLECH], h:[1.6, 2], tl:.03, jmeno:'Plot z vlnitého plechu' },
  prkna:{ stat:[PLOT, DREVO], h:[1.6, 1.9], tl:.04, jmeno:'Prkenný plot' },
  lamely:{ stat:[PLOT, DREVO], h:[1.6, 1.85], tl:.04, jmeno:'Dřevěný plot' },
  zaluzie:{ stat:[PLOT, MRIZ], h:[1.2, 1.8], tl:.03, jmeno:'Lamelový plot' },
  planky:{ stat:[PLOT, DREVO], h:[.95, 1.35], tl:.03, jmeno:'Plaňkový plot' },
  rakos:{ stat:[PLOT, DREVO], h:[1.5, 1.9], tl:.05, jmeno:'Plot z rákosu' },
  mriz:{ stat:[PLOT, MRIZ], h:[1.4, 2], tl:.03, jmeno:'Kovový plot' },
  panely:{ stat:[PLOT, MRIZ], h:[1.2, 1.75], tl:.01, jmeno:'Drátěný plot' },
  pletivo:{ stat:[PLOT, PLETIVO], h:[1.2, 1.6], tl:.01, jmeno:'Pletivo' },
  zivy:{ stat:[KER], h:[1.1, 1.8], tl:.7, jmeno:'Živý plot' },
};

// kolem: stejná zeď ze všech stran. predni a zadni: jiný plot do ulice a jiný mezi zahradami.
// odstup: o kolik metrů může hranice pozemku ležet za krajem ulice, dvur: délka, šířka a počet
// stavení, která ještě patří k jednomu dvoru, vrata: podíl zavřených vjezdů, branka: podíl vchodů
// s brankou, pricka: plot mezi domem a sousedem, který dělí zahradu od trávníku před domem.
const skupiny = [
  ['MLI BFA NER TCD SEN GMB GNB MRT SDN', { kolem:'omitka 30 1.8-2.3, tvarnice 30 1.8-2.2, hlina 28, vlnity 4, nic 8', odstup:4.5, dvur:[27, 25, 6], vrata:.92 }],
  ['NGA GHA CIV TGO BEN CMR GAB COG COD GNQ CAF SLE LBR GIN AGO STP CPV', { kolem:'omitka 38 1.8-2.5, tvarnice 34 1.8-2.4, vlnity 5, zivy 4, nic 19', odstup:4.5, dvur:[24, 22, 4], vrata:.92 }],
  ['KEN UGA TZA RWA BDI ETH SOM SOL SDS ERI DJI MDG MWI MOZ COM ZMB', { kolem:'omitka 18, tvarnice 20, cihla 9, kamen 7 1.7-2.2, vlnity 17, zivy 12, rakos 4, nic 13', odstup:4, dvur:[22, 20, 3], vrata:.9 }],
  ['ZAF NAM BWA SWZ LSO ZWE', { kolem:'dilce 27, omitka 26, cihla 16, mriz 13 1.8-2.1, pletivo 8, nic 10', odstup:3, vrata:.95 }],
  ['MAR DZA TUN LBY EGY SAH SAU YEM OMN ARE QAT KWT BHR JOR SYR LBN IRQ PSX BRT', { kolem:'omitka 68 2-2.8, kamen 10 1.6-2.2, tvarnice 14 1.9-2.4, nic 8', odstup:4.5, vrata:.95 }],
  ['IRN AFG PAK TJK UZB TKM KAS', { kolem:'cihla 44 2.1-2.9, omitka 28 2-2.8, hlina 20 2-2.7, plech 3, nic 5', odstup:4, vrata:.95 }],
  ['AZE ARM GEO', { kolem:'kamen 24 1.7-2.1, omitka 22 1.7-2.1, plech 14, mriz 16, pletivo 12, tvarnice 6, nic 6', odstup:2.5, vrata:.95 }],
  ['IND BGD LKA NPL BTN MDV IOT', { kolem:'omitka 42 1.2-1.9, cihla 16 1.3-1.8, zidkaMriz 14 1.3-1.7, kamen 6, vlnity 3, nic 19', odstup:3, dvur:[15, 13, 3], vrata:.85 }],
  ['IDN MYS THA PHL VNM LAO KHM MMR BRN TLS SGP', { kolem:'zidkaMriz 34, omitka 18 1.5-2, tvarnice 16 1.5-2, mriz 8 1.5-1.9, zivy 5, pletivo 4, rakos 3, nic 12', odstup:3, vrata:.85 }],
  ['CHN', { kolem:'cihla 42 1.9-2.5, omitka 38 1.9-2.5, tvarnice 4, nic 16', odstup:2.5, dvur:[20, 18, 4], vrata:.9 }],
  ['PRK', { kolem:'omitka 60 1.4-1.7, tvarnice 25 1.4-1.7, nic 15', odstup:2, vrata:.8 }],
  ['MNG', { kolem:'prkna 80 1.7-2, plech 10, nic 10', odstup:4, dvur:[34, 30, 6], vrata:.95 }],
  ['KOR TWN HKG MAC', { kolem:'cihla 34 1.3-1.8, omitka 26 1.3-1.8, kamen 12, mriz 10, nic 18', odstup:1.5, vrata:.8 }],
  ['JPN', { kolem:'tvarnice 32 1-1.7, zaluzie 14 1.2-1.8, mriz 12 1-1.2, zivy 14, omitka 8 1.2-1.7, nic 20', odstup:.5, vrata:.3, branka:.5 }],
  ['RUS UKR BLR KAZ KAB KGZ MDA', { predni:'plech 36, prkna 16, planky 18 1.1-1.5, panely 9 1.5-1.8, dilce 6, cihla 7, pletivo 5, nic 3', zadni:'plech 28, prkna 14, pletivo 34 1.4-1.7, vlnity 9 1.3-1.7, planky 6, nic 9', odstup:1, vrata:.95 }],
  ['CZE SVK POL HUN SVN HRV ROU BGR SRB BIH MNE MKD ALB KOS LTU LVA EST', { predni:'zidkaPlanky 20, zidkaMriz 26 1.2-1.6, panely 14, planky 9, pletivo 10, zivy 9, omitka 5 1.5-1.9, nic 7', zadni:'pletivo 46 1.4-1.7, panely 15 1.5-1.8, zivy 17, prkna 6, omitka 3 1.6-2, tvarnice 2, nic 11', odstup:.6, vrata:.85 }],
  ['DEU AUT CHE LIE NLD BEL LUX DNK', { predni:'zivy 30 .7-1.5, zidka 17, planky 8 .8-1.1, mriz 9 .9-1.2, nic 36', zadni:'zivy 37 1.6-2.1, prkna 25 1.75-1.9, panely 20 1.5-1.8, pletivo 8, nic 10', vrata:.25, branka:.4 }],
  ['FRA MCO AND ESP PRT ITA SMR VAT GRC CYP CYN CNM WSB ESB TUR ISR MLT GIB BLM MAF', { predni:'zidkaMriz 34 1.3-1.8, omitka 24 1.5-2, zivy 14 1.3-1.9, panely 8 1.3-1.7, pletivo 5, kamen 5, nic 10', zadni:'omitka 22 1.6-2, pletivo 26 1.4-1.7, zivy 24 1.5-2, panely 10 1.4-1.7, tvarnice 5, kamen 4, nic 9', odstup:.5, vrata:.85 }],
  ['GBR IRL IMN JEY GGY FLK SHN', { predni:'zidka 44, zivy 25 .9-1.6, planky 5 .8-1.1, mriz 6 .9-1.2, nic 20', zadni:'lamely 70 1.75-1.85, zivy 14 1.6-2.1, cihla 11 1.6-1.9, nic 5', vrata:.2, branka:.5, pricka:true }],
  ['SWE NOR FIN ISL FRO ALD SPM', { predni:'zivy 28 .9-1.6, planky 15 .8-1.1, nic 57', zadni:'zivy 30, planky 15, prkna 8, nic 47', vrata:.15, branka:.3 }],
  ['USA CAN BMU USG', { predni:'nic 90, planky 4 .9-1.1, zivy 4 .7-1.2, pletivo 2 1.1-1.2', zadni:'prkna 52 1.75-1.85, pletivo 20 1.2-1.5, zivy 6, nic 22', sucho:'tvarnice 58 1.7-1.9, prkna 16 1.75-1.85, zivy 4, nic 22', vrata:.2, branka:.6, pricka:true }],
  ['AUS NZL NFK IOA CSI ATC', { predni:'nic 40, zidka 20, planky 12, zivy 13 .9-1.6, mriz 9 1.2-1.6, omitka 6 1.5-1.8', zadni:'plech 46 1.75-1.85, prkna 44 1.7-1.85, zivy 4, nic 6', vrata:.5, branka:.6, pricka:true }],
  ['MEX GTM SLV HND NIC COL ECU PER BOL VEN SPI PGA', { kolem:'omitka 38 1.9-2.6, tvarnice 20 1.9-2.5, cihla 18 1.9-2.5, zidkaMriz 9 1.6-2.1, mriz 5 1.8-2.1, nic 10', odstup:3.5, vrata:.95 }],
  ['CRI PAN', { kolem:'mriz 26 1.7-2.1, zidkaMriz 30 1.5-2, omitka 16 1.7-2.2, tvarnice 14, pletivo 4, nic 10', odstup:2.5, vrata:.95 }],
  ['BRA BRI PRY URY ARG', { predni:'omitka 40 1.8-2.4, zidkaMriz 22 1.6-2.1, mriz 18 1.8-2.1, zivy 5, zidka 5, nic 10', zadni:'omitka 62 1.8-2.3, cihla 14, pletivo 8, zivy 5, nic 11', odstup:1.5, vrata:.92 }],
  ['CHL', { predni:'mriz 58 1.7-2, zidkaMriz 14 1.6-2, prkna 10, omitka 10 1.8-2.2, nic 8', zadni:'prkna 33 1.7-1.9, omitka 25 1.8-2.1, vlnity 15, tvarnice 17 1.8-2, nic 10', odstup:1, vrata:.95 }],
  ['CUB DOM HTI JAM TTO BHS BRB BLZ PRI VIR VGB AIA ATG KNA MSR DMA LCA VCT GRD ABW CUW SXM TCA CYM GUY SUR SCR SER BJN', { predni:'zidkaMriz 32 1.1-1.5, omitka 12 1-1.6, tvarnice 12 1-1.6, pletivo 14 1.2-1.4, vlnity 4, zivy 6, nic 20', zadni:'tvarnice 28 1.4-1.9, pletivo 28 1.3-1.6, vlnity 12, zivy 8, nic 24', odstup:2, vrata:.8 }],
  ['PNG FJI SLB VUT WSM TON KIR FSM MHL PLW NRU TUV COK NIU PYF NCL GUM MNP ASM WLF PCN UMI CLP MUS SYC', { kolem:'pletivo 26, vlnity 14, zivy 20 1-1.7, tvarnice 6 1.2-1.7, nic 34', odstup:2, vrata:.6 }],
  ['GRL ATA ATF HMD SGS', { kolem:'nic 100' }],
];

const podily = Object.fromEntries(PLOTY_ZEMI.split(';').map(r => [r.slice(0, 3), r.slice(3).split(',').map(Number)]));

function rozepis(text) {
  return text.split(', ').map(r => {
    const [druh, vaha, meze] = r.split(' ');
    return { druh, vaha:+vaha, h:meze ? meze.split('-').map(Number) : druhyPlotu[druh]?.h };
  });
}
// O kolik častější je druh plotu v zemi než v celé skupině. Mapa zachycuje hlavně ploty hřišť
// a pozemků, rozdíl proto bereme zmírněný.
function rozdil(druh, stat, staty) {
  const zde = podily[stat], sousedi = staty.map(s => podily[s]).filter(Boolean);
  if (!zde || sousedi.length < 2 || !druhyPlotu[druh]) return 1;
  return druhyPlotu[druh].stat.reduce((k, i) => {
    const obvykle = sousedi.reduce((s, r) => s + r[i], 0) / sousedi.length;
    return k * omez(Math.sqrt((zde[i] + 4) / (obvykle + 4)), .55, 1.8);
  }, 1);
}

const hotove = new Map();
export function zvykPlotu(stat, sucho = false) {
  const k = stat + (sucho ? '+' : '');
  if (hotove.has(k)) return hotove.get(k);
  const [staty, z] = skupiny.find(([s]) => s.split(' ').includes(stat)) || skupiny.find(([s]) => s.startsWith('CZE'));
  const vazene = text => {
    const pole = rozepis(text).map(q => ({ ...q, vaha:q.vaha * rozdil(q.druh, stat, staty.split(' ')) }));
    const soucet = pole.reduce((s, q) => s + q.vaha, 0);
    return pole.map(q => ({ ...q, vaha:q.vaha / soucet }));
  };
  const predni = vazene(z.kolem || z.predni), zadni = z.kolem ? predni : vazene(sucho && z.sucho || z.zadni);
  const ven = { predni, zadni, kolem:!!z.kolem, odstup:z.odstup || 0, dvur:z.dvur, vrata:z.vrata ?? .8, branka:z.branka ?? .9, pricka:!!z.pricka };
  hotove.set(k, ven);
  return ven;
}
export const zemePlotu = () => skupiny.flatMap(([s]) => s.split(' '));

// Druh a výška plotu podle dvou náhodných čísel.
export function vyberPlot(seznam, a, b) {
  let q = seznam[0], s = 0;
  for (const p of seznam) { q = p; if ((s += p.vaha) > a) break; }
  return { druh:q.druh, h:q.h ? q.h[0] + b * (q.h[1] - q.h[0]) : 0 };
}
