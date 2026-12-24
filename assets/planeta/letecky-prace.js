// Samostatné vlákno pro skutečné snímky. Stahuje a dekóduje je, takže
// čekání na ně nebrzdí přípravu výřezu ani vykreslování.
// Letecké snímky: úřady ze seznamu v ortofota.js.
// Sentinel-2: © ESA WorldCover 2021, upravená data Copernicus, CC BY 4.0.
// Záloha a letní krajina: EOxCloudless 2016 © EOX, CC BY 4.0.
import { nacti, zacelDiry } from './snimky.js?v=0a9ba09c';
import { MERCATOR, sZalohou, doCasu, slad, podilSnehu, doplnLeto, podilDer, doplnDiry } from './letni-mozaika.js?v=0a9ba09c';
import { vynechPrazdne, zalepDlazdici, pripravSnimek, barvaSouse, jasObrazu, sitoDruzice, sitoDlazdice, oznacVodu, barvaJezer } from './letecky-mapa.js?v=0a9ba09c';
import { ORTOFOTA, adresa, jePrazdna, mapovy, nejvic } from './ortofota.js?v=0a9ba09c';

const TERRASCOPE = 'https://titiler.terrascope.be/wms?service=WMS&request=GetMap&version=1.3.0' +
  '&styles=&crs=EPSG:3857&time=2021-01-01&layers=esa-worldcover-';
const DRUZICE = TERRASCOPE+'s2rgbnir-10m-2021-v2_tcc&format=image/jpeg';
const POKRYV = TERRASCOPE+'map-10m-2021-v2_map&format=image/png';
// Limit jedné dlaždice a čtveřice dlaždic z mapového serveru v bajtech.
const LIMIT = 240000, LIMIT_BLOKU = 900000, SOUBEZNE = 4;
const platno = new OffscreenCanvas(256,256).getContext('2d',{ willReadFrequently:true });
// Spojení se může ztratit i uprostřed přistání. Vlákno se pak už neptá.
const bezSite = () => self.navigator?.onLine===false;
// Dlaždice, kterou služba nemá, není výpadek. Některé odpovídají kódem 400.
const chybi = e => e.stav===404 || e.stav===400;

// Stahují se nejvýš čtyři soubory najednou, v pořadí od středu ven.
const fronta = [];
let bezi = 0;
function dalsi() {
  while(bezi<SOUBEZNE && fronta.length) {
    bezi++;
    fronta.shift()().finally(()=>{ bezi--; dalsi(); });
  }
}
// Služba, která osmkrát po sobě selže, dostane půl minuty klid. Chyby chodí
// rychleji než obrázky, kratší řada by zastavila i službu, které vypadává jen něco. Hra zatím
// použije sousední zdroj nebo družici a na každou dlaždici nečeká devět vteřin.
// Druhé pokusy se nepočítají, ty se u pár vadných dlaždic sejdou za sebou.
const selhani = {}, klid = {};
// Dokud se neví, která letadla na letišti stojí, zůstanou stažené soubory v paměti. Opravená
// dlaždice se pak složí znovu bez dalšího stahování.
const pamet = new Map(), zaplaty = [];
// Nad otevřeným mořem nemá snímek ani celosvětový zdroj. Po osmi prázdných dlaždicích
// výřezu za sebou se hra půl minuty neptá ani na podrobnější.
let prazdnych = 0, more = 0;
const bezSnimku = () => Object.assign(new Error('Místo bez snímku.'),{stav:404});
function soubor(id,url,limit,{znovu,uroven}) {
  const {svet} = ORTOFOTA[id];
  return new Promise((ok,ne) => {
    fronta.push(async () => {
      if(bezSite() || klid[id]>performance.now()) return ne(new Error('Bez spojení.'));
      if(svet && more>performance.now()) return ne(bezSnimku());
      const konec = new AbortController(), cas = setTimeout(()=>konec.abort(),9000);
      try {
        const blob = pamet.get(url) || await nacti(url,konec.signal,limit,ORTOFOTA[id].typ || 'image/');
        pamet.set(url,blob);
        if(pamet.size>220) pamet.delete(pamet.keys().next().value);
        selhani[id] = 0;
        if(jePrazdna(id,blob)) {
          if(uroven==='vyrez' && ++prazdnych>7) { more = performance.now()+30000; prazdnych = 0; }
          throw bezSnimku();
        }
        if(svet) prazdnych = 0;
        ok({obraz:await createImageBitmap(blob),bajty:blob.size});
      } catch(e) {
        if(!chybi(e) && !znovu && (selhani[id] = (selhani[id]||0)+1)>7) { klid[id] = performance.now()+30000; selhani[id] = 0; }
        ne(e);
      } finally { clearTimeout(cas); }
    });
    dalsi();
  });
}

