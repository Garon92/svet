// Pes patří jedinému člověku. Aktualizuje se pouze tehdy, když vidíme
// i chovatele. Vzdálenost, krok a vodítko se počítají ve stejných metrech.
import { omez } from './prostor.js?v=0e2abc97';

export function venci(o) {
  if(!(o.rychlost>0) || (o.typ!=='cesta' && o.typ!=='vylet')) return false;
  const u=o.trasa;
  if(u.prechod || u.vozovka || u.most && !u.pesi || !u.plaz && u.w<1.6 || u.trida==='primary') return false;
  const vyber=(o.barva*541.76)%1;
  return vyber<(u.trida==='path' ? .26 : .178);
}

function misto(o,p,t,cesta,budova,prujezd) {
  const x=o.x,z=o.z,dx=o.dx,dz=o.dz;
  const u=o.trasa, ulice=!u.plaz && !u.pesi && (u.silnice || u.w>=5);
  const rychlost=o.rychlost*o.tempo;
  const faze=1.44*t+o.barva*34;
  const daleko=1.05+.19*Math.sin(faze)+.18*o.krok;
  const strana=.476+.153*Math.cos(faze*.766);
  for(let i=0;i<6;i++) {
    // Na úzkém chodníku pes pokračuje před člověkem. Zůstává
    // na chodníku i při změně směru a nesestoupí mezi jedoucí auta.
    const d=i<2 ? daleko : i<4 ? .88 : .7;
    const k=i===0 ? strana : i===1 ? .085 : i===2 ? .27 : i===3 ? -.21 : i===4 ? .51 : -.51;
    const a=x+d*dx-k*dz, b=z+d*dz+k*dx;
    if(ulice && Math.abs(o.pruh+o.bok+k)<o.meze[0]+.04) continue;
    if(!ulice && !u.plaz && u.w<3.6 && Math.abs(o.pruh+o.bok+k)>u.w*.5-.16) continue;
    if(!p.leti && Math.abs(p.y-o.y)<1.9 && (a-p.x)**2+(b-p.z)**2<.88**2) continue;
    if(o.most && Math.abs(o.pruh+o.bok+k)>u.w*.5-.4) continue;
    const h=cesta(a,b,o.most);
    if(h<.05 || Math.abs(h-o.y)>.423 || budova(a,b,h,.81)>h || !prujezd(a,b,h,o)) continue;
    const pes=o.pes;
    const dt=t-pes.cas;
    const plynule=dt>0 && dt<.45;
    const puvodniX=pes.x, puvodniZ=pes.z;
    const posun=Math.hypot(a-puvodniX,b-puvodniZ);
    const pomer=plynule && posun>0 ? Math.min(1,dt*(1.84+rychlost)/posun) : 1;
    const uhel=.114*Math.sin(faze)+.164*Math.cos(faze*1.41)*(1-o.krok);
    pes.cas=t;
    pes.x=plynule ? puvodniX+(a-puvodniX)*pomer : a;
    pes.z=plynule ? puvodniZ+(b-puvodniZ)*pomer : b;
    pes.dx=dx*Math.cos(uhel)-dz*Math.sin(uhel);
    pes.dz=dz*Math.cos(uhel)+dx*Math.sin(uhel);
    pes.most=o.most;
    pes.y=cesta(pes.x,pes.z,pes.most);
    const krok=plynule ? posun*pomer : 0;
    pes.krok=plynule ? omez(krok/dt,0,1) : o.krok;
    pes.faze=plynule ? pes.faze+krok/(.117*pes.velikost) : o.ujeto/(.117*pes.velikost);
    pes.dalka=(p.x-pes.x)**2+(p.z-pes.z)**2;
    return true;
  }
  return false;
}

export function prochazka(o,p,t,sit,matice,stiny,cesta,budova,prujezd,zvuky) {
  if(!sit || sit.count>=sit.instanceMatrix.count || o.dalka>68**2) return;
  o.pes ||= {typ:'pes',barva:(o.barva*421.3)%1,velikost:.741+.373*((o.barva*21)%1)};
  if(!misto(o,p,t,cesta,budova,prujezd)) return;
  const pes=o.pes;
  const {x,y,z,dx,dz,velikost}=pes;
  const vp=cesta(x+dx*.27,z+dz*.27,o.most), vz=cesta(x-dx*.27,z-dz*.27,o.most);
  if(Math.abs(vp-vz)>.364 || Math.min(vp,vz)<=0 || budova(x+dx*.325,z+dz*.325,y,.81)>y) return;
  const sklon=Math.atan2(vp-vz,.54);
  stiny?.pridej(pes,y,vp,vz,.27,velikost);
  matice.position.set(x,y,z);
  matice.rotation.set(sklon,Math.atan2(-dx,-dz),0,'YXZ');
  matice.scale.setScalar(velikost);
  matice.updateMatrix();
  sit.setMatrixAt(sit.count,matice.matrix);
  // Poloha pravé ruky odpovídá úhlům lokte a ramene v postavCloveka.
  const smer=Math.atan2(o.dx,-o.dz)+(o.uhyb||0);
  const a=Math.sin(smer), b=Math.cos(smer);
  const d=.226*o.velikost, k=.282*o.velikost;
  const u=o.x+b*d+a*k-x, v=o.z+a*d-b*k-z, h=o.y+.989*o.velikost-y;
  const sx=(dx*v-dz*u)/velikost, sy=h/velikost, sz=-(dx*u+dz*v)/velikost;
  const c=Math.cos(sklon),s=Math.sin(sklon);
  const vule=omez(1.7-Math.hypot(u,v),.142,.725);
  const attr=sit.geometry.attributes;
  attr.provozZ.setXYZW(sit.count,sx,c*sy+s*sz,c*sz-s*sy,vule/velikost);
  attr.zivot.setXYZ(sit.count,pes.faze,pes.krok,pes.barva);
  sit.count++;
  zvuky.zdroje.push(pes);
}
