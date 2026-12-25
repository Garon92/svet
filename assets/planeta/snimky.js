// Medián bezoblačných snímků Sentinel-2 za rok 2021. Nezobrazuje
// dnešní stav, jednotlivý pixel zachycuje plochu přibližně 10 × 10 m.
import { metry, omez, vBudove } from './prostor.js?v=ee586d93';
import { STUPNE, sZalohou, slad } from './letni-mozaika.js?v=ee586d93';
import { lhuta, prislo } from './sit.js?v=ee586d93';

export function ramec([lon,lat]) {
  // Zaokrouhlení zabrání odeslání přesného bodu hráče, i při změně zoomu.
  const x = Math.round(lon*250)/250, y = Math.round(lat*250)/250;
  const w = metry(lat), dx = (lon-x)*w, dz = (y-lat)*111320;
  const rozsah = r => [x-r/w, y-r/111320, x+r/w, y+r/111320];
  const [a,b,c,d] = rozsah(1536);
  if (b < -60 || d > 83 || a < -180 || c > 180) return null;
  const format = cisla => cisla.map(n => n.toFixed(5)).join(',');
  // Katalog upřednostňuje snímky uprostřed výřezu. Při shodném středu
  // s družicí často celá série mířila na ulici o dva bloky dál.
  const u=Math.round(lon*1000)/1000, v=Math.round(lat*1000)/1000;
  const r=105/metry(v), s=105/111320;
  return { dx, dz, ulice:format([u-r,v-s,u+r,v+s]), snimek:format([b,a,d,c]) };
}

export async function nacti(url, signal, limit, typ, referrerPolicy='no-referrer') {
  const r = await fetch(url,{signal, credentials:'omit', referrerPolicy, redirect:'error'});
  const mime=r.headers.get('content-type')||'';
  // Některé instance Panoramaxu posílají náhled z objektového úložiště
  // jako binární soubor. Před dekódováním vynutíme signaturu JPEG.
  const binarni=typ==='image/jpeg' && /^(?:application|binary)\/octet-stream(?:;|$)/i.test(mime);
  if (!r.ok || (!mime.startsWith(typ) && !binarni) || +r.headers.get('content-length') > limit) {
    // Na přečtení druhé větve klonované odpovědi nesmíme čekat.
    r.body?.cancel().catch(()=>{});
    throw Object.assign(new Error('Nevhodný snímek.'),{stav:r.status});
  }
  const cteni = r.body.getReader(), dily = [];
  let delka = 0;
  for (;;) {
    const {value,done} = await cteni.read();
    if (done) {
      const soubor=new Blob(dily,{type:typ});
      if(binarni){
        const h=new Uint8Array(await soubor.slice(0,3).arrayBuffer());
        if(h[0]!==255 || h[1]!==216 || h[2]!==255)throw Error('Chybí JPEG.');
      }
      return soubor;
    }
    prislo();
    delka += value.length;
    if (delka>limit) { await cteni.cancel(); throw new Error('Datový limit snímku.'); }
    dily.push(value);
  }
}

export async function rastr(blob, sirka, vyska, puvodni = false, pomer) {
  const obraz = await createImageBitmap(blob);
  try {
    if (puvodni && (obraz.width!==sirka || obraz.height!==vyska)) return;
    if (pomer && Math.abs(obraz.height/obraz.width-pomer)>.08*pomer) return;
    const g = new OffscreenCanvas(sirka,vyska).getContext('2d',{ willReadFrequently:true });
    g.drawImage(obraz,0,0,sirka,vyska);
    return g.getImageData(0,0,sirka,vyska).data;
  } finally { obraz.close(); }
}

// JPEG drobné díry zašumí na tmavě šedou a rozmaže jim okraj. Uprostřed světlé
// země je poznáme podle toho, že nemají žádnou barvu. Voda bývá modrá a skála
// světlejší, ostrov v solné pláni proto zůstane.
function tmaveDiry(rgba,strana) {
  const cerna = i => Math.max(rgba[i],rgba[i+1],rgba[i+2])<30 && Math.max(rgba[i],rgba[i+1],rgba[i+2])-Math.min(rgba[i],rgba[i+1],rgba[i+2])<10;
  const n = Math.ceil(strana/16), svetle = new Uint32Array(n*n), celkem = new Uint32Array(n*n), diry = [];
  for(let i=0,j=0;i<strana*strana;i++,j+=4) if(rgba[j+3]>=192 && !cerna(j)) {
    const k = (i/strana>>4)*n+(i%strana>>4);
    celkem[k]++;
    if(Math.min(rgba[j],rgba[j+1],rgba[j+2])>150) svetle[k]++;
  }
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    let s = 0, c = 0;
    for(let b=Math.max(0,y-2);b<=Math.min(n-1,y+2);b++) for(let a=Math.max(0,x-2);a<=Math.min(n-1,x+2);a++) { s+=svetle[b*n+a]; c+=celkem[b*n+a]; }
    if(s<=.7*c) continue;
    for(let j=y*16;j<Math.min(strana,y*16+16);j++) for(let i=x*16;i<Math.min(strana,x*16+16);i++) if(cerna(4*(j*strana+i))) diry.push(i,j);
  }
  for(let k=0;k<diry.length;k+=2) for(let j=Math.max(0,diry[k+1]-2);j<=Math.min(strana-1,diry[k+1]+2);j++)
    for(let i=Math.max(0,diry[k]-2);i<=Math.min(strana-1,diry[k]+2);i++) rgba[4*(j*strana+i)+3] = 0;
}

