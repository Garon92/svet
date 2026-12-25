// Jaká střecha patří na obyčejný dům: plochá, nebo šikmá, štít nebo valba, sklon, přesah a směr hřebene.
// Tvar z toho spočítá krov.js. Značka v mapě má přednost, jinak rozhodují zvyky země.
import { generator, klicMista, omez } from './prostor.js?v=0e2abc97';
import { vlaha } from './klima.js?v=0e2abc97';
import { STRECHY_ZEMI } from './strechy-zeme.js?v=0e2abc97';
import { typ } from './ctvrt.js?v=0e2abc97';

const RAD = Math.PI / 180;
const stity = new Map(STRECHY_ZEMI.split(';').map(r => [r.slice(0, 3), r.slice(3).split(',').map(v => v / 100)]));
// Kde mapa mlčí, zbývá odhad: na jihu a v tropech je valeb víc.
const stityKraje = { sever: [.88, .01], stred: [.84, .04], zapad: [.7, .01], atlantik: [.8, .02], stredomori: [.58, .01], suche: [.6, 0], vychod: [.74, 0] };

const logit = p => Math.log(p / (1 - p));
// Podíl plochých střech v zemi jako šance šikmé proti ploché. Kde mapa mlčí, je to napůl.
const sanceZeme = stat => { const p = stity.get(stat)?.[2]; return p == null ? 0 : -logit(omez(p, .02, .98)); };

// Sklady, dílny a velké nízké prodejny: lehká střecha z plechu.
const jeHala = (arch, v, m2) => arch === typ.hala || m2 > 800 && v < 10 && (arch === typ.obchod || arch === typ.tovarna);

// Má dům šikmou střechu? p = jak často ji mívá takový typ domu. Váhy vyšly ze 107 tisíc domů ve 155
// místech, kde střechu zná mapa nebo ji změřil laser: nejvíc rozhoduje země, potom velikost a výška.
export function maSikmou(b, data, stat, { arch, p, v, m2, podnebi }) {
  if (!(p > 0)) return false;
  const typicky = logit(omez(p, .03, .97)), velky = omez(Math.log(m2) - 5, -1.5, 2), vysoky = omez((v - 9) / 9, 0, 1.6);
  // V poušti se staví naplocho i v zemi, kde jinde bývá sedlo: Lima, Kanárské ostrovy. A řadové domy
  // mají rovnou střechu na severovýchodě Spojených států, v San Francisku a v Québecu.
  const rada = b.mistoRady, [delka, sirka] = data.origin || [0, 0];
  const misto = 1.3 * omez((.35 - vlaha(podnebi)) / .15, 0, 1) + (!rada ? 0 : stat === 'USA' && (delka > -92 && sirka > 38.5 || delka < -121) || stat === 'CAN' && delka > -77 ? 2.6 : stat === 'CAN' ? .8 : 0);
  // Hala mívá mírný štít z plechu i tam, kde se domy staví s plochou střechou. Čím větší, tím častěji je plochá.
  const s = jeHala(arch, v, m2) ? .3 + .2 * sanceZeme(stat) - .4 * Math.max(0, Math.log(m2) - 5.3) :
    .2 + .12 * typicky + .91 * sanceZeme(stat) - .32 * velky - .52 * vysoky + .34 * typicky * vysoky - misto;
  // Sousedé mívají střechu stejnou, spojené domy ještě častěji. Část domů proto losuje společně.
  const los = generator(['plochá', b.id]), [a, c] = [los(), los()], [x, z] = rada || b.p[0];
  const u = a < (rada ? .75 : .5) ? generator(['plochá', klicMista(data, x, z, rada ? 4 : 90), rada ? 0 : +(m2 > 260)])() : c;
  // Dvojnásobek odhad zostří: šance devět z deseti se tak chová skoro jako jistota.
  return u < 1 / (1 + Math.exp(-2 * s));
}

