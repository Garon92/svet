import { staraTovarna, stara, nova, zdena } from './sloh.js?v=e7a19b01';
import { podSklem } from './sklenik.js?v=e7a19b01';
export { zdena };
// Stěny, které mají v UV skutečné metry nad zemí a v každém vrcholu výšku a číslo stavby.
export const vMetrech=k=>k===zed.svetlik || k===zed.kabina || k===zed.terminal || k===zed.hangar;
// Neobytné konstrukce mají vlastní průčelí. Kód putuje se záporným
// znaménkem v UV, takže ani vzdálený model nedostane obytný shader.
// Stěna se volí nejprve pro celou stavbu, pak případně pro jednotlivé boky.
export const zed=Object.freeze({
  omitka:29, kamen:30, beton:31, cihla:32, drevo:33, plech:34, zvonice:35,
  lod:36, vez:37, pavilon:38, podstavec:39, sloup:40,
  vetrani:42, parkovani:43, sal:44, oblouk:45, silo:46, hradba:47, galerie:49, sport:50,
  // Kontejnery naskládané ve dvou až šesti vrstvách, o pět výš jsou jejich čela s dveřmi.
  kontejnery:52,
  // Skleník z fólie a z tabulí skla, staví ho sklenik.js. Hala má výšku na stěně v metrech.
  folie:62, tabule:63, svetlik:64,
  // Letiště: prosklená odbavovací hala a posuvná vrata přes celé průčelí hangáru.
  kabina:66, terminal:67, hangar:68,
});

const chramy=new Set(['church','chapel','basilica','cathedral','temple','mosque','synagogue',
  'religious','shrine','pagoda','stupa','place_of_worship','minaret','bell_tower','belfry','steeple']);
const veze=new Set(['tower','watchtower','observation_tower','water_tower','clock_tower','lighthouse','campanile']);
const pomniky=new Set(['statue','obelisk','column','pillar','pier','monument','memorial','mausoleum','tomb','arch',
  'pedestal','base','plinth','sculpture','fountain','triumphal_arch']);
const bezOken=new Set(['roof','carport','canopy','shelter','ruins','bridge','bridge_support','wall',
  'gate','gatehouse','fort','bunker','retaining_wall','grandstand','stadium','sports_centre','sports_hall','stand',
  'platform','steps','fence','foundation','storage','chimney','mast','pylon','ramp','staircase','dam','bastion']);
const sportovni=new Set(['sports_hall','sports_centre','fieldhouse','arena','ice_rink','gymnasium']);
const technicke=new Set(['tank','storage_tank','silo','digester','gasometer','cooling_tower','watertower','water_tower']);
const hala=new Set(['warehouse','hangar','manufacture','industrial','factory','farm_auxiliary','stable','depot']);
const kulturni=new Set(['theatre','theater','cinema','museum','exhibition_hall','auditorium','opera','concert_hall']);
const muzea=new Set(['museum','exhibition_hall']);
export const jeSal=b=>kulturni.has(b.typ);
// Stěna bez řad oken: starší výstavní síň nebo novější galerie.
export const jeSin=k=>k===zed.sal || k===zed.galerie;
const bezna=new Set(['house','houses','apartments','residential','dormitory','detached','commercial','office','hotel',
  'retail','school','hospital','university','terrace','mixed_use','bungalow','semidetached_house']);
const asie=new Set(['CHN','TWN','KOR','PRK','JPN','VNM','MNG']);
// Tady jsou chrámy z plného kamene. Okna s barevnými skly patří jen ke kostelům.
const plneChramy=new Set(['IND','NPL','LKA','BGD','BTN','THA','LAO','KHM','MMR','IDN','MYS','SGP']);
const neKostel=new Set(['temple','shrine','pagoda','stupa']);
// Stavba, kterou mapa vede jako rozestavěnou, bývá dávno hotová. O účelu to nic neříká.
const prazdne=new Set(['yes','building','building_part','part','other','unclassified','unknown','construction']);

