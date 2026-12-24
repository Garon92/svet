// Počítáme jen s vybavením, pro které se skutečně našlo místo na zemi.
// Půdorysy zde zahrnují i malou rezervu kolem modelu.
import { omez, vBudove } from './prostor.js?v=ea83af42';
import { misto } from './sport.js?v=ea83af42';
import { plocha } from './zastavba.js?v=ea83af42';

export const hracky={houpacka:[4.18,3.8],skluzavka:[4,1.45],pisek:[2.75,2.75],domecek:[4.91,2.25],
  vahadlo:[3.18,1.27],prolezacka:[2.35,2.35],tocidlo:[2.65,2.65],pruzina:[1.43,1.04],
  sit:[4.55,4.55],kladina:[3.2,1.1],trampolina:[2.48,2.48]};

export function dotykHracek(a,b){
  const u=a.x-b.x,v=a.z-b.z;
  if(u*u+v*v>225)return false;
  const r=(o,x,z)=>.5*(o.l*Math.abs(x*o.dx+z*o.dz)+o.w*Math.abs(z*o.dx-x*o.dz));
  const odstup=(a.odhad || b.odhad) ? .58 : .1;
  for(const {dx,dz} of [a,b])for(const [x,z] of [[dx,dz],[-dz,dx]]){
    if(Math.abs(x*u+z*v)>=r(a,x,z)+r(b,x,z)+odstup)return false;
  }
  return true;
}

const deti=['domecek','houpacka','pisek','prolezacka','vahadlo','tocidlo','skluzavka','sit','kladina','trampolina','pruzina'];
const uvnitr=(b,q)=>q.x>=b.x0 && q.x<=b.x1 && q.z>=b.z0 && q.z<=b.z1 && vBudove(b,q.x,q.z);
const vzd=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export function doplnHriste(detska,body,umistene,postav){
  const cile=[],zname=new Set();
  function zapis(a){
    if(cile.some(b=>vzd(a,b)<5))return;
    cile.push({typ:'hriste',x:a.x,z:a.z,odhad:!!a.odhad});
  }
  // Rozložíme několik větších atrakcí do plochy. Nepravidelný okraj
  // nebo již obsazenou buňku vyřeší až jemnější, pootočená síť.
  let rozpocet=16000;
  for(const b of detska){
    if(b.typ!=='playground' || !b.osa || b.uvnitr || b.diry?.length>20)continue;
    const a=b.osa;
    const skutecne=umistene.filter(q=>uvnitr(b,q));
    const mistoHry=plocha(b.p)-(b.diry||[]).reduce((sum,p)=>sum+plocha(p),0);
    const cil=omez(Math.round(mistoHry/47),1,9);
    // Pokud je v mapě podrobný soupis prvků, necháme ho vyniknout.
    let zbyva=skutecne.length>=3 ? 0 : Math.min(cil-skutecne.length,skutecne.length?3:9);
    const seed=Math.floor(Math.abs(a.l*3+a.w*19));
    const chybi=deti.filter(d=>!skutecne.some(q=>q.druh===d));
    for(let k=0;k<3 && zbyva>0 && rozpocet>0;k++){
      const n=omez(Math.floor(a.l/[6,4,2.8][k]),1,7),m=omez(Math.floor(a.w/[5.6,4,2][k]),1,5);
      const smer=k===1?-1:1;
      for(let j=0;j<m*n && zbyva>0 && --rozpocet>0;j++){
        const i=(j+seed)%(m*n);
        const [x,z]=misto(a,((i%n+.5)/n-.5)*a.l,((Math.floor(i/n)+.5)/m-.5)*a.w);
        if(!vBudove(b,x,z))continue;
        const druh=chybi[0];
        const drobne=k===2?'pruzina':a.l/n<4.6?'vahadlo':a.w/m<2.8?'skluzavka':k===1?'prolezacka':'pisek';
        for(const d of new Set([druh,drobne])){
          if(d!==druh && skutecne.some(q=>q.druh===d))continue;
          const otoc=k===1 && a.w>4.5;
          const q={x,z,dx:smer*(otoc?a.dz:a.dx),dz:smer*(otoc?-a.dx:a.dz),druh:d,poradi:(seed+i)%6,odhad:true};
          if(!postav(q,b))continue;
          zbyva--;
          if(chybi.includes(d))chybi.splice(chybi.indexOf(d),1);
          skutecne.push(q);
          break;
        }
      }
    }
    for(const q of skutecne)zname.add(q);
    if(skutecne.length)zapis(skutecne[0]);
  }
  // Jestliže je v mapě jen bod hřiště, nepřidáváme obdélník písku
  // neznámých rozměrů. Zkusíme jednu přiměřeně velkou atrakci.
  for(const {x,z} of body||[]){
    if(umistene.some(a=>Math.hypot(x-a.x,z-a.z)<10))continue;
    for(const druh of ['domecek','prolezacka','pruzina']){
      if(postav({x,z,druh,odhad:true}))break;
    }
  }
  for(const a of umistene)if(!zname.has(a) && !cile.some(b=>vzd(a,b)<15))zapis(a);
  return cile;
}