// Mapový server pošle čtyři sousední dlaždice v jednom obrázku a hrubší zdroj
// jednu dlaždici, která se rozdělí na čtyři. Obrázek se drží, dokud se
// zpracovává dávka, protože se na něj dočkají všechny čtyři.
const bloky = new Map();
async function kus(id,u,navic=0) {
  const zdroj = ORTOFOTA[id], server = mapovy(zdroj), hloub = server ? 0 : Math.max(0,u.z-nejvic(id))+navic;
  if(!server && !hloub) return {...await soubor(id,adresa(zdroj,u.z,u.x,u.y),LIMIT,u),x:0,y:0,strana:256,jeden:true};
  const [bx,by] = server ? u.blok : [u.x>>hloub,u.y>>hloub], strana = 256>>hloub, klic = [id,u.z-hloub,bx,by].join();
  if(!bloky.has(klic)) {
    const b = server ? soubor(id,adresa(zdroj,u.z,bx,by,2),LIMIT_BLOKU,u) : soubor(id,adresa(zdroj,u.z-hloub,bx,by),LIMIT,u);
    b.catch(()=>bloky.delete(klic));
    bloky.set(klic,b);
  }
  const b = await bloky.get(klic), bajty = b.bajty;
  b.bajty = 0;
  return {obraz:b.obraz,bajty,strana,x:(u.x-(bx<<hloub))*strana,y:(u.y-(by<<hloub))*strana};
}

async function dlazdice(u) {
  const zdroje = [];
  let body, bajty = 0, chyba = false, navic = 0;
  for(const id of u.zdroje) {
    let v;
    try {
      v = await kus(id,u).catch(e => {
        // Mimo města má celosvětový zdroj jen hrubší úroveň. Do okolí hráče ještě stačí.
        if(!ORTOFOTA[id].svet || u.uroven!=='okoli' || !chybi(e)) throw e;
        if(!body) navic = 1;
        return kus(id,u,1);
      });
    } catch(e) { navic = 0; chyba ||= !chybi(e); continue; }
    bajty += v.bajty;
    platno.clearRect(0,0,256,256);
    if(v.obraz.width>=v.x+v.strana && v.obraz.height>=v.y+v.strana) platno.drawImage(v.obraz,v.x,v.y,v.strana,v.strana,0,0,256,256);
    else chyba = true;
    if(v.jeden) v.obraz.close();
    const novy = platno.getImageData(0,0,256,256);
    let pryc = vynechPrazdne(novy.data,256,ORTOFOTA[id].bila);
    if(pryc>.995) continue;
    pripravSnimek(novy.data,ORTOFOTA[id]);
    // Na hranici doplní chybějící část snímku soused.
    if(body) for(let i=0;i<body.data.length;i+=4) { if(!body.data[i+3]) for(let k=0;k<4;k++) body.data[i+k] = novy.data[i+k]; }
    else body = novy;
    zdroje.push(id);
    if(pryc && zdroje.length>1) { pryc = 0; for(let i=3;i<body.data.length;i+=4) pryc += !body.data[i]; }
    if(!pryc) break;
  }
  if(!body) return {bajty,chyba,mimo:!chyba};
  for(const z of zaplaty) zalepDlazdici(body.data,u,z.origin,z.mista);
  const cely = u.uroven==='vyrez', jas = cely ? jasObrazu(body.data) : 0, sito = cely ? sitoDlazdice(body.data) : undefined;
  return {sito,obraz:await createImageBitmap(body,{premultiplyAlpha:'none'}),jas,bajty,zdroje,zvetseni:2**(Math.max(0,u.z-nejvic(zdroje[0]))+navic)};
}

let rozdelano = 0;
async function hotova(u) {
  rozdelano++;
  let v = await dlazdice(u).catch(()=>({chyba:true}));
  // Krátký výpadek zopakujeme, chybějící dlaždici ne.
  if(v.chyba && !bezSite()) { await new Promise(ok=>setTimeout(ok,900)); v = await dlazdice({...u,znovu:true}).catch(()=>({chyba:true})); }
  postMessage({uroven:u.uroven,x:u.x,y:u.y,obraz:v.obraz,jas:v.jas||0,sito:v.sito,bajty:v.bajty||0,zdroje:v.zdroje||[],zvetseni:v.zvetseni||1,chyba:!!v.chyba,mimo:!!v.mimo},v.obraz ? [v.obraz] : []);
  if(--rozdelano) return;
  for(const b of bloky.values()) b.then(({obraz})=>obraz.close(),()=>{});
  bloky.clear();
}

