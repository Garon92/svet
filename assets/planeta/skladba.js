import { omez } from './prostor.js?v=ee586d93';
import { LOUKA, ZAHRADA, PARK, HRISTE, BYDLENI, AREAL, LES, SEKANA } from './puda.js?v=ee586d93';

// Druh je odhad z pásma atlasu, nadmořské výšky a skutečné vzdálenosti
// od moře. Vysokohorské jezero ani samotná nízká výška nestačí. Palmy
// v subtropech předpokládáme hlavně na promenádách a v sídlech.
export function doplnDruhy(data,profil,kod) {
  const druhy=profil.dalsiStromy={};
  if(profil.pas==='led') return;
  if(profil.baobaby) druhy[19]='baobab';
  const sirka=Math.abs(data.origin[1]), teple=profil.pas==='more'||profil.region==='stredomori';
  const mez=teple?46:39;
  const more=!!data.pasBrehu && sirka<mez && !['tundra','sever','hory'].includes(profil.pas);
  if(more) {
    profil.palmy=omez((mez-sirka)/(teple?4:8),.07,1);
    if(!profil.stromy.includes('palma'))druhy[4]='palma';
    if(teple && !profil.stromy.includes('listnac'))druhy[8]='listnac';
  }
  if(profil.palmyMesta && !profil.stromy.includes('palma'))druhy[4]='palma';
  if(kod.includes(10)||kod.includes(20)||kod.includes(95) || kod.includes(90) || data.nalet?.some(v=>v>65))druhy[5]='ker';
  // Okrasné keře: stálezelený a opadavý. Třetí je divoký keř z mapy korun.
  if(data.kere || kod.includes(50))druhy[20]=druhy[21]='ker';
  if(data.kere)druhy[22]='ker';
  if(profil.prales || profil.pas==='tropy' && sirka<25 && (kod.includes(95) || data.koruna && kod.includes(10)))druhy[6]='prales';
}

export function druhStromu(profil,typ) {
  return typ===3 ? 'ovocny' : profil?.stromy?.[typ] || profil?.dalsiStromy?.[typ];
}

export function podilPalem(profil,vzd,typ,uziti,nadMorem,koruna) {
  if(!profil.palmy || vzd>600 || nadMorem>170 || koruna>23 || typ===95 ||
     typ===41 || typ===90 || typ===40 || typ===20 || uziti===HRISTE)return 0;
  const tropy=profil.pas==='tropy', les=typ===10 && ![ZAHRADA,BYDLENI,PARK].includes(uziti);
  const promenada=typ===50 || typ===101 || [ZAHRADA,PARK,BYDLENI].includes(uziti);
  const podil=les ? tropy?.49:.042 : promenada ? tropy?.93:.79 : tropy?.75:.43;
  const more=omez((610-vzd)/515,0,1);
  return podil*profil.palmy*more*more*omez((170-nadMorem)/115,0,1)*omez((24-koruna)/5,0,1);
}

// Jemný model občas zachytí korunu na okraji písku, ačkoli celá
// plocha má společný kód pláže. Žádáme vedle sebe několik vysokých
// vzorků na suché straně. Jediný pixel nebo samotná blízkost moře
// nestačí pro přisazení stromu do volné pláže.
export function korunaNaPlazi(x,z,vzd,presna,koruna) {
  if(!(presna>=4 && vzd>=5 && vzd<=165) || !koruna)return false;
  let opora=0;
  for(const s of [-1.65,1.65]) {
    if(koruna(x+s,z)>=3)opora++;
    if(koruna(x,z+s)>=3)opora++;
  }
  return opora>=2;
}

// Výška bylin závisí na užívání nejbližšího pozemku. Třicítka ve
// WorldCover zahrnuje jak městský trávník, tak vysokou louku u lesa.
// V parčíku mezi domy trávu sekají, i když ji mapa vede jako louku.
export function typLouky(t,u,okoli,mesto=0) {
  if([ZAHRADA,PARK,BYDLENI,AREAL,HRISTE,SEKANA].includes(u) || t===41)return 0;
  if(u===LES || t===90 || t===95)return 2;
  if(t===20)return 2;
  if(t!==30)return 0;
  if(okoli>=3 || mesto>=5)return 0;
  return u===LOUKA || okoli===0?2:1;
}

export function sousedniZastavba(kod,n,k) {
  let pocet=0;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const t=kod[k+2*(i+j*n)];
    if(t===50 || t===102)pocet++;
  }
  return pocet;
}

// Kolik z 24 bodů čtvrti do 80 metrů je zastavěných nebo dlážděných.
export function sirsiZastavba(kod,n,k) {
  const x=k%n,z=(k-x)/n;
  let pocet=0;
  for(let i=-10;i<=10;i+=5)for(let j=-10;j<=10;j+=5){
    if(!i && !j || x+i<0 || x+i>=n || z+j<0 || z+j>=n)continue;
    const t=kod[k+i+j*n];
    if(t===50 || t===102)pocet++;
  }
  return pocet;
}

// Velikost shluků zůstává stejná i po přechodu do sousedního výřezu.
export function shluky(x,z) {
  return .5+.17*Math.sin(.133*x+.081*z)+.17*Math.sin(.327*z-.194*x)+.16*Math.sin(.039*x-.048*z);
}

// Poloměr kmene u země v metrech modelu v základní velikosti. Městský strom vysoký dvanáct
// metrů má kmen silný kolem čtyřiceti centimetrů, poměr výšky a tloušťky bývá 30 až 40.
const KMENY = { prales:.34, palma:.17, datle:.24, ovocny:.13, briza:.14, borovice:.18, smrk:.17, cypris:.16, oliva:.26, akacie:.2, ker:.062, baobab:1.45 };
export const silaKmene = druh => KMENY[druh] ?? .2;
