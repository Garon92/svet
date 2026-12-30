// node --test tools/test_planeta_lide_modely.mjs – balík skutečných postav, výběr postavy
// a oblečení, kostra se zachyceným pohybem a výměna kreslených lidí za skutečné.
// Bez sítě i WebGL.
import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import * as T from '../assets/vendor/three-187/three.module.js';
import { otevriBalik } from '../assets/planeta/zivot-balik.js';
import * as K from '../assets/planeta/zivot-kostra.js';
import { cinnosti, otepleni, postava, postavy, postavyKrajiny, pohybyLidi, tonPleti, vlozLidi, vyberPostavu, vzoryLidi } from '../assets/planeta/zivot-lide-modely.js';
import { rekvizity } from '../assets/planeta/zivot-rekvizity.js';
import { zivot } from '../assets/planeta/zivot.js';
import { meze } from '../assets/planeta/prostor.js';

const pole=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const cti=jm=>readFileSync(new URL('../data/planeta/'+jm,import.meta.url));
const syrovy=cti('lide.bin'), balik=otevriBalik(pole(syrovy));
vlozLidi(balik);
const jmena=Object.keys(postavy), kostry=jmena.map(jm=>postava(jm).k), zaznam=pohybyLidi();
const sukne=jm=>!!postavy[jm].sukne, osoby=(typ,n=400)=>Array.from({length:n},(_,i)=>({typ,barva:(i+.5)/n}));
const blizko=(a,b,mez,co)=>assert.ok(Math.abs(a-b)<=mez,`${co}: ${a} místo ${b}`);

// Výška a poloha nejnižšího bodu podrážky z hotové pózy, nezávisle na výpočtu v modulu.
function podrazka(k,i) {
  let y=9;
  for(const [j,a,b,c] of k.podrazky[i]) y=Math.min(y,K.misto(k,j,a+k.p[3*j],b+k.p[3*j+1],c+k.p[3*j+2],[0,0,0])[1]);
  return y;
}
const kloub=j=>[...K.poza.P.slice(3*j,3*j+3)], vzdal=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function delkyDrzi(k,co) {
  for(let j=1;j<K.KLOUBU;j++) blizko(vzdal(kloub(j),kloub(K.RODIC[j])),Math.hypot(...k.od.slice(3*j,3*j+3)),2e-4,`${co} kost ${j}`);
}
function stoj(k,m=zaznam.stani) {
  K.vzorek(m,.1); K.prsty(k,0,.4); K.prsty(k,1,.4); K.sloz(k);
}

test('Balík lidí se vejde do rozpočtu, má dost různých postav a rozumné počty trojúhelníků',()=>{
  assert.ok(gzipSync(syrovy,{level:6}).length<=2.2e6);
  assert.ok(jmena.length>=10 && jmena.length<=16);
  for(const [jm,a] of Object.entries(balik.hlava.lide)) {
    const [zblizka,zdalky]=a.urovne;
    assert.ok(zblizka.t>=2500 && zblizka.t<=4500,`${jm} zblízka ${zblizka.t}`);
    assert.ok(zdalky.t>=500 && zdalky.t<=800,`${jm} z dálky ${zdalky.t}`);
    assert.ok(a.vyska>1.55 && a.vyska<1.95,`${jm} měří ${a.vyska}`);
    // Obrázek je WebP s průhledností vlasů.
    assert.equal(Buffer.from(balik.kus(a.obraz).slice(8,12)).toString(),'WEBP');
  }
  assert.throws(()=>vlozLidi({hlava:{verze:2,lide:{},pohyby:{}}}),/verzi/);
  assert.throws(()=>vlozLidi({hlava:{verze:1,lide:{},pohyby:{}}}),/chybí/);
});

