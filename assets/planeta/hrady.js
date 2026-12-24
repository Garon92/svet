// Hrad nebo zámek bývá v mapě jen půdorys bez výšky a bez střechy. Stál proto ve hře
// jako nízká krabice. Věže ale z obrysu často vyčnívají jako oblouky nebo hranaté
// rohy, takže se dají najít. Výšky, sklony střech a barvy zdí jsou odhad podle kraje.
import { meze, vBudove, omez, generator } from './prostor.js?v=f868bafc';
import { plocha } from './zastavba.js?v=f868bafc';
import { sirkaLodi } from './lode.js?v=f868bafc';
import { japonskeHrady } from './tensu.js?v=f868bafc';

// Městský palác je jeden dům v řadě. Zámek a hrad bývají celý soubor staveb.
const palace=/御殿|宮殿|\bpal[aá][cčtz]|\bpala(is|zz|st)|pałac|палац|дворец|residen[zc]|rezidenc|reședin|\bpa[çcz]os?\b|\bmanor|\bmansion|\bvill?a\b/i;
const zamky=/z[áa]m(ek|ok|eck|ock)|ch[âa]teau(?! fort)|schlo(ss|ß)|\bslott?\b|slottet|kast[ée]ly|kasteel|dvor[ae]c|\bloss\b|rūmai/i;
// Hrad, který je dnes muzeum, má mapa zapsaný jako muzeum (Alcázar v Segovii).
// Jméno musí hradem začínat nebo končit, aby se nechytlo muzeum v podhradí ani
// vyhlídka na hrad. Městské paláce bereme jen královské, ostatní bývají i mrakodrapy.
const hradem=/^(hrad|z[áa]m(ek|ok)|castillo|alc[áa]zar|castello|castel(ul)?|castelo d[aeo]s?|castle of|ch[âa]teau d(e|u|es)|burg|schlo(ss|ß)|kasteel|slot|dvorac|cetatea|palacio real|pal[áa]cio real|palazzo (reale|ducale)|palais (royal|ducal)|pałac królewski|royal palace)(?=[\s,]|$)|[\s-](castle|slott?|kasteel|kast[ée]ly|v[áa]ra|loss|linna|zamek|hrad|z[áa]mek|royal palace)$|[^の]城$|天守閣?$/i;
const vyhlidka=/view|mirador|reflection|\bblick|aussicht|v[ýy]hled|vyhl[íi]dk|&|の眺/i;
// Pevnosti a tvrze, které slovo hrad ve jméně nemají
const pevnosti=/tower of london|steen$|kaiserburg|conciergerie|^hr[áa]dek|pevnost|fortress|fest(ung|ning)|f[æä]stning|citadel|cittadella|ciudadela|fortezza|kreml|кремл|крепост|twierdza|alhambra|alcazaba|\S[\s-]v[áa]r$|budavári palota/i;
// Jméno samo říká, že jde o hrad nebo zámek. Bezejmenný bod může být i radnice s věží.
export const jeHradem=jmeno=>(hradem.test(jmeno || '') || zamky.test(jmeno || '') || pevnosti.test(jmeno || '')) && !palace.test(jmeno) && !vyhlidka.test(jmeno);
export const hradZeJmena=jmeno=>hradem.test(jmeno || '') && !vyhlidka.test(jmeno) ? druhHradu(jmeno) : undefined;
export const druhHradu=jmeno=>palace.test(jmeno || '') ? 'palac' : zamky.test(jmeno || '') ? 'zamek' : 'hrad';

