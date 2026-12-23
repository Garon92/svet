// Registr sčítacích obvodů a budov, © ČSÚ, CC BY 4.0. Hra využívá
// odvozenou třídu stavby a počet nadzemních podlaží podle SLDB.
// Nežádá adresy, identifikátory, údaje o obyvatelích ani počty bytů.
import { nacti, ramec } from './snimky.js?v=b41c4def';
import { meze, vBudove, zMapy } from './prostor.js?v=b41c4def';
import { plocha } from './zastavba.js?v=b41c4def';

const SLUZBA='https://geodata.csu.gov.cz/server/rest/services/Hosted/Open_data_RSO/FeatureServer/3/query';
const LIMIT=9000;
const obchodni=new Set(['retail','commercial','office','hotel','shop']);
const verejne=new Set(['civic','school','college','university','library','hospital','museum','theatre','cinema']);
const vynechat=new Set(['garage','garages','shed','roof','barn','stable','tower','chimney',
  'greenhouse','hut','carport','bridge','church','chapel','temple','synagogue','mosque','cathedral',
  'shrine','religious','castle','monument','memorial','attraction','silo','tank','lighthouse']);

// Číselník ČSÚ 3047. Šestka znamená 6 až 8, nikoli přesně šest.
// Skupiny "13 a více" a "5 a více" omezíme jen pro výpočet v modelu.
export function rozmeziRSO(kod) {
  const k=Number(kod);
  if (Number.isInteger(k) && k>=1 && k<=5) return [k,k];
  if (k===6) return [6,8];
  if (k===7) return [9,12];
  if (k===8) return [13,60];
  if (k===51) return [1,2];
  if (k===52) return [3,4];
  if (k===53) return [5,60];
}

// Klasifikace stavebních děl CZ-CC, doplněná způsobem využití stavby.
// Z obecného kódu pro dvě bytové jednotky neusuzujeme na bytový blok.
export function tridaRSO({ksd_cz_cc:cc,zpvybu}) {
  const c=String(cc || '').trim(), k=c.slice(0,4);
  if (c.length===6 && (c.endsWith('91') || c.endsWith('79'))) return; // plot, podzemní stavba
  if (c==='111022' || c==='112122' || c==='121212') return 'cabin';
  if (k.startsWith('111') || k==='1121') return 'house';
  if (k==='1122') return 'apartments';
  if (c==='113012') return 'dormitory';
  if (c==='121112') return 'retail';
  if (k==='1211' || k==='1212') return 'hotel';
  if (k==='1220') return 'office';
  if (k==='1230') return 'retail';
  if (c==='124111') return 'train_station';
  if (c==='124115') return 'lighthouse';
  if (k==='1242') return 'garage';
  if (k==='1251') return 'industrial';
  if (c==='125222' || c==='127122') return 'silo';
  if (c==='125232') return 'tank';
  if (k==='1252') return 'warehouse';
  if (c==='126111') return 'theatre';
  if (c==='126121') return 'cinema';
  if (k==='1261' || k==='1262') return 'civic';
  if (k==='1263') return 'school';
  if (k==='1264') return 'hospital';
  if (c==='126521') return 'stadium';
  if (k==='1265') return 'sports_centre';
  if (c==='127113') return 'greenhouse';
  if (k==='1271') return 'farm_auxiliary';
  if (c==='127211') return 'religious';
  if (c==='127311') return 'castle';
  return ({1:'industrial',3:'residential',5:'civic',6:'apartments',7:'house',8:'cabin',
    10:'retail',11:'hotel',12:'industrial',13:'farm_auxiliary',14:'office',15:'civic',18:'garage',
    21:'greenhouse'})[Number(zpvybu)];
}

export async function ceskeBudovy(origin,signal) {
  const ram=ramec(origin.map(v=>Math.round(v*250)/250));
  if (!ram) return;
  const [s,w,n,e]=ram.snimek.split(',');
  const q = new URLSearchParams({geometry:[w,s,e,n].join(','),geometryType:'esriGeometryEnvelope',
    inSR:'4326',outSR:'4326',outFields:'jppodla,zpvybu,ksd_cz_cc,kvalita',geometryPrecision:'6',
    returnGeometry:'true',f:'json',resultType:'standard',resultRecordCount:String(LIMIT)});
  const b=await nacti(SLUZBA+'?'+q,signal,1170000,'application/json');
  const j=JSON.parse(await b.text());
  if (j.geometryType!=='esriGeometryPoint' || j.spatialReference?.wkid!==4326 ||
      !Array.isArray(j.features) || j.features.length>LIMIT) return;
  const rso=[];
  for (const f of j.features) {
    const a=f.attributes, g=f.geometry;
    if (![1,2,5].includes(a?.kvalita) || !Number.isFinite(g?.x) || !Number.isFinite(g?.y)) continue;
    const [x,z]=zMapy(origin,[g.x,g.y]);
    if (Math.abs(x)>1280 || Math.abs(z)>1280) continue;
    const rozsah=rozmeziRSO(a.jppodla), typ=tridaRSO(a);
    if (rozsah || typ) rso.push({x,z,rozsah,typ});
  }
  if (rso.length) return {rso,bajty:b.size};
}

