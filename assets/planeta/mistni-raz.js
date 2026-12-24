// Čím se liší ulice v Bombaji, Tokiu a Mexiku při stejných půdorysech: klimatizace
// a mříže na oknech, cedule nad obchody, zašlá omítka, nádrže a satelity na střechách,
// dráty nad chodníkem a kolik domů má v přízemí obchod. Mapa nic z toho nezná,
// hodnoty podle zemí jsou odhad.
import { omez } from './prostor.js?v=03e5d8b3';
import { podilyUlic } from './ulice-kraje.js?v=03e5d8b3';

// Pořadí hodnot. Podíly jsou v procentech.
//   ac      okna s venkovní jednotkou klimatizace
//   mriz    domy s mřížemi v přízemí
//   mrizV   domy s mřížemi i v patrech
//   spina   zašlost omítek
//   cedule  výraznost nápisů nad obchody
//   svisle  domy se svislou cedulí kolmo do ulice
//   obchod  násobek podílu obchodů v přízemí, 100 = jako v Evropě
//   nadrz   ploché střechy s nádrží na vodu
//   druh    c černá, m modrá, b bílá, n nerezová ležatá, o oranžová, s se slunečním ohřevem, d dřevěná věž
//   talir   ploché střechy se satelitním talířem
//   draty   ulice se sloupy a dráty nad zemí
const zeme = `
CHN 45 45 20 35 85 12 190 12 n 5 12
HKG 60 30 15 50 95 50 280 25 n 5 0
MAC 60 40 25 50 90 40 260 25 n 5 0
TWN 50 55 40 50 95 50 250 70 n 8 45
JPN 24 2 0 14 75 45 130 3 b 6 95
KOR 28 8 2 15 95 48 200 6 b 12 65
PRK 3 5 0 35 15 0 60 0 b 2 45
MNG 4 25 3 40 55 5 130 2 b 25 55
VNM 30 55 35 60 90 28 300 72 n 12 95
THA 38 45 18 50 80 18 250 32 n 38 95
KHM 28 50 22 52 70 12 250 40 n 30 80
LAO 22 40 15 48 55 6 200 40 n 40 70
MMR 25 60 40 80 60 10 200 30 b 40 80
MYS 38 55 25 42 70 10 180 18 b 30 50
SGP 34 15 8 10 45 6 150 4 n 3 0
IDN 26 50 20 58 70 8 165 30 o 30 90
PHL 34 65 35 62 80 14 175 35 n 28 98
TLS 10 45 15 60 45 0 140 25 o 30 80
BRN 40 30 10 25 50 3 130 10 b 30 40
IND 28 70 55 72 90 16 220 68 c 55 88
BGD 18 75 60 85 88 14 230 50 c 28 92
PAK 20 60 28 62 80 10 200 52 m 48 82
NPL 4 50 25 50 80 8 220 74 c 38 98
BTN 1 10 2 25 35 0 120 15 c 25 50
LKA 14 50 18 58 72 5 170 30 c 38 82
MDV 45 25 8 35 45 2 140 45 c 30 10
AFG 4 40 8 65 65 3 180 25 c 40 75
IRN 20 40 10 40 70 6 165 18 b 28 48
IRQ 36 50 14 58 70 6 165 68 b 78 85
SYR 18 45 10 62 60 4 150 60 c 78 55
JOR 24 40 8 32 62 4 155 78 b 68 50
LBN 32 35 10 42 65 8 165 68 b 58 72
ISR 36 28 10 22 50 3 130 80 s 18 32
PSE 16 45 10 45 60 3 160 88 c 62 60
TUR 22 35 6 26 65 10 200 48 s 58 38
CYP 40 8 2 18 40 2 130 80 s 30 45
SAU 42 40 10 28 62 4 150 48 b 38 22
ARE 40 12 4 12 55 3 140 18 b 28 4
QAT 40 14 4 12 50 3 140 25 b 28 4
KWT 42 18 5 20 55 3 140 40 b 40 6
BHR 42 20 5 22 52 3 140 40 b 40 10
OMN 40 25 6 18 48 2 140 42 b 40 15
YEM 8 35 8 58 55 2 170 58 b 58 60
EGY 24 48 12 62 68 8 200 30 b 80 30
LBY 28 50 12 50 55 3 150 45 b 78 40
TUN 18 72 45 30 42 2 140 22 b 80 28
DZA 22 72 45 42 42 2 140 38 b 90 30
MAR 10 74 48 28 42 2 165 14 b 88 22
MRT 8 40 6 55 45 0 150 30 b 45 40
MLI 4 38 4 58 45 0 150 10 c 30 40
NER 3 34 3 60 42 0 150 8 c 26 36
BFA 4 42 5 55 48 0 160 12 c 28 42
TCD 2 32 3 62 40 0 150 8 c 22 28
SDN 8 46 6 58 48 0 150 30 c 40 45
SDS 3 40 4 60 48 0 150 24 c 22 16
CAF 2 42 4 65 42 0 150 6 c 14 22
GNB 4 48 8 64 45 0 150 14 c 24 40
GNQ 20 58 14 52 48 0 130 24 b 40 55
SEN 12 60 18 48 58 2 140 22 b 40 50
GMB 6 55 12 50 50 0 140 25 b 35 55
GIN 6 55 12 65 50 0 160 22 c 30 60
SLE 5 60 12 68 55 0 160 25 c 25 60
LBR 6 65 15 68 55 0 160 28 c 25 60
CIV 16 65 18 52 65 2 165 20 b 38 62
GHA 14 62 14 48 78 3 170 45 c 38 70
TGO 8 60 12 52 60 2 160 22 b 32 60
BEN 8 60 12 52 60 2 160 22 b 32 60
NGA 22 80 30 58 80 4 180 45 c 50 82
CMR 12 70 18 56 68 2 170 25 c 40 70
GAB 24 60 15 50 52 1 130 25 b 45 60
COD 8 65 15 68 62 1 165 22 c 28 55
COG 14 62 14 58 58 1 150 22 c 32 55
AGO 24 65 20 55 48 1 130 32 c 45 50
ETH 1 40 5 45 58 3 170 32 c 52 72
ERI 4 40 6 45 42 1 130 32 c 48 45
DJI 24 48 10 58 48 0 140 35 b 45 45
SOM 5 45 8 58 62 1 160 38 b 42 50
KEN 4 70 25 42 80 4 180 42 c 32 70
UGA 3 70 18 45 78 2 180 30 c 32 70
RWA 2 55 10 28 60 1 150 32 c 25 50
BDI 2 55 8 48 55 0 160 22 c 22 50
TZA 12 68 18 48 70 2 165 34 c 34 68
MOZ 14 62 18 55 50 1 130 28 c 42 55
MWI 4 60 10 48 58 0 150 22 c 30 55
ZMB 5 60 12 42 60 1 140 28 c 38 50
ZWE 3 58 10 45 52 1 130 34 c 38 50
MDG 3 45 8 60 55 0 170 12 b 25 58
BWA 14 52 8 25 48 0 110 30 c 42 42
NAM 10 52 8 20 48 0 110 18 c 40 35
ZAF 8 58 12 22 52 1 110 16 c 48 42
LSO 1 45 6 40 50 0 130 18 c 30 45
SWZ 5 50 8 35 48 0 120 20 c 38 45
MUS 18 35 8 32 52 2 150 45 b 25 75
SYC 25 20 5 30 38 0 110 30 c 30 70
MEX 9 60 15 38 66 4 160 74 c 30 92
GTM 4 66 18 48 66 4 170 50 c 25 90
BLZ 18 45 10 42 45 0 120 42 c 28 85
HND 14 72 22 52 62 3 160 48 c 26 90
SLV 12 72 22 48 62 3 160 48 c 26 90
NIC 14 66 18 48 55 2 140 32 c 26 88
CRI 8 70 22 30 55 2 130 16 c 25 90
PAN 28 60 22 42 55 3 130 22 c 26 85
CUB 14 72 25 88 8 1 45 45 m 4 78
DOM 24 74 28 45 60 3 150 58 c 20 92
HTI 6 65 15 75 55 1 170 28 c 20 75
JAM 12 65 15 48 50 1 130 42 c 28 92
PRI 38 62 25 38 45 2 110 35 b 18 88
TTO 24 58 15 38 50 1 130 48 c 22 88
COL 7 58 14 34 60 3 165 34 c 14 82
VEN 26 74 32 52 52 2 140 44 m 24 80
ECU 9 58 14 42 60 3 165 38 c 14 90
PER 4 55 12 44 62 4 170 46 c 14 84
BOL 1 48 8 46 52 2 170 48 c 14 84
PRY 20 48 8 42 50 1 130 28 b 28 86
BRA 22 56 14 44 50 3 145 48 m 28 92
URY 12 48 8 34 38 1 110 24 b 14 55
ARG 16 48 10 36 42 2 130 32 b 14 62
CHL 6 48 8 24 42 2 130 8 b 14 80
GUY 14 48 10 48 45 0 130 58 c 22 90
SUR 18 40 8 38 42 0 120 42 c 24 85
USA 6 3 0 9 40 6 90 0 d 14 78
CAN 3 2 0 9 34 4 90 0 d 10 68
AUS 14 4 0 8 38 2 90 3 b 10 78
NZL 5 1 0 10 34 2 90 2 b 12 58
PNG 10 45 6 52 38 0 120 42 c 20 58
FJI 14 40 6 42 48 0 130 34 c 20 80
GRC 28 10 2 26 40 4 130 46 s 20 45
ITA 12 24 3 28 24 3 115 3 b 30 14
MLT 28 12 2 26 28 2 110 38 b 28 42
ESP 14 34 6 20 34 4 140 3 b 14 18
PRT 8 18 2 28 26 2 125 4 b 18 32
FRA 3 4 0 14 26 3 110 0 b 12 20
ALB 22 18 4 32 50 5 180 45 s 35 62
MKD 18 14 2 36 42 4 160 3 b 28 55
BGR 20 14 2 38 42 4 150 2 b 28 50
SRB 16 14 2 36 38 3 140 0 b 24 50
MNE 18 10 2 28 34 2 130 8 b 24 50
BIH 12 10 2 34 38 3 140 0 b 28 50
HRV 14 5 0 22 26 2 115 0 b 22 38
ROU 18 14 2 36 38 3 145 0 b 22 60
MDA 12 18 3 44 38 2 130 0 b 24 52
UKR 12 26 4 40 38 3 130 0 b 24 42
BLR 5 14 2 26 28 1 95 0 b 14 34
RUS 10 30 5 36 36 2 115 0 b 18 38
GEO 14 28 5 52 52 4 160 8 b 24 60
ARM 12 24 4 44 48 3 155 8 b 28 48
AZE 18 26 4 34 48 3 150 14 b 28 40
KAZ 12 28 4 34 50 3 135 1 b 28 45
UZB 16 28 5 34 48 2 150 8 b 28 50
TKM 22 14 3 18 28 1 100 8 b 45 40
KGZ 6 28 4 40 48 2 150 1 b 26 52
TJK 9 28 4 42 48 2 150 5 b 34 52
POL 3 4 0 22 26 2 110 0 b 24 26
SVK 3 4 0 22 22 1 105 0 b 20 44
CZE 2 4 0 18 20 2 105 0 b 12 12
HUN 7 8 1 26 26 2 115 0 b 20 46
SVN 6 3 0 14 20 1 100 0 b 16 20
AUT 2 2 0 9 20 2 100 0 b 14 4
CHE 1 1 0 6 18 2 100 0 b 9 2
DEU 1 2 0 11 22 2 105 0 b 18 2
LTU 2 3 0 22 24 1 100 0 b 12 26
LVA 2 4 0 28 24 1 100 0 b 12 34
EST 2 3 0 18 24 1 95 0 b 10 24
FIN 1 1 0 8 20 1 85 0 b 6 8
SWE 1 1 0 8 20 2 90 0 b 9 2
NOR 1 0 0 9 18 1 85 0 b 9 12
DNK 1 1 0 9 20 2 95 0 b 10 1
ISL 0 0 0 12 20 1 85 0 b 6 1
NLD 1 2 0 9 22 2 100 0 b 10 1
BEL 1 4 0 16 26 3 110 0 b 14 24
LUX 1 1 0 8 20 1 95 0 b 10 2
GBR 1 3 0 16 30 3 105 0 b 22 20
IRL 1 3 0 16 32 3 110 0 b 24 34`;

