// Nezávislé snímky z téhož místa. Kontrolní kamera nevstupuje do
// řešení ostatních kamer. Výstup uvádí zvlášť shodu s původním snímkem
// a shodu po jeho samostatné kalibraci. Bez sítě a vykreslovače.
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { kalibruj } from '../assets/planeta/fotokalibrace.js';
import { srovnejKamery } from '../assets/planeta/fotobody.js';
import { vyberKamery } from '../assets/planeta/fotopary.js';

function prusecik(k,x,z,domy) {
  let nej=84;
  for(const d of domy) for(let j=d.p.length-1,i=0;i<d.p.length;j=i++) {
    const [a,b]=d.p[j],dx=d.p[i][0]-a,dz=d.p[i][1]-b;
    const det=x*dz-z*dx;
    if(Math.abs(det)<.001)continue;
    const t=((a-k.x)*dz-(b-k.z)*dx)/det;
    const u=((a-k.x)*z-(b-k.z)*x)/det;
    if(t>0&&t<nej&&u>=0&&u<=1)nej=t;
  }
  return nej;
}

function sloupec(k,x,z,domy) {
  const a=x-k.x,b=z-k.z,d=Math.hypot(a,b);
  if(d<5||d>54)return;
  const r=Math.atan2(a,-b)-k.smer;
  const theta=Math.atan2(Math.sin(r),Math.cos(r));
  if(Math.abs(theta)>.487*k.zaber || Math.abs(d-prusecik(k,a/d,b/d,domy))>.45)return;
  const pano=k.zaber>6,f=2*Math.tan(k.zaber/2),oko=k.oko??(pano?2.25:1.65);
  const u=pano?theta/k.zaber:Math.tan(theta)/f;
  return {x:(.5+u)*k.sirka-.5, y:v=>k.vyska*(.5-(pano?Math.atan2(v-oko,d)/Math.PI:(v-oko)/(d*Math.cos(theta)*f*k.pomer)))-.5};
}

function jas(k,x,y) {
  const u=Math.floor(x),v=Math.floor(y),d=k.detail,i=(u+v*k.sirka)*4;
  if(u<1 || u>=k.sirka-2 || v<1 || v>=k.vyska-2 || !d[i+3])return;
  const j=p=>(d[p]+2*d[p+1]+d[p+2])/4;
  const r=p=>j(p)*(1+u-x)+j(p+4)*(x-u);
  return r(i)*(1+v-y)+r(i+4*k.sirka)*(y-v);
}

// Každý pruh stěny měříme na stejných bodech před i po úpravě, bez
// dodatečného posouvání okna a bez odhadů výšek měřených budov.
function radek(k,k2,v,po,domy) {
  const pano=k.zaber>6,f=2*Math.tan(k.zaber/2);
  const skore=[];
  let a=[],b=[],c=[],d=[];
  function uloz() {
    if(a.length>=55) {
      const prumer=s=>s.reduce((x,y)=>x+y,0)/s.length;
      function korelace(u,v) {
        const ma=prumer(u),mb=prumer(v);
        let aa=0,bb=0,ab=0;
        for(let i=0;i<u.length;i++){
          const x=u[i]-ma,y=v[i]-mb;
          aa+=x*x;bb+=y*y;ab+=x*y;
        }
        return {r:ab/Math.sqrt(Math.max(1,aa)*Math.max(u.length,bb)),rozptyl:aa/u.length};
      }
      const pred=korelace(a,b);
      if(pred.rozptyl>200)skore.push([pred.r,korelace(a,c).r,korelace(d,c).r,a.length]);
    }
    a=[];b=[];c=[];d=[];
  }
  for(let i=0;i<k.sirka;i+=2){
    if(i%36===0)uloz();
    const u=(i+.5)/k.sirka-.5, t=k.smer+(pano?u*k.zaber:Math.atan(u*f));
    const dx=Math.sin(t),dz=-Math.cos(t);
    const vzd=prusecik(k,dx,dz,domy);
    if(vzd>54 || vzd<5)continue;
    const x=k.x+dx*vzd,z=k.z+dz*vzd;
    const A=sloupec(k,x,z,domy),B=sloupec(v,x,z,domy),C=sloupec(po,x,z,domy),D=sloupec(k2,x,z,domy);
    if(!A||!B||!C||!D)continue;
    for(let j=1.65;j<=7.5;j+=.55) {
      const l=jas(k,A.x,A.y(j)),r=jas(v,B.x,B.y(j)),s=jas(po,C.x,C.y(j));
      const o=jas(k2,D.x,D.y(j));
      if(l!=null && r!=null && s!=null && o!=null){a.push(l);b.push(r);c.push(s);d.push(o);}
    }
  }
  uloz();
  return skore;
}

export function zmer(data,fotky,kontrola) {
  const snimky=vyberKamery(fotky,data.podrobneFoto?24:7);
  if(kontrola.some(k=>snimky.some(q=>q.udaje.id===k.udaje.id)))throw Error('Snímek v obou skupinách');
  const kopie=snimky.map(k=>({...k})),profil={};
  const t=performance.now();
  kalibruj(data,kopie,profil);
  srovnejKamery(data,kopie,profil);
  const cas=Math.round(performance.now()-t);
  const hodnoty=[];
  let vsech=0;
  const pary=[];
  for(const k of kontrola) {
    const k2={...k};
    kalibruj(data,[k2],{});
    const domy=data.buildings.filter(b=>!b.spodek&&!b.kamen&&b.p.some(([x,z])=>Math.hypot(x-k.x,z-k.z)<112));
    for(let i=0;i<snimky.length;i++) {
      const a=snimky[i],b=kopie[i];
      if(Math.hypot(a.x-k.x,a.z-k.z)>38) continue;
      const skore=radek(k,k2,a,b,domy);
      if(!skore.length)continue;
      vsech++;
      if(!b.kalibrace)continue;
      const prumer=j=>skore.reduce((s,p)=>s+p[j],0)/skore.length;
      hodnoty.push(...skore);
      pary.push({id:a.udaje.id,kontrola:k.udaje.id,pruhu:skore.length,
        pred:prumer(0),po:prumer(1),oddelene:prumer(2)});
    }
  }
  const prumer=i=>hodnoty.length?hodnoty.reduce((s,v)=>s+v[i],0)/hodnoty.length:null;
  const zmeny=j=>({lepsi:pary.filter(p=>p[j]>p.pred+.01).length,
    horsi:pary.filter(p=>p[j]<p.pred-.01).length});
  return {...profil.snimky.kalibrace,cas,vsech,pocet:pary.length,...zmeny('po'),
    samostatne:zmeny('oddelene'),pruhu:hodnoty.length,bodu:hodnoty.reduce((s,v)=>s+v[3],0),
    pred:prumer(0),po:prumer(1),oddelene:prumer(2),pary};
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  for(const f of process.argv.slice(2)){
    const {data,fotky,kontrola}=JSON.parse(await readFile(f,'utf8'));
    for(const k of [...fotky,...kontrola]){
      const raw=typeof k.detail==='string'?Buffer.from(k.detail,'base64'):k.detail;
      k.detail=new Uint8ClampedArray(raw);
      if(k.detail.length!==512*320*4)throw Error('Chybí rastr fotky');
    }
    console.log(JSON.stringify({misto:basename(f),...zmer(data,fotky,kontrola)}));
  }
}
