// Playwright a lokální server podle docs/vyvoj.md. Vzorky zůstávají v paměti
// OfflineAudioContext a nejdou do reproduktorů. Nepotřebujeme mikrofon.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
  const browser=await (process.env.WEBKIT ? webkit : chromium).launch();
  try {
    const stranka=await browser.newPage({serviceWorkers:'block'});
    const url=new URL('assets/planeta/test-zvuk.html',process.env.PLANETA_URL || 'http://127.0.0.1:8000/');
    await stranka.route(url.href,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Zvuk</title>'}));
    await stranka.goto(url.href);
    const data=await stranka.evaluate(async()=>{
      const {ozvuceni}=await import('./zvuky.js');
      // Oba moduly sdílejí registr aktivních zdrojů i po verzování importů.
      const zdroj=performance.getEntriesByType('resource').find(o=>new URL(o.name).pathname.endsWith('/zvuk-prostor.js'));
      const {zvukovaScena}=await import(zdroj.name);
      const vysledky={};
      const hz=44100;
      for(const typ of ['more','auto','mesto','les','beh','jet','dest','snih','prales','noc','ara','kolo','hejno','bezec','pevec','kachna','pes','benzin','nafta','elektro','sterk']) {
        const ctx=new OfflineAudioContext(2,6*hz,hz);
        let cas=0,otevreno=0,zavreno=0,ticho=0;
        // OfflineAudioContext začne počítat až na konci. Předem rozvrhneme
        // všech šest sekund automatiky jako při 30 snímcích za sekundu.
        window.AudioContext=class {
          constructor() {
            otevreno++;
            return new Proxy(ctx,{get:(o,k)=>{
              if(k==='currentTime') return cas;
              if(k==='resume') return async()=>{};
              if(k==='suspend') return async()=>{ticho++;};
              if(k==='close') return async()=>{zavreno++;};
              return typeof o[k]==='function' ? o[k].bind(o) : o[k];
            }});
          }
        };
        const d={size:41,step:8,waterLevel:0,kod:new Uint8Array(41**2).fill(typ==='les'?10:50),
          heights:Array(41**2).fill(3),origin:[14,50]};
        if(typ==='more') d.heights=d.heights.map((v,k)=>(k%41>20?-1:v));
        if(typ==='prales'||typ==='noc') {
          d.kod.fill(10);
          d.origin=[-60.145,-2.613];
          d.oblast={prales:true,stat:'BRA',biom:1};
        }
        const s=zvukovaScena(d,()=>0,()=>0);
        const p={smer:0,x:0,y:3,z:0,rychlost:typ==='jet'?29:typ==='beh'?3.2:0,
          vy:0,stoji:typ!=='jet',leti:typ==='jet',vyska:0};
        const stav={den:typ==='les'||typ==='noc'?0:1,voda:Number(typ==='dest'||typ==='snih'),
          snih:typ==='snih',vitr:.47,soumrak:0,cas};
        if(['benzin','nafta','elektro','sterk'].includes(typ)){
          Object.assign(p,{ridi:true,motor:typ==='sterk'?'benzin':typ,stupen:1,otacky:typ==='elektro'?0:850});
          if(typ==='sterk')d.trasy=[{p:[[-15,0],[15,0]],w:4,trida:'track'}];
        }
        if(typ==='mesto')s.zdroje=[{x:3,y:3,z:0,typ:'rozhovor',barva:.3,dalka:9}];
        if(typ==='auto')s.zdroje=[{x:5,y:3,z:0,typ:'auto',barva:.3,auto:true,dalka:25,jizda:9}];
        if(typ==='kolo')s.zdroje=[{x:2,y:3,z:0,typ:'kolo',barva:.3,auto:true,dalka:4,jizda:4}];
        if(typ==='ara')s.zdroje=[{x:4,y:5,z:0,typ:'ara',barva:.3,dalka:16,rychlost:9}];
        if(typ==='hejno')s.zdroje=[{x:1,y:3,z:0,typ:'holub',barva:.3,dalka:1,vyskaLetu:1}];
        if(typ==='bezec')s.zdroje=[{x:2,y:3,z:0,typ:'beh',barva:.45,dalka:4,krok:1,rychlost:3}];
        if(['pevec','kachna','pes'].includes(typ)) s.zdroje=[{x:1.55,y:3,z:0,typ,barva:.722,dalka:2.4,krok:1}];
        const scena=ozvuceni();
        scena.krok(p,stav,d,false);
        if(otevreno || scena.zapnuto()) throw Error('Zvuk se spustil bez tlačítka');
        if(!scena.zapni() || !scena.zapni() || !scena.zapnuto()) throw Error('Zvuk se nezapnul');
        scena.krok(p,stav,d,true);
        for(let i=0;i<180;i++){
          cas=stav.cas=i/30;
          if(p.ridi && cas>=3)Object.assign(p,{rychlost:14,otacky:typ==='elektro'?3800:2640,zaberMotoru:.88,stupen:3});
          if(typ==='bezec') s.zdroje[0].fazeKroku=1.5*cas;
          p.smer=i>90?Math.PI:0;
          scena.krok(p,stav,d,false);
        }
        const audio=await ctx.startRendering();
        function kanal(c) {
          const hodnoty=audio.getChannelData(c);
          const energie=(od,do_)=>{
            let e=0;
            for(let i=hz*od;i<hz*do_;i++)e+=hodnoty[i]**2;
            return 10*Math.log10(e/((do_-od)*hz));
          };
          return [energie(1,3),energie(4,6),hodnoty.reduce((m,x)=>Math.max(m,Math.abs(x)),0),energie(0,.5)];
        }
        vysledky[typ]=[kanal(0),kanal(1)];
        scena.zrus(); scena.zrus(); s.zrus();
        if(otevreno!==1 || zavreno!==1 || ticho!==1 || scena.zapnuto()) throw Error('Chyba životního cyklu');
      }
      return vysledky;
    });
    for(const [typ,kanaly] of Object.entries(data)) {
      for(const [pred,po,vrchol] of kanaly) {
        assert.ok(pred> -80 && po> -80 && vrchol>0 && vrchol<.92,typ+' mimo rozsah');
      }
      if(['more','auto','mesto','kolo','bezec'].includes(typ)) {
        const [levy,pravy]=kanaly;
        assert.ok(pravy[0]>levy[0]+1 && levy[1]>pravy[1]+1,typ+' při otočení nezměnil stranu');
      }
    }
    assert.ok(data.dest[0][0]>data.snih[0][0]+2);
    assert.ok(data.beh[0][0]>data.les[0][0]+2);
    assert.ok(data.ara[1][3]>data.ara[0][3]+3 && data.hejno[1][3]>data.hejno[0][3]+1);
    for(const druh of ['pevec','kachna','pes']) assert.ok(data[druh][1][3]>data[druh][0][3]+.65,druh);
    assert.ok(data.prales[0][0]>data.les[0][0]+1);
    assert.ok(Math.abs(data.noc[1][1]-data.prales[1][1])>.4);
    for(const typ of ['benzin','nafta','elektro','sterk']){
      assert.ok(data[typ][0][1]>data[typ][0][0]+1,typ+' nereaguje na rozjezd');
    }
    assert.ok(data.elektro[0][0]<data.benzin[0][0]-4);
    assert.ok(data.sterk[0][1]>data.benzin[0][1]);
    console.log('Zvuk v pořádku. Počet scén',Object.keys(data).length);
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
