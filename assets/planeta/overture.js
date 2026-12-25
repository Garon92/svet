// Výchozí vrstvou je OpenFreeMap s doplňkovými údaji OSM a VIDA.
// Prohlížení konkrétního vydání Overture je pouze pro místní vývoj.
import { VectorTile, PbfReader, classifyRings, clipPolygon } from '../vendor/vektor/vektor.js';
import { archiv } from './archiv.js?v=423d6fd3';
import { vyberSektory, plocha } from './zastavba.js?v=423d6fd3';
import { metry, meze } from './prostor.js?v=423d6fd3';
import { budovyOSM, doplnOSM, regionOSM } from './osm-budovy.js?v=423d6fd3';
import { budovyVIDA, doplnVIDA } from './vida.js?v=423d6fd3';
import { najdi } from './oblasti.js?v=423d6fd3';
import { lhuta } from './sit.js?v=423d6fd3';

export const VYDANI = '2026-12-16.0';
const URL_BUDOV = 'https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/' + VYDANI + '/buildings.pmtiles';
const Z = 14, N = 2 ** Z, R = 1280;

export function sektory([lon,lat]) {
  const rad = Math.PI / 180, sirka = 360 * metry(lat) / N;
  const cx = (lon + 180) * N / 360;
  const Y = z => N * (.5 - Math.asinh(Math.tan((lat - z/111320) * rad)) / (2*Math.PI));
  const jih = y => 111320 * (lat - Math.atan(Math.sinh(Math.PI*(1-2*y/N))) / rad);
  const list = [];
  for (let j = Math.floor(Y(-R)); j <= Math.floor(Y(R)); j++) {
    for (let i = Math.floor(cx-R/sirka); i <= Math.floor(cx+R/sirka); i++) {
      const box = [Math.max(-R,(i-cx)*sirka), Math.max(-R,jih(j)), Math.min(R,(i+1-cx)*sirka), Math.min(R,jih(j+1))];
      const bod = (p, n) => [(i + p.x/n - cx)*sirka, jih(j+p.y/n)];
      list.push({ x:(i+N)%N, j, box, bod, d:(i+.5-cx)**2 + (j+.5-Y(0))**2 });
    }
  }
  return list.sort((a,b) => a.d-b.d);
}

const barva = s => /^#[0-9a-f]{6}$/i.test(s) ? parseInt(s.slice(1),16) : undefined;
const kladne = (n, max) => n > 0 && n < max ? +n : 0;
export function vlastnosti(t) {
  const h = kladne(t.height,1200), mereni = h > 0 && t['@height_source'] === 'OpenStreetMap';
  const levels = kladne(t.num_floors,300);
  const b = { id:t.id, overture:true, h, levels, mereni, zdroj: mereni ? 'vyska' : h ? 'model' : levels ? 'patra' : 'odhad' };
  if (t.building_id) b.rodic=t.building_id;
  if (t.subtype) b.subtype=t.subtype;
  if (h && !mereni) b.modelVysky=true;
  const spodek = kladne(t.min_height,1200) || kladne(t.min_floor,300)*3;
  if (spodek) b.spodek = b.min_height = spodek;
  if (t.roof_color) b.krytina = b.barvaStrechy = barva(t.roof_color);
  if (t.facade_color) b.barva = b.omitka = barva(t.facade_color);
  if (t.roof_material) b.materialStrechy = t.roof_material;
  if (t.roof_shape) b.tvar = t.roof_shape;
  if (t.roof_height) b.vyskaStrechy = kladne(t.roof_height,250);
  if (Number.isFinite(t.roof_direction) && t.roof_direction>=0 && t.roof_direction<=360) b.smerStrechy=t.roof_direction;
  if (['along','across'].includes(t.roof_orientation)) b.orientaceStrechy=t.roof_orientation;
  if (t.facade_material) b.material = t.facade_material;
  if (t.class) b.typ = t.class;
  if (t.class === 'greenhouse') b.greenhouse = true;
  return b;
}

