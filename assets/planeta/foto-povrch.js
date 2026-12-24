import { omez } from './prostor.js?v=03e5d8b3';

// Potřebujeme číslo pixelu, nikoli celý úhel. V tabulce uvádíme číslo
// pouze pro rozsahy ležící celé uvnitř jediného pixelu. Na hranicích
// zůstává −1 a použije se původní přesný výpočet přes atan2.
const dilu=8192;
function pasma(pocet,krok,funkce) {
  const pole=new Int16Array(dilu+1).fill(-1);
  let od=0;
  for(let i=0;i<pocet;i++){
    const doK=dilu*funkce((i+1)*krok);
    // Odstup i u meze procházející přesně celým číslem.
    pole.fill(i,Math.floor(od)+1,Math.ceil(doK)-1);
    od=doK;
  }
  return pole;
}

function panorama(w,h,cil,pixely,c,s,a,b){
  const uhel=pasma(w/8,2*Math.PI/w,Math.tan);
  const vyska=pasma(h/2,Math.PI/h,Math.sin);
  const sin=new Float64Array(w),cos=new Float64Array(w);
  for(let x=0;x<w;x++){
    const u=((x+.5)/w-.5)*2*Math.PI;
    sin[x]=Math.sin(u);cos[x]=Math.cos(u);
  }
  for(let y=0;y<h;y++){
    const v=Math.PI*(.5-(y+.5)/h),cp=Math.cos(v),sp=Math.sin(v);
    for(let x=0;x<w;x++){
      const X=cp*sin[x],Z=cp*cos[x];
      const m=c*sp-s*Z,n=s*sp+c*Z;
      const r=a*X+b*m,p=a*m-b*X;
      // Vodorovný směr složíme z osminy kruhu, svislý z výšky
      // jednotkového vektoru. Na pólech a švu funguje tatáž pojistka.
      const R=Math.abs(r),N=Math.abs(n);
      const t=uhel[Math.floor(dilu*(R>N?N/R:R/N))];
      let i,j;
      if(t>=0) {
        const d=R>N?w/4-1-t:t;
        const q=n<0?w/2-1-d:d;
        i=r<0?w/2-1-q:w/2+q;
      } else i=Math.floor(w*(.5+Math.atan2(r,n)/(2*Math.PI)));
      const e=vyska[Math.floor(dilu*Math.abs(p))];
      if(e>=0)j=p>0?h/2-1-e:h/2+e;
      else j=Math.floor(h*(.5-Math.atan2(p,Math.hypot(n,r))/Math.PI));
      if(i<0||i>=w||j<0||j>=h)continue;
      const od=4*(i+w*j),doB=4*(x+w*y);
      cil[doB]=pixely[od];cil[doB+1]=pixely[od+1];cil[doB+2]=pixely[od+2];cil[doB+3]=pixely[od+3];
    }
  }
  return cil;
}

// Inverzní projekce. Vektor ve vyrovnaném obraze vracíme do souřadnic
// snímače, abychom v nakloněné kameře neměřili výšku okna od šikmého horizontu.
export function vyrovnej(k,pixely){
  if(!k.sklon && !k.otoceni)return pixely;
  const {sirka:w,vyska:h}=k,cil=new Uint8ClampedArray(pixely.length);
  const c=Math.cos(k.sklon||0),s=Math.sin(k.sklon||0);
  const a=Math.cos(k.otoceni||0),b=Math.sin(k.otoceni||0);
  const pano=k.zaber>6, f=2*Math.tan(k.zaber/2), pi=Math.PI;
  if(pano && w%8===0 && h%2===0 && w<=4096 && h<=4096)return panorama(w,h,cil,pixely,c,s,a,b);
  for(let y=0;y<h;y++){
    const v=.5-(y+.5)/h, cp=Math.cos(pi*v), sp=Math.sin(pi*v);
    for(let x=0;x<w;x++){
      const u=(x+.5)/w-.5;
      const X=pano?cp*Math.sin(2*pi*u):f*u;
      const Y=pano?sp:f*v*k.pomer, Z=pano?cp*Math.cos(2*pi*u):1;
      const m=c*Y-s*Z,n=s*Y+c*Z;
      if(!pano && n<=0)continue;
      const r=a*X+b*m,p=a*m-b*X;
      const i=Math.floor(w*(.5+(pano?Math.atan2(r,n)/(2*pi):r/(n*f))));
      const j=Math.floor(h*(.5-(pano?Math.atan2(p,Math.hypot(n,r))/pi:p/(n*f*k.pomer))));
      if(i<0||i>=w||j<0||j>=h)continue;
      const od=4*(i+w*j),doB=4*(x+w*y);
      cil[doB]=pixely[od];cil[doB+1]=pixely[od+1];cil[doB+2]=pixely[od+2];cil[doB+3]=pixely[od+3];
    }
  }
  return cil;
}