const sloupce = ['ac', 'mriz', 'mrizV', 'spina', 'cedule', 'svisle', 'obchod', 'nadrz', 'druh', 'talir', 'draty'];
const podleZeme = {};
for (const radek of zeme.trim().split('\n')) {
  const [stat, ...h] = radek.split(' ');
  podleZeme[stat] = Object.fromEntries(sloupce.map((k, i) => [k, k === 'druh' ? h[i] : Number(h[i]) / 100]));
}
// Země mimo tabulku se podobá sousedům se stejným stavebním stylem.
const vzory = { stred: 'CZE', sever: 'SWE', stredomori: 'ITA', suche: 'JOR', monzun: 'IDN', tropy: 'CMR', vychod: 'CHN',
  kolonie: 'PER', atlantik: 'DOM', vysocina: 'UGA', zapad: 'BEL' };

// Sloupky s výztuží na střeše, která čeká na další patro. Procenta nízkých domů.
const nedostavene = { EGY:52, PER:46, BOL:48, MEX:32, IND:20, NPL:48, BGD:42, PAK:28, MAR:22, DZA:36, TUN:32, ALB:26, GRC:12, TUR:16,
  DOM:32, HTI:38, GTM:32, HND:28, NIC:18, SLV:24, ECU:34, COL:18, LBN:22, JOR:28, SYR:28, IRQ:18, YEM:28, ETH:18, KEN:16, UGA:18, TZA:22,
  GHA:32, NGA:22, CMR:28, CIV:28, SEN:36, GMB:36, GIN:32, MLI:22, BFA:18, AGO:26, PSE:26, LKA:18, MDG:12, BRA:12, VEN:16, CUB:6 };