// Výška střechy vůči šířce křídla, barva zdí a krytina. Hrad se sklonem 0 má rovný
// vršek a cimbuří. Kde sklon chybí, rozhodne o střeše obecný odhad jako u domů.
const omitky=[0xe2d7bd,0xd9cbab,0xe6dfcc,0xd3c2a0,0xdccdb8], kamen=[0xb7aa92,0xa99c86,0xc2b69e], cihla=[0xa8593f,0x9c5140,0xb06a4c];
const slohy={
  stred:{hrad:.78,zamek:.56,palac:.42,zdi:omitky},
  sever:{hrad:.8,zamek:.66,palac:.4,zdi:omitky},
  cihly:{hrad:.85,zamek:.62,palac:.42,zdi:cihla,material:'brick'},
  francie:{hrad:.9,zamek:.95,palac:.55,zdi:[0xe6dcc4,0xddd0b4,0xe9e2d0],krytina:'slate'},
  // Na jihu mají obytná křídla nízkou taškovou střechu, věže a hradby cimbuří.
  stredomori:{hrad:.25,zamek:.26,palac:.24,zdi:kamen,material:'stone',zubyVezi:true},
  britanie:{hrad:0,zdi:kamen,material:'stone'},
  suche:{hrad:0,zdi:[0xcfb083,0xc3a070,0xd8bd92],material:'stone'},
  jinde:{zdi:omitky},
};
const cihlove=new Set(['NLD','BEL','DNK','POL','LTU','LVA']);
export function slohHradu({region,stat,odhadJizdy}) {
  // Hrady stojí často u moře a hrubá mapa států tam končí dřív než pevnina.
  stat??=odhadJizdy;
  if(stat==='FRA' || stat==='LUX') return slohy.francie;
  if(stat==='GBR' || stat==='IRL') return slohy.britanie;
  if(cihlove.has(stat)) return slohy.cihly;
  if(stat==='IND' || stat==='PAK') return slohy.suche;
  // Paláce východní a jihovýchodní Asie staví svatyne.js, japonské hrady řeší tensu.js.
  if(region==='vychod' || ['VNM','THA','KHM','LAO','MMR'].includes(stat)) return;
  // V úžinách není jasné, čí břeh to je (Kronborg).
  if(!stat && region==='zapad') return slohy.stred;
  return slohy[region] || slohy.jinde;
}

const nase=new Set(['castle','fortress','palace','museum','tower','attraction','monument','hotel','government','public','manor','historic']);
// Katedrála na Wawelu stojí v hradu, ale zůstane katedrálou.
const upravit=b=>(!b.typ || nase.has(b.typ)) && (!b.rodicTyp || nase.has(b.rodicTyp)) && !b.greenhouse;
// Co z hradu na skále zbylo, vede podrobná mapa jako věž nebo památku.
const zbytky=new Set(['tower','castle','fortress','historic','monument','attraction']);
// Mapa a registr vedou předhradí podle dnešního užití, Bouzov v něm má kancelář a byty.
const uzitkove=new Set(['residential','apartments','house','office','civic','commercial']);

function prvek(b) {
  let obvod=0;
  for(const p of [b.p,...(b.diry || [])]) for(let i=0,j=p.length-1;i<p.length;j=i++) obvod+=Math.hypot(p[i][0]-p[j][0],p[i][1]-p[j][1]);
  const m=meze(b.p), cely=plocha(b.p), m2=cely-(b.diry || []).reduce((s,p)=>s+plocha(p),0);
  return {b,...m,m2,obvod,x:(m.x0+m.x1)/2,z:(m.z0+m.z1)/2,kulatost:4*Math.PI*cely/(obvod*obvod || 1),prumer:Math.sqrt(4*cely/Math.PI)};
}

// Vzdálenost bodu od obrysu
function odObrysu(p,x,z) {
  let d=Infinity;
  for(let i=0,j=p.length-1;i<p.length;j=i++) {
    const [u,v]=p[j], a=p[i][0]-u, b=p[i][1]-v, t=omez(((x-u)*a+(z-v)*b)/(a*a+b*b || 1),0,1);
    d=Math.min(d,(x-u-a*t)**2+(z-v-b*t)**2);
  }
  return Math.sqrt(d);
}
function stojiUSebe(a,b,mezera=2.2) {
  if(a.x0>b.x1+mezera || a.x1<b.x0-mezera || a.z0>b.z1+mezera || a.z1<b.z0-mezera) return false;
  return b.b.p.some(([x,z])=>odObrysu(a.b.p,x,z)<mezera || vBudove(a.b,x,z)) || a.b.p.some(([x,z])=>odObrysu(b.b.p,x,z)<mezera || vBudove(b.b,x,z));
}

