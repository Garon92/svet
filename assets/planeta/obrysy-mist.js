// Jediný objekt může mít v OSM půdorys i desítky výškových dílů.
// Tenké vodorovné řezy okružní konstrukce nevykreslujeme jako byty.
import { meze, vBudove, omez } from './prostor.js?v=fadfaa62';
import { plocha } from './zastavba.js?v=fadfaa62';
import { osy } from './sport.js?v=fadfaa62';

const vlastni=new Set(['kolo','kolotoc','benzin','majak','stanek','volnyPad','atrakce']);
const vzd=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const jednoducha=b=>!b.diry?.length && !b.obchody?.length && !(b.levels>1) && !(b.rsoPatra>1) &&
   (!b.typ || ['building','yes','attraction','fuel','kiosk','roof','lighthouse','tower','canopy','shed','service'].includes(b.typ));

function podobaKola(m,pole){
  const jiste=m.druh==='kolo';
  // Bez označení druhu atrakce musí být v mapě alespoň šest nadzemních
  // dílů a dlouhý tenký řez přibližně v polovině výšky nad stejným bodem.
  const vzduchem=pole.filter(q=>q.b.spodek>4 && q.b.h-q.b.spodek<7 && q.b.h<270);
  let a=m.p?.length<180?osy(m.p):undefined;
  if(!a || a.l<7 || a.l<a.w*2){
    let rez;
    for(const q of vzduchem){
      if(vzd(q,m)>9 || q.m2<12 || q.b.p.length>64)continue;
      const r=osy(q.b.p);
      if(!r || r.l<17 || r.l<r.w*3.1 || r.l<q.b.h*1.35 || r.l>q.b.h*2.35)continue;
      if(!rez || r.l>rez.l)rez=r;
    }
    if(!jiste && (!rez || vzduchem.length<6 || !vzduchem.some(q=>vzd(q,m)<10 && q.b.h>rez.l*.9)))return;
    if(rez)a=rez;
  }
  if(!jiste)m.odhad=true;
  const h=m.h ?? (a?.l>=8?a.l*1.067:27);
  if(h<6 || h>265)return;
  m.druh='kolo';m.vyska=h;
  const smer=(m.smer||0)*Math.PI/180;
  const prumer=a && a.l>.65*h && a.l<1.12*h?a.l:h*.932;
  const l=Math.min(prumer,.953*h);
  Object.assign(m,{l,w:omez(a?.w||h*.078,1.15,.18*h),dx:a?.dx??Math.cos(smer),dz:a?.dz??Math.sin(smer)});
  return true;
}