// Vrstva building_part běžně nemá vlastní class ani subtype. Společný
// účel převezmeme i u rodiče vynechaného kvůli překryvu. Výška, střecha
// a podlaží naopak vždy patří konkrétní části, věž může převyšovat loď.
export function doplnRodice(domy, rodice) {
  for (const b of domy) {
    if (!b.rodic) continue;
    const r=rodice.get(b.rodic);
    if (r?.typ) b.rodicTyp=r.typ;
    if (r?.subtype) b.rodicSubtype=r.subtype;
  }
}

function orez(p, box) {
  const q = clipPolygon(p, box);
  return q.filter(([x,z],i) => {
    const dalsi = q[(i+1)%q.length];
    return x!==dalsi[0] || z!==dalsi[1];
  });
}
function preved(buf, sektor, rodice) {
  const {layers} = new VectorTile(new PbfReader(buf));
  const {box, bod} = sektor;
  const domy = [], casti = new Map();
  for (const typ of ['building_part','building']) {
    const v = layers[typ];
    if (!v || v.length > 42000) continue;
    const souradnice = p => bod(p,v.extent);
    for (let i=0; i<v.length; i++) {
      const f = v.feature(i), t = f.properties;
      if (f.type!==3 || t.is_underground || !t.id) continue;
      if (typ==='building' && (t.has_parts || casti.has(t.id)) && (t.class || t.subtype)) {
        rodice.set(t.id,{typ:t.class,subtype:t.subtype});
      }
      for (const poly of classifyRings(f.loadGeometry())) {
        const p = orez(poly[0].map(souradnice),box), obsah = plocha(p);
        // Úzká podpěra a dřík sloupu mohou mít pod metr čtvereční.
        const podpera=typ==='building_part' && t.height>0;
        if (p.length<3 || obsah < (podpera ? .22 : 4)) continue;
        if (typ==='building_part') {
          if (t.building_id) casti.set(t.building_id, (casti.get(t.building_id)||0)+obsah);
        } else if (t.has_parts && casti.get(t.id) > obsah*.68) continue;
        const b = vlastnosti(t);
        if (p.some(([x,z])=>x===box[0] || x===box[2] || z===box[1] || z===box[3])) b.okraj=true;
        b.p = p;
        const diry = poly.slice(1).map(r => orez(r.map(souradnice),box)).filter(r => r.length >= 3 && plocha(r) >= 3);
        if (diry.length) b.diry = diry;
        domy.push(b);
      }
    }
  }
  return domy;
}

// Rozhraní kopíruje síť OpenMapTiles. Za polárním kruhem se mohou
// původní půdorysy přes tuto hranici táhnout, proto zachováme vnější část.
export function nahrad(seznam, {box, domy}) {
  if (!domy?.length) return seznam;
  const [a,b,c,d] = box, mimo = [];
  let uvnitr = 0;
  for (const dum of seznam) {
    const {x0,x1,z0,z1} = meze(dum.p);
    if (x1<=a+.001 || z1<=b+.001 || x0>=c-.001 || z0>=d-.001) { mimo.push(dum); continue; }
    uvnitr++;
    if (x0>=a-.001 && x1<=c+.001 && z0>=b-.001 && z1<=d+.001) continue;
    for (const rez of [[-R,-R,a,R],[c,-R,R,R],[a,-R,c,b],[a,d,c,R]]) {
      if (rez[2]<=rez[0] || rez[3]<=rez[1]) continue;
      const p = orez(dum.p,rez);
      if (p.length<3 || plocha(p)<4) continue;
      const diry = dum.diry?.map(r=>orez(r,rez)).filter(r=>r.length>=3);
      mimo.push({...dum,p,diry});
    }
  }
  return domy.length < uvnitr*.65 ? seznam : mimo.concat(domy);
}

