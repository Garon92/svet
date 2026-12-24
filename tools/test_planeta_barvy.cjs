// Skutečný WebGL test barev podle družice: moře ve výřezu i na obzoru, pěna v laguně
// koruny stromů a stín svahu. Krajina i snímek jsou vymyšlené, žádná mapová služba se nevolá.
// Na závěr obzor za mořem bez internetu, tedy bez jediného snímku.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
  const b=await chromium.launch(process.platform==='darwin'?
    {channel:'chromium',args:['--use-angle=metal','--ignore-gpu-blocklist','--mute-audio']}:
    {args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  try {
    const p=await b.newPage(), chyby=[];
    p.on('pageerror',e=>chyby.push(String(e)));
    p.on('console',m=>{if(m.type()==='error' && !m.location().url.endsWith('favicon.ico'))chyby.push(m.text());});
    const adresa=process.env.PLANETA_URL||'http://127.0.0.1:8000/';
    await p.route(u=>!String(u).startsWith(adresa),r=>{chyby.push('dotaz na '+r.request().url());return r.abort();});
    await p.goto(adresa+'assets/planeta/hra.css');
    const v=await p.evaluate(async()=>{
      const T=await import('../vendor/three-187/three.module.js');
      const {letecky}=await import('./letecky.js'), {ovzdusi}=await import('./ovzdusi.js'), {obzor}=await import('./obzor.js');
      const {snimekKoruny,cteniZeme}=await import('./letecky-kresba.js'), {slunceFoceni,prazdneSnimky}=await import('./letecky.js');
      const n=321, krok=8, r=1280;
      const grafika=new T.WebGLRenderer({antialias:false});
      grafika.setSize(128,128);
      const gl=grafika.getContext();
      // Barvy z ročního snímku Sentinel-2 po osminách světa, sever nahoře.
      const plochy={cerna:[2,5,4],zelenava:[8,17,12],modra:[7,17,34],laguna:[52,142,150],kal:[126,112,78],les:[9,15,8]};
      const nazvy=Object.keys(plochy);
      const druh=x=>nazvy[Math.min(5,Math.max(0,Math.floor((x+7680)/2560)))];
      const m=256, sirka=24576, body=new Uint8Array(m*m*4);
      for(let i=0;i<m*m;i++) body.set([...plochy[druh((i%m+.5)/m*sirka-sirka/2)],255],i*4);
      const obraz=new T.DataTexture(body,m,m);
      obraz.magFilter=T.LinearFilter; obraz.minFilter=T.LinearMipmapLinearFilter; obraz.generateMipmaps=obraz.needsUpdate=true;

      function svet(hloubky,{meta={more:true},waterLevel=0,vyskyDal=()=>-40,posun=0,snimky=true,mraz=false}={}) {
        const heights=Float32Array.from({length:n*n},(_,k)=>-hloubky((k%n-160)*krok,(Math.floor(k/n)-160)*krok));
        const teren={body:new Float32Array(n*n*3),barvy:new Float32Array(n*n*3).fill(.2)};
        for(let k=0;k<n*n;k++) teren.body.set([(k%n-160)*krok,heights[k],(Math.floor(k/n)-160)*krok],k*3);
        const pohori={n:257,krok:320,pole:Float32Array.from({length:257*257},(_,k)=>vyskyDal((k%257-128)*320,(Math.floor(k/257)-128)*320))};
        const data={size:n,step:krok,heights,waterLevel,origin:[-151.7,-16.5],meta,pohori,oblast:{snih:4500,pas:'tropy'}};
        const snimek=letecky({uspora:false,internet:()=>false}).svet(data.origin,data,teren).uniformy;
        if(snimky) {
          snimek.snimekVnitrni.value=obraz;
          snimek.silaDruzice.value.set(1,0);
          snimek.mistoVnitrni.value.set(.5+posun/sirka,.5,1/sirka,0);
        }
        const scena=new T.Scene(), cas={value:0};
        const hloubka=Uint8Array.from(heights,h=>Math.min(255,Math.max(0,Math.round(128-8*h))));
        const vzduch=ovzdusi(scena,cas,hloubka,data,false,snimek);
        // Bez oparu, odlesku slunce a vln je vidět jen vlastní barva vody.
        vzduch.uniformy.o_vzduch.value.x=0;
        vzduch.uniformy.vitr.value=0;
        vzduch.uniformy.sun.value.set(.9,.35,.2).normalize();
        const zrno=new T.DataTexture(new Uint8Array(4).fill(128),1,1);
        zrno.needsUpdate=true;
        // Mráz: moře je zamrzlé a od hladiny výš leží souvislý sníh.
        const pocasiZeme={value:new T.Vector4(0,0,mraz?-500:99999,mraz?1:0)};
        if(mraz) { vzduch.uniformy.zamrz.value.set(1,1,1,1); vzduch.uniformy.svitLedu.value.set(1,1,1); }
        const dal=obzor(T,data,teren,false,{sezona:{value:new T.Vector3()},zrno:{value:zrno},pocasiZeme,zamrz:vzduch.uniformy.zamrz},snimek,vzduch.uniformy);
        scena.add(dal);
        scena.traverse(o=>{if(o.userData.druh==='nebe')o.visible=false;});
        const voda=scena.children.find(o=>o.userData.druh==='voda');
        return {cas,voda,dal,foto(x,z,vyska=300,uhel=20){
          const kamera=new T.PerspectiveCamera(uhel,1,1,60000);
          kamera.position.set(x,vyska,z+.01); kamera.lookAt(x,0,z);
          grafika.render(scena,kamera);
          const c=new Uint8Array(128*128*4);
          gl.readPixels(0,0,128,128,gl.RGBA,gl.UNSIGNED_BYTE,c);
          let s=[0,0,0], bile=0;
          for(let i=0;i<c.length;i+=4) { for(let j=0;j<3;j++) s[j]+=c[i+j]; if(Math.min(c[i],c[i+1],c[i+2])>150) bile++; }
          return {barva:s.map(q=>Math.round(q/(128*128))),bile:bile/(128*128)};
        }};
      }
      const vysledek={};
      // Hluboké moře ve výřezu. Snímek se posune tak, aby pod kamerou byla každá barva.
      vysledek.vyrez=Object.fromEntries(nazvy.slice(0,4).map((j,i)=>{
        const s=svet(()=>14,{posun:-6400+2560*i}); s.dal.visible=false;
        return [j,s.foto(0,0).barva];
      }));
      // Obzor: moře do dálky, na snímku tři tmavé odstíny, laguna, kalné ústí a les.
      const hrb=(x,z)=>z<-4000?25:-40, obzorMore=svet(()=>14,{vyskyDal:hrb});
      obzorMore.voda.visible=false;
      vysledek.obzor=Object.fromEntries(nazvy.map((j,i)=>[j,obzorMore.foto(-6400+2560*i,2600,900).barva]));
      vysledek.mimo=obzorMore.foto(20000,0,900).barva;
      vysledek.hrb=Object.fromEntries(['zelenava','modra','les'].map(j=>[j,obzorMore.foto(-6400+2560*nazvy.indexOf(j),-7000,900).barva]));
      // Táž místa v tuhém mrazu: blízká hladina, moře na obzoru, les a holá pláň na hrbu.
      const zima=svet(()=>14,{vyskyDal:hrb,mraz:true}); zima.dal.visible=false;
      vysledek.led={blizko:zima.foto(0,0).barva};
      zima.dal.visible=true; zima.voda.visible=false;
      Object.assign(vysledek.led,{more:zima.foto(-6400+2560*2,2600,900).barva,les:zima.foto(-6400+2560*5,-7000,900).barva,plan:zima.foto(-6400+2560*4,-7000,900).barva});
      // Pěna: vlevo laguna s rovným dnem, vpravo dno klesá o tři metry na sto metrů.
      vysledek.pena=[];
      const breh=svet(x=>x<0 ? 1.4 : .6+.03*(x%100)); breh.dal.visible=false;
      for(let i=0;i<8;i++) { breh.cas.value=i*.4; vysledek.pena.push([breh.foto(-600,0,200,30).bile,breh.foto(600,0,200,30).bile]); }

      // Bez snímků má moře za koncem vodní plochy barvu hlubiny a pevnina zůstane pevninou.
      // Připravená výprava nemá meta. Jezero vysoko v horách mořem není.
      const zaVodou=v=>{const s=svet(()=>14,{snimky:false,vyskyDal:(x,z)=>(z<-4000?60:-40)+(v.waterLevel||0),...v}); s.voda.visible=false; return s;};
      const odpojene=zaVodou({});
      vysledek.odpojene={more:odpojene.foto(9000,2600,900).barva,sous:odpojene.foto(9000,-9000,900).barva,
        vyprava:zaVodou({meta:null}).foto(9000,2600,900).barva,jezero:zaVodou({meta:null,waterLevel:1884}).foto(9000,2600,900).barva};

      // Koruny. Vrcholový program vrátí odstín přímo jako barvu.
      const jedna=(c,f=T.UnsignedByteType)=>{const t=new T.DataTexture(f===T.FloatType?new Float32Array(c):new Uint8Array(c),1,1,T.RGBAFormat,f);t.needsUpdate=true;return t;};
      const cil=new T.WebGLRenderTarget(1,1,{type:T.FloatType}), kamera=new T.OrthographicCamera(-1,1,1,-1,0,2);
      function koruna(druzice,{orto,sila=1,silaOrto=1}={}) {
        const mat=new T.ShaderMaterial({uniforms:{
          snimekVnitrni:{value:jedna([...druzice,255])},mistoVnitrni:{value:new T.Vector4(.5,.5,1e-4,0)},silaDruzice:{value:new T.Vector2(sila,0)},
          snimekVyrezu:{value:jedna(orto?[...orto.map(q=>q/255),1]:[0,0,0,0],T.FloatType)},platnostVyrezu:{value:jedna([255,255,255,255])},
          mistoVyrezu:{value:new T.Vector4(4,4,1e-3,0)},oknoVyrezu:{value:new T.Vector4(0,0,8,8)},silaSnimku:{value:orto?silaOrto:0},jasMista:{value:1},ladeniSnimku:{value:new T.Vector3(1,1,1)},kotvaSnimku:{value:new T.Vector3(1,1,1)}},
          vertexShader:snimekKoruny.vrchol+'void main(){tonKoruny=barvaKoruny(vec2(0.));gl_Position=vec4(position.xy,0.,1.);}',
          fragmentShader:'varying vec4 tonKoruny;void main(){gl_FragColor=tonKoruny;}',depthTest:false,blending:T.NoBlending});
        const s=new T.Scene(); s.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
        grafika.setRenderTarget(cil); grafika.render(s,kamera);
        const c=new Float32Array(4); grafika.readRenderTargetPixels(cil,0,0,1,1,c); grafika.setRenderTarget(null);
        mat.dispose();
        return [...c].map(q=>Math.round(q*1000)/1000);
      }
      vysledek.koruny={tmavy:koruna([18,32,16]),svetly:koruna([58,92,40]),teply:koruna([48,50,26]),hnedy:koruna([90,72,36]),snih:koruna([235,240,248]),
        bezDruzice:koruna([18,32,16],{sila:0}),orto:koruna([235,240,248],{orto:[30,44,14]}),oboji:koruna([18,32,16],{orto:[60,90,30],silaOrto:.5})};
      // Stín, který na svah padl při focení. Vstupem je barva ze snímku a kolmice svahu.
      function svah(barva,kolmice,sirka=46) {
        const mat=new T.ShaderMaterial({uniforms:{...prazdneSnimky(),barva:{value:new T.Vector3(...barva)},kolmice:{value:new T.Vector3(...kolmice).normalize()}},
          vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
          fragmentShader:cteniZeme+'uniform vec3 barva,kolmice;void main(){gl_FragColor=vec4(bezStinu(barva+zeStinu(barva),podilStinu(kolmice)),1.);}',depthTest:false,blending:T.NoBlending});
        mat.uniforms.slunceSnimku.value.set(...slunceFoceni(sirka)).normalize();
        const s=new T.Scene(); s.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
        grafika.setRenderTarget(cil); grafika.render(s,kamera);
        const c=new Float32Array(4); grafika.readRenderTargetPixels(cil,0,0,1,1,c); grafika.setRenderTarget(null);
        mat.dispose();
        return [...c].slice(0,3).map(q=>Math.round(q*1000)/1000);
      }
      const seda=[.15,.15,.15], stinna=[.05,.06,.085], sever=[0,1,-1.7], jih=[0,1,1.7], trava=[.03,.045,.028];
      vysledek.svah={rovina:svah(seda,[0,1,0]),sever:svah(stinna,sever),jih:svah(seda,[0,1,.7]),jizniPolokoule:svah(stinna,jih,-45),
        severZaRovnikem:svah(seda,[0,1,-.7],-45), trava:svah(trava,sever),snih:svah([.72,.78,.9],sever),cerna:svah([0,0,0],[0,1,0])};
      grafika.dispose();
      return vysledek;
    });
    console.log(JSON.stringify(v));
    assert.deepEqual(chyby,[]);
    const blizko=(a,b,o)=>a.every((q,i)=>Math.abs(q-b[i])<=o);
    // Tmavé moře má jednu hlubokou modrou, ať je na snímku černé, nebo zelenavé.
    for(const [kde,s,rozdil] of [['výřez',v.vyrez,10],['obzor',v.obzor,22]]) {
      for(const j of ['cerna','zelenava','modra']) {
        assert.ok(s[j][2]>s[j][1]+8 && s[j][1]>s[j][0],`${kde} ${j}: ${s[j]}`);
        assert.ok(blizko(s[j],s.modra,rozdil),`${kde} ${j}: ${s[j]}, vedle ${s.modra}`);
      }
      assert.ok(s.laguna[1]>s.laguna[0]+30 && s.laguna[1]>s.modra[1]+22,`${kde} laguna: ${s.laguna}`);
    }
    assert.ok(blizko(v.obzor.cerna,v.mimo,14),`za snímkem ${v.mimo}, na něm ${v.obzor.cerna}`);
    assert.ok(v.obzor.kal[0]>v.obzor.kal[2]+15,`kalné ústí ${v.obzor.kal}`);
    // Hrb výškopisu v moři je voda, jen když je na snímku modrý.
    assert.ok(v.hrb.modra[2]>v.hrb.modra[1]+8 && v.hrb.les[1]>v.hrb.les[2]+5,`hrb ${JSON.stringify(v.hrb)}`);
    // Led je na dohled i na obzoru světlý a skoro bez modré, sníh na pláni zakryje víc než v lese.
    for(const j of ['blizko','more']) assert.ok(v.led[j][0]>200 && v.led[j][0]>.8*v.led[j][2],`led ${j}: ${v.led[j]}`);
    assert.ok(v.led.plan[2]>v.led.les[2]+25 && v.led.plan[0]>v.led.les[0]+25,`sníh na pláni ${v.led.plan}, v lese ${v.led.les}`);
    for(const j of ['more','vyprava']) assert.ok(blizko(v.odpojene[j],v.mimo,14),`${j} bez snímků ${v.odpojene[j]}, otevřené moře ${v.mimo}`);
    for(const j of ['sous','jezero']) assert.ok(v.odpojene[j][1]>v.odpojene[j][2]+5,`${j} bez snímků ${v.odpojene[j]}`);
    // Laguna s rovným dnem nezbělá v žádné chvíli, u svahu pěna je.
    assert.ok(v.pena.every(([rovna])=>rovna<.02),`rovné dno ${v.pena.map(q=>q[0])}`);
    assert.ok(v.pena.reduce((s,[,svah])=>s+svah,0)/8>.03,`svah ${v.pena.map(q=>q[1])}`);
    const {tmavy,svetly,teply,hnedy,snih,bezDruzice,orto,oboji}=v.koruny;
    assert.ok(tmavy[1]<svetly[1]-.2 && tmavy[3]>.75 && svetly[3]>.75,`les ${tmavy} a ${svetly}`);
    assert.ok(teply[0]>teply[1]*1.08 && teply[3]>.75,`suchý les ${teply}`);
    // Hnědý bod je země nebo střecha vedle stromu. Změní jas, ne odstín koruny.
    assert.ok(hnedy[0]===hnedy[1] && hnedy[1]===hnedy[2],`holá země ${hnedy}`);
    assert.equal(snih[3],0);
    assert.deepEqual(bezDruzice,[1,1,1,0]);
    assert.ok(orto[3]>.8 && orto[1]>orto[2],`ortofoto ${orto}`);
    // Napůl načtené ortofoto se s družicí smíchá.
    assert.ok(oboji[3]>.85 && oboji[1]>tmavy[1]+.2 && oboji[1]<1.9,`oba zdroje ${oboji}`);
    // Rovina zůstane podle snímku, stinný svah zesvětlí a ztratí modrou, slunný ne.
    const {svah}=v;
    assert.ok(blizko(svah.rovina,[.15,.15,.15],.004),`rovina ${svah.rovina}`);
    for(const s of [svah.sever,svah.jizniPolokoule]) assert.ok(s[1]>.12 && s[1]<.17 && s[2]<s[1]*1.2,`stinný svah ${s}`);
    for(const s of [svah.jih,svah.severZaRovnikem]) assert.ok(s[1]<=.152 && s[1]>.11,`slunný svah ${s}`);
    assert.ok(Math.max(...svah.snih)<=.901 && Math.min(...svah.snih)>.8,`sníh ve stínu ${svah.snih}`);
    assert.ok(svah.trava[1]>svah.trava[0]*1.25 && svah.trava[1]>svah.trava[2]*1.25,`tráva ve stínu ${svah.trava}`);
    assert.ok(svah.cerna.every(q=>q>.02 && q<.04),`černé místo ${svah.cerna}`);
    console.log('Barvy moře, laguny, pěny, korun a stinných svahů podle snímků OK');
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
