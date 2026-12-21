import { test } from 'node:test';
import assert from 'node:assert/strict';
import { linearizuj, vyrovnejSvazek } from '../assets/planeta/foto-svazek.js';
import { paprsek, doKamery, spojBody } from '../assets/planeta/fotobody.js';
import { vyrovnej } from '../assets/planeta/foto-povrch.js';
import { zeleny } from '../assets/planeta/foto-textura.js';

const w=512,h=320;
const kamera=(x,z=0,smer=0)=>({x,z,smer,sirka:w,vyska:h,zaber:Math.PI*.5,pomer:h/w,
  oko:1.75,odchylka:2,udaje:{id:String(x)}});
const mapa=()=>({size:11,step:5,heights:new Float32Array(121).fill(91)});

test('Derivace obou projekcí odpovídají posunu v obraze včetně švu panoramatu',()=>{
  const bod={x:.00001,y:7,z:-19};
  for(const pano of [false,true]){
    const k={...kamera(0,1.5,pano?Math.PI:.31),y:2,zaber:pano?Math.PI*2:1.4};
    const b={u:pano?.999:.22,v:.4},g=linearizuj(k,bod,b);
    const delta=1e-4;
    for(const [i,p] of ['x','y','z','smer'].entries()){
      const q=p==='smer'?{...k,smer:k.smer+delta}:k;
      const t=p==='smer'?bod:{...bod,[p]:bod[p]+delta};
      const l=doKamery(q,t.x,t.y-q.y,t.z);
      let du=l.u-b.u;
      if(pano)du-=Math.round(du);
      assert.ok(Math.abs((du*w-g.u)/delta-g.a[i])<.055);
      assert.ok(Math.abs(((l.v-b.v)*h-g.v)/delta-g.b[i])<.055);
    }
    if(pano)assert.ok(Math.abs(g.u)<1);
  }
});

function vazby(odmitnout=false){
  const puvodni=[-7,-3,2,6].map((x,i)=>kamera(x,i%2));
  const kamery=puvodni.map((k,i)=>({...k,
    x:k.x+[-.12,.08,-.09,.15][i],z:k.z+[.10,-.1,.07,-.04][i],
    oko:k.oko+[.05,-.05,-.03,.03][i],smer:[.009,.003,-.008,-.006][i]}));
  const body=[];
  for(let n=0;n<60;n++){
    const bod={x:(n*5%13)-6,y:92+n%7,z:-15-n%13};
    const poz=kamery.map((k,i)=>{
      const skutecna=odmitnout && n%5===2?k:puvodni[i];
      const q=doKamery(skutecna,bod.x,bod.y-91-skutecna.oko,bod.z);
      return [k,{...q,paprsek:paprsek(k,q.u,q.v,91)}];
    });
    body.push({bod,poz});
  }
  return {kamery,body};
}

test('Svazek opraví společně pozice a azimuty, včetně kontroly na nezávislých stopách',()=>{
  const {kamery,body}=vazby();
  const vysledek=vyrovnejSvazek(body,()=>91);
  assert.equal(vysledek.kamery,4);
  assert.equal(vysledek.body,48);
  assert.equal(vysledek.kontrolnich,12);
  assert.ok(vysledek.po<.2*vysledek.pred);
  assert.ok(vysledek.kontrolaPo<.2*vysledek.kontrolaPred);
  assert.ok(kamery.every(k=>k.kalibrace.jenSvazek && Math.abs(k.kalibrace.dx)<=.3));
  assert.ok(body.every(t=>t.poz.every(([k,b])=>b.paprsek.y===91+k.oko)));
  const druhe=vazby();
  assert.deepEqual(vyrovnejSvazek(druhe.body,()=>91),vysledek);
  assert.deepEqual(druhe.kamery,kamery);
});

test('Zlepšení pouze na použitých bodech nesmí změnit žádnou kameru ani přepočítat paprsky',()=>{
  const {body}=vazby(true),pred=structuredClone(body);
  const v=vyrovnejSvazek(body,()=>91);
  assert.ok(v.po<v.pred && v.kontrolaPo>v.kontrolaPred);
  assert.equal(v.kamery,0);
  assert.deepEqual(body,pred);
  assert.equal(vyrovnejSvazek(body.slice(0,6),()=>91).kamery,0);
});

