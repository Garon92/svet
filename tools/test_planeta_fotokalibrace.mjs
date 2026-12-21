import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vyrovnej } from '../assets/planeta/foto-povrch.js';
import { zmer } from './mereni_planeta_fotokalibrace.mjs';
import { kalibruj } from '../assets/planeta/fotokalibrace.js';

const rad=Math.PI/180, w=512,h=320;

// Nezávislá analytická scéna. Čela různých délek a výšek v nepravidelných
// rozestupech, bez renderování hry i bez volání jejího promítání.
function mesto() {
  const tvary=[[-164,31,9],[-137,12,5],[-102,24,7],[-75,17,7],[-44,32,8],
    [-29,17,3.8],[-15,33,5],[-4,24,4],[12,16,3.6],[25,32,5],[41,19,4],
    [63,16,6],[89,21,6],[126,14,9],[149,25,5]];
  const buildings=tvary.map(([s,d,l])=>{
    const dx=Math.sin(s*rad),dz=-Math.cos(s*rad);
    const p=[[-1,0],[1,0],[1,7],[-1,7]].map(([x,y])=>
      [dx*(d+y)-dz*l*.5*x,dz*(d+y)+dx*l*.5*x]);
    return {p,h:7+(s+180)%12};
  });
  return {buildings};
}

function snimek(data,pano,dx,dz,s,roll=0,pitch=0) {
  const k={detail:new Uint8ClampedArray(w*h*4),sirka:w,vyska:h,zaber:pano?2*Math.PI:78*rad,
    pomer:pano?.5:.625,odchylka:4,x:dx,z:dz,smer:s*rad,udaje:{id:'s',sada:'test'},
    pixely:new Uint8ClampedArray(128*80*4)};
  const pp=pitch*rad,rr=roll*rad;
  const steny=data.buildings.map(({p,h})=>{
    const [r,t]=p[0], dx=p[1][0]-r,dz=p[1][1]-t;
    return {r,t,dx,dz,h};
  });
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const U=2*Math.PI*((x+.5)/w-.5),V=Math.PI*(.5-(y+.5)/h),f=2*Math.tan(k.zaber/2);
    const a=pano?Math.cos(V)*Math.sin(U):f*((x+.5)/w-.5);
    const b=pano?Math.sin(V):f*(.5-(y+.5)/h)*k.pomer,c=pano?Math.cos(V)*Math.cos(U):1;
    const X=a*Math.cos(rr)-b*Math.sin(rr),yy=a*Math.sin(rr)+b*Math.cos(rr);
    const Y=yy*Math.cos(pp)+c*Math.sin(pp),Z=yy*Math.sin(pp)-c*Math.cos(pp);
    const i=4*(y*w+x);
    let l=Y>=0?244:119, nej=99;
    for(let j=0;j<steny.length;j++){
      const {r,t,dx,dz,h}=steny[j];
      const det=X*dz-Z*dx;
      const vzd=(r*dz-t*dx)/det, v=(r*Z-t*X)/det;
      if(vzd<=0||vzd>=nej||v<0||v>1)continue;
      const vys=Y*vzd+2;
      if(vys<0 || vys>h) continue;
      nej=vzd;
      l=32+j*41%62;
    }
    k.detail.fill(l,i,i+3);k.detail[i+3]=255;
  }
  return k;
}

function chyba(a,b) {
  let s=0,n=0;
  for(let i=0;i<a.length;i+=4) if(a[i+3]&&b[i+3]){s+=Math.abs(a[i]-b[i]);n++;}
  return s/n;
}

