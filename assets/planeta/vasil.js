// Chrám Vasila Blaženého. Mapa zná každý díl jeho věží, ale ne barvy, takže byl
// celý hnědý, a kopule v ní jsou složené z osmibokých plátků. Barvy a vzory jsou
// podle fotografií z Rudého náměstí. Kopule hra modeluje znovu ve stejné výšce.
import { meze, zMapy } from './prostor.js?v=bfd31c0c';

const chram=[37.623066,55.752485];
const cihla=0xc25a3f, krem=0xeee5d2, zelen=0x3a7a58, zlato=0xd6a53c;
// Posun od prostřední věže na východ a na jih, pata a vrchol kopule, průměr a vzor
const kopule=[
  [12.8,-6.4,28,36.6,9.7,'zavit',0x2f7a4d,0xe9dfb8],
  [6.4,12.4,28,36.6,9.7,'vlny',0xc2392f,0xf1ece2],
  [-5.8,-12.1,28,36.6,9.7,'pruhy',0x2866ac,0xf4f3ee],
  [-13.1,6.9,30,38.6,9.2,'hroty',0xa62c31,0x2c7048],
  [-4.1,10.4,21,26.6,6.4,'hroty',0xd9b23c,0x2f7a4d],
  [11.1,2.6,21,26.6,6.4,'zavit',0x2f7a4d,0xf0eddf],
  [4.2,-10.5,21,26.6,6.4,'hroty',0xa5342f,0x35648a],
  [-11,-2.8,21,26.6,6.4,'sit',0xd98b2b,0x2f7a4d],
  [0,0,54.4,59.8,4.5,'pruhy',zlato,zlato],
];

// Kterou ze dvou barev má kousek kopule. Úhel je podíl kruhu, výška 0 až 1.
export function dilVzoru(druh,podil,vyska) {
  if(druh==='pruhy') return Math.floor(podil*24+1e-6)&1;
  if(druh==='zavit') return Math.floor(podil*24+vyska*5)&1;
  if(druh==='vlny') return Math.floor(vyska*9+Math.abs(podil*12%1-.5)*1.3)&1;
  const a=podil*16+vyska*6, b=podil*16-vyska*6+99;
  if(druh==='sit') return a%1<.34 || b%1<.34 ? 1 : 0;
  return Math.floor(a)+Math.floor(b)&1;
}

export function vymalujVasila(domy,origin) {
  const [x,z]=zMapy(origin,chram);
  if(Math.hypot(x,z)>1250) return;
  const stred=b=>{ const m=meze(b.p); return [(m.x0+m.x1)/2-x,(m.z0+m.z1)/2-z,Math.max(m.x1-m.x0,m.z1-m.z0)]; };
  const nase=[];
  for(const b of domy) {
    const [u,v,s]=stred(b), zvonice=Math.hypot(u-26.8,v-3.4)<4.5;
    if((zvonice || Math.hypot(u,v)<29 && (b.rodicTyp==='church' || b.typ==='church')) && s<40) nase.push([b,u,v,s,zvonice]);
  }
  // Bez podrobných dílů není co malovat.
  if(nase.length<60) return;
  const rodic=nase.find(([b])=>b.rodic)?.[0].rodic, pryc=new Set();
  for(const [b,u,v,s,zvonice] of nase) {
    const dole=b.spodek || 0, vyska=b.h-dole, k=kopule.find(q=>Math.hypot(u-q[0],v-q[1])<1.9);
    if(k && dole>=k[2]-1.1 && b.h>k[2]+.5) {
      // Tenká tyčka nad kopulí je kříž, všechno ostatní nahradí nová kopule.
      if(dole>=k[3]-1 && b.p.length>3) b.omitka=zlato; else pryc.add(b);
      continue;
    }
    // Přístavky se schody mají zelené stanové stříšky, ne báně.
    if(b.vrsek==='cibule' && b.h<20) { delete b.vrsek; Object.assign(b,{tvar:'pyramidal',barvaStrechy:zelen,omitka:krem}); continue; }
    if(b.vrsek==='spice') { b.omitka=cihla; b.barvaStrechy=zvonice ? 0x46584a : 0xb4603f; continue; }
    // Úzké prstence jsou římsy a obloučky, široký spodek je arkáda ochozu.
    b.omitka=vyska<=2.2 && s>3 ? (Math.round(b.h)&1 ? krem : cihla) : dole<6 && b.h<=11 && b.p.length>10 ? krem : cihla;
    if(b.tvar==='pyramidal' && b.h>20) b.barvaStrechy=zvonice ? 0x46584a : 0xb4603f;
    else if(dole<14) b.barvaStrechy=zelen;
  }
  for(let i=domy.length-1;i>=0;i--) if(pryc.has(domy[i])) domy.splice(i,1);
  for(const [i,[u,v,dole,h,prumer,druh,...barvy]] of kopule.entries()) {
    const r=prumer/2.24;
    domy.push({id:`vasil/kopule${i}`,p:Array.from({length:48},(_,j)=>[x+u+r*Math.sin(j*Math.PI/24),z+v+r*Math.cos(j*Math.PI/24)]),
      spodek:dole-.1,h,typ:'church',tvar:'dome',vrsek:'malovana',vyskaStrechy:h-dole,barvaStrechy:barvy[0],omitka:krem,vzor:{druh,barvy},...(rodic ? {rodic,rodicTyp:'church'} : {})});
  }
}
