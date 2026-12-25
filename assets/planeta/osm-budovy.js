// Veřejné OpenStreetMap Buildings, Esri, ODbL 1.0.
// Používáme jen typ a stavební atributy, bez adres, názvů a ID osob.
// https://www.esri.com/arcgis-blog/products/arcgis-living-atlas/mapping/live-openstreetmap-data-in-arcgis
import { PbfReader } from '../vendor/vektor/vektor.js';
import { metry, meze, vBudove } from './prostor.js?v=bfd31c0c';
import { nacti } from './snimky.js?v=bfd31c0c';
import { atributyBudovy, plocha } from './zastavba.js?v=bfd31c0c';

const amerika='services6.arcgis.com/Do88DoK2xjTUCXd1';
const evropa='services-eu1.arcgis.com/zci5bUiJ8olAal7N';
const asie='services-ap1.arcgis.com/iA7fZQOnjY9D67Zx';
export const servery={NA:amerika,CA:amerika,SA:amerika,EU:evropa,AF:evropa,AS:asie,AU:asie};
const zaklad='building,building_levels,height,building_material,building_colour,roof_shape,building_min_level,amenity,start_date';
const navic=',man_made,historic,min_height,roof_colour,roof_height,roof_direction,roof_orientation,roof_levels';
// Většina domů v mapě nemá kromě obrysu žádný údaj. Bez nich se do odpovědi vejde celý výřez.
const znamo="building NOT IN ('yes','building')"+['building_levels','height','building_material','building_colour','roof_shape','start_date']
  .map(k=>` OR ${k} IS NOT NULL`).join('');
const posvatne=new Set(['church','mosque','chapel','shrine','cathedral','temple','synagogue','religious']);
const ucel=new Set(['university','college','kindergarten','library','hospital','school','theatre','cinema','townhall']);
const uzitecne=znamo+` OR amenity IN (${['place_of_worship',...ucel].map(k=>`'${k}'`).join(',')})`;
const uzitecneNavic=" OR roof_colour IS NOT NULL OR roof_levels IS NOT NULL OR man_made='tower' OR historic IN ('monument','castle')";

// Volíme jen jeden server. Atlas zpřesní hranice zejména v Karibiku
// a kolem Středozemního moře. Regionální výřezy se místy překrývají.
export function regionOSM([lon,lat],stat) {
  if (lat< -60 || lat>84) return;
  if (stat?.kont==='afrika') return 'AF';
  if (stat?.kont==='oceanie') return 'AU';
  if (stat?.kont==='jizni_amerika') return 'SA';
  if (stat?.kont==='severni_amerika') {
    return lat>28.6 || lon< -95 || ['USA','CAN','MEX'].includes(stat.id) ? 'NA' : 'CA';
  }
  if (stat?.kont==='evropa' && lon>=-30 && lon<46.34 && lat>=29.9) return 'EU';
  if (stat?.kont==='asie') return lon<32.6 ? 'EU' : 'AS';
  if (lon< -30 && lon>=-170) {
    if (lat>=25 || lat>=14 && lon< -92) return 'NA';
    if (lat>12 || lat>7 && lon< -77) return 'CA';
    return 'SA';
  }
  if (lon< -170 || lon>130 && lat<=0 || lon>111 && lat< -10) return 'AU';
  if (lon> -27 && lon<=42 && (lat>40.9 || lon<32.6 && (lat>37.5 || lat>35.9 && (lon< -1 || lon>13)))) return 'EU';
  if (lon<=52 && lat<38 && (lon<32.6 || lat<23 || lon<37 && lat<30)) return 'AF';
  return 'AS';
}

// Devět čtverců o straně 1024 m kolem zaokrouhleného místa přistání pokryje celý výřez.
// O tolik jsou od sebe i sousední světy, takže další z nich najde většinu odpovědí v mezipaměti.
const STRANA=1024;
export function ctverceOSM(puvod,[a,b]=[0,0]) {
  const [x,y]=puvod.map(v=>Math.round(v*250)/250), dx=STRANA/metry(puvod[1]), dy=STRANA/111320, seznam=[];
  for (const [i,j] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]) {
    let w=x+(a+i-.5)*dx;
    w-=360*Math.round((w+dx/2)/360);
    const n=y-(b+j-.5)*dy;
    if (w>=-180 && w+dx<=180 && n<90 && n-dy>-90) seznam.push([w,n-dy,w+dx,n]);
  }
  return seznam;
}

export function dotazOSM(ctverec,oblast) {
  const bohaty=['EU','NA'].includes(oblast), vrstva=oblast==='EU' ? 'OpenStreetMap_Buildings_for_Europe' : 'OSM_'+oblast+'_Buildings';
  const q=new URLSearchParams({geometry:ctverec.map(v=>v.toFixed(5)).join(','),geometryType:'esriGeometryEnvelope',inSR:'4326',outSR:'4326',
    where:uzitecne+(bohaty ? uzitecneNavic : ''),outFields:zaklad+(bohaty ? navic : ''),
    geometryPrecision:'6',returnGeometry:'true',resultType:'tile',f:'pbf'});
  return 'https://'+servery[oblast]+'/arcgis/rest/services/'+vrstva+'/FeatureServer/0/query?'+q;
}