// Domy z holých cihel mezi betonovými sloupky a věnci. Procenta obyčejných domů mimo
// staré centrum a výplň: c červená cihla, b betonová tvárnice, z žlutá cihla.
const neomitnute = { EGY:[56,'c'], PER:[50,'c'], BOL:[64,'c'], ECU:[32,'b'], COL:[30,'c'], VEN:[38,'c'], BRA:[24,'c'], PRY:[18,'c'],
  MEX:[24,'b'], GTM:[42,'b'], HND:[34,'b'], SLV:[32,'b'], NIC:[26,'b'], DOM:[34,'b'], HTI:[56,'b'], JAM:[18,'b'], NPL:[46,'c'], BGD:[36,'c'],
  IND:[20,'c'], PAK:[42,'c'], LKA:[16,'b'], MMR:[14,'c'], KHM:[6,'c'], IDN:[12,'c'], PHL:[34,'b'], TLS:[30,'b'], ALB:[20,'c'], KOS:[30,'c'],
  MKD:[12,'c'], BIH:[16,'c'], TUR:[6,'c'], LBN:[10,'b'], SYR:[18,'b'], JOR:[14,'b'], PSE:[16,'b'], IRQ:[30,'z'], IRN:[32,'z'], YEM:[20,'b'],
  DZA:[36,'c'], TUN:[22,'c'], MAR:[12,'b'], LBY:[14,'b'], SEN:[30,'b'], GMB:[28,'b'], MLI:[16,'b'], NER:[14,'b'], BFA:[18,'b'], TCD:[16,'b'], MRT:[16,'b'], SDN:[18,'c'], CAF:[30,'c'], GNB:[24,'b'], SOM:[16,'b'], GIN:[30,'b'], SLE:[24,'b'], LBR:[24,'b'], CIV:[20,'b'],
  GHA:[26,'b'], TGO:[30,'b'], BEN:[32,'b'], NGA:[16,'b'], CMR:[34,'b'], COD:[34,'b'], COG:[26,'b'], AGO:[34,'b'], MOZ:[26,'b'], MDG:[46,'c'],
  RWA:[24,'c'], BDI:[44,'c'], UGA:[40,'c'], KEN:[14,'b'], TZA:[26,'b'], MWI:[52,'c'], ZMB:[26,'b'], ZWE:[14,'c'], ETH:[8,'b'] };
