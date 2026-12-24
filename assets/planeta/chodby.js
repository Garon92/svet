// Lomené a rozvětvené průchody. Na chodbu do dvora za roh nebo na pasáž se třemi vchody
// jeden rovný řez nestačí. Skládá se proto z pruhů, které se uvnitř domu překrývají,
// a stěny se kreslí jen tam, kde do nich neústí jiný pruh.
import { omez, vBudove, podhled } from './prostor.js?v=0e2b0245';
import { prekryv } from './rez-pruchodu.js?v=0e2b0245';
import { zed } from './ucel.js?v=0e2b0245';

const NEJVIC=16, KROK=.45;
const plne=new Set([zed.zvonice,zed.pavilon,zed.podstavec,zed.sloup,zed.vetrani,zed.silo,zed.sport]);

// Drobná vychýlení se srovnají, skutečné lomy zůstanou.
export function narovnej(p,mez=.38) {
  if(p.length<3) return p;
  const [x,z]=p[0], [u,v]=p.at(-1), L=Math.hypot(u-x,v-z) || 1;
  let nej=mez, k=0;
  for(let i=1;i<p.length-1;i++) {
    const o=Math.abs((p[i][0]-x)*(v-z)-(p[i][1]-z)*(u-x))/L;
    if(o>nej || L<.5) { nej=o; k=i; }
  }
  return k ? [...narovnej(p.slice(0,k+1),mez).slice(0,-1),...narovnej(p.slice(k),mez)] : [p[0],p.at(-1)];
}

// Kde osa protne obrys domu nebo dvora.
function pruseciky(d,x,z,dx,dz) {
  const v=[];
  for(const p of [d.p,...(d.diry || [])]) for(let i=0,j=p.length-1;i<p.length;j=i++) {
    const a=(p[j][1]-z)*dx-(p[j][0]-x)*dz, b=(p[i][1]-z)*dx-(p[i][0]-x)*dz;
    if((a>0)===(b>0)) continue;
    const s=(p[j][0]-x)*dx+(p[j][1]-z)*dz, t=(p[i][0]-x)*dx+(p[i][1]-z)*dz;
    v.push(s+(t-s)*a/(a-b));
  }
  return v.sort((a,b)=>a-b);
}

// Po obou stranách má zůstat zeď. Úzký dům dostane užší chodbu nebo chodbu kousek vedle osy.
function misto(d,x,z,dx,dz,od,doK,r0) {
  let nej;
  const n=Math.max(1,Math.ceil((doK-od)/1.1));
  for(const q of [0,.3,-.3,.6,-.6,.9,-.9]) for(let r=r0;r>=.82;r-=.14) {
    if(nej && r-.6*Math.abs(q)<=nej.cena) break;
    let ven=0;
    for(let i=0;i<=n;i++) for(const k of [q-r-.26,q+r+.26]) {
      const t=od+(doK-od)*i/n;
      if(!vBudove(d,x+t*dx-k*dz,z+t*dz+k*dx)) ven++;
    }
    if(ven<=.13*(2*n+2)) { nej={q,r,cena:r-.6*Math.abs(q)}; break; }
  }
  return nej;
}

function pruhy(d,cesta,r0) {
  const p=narovnej(cesta.p), ven=[];
  for(let i=1;i<p.length;i++) {
    const [x,z]=p[i-1], L=Math.hypot(p[i][0]-x,p[i][1]-z);
    if(L<.05) continue;
    const dx=(p[i][0]-x)/L, dz=(p[i][1]-z)/L, t=pruseciky(d,x,z,dx,dz);
    for(let j=1;j<t.length;j+=2) {
      const a=t[j-1], b=t[j];
      if(Math.min(b,L)-Math.max(a,0)<.12) continue;
      // Obrys domu z dlaždic bývá proti průchodu posunutý. Konec těsně za fasádou k ní dotáhneme.
      const zacatek=a>-.6 || i===1 && a>-2.6, konec=b<L+.6 || i===p.length-1 && b<L+2.6;
      const m=misto(d,x,z,dx,dz,Math.max(a,0)+.35,Math.min(b,L)-.35,r0);
      if(!m) return [];
      const {q,r}=m;
      const od=zacatek ? a : Math.max(a+.3,i===1 ? -.45 : -r), doK=konec ? b : Math.min(b-.3,L+(i===p.length-1 ? .45 : r));
      const pred=zacatek ? Math.min(1,j>1 ? (a-t[j-2])*.5 : 1) : 0, za=konec ? Math.min(1,j+1<t.length ? (t[j+1]-b)*.5 : 1) : 0;
      ven.push({x:x-q*dz,z:z+q*dx,nx:-dz,nz:dx,r,oblouk:0,primo:true,s0:-doK-za,s1:-od+pred,
        od:zacatek || konec ? od : 0,doK:zacatek || konec ? doK : 0,usti:zacatek ? 'od' : konec ? 'doK' : ''});
    }
  }
  return ven;
}

const projde=(d,x,z,y)=>d.podchod && (!d.pruchod || podhled(d,x,z)>=y+1.95);

