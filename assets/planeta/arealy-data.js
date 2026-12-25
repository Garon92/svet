// Stejný původ dat jako u ulic. OMT obsahuje jen část účelů a obrysů.
// Detaily jsou nepovinné. Na síti zůstává jediný zaokrouhlený výřez
// pro každý zdroj a na zařízení si nenecháváme adresy ani jména. Jméno
// si pamatujeme jen u vodopádů.
import { VectorTile, PbfReader, classifyRings, clipPolygon, clipPolyline } from '../vendor/vektor/vektor.js';
import { metry, meze, vBudove, zMapy } from './prostor.js?v=0e2abc97';
import { atributyBudovy, plocha } from './zastavba.js?v=0e2abc97';
import { regionOSM, servery } from './osm-budovy.js?v=0e2abc97';
import { najdi } from './oblasti.js?v=0e2abc97';
import { nacti } from './snimky.js?v=0e2abc97';
import { zarizeni, pripojMista } from './mista-data.js?v=0e2abc97';
import { podrobnostCesty, priradVozovky } from './ulice-data.js?v=0e2abc97';
import { jmenoMista, omezVybaveni } from './ulice.js?v=0e2abc97';
import { lhuta } from './sit.js?v=0e2abc97';

const sport=new Set(['pitch','track','stadium','sports_centre','sports_hall','ice_rink','playground','tennis','marina']);
const hranice=new Set(['school','kindergarten','industrial','cemetery','allotments','garden','orchard']);
const site=[-1280,-1280,1280,1280];
const poloha=(x,z,[a,b,c,d])=>x>=a && z>=b && x<c && z<d;
const bodOkoli=([x,z])=>Number.isFinite(x) && Number.isFinite(z) && Math.max(Math.abs(x),Math.abs(z))<3000;
const stred=b=>[(b.x0+b.x1)*.5,(b.z0+b.z1)*.5];
const plati=p=>p.length>2 && p.length<=650 && p.every(bodOkoli) && plocha(p)>5;
function cisty(p) {
  return p.filter(([x,z],i)=>{const a=p[(i+1)%p.length]; return x!==a[0] || z!==a[1];});
}

export function obrys(typ,prstence,navic={}) {
  if(!prstence?.length || prstence.length>80) return;
  const [p,...diry]=prstence.map(cisty);
  if(!plati(p)) return;
  const b={...navic,typ,p,diry:diry.filter(plati),...meze(p)};
  if(b.x0>1280 || b.z0>1280 || b.x1< -1280 || b.z1< -1280) return;
  return b;
}

export function zDlazdice(layers,bod,box) {
  const zaznamy=[];
  for(const druh of ['landuse','landcover','transportation','poi']) {
    const v=layers[druh];
    if(!v) continue;
    const sour=p=>bod(p,v.extent);
    for(let i=0;i<v.length && zaznamy.length<1300;i++){
      const f=v.feature(i),t=f.properties;
      if(t.indoor && t.indoor!=='no' || t.brunnel==='tunnel') continue;
      const typ=druh==='landcover'?t.subclass:t.class;
      if(f.type===1 && druh==='poi'){
        const druhBodu=({__proto__:null,ferry_terminal:'trajekt',marina:'marina',harbour:'pristav',port:'pristav',mooring:'kotviste'})[t.subclass||typ];
        const detail=druhBodu?undefined:zarizeni(t);
        if(!druhBodu && (!detail || ['waste_basket','recycling','bollard'].includes(detail.druh))) continue;
        for(const a of f.loadGeometry().flat()){
          const b=sour(a);
          if(poloha(...b,box)) zaznamy.push(druhBodu?{typ:druhBodu,p:[b]}:{...detail,x:b[0],z:b[1]});
        }
      } else if((typ==='pier'||typ==='ferry' && druh==='transportation') && f.type===2) {
        for(const vetev of f.loadGeometry()) for(const p of clipPolyline(vetev.map(sour),box))
          if(p.length>1 && p.length<300) zaznamy.push({typ:typ==='ferry'?'linka':'molo',p});
      } else if(f.type===3 && (typ==='pier'||sport.has(typ)||hranice.has(typ))) {
        for(const poly of classifyRings(f.loadGeometry())){
          const b=obrys(typ==='pier'?'molo':typ,poly.map(p=>clipPolygon(p.map(sour),box)),{box,plocha:true});
          if(b) zaznamy.push(b);
        }
      }
    }
  }
  return zaznamy;
}