export const barvyVyplne = { c:[0xb0623f, 0xa85a3c, 0xba6d49, 0x9f5741, 0xb4694b, 0xc07850], b:[0xa8a59c, 0x9b9890, 0xb0ada4], z:[0xcab285, 0xbfa678, 0xd3bf95] };

// Zůstal dům bez omítky? Vrací stavivo výplně. Známé stavivo, barva nebo sloh to vylučují.
export function bezOmitky(typ, raz, b, arch, c, v, los) {
  const [podil, druh] = raz?.neomitka || [];
  if (!podil || v > 30 || b.material || b.zdivo || b.omitka != null || b.barva != null || b.pamatka || b.sloh || b.znama || b.rodic ||
      ![typ.omitka, typ.prosty, typ.letovisko, typ.bungalov, typ.veranda, typ.bytovy, typ.zdeny].includes(arch)) return;
  return los < podil / 100 * (c?.stred ? .18 : c?.obchodni ? .5 : 1) ? druh : undefined;
}

// Průčelí obyčejného domu podle kraje. Mapa o oknech mlčí, poměry jsou odhad.
// Kolik nízkých domů je z hlíny. V Sahelu, Jemenu a Afghánistánu většina, ve městech ale přibývají
// tvárnice a beton. V Maroku a Uzbekistánu hlavně staré medíny.
const zHliny = { MLI: .8, NER: .82, TCD: .8, BFA: .62, MRT: .35, SDN: .6, SDS: .6, YEM: .65, AFG: .8, ERI: .3, NGA: .42, BEN: .4, CMR: .45, SEN: .18,
  USA: .55, PAK: .3, IRN: .12, IRQ: .1, EGY: .12, MAR: .3, DZA: .14, TUN: .08, LBY: .12, UZB: .4, TKM: .35, TJK: .45, KGZ: .3, KAZ: .15, IND: .12,
  ETH: .3, KEN: .2, UGA: .2, TZA: .25, RWA: .3, BDI: .4, SOM: .2, DJI: .05, OMN: .1, SAU: .06, SYR: .2, CHN: .3,
  ARE: 0, QAT: 0, KWT: 0, BHR: 0, ISR: 0, PSX: 0, PSE: 0 };
const mediny = new Set(['MAR', 'DZA', 'TUN', 'LBY', 'IRN', 'UZB', 'TKM', 'OMN']);
export function druhDomu(typ, profil, c, m2, v, los) {
  const { region: r, stat } = profil;
  const vyber = (...volby) => { let p = los; for (const [druh, podil] of volby) { if (p < podil) return druh; p -= podil; } return volby[0][0]; };
  if (r === 'suche') {
    if (v > 18) return vyber([typ.bytovy, .42], [typ.prosty, .36], [typ.novy, .22]);
    const zeme = zHliny[stat || profil.odhadJizdy] ?? .1, hlina = Math.min(1, Math.max(zeme * (v < 5.4 ? 1.15 : v < 10 ? .8 : .4) * (c?.stred && v > 5.4 ? .7 : 1),
      mediny.has(stat) && c?.male && c?.husta ? v < 9.5 ? .55 : .2 : 0));
    return vyber([typ.hlineny, hlina], [typ.prosty, (1 - hlina) * .6], [v > 8 ? typ.novy : typ.omitka, (1 - hlina) * .2], [typ.omitka, (1 - hlina) * .2]);
  }
  if (r === 'monzun' || r === 'tropy' || r === 'atlantik')
    return vyber([typ.letovisko, .42], [typ.prosty, .32], [typ.novy, .16], [typ.bytovy, .1]);
  if (r === 'vychod' && stat === 'CHN' && v <= 9) {
    // Šedé cihly a červené sloupky mají staré dvory na severu, hlavně v Pekingu. Jinde jsou nízké
    // domy omítnuté, obložené světlými dlaždicemi, nebo z pálených cihel.
    const [lon, lat] = profil.bod || [], patrovy = v > 5.4, dvory = patrovy ? 0 : lat > 39 && lat < 41 && lon > 115 && lon < 118 ? .75 : lat > 33 ? .3 : .05, zbytek = 1 - dvory;
    return vyber([typ.dvorec, dvory], [typ.prosty, zbytek * .45], [typ.novy, zbytek * (patrovy ? .27 : .08)], [typ.cihla, zbytek * (lat > 31 ? .2 : .1)], [typ.omitka, 1]);
  }
  if (r === 'vychod') return stat === 'JPN' ? vyber([typ.bytovy, .4], [typ.novy, .34], [typ.posuvne, .26]) :
    stat === 'KOR' ? v < 17 ? vyber([typ.cihla, .42], [typ.bytovy, .33], [typ.novy, .25]) : vyber([typ.bytovy, .65], [typ.novy, .35]) :
    stat === 'TWN' ? vyber([typ.bytovy, .46], [typ.posuvne, .3], [typ.prosty, .24]) : typ.bytovy;
  if (r === 'kolonie') {
    // Kalifornie: hladká omítka, prkenné bungalovy a jednoduché činžáky.
    if (stat === 'USA' && v <= 18) return v > 8 ? vyber([typ.prosty, .5], [typ.novy, .3], [typ.omitka, .2]) : vyber([typ.omitka, .56], [typ.drevo, .24], [typ.prosty, .2]);
    if (v > 18) return vyber([typ.bytovy, .5], [typ.prosty, .28], [typ.novy, .22]);
    if (c?.stred && v > 8) return vyber([typ.mestsky, .42], [typ.omitka, .3], [typ.prosty, .28]);
    return v > 8 ? vyber([typ.omitka, .42], [typ.prosty, .38], [typ.novy, .2]) : vyber([typ.omitka, .7], [typ.prosty, .3]);
  }
  if (r === 'vysocina') {
    if (v > 11) return vyber([typ.bytovy, .42], [typ.prosty, .38], [typ.novy, .2]);
    if (m2 > 270 && c?.stred) return typ.veranda;
    // Z tesaného kamene staví jen část vysočiny, jinde jsou domky omítnuté.
    const kamen = Math.min(.6, 1.2 * (profil.obklad?.kamen ?? .1));
    return vyber([typ.zdeny, kamen], [typ.omitka, (1 - kamen) * .55], [typ.prosty, (1 - kamen) * .45]);
  }
}

