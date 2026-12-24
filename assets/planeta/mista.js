import { meze, vBudove, omez } from './prostor.js?v=b0e06344';
import { hracky, dotykHracek, doplnHriste } from './detska-hriste.js?v=b0e06344';
import { misto, osy } from './sport.js?v=b0e06344';

const velikosti={...hracky,stanek:[3.1,2.35],stolky:[2.3,2.3],zavora:[4.2,.6],zabrana:[1.85,.56],zahony:[2.4,1.45],
  metro:[4.8,2.94],majak:[5,5],benzin:[16,9],odpad:[2.9,1.14],kolotoc:[9,9],volnyPad:[4.2,4.2],pout:[7,1.1]};
const jeHerni=s=>Object.hasOwn(hracky,s);
const klic=(x,z)=>Math.floor(x/10)*1024+Math.floor(z/10);

function blizkaCesta(a,okoli){
  let nej=24,osa;
  for(const s of okoli(a.x,a.z)){
    if(s.most || !(s.len>0) || s.trasa?.koleje)continue;
    const dx=s.dx/s.len,dz=s.dz/s.len;
    const x=a.x-s.x,z=a.z-s.z;
    const t=omez(x*dx+z*dz,0,s.len),d=Math.hypot(x-dx*t,z-dz*t);
    if(d>=nej)continue;
    const smer=z*dx-x*dz<0?-1:1;
    nej=d;
    osa={dx:dx*smer,dz:dz*smer,w:s.w,r:d-s.w/2,path:s.trida==='path',vzd:d,trasa:s.trasa};
  }
  return osa;
}

function terasa(b,domy,delka=18,odstup=1.78){
  let nej;
  for(const d of domy){
    if(d.x0>b.x || d.x1<b.x || d.z0>b.z || d.z1<b.z || d.podchod || !vBudove(d,b.x,b.z))continue;
    for(let i=0;i<d.p.length;i++){
      const [x,z]=d.p[i],[u,v]=d.p[(i+1)%d.p.length],l=Math.hypot(u-x,v-z);
      if(l<3.1)continue;
      const dx=(u-x)/l,dz=(v-z)/l;
      const k=omez((b.x-x)*dx+(b.z-z)*dz,1.42,l-1.42),px=x+dx*k,pz=z+dz*k;
      const d0=Math.hypot(px-b.x,pz-b.z);
      if(d0>=delka)continue;
      delka=d0;
      const s=vBudove(d,px-dz*.38,pz+dx*.38)?-1:1;
      nej={x:px-s*dz*odstup,z:pz+s*dx*odstup,dx:s*dx,dz:s*dz};
    }
  }
  return nej;
}

// U dlouhých stěn používáme stejné úseky jako ploty. Plný sloup místo
// uzavřeného obvodu dovolí dítěti odejít i při přistání přímo do věže.
function zabrany(pole,a){
  if(!pole || a.odhad)return;
  const zed=(u,v,r,s,h,polomer=0)=>pole.push([...misto(a,u,v),...misto(a,r,s),a.y,a.y,h,polomer]);
  if(a.druh==='zavora')zed(-.47*a.l,0,.47*a.l,0,1.08);
  if(a.druh==='metro' && !a.dvere){
    for(const s of [-1,1])zed(-2.39,1.23*s,2.39,1.23*s,1.21,.06);
    zed(2.32,-1.23,2.32,1.23,1.21,.06);
  }
  if(!a.pudorys)return;
  if(a.druh==='majak'){
    const h=omez(a.h||a.vyska||17,5,106),r=Math.min(5.2,Math.max(1.3,Math.min(a.w*.48,h*.175)));
    zed(0,0,0,0,h*.79,r*.89);
  }
  if(a.druh==='stanek')zed(-a.l*.41,0,a.l*.41,0,2.34,Math.min(a.w*.43,1.16));
  if(a.druh==='benzin'){
    const n=Math.max(1,Math.floor(a.l/6));
    for(let i=0;i<n;i++){
      const u=(i-(n-1)/2)*a.l/n,r=a.w*.216;
      zed(u,-r,u,r,1.87,.33);
      zed(u,-.19,u,.19,omez(a.vyska||5.45,3.8,8.7),.155);
    }
  }
}

