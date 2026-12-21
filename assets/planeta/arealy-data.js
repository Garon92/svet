// Stejný původ dat jako u ulic. OMT obsahuje jen část účelů a obrysů.
// Detaily jsou nepovinné. Na síti zůstává jediný zaokrouhlený výřez
// pro každý zdroj a na zařízení si nenecháváme adresy ani jména.
import { VectorTile, PbfReader, classifyRings, clipPolygon, clipPolyline } from '../vendor/vektor/vektor.js';
import { metry, meze, vBudove, zMapy } from './prostor.js?v=52053080';
import { plocha } from './zastavba.js?v=52053080';
import { regionOSM, servery } from './osm-budovy.js?v=52053080';
import { najdi } from './oblasti.js?v=52053080';
import { nacti } from './snimky.js?v=52053080';
import { zarizeni, pripojMista } from './mista-data.js?v=52053080';
import { podrobnostCesty, priradVozovky } from './ulice-data.js?v=52053080';
import { omezVybaveni } from './ulice.js?v=52053080';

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

// Menší obdélník okolo přistání pro skutečná oplocení a průchody.
// Jedna žádost, nejvýš 1 800 prvků a žádné opakování při výpadku.
export function urlOkraje(bod) {
  const box=ramec(bod,580);
  if(!box) return;
  const [x,y,a,b]=box;
  const q='[out:json][timeout:4][bbox:'+ [y,x,b,a].join(',')+'];'+
    '(way[barrier~"^(fence|hedge|wall|railing|city_wall|retaining_wall)$"];way[amenity=parking];way["disused:amenity"=parking];'+
    'way[man_made=quay];way[mooring];way[highway][sidewalk];way[footway=sidewalk];'+
    'node[barrier];node[entrance];node[mooring];);out geom qt 1080;'+
    '(nwr[attraction~"^(big_wheel|ferris_wheel|carousel|merry_go_round|drop_tower)$"];nw[man_made=lighthouse];'+
    'node[railway=subway_entrance];nw[amenity~"^(fuel|marketplace)$"];nw[shop=kiosk];way[tunnel=building_passage];);out geom qt 100;'+
    '(nw[playground];nw[amenity~"^(waste_disposal|recycling)$"];'+
    'nw[leisure=outdoor_seating];way[landuse=flowerbed];node[outdoor_seating=yes];);out geom qt 165;'+
    '(way[highway][width];way[highway][lanes];way[highway][lit=no];way["parking:both"];way["parking:right"];way["parking:left"];'+
    'way["sidewalk:left"];way["sidewalk:right"];way["sidewalk:both:surface"];'+
    ');out geom qt 245;node[highway=street_lamp];out qt 165;node[amenity=waste_basket];out qt 45;';
  return 'https://overpass.openstreetmap.fr/api/interpreter?data='+encodeURIComponent(q);
}