// Dřevěné nádrže na střechách má hlavně New York.
const vNewYorku = ([lon, lat]) => lon > -74.03 && lon < -73.76 && lat > 40.57 && lat < 40.9;

export const zemeRazu = Object.keys(podleZeme);
export function mistniRaz(stat, styl, podnebi, bod) {
  const z = podleZeme[stat] || podleZeme[vzory[styl]] || podleZeme.BEL;
  // Klimatizace má smysl jen tam, kde bývá v nejteplejším měsíci opravdu horko.
  const horko = podnebi ? omez((podnebi.leto - 18.5) / 7, 0, 1) : 1;
  const srazky = podnebi?.srazky ?? 800;
  return { ...z, ac: z.ac * horko,
    // V suchu ulpívá na zdech prach, ve vlhku tmavé stékance.
    prach: omez((620 - srazky) / 420, 0, 1),
    spina: omez(z.spina * (.82 + .28 * omez((srazky - 900) / 1300, 0, 1)), 0, 1),
    // Na plochou střechu, která slouží jako terasa, vede zděný výlez.
    vystup: omez(Math.max(z.nadrz, z.talir * .75) * .95 - .08, 0, .72),
    // Kolik krámků prodává rovnou z ulice. V chudé zemi skoro všechny, i když jich není víc než jinde.
    krame: Math.max(omez((z.obchod - 1) * .5, 0, 1), .95 * omez((.2 - (podilyUlic(stat)?.[6] ?? 1)) / .14, 0, 1)),
    zelezo: (nedostavene[stat] || 0) / 100, neomitka: neomitnute[stat] || null, vez: stat === 'USA' && bod && vNewYorku(bod) ? .2 : 0 };
}

// Podíl domů s obchodem v přízemí. Obytné čtvrti Evropy mají obchod v každém pátém domě,
// v Hanoji skoro v každém, který stojí u ulice.
export const podilObchodu = (zaklad, raz) => omez(zaklad * (raz?.obchod ?? 1), 0, .93);

// Uniformy pro materiál zdí.
export const uniformyRazu = raz => ({
  okna: [raz?.ac ?? 0, raz?.mriz ?? 0, raz?.mrizV ?? 0, raz?.spina ?? .1],
  obchody: [raz?.cedule ?? .2, raz?.svisle ?? 0, raz?.prach ?? 0, raz?.krame ?? 0],
});

// Rozměry pole v metrech a krámek, kterému pole patří. Běží jako první, měří podle nich celá zeď.
export const metryZdi = `
  // Rozměr pole a patra v metrech nese každý trojúhelník zdi (mira-sten.js).
  float metrPole=clamp(miraZdi.x,.9,9.), metrPatra=clamp(miraZdi.y,2.,9.);
  vec3 nZdi=normalize(vNormal)*mat3(viewMatrix), kOku=normalize(vViewPosition)*mat3(viewMatrix);
  if(dot(kOku,nZdi)<0.) nZdi=-nZdi;
  vec3 podel=vec3(-nZdi.z,0.,nZdi.x);
  // Běží pole oken při pohledu na zeď doprava, nebo doleva? Podle toho se píší nápisy.
  float doprava=1.;
  if(dot(podel,dxMisto)*dxU+dot(podel,dyMisto)*dyU<0.) podel=-podel; else doprava=-1.;
  vec2 naZdi=vec2((uvOkna.x-.5)*metrPole,y*metrPatra);
  float podelZdi=dot(podel,misto), pixelY=length(vec2(dxMisto.y,dyMisto.y)), pixelX=length(vec2(dot(podel,dxMisto),dot(podel,dyMisto)));
  float pixel=max(pixelX,pixelY);
  // Kterému krámku pole patří, má-li staženou roletu, nebo je otevřený do ulice.
  float sirkaKramku=2.+step(.6,fract(losDomu*37.)), kramek=floor((klic.x+floor(losDomu*5.))/sirkaKramku);
  float losKramku=hash2(vec2(kramek,floor(losDomu*991.)));
  // Zboží ve výloze a nápis nad ní patří k sobě: jídlo, obchod, knihy.
  float provozKramku=provozovna==25. ? .15 : provozovna==26. ? .56 : provozovna==27. ? .88 : fract(losKramku*5.3);
  bool roleta=vyloha && fract(losKramku*7.7)<razObchodu.w*mix(.3,.86,noc);
  bool otevreno=vyloha && !roleta && fract(losKramku*3.1)<razObchodu.w*.9;
`;