// Úzká čtečka dvourozměrných polygonů FeatureCollectionPBuffer.
// https://github.com/Esri/arcgis-pbf/blob/main/proto/FeatureCollection/FeatureCollection.proto
function slozky(k,d,p) {
  if(k===1 || k===2) d[k]=p.readDouble();
}
function prevod(k,d,p) {
  if(k===1) d.zdola=p.readVarint()===1;
  else if(k===2) d.krok=p.readMessage(slozky,{});
  else if(k===3) d.posun=p.readMessage(slozky,{});
}
function hodnota(k,d,p) {
  if(k===1) d.v=p.readString();
  else if(k===2) d.v=p.readFloat();
  else if(k===3) d.v=p.readDouble();
  else if(k===4 || k===8) d.v=p.readSVarint();
  else if(k>=5 && k<=7) d.v=p.readVarint();
  else if(k===11) d.index=p.readVarint();
}
function geometrie(k,d,p) {
  if(k===2) d.delky=p.readPackedVarint();
  if(k===3) d.body=p.readPackedSVarint();
}
function prvek(k,d,p) {
  if(k===1) {
    const a=p.readMessage(hodnota,{});
    const nazev=d.pole[a.index ?? d.i++];
    if (nazev && a.v!=null) d.t[nazev]=a.v;
  } else if(k===2) d.g=p.readMessage(geometrie,{});
}
function jmeno(k,d,p) {
  if(k===1) d.n=p.readString();
}
function vysledek(k,d,p) {
  if(k===7) d.typ=p.readVarint();
  else if(k===8) d.sr=p.readMessage((k,d,p)=>{if(k===1) d.kod=p.readVarint();},{}).kod;
  else if(k===9) d.dalsi=p.readBoolean();
  else if(k===10 || k===11) { if(p.readBoolean()) d.jineRozmery=true; }
  else if(k===12) d.xy=p.readMessage(prevod,{});
  else if(k===13) d.pole.push(p.readMessage(jmeno,{}).n);
  else if(k===15) {
    if (d.prvky.length>=5000) throw new Error('Velký počet staveb');
    d.prvky.push(p.readMessage(prvek,{i:0,pole:d.pole,t:Object.create(null)}));
  }
}

function prevedAtributy(t) {
  const b=atributyBudovy({building:t.building,'building:levels':t.building_levels,
    height:t.height,min_height:t.min_height,'building:colour':t.building_colour,
    'building:material':t.building_material,'roof:shape':t.roof_shape,'roof:height':t.roof_height,
    'roof:colour':t.roof_colour,'roof:direction':t.roof_direction,'roof:orientation':t.roof_orientation,
    'roof:levels':t.roof_levels,start_date:t.start_date});
  const od=Number(t.building_min_level);
  if (!b.spodek && Number.isInteger(od) && od>0 && od<Math.min(300,b.levels || 300)) b.spodek=od*3;
  if (!b.typ || b.typ==='building') {
    if (t.amenity==='place_of_worship') b.typ='religious';
    else if (ucel.has(t.amenity)) b.typ=t.amenity;
    else if (t.man_made==='tower') b.typ='tower';
    else if (t.historic==='monument' || t.historic==='castle') b.typ=t.historic;
  }
  return b;
}

export function ctiOSM(buffer,[lon,lat]) {
  const r=new PbfReader(new Uint8Array(buffer));
  const d=r.readFields((k,d,p)=>{
    if (k===1) d.verze=p.readString();
    else if(k===2) p.readMessage((k,d,p)=>{ if(k===1) p.readMessage(vysledek,d); },d);
  },{pole:[],prvky:[]});
  if (d.verze || d.typ!==3 || d.sr!==4326 || d.jineRozmery || !d.xy || !d.pole.includes('building')) return [];
  const {krok,posun,zdola}=d.xy;
  const m=metry(lat), vystup=[];
  for(const {g,t} of d.prvky) {
    if (!g?.delky?.length || !g.body || g.delky[0]<4 || g.delky[0]>1000 || g.delky[0]*2>g.body.length) continue;
    const udaje=prevedAtributy(t);
    if (!udaje.typ && !udaje.h && !udaje.levels && !udaje.tvar && !udaje.material && !udaje.rok && !udaje.podkrovi &&
      udaje.omitka==null && udaje.barvaStrechy==null) continue;
    // Pro hledání shodného půdorysu stačí vnější prstenec. Do hry se
    // nekopíruje, zachováme přesné dvory a části z vektorové mapy.
    const p=[];
    let u=0,v=0;
    // Přes 180. poledník má soused souřadnice o celou otočku jinde.
    const od=posun[1]-lon, otocka=360*Math.round((od+g.body[0]*krok[1])/360);
    for (let i=0;i<g.delky[0]*2;i+=2) {
      u+=g.body[i]; v+=g.body[i+1];
      p.push([(od-otocka+u*krok[1])*m,(lat-posun[2]+(zdola ? -1 : 1)*v*krok[2])*111320]);
    }
    const box=meze(p), m2=plocha(p);
    if (m2>4 && m2<160000 && box.x0> -1750 && box.x1<1750 && box.z0> -1750 && box.z1<1750)
      vystup.push({p,udaje,...box,m2});
  }
  return Object.assign(vystup,{dalsi:!!d.dalsi});
}