async function stahni(sluzba,u,signal) {
  const blob = await nacti(`${sluzba}&width=${u.bodu}&height=${u.bodu}&bbox=${u.box}`,signal,620000,'image/');
  // Oceán bez snímků služba vrací jako prázdný průhledný obrázek.
  if(blob.size<3000) return {bajty:blob.size,mimo:true};
  const obraz = await createImageBitmap(blob);
  const g = new OffscreenCanvas(u.bodu,u.bodu).getContext('2d',{ willReadFrequently:true });
  g.drawImage(obraz,0,0,u.bodu,u.bodu);
  obraz.close();
  const body = g.getImageData(0,0,u.bodu,u.bodu);
  return {body, bajty:blob.size, mimo:vynechPrazdne(body.data,u.bodu)>.98};
}
// Mapa pokryvu stejného čtverce. Hra ji potřebuje jen k rozpoznání vody.
async function pokryv(u,signal) {
  const n = u.bodu>600 ? 768 : 512;
  const blob = await nacti(`${POKRYV}&width=${n}&height=${n}&bbox=${u.box}`,signal,420000,'image/');
  const obraz = await createImageBitmap(blob);
  const g = new OffscreenCanvas(n,n).getContext('2d',{ willReadFrequently:true });
  g.drawImage(obraz,0,0,n,n);
  obraz.close();
  return {body:g.getImageData(0,0,n,n).data,n,bajty:blob.size};
}
async function letni(u,signal) {
  const v = await stahni(MERCATOR,u,signal);
  if(v.mimo) throw new Error('Prázdný snímek.');
  slad(v.body.data);
  u.letni = v.body.data.slice();
  return {...v,leto:1};
}

// Doplní sníh a díry, vyznačí vodu a připraví obrázek. Mapa pokryvu ho
// nezdrží: když nestihne dorazit, zůstane slib v `mapa` a doplní se později.
async function dokonci(v,u,voda,signal) {
  const {data} = v.body;
  let prazdnych = 0;
  for(let i=3;i<data.length;i+=4) prazdnych += data[i]<128;
  // Bez mapy se díra v ledovci nepozná od moře bez snímku. Děravý snímek na ni
  // počká déle a jeho původní body zůstanou, dokud nedorazí.
  const diry = !v.leto && prazdnych>.01*u.bodu**2, m = await doCasu(voda,diry ? 4000 : 1200);
  const sneh = v.leto ? 0 : podilSnehu(data,u.bodu);
  v.mapa = m ? null : voda;
  v.surova = !m && diry ? data.slice() : null;
  // Leto je podíl letního snímku. Zůstane prázdné, dokud je v krajině
  // zimní sníh: v zimě tam patří, jindy ho zakryje aspoň shader. Kvůli
  // pár bílým střechám a skleníkům se na zálohu neptáme.
  if(sneh<.003) v.leto ??= 0;
  const tani = sneh>.01 && u.leto, deravy = m && podilDer(data,u.bodu,m)>.01;
  if((tani || deravy) && !u.letni) v.bajty += (await doCasu(letni(u,signal),8000))?.bajty || 0;
  if((tani || deravy) && u.letni) {
    const leto = u.letni.slice(), puvodni = tani && data.slice();
    if(tani) v.leto = doplnLeto(data,leto,u.bodu);
    // Barvu jezer z hlavního snímku vrátí až mapa pokryvu.
    if(v.leto===1) v.jezera = puvodni;
    if(deravy) v.diry = doplnDiry(data,leto,u.bodu,m,u.zima);
  }
  // Průměr okolí by z velké díry v ledovci udělal hnědou desku. Dokud ji nemá
  // čím vyplnit, ukáže hra radši kreslený sníh a skálu.
  zacelDiry(data,u.bodu,v.surova || deravy && !u.letni ? 8 : 64);
  v.stred = barvaSouse(data);
  if(m) vyznacVodu(v,u,m);
  if(u.uroven==='vnitrni') v.sito = sitoDruzice(data,u.bodu);
  v.obraz = await createImageBitmap(v.body,{premultiplyAlpha:'none'});
}
function vyznacVodu(v,u,m) {
  if(v.jezera) barvaJezer(v.body.data,v.jezera,u.bodu,m.body,m.n);
  v.jezera = null;
  oznacVodu(v.body.data,u.bodu,m.body,m.n);
  v.bajty += m.bajty;
}
function posliDruzici(u,v,znovu) {
  postMessage({uroven:u.uroven,klic:u.klic,obraz:v.obraz,stred:v.stred,sito:v.sito,leto:v.leto,diry:v.diry,
    bajty:v.bajty||0,chyba:!!v.chyba,mimo:!!v.mimo,znovu},v.obraz ? [v.obraz] : []);
  v.bajty = 0;
}
const pauza = ms => new Promise(ok=>setTimeout(ok,ms));