// Sklon střech ve stupních, od a do (prostřední polovina domů). Nizozemsko, Francii, Švýcarsko, Česko
// a Norsko změřil laser, další země prvního oddílu mají aspoň sto střech s výškou zapsanou v mapě,
// ostatní jsou odhad podle zvyklostí, krytiny a podnebí. Na šířce domu sklon skoro nezávisí.
const sklony = new Map([
  [31, 43, 'NLD'], [22, 37, 'FRA'], [24, 35, 'CHE LIE'], [27, 37, 'CZE'], [27, 38, 'NOR FRO'],
  [35, 42, 'GBR IMN JEY GGY'], [30, 44, 'DEU'], [26, 38, 'SVN HRV'], [22, 38, 'SWE'], [20, 37, 'USA'],
  [13, 22, 'ITA SMR VAT'], [16, 28, 'ESP AND'], [26, 35, 'RUS'], [24, 38, 'POL'], [13, 26, 'FIN'],
  [30, 40, 'IRL'], [34, 45, 'BEL LUX'], [32, 44, 'DNK'], [28, 40, 'SVK EST LVA LTU'], [30, 42, 'HUN'], [24, 40, 'AUT'],
  [27, 38, 'SRB BIH MNE'], [22, 32, 'MKD ALB KOS BGR'], [24, 38, 'ROU MDA UKR BLR'], [18, 32, 'ISL GRL CAN'],
  [14, 25, 'PRT GRC CYP CYN MLT MCO TUR ISR PSX LBN SYR JOR IRQ MAR DZA TUN LBY EGY'],
  [17, 27, 'JPN'], [20, 30, 'KOR CHN TWN'], [22, 32, 'PRK VNM MYS'], [25, 38, 'THA LAO KHM'], [27, 37, 'IDN'], [22, 34, 'MMR LKA'],
  [17, 29, 'PHL SGP BRN TLS PNG'], [20, 31, 'IND NPL BTN'], [14, 26, 'BGD PAK AFG IRN ARM GEO AZE'], [16, 29, 'KAZ KGZ UZB TJK TKM MNG'],
  [20, 27, 'AUS'], [20, 30, 'NZL'], [16, 28, 'ZAF NAM BWA LSO SWZ ZWE'], [18, 33, 'NGA GHA'], [14, 27, 'KEN UGA TZA RWA BDI ETH MDG MUS REU'],
  [16, 26, 'BRA PRY URY'], [18, 30, 'ARG CHL'], [15, 26, 'COL VEN ECU PER BOL'], [11, 22, 'MEX GTM SLV HND NIC'], [14, 26, 'CRI PAN BLZ'],
  [20, 33, 'CUB DOM HTI JAM PRI TTO BHS BRB LCA VCT GRD ATG DMA KNA GUY SUR GUF'],
].flatMap(([od, do_, zeme]) => zeme.split(' ').map(z => [z, [od, do_]])));
const sklonyKraje = { sever: [22, 36], stred: [32, 43], atlantik: [30, 42], zapad: [20, 34], stredomori: [15, 25], suche: [12, 22], vysocina: [14, 25],
  vychod: [20, 30], monzun: [20, 32], tropy: [12, 24], kolonie: [16, 27] };

// Francie, Itálie a Švýcarsko mají uprostřed země hranici: na sever od ní se staví strmě, na jih skoro
// ploše. Ve Francii jsou nejstrmější střechy v Alsasku a v Bretani s Normandií.
export function sklonZeme(stat, region, sirka, delka = 2.3) {
  if (stat === 'FRA' && sirka < (delka < 4.3 ? 46 : 45)) return [15, 21];
  if (stat === 'FRA' && delka > 6.6 && sirka > 47.3) return [33, 48];
  if (stat === 'FRA' && delka < 0 && sirka > 47) return [28, 42];
  if (stat === 'ITA' && sirka > 46.1) return [24, 36];
  if (stat === 'CHE' && sirka < 46.4 && delka > 8.3) return [18, 24];
  return sklony.get(stat) || sklonyKraje[region] || [18, 30];
}

const tvary = { gabled: 'stit', saltbox: 'stit', gambrel: 'stit', hipped: 'valba', mansard: 'valba', 'half-hipped': 'polovalba', half_hipped: 'polovalba' };
// Štít patří ke stodole a k řadovému domu častěji než k vile.
const chutKValbe = { [typ.statek]: .45, [typ.radovy]: .6, [typ.dvorec]: .5, [typ.vila]: 1.6, [typ.mestsky]: 1.25, [typ.palac]: 1.6, [typ.letovisko]: 1.3 };

export function konecHrebene(stat, region, arch, rada, los) {
  const [stit, polo] = stity.get(stat) || stityKraje[region] || [.68, .01], valba = (1 - stit - polo) * (chutKValbe[arch] ?? 1) * (rada ? .6 : 1);
  return los < valba ? 'valba' : los < valba + polo ? 'polovalba' : 'stit';
}