test('Postava se vybírá stále stejně, podle činnosti, počasí a s polovinou žen',()=>{
  const teploty=[0,.1,.2,.3,.4,.5,.6,.7,.8,.9,1], vZime=new Set(), vLete=new Set();
  let zen=0;
  for(const typ of cinnosti) for(const o of osoby(typ,300)) for(const ton of [.1,.5,.9]) {
    const rada=teploty.map(t=>vyberPostavu(o,t,ton));
    for(const [i,jm] of rada.entries()) {
      const p=postavy[jm], t=teploty[i];
      assert.ok(p,typ+' bez postavy');
      assert.equal(jm,vyberPostavu({...o},t,ton));
      if(typ==='dite') assert.ok(!p.vousy && !p.sukne && p.vrch!=='oblek',jm+' není dítě');
      if(typ==='lavicka') assert.ok(!p.sukne,'v sukni by se na lavičce propadla kolena');
      if(typ==='beh') assert.ok(p.beha && !['oblek','sako','bunda','kosile'].includes(p.vrch),jm+' neběhá');
      if(t<=.3) assert.notEqual(p.spodek,'kratasy',`${jm} v kraťasech při ${t}`);
      if(t>=.9) assert.ok(!['bunda','oblek','sako','svetr'].includes(p.vrch),`${jm} v zimním při ${t}`);
      if(p.kuze) assert.ok(ton>=p.kuze[0] && ton<=p.kuze[1]);
      (t<=.2 ? vZime : t>=.8 ? vLete : new Set()).add(jm);
    }
    // Člověk se s oteplením převlékne, nezmění se mu ale pohlaví.
    const zena=['jessica','kelly','veronika','marie','mrsfirst','clare','nora'];
    assert.equal(new Set(rada.map(jm=>zena.includes(jm))).size,1);
    if(typ==='cesta' && ton===.5) zen+=zena.includes(rada[5]);
  }
  assert.ok(zen>120 && zen<180,`žen ${zen} z 300`);
  assert.ok(vZime.size>=5 && vLete.size>=6,`${vZime.size} v zimě, ${vLete.size} v létě`);
  // Mezi chodci mírného dne se potká většina postav, ne pořád dvě stejné.
  assert.ok(new Set(osoby('cesta').map(o=>vyberPostavu(o,.68,tonPleti(o.barva,.4)))).size>=9);
});

test('Tón pleti se s místem jen posouvá, oteplení odpovídá kresleným postavám',()=>{
  const prumer=p=>osoby('cesta',4000).reduce((s,o)=>{
    const t=tonPleti(o.barva,p);
    assert.ok(t>=0 && t<=1);
    return s+t/4000;
  },0);
  assert.ok(prumer(0)>prumer(.5)+.1 && prumer(.5)>prumer(1)+.05);
  for(const p of [0,.5,1]) {
    const tony=osoby('cesta',4000).map(o=>tonPleti(o.barva,p));
    assert.ok(Math.min(...tony)<.1 && Math.max(...tony)>.9,'každé město má celou škálu');
  }
  const o={typ:'cesta',barva:.37}, pri=(teplota,snih)=>otepleni(o,{zdroj:{teplota},snih,voda:snih?1:0},18);
  assert.ok(pri(-5).teplo<pri(12).teplo && pri(12).teplo<pri(28).teplo);
  assert.equal(pri(10,true).teplo,.035);
  assert.equal(pri(25).cepice,false);
  assert.ok(osoby('cesta').filter(o=>otepleni(o,{zdroj:{teplota:-8}},18).cepice).length>300);
  assert.ok(otepleni({typ:'beh',barva:.37},{zdroj:{teplota:12}},18).teplo>pri(12).teplo,'běžec se zahřeje');
  assert.equal(otepleni(o,undefined,18).teplo,pri(18).teplo,'bez počasí platí teplota místa');
});

test('V každém záznamu stojí podrážky na zemi a kosti nemění délku',()=>{
  for(const k of kostry) for(const [jm,m] of Object.entries(zaznam)) {
    const chuze=!!m.dvojkroku, beh=jm.startsWith('beh'), vzduch=beh ? K.pripravBeh(k,m) : null;
    let nejnize=9, nejvyse=0;
    for(let i=0;i<24;i++) {
      K.vzorek(m,i/24); K.prsty(k,0,.4); K.prsty(k,1,.4); K.sloz(k);
      K.postavNaZem(k,{delka:1,dvojkrok:1.3,faze:m.dvojkroku*i/24,jde:chuze ? 1 : 0,beh:vzduch});
      const y=Math.min(podrazka(k,0),podrazka(k,1));
      nejnize=Math.min(nejnize,y); nejvyse=Math.max(nejvyse,y);
      // Při běhu jsou mezi odrazy obě nohy ve vzduchu, jinde vždy aspoň jedna stojí.
      if(!beh) blizko(y,0,.004,`${jm} snímek ${i}`);
      assert.ok(y>-.004,`${jm} pod zemí ${y}`);
      delkyDrzi(k,jm);
    }
    blizko(nejnize,0,.004,jm+' nejníž');
    if(beh) assert.ok(nejvyse>.03 && nejvyse<.2,`${jm} letí ${nejvyse} m nad zemí`);
  }
});