for(const pano of [true,false]){
  const druh=pano?'Panorama':'Perspektiva';
  test(druh+' – z měření rohů a svislic opraví polohu, azimut i oba náklony',()=>{
    const data=mesto(),k=snimek(data,pano,1.14,-1.62,4,3,-4),profil={snimky:{fasady:7}};
    const kontrola=snimek(data,pano,0,0,0),vstup=k.detail;
    const original=structuredClone(data);
    kalibruj(data,[k],profil);
    const a=k.kalibrace;
    assert.ok(a && a.jistota>0 && a.jistota<=1 && a.hrany>=7 && a.svislice>=8);
    assert.ok(Math.hypot(k.x,k.z)<.2);
    assert.ok(Math.abs(Math.sin(k.smer))<.5*rad && Math.cos(k.smer)>0);
    assert.ok(Math.abs(a.otoceni/rad-3)<.4 && Math.abs(a.sklon/rad+4)<.4);
    assert.equal(k.odchylka,4);
    assert.deepEqual(k.udaje,{id:'s',sada:'test'});
    assert.deepEqual(data,original);
    assert.deepEqual(profil.snimky,{fasady:7,kalibrace:{celkem:1,upraveno:1,poloha:1,smer:1,naklon:1,spolecne:0}});
    assert.ok(chyba(k.detail,kontrola.detail)<.26*chyba(vstup,kontrola.detail));
    for(let x=0;x<128;x++) {
      const o=(w*(4*35+1)+4*x+1)*4,d=k.detail;
      assert.ok(Math.abs(k.pixely[(35*128+x)*4]-(d[o]+d[o+4]+d[o+w*4]+d[o+w*4+4])/4)<=.5);
    }
  });

  test(druh+' – přesná kamera zůstane beze změn',()=>{
    const data=mesto(),k=snimek(data,pano,0,0,0),original=k.detail;
    kalibruj(data,[k],{});
    assert.equal(k.kalibrace,null);
    assert.equal(k.detail,original);
    assert.equal(k.smer,0);
  });

  test(druh+' – dodatečný náklon platí i ve vyšším rozlišení se shodným zorným polem',()=>{
    const data=mesto(),k=snimek(data,pano,1.14,-1.62,4,3,-4);
    const sirka=1024,vyska=pano?512:640,pixely=new Uint8ClampedArray(sirka*vyska*4);
    for(let y=0;y<vyska;y++)for(let x=0;x<sirka;x++){
      const i=4*(x+y*sirka);
      pixely[i]=x%239;pixely[i+1]=y%233;pixely[i+3]=255;
    }
    const zdroj=pixely.slice();
    k.hd={sirka,vyska,pixely};
    kalibruj(data,[k],{});
    const {sklon,otoceni}=k.kalibrace;
    assert.ok(Math.abs(sklon)>.04 && Math.abs(otoceni)>.03);
    assert.notEqual(k.hd.pixely,pixely);
    assert.deepEqual(pixely,zdroj);
    assert.deepEqual(k.hd.pixely,vyrovnej({...k,sirka,vyska,sklon,otoceni},zdroj));
  });
}

test('Vedle běžného rozsahu kompasu musí souhlasit i odložené rohy',()=>{
  const data=mesto(),k=snimek(data,true,.5,.4,29,-5,2);
  kalibruj(data,[k],{});
  assert.ok(k.kalibrace.hrany>=9);
  assert.ok(Math.hypot(k.x,k.z)<.18);
  assert.ok(Math.abs(k.kalibrace.smer/rad+29)<.5);
});

test('V silně nakloněném panoramatu si prohodit příčný a podélný náklon nelze',()=>{
  const data=mesto(),a=snimek(data,true,0,0,0,-24,7),b=snimek(data,true,0,0,0,9,24);
  b.udaje.id='druha';
  kalibruj(data,[a,b],{});
  for(const [k,r,p] of [[a,-24,7],[b,9,24]]) {
    assert.ok(Math.abs(k.kalibrace.otoceni/rad-r)<.7);
    assert.ok(Math.abs(k.kalibrace.sklon/rad-p)<.7);
    assert.equal(k.kalibrace.shody,0);
  }
});

test('Bez podkladů, u jediné hrany, bez textury a na stejném stanovisku nelze doplnit důkaz',()=>{
  const data=mesto(),k=snimek(data,true,.5,-2,4),p={};
  kalibruj(data,null,p);
  assert.equal(p.snimky.kalibrace.celkem,0);
  const c={...k,detail:null};
  kalibruj(data,[c],p);
  assert.equal(c.kalibrace,null);
  kalibruj({buildings:[]},[k],p);
  assert.equal(k.kalibrace,null);
  kalibruj({buildings:data.buildings.slice(0,1)},[k],p);
  assert.equal(k.kalibrace,null);
  k.detail.fill(121);
  kalibruj(data,[k,{...k}],p);
  assert.equal(k.kalibrace,null);
  assert.equal(p.snimky.kalibrace.upraveno,0);
  assert.equal(k.smer,4*rad);
});