function ramec([lon,lat],r) {
  const x=Math.round(lon*250)/250,y=Math.round(lat*250)/250, a=r/metry(y), b=r/111320;
  if(x-a< -180 || x+a>180 || Math.abs(y)>84) return;
  return [x-a,y-b,x+a,y+b].map(v=>v.toFixed(5));
}

export function urlSport(bod,stat) {
  const k=regionOSM(bod,stat), box=ramec(bod,1100);
  if(!k || !box) return;
  const vrstva=k==='EU'?'OpenStreetMap_Leisure_Areas_for_Europe':'OSM_'+k+'_Leisure';
  const q=new URLSearchParams({geometry:box.join(','),geometryType:'esriGeometryEnvelope',inSR:'4326',outSR:'4326',
    where:"leisure IN ('pitch','track','stadium','sports_centre','sports_hall','ice_rink','playground','marina')",
    outFields:'leisure,sport,building,surface,barrier',geometryPrecision:'6',resultRecordCount:'550',f:'geojson'});
  return 'https://'+servery[k]+'/arcgis/rest/services/'+vrstva+'/FeatureServer/0/query?'+q;
}

const metr=v=>typeof v==='string'?Number(v.replace(/\s*m$/,'').replace(',','.')):Number(v);
const kod=s=>typeof s==='string' && !Object.hasOwn(Object.prototype,s) && /^[a-z_]{1,35}$/.test(s)?s:undefined;
export function sportEsri(o,j) {
  const vysledek=[];
  if(!Array.isArray(j?.features) || j.features.length>550) return vysledek;
  for(const f of j.features){
    const t=f.properties,g=f.geometry;
    if(!sport.has(t?.leisure) || !g) continue;
    const casti=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
    for(const cast of casti){
      const b=obrys(t.leisure,cast.map(p=>p.map(a=>zMapy(o,a))),{sport:kod(t.sport?.split?.(';')[0]),povrch:kod(t.surface),
        uvnitr:!!t.building && t.building!=='no',plot:kod(t.barrier),esri:true,plocha:true});
      if(b) vysledek.push(b);
    }
  }
  return vysledek;
}

// Servery dobrovolníků se stejnými daty OpenStreetMap. Každý občas vypadne na
// celé hodiny, další proto dostane dotaz, jen když ty před ním selžou nebo mlčí.
export const SERVERY_OSM=['overpass.openstreetmap.fr','overpass.private.coffee','overpass-api.de'];

// Menší obdélník okolo přistání pro skutečná oplocení a průchody.
// Jedna žádost, nejvýš 1 800 prvků. Stejného serveru se neptáme podruhé.
export function urlOkraje(bod,server=SERVERY_OSM[0]) {
  const box=ramec(bod,580), siri=ramec(bod,1150);
  if(!box) return;
  const [x,y,a,b]=box;
  // Vodopád je vidět zdaleka, proto ho hledáme v celém výřezu.
  const voda=siri ? 'nw[waterway=waterfall]('+[siri[1],siri[0],siri[3],siri[2]].join(',')+');out geom qt 20;' : '';
  const q='[out:json][timeout:4][bbox:'+ [y,x,b,a].join(',')+'];'+
    'way[barrier~"^(fence|hedge|wall|railing|city_wall|retaining_wall)$"];out geom qt 440;'+
    'node[barrier];out qt 130;way[tunnel=building_passage];out geom qt 118;'+
    '(nw[leisure=playground];nw[playground];);out geom qt 115;'+
    '(way[amenity=parking];way["disused:amenity"=parking];way[man_made=quay];way[mooring];'+
    'way[highway][sidewalk];way[footway=sidewalk];node[mooring];);out geom qt 160;node[entrance];out qt 205;'+
    '(nwr[attraction~"^(big_wheel|ferris_wheel|carousel|merry_go_round|drop_tower)$"];nw[man_made=lighthouse];'+
    'node[railway=subway_entrance];nw[amenity~"^(fuel|marketplace)$"];nw[shop=kiosk];);out geom qt 50;'+
    '(nw[amenity~"^(waste_disposal|recycling)$"];'+
    'nw[leisure=outdoor_seating];way[landuse=flowerbed];node[outdoor_seating=yes];);out geom qt 110;'+
    '(way[highway][width];way[highway][lanes];way[highway][lit=no];way["parking:both"];way["parking:right"];way["parking:left"];'+
    'way["sidewalk:left"];way["sidewalk:right"];way["sidewalk:both:surface"];'+
    ');out geom qt 197;node[highway=street_lamp];out qt 165;node[amenity=waste_basket];out qt 48;'+
    'node[man_made=chimney];out qt 8;'+
    '(way[building~"^(church|cathedral|basilica|chapel|mosque|synagogue|temple)$"];way[building]["building:architecture"];);out tags center qt 34;'+voda;
  return 'https://'+server+'/api/interpreter?data='+encodeURIComponent(q);
}