// Velké muzeum, radnice, soud nebo divadlo ve staré zástavbě Evropy a Ameriky bývá palác
// s okny a římsami, ne slepá výstavní síň ani kancelář ze skla. Moderní ikony stojí většinou
// mimo ni (opera v Oslu, Guggenheim v Bilbau), jinak je prozradí jméno, sloh, materiál nebo barva.
// Palác v parku nebo na velkém náměstí se pozná podle jména (Petit Palais, Palacio de Bellas Artes).
const reprezentacni=new Set(['museum','theatre','opera','townhall','city_hall','courthouse','government','palace','parliament']);
const palace=new Set(['FRA','BEL','NLD','LUX','DEU','AUT','CHE','GBR','IRL','DNK','SWE','NOR','FIN','EST','LVA','LTU','POL','CZE','SVK',
  'HUN','SVN','HRV','SRB','ROU','BGR','UKR','RUS','BLR','ITA','ESP','PRT','GRC','ARG','URY','CHL','BRA','MEX','CUB','PER','COL']);
export const jeReprezentacni=t=>reprezentacni.has(t);
// Kamenný díl radnice nebo knihovny má okna, u chrámu nebo pomníku je to podezdívka.
const sOkny=new Set([...reprezentacni,'library','college','train_station','bank','arts_centre']);
const staryKamen=new Set(['stone','sandstone','limestone','marble']), novodobe=new Set(['glass','metal','steel','concrete']);
export function honosna(b,profil,m2,v,c) {
  const t=b.verejna || trida(b);
  return reprezentacni.has(t) && (palace.has(profil.stat) || profil.stat==='USA' && t!=='museum' && t!=='theatre') &&
    m2>=(kulturni.has(t) ? 600 : 1400) && v>=(b.palac ? 7 : 9.5) && v<=58 && b.sloh!=='moderni' && !b.novostavba && !(b.rok>=1946) &&
    (c?.stred || b.palac || stara(b) || staryKamen.has(b.material)) && !['glass','metal','steel','concrete'].includes(b.material) &&
    zdena(b.omitka ?? b.barva)!==false;
}

// Novou operu nebo muzeum prozradí modrá či zelená barva skla i bez uvedeného staviva.
export const jeSklo=b=>b.material==='glass' || !b.material && nova(b) && kulturni.has(trida(b)) && zdena(b.omitka ?? b.barva)===false;

// Dům bez zvláštního účelu: byty, kanceláře, obchod, nebo účel vůbec neznáme.
export const obycejna=b=>{ const t=trida(b); return (!t || bezna.has(t)) && b.subtype!=='religious' && b.rodicSubtype!=='religious'; };

// Část střechy uvnitř kostela může mít vlastní třídu. Typ nadřazené budovy
// pomůže i když konkrétní sloup či stěna nemá ve zdrojové vrstvě třídu.
export function trida(b) {
  return b.typ && !prazdne.has(b.typ) ? b.typ : b.rodicTyp;
}

