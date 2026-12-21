// Odhad konstrukce jen u dlouhých přímých tahů vysoko nad souvislou
// vodou. Niveleta a průchodnost jsou nezávislé na tomto vizuálním odhadu.
// Lana ani příčníky není potřeba přenášet mimo pracovní vlákno.
const pruty=new WeakMap();
const hlavni=t=>['motorway','trunk','primary'].includes(t.trida);

export function zaveseni(t,i) {
  return pruty.get(t)?.get(i);
}

// Pylon může být jediný vysoký obrys přes most nebo řada samostatných
// částí dvou krajních sloupů s příčkami. Ověříme oba konce dlouhého
// pole včetně šířky napříč oběma jízdními směry a shody výšek.
function rozpoznejPylony(stavby,rez,podel,bok,min,max) {
  const shluky=[],casti=[];
  for(const b of stavby) {
    if(!b.p?.length || b.p.length>100 || b.levels>2 || b.prodejna ||
       b.typ && !['bridge','tower','bridge_support','yes','building','structure','service'].includes(b.typ))continue;
    const s=b.p.map(podel),stred=(Math.min(...s)+Math.max(...s))*.5;
    if(stred<min-160 || stred>max+160 || Math.max(...s)-Math.min(...s)>46)continue;
    const r=rez(stred);
    if(!r || r.kolik<2)continue;
    const k=b.p.map(bok),l=Math.min(...k),p=Math.max(...k);
    if(l<r.vlevo-19 || p>r.vpravo+19)continue;
    casti.push({b,stred});
    if(!(b.h>=90 && b.h<450 && b.h>r.nad+28))continue;
    let a=shluky.find(a=>Math.abs(a.s-stred)<8);
    if(!a)shluky.push(a={s:stred,l,p,r,h:b.h});
    a.h=Math.max(a.h,b.h);
    a.l=Math.min(a.l,l);a.p=Math.max(a.p,p);
    a.barva??=b.omitka;
  }
  const uzly=shluky.filter(({l,p,r})=>p-l>(r.vpravo-r.vlevo)*.68 &&
    Math.abs(l+p-r.vlevo-r.vpravo)<12).sort((a,b)=>a.s-b.s);
  if(!uzly.length)return;
  const [a,b]=uzly;
  if(uzly.length!==2 || b.s-a.s<510 || Math.abs(a.h-b.h)>Math.max(a.h,b.h)*.23)return false;
  return {a,b,casti:casti.filter(({stred})=>Math.min(Math.abs(a.s-stred),Math.abs(b.s-stred))<9)};
}