export function okrajeOSM(o,j) {
  const seznam=[];
  if(!Array.isArray(j?.elements) || j.elements.length>1800 || j.remark) return seznam;
  const prevod=a=>zMapy(o,[a.lon,a.lat]);
  const zpracovano=new Set();
  for(const e of j.elements) {
    const t=e.tags;
    if(e.id!=null){
      const k=e.type+e.id;
      if(zpracovano.has(k))continue;
      zpracovano.add(k);
    }
    if(t?.waterway==='waterfall'){
      const g=e.geometry?.length<=700 ? e.geometry : [e], [x,z]=prevod(g[g.length>>1]);
      if(poloha(x,z,site))seznam.push({typ:'vodopad',x,z,nazev:jmenoMista(t),vyska:metr(t.height)||metr(t['waterfall:height'])||0,sirka:metr(t.width)||0});
      continue;
    }
    const auto=['service','living_street','residential'].includes(t?.highway);
    if(t?.tunnel==='building_passage' && (auto || ['footway','pedestrian','path','cycleway'].includes(t.highway)) &&
      !['private','no'].includes(t.access) && !['no','private'].includes(t.foot) && t.location!=='underground' && (!t.indoor || t.indoor==='no') && e.geometry?.length>1 && e.geometry.length<=24){
      const p=e.geometry.map(prevod);
      if(p.every(bodOkoli))seznam.push({typ:'pruchod',p,druh:t.highway,w:+t.width>=.9 && +t.width<=6?+t.width:auto?3.2:2});
    }
    // Neviditelná garáž je pro vrstvu sites důležitou zápornou
    // informací. V jejím obrysu nemá vzniknout povrchové parkoviště.
    if(t?.amenity==='parking' && e.type==='way' && e.geometry?.length>=4 && e.geometry.length<=700 &&
       (['underground','multi-storey','rooftop','garage_boxes'].includes(t.parking) || t.location==='underground' ||
        +t.layer<0 || +t.level<0 || t.indoor==='yes' || t.covered==='yes' || t.building && t.building!=='no')){
      const p=e.geometry.map(prevod);
      if(p[0][0]===p.at(-1)[0] && p[0][1]===p.at(-1)[1]){
        const b=obrys('garaz',[p],{osm:true});
        if(b)seznam.push(b);
      }
      continue;
    }
    if(!t || (t.indoor && t.indoor!=='no') || (t.tunnel && t.tunnel!=='no') || t.location==='underground') continue;
    const detail=zarizeni(t);
    if(e.type==='way' && t.building && e.center){
      const [x,z]=prevod(e.center);
      const styl=String(t['building:architecture'] || '').toLowerCase().replace(/[- ]/g,'_');
      const sloh=/^(neo_?classical|classicism|neoclassicism|classical)$/.test(styl)?'klasicismus':
        /^(neo_?baroque|baroque|neo_?renaissance|renaissance|historicism)$/.test(styl)?'palac':
        /^(modern|modernism|modernist|brutalism|functionalism)$/.test(styl)?'moderni':undefined;
      if(poloha(x,z,site))seznam.push({typ:'sloh',x,z,sloh,prvky:atributyBudovy(t)});
    }
    if(e.type==='node') {
      const [x,z]=prevod(e);
      if(!poloha(x,z,site)) continue;
      if(t.man_made==='chimney')seznam.push({typ:'komin',x,z});
      if(t.entrance && !['no','emergency','exit'].includes(t.entrance)) seznam.push({typ:'vchod',x,z,druh:kod(t.entrance)});
      if(t.barrier && /gate|lift|entrance|stile|cycle_barrier|block|bollard/.test(t.barrier))
        seznam.push({typ:'branka',x,z,druh:kod(t.barrier),sirka:metr(t.width)});
      if(detail)seznam.push({...detail,x,z});
      if(t.mooring && t.mooring!=='no') seznam.push({typ:'kotviste',p:[[x,z]]});
    }
    if(e.type==='relation' && detail?.druh==='kolo'){
      const p=e.members?.flatMap(a=>a.geometry||[])?.map(prevod);
      if(p?.length && p.length<500 && p.every(bodOkoli)){
        const [x,z]=stred(meze(p));seznam.push({...detail,x,z,p});
      }
    }
    if(e.type!=='way' || !e.geometry?.length || e.geometry.length>700) continue;
    const p=e.geometry.map(prevod);
    if(p.length<2 || !p.every(bodOkoli)) continue;
    if(detail?.druh==='hriste' && p.length>=4 && p[0][0]===p.at(-1)[0] && p[0][1]===p.at(-1)[1]){
      const b=obrys('playground',[p],{povrch:kod(t.surface),plot:kod(t.barrier),osm:true,plocha:true});
      if(b)seznam.push(b);
    }else if(detail){
      const [x,z]=stred(meze(p));
      if(poloha(x,z,site))seznam.push({...detail,x,z,p});
    }
    const zruseno=t['disused:amenity']==='parking' && t.amenity!=='parking';
    if((t.amenity==='parking'||zruseno) && p.length>=4 && p[0][0]===p.at(-1)[0] && p[0][1]===p.at(-1)[1] && (!t.parking || ['surface','street_side','layby'].includes(t.parking)) && (!t.building || t.building==='no') && (!t.covered || t.covered==='no')){
      const zavreno=zruseno||t.access==='no'||t.disused==='yes'||t.abandoned==='yes'||t.construction==='yes';
      const b=obrys('parking',[p],{povrch:kod(t.surface),osm:true,zavreno,soukrome:t.access==='private'});
      if(b) seznam.push(b);
    }
    if(t.mooring && t.mooring!=='no') seznam.push({typ:'kotviste',p});
    if(t.highway && t.sidewalk) seznam.push({typ:'strana',p,strana:kod(t.sidewalk)});
    if(t.footway==='sidewalk') seznam.push({typ:'chodnik',p,sirka:+t.width,povrch:kod(t.surface)});
    const cesta=podrobnostCesty(t);
    if(cesta)seznam.push({...cesta,p});
    if(t.barrier && /^(fence|hedge|wall|railing|city_wall|retaining_wall)$/.test(t.barrier) || t.man_made==='quay'){
      const forma=kod(t.fence_type)||kod(t['fence:type']);
      const material=kod(t.fence_material)||kod(t['fence:material'])||kod(t.material)||kod(t['barrier:material']);
      const malba=t.barrier==='wall' && t.graffiti!=='no' && (t.graffiti==='yes' || t.wall==='graffiti' ||
        ['graffiti','mural'].includes(t.artwork_type) || /\b(graffiti|street[ _-]?art|mural)\b/i.test(t.name));
      for(const q of clipPolyline(p,site)) if(q.length>1)
        seznam.push({typ:'plot',p:q,druh:kod(t.barrier)||'quay',material:material||forma,forma,
          podmurovka:kod(t['fence:base'])||kod(t['fence:foundation'])||kod(t.wall),h:metr(t.height),malba});
    }
  }
  return seznam;
}

