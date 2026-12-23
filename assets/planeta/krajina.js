import { prekazky } from './prekazky.js?v=e7b9c999';
import { rozdelPatra, dosahPatra, podrobnyDil } from './patro-lesa.js?v=e7b9c999';
import { detaily } from './podrost.js?v=e7b9c999';
import { opadKoruny, atlasListi, vetvicky, zimniKoruna, podStromy, prusvitKorun, sousedniKoruny, trava } from './vegetace.js?v=e7b9c999';
import { obzor } from './obzor.js?v=e7b9c999';
import { zivot } from './zivot.js?v=e7b9c999';
import { pobrezi } from './pobrezi.js?v=e7b9c999';
import { zareLamp } from './osvetleni.js?v=e7b9c999';
import { dratyNadUlici } from './dratovi.js?v=e7b9c999';
import { atrakce } from './atrakce.js?v=e7b9c999';
import { tramvaje } from './tramvaj.js?v=e7b9c999';
import { lanovka } from './lanovka.js?v=e7b9c999';
import * as T from '../vendor/three-187/three.module.js';
import { materialPovrchu, strom, osvit } from './povrchy.js?v=e7b9c999';
import { sOparem } from './opar.js?v=e7b9c999';
import { snimekKoruny } from './letecky-kresba.js?v=e7b9c999';
import { postavPamatky } from './pamatky.js?v=e7b9c999';
import { postavModel } from './pamatky-modely.js?v=e7b9c999';
import { DIL, klic } from './prostor.js?v=e7b9c999';
import { lezici } from './snih.js?v=e7b9c999';

import { ovzdusi } from './ovzdusi.js?v=e7b9c999';
import { vodopady } from './vodopady-kresba.js?v=e7b9c999';