const median=a=>a.sort((x,y)=>x-y)[a.length>>1];
function odstin(k,i,j) {
  const hodnoty=[];
  for(let y=j-2;y<=j+2;y++)for(let x=i-2;x<=i+2;x++){
    const p=(x+y*k.sirka)*4;
    const r=k.detail[p],g=k.detail[p+1],b=k.detail[p+2];
    if(Math.min(r,g,b)<43 || Math.max(r,g,b)>220 || b>r+20 ||
       g>r+8 && g>b+8 || r-b>82 || r-g>59 || g-b>44)continue;
    hodnoty.push([r,g,b]);
  }
  if(hodnoty.length<21)return;
  const rgb=[0,1,2].map(n=>median(hodnoty.map(v=>v[n])));
  if(hodnoty.filter(q=>Math.abs(q[1]-rgb[1])<21).length>=19)return rgb;
}

// Malé souvislé plochy před kamerou, mimo kapotu, nebe a pravděpodobnou
// vegetaci. U panoramatu bereme i strany. Na protější fasádu nedosáhneme.
export function vzorkyZeme(k){
  if(!k.detail || k.odchylka>6 || k.pomer>1)return [];
  const pano=k.zaber>6, f=Math.tan(k.zaber/2), vyska=pano?2.25:1.65;
  const vys=[];
  for(const d of [4,5.5,7.5,10]){
    for(let i=0;i<16;i++){
      const smer=pano?(i+.5)*Math.PI/8-Math.PI:Math.atan((i-7.5)*f/9);
      const u=pano?.5+smer/(2*Math.PI):.5+Math.tan(smer)/(2*f);
      const v=pano?.5+Math.atan2(vyska,d)/Math.PI:.5+vyska/(2*k.pomer*d*f*Math.cos(smer));
      if(v>.93||v<.55)continue;
      const rgb=odstin(k,Math.floor(k.sirka*u),Math.floor(k.vyska*v));
      if(rgb)vys.push({x:k.x+Math.sin(k.smer+smer)*d,z:k.z-Math.cos(k.smer+smer)*d,rgb});
    }
  }
  return vys;
}

// Stejný druh povrchu musí mít podobný odstín ve dvou různých pohledech.
// Poloha cest pochází vždy z mapy. Dobře značený materiál má přednost.
export function paletaZeme(snimky,typ,uCesty,prameny){
  const plochy=[];
  for(const {udaje,vzorky,x,z} of snimky){
    const druhy=new Map();
    for(const v of vzorky){
      const druh=uCesty(v.x,v.z,0)?'vozovka':typ(v.x,v.z)===102?'namesti':null;
      if(!druh)continue;
      if(!druhy.has(druh))druhy.set(druh,[]);
      druhy.get(druh).push(v);
    }
    for(const [druh,pole] of druhy){
      if(pole.length<7)continue;
      const rgb=[0,1,2].map(n=>median(pole.map(q=>q.rgb[n])));
      if(pole.filter(q=>Math.abs(q.rgb[1]-rgb[1])<29).length<pole.length*.6)continue;
      plochy.push({druh,x,z,rgb,udaje});
    }
  }
  const shodne=[];
  for(const v of plochy){
    if(!plochy.some(b=>{
      const d=Math.hypot(v.x-b.x,v.z-b.z);
      return d>=5 && d<=49 && v.druh===b.druh && v.rgb.every((x,i)=>Math.abs(x-b.rgb[i])<30);
    }))continue;
    if(!prameny.some(p=>p.id===v.udaje.id))prameny.push(v.udaje);
    shodne.push(v);
  }
  return shodne;
}

export function barvaPobliz(paleta,x,z,druh,zaklad){
  let suma=0,r=0,g=0,b=0;
  for(const p of paleta){
    if(p.druh!==druh)continue;
    const d=(p.x-x)**2+(p.z-z)**2;
    if(d>=42**2)continue;
    const w=(1-d/42**2)**2;
    suma+=w;r+=p.rgb[0]*w;g+=p.rgb[1]*w;b+=p.rgb[2]*w;
  }
  if(!suma)return zaklad;
  const jas=(r+2*g+b)*.25/suma;
  function slozka(a,puvodni){
    // Převážně barevný tón. Stín ani přesvícený snímek nemá trvale
    // ztmavit či rozsvítit silnici při změnách počasí.
    const zmena=(a/suma-jas)*1.12+(jas-puvodni)*.37;
    return omez(Math.round(puvodni+omez(zmena,-40,40)*Math.min(suma,1)),0,255);
  }
  return (slozka(r,zaklad>>16)<<16)|(slozka(g,zaklad>>8&255)<<8)|slozka(b,zaklad&255);
}
