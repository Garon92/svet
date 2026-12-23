// Pokud nelze spolehlivě spojit jednotlivé otvory, můžeme ještě
// porovnat velké plochy ve stejné rovině. Vzdálenost vzorků i rozměry
// buněk jsou v metrech. Žádné rozhodnutí o počtu nebo poloze oken.
import { promitni, jas } from './foto-rovina.js?v=1d1dc64e';
import { omez } from './prostor.js?v=1d1dc64e';

const med=a=>a.sort((x,y)=>x-y)[a.length>>1];
const rgb=(r,g,b)=>Math.round(r)<<16|Math.round(g)<<8|Math.round(b);
const R=c=>c>>16,G=c=>c>>8&255,B=c=>c&255;
const median=a=>rgb(...[R,G,B].map(fn=>med(a.map(fn))));
const ton=(a,b)=>Math.abs(R(a)-G(a)-R(b)+G(b))+Math.abs(B(a)-G(a)-B(b)+G(b));
const chyba=(a,b)=>ton(a,b)+.46*Math.abs(jas(a)-jas(b));
const cm=x=>Math.round(x*100)/100;

function barva(k,u,v){
  const x=Math.floor(u),y=Math.floor(v);
  if(x<=0 || y<=0 || x>=k.sirka-1 || y>=k.vyska-1)return;
  const i=4*(x+y*k.sirka),p=k.detail,r=p[i],g=p[i+1],b=p[i+2];
  // Vynechat oblohu, zelené listí, černé masky a hrany s nejistou barvou.
  if(p[i+3]<175 || g<26 || g>237 || g>r*1.07 && g>b*1.13 ||
    b>r+20 && b>g+7 && b>145 || Math.max(r,g,b)-Math.min(r,g,b)>110 ||
    Math.abs(p[i-3]-p[i+5])+Math.abs(p[i-4*k.sirka+1]-p[i+4*k.sirka+1])>66)return;
  return rgb(r,g,b);
}

function otisk(q,od,delka,vyska,n,m){
  const pole=Array.from({length:n*m},()=>[]),k=q.a.k;
  // V jedné buňce je 25 vzorků. Výběr světlejší části potlačuje
  // stíny ve výklencích a nepřebírá do omítky černá okna.
  for(let i=0;i<5*n;i++){
    const p=promitni(q,od+delka*(i+.5)/(5*n),true);
    if(!p)continue;
    for(let j=0;j<5*m;j++){
      const v=p.radek(vyska*(j+.5)/(m*5));
      const c=barva(k,p.u,v);
      if(c)pole[Math.floor(i/5)+n*Math.floor(j/5)].push(c);
    }
  }
  return pole.map(a=>{
    if(a.length<11)return 0;
    a.sort((x,y)=>jas(x)-jas(y));
    const stred=median(a.slice(Math.floor(.36*a.length),Math.ceil(.86*a.length)));
    if(a.filter(c=>chyba(stred,c)<27).length<.42*a.length)return 0;
    return stred;
  });
}

// Srovnání po vyrovnání expozice, bez hledání libovolného posunu.
// Důkaz musejí podat sousední buňky jak na šířku, tak na výšku.
function shoda(a,b,n,m){
  const index=[];
  for(let i=0;i<n*m;i++)if(a[i]&&b[i])index.push(i);
  if(index.length<Math.max(7,.42*n*m))return;
  const rozdil=med(index.map(i=>jas(a[i])-jas(b[i])));
  if(Math.abs(rozdil)>65)return;
  const hodnoty=new Array(a.length).fill(0);
  let spolecne=0,vodorovne=0,svisle=0,x=0,y=0;
  for(const i of index){
    if(ton(a[i],b[i])>19 || Math.abs(jas(a[i])-jas(b[i])-rozdil)>25)continue;
    spolecne++;
    hodnoty[i]=rgb(...[R,G,B].map(f=>(f(a[i])+f(b[i]))*.5));
    for(const j of [i%n?i-1:-1,i-n]){
      if(!hodnoty[j])continue;
      const da=jas(a[i])-jas(a[j]),db=jas(b[i])-jas(b[j]);
      const hrana=da*db>0?Math.min(Math.abs(da),Math.abs(db),48):0;
      if(j===i-1){vodorovne++;x+=hrana}else{svisle++;y+=hrana}
    }
  }
  if(spolecne<Math.max(7,index.length*.62,n*m*.35) || Math.min(vodorovne,svisle)<3)return;
  return {hodnoty,x:x/vodorovne,y:y/svisle,podil:spolecne/(n*m)};
}