// Analytický pohled na svislou stěnu v Z = −20 m. Přímý průsečík roviny
// s paprskem je nezávislý na testovaném kódu pro projekci a triangulaci.
function stena(x,druh,sirka=w,vyska=h){
  const obraz=new Uint8ClampedArray(sirka*vyska*4);
  for(let y=0;y<vyska;y++)for(let i=0;i<sirka;i++){
    const X=x+40*((i+.5)/sirka-.5),Y=1.75+25*(.5-(y+.5)/vyska);
    const o=4*(i+y*sirka);
    let l=125;
    if(Y>=0 && Y<12 && druh!=='prazdno'){
      if(druh==='sachovnice')l=((Math.floor(X/.9)-Math.floor(Y))&1)?190:56;
      else{
        const a=Math.floor((X+90)*2),b=Math.floor(Y*2),v=Math.sin(a*12.98+b*78.23)*43758;
        l=38+148*(v-Math.floor(v))+13*Math.cos(X*7.7-Y*4.8);
      }
    }
    obraz.fill(l,o,o+3);obraz[o+3]=255;
    if(X>1 && l!==125)obraz[o+1]+=52;
  }
  return obraz;
}
function pohledy(druh){
  return [-8,-2,2,8].map(x=>({...kamera(x),detail:stena(x,druh)}));
}

test('Nepravidelná stěna má hustší nezávisle ověřené hloubky v metrech a správnou barvu',()=>{
  const a=pohledy('skvrny'),profil={};
  for(const [i,k] of a.entries()){
    k.x+=[-.18,.12,-.07,.15][i];
    k.z+=[.1,-.11,.07,.00][i];
    k.smer=[.01,.003,-.008,-.006][i];
  }
  const b=spojBody(mapa(),a,profil),s=profil.snimky.stereo;
  assert.ok(s.svazek.kamery>=3 && s.svazek.kontrolaPo<s.svazek.kontrolaPred);
  assert.equal(s.body,b.length);
  assert.equal(s.potvrzene,b.filter(p=>p.zdroje.length>=3).length);
  assert.ok(b.every(p=>new Set(p.zdroje).size===p.zdroje.length && p.y>0 && p.y<13));
  const hloubky=b.filter(p=>p.husty);
  assert.ok(hloubky.length>180 && s.hustota.potvrzene>145);
  assert.ok(hloubky.filter(p=>Math.abs(p.z+20)<.5).length>.95*hloubky.length);
  const zelene=hloubky.filter(p=>p.zelen);
  assert.ok(zelene.length>30 && zelene.filter(p=>p.x>.5).length>.95*zelene.length);
});

test('Stejná místa, plochá barva ani periodická šachovnice nedodají falešné potvrzení',()=>{
  assert.equal(spojBody(mapa(),pohledy('prazdno'),{}).length,0);
  assert.equal(spojBody(mapa(),pohledy('sachovnice'),{}).length,0);
  const a=pohledy('skvrny');
  assert.equal(spojBody(mapa(),[a[0],{...a[0],udaje:a[1].udaje}],{}).length,0);
  assert.equal(spojBody(mapa(),[a[0],a[0]],{}).length,0);
});

test('Detailní výřezy fungují i bez rohů v malém náhledu. Pořadí stažení nic nemění',()=>{
  const a=pohledy('prazdno').slice(0,3);
  for(const k of a)k.hd={sirka:1024,vyska:640,pixely:stena(k.x,'skvrny',1024,640)};
  const b=structuredClone(a).reverse(),p={},q={};
  const body=spojBody(mapa(),a,p);
  assert.ok(p.snimky.stereo.rohy>10 && body.filter(k=>Math.abs(k.z+20)<.45).length>75);
  assert.deepEqual(spojBody(mapa(),b,q),body);
  assert.deepEqual(q,p);
});

test('Vyrovnání drží průhlednost chybějících pixelů a nezmění původní rastr',()=>{
  for(const zaber of [Math.PI*2,1.4]){
    const sirka=1024,vyska=640;
    const vstup=new Uint8ClampedArray(sirka*vyska*4);
    const nove=vyrovnej({sirka,vyska,zaber,sklon:.05,pomer:h/w},vstup);
    assert.ok(nove!==vstup && !nove.some(Boolean) && !vstup.some(Boolean));
  }
  assert.ok(zeleny(52,88,41) && !zeleny(182,185,196));
});
