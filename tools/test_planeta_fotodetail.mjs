// Zkušební scéna v metrech. V malém náhledu úmyslně není žádná kresba,
// fotografie procházejí dvěma různými objektivy se společnou stěnou.
import test from 'node:test';
import assert from './tvrzeni.mjs';
import { Color } from '../assets/vendor/three-187/three.core.js';
import { oblast } from '../assets/planeta/oblasti.js';
import { modelDomu } from '../assets/planeta/zastavba.js';
import { postavDomy } from '../assets/planeta/domy.js';
import { celoDomu } from '../assets/planeta/pruceli.js';
import { osazeni } from '../assets/planeta/ctvrt.js';
import { hrebenDomu } from '../assets/planeta/strechy.js';
import { pruchody } from '../assets/planeta/pruchody.js';
import {fotodomy} from '../assets/planeta/fotodomy.js';
import {fotovysky} from '../assets/planeta/fotovyska.js';
import {pohledyDomu,spolecnePlochy} from '../assets/planeta/foto-rovina.js';
import {overDetaily} from '../assets/planeta/foto-detail.js';
function kamera(x,id,typ='obchod',pano=false){
  const z=24,oko=2.1,zaber=pano?2*Math.PI:1.55,pomer=pano?.5:.625;
  const sirka=pano?2048:1280,vyska=sirka*pomer;
  const pixely=new Uint8ClampedArray(4*sirka*vyska),f=2*Math.tan(zaber*.5);
  for(let i=0;i<sirka;i++){
    const u=(i+.5)/sirka-.5,dx=pano?Math.tan(u*zaber):f*u;
    const t=x+dx*z;
    if(t<0 || t>=18 || pano && Math.abs(u)>=.25)continue;
    const stred=1.5+3*Math.floor(t/3);
    const vyskaZdi=9.6+(typ==='stit'?2.7*(1-Math.abs(2*t/18-1)):0);
    for(let j=0;j<vyska;j++){
      const v=.5-(j+.5)/vyska;
      const y=oko+z*(pano?Math.tan(v*Math.PI)/Math.cos(u*zaber):v*f*pomer);
      const jas=174+10*Math.sin(t*.7)+7*Math.cos(y*4);
      const m=Math.abs(y%3.2-1.6)<.79;
      const okno=m&&Math.abs(t-stred)<(stred===7.5?.96:.63);
      let c=okno?0x394554:Math.round(jas)*65793+0x0d0900;
      if(y<3 && typ!=='stit'){
        if(Math.abs(t-4.5)<.63 && y<2.41)c=0x594732;
        if(Math.abs(t-12)<1.6 && y<2.72)c=0x353c49;
      }
      if(typ==='balkon'){
        const s=x+(t-x)*(z-1.12)/z,h=oko+(y-oko)*(z-1.12)/z;
        if(Math.abs(s-7.5)<1.17){
          if(h>6.04 && h<6.56)c=h>6.31?0xd4cac1:0x514735;
          if(h>7.19 && h<7.36)c=0x858381;
        }
      }
      if(y<0 || y>vyskaZdi)c=0x9fcdec;
      const l=4*(i+j*sirka);
      pixely[l]=c>>16;pixely[l+1]=c>>8&255;pixely[l+2]=c&255;pixely[l+3]=255;
    }
  }
  return {x,z,oko,zaber,smer:0,odchylka:.8,pomer,udaje:{id},
    sirka:512,vyska:320,detail:new Uint8ClampedArray(512*320*4),hd:{sirka,vyska,pixely}};
}
function vstup(typ){
  const b={id:1,p:[[0,0],[18,0],[18,-8],[0,-8]],h:typ==='stit'?5:9.6,typ:'commercial'};
  const d={step:8,size:15,heights:new Float32Array(225).fill(5),buildings:[b],meta:{},podrobneFoto:true};
  const f=[kamera(2,'a',typ),kamera(15,'b',typ),kamera(9,'c',typ,true)],p={snimky:{}};
  const steny=pohledyDomu(d,f);
  fotovysky(d,f,p,steny);fotodomy(d,f,p,steny);
  return {b,d,f,p};
}

const profil=oblast([14,50],'online'),teren=()=>5;
const {b,d,f,p}=vstup('balkon'),v=b.fotosteny[0];

test('Na dvou perspektivách a panoramatu rozliší širší okno, skutečný práh, rozměry výlohy a vysunuté zábradlí',()=>{
  assert.equal(p.snimky.fotodomy.textury,1);
  assert.equal(v.zdroje.length,3);
  assert.equal(v.rady.length,3);
  for(const r of v.rady.slice(1)){
    assert.equal(r.osy.length,6);
    assert.ok(Math.abs(r.sirky[2]-1.92)<.2 && Math.abs(r.sirky[3]-1.26)<.12);
  }
  assert.ok(v.kresba.jas.some(a=>a>1) && v.kresba.jas.some(a=>a<-1));
  assert.equal(v.prvky.length,3);
  const najdi=druh=>v.prvky.find(o=>o.typ===druh);
  const okno=najdi('vyloha'),dvere=najdi('dvere'),balkon=najdi('balkon');
  assert.ok(Math.abs(okno.x-12)<.2 && Math.abs(okno.sirka-3.2)<.3 && Math.abs(okno.vyska-2.72)<.2);
  assert.ok(Math.abs(dvere.x-4.5)<.2 && Math.abs(dvere.sirka-1.26)<.2 && Math.abs(dvere.vyska-2.41)<.2);
  assert.ok(Math.abs(balkon.y-6.31)<.18 && Math.abs(balkon.hloubka-1.12)<.32 && balkon.jistota>.5);
  assert.ok(JSON.stringify(b.fotosteny).length<2500);
});

