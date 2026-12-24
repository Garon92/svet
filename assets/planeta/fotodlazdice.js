// Archiv malých číselných rekonstrukcí. Vzniká mimo prohlížeč.
// Ke klíči fotografie se ukládá autor a licence, žádný obraz ani popis bodů.
import { zMapy, doMapy } from './prostor.js?v=2d26f6f2';
import { katalog } from './fotokatalog.js?v=2d26f6f2';
import { nacti } from './snimky.js?v=2d26f6f2';
import { overDetaily } from './foto-detail.js?v=2d26f6f2';
import { overKorunu } from './foto-objem.js?v=2d26f6f2';
import { souhrnPorostu } from './fotovegetace.js?v=2d26f6f2';
import { lzeOdhadnout } from './fotovyska.js?v=2d26f6f2';
import { souhrnDomu } from './fotodomy.js?v=2d26f6f2';

const cm=a=>Math.round(a*100)/100;
export function vytvorDlazdici(data,profil){
  const domy=data.buildings.filter(b=>b.fotosteny?.length || b.silueta).map(b=>({
    p:b.p.map(([x,z])=>[cm(x),cm(z)]),steny:b.fotosteny||[],silueta:b.silueta,patra:b.fotoPatra,h:b.h
  }));
  const prameny=(profil.snimky?.prameny||[]).map(({id,autor,sada,rok,licence})=>({id,autor,sada,rok,licence}));
  return {verze:1,origin:data.origin,prameny,domy,porost:data.fotoPorost?.objekty||[],
    volno:[...data.fotoPorost?.volno||[]]};
}

const bod=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const poloha=o=>bod(o)&&Math.abs(o[0])<=180&&Math.abs(o[1])<=85;
const id=s=>typeof s==='string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(s);
const pole=(a,n)=>Array.isArray(a)&&a.length<=n;
export function overDlazdici(q){
  if(q?.verze!==1 || !poloha(q.origin) || !pole(q.domy,128) || !pole(q.prameny,48) ||
    !pole(q.porost,384) || !pole(q.volno,4096))return false;
  const prameny=new Set();
  for(const p of q.prameny){
    if(!id(p?.id)||!id(p.sada)||!['CC0-1.0','etalab-2.0','CC-BY-4.0','CC-BY-SA-4.0'].includes(p.licence)||
      typeof p.autor!=='string' || !p.autor.trim() || p.autor.length>100 || !/^\d{4}$/.test(p.rok))return false;
    prameny.add(p.id);
  }
  const dukaz=a=>pole(a,48)&&new Set(a).size>=2&&a.every(s=>prameny.has(s));
  const ok=a=>dukaz(a?.zdroje)&&Number.isFinite(a.jistota)&&a.jistota>0&&a.jistota<=1;
  for(const d of q.domy){
    if(!pole(d?.p,1024)||d.p.length<3||!d.p.every(bod)||!pole(d.steny,4))return false;
    const h=d.silueta;
    if(h && !(ok(h)&&Number.isFinite(h.h)&&h.h>=3&&h.h<=60))return false;
    if(h?.strecha!=null && !(Number.isFinite(h.strecha) && h.strecha>=.9 && h.strecha<=7 && h.strecha<.5*h.h &&
      d.p.length===4 && Number.isInteger(h.hrana) && d.p[h.hrana]))return false;
    for(const s of d.steny){
      if(!ok(s) || !Number.isInteger(s.hrana) || !d.p[s.hrana] || !pole(s.osy,128)||!pole(s.rady,64))return false;
      const [x,z]=d.p[s.hrana],[u,v]=d.p[(s.hrana+1)%d.p.length],L=Math.hypot(u-x,v-z);
      if(!overDetaily(s,L))return false;
      if(s.pouzePovrch!=null && (s.pouzePovrch!==true || s.osy.length || s.rady.length ||
        s.plna || s.prvky?.length || !s.kresba || !Number.isInteger(s.omitka) ||
        s.omitka<0 || s.omitka>0xffffff))return false;
      if(s.osy.length && !(s.roztec>=1.28 && s.roztec<=5.4 && s.sirka>=.21 && s.sirka<=.87 &&
        s.vyska>=.24 && s.vyska<=.82 && s.osy.every((a,i)=>Number.isFinite(a) && a>=0 && a<=L &&
          (!i||a-s.osy[i-1]>=.799))))return false;
      if(s.rady.some(r=>!Number.isFinite(r?.y)||!Number.isFinite(r.vyska)||
          !pole(r.osy,128)||!r.osy.every(x=>s.osy.includes(x))))return false;
    }
  }
  for(const a of q.porost){
    if(a?.koruna3d!=null&&!overKorunu(a.koruna3d) ||
      a?.podrost!=null&&typeof a.podrost!=='boolean'||a?.vrstva!=null&&typeof a.vrstva!=='boolean')return false;
    if(!ok(a)||!['strom','ker','plot'].includes(a.druh)||![a.x,a.z,a.vyska,a.polomer,a.od].every(Number.isFinite)||
       Math.hypot(a.x,a.z)>250 || !(a.vyska>a.od&&a.od>=0&&a.vyska<=70&&a.polomer>0&&a.polomer<=12)||
       a.delka!=null && !(Number.isFinite(a.delka)&&a.delka>0&&a.delka<80&&Number.isFinite(a.uhel)))return false;
  }
  return q.volno.every(t=>pole(t,2)&&Number.isSafeInteger(t[0])&&Math.abs(t[0])<9000000&&dukaz(t[1]));
}