test('Stojná noha při chůzi drží na místě při každé rychlosti a koleno se ohýbá dopředu',()=>{
  const n=120;
  for(const m of [zaznam.chuze,zaznam.chuze_z,zaznam.chuze_mobil]) for(const k of kostry) for(const delka of [.78,1,1.1]) {
    // Stejný výpočet délky kroku jako v postavyKrajiny.
    const dvojkrok=m.rychlost*k.noha*m.sekund/m.dvojkroku*delka;
    for(const i of [0,1]) {
      const stopa=[];
      for(let s=0;s<n;s++) {
        const faze=s/n+2;
        K.vzorek(m,faze/m.dvojkroku); K.sloz(k);
        K.postavNaZem(k,{delka,dvojkrok,faze,jde:1});
        const c=(faze+.5*i)%1, kycel=kloub(14+4*i), koleno=kloub(15+4*i), kotnik=kloub(16+4*i);
        if(c>.12 && c<.42) stopa.push(kotnik[2]-faze*dvojkrok);
        // Koleno je před spojnicí kyčle s kotníkem, dopředu míří záporné Z.
        const u=(koleno[1]-kycel[1])/(kotnik[1]-kycel[1]);
        assert.ok(koleno[2]<=kycel[2]+u*(kotnik[2]-kycel[2])+.004,`koleno dozadu ve fázi ${c}`);
      }
      const klouze=Math.max(...stopa)-Math.min(...stopa);
      assert.ok(stopa.length>30 && klouze<.025,`noha klouže ${klouze} m při délce ${delka}`);
    }
  }
});

test('Na schodech došlápne každá noha na svůj stupeň a tělo stoupá s nimi',()=>{
  const m=zaznam.chuze;
  for(const k of [kostry[0],kostry.at(-1)]) for(const smer of [1,-1]) {
    const dvojkrok=m.rychlost*k.noha*m.sekund/m.dvojkroku, stupen=.15;
    let poprve=null;
    for(let s=0;s<240;s++) {
      const faze=s/80, ujeto=faze*dvojkrok, svet=z=>smer*stupen*Math.max(0,Math.floor((ujeto-z)/.32));
      const zaklad=svet(0), podlaha=z=>svet(z)-zaklad;
      K.vzorek(m,faze/m.dvojkroku); K.sloz(k);
      K.postavNaZem(k,{delka:1,dvojkrok,faze,jde:1,podlaha});
      for(const i of [0,1]) {
        const c=(faze+.5*i)%1, y=podrazka(k,i);
        if(c<.2 || c>.45) continue;
        // Stojná noha drží jeden stupeň, i když se tělo mezitím posune nad další.
        const nasobek=(y+zaklad)/stupen, z=kloub(16+4*i)[2];
        blizko(nasobek,Math.round(nasobek),.12,`podrážka mezi stupni ve fázi ${c}`);
        // A je to ten stupeň, který pod ní opravdu je. U hrany smí jít o sousední.
        const pod=[z-.13,z,z+.13].map(svet);
        assert.ok(y+zaklad>Math.min(...pod)-.02 && y+zaklad<Math.max(...pod)+.02,`noha ve výšce ${y+zaklad}, schod ${pod}`);
      }
      poprve??=K.poza.P[1]+zaklad;
      delkyDrzi(k,'schody');
      if(s===239) assert.ok(smer*(K.poza.P[1]+zaklad-poprve)>1,'pánev stoupá se schody');
    }
  }
});