// OMT nemá roof:shape. Tvar odhadneme jen při společné shodě místa,
// půdorysu a účelu, bez změny mapového obrysu či celkové výšky.
export function odhadPrvku(b,profil,celek,m2,v) {
  if(b.ban && b.tvar==='pyramidal' && profil.region==='stred') {
    return {...b,tvar:'onion'};
  }
  if (b.tvar) return b;
  if (b.dilOMT && celek?.vrcholVeze===v && profil.region==='stred' && !b.levels && b.spodek>0) {
    return {...b,tvar:'onion',vyskaStrechy:(v-b.spodek)*.79,barvaStrechy:b.barvaStrechy ?? 0x4e6965};
  }
  if (!asie.has(profil.stat)) return b;
  if (b.typ==='attraction' && b.p.length>=8 && v>14 && m2>58 && m2<2200 && !b.spodek) {
    let obvod=0;
    for(let i=0,j=b.p.length-1;i<b.p.length;j=i++) obvod+=Math.hypot(b.p[i][0]-b.p[j][0],b.p[i][1]-b.p[j][1]);
    if (4*Math.PI*m2>.89*obvod*obvod) return {...b,tvar:'pyramidal',subtype:'entertainment'};
  }
  if (!b.dilOMT) return b;
  const nater=b.omitka ?? b.kodStaviva, r=nater>>16, g=nater>>8&255, mod=nater&255;
  const neutralni=Math.max(r,g,mod)-Math.min(r,g,mod)<40;
  if(celek?.terasy && neutralni && nater!=null && !b.spodek && b.h<=11 && !b.typ && !b.pruceli) {
    let l=0;
    for(let i=0,j=b.p.length-1;i<b.p.length;j=i++) l=Math.max(l,Math.hypot(b.p[i][0]-b.p[j][0],b.p[i][1]-b.p[j][1]));
    const schody=l*l>m2*2.35 && l>2.86*v && b.p.length===4 && v>2.7;
    if (schody) return {...b,schody:true,tvar:'skillion',orientaceStrechy:'across',vyskaStrechy:v-.31,material:'stone'};
    return {...b,material:'stone'};
  }
  if (!celek?.pavilon) return b;
  const tasky=r>161 && r>g*1.25 && g>mod*1.27;
  if (b.spodek && tasky) {
    const konstrukce=v-b.spodek>6;
    return {...b,tvar:'gabled',vyskaStrechy:(v-b.spodek)*(konstrukce ? .36 : 1),
      material:'wood',omitka:0xa23224,barvaStrechy:b.barvaStrechy ?? nater};
  }
  if (b.spodek && v-b.spodek<=Math.min(24,Math.max(11,Math.sqrt(m2)*.57)) && b.p.length<=6) {
    return {...b,tvar:v-b.spodek>4.1 ? 'hipped' : 'skillion',vyskaStrechy:v-b.spodek,
      barvaStrechy:b.barvaStrechy ?? (['KOR','PRK','JPN','MNG'].includes(profil.stat) ? 0x5c6164 : 0xd89039)};
  }
  if (tasky) return {...b,material:'wood',omitka:0xa23224};
  if (r>138 && r>g*1.73) return {...b,material:'wood'};
  return b;
}