// Overpass pro way poskytuje střed ohraničujícího obdélníku. Uvnitř
// dvora by prosté hledání bodu v polygonu omylem vybralo jinou budovu.
function doplnSloh(domy,zaznamy){
  if(!zaznamy.length || !domy?.length)return 0;
  const kandidati=domy.filter(b=>!b.spodek && !b.rodic && !b.kamen && !b.greenhouse && !b.dilOMT)
    .map(b=>({b,...meze(b.p)}));
  let pocet=0;
  for(const {typ,x,z,sloh,prvky:t} of zaznamy){
    let b;
    for(const q of kandidati){
      if(typ==='komin'){
        if(x<q.x0 || x>q.x1 || z<q.z0 || z>q.z1 || !vBudove(q.b,x,z))continue;
      }else if(Math.hypot((q.x0+q.x1)/2-x,(q.z0+q.z1)/2-z)>1.16)continue;
      if(b){b=null;break;} // souběžné půdorysy nelze rozlišit
      b=q.b;
    }
    if(!b)continue;
    if(typ==='komin'){
      b.komin??={x,z};
      continue;
    }
    if(!t || t.spodek || t.typ && b.typ && t.typ!==b.typ && !['building','yes','place_of_worship'].includes(b.typ))continue;
    if(sloh)b.sloh=sloh;
    if(t.typ)b.typ=t.typ;
    for(const k of ['material','tvar','materialStrechy','vyskaStrechy','orientaceStrechy','smerStrechy','omitka','barvaStrechy']){
      if(t[k]!=null && b[k]==null)b[k]=t[k];
    }
    if(t.levels && (!b.levels || b.rsoPatra)){
      b.levels=t.levels;
      delete b.rsoPatra;
    }
    if(t.mereni && !b.mereni && !b.vyskaOSM && b.zdroj!=='vyska'){
      b.vyskaOSM=b.h=t.h;
      b.mereni=true;
      delete b.dmp;
      delete b.openBuildings;
    }
    pocet++;
  }
  return pocet;
}