test('Ruka dosáhne na zadané místo, loket zůstane na své straně a hlava se otočí správně',()=>{
  for(const k of kostry) {
    const s=k.vyska/1.76;
    for(const strana of [0,1]) for(const [x,y,z] of [[.09,1.19,-.235],[.31,1.6,-.17],[.235,.83,.1],[.12,1.12,-.21]]) {
      const u=strana ? 1 : -1, cil=[u*x*s,y*s,z*s];
      stoj(k);
      K.postavNaZem(k);
      K.ruka(k,strana,cil,[u*.7,-1,.25],{zkrut:.4,ohnuti:.2});
      const [rameno,loket,zapesti]=[7,8,9].map(j=>kloub(j+4*strana)), dosah=k.paze[strana]+k.predlokti[strana];
      if(vzdal(rameno,cil)<dosah*.99) assert.ok(vzdal(zapesti,cil)<.004,`zápěstí ${zapesti} místo ${cil}`);
      const t=.5; assert.ok(u*(loket[0]-(rameno[0]*(1-t)+zapesti[0]*t))>-.03,'loket míří ven');
      delkyDrzi(k,'ruka');
    }
    // Mimo dosah se paže jen napne tím směrem.
    stoj(k); K.postavNaZem(k);
    K.ruka(k,1,[3,1.4,0],[0,-1,0]);
    blizko(vzdal(kloub(11),kloub(13)),(k.paze[1]+k.predlokti[1])*.998,.004,'napjatá paže');
    // Nos: bod před hlavou se při pohledu doprava posune doprava, při sklonu dolů.
    const nos=()=>K.misto(k,5,k.p[15],k.p[16]+.06,k.p[17]-.12,[0,0,0]);
    stoj(k); const rovne=nos();
    K.pohled(k,.8); const vpravo=nos();
    stoj(k); K.pohled(k,0,.4); const dolu=nos();
    assert.ok(vpravo[0]-rovne[0]>.05 && dolu[1]-rovne[1]<-.02);
  }
});

test('Na lavičce sedí postava na sedáku, stehna má vodorovně a chodidla na zemi',()=>{
  for(const k of kostry) for(const vyska of [.45,.52]) {
    stoj(k);
    K.posad(k,vyska,.18,.1);
    for(const i of [0,1]) {
      const [kycel,koleno,kotnik]=[14,15,16].map(j=>kloub(j+4*i));
      blizko(kycel[1],vyska,.03,'kyčle');
      assert.ok(koleno[2]<kycel[2]-.8*k.stehna[i],'koleno je před tělem');
      assert.ok(Math.abs(koleno[1]-kycel[1])<.5*k.stehna[i],'stehno leží na sedáku');
      blizko(kotnik[1],k.p[3*(16+4*i)+1],.012,'kotník');
    }
    delkyDrzi(k,'sed');
  }
});

test('Batoh drží na hrudníku za zády, čepice sedí na lebce a nezakryje oči',()=>{
  for(const jm of jmena) for(const [cislo,v] of postava(jm).urovne.entries()) {
    const {k,mira}=postava(jm), kde=`${jm}/${cislo}`, {stred,osy}=mira.lebka;
    let batoh=0, cepice=0, temeno=0, vrch=0, dal=0, predek=9, tyl=9;
    for(let i=0;i<v.vrcholu;i++) {
      const o=v.klouby[4*i+3]>>5, y=v.p[3*i+1], z=v.p[3*i+2];
      if(o===11) { batoh++; assert.equal(v.klouby[4*i],3,kde+' batoh patří hrudníku'); dal=Math.max(dal,z); assert.ok(y<k.p[16] && y>k.p[1]-.1,kde+' batoh je na zádech'); }
      else if(o===12) {
        cepice++;
        assert.equal(v.klouby[4*i],5,kde+' čepice patří hlavě');
        const q=[0,1,2].map(a=>(v.p[3*i+a]-stred[a])/osy[a]), nad=(Math.hypot(q[0],Math.max(0,q[1]),q[2])-1)*osy[0];
        assert.ok(nad>-.004 && nad<.011,`${kde} čepice ${nad} m od lebky`);
        vrch=Math.max(vrch,y);
        if(q[2]<-.6) predek=Math.min(predek,y); else if(q[2]>.6) tyl=Math.min(tyl,y);
      } else if(o===0) temeno=Math.max(temeno,y);
    }
    assert.ok(batoh>40 && cepice>30,kde);
    assert.ok(dal>mira.zada[0]+.08 && dal<mira.zada[0]+.35,`${kde} hloubka batohu ${dal}`);
    assert.ok(vrch>temeno+.004 && vrch-mira.oci>.105 && vrch-mira.oci<.145,`${kde} vršek čepice ${vrch}, temeno ${temeno}`);
    assert.ok(predek>mira.oci+.02 && tyl<mira.oci,`${kde} lem vpředu ${predek}, vzadu ${tyl}, oči ${mira.oci}`);
    assert.ok(Math.max(...v.ix)<v.vrcholu);
    for(let i=0;i<v.vrcholu;i++) assert.ok(v.vahy[2*i]+v.vahy[2*i+1]<=63,kde+' váhy');
  }
});

