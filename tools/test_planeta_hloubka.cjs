// Skutečný WebGL test. Nad červenou plochou leží zelená, přesně
// ve stejné výšce nebo o několik mm výš. Porovnáváme vnitřek,
// kde se mají zelenat všechny pixely bez ohledu na úhel a pořadí sítí.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
  const b=process.env.WEBKIT?await webkit.launch():await chromium.launch(process.platform==='darwin'?
    {channel:'chromium',args:['--use-angle=metal','--ignore-gpu-blocklist']}:
    {args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const p=await b.newPage();
    const chyby=[];
    p.on('pageerror',e=>chyby.push(String(e)));
    p.on('console',m=>{if(m.type()==='error' && !m.location().url.endsWith('favicon.ico'))chyby.push(m.text());});
    await p.goto((process.env.PLANETA_URL||'http://127.0.0.1:8000/')+'assets/planeta/hra.css');
    // Nový vzhled používá obrácenou hloubku, kde ji zařízení má přesnou.
    for(const obracena of [false,true]){
    const vysledek=await p.evaluate(async obracena=>{
      const T=await import('../vendor/three-187/three.module.js');
      const {presnaHloubka}=await import('./presna-hloubka.js');
      const {materialPovrchu}=await import('./povrchy.js');
      const {rozlisVrstvy}=await import('./vrstvy-zeme.js');
      // Oba úseky mají stejnou šířku, podobný směr a patří jiným dílům.
      const prvni={x:-8,z:-12,dx:1,dz:24,len:Math.hypot(1,24),w:6};
      const druhy={...prvni,x:-6,dx:-1};
      rozlisVrstvy([{cesty:[druhy]},{cesty:[prvni]}]);
      if(druhy.vrstva!==prvni.vrstva+1)throw Error('Nerozlišený překryv');
      const platno=document.createElement('canvas'),umi=presnaHloubka(platno,false);
      if(obracena && !umi)return {umi};
      const grafika=new T.WebGLRenderer({canvas:platno,logarithmicDepthBuffer:true,reversedDepthBuffer:obracena,antialias:false});
      if(grafika.capabilities.reversedDepthBuffer!==obracena)throw Error('Jiná hloubka, než test žádal');
      grafika.setSize(128,128);
      const scena=new T.Scene();
      const kamera=new T.PerspectiveCamera(28,1,.075,66000);
      const material=materialPovrchu(true,{pas:'mirne'});
      function plocha(zeleny) {
        const g=new T.PlaneGeometry(880,860,zeleny?3:1,zeleny?1:4);
        g.rotateX(-Math.PI/2);
        const n=g.attributes.position.count;
        g.setAttribute('poradi',new T.BufferAttribute(new Uint8Array(n).fill(zeleny?druhy.vrstva:prvni.vrstva),1));
        g.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:n},()=>zeleny?[0,1,0]:[1,0,0]).flat(),3));
        for(let i=0;i<n;i++)g.attributes.uv.setXY(i,-3.04,i);
        const m=new T.Mesh(g,material);
        scena.add(m);
        return m;
      }
      const a=plocha(true),b=plocha(false);
      scena.add(new T.AmbientLight(0xffffff,2.1));
      const gl=grafika.getContext(),barvy=new Uint8Array(24*24*4);
      const pocty={};let spatne=0,celkem=0,snimky=0;
      for(const mezera of [0,.006])for(const smer of [1,-1])for(const d of [15,90,480,1050]){
        a.position.y=mezera;
        a.renderOrder=smer;
        b.renderOrder=-smer;
        for(let i=-6;i<=6;i++){
          const u=i*.136;
          kamera.position.set(Math.sin(u)*d,.48*d,Math.cos(u)*d);
          kamera.lookAt(0,0,0);
          grafika.render(scena,kamera);
          gl.readPixels(52,52,24,24,gl.RGBA,gl.UNSIGNED_BYTE,barvy);
          for(let j=0;j<barvy.length;j+=4){
            if(barvy[j+1]<=barvy[j]){spatne++;const k=[mezera,d,smer].join('/');pocty[k]=(pocty[k]||0)+1;}
            celkem++;
          }
          snimky++;
        }
      }
      material.dispose();grafika.dispose();
      return {umi,spatne,celkem,snimky,pocty};
    },obracena);
    console.log(obracena?'obrácená':'logaritmická',vysledek);
    assert.deepEqual(chyby,[]);
    if(obracena && !vysledek.umi){console.log('Zařízení přesnou obrácenou hloubku nemá, hra zůstane u logaritmické.');continue;}
    assert.equal(vysledek.spatne,0);
    }
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