// Zašlost omítky, holé cihly a stažené rolety. Běží před okny, sklo zůstane čisté.
export const razZdi = `
  if(kostra){
    vec3 vypln=diffuseColor.rgb;
    bool tvarnice=vypln.r<vypln.g*1.35;
    vec2 rozmer=tvarnice ? vec2(.4,.2) : vec2(.24,.125), k=vec2(podelZdi,misto.y)/rozmer;
    k.x+=.5*mod(floor(k.y),2.);
    vec2 kraj=(.5-abs(fract(k)-.5))*rozmer;
    float jemne=1.-smoothstep(.03,.09,pixel), spara=1.-smoothstep(.005,.008+pixel,min(kraj.x,kraj.y));
    zed=vypln*(tvarnice ? .92+.16*mix(.5,hash2(floor(k)+3.),jemne) : .78+.42*mix(.5,hash2(floor(k)+3.),jemne))*(.88+.24*noise2(vec2(podelZdi,misto.y)*.6));
    zed=mix(zed,vec3(.34,.325,.29),spara*(tvarnice ? .35 : .62)*jemne+(1.-jemne)*.1);
    // Betonový věnec a sloupky, beton přetekl přes cihly.
    float t=(klic.x+uvOkna.x)*.5, sloupek=abs(t-floor(t+.5))*2.*metrPole-.13, venec=(1.-y)*metrPatra-.27;
    float beton=1.-smoothstep(0.,.02+pixel,min(sloupek,venec)+.05*(noise2(vec2(podelZdi,misto.y)*3.)-.5));
    zed=mix(zed,vec3(.32,.31,.285)*(.82+.36*noise2(vec2(podelZdi,misto.y)*1.7)),beton);
  }
  if(razOken.w>.02 && !moderni && druh!=1.){
    float domu=razOken.w*(.45+1.1*fract(losDomu*17.9));
    float stekance=smoothstep(.46,.78,stopy.r)*(.35+.9*stopy.g);
    // Voda stéká od obou konců parapetu.
    float konec=(abs(naZdi.x)-pul*metrPole)/.11, dole=spodek*metrPatra-naZdi.y;
    float parapet=sOknem ? exp(-konec*konec)*step(0.,dole)*exp(-dole*1.1)*(.3+1.1*stopy.g) : 0.;
    float pata=(1.-smoothstep(.05,.42,cisloPatra+.3*(mapy.b-.5)))*(.6+.6*mapy.r);
    float skvrny=smoothstep(.42,.72,mapy.r)*(.8+.4*(mapy.g-.5));
    float mira=min(.82,domu*(.62*stekance+.7*parapet+.6*pata+.3*skvrny))*(1.-smoothstep(150.,420.,dal));
    vec3 nanos=mix(vec3(.115,.112,.098),vec3(.36,.27,.18),razObchodu.z);
    zed=mix(zed,min(zed,nanos+zed*.38),mira);
  }
  if(roleta && dx<.468 && y>.012 && y<vrsek+.02){
    // Vlnitý plech rolety s vodicími lištami, u země bývá otlučený.
    float l=fract(losKramku*23.3), vlna=mix(.5+.5*sin(misto.y*68.),.5,smoothstep(.02,.05,pixel));
    vec3 plech=l<.5 ? vec3(.4,.41,.4) : l<.64 ? vec3(.06,.15,.31) : l<.76 ? vec3(.05,.2,.14) : l<.9 ? vec3(.46,.4,.26) : vec3(.27,.07,.045);
    zed=plech*(.72+.36*vlna)*(.8+.4*noise2(vec2(podelZdi*1.9,misto.y*1.3)));
    zed=mix(zed,vec3(.17,.085,.045),.55*smoothstep(.55,.85,noise2(vec2(podelZdi*3.1,misto.y*2.3))+.35*(1.-smoothstep(0.,.2,y))-.1));
    if(dx>.452 || y>vrsek) zed*=.55;
  }
`;

// Krabice vystupující ze zdi. Paprsek vychází z bodu na zdi k oku a hledáme, kudy opustí
// kvádr nejblíž k oku. Vrací hloubku průsečíku, nebo -1. Totéž směrem ke slunci dá stín.
export const krabice = `
uniform vec4 razOken, razObchodu;
float krabice(vec2 p, vec2 s, vec2 stred, vec2 pul, float od, float do_){
  vec2 k=vec2(abs(s.x)<.001 ? .001 : s.x,abs(s.y)<.001 ? .001 : s.y);
  vec2 a=(stred-pul-p)/k, b=(stred+pul-p)/k, bliz=min(a,b), dal_=max(a,b);
  float zac=max(od,max(bliz.x,bliz.y)), kon=min(do_,min(dal_.x,dal_.y));
  return kon>zac ? kon : -1.;
}
`;

