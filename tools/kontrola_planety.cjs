// Počítá nad výstupem sestaveným pro hru. Nemá druhý zdroj absolutní pravdy.
// Prahy slouží k výběru míst na ruční kontrolu. Zjištění sama nejsou chybami.
'use strict';
const zaokr=x=>Number.isFinite(x)?+x.toFixed(2):null;
const procento=(n,d)=>d?zaokr(100*n/d):null;
const znameZdroje=new Set(['patra','model','dmp','openBuildings','ghsl','okoli','odhad','snimky','podobne']);
function pridej(h,k,n=1) {h[k]=(h[k]||0)+n;}
function podily(b) {
  return {...b,primoPct:procento(b.primo,b.celkem),odvozenoPct:procento(b.odvozeno,b.celkem),
    odhadPct:procento(b.odhad,b.celkem),neznamePct:procento(b.nezname,b.celkem),
    barvaStrechyPct:procento(b.barvaStrechy,b.celkem)};
}
function percentil(a,q) {
  return a.length?zaokr(a[Math.round((a.length-1)*q)]):null;
}

async function zmer(d,hra={}) {
  const {povrch,doMapy,vBudove,meze,MEZ}=await import('../assets/planeta/prostor.js');
  const {puvodVysky}=await import('../assets/planeta/podklady.js');
  const {hloubkaVody}=await import('../assets/planeta/spad.js');
  const {size,step,heights,nabrezi,waterLevel,meta={}}=d;
  if(!Number.isInteger(size)||size<3||size%2===0||!(step>0)||heights.length!==size*size||
     nabrezi && nabrezi.length!==heights.length || !Number.isFinite(waterLevel)) throw Error('Neplatná mřížka');
  const mez=Math.min(MEZ,step*(size-1)/2),plocha=(2*mez/1000)**2;
  const uvnitr=(x,z)=>Math.abs(x)<=mez && Math.abs(z)<=mez;
  const teren=povrch(d),varovani={},priklady={};
  if(meta.spad && d.hloubky?.length!==heights.length) throw Error('Chybí mřížka hloubek pro vodu se spádem');
  // Voda se spádem má lokální hladinu. Mřížka hloubek používá stejné
  // trojúhelníky jako terén, ale kladná hodnota znamená ponoření.
  const hloubka=meta.spad?hloubkaVody(d):null;
  const ponor=(x,z,y)=>hloubka?hloubka(x,z):-y;
  function poloha(x,z) {return doMapy(d.origin,x,z).map(v=>+v.toFixed(6));}
  function oznac(typ,x,z,hodnota,info={}) {
    pridej(varovani,typ);
    const a=priklady[typ]??=[];
    if(a.length>=3 && hodnota<=a.at(-1).hodnota) return;
    a.push({bod:poloha(x,z),hodnota:zaokr(hodnota),...info});
    a.sort((a,b)=>b.hodnota-a.hodnota);
    if(a.length>3) a.pop();
  }

  // Výška nad herní hladinou i zpět dopočtená výška v místním modelu reliéfu.
  let voda=0,hrany=0,maxSklon=0;
  const vysky=[],stred=(size-1)/2;
  function uzel(i) {return heights[i]<=0?heights[i]:heights[i]+(nabrezi?.[i]??0);}
  function platny(i) {return Number.isFinite(heights[i]) && (!nabrezi || Number.isFinite(nabrezi[i])) &&
    (!hloubka || Number.isFinite(d.hloubky[i]));}
  function mokry(i) {return hloubka?d.hloubky[i]>0:uzel(i)<=0;}
  for(let i=0;i<heights.length;i++) {
    const x=(i%size-stred)*step,z=(Math.floor(i/size)-stred)*step;
    if(!uvnitr(x,z)) continue;
    if(!platny(i)) {oznac('uzelNeplatny',x,z,1);continue;}
    const v=uzel(i);
    vysky.push(v+waterLevel);
    if(mokry(i)) {voda++;continue;}
    for(const j of [i+1,i+size]) {
      if(j===i+1?x+step>mez:z+step>mez) continue;
      if(!platny(j)||mokry(j)) continue;
      const sklon=100*Math.abs(v-uzel(j))/step;
      hrany++;
      maxSklon=Math.max(maxSklon,sklon);
      if(sklon>100) oznac('srazPct',x,z,sklon,{odM:zaokr(v+waterLevel),doM:zaokr(uzel(j)+waterLevel)});
    }
  }
  vysky.sort((a,b)=>a-b);
  const relief={uzly:vysky.length,voda,vodaPct:procento(voda,vysky.length),referencniM:waterLevel,
    hladinaM:meta.spad?null:waterLevel,
    minM:percentil(vysky,0),medianM:percentil(vysky,.5),maxM:percentil(vysky,1),
    hranySous:hrany,maxSklonPct:hrany?zaokr(maxSklon):null};

  const b={celkem:0,primo:0,odvozeno:0,odhad:0,nezname:0,zdroje:Object.create(null),barvaStrechy:0,
    testVody:0,zvysene:0,bezVzorku:0};
  const ctverce=new Map(),vyskyStaveb=[];
  for(const [index,o] of d.domy.entries()) {
    if(o.p.length<3 || [o.p,...(o.diry||[])].some(p=>p.some(([x,z])=>!Number.isFinite(x)||!Number.isFinite(z)))) {
      oznac('neplatnyPudorys',0,0,1,{index});
      continue;
    }
    const {x0,x1,z0,z1}=meze(o.p),x=(x0+x1)/2,z=(z0+z1)/2;
    if(!uvnitr(x,z)) continue;
    b.celkem++;
    const puvod=puvodVysky(o);
    const zdroj=o.zdroj||(puvod==='zapis'?'vyska':'neznamy');
    pridej(b.zdroje,zdroj);
    if(puvod==='zapis') b.primo++;
    else if(znameZdroje.has(zdroj)) b[puvod]++;
    else b.nezname++;
    if(o.krytina!=null) b.barvaStrechy++;
    const vyska=o.vyska+o.hreben;
    if(![o.vyska,o.hreben,o.y,o.min].every(Number.isFinite)||o.vyska<0||o.hreben<0||o.y<o.min-.01)
      oznac('neplatnaVyska',x,z,1,{index,zdroj});
    else {
      vyskyStaveb.push(vyska);
      if(vyska>140) oznac('vysokaStavbaM',x,z,vyska,{index,zdroj});
    }
    const i=Math.min(Math.floor(x/100),Math.ceil(mez/100)-1),j=Math.min(Math.floor(z/100),Math.ceil(mez/100)-1);
    const k=i+','+j;
    if(!ctverce.has(k)) ctverce.set(k,{x:i*100+50,z:j*100+50,n:0});
    ctverce.get(k).n++;
    // Testujeme vnitřek skutečného polygonu. Samotné těžiště může ležet
    // ve dvoře nebo mimo půdorys u staveb ve tvaru písmene U.
    if(o.podchod) {b.zvysene++;continue;}
    const vzorky=[];
    let podVodou=0;
    for(let i=0;i<5;i++) for(let j=0;j<5;j++) {
      const px=x0+(x1-x0)*(i+.5)/5,pz=z0+(z1-z0)*(j+.5)/5;
      if(!uvnitr(px,pz)||!vBudove(o,px,pz)) continue;
      const y=teren(px,pz);
      if(!Number.isFinite(y)) continue;
      vzorky.push(y);
      if(ponor(px,pz,y)>.05) podVodou++;
    }
    if(vzorky.length<3) {b.bezVzorku++;continue;}
    b.testVody++;
    if(podVodou>=.7*vzorky.length)
      oznac('stavbaNaVodePct',x,z,100*podVodou/vzorky.length,{index,zdroj,vzorky:vzorky.length});
    const rozdil=Math.max(...vzorky)-Math.min(...vzorky);
    if(rozdil>8 && rozdil>.35*Math.hypot(x1-x0,z1-z0))
      oznac('zakladyNaSvahuM',x,z,rozdil,{index,zdroj});
  }
  b.maxNaHa=0;
  for(const {x,z,n} of ctverce.values()) {
    b.maxNaHa=Math.max(b.maxNaHa,n);
    if(n>70) oznac('husteNaHa',x,z,n);
  }
  b.naKm2=zaokr(b.celkem/plocha);
  if(b.naKm2>3500) oznac('husteNaKm2',0,0,b.naKm2);
  vyskyStaveb.sort((a,b)=>a-b);
  b.maxM=percentil(vyskyStaveb,1);
  b.p95M=percentil(vyskyStaveb,.95);

  // Jeden test na nepřekrývající se úsek délky 16 m měřené po lomené
  // čáře. Ignorujeme nadjezdy, lávky, schody, pěšiny i železnice.
  let useky=0,naSousi=0,maxVozovka=0;
  for(const [index,t] of d.trasy.entries()) {
    if(t.most||t.niveleta||t.koleje||!['motorway','trunk','primary','secondary','tertiary','minor','service','busway'].includes(t.trida) ||
       ['pedestrian','cycleway','footway','steps'].includes(t.podtrida)||!t.p.length) continue;
    // Chybně převedené světové souřadnice nesmí spustit vzorkování
    // milionů kilometrů. Worker už trasy ořízl na místní výřez.
    if(t.p.some(([x,z])=>!Number.isFinite(x)||!Number.isFinite(z)||Math.max(Math.abs(x),Math.abs(z))>size*step)) {
      oznac('neplatnaTrasa',0,0,1,{index});continue;
    }
    let body=[],krok=0;
    for(let i=1;i<t.p.length;i++) {
      const [x0,z0]=t.p[i-1],dx=t.p[i][0]-x0,dz=t.p[i][1]-z0,delka=Math.hypot(dx,dz);
      if(!delka) continue;
      for(;krok<=delka;krok+=4) {
        const x=x0+dx*krok/delka,z=z0+dz*krok/delka;
        if(!uvnitr(x,z)) {body=[];continue;}
        const y=teren(x,z);
        body.push([x,z,y,ponor(x,z,y)]);
        if(body.length<5) continue;
        const [px,pz]=body[2],info={index,trida:t.trida};
        useky++;
        if(body.every(p=>p[3]>.1)) oznac('silniceVeVode',px,pz,16,info);
        if(body.every(p=>p[3]<0)) {
          naSousi++;
          const sklon=100*Math.abs(body[4][2]-body[0][2])/16;
          maxVozovka=Math.max(maxVozovka,sklon);
          if(sklon>25) oznac('silniceSklonPct',px,pz,sklon,info);
        }
        body=[body[4]];
      }
      krok-=delka;
    }
  }
  const silnice={useky16m:useky,naSousi,maxSklonPct:naSousi?zaokr(maxVozovka):null};
  const zaloha=!!(meta.zaloha||hra.zaloha);
  const podklady={...meta,dem:zaloha?'náhradní':meta.terrainZoom!=null?'načteno':'nezjištěno',
    vektory:meta.vectorTiles==null?'nezjištěno':!meta.vectorTiles?'nevyžádáno':!meta.vectorLoaded?'chybí':
      meta.vectorLoaded<meta.vectorTiles?'část':'načteno',omezene:!!meta.limited};
  return {verze:d.verze,stat:d.stat,biom:d.biom,plochaKm2:plocha,krokM:step,podklady,relief,
    stavby:podily(b),silnice,varovani,priklady};
}

