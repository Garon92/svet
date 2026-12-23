// Průchody domy a městské hradby celého světa. Soubory sestavuje tools/build_planeta_zdi.py
// z OpenStreetMap a leží přímo u hry, takže nezávisí na serverech dobrovolníků.
import { uzemi } from './zdi-uzemi.js?v=a55a9d1b';
import { zMapy } from './prostor.js?v=a55a9d1b';

const KROK=3e-6, MEZ=1290;
// Bez šířky v mapě: pěšina, schody, vjezd do dvora, ulice
const sirky=[2.1,2.1,3.3,6];
const druhy=[['path','footway'],['path','steps'],['service','service'],['service','residential']];

// Čísla mají po sedmi bitech, body se počítají od předchozího (viz build_planeta_zdi.py).
export function ctiZdi(buf,origin) {
  const b=new Uint8Array(buf), v=new DataView(buf), pruchody=[], hradby=[];
  if(b.length<12 || b[0]!==90 || b[1]!==49) return;
  let i=10, x=v.getInt32(2,true), z=v.getInt32(6,true);
  const cislo=()=>{ let r=0, n=1, c; do { c=b[i++]; r+=(c&127)*n; n*=128; } while(c>127 && i<b.length); return r; };
  const krok=()=>{ const c=cislo(); return c%2 ? -(c+1)/2 : c/2; };
  const okraj=MEZ/110574/KROK, sirka=okraj/Math.cos(origin[1]*Math.PI/180);
  const cx=origin[0]/KROK, cz=origin[1]/KROK;
  function body(n) {
    let a=x, c=z, x0=Infinity, x1=-Infinity, z0=Infinity, z1=-Infinity;
    const p=[];
    for(let k=0;k<n && i<b.length;k++) {
      a+=krok(); c+=krok();
      if(!k) { x=a; z=c; }
      if(a<x0) x0=a; if(a>x1) x1=a; if(c<z0) z0=c; if(c>z1) z1=c;
      p.push([a,c]);
    }
    return x1<cx-sirka || x0>cx+sirka || z1<cz-okraj || z0>cz+okraj ? null : p.map(([a,c])=>zMapy(origin,[a*KROK,c*KROK]));
  }
  const P=cislo(), H=cislo();
  for(let k=0;k<P && i<b.length;k++) {
    const h=b[i++], n=(h>>5===7 ? cislo() : h>>5)+2, w=h&8 ? b[i++]/10 : 0, vyska=h&16 ? b[i++]/10 : 0;
    const p=body(n), [trida,podtrida]=druhy[h&3];
    if(p) pruchody.push({p,w:Math.min(8,Math.max(1,w || sirky[h&3])),trida,podtrida,primo:true,...(h&4 ? {zakaz:true} : {}),...(vyska ? {vyska} : {})});
  }
  for(let k=0;k<H && i<b.length;k++) {
    const h=b[i++], sirkaZdi=h&8 ? b[i++]/10 : 0, vyska=h&16 ? b[i++]/5 : 0, prstencu=h&1 ? cislo() : 1;
    const casti=Array.from({length:prstencu},()=>body(cislo()));
    if(casti[0]) hradby.push({p:casti[0],diry:casti.slice(1).filter(Boolean),plocha:!!(h&1),zricenina:!!(h&2),historicka:!!(h&4),operna:!!(h&32),
      ...(sirkaZdi ? {sirka:sirkaZdi} : {}),...(vyska ? {vyska} : {})});
  }
  return {pruchody,hradby};
}

export async function zdiMapy(origin,signal) {
  const dx=.0118/Math.cos(origin[1]*Math.PI/180), dy=.0118;
  const soubory=uzemi.flatMap(([a,b,c,d],i)=>a/100<=origin[0]+dx && c/100>=origin[0]-dx && b/100<=origin[1]+dy && d/100>=origin[1]-dy ? [i] : []);
  const vysledek={pruchody:[],hradby:[]};
  const casti=await Promise.all(soubory.map(async i=>{
    const url=new URL('../../data/planeta/zdi/'+i+'.bin',import.meta.url);
    url.search=new URL(import.meta.url).search;
    const r=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
    if(!r.ok || Number(r.headers.get('content-length'))>90000) throw new Error('Průchody a hradby nejsou dostupné.');
    return ctiZdi(await r.arrayBuffer(),origin);
  }));
  for(const c of casti) if(c) { vysledek.pruchody.push(...c.pruchody); vysledek.hradby.push(...c.hradby); }
  return vysledek;
}

// Vlastní data mají přednost před stejnou značkou z dotazu na okolí.
export function pripojZdi(data,z) {
  if(!z) return;
  data.tunely=[...z.pruchody,...(data.tunely || []).filter(t=>!t.primo)];
  data.hradbyMapy=z.hradby;
  data.ploty=(data.ploty || []).filter(p=>p.druh!=='city_wall');
  if(data.meta) data.meta.pruchodyMapa=z.pruchody.length;
}