// Dlaždice Shortbread znají parkoviště jako plochu, k ulicím šířku, pruhy a povrch. Strana
// dlaždice úrovně 14 měří jeden až dva a půl kilometru, celý výřez jich potřebuje pár.
// První je ta s místem přistání. Tvar z podrobného výřezu dostane přednost.
const OKOLI=1150;
export function dlazdiceStani([x,y]) {
  const n=16384, r=Math.PI/180, u=n*(x+180)/360, v=n*(1-Math.asinh(Math.tan(y*r))/Math.PI)/2;
  if(!(v>=0 && v<n)) return [];
  const sirka=360*metry(y)/n, d=OKOLI/sirka, seznam=[];
  for(let i=Math.floor(u-d);i<=u+d;i++) for(let j=Math.max(0,Math.floor(v-d));j<=v+d && j<n;j++) {
    const sour=(a,b)=>[(i+a-u)*sirka,111320*(y-Math.atan(Math.sinh(Math.PI*(1-2*(b+j)/n)))/r)];
    const [a,b]=sour(0,0),[c,e]=sour(1,1);
    seznam.push({url:'https://tiles.versatiles.org/tiles/osm-vector/14/'+(i+n)%n+'/'+j,sour,
      box:[Math.max(a,site[0]),Math.max(b,site[1]),Math.min(c,site[2]),Math.min(e,site[3])],cena:Math.hypot(i+.5-u,j+.5-v)});
  }
  // Za polárním kruhem jsou dlaždice kilometrové, tam stačí devět nejbližších.
  return seznam.sort((a,b)=>a.cena-b.cena).slice(0,9);
}
export function staniVT(buf,sour,box=site) {
  const layers=new VectorTile(new PbfReader(new Uint8Array(buf))).layers;
  const seznam=[];
  for(const [v,typ] of [[layers.land,'playground'],[layers.sites,'parking']]){
    if(!v || v.length>30000)continue;
    const bod=a=>sour(a.x/v.extent,a.y/v.extent);
    for(let i=0;i<v.length && seznam.length<650;i++){
      const f=v.feature(i);
      const t=f.properties;
      const areal=typ==='parking' && ['school','college','hospital','university','kindergarten'].includes(t.kind);
      if(f.type!==3 || !areal && t.kind!==typ || t.layer<0 || t.indoor===true || t.location==='underground' ||
         !areal && typ==='parking' && t.parking && !['surface','street_side','layby'].includes(t.parking))continue;
      for(const poly of classifyRings(f.loadGeometry())){
        const b=obrys(areal?'instituce':typ,poly.map(p=>clipPolygon(p.map(bod),box)),{vt:true,druh:areal?t.kind:undefined});
        if(b) seznam.push(b);
      }
    }
  }
  const uzly=layers.pois;
  for(let i=0;i<uzly?.length && i<30000 && seznam.length<2600;i++){
    const f=uzly.feature(i),t=f.properties;
    if(f.type!==1)continue;
    const detail=zarizeni(t);
    const obchod=['mall','department_store','supermarket','hypermarket'].includes(t.shop);
    if(!detail && !obchod) continue;
    for(const a of f.loadGeometry().flat()){
      const [x,z]=sour(a.x/uzly.extent,a.y/uzly.extent);
      if(poloha(x,z,box))seznam.push(detail?{...detail,x,z}:{typ:'obchod',x,z,druh:t.shop});
    }
  }
  const linie=layers.streets;
  for(let i=0;i<linie?.length && i<30000 && seznam.length<9500;i++){
    const f=linie.feature(i);
    if(f.type!==2)continue;
    // Shortbread nerozlišuje průchod domem od podchodu. Obě ústí
    // proto ještě musí navázat na povrchové pěšiny i stěny domu.
    const t=f.properties;
    if(t.tunnel===true && !t.bridge && !t.rail && ['footway','path','pedestrian'].includes(t.kind) &&
       !['private','no','limited'].includes(t.foot) && !['private','no'].includes(t.access)){
      for(const q of f.loadGeometry()){
        if(q.length<2 || q.length>14)continue;
        const p=q.map(a=>sour(a.x/linie.extent,a.y/linie.extent));
        // Průchod přes hranu mají obě dlaždice, platí ta, ve které leží jeho střed.
        if(p.every(a=>poloha(...a,site)) && poloha(...stred(meze(p)),box))seznam.push({typ:'pruchod',p,druh:t.kind,vt:true,w:t.kind==='pedestrian'?2.8:1.75});
      }
    }
    const cesta=podrobnostCesty(t);
    if(!cesta)continue;
    const bod=a=>sour(a.x/linie.extent,a.y/linie.extent);
    for(const q of f.loadGeometry()) if(q.length<480)
      for(const p of clipPolyline(q.map(bod),box)) if(p.length>1)seznam.push({...cesta,p,vt:true});
  }
  return seznam;
}