export async function budovyOSM(origin,signal,oblast,puvod=origin,mrizka) {
  async function stahni(ctverec,znovu) {
    const blob=await nacti(dotazOSM(ctverec,oblast),signal,1400000,'application/x-protobuf');
    const prvky=ctiOSM(await blob.arrayBuffer(),origin);
    if (!prvky.dalsi || znovu) return prvky;
    // Do jedné odpovědi se vejdou čtyři tisíce domů. Hustší čtverec se rozdělí na čtvrtiny.
    const [w,s,e,n]=ctverec, x=(w+e)/2, y=(s+n)/2;
    const casti=await Promise.allSettled([[w,s,x,y],[x,s,e,y],[w,y,x,n],[x,y,e,n]].map(c=>stahni(c,true)));
    return casti.every(c=>c.value) ? casti.flatMap(c=>c.value) : prvky.concat(casti.flatMap(c=>c.value || []));
  }
  const casti=await Promise.allSettled(ctverceOSM(puvod,mrizka).map(c=>stahni(c)));
  return casti.flatMap(c=>c.value || []);
}

const bunka=n=>Math.floor(n/40), klic=(x,z)=>x+z*256;
function shoda(p,b,a) {
  const dx=Math.min(p.x1,b.x1)-Math.max(p.x0,b.x0);
  const dz=Math.min(p.z1,b.z1)-Math.max(p.z0,b.z0);
  if(dx<1 || dz<1) return 0;
  const prunik=dx*dz, vel=(p.x1-p.x0)*(p.z1-p.z0), druha=(b.x1-b.x0)*(b.z1-b.z0);
  const pomer=Math.min(a/p.m2,p.m2/a);
  if(prunik<.55*Math.max(vel,druha) || pomer<.58) return 0;
  let uvnitr=0, oba=0;
  for(let i=0;i<4;i++) for(let j=0;j<4;j++) {
    const x=b.x0+(b.x1-b.x0)*(i+.5)/4, z=b.z0+(b.z1-b.z0)*(j+.5)/4;
    if(vBudove(b,x,z)) {
      uvnitr++;
      if (vBudove(p,x,z)) oba++;
    }
  }
  return uvnitr>=2 && oba>=.75*uvnitr ? pomer*prunik/Math.max(vel,druha) : 0;
}

export function doplnOSM(domy,prvky) {
  const mapa=new Map();
  for(const p of prvky) {
    for(let i=bunka(p.x0);i<=bunka(p.x1);i++) for(let j=bunka(p.z0);j<=bunka(p.z1);j++) {
      const k=klic(i,j);
      if(!mapa.has(k)) mapa.set(k,[]);
      mapa.get(k).push(p);
    }
  }
  let pocet=0;
  for(const b of domy) {
    if (b.spodek || b.min_height || b.kamen || b.overture || b.rodic || b.rodicTyp) continue;
    const box=meze(b.p);
    const kandidati=mapa.get(klic(bunka((box.x0+box.x1)/2),bunka((box.z0+box.z1)/2)));
    if (!kandidati) continue;
    const a=plocha(b.p);
    let nalez, nej=b.vida ? .72 : .48;
    for (const p of kandidati) {
      const s=shoda(p,{...box,p:b.p,diry:b.diry},a);
      if(s>nej) { nej=s; nalez=p.udaje; }
    }
    if (!nalez) continue;
    let pouzito=false;
    for (const k of ['typ','tvar','vyskaStrechy','smerStrechy','orientaceStrechy','material','omitka','barvaStrechy','podkrovi','sObchodem']) {
      if (nalez[k]!=null && (b[k]==null || k==='typ' && b[k]==='building' || k==='material' && b.kodStaviva!=null)) { b[k]=nalez[k]; pouzito=true; }
    }
    if (nalez.rok && !b.rok) { b.rok=nalez.rok; b.rokZMapy=pouzito=true; }
    if (posvatne.has(b.typ)) b.subtype='religious';
    if (b.typ==='greenhouse') b.greenhouse=true;
    if (nalez.mereni && !b.mereni && !b.vyskaOSM && b.zdroj!=='vyska' && nej>.60) {
      b.mereni=true; b.h=nalez.h; pouzito=true;
    }
    if (nalez.spodek && nalez.spodek<b.h-.2 && nej>.78) {
      b.spodek=nalez.spodek;
      pouzito=true;
    }
    if (nalez.levels && !b.levels && !posvatne.has(b.typ) &&
        (!b.h || b.h===5 || b.h/nalez.levels>=2.2 && b.h/nalez.levels<7)) {
      b.levels=nalez.levels;
      if (!b.mereni && Math.abs(b.h-3*b.levels)<.1) b.h=0;
      pouzito=true;
    }
    if (pouzito) { b.osmBudova=true; pocet++; }
  }
  return pocet;
}