export function rozlisObrysy(data){
  const mista=data.mista?.filter(m=>vlastni.has(m.druh));
  if(!mista?.length)return;
  const domy=data.buildings, nahradit=new Set(),sit=new Map(),klic=(x,z)=>Math.floor(x/48)*256+Math.floor(z/48);
  for(const b of domy){
    if(b.p.length>240 || b.diry?.length)continue;
    const {x0,z0,x1,z1}=meze(b.p),x=(x0+x1)/2,z=(z0+z1)/2;
    const k=klic(x,z);
    if(!sit.has(k))sit.set(k,[]);
    sit.get(k).push({b,x,z,m2:plocha(b.p)});
  }
  const kola=mista.filter(m=>m.druh==='kolo');
  for(const m of mista){
    const k=klic(m.x,m.z);
    const pole=[];
    const r=m.druh==='kolo'?3:1;
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
      const skupina=sit.get(k+i*256+j);
      if(skupina)for(const v of skupina)if(!nahradit.has(v.b))pole.push(v);
    }
    if(['kolo','atrakce'].includes(m.druh)){
      if(m.druh==='atrakce' && kola.some(a=>vzd(m,a)<20))continue;
      if(!podobaKola(m,pole))continue;
      for(const {b,x,z} of pole){
        // Některá kola mají jediný vysoký obrys označený přímo jako
        // atrakce. Nenahrazujeme budovu s patry, ani jinou atrakci vedle.
        if(!b.spodek && b.typ==='attraction' && !b.levels && !b.rsoPatra && !b.obchody?.length &&
           m.h>8 && Math.abs(m.h-b.h)<1.2 && Math.hypot(x-m.x,z-m.z)<3 &&
           vBudove(b,m.x,m.z) && plocha(b.p)<m.l*m.w*1.3){
          nahradit.add(b);continue;
        }
        if(!b.spodek || b.h>m.vyska+5 || b.spodek<.32 || b.h-b.spodek>Math.max(10,.14*m.vyska) || b.levels>1)continue;
        // Šikmá opěra v některých modelech představuje řadu posunutých
        // kostiček. Odebereme jen drobné články v pásu od osy k patě.
        const u=Math.abs((x-m.x)*m.dx+(z-m.z)*m.dz),v=Math.abs((z-m.z)*m.dx-(x-m.x)*m.dz);
        const hladina=(b.h+b.spodek)*.5/m.vyska;
        if(m.vyska>80 && b.h-b.spodek<=5 && plocha(b.p)<15 && u<m.l*.13+2 && v<m.l*.34 &&
           hladina<.57 && Math.abs(v/m.l-(1-hladina*1.96)*.26)<.067){
          nahradit.add(b);continue;
        }
        if(m.vyska>80 && u<2 && v<.16*m.l && Math.abs(hladina-.5)<.023 && plocha(b.p)<40){
          nahradit.add(b);continue;
        }
        if(!b.p.every(([u,v])=>Math.abs((u-m.x)*m.dx+(v-m.z)*m.dz)<m.l*.53+1 &&
          Math.abs((v-m.z)*m.dx-(u-m.x)*m.dz)<m.w*.9+2))continue;
        if(Math.hypot(x-m.x,z-m.z)<m.l*.62)nahradit.add(b);
      }
      continue;
    }
    let nej,nejCena=Infinity;
    for(const q of pole){
      const {b,m2}=q;
      if(!jednoducha(b))continue;
      const d=vzd(m,q);
      if(d>20 || m2>1250)continue;
      const obsahuje=vBudove(b,m.x,m.z);
      if(m.druh==='majak' && (!obsahuje || m2>205 || b.h>115))continue;
      if(m.druh==='stanek' && (!obsahuje || m2>24 || b.h>5.5))continue;
      if(m.druh==='kolotoc' && (!obsahuje || m2>340 || b.h>10))continue;
      if(m.druh==='volnyPad' && (!obsahuje || m2>100)) continue;
      if(m.druh==='benzin'){
        if(m2<26 || b.h>(b.dmp && b.sklonDmp<.8?13:10) || b.h<2 || !obsahuje && !['roof','canopy','fuel'].includes(b.typ))continue;
        if(!obsahuje && m.p && !vBudove(m,q.x,q.z))continue;
      }
      const cena=d+(obsahuje?0:8);
      if(cena<nejCena){nej=q;nejCena=cena;}
    }
    if(nej){
      const a=osy(nej.b.p);
      if(!a || a.w<1.1)continue;
      if(m.druh==='benzin' && (a.w<4 || a.l>53 || a.w>28))continue;
      Object.assign(m,a);
      m.vyska=m.h ?? (nej.b.h!==5 && nej.b.h>=2?nej.b.h:undefined);
      m.pudorys=true;
      nahradit.add(nej.b);
      if(m.druh==='majak' || m.druh==='volnyPad'){
        for(const q of pole)if(q.b.spodek && q.m2<nej.m2*2 && vzd(q,m)<a.w*.55 && q.b.h<(m.vyska||65)+4)nahradit.add(q.b);
      }
    }
  }
  if(nahradit.size){
    let i=0;
    for(const b of domy)if(!nahradit.has(b))domy[i++]=b;
    domy.length=i;
  }
  if(data.meta)data.meta.dilyAtrakci=nahradit.size;
}
