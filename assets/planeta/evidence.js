// Úřední evidence budov: rok dokončení, účel, stavivo, počet podlaží a bytů.
// Podle nich dům dostane průčelí své doby. Bez evidence rozhoduje mapa a okolí.
// Posílá se jen zaokrouhlený výřez, adresy ani čísla budov hra nežádá.
import { nacti } from './snimky.js?v=423d6fd3';
import { metry, zMapy, uvnitr } from './prostor.js?v=423d6fd3';
import { tridaRSO, bodyDomu, shoda, pouzijRSO } from './rso.js?v=423d6fd3';
import { plocha } from './zastavba.js?v=423d6fd3';

const ctverec=([lon,lat],r)=>{
  const x=Math.round(lon*250)/250, y=Math.round(lat*250)/250, a=r/metry(lat), b=r/111320;
  return [x-a,y-b,x+a,y+b].map(v=>v.toFixed(5));
};
const dotaz=(adresa,p)=>adresa+(adresa.includes('?') ? '&' : '?')+new URLSearchParams(p);
const wfs=(adresa,vrstva,[w,s,e,n],pole,navic)=>dotaz(adresa,{service:'WFS',version:'2.0.0',request:'GetFeature',
  typeNames:vrstva,outputFormat:'application/json',srsName:'EPSG:4326',propertyName:pole,
  bbox:[s,w,n,e,'urn:ogc:def:crs:EPSG::4326'].join(','),...navic});
const cislo=v=>{ const n=Number(v); return v!=null && v!=='' && Number.isFinite(n) ? n : 0; };
const rokZ=v=>{ const n=typeof v==='number' ? v : Number(String(v ?? '').slice(0,4)); return n>=1000 && n<=2100 ? n : 0; };

// Bod uvnitř obrysu. Těžiště domu do U nebo do L může padnout na dvůr.
export function bodUvnitr(p) {
  let a=0, x=0, y=0;
  const [u,v]=p[0];
  for (let i=0,j=p.length-1;i<p.length;j=i++) {
    const s=(p[j][0]-u)*(p[i][1]-v)-(p[i][0]-u)*(p[j][1]-v);
    a+=s; x+=s*(p[i][0]+p[j][0]-2*u); y+=s*(p[i][1]+p[j][1]-2*v);
  }
  if (!a) return;
  x=u+x/(3*a); y=v+y/(3*a);
  if (uvnitr(p,x,y)) return [x,y];
  const rez=[];
  for (let i=0,j=p.length-1;i<p.length;j=i++) {
    const [b,c]=p[j], [d,e]=p[i];
    if (c>y!==e>y) rez.push(b+(y-c)*(d-b)/(e-c));
  }
  rez.sort((a,b)=>a-b);
  let nej=0, stred;
  for (let i=1;i<rez.length;i+=2) if (rez[i]-rez[i-1]>nej) { nej=rez[i]-rez[i-1]; stred=(rez[i]+rez[i-1])/2; }
  return stred==null ? undefined : [stred,y];
}
function misto(g) {
  if (g?.type==='Point') return g.coordinates;
  const p=g?.type==='Polygon' ? g.coordinates[0] : g?.type==='MultiPolygon' ?
    g.coordinates.reduce((a,b)=>b[0].length>a.length ? b[0] : a,[]) : [];
  return p.length>3 ? bodUvnitr(p) : undefined;
}
const prvky=j=>(j.features || j.results || []).map(f=>[misto(f.geometry),f.properties || f.attributes || {}]);

const zdivoCZ={1:'cihla',2:'kamen',3:'kamen',4:'panel',5:'cihla',6:'drevo',10:'zdene',11:'beton',41:'panel',42:'drevo',43:'panel',
  61:'drevo',62:'drevo',63:'drevo',64:'drevo',65:'drevo',66:'drevo'};
const ucelCZ={1:'industrial',2:'farm',3:'residential',4:'farm_auxiliary',5:'civic',6:'apartments',7:'house',8:'cabin',9:'civic',
  10:'retail',11:'hotel',12:'warehouse',13:'farm_auxiliary',14:'office',15:'civic',16:'technical',18:'garage',21:'greenhouse',28:'industrial'};