// Hrany jsou vztažené k počátku a směru konkrétní zdi. I při téměř
// shodném těžišti musíme odmítnout přestavěný nebo přeznačený půdorys.
export function pripojDlazdici(data,profil,q){
  if(!overDlazdici(q) || !poloha(data.origin) || Math.hypot(...zMapy(data.origin,q.origin))>145)return false;
  const mistni=(x,z)=>zMapy(data.origin,doMapy(q.origin,x,z));
  const sn=profil.snimky??={};
  let zmeny=0;
  for(const d of q.domy){
    const p=d.p.map(([x,z])=>mistni(x,z));
    const shoda=data.buildings.filter(b=>!b.spodek && !b.kamen && b.p.length===p.length &&
      b.p.every(([x,z],i)=>Math.hypot(x-p[i][0],z-p[i][1])<.24));
    if(shoda.length!==1)continue;
    const b=shoda[0];
    for(const s of d.steny){
      const f=b.fotosteny??=[];
      if(f.length>=4 || f.some(a=>a.hrana===s.hrana))continue;
      f.push(s);zmeny++;
    }
    if(d.silueta && lzeOdhadnout(b)){
      if(d.silueta.strecha && !b.tvar && !b.vyskaStrechy){
        b.tvar='gabled';b.vyskaStrechy=d.silueta.strecha;
      }
      b.h=d.silueta.h;b.fotoVyska=true;b.silueta=d.silueta;sn.vysky=(sn.vysky||0)+1;zmeny++;
    }
    if(!b.fotoPatra && !b.levels && !b.rsoPatra && !b.rodic && !b.rodicTyp &&
       d.h===b.h && Number.isInteger(d.patra) && d.patra>=2 && d.patra<=16 &&
       (!b.rozsahPater || d.patra>=b.rozsahPater[0] && d.patra<=b.rozsahPater[1]) &&
       d.steny.some(s=>b.fotosteny.includes(s)))b.fotoPatra=d.patra;
  }
  const f=data.fotoPorost??{objekty:[],volno:new Map()};
  for(const a of q.porost){
    const [x,z]=mistni(a.x,a.z);
    const k=Math.round(x/2)*65536+Math.round(z/2);
    if(f.volno.has(k) || f.objekty.some(b=>Math.hypot(x-b.x,z-b.z)<Math.max(1.2,(a.polomer+b.polomer)*.74)))continue;
    f.objekty.push({...a,x,z});zmeny++;
  }
  for(const [k,ids] of q.volno){
    const i=Math.round(k/65536);
    const [x,z]=mistni(2*i,2*(k-i*65536));
    const novy=Math.round(x/2)*65536+Math.round(z/2);
    if(f.volno.has(novy)||f.objekty.some(b=>Math.hypot(x-b.x,z-b.z)<b.polomer+1.5))continue;
    f.volno.set(novy,ids);zmeny++;
  }
  if(!zmeny)return false;
  sn.prameny=[...new Map([...(sn.prameny||[]),...q.prameny].map(p=>[p.id,p])).values()];
  sn.fasady??=0;
  sn.fotodomy=souhrnDomu(data.buildings.filter(b=>b.fotosteny?.length||b.silueta));
  if(f.objekty.length||f.volno.size){
    data.fotoPorost=f;
    const v=sn.fotovegetace??={pohledy:q.prameny.length};
    v.volno=f.volno.size;souhrnPorostu(v,f.objekty);
  }
  sn.predpocet=true;
  return true;
}

export async function nactiDlazdici(bod){
  let nej,vzd=145;
  for(const [origin,jmeno] of katalog){
    if(!poloha(origin)||!/^[-a-z0-9_]+\.json$/.test(jmeno))continue;
    const d=Math.hypot(...zMapy(bod,origin));
    if(d<vzd){nej=jmeno;vzd=d}
  }
  if(!nej)return;
  const ac=new AbortController(),cas=setTimeout(()=>ac.abort(),1200);
  try{
    const u=new URL('../../data/fotometrie/'+nej,import.meta.url);
    u.search=new URL(import.meta.url).search;
    const b=await nacti(u,ac.signal,384000,'application/json');
    return JSON.parse(await b.text());
  }catch{return}
  finally{clearTimeout(cas)}
}