// Kruh proložený body metodou nejmenších čtverců
function kruh(body) {
  const n=body.length, sx=body.reduce((s,p)=>s+p[0],0)/n, sz=body.reduce((s,p)=>s+p[1],0)/n;
  let uu=0,vv=0,uv=0,ur=0,vr=0;
  for(const [x,z] of body) { const u=x-sx, v=z-sz, q=u*u+v*v; uu+=u*u; vv+=v*v; uv+=u*v; ur+=u*q; vr+=v*q; }
  const D=2*(uu*vv-uv*uv);
  if(Math.abs(D)<1e-6) return;
  const x=(ur*vv-vr*uv)/D, z=(vr*uu-ur*uv)/D, r=body.reduce((s,p)=>s+Math.hypot(p[0]-sx-x,p[1]-sz-z),0)/n;
  return {x:x+sx,z:z+sz,r,chyba:Math.max(...body.map(p=>Math.abs(Math.hypot(p[0]-sx-x,p[1]-sz-z)-r)))};
}

// Věže, které vyčnívají z obrysu. Prstenec jde tak, že stavba leží po levé ruce,
// vypouklá část proto pokaždé zatáčí doleva. Platí to i pro schodiště ve dvoře.
export function vezeZObrysu(prstenec,dvur,m2,hranate=true) {
  let s=0;
  for(let i=0,j=prstenec.length-1;i<prstenec.length;j=i++) s+=prstenec[j][0]*prstenec[i][1]-prstenec[i][0]*prstenec[j][1];
  const p=(s>0)!==!!dvur ? prstenec : [...prstenec].reverse(), n=p.length, veze=[];
  if(n<8) return veze;
  const v=i=>p[(i%n+n)%n], delka=i=>Math.hypot(v(i+1)[0]-v(i)[0],v(i+1)[1]-v(i)[1]);
  const zatacka=i=>{
    const [a,b,c]=[v(i-1),v(i),v(i+1)], x=b[0]-a[0], z=b[1]-a[1], u=c[0]-b[0], w=c[1]-b[1];
    return Math.atan2(x*w-z*u,x*u+z*w);
  };
  const pouzite=new Set();
  const start=[...p.keys()].find(i=>zatacka(i)<=.05) ?? 0;
  for(let q=0;q<n;q++) {
    const i=start+q;
    if(zatacka(i)<=.05 || pouzite.has((i%n+n)%n)) continue;
    // Oblouk: krátké hrany, každý vrchol zatáčí jen trochu.
    let k=i, uhel=0;
    while(k-i<n-2 && zatacka(k)>.05 && zatacka(k)<1.2 && delka(k)<8.5) { uhel+=zatacka(k); k++; }
    // Krajní vrcholy patří ještě k oblouku, i když se v nich zeď lomí zpátky.
    if(k-i>=3 && uhel>2.2) {
      const body=[]; for(let j=i-1;j<=k;j++) body.push(v(j));
      const o=kruh(body);
      if(o && o.r>=1.7 && o.r<=11 && o.chyba<.14*o.r+.15 && Math.PI*o.r*o.r<.5*m2) {
        const hran=o.r>4 ? 20 : 14;
        veze.push({x:o.x,z:o.z,r:o.r,obla:true,p:Array.from({length:hran},(_,j)=>[o.x+(o.r+.12)*Math.sin(2*Math.PI*j/hran),o.z+(o.r+.12)*Math.cos(2*Math.PI*j/hran)])});
        for(let j=i;j<k;j++) pouzite.add((j%n+n)%n);
        q=k-start;
        continue;
      }
    }
    // Hranatá věž na nároží: tři pravé úhly za sebou a na obou koncích zpětný roh.
    if(!hranate) continue;
    const pravy=j=>Math.abs(zatacka(j)-Math.PI/2)<.27;
    if(zatacka(i-1)<-.6 && pravy(i) && pravy(i+1) && pravy(i+2) && zatacka(i+3)<-.6) {
      const a=delka(i), b=delka(i+1), pred=delka(i-1), za=delka(i+2);
      if(Math.min(a,b)>=3.4 && Math.max(a,b)<=13 && a/b>.62 && a/b<1.6 && Math.min(pred,za)>=.35 && a*b<.22*m2) {
        const [A,B,C]=[v(i),v(i+1),v(i+2)], D=[A[0]+C[0]-B[0],A[1]+C[1]-B[1]];
        const sx=(A[0]+C[0])/2, sz=(A[1]+C[1])/2, m=1+.24/Math.min(a,b);
        veze.push({x:sx,z:sz,r:Math.sqrt(a*b/Math.PI),p:[A,B,C,D].map(([x,z])=>[sx+(x-sx)*m,sz+(z-sz)*m])});
        for(let j=i;j<i+3;j++) pouzite.add((j%n+n)%n);
        q+=2;
      }
    }
  }
  return veze;
}