// O kolik střecha přečnívá: v horách a v tropech nejvíc, v Británii a u městských domů skoro vůbec.
const presahy = new Map([[.78, 'AUT CHE LIE JPN KOR THA LAO KHM IDN MMR LKA BTN NPL PNG'], [.55, 'USA CAN AUS NZL SVN SWE NOR FIN EST LVA LTU RUS MYS VNM PHL BRA IND KEN UGA TZA RWA GHA NGA'],
  [.21, 'GBR IRL IMN JEY GGY'], [.3, 'NLD BEL LUX DNK FRA ESP PRT ITA GRC MLT CYP MAR TUN DZA']].flatMap(([o, zeme]) => zeme.split(' ').map(z => [z, o])));

function presah(stat, arch, los) {
  const zeme = presahy.get(stat) ?? .4;
  const zaklad = [typ.veranda, typ.bungalov].includes(arch) ? Math.max(.86, zeme) : arch === typ.posuvne ? Math.max(.6, zeme) :
    [typ.statek, typ.vila, typ.drevo, typ.okenice].includes(arch) ? Math.max(.42, zeme) : [typ.mestsky, typ.palac, typ.cihla, typ.bytovy, typ.pavlac].includes(arch) ? Math.min(.34, zeme) : zeme;
  return zaklad * (.86 + .34 * los);
}

// Kolik procent městských domů o třech a více patrech má mansardu. V mapě skoro není, proto odhad.
const mansardy = new Map('FRA52 LUX25 BEL18 DNK15 DEU14 CHE14 SWE14 NOR10 ROU10 CAN10 ARG8 NLD7 AUT6 POL6 CZE5 HUN5'.split(' ').map(z => [z.slice(0, 3), z.slice(3) / 100]));
const podilMansard = (stat, sirka) => stat === 'FRA' && sirka < 45.3 ? .08 : mansardy.get(stat) || 0;

// Volby pro krov.js a sklon jako tangenta, nebo nic, když má dům střechu jiného druhu.
export function volbaKrovu(b, data, profil, arch, v = 0, m2 = 0) {
  const { p, tvar } = b;
  if (tvar && !tvary[tvar] || b.diry?.length || p.length < 4 || p.length > 64) return;
  const stat = profil.stat || profil.odhadJizdy, rada = b.mistoRady;
  // Spojené domy mají střechu stejnou, o tvaru proto rozhoduje místo celé řady.
  const los = generator(['krov', rada ? klicMista(data, ...rada, 4) : b.id]), [a, c, e] = [los(), los(), los()];
  const [delka, sirka] = data.origin || [15, 45], [od, do_] = jeHala(arch, v, m2) ? [10, 27] : sklonZeme(stat, profil.region, sirka, delka);
  const lomena = tvar === 'mansard' || tvar === 'gambrel' ||
    !tvar && v > 9 && (arch === typ.mestsky || arch === typ.palac) && generator(['mansarda', b.id])() < podilMansard(stat, sirka);
  const o = presah(stat, arch, e), volby = { konec: tvary[tvar] || lomena && 'valba' || konecHrebene(stat, profil.region, arch, rada, a), presah: o, presahStitu: Math.min(.5, o * .55) };
  if (b.spolecne) volby.spolecne = b.spolecne;
  // Komíny mívá celá řada stejné.
  if (rada) volby.rada = Math.round(los() * 1000) / 1000;
  if (lomena) volby.lomena = true;
  if (Number.isFinite(b.smerStrechy)) volby.smer = b.smerStrechy * RAD;
  else if (b.orientaceStrechy === 'across' || b.orientaceStrechy === 'along') volby.napric = b.orientaceStrechy === 'across';
  else if (b.silueta?.strecha) {
    // Snímek z ulice ukázal, na které zdi je štít. Hřeben k ní míří kolmo.
    const [x, z] = p[(b.silueta.hrana + 1) % p.length], [u, v] = p[(b.silueta.hrana + 2) % p.length];
    volby.smer = Math.atan2(v - z, u - x);
  }
  return { volby, sklon: lomena ? .9 : Math.tan(omez(od + (do_ - od) * c, 8, 58) * RAD) };
}
