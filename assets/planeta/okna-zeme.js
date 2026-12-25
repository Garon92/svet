// Jak je rozdělené okno a z čeho má rám. V Londýně se křídlo vysouvá nahoru, v Tokiu a v Limě
// jezdí do strany, v Keni drží sklo mřížka z ocelových profilů, v Karibiku se naklápějí skleněné
// lamely a v Sahelu zavírá okno plechová okenice. Mapa o oknech mlčí, podíly podle zemí jsou odhad.
import { typ, DRUHU_OKEN as DRUHU } from './ctvrt.js?v=ee586d93';
import { generator } from './prostor.js?v=ee586d93';
import { stara } from './sloh.js?v=ee586d93';

// Pořadí podílů v tabulce: podle domu (dvě křídla s nadsvětlíkem), posuvné, výsuvné, křídla
// s příčkami, skleněné lamely, ocelová mřížka, jednodílné, dvoukřídlé, plné okenice.
// Za svislicí rám: bílý, hliníkový, tmavý, hnědý. Obojí v procentech.
export const PODLE_DOMU = 0, POSUVNE = 1, VYSUVNE = 2, PRICKY = 3, LAMELY = 4, MRIZKA = 5, JEDNO = 6, DVE = 7, OKENICE = 8;
const tabulka = `
GBR IRL IMN JEY GGY|4 0 45 4 0 0 34 13 0|84 2 8 6
USA CAN|2 22 60 2 0 0 12 2 0|74 4 18 4
AUS NZL|2 46 22 2 3 0 21 4 0|62 10 24 4
ZAF NAM BWA LSO SWZ ZWE ZMB MWI|2 22 4 3 2 50 11 6 0|48 16 28 8
KEN UGA TZA RWA BDI ETH ERI|2 12 0 4 3 55 6 4 14|40 10 34 16
FRA BEL LUX MCO|6 4 0 32 0 0 16 42 0|78 3 9 10
DEU AUT CHE LIE|14 0 0 8 0 0 30 48 0|82 2 8 8
CZE SVK POL HUN SVN ROU|40 0 0 4 0 0 22 34 0|78 0 8 14
HRV SRB BIH MNE MKD KOS ALB BGR|20 2 0 4 0 0 28 46 0|76 4 8 12
ITA SMR VAT MLT|4 8 0 10 0 0 10 68 0|56 8 10 26
ESP AND|3 42 0 10 0 0 8 37 0|48 18 14 20
PRT|4 32 0 30 0 0 8 26 0|62 14 10 14
GRC CYP CYN|3 40 0 8 0 0 10 39 0|56 14 10 20
TUR|8 6 0 3 0 0 43 40 0|84 2 6 8
NLD|16 1 6 6 0 0 52 19 0|78 1 17 4
DNK SWE NOR ISL FRO|22 1 0 14 0 0 33 30 0|76 2 8 14
FIN EST LVA LTU ALD|18 0 0 6 0 0 48 28 0|78 1 7 14
RUS UKR BLR MDA KAZ KGZ|34 2 0 4 0 0 38 22 0|82 2 3 13
GEO ARM AZE UZB TJK TKM MNG|28 8 0 4 0 4 32 24 0|72 8 6 14
JPN|0 88 0 0 1 0 9 2 0|10 46 38 6
KOR|0 86 0 0 0 0 11 3 0|66 14 16 4
TWN|0 80 0 0 3 2 11 4 0|20 52 22 6
HKG MAC|0 26 0 0 0 42 28 4 0|22 50 24 4
CHN|2 55 0 0 0 2 35 6 0|48 28 16 8
PRK|30 48 0 2 0 0 12 8 0|62 8 4 26
VNM|8 22 0 4 2 18 8 30 8|36 16 12 36
THA|4 42 0 2 22 2 8 14 6|28 34 18 20
KHM LAO MMR|6 26 0 2 8 4 8 22 24|34 16 10 40
IDN TLS|10 8 0 2 24 4 36 12 4|36 14 12 38
MYS BRN SGP|2 32 0 0 28 4 26 6 2|44 30 16 10
PHL|0 42 0 0 38 10 4 2 4|42 26 18 14
IND|12 22 0 3 4 26 3 22 8|30 16 14 40
PAK AFG|6 14 0 3 1 42 4 20 10|28 18 20 34
BGD|0 42 0 0 2 30 2 10 14|22 40 16 22
NPL BTN|14 22 0 26 0 4 4 16 14|26 12 12 50
LKA MDV|34 16 0 3 6 10 5 18 8|40 12 8 40
IRN IRQ|4 44 0 2 0 18 22 8 2|52 18 18 12
SYR JOR LBN PSX PSE ISR|2 66 0 3 0 4 8 13 4|44 34 12 10
EGY LBY|2 44 0 2 1 6 3 10 32|26 32 10 32
MAR DZA TUN SAH|3 26 0 10 1 8 6 30 16|46 16 10 28
SAU ARE QAT BHR KWT OMN YEM|1 62 0 2 0 2 25 4 4|24 34 36 6
MLI NER BFA TCD CAF SDS SDN MRT SOM DJI|0 13 0 2 10 8 2 5 60|22 18 14 46
SEN GMB GIN GNB CIV TGO BEN LBR SLE|2 24 0 2 26 8 4 6 28|38 26 10 26
GHA NGA CMR GAB GNQ COG|1 38 0 1 34 8 4 3 11|38 32 18 12
COD AGO MOZ|3 24 0 4 14 20 4 11 20|36 18 14 32
MDG COM|5 10 0 8 4 8 3 14 48|26 8 8 58
MEX|1 52 0 2 2 24 8 8 3|42 28 24 6
GTM HND SLV NIC CRI PAN BLZ|1 36 0 1 38 8 7 4 5|44 28 18 10
CUB DOM HTI JAM PRI BHS TTO BRB|1 26 0 2 44 4 7 5 11|60 16 12 12
COL ECU VEN|1 54 0 3 10 16 9 5 2|40 28 22 10
PER BOL|2 52 0 3 1 22 9 9 2|34 28 24 14
BRA PRY GUY SUR|3 48 0 4 4 12 9 10 10|46 22 16 16
ARG URY CHL|3 42 0 9 0 3 13 28 2|54 18 16 12
FJI PNG SLB VUT WSM TON NCL PLW FSM KIR|0 22 0 0 58 2 8 2 8|52 24 10 14`;