// Souvislé řady domů s rovnoběžnými římsami. Chybí jednotlivé rohy
// potřebné k samostatné kalibraci. Kopie snímku nesmí být druhým hlasem.
function ulice() {
 const buildings=[];
 for(let i=0;i<6;i++)for(const s of [-1,1]){
 const x=s*13,z=i*16-47;
 buildings.push({p:[[x,z],[x,z+16],[x+s*8,z+16],[x+s*8,z]]});
 }
 return {buildings};
}
function kameraUlice(z,id) {
 const detail=new Uint8ClampedArray(512*320*4);
 for(let j=0;j<320;j++)for(let i=0;i<512;i++){
  const theta=((i+.5)/512-.5)*Math.PI*2;
  const d=13/Math.abs(Math.sin(theta));
  const vyska=2.25+d*Math.tan((.5-(j+.5)/320)*Math.PI);
  const od=z-d*Math.cos(theta);
  let barva=vyska>0?235:70;
  if(vyska>0&&vyska<18&&od>-47&&od<49){
    barva=174+Math.sin(od*.76)*32;
    if(vyska%3.25<.27)barva=46;
    if(vyska%3.25>1 && (od+130)%3.28>1.92)barva=27;
  }
  const b=4*(i+j*512);
  detail.fill(barva,b,b+3);detail[b+3]=255;
 }
 return {detail,sirka:512,vyska:320,zaber:2*Math.PI,pomer:.5,x:0,z,smer:17*rad,odchylka:4,udaje:{id,sada:'xxx'}};
}

test('Dvě různé kamery ve stejné ulici potvrdí větší chybu kompasu',()=>{
  const data=ulice(),a=kameraUlice(-3,'a'),b=kameraUlice(4,'b'),p={};
  kalibruj(data,[a,{...a}],p);
  assert.equal(p.snimky.kalibrace.upraveno,0);
  kalibruj(data,[a,b],p);
  assert.equal(p.snimky.kalibrace.spolecne,2);
  assert.equal(p.snimky.kalibrace.poloha,0);
  for(const k of [a,b]){
    assert.equal(k.kalibrace.shody,1);
    assert.ok(Math.abs(k.kalibrace.smer/rad+17)<.4);
  }
});

test('Odložená fotografie zůstane beze změny a nesmí se objevit i v měřené sérii',()=>{
  const data=ulice(),a=kameraUlice(-3,'a'),b=kameraUlice(4,'b'),c=kameraUlice(9,'c');
  c.smer=0;
  assert.throws(()=>zmer(data,[a,b],[a]),/obou skupinách/);
  const pred=[a,b,c].map(k=>k.smer);
  const m=zmer(data,[a,b],[c]);
  assert.equal(m.pocet,2);
  assert.ok(m.bodu>100 && m.po>m.pred+.2);
  assert.deepEqual([a,b,c].map(k=>k.smer),pred);
  assert.equal(c.kalibrace,undefined);
});

test('Zrychlená projekce shodně vybírá zdrojové pixely včetně švu a pólů',()=>{
  const pixely=new Uint8ClampedArray(w*h*4);
  // Jedinečný kód v RGB každého zdrojového bodu zachytí i omyl o jeden pixel.
  for(let i=0;i<w*h;i++){
    pixely[4*i]=i&255;
    pixely[4*i+1]=(i>>8)&255;
    pixely[4*i+2]=i>>16;
  }
  for(const [sklon,otoceni] of [[.0003,-.0004],[0,.3],[.42,0],[-.46,.27],[.12,-.51],[Math.PI/2,0]]){
    const po=vyrovnej({sirka:w,vyska:h,zaber:2*Math.PI,pomer:.5,sklon,otoceni},pixely);
    const c=Math.cos(sklon),s=Math.sin(sklon),a=Math.cos(otoceni),b=Math.sin(otoceni);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=2*Math.PI*((x+.5)/w-.5),v=Math.PI*(.5-(y+.5)/h);
      const X=Math.cos(v)*Math.sin(u),Y=Math.sin(v),Z=Math.cos(v)*Math.cos(u);
      const m=c*Y-s*Z,n=s*Y+c*Z,r=a*X+b*m,p=a*m-b*X;
      const i=Math.floor(w*(.5+Math.atan2(r,n)/(2*Math.PI)));
      const j=Math.floor(h*(.5-Math.atan2(p,Math.hypot(n,r))/Math.PI));
      const k=4*(y*w+x);
      if(i<0||i>=w||j<0||j>=h)assert.equal(po[k+3],0);
      else assert.equal(po[k]+(po[k+1]<<8)+(po[k+2]<<16),j*w+i);
    }
  }
});
