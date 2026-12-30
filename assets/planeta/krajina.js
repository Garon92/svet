import { prekazky } from './prekazky.js?v=fd36928f';
import { predejPorost } from './porost-souseda.js?v=fd36928f';
import { PORADI_STROMU, rozdelPatra, dosahPatra, podrobnyDil } from './patro-lesa.js?v=fd36928f';
import { detaily } from './podrost.js?v=fd36928f';
import { podStromy, prusvitKorun, sousedniKoruny } from './vegetace.js?v=fd36928f';
import { materialyListi } from './listi.js?v=fd36928f';
import { blizkeKoruny, cervenyPodzim, jeKer, korunaZblizka } from './koruny-zblizka.js?v=fd36928f';
import { snimkyDruhu } from './koruny-zdalky.js?v=fd36928f';
import { holaKoruna } from './hole-koruny.js?v=fd36928f';
import { dlouheStiny, korunaShora } from './dlouhe-stiny.js?v=fd36928f';
import { prizpusobeni } from './oko.js?v=fd36928f';
import { druhStromu } from './skladba.js?v=fd36928f';
import { obzor } from './obzor.js?v=fd36928f';
import { zivotPoKouscich } from './zivot.js?v=fd36928f';
import { pobrezi } from './pobrezi.js?v=fd36928f';
import { zareLamp } from './osvetleni.js?v=fd36928f';
import { dratyNadUlici } from './dratovi.js?v=fd36928f';
import { atrakce } from './atrakce.js?v=fd36928f';
import { tramvaje } from './tramvaj.js?v=fd36928f';
import { lanovka } from './lanovka.js?v=fd36928f';
import * as T from '../vendor/three-187/three.module.js';
import { materialPovrchu, strom, osvit, stinStaveb } from './povrchy.js?v=fd36928f';
import { sOparem } from './opar.js?v=fd36928f';
import { postavPamatky } from './pamatky.js?v=fd36928f';
import { postavModel } from './pamatky-modely.js?v=fd36928f';
import { materialSvatyn } from './svatyne-kresba.js?v=fd36928f';
import { DIL, klic } from './prostor.js?v=fd36928f';
import { povrchCesty } from './meritko.js?v=fd36928f';
import { travnik } from './trava.js?v=fd36928f';

import { ovzdusi } from './ovzdusi.js?v=fd36928f';
import { vodopady } from './vodopady-kresba.js?v=fd36928f';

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

// Dům z jediného trojúhelníku. Na přípravu shaderů stačí, jen musí mít stejné vstupy jako skutečný díl.
const trojuhelnik = () => ({ body: new Float32Array(9), barvy: new Float32Array(9), normaly: new Float32Array(9), uv: new Float32Array(6), poradi: new Uint8Array(12), naklon: new Int16Array(6) });