export function velkaRozpeti(osy,teren,hloubka,stavby=[]) {
  let pocet=0;
  for(const a of osy)if(a.t.visuty) {
    pruty.delete(a.t);
    delete a.t.visuty;
  }
  const osnova=osy.filter(a=>hlavni(a.t) && a.d>=315 && a.voda>230).sort((a,b)=>b.d-a.d);
  for(const a of osnova) {
    if(pruty.has(a.t))continue;
    // Směr uprostřed hlavního pole. Za břehem se nájezd může stočit
    // o desítky metrů a celková spojnice by přestala mířit nad mostovku.
    const body=a.t.p,nBodu=body.length;
    const [x0,z0]=body[Math.floor(.28*(nBodu-1))],[x1,z1]=body[Math.ceil(.72*(nBodu-1))];
    const del=Math.hypot(x1-x0,z1-z0);
    if(del<40)continue;
    const x=(x0+x1)*.5,z=(z0+z1)*.5,ux=(x1-x0)/del,uz=(z1-z0)/del;
    const podel=([u,v])=>(u-x)*ux+(v-z)*uz;
    const bok=([u,v])=>(u-x)*uz-(v-z)*ux;
    const bod=(d,k,y)=>[x+d*ux+k*uz,y,z+d*uz-k*ux];
    const skupina=[];
    for(const b of osy) {
      if(pruty.has(b.t) || b.d<64 || Math.abs(b.ux*uz-b.uz*ux)>.065 ||
         Math.min(Math.abs(bok(b.a)),Math.abs(bok(b.b)))>32 ||
         Math.max(Math.abs(bok(b.a)),Math.abs(bok(b.b)))>90)continue;
      const odkud=podel(b.a),kam=podel(b.b);
      skupina.push({t:b.t,od:Math.min(odkud,kam),do_:Math.max(odkud,kam),smer:kam>odkud?1:-1});
    }
    const silnice=skupina.filter(b=>hlavni(b.t));
    if(silnice.length<2)continue;
    const od=Math.min(...silnice.map(b=>b.od)),konec=Math.max(...silnice.map(b=>b.do_));
    if(konec-od<840)continue;

    // Každý řez zná konkrétní index segmentu. Vybraný nosník se tak
    // nakreslí jen v jednom dílu i u souběžné protisměrné vozovky.
    function rez(s) {
      let vlevo=Infinity,vpravo=-Infinity,y=-Infinity,osa,kolik=0;
      for(const b of skupina) {
        if(s<b.od || s>b.do_)continue;
        const t=b.t;
        let l=0,r=t.p.length-1;
        while(r-l>1){
          const m=(l+r)>>1;
          if((podel(t.p[m])-s)*b.smer>=0)r=m;else l=m;
        }
        const u=t.p[l],v=t.p[r],d=podel(v)-podel(u);
        if(Math.abs(d)<.01)continue;
        const f=(s-podel(u))/d;
        if(f<-.001 || f>1.001)continue;
        const k=bok(u)*(1-f)+bok(v)*f;
        if(Math.abs(k)>26)continue;
        const h=t.niveleta[l]*(1-f)+t.niveleta[r]*f;
        if(hlavni(t)) {
          kolik++;
          if(h>y){y=h;osa={t,i:r};}
        }
        const sirka=t.w*.5+(hlavni(t)?1.52:0);
        vlevo=Math.min(vlevo,k-sirka);vpravo=Math.max(vpravo,k+sirka);
      }
      if(!osa || vpravo-vlevo>56)return;
      const [u,,v]=bod(s,(vlevo+vpravo)*.5,y);
      const h=teren(u,v),voda=hloubka?.(u,v)||0;
      return {s,y,vlevo,vpravo,kolik,...osa,mokro:h<=0 || voda>0,nad:y-Math.max(0,h+voda)};
    }
    let nej=[],usek=[];
    for(let s=od+3;s<konec;s+=9) {
      const r=rez(s);
      if(r?.mokro && r.nad>18)usek.push(r);
      else {
        if(usek.length>nej.length)nej=usek;
        usek=[];
      }
    }
    if(usek.length>nej.length)nej=usek;
    if(nej.length<92 || nej.filter(r=>r.kolik>=2).length<nej.length*.79)continue;
    let zac=nej[0].s,dojezd=nej.at(-1).s;
    const skutecne=rozpoznejPylony(stavby,rez,podel,bok,zac,dojezd);
    // Pokud rozeznáme jediný vysoký pylon na mostě, druhý může být
    // mimo výřez. V tom případě ponecháme původní konstrukci.
    if(skutecne===false)continue;
    const prvni=skutecne?.a.s??zac+(dojezd-zac)*.15;
    const druhy=skutecne?.b.s??dojezd-(dojezd-zac)*.15;
    if(skutecne) {
      // Skála nebo základna sloupu v datech přeruší souvislou vodu.
      // Kotvy lana mají být ještě za pylonem, i na suché části mostu.
      const d=(druhy-prvni)*.27;
      zac=prvni;dojezd=druhy;
      while(zac>prvni-d && rez(zac-10))zac-=10;
      while(dojezd<druhy+d && rez(dojezd+10))dojezd+=10;
      if(prvni-zac<30 || dojezd-druhy<30)continue;
    }
    const rezy=[rez(zac)];
    for(const cil of [prvni,druhy,dojezd]) {
      const od=rezy.at(-1)?.s;
      if(od==null)break;
      const n=Math.max(2,Math.round((cil-od)/19));
      for(let j=1;j<=n;j++)rezy.push(rez(od+j*(cil-od)/n));
    }
    if(rezy.some(r=>!r))continue;
    const leva=Math.min(...rezy.map(r=>r.vlevo))-3.85,prava=Math.max(...rezy.map(r=>r.vpravo))+3.85;
    if(prava-leva>58 || nej[Math.floor(nej.length*.5)].nad<28)continue;
    let vyska=Math.min(208,(dojezd-zac)*.122);
    if(skutecne) {
      const {a,b,casti}=skutecne;
      vyska=(a.h-a.r.nad+b.h-b.r.nad)*.5;
      for(const {b} of casti)b.nosnikMostu=true;
    }
    const ocel=skutecne?.a.barva??skutecne?.b.barva??0x6a747a;
    const lana=ocel===0x6a747a?0x6b6660:ocel,pata=0x99978c;
    for(const {t,od,do_} of skupina) {
      if(do_<zac || od>dojezd || t.jez || t.zavesy || t.klenba)continue;
      const uloz=new Map();
      for(let i=1;i<t.p.length;i++) {
        const s=(podel(t.p[i-1])+podel(t.p[i]))*.5;
        if(s>=zac && s<=dojezd)uloz.set(i,[]);
      }
      if(!uloz.size)continue;
      pruty.set(t,uloz);
      t.visuty=true;
    }
    function vrch(j,k) {
      const {s,y}=rezy[j];
      const v=s<prvni?((s-zac)/(prvni-zac))**1.37 : s>druhy?((dojezd-s)/(dojezd-druhy))**1.37 :
        (2*(s-prvni)/(druhy-prvni)-1)**2;
      return bod(s,k,y+v*vyska+(s<prvni||s>druhy?0:4*(1-v)));
    }
    for(let j=0;j<rezy.length;j++) {
      const {s,y,t,i}=rezy[j],pylon=Math.min(Math.abs(s-prvni),Math.abs(s-druhy))<.01;
      const mapa=pruty.get(t);
      if(!mapa)continue;
      if(!mapa.has(i))mapa.set(i,[]);
      const polozky=mapa.get(i);
      const prut=(a,b,r,k,c=ocel)=>polozky.push([a,b,r,k,c]);
      const sirka=pylon?2.45:.46,spodek=y-sirka-.52;
      prut(bod(s,leva,spodek),bod(s,prava,spodek),sirka,sirka);
      for(const k of [leva,prava]) {
        const vrchol=vrch(j,k);
        if(j) {
          const s0=rezy[j-1].s;
          prut(vrch(j-1,k),vrchol,.41,.41,lana);
          prut(bod(s0,k,rezy[j-1].y-.91),bod(s,k,y-.91),.81,.81);
        }
        if(!pylon) {
          prut(bod(s,k,y-.83),vrchol,.123,.123,lana);
          continue;
        }
        const [u,,v]=vrchol;
        const podstava=bod(s,k,Math.max(0,teren(u,v)+(hloubka?.(u,v)||0))+2.7);
        prut(bod(s,k,teren(u,v)-1.4),podstava,5.6,5.1,pata);
        prut(podstava,bod(s,k,y+vyska+3.4),3.7,1.94);
      }
      if(pylon)for(const d of [.45,.75,1]) {
        prut(bod(s,leva,y+vyska*d),bod(s,prava,y+vyska*d),2.1,2.1);
      }
    }
    pocet++;
  }
  return pocet;
}
