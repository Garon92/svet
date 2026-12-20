// Odhad výšky domu z číselných rastrů ČÚZK a z počtů podlaží ČSÚ.
// Žádné body RSO neodcházejí z workeru, pouze výsledné vlastnosti domů.
import { meze, vBudove } from './prostor.js?v=dab74465';
import { plocha } from './zastavba.js?v=dab74465';
import { priradRSO, pouzijRSO } from './rso.js?v=dab74465';
import { zmerZvonici } from './zvonice.js?v=dab74465';

const obytne=new Set(['house','residential','apartments','detached','semidetached_house','dormitory','terrace']);
const mensi=new Set(['garage','garages','shed','hut','carport']);
const cisla=(a,b)=>a-b;
const q=(v,f)=>v[Math.floor((v.length-1)*f)];
const primo=b=>b.mereni || b.vyskaOSM || b.zdroj==='vyska' || b.fotoVyska;
const pamatky=new Set(['church','mosque','chapel','temple','cathedral','synagogue','religious',
  'shrine','tower','castle','monument','memorial','attraction']);
export const chranenaCast=b=>b.spodek || b.min_height || b.kamen || b.greenhouse || b.p.length<3 ||
  pamatky.has(b.typ) || pamatky.has(b.rodicTyp) || b.rodicSubtype==='religious' || b.subtype==='religious' ||
  (b.rodic || b.rodicTyp) && b.h && b.h!==5;

// Rozptyl samotného DMP uvnitř obrysu napoví, zda je střecha šikmá.
// Rozptyl rozdílu DMP a DMR by na svahu rostl i u zcela ploché střechy.
export function strechaCZ(b,{nadZemi,teren,krok}) {
  if (primo(b) || chranenaCast(b) || !nadZemi || !krok) return;
  const {x0,x1,z0,z1}=meze(b.p);
  const a=plocha(b.p);
  if (a<20 || x1-x0<3 || z1-z0<3) return;
  const nx=Math.min(13,Math.max(3,Math.floor((x1-x0)/krok)));
  const nz=Math.min(13,Math.max(3,Math.floor((z1-z0)/krok)));
  const vzorky=[], strecha=[], zaklad=[];
  let uvnitr=0;
  for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) {
    const x=x0+(x1-x0)*(i+.5)/nx, z=z0+(z1-z0)*(j+.5)/nz;
    if (!vBudove(b,x,z)) continue;
    uvnitr++;
    const v=nadZemi(x,z);
    if (!(v>=2.2 && v<250)) continue;
    vzorky.push(v);
    if (i===0 || j===0 || i===nx-1 || j===nz-1 || !teren) continue;
    const h=teren(x,z);
    if (Number.isFinite(h)) { strecha.push(h+v); zaklad.push(h); }
  }
  if (vzorky.length<4 || vzorky.length<uvnitr*.52) return;
  vzorky.sort(cisla);
  const dolni=q(vzorky,.30), stred=q(vzorky,.60), horni=q(vzorky,.87);
  // Komíny a přesahy stromů jsou nad hlavní plochou střechy.
  let vyska=Math.min(horni,stred+Math.min(4,1.8*(stred-dolni)+.55)), sklon;
  if (strecha.length>=12) {
    strecha.sort(cisla);
    zaklad.sort(cisla);
    const vrchol=q(strecha,.90);
    const rozdil=vrchol-q(strecha,.30);
    const nad=vrchol-q(zaklad,.50);
    if (Math.abs(nad-vyska)<2.5 && rozdil<=6 && q(strecha,.70)-q(strecha,.30)<4.5) {
      // Uvnitř střechy se vyhneme rozmazané hraně fasády.
      vyska=.35*vyska+.65*nad;
      if (rozdil<1 || vrchol-q(strecha,.70)<2.5) sklon=rozdil;
    }
  }
  if (vyska>dolni*1.78+3 || (a<90 && vyska>22) || (a<210 && vyska>48) ||
      (mensi.has(b.typ) && vyska>8)) return;
  return {vyska,sklon};
}

function doplnDMP(b,strecha,zaznam) {
  if (!strecha || chranenaCast(b)) return;
  const {vyska,sklon}=strecha;
  const patra=b.levels || b.rozsahPater?.[0];
  if (patra && vyska<patra*2.35) return;
  // V okolí Prahy je 1 často výchozí podlaží u mnohem vyšších domů.
  // Při zřejmém rozporu bez záznamu RSO odhadneme patra z výškopisu.
  if (b.levels===1 && zaznam?.rozsah?.[1]!==1 && !b.rsoPatra && !b.rodic && !b.vyskaStrechy && obytne.has(b.typ) &&
      vyska>=(b.tvar==='flat' || sklon<.6 ? 6.4 : 9.2)) b.levels=0;
  b.h=vyska;
  b.dmp=true;
  if (sklon!==undefined) b.sklonDmp=sklon;
}

// Vektor může rozdělit tentýž dům na více částí u hrany dlaždice.
// Počet podlaží i výšku bereme společně z největšího dílu se vzorky.
// Ověřené ID objektu má pouze Overture. OMT může sdružit odlišné domy.
function naHranach(domy,udaje,odhady) {
  const skupiny=new Map();
  for (const b of domy) {
    if (!b.overture || !b.id || !b.okraj || chranenaCast(b)) continue;
    if (!skupiny.has(b.id)) skupiny.set(b.id,[]);
    skupiny.get(b.id).push(b);
  }
  for(const s of skupiny.values()) {
    if(s.length<2) continue;
    s.sort((a,b)=>plocha(b.p)-plocha(a.p));
    const rso=s.find(b=>udaje.has(b));
    const dmp=s.find(b=>odhady.has(b));
    for(const b of s) {
      if (rso && !udaje.has(b)) udaje.set(b,udaje.get(rso));
      if (dmp && !primo(b)) odhady.set(b,odhady.get(dmp));
    }
  }
}

export function ceskeDomy({buildings:domy,meta},vrstvy) {
  const udaje=vrstvy.rso?.length ? priradRSO(domy,vrstvy.rso) : new Map();
  const odhady=new Map();
  let rso=0, pocet=0, interval=0, dmp=0;
  if (vrstvy.nadZemi && meta.dmr5g) {
    meta.dmp=true;
    for(const b of domy) {
      zmerZvonici(b,vrstvy);
      const odhad=strechaCZ(b,vrstvy);
      if (odhad) odhady.set(b,odhad);
    }
  }
  naHranach(domy,udaje,odhady);
  for(const b of domy) {
    const zaznam=udaje.get(b), odhad=odhady.get(b);
    if (zaznam) {
      pouzijRSO(b,zaznam,primo(b) ? b.h : odhad?.vyska);
      if (b.rso) rso++;
      if (b.rsoPatra) pocet++;
      if (b.rozsahPater) interval++;
    }
    doplnDMP(b,odhad,zaznam);
    if (b.dmp) dmp++;
    if ((b.rsoPatra || b.rozsahPater) && !primo(b) && !b.dmp) b.h=0;
  }
  if (rso) Object.assign(meta,{rso,rsoPatra:pocet,rsoRozsah:interval});
  if (meta.dmp) meta.dmpDomy=dmp;
}
