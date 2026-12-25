// Nepravidelná síť stromů v krajině úzký zelený lem u chodníku snadno
// mine. Další kandidáty proto hledáme podél skutečných okrajů ulic.
import { omez, generator, klicMista, losBodu, vPlose } from './prostor.js?v=423d6fd3';
import { BYDLENI, HRISTE, zelen } from './puda.js?v=423d6fd3';
import { rozestupy } from './koruny.js?v=423d6fd3';

export function stromoradi(data,profil,{teren,strecha,uCesty,obsazeno,typ},uloz) {
  if(['tundra','led'].includes(profil.pas))return;
  const {size:n,step,koruna,nizkaKoruna,rgb,spawn}=data;
  if(!koruna && !rgb && !profil.ulicniZelen)return;
  const c=(n*n-1)/2, misto=rozestupy(),tropy=profil.pas==='tropy';
  let pocet=0,zKorun=0;
  const zakaz=(x,z,h)=>{
    if(h<.24 || h+data.waterLevel>profil.hranice || uCesty(x,z,.49) || obsazeno?.(x,z) ||
       Math.hypot(x-spawn[0],z-spawn[1])<3 || vPlose(data.bezStromu,x,z))return true;
    if(strecha(x,z)>h)return true;
    for(const d of [-.85,.85])if(strecha(x+d,z)>h+1 || strecha(x,z+d)>h+1)return true;
    return false;
  };
  function kandidati(x,z,dx,dz,t,rng) {
    // Strom může mít korunu nad vozovkou nebo za plotem, kmen ne.
    let nej,body=0;
    const krajnice=t.w>=5.2?[.91,2.72,4.74,7.32,10.3,12.7]:[.91,2.72,4.74];
    for(const strana of krajnice){
      const r=t.w*.5+strana,px=x+dx*r,pz=z+dz*r;
      if(Math.max(Math.abs(px),Math.abs(pz))>1278)continue;
      const kod=typ(px,pz);
      if(strana>5 && (kod===50||kod===102))continue;
      if(kod && kod!==10 && kod!==30 && kod!==50 && kod!==102 && kod!==40)continue;
      const k=c+Math.round(px/step)+n*Math.round(pz/step);
      if(data.uziti?.[k]===HRISTE)continue;
      const m=koruna?.(px,pz);
      const h=teren(px,pz);
      if(h<.3 || Math.abs(h-teren(x,z))>1.3+.32*strana)continue;
      // Souvislý les dostane vlastní síť. Na kraji města hledáme
      // obydlené okolí i u chodníku, jehož povrch je v mapě zelený.
      const mesto=kod===50 || kod===102 || data.uziti?.[k]===BYDLENI;
      if(!mesto && !(m>=3))continue;
      if(kod===10 && !mesto && koruna(px+dx*9,pz+dz*9)>5 &&
         !(strecha(px+dx*15,pz+dz*15)>h))continue;
      let vyska=m||0, pocet=m>2?1:0,nizke=0;
      if(koruna) {
        const zmer=nizkaKoruna||koruna;
        for(let i=0;i<6;i++) {
          const s=i<4?i<2?dx:-dx:i===4?dz:-dz;
          const q=i<4?i<2?dz:-dz:i===4?-dx:dx;
          const rozptyl=i<4?(i%2?1:-1)*1.49:0;
          const vzorek=zmer(px+s*2.22+dz*rozptyl,pz+q*2.22-dx*rozptyl);
          if(vzorek>=3){vyska=Math.max(vyska,vzorek);pocet++;}
          else if(vzorek>=1)nizke++;
        }
      }
      const dolozene=pocet>=2 && vyska>=4 || pocet>=4;
      if(strana>5 && (pocet<4 || !(m>=4)))continue;
      if(!mesto && (pocet<3 || vyska<5))continue;
      if(!dolozene && kod===102)continue;
      if(!dolozene && !nizke && m!=null)continue;
      if(!dolozene) {
        const ton=zelen(rgb?.[k]);
        const foto=profil.ulicniZelen?.some(b=>b.podil>.22 && Math.hypot(b.x-px,b.z-pz)<56);
        if(!(foto && nizke>=2 || m==null && ton>.67 && kod!==50))continue;
      }
      const skore=vyska*.75+Math.min(pocet,4)+nizke*.24-.19*strana;
      if(skore<=body || zakaz(px,pz,h))continue;
      nej={x:px,z:pz,h,vyska,dolozene,pocet};body=skore;
    }
    if(!nej || !nej.dolozene && rng()>.47)return;
    const vyska=nej.dolozene?omez(nej.vyska*(tropy?1.22:1.1),tropy?6.6:4.7,19):6.5+3.5*rng();
    const r=omez(.27*vyska,2.94,4.65);
    if(!misto(nej.x,nej.z,r))return;
    if(uloz(nej.x,nej.h,nej.z,vyska,rng()*6.28,rng())===false)return;
    if(nej.dolozene)zKorun++;
    pocet++;
  }
  for(const t of data.roads||[]) {
    if(t.most || t.koleje || t.tunel || t.povrch==='unpaved' || t.zakaz ||
       t.trida==='motorway' || t.trida==='track' || t.podtrida==='parking_aisle' ||
       t.w<3.1 || t.trida==='path' && t.podtrida!=='pedestrian')continue;
    const rng=generator(['stromoradi',...(t.kotva || [klicMista(data,...t.p[0])])]);
    const krok=t.w>=7?10.2:8.45;
    let s=krok*(.25+rng()*.49);
    for(let i=1;i<t.p.length;i++) {
      const [x,z]=t.p[i-1],[u,v]=t.p[i],l=Math.hypot(u-x,v-z);
      if(l<.05)continue;
      const dx=(u-x)/l,dz=(v-z)/l;
      for(;s<l;s+=krok)for(const str of [-1,1])kandidati(x+dx*s,z+dz*s,dz*str,-dx*str,t,rng);
      s-=l;
    }
  }
  // Náměstí a pěší zóny mají často jen plošný obrys bez jediné
  // osy cesty. Na dlažbě vyžadujeme sousední nenulové výšky koruny.
  if(koruna){
    const [posunI,posunJ]=(data.posunSveta||[0,0]).map(v=>v/step);
    for(let k=0;k<data.kod.length;k++) {
      const dlazba=data.kod[k]===102;
      if(!dlazba && data.kod[k]!==30 && data.kod[k]!==50)continue;
      if(data.uziti?.[k]===HRISTE)continue;
      const x=(k%n-(n-1)/2)*step,z=(Math.floor(k/n)-(n-1)/2)*step;
      for(const dx of [-2,2])for(const dz of [-2,2]){
        const a=x+dx,b=z+dz,y=koruna(a,b), i=2*(k%n+posunI)+(dx>0), j=2*(Math.floor(k/n)+posunJ)+(dz>0);
        if(!(y>=(dlazba?3:5)) || Math.max(Math.abs(a),Math.abs(b))>1277)continue;
        const h=teren(a,b);
        if(zakaz(a,b,h))continue;
        let opora=0,v=y;
        for(const m of [-2.4,2.4]) {
          const u=koruna(a+m,b),w=koruna(a,b+m);
          if(u>=3){opora++;v=Math.max(v,u);}
          if(w>=3){opora++;v=Math.max(v,w);}
        }
        if(opora<2 || !dlazba && opora<3 && v<10)continue;
        if(!dlazba && koruna(a+4,b)>v+1 || !dlazba && koruna(a,b+4)>v+1)continue;
        if(!misto(a,b,omez(v*.31,2.85,4.2)))continue;
        if(uloz(a,h,b,omez(v*1.09,4.8,20),losBodu(i,j,5)*6.28,losBodu(i,j,6))===false)continue;
        pocet++;zKorun++;
      }
    }
  }
  if(pocet){
    (profil.dalsiStromy??={})[8]='listnac';
    if(data.meta)Object.assign(data.meta,{aleje:pocet,alejeKoruny:zKorun});
  }
}
