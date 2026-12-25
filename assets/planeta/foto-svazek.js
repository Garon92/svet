// Společné vyrovnání kamer a 3D bodů. Optimalizujeme polohu a azimut
// narovnaných kamer. Náklon už určila kalibrace podle delších svislic.
// Souřadnice Y je zde, na rozdíl od předávaných fotobodů, nad počátkem mapy.
import { omez } from './prostor.js?v=ee586d93';
import { paprsek, zpresniBod } from './foto-paprsek.js?v=ee586d93';

const pi=Math.PI;
const cm=x=>Math.round(x*1000)/1000;
const oko=k=>k.oko??(k.zaber>6?2.25:1.65);

// Derivace souřadnic v pixelech podle polohy bodu a azimutu.
// Derivace podle polohy kamery mají opačné znaménko. U panoramatu
// bereme změnu po kratším oblouku i při přechodu přes šev.
export function linearizuj(k,p,b){
  const x=p.x-k.x,y=p.y-k.y,z=p.z-k.z;
  const r=x*x+z*z,w=k.sirka,h=k.vyska;
  if(!(r>2.56 && r<6400))return;
  if(k.zaber>6){
    const u=(Math.atan2(x,-z)-k.smer)/(2*pi)-b.u+.5,d=Math.sqrt(r);
    const f=w/(2*pi),a=h/(pi*(r+y*y)),l=a*y/d;
    return {u:(u-Math.round(u))*w,v:h*(.5-b.v-Math.atan2(y,d)/pi),
      a:[-z*f/r,0,x*f/r,-f],b:[l*x,-a*d,l*z,0]};
  }
  const c=Math.cos(k.smer),s=Math.sin(k.smer),d=x*s-z*c,t=x*c+z*s;
  if(d<1)return;
  const f=2*Math.tan(k.zaber/2),fx=w/f/d,fy=h/(f*k.pomer*d);
  const a=fx/d,l=fy*y/d;
  return {u:(.5-b.u)*w+t*fx,v:(.5-b.v)*h-y*fy,
    a:[-z*a,0,x*a,-r*a],b:[l*s,-fy,-l*c,l*t]};
}

// Inverze symetrického bloku 3×3. Před vyřazením bodu je na diagonále
// tlumení, které omezuje posun i při téměř souběžných paprscích.
function inverze(m){
  const [a,b,c,d,e,f]=m;
  const u=d*f-e*e,v=c*e-b*f,w=b*e-c*d;
  const det=a*u+b*v+c*w;
  if(!(det>1e-12))return;
  return [u/det,v/det,w/det,(a*f-c*c)/det,(b*c-a*e)/det,(a*d-b*b)/det];
}
function nasob([a,b,c,d,e,f],[x,y,z]){
  return [a*x+b*y+c*z,b*x+d*y+e*z,c*x+e*y+f*z];
}
const soucin=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

// Choleského rozklad redukované soustavy pro nejvýše několik desítek kamer.
function res(m,b){
  const n=b.length;
  for(let i=0;i<n;i++){
    for(let j=0;j<=i;j++){
      let s=m[i*n+j];
      for(let k=0;k<j;k++)s-=m[i*n+k]*m[j*n+k];
      if(i===j){
        if(!(s>1e-10))return;
        m[i*n+i]=Math.sqrt(s);
      }else m[i*n+j]=s/m[j*n+j];
    }
    for(let j=0;j<i;j++)b[i]-=m[i*n+j]*b[j];
    b[i]/=m[i*n+i];
  }
  for(let i=n-1;i>=0;i--){
    for(let j=i+1;j<n;j++)b[i]-=m[j*n+i]*b[j];
    b[i]/=m[i*n+i];
  }
  return b;
}

