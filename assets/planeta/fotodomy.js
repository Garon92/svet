// Po dosavadním základním přiřazení snímků ověřujeme jednotlivé hrany.
// Žádné fotografie ani pracovní rastry neputují do modelu.
import { omez } from './prostor.js?v=20d2c876';
import { krok, jas, pohledyDomu, spolecnePlochy } from './foto-rovina.js?v=20d2c876';
import { rozlisOkna, overRozvrh } from './foto-shoda.js?v=20d2c876';
import { lzeOdhadnout } from './fotovyska.js?v=20d2c876';
import { jeSal } from './ucel.js?v=20d2c876';
import { konecSalu, horniPas } from './foto-rimsa.js?v=20d2c876';
import { detailSteny } from './foto-detail.js?v=20d2c876';

const cm=x=>Math.round(x*100)/100;
function median(a){
  a.sort((x,y)=>x-y);
  return (a[(a.length-1)>>1]+a[a.length>>1])*.5;
}
const rgb=p=>[p>>16,p>>8&255,p&255];
function barva(pole,f=0){
  const c=[0,8,16].map(k=>median(pole.map(p=>p>>k&255)));
  const jas=(c[0]+2*c[1]+c[2])*.25;
  return c.reduce((s,v,i)=>s|omez(Math.round(v+f*(193-jas)),10,241)<<(i*8),0);
}

// Jas omítky ovlivňuje osvětlení. Hledáme tón v klidnějších světlejších
// částech stěny nad ulicí. Oba snímky musí dát slučitelný odstín.
function pas(a,n,od,doK){
  const vyber=[],hist=new Uint16Array(256);
  let min=255,max=0;
  for(let y=od;y<doK;y++)for(let x=1;x<n-1;x++){
    const i=y*n+x,v=a.hodnoty[i];
    if(v<39 || v>232 || Math.abs(v-a.hodnoty[i+1])>25 || Math.abs(v-a.hodnoty[i-1])>25)continue;
    const c=a.barvy[i];
    if((c&255)-(c>>16)>23)continue;
    hist[v]++;vyber.push(c);
    min=Math.min(min,v);max=Math.max(max,v);
  }
  if(vyber.length<Math.max(58,n*(doK-od)*.28) || max-min<7)return;
  let u=0,v=0,S=0;
  for(let i=0;i<256;i++){
    S+=hist[i];
    if(S<vyber.length*.53)u=i;
    if(S<vyber.length*.86)v=i;
  }
  const hodnoty=vyber.filter(p=>jas(p)>=u && jas(p)<=v+1);
  if(hodnoty.length<14)return;
  return barva(hodnoty);
}

function ton(A,B,n,od,doK,baze=false){
  const a=pas(A,n,od,doK),b=pas(B,n,od,doK);
  if(!a || !b || Math.abs(jas(a)-jas(b))>38)return;
  const x=rgb(a),y=rgb(b);
  if(x.some((s,i)=>Math.abs(s-jas(a)-y[i]+jas(b))>17))return;
  return barva([a,b],baze?.36:.52);
}

// Skupiny téměř souosých otvorů. Při konkurenci více oken v jedné
// buňce má přednost lepší z dvojice, nikoli libovolný průměr.
function skupiny(a,osa,mez){
  const pole=[];
  for(const q of [...a].sort((a,b)=>a[osa]-b[osa])){
    if(!pole.length || q[osa]-pole.at(-1).stred>mez)pole.push({stred:q[osa],okna:[]});
    const p=pole.at(-1);
    p.okna.push(q);
    p.stred=median(p.okna.map(q=>q[osa]));
  }
  return pole;
}

