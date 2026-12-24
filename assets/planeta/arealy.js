import { ShapeUtils, Vector2 } from '../vendor/three-187/three.core.js';
import { klic, meze, vBudove, omez } from './prostor.js?v=91dc935f';
import { rozdelPruh } from './domy.js?v=91dc935f';
import { lajny, drahy, schodyTribuny } from './sport.js?v=91dc935f';
import { rozmisteniPlotu } from './oploceni.js?v=91dc935f';
import { plocha } from './zastavba.js?v=91dc935f';
import { cilePruchodu } from './pruchody.js?v=91dc935f';
import { rozmisteniMist } from './mista.js?v=91dc935f';
import { postavMisto } from './modely-mist.js?v=91dc935f';
import { vyskaMola } from './nalodeni.js?v=91dc935f';
import { barvaUlice, jeSypky } from './ulice-data.js?v=91dc935f';

const barvy={asphalt:0x646569,concrete:0x9d998e,sand:0xd9c38b,clay:0xb26442,artificial_turf:0x427b4c,
  grass:0x588f46,gravel:0xaaa18e,ground:0xa68b68,ice:0xd0e0e5,rubber:0xa94e3d,paving_stones:0xa8a295};

const vzd=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const mez=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];

// Na rozdíl od dláždění nábřeží musí molo ležet nad vodou i v místě,
// kde dno klesá o desítky metrů. Výšku odvozujeme od blízké hladiny.
export function mola(pristavy,teren,voda){
  const vystup=[];
  for(const a of pristavy||[]){
    if(a.typ!=='molo'||a.p.length<2)continue;
    const vz=[];
    for(let i=1;i<a.p.length;i++){
      const n=Math.min(65,Math.ceil(vzd(a.p[i-1],a.p[i])/5));
      for(let j=0;j<=n && n;j++){
        const [x,z]=mez(a.p[i-1],a.p[i],j/n),h=teren(x,z),d=voda?.(x,z);
        if(h<=0) vz.push(0);
        else if(d>0)vz.push(h+d);
      }
    }
    if(!vz.length)continue;
    vz.sort((x,z)=>x-z);
    const y=vz[Math.floor(vz.length/2)]+(a.plocha?1.02:.68);
    if(a.plocha){
      if(a.p.length>=3) vystup.push({...a,...meze(a.p),y});
      continue;
    }
    for(let i=1;i<a.p.length;i++){
      const a0=a.p[i-1],b=a.p[i],d=vzd(a0,b);
      if(d<.15)continue;
      const dx=(b[0]-a0[0])/d,dz=(b[1]-a0[1])/d;
      const roh=(i,s)=>[a0[0]+dx*i+1.2*dz*s,a0[1]+dz*i-1.2*dx*s];
      const p=[roh(-.06,1),roh(d+.06,1),roh(d+.06,-1),roh(-.06,-1)];
      vystup.push({typ:'molo',p,...meze(p),y,dx,dz});
    }
  }
  return vystup;
}