const bunka=n=>Math.floor(n/32);
const index=(x,z)=>x+z*256;

// U vchodů se mohou čísla lišit. Ponecháme jen společný výsledek nebo
// jasnou většinu. Jeden bod nikdy nesmí určit výšky dvou různých objektů.
export function shoda(polozky,hodnota) {
  if (polozky.length===1) return hodnota(polozky[0]);
  const vysledky=new Map();
  let celkem=0;
  for (const p of polozky) {
    const v=hodnota(p);
    if (!v) continue;
    celkem++;
    const k=String(v);
    vysledky.set(k,{v,pocet:(vysledky.get(k)?.pocet || 0)+1});
  }
  for(const {v,pocet} of vysledky.values()) if (pocet>=.66*celkem) return v;
}

// Všechny body, které leží na obrysu domu. Slouží i dalším evidencím.
export function bodyDomu(domy,body) {
  const mrizka=new Map(), prirazeni=new Map();
  for (const p of body) {
    const i=index(bunka(p.x),bunka(p.z));
    if (!mrizka.has(i)) mrizka.set(i,[]);
    mrizka.get(i).push(p);
  }
  for (const b of domy) {
    if (b.spodek || b.min_height || b.kamen || b.greenhouse || vynechat.has(b.typ) ||
        vynechat.has(b.rodicTyp) || b.rodicSubtype==='religious' || b.subtype==='religious' ||
        (b.rodic || b.rodicTyp) && b.h && b.h!==5) continue;
    const m2=plocha(b.p);
    if (m2<(b.rodic ? 55 : 24)) continue;
    const {x0,x1,z0,z1}=meze(b.p);
    for(let i=bunka(x0);i<=bunka(x1);i++) for(let j=bunka(z0);j<=bunka(z1);j++) {
      const pobliz=mrizka.get(index(i,j));
      if (!pobliz) continue;
      for(const p of pobliz) {
        if(p.x<x0 || p.x>x1 || p.z<z0 || p.z>z1 || !vBudove(b,p.x,p.z)) continue;
        const predesly=prirazeni.get(p);
        if (!predesly || predesly.m2<m2) prirazeni.set(p,{b,m2});
      }
    }
  }
  const skupiny=new Map();
  for (const [p,{b}] of prirazeni) {
    if (!skupiny.has(b)) skupiny.set(b,[]);
    skupiny.get(b).push(p);
  }
  return skupiny;
}

export function priradRSO(domy,body) {
  const vysledek=new Map();
  for(const [b,zaznamy] of bodyDomu(domy,body)) vysledek.set(b,{
    typ:shoda(zaznamy,p=>p.typ), rozsah:shoda(zaznamy,p=>p.rozsah),
  });
  return vysledek;
}

// JPPODLA vychází ze sčítání a může být starší než zakreslený půdorys.
// Porovnáme s výškou nad zemí. Přímou výšku v metrech nikdy neměníme.
// U OSM se do počtu pater typicky nezahrnuje obytné podkroví, u SLDB ano.
export function pouzijRSO(b,zaznam,vyska) {
  const {typ,rozsah}=zaznam;
  if (typ && (!b.typ || b.typ==='yes' || b.typ==='building' ||
       b.typ==='residential' && ['house','apartments'].includes(typ) ||
       b.typ==='commercial' && obchodni.has(typ))) {
    b.typ=typ;
    if (typ==='greenhouse') b.greenhouse=true;
    b.rso=true;
  }
  if (!rozsah || vynechat.has(b.typ)) return;
  const [od,doPater]=rozsah;
  const puvod=b.levels;
  if (puvod>=od && puvod<=doPater) return;
  // Sály a školy mají vyšší stropy. V historickém centru se navíc
  // nad posledním patrem skrývá i několik metrů vysoký krov.
  const sal=verejne.has(b.typ);
  const strop=n=>n*(sal ? 6 : 5)+(b.tvar==='flat' ? 1.8 : n===1 ? 5.2 : 6.5);
  const vejdeSe=n=>vyska>=2.3*n-.3 && vyska<=strop(n);
  if (vyska && (vyska<od*2.3-.3 || vyska>strop(doPater))) return;
  // U domů s více původními patry měníme při rozporu jen nevěrohodné
  // údaje nebo počty zřetelně podhodnocené proti oběma českým zdrojům.
  if (puvod>1 && (!vyska || vejdeSe(puvod) && (puvod>od || vyska<od*2.75))) return;
  if (od===doPater) {
    b.levels=od;
    b.rsoPatra=true;
  } else {
    b.rozsahPater=rozsah;
    if (puvod) b.levels=0;
  }
  b.rso=true;
}