// ---------------------------------------------------------------------------
// Celá krajina: stejní lidé na stejných místech, jen jinak nakreslení
const size=65;
const dum=(a,b,c,d)=>{ const p=[[a,b],[c,b],[c,d],[a,d]]; return {p,...meze(p),y:11,vyska:8}; };
const mesto=()=>({origin:[14,50],size,step:8,heights:new Float32Array(size**2).fill(3),kod:new Uint8Array(size**2).fill(50),
  oblast:{stat:'CZE',pas:'mirne',vlevo:false},populace:new Float32Array(32*32).fill(14300),
  trasy:[-26,0,26].map((z,id)=>({p:[[-113,z],[113,z]],w:7.5,id,trida:'secondary'})),
  vybaveni:[-30,-18,18,30].map(x=>({x,z:5.4,druh:'bench',a:0,b:-1,misto:true,okraj:.95,chodnik:true})),
  domy:[dum(-40,11,-14,17),dum(-11,11,12,17),dum(15,11,39,17)]});
const p={x:0,y:3,z:4,smer:1};

// Umělé hodiny, síť ze souborů a grafika, která si řekne o snímek jako skutečná.
function prostredi(selze) {
  let ted=5000;
  const puvodni={ted:performance.now,fetch:globalThis.fetch,obraz:globalThis.createImageBitmap,volno:globalThis.requestIdleCallback}, stazeno=[], textury=[];
  performance.now=()=>ted;
  globalThis.requestIdleCallback=f=>setImmediate(f);
  globalThis.createImageBitmap=async()=>({width:4,height:4,close(){}});
  globalThis.fetch=async url=>{
    const jm=url.pathname.split('/').at(-1);
    stazeno.push(jm);
    return selze(jm) ? new Response('',{status:404}) : new Response(pole(cti(jm)));
  };
  const koren=new T.Scene(), scena=new T.Group();
  koren.add(scena);
  const grafika={compileAsync:async()=>{},initTexture:t=>textury.push(t)};
  return {scena,stazeno,textury,posun:ms=>{ ted+=ms; },
    async pockej(podminka) {
      for(let i=0;i<3000 && !podminka();i++) {
        koren.onBeforeRender(grafika,koren,{});
        await new Promise(setImmediate);
      }
      assert.ok(podminka(),'příprava nedoběhla');
    },
    konec() {
      performance.now=puvodni.ted; globalThis.fetch=puvodni.fetch;
      if(puvodni.obraz) globalThis.createImageBitmap=puvodni.obraz; else delete globalThis.createImageBitmap;
      if(puvodni.volno) globalThis.requestIdleCallback=puvodni.volno; else delete globalThis.requestIdleCallback;
    }};
}
const matice=new T.Matrix4();
// Kreslené lidi pozná podle atributu gest, telefon v ruce se jmenuje stejně jako činnost.
function kdeJsou(scena,skutecni) {
  const ven=[];
  for(const s of scena.children) if(s.isInstancedMesh && (skutecni ? s.name.startsWith('Lidé ') : cinnosti.has(s.name) && s.geometry.attributes.gestoZ))
    for(let i=0;i<s.count;i++) { s.getMatrixAt(i,matice); ven.push([matice.elements[12],matice.elements[14],matice.elements[13],matice.elements[5]]); }
  return ven.sort((a,b)=>a[0]-b[0] || a[1]-b[1]);
}