// Výsledek prvního pokusu, který vyjde. Další začne po chybě nebo po tichu.
function postupne(pokusy,ticho=1600) {
  return new Promise((ok,chyba)=>{
    let dalsi=0,bezi=0,cas;
    (function zkus(){
      clearTimeout(cas);
      if(dalsi===pokusy.length) return;
      const pokus=pokusy[dalsi++];
      bezi++;
      if(dalsi<pokusy.length) cas=setTimeout(zkus,ticho);
      pokus().then(v=>{clearTimeout(cas);ok(v);},e=>{
        if(--bezi || dalsi<pokusy.length) zkus(); else chyba(e);
      });
    })();
  });
}

export async function podrobneArealy(bod,atlas,okraje=true,soused=false) {
  const cas=lhuta(soused ? 6000 : 3050);
  const metriky={};
  async function dotaz(url,limit,typ,klic,cti){
    if(!url) return [];
    const blob=await nacti(url,cas.signal,limit,typ,klic!=='sportEsri'?'origin':'no-referrer');
    const pole=await cti(blob);
    metriky[klic]=(metriky[klic]||0)+pole.length;
    return pole;
  }
  try {
    const vysledky=await Promise.allSettled([
      okraje && urlOkraje(bod) && postupne(SERVERY_OSM.map(s=>()=>dotaz(urlOkraje(bod,s),1120000,'application/json','detailyOSM',
        async b=>okrajeOSM(bod,JSON.parse(await b.text()))))),
      (async()=>dotaz(urlSport(bod,najdi((await atlas)?.staty,bod)),650000,'application/json','sportEsri',
        async b=>sportEsri(bod,JSON.parse(await b.text()))))(),
      ...dlazdiceStani(bod).map(d=>dotaz(d.url,1250000,'application/vnd.mapbox-vector-tile','versatiles',
        async b=>staniVT(await b.arrayBuffer(),d.sour,d.box)))
    ]);
    return {pole:vysledky.flatMap(v=>v.value||[]),metriky};
  } catch { return; }
  finally {cas.konec();}
}

// Leží střed jednoho obrysu uvnitř druhého? Ve městě jich je přes tisíc, většinu vyřadí obálka.
function prekryv(a,b) {
  const lezi=(a,[x,z])=>x>=a.x0 && x<=a.x1 && z>=a.z0 && z<=a.z1 && vBudove(a,x,z);
  return lezi(a,stred(b)) || lezi(b,stred(a));
}

