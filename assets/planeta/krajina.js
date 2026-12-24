import { prekazky } from './prekazky.js?v=b0e06344';
import { rozdelPatra, dosahPatra, podrobnyDil } from './patro-lesa.js?v=b0e06344';
import { detaily } from './podrost.js?v=b0e06344';
import { podStromy, prusvitKorun, sousedniKoruny, trava } from './vegetace.js?v=b0e06344';
import { materialyListi } from './listi.js?v=b0e06344';
import { blizkeKoruny, korunaZblizka } from './koruny-zblizka.js?v=b0e06344';
import { druhStromu } from './skladba.js?v=b0e06344';
import { obzor } from './obzor.js?v=b0e06344';
import { zivot } from './zivot.js?v=b0e06344';
import { pobrezi } from './pobrezi.js?v=b0e06344';
import { zareLamp } from './osvetleni.js?v=b0e06344';
import { dratyNadUlici } from './dratovi.js?v=b0e06344';
import { atrakce } from './atrakce.js?v=b0e06344';
import { tramvaje } from './tramvaj.js?v=b0e06344';
import { lanovka } from './lanovka.js?v=b0e06344';
import * as T from '../vendor/three-187/three.module.js';
import { materialPovrchu, strom, osvit } from './povrchy.js?v=b0e06344';
import { sOparem } from './opar.js?v=b0e06344';
import { postavPamatky } from './pamatky.js?v=b0e06344';
import { postavModel } from './pamatky-modely.js?v=b0e06344';
import { materialSvatyn } from './svatyne-kresba.js?v=b0e06344';
import { DIL, klic } from './prostor.js?v=b0e06344';

import { ovzdusi } from './ovzdusi.js?v=b0e06344';
import { vodopady } from './vodopady-kresba.js?v=b0e06344';

function sit({ body, barvy, normaly, pole, uv, poradi, naklon, stena }, material) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(body, 3));
  geo.setAttribute('color', new T.BufferAttribute(barvy, 3));
  geo.setAttribute('normal', new T.BufferAttribute(normaly, 3));
  if(poradi) geo.setAttribute('poradi',new T.BufferAttribute(poradi,4));
  if(naklon) geo.setAttribute('naklon',new T.BufferAttribute(naklon,2));
  if (pole) geo.setIndex(new T.BufferAttribute(pole, 1));
  if (uv) geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
  if (stena) geo.setAttribute('stena', new T.BufferAttribute(stena, 1, true));
  const m = new T.Mesh(geo, material);
  m.receiveShadow = true;
  return m;
}