test('Po výměně stojí stejní lidé na stejných místech, výpadek nechá kreslené a odchod uklidí vše',async()=>{
  const stary=prostredi(()=>true), kreslena=zivot(T,stary.scena,mesto(),'online',false);
  let pred;
  try {
    kreslena.krok(1,p,14,undefined,true);
    stary.posun(1500);
    kreslena.krok(1.1,p,14,undefined,true);
    await stary.pockej(()=>kreslena.modely.lide==='kreslene' && kreslena.modely.auta==='kreslene');
    assert.match(kreslena.modely.chyba,/404/);
    for(let i=0;i<40;i++) kreslena.krok(2+i/20,p,14,undefined,true);
    pred=kdeJsou(stary.scena,false);
    assert.equal(kdeJsou(stary.scena,true).length,0);
    assert.ok(pred.length>15,`jen ${pred.length} lidí`);
    kreslena.zrus();
    assert.deepEqual(stary.scena.children.map(s=>s.name),[]);
  } finally { stary.konec(); }

  const novy=prostredi(()=>false), hra=zivot(T,novy.scena,mesto(),'online',false);
  try {
    hra.krok(1,p,14,undefined,true);
    novy.posun(1500);
    hra.krok(1.1,p,14,undefined,true);
    assert.ok(kdeJsou(novy.scena,false).length>15,'do výměny chodí kreslení lidé');
    await novy.pockej(()=>hra.modely.lide==='pripraveno');
    assert.deepEqual(novy.stazeno,['vozy.bin','lide.bin'],'nejdřív auta, potom lidé');
    assert.equal(novy.textury.length,jmena.length);
    for(let i=0;i<40;i++) hra.krok(2+i/20,p,14,undefined,true);
    assert.equal(hra.modely.lide,'hotovo');
    assert.equal(kdeJsou(novy.scena,false).length,0,'kreslená síť po výměně nezůstane');
    const po=kdeJsou(novy.scena,true);
    assert.equal(po.length,pred.length);
    let sedicich=0;
    for(const [i,[x,z,y,velikost]] of po.entries()) {
      blizko(x,pred[i][0],1e-3,'x'); blizko(z,pred[i][1],1e-3,'z');
      // Kdo sedí na lavičce, má počátek na zemi. Kreslená postava se k sedáku spouštěla celá.
      const vys=y-pred[i][2], sedi=vys>.25 && vys<.45;
      assert.ok((sedi || Math.abs(vys)<.12) && velikost>.5 && velikost<1.15,`výška ${y} místo ${pred[i][2]}, měřítko ${velikost}`);
      sedicich+=sedi;
    }
    assert.ok(sedicich>=1 && sedicich<=8,`na lavičkách ${sedicich}`);
    // Encyklopedie pozná činnost člověka, na kterého paprsek míří.
    const s=novy.scena.children.find(s=>s.name.startsWith('Lidé ') && s.count);
    s.getMatrixAt(0,matice);
    const [x,y,z]=matice.elements.slice(12,15), paprsek=new T.Raycaster(new T.Vector3(x,y+1,z+4),new T.Vector3(0,0,-1));
    const zasah=paprsek.intersectObject(s);
    assert.ok(zasah.length && zasah[0].object.userData.objev.id && zasah[0].distance<4.2);
    // V dešti se otevřou deštníky, v ruce a nad hlavou.
    const dest={voda:1,den:1,mlha:0};
    for(let i=0;i<30;i++) hra.krok(5+i/20,p,14,dest,true);
    const destnik=novy.scena.children.find(s=>s.name==='destnik');
    assert.ok(destnik?.count>4,`deštníků ${destnik?.count}`);
    destnik.getMatrixAt(0,matice);
    assert.ok(matice.elements[13]>3.9 && matice.elements[13]<4.5,`držadlo ${matice.elements[13]}`);
    for(const v of kdeJsou(novy.scena,true).flat()) assert.ok(Number.isFinite(v));
    hra.zrus();
    assert.deepEqual(novy.scena.children.map(s=>s.name),[]);
  } finally { novy.konec(); }
});

