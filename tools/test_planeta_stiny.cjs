// Skutečný WebGL test dlouhých stínů. Věž, dům s dírou, svah a dva stromy na rovině, slunce
// v různých výškách a směrech i měsíc. Každý bod země se porovná s paprskem vedeným ke světlu.
// Stejná scéna stojí jednou uprostřed světa a jednou u jeho kraje, mapa stínů jde za hráčem.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
  const b=process.env.WEBKIT?await webkit.launch():await chromium.launch(process.platform==='darwin'?
    {channel:'chromium',args:['--use-angle=metal','--ignore-gpu-blocklist','--mute-audio']}:
    {args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  try {
    const p=await b.newPage(), chyby=[];
    p.on('pageerror',e=>chyby.push(String(e)));
    p.on('console',m=>{if(m.type()==='error' && !m.location().url.endsWith('favicon.ico'))chyby.push(m.text());});
    await p.goto((process.env.PLANETA_URL||'http://127.0.0.1:8000/')+'assets/planeta/hra.css');
    for(const uspora of [false,true]) for(const kde of [[0,0],[-900,640]]) {
      const v=await p.evaluate(async ([uspora,[X,Z]])=>{
        const T=await import('../vendor/three-187/three.module.js');
        const {dlouheStiny}=await import('./dlouhe-stiny.js'), {stinKod}=await import('./stin-kod.js'), {vyskovaMapa,vyskaVMape,zabal}=await import('./vyskova-mapa.js');
        const grafika=new T.WebGLRenderer({antialias:false}), gl=grafika.getContext();
        const kvadr=(x,z,a,c)=>[[x-a,z-c],[x+a,z-c],[x+a,z+c],[x-a,z+c]];
        const dum=(p,y,dalsi)=>({p,y,x0:Math.min(...p.map(q=>q[0])),x1:Math.max(...p.map(q=>q[0])),z0:Math.min(...p.map(q=>q[1])),z1:Math.max(...p.map(q=>q[1])),...dalsi});
        // Rovina ve výšce 5 m, na východě od 300 m stoupá.
        const size=321, step=8, heights=Float32Array.from({length:size*size},(_,k)=>5+Math.max(0,(k%size-160)*step-X-300)*.25);
        const hrac={x:X,z:Z};
        const domy=[dum(kvadr(X,Z,10,10),45),dum(kvadr(X-120,Z+60,30,20),17,{diry:[kvadr(X-120,Z+60,15,8)]}),dum(kvadr(X+90,Z-110,8,8),14,{stit:true,hreben:6})];
        const krok=uspora ? 2 : 1, mapa=vyskovaMapa(domy,{size,step,heights},krok), vMape=vyskaVMape(mapa), vyska=(x,z)=>vMape(x+X,z+Z);
        const stiny=dlouheStiny(grafika,zabal(mapa),uspora);
        // Smrk stíní vždy, buk jen tolik, kolik mu zbylo listí.
        const koule={polomer:5,vrsky:new Float32Array(9).fill(12)};
        stiny.pridejKoruny('les',[[X-40,5,Z-150,1,1,koule,false],[X+40,5,Z-150,1,1,koule,true]]);
        const M=400, R=200, cil=new T.WebGLRenderTarget(M,M,{type:T.FloatType}), kamera=new T.OrthographicCamera(-1,1,1,-1,0,2);
        const mat=new T.ShaderMaterial({uniforms:stiny.uniformy,depthTest:false,blending:T.NoBlending,
          vertexShader:'varying vec2 m; void main(){ m=position.xy*200.; gl_Position=vec4(position.xy,0.,1.); }',
          fragmentShader:`varying vec2 m; ${stinKod}\nvoid main(){ gl_FragColor=vec4(dlouhyStin(vec3(m.x+${X.toFixed(1)},5.,m.y+${Z.toFixed(1)}),vec3(0.,1.,0.),0.)); }`});
        const s=new T.Scene(); s.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
        const cti=()=>{ grafika.setRenderTarget(cil); grafika.render(s,kamera); const c=new Float32Array(M*M*4); grafika.readRenderTargetPixels(cil,0,0,M,M,c); grafika.setRenderTarget(null); return c; };
        const smer=(vys,az)=>new T.Vector3(Math.cos(vys)*Math.cos(az),Math.sin(vys),Math.cos(vys)*Math.sin(az));
        // Paprsek z bodu na zemi ke světlu. Rozdíl výšky překážky a paprsku, kladný je stín.
        const paprsek=(x,z,L)=>{ const d=Math.hypot(L.x,L.z), t=L.y/d; let nej=-Infinity; for(let q=krok*2;q<620;q++) nej=Math.max(nej,vyska(x+L.x/d*q,z+L.z/d*q)-5-q*t); return nej; };
        const stromu=(x,z,L,sx)=>{ const d=Math.hypot(L.x,L.z), t=L.y/d; for(let q=3;q<260;q+=.5){ const a=x+L.x/d*q-sx, c=z+L.z/d*q+150; if(Math.hypot(a,c)<3.4 && q*t<11) return true; } return false; };
        const ven=[];
        for(const [vys,az] of [[8,3.6],[25,2.1],[45,4.4],[70,5.6],[-30,1.2]]) {
          const L=smer(vys*Math.PI/180,az), S=L.clone().multiplyScalar(L.y<0?-1:1);
          for(let i=0;i<14;i++) stiny.krok(L,0,.4,hrac);
          const c=cti(); let spatne=0, celkem=0, stinu=0; const kde=[];
          for(let j=3;j<M;j+=6) for(let i=3;i<M;i+=6) {
            const x=(i+.5)/M*2*R-R, z=(j+.5)/M*2*R-R, w=1.8*krok, okoli=[[0,0],[w,0],[-w,0],[0,w],[0,-w]].map(([a,b])=>paprsek(x+a,z+b,S)), q=okoli[0];
            // Na samém okraji stínu a uvnitř domů se nesoudí. Stromy mají vlastní zkoušku.
            if(!(okoli.every(a=>a>.6*krok) || okoli.every(a=>a<0)) || vyska(x,z)>5.3 || [-40,40].some(k=>{ for(let d=0;d<130;d+=2) if(Math.hypot(x+S.x/Math.hypot(S.x,S.z)*d-k,z+S.z/Math.hypot(S.x,S.z)*d+150)<9) return true; return false; })) continue;
            const h=c[4*(i+j*M)]; celkem++; if(q>0) stinu++;
            if(q>0 ? h<.9 : h>.1) { spatne++; kde.push([Math.round(x),Math.round(z),+q.toFixed(1),+h.toFixed(2)]); }
          }
          const strom=k=>{ const d=Math.hypot(S.x,S.z), t=S.y/d, od=Math.min(100,6/t); const x=k-S.x/d*od, z=-150-S.z/d*od; const i=Math.round((x+R)/(2*R)*M-.5), j=Math.round((z+R)/(2*R)*M-.5); return i<0||j<0||i>=M||j>=M||!stromu(x,z,S,k) ? null : +c[4*(i+j*M)].toFixed(2); };
          ven.push({vys,kde,spatne,celkem,stinu,smrk:strom(-40),buk:strom(40)});
        }
        // Mraky a slunce na obzoru stíny zruší, bez mapy žádné nejsou.
        const L=smer(.6,1); for(let i=0;i<14;i++) stiny.krok(L,0,.9,hrac);
        const nejvic=()=>{ const c=cti(); let m=0; for(let i=0;i<c.length;i+=4) m=Math.max(m,c[i]); return m; };
        const jasno=nejvic(); stiny.krok(L,.5,.9,hrac); const polojasno=nejvic(); stiny.krok(L,1,.9,hrac); const zatazeno=nejvic(); stiny.krok(new T.Vector3(1,.01,0),0,.9,hrac); const obzor=nejvic();
        // Nový směr se počítá po jednom průchodu za snímek, do té doby platí starý celý.
        for(let i=0;i<14;i++) stiny.krok(L,0,.9,hrac); const pred=cti(); const L2=smer(.6,1.5); let zmenen=0; for(let i=0;i<14 && !zmenen;i++){ stiny.krok(L2,0,.9,hrac); const c=cti(); if(c.some((q,k)=>Math.abs(q-pred[k])>.01)) zmenen=i+1; }
        // Pár kroků hráče mapu nemění, po delší cestě se spočítá nová kolem něj. Stíny se při tom nepohnou.
        for(let i=0;i<28;i++) stiny.krok(L2,0,.9,hrac); const stred=()=>stiny.uniformy.stredStinu.value.toArray().join(), [doma,obraz]=[stred(),cti()];
        for(let i=0;i<28;i++) stiny.krok(L2,0,.9,{x:X+20,z:Z}); const kousek=stred()===doma;
        for(let i=0;i<28;i++) stiny.krok(L2,0,.9,{x:X+90,z:Z-70}); const nove=stiny.uniformy.stredStinu.value.clone(), jinde=cti(); let posunuto=0; for(let i=0;i<jinde.length;i+=4) if(Math.abs(jinde[i]-obraz[i])>.02) posunuto++;
        const daleko=Math.hypot(nove.x-X-90,nove.y-Z+70);
        stiny.zrus(); mat.dispose(); cil.dispose(); grafika.dispose();
        return {ven,jasno,polojasno,zatazeno,obzor,zmenen,kousek,daleko,posunuto};
      },[uspora,kde]);
      console.log(uspora?'úsporně':'naplno',kde.join(),JSON.stringify(v));
      assert.deepEqual(chyby,[]);
      for(const q of v.ven) {
        assert.ok(q.stinu>=5 && q.celkem-q.stinu>1000,`Slunce ${q.vys}°: málo stínu k porovnání (${q.stinu})`);
        assert.equal(q.spatne,0,`Slunce ${q.vys}°: špatně ${JSON.stringify(q.kde)}`);
        if(q.smrk!==null) assert.ok(q.smrk>.9,`Slunce ${q.vys}°: smrk nestíní (${q.smrk})`);
        if(q.buk!==null) assert.ok(Math.abs(q.buk-.4)<.03,`Slunce ${q.vys}°: holý buk stíní ${q.buk} místo 0,4`);
      }
      assert.ok(v.ven.filter(q=>q.smrk!==null && q.buk!==null).length>=3);
      assert.ok(v.jasno>.98 && Math.abs(v.polojasno-.5)<.02 && v.zatazeno===0 && v.obzor===0);
      assert.ok(v.zmenen>4,'Stíny se vyměnily dřív, než byly hotové');
      assert.ok(v.kousek && v.daleko<8,`Mapa nejde za hráčem: ${v.kousek}, ${v.daleko} m`);
      assert.ok(v.posunuto<40,`Posunem mapy se změnilo ${v.posunuto} bodů stínu`);
    }
  } finally { await b.close(); }
})().catch(e=>{console.error(e);process.exit(1);});