const parametry=['x','y','z','smer'];
function iterace(kamery,stopy){
  const n=kamery.length*4,M=new Float64Array(n*n),B=new Float64Array(n);
  for(const k of kamery){
    for(let i=0;i<4;i++){
      const j=k.index+i,p=parametry[i],v=k.vahy[i];
      M[j*n+j]=v;
      B[j]=(k.puvodni[p]-k[p])*v;
    }
  }
  const dopln=[];
  let cena=0;
  for(const t of stopy){
    const vazby=[],m=[.15,0,0,.15,0,.15],b=[0,0,0];
    for(const [k,o] of t.poz){
      const g=linearizuj(k,t.bod,o);
      if(!g)return;
      const d=Math.hypot(g.u,g.v);
      const vaha=t.vaha*Math.min(1,1.8/d);
      cena+=t.vaha*(d<=1.8?d*d:3.6*(d-.9));
      const J=[[0,0,0],[0,0,0],[0,0,0],[0,0,0]];
      for(const [r,Jp] of [[g.u,g.a],[g.v,g.b]]){
        const Jk=[-Jp[0],-Jp[1],-Jp[2],Jp[3]];
        let h=0;
        for(let i=0;i<3;i++){
          b[i]-=vaha*r*Jp[i];
          for(let j=i;j<3;j++)m[h++]+=vaha*Jp[i]*Jp[j];
        }
        // Blok kamery a její vazby na tento bod.
        if(k.index===undefined)continue;
        for(let i=0;i<4;i++){
          const a=k.index+i,wi=Jk[i]*vaha;
          B[a]-=wi*r;
          for(let j=0;j<4;j++)M[a*n+k.index+j]+=wi*Jk[j];
          for(let j=0;j<3;j++)J[i][j]+=wi*Jp[j];
        }
      }
      if(k.index!==undefined)vazby.push({k,J});
    }
    // Schurův doplněk. Velikost hlavní matice nezávisí na počtu bodů.
    const inv=inverze(m);
    if(!inv)return;
    for(const v of vazby)for(let i=0;i<4;i++){
      const a=v.k.index+i,r=nasob(inv,v.J[i]);
      B[a]-=soucin(r,b);
      for(const u of vazby)for(let j=0;j<4;j++)M[a*n+u.k.index+j]-=soucin(r,u.J[j]);
    }
    dopln.push({t,inv,b,vazby});
  }
  const krok=res(M,B);
  if(!krok)return;
  let maximum=0;
  // Posun vůči kalibrované poloze omezíme ještě před dopočtem bodů.
  for(const k of kamery){
    for(let i=0;i<4;i++){
      const j=k.index+i,p=parametry[i],puv=k.puvodni[p];
      const q=omez(k[p]+krok[j]-puv,-k.meze[i],k.meze[i]);
      krok[j]=puv+q-k[p];k[p]+=krok[j];
      maximum=Math.max(maximum,Math.abs(krok[j])*(i===3?25:1));
    }
  }
  for(const {t,inv,b,vazby} of dopln){
    for(const {k,J} of vazby){
      for(let i=0;i<4;i++)for(let j=0;j<3;j++)b[j]-=J[i][j]*krok[k.index+i];
    }
    const [x,y,z]=nasob(inv,b);
    t.bod.x+=x;t.bod.y+=y;t.bod.z+=z;
  }
  return {maximum,cena};
}

function odchylka(stopy,pred){
  let s=0,n=0;
  for(const t of stopy){
    const poz=t.poz.map(([k,o])=>{
      const v=pred?k.puvodni:k;
      return [v,{...o,paprsek:{y:v.y}}];
    });
    const q=zpresniBod(t.puvodni,poz);
    if(!q)return Infinity;
    for(const d of q.odchylky){s+=Math.min(6,d);n++}
  }
  return s/Math.max(1,n);
}

