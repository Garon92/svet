import { meze, uvnitr, zMapy } from './prostor.js?v=5cbaaea8';

// Dlouhá zeď plavební komory mívá jen building=yes a výšku.
// Samotná blízkost řeky nebo typ střechy pro přeznačení domu nestačí.
function zdiKomory(a,stavby) {
  for(const b of stavby) {
    if(b.levels || b.pruceli || b.spodek || b.h>10 || b.typ && !['yes','service','building','unclassified'].includes(b.typ)) continue;
    const r=meze(b.p), d=Math.hypot(r.x1-r.x0,r.z1-r.z0);
    if(d<70 || d>530) continue;
    let okraj=Infinity, obsah=0;
    for(let i=0,j=b.p.length-1;i<b.p.length;j=i++) {
      const [x,z]=b.p[i],[u,v]=b.p[j], delka=(u-x)**2+(v-z)**2;
      obsah+=(x*v-z*u);
      for(const [a0,b0] of [a.a,a.b]) {
        const f=Math.min(1,Math.max(0,((a0-x)*(u-x)+(b0-z)*(v-z))/(delka||1)));
        okraj=Math.min(okraj,Math.hypot(x+(u-x)*f-a0,z+(v-z)*f-b0));
      }
    }
    if(okraj<4 && Math.abs(obsah)<d*14) b.typ='retaining_wall';
  }
}

const vzd = ([x,z],[a,b]) => Math.hypot(a-x,b-z);

// Samotná voda pod cestou nestačí. K doplnění chybějícího příznaku
// vyžadujeme mapový obrys mostu ve směru téměř celé krátké trasy.
export function urciPrechody(trasy,plochy) {
  if(!plochy?.length) return;
  const tvary = plochy.map(p => ({p,...meze(p)}));
  for (const t of trasy) {
    if(t.most || t.p.length<2 || t.trida!=='path' && !t.koleje) continue;
    const a=t.p[0], b=t.p.at(-1), d=vzd(a,b);
    if(d<5 || d>320) continue;
    const x=(a[0]+b[0])/2, z=(a[1]+b[1])/2;
    for(const o of tvary) {
      if(x<o.x0 || x>o.x1 || z<o.z0 || z>o.z1) continue;
      const delka=Math.hypot(o.x1-o.x0,o.z1-o.z0);
      if(d<delka*.68 || d>delka*1.16) continue;
      if([.09,.3,.5,.7,.91].every(f=>uvnitr(o.p,a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f))) {
        t.most=true; t.zObrysu=true;
        break;
      }
    }
  }
}

function osa(t,teren) {
  const a=t.p[0], b=t.p.at(-1), d=vzd(a,b);
  if(d<18) return;
  let delka=0, voda=0;
  for(let i=1;i<t.p.length;i++){
    const usek=vzd(t.p[i],t.p[i-1]);
    delka+=usek;
    if(teren(...t.p[i])<=0) voda+=usek;
  }
  if(delka>d*1.023) return;
  return {a,b,t,d,delka,voda,x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,ux:(b[0]-a[0])/d,uz:(b[1]-a[1])/d};
}

// Souběžné osy na témže mostě musí mít shodné nástupy, délku i směr.
function soubeh(a,b,mez) {
  if(a===b || Math.abs(a.d-b.d)>6 || Math.abs(a.x-b.x)>mez || Math.abs(a.z-b.z)>mez) return;
  if(Math.abs(a.ux*b.uz-a.uz*b.ux)*a.d>2.5) return;
  const k=(b.x-a.x)*a.uz-(b.z-a.z)*a.ux;
  if(Math.abs(k)>mez || Math.abs(k)<1.9 || Math.abs((b.x-a.x)*a.ux+(b.z-a.z)*a.uz)>4) return;
  return k;
}