// Zámecké patro je vyšší než bytové, u vysokých staveb se rozdíl ztratí.
const poPatrech=n=>3.66*n+Math.min(2.5,.65*n);

const okap=b=>b.hradVyska ?? (b.h || 5)-(b.vyskaStrechy || 0);

// Výška zdí po okap. Dlaždice uvádějí buď 5 m jako „nevím“, nebo počet pater krát
// 3,66 m, a to bez střechy. Čtyřmetrový hrad přes půl hektaru je chyba v mapě.
function odhadZdi({b,m2,obvod},druh,hlavni) {
  if(b.vyskaOSM || b.dmp || b.fotoVyska || b.openBuildings || b.modelVysky || b.mereni || b.spodek>0) return;
  const zamek=druh!=='hrad', nevim=!b.h || b.h===5, pater=b.levels || (nevim ? 0 : Math.round(b.h/3.66));
  if(m2/(obvod/2)<2.3) return nevim ? 5.5 : undefined; // samotná hradba
  const nejmin=m2>1500 ? (zamek ? 9 : 12) : m2>700 ? (zamek ? 8.5 : 9.5) : 0;
  if(b.levels || !nevim && b.h===Math.ceil(pater*3.66)) return Math.max(nejmin,poPatrech(omez(pater,1,9)));
  if(!nevim) return b.h<nejmin ? nejmin : undefined;
  const v=m2<60 ? (zamek ? 6 : 7.5) : m2<200 ? (zamek ? 8 : 9.5) : m2<700 ? (zamek ? 11 : 12.5) : zamek ? 13 : 14;
  return !hlavni && m2<260 ? .8*v : v;
}

// Mřížka staveb, aby se u každého bodu neprocházelo celé město
function rejstrik(domy) {
  const bunka=48, bunky=new Map(), prvky=new Map();
  for(const b of domy) {
    const m=meze(b.p);
    for(let i=Math.floor(m.x0/bunka);i<=Math.floor(m.x1/bunka);i++) for(let j=Math.floor(m.z0/bunka);j<=Math.floor(m.z1/bunka);j++) {
      const id=i*4096+j;
      if(bunky.has(id)) bunky.get(id).push(b); else bunky.set(id,[b]);
    }
  }
  return {
    misto:b=>{ if(!prvky.has(b)) prvky.set(b,prvek(b)); return prvky.get(b); },
    kolem(m,o) {
      const v=new Set();
      for(let i=Math.floor((m.x0-o)/bunka);i<=Math.floor((m.x1+o)/bunka);i++)
        for(let j=Math.floor((m.z0-o)/bunka);j<=Math.floor((m.z1+o)/bunka);j++) for(const b of bunky.get(i*4096+j) || []) v.add(b);
      return v;
    },
  };
}

// Stojí stavba na skále nebo vrcholku, který vyčnívá nad okolí?
function naSkale({x,z},teren) {
  let okolo=0;
  for(let i=0;i<8;i++) okolo+=teren(x+30*Math.cos(i*Math.PI/4),z+30*Math.sin(i*Math.PI/4))/8;
  return teren(x,z)-okolo>=5;
}

const vsude=(h,{kolem})=>[...kolem({x0:h.x,x1:h.x,z0:h.z,z1:h.z},130)];
// Hrad stojí o samotě, i když je pod ním vesnice. V husté zástavbě je kolem domů víc.
function oSamote(h,sit) {
  let m2=0;
  for(const b of vsude(h,sit)) { const q=sit.misto(b); if(q.m2<900 && Math.max(Math.abs(q.x-h.x),Math.abs(q.z-h.z))<130) m2+=q.m2; }
  return m2<7450;
}

