import { velkaRozpeti } from './visute.js?v=816e3846';
import { meze, uvnitr } from './prostor.js?v=816e3846';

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

function osa(t,teren,hloubka) {
  const a=t.p[0], b=t.p.at(-1), d=vzd(a,b);
  if(d<18) return;
  let delka=0, voda=0;
  for(let i=1;i<t.p.length;i++){
    const usek=vzd(t.p[i],t.p[i-1]);
    delka+=usek;
    if(teren(...t.p[i])<=0 || hloubka?.(...t.p[i])>0) voda+=usek;
  }
  if(delka>d*1.023) return;
  return {a,b,t,d,delka,voda,x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,ux:(b[0]-a[0])/d,uz:(b[1]-a[1])/d};
}

// Souběžné osy na témže mostě musí mít shodné nástupy, délku i směr.
function soubeh(a,b,mez) {
  if(a===b || (a.t.vrstva??1)!==(b.t.vrstva??1) || Math.abs(a.d-b.d)>6 || Math.abs(a.x-b.x)>mez || Math.abs(a.z-b.z)>mez) return;
  if(Math.abs(a.ux*b.uz-a.uz*b.ux)*a.d>2.5) return;
  const k=(b.x-a.x)*a.uz-(b.z-a.z)*a.ux;
  if(Math.abs(k)>mez || Math.abs(k)<1.9 || Math.abs((b.x-a.x)*a.ux+(b.z-a.z)*a.uz)>4) return;
  return k;
}

// Přeneseme řešenou niveletu, včetně průjezdné výšky nad dolní
// cestou. Volné konce nesmí odskočit ani na švu mapových dlaždic.
function prenes(a,b,teren,spolecne) {
  const p=a.t.niveleta, q=b.t.niveleta;
  const zpet=a.ux*b.ux+a.uz*b.uz<0;
  let s=0,j=1,zac=0;
  for(let i=0;i<q.length;i++) {
    const k=zpet?q.length-1-i:i;
    if(i)s+=vzd(b.t.p[k],b.t.p[k+(zpet?1:-1)]);
    const d=s*a.delka/b.delka;
    while(j<p.length-1 && zac+vzd(a.t.p[j-1],a.t.p[j])<d) {
      zac+=vzd(a.t.p[j-1],a.t.p[j]);
      j++;
    }
    const delka=vzd(a.t.p[j-1],a.t.p[j]);
    const cil=p[j-1]+(p[j]-p[j-1])*Math.min(1,(d-zac)/Math.max(.0001,delka));
    const u=cil-q[k];
    if(!k || k===q.length-1 || spolecne && u<=0)continue;
    // Při výrazném výškovém rozdílu může jít o samostatná tělesa.
    if(!a.t.koleje && Math.abs(u)>2.6)continue;
    const posun=Math.min(1,Math.min(s,b.delka-s)/Math.max(.01,Math.abs(u)*19));
    q[k]=Math.max(teren(...b.t.p[k]),q[k]+posun*u);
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

export function mostniPole(trasy,teren,stavby=[],hloubka) {
  const osy=trasy.filter(t=>t.niveleta).map(t=>osa(t,teren,hloubka)).filter(Boolean);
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
      prenes(a,b,teren,true);
      prenes(b,a,teren,true);
      break;
    }
  }
  for(const a of osy) {
    const t=a.t;
    if(t.trida!=='path') continue;
    stavidla(a,stavby);
    const kolej=trat.find(b=>soubeh(a,b,5.1));
    if(kolej) {
      prenes(kolej,a,teren,false);
      t.priTrati=true;
      if(!t.sirkaZMapy) t.w=Math.min(3.2,Math.max(1.65,2*Math.abs(soubeh(a,kolej,5.1))-kolej.t.w-.13));
      continue;
    }
    const vozovka=osy.find(b=>!b.t.koleje && b.t.trida!=='path' && soubeh(a,b,(t.w+b.t.w)/2+2.2));
    if(vozovka) {
      prenes(vozovka,a,teren,false);
      continue;
    }
    if(t.w>5 && t.podtrida==='pedestrian' && a.voda>16 && a.d>30) {
      t.klenba=true;
      continue;
    }
    if(t.zakaz || !['cycleway','footway','pedestrian'].includes(t.podtrida) || a.voda<75 || a.d<150 || a.d>430 || a.voda<a.d*.3 ||
       osy.some(b=>soubeh(a,b,20)) || Math.max(...a.a.map(Math.abs),...a.b.map(Math.abs))>1275) continue;
    // Typ nosné konstrukce dlaždice neobsahuje. Samostatnou dlouhou
    // lávku přes širokou řeku modelujeme podle vody a délky nástupů.
    if(!t.sirkaZMapy && !t.podleObrysu) t.w=t.podtrida==='cycleway' ? 3.4 : 2.6;
    const pole=Math.min(a.delka*.75,Math.max(a.delka*.5,a.voda+12));
    t.zavesy={delka:a.delka, pole, vyska:Math.min(42,pole*.18)};
  }
  return velkaRozpeti(osy,teren,hloubka,stavby);
}