function sjednot(a,b) {
  const p=a.t.niveleta, q=b.t.niveleta;
  const zpet=a.ux*b.ux+a.uz*b.uz<0;
  const od=Math.max(p[0],zpet?q.at(-1):q[0]), dojezd=Math.max(p.at(-1),zpet?q[0]:q.at(-1));
  const vyska=Math.max(...p,...q);
  for(const [osa,zmena] of [[a,false],[b,zpet]]) {
    let s=0;
    for(let i=0;i<osa.t.p.length;i++) {
      if(i) s+=vzd(osa.t.p[i-1],osa.t.p[i]);
      const f=zmena ? 1-s/osa.delka : s/osa.delka;
      const line=od+(dojezd-od)*f;
      const zvedni=Math.min(1,Math.min(f,1-f)*3.2);
      osa.t.niveleta[i]=line+Math.min(vyska-line,.019*osa.d)*zvedni;
    }
  }
}

function stavidla(a,stavby) {
  if(!a.t.zakaz || a.t.trida!=='path' || a.voda<a.d*.48) return;
  const pilire=[];
  for(const b of stavby) {
    if(b.levels || b.pruceli || b.spodek || b.h>13 || b.p.length>20) continue;
    const r=meze(b.p), x=(r.x0+r.x1)/2-a.x, z=(r.z0+r.z1)/2-a.z;
    if(Math.abs(x*a.ux+z*a.uz)>a.d/2 || Math.abs(x*a.uz-z*a.ux)>5.5) continue;
    if(Math.max(r.x1-r.x0,r.z1-r.z0)<20) pilire.push(b);
  }
  if(pilire.length<2) return;
  a.t.jez=true;
  zdiKomory(a,stavby);
  for(const b of pilire) {
    b.typ='dam'; b.tvar='flat'; b.material='concrete';
    b.omitka=0xa59c8b;
  }
}

export function mostniPole(trasy,teren,origin,stavby=[]) {
  const osy=trasy.filter(t=>t.niveleta).map(t=>osa(t,teren)).filter(Boolean);
  const trat=osy.filter(a=>a.t.koleje);
  for(const a of trat) {
    const t=a.t;
    t.prihrada=a.d>43 && a.voda>18;
    if(t.druhaKolej) continue;
    for(const b of trat) {
      if(b.t.druhaKolej) continue;
      const k=soubeh(a,b,5.35);
      if(!k || Math.abs(k)<3.05) continue;
      t.druhaKolej=k;
      b.t.druhaKolej=soubeh(b,a,5.35);
      t.w=b.t.w=Math.min(4.9,Math.abs(k)+.08);
      sjednot(a,b);
      break;
    }
  }
  for(const a of osy) {
    const t=a.t;
    if(t.trida!=='path') continue;
    stavidla(a,stavby);
    const kolej=trat.find(b=>soubeh(a,b,5.1));
    if(kolej) {
      sjednot(kolej,a);
      t.priTrati=true;
      if(!t.sirkaZMapy) t.w=Math.min(3.2,Math.max(1.65,2*Math.abs(soubeh(a,kolej,5.1))-kolej.t.w-.13));
      continue;
    }
    if(t.w>5 && t.podtrida==='pedestrian' && a.voda>16 && a.d>30) {
      t.klenba=true;
      continue;
    }
    if(t.zakaz || t.podtrida!=='cycleway' || a.voda<75 || a.d<150 || a.d>430 || a.voda<a.d*.3 ||
       osy.some(b=>soubeh(a,b,20)) || Math.max(...a.a.map(Math.abs),...a.b.map(Math.abs))>1275) continue;
    // Šířka a rozpětí lávky se obvykle v dlaždici neuvádějí.
    // Pro známou konstrukci použijeme zveřejněné rozměry (viz dokumentace).
    const grado=origin && vzd(zMapy(origin,[14.75827,50.17046]),[a.x,a.z])<22 && a.d>228 && a.d<290;
    if(!t.sirkaZMapy && !t.podleObrysu) t.w=grado ? 3.5 : 3.1;
    const pole=grado ? 156 : Math.min(a.delka*.7,Math.max(a.delka*.5,a.voda+12));
    t.zavesy={delka:a.delka, pole, vyska:grado ? 30 : Math.min(37,pole*.18)};
  }
}