// Stavba pod bodem v mapě a všechno, co k ní patří
function souborStaveb(h,druh,samota,sit,hotovo,teren) {
  const {misto,kolem}=sit, okoli=vsude(h,sit).filter(b=>!hotovo.has(b) && upravit(b));
  let jadro=h.b ? hotovo.has(h.b) ? [] : [misto(h.b)] : okoli.filter(b=>vBudove(b,h.x,h.z)).map(misto);
  if(!jadro.length && druh!=='palac' && druh!=='zricenina') {
    // Bod hradu bývá i na nádvoří. Vezmeme nejbližší větší stavbu.
    const [vedle]=okoli.map(misto).filter(k=>k.m2>=110).map(k=>[odObrysu(k.b.p,h.x,h.z),k]).filter(([d])=>d<45).sort((a,b)=>a[0]-b[0]);
    if(vedle) jadro=[vedle[1]];
  }
  if(!jadro.length && samota && teren && (druh==='hrad' || druh==='zricenina')) {
    // Z Trosek nebo Házmburku stojí jen věže, každá na své skále. Chalupy pod nimi věžemi nebudou.
    return okoli.map(misto).filter(k=>k.m2>=40 && k.m2<110 && k.kulatost>.7 && (!k.b.typ || zbytky.has(k.b.typ)) && Math.hypot(k.x-h.x,k.z-h.z)<105 && naSkale(k,teren)).map(k=>({...k,zbytek:true}));
  }
  if(!jadro.length) return jadro;
  const rodiny=new Set(jadro.flatMap(({b})=>[b.rodic,b.telo && b.id,b.naTele]).filter(Boolean));
  // O samotě patří k hradu všechno, co se ho dotýká. Ve městě by se tak po řadě
  // domů došlo až na náměstí, proto tam stačí nejbližší přístavby.
  const smi=b=>upravit(b) || samota && uzitkove.has(b.typ) && !b.rodicTyp && !b.greenhouse && misto(b).m2>=600;
  const dosah=samota ? 9 : druh==='hrad' ? 1 : 0, male=jadro.reduce((a,k)=>a+k.m2,0)<700;
  const nejvic=samota ? 260 : 70;
  const najdi=mezera=>{
    const casti=new Map(jadro.map(k=>[k,0])), fronta=[...jadro];
    while(fronta.length && casti.size<=nejvic) {
      const k=fronta.shift(), krok=casti.get(k);
      for(const b of kolem(k,2*mezera)) {
        // Velké předhradí dělí od hradu příkop, na Bouzově šestnáctimetrový.
        const q=misto(b), dal=mezera>5 && q.m2>=600 ? 2*mezera : mezera;
        if(casti.has(q) || hotovo.has(b) || Math.hypot(q.x-h.x,q.z-h.z)>(mezera>5 ? 115 : 140)) continue;
        const rodina=rodiny.has(b.rodic) || rodiny.has(b.naTele), uvnitr=q.m2<.5*k.m2 && vBudove(k.b,q.x,q.z);
        // K městskému paláci patří jen jeho vlastní díly, sousední dům ne.
        if(!rodina && !uvnitr && (druh==='palac' || !smi(b) || krok>=dosah && !nase.has(b.typ) && !(male && !krok && q.m2>=600) || !stojiUSebe(k,q,dal))) continue;
        casti.set(q,rodina || uvnitr || nase.has(b.typ) ? krok : krok+1);
        fronta.push(q);
      }
    }
    // Souvislá řada domů kolem už k hradu nepatří.
    return casti.size>nejvic ? jadro : [...casti.keys()];
  };
  if(!samota || druh!=='hrad') return najdi(2.2);
  // Budovy hradu stojí kolem nádvoří s mezerami, na velké skále i většími (Edinburgh).
  const tesne=najdi(11);
  return tesne.reduce((a,k)=>a+k.m2,0)<900 ? najdi(34) : tesne;
}