function sit({ body, barvy, normaly, pole, uv, poradi, naklon, stena }, material) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(body, 3));
  geo.setAttribute('color', new T.BufferAttribute(barvy, 3));
  geo.setAttribute('normal', new T.BufferAttribute(normaly, 3));
  if(poradi) geo.setAttribute('poradi',new T.BufferAttribute(poradi,1));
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
  const listi = new T.MeshLambertMaterial({ map: atlasListi(), alphaTest: .31, vertexColors: true, side: T.DoubleSide });
  // Běžné stromy a tráva nepotřebují další atribut pro každý vrchol.
  listi.defaultAttributeValues={obal:[0,0,0,0]};
  const vetve={value:vetvicky()};
  listi.onBeforeCompile = (shader) => {
    shader.uniforms.cas = cas;
    shader.uniforms.vitr = vitr;
    Object.assign(shader.uniforms,{dosah,sezona,snih,smerVetru,vetvicky:vetve,prales:{value:zaklad.data.oblast.prales?1:0}},snimek.uniformy);
    const promenne='uniform sampler2D vetvicky; uniform vec3 sezona; uniform vec2 smerVetru; uniform vec4 snih; varying vec3 mistoListu; varying float snihKoruny, opadavost, viditelnost, prusvit, mezera; uniform float dosah;\n'+lezici('snih');
    shader.vertexShader = promenne+snimekKoruny.vrchol+opadKoruny+'attribute vec4 opada, obal; uniform float cas, vitr, prales;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 kmen=instanceMatrix[3].xyz;
      ${snimekKoruny.zapis}
      // Keř stojí na snímku často ve stínu stromu vedle. Celý kvůli tomu nezčerná.
      if(opada.x<0.) tonKoruny.rgb*=max(1.,.74/max(.05,dot(tonKoruny.rgb,vec3(.25,.65,.1))));
      vec2 tok=vec2(dot(smerVetru,instanceMatrix[0].xz),dot(smerVetru,instanceMatrix[2].xz));
      tok/=max(length(tok),.01);
      float faze=cas*1.54-dot(kmen.xz,smerVetru)*.42;
      float los=fract(103.7*instanceColor.r+29.7*instanceColor.g);
      float tvar=position.y*.29+6.283*los;
      mistoListu=position;
      // Odstín listí patří koruně. Kůra se strom od stromu liší hlavně jasem.
      if(uv.x>.5 && uv.x<.584 && uv.y>.416 && uv.y<.5)
        vColor.rgb=color.rgb*mix(instanceColor.rgb,vec3(dot(instanceColor.rgb,vec3(.34,.5,.16))),.85);
      opadavost=opada.x==-1.?1.:max(0.,opada.x);
      // Malá část stromů, hlavně duby a buky, drží hnědé listí do jara.
      if(los<.07 && opada.x>=0.) opadavost*=.5;
      opadavost*=opadStromu(los,sezona);
      // Z holých větví sníh brzy opadá, na jehličí a v hustém keři se udrží.
      snihKoruny=max(snih.y,leziSneh(kmen.y)*mix(.62,.14,clamp(opadavost,0.,1.)));
      prusvit=clamp(dot(opada.yz,sezona.xy),0.,1.);
      mezera=obal.z;
      viditelnost=1.;
      if(opada.x<0.) {
        float vzd=distance(cameraPosition,(modelMatrix*vec4(kmen,1.)).xyz);
        viditelnost=1.-smoothstep(.64*dosah,dosah,vzd);
      }
      if(uv.x>.502 && uv.x<.582 && uv.y<.41) {
        transformed.xz*=1.04-.33*sezona.z;
        vColor.rgb*=mix(vec3(1.),vec3(.83,.78,.58),sezona.z);
        transformed.y*=1.-sezona.z*.49;
        transformed.xz+=tok*.138*vitr*max(0.,transformed.y)*sin(faze*1.63);
      } else {
        if(obal.y>0.) {
          // Změřené nasazení koruny, šířka dolních větví a vrcholu.
          // Stejně jako listí se mění i kůra, aby zůstaly větve spojené.
          float vyska=opada.w>0.?12.:2.;
          float y=position.y/vyska;
          float u=(y-opada.w)/(1.-opada.w);
          transformed.y=vyska*(u>=0.?mix(obal.w,1.,u):y*obal.w/max(.01,opada.w));
          transformed.xz*=1.+(obal.x-1.)*(1.-smoothstep(.0,.48,u))+(obal.y-1.)*smoothstep(.52,1.,u);
        }else{
          transformed.xz+=position.y*vec2(.085*sin(tvar*.41),.072*cos(tvar*.33+los));
          transformed.xz*=1.+.139*vec2(cos(tvar),sin(tvar*.63));
        }
        // Kmeny v nižším patře se odklánějí za světlem. U paty
        // zůstává síť na svém místě kvůli kolizím a kořenům.
        if(prales>.5 && obal.y<=0.){
          float koruna=smoothstep(3.,11.,position.y);
          float semenac=1.-smoothstep(.42,1.3,length(instanceMatrix[1].xyz));
          transformed.xz+=koruna*(.4+1.24*semenac)*vec2(sin(29.*los),cos(19.*los));
          transformed.xz*=1.+koruna*.22*sin(14.7*los);
          transformed.y+=koruna*(position.y-11.)*.23*cos(10.*los);
          vColor.rgb*=mix(vec3(1.),vec3(.69,.85,.82)+vec3(.23,.12,.17)*sin(30.*los),koruna);
        }
        transformed.xz+=tok*vitr*.00135*position.y*position.y*sin(faze+position.z*.33);
        transformed.y+=vitr*.0043*position.y*sin(faze*2.7+position.x*2.4);
      }
    `);
    // Normály listí míří od středu trsu na obou stranách.
    shader.fragmentShader = 'varying vec4 tonKoruny;\n'+promenne+shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      if(viditelnost<1. && viditelnost<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))) discard;
      diffuseColor.rgb/=max(.36,diffuseColor.a);
      bool kura=vMapUv.x>.50 && vMapUv.x<.584 && vMapUv.y>.416 && vMapUv.y<.5;
      // Při průchodu korunou nesmí jediný lístek zaplnit celý výhled.
      float vzdListu=length(vViewPosition);
      if(!kura && vzdListu<2.1){
        float pruchod=smoothstep(.57,2.1,vzdListu);
        if(pruchod<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))) discard;
      }
      if(kura){
        float vraska=sin(vMapUv.x*3564.+sin(mistoListu.y*4.)+.4*cos(16.*mistoListu.y+vMapUv.x*242.));
        float sul=fract(sin(dot(floor(mistoListu*vec3(31.,9.,25.)),vec3(7.87,14.61,18.3)))*987.);
        float kresba=.94+.15*vraska+.16*(sul-.5)-.24*smoothstep(.83,1.,vraska);
        diffuseColor.rgb*=mix(kresba,1.,smoothstep(15.,52.,length(vViewPosition)));
      }
      float zima=kura ? 0. : opadavost*sezona.z;
      ${zimniKoruna}
      if(!kura && !holaKoruna){
        ${snimekKoruny.listi}
        float odchylka=.5+.5*sin(mistoListu.y*2.+mistoListu.z*1.17);
        float podzim=opadavost*sezona.y;
        vec3 zbarveni=mix(vec3(2.23,.56,.34),vec3(2.81,1.14,.42),odchylka);
        diffuseColor.rgb*=mix(vec3(1.),zbarveni,podzim);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.85,1.22,.54),sezona.x);
        if(mezera>.03 || prusvit>.03 || zima>.03) {
          // Odpadávají celé lístky podle náhodného odstínu v atlasu.
          // Plynulá změna podél větví rozbije opakování téhož trsu.
          float trs=(sampledDiffuseColor.g-.28)*1.74
            +.14*sin(dot(mistoListu,vec3(3.71,1.53,5.49))+.8*cos(mistoListu.y*3.1));
          float ubytek=max(max(mezera*.35,min(.62,1.1*zima)),.992*(1.-pow(1.-prusvit,1.51)));
          if(trs<ubytek || diffuseColor.a<.31+max(.37*mezera,.52*prusvit)) discard;
        }
        if(zima>.01 && !bezListi && diffuseColor.a < .31+.4*zima+.045*odchylka) discard;
        // V dálce zbude z holé koruny řídký závoj, mezi trsy prosvítá obloha.
        if(bezListi && shluk<.3+.16*odchylka) discard;
      }
    `).replace('#include <color_fragment>', `#include <color_fragment>
      // Až po vlastní zeleni stromu, jinak by větvičky i sníh zůstaly zelené.
      if(!kura){
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.117,.075),.74*prusvit);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.172,.112,.066)*(.7+.6*sampledDiffuseColor.g),bezListi ? 0. : min(1.,zima*1.8));
        if(bezListi) diffuseColor.rgb=mix(vec3(.112,.09,.074)*(.82+.4*sampledDiffuseColor.g),vec3(.2,.172,.15)*(.7+.6*sampledDiffuseColor.g),smoothstep(30.,110.,vzdListu));
        diffuseColor.rgb=mix(diffuseColor.rgb,barvaSnehu(sampledDiffuseColor.g),snihKoruny*abs(vNormal.y)*.86);
      }
    `).replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      if(vMapUv.y>.5 || vMapUv.x<.5 || vMapUv.x>.585) normal*=faceDirection;
    `);
    sOparem(shader,vzduch.uniformy);
  };
  // Ve stínu holého stromu jsou vidět jen větve.
  const stinKorun=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:listi.map,alphaTest:.31,side:T.DoubleSide});
  stinKorun.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{sezona,vetvicky:vetve});
    shader.vertexShader='uniform vec3 sezona; attribute vec4 opada; varying float opadavost;\n'+opadKoruny+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      opadavost=opada.x==-1.?1.:max(0.,opada.x);
      #ifdef USE_INSTANCING_COLOR
        opadavost*=opadStromu(fract(103.7*instanceColor.r+29.7*instanceColor.g),sezona);
      #endif`);
    shader.fragmentShader='uniform sampler2D vetvicky; uniform vec3 sezona; varying float opadavost;\n'+shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n if(opadavost*sezona.z>.58 && vMapUv.y>.5) diffuseColor.a=min(1.,1.6*texture2D(vetvicky,vMapUv*2.).a);');
  };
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
      sousedniKoruny(d.les,zaklad.data.oblast);
      if (d.detail) { podrost.pridej(skupina, d.les,d.fotoStromy); kmeny.pridej(d.id,d.les); }
      const p = new T.Object3D(), c = new T.Color();
      const nizke=[];
      for (const {typ,male,x,z,indexy} of rozdelPatra(d.les,kapradi,d.detail)) {
        const model=modely[typ][+!!d.detail];
        const vlastni=!male && prusvitKorun(druhy[model],zaklad.data.oblast.snimky?.fotovegetace,d,indexy);
        const m = new T.InstancedMesh(vlastni||druhy[model], listi, indexy.length);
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
        m.customDepthMaterial = stinKorun;
        if(male)nizke.push({m,x,z});
        if(d.detail && (typ===20 || typ===21)) {
          // Od šedesáti metrů stačí keři třetina trsů, polohy zůstávají společné.
          const dal=new T.InstancedMesh(druhy[modely[typ][0]],listi,m.count);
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
      listi.map.dispose();
      vetve.value.dispose();
      stinKorun.dispose();
      listi.dispose();
      podrost.zrus();
      domy.dispose();
      osvetleni.zrus();
      snimek.zrus();
      scena.removeFromParent();
    },
  };
}