test('Na přeplněném náměstí nezmizí po výměně děti ani kamarádi, jdou vedle svého dospělého',async()=>{
  // Lidí je víc než míst v textuře póz. Přednost mají nejbližší i s doprovodem.
  const mista=[-88,-64,-40,-16,16,40,64,88], radky=Array.from({length:17},(_,i)=>-104+13*i);
  const dav={...mesto(),trasy:radky.map((z,id)=>({p:[[-113,z],[113,z]],w:6,id,trida:'pedestrian',pesi:true})),
    vybaveni:[-32,-6,20,46].flatMap(z=>mista.flatMap(x=>[{x,z,druh:'bus',a:1,b:0},{x:x+8,z,druh:'bench',a:1,b:0,misto:true,okraj:.95}]))};
  const spocti=scena=>{
    const ven={lidi:0,deti:[],dospeli:[]};
    for(const s of scena.children) if(s.isInstancedMesh && (s.name.startsWith('Lidé ') || cinnosti.has(s.name.split('/')[0]) && s.geometry.attributes.gestoZ))
      for(let i=0;i<s.count;i++) {
        s.getMatrixAt(i,matice);
        const e=matice.elements;
        ven.lidi++; (e[5]<.86 ? ven.deti : ven.dospeli).push([e[12],e[14]]);
      }
    return ven;
  };
  const prubeh=async vymena=>{
    const svet=prostredi(()=>false), hra=zivot(T,svet.scena,dav,'online',false);
    try {
      hra.krok(1,p,14,undefined,vymena);
      svet.posun(1500);
      hra.krok(1.1,p,14,undefined,vymena);
      if(vymena) await svet.pockej(()=>hra.modely.lide==='pripraveno');
      for(let i=0;i<40;i++) hra.krok(2+i/20,p,14,undefined,vymena);
      return spocti(svet.scena);
    } finally { hra.zrus(); svet.konec(); }
  };
  const pred=await prubeh(false), po=await prubeh(true);
  assert.ok(pred.lidi>185,`v davu je jen ${pred.lidi} lidí`);
  assert.equal(po.lidi,176);
  // Koho je víc, než se vejde, ten chybí až za posledním nakresleným člověkem.
  const dalka=([x,z])=>Math.hypot(x-p.x,z-p.z), dosah=.94*Math.max(...po.dospeli.map(dalka));
  const maji=pred.deti.filter(d=>dalka(d)<dosah).length;
  assert.ok(maji>=5,`kreslených dětí v dosahu ${maji}`);
  assert.ok(po.deti.length>=maji,`po výměně zbylo ${po.deti.length} dětí z ${maji}`);
  for(const [x,z] of po.deti) assert.ok(po.dospeli.some(([a,b])=>Math.hypot(a-x,b-z)<1.4),'dítě jde samo');
});

test('Předmět v ruce se u kamery ztratí zároveň se svým majitelem',()=>{
  const veci=rekvizity(T,new T.Scene(),{pocet:3,svetla:{}}), prvni=new T.Matrix4().makeTranslation(-4,0,9);
  const druhy=new T.Matrix4().compose(new T.Vector3(3,1,-2),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),.7),new T.Vector3(1.04,1.04,1.04));
  const oci=new T.Matrix4().makeTranslation(.1,1.6,-.35);
  veci.zacni(); for(const m of [prvni,druhy]) veci.pridej('foto',m,oci,[1,1,1]); veci.hotovo();
  const {foto}=veci.site, majitel=foto.geometry.attributes.zMajitel, poloha=new T.Matrix4();
  [prvni,druhy].forEach((m,i)=>{
    assert.deepEqual([...majitel.array.slice(16*i,16*i+16)],[...new Float32Array(m.elements)],'grafika zná majitele předmětu '+i);
    foto.getMatrixAt(i,poloha);
    blizko(poloha.elements[13],m.elements[13]+1.6*m.elements[5],1e-5,'foťák je dál ve výšce očí');
  });
  assert.equal(majitel.meshPerAttribute,1);
  const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <color_fragment>\n#include <aomap_fragment>'};
  foto.material.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/attribute mat4 zMajitel;/);
  assert.match(shader.vertexShader,/zViditelnost=min\(zmizeniOsoby\(modelViewMatrix\*zMajitel,zZady\),/);
  // Člověk i jeho předmět používají stejný výpočet, jinak by jeden z nich zůstal.
  assert.match(readFileSync(new URL('../assets/planeta/zivot-lide-modely.js',import.meta.url),'utf8'),/,zmizeniOsoby\(vztah,zZady\)\);/);
  veci.zrus();
});
test('Vzory pro přípravu shaderů mají stejné vstupy jako skutečná postava a její taška',()=>{
  const vstupy=sit=>Object.entries(sit.geometry.attributes).map(([jm,a])=>[jm,a.array.constructor.name,a.itemSize,a.normalized,!!a.isInstancedBufferAttribute]).sort();
  const lide=postavyKrajiny(T,new T.Group(),{popisDruhu:{id:'cesta'}}), veci=rekvizity(T,new T.Group(),{pocet:3,svetla:{}});
  prazdneObrazky();
  lide.zacni(1);
  assert.ok(lide.postav({typ:'cesta',barva:.3,x:0,z:0,dx:1,dz:0,krok:1,rychlost:1.3,velikost:1,dalka:20,ujeto:0},{t:1,y:0,povrch:()=>0,teplota:18,objev:{id:'cesta'}}));
  lide.umisti(new T.Matrix4());
  veci.pridej('taska',new T.Matrix4(),new T.Matrix4(),[1,1,1]);
  const vzory=vzoryLidi(T);
  for(const [i,skutecna] of [[...lide.site.values()][0],veci.site.taska].entries()) {
    const vzor=vzory[i];
    assert.deepEqual(vstupy(vzor),vstupy(skutecna));
    assert.equal(vzor.material.customProgramCacheKey(),skutecna.material.customProgramCacheKey());
    assert.deepEqual([vzor.castShadow,vzor.receiveShadow,!!vzor.instanceColor],[skutecna.castShadow,skutecna.receiveShadow,!!skutecna.instanceColor]);
    // Síť s místem pro jediný kus překládá karta jinak než síť pro víc kusů.
    assert.ok(vzor.instanceMatrix.count>1 && vzor.count===1);
  }
  lide.zrus();
  veci.zrus();
});