// Klimatizace, mříže a cedule nad výlohami i kolmo do ulice.
export const doplnkyZdi = `
  // Věci před zdí se počítají dřív než okna, aby jejich mezivýsledky nezdržovaly výpočet skla.
  // V rgb je jejich barva, v a zbylý podíl zdi za nimi.
  vec4 pred=vec4(0.,0.,0.,1.);
  float leskZaTim=1.;
  if(dal<150. && cisloPatra>0. && !zaber && struktura==0. &&
    (razOken.x+razOken.y+razOken.z>.02 || razObchodu.y>.02 || pasObchodu && razObchodu.x>.03)){
    float kolmo=dot(nZdi,kOku), predZdi=1.-smoothstep(95.,150.,dal);
    // Při pohledu podél zdi by se krabice protáhly přes několik polí, výklon proto omezíme.
    vec2 sklon=vec2(dot(podel,kOku),kOku.y)/max(.16,kolmo);
    vec2 kSlunci=vec2(dot(podel,slunce),slunce.y)/max(.12,dot(nZdi,slunce));
    float svitiSem=step(.04,dot(nZdi,slunce));
    float lDomu=fract(losDomu*41.7), lMrize=fract(losDomu*29.3);
    bool dilna=druh==4. || druh==5. || druh==14. || druh==21.;
    // Mříže: svislé pruty a tři příčky před oknem.
    bool mrize=sOknem && !vyloha && !dilna && druh!=1. && druh!=19. && !zabradliOken &&
      (parter ? lMrize<razOken.y : lMrize<razOken.z &&
      // Vysoko nad ulicí si mříž nechá jen část bytů: v Tunisu nebo Dillí skoro všechny, v Moskvě málokterý.
      hash2(vec2(floor(klic.x*.5)+floor(losDomu*613.),klic.y))<mix(1.,razOken.z*1.6,smoothstep(1.5,7.5,klic.y)));
    if(mrize && dal<90.){
      vec2 q=naZdi+sklon*.09;
      vec2 okraj=vec2(pul*metrPole,.5*(vrsek-spodek)*metrPatra)+.04, stred=vec2(0.,.5*(vrsek+spodek)*metrPatra);
      vec2 d=q-stred;
      if(abs(d.x)<okraj.x && abs(d.y)<okraj.y){
        float ozdoba=step(.5,fract(losDomu*61.));
        float prut=abs(fract(d.x/.125)-.5)*.125, pricka=min(abs(abs(d.y)-okraj.y+.02),abs(d.y+.1*ozdoba));
        float w=.0085, plocha=w*2./.125;
        float mriz=max(mix(1.-smoothstep(w,w+pixel*.8,prut),plocha,smoothstep(.02,.07,pixel)),1.-smoothstep(w,w+pixel*.8,pricka));
        mriz=max(mriz,1.-smoothstep(w,w+pixel*.8,okraj.x-abs(d.x)));
        float t=fract(losDomu*83.);
        vec3 natah=t<.42 ? vec3(.62,.61,.58) : t<.74 ? vec3(.035,.035,.036) : t<.88 ? vec3(.17,.075,.035) : vec3(.05,.13,.11);
        pred=mix(pred,vec4(natah,0.),mriz*.94*(1.-smoothstep(55.,90.,dal)));
        leskZaTim*=1.-mriz;
      }
    }
    // Venkovní jednotka klimatizace pod parapetem, nebo vedle okna.
    if(razOken.x>.01 && !dilna && druh!=1. && druh!=12. && druh!=16.){
      float misto_=spodek*metrPatra, vedle=(.5-pul)*metrPole;
      bool pod=misto_>.78;
      vec2 pj=vec2(.4,.28);
      vec2 cj=pod ? vec2(min(.25,pul*metrPole-.3),misto_-.16-pj.y) : vec2(pul*metrPole+min(vedle,.62),.62*metrPatra);
      if(pod || vedle>.55) for(int i=0;i<2;i++){
        float posun_=i==0 ? 0. : sign(sklon.x);
        vec2 pole_=klic+vec2(posun_,0.);
        bool jeTu=hash2(pole_+vec2(losDomu*53.,7.))<razOken.x*(druh==9. ? .2 : 1.)*(.35+1.3*lDomu) && pole_.x>=0. && (!parter || !pasObchodu && !vstup);
        if(!jeTu) continue;
        vec2 c=cj+vec2(posun_*metrPole,0.);
        float h=krabice(naZdi,clamp(sklon,-3.2,3.2),c,pj,0.,.3);
        if(h>0.){
          vec2 q=naZdi+clamp(sklon,-3.2,3.2)*h-c;
          vec3 plech=mix(vec3(.62,.615,.585),vec3(.43,.38,.3),razOken.w*.75*fract(losDomu*7.7+pole_.x*.37));
          if(h>.299){
            // Čelo: kruhová mřížka ventilátoru a žebra výměníku.
            float r=length(q-vec2(-.1,0.));
            float zebra=mix(.55+.45*step(.4,fract(q.x*38.)),.78,smoothstep(.006,.02,pixel));
            plech*=q.x>.16 ? zebra : 1.;
            if(r<.225) plech=mix(plech,vec3(.05),.72*mix(.45+.55*step(.45,fract(r*22.)),.72,smoothstep(.01,.035,pixel)));
            if(r<.04) plech=vec3(.4);
            if(abs(q.x)>pj.x-.014 || abs(q.y)>pj.y-.014) plech*=.74;
          } else plech*=abs(q.y)>pj.y-.004 ? (q.y>0. ? 1.12 : .42) : .66;
          pred=mix(pred,vec4(plech,0.),predZdi); leskZaTim*=1.-predZdi;
          break;
        } else if(svitiSem>.5 && krabice(naZdi,clamp(kSlunci,-3.,3.),c,pj,0.,.3)>0.) { pred*=mix(1.,.56,predZdi); leskZaTim*=.6; }
        // Mokrá stopa pod jednotkou.
        if(i==0 && naZdi.y<c.y-pj.y && abs(naZdi.x-c.x+.2)<.09) pred*=1.-.3*razOken.w*predZdi*noise2(vec2(naZdi.x*40.,misto.y*1.7));
      }
    }
    // Cedule přes celou šířku obchodu. Obchod zabírá dvě nebo tři pole.
    if(pasObchodu && razObchodu.x>.03){
      float l=losKramku, l2=fract(l*17.3), l3=fract(l*91.7);
      float dole_=max(.8*metrPatra,2.35), vyska_=min(metrPatra-.06-dole_,.35+.55*razObchodu.x);
      if(l<.35+.65*razObchodu.x && vyska_>.22){
        float x=(klic.x+uvOkna.x+floor(losDomu*5.)-(kramek+.5)*sirkaKramku)*metrPole, sirka_=sirkaKramku*metrPole*.5-.12;
        vec2 p=vec2(x,naZdi.y), c=vec2(0.,dole_+vyska_*.5), pj=vec2(sirka_,vyska_*.5);
        vec2 s=clamp(sklon,-2.6,2.6);
        float hl=.12+.16*l3, h=krabice(p,s,c,pj,0.,hl);
        if(h>0.){
          vec2 q=p+s*h-c;
          // Syté barvy ve světě, kde ulice křičí, tlumené tam, kde ne.
          vec3 syta=l2<.2 ? vec3(.55,.03,.03) : l2<.36 ? vec3(.72,.42,.02) : l2<.52 ? vec3(.03,.12,.42) : l2<.64 ? vec3(.02,.24,.12) :
            l2<.78 ? vec3(.78,.77,.73) : l2<.9 ? vec3(.03,.03,.035) : vec3(.5,.1,.32);
          vec3 tlumena=l2<.3 ? vec3(.05,.06,.065) : l2<.5 ? vec3(.1,.05,.035) : l2<.68 ? vec3(.045,.085,.07) : l2<.84 ? vec3(.6,.57,.5) : vec3(.07,.09,.15);
          vec3 deska=mix(tlumena,syta,smoothstep(.2,.62,razObchodu.x)*step(l3,.35+.75*razObchodu.x));
          float jas=dot(deska,vec3(.3,.6,.1));
          vec3 pismo=jas>.34 ? (l3<.5 ? vec3(.45,.03,.03) : vec3(.03,.05,.16)) : l3<.24 ? vec3(.85,.62,.06) : vec3(.86,.85,.82);
          if(h>hl-.001){
            int slovo=provozKramku<.37 ? int(fract(l*29.)*6.) : provozKramku<.738 ? 6+int(fract(l*29.)*8.) : 14+int(fract(l*29.)*2.);
            float vz=min(vyska_*.92,pj.x*1.86/delkyNapisu[slovo/4][slovo%4]);
            float n=textVodorovny(slovo,vec2(q.x*doprava,q.y)/vz,log2(max(.7,sqrt(pixelX*pixelY)*64./vz)));
            deska=mix(deska,pismo,n);
            if(abs(q.y)>pj.y-.025 || abs(q.x)>pj.x-.025) deska*=.6;
            totalEmissiveRadiance+=deska*noc*step(.45,l3)*.9*predZdi;
          } else deska*=abs(q.y)>pj.y-.004 ? (q.y>0. ? 1.1 : .35) : .6;
          pred=mix(pred,vec4(deska*(1.-.3*razOken.w*noise2(vec2(q.x*3.,misto.y*5.))),0.),predZdi);
          leskZaTim*=1.-predZdi;
        } else if(svitiSem>.5 && krabice(p,clamp(kSlunci,-3.,3.),c,pj,0.,hl)>0.) pred*=mix(1.,.55,predZdi);
      }
    }
    // Svislé cedule kolmo k průčelí. Stojí na hranách polí, vidět jsou hlavně podél ulice.
    if(kodBalkonu==0 && razObchodu.y>.02 && fract(losDomu*13.7)<razObchodu.y*1.5 && !dilna && druh!=12. && druh!=10. && druh!=16. && abs(sklon.x)>.25 && cisloPatra>.6 && cisloPatra<6.){
      float s=clamp(sklon.x,-5.5,5.5), svis=clamp(sklon.y,-3.,3.), X=poleX*metrPole, sm=sign(s);
      // Od nejbližší cedule k oku po vzdálenější.
      float hrana=sm>0. ? floor((X+s*1.05)/metrPole) : ceil((X+s*1.05)/metrPole);
      for(int i=0;i<3;i++){
        float h=(hrana*metrPole-X)/s, l=hash2(vec2(hrana,floor(losDomu*773.)));
        if(h<.12) break;
        float dl=.55+.42*fract(l*19.), Y=cisloPatra*metrPatra+svis*h, od=1.06*metrPatra+.5*fract(l*7.), vys=1.7+3.4*fract(l*31.);
        if(l<.34+.3*razObchodu.y && hrana>.5 && h<.12+dl && Y>od && Y<od+vys){
          float l2=fract(l*57.);
          vec3 deska=l2<.24 ? vec3(.58,.03,.03) : l2<.42 ? vec3(.8,.79,.75) : l2<.58 ? vec3(.03,.13,.45) : l2<.72 ? vec3(.76,.45,.02) : l2<.86 ? vec3(.02,.26,.13) : vec3(.03,.03,.035);
          vec3 pismo=dot(deska,vec3(.3,.6,.1))>.34 ? (l2<.42 ? vec3(.03,.05,.16) : vec3(.4,.02,.02)) : vec3(.88,.87,.83);
          vec2 q=vec2((h-.12)/dl,(Y-od)/vys);
          int slovo=int(fract(l*47.)*16.);
          float vz=min(dl*.94,vys*.94/delkyNapisu[4+slovo/4][slovo%4]);
          float pixelN=length(vec2(dot(nZdi,dFdx(kOku)),dot(nZdi,dFdy(kOku))))*dal*.5+pixelY;
          float n=textSvisly(slovo,vec2((q.x-.5)*dl*(sm*doprava>0. ? -1. : 1.),(q.y-.5)*vys)/vz,log2(max(.7,pixelN*64./vz)));
          deska=mix(deska,pismo,n);
          if(q.x<.05 || q.x>.95 || q.y<.02 || q.y>.98) deska*=.55;
          pred=mix(pred,vec4(deska*.92,0.),predZdi); leskZaTim*=1.-predZdi;
          totalEmissiveRadiance+=deska*noc*1.1*predZdi;
          break;
        }
        hrana-=sm;
      }
    }
  }
`;
