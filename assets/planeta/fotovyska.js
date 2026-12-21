// Odhad svislé vzdálenosti od paty zdi k horní siluetě.
// Každá kamera hlasuje jednou. Pruh oblohy nemusí být modrý.
import { pohledyDomu, promitni } from './foto-rovina.js?v=baaf51ea';
import { povrch, omez } from './prostor.js?v=baaf51ea';

const median=a=>a.sort((x,y)=>x-y)[a.length>>1];
function obrys(k,x){
  const w=k.sirka,h=k.vyska,d=k.detail;
  let volno=0;
  // Snímky bez výhledu na oblohu jsou pro tento účel nepoužitelné.
  for(let y=k.zaber>6?8:2;y<h*.49;y++){
    const i=4*(w*y+x);
    if(!d[i+3]){volno=0;continue}
    const r=d[i],g=d[i+1],b=d[i+2];
    const nebe=b>128 && b+5>=g && b>r+18 || Math.min(r,g,b)>158 && Math.max(r,g,b)-Math.min(r,g,b)<37;
    if(nebe){
      if(volno>=5 && y>5){
        const j=i-w*4;
        if(Math.abs(r-d[j])+Math.abs(b-d[j+2])+Math.abs(g-d[j+1])>110 && b<d[j+2]-18){
          // Světlá zeď proti světlejšímu nebi.
        }else{volno++;continue}
      }else{volno++;continue}
    }
    if(volno<5)return;
    const j=i-w*8;
    let kontrast=0,listi=0;
    for(let n=0;n<6;n++){
      const p=i+4*w*n;
      kontrast+=Math.abs(d[j]-d[p])+Math.abs(d[j+1]-d[p+1])+Math.abs(d[j+2]-d[p+2]);
      if(d[p+1]>d[p]+6 && d[p+1]>d[p+2]+9)listi++;
    }
    if(listi>=2 || kontrast<410)return;
    return y;
  }
}

function pozoruj(q,zem,cache){
  const {stena:s,a}=q,k=a.k,h=k.vyska;
  const {x,z,ux,uz}=s;
  if(!cache.has(k))cache.set(k,new Map());
  const sloupce=cache.get(k),vzorky=[];
  const navstivene=new Set();
  for(let i=0;i<38;i++){
    const t=q.od+(q.doK-q.od)*(.065+.87*i/37);
    const p=promitni(q,t);
    if(!p)continue;
    const u=Math.floor(p.u);
    if(navstivene.has(u))continue;
    navstivene.add(u);
    if(!sloupce.has(u))sloupce.set(u,obrys(k,u));
    const hrana=sloupce.get(u);
    if(hrana==null)continue;
    const bx=x+ux*t,bz=z+uz*t;
    const dx=bx-k.x,dz=bz-k.z;
    const dy=(h*.5-hrana)/a.meritkoY;
    const zdvih=a.pano?Math.hypot(dx,dz)*Math.tan(dy):(dx*a.s-dz*a.c)*dy;
    const zaklad=q.uroven??(zem(bx,bz)-zem(k.x,k.z));
    const vyska=a.oko+zdvih-zaklad;
    // Nad 55° zesiluje nejistota směru a polohy chybu výšky.
    // Nezaměnit kousek oblohy nad objektivem za okraj vzdálené střechy.
    if(zdvih>1.43*Math.hypot(dx,dz))continue;
    if(vyska>3.1 && vyska<60 && Math.abs(zaklad)<5 && hrana>p.radek(65))
      vzorky.push({vyska,p,zaklad,hrana,t});
  }
  if(vzorky.length<7 || vzorky.length<navstivene.size*.38)return;
  const v=median(vzorky.map(o=>o.vyska));
  const dobre=vzorky.filter(o=>Math.abs(o.vyska-v)<.47+.059*v);
  if(dobre.length<.69*vzorky.length || dobre.at(-1).t-dobre[0].t<2.8)return;
  return {k,v,dobre,podil:dobre.length/navstivene.size,rozptyl:a.rozptyl};
}

// Volba výšky s nejmenší odchylkou promítnutého obrysu od pozorované
// hrany. Ořez chyby omezuje vliv korun, komínů a rohů sousedního domu.
function odchylka(o,h){
  return o.dobre.reduce((s,p)=>s+Math.min(12,Math.abs(p.p.radek(h+p.zaklad)-p.hrana)),0)/o.dobre.length;
}
export function navrhVysky(stena,zem,cache=new Map()){
  const m=stena.pohledy.map(q=>pozoruj(q,zem,cache)).filter(Boolean);
  if(m.length<2)return;
  let nej;
  for(const a of m){
    if(a.v<3.1)continue;
    const shoda=m.filter(b=>Math.abs(a.v-b.v)<=.48+.115*Math.min(a.v,b.v));
    if(shoda.length<2 || shoda.length<=m.length/2)continue;
    const zakladna=Math.max(...shoda.map(b=>Math.hypot(a.k.x-b.k.x,a.k.z-b.k.z)));
    if(zakladna<Math.max(4.5,.75*median(shoda.map(o=>o.rozptyl))))continue;
    const stred=median(shoda.map(o=>o.v));
    if(stred>32 && shoda.length<3)continue;
    for(let i=-16;i<=16;i++){
      const h=Math.round((stred+i*.012*stred)*10)/10;
      const chyba=shoda.reduce((s,o)=>s+odchylka(o,h),0)/shoda.length;
      const podil=shoda.reduce((s,o)=>s+o.podil,0)/shoda.length;
      const z=median(shoda.map(o=>o.rozptyl));
      const jistota=omez(.48+podil*.32+.06*Math.min(3,shoda.length-2)-.018*z-.032*chyba,0,.91);
      if(h>=3.1 && h<60 && chyba<5.5 && jistota>.4 && (!nej || jistota>nej.jistota))
        nej={h,chyba,jistota,hrana:stena.hrana,zdroje:shoda.map(o=>o.k.udaje.id).sort()};
    }
  }
  return nej;
}

export function lzeOdhadnout(b){
  return !(b.levels || b.mereni || b.h && b.h!==5 || b.zdroj==='vyska' || b.vyskaOSM || b.spodek ||
    b.dmp || b.openBuildings || b.modelVysky || b.rozsahPater || b.rodic || b.min_height || b.fotoVyska || b.greenhouse);
}

export function fotovysky(data,fotky,profil,steny){
  if(fotky.length<2 || !data.size || !data.step || !data.heights)return;
  const zem=povrch(data),cache=new Map(),nej=new Map();
  for(const s of steny||pohledyDomu(data,fotky)){
    const b=s.b;
    if(!lzeOdhadnout(b))continue;
    const navrh=navrhVysky(s,zem,cache);
    if(navrh && navrh.jistota>(nej.get(b)?.jistota||0))nej.set(b,navrh);
  }
  const sn=profil.snimky,prameny=sn.prameny??=[];
  for(const [b,q] of nej){
    b.h=q.h;b.fotoVyska=true;b.silueta=q;
    for(const k of fotky)if(q.zdroje.includes(k.udaje.id)&&!prameny.some(p=>p.id===k.udaje.id))prameny.push(k.udaje);
  }
  sn.vysky=nej.size;
}