const zdivoFR={1:'kamen',2:'kamen',3:'beton',4:'cihla',5:'beton',6:'drevo'};
const ucelNL=[['woon','residential'],['kantoor','office'],['winkel','retail'],['industrie','industrial'],['onderwijs','school'],
  ['gezondheid','hospital'],['logies','hotel'],['sport','sports_centre'],['bijeenkomst','civic'],['cel','civic']];
const dobaCH={8011:1890,8012:1932,8013:1954,8014:1966,8015:1976,8016:1983,8017:1988,8018:1993,8019:1998,8020:2003,8021:2008,8022:2013,8023:2019};
const ucelNY={A:'house',B:'house',C:'apartments',D:'apartments',E:'warehouse',F:'industrial',G:'garage',H:'hotel',I:'hospital',
  J:'theatre',K:'retail',L:'industrial',N:'civic',O:'office',R:'apartments',S:'apartments',W:'school',Y:'civic'};
const bydlet=(bytu,patra)=>bytu>2 || patra>3 ? 'apartments' : bytu===1 || bytu===2 ? 'house' : 'residential';

// Každá evidence má vlastní jména polí i číselníky. Zbytek hry zná jen společný
// zápis {typ, rok, patra, bytu, zdivo, okap}, cokoli neznámého v něm chybí.
export const evidence=[
  { id:'ruian', kredit:'© ČÚZK, RÚIAN', nazev:'RÚIAN', licence:'CC BY 4.0',
    odkaz:'https://www.cuzk.gov.cz/ruian/', stat:'CZE', r:700, limit:2400000,
    adresy:([w,s,e,n])=>[dotaz('https://ags.cuzk.gov.cz/arcgis/rest/services/RUIAN/MapServer/2/query',{geometry:[w,s,e,n].join(','),
      geometryType:'esriGeometryEnvelope',inSR:'4326',outSR:'4326',geometryPrecision:'6',returnGeometry:'true',f:'json',resultRecordCount:'4000',
      outFields:'dokonceni,druhkonstrukcekod,pocetpodlazi,pocetbytu,zpusobvyuzitikod'})],
    cti:j=>(j.features || []).map(({geometry:g,attributes:a})=>[g && [g.x,g.y],{
      rok:a.dokonceni==null ? 0 : new Date(a.dokonceni).getUTCFullYear(),patra:cislo(a.pocetpodlazi),bytu:cislo(a.pocetbytu),
      zdivo:zdivoCZ[a.druhkonstrukcekod],typ:ucelCZ[a.zpusobvyuzitikod],vedlejsi:a.zpusobvyuzitikod===19}]) },
  { id:'bdtopo', kredit:'© IGN, BD TOPO', nazev:'BD TOPO', licence:'Licence Ouverte 2.0',
    odkaz:'https://geoservices.ign.fr/bdtopo', stat:'FRA', r:420, limit:4200000,
    adresy:b=>[wfs('https://data.geopf.fr/wfs/ows','BDTOPO_V3:batiment',b,'usage_1,usage_2,nombre_d_etages,nombre_de_logements,date_d_apparition,materiaux_des_murs,construction_legere,hauteur,geometrie',{count:'3000'})],
    cti:j=>prvky(j).map(([m,a])=>{
      const patra=cislo(a.nombre_d_etages), bytu=cislo(a.nombre_de_logements), u=String(a.usage_1 || '');
      return [m,{rok:rokZ(a.date_d_apparition),patra,bytu,okap:cislo(a.hauteur),zdivo:zdivoFR[String(a.materiaux_des_murs || '')[0]],
        typ:a.construction_legere || u==='Annexe' ? 'shed' : u==='Résidentiel' ? bydlet(bytu,patra) : u==='Industriel' ? 'industrial' :
          u==='Agricole' ? 'farm_auxiliary' : u==='Sportif' ? 'sports_centre' : u==='Commercial et services' ? patra>2 ? 'commercial' : 'retail' : undefined,
        obchod:a.usage_2==='Commercial et services',vedlejsi:u==='Indifférencié' && !bytu}];
    }) },
  { id:'bag', kredit:'© Kadaster, BAG', nazev:'BAG', licence:'Public Domain Mark 1.0',
    odkaz:'https://www.kadaster.nl/zakelijk/registraties/basisregistraties/bag', stat:'NLD', r:240, limit:1900000,
    adresy:b=>[wfs('https://service.pdok.nl/lv/bag/wfs/v2_0','bag:pand',b,'bouwjaar,gebruiksdoel,aantal_verblijfsobjecten',{count:'1000'})],
    cti:j=>prvky(j).map(([m,a])=>{
      const u=String(a.gebruiksdoel || ''), bytu=cislo(a.aantal_verblijfsobjecten), [klic,typ]=ucelNL.find(([k])=>u.startsWith(k) || u.includes(','+k)) || [];
      const bydleni=u.includes('woon');
      return [m,{rok:rokZ(a.bouwjaar),bytu:bydleni ? bytu : 0,typ:bydleni ? bytu>2 ? 'apartments' : 'residential' : klic && typ,
        obchod:bydleni && u.includes('winkel'),vedlejsi:!u}];
    }) },
  { id:'gwr', kredit:'© BFS, GWR', nazev:'GWR', licence:'volné užití s uvedením zdroje',
    odkaz:'https://www.housing-stat.ch/', stat:'CHE', r:250, limit:900000,
    adresy:([w,s,e,n])=>{
      const x=(+w+ +e)/2, y=(+s+ +n)/2;
      return [[w,s,x,y],[x,s,e,y],[w,y,x,n],[x,y,e,n]].map(b=>b.map(Number)).map(b=>dotaz('https://api3.geo.admin.ch/rest/services/api/MapServer/identify',{
        geometry:b.join(','),mapExtent:b.join(','),geometryType:'esriGeometryEnvelope',sr:'4326',layers:'all:ch.bfs.gebaeude_wohnungs_register',
        tolerance:'0',returnGeometry:'true',geometryFormat:'geojson',limit:'200',imageDisplay:'500,500,96',lang:'de'}));
    },
    cti:j=>prvky(j).filter(([,a])=>!a.gstat || a.gstat===1004).map(([m,a])=>[m,{rok:rokZ(a.gbauj) || dobaCH[a.gbaup] || 0,patra:cislo(a.gastw),
      bytu:cislo(a.ganzwhg),typ:tridaRSO({ksd_cz_cc:a.gklas}) || (a.gkat===1020 || a.gkat===1030 ? 'residential' : undefined)}]) },
  { id:'viden', kredit:'© Stadt Wien – data.wien.gv.at', nazev:'Gebäudeinformation', licence:'CC BY 4.0',
    odkaz:'https://www.data.gv.at/katalog/dataset/gebaudeinformation-standorte-wien', misto:[16.18,48.11,16.58,48.33], r:640, limit:1500000,
    adresy:([w,s,e,n])=>[dotaz('https://data.wien.gv.at/daten/geo',{service:'WFS',request:'GetFeature',version:'1.1.0',typeName:'ogdwien:GEBAEUDEINFOOGD',
      srsName:'EPSG:4326',outputFormat:'json',maxFeatures:'3000',propertyName:'BAUJAHR,GESCH_ANZ,L_NUTZUNG,L_BAUTYP,L_BAUJ,SHAPE',bbox:[w,s,e,n,'EPSG:4326'].join(',')})],
    cti:j=>prvky(j).map(([m,a])=>{
      const roky=(String(a.L_BAUJ || '').match(/\d{4}/g) || []).map(Number), u=String(a.L_NUTZUNG || ''), t=String(a.L_BAUTYP || '');
      const rok=rokZ(a.BAUJAHR) || (roky.length>1 ? Math.round((roky[0]+roky[1])/2) : roky[0] ? roky[0]+(/^vor/i.test(a.L_BAUJ) ? -40 : 14) : 0);
      return [m,{rok,patra:cislo(a.GESCH_ANZ),typ:u.startsWith('Wohn') ? 'apartments' : t.startsWith('5.') ? 'school' : t.startsWith('6.') ? 'office' :
        u.startsWith('öffent') ? 'civic' : undefined,palac:/Paläste|Palais/.test(t)}];
    }) },
  { id:'pluto', kredit:'NYC DCP, PLUTO', nazev:'PLUTO', licence:'NYC Open Data',
    odkaz:'https://www.nyc.gov/content/planning/pages/resources/datasets/mappluto-pluto-change', misto:[-74.27,40.49,-73.69,40.92], r:620, limit:1800000,
    adresy:([w,s,e,n])=>[dotaz('https://data.cityofnewyork.us/resource/64uk-42ks.json',{$select:'yearbuilt,bldgclass,numfloors,unitsres,latitude,longitude',$limit:'4000',
      $where:`latitude between ${s} and ${n} and longitude between ${w} and ${e}`})],
    cti:j=>j.map(a=>[[+a.longitude,+a.latitude],{rok:rokZ(a.yearbuilt),patra:Math.round(cislo(a.numfloors)),bytu:cislo(a.unitsres),
      typ:a.bldgclass==='D0' || /^R[0-9A-Z]/.test(a.bldgclass || '') && cislo(a.unitsres)<3 ? 'residential' : ucelNY[String(a.bldgclass || '')[0]],
      obchod:/^(S|K4|C7|D6|D7)/.test(a.bldgclass || ''),loft:/^L/.test(a.bldgclass || '')}]) },
  { id:'sf', kredit:'DataSF', nazev:'Assessor Property Tax Rolls', licence:'PDDL 1.0',
    odkaz:'https://data.sf.gov/d/wv5m-vpq2', misto:[-122.52,37.70,-122.35,37.84], r:380, limit:1800000,
    adresy:([w,s,e,n])=>[dotaz('https://data.sf.gov/resource/wv5m-vpq2.json',{$select:'year_property_built,number_of_stories,number_of_units,use_definition,the_geom',$limit:'4000',
      $where:`within_box(the_geom,${n},${w},${s},${e}) and closed_roll_year=2023`})],
    cti:j=>j.map(a=>{
      const u=String(a.use_definition || ''), patra=cislo(a.number_of_stories);
      return [misto(a.the_geom),{rok:rokZ(a.year_property_built),patra:patra<60 ? patra : 0,bytu:cislo(a.number_of_units),
        typ:u.startsWith('Single') ? 'house' : u.startsWith('Multi') ? 'apartments' : u.includes('Office') ? 'office' : u.includes('Hotel') ? 'hotel' :
          u.includes('Retail') ? 'retail' : u.includes('Industrial') ? 'industrial' : undefined,obchod:u.includes('Mixed')}];
    }) },
  { id:'melbourne', kredit:'City of Melbourne', nazev:'Buildings (CLUE)', licence:'CC BY 4.0',
    odkaz:'https://data.melbourne.vic.gov.au/explore/dataset/buildings-with-name-age-size-accessibility-and-bicycle-facilities/', misto:[144.89,-37.86,145.00,-37.77], r:560, limit:1500000,
    adresy:([w,s,e,n])=>[dotaz('https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/buildings-with-name-age-size-accessibility-and-bicycle-facilities/exports/json',{
      select:'construction_year,number_of_floors_above_ground,predominant_space_use,location,census_year',limit:'4000',
      where:`in_bbox(location,${s},${w},${n},${e}) and census_year=date'2023'`})],
    cti:j=>j.map(a=>{
      const u=String(a.predominant_space_use || '');
      return [a.location && [a.location.lon,a.location.lat],{rok:rokZ(a.construction_year),patra:cislo(a.number_of_floors_above_ground),
        typ:u==='Office' ? 'office' : /Apartment|Dwelling|Student/.test(u) ? 'apartments' : /House/.test(u) ? 'house' : /Hotel|Accommodation/.test(u) ? 'hotel' :
          /Retail|Restaurant|Entertainment/.test(u) ? 'retail' : /Education/.test(u) ? 'school' : /Parking/.test(u) ? 'parking' :
          /Manufactur|Storage|Wholesale|Workshop/.test(u) ? 'industrial' : undefined}];
    }) },
];