// Mozaika vynechala nejjasnější body, považovala je za mraky. Na solné pláni
// a na ledu po nich zbyly černé díry. Zacelíme je barvou nejbližšího okolí.
// Velkou díru v tmavé krajině necháme, bývá to moře bez jediného snímku.
export function zacelDiry(rgba,strana,nejvetsi=64) {
  tmaveDiry(rgba,strana);
  const dira = i => rgba[i+3]<192 || rgba[i]<4 && rgba[i+1]<4 && rgba[i+2]<4;
  // Součty platných bodů po čtvercích 4 × 4, 8 × 8 a tak dál.
  const patra = [], v = new Float32Array(4);
  let w = Math.ceil(strana/4), a = new Float32Array(w*w*4), zaceleno = 0;
  for(let i=0,j=0;i<strana*strana;i++,j+=4) if(!dira(j)) {
    const k = 4*((i/strana>>2)*w+(i%strana>>2));
    a[k]+=rgba[j]; a[k+1]+=rgba[j+1]; a[k+2]+=rgba[j+2]; a[k+3]++;
  }
  for(let s=4;;s*=2) {
    patra.push({w,a,s});
    if(w===1) break;
    const n = Math.ceil(w/2), b = new Float32Array(n*n*4);
    for(let i=0;i<w*w;i++) for(let c=0,k=4*((i/w>>1)*n+(i%w>>1));c<4;c++) b[k+c]+=a[4*i+c];
    w = n; a = b;
  }
  for(let i=0,j=0;i<strana*strana;i++,j+=4) if(dira(j)) {
    const x = i%strana, y = Math.floor(i/strana);
    const {w,a,s} = patra.find(({w,a,s}) => a[4*(Math.floor(y/s)*w+Math.floor(x/s))+3]>=.4*s*s) || patra.at(-1);
    // Plynulý přechod mezi čtyřmi sousedními čtverci.
    const p = (x+.5)/s-.5, q = (y+.5)/s-.5, b = Math.floor(p), d = Math.floor(q);
    v.fill(0);
    for(let l=0;l<4;l++) {
      const m = b+(l&1), n = d+(l>>1);
      if(m<0 || n<0 || m>=w || n>=w) continue;
      const vaha = (l&1 ? p-b : 1-p+b)*(l>>1 ? q-d : 1-q+d);
      for(let c=0;c<4;c++) v[c]+=vaha*a[4*(n*w+m)+c];
    }
    if(!v[3] || s>nejvetsi && Math.min(v[0],v[1],v[2])<150*v[3]) continue;
    for(let c=0;c<3;c++) rgba[j+c] = v[c]/v[3];
    rgba[j+3] = 255; zaceleno++;
  }
  return zaceleno/strana**2;
}

const BARVY = 'https://titiler.terrascope.be/wms?service=WMS&request=GetMap&version=1.3.0' +
  '&layers=esa-worldcover-s2rgbnir-10m-2021-v2_tcc&styles=&format=image/png&crs=EPSG:4326&time=2021-01-01';
// Barvy výřezu pro střechy a zem. Přistání na ně čeká asi tři vteřiny.
// Po půldruhé vteřině se zeptá i záložní služby, aby bylo z čeho vybrat.
export async function druzice(r) {
  if (!r) return;
  const cas = lhuta(3400);
  const cti = async (sluzba,typ) => {
    const blob = await nacti(sluzba+'&width=384&height=384&bbox='+r.snimek,cas.signal,680000,typ);
    const rgba = await rastr(blob,384,384,true);
    if (!rgba) throw new Error('Nevhodný snímek.');
    return {rgba,leto:sluzba===STUPNE};
  };
  try {
    const {rgba,leto} = await sZalohou(cti(BARVY,'image/png'),()=>cti(STUPNE,'image/jpeg'),1500,2900);
    if (leto) slad(rgba);
    zacelDiry(rgba,384);
    const x0 = Math.floor(32+r.dx/8), z0 = Math.floor(32+r.dz/8);
    const rgb = new Uint32Array(321*321);
    let ok = 0;
    for (let z=0;z<321;z++) for (let x=0;x<321;x++) {
      const i = 4*((z+z0)*384+x+x0);
      if (rgba[i+3]<192 || rgba[i]+rgba[i+1]+rgba[i+2]<40) continue;
      rgb[z*321+x] = (rgba[i]<<16) + (rgba[i+1]<<8) + rgba[i+2];
      ok++;
    }
    if (ok>80) return {rgb,leto};
  } catch { /* Původní povrch atlasu zůstává k dispozici. */ }
  finally { cas.konec(); }
}