export function rozlis(b,profil,celek,m2,v,spodek,vzor) {
  if (b.zidka) return {povrch:b.zidka,clanek:false,pagoda:false};
  if (b.greenhouse) return {povrch:podSklem(profil.stat || profil.odhadJizdy) ? zed.tabule : zed.folie,clanek:false,pagoda:false};
  if (b.typ==='kontejnery') return {povrch:zed.kontejnery+Math.max(0,Math.min(4,Math.round((v-spodek)/2.59)-2)),clanek:false,pagoda:false};
  if (b.letiste && b.typ==='terminal') return {povrch:zed.terminal,clanek:false,pagoda:false};
  if (b.letiste && b.typ==='control_tower') return {povrch:b.kabina ? zed.kabina : zed.beton,clanek:false,pagoda:false};
  const typ=trida(b), pruh=vzor.pruh;
  const druh=b.subtype || b.rodicSubtype;
  const h=v-spodek;
  const patra=b.levels>1;
  const bydleni=bezna.has(typ) || (druh==='residential' && !typ);
  const asijsky=asie.has(profil.stat);
  const kostel=chramy.has(typ) || chramy.has(b.rodicTyp) || druh==='religious' ||
    b.rodicSubtype==='religious' || (!bydleni && celek?.fialy && celek?.spice && !celek.vezak);
  const hranol=veze.has(typ) || (celek?.vrcholVeze && !bydleni && !patra && !pruh);
  const tvrz=!b.hrad && (typ==='castle' || typ==='fortress' || typ==='city_gate');
  const pomnik=pomniky.has(typ) || pomniky.has(b.rodicTyp);
  const kamen=b.material==='stone' || b.material==='sandstone' || b.material==='marble';
  const drevo=b.material==='wood' || b.material==='timber';
  // Skleněný díl je prosklené schodiště, výtah nebo spojovací krček. Pilíř ani věž z něj není.
  const sklo=b.material==='glass', cihly=b.material==='brick';
  const sedlo=b.tvar==='gabled' || b.tvar==='hipped' || b.tvar==='pyramidal';
  const obla=b.tvar==='dome' || b.tvar==='onion';
  const hv=h-(b.vyskaStrechy || 0);
  // Obsah dělený průměrem udává příčnou šířku i u pootočené dlouhé zdi.
  let delka=0, obvod=0;
  for(let i=0, j=b.p.length-1;i<b.p.length;j=i++) {
    const l=Math.hypot(b.p[i][0]-b.p[j][0],b.p[i][1]-b.p[j][1]);
    delka=Math.max(delka,l);
    obvod+=l;
  }
  const sirka=Math.min(m2/Math.max(.01,delka),4*m2/Math.max(.01,obvod));
  const vysoka=v>12 && v>Math.sqrt(m2)*1.58;
  // Pruh kolem jádra mrakodrapu je úzký jen na papíře (odskoky.js).
  const pilir=!pruh && !(sklo && m2>=3 && h>6) && (m2<5 || sirka<1.38 || !bydleni && !patra && !sklo &&
    (m2<11 && h>5 || m2<27 && h>Math.sqrt(m2)*3.2 && !kostel && !obla && !sedlo));
  const trn=!!(spodek && (m2<5 || h<2.45 || hv<1.1 || !bydleni && !patra && !sklo && h<=3.35 && v>9));
  const clanek=!b.tambur && (pilir || pomnik || trn || (celek?.sloup && kamen && m2<230 && !((sOkny.has(typ) || bydleni) && m2>40 && h>5)) ||
    ((celek?.kamen || kamen) && (m2<12 || h<2.4)));
  const uzky=!pruh && !patra && !bydleni && !sklo && m2<15 && !b.pruceli?.presne;
  // Štíhlá kulatá nebo osmiboká stavba bez účelu je věž, dům takový nebývá.
  // Nad sto metrů už jde o mrakodrap, třeba dvojčata hotelu Waldorf Astoria.
  const oblaVez=b.p.length>=8 && 4*Math.PI*m2>.86*obvod*obvod && m2<320 && v>2.1*Math.sqrt(m2) && v<105;
  const vysokaVez=!pruh && !patra && !bydleni && !sklo && vysoka && (m2<33 || oblaVez ||
    (m2<95 && (profil.region==='stred' && v>32 || b.rodic || kamen)) || obla || (sedlo && v>25));
  const pagoda=asijsky && !patra && m2>58 && m2<2200 && v>11 && !b.diry?.length &&
    b.p.length>=6 && b.p.length<=72 && b.tvar==='pyramidal' && Math.sqrt(m2)>.6*delka &&
    (kostel || druh==='entertainment' || typ==='pagoda' || typ==='attraction');
  const drevenaSin=asijsky && !bydleni && !patra && !kamen &&
    (pagoda || kostel && typ!=='church' && typ!=='cathedral' && typ!=='mosque' ||
    drevo && (celek?.pavilon || sedlo && b.barvaStrechy!=null || b.materialStrechy==='roof_tiles'));

  let povrch;
  if (b.kamen) povrch=zed.kamen;
  else if (clanek) {
    if (drevo) povrch=zed.drevo;
    else if (sirka<4.2 && hv>3.1 && hv>sirka*1.35 && m2<24) povrch=zed.sloup;
    else povrch=zed.podstavec;
  }
  // Galerie a věže Angkoru nebo Borobuduru má mapa jen jako kamenné díly bez účelu.
  else if (kamen && !typ && !bydleni && !patra && !b.hrad && v<70 && plneChramy.has(profil.stat)) povrch=zed.kamen;
  else if (sportovni.has(typ) && !spodek && m2>90 && h>3.1) povrch=zed.sport;
  else if (bezOken.has(typ)) povrch=kamen ? zed.kamen : drevo ? zed.drevo : cihly ? zed.cihla : zed.beton;
  else if (technicke.has(typ)) povrch=zed.silo;
  // Přes třicet metrů už jsou garáže jen dole v obyčejném domě.
  else if ((typ==='parking' || typ==='parking_garage' || typ==='multi_storey') && v<=32) povrch=zed.parkovani;
  else if (drevenaSin) povrch=zed.pavilon;
  // Zeď pod kupolí má oblouková okna, u kapitolu a muzea řadu sloupů.
  else if (b.tambur) povrch=hv<4 ? zed.kamen : kostel ? zed.oblouk : zed.sal;
  else if (kostel) {
    if (kamen && (h<4.5 || hv<2.8) || (asijsky && celek?.pavilon)) povrch=zed.podstavec;
    else if (plneChramy.has(profil.stat) && (neKostel.has(typ) || neKostel.has(b.rodicTyp))) povrch=zed.kamen;
    else if (vysoka && (m2<210 || b.tvar==='pyramidal') || typ==='bell_tower' || typ==='minaret') {
      povrch=typ==='mosque' || typ==='minaret' || spodek && hv<6 ? zed.vez : zed.zvonice;
    } else if (obla && (hv<5 || spodek) || hv<3.8 || m2<32) povrch=zed.kamen;
    else if (typ==='mosque' || typ==='synagogue' || typ==='temple' || typ==='shrine') povrch=zed.oblouk;
    else povrch=zed.lod;
  } else if (asijsky && celek?.pavilon || (kamen && b.rodic && !b.hrad && !b.vezHradu && !bydleni && !patra && m2>14 && (!sOkny.has(typ) || h<3.2) &&
    (b.kodStaviva==null || asijsky || h<7 || m2<60))) {
    povrch=zed.podstavec;
  } else if (hranol || vysokaVez || tvrz) povrch=hranol || vysoka ? zed.vez : zed.hradba;
  else if (uzky || (spodek && !bydleni && !sklo && (hv<3 || !pruh && m2<38))) povrch=kamen ? zed.kamen : cihly ? zed.cihla : zed.omitka;
  else if (typ==='transformer_tower' || typ==='substation' || typ==='utility' || typ==='technical') povrch=zed.vetrani;
  else if (hala.has(typ) && !patra && !staraTovarna(b,m2,v)) povrch=zed.svetlik;
  // Muzeum v hradu má hradní okna, ne slepou stěnu výstavního sálu.
  else if (honosna(vzor.b,profil,vzor.m2,vzor.v,vzor.c)) povrch=undefined;
  // Staré divadlo nebo malé muzeum v běžném domě má okna jako domy kolem. Holé stěny
  // a prosklené přízemí mají až stavby z druhé poloviny 20. století.
  else if (!b.hrad && kulturni.has(typ) && spodek && stara(vzor.b) && m2>=90 && hv>=4) povrch=undefined;
  else if (!b.hrad && kulturni.has(typ) && !spodek && (stara(vzor.b) || !nova(vzor.b) && !b.rodic && vzor.m2<(muzea.has(typ) ? 1200 : 420))) povrch=undefined;
  // Kino nebo divadlo ve vysokém domě zabírá jen pár pater, zbytek má okna.
  else if (!b.hrad && kulturni.has(typ) && !muzea.has(typ) && (typ==='cinema' ? b.levels>3 || v>21 : b.levels>7 || v>38)) povrch=undefined;
  // Mnoho nízkých pater nad sebou má obyčejný dům, galerie nebo divadlo je jen v jeho části.
  else if (!b.hrad && kulturni.has(typ) && b.levels>=5 && v/b.levels<3.4) povrch=undefined;
  // Centre Pompidou má v mapě sklo. Dostane prosklenou stěnu jako jiná skleněná budova.
  else if (!b.hrad && kulturni.has(typ) && jeSklo(b) && nova(vzor.b)) povrch=undefined;
  else if (!b.hrad && kulturni.has(typ) && nova(vzor.b) && m2>=125 && !(spodek && hv<5)) povrch=zed.galerie;
  // Muzeum, o kterém nevíme nic, je nejspíš obyčejná veřejná budova. Ve Spojených státech
  // bývají muzea bez oken, jinde novostavbu prozradí stavivo, barva nebo výška.
  else if (!b.hrad && muzea.has(typ) && !spodek && !b.rodic && profil.stat!=='USA' && v<=40 && !novodobe.has(b.material) &&
    zdena(b.omitka ?? b.barva)!==false && vzor.b===b) povrch=undefined;
  else if (!b.hrad && kulturni.has(typ) || druh==='entertainment' && m2>75 && (!patra || b.rodic)) {
    povrch=m2<125 || spodek && hv<5 ? zed.kamen : zed.sal;
  }
  return {povrch,clanek,pagoda,delka,typ};
}