// Shortbread slévá do stejného znaku i parkování pod náměstími. Větší
// nezávisle nepotvrzenou plochu přijmeme teprve s parkovací uličkou
// nebo obslužnou cestou zasahující dostatečně hluboko do plochy.
// Slepá příjezdová rampa u vnějšího okraje k tomu nestačí.
// Mapa obkresluje plochy oběma směry. Otočená plocha by mířila lícem do země
// a vlastní stín by ji pokryl jemnými čarami.
const licem=p=>{
  let s=0;
  for(let i=0,j=p.length-1;i<p.length;j=i++)s+=p[j][0]*p[i][1]-p[i][0]*p[j][1];
  return s>0 ? [...p].reverse() : p;
};
export function povrchoveParkovani(b,okoli){
  if(!b.vt || b.osm || plocha(b.p)<1100)return true;
  const dx=b.x1-b.x0,dz=b.z1-b.z0;
  let pesi=0,prujezd=0;
  for(let x=b.x0+dx*.13;x<=b.x1;x+=Math.max(19,dx*.14)){
    for(let z=b.z0+dz*.13;z<=b.z1;z+=Math.max(19,dz*.14)){
      if(!vBudove(b,x,z))continue;
      for(const s of okoli(x,z)){
        if(s.most || !s.len || s.koleje || !['path','service'].includes(s.trida))continue;
        const t=omez(((x-s.x)*s.dx+(z-s.z)*s.dz)/s.len**2,0,1);
        const u=s.x+t*s.dx,v=s.z+t*s.dz;
        if(!vBudove(b,u,v) || Math.hypot(u-x,v-z)>15)continue;
        if(s.podtrida==='parking_aisle')return true;
        if(s.trida==='path')pesi++;
        else if(vBudove(b,u+4,v) && vBudove(b,u-4,v) && vBudove(b,u,v+4) && vBudove(b,u,v-4))prujezd++;
      }
    }
  }
  return prujezd>0 || !pesi && plocha(b.p)<3800;
}

export function rozmisteni(data,domy,ctx,dil) {
  const {teren,voda,strecha}=ctx;
  const obsazeno=new Map();
  function zapis(b) {
    for(let i=Math.floor(b.x0/32);i<=Math.floor(b.x1/32);i++)
      for(let j=Math.floor(b.z0/32);j<=Math.floor(b.z1/32);j++){
        const k=klic(i,j);
        if(!obsazeno.has(k))obsazeno.set(k,[]);
        obsazeno.get(k).push(b);
      }
  }
  const plochy=[...data.hriste,...data.parkoviste];
  const venku=[],detska=[];
  let budget=84000,pocet=0;
  for(const b of plochy) {
    const {typ,p}=b;
    if(!['pitch','parking','playground','track','ice_rink'].includes(typ) || b.diry.length>32) continue;
    const cena=p.length+b.diry.reduce((n,r)=>n+r.length,0)+plocha(p)/42;
    if(cena>15000 || cena>budget) continue;
    const x=(b.x0+b.x1)*.5,z=(b.z0+b.z1)*.5;
    if(Math.max(Math.abs(x),Math.abs(z))>1190 || teren(x,z)<=0 || voda?.(x,z)>0)continue;
    if(vBudove(b,x,z) && strecha(x,z)>teren(x,z)+.48) continue;
    if(typ==='parking' && (p.filter(([x,z])=>strecha(x,z)>teren(x,z)).length>.7*p.length ||
       !povrchoveParkovani(b,ctx.okoli)))continue;
    if(typ!=='parking')pocet++;
    else venku.push(b);
    if(typ==='playground')detska.push(b);
    budget-=cena;
    dil(x,z).arealy.push(b);
    if(b.terasa!=null) (data.terasy??=[]).push({p:b.p,...meze(b.p),y:b.terasa+.056});
    if(typ!=='playground')zapis(b);
  }
  data.mola=mola(data.pristavy,teren,voda);
  if(data.rampy)data.mola.push(...data.rampy);
  for(const m of data.mola) dil((m.x0+m.x1)*.5,(m.z0+m.z1)*.5).arealy.push(m);
  for(const t of data.tribuny){
    t.zaklad=teren(t.x,t.z)+.145;
    t.vyska=Math.max(1.2,Math.min(t.sirka*.62,(t.strecha??Infinity)-t.zaklad-4));
    dil(t.x,t.z).arealy.push(t);
  }
  data.parkoviste=venku;
  rozmisteniPlotu(data,domy,ctx,(x,z,b)=>dil(x,z).oploceni.push(b));
  const blizko=rozmisteniMist(data,domy,ctx,dil,zapis,detska);
  blizko.push(...cilePruchodu(domy,teren,strecha));
  data.meta.uzitecnaMista=blizko.sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z)).slice(0,256);
  for(const t of data.tribuny)if(t.strecha) {
    // Mezi nosnými sloupy ponecháme stejná otevřená pole jako v kresbě.
    plast(t,teren,({a,b,dole,y,vstup})=>{
      const s=mez(a,b,.12);
      data.plotoveUseky.push([...a,...s,dole,dole,y-dole]);
      const h=vstup?dole+(y-dole)/4-.73:dole;
      data.plotoveUseky.push([...s,...b,h,h,y-h]);
    });
  }
  Object.assign(data.meta,{mola:data.mola.length,sportoviste:pocet});
  return (x,z,jenVybaveni=false)=>obsazeno.get(klic(Math.floor(x/32),Math.floor(z/32)))?.some(b=>
    (!jenVybaveni||b.vybaveni) && vBudove(b,x,z));
}