export function pripojArealy(data,navic) {
  const pozemky=data.pozemky||[], presne=navic?.pole||[];
  data.meta.architekturaMapa=doplnSloh(data.buildings,presne.filter(a=>a.typ==='sloh' || a.typ==='komin').slice(0,42));
  const garaze=presne.filter(a=>a.typ==='garaz');
  const park=presne.filter(a=>a.osm && a.typ==='parking');
  const mista=[],vozovky=[];
  const pristavy=[],ploty=[],branky=[],vstupy=[],haly=[],hriste=[],hranicePozemku=[],chodniky=[];
  // Zgeneralizovaný obrys uprostřed dlaždice je až další možnost po
  // dvou celých polygonech. Přednost nezávisí na rychlosti sítě.
  const priorita=a=>a.osm?0:a.esri?1:a.vt?2:3;
  const bodyHrist=[];
  for(const b of [...presne,...pozemky].sort((a,b)=>priorita(a)-priorita(b))){
    const {typ,p}=b;
    if(typ==='vchod') vstupy.push({x:b.x,z:b.z,typ:b.druh});
    else if(typ==='instituce')(data.instituce??=[]).push(b);
    else if(typ==='misto') (b.druh==='hriste'?bodyHrist:mista).push(b);
    else if(typ==='pruchod'){
      const {p,w,druh}=b;
      if(b.vt && data.tunely?.length>=900)continue;
      (data.tunely??=[]).push({p,w,primo:!b.vt,vt:b.vt,trida:['service','living_street','residential'].includes(druh)?'service':'path',podtrida:druh});
    }
    else if(typ==='vozovka') vozovky.push(b);
    else if(typ==='obchod') (data.provozovny??=[]).push({x:b.x,z:b.z,typ:b.druh});
    else if(typ==='branka') branky.push(b);
    else if(typ==='vodopad')(data.vodopadyMapy??=[]).push(b);
    else if(typ==='plot') ploty.push(b);
    else if(typ==='strana'||typ==='chodnik') chodniky.push(b);
    else if(typ==='parking') {
      if(b.vt && !park.some(a=>prekryv(a,b)) && !garaze.some(a=>prekryv(a,b)))park.push(b);
    } else if(['kotviste','molo','trajekt','pristav','marina','linka'].includes(typ)) pristavy.push({typ,p,diry:b.diry,plocha:!!b.plocha});
    else if(hranice.has(typ)) hranicePozemku.push(b);
    else if(sport.has(typ)){
      const [x,z]=stred(b);
      if(hriste.some(a=>a.typ===typ && priorita(a)<priorita(b) &&
         (x>=a.x0-1 && x<=a.x1+1 && z>=a.z0-1 && z<=a.z1+1 || vBudove(b,...stred(a)))))continue;
      if(typ==='stadium' && b.diry.length) hriste.push(b);
      else if(b.uvnitr || typ==='sports_hall') haly.push({x,z,typ});
      else hriste.push(b);
    }
  }
  const body=[];
  for(const {x,z} of bodyHrist){
    if(hriste.some(a=>a.typ==='playground' && x>=a.x0-3 && x<=a.x1+3 && z>=a.z0-3 && z<=a.z1+3) ||
       body.some(q=>Math.hypot(q.x-x,q.z-z)<6))continue;
    if(body.length<240)body.push({x,z});
  }
  data.bodyHrist=body;
  const blizko=b=>Math.hypot(...stred(b));
  const serad=a=>a.sort((u,v)=>blizko(u)-blizko(v));
  Object.assign(data,{pristavy:pristavy.slice(0,600),vstupy,haly,chodniky,branky,ploty,
    parkoviste:serad(park.filter(p=>!p.zavreno)).slice(0,1500),hriste:serad(hriste).slice(0,500),hranicePozemku:serad(hranicePozemku).slice(0,320)});
  priradVozovky(data,vozovky);
  pripojMista(data,mista);
  omezVybaveni(data.vybaveni);
  Object.assign(data.meta,navic?.metriky);
  if(data.meta.detailyOSM && data.origin){
    const box=ramec(data.origin,580)?.map(Number);
    if(box)data.vyrezPlotu=[...zMapy(data.origin,[box[0],box[3]]),...zMapy(data.origin,[box[2],box[1]])];
  }
  delete data.pozemky;
}