function rytmus(okna){
  const shodne=[];
  for(const g of skupiny(okna,'y',.57)){
    const o=g.okna;
    for(const a of o){
      const stejne=o.some(b=>{
        const d=Math.abs(b.x-a.x);
        return d>=1.35 && d<=5.4 && d>Math.max(a.w,b.w)*.97 && Math.max(a.h,b.h)<1.9*Math.min(a.h,b.h);
      });
      const nad=okna.some(b=>Math.abs(a.x-b.x)<.47 && Math.abs(a.y-b.y)>2.26 && Math.abs(a.y-b.y)<4.87);
      if(stejne || nad)shodne.push(a);
    }
  }
  const rady=skupiny(shodne,'y',.57);
  const kroky=[];
  for(let i=1;i<rady.length;i++){
    const a=rady[i-1],b=rady[i];
    const d=b.stred-a.stred;
    if(d>=2.36 && d<4.87 && b.okna.some(o=>a.okna.some(v=>Math.abs(o.x-v.x)<.47)))kroky.push(d);
  }
  const krok=kroky.length?median(kroky):0;
  const vysledek=[];
  const sloupce=skupiny(shodne,'x',.46).filter(q=>q.okna.length>=2 ||
    shodne.some(b=>Math.abs(b.x-q.stred)>=1.35 && Math.abs(b.x-q.stred)<=5.4 && Math.abs(b.y-q.okna[0].y)<.57));
  for(const q of sloupce){
    const p=vysledek.at(-1);
    if(p && q.stred-p.stred<1.28){
      if(q.okna.length>p.okna.length)vysledek.pop();
      else continue;
    }
    vysledek.push(q);
  }
  if(vysledek.length<2 || shodne.length<3)return;
  const osy=vysledek.map(q=>cm(q.stred));
  const mezery=osy.slice(1).map((x,i)=>x-osy[i]).filter(x=>x>=1.28 && x<=5.4);
  if(!mezery.length)return;
  const roztec=median(mezery);
  const soulad=mezery.filter(q=>Math.abs(q-roztec)<roztec*.21).length;
  if((soulad<2 || soulad<.6*mezery.length) && (!krok || shodne.length<4))return;
  const pouzite=vysledek.flatMap(q=>q.okna);
  const sirka=median(pouzite.map(q=>q.w))/roztec;
  if(sirka<.14 || sirka>.91)return;
  // Pouze současně viditelné řady a věrohodný interval mezi patry.
  const potvrzene=[];
  for(const r of skupiny(pouzite,'y',.54)){
    const v=r.okna;
    if(v.length<2 && (!krok || !vysledek.some(q=>q.okna.length>=3 && q.okna.includes(v[0]))))continue;
    const vyska=median(v.map(q=>q.h));
    const x=[...new Set(v.map(o=>osy.find(u=>Math.abs(u-o.x)<.49)).filter(Number.isFinite))].sort((a,b)=>a-b);
    if(!x.length)continue;
    const a={y:cm(r.stred),vyska:cm(vyska),pocet:x.length,osy:x};
    const p=potvrzene.at(-1);
    if(p && a.y-p.y<2.25){
      if(p.pocet>=a.pocet)continue;
      potvrzene.pop();
    }
    potvrzene.push(a);
  }
  if(!potvrzene.length)return;
  const sloupceOken=osy.filter(x=>potvrzene.some(r=>r.osy.includes(x)));
  if(sloupceOken.length<2)return;
  // Osamělý sloupec o několik pater výše a dvojice otvorů u země
  // samy o sobě nedokládají společné členění průčelí.
  const plneRady=potvrzene.filter(r=>r.pocet>=2);
  if(!plneRady.some(r=>r.pocet>=3) &&
     !plneRady.some((r,i)=>plneRady.slice(i+1).some(q=>r.osy.some(x=>q.osy.includes(x)))))return;
  const intervaly=potvrzene.slice(1).map((a,i)=>a.y-potvrzene[i].y).filter(t=>t>=2.31 && t<4.87);
  const opakovani=krok && intervaly.length?cm(median(intervaly)):undefined;
  const sklo=pouzite.flatMap(q=>q.sklo).filter(v=>jas(v)>28 && jas(v)<156 && Math.abs((v&255)-(v>>16))<49);
  const vyska=median(potvrzene.map(q=>q.vyska));
  const vzdalenosti=sloupceOken.slice(1).map((x,i)=>x-sloupceOken[i]).filter(t=>t<=5.4);
  if(!vzdalenosti.length)return;
  const opravena=median(vzdalenosti);
  return {osy:sloupceOken,svetle:pouzite[0].svetle||undefined,roztec:cm(opravena),sirka:cm(omez(sirka*roztec/opravena,.21,.87)),vyska:cm(omez(vyska/(opakovani||3.2),.24,.82)),
    rady:potvrzene,krok:opakovani,sklo:sklo.length>=9?barva(sklo):undefined};
}

function opora(data,q,zdroje){
  const {s,od,n}=q;
  let n3=0;
  for(const v of data.fotobody||[]){
    if(v.zelen || !(v.jistota>.43) || v.chyba>.83 || v.y<1.5 || !zdroje.every(id=>v.zdroje?.includes(id)))continue;
    const x=v.x-s.x,z=v.z-s.z;
    const t=x*s.ux+z*s.uz;
    if(t>=od && t<=od+n*krok && Math.abs(x*s.uz-z*s.ux)<.74 && ++n3===7)break;
  }
  return n3;
}