// Družicový snímek celého okolí. Služba chladné místo připravuje i patnáct
// vteřin a občas vypadne. Hra na něj proto nečeká, do obrazu ho přidá, až
// dorazí, a po pěti vteřinách se zeptá i záložní služby. Její snímek ukáže,
// když se hlavní do devíti vteřin neozve.
const zadano = {};
async function druzice(u,pokus=0) {
  const konec = new AbortController(), cas = setTimeout(()=>konec.abort(),28000);
  let v, voda, hlavni;
  try {
    if(bezSite()) throw new Error('Bez spojení.');
    voda = pokryv(u,konec.signal).catch(()=>null);
    hlavni = stahni(DRUZICE,u,konec.signal);
    v = await sZalohou(hlavni,async ()=>({...await letni(u,konec.signal),zalozni:true}),5000,9000);
    if(!v.mimo) await dokonci(v,u,voda,konec.signal);
  } catch { v = {chyba:true}; }
  if(v.chyba && !pokus && !bezSite()) pauza(2500).then(()=>druzice(u,1));
  else {
    u.platny = v;
    posliDruzici(u,v);
    // Úsporný režim zůstane u záložního snímku, druhý by jen zatížil připojení.
    await Promise.all([v.mapa && dopln(u,v,konec.signal),v.zalozni && u.bodu>600 && vymen(u,hlavni,voda)]);
  }
  clearTimeout(cas);
  konec.abort();
}
// Mapa pokryvu dorazila až po snímku. Doplní díry i vodu a pošle ho znovu.
async function dopln(u,v,signal) {
  let m = await v.mapa;
  if(!m && v.surova) { await pauza(4000); m = await pokryv(u,signal).catch(()=>null); }
  if(!m || u.platny!==v) return;
  if(v.surova) {
    v.body.data.set(v.surova);
    v.leto = undefined;
    await dokonci(v,u,Promise.resolve(m),signal);
  } else {
    vyznacVodu(v,u,m);
    if(v.sito) v.sito = sitoDruzice(v.body.data,u.bodu);
    v.obraz = await createImageBitmap(v.body,{premultiplyAlpha:'none'});
  }
  if(u.platny===v) posliDruzici(u,v,true);
  else v.obraz.close();
}
// Záložní snímek je měkčí a v deštivých horách v něm zůstaly mraky. Jakmile se
// hlavní služba ozve, hra ho za běhu vymění. Dvakrát se zeptá znovu, pak už ne.
// Čeká i na mapu pokryvu: bez ní by se místo úplného snímku ukázal děravý.
async function vymen(u,hlavni,voda) {
  let v, m;
  for(const cekani of [0,12000,30000]) {
    if(cekani) await pauza(cekani);
    if(zadano[u.uroven]!==u.klic) return;
    if(cekani && bezSite()) continue;
    const konec = new AbortController(), cas = setTimeout(()=>konec.abort(),28000);
    try {
      v ??= await (cekani ? stahni(DRUZICE,u,konec.signal) : hlavni);
      if(v.mimo) return;
      m ??= await voda || await pokryv(u,konec.signal);
      await dokonci(v,u,Promise.resolve(m),konec.signal);
      if(zadano[u.uroven]!==u.klic) return v.obraz.close();
      u.platny = v;
      return posliDruzici(u,v,true);
    } catch { /* Hlavní služba zatím neodpovídá. */ }
    finally { clearTimeout(cas); konec.abort(); }
  }
}

self.onmessage = ({data}) => {
  if(data.zaplaty) { zaplaty.push(data.zaplaty); zaplaty.splice(0,zaplaty.length-6); }
  data.druzice?.forEach(u=>{ zadano[u.uroven] = u.klic; druzice(u); });
  data.dlazdice?.forEach(hotova);
};