// Podnož pod vyšším dílem střechu nemá.
function podVyssim(k,soubor) {
  const v=k.b.h || 5;
  const nad=soubor.filter(q=>q!==k && q.b.h>v+1 && (q.b.spodek || 0)<v+3);
  if(!nad.length) return false;
  let bodu=0, zakryto=0;
  for(let i=0;i<36;i++) {
    const x=k.x0+(i%6+.5)/6*(k.x1-k.x0), z=k.z0+(Math.floor(i/6)+.5)/6*(k.z1-k.z0);
    if(!vBudove(k.b,x,z)) continue;
    bodu++;
    if(nad.some(q=>x>=q.x0 && x<=q.x1 && z>=q.z0 && z<=q.z1 && vBudove(q.b,x,z))) zakryto++;
  }
  return zakryto>.38*bodu;
}

export function upravHrady(domy,profil,hrady,meta,teren) {
  if((profil.stat || profil.odhadJizdy)==='JPN') return japonskeHrady(domy,hrady || [],meta);
  const sloh=slohHradu(profil);
  if(!sloh) return;
  const body=[...(hrady || [])], bezBodu=domy.filter(b=>b.typ==='castle' || b.typ==='palace');
  if(!body.length && !bezBodu.length) return;
  const sit=rejstrik(domy), hotovo=new Set(), nove=[];
  for(const b of bezBodu) {
    const {x,z}=sit.misto(b);
    if(!body.some(q=>vBudove(b,q.x,q.z))) body.push({x,z,hrad:b.typ==='palace' ? 'palac' : 'hrad',b});
  }
  const pocty={hrady:0,strechy:0,veze:0,vysky:0,cimburi:0};
  for(const h of body) {
    // V Gentu, Budapešti nebo Praze vede mapa jako hrad i desítky městských domů. Ve městě
    // proto věříme jen jménu nebo pojmenovanému hradu hned vedle (Bílá věž v Toweru).
    const samota=oSamote(h,sit), dum=h.hrad==='hrad' && !samota && !body.some(q=>q.jmenem && Math.hypot(q.x-h.x,q.z-h.z)<100);
    // Polský zamek je hrad, zámku se tam říká pałac.
    const druh=dum ? 'palac' : h.hrad==='zamek' && (profil.stat || profil.odhadJizdy)==='POL' ? 'hrad' : h.hrad;
    const soubor=souborStaveb(h,druh,samota,sit,hotovo,teren);
    if(!soubor.length) continue;
    for(const {b} of soubor) if(uzitkove.has(b.typ)) b.typ='castle';
    const hlavni=soubor.reduce((a,k)=>k.m2>a.m2 ? k : a), rng=generator('hrad/'+hlavni.b.id), zdi=sloh.zdi[Math.floor(rng()*sloh.zdi.length)];
    const strmost=sloh[druh], sidlo='sidlo/'+hlavni.b.id;
    pocty.hrady++;
    for(const k of soubor) {
      const {b,m2}=k, T=(b.h || 5)-(b.spodek || 0), tenka=m2/(k.obvod/2)<2.3, podnoz=podVyssim(k,soubor);
      hotovo.add(b);
      if(!upravit(b) || b.kamen || b.drik) continue;
      if(druh!=='palac') b.sidlo=sidlo;
      if(druh==='zricenina' || k.zbytek) {
        b.typ??='castle'; b.omitka??=kamen[1]; b.zricenina=true;
        // Na ostré skále se výška z leteckého měření nepovede, vyšly by dva metry.
        if(k.zbytek && T<1.4*k.prumer) { b.hradVyska=omez(2.1*k.prumer,12,22); b.tvar='flat'; delete b.dmp; delete b.sklonDmp; pocty.vysky++; }
        continue;
      }
      // Malý kulatý nebo čtvercový přístavek bez výšky je věž a kouká nad střechu.
      const ctverec=k.kulatost>.74, soused=ctverec && m2<(k.kulatost>.86 ? 190 : 115) && (!b.h || b.h===5) && soubor.find(q=>q.m2>2*m2 && stojiUSebe(q,k));
      const zdivo=druh==='palac' || podnoz && b.h!==5 ? undefined : odhadZdi(k,druh,k===hlavni);
      if(zdivo) { b.hradVyska=soused ? (odhadZdi(soused,druh,soused===hlavni) ?? okap(soused.b))+2.6+.28*k.prumer : zdivo; pocty.vysky++; }
      const vez=m2<520 && ctverec && (soused && zdivo || (b.spodek>0 ? k.prumer<15 && b.h>18 : T>1.35*Math.sqrt(m2) && T>=13));
      b.omitka??=zdi;
      if(sloh.material) b.material??=sloh.material;
      if(tenka) { b.typ='castle'; b.cimburi=true; pocty.cimburi++; continue; }
      if(vez) { b.typ='tower'; b.vezHradu=true; }
      else {
        // Obytná část má okna. Holá zeď zůstane hradbám a zříceninám.
        b.hrad=druh;
        if(druh==='hrad') b.pruceli??={roztec:5.6,sirka:.18,vyska:.28,odhad:true};
      }
      if(podnoz) { b.tvar??='flat'; continue; }
      // Varšavský Palác kultury nebo Palazzo Lombardia jsou mrakodrapy.
      if(druh==='palac' && T>45) continue;
      if(strmost===undefined || b.tvar) continue;
      if(!strmost || vez && sloh.zubyVezi) { b.cimburi=true; b.tvar='flat'; pocty.cimburi++; continue; }
      if(vez) {
        const oble=b.p.length>=6 && k.kulatost>.88;
        b.tvar='pyramidal';
        b.vyskaStrechy=Math.min((oble ? 1.35 : m2>200 ? .7 : 1)*k.prumer*(druh==='palac' ? .7 : 1),b.hradVyska ? 16 : (b.spodek>0 ? .8 : .36)*T);
      } else {
        const sirka=Math.min(sirkaLodi(b.p,m2) || Infinity,3.35*m2/k.obvod), sklon=strmost*(druh==='hrad' && (m2>1500 || b.diry?.length) ? .8 : 1);
        const vyska=Math.min(sklon*Math.min(sirka,17),b.hradVyska ? 11 : .42*T);
        if(!(sirka>3.2 && vyska>=1.2)) continue;
        b.tvar=b.p.length===4 && (T>25 || druh==='hrad' && rng()<.55) ? 'gabled' : 'hipped';
        b.vyskaStrechy=vyska;
      }
      if(sloh.krytina) b.materialStrechy??=sloh.krytina;
      pocty.strechy++;
    }
    if(druh==='palac' || druh==='zricenina' || strmost===undefined) continue;
    // Věže z obrysu dostanou jen stavby, které je v mapě nemají jako vlastní díl.
    for(const k of soubor.sort((a,b)=>okap(b.b)-okap(a.b))) {
      const {b,m2}=k;
      if(m2<140 || b.spodek>0 || !b.hrad) continue;
      const veze=[[b.p,false],...(b.diry || []).map(p=>[p,true])].flatMap(([p,dvur])=>vezeZObrysu(p,dvur,m2)).slice(0,14);
      for(const [i,v] of veze.entries()) {
        if(nove.length>=80 || nove.some(q=>Math.hypot(q.vx-v.x,q.vz-v.z)<.8*(q.vr+v.r)) ||
          soubor.some(q=>q!==k && q.m2<4*Math.PI*v.r*v.r && Math.hypot(q.x-v.x,q.z-v.z)<v.r+1 && (q.b.h>(b.h || 5)+1 || q.b.vezHradu))) continue;
        const spicata=strmost && !sloh.zubyVezi, zed=okap(b)+2.6+.56*v.r, vrch=spicata ? (v.obla ? 2.6 : 1.9)*v.r : 0;
        nove.push({id:`${b.id}/vez${i}`,p:v.p,h:zed+vrch,hradVyska:zed,vx:v.x,vz:v.z,vr:v.r,typ:'tower',vezHradu:true,sidlo,omitka:b.omitka,...(b.rodic ? {rodic:b.rodic} : {}),
          ...(b.barvaStrechy!=null ? {barvaStrechy:b.barvaStrechy} : {}),
          ...(spicata ? {tvar:'pyramidal',vyskaStrechy:vrch,...(sloh.krytina ? {materialStrechy:sloh.krytina} : {})} : {tvar:'flat',cimburi:true})});
        pocty.veze++;
      }
    }
  }
  for(const b of nove) domy.push(b);
  if(meta && pocty.hrady) meta.hrady=pocty;
}