function povrch(c,x,y,rozptyl){
  const r=R(c),g=G(c),b=B(c),sila=x+y;
  if(b>r+12 && g>r+5 && b<165 && sila>9)return 'sklo';
  if(r>g+23 && g>b+8 && sila>8 && y>x*.75 && rozptyl>8)return 'cihla';
  if(Math.max(r,g,b)-Math.min(r,g,b)<15 && x>13 && x>y*2.7)return 'plech';
  if(rozptyl>19 && sila>22 && Math.abs(x-y)<5 && r>b && r<b+24)return 'kamen';
  if(rozptyl<9 && sila<10)return 'omitka';
}

function vyhodnot(s,p,q){
  const A=p.a,D=q.a,zakladna=Math.hypot(A.k.x-D.k.x,A.k.z-D.k.z);
  const rozptyl=Math.max(A.rozptyl,D.rozptyl);
  if(zakladna<Math.max(4,rozptyl*.95) || rozptyl>10 ||
     Math.max(Math.abs(p.uroven||0),Math.abs(q.uroven||0))>5)return;
  const od=Math.max(p.od,q.od)+.32,doK=Math.min(p.doK,q.doK)-.32,delka=doK-od;
  if(delka<Math.max(4.5,.87*rozptyl,.19*s.L) ||
    Math.min(p.pix/(p.doK-p.od),q.pix/(q.doK-q.od))*delka<22)return;
  const vyska=Math.min(11.5,s.b.levels*3 || s.b.h || 6.5);
  if(vyska<3.6)return;
  const n=omez(Math.round(delka/1.7),3,10),m=omez(Math.round(vyska/1.6),3,6);
  const ot=q=>otisk(q,od,delka,vyska,n,m);
  const z=shoda(ot(p),ot(q),n,m);
  if(!z)return;
  const {hodnoty,x,y,podil}=z,dobre=hodnoty.filter(Boolean);
  const c=median(dobre),l=jas(c),rozptylJasu=med(dobre.map(v=>Math.abs(jas(v)-l)));
  if(l<66 || l>225 || dobre.filter(v=>ton(v,c)<22).length<dobre.length*.65)return;
  // Při velké nejistotě polohy vyžadujeme shodné hrany v obou pohledech.
  if(rozptyl>5 && x+y<5 && podil<.8)return;
  const posun=(181-l)*.34;
  const omitka=rgb(...[R,G,B].map(f=>omez(f(c)+posun,36,240)));
  const latka=s.b.material?undefined:povrch(c,x,y,rozptylJasu);
  const druh=x>y*1.95 && x>8?'svisly':y>x*1.95 && y>8?'vodorovny':
    x+y>18?'hruby':'hladky';
  const kresba={n,m,od:cm(od),doK:cm(doK),vyska:cm(vyska),druh,latka,
    jas:hodnoty.map(v=>v?omez(Math.round(.58*(jas(v)-l)),-24,24):0)};
  const jistota=cm(omez(.31+.35*podil+.095*Math.min(A.jistota,D.jistota)-.013*rozptyl,.26,.74));
  return {hrana:s.hrana,zdroje:[A.k.udaje.id,D.k.udaje.id].sort(),osy:[],rady:[],
    jistota,omitka,kresba,pouzePovrch:true};
}

export function dolozPovrchy(steny,podrobne=false){
  let limit=podrobne?240:80,pridano=0;
  for(const s of steny){
    const b=s.b;
    if(b.barva!=null || b.omitka!=null && !b.zFotky || b.fotosteny?.length>=4 ||
      b.fotosteny?.some(v=>v.hrana===s.hrana))continue;
    const pohledy=[...s.pohledy].sort((a,b)=>b.pix-a.pix).slice(0,podrobne?6:4);
    let vys;
    for(let i=1;i<pohledy.length;i++)for(let j=0;j<i;j++){
      if(--limit<0)return pridano;
      const v=vyhodnot(s,pohledy[i],pohledy[j]);
      if(v&&(!vys||v.jistota>vys.jistota))vys=v;
    }
    if(vys){
      (b.fotosteny??=[]).push(vys);
      pridano++;
    }
  }
  return pridano;
}