// Jedna pětina stop pro kontrolu zůstává stranou. Znovu odhadneme
// jejich polohu se starými a s opravenými kamerami. Když nové kamery
// lépe vysvětlí pouze body použité pro výpočet, úpravu zahodíme.
export function vyrovnejSvazek(body,zem,profil){
  const vystup={kamery:0,body:0,kontrolnich:0,pred:null,po:null,kontrolaPred:null,kontrolaPo:null};
  if(body.length<10)return vystup;
  const model=new Map(),uceni=[],kontrola=[];
  function ziskej(k){
    if(model.has(k))return model.get(k);
    const puvodni={...k,y:zem(k.x,k.z)+oko(k)};
    const q={...puvodni,zdroj:k,puvodni,pocet:0,policka:new Set()};
    model.set(k,q);return q;
  }
  for(const {bod,poz} of body){
    if(poz.length<2 || ![bod.x,bod.y,bod.z].every(Number.isFinite))continue;
    const t={puvodni:bod,bod:{x:bod.x,y:bod.y,z:bod.z},
      poz:poz.map(([k,o])=>[ziskej(k),o]),vaha:poz.length>=3?1:.64};
    if((uceni.length+kontrola.length)%5===2)kontrola.push(t);
    else{
      uceni.push(t);
      for(const [k,o] of t.poz){
        k.pocet++;k.policka.add(Math.floor(o.u*10)+16*Math.floor(o.v*6));
      }
    }
  }
  const kamery=[];
  // Souřadnice známé z mapy drží měřítko i orientaci společné soustavy.
  for(const k of model.values()){
    if(k.pocet<5 || k.policka.size<3)continue;
    const gps=omez(k.odchylka??3,.1,8);
    const sila=k.kalibrace?.jistota||0;
    const poloha=omez(gps*.12,.04,.205)*(1-.32*sila);
    const smer=.008*(1-.46*sila);
    k.vahy=[1/poloha**2,1/.07**2,1/poloha**2,1/smer**2];
    k.meze=[Math.min(.3,poloha*2),.14,Math.min(.3,poloha*2),.016];
    k.index=4*kamery.length;kamery.push(k);
  }
  if(kamery.length<2 || model.size<3 || model.size>24 || kontrola.length<2)return vystup;
  const maVliv=t=>t.poz.some(([k])=>k.index!==undefined);
  const uprava=uceni.filter(maVliv),overeni=kontrola.filter(maVliv);
  if(uprava.length<8 || overeni.length<2)return vystup;
  vystup.body=uprava.length;vystup.kontrolnich=overeni.length;
  for(let i=0;i<6;i++){
    const vysledek=iterace(kamery,uprava);
    if(!vysledek || !Number.isFinite(vysledek.cena))return vystup;
    if(vysledek.maximum<.0002)break;
  }
  const pred=odchylka(uprava,true),po=odchylka(uprava,false);
  const a=odchylka(overeni,true),b=odchylka(overeni,false);
  if(![pred,po,a,b].every(Number.isFinite))return vystup;
  Object.assign(vystup,{pred:cm(pred),po:cm(po),kontrolaPred:cm(a),kontrolaPo:cm(b)});
  if(!(po<pred*.96 && a-b>.02 && b<a*.97))return vystup;
  const zmeny=[];
  for(const k of kamery){
    const p=k.puvodni,dx=k.x-p.x,dz=k.z-p.z,ds=k.smer-p.smer;
    const y=k.y-zem(k.x,k.z);
    if(!Number.isFinite(y) || Math.abs(y-oko(p))>.26)return vystup;
    zmeny.push({k:k.zdroj,dx,dz,ds,y});
  }
  for(const {k,dx,dz,ds,y} of zmeny){
    k.x+=dx;k.z+=dz;k.smer=(k.smer+ds+2*pi)%(2*pi);k.oko=y;
    const m=profil?.snimky?.kalibrace;
    if(m){
      if(!k.kalibrace)m.upraveno++;
      if(!k.kalibrace?.dx && !k.kalibrace?.dz && (dx||dz))m.poloha++;
      if(!k.kalibrace?.smer && ds)m.smer++;
      if(!k.kalibrace?.shody)m.spolecne++;
    }
    const u=k.kalibrace||{dx:0,dz:0,smer:0,sklon:0,otoceni:0,hrany:0,shody:0,
      svislice:0,jistota:.34,jenSvazek:true};
    k.kalibrace={...u,dx:u.dx+dx,dz:u.dz+dz,smer:u.smer+ds,shody:u.shody+1,svazek:true};
  }
  // Zachovat konzistenci s následnou triangulací a výškou terénu.
  for(const {poz} of body)for(const [k,o] of poz)o.paprsek=paprsek(k,o.u,o.v,zem(k.x,k.z));
  vystup.kamery=kamery.length;
  return vystup;
}