// Více dvojic může zachytit tutéž zeď po částech. Navazujeme jen
// přes společnou polohu okna a srovnatelnou rozteč. Osa v mezeře
// mezi záběry se nepočítá jako měření, i když ji model později doplní.
function spojPozorovani(pole){
  const skore=a=>a.jistota+Math.min(8,a.osy.length)*.075+a.rady.length*.14+(a.plna?.1:0);
  pole.sort((a,b)=>skore(b)-skore(a));
  const a=pole[0];
  if(!a.osy.length)return a;
  for(const b of pole.slice(1)){
    if(!b.osy.length || b.jistota<.46 || Math.abs(a.roztec-b.roztec)>.15*a.roztec ||
       !b.zdroje.some(id=>!a.zdroje.includes(id)))continue;
    const spolecne=b.rady.some(v=>a.rady.some(u=>Math.abs(v.y-u.y)<.48 &&
      v.osy.some(x=>u.osy.some(t=>Math.abs(x-t)<.36))));
    if(!spolecne)continue;
    const osy=[...a.osy];
    for(const x of b.osy){
      if(osy.some(t=>Math.abs(t-x)<.4))continue;
      if(!osy.some(t=>Math.abs(Math.abs(t-x)-a.roztec)<a.roztec*.22) ||
        osy.some(t=>Math.abs(t-x)<a.roztec*.67))continue;
      osy.push(x);
    }
    for(const v of b.rady){
      const xs=v.osy.map(x=>osy.find(t=>Math.abs(x-t)<.4)).filter(Number.isFinite);
      if(!xs.length)continue;
      const u=a.rady.find(t=>Math.abs(t.y-v.y)<.52);
      if(u){
        u.osy=[...new Set([...u.osy,...xs])].sort((m,n)=>m-n);
        u.pocet=u.osy.length;
      }else if(xs.length>=2 && a.rady.every(t=>Math.abs(t.y-v.y)>2.24)){
        a.rady.push({...v,osy:xs,pocet:xs.length});
      }
    }
    a.rady.sort((u,v)=>u.y-v.y);
    a.osy=osy.filter(x=>a.rady.some(r=>r.osy.includes(x))).sort((m,n)=>m-n);
    a.zdroje=[...new Set([...a.zdroje,...b.zdroje])].sort();
    a.jistota=cm(Math.min(.94,a.jistota+.038));
  }
  return a;
}

// Jednotlivý pár někdy zachytí jen dvě okna mezi korunami stromů.
// Před sestavením řad spojíme i tyto dílčí nálezy. Dvě společná okna
// musí určit stejný posun, jedna tmavá skvrna registraci neurčuje.
function doplnRady(data,pary){
  if(pary.length<2)return;
  const serazene=pary.slice().sort((a,b)=>b.p.cena-a.p.cena);
  let nej;
  for(const a of serazene.slice(0,4)){
    const okna=[...a.okna],id=new Set([a.q.a.a.k.udaje.id,a.q.b.a.k.udaje.id]);
    for(const b of serazene){
      if(a===b || a.okna[0].svetle!==b.okna[0].svetle)continue;
      const dvojice=[];
      for(const o of a.okna){
        const q=b.okna.find(v=>Math.abs(v.x-o.x)<.45 && Math.abs(v.y-o.y)<.49 &&
          Math.abs(v.w-o.w)<.52 && Math.abs(v.h-o.h)<.61);
        if(q)dvojice.push([o.x-q.x,o.y-q.y]);
      }
      if(dvojice.length<2)continue;
      const dx=median(dvojice.map(t=>t[0])),dy=median(dvojice.map(t=>t[1]));
      if(dvojice.filter(([x,y])=>Math.abs(x-dx)<.19 && Math.abs(y-dy)<.24).length<2)continue;
      const n=okna.length;
      for(const o of b.okna){
        const x=o.x+dx,y=o.y+dy;
        if(o.sila<21 || x<o.w*.5 || x>a.q.s.L-o.w*.5 || y<o.h*.5 ||
          okna.some(t=>Math.abs(x-t.x)<Math.max(.94,(o.w+t.w)*.46) && Math.abs(y-t.y)<1.9))continue;
        okna.push({...o,x,y});
      }
      if(okna.length>n){id.add(b.q.a.a.k.udaje.id);id.add(b.q.b.a.k.udaje.id)}
    }
    if(id.size<3 || okna.length<4)continue;
    const v=stena(data,{...a,okna});
    if(!v?.osy.length)continue;
    v.zdroje=[...id].sort();v.jistota=cm(Math.min(.94,v.jistota+.026));
    if(!nej || v.rady.reduce((n,r)=>n+r.pocet,0)>nej.rady.reduce((n,r)=>n+r.pocet,0))nej=v;
  }
  return nej;
}