export function krajina(s, worker, zaklad, lokalita, uspora, letecky) {
  const cas = { value: 0 };
  const scena = new T.Group();
  s.add(scena);
  // Hladina pod nulou bez moře ve výřezu patří jezeru, třeba Mrtvému moři.
  const hladina = zaklad.data.waterLevel, jezero = lokalita === 'naivasha' || hladina > 0 || hladina < 0 && !zaklad.data.meta?.more;
  const snimek=letecky.svet(zaklad.data.origin,zaklad.data,zaklad.teren);
  const vzduch = ovzdusi(scena, cas, zaklad.hloubka, zaklad.data, jezero, snimek.uniformy);
  s.fog = scena.fog;
  vodopady(scena, zaklad.data, vzduch.uniformy);
  const obyvatele = zivot(T, scena, zaklad.data, lokalita, uspora);
  obyvatele.kontakt();
  const pristav = pobrezi(T, scena, zaklad.data, lokalita);
  const kolej=tramvaje(T,scena,zaklad.data,uspora);
  const jizda = lanovka(T, scena, zaklad.data);
  const noc = { value: 0 };
  const svetla=zareLamp(T,scena,zaklad.data.lampy,noc);
  const draty=dratyNadUlici(T,scena,zaklad.data.draty,sOparem,vzduch.uniformy);
  const osvetleni=osvit(zaklad.horizont,vzduch,cas,uspora,zaklad.zahrady,snimek.uniformy);
  Object.assign(vzduch.uniformy.siluety,osvetleni.uniformy.siluety);
  Object.assign(vzduch.uniformy.datumVysky,osvetleni.uniformy.datumVysky);
  obyvatele.osvetli(osvetleni.uniformy,noc);
  vzduch.uniformy.odrazBrehu.value=1;
  const zeme = materialPovrchu(false, zaklad.data.oblast, noc, osvetleni), domy = materialPovrchu(true, zaklad.data.oblast, noc, osvetleni);
  const svatyne = materialSvatyn(T, { pocasiZeme:osvetleni.uniformy.pocasiZeme, sNoc:noc }, shader => sOparem(shader,vzduch.uniformy));
  const relief = sit(zaklad.teren, zeme);
  relief.userData.druh = 'teren';
  scena.add(relief, obzor(T, zaklad.data, zaklad.teren, uspora, osvetleni.uniformy, snimek.uniformy, vzduch.uniformy));
  postavPamatky(T, scena, zaklad.data.pamatky, (t, m) => postavModel(t, m, osvetleni.uniformy.pocasiZeme));
  const druhy = [false, true].flatMap((detail) => [false, true].map((p) => strom(p, detail, zaklad.data.oblast)));
  druhy.push(trava(zaklad.data.oblast));
  const sad=zaklad.data.oblast.sady && zaklad.data.oblast.pas==='mirne';
  const modely=[[0,2],[1,3],[4,4]];
  modely[7]=[druhy.length,druhy.length];
  druhy.push(trava(zaklad.data.oblast,true));
  const typyNavic=Object.keys(zaklad.data.oblast.dalsiStromy||{}).map(Number);
  if(sad)typyNavic.push(3);
  for(const typ of typyNavic) {
    modely[typ]=[druhy.length,druhy.length+1];
    for(const detail of [false,true]) druhy.push(strom(typ,detail,zaklad.data.oblast));
  }
  const kapradi=zaklad.data.oblast.pas==='tropy' && modely[5];
  if(kapradi){
    modely[9]=[druhy.length,druhy.length];
    druhy.push(strom(5,true,{...zaklad.data.oblast,kapradi:true}));
  }
  const dosah={value:dosahPatra(uspora?1:2)};
  const vitr = { value: 1 }, smerVetru={value:new T.Vector2(1,0)};
  const sezona=osvetleni.uniformy.sezona, snih=osvetleni.uniformy.pocasiZeme;
  const okoliBot=detaily(scena, zaklad.data.oblast, cas, sezona, vitr, snih, smerVetru);
  let uroven=uspora ? 1 : 2;
  const kmeny=prekazky(zaklad.data);
  const podrost = podStromy(zaklad.data,noc,dosah,sezona,snih);
  const blizko={value:new T.Vector4()};
  const listi=materialyListi({cas,vitr,smerVetru,dosah,sezona,snih,blizko},snimek.uniformy,vzduch.uniformy,zaklad.data.oblast.prales,uspora,zaklad.data.oblast.pas);
  // Kontaktní stín pomáhá při dosedání i na zařízení bez dynamických stínů.
  const stin = new T.Mesh(new T.PlaneGeometry(1.75, 1.35).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { sila: { value: .4 } },
    vertexShader: `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      #include <logdepthbuf_vertex>
}`,
    fragmentShader: `
      #include <logdepthbuf_pars_fragment>
      varying vec2 v; uniform float sila; void main(){
      #include <logdepthbuf_fragment>
gl_FragColor=vec4(.08,.075,.09,sila*(1.-smoothstep(.03,.5,length(v-.5))));}`,
  }));
  scena.add(stin);
  const kresli = new Map(), ceka = new Map(), obnovaFotky = new Set();
  // Nejbližší stromy dostanou koruny z větviček. Vzdálený model u nich nechá jen kmen.
  const zblizka=new Map();
  if(listi.blizke) for(const [typ,d] of modely.entries()) {
    const vzor=d && druhy[d[1]], geo=vzor?.userData.tvar && korunaZblizka(vzor,druhStromu(zaklad.data.oblast,typ),typ,zaklad.data.oblast);
    if(!geo) continue;
    // Kůra má v atlasu vlastní políčko, vše ostatní je listí, které blízká koruna nahradí.
    const {uv}=vzor.attributes, list=new Float32Array(uv.count);
    for(let i=0;i<uv.count;i++) list[i]=uv.getX(i)>.5 && uv.getX(i)<.584 && uv.getY(i)>.416 && uv.getY(i)<.5 ? 0 : 1;
    vzor.setAttribute('zblizka',new T.BufferAttribute(list,1));
    zblizka.set(typ,geo);
  }
  const koruny=zblizka.size ? blizkeKoruny(scena,zblizka,listi.blizke,listi.stinBlizkych,blizko) : null;
  let zmenaDilu=0;
  let oblast = new Map(), posledni = '';
  const dalsi = () => {
    for (const [id, d] of oblast) {
      if (ceka.size >= 3) return;
      if (ceka.has(id) || !obnovaFotky.has(id) && kresli.get(id)?.detail === d.detail) continue;
      obnovaFotky.delete(id);
      ceka.set(id, d);
      worker.postMessage({ druh: 'dil', ...d });
    }
  };
  function odeber(id) {
    const stary = kresli.get(id);
    if (!stary) return;
    for (const m of stary.skupina.children) {
      if (m.isInstancedMesh) {
        if(m.userData.vlastniKoruna)m.geometry.dispose();
        m.dispose();
      }
      else m.geometry.dispose();
    }
    kmeny.odeber(id);
    zmenaDilu++;
    stary.skupina.removeFromParent();
    kresli.delete(id);
    okoliBot.obnov();
  }
  function pridej(d) {
    ceka.delete(d.id);
    if (oblast.has(d.id)) {
      odeber(d.id);
      const skupina = new T.Group();
      let animace;
      if (d.body.length) {
        const m = sit(d, domy);
        m.castShadow = d.detail;
        m.userData.druh = 'stavba';
        m.userData.predmety = d.predmety;
        animace=atrakce(m.geometry,d.predmety);
        skupina.add(m);
      }
      if (d.svatyne) {
        const { pozice, normaly, barvy, vzor, predmety } = d.svatyne, geo = new T.BufferGeometry();
        for (const [jmeno, pole] of [['position',pozice],['normal',normaly],['color',barvy],['vzor',vzor]]) geo.setAttribute(jmeno, new T.BufferAttribute(pole, 3));
        const m = new T.Mesh(geo, svatyne);
        m.castShadow = d.detail; m.receiveShadow = true;
        Object.assign(m.userData, { druh:'stavba', predmety });
        skupina.add(m);
      }
      sousedniKoruny(d.les,zaklad.data.oblast);
      if (d.detail) { podrost.pridej(skupina, d.les,d.fotoStromy); kmeny.pridej(d.id,d.les); }
      const p = new T.Object3D(), c = new T.Color();
      const nizke=[];
      for (const {typ,male,x,z,indexy} of rozdelPatra(d.les,kapradi,d.detail)) {
        const model=modely[typ][+!!d.detail];
        const vlastni=!male && prusvitKorun(druhy[model],zaklad.data.oblast.snimky?.fotovegetace,d,indexy);
        const m = new T.InstancedMesh(vlastni||druhy[model], listi.daleke, indexy.length);
        m.userData.typ=typ;
        if(vlastni)m.userData.vlastniKoruna=true;
        let n=0;
        for (const i of indexy) {
          p.position.fromArray(d.les, i);
          p.rotation.y = d.les[i + 4];
          const velikost = d.les[i + 3];
          const id=d.fotoStromy?.[i/7];
          const t=id!=null && zaklad.data.oblast.snimky.fotovegetace.objekty[id];
          if(t) {
            const sirka=t.polomer/(typ===14?1:4);
            const q=t.koruna3d?.protazeni||1;
            if(t.koruna3d)p.rotation.y=t.koruna3d.uhel;
            p.scale.set(sirka/q,velikost,sirka*q);
            (m.userData.fotoZelen??=[])[n]=t;
          } else p.scale.set(velikost, velikost * (.9 + d.les[i+6] * .24), velikost * (1.07 - d.les[i+6] * .17));
          p.updateMatrix();
          if(t?.koruna3d){
            // Posun těžiště nad patou kmene, včetně stínového průchodu.
            const y=.5*(t.vyska+t.od)/velikost;
            p.matrix.elements[4]+=t.koruna3d.posunX/y;
            p.matrix.elements[6]+=t.koruna3d.posunZ/y;
          }
          m.setMatrixAt(n, p.matrix);
          const f = d.les[i + 6];
          const stin=typ===2 && zaklad.data.oblast.pas==='tropy'?.61:1;
          m.setColorAt(n++, c.setRGB(.66 + f * .61, .73 + f * .38, 1.1 - f * .45).multiplyScalar(stin));
        }
        m.castShadow = d.detail && !male;
        m.customDepthMaterial = listi.stinDalekych;
        if(male)nizke.push({m,x,z});
        if(d.detail && (typ===20 || typ===21)) {
          // Od šedesáti metrů stačí keři třetina trsů, polohy zůstávají společné.
          const dal=new T.InstancedMesh(druhy[modely[typ][0]],listi.daleke,m.count);
          dal.instanceMatrix=m.instanceMatrix; dal.instanceColor=m.instanceColor;
          dal.raycast=()=>{};
          nizke.at(-1).dal=dal;
          skupina.add(dal);
        }
        if (typ === 2 || typ === 7 || typ === 20 || typ === 21) m.raycast = () => {};
        else m.userData.druh = 'strom';
        skupina.add(m);
      }
      scena.add(skupina);
      kresli.set(d.id, { detail: d.detail, skupina, animace, nizke, detailZeme:d.detailZeme });
      zmenaDilu++;
      nizkeX=NaN;
      if(d.detail) okoliBot.obnov();
    }
    dalsi();
  }
  // Drobností jsou tisíce. Co je vidět, se mění až s krokem hráče, novým dílem nebo úrovní detailu.
  let nizkeX=NaN, nizkeZ=NaN, nizkeMez=0;
  function krok(p, kamera, dt, pocatek, vyska, stav, hrac, zaber) {
    stin.visible = vyska < 7;
    stin.scale.set(hrac.ridi?hrac.sirkaVozu*1.1:1,1,hrac.ridi?hrac.delkaVozu*1.16:1);
    stin.rotation.set(hrac.svahVozu||0,hrac.ridi?-hrac.smer:0,hrac.naklonVozu||0,'YXZ');
    stin.position.set(p.x, p.y - vyska + .04, p.z);
    stin.material.uniforms.sila.value = .36 * (1 - vyska / 7);
    cas.value = stav.cas;
    dosah.value=dosahPatra(uroven);
    const mez=(dosah.value+48)**2;
    const znovu=!((p.x-nizkeX)**2+(p.z-nizkeZ)**2<1 && mez===nizkeMez);
    if(znovu) { nizkeX=p.x; nizkeZ=p.z; nizkeMez=mez; }
    for(const dil of kresli.values()) {
      dil.animace?.(cas.value,p);
      if(znovu) for(const {m,x,z,dal} of dil.nizke) {
        const v=(x-p.x)**2+(z-p.z)**2;
        m.visible=v<=(dal ? 9200 : mez);
        if(dal) dal.visible=!m.visible && v<=mez;
      }
    }
    koruny?.krok(kamera,pocatek,kresli.values(),uroven,zmenaDilu);
    vitr.value = stav.vitr;
    noc.value = 1 - stav.den;
    if(svetla) svetla.visible=noc.value>.015;
    smerVetru.value.set(stav.vitrX,stav.vitrZ);
    osvetleni.krok(stav, uroven===2, hrac);
    okoliBot.krok(p,kresli,vyska,uroven);
    obyvatele.krok(cas.value, hrac, stav.hodina, stav, oblast.size>0 && kresli.size===oblast.size, zaber);
    jizda(cas.value,p);
    kolej(cas.value,p,noc.value);
    draty?.krok(p);
    pristav(cas.value);
    vzduch.krajina(letecky.krajina());
    vzduch.krok(p, kamera, pocatek, stav, vyska, dt);
    okoli(p.x, p.z);
  }
  function okoli(px, pz) {
    const aktualni = klic(Math.round(px / 16), Math.round(pz / 16));
    if (posledni === aktualni) return;
    posledni = aktualni;
    const okolo = [];
    for (let x = -5; x < 5; x++) for (let z = -5; z < 5; z++) {
      const r = Math.hypot((x + .5) * DIL - px, (z + .5) * DIL - pz);
      // Při jízdě podél hranice se podrobné okolí neztratí při každém kroku.
      const byl=kresli.get(klic(x,z))?.detail;
      if(r <= [740,920,1160][uroven]) okolo.push({ x,z,r,px,pz,
        detail:podrobnyDil(x,z,px,pz,DIL,uroven,byl) });
    }
    oblast = new Map(okolo.sort((a, b) => a.r - b.r).map((d) => [klic(d.x, d.z), d]));
    for (const id of kresli.keys()) if (!oblast.has(id)) odeber(id);
    dalsi();
  }
  return {
    detail(n){
      if(n===undefined) return uroven;
      const nova=Math.min(uspora?1:2,Math.max(0,n));
      if(nova!==uroven){ uroven=nova; posledni=''; okoliBot.obnov(); }
      return uroven;
    },
    obnovFotky(ids){
      // Původní díl zůstane zobrazený až do předání hotové náhrady.
      for(const id of ids)if(ceka.has(id)||kresli.has(id))obnovaFotky.add(id);
      dalsi();
    },
    auta:obyvatele.auta, krok, okoli, pridej, stav: () => [kresli.size, oblast.size], modely:obyvatele.modely,
    zrus() {
      for (const id of kresli.keys()) odeber(id);
      okoliBot.zrus();
      obyvatele.zrus();
      vzduch.zrus();
      for (const g of druhy) g.dispose();
      scena.traverse((m) => { if (m.isInstancedMesh) m.dispose(); m.geometry?.dispose(); m.material?.dispose(); });
      koruny?.zrus();
      listi.zrus();
      podrost.zrus();
      domy.dispose();
      osvetleni.zrus();
      snimek.zrus();
      scena.removeFromParent();
    },
  };
}