// Všechny pozice leží v metrech. Velké objekty z mapy dostávají přednost
// před dopočítanými doplňky. Drobnosti obsadí místo v témže indexu jako stromy.
export function rozmisteniMist(data,domy,ctx,dil,zapis,detska=data.hriste||[]){
  const {teren,voda,strecha,okoli}=ctx;
  const pole=data.mista||[],obsazene=new Map(),pocty={};
  const hraci=[];
  let rezerva=1190,odhad=0,mapa=0;
  function postav(a,obrys){
    if(rezerva<=0 && !a.pudorys && a.druh!=='kolo')return;
    const {druh,x,z}=a;
    const y=teren(x,z);
    if(!Number.isFinite(y) || Math.max(Math.abs(x),Math.abs(z))>1240)return;
    // Slunečník ani stánek nesmí hned po přistání zakrýt výhled.
    if(data.dopad && ['stolky','trh','stanek'].includes(druh) && Math.hypot(x-data.spawn[0],z-data.spawn[1])<9)return;
    const vodni=druh==='majak' || druh==='kolo';
    if(!vodni && !a.pudorys && (y<=0 || voda?.(x,z)>.06))return;
    if(!vodni && !a.pudorys && druh!=='metro' && strecha(x,z)>y+.38)return;
    if(!a.l || !a.w)[a.l,a.w]=velikosti[druh]||[3,3];
    if(!a.dx && !a.dz){a.dx=1;a.dz=0;}
    const r=Math.min(a.l*.47,a.w*.47,5.6);
    const k=klic(x,z),hracka=jeHerni(druh);
    if(!a.pudorys && !vodni)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const b=obsazene.get(k+i*1024+j);
      if(b?.some(q=>hracka && q.hracka?dotykHracek(a,q.hracka):(q.x-x)**2+(q.z-z)**2<(q.r+r)**2))return;
    }
    const p=[];
    let podlaha=y;
    for(const i of [-1,1])for(const j of [i,-i]){
      const bod=misto(a,i*a.l*.481,j*a.w*.48);
      if(obrys && !vBudove(obrys,...bod))return;
      if(druh==='metro' && !a.dvere){
        const h=teren(...bod);
        if(Math.abs(h-y)>.4 || strecha(...bod)>h+.52 || h<=0)return;
        podlaha=Math.max(podlaha,h);
      }
      if(!a.pudorys && !vodni && druh!=='metro'){
        const h=teren(...bod);
        if(h<=0 || strecha(...bod)>h+.52 || Math.abs(h-y)>.18+Math.max(a.w,a.l)*.097)return;
      }
      p.push(bod);
    }
    if(hracka && obrys)for(const d of [0,.5,-.5])for(const t of [-1,1]){
      if(!vBudove(obrys,...misto(a,d*a.l*.5,t*a.w*.5)) || !vBudove(obrys,...misto(a,t*a.l*.5,d*a.w*.5)))return;
    }
    if(!vodni && !a.pudorys && !['zavora','zabrana','benzin','metro'].includes(druh)){
      for(const s of okoli(x,z)){
        if(s.most || !(s.len>0) || (s.trida==='path'||s.trasa?.koleje) && !(hracka && a.odhad))continue;
        const t=omez(((x-s.x)*s.dx+(z-s.z)*s.dz)/s.len**2,0,1);
        const mezera=hracka && a.odhad?Math.hypot(a.l,a.w)*.48:r*.82;
        if(Math.hypot(x-s.x-s.dx*t,z-s.z-s.dz*t)<s.w*.5+mezera)return;
      }
    }
    if(!obsazene.has(k))obsazene.set(k,[]);
    obsazene.get(k).push({x,z,r,hracka:hracka?a:undefined});
    if(hracka)hraci.push(a);
    zapis({p,...meze(p),vybaveni:true});
    // Velké zapsané objekty se drží v obou úrovních detailu. Body dávají
    // pouze místo, ne předpis rozměrů ani jistotu o barvě vybavení.
    a.y=vodni?Math.max(.05,y):y;
    if(druh==='metro' && !a.dvere)a.y=podlaha;
    if(druh==='majak'){
      // Na strmých útesech stojí zázemí majáku na vodorovném soklu.
      // Samotný střed věže nesmí začínat o patro níže, uvnitř soklu.
      for(const d of domy)if(d.vyska<=8 && x>=d.x0 && x<=d.x1 && z>=d.z0 && z<=d.z1 && vBudove(d,x,z)){
        const zaklad=d.y-d.vyska;
        if(zaklad>a.y && zaklad-y<24)a.y=zaklad;
      }
      a.sokl=Math.max(2,a.y-y+.35);
    }
    if(druh==='kolo'){
      const r=a.l*.48,d=Math.min(a.w*.38,r*.106);
      a.paty=[];
      for(const s of [-1,1])for(const j of [-1,1]){
        const [u,v]=misto(a,j*r*.48,d*s*2.7),g=teren(u,v);
        const h=Number.isFinite(g)?Math.max(g,0)-a.y:0;
        a.paty.push(Math.min(h,r*.51));
      }
    }
    zabrany(data.plotoveUseky,a);
    const d=dil(x,z);
    (d.mista??=[]).push(a);
    pocty[druh]=(pocty[druh]||0)+1;
    if(a.odhad)odhad++;else mapa++;
    rezerva--;
    return true;
  }
  function radky(m,druh){
    const osa=m.p && m.p.length<170?osy(m.p):undefined;
    const ulice=blizkaCesta(m,okoli);
    const a=osa||{x:m.x,z:m.z,dx:ulice?.dx||1,dz:ulice?.dz||0,l:druh==='trh'?23:6.4,w:3};
    const trh=druh==='trh',stolek=druh==='stolky';
    const sirka=trh?3.5:stolek?2.84:3.64;
    const n=omez(Math.floor(a.l/sirka),1,trh?28:stolek?6:8);
    const rady=trh && a.w>7.8 || stolek && a.w>6.2?2:1;
    for(let i=0;i<n;i++)for(let j=0;j<rady;j++){
      const [x,z]=misto(a,sirka*(i-(n-1)/2),rady===1?0:(j?1:-1)*2.22);
      const s=rady===2?(j?1:-1):ulice && ulice.dx*a.dx+ulice.dz*a.dz<0?-1:1;
      const l=trh?3.18:stolek?2.4:Math.min(3.55,a.l*.96);
      const w=trh?2.27:stolek?2.3:Math.min(2.42,a.w*.93);
      if(w<.37 || l<.48)continue;
      postav({druh,x,z,dx:s*a.dx,dz:s*a.dz,l,w,poradi:i+j*3,odhad:!osa||trh||stolek},osa&&m.p.length>=4?m:null);
    }
  }
  for(const b of pole){
    if(!Object.hasOwn(velikosti,b.druh) && !['trh','kolo'].includes(b.druh))continue;
    if(['trh','stolky','zahony'].includes(b.druh))continue;
    const a={...b};
    const osa=a.p?.length<160?osy(a.p):undefined;
    const cesta=blizkaCesta(a,okoli);
    if(!a.pudorys && a.druh!=='kolo'){
      if(cesta){
        a.dx=cesta.dx;a.dz=cesta.dz;
        if(a.druh==='zavora'||a.druh==='zabrana'){
          a.dx=-cesta.dz;a.dz=cesta.dx;
          a.l=omez(cesta.w,.96,6.8);a.w=.6;
        }
      }
      if(osa && ['benzin','kolotoc','pisek','pout','stanek'].includes(a.druh)){
        a.dx=osa.dx;a.dz=osa.dz;
        if(a.druh==='kolotoc' || a.druh==='pisek'){
          const r=omez(osa.w,1.3,a.druh==='pisek'?8:17);
          a.w=r;a.l=r;
        }
      }
    }
    if(jeHerni(a.druh) && a.smer!=null){
      a.dx=Math.sin(a.smer*Math.PI/180);a.dz=-Math.cos(a.smer*Math.PI/180);
    }
    if(a.druh==='metro'){
      if(cesta && !cesta.path && cesta.r<-.9)continue;
      if(strecha(a.x,a.z)>teren(a.x,a.z)+.49){
        const okraj=terasa(a,domy,7,.25);
        if(!okraj || strecha(okraj.x,okraj.z)>teren(okraj.x,okraj.z)+.49)continue;
        Object.assign(a,{x:okraj.x,z:okraj.z,dx:okraj.dz,dz:-okraj.dx,dvere:true,l:.58,w:2.79,odhad:true});
      }
    }
    if(postav(a) && a.druh==='zavora' && cesta?.vzd<1.1){
      const t=cesta.trasa;
      if(t?.trida==='service' && !t.zakaz){
        t.zakaz=true;
        if(!t.bezPesich)t.chuzePovolena=true;
      }
    }
  }
  for(const b of pole){
    if(['trh','zahony','stolky'].includes(b.druh))radky(b,b.druh);
    if(b.druh==='terasa' && !pole.some(q=>q.druh==='stolky' && Math.hypot(q.x-b.x,q.z-b.z)<16)){
      const a=terasa(b,domy);
      if(a)postav({...a,druh:'stolky',odhad:true});
      else radky(b,'stolky');
    }
  }
  const cile=doplnHriste(detska,data.bodyHrist,hraci,postav);
  if(data.meta)Object.assign(data.meta,{mista:pocty,mistaOdhad:odhad,mistaMapa:mapa,hristeDeti:cile.length,
    hrackyMapa:hraci.filter(a=>!a.odhad).length,hrackyOdhad:hraci.filter(a=>a.odhad).length});
  return cile;
}