export function okrajeOSM(o,j) {
  const seznam=[];
  if(!Array.isArray(j?.elements) || j.elements.length>1800 || j.remark) return seznam;
  const prevod=a=>zMapy(o,[a.lon,a.lat]);
  const zpracovano=new Set();
  for(const e of j.elements) {
    const t=e.tags;
    if(t?.tunnel==='building_passage' && ['footway','pedestrian','path','service'].includes(t.highway) &&
      !['private','no'].includes(t.access) && t.foot!=='no' && (!t.indoor || t.indoor==='no') && e.geometry?.length>1 && e.geometry.length<=24){
      const p=e.geometry.map(prevod);
      if(p.every(bodOkoli))seznam.push({typ:'pruchod',p,druh:t.highway,w:+t.width>=.9 && +t.width<=6?+t.width:t.highway==='service'?3.2:2});
    }
    if(!t || (t.indoor && t.indoor!=='no') || (t.tunnel && t.tunnel!=='no') || t.location==='underground') continue;
    if(e.id!=null){
      const k=e.type+e.id;
      if(zpracovano.has(k))continue;
      zpracovano.add(k);
    }
    const detail=zarizeni(t);
    if(e.type==='node') {
      const [x,z]=prevod(e);
      if(!poloha(x,z,site)) continue;
      if(t.entrance && !['no','emergency','exit'].includes(t.entrance)) seznam.push({typ:'vchod',x,z,druh:kod(t.entrance)});
      if(t.barrier && /gate|lift|entrance|stile|cycle_barrier|block|bollard/.test(t.barrier))
        seznam.push({typ:'branka',x,z,druh:kod(t.barrier),sirka:+t.width});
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
    if(detail){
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
      for(const q of clipPolyline(p,site)) if(q.length>1)
        seznam.push({typ:'plot',p:q,druh:kod(t.barrier)||'quay',material:kod(t.fence_type)||kod(t['fence:type'])||
          kod(t.fence_material)||kod(t.material)||kod(t['barrier:material']),podmurovka:kod(t['fence:base'])||kod(t.wall),h:+t.height});
    }
  }
  return seznam;
}

// Dlaždice Shortbread rozlišuje parkoviště jako plochu. Použijeme jen
// nejbližší výřez úrovně 14. Tvar z podrobného výřezu dostane přednost.
export function dlazdiceStani([x,y]) {
  const n=16384, r=Math.PI/180, u=n*(x+180)/360;
  const i=Math.floor(u),j=Math.floor(n*(1-Math.asinh(Math.tan(y*r))/Math.PI)/2);
  if(i<0||j<0||i>=n||j>=n) return;
  const sirka=360*metry(y)/n;
  const sour=(a,b)=>[(i+a-u)*sirka,111320*(y-Math.atan(Math.sinh(Math.PI*(1-2*(b+j)/n)))/r)];
  return {url:'https://tiles.versatiles.org/tiles/osm-vector/14/'+i+'/'+j,sour};
}
export function staniVT(buf,sour) {
  const layers=new VectorTile(new PbfReader(new Uint8Array(buf))).layers;
  const v=layers.sites;
  const seznam=[];
  if(v && v.length<=30000){
    const bod=a=>sour(a.x/v.extent,a.y/v.extent);
    for(let i=0;i<v.length && seznam.length<650;i++){
      const f=v.feature(i);
      if(f.type!==3 || f.properties.kind!=='parking') continue;
      for(const poly of classifyRings(f.loadGeometry())){
        const b=obrys('parking',poly.map(p=>clipPolygon(p.map(bod),site)),{vt:true});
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
      if(poloha(x,z,site))seznam.push(detail?{...detail,x,z}:{typ:'obchod',x,z,druh:t.shop});
    }
  }
  const linie=layers.streets;
  for(let i=0;i<linie?.length && i<30000 && seznam.length<9500;i++){
    const f=linie.feature(i);
    if(f.type!==2)continue;
    const cesta=podrobnostCesty(f.properties);
    if(!cesta)continue;
    const bod=a=>sour(a.x/linie.extent,a.y/linie.extent);
    for(const q of f.loadGeometry()) if(q.length<480)
      for(const p of clipPolyline(q.map(bod),site)) if(p.length>1)seznam.push({...cesta,p,vt:true});
  }
  return seznam;
}

export async function podrobneArealy(bod,atlas,okraje=true) {
  const c=new AbortController(),cas=setTimeout(()=>c.abort(),3050);
  const metriky={};
  async function dotaz(url,limit,typ,klic,cti){
    if(!url) return [];
    const blob=await nacti(url,c.signal,limit,typ,klic!=='sportEsri'?'origin':'no-referrer');
    const pole=await cti(blob);
    metriky[klic]=pole.length;
    return pole;
  }
  try {
    const d=dlazdiceStani(bod);
    const vysledky=await Promise.allSettled([
      dotaz(okraje && urlOkraje(bod),1120000,'application/json','detailyOSM',async b=>okrajeOSM(bod,JSON.parse(await b.text()))),
      (async()=>dotaz(urlSport(bod,najdi((await atlas)?.staty,bod)),650000,'application/json','sportEsri',
        async b=>sportEsri(bod,JSON.parse(await b.text()))))(),
      d && dotaz(d.url,1250000,'application/vnd.mapbox-vector-tile','versatiles',async b=>staniVT(await b.arrayBuffer(),d.sour))
    ]);
    return {pole:vysledky.flatMap(v=>v.value||[]),metriky};
  } catch { return; }
  finally {clearTimeout(cas); c.abort();}
}

export function pripojArealy(data,navic) {
  const pozemky=data.pozemky||[], presne=navic?.pole||[];
  const sportovni=presne.filter(a=>a.esri);
  const park=presne.filter(a=>a.osm);
  const mista=[],vozovky=[];
  const pristavy=[],ploty=[],branky=[],vstupy=[],haly=[],hriste=[],hranicePozemku=[],chodniky=[];
  for(const b of [...presne,...pozemky]){
    const {typ,p}=b;
    if(typ==='vchod') vstupy.push({x:b.x,z:b.z,typ:b.druh});
    else if(typ==='misto') mista.push(b);
    else if(typ==='pruchod'){
      const {p,w,druh}=b;
      (data.tunely??=[]).push({p,w,primo:true,trida:druh==='service'?'service':'path',podtrida:druh});
    }
    else if(typ==='vozovka') vozovky.push(b);
    else if(typ==='obchod') (data.provozovny??=[]).push({x:b.x,z:b.z,typ:b.druh});
    else if(typ==='branka') branky.push(b);
    else if(typ==='plot') ploty.push(b);
    else if(typ==='strana'||typ==='chodnik') chodniky.push(b);
    else if(typ==='parking') {
      if(b.vt && !park.some(a=>vBudove(a,...stred(b)) || vBudove(b,...stred(a)))) park.push(b);
    } else if(['kotviste','molo','trajekt','pristav','marina','linka'].includes(typ)) pristavy.push({typ,p,diry:b.diry,plocha:!!b.plocha});
    else if(hranice.has(typ)) hranicePozemku.push(b);
    else if(sport.has(typ)){
      const [x,z]=stred(b);
      if(!b.esri && sportovni.some(a=>a.typ===typ && x>=a.x0-2 && x<=a.x1+2 && z>=a.z0-2 && z<=a.z1+2)) continue;
      if(typ==='stadium' && b.diry.length) hriste.push(b);
      else if(b.uvnitr || typ==='sports_hall') haly.push({x,z,typ});
      else hriste.push(b);
    }
  }
  const blizko=b=>Math.hypot(...stred(b));
  const serad=a=>a.sort((u,v)=>blizko(u)-blizko(v));
  Object.assign(data,{pristavy:pristavy.slice(0,600),vstupy,haly,chodniky,branky,ploty,
    parkoviste:serad(park.filter(p=>!p.zavreno)).slice(0,430),hriste:serad(hriste).slice(0,340),hranicePozemku:serad(hranicePozemku).slice(0,320)});
  priradVozovky(data,vozovky);
  pripojMista(data,mista);
  omezVybaveni(data.vybaveni);
  Object.assign(data.meta,navic?.metriky);
  delete data.pozemky;
}