export const evidenceMista=([lon,lat],stat)=>evidence.find(z=>z.stat ? z.stat===stat :
  lon>=z.misto[0] && lat>=z.misto[1] && lon<=z.misto[2] && lat<=z.misto[3]);

// Záznam bez rozumné hodnoty vypadne po jednotlivých položkách, ne celý.
export function overZaznam(f) {
  const z={};
  if (f.rok>=1000 && f.rok<=2100) z.rok=f.rok;
  if (Number.isInteger(f.patra) && f.patra>0 && f.patra<165) z.patra=f.patra;
  if (f.bytu>0 && f.bytu<4000) z.bytu=f.bytu;
  if (f.okap>=1.8 && f.okap<400) z.okap=f.okap;
  for (const k of ['typ','zdivo','obchod','vedlejsi','palac','loft']) if (f[k]) z[k]=f[k];
  return Object.keys(z).length ? z : undefined;
}

export async function evidenceBudov(origin,signal,stat) {
  const zdroj=evidenceMista(origin,stat);
  if (!zdroj) return;
  const vysledky=await Promise.allSettled(zdroj.adresy(ctverec(origin,zdroj.r)).map(async u=>{
    const b=await nacti(u,signal,zdroj.limit,'application/');
    return { zaznamy:zdroj.cti(JSON.parse(await b.text())), bajty:b.size };
  }));
  const body=[];
  let bajty=0;
  for (const {value:v} of vysledky) if (v) {
    bajty+=v.bajty;
    for (const [m,f] of v.zaznamy) {
      if (!m || !Number.isFinite(m[0]) || !Number.isFinite(m[1])) continue;
      const [x,z]=zMapy(origin,m), zaznam=overZaznam(f);
      if (zaznam && Math.abs(x)<=1280 && Math.abs(z)<=1280) body.push({x,z,...zaznam});
    }
  }
  if (body.length) return { evidence:body, evidenceZdroj:zdroj, bajty };
}