const rgb = (r,g,b) => (Math.round(omez(r,0,255))<<16) | (Math.round(omez(g,0,255))<<8) | Math.round(omez(b,0,255));
const svetlo = (r,g,b) => r*.26 + g*.59 + b*.15;

// Odkud hledat na ročním snímku zimní sníh, metry nad mořem. S rezervou podle
// 24 pohoří: u moře leží sníh až od 67. stupně, v Alpách od 1 600 metrů.
// Blíž k rovníku je světlá země skála, písek nebo solná pláň, ne sníh.
export function dolniSnih(lat) {
  const s = Math.abs(lat);
  return 900-42*(s-43)+Math.max(0,42-s)*400;
}

export const bilaZeme = (c,t) => t===60 || t===103 ? omez((Math.min(c>>16,c>>8&255,c&255)-190)/45,0,1) : 0;

// Jediný pixel může obsahovat komín, stín či kus vozovky. Uvnitř střechy
// vyžadujeme více platných vzorků, bez zeleně. Dvůr není součást střechy.
export function strechaZeSnimku(obraz,d) {
  if (!obraz || d.barvaStrechy!=null || d.sklenik || d.kamen ||
      d.x1-d.x0<10 || d.z1-d.z0<10) return;
  let r=0, g=0, b=0, n=0;
  for (let j=Math.ceil(d.z0/8);j<=d.z1/8;j++) for (let i=Math.ceil(d.x0/8);i<=d.x1/8;i++) {
    if (!vBudove(d,i*8,j*8)) continue;
    const c=obraz[(j+160)*321+i+160], a=c>>16, t=c>>8&255, u=c&255;
    if (!c || t>a*1.08+3 || u>a*1.45+5 || t<40 || t>233 || a>t*2.7) continue;
    r+=a; g+=t; b+=u; n++;
  }
  if (n<2) return;
  const jas=svetlo(r,g,b)/n;
  // Snímek zachycuje i stíny. Osvětlení ve hře se mění s hodinou.
  const posun=(128-jas)*.38;
  return rgb(r/n+posun,g/n+posun,b/n+posun);
}

// Letecké snímky suchých krajů mívají nádech do tyrkysova a střechy by vyšly nazelenalé.
// Družice tam vidí hnědou zem. Všechny střechy proto posuneme půl cesty k jejímu odstínu,
// rozdíly mezi nimi zůstanou.
export function odstinStrech(domy,obraz,sucho) {
  if (!obraz || !(sucho>0)) return;
  const strechy=domy.filter(d => d.letecky && d.krytina!=null), pomery=[[],[],[],[]];
  for (const d of strechy) {
    const z=strechaZeSnimku(obraz,d);
    if (z!=null) [d.krytina,z].forEach((c,i) => { pomery[2*i].push((c>>16)/(c>>8&255)); pomery[2*i+1].push((c&255)/(c>>8&255)); });
  }
  if (pomery[0].length<8) return;
  const [cervena,modra,cervenaDruzice,modraDruzice]=pomery.map(p => p.sort((a,b) => a-b)[p.length>>1]);
  const r=1+.5*sucho*omez(cervenaDruzice/cervena-1,0,.4), b=1+.5*sucho*omez(modraDruzice/modra-1,-.35,0);
  for (const d of strechy) d.krytina=rgb((d.krytina>>16)*r,d.krytina>>8&255,(d.krytina&255)*b);
}

export function barvaPole(odstin,c,t,snehem=true) {
  const r=c>>16, g=c>>8&255, b=c&255;
  // Kde sníh neleží, je jasně bílá holá země sůl nebo bílý písek.
  const bila = snehem ? 0 : bilaZeme(c,t);
  if (!c || !bila && r>235 && g>235 && b>235 || g<20) return odstin;
  // Sníh, stín a mokrá místa mají modrý nádech, barvu půdy neukazují.
  const puda=omez((1.06-b/g)/.1,0,1);
  const vaha=puda*(t===50 || t===102 ? .16 : t===10 || t===95 ? .37 : t===101 ? .28 :
    (t===30 || t===41) ? (g>r*.98 && g>b*1.12 && g<172 ? .47 : .23) : t===103 ? .9 : .70);
  const jas = svetlo(r,g,b);
  // Z fyzikálně tmavého družicového snímku ponecháme rozdíly v půdě.
  // U měst neotiskujeme do dlažby tmavé obrysy domů a stíny korun.
  const stin = 43 - .13*jas;
  const slozka=(a,v,sul) => (a*(1-vaha)+(v+stin)*vaha)*(1-bila)+sul*bila;
  return rgb(slozka(odstin>>16,r,238),slozka(odstin>>8&255,g,236),slozka(odstin&255,b,229));
}