function souhrn(radky) {
  function skupina(a) {
    const b={celkem:0,primo:0,odvozeno:0,odhad:0,nezname:0,zdroje:Object.create(null),testVody:0,barvaStrechy:0};
    const s={vybrano:a.length,zmereno:0,sChybou:0,sVystavbou:0,dem:{},vektory:{},omezene:0,spad:0,
      pouziteVrstvy:{},sit:{},silniceUseky16m:0,silniceNaSousi:0,hranySous:0,varovani:{},mistaSVarovanim:{}};
    for(const r of a) {
      if(r.chyby?.length) s.sChybou++;
      for(const [k,v] of Object.entries(r.sit||{})) pridej(s.sit,k,v);
      const m=r.mereni;
      if(!m) continue;
      s.zmereno++;
      if(m.stavby.celkem) s.sVystavbou++;
      for(const k of ['dem','vektory']) pridej(s[k],m.podklady[k]);
      for(const k of ['gem15','worldcover','chm','populace','druzice','ortofoto','openBuildings','overture','vida','ghsl'])
        if(r.hra?.vrstvy?.[k]) pridej(s.pouziteVrstvy,k);
      if(m.podklady.omezene) s.omezene++;
      if(m.podklady.spad) s.spad++;
      for(const k of ['celkem','primo','odvozeno','odhad','nezname','testVody','barvaStrechy']) b[k]+=m.stavby[k];
      for(const [k,n] of Object.entries(m.stavby.zdroje)) pridej(b.zdroje,k,n);
      s.silniceUseky16m+=m.silnice.useky16m;
      s.silniceNaSousi+=m.silnice.naSousi;
      s.hranySous+=m.relief.hranySous;
      for(const [k,n] of Object.entries(m.varovani)) {
        pridej(s.varovani,k,n);
        pridej(s.mistaSVarovanim,k);
      }
    }
    s.stavby=podily(b);
    return s;
  }
  function podle(k) {
    return Object.fromEntries([...new Set(radky.map(r=>r[k]))].sort().map(v=>[v,skupina(radky.filter(r=>r[k]===v))]));
  }
  return {seed:radky[0]?.seed,url:radky[0]?.url,celkem:skupina(radky),vrstvy:podle('vrstva'),kontinenty:podle('kontinent')};
}
module.exports={zmer,souhrn};
