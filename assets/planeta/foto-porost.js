// Po sloučení fotografií ještě může přibýt nábřeží, upravený terén
// nebo vybavení ulice. Teprve tady se potvrdí místo pro každý kmen.
import { omez, vPlose } from './prostor.js?v=0e2abc97';
import { souhrnPorostu } from './fotovegetace.js?v=0e2abc97';
import { podilPalem } from './skladba.js?v=0e2abc97';
import { HRISTE, SAD, LES } from './puda.js?v=0e2abc97';

const ctverec=(x,z)=>Math.round(x/2)*65536+Math.round(z/2);
const podily=[.16,.33,.49,.63];
const druhy={14:'ker',15:'palma',16:'smrk',17:'prales',18:'ovocny'};
function tvar(b,palmy,profil,povrch,uziti) {
  if(b.druh!=='strom')return 14;
  let typ=0;
  const podil=b.od/b.vyska;
  const t=b.koruna3d;
  // Jde o výběr růstového tvaru, ne určení botanického druhu.
  // Slabé nebo zákrytem zkrácené pozorování necháme na původním odhadu.
  if(uziti===SAD && b.vyska<7.8 && podil<.54)return 18;
  if(palmy>.36 && podil>.39 && b.vyska>=4.35 && b.polomer<.54*b.vyska &&
     !(t?.pokryti>.64 && t.vrsek<t.spodek-.14))return 15;
  if(t?.pokryti>.52){
    if(profil.stromy?.includes('smrk') && b.polomer/b.vyska<.31 && podil<.4 &&
      t.spodek>t.vrsek+.08 && !b.prusvit)return 16;
    if(profil.pas==='tropy' && b.vyska>8.5 && (uziti===LES || povrch===10 || povrch===95) &&
      (profil.prales || t.hustota>.49))return 17;
  }
  for(let i=1;i<podily.length;i++)if(Math.abs(podil-podily[i])<Math.abs(podil-podily[typ]))typ=i;
  return typ+10;
}

export function rozmisteniZFotky(data,profil,{teren,strecha,uCesty,obsazeno,typ},dil) {
  const zaznam=data.fotoPorost,info=profil.snimky?.fotovegetace;
  if(!zaznam||!info)return;
  const potvrzene=[],vysazeno=new Set();
  const index=(x,z)=>(data.size**2-1)/2+Math.round(x/data.step)+data.size*Math.round(z/data.step);
  const volne=(x,z,r)=>{
    if(data.spawn && Math.hypot(x-data.spawn[0],z-data.spawn[1])<2.64 || obsazeno?.(x,z) ||
       uCesty(x,z,r) || vPlose(data.bezStromu,x,z))return false;
    const h=teren(x,z);
    if(!(h>.23) || h+data.waterLevel>profil.hranice || data.uziti?.[index(x,z)]===HRISTE ||
       [70,80,81,82,83].includes(typ(x,z)) || strecha(x,z)>h)return false;
    for(const d of [-r,r])if(strecha(x+d,z)>h+1 || strecha(x,z+d)>h+1 ||
        Math.abs(teren(x+d,z)-h)>.94 || Math.abs(teren(x,z+d)-h)>.94)return false;
    return !dil(x,z).lampy?.some(([a,b])=>(x-a)**2+(z-b)**2<1.6);
  };
  // Šířku vozovky hra jen odhaduje. Strom, který by podle ní stál na asfaltu, patří k nejbližšímu obrubníku.
  const kObrubniku=(x,z,r)=>{
    if(uCesty(x,z,r)) for(let d=.6;d<=3;d+=.6) for(let i=0;i<12;i++) {
      const u=x+d*Math.cos(i*Math.PI/6), v=z+d*Math.sin(i*Math.PI/6);
      if(!uCesty(u,v,r+.15)) return [u,v];
    }
    return [x,z];
  };
  for(const b of zaznam.objekty) {
    const k=index(b.x,b.z);
    const palma=podilPalem(profil,data.pasBrehu?.d[k]??Infinity,typ(b.x,b.z),data.uziti?.[k],
      teren(b.x,b.z)+data.waterLevel,b.vyska);
    const druh=tvar(b,palma,profil,typ(b.x,b.z),data.uziti?.[k]),strom=druh!==14;
    const r=strom?omez(b.polomer*.14,.38,.76):.57;
    const n=b.delka?Math.ceil(b.delka/.82):1;
    const kusy=[];
    for(let i=0;i<n;i++) {
      const od=n>1?((i+.5)/n-.5)*b.delka:0;
      const [x,z]=n>1 ? [b.x+od*Math.sin(b.uhel),b.z+od*Math.cos(b.uhel)] : kObrubniku(b.x,b.z,r);
      if(!volne(x,z,r))break;
      kusy.push({x,z,h:teren(x,z)});
    }
    // Neprotáhneme živý plot přes výjezd ani mezeru uzavřenou domem.
    if(kusy.length!==n)continue;
    const poradi=potvrzene.push(b)-1;
    (profil.dalsiStromy??={})[druh]=druhy[druh]||'listnac';
    const sirka=strom?omez(.82*b.polomer,1.65,4.2):.89;
    for(const [i,{x,z,h}] of kusy.entries()){
      const pole=dil(x,z);
      const t=b.koruna3d;
      const odhad=.23+.57*(.5+.5*Math.sin(5.1*(x+(data.posunSveta?.[0]||0))+1.79*(z+(data.posunSveta?.[1]||0))));
      const f=t?.ton==null?odhad:omez(.28*odhad+.72*(.41+.72*t.ton),.17,.9);
      (pole.fotoStromy??=[]).push({x,z,h,druh,poradi,f,u:b.uhel??t?.uhel??(i+f)*7});
      for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++)if((dx*dx+dz*dz)*4<=(sirka+.65)**2)
        vysazeno.add(ctverec(x+dx*2,z+dz*2));
    }
  }
  zaznam.vysazeno=vysazeno;
  zaznam.objekty=potvrzene;
  souhrnPorostu(info,potvrzene);
}

export function vynechZFotky(data,x,z){
  const q=data.fotoPorost;
  if(!q)return false;
  const k=ctverec(x,z);
  return q.volno.has(k)||q.vysazeno?.has(k);
}

// První instance v poli les nesou ještě index zdroje, po přepnutí
// detailu se použije stejně vysoká a stejně široká koruna.
export function vlozZFotky(dil,profil,les,misto,uhni,teren) {
  if(!dil.fotoStromy?.length)return;
  const id=[];
  for(const {x:puvodX,z:puvodZ,h:puvodH,druh,poradi,f,u} of dil.fotoStromy){
    const [x,z]=uhni ? uhni(puvodX,puvodZ) : [puvodX,puvodZ], h=x===puvodX && z===puvodZ ? puvodH : teren(x,z);
    const b=profil.snimky.fotovegetace.objekty[poradi];
    const strom=b.druh==='strom',s=b.vyska/(strom?12:2);
    misto(x,z,strom?omez(.72*b.polomer,1.75,4.2):.66);
    id.push(poradi);
    les.push(x,h-(strom?.27:.025)*s,z,s,u,druh,f);
  }
  return id;
}