// Které domy cestě ještě stojí v cestě.
function prekazky(cesta,domy,teren) {
  const x=cesta.p.map(q=>q[0]), z=cesta.p.map(q=>q[1]);
  const x0=Math.min(...x), x1=Math.max(...x), z0=Math.min(...z), z1=Math.max(...z), v=[];
  for(const d of domy) {
    if(x0>d.x1 || x1<d.x0 || z0>d.z1 || z1<d.z0) continue;
    let uvnitr=0, stoji=0;
    for(let i=1;i<cesta.p.length;i++) {
      const [a,b]=cesta.p[i-1], l=Math.hypot(cesta.p[i][0]-a,cesta.p[i][1]-b);
      for(let s=KROK/2;s<l;s+=KROK) {
        const u=a+(cesta.p[i][0]-a)*s/l, w=b+(cesta.p[i][1]-b)*s/l;
        if(!vBudove(d,u,w)) continue;
        uvnitr++;
        if(!projde(d,u,w,teren(u,w))) stoji++;
      }
    }
    if(stoji>1 && stoji>.08*uvnitr) v.push(d);
  }
  return v;
}

// Otevře průchody, na které nestačil rovný řez. Vrací cesty, které se podařilo otevřít.
export function chodby(domy,cesty,teren) {
  const podle=new Map(), hotove=new Map();
  for(const c of cesty) {
    if(c.zakaz || c.bezPesich || !(c.w>0) || c.p.length<2) continue;
    for(const d of prekazky(c,domy,teren)) {
      if(d.zidka || d.stadion || d.sklenik || d.clanek || plne.has(d.zed) || d.podchod && !d.pruchod) continue;
      if(podle.has(d)) podle.get(d).push(c); else podle.set(d,[c]);
    }
  }
  for(const [d,seznam] of podle) {
    const stare=d.pruchod ? [d.pruchod,...(d.pruchod.dalsi || [])] : [];
    // Klenutou bránu věže kvůli další cestě nerozbijeme.
    if(stare.some(o=>o.oblouk) && [zed.vez,zed.hradba,zed.oblouk].includes(d.zed)) continue;
    const patro=d.vyska/(d.patra || Math.max(1,Math.round(d.vyska/3.1)));
    let nove=[], strop=d.pruchod ? d.min : -Infinity;
    for(const c of [...seznam].sort((a,b)=>b.w-a.w)) {
      let max=-Infinity;
      for(const [x,z] of c.p) if(vBudove(d,x,z)) max=Math.max(max,teren(x,z));
      if(max===-Infinity) max=teren((c.p[0][0]+c.p.at(-1)[0])/2,(c.p[0][1]+c.p.at(-1)[1])/2);
      const vrchol=Math.min(d.y-.55,max+omez(patro,c.trida==='service' ? 3.16 : 2.71,3.8));
      if(max<.1 || vrchol-max<2.4 || d.hrad && d.y-vrchol<2.6) continue;
      // Podlaží mají v domě jeden strop. Chodbu o víc než patro výš nebo níž vynecháme.
      if(strop>-Infinity && Math.abs(vrchol-strop)>3.4) continue;
      const v=pruhy(d,c,omez(c.w*.59,c.trida==='service' ? 1.26 : 1.04,Math.min(2.55,(vrchol-max-1.6)*1.23+.2)));
      if(!v.length || stare.length+nove.length+v.length>NEJVIC) continue;
      nove.push(...v.map(o=>({...o,cesta:c})));
      strop=Math.max(strop,vrchol);
    }
    if(!nove.length) continue;
    // Chodba musí někudy ven. Pruhy bez spojení s ulicí nebo dvorem zahodíme.
    const vse=[...stare.map(o=>o.s0!=null ? o : {...o,s0:-(o.doK ?? 0)-1.5,s1:-(o.od ?? 0)+1.5}),...nove];
    const venku=new Set(vse.flatMap((o,i)=>i<stare.length || o.usti ? [i] : []));
    for(let zmena=true;zmena;) {
      zmena=false;
      vse.forEach((o,i)=>{ if(!venku.has(i) && [...venku].some(j=>prekryv(vse[j],o,-.12))) { venku.add(i); zmena=true; } });
    }
    nove=nove.filter((o,i)=>venku.has(i+stare.length));
    if(!nove.length || d.y-strop<.5) continue;
    const pata=d.pruchod?.pata ?? d.min;
    const pruhyDomu=[...stare.map((o,i)=>({...vse[i],oblouk:0,dalsi:undefined})),...nove.map(({cesta:c,usti,...o})=>{
      hotove.set(c,Math.max(hotove.get(c) || 0,2*o.r));
      return {...o,pata,...(usti ? {usti} : {})};
    })];
    d.pruchod={...pruhyDomu[0],pata,dalsi:pruhyDomu.slice(1),chodba:true};
    if(!d.pruchod.dalsi.length) delete d.pruchod.dalsi;
    d.min=Math.max(d.min,strop);
    d.podchod=true;
  }
  return hotove;
}