const zeme = new Map();
for (const radek of tabulka.trim().split('\n')) {
  const [staty, deleni, ramy] = radek.split('|'), udaje = [deleni, ramy].map(v => v.split(' ').map(Number));
  for (const s of staty.split(' ')) zeme.set(s, udaje);
}
export const zemeOken = [...zeme.keys()];
// Země mimo tabulku se podobá sousedům se stejným stavebním stylem.
const vzory = { stred: 'CZE', sever: 'SWE', stredomori: 'ITA', suche: 'JOR', monzun: 'IDN', tropy: 'GHA', vychod: 'CHN',
  kolonie: 'COL', atlantik: 'DOM', vysocina: 'KEN', zapad: 'DEU' };

const sTabulkou = new Set([typ.omitka, typ.mestsky, typ.cihla, typ.drevo, typ.bytovy, typ.veranda, typ.posuvne, typ.radovy, typ.vila,
  typ.okenice, typ.letovisko, typ.statek, typ.zdeny, typ.pavlac, typ.bungalov, typ.novy, typ.prosty, typ.hlineny, typ.palac]);
//                 dům  pos  výs  příč lam  mříž jedn dvě  oken
const proStare = [1.5, .08, 1.6, 1.8, .2, .8, .3, 1.2, 1.2], proNove = [.04, 1.3, .7, .15, .6, .3, 1.7, 1, .3];

function vyber(vahy, los) {
  let zbyva = los * vahy.reduce((a, b) => a + b, 0);
  for (let i = 0; i < vahy.length; i++) if ((zbyva -= vahy[i]) < 0) return i;
  return vahy.findLastIndex(v => v > 0);
}

// Kód okna: dělení + DRUHU × rám. Nula nechá okno podle druhu domu.
export function kodOken(d, b, profil) {
  const a = d.arch, stat = profil.stat || profil.odhadJizdy;
  if (d.zed || d.moderni || d.obchodniDum || d.kamen || !sTabulkou.has(a)) return 0;
  const los = generator(['okno', b.id]), prvni = los(), druhy = los();
  if (d.hrazdeni) return PRICKY + DRUHU * (druhy < .75 ? 1 : 4);
  const [deleni, ramy] = zeme.get(stat) || zeme.get(vzory[profil.region]) || zeme.get('DEU');
  const historicky = stara(b) || a === typ.palac || a === typ.mestsky, vaha = historicky ? proStare : a === typ.novy || b.rok >= 1992 ? proNove : null;
  let vahy = deleni.map((v, i) => v * (vaha ? vaha[i] : 1));
  // Na jihu a západě USA převažují posuvná okna, na severovýchodě výsuvná.
  if (stat === 'USA' && profil.bod && (profil.bod[0] < -103 || profil.bod[1] < 31) && !historicky) vahy = [2, 58, 24, 2, 0, 0, 12, 2, 0];
  if (a === typ.hlineny) vahy = stat === 'USA' ? [0, 14, 34, 22, 0, 0, 12, 18, 0] : vahy.map((v, i) => i === OKENICE ? v + 40 : i === POSUVNE || i === LAMELY ? v * .2 : v);
  const druh = vyber(vahy, prvni);
  // Okenice a ocelová mřížka bílý plastový rám nemívají, posuvné okno je málokdy ze dřeva.
  const rameno = ramy.map((v, i) => druh === POSUVNE && i === 3 ? v * .15 : (druh === MRIZKA || druh === OKENICE) && i === 0 ? v * .5 : v);
  return druh + DRUHU * (1 + vyber(rameno, druhy));
}