const stredni=a=>a.length ? a.sort((x,y)=>x-y)[a.length>>1] : 0;
const primo=b=>b.mereni || b.vyskaOSM || b.zdroj==='vyska' || b.fotoVyska;
const cizi=b=>b.rodic && b.rodic!==b.id && b.rodic!=='omt/'+b.id;

// Na jednom obrysu bývá víc záznamů (vchody, byty, čísla popisná). Rok bereme
// prostřední, u účelu a staviva jen jasnou většinu, jinak údaj vynecháme.
export function pouzijEvidenci({buildings,meta},{evidence:body,evidenceZdroj:zdroj}) {
  if (!body?.length) return;
  const n={domy:0,roky:0,patra:0}, udaje=new Map();
  for (const [b,z] of bodyDomu(buildings,body)) {
    const patra=shoda(z,p=>p.patra), typ=shoda(z,p=>p.typ), m2=plocha(b.p);
    const puvodni={rso:b.rso,rsoPatra:b.rsoPatra}, okap=stredni(z.map(p=>p.okap).filter(Boolean));
    const rok=stredni(z.map(p=>p.rok).filter(Boolean));
    if (rok) { b.rok=rok; delete b.rokZMapy; }
    b.zdivo=shoda(z,p=>p.zdivo);
    b.bytu=z.reduce((s,p)=>s+(p.bytu || 0),0) || undefined;
    for (const k of ['palac','loft']) if (z.some(p=>p[k])) b[k]=true;
    if (z.some(p=>p.obchod)) b.sObchodem=true;
    // Drobná stavba bez bytu a bez účelu je kůlna, garáž nebo přístavek.
    const pristavek=!typ && z.every(p=>p.vedlejsi) && m2<70 && !(patra>1) && !(okap>4.6);
    pouzijRSO(b,{typ:pristavek ? 'shed' : typ,rozsah:patra ? [patra,patra] : undefined},primo(b) || b.dmp ? b.h : okap*1.18);
    if (patra && b.levels===patra) { b.evidencePatra=true; delete b.rozsahPater; n.patra++; }
    b.rso=puvodni.rso;
    b.rsoPatra=puvodni.rsoPatra && !b.evidencePatra;
    // Výška okapu je přesnější než součin podlaží, výšku změřenou ale nemění.
    if (okap && !primo(b) && !b.dmp && !b.openBuildings) { b.okap=okap; b.h=0; }
    else if (b.evidencePatra && !primo(b) && !b.dmp && !b.openBuildings) b.h=0;
    b.evidence=true;
    n.domy++;
    if (b.rok) n.roky++;
    udaje.set(b.id,b);
  }
  // Věž, vikýř nebo křídlo zakreslené zvlášť patří ke stejnému domu.
  for (const b of buildings) if (cizi(b) && !b.rok) {
    const cely=udaje.get(b.rodic);
    if (cely) for (const k of ['rok','zdivo','palac','loft']) if (cely[k]) b[k]=cely[k];
  }
  if (n.domy && meta) meta.evidence={zdroj:zdroj.id,...n};
}