async function pruzkum(origin) {
  if (Math.abs(origin[1])>84.9 || typeof DecompressionStream==='undefined') return [];
  const cas = lhuta(4250);
  try {
    const mapa = await archiv(URL_BUDOV,cas.signal,3600000);
    const list = sektory(origin).slice(0,6), rodice=new Map();
    let i=0, pocet=0;
    async function nacti() {
      while (i<list.length && pocet < 24000 && !cas.signal.aborted) {
        const cast = list[i++];
        try {
          const buf = await mapa.dlazdice(Z,cast.x,cast.j);
          if (!buf || cas.signal.aborted) continue;
          cast.domy = preved(buf,cast,rodice);
          pocet += cast.domy.length;
        } catch { /* Ponecháme původní výřez. */ }
      }
    }
    await Promise.all([nacti(),nacti(),nacti()]);
    const hotovo=list.filter(s=>s.domy?.length);
    for (const s of hotovo) doplnRodice(s.domy,rodice);
    return hotovo;
  } catch { return []; }
  finally { cas.konec(); }
}

// Atlas již načítá svět. Kvůli případnému výpadku lokálních dat nemusí
// začátek všech síťových vrstev čekat na vypršení jejich lhůty.
export async function statMista(origin,vrstvy) {
  let cas;
  try {
    const data=await Promise.race([vrstvy,new Promise(ok=>{cas=setTimeout(ok,90);})]);
    return najdi(data?.staty,origin);
  } catch { /* Stačí hranice výřezů mapy. */ }
  finally { clearTimeout(cas); }
}

// Tady pocházejí domy v OpenStreetMap z katastru a prakticky žádný nechybí.
// Jinde v Evropě bývá bez domů půlka malého města, například v Řecku a v Makedonii.
const Z_KATASTRU=new Set(['CZE','SVK','POL','AUT','CHE','LIE','FRA','MCO','NLD','BEL','LUX','DNK','NOR','FIN','EST','LTU','SVN','SRB']);
export const uplnaMapa=stat=>Z_KATASTRU.has(stat);

export async function podrobneDomy(origin,pruzkumPMTiles=false,vrstvy,{puvod,mrizka,soused}={}) {
  const nav=globalThis.navigator;
  if(nav?.onLine===false || nav?.connection?.saveData || Math.abs(origin[1])>=84) return [];
  if(pruzkumPMTiles) {
    const list=await pruzkum(origin);
    if(list.length) return list;
  }
  const stat=vrstvy ? await statMista(origin,vrstvy) : undefined, oblast=regionOSM(origin,stat);
  if(!oblast) return [];
  const cas=lhuta(soused ? 6000 : 3100);
  try {
    const [osm,vida]=await Promise.allSettled([
      budovyOSM(origin,cas.signal,oblast,puvod,mrizka),
      !uplnaMapa(stat?.id) && budovyVIDA(sektory(origin),cas.signal),
    ]);
    if(!osm.value?.length && !vida.value?.length) return [];
    return [{doplnky:true,osm:osm.value,vida:vida.value}];
  } finally { cas.konec(); }
}

export function spojDomy(data, list, podilStrech) {
  if (!list?.length || data.meta?.zaloha) return;
  if(list[0].doplnky) {
    const {osm,vida}=list[0];
    if(vida?.length) doplnVIDA(data,vida,podilStrech);
    if(osm?.length) {
      const pocet=doplnOSM(data.buildings,osm);
      if(pocet) data.meta.osmBudovy=pocet;
    }
    return;
  }
  let domy = data.buildings;
  for (const s of list) domy = nahrad(domy,s);
  if (domy === data.buildings) return;
  const info = vyberSektory(domy,18000,112000);
  data.buildings = domy;
  const m = data.meta;
  m.overture = domy.reduce((n,b)=>n+Number(!!b.overture),0);
  if (info.vynechano) m.limited=true;
}