function plast(t,teren,vloz){
  for(let j=0;j<t.obvod.length;j++){
    const a=t.obvod[j],b=t.obvod[(j+1)%t.obvod.length],d=vzd(a,b);
    if(d<.1)continue;
    const n=Math.ceil(d/10),y=t.strecha;
    for(let i=0;i<n;i++){
      const dole=teren(...mez(a,b,(i+.5)/n));
      if(y-dole<1)continue;
      vloz({a:mez(a,b,i/n),b:mez(a,b,(i+1)/n),dole,y,vstup:(j+i)%4===1});
    }
  }
}

function tribuna(t,detail,ctyrka,teren){
  const {hrany}=t;
  const h=t.vyska;
  if(t.strecha)plast(t,teren,({a,b,dole,y,vstup})=>{
    const roh=(s,v)=>{const [x,z]=mez(a,b,s);return [x,v,z]};
    ctyrka(roh(0,dole-.7),roh(.12,dole-.7),roh(.12,y),roh(0,y),0xc9caca);
    const vyska=y-dole;
    for(let k=1;k<=4;k++){
      const horni=dole+k*vyska/4,dolni=horni-vyska/4;
      if(k>1 || !vstup) ctyrka(roh(.12,dolni),roh(1,dolni),roh(1,horni),roh(.12,horni),k===1?0x797c83:0x536874);
      ctyrka(roh(0,horni-.73),roh(1,horni-.73),roh(1,horni),roh(0,horni),0xaeb5b7);
    }
  });
  for(let i=0;i<hrany.length;i++) {
    const n=schodyTribuny(t,i,detail);
    const u=hrany[i],v=hrany[(i+1)%hrany.length];
    const d=vzd(u[0],v[0]);
    const vchod=i%10===4;
    const at=(p,k,j)=>{
      const [x,z]=mez(...p,k/n);
      return [x,t.zaklad+h*j/n,z];
    };
    const bo=(a,b,c,e,barva,k=-1)=>ctyrka(a,b,c,e,barva,k,[0,d,d,0]);
    for(let j=0;j<n;j++){
      if(j<n*.4 && vchod)continue;
      const ulicka=j===Math.floor(n/2) || i%6===0;
      const c=ulicka?0xa9a59b:(j%4===0?0x457899:0x275674);
      bo(at(u,j,j),at(v,j,j),at(v,j+1,j),at(u,j+1,j),c,-70);
      bo(at(u,j+1,j),at(v,j+1,j),at(v,j+1,j+1),at(u,j+1,j+1),ulicka?0x908c7e:0x497e9c,-70);
    }
    bo(at(u,n,n),at(v,n,n),at(v,n,-1),at(u,n,-1),0x837f78);
    if(t.strecha && i%3===0) {
      const p=at(u,n,n),q=at(u,0,n),vyska=t.strecha;
      const vrchol=(p,y,s=0)=>[p[0]+s,y,p[2]+s*.8];
      ctyrka(p,vrchol(p,p[1],.46),vrchol(p,vyska,.46),vrchol(p,vyska),0xaba9a4);
      ctyrka(vrchol(p,vyska-1.6),vrchol(q,vyska-.44),vrchol(q,vyska),vrchol(p,vyska),0xc4c6c7);
      ctyrka(vrchol(p,vyska-4),vrchol(q,vyska-.6),vrchol(q,vyska-.05),vrchol(p,vyska-3.5),0x60666c);
    }
    if(!vchod)bo(at(u,0,0),at(v,0,0),at(v,0,-2),at(u,0,-2),0xaba7a0);
  }
}