// Generátor: mezi kousky stavby běží dnešní svět dál, viz po-kouscich.js.
export function* krajina(s, worker, zaklad, lokalita, uspora, letecky, grafika, bod, porostSouseda) {
  // Které díly budou potřeba, víme hned. Vlákno je chystá, zatímco tady vzniká zbytek světa.
  const kresli = new Map(), ceka = new Map(), obnovaFotky = new Set();
  // Odkdy čekáme, až starý svět dostaví podrobnou podobu dílu. Déle než tři vteřiny to nemá cenu.
  const odlozene = new Map();
  let oblast = new Map(), posledni = '', uroven = uspora ? 1 : 2, postaveno = false;
  okoli(...bod);
  const cas = { value: 0 };
  const scena = new T.Group();
  s.add(scena);
  // Hladina pod nulou bez moře ve výřezu patří jezeru, třeba Mrtvému moři.
  const hladina = zaklad.data.waterLevel, jezero = lokalita === 'naivasha' || hladina > 0 || hladina < 0 && !zaklad.data.meta?.more;
  const snimek=letecky.svet(zaklad.data.origin,zaklad.data,zaklad.teren,zaklad.cista);
  yield;
  const vzduch = ovzdusi(scena, cas, zaklad.hloubka, zaklad.data, jezero, snimek.uniformy);
  s.fog = scena.fog;
  yield;
  vodopady(scena, zaklad.data, vzduch.uniformy);
  const obyvatele = yield* zivotPoKouscich(T, scena, zaklad.data, lokalita, uspora);
  yield;
  obyvatele.kontakt();
  const pristav = pobrezi(T, scena, zaklad.data, lokalita);
  yield;
  const kolej=tramvaje(T,scena,zaklad.data,uspora);
  yield;
  const jizda = lanovka(T, scena, zaklad.data);
  const noc = { value: 0 };
  const svetla=zareLamp(T,scena,zaklad.data.lampy,noc,zaklad.data.letiste?.svetla);
  const draty=dratyNadUlici(T,scena,zaklad.data.draty,sOparem,vzduch.uniformy);
  yield;
  const stiny=dlouheStiny(grafika,zaklad.vyskova,uspora), oko=prizpusobeni(grafika,zaklad.vyskova);
  yield;
  const osvetleni=osvit(zaklad.horizont,vzduch,cas,uspora,zaklad.zahrady,snimek.uniformy,stiny.uniformy);
  Object.assign(vzduch.uniformy.siluety,osvetleni.uniformy.siluety);
  Object.assign(vzduch.uniformy.datumVysky,osvetleni.uniformy.datumVysky);
  yield;
  obyvatele.osvetli(osvetleni.uniformy,noc,vzduch.svetla.svetlo);
  yield* obyvatele.predem();
  vzduch.uniformy.odrazBrehu.value=1;
  const { more, pobrezi:breh, ocean } = zaklad.data.meta || {};
  osvetleni.uniformy.uMore = { value:more || breh || ocean ? 1 : 0 };
  const zeme = materialPovrchu(false, zaklad.data.oblast, noc, osvetleni), domy = materialPovrchu(true, zaklad.data.oblast, noc, osvetleni);
  const stinDomu = stinStaveb();
  const svatyne = materialSvatyn(T, { pocasiZeme:osvetleni.uniformy.pocasiZeme, sNoc:noc }, shader => sOparem(shader,vzduch.uniformy));
  const relief = sit(zaklad.teren, zeme);
  relief.userData.druh = 'teren';
  yield;
  scena.add(relief, obzor(T, zaklad.data, zaklad.teren, uspora, osvetleni.uniformy, snimek.uniformy, vzduch.uniformy));
  yield;
  postavPamatky(T, scena, zaklad.data.pamatky, (t, m) => postavModel(t, m, osvetleni.uniformy.pocasiZeme));
  yield;
  // Tráva má vlastní síť, stromy a keře se připraví, až když je první díl potřebuje.
  const stromy=new Map();
  const kapradi=zaklad.data.oblast.pas==='tropy' && !!zaklad.data.oblast.dalsiStromy?.[5];
  const dosah={value:dosahPatra(uspora?1:2)};
  const vitr = { value: 1 }, smerVetru={value:new T.Vector2(1,0)};
  const sezona=osvetleni.uniformy.sezona, snih=osvetleni.uniformy.pocasiZeme;
  const shora={value:new T.Vector2()};
  const stebla=travnik({ grafika, scena, data:zaklad.data, teren:relief.geometry, svetla:vzduch.svetla, vzduch, vitr, smerVetru, cas, sezona, uspora,
    shora, material:materialPovrchu(false,zaklad.data.oblast,noc,osvetleni,shora) });
  yield;
  const okoliBot=detaily(scena, zaklad.data.oblast, cas, sezona, vitr, snih, smerVetru, stebla.zemPod);
  const kmeny=prekazky(zaklad.data);
  yield;
  const podrost = podStromy(zaklad.data,noc,dosah,sezona,snih);
  const blizko={value:new T.Vector3()}, mezeKorun={value:new T.Vector2()};
  const listi=materialyListi({cas,vitr,smerVetru,dosah,sezona,snih,blizko,mezeKorun,cervenyPodzim:{value:cervenyPodzim(zaklad.data.origin)},...stiny.uniformy},snimek.uniformy,vzduch.uniformy,zaklad.data.oblast.prales,uspora,zaklad.data.oblast.pas);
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
  const koruny=blizkeKoruny(scena,[],listi,blizko,mezeKorun);
  const hole=new Set();
  let zimaKorun=false;
  // Prostorový model stojí u hráče, jinde ho zastoupí jeho snímek na kartě.
  function strom_(typ) {
    let d=stromy.get(typ);
    if(d) return d;
    const oblast=typ===9 ? {...zaklad.data.oblast,kapradi:true} : zaklad.data.oblast, model=strom(typ===9 ? 5 : typ,true,oblast);
    const zblizka=model.userData.tvar && korunaZblizka(model,druhStromu(oblast,typ),typ,oblast);
    if(zblizka) {
      // Kůra má v atlasu vlastní políčko, vše ostatní je listí, které nahradí větvičky.
      const {uv}=model.attributes, list=new Float32Array(uv.count);
      for(let i=0;i<uv.count;i++) list[i]=uv.getX(i)>.5 && uv.getX(i)<.584 && uv.getY(i)>.416 && uv.getY(i)<.5 ? 0 : 1;
      model.setAttribute('zblizka',new T.BufferAttribute(list,1));
    }
    d={model,...snimkyDruhu(grafika,listi,model,zblizka,(jeKer(typ) ? 128 : 256)>>(uspora ? 1 : 0))};
    d.shora=korunaShora(model);
    stromy.set(typ,d);
    koruny.pridej(typ,{kostra:model,vetvicky:zblizka});
    return d;
  }
  // Holé větve se postaví a vyfotí, až když strom v zimě opadá.
  function doZimy(typ,d) {
    if(!d.opada || d.zima) return;
    d.zima=true;
    const oblast=zaklad.data.oblast, vetve=typ===9 ? null : holaKoruna(d.model,druhStromu(oblast,typ),typ);
    if(vetve) {
      // Trsy modelu nahradí skutečné větve i v holé koruně.
      const {zblizka}=d.model.attributes;
      if(zblizka) { zblizka.array.forEach((q,i)=>{ if(q) zblizka.array[i]=2; }); zblizka.needsUpdate=true; }
      koruny.pridejHolou(typ,vetve);
    }
    d.vyfotHolou(vetve);
  }
  // Ťuknutí na strom hledá prostorový model, karta je jen plocha.
  const naModel=model=>function(paprsek,zasahy) {
    const karta=this.geometry;
    this.geometry=model;
    T.InstancedMesh.prototype.raycast.call(this,paprsek,zasahy);
    this.geometry=karta;
  };
  let zmenaDilu=0;
  function dalsi() {
    for (const [id, d] of oblast) {
      if (ceka.size >= (postaveno ? 3 : 9)) return;
      if (ceka.has(id) || !obnovaFotky.has(id) && kresli.get(id)?.detail === d.detail) continue;
      const porost = porostSouseda?.(d);
      if (porost === null) {
        if (!odlozene.has(id)) odlozene.set(id, performance.now());
        if (performance.now() - odlozene.get(id) < 3000) continue;
      }
      odlozene.delete(id);
      obnovaFotky.delete(id);
      ceka.set(id, d);
      worker.postMessage({ druh: 'dil', ...d, porost: porost || undefined });
    }
  }
  function odeber(id) {
    const stary = kresli.get(id);
    if (!stary) return;
    for (const m of stary.skupina.children) {
      if (m.isInstancedMesh) {
        hole.delete(m);
        if(m.userData.vlastniKoruna)m.geometry.dispose();
        m.dispose();
      }
      else m.geometry.dispose();
    }
    kmeny.odeber(id);
    kmeny.ploty(id);
    stebla.odeber(id);
    zmenaDilu++;
    stary.skupina.removeFromParent();
    kresli.delete(id);
    snimek.dil(id,false);
    okoliBot.obnov();
  }
  function pridej(d) {
    ceka.delete(d.id);
    if (d.vada) console.error('Díl krajiny ' + d.id + ' zůstal prázdný.', d.vada);
    if (oblast.has(d.id)) {
      try { osad(d); }
      catch (e) {
        // Jeden vadný díl nesmí zastavit ostatní, hráč by na další krajinu čekal navždy.
        console.error('Díl krajiny ' + d.id + ' zůstal prázdný.', e);
        if (!kresli.has(d.id)) kresli.set(d.id, { detail:d.detail, skupina:new T.Group(), nizke:[], les:new Float32Array(), detailZeme:new Float32Array(), zakladnich:0 });
      }
    }
    dalsi();
    return kresli.get(d.id)?.skupina;
  }
  function osad(d) {
    odeber(d.id);
    const skupina = new T.Group();
    let animace;
    if (d.body.length) {
      const m = sit(d, domy);
      m.castShadow = d.detail;
      Object.assign(m.userData, { druh:'stavba', predmety:d.predmety });
      animace=atrakce(m.geometry,d.predmety);
      skupina.add(m);
      // Mříže, pletivo a plaňky leží na konci sítě. Jen ony potřebují stín s mezerami.
      if (d.detail && !uspora && 9 * d.prosvita < d.body.length) {
        const ploty = new T.BufferGeometry();
        for (const [jmeno, pole] of Object.entries(m.geometry.attributes)) ploty.setAttribute(jmeno, pole);
        m.geometry.setDrawRange(0, 3 * d.prosvita);
        ploty.setDrawRange(3 * d.prosvita, Infinity);
        m.geometry.computeBoundingSphere();
        ploty.boundingSphere = m.geometry.boundingSphere;
        const p = new T.Mesh(ploty, domy);
        p.castShadow = p.receiveShadow = true;
        p.customDepthMaterial = stinDomu;
        p.userData = m.userData;
        skupina.add(p);
      }
    }
    if (d.svatyne) {
      const { pozice, normaly, barvy, vzor, predmety } = d.svatyne, geo = new T.BufferGeometry();
      for (const [jmeno, pole] of [['position',pozice],['normal',normaly],['color',barvy],['vzor',vzor]]) geo.setAttribute(jmeno, new T.BufferAttribute(pole, 3));
      const m = new T.Mesh(geo, svatyne);
      m.castShadow = d.detail; m.receiveShadow = true;
      Object.assign(m.userData, { druh:'stavba', predmety });
      skupina.add(m);
    }
    obyvatele.uhniPlotu(kmeny.ploty(d.id,d.ploty));
    obyvatele.dvur(d.id,d.dvory);
    povrchCesty(zaklad.data).vjezdy(d.id,d.dvory?.vjezdy);
    sousedniKoruny(d.les,zaklad.data.oblast);
    if (d.detail) { podrost.pridej(skupina, d.les,d.fotoStromy); kmeny.pridej(d.id,d.les); }
    const p = new T.Object3D(), c = new T.Color();
    const nizke=[], vrsky=[];
    for (const {typ,male,x,z,indexy} of rozdelPatra(d.les,kapradi,d.detail)) {
      const druh=strom_(typ), vlastni=!male && prusvitKorun(druh.karta,zaklad.data.oblast.snimky?.fotovegetace,d,indexy);
      const m = new T.InstancedMesh(vlastni||druh.karta, druh.listi.material, indexy.length);
      m.renderOrder = PORADI_STROMU;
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
        } else if(male) {
          // Žádné dva keře nejsou stejné koule. Divoké se rozrůstají do stran, stříhané míň.
          const q=43758.5*Math.sin(d.les[i+4]*12.99+d.les[i+6]*78.23), a=q-Math.floor(q), b=(a*37.7)%1, s=typ===20 || typ===21 ? .3 : .62;
          p.scale.set(velikost*(1+s*(a-.4)), velikost*(1+.8*s*(d.les[i+6]-.6)), velikost*(1+s*(b-.4)));
        } else p.scale.set(velikost, velikost * (.9 + d.les[i+6] * .24), velikost * (1.07 - d.les[i+6] * .17));
        p.updateMatrix();
        if(!male) vrsky.push([p.position.x,p.position.y,p.position.z,.5*(p.scale.x+p.scale.z),p.scale.y,druh.shora,druh.opada]);
        if(t?.koruna3d){
          // Posun těžiště nad patou kmene, včetně stínového průchodu.
          const y=.5*(t.vyska+t.od)/velikost;
          p.matrix.elements[4]+=t.koruna3d.posunX/y;
          p.matrix.elements[6]+=t.koruna3d.posunZ/y;
        }
        m.setMatrixAt(n, p.matrix);
        const f = d.les[i + 6];
        // Od tmavších a chladnějších po světlejší a žlutší, jehličnan ale nikdy není tyrkysový.
        m.setColorAt(n++, c.setRGB(.74 + f * .42, .78 + f * .32, .92 - f * .2));
      }
      m.castShadow = d.detail && !male;
      m.customDepthMaterial = druh.listi.stin;
      const nizka=male && {m,x,z};
      if(male)nizke.push(nizka);
      if(druh.opada) {
        // Bez listí má strom jiné snímky. Vrchol ukáže vždy jen jednu z obou karet.
        const h=new T.InstancedMesh(m.geometry,druh.hola.material,m.count);
        h.instanceMatrix=m.instanceMatrix; h.instanceColor=m.instanceColor;
        h.castShadow=m.castShadow; h.customDepthMaterial=druh.hola.stin;
        h.raycast=()=>{};
        h.visible=zimaKorun;
        if(zimaKorun) doZimy(typ,druh);
        hole.add(h);
        if(nizka) nizka.h=h;
        skupina.add(h);
      }
      if (typ >= 20 && typ <= 22) m.raycast = () => {};
      else { m.userData.druh = 'strom'; m.raycast=naModel(druh.model); }
      skupina.add(m);
    }
    scena.add(skupina);
    stiny.pridejKoruny(d.id,vrsky);
    if(d.trava) { const o=oblast.get(d.id); stebla.pridej(d.id,o.x,o.z,d.trava); }
    kresli.set(d.id, { detail: d.detail, skupina, animace, nizke, detailZeme:d.detailZeme, les:d.les, zakladnich:d.zakladnich, zFotekUlice:!!d.fotoStromy });
    snimek.dil(d.id,true);
    zmenaDilu++;
    nizkeX=NaN;
    if(d.detail) okoliBot.obnov();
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
      if(znovu) for(const {m,h,x,z} of dil.nizke) {
        m.visible=(x-p.x)**2+(z-p.z)**2<=mez;
        if(h) h.visible=m.visible && zimaKorun;
      }
    }
    if(stav.rok.zima>0!==zimaKorun) {
      zimaKorun=!zimaKorun;
      if(zimaKorun) for(const [typ,d] of stromy) doZimy(typ,d);
      for(const h of hole) h.visible=zimaKorun;
      nizkeX=NaN;
    }
    koruny.krok(kamera,pocatek,kresli.values(),uroven,zmenaDilu);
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
    const clonaKorun=.92-.5*stav.rok.zima;
    stiny.krok(vzduch.sun,stav.mraky*stav.mraky,clonaKorun,p);
    oko.krok(zaber,vzduch.sun,stav.mraky*stav.mraky,dt,clonaKorun);
    stebla.krok(hrac, zaber, uroven, vyska);
    okoli(p.x, p.z);
  }
  // Díly ve směru letu mají přednost před těmi za zády.
  function okoli(px, pz, [vx, vz] = [0, 0]) {
    const aktualni = klic(Math.round(px / 16), Math.round(pz / 16));
    if (posledni === aktualni) { if (odlozene.size) dalsi(); return; }
    posledni = aktualni;
    const okolo = [];
    for (let x = -5; x < 5; x++) for (let z = -5; z < 5; z++) {
      const r = Math.hypot((x + .5) * DIL - px, (z + .5) * DIL - pz);
      // Při jízdě podél hranice se podrobné okolí neztratí při každém kroku.
      const byl=kresli.get(klic(x,z))?.detail;
      if(r <= [740,920,1160][uroven]) okolo.push({ x,z,r,px,pz,
        detail:podrobnyDil(x,z,px,pz,DIL,uroven,byl), poradi:r-.5*(((x+.5)*DIL-px)*vx+((z+.5)*DIL-pz)*vz) });
    }
    oblast = new Map(okolo.sort((a, b) => a.poradi - b.poradi).map((d) => [klic(d.x, d.z), d]));
    for (const id of kresli.keys()) if (!oblast.has(id)) odeber(id);
    for (const id of odlozene.keys()) if (!oblast.has(id)) odlozene.delete(id);
    dalsi();
  }
  postaveno = true;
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
    auta:obyvatele.auta, trava:stebla, stiny, krok, okoli, pridej, stav: () => [kresli.size, oblast.size], modely:obyvatele.modely,
    casti: () => [...scena.children], ma: (x, z) => kresli.has(klic(x, z)), cekaNaDil: () => ceka.size > 0,
    // Kolik dílů chybí k výměně světů. Kdo spěchá, nepočká na díly za zády a na ty, které nekreslí
    // ani dnešní svět. Kvůli nim dřív hráč při rychlém letu stál na kraji.
    chybi(px, pz, smer, mel, spech) {
      if (!oblast.size) return Infinity;
      if (!spech) return oblast.size - kresli.size;
      let n = 0;
      for (const [id, { x, z, r, detail }] of oblast) {
        const k = kresli.get(id);
        if (k && (k.detail || !detail || r > 250) || !mel(x, z)) continue;
        const vpred = ((x + .5) * DIL - px) * Math.sin(smer) - ((z + .5) * DIL - pz) * Math.cos(smer);
        if (r < 300 || vpred > -DIL) n++;
      }
      return n;
    },
    // Po jednom kusu z toho, co tady možná není, ale hráč to potká cestou: dům, plot, svatyně, strom,
    // drát, auto a člověk. Hra je jednou nakreslí stranou, viz shadery.js.
    vzory() {
      const obyvatel = obyvatele.vzory(), draty = new T.Group(), drat = dratyNadUlici(T, draty, new Float32Array([0, 0, 0, 1, 0, 0, 1, .01]), sOparem, vzduch.uniformy);
      const site = [domy, domy, svatyne].map(m => sit(trojuhelnik(), m)), vlastni = [...site];
      // Ovocný strom na zimu opadá všude na světě, má tedy i holou podobu.
      const typ = 3, d = strom_(typ);
      okoliBot.vzor();
      for (const s of site) s.castShadow = true;
      site[1].customDepthMaterial = stinDomu;
      site[2].geometry.setAttribute('vzor', new T.BufferAttribute(new Float32Array(9), 3));
      for (const jmeno of ['uv', 'poradi', 'naklon']) site[2].geometry.deleteAttribute(jmeno);
      doZimy(typ, d);
      // Karta zvlášť překládá shader pro síť s jediným kusem a zvlášť pro víc kusů. Osamělý strom na dílu není vzácný.
      for (const { material, stin } of [d.listi, d.hola].filter(Boolean)) for (const kusu of [1, 2]) {
        const s = new T.InstancedMesh(d.karta, material, kusu);
        s.setColorAt(0, new T.Color());
        s.castShadow = true;
        s.customDepthMaterial = stin;
        site.push(s);
      }
      const podStromem = new T.Group();
      podrost.pridej(podStromem, new Float32Array([0, 0, 0, 1, 0, typ, .5]));
      return { site: [...site, draty, podStromem, ...obyvatel], uklid() {
        for (const s of [...vlastni, ...podStromem.children]) s.geometry.dispose();
        for (const s of obyvatel) obyvatele.uklid(s);
        drat?.zrus();
      } };
    },
    porost: (x, z, detail) => predejPorost(kresli.get(klic(x, z)), oblast.get(klic(x, z)), zaklad.data.oblast, x, z, detail),
    zrus() {
      for (const id of kresli.keys()) odeber(id);
      stebla.zrus();
      okoliBot.zrus();
      obyvatele.zrus();
      vzduch.zrus();
      for (const d of stromy.values()) { d.model.dispose(); d.zrus(); }
      scena.traverse((m) => { if (m.isInstancedMesh) m.dispose(); m.geometry?.dispose(); m.material?.dispose(); });
      koruny.zrus();
      listi.zrus();
      stiny.zrus();
      podrost.zrus();
      domy.dispose();
      osvetleni.zrus();
      snimek.zrus();
      scena.removeFromParent();
    },
  };
}