function stena(data,v){
  const {q,p,A,B}=v;
  const {a,b,s,n,m}=q,d=s.b;
  const chybaPoloha=(a.a.rozptyl+b.a.rozptyl)*.5;
  const kalibrace=Math.min(a.a.jistota,b.a.jistota);
  const zdroje=[a.a.k.udaje.id,b.a.k.udaje.id].sort();
  const body3d=opora(data,q,zdroje);
  const okna=v.okna && rytmus(v.okna);
  const plna=v.plna && !(d.pruceli?.hrana===s.hrana && d.pruceli.roztec || d.obchody || d.vchody?.some(q=>q.i===s.hrana));
  if(!plna && !p)return;
  const chyba=p?Math.hypot(p.x,p.y)*krok:0;
  const sila=plna?.52:p.cena;
  const jistota=cm(omez(.32+.37*sila+.09*kalibrace+Math.min(.08,body3d*.018)-.019*chybaPoloha-
    .043*chyba+(okna?Math.min(.19,okna.osy.length*.026+okna.rady.length*.028):plna?.12:0),.16,.94));
  if(jistota<.34 || !plna && !okna && sila<.32 && !body3d)return;
  const horni=Math.min(m-4,56);
  const znamy=d.omitka!=null && !d.zFotky || d.barva!=null;
  const omitka=znamy?undefined:ton(A,B,n,Math.min(18,Math.floor(.6*horni)),horni);
  // Zřetelně jiný souvislý pás při zemi neurčuje, zda jde o obchod.
  const sokl=omitka!=null && horni>=25?ton(A,B,n,5,14,true):undefined;
  const prizemi=sokl!=null && Math.abs(jas(sokl)-jas(omitka))>=37?{odstin:sokl}:undefined;
  if(!okna && !plna && omitka==null)return;
  return {hrana:s.hrana,zdroje,jistota,body3d,osy:[],rady:[],...okna,plna:plna||undefined,
    omitka,prizemi,chyba:p?cm(chyba):undefined};
}

// Počet podlaží je stále odhad. Ani několik řad oken nedokládá
// neviditelný suterén, mezipatro nebo počet podkrovních bytů.
function patra(b,v){
  if(b.levels || b.rsoPatra || b.spodek || b.rodic || b.rodicTyp || !v.krok || v.jistota<.53 ||
     v.krok<2.48 || v.krok>4.6 || v.rady.length<2 || !(b.h>5.6) || b.h>58 ||
     b.tvar && b.tvar!=='flat' && !b.vyskaStrechy || b.h<=v.rady.at(-1).y)return;
  const h=b.h-(b.vyskaStrechy||0);
  // Vyšší parter a šikmá střecha mohou při dělení výšky domu
  // pravidelným patrem vytvořit celé patro navíc. U souvislých řad
  // s několika otvory odspodu až k římse lze místo dělení řady sečíst.
  const rady=v.rady.filter(r=>r.pocet>=2),k=v.krok;
  if(!rady.length)return;
  const parapet=rady[0].y-.5*rady[0].vyska;
  const prizemi=parapet>=0 && parapet<2.38?0:parapet>=2.7 && parapet<=5.2?1:undefined;
  const n=rady.length+prizemi,zbytek=h-rady.at(-1).y;
  const rezerva=!b.tvar && !b.vyskaStrechy?Math.min(.18*h,2.4):0;
  if(prizemi!=null && rady.length>=3 && n<=16 && v.jistota>=.58 && h/n>=2.44 && h/n<4.8 &&
     zbytek>.31*k && zbytek<.94*k+rezerva &&
     (!b.rozsahPater || n>=b.rozsahPater[0] && n<=b.rozsahPater[1]) &&
     rady.every((r,i)=>!i || Math.abs(r.y-rady[i-1].y-k)<.17*k &&
       r.osy.some(x=>rady[i-1].osy.includes(x))))return n;
  if(!b.tvar && !b.vyskaStrechy && zbytek>1.16*k)return;
  const pocet=Math.round(h/v.krok);
  if(pocet<2 || pocet>16 || Math.abs(h/v.krok-pocet)>.35 ||
     b.rozsahPater && (pocet<b.rozsahPater[0] || pocet>b.rozsahPater[1]))return;
  if(v.rady.some(q=>Math.abs(q.y*pocet/h-Math.floor(q.y*pocet/h)-.5)>.32))return;
  return pocet;
}