test('Čára nad výlohou není balkon a stín sám neprořízne průchod',()=>{
  const {b}=vstup('obchod');
  assert.deepEqual(b.fotosteny[0].prvky.map(o=>o.typ).sort(),['dvere','vyloha']);
  const z={...d,buildings:[{...b,fotosteny:undefined}],tunely:[{primo:true,p:[[12,0],[12,-8]]}]};
  fotodomy(z,f,{});
  const prvek=z.buildings[0].fotosteny[0].prvky.find(o=>o.typ==='prujezd');
  assert.ok(prvek && Math.abs(prvek.sirka-3.2)<.22);
  const dum=modelDomu({...z.buildings[0],typ:'apartments'},d,profil,teren);
  assert.equal(pruchody([dum],[],[],teren),0);
  assert.equal(pruchody([dum],[],[{p:[[12,0],[12,-8]],primo:true,w:2.5,trida:'path'}],teren),1);
  assert.ok(Math.abs(dum.pruchod.r-1.5)<.2);
});

test('Dvě šikmé hrany odlišují vrchol sedla od posledního patra, známé výšky se zachovají',()=>{
  const {b,d,f}=vstup('stit');
  assert.equal(b.tvar,'gabled');
  assert.ok(Math.abs(b.vyskaStrechy-2.7)<.12 && Math.abs(b.h-12.3)<.12);
  assert.equal(b.fotosteny[0].rady.length,3);
  assert.equal(b.fotosteny[0].prvky,undefined);
  const model=modelDomu(b,d,profil,teren);
  const [x,z,,u,w]=hrebenDomu(model), {hrana}=model.fotosteny?.[0] || b.fotosteny[0];
  const [s,t]=[b.p[hrana],b.p[(hrana+1)%4]];
  assert.ok(Math.abs((u-x)*(t[0]-s[0])+(w-z)*(t[1]-s[1]))<1e-6,'hřeben míří ke štítu, který je na fotce');
  const original={id:1,p:b.p,h:15.8,tvar:'flat'};
  fotovysky({...d,buildings:[original]},f,{snimky:{}});
  assert.equal(original.h,15.8);
  assert.equal(original.tvar,'flat');
});

test('Vchod z mapy má přednost. Obě úrovně detailu mají stejná ostění a rozlišený tón',()=>{
  const model=modelDomu({...b,typ:'apartments',tvar:'flat'},d,profil,teren);
  const celo=m=>celoDomu(m,osazeni(m),null,-1,()=>({nej:2,odstup:3}),teren);
  assert.equal(celo(model).vstup,'foto');
  assert.equal(celo(model).s,4.5);
  assert.equal(celo({...model,vchody:[{typ:'main',s:10.5,i:0}]}).s,10.5);
  for(const detail of [true,false]){
    const body=[];
    postavDomy([model],[],profil,detail,(x,y,z,c,u=-1,v=0,jas=1)=>{
      assert.ok([x,y,z,c.r,c.g,c.b,u,v,jas].every(Number.isFinite));
      body.push({x,y,z,u,jas});
    },hex=>new Color(hex),teren,{strecha:()=>-Infinity,uCesty:()=>false,typ:()=>30});
    const okraj=7.5-v.rady[1].sirky[2]/2;
    assert.ok(body.some(q=>Math.abs(q.x-okraj)<.01 && Math.abs(q.y-9)<.02 && q.u>0));
    if(detail)assert.ok(body.some(q=>q.u===-8 && Math.abs(q.z-1.12)<.01));
  }
});

test('Poškozené HD spadne na malý obraz a jeden detail nemůže přebít chybějící druhý pohled',()=>{
  const data={...d,buildings:[{id:1,p:b.p,h:9.6}]};
  const vadny={...f[0],hd:{...f[0].hd,pixely:new Uint8Array(10)}};
  fotodomy(data,[vadny,f[1]],{});
  assert.equal(data.buildings[0].fotosteny,undefined);
});

test('Podrobný průzkum přijme 24 stanovišť a v místě vyhradí prostor i pro nezávislou 25. kameru',()=>{
  const kamery=Array.from({length:24},(_,i)=>kamera(i*.7,'stanoviste-'+i));
  const zed={id:1,p:b.p,h:9.6};
  const data={...d,buildings:[zed]};
  const steny=pohledyDomu(data,kamery);
  assert.equal(steny[0].pohledy.length,24);
  assert.equal(pohledyDomu(data,[f[0],...kamery])[0].pohledy.length,25);
  assert.equal(spolecnePlochy(steny,true).length,10);
  fotodomy(data,kamery,{},steny);
  const v=zed.fotosteny[0];
  assert.ok(v.zdroje.length>2 && v.rady.length===3 && v.osy.length===6);
  assert.ok(overDetaily(v,18));
  const druha={...data,buildings:[{id:1,p:b.p,h:9.6}]};
  fotodomy(druha,[...kamery].reverse(),{});
  assert.deepEqual(druha.buildings[0].fotosteny,zed.fotosteny);
});

test('Detaily v archivu udrží strukturu a rozměry uvnitř ověřené hrany',()=>{
  assert.ok(overDetaily(v,18));
  for(const fn of [a=>a.prvky[1].x=0,a=>a.prvky[0].jistota=Infinity,a=>a.prvky[2].hloubka=6,
    a=>a.kresba.jas.push(2),a=>a.kresba.jas[1]=100,a=>a.kresba.latka='neplatná',
    a=>a.rady[0].sirky.pop(),a=>a.rady[0].sirky[0]=0]){
    const q=structuredClone(v);fn(q);
    assert.equal(overDetaily(q,18),false);
  }
});