test('Kdo se do textury póz nevejde, zmizí celý a místo po odešlém se uvolní',()=>{
  const scena=new T.Group(), postavyZde=postavyKrajiny(T,scena,{uspora:true,popisDruhu:{id:'cesta'}});
  // Úsporný režim má 72 řádků, lidí je sto.
  const lide=osoby('cesta',100).map((o,i)=>({...o,x:i,z:0,dx:1,dz:0,krok:1,rychlost:1.3,velikost:1,dalka:i<20 ? 90 : 2500,ujeto:0}));
  const snimek=t=>{
    let videt=0;
    postavyZde.zacni(t);
    for(const o of lide) {
      if(!postavyZde.postav(o,{t,y:0,povrch:()=>0,pocasi:undefined,teplota:18,objev:{id:o.typ}})) continue;
      videt++;
      postavyZde.umisti(new T.Matrix4().makeTranslation(o.x,0,0));
    }
    postavyZde.hotovo();
    return videt;
  };
  prazdneObrazky();
  assert.equal(snimek(1),72);
  assert.equal(snimek(1.02),72);
  assert.equal(postavyZde.radku,72);
  const radky=postavyZde.site, pouzite=[];
  for(const s of radky.values()) for(let i=0;i<s.count;i++) pouzite.push(s.geometry.attributes.radekZ.getX(i));
  assert.equal(new Set(pouzite).size,72,'každý má svůj řádek');
  // Kdo do plného davu přijde blíž k hráči, převezme místo nejvzdálenějšímu.
  const kdeStoji=()=>[...postavyZde.site.values()].flatMap(s=>Array.from({length:s.count},(_,i)=>{ s.getMatrixAt(i,matice); return matice.elements[12]; }));
  lide.unshift({typ:'cesta',barva:.377,x:-7,z:0,dx:1,dz:0,krok:1,rychlost:1.3,velikost:1,dalka:40,ujeto:0});
  assert.ok(!kdeStoji().includes(-7));
  assert.equal(snimek(1.03),72);
  assert.ok(kdeStoji().includes(-7),'nově příchozí v popředí není vidět');
  assert.equal(new Set(kdeStoji()).size,72);
  lide.shift();
  // Kdo ze záběru odejde, uvolní řádek hned v dalším snímku, i když čas stojí.
  lide.splice(0,60);
  snimek(1.02);
  assert.equal(snimek(1.02),40,'po odchodu ostatních se vejdou všichni');
  assert.equal(new Set([...postavyZde.site.values()].flatMap(s=>Array.from({length:s.count},(_,i)=>s.geometry.attributes.radekZ.getX(i)))).size,40);
  snimek(2);
  assert.equal(snimek(3),40);
  assert.equal(postavyZde.radku,40);
  postavyZde.zrus();
  assert.equal(scena.children.length,0);
});
// Obrázky postav vzniknou jen v prohlížeči, pro síť bez kreslení stačí prázdný.
function prazdneObrazky() { for(const jm of jmena) postava(jm).obraz ||= {width:4,height:4}; }