export function souhrnDomu(domy){
  const m={domy:0,steny:0,osy:0,rady:0,plne:0,patra:0,prizemi:0,omitky:0,jistota:0,zdroje:0,
    pole:0,textury:0,dvere:0,vylohy:0,balkony:0,prujezdy:0,strechy:0};
  const id=new Set();
  for(const b of domy){
    if(b.silueta?.strecha)m.strechy++;
    if(!b.fotosteny?.length)continue;
    m.domy++;
    if(b.fotoPatra)m.patra++;
    for(const a of b.fotosteny){
      m.steny++;m.osy+=a.osy.length;m.rady+=a.rady.length;
      m.pole+=a.rady.reduce((n,r)=>n+r.osy.length,0);
      if(a.kresba)m.textury++;
      for(const p of a.prvky||[]){
        if(p.typ==='balkon')m.balkony++;
        if(p.typ==='vyloha')m.vylohy++;
        if(p.typ==='dvere')m.dvere++;
        if(p.typ==='prujezd')m.prujezdy++;
      }
      m.plne+=Number(!!a.plna);m.omitky+=Number(a.omitka!=null);m.prizemi+=Number(!!a.prizemi);
      m.jistota+=a.jistota;
      for(const q of a.zdroje)id.add(q);
    }
  }
  m.jistota=m.steny?cm(m.jistota/m.steny):0;
  m.zdroje=id.size;
  return m;
}

export function fotodomy(data,fotky,profil,steny) {
  if(!(fotky?.length>=2) || !data.buildings?.length)return;
  const vysledky=new Map(),registrace=new Map(),dilci=new Map();
  const plochy=spolecnePlochy(steny??pohledyDomu(data,fotky),data.podrobneFoto);
  let prace=0;
  for(const q of plochy){
    if((prace+=q.n*q.m)>(data.podrobneFoto?960000:286000))break;
    const v=rozlisOkna(q);
    if(!v)continue;
    if(!registrace.has(q.s))registrace.set(q.s,[]);
    registrace.get(q.s).push({q,p:v.p});
    if(q.a.a.detail && q.b.a.detail && v.okna?.length>=2 && v.p.cena>.3){
      if(!dilci.has(q.s))dilci.set(q.s,[]);
      dilci.get(q.s).push(v);
    }
    const a=stena(data,v);
    if(!a)continue;
    if(!vysledky.has(q.s))vysledky.set(q.s,[]);
    vysledky.get(q.s).push(a);
  }
  for(const [s,pary] of dilci){
    const navrh=doplnRady(data,pary);
    if(!navrh)continue;
    if(!vysledky.has(s))vysledky.set(s,[]);
    vysledky.get(s).push(navrh);
  }
  const info=profil.snimky??={};
  const upravy=new Map(),id=new Set(),rimsy=new Map();
  for(const [s,pole] of vysledky){
    if(!upravy.has(s.b))upravy.set(s.b,[]);
    const v=spojPozorovani(pole);
    overRozvrh(s,v);
    detailSteny(data,s,v,registrace.get(s));
    if(jeSal(s.b) && lzeOdhadnout(s.b)){
      const r=konecSalu(s,v);
      if(r && r.jistota>(rimsy.get(s.b)?.r.jistota??0))rimsy.set(s.b,{r,s,v});
    }
    upravy.get(s.b).push(v);
  }
  for(const [b,zdi] of upravy){
    zdi.sort((a,b)=>b.jistota-a.jistota || a.hrana-b.hrana);
    b.fotosteny=zdi.slice(0,4);
    const navrh=rimsy.get(b),r=navrh?.r;
    if(r && b.fotosteny.some(v=>v.hrana===r.hrana) &&
       b.fotosteny.every(v=>v.rady.every(a=>a.y+.5*a.vyska<r.h-.35))){
      b.silueta=r;b.h=r.h;b.fotoVyska=true;
      horniPas(navrh.s,navrh.v,r.h);
      info.vysky=(info.vysky||0)+1;
      for(const q of r.zdroje)id.add(q);
    }
    for(const a of b.fotosteny){
      for(const q of a.zdroje)id.add(q);
      const n=patra(b,a);
      if(n && !b.fotoPatra)b.fotoPatra=n;
    }
  }
  info.fotodomy=souhrnDomu(data.buildings);
  if(id.size){
    const seznam=new Map();
    for(const a of info.prameny||[])seznam.set(a.id,a);
    for(const k of fotky)if(id.has(k?.udaje?.id))seznam.set(k.udaje.id,k.udaje);
    info.prameny=[...seznam.values()].sort((a,b)=>a.id<b.id?-1:1);
    info.fasady??=0;
  }
}