export function vykresliArealy({arealy,stani,oploceni,mista},detail,bod,barva,teren,predmety,pozice,vrstvy=[],krok=8){
  let zbyva=155000;
  function ctyrka(a,b,c,d,odstin,k=-1,v){
    for(const i of [0,1,2,0,2,3]){
      const p=i===0?a:i===1?b:i===2?c:d;
      bod(...p,barva(odstin),typeof k==='number'?k:k[i],v?.[i]??0);
    }
    zbyva-=2;
  }
  let terasa;
  const v3=([x,z],h)=>[x,(terasa??teren(x,z))+h,z];
  function sit(a,b,od,do_,c,sit=true) {
    const d=vzd(a,b);
    ctyrka(v3(a,od),v3(b,od),v3(b,do_),v3(a,do_),c,sit?-72:-1,[0,d,d,0]);
  }
  function tyc([x,z],od,do_,r,c,base=terasa??teren(x,z)){
    for(const s of [-1,1]) {
      const a=[x-r,base+od,z+s*r],b=[x+r,base+od,z-s*r];
      ctyrka(a,b,[x+r,base+do_,z-s*r],[x-r,base+do_,z+s*r],c);
    }
  }
  function povrch(p,h,c,k=-1,a){
    rozdelPruh(p,krok,vrcholy=>{
      const vrchol=([x,z])=>bod(x,(terasa??teren(x,z))+h,z,barva(c),k,a?x*a.dx+z*a.dz:0);
      for(let i=2;i<vrcholy.length;i++){
        vrchol(vrcholy[0]);vrchol(vrcholy[i-1]);vrchol(vrcholy[i]);zbyva--;
      }
    });
  }
  function cara(a,b,w,c,h) {
    const d=vzd(a,b);
    if(d<.005 || zbyva<=0) return;
    const x=(b[1]-a[1])*w/(2*d),z=(a[0]-b[0])*w/(2*d);
    const p=[[a[0]-x,a[1]-z],[b[0]-x,b[1]-z],[b[0]+x,b[1]+z],[a[0]+x,a[1]+z]];
    if(h>.3 || d<.65) ctyrka(...p.map(v=>v3(v,h)),c);
    else povrch(p,h,c);
  }
  function trojuhelniky(b,fn) {
    const poly=[b.p,...(b.diry||[])],vse=poly.flat();
    const [p,...diry]=poly.map(r=>r.map(([x,z])=>new Vector2(x,z)));
    for(const t of ShapeUtils.triangulateShape(p,diry)){
      if(zbyva<=0) break;
      fn(licem(t.map(i=>vse[i])));
    }
  }
  function molo(b){
    const bar=b.rampa?0x92908b:b.plocha?0xa59c88:0x967456;
    trojuhelniky(b,p=>{
      for(const [x,z] of p)bod(x,vyskaMola(b,x,z),z,barva(bar),b.plocha?-1:-74,x*(b.dx||1)+z*(b.dz||0));
    });
    const q=([x,z],h)=>[x,vyskaMola(b,x,z)+h,z];
    for(let i=0;i<b.p.length;i++){
      const a=b.p[i],d=b.p[(i+1)%b.p.length],len=vzd(a,d);
      const bok=b.rampa?-.51:-.29;
      ctyrka(q(a,0),q(d,0),q(d,bok),q(a,bok),b.rampa?0x696b69:0x5e4937);
      if(detail && len>3){
        const n=Math.ceil(len/6.4);
        for(let l=0;l<n;l++){
          const p=mez(a,d,(l+.5)/n);
          tyc(p,-5,.27,.11,0x574535,vyskaMola(b,...p));
        }
      }
    }
  }
  for(const b of arealy) {
    if(zbyva<=0)break;
    terasa=b.terasa;
    const od=pozice();
    if(b.typ==='molo')molo(b);
    else if(b.typ==='tribuna')tribuna(b,detail,ctyrka,teren);
    else {
      const a=b.osa,s=a?.sport;
      const asfalt=b.typ==='parking',draha=b.typ==='track';
      const trava=!asfalt && !draha && (['grass','artificial_turf'].includes(b.povrch)||
        ['soccer','football','cricket','rugby','baseball','american_football'].includes(s));
      const [sypky,puda]=asfalt && jeSypky(b.povrch) ? barvaUlice(b.povrch,0xae9e87,-79) : [];
      const c=puda??barvy[b.povrch]??(asfalt?0x636468:draha?0xa75340:trava?0x528845:
        b.typ==='playground'?0xb69a72:s==='athletics'?0xb85d44:s==='skateboard'?0xa09d91:s==='basketball'?0x966451:s==='tennis'?0x458481:0x708d6c);
      const h=terasa!=null?.056:asfalt?.025:draha?.036:b.typ==='playground'?.029:s==='athletics'?.044:s==='multi'?.05:.056;
      if(terasa!=null) {
        const horni=([x,z])=>[x,terasa+h,z],dolni=([x,z])=>[x,teren(x,z)-.12,z];
        for(let i=0;i<b.p.length;i++) {
          const a=b.p[i],u=b.p[(i+1)%b.p.length],n=Math.ceil(vzd(a,u)/1.8);
          for(let j=0;j<n;j++){
            const p=mez(a,u,j/n),q=mez(a,u,(j+1)/n);
            ctyrka(horni(p),horni(q),dolni(q),dolni(p),0x897d6d,-6,[0,1.8,1.8,0]);
          }
        }
      }
      const zacatek=pozice()*3;
      trojuhelniky(b,p=>povrch(p,h,c,trava&&a?-73:sypky??(asfalt?-90:-1),a));
      vrstvy.push([zacatek,pozice()*3,b.vrstva||1]);
      const znacky=pozice()*3;
      if(b.typ==='pitch')lajny(b,detail,{cara,tyc,sit});
      if(draha && detail && (!s||s==='running'||s==='athletics')) {
        drahy(b,cara);
      }
      if(pozice()*3>znacky)vrstvy.push([znacky,pozice()*3,12+(b.vrstva||1)]);
    }
    if(pozice()>od)predmety.push({druh:'areal',typ:b.typ,sport:b.osa?.sport,zapsano:!!b.sport,od,do:pozice()});
  }
  terasa=undefined;
  for(const a of mista||[]){
    if(zbyva<=0)break;
    const od=pozice();
    const pohyb=postavMisto(a,detail,ctyrka,pozice);
    if(pozice()>od)predmety.push({druh:'misto',typ:a.druh,odhad:a.odhad,h:a.h,pohyb,od,do:pozice()});
  }
  const cary=pozice()*3;
  // Na hlíně ani na štěrku se stání nemalují.
  if(detail)for(const {x,z,dx,dz,sypke} of stani) {
    if(sypke) continue;
    const m=(u,v)=>[x+dx*u-dz*v,z+dz*u+dx*v];
    for(const i of [-1.285,1.285])cara(m(-2.48,i),m(2.5,i),.078,0xe2dfcc,.054);
    cara(m(2.45,-1.28),m(2.45,1.28),.09,0xe2dfcc,.054);
  }
  if(pozice()*3>cary)vrstvy.push([cary,pozice()*3,12]);
  for(const b of oploceni) {
    if(zbyva<=0)break;
    const od=pozice(),{a,b:k,y0,y1,druh,h}=b,d=vzd(a,k);
    const zed=['wall','city_wall','retaining_wall'].includes(druh),drevo=druh==='latky',ker=druh==='hedge';
    const c=ker?0x426137:b.material==='brick'?0x9b624b:zed?0xa19588:drevo?0x89654b:druh==='mriz'?0x304541:0x50625e;
    const kolik=Math.ceil(d/2.65);
    const p=(u,v,r=0)=>[a[0]+(k[0]-a[0])*u+(k[1]-a[1])*r/d,y0+(y1-y0)*u+v,a[1]+(k[1]-a[1])*u-(k[0]-a[0])*r/d];
    if(zed || ker) {
      const r=ker?.26:.15;
      const naZdi=b.malba?-94:b.material==='concrete'?-95:0;
      const kod=ker?-75:naZdi?[naZdi-.38,naZdi-.38,naZdi+.38,naZdi+.38]:-6;
      const u=b.prubeh||0;
      for(const s of [-r,r])ctyrka(p(0,-.17,s),p(1,-.17,s),p(1,h,s),p(0,h,s),c,kod,[u,u+d,u+d,u]);
      ctyrka(p(0,h,-r),p(1,h,-r),p(1,h,r),p(0,h,r),ker?0x537745:0xb1a699,ker?-75:-1);
      if(detail)for(const t of [0,1])if(!(t?b.dalsi:b.navazuje))ctyrka(p(t,-.17,-r),p(t,-.17,r),p(t,h,r),p(t,h,-r),c);
    }else{
      const podstavec=b.podmurovka && b.podmurovka!=='no'?Math.min(.46,h*.294):0;
      if(podstavec){
        const r=.108,zed=b.podmurovka==='brick'?0xa96551:0xa59c90;
        for(const s of [-r,r])ctyrka(p(0,-.15,s),p(1,-.15,s),p(1,podstavec,s),p(0,podstavec,s),zed,-6,[0,d,d,0]);
        ctyrka(p(0,podstavec,-r),p(1,podstavec,-r),p(1,podstavec,r),p(0,podstavec,r),0xc0bcb2);
      }
      if(detail && druh!=='railing'){
        const v=podstavec+.031;
        ctyrka(p(0,v),p(1,v),p(1,h),p(0,h),c,drevo?-71:druh==='mriz'?-81:-72,[0,d,d,0]);
      }
      const posun=drevo?.036:.007;
      for(const v of (detail?[h-.06,h*.44]:[h-.06]))ctyrka(p(0,v-.045,posun),p(1,v-.045,posun),p(1,v+.02,posun),p(0,v+.02,posun),c);
      for(let i=b.navazuje?1:0;i<=kolik;i++)tyc(mez(a,k,i/kolik),-.11,h+.04,podstavec?.083:.049,podstavec?0x877b69:c,y0+(y1-y0)*i/kolik);
    }
    // U skutečného otvoru končí linie dvěma silnějšími sloupky.
    // Nedoplňujeme zavřené křídlo brány ani žádnou další kolizi.
    if(detail && (b.brana0 || b.brana1)){
      const r=(zed || ker) ? .192 : .109,v=h+.18;
      for(const i of [0,1])if(i?b.brana1:b.brana0){
        const l=i-r/d,t=i+r/d;
        for(const s of [-r,r])ctyrka(p(l,-.12,s),p(t,-.12,s),p(t,v,s),p(l,v,s),c);
        for(const k of [l,t])ctyrka(p(k,-.12,-r),p(k,-.12,r),p(k,v,r),p(k,v,-r),c);
        ctyrka(p(l,v,-r),p(t,v,-r),p(t,v,r),p(l,v,r),0xc0b7ad);
      }
    }
    predmety.push({druh:'plot',typ:druh,odhad:b.odhad,malba:b.malba,od,do:pozice()});
  }
}
