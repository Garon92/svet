// Vrstva budov OpenMapTiles často nese pouze render_height. Bod využití
// pochází ze stejné dlaždice. Nepřenášíme názvy ani se neptáme další služby.
import { meze, vBudove } from './prostor.js?v=c98750fb';
import { provozBodu } from './provoz.js?v=c98750fb';
import { plocha } from './zastavba.js?v=c98750fb';
import { druhHradu, hradZeJmena, jeHradem } from './hrady.js?v=c98750fb';
import { jeReprezentacni } from './ucel.js?v=c98750fb';

const bohosluzby={christian:'church',muslim:'mosque',jewish:'synagogue',buddhist:'temple',
  hindu:'temple',taoist:'temple',shinto:'shrine',sikh:'temple'};
const tridy=new Set(['museum','theatre','monument','memorial','castle','school','university','college',
  'kindergarten','library','hospital','townhall','courthouse','cinema','stadium','hotel','parking',
  'government','tower','lighthouse','attraction','industrial','supermarket','station','fuel']);

export function vyznam(t) {
  if(t.class==='place_of_worship' || t.subclass==='place_of_worship') {
    const k=t.subclass;
    return Object.hasOwn(bohosluzby,k) ? bohosluzby[k] : 'religious';
  }
  if(tridy.has(t.subclass)) return t.subclass;
  if(tridy.has(t.class)) return t.class;
}

// Jméno, které patří celé stavbě, ne kapli uvnitř paláce nebo nemocnice.
const katedrala=/[ck]at+h?[eé]dr|\b(duomo|dom|domkirche|minster|münster|basili[ck]a|basilique|abbey|abbaye|abtei)\b|dómkirkj|domkyrk|domkirk|tuomiokirk|bazilik|собор|καθεδρικ/i;

// Muzeum aut, současného umění nebo justiční čtvrť není starý palác, ani když stojí mezi domy.
const nove=/\b(bmw|mercedes|porsche|guggenheim|pompidou|philharmonie)\b|contempor|zeitgenöss|současného umění|współczesn|(ciutat|ciudad|città|cidade|cité) (de la |della |da |de )?(just[ií]|giustizia)|justizzentrum/i;

// Palác podle jména. Kongresový, sportovní, kulturní ani křišťálový palác jím není.
const palac=/\b(pal[aá]c|palacio|palácio|palais|palazzo|palace|palau|palast)\b/i, nepalac=/[ck]ongr|sport|deport|conv?en[cç]|[ck]ultur|cristal|crystal|křišť|festival|expo/i;

// Vítězný oblouk nebo městská brána nemá okna, i když je v ní muzeum.
const brany=/^(arc|arco|arch|porte|porta|puerta|brama|siegestor|gateway)(?=\s)|[\s-](arch|gate|tor|brána|brama)$/i;

export function bodyStaveb(vrstva,bod,box,cile,provozovny) {
  if(!vrstva || vrstva.length>52000) return;
  for(let i=0;i<vrstva.length && (cile.length<4200 || provozovny?.length<6400);i++) {
    const f=vrstva.feature(i);
    if(f.type!==1) continue;
    const t=f.properties, typ=vyznam(t), provoz=provozovny && provozBodu(t);
    const chram=t.class==='place_of_worship' || t.subclass==='place_of_worship', hlavni=chram && katedrala.test(t.name || '');
    // Katedrálu v Mexiku má mapa jako místo uvnitř budovy.
    if(!provoz && !typ || t.indoor && t.indoor!=='no' && !hlavni || t.level<0) continue;
    const p=f.loadGeometry()[0]?.[0];
    if(!p) continue;
    const [x,z]=bod(p,vrstva.extent);
    if(x<box[0] || z<box[1] || x>=box[2] || z>=box[3]) continue;
    if(provoz && provozovny.length<6400) provozovny.push({x,z,id:f.id,typ:provoz});
    if(!typ || cile.length>=4200) continue;
    const hrad=typ==='castle' ? t.subclass==='ruins' ? 'zricenina' : druhHradu(t.name) :
      (typ==='museum' || typ==='attraction' || typ==='monument') && hradZeJmena(t.name);
    cile.push({x,z,id:f.id,typ,kostel:chram,...(chram && t.subclass && t.subclass!=='place_of_worship' ? {vira:t.subclass} : {}),...(hlavni ? {hlavni} : {}),...(nove.test(t.name || '') ? {novostavba:true} : {}),...(palac.test(t.name || '') && !nepalac.test(t.name) ? {palac:true} : {}),...(hrad ? {hrad} : {}),...((hrad==='hrad' || hrad==='zamek') && jeHradem(t.name) ? {jmenem:true} : {}),...(typ==='monument' && brany.test(t.name || '') ? {oblouk:true} : {})});
  }
}

const rozmer=64, klic=(x,z)=>Math.floor(x/rozmer)*256+Math.floor(z/rozmer);
const obsahuje=(c,x,z)=>x>=c.x0 && x<=c.x1 && z>=c.z0 && z<=c.z1 && vBudove(c.b,x,z);
function prvek(b) {
  const box=meze(b.p);
  return {...box,b,m2:plocha(b.p),x:(box.x0+box.x1)*.5,z:(box.z0+box.z1)*.5};
}

// Díl nedostane účel vedlejšího domu jen kvůli jedné hraně na hranici
// pozemku. U věžiček na obvodu stačí dvojice vnitřních rohů.
function spada(d,celek) {
  if(d===celek) return true;
  if(d.m2>celek.m2*1.1 || d.x<celek.x0-2 || d.x>celek.x1+2 || d.z<celek.z0-2 || d.z>celek.z1+2) return false;
  if(obsahuje(celek,d.x,d.z)) return true;
  if(d.m2>20 || !d.b.spodek) return false;
  let n=0;
  for (const [x,z] of d.b.p) if(obsahuje(celek,x,z) && ++n>=2) return true;
  return false;
}

function rodina(k,casti,typ) {
  const rodic='omt/'+k.b.id;
  for(const d of casti) {
    d.b.rodic=rodic;
    if(typ) d.b.rodicTyp=typ;
    if(typ && d.b.telo) d.b.typ??=typ;
  }
}

// Zvonice se zastřešuje až v nejvyšším článku. Překrývající se nižší
// kvádr dostane samotný dřík, vrchní mezikruží už není dalším patrem.
export function kostel(k,casti,typ) {
  rodina(k,casti,typ);
  const veze=casti.filter(d=>d.b.h>=17 && d.m2<230 && d.b.h>1.82*Math.sqrt(d.m2));
  for (const d of casti) {
    const {b,m2}=d, h=b.h-(b.spodek || 0);
    if (b.tvar) continue;
    if (m2<8 && b.h>13 && h>3) {
      b.tvar='pyramidal'; b.vyskaStrechy=Math.min(h*.59,8);
    } else if (veze.includes(d) && (!b.spodek || h>=11 && b.p.length>=6)) {
      let nahore=false, spodek=0;
      let mezikruzi=false;
      // Fiály na rozích znamenají rovný vršek. Nad šikmou střechou by visely (York).
      if(casti.filter(q=>q.m2<12 && q.b.spodek>=.75*b.h && q.b.spodek<=b.h+1 &&
        q.x>d.x0-1 && q.x<d.x1+1 && q.z>d.z0-1 && q.z<d.z1+1).length>1) continue;
      for(const q of veze) {
        if(d===q || q.m2<6 || !obsahuje(q,d.x,d.z)) continue;
        if(q.b.h>b.h+1) nahore=true;
        // Táž věž bývá v mapě i dvakrát, s metrem rozdílu (Plzeň). To není podnož.
        else if(q.b.h<b.h-Math.max(.7,.05*b.h)) {
          spodek=Math.max(spodek,q.b.h);
          if(q.b.spodek && q.b.h-q.b.spodek<5 && q.m2>m2 && q.b.p.length>=6) mezikruzi=true;
        }
      }
      if(!nahore && b.spodek && h>2.7*Math.sqrt(m2)) {
        // Samostatně mapovaný sanktusník nad křížením lodí.
        b.tvar='pyramidal';
        b.vyskaStrechy=h*.74;
      } else if(!nahore && h>24 && (b.p.length>=6 || h>3.1*Math.sqrt(m2))) {
        b.tvar='pyramidal';
        b.vyskaStrechy=spodek ? Math.min(h-spodek,.49*h) : .307*h;
        // Kulatý díl mešity je častěji báň než věž. Rozhodne až výška nad střechou.
        if(typ==='mosque' && b.p.length>=6) b.odhadTvaru=true;
        if(mezikruzi && m2>32 && b.p.length>=6 && b.vyskaStrechy>12) b.ban=true;
      }
    } else if (m2>125 && h>12 && m2<5700 && b.p.length<=64 && !b.spodek) {
      // Obálka pootočené lodi neudává poměr stran. Využijeme také
      // nejdelší hranu půdorysu vůči jeho ploše.
      const protahla=(d.x1-d.x0)**2+(d.z1-d.z0)**2>m2*3.1 || b.p.some(([x,z],i)=>{
        const [u,v]=b.p[(i+1)%b.p.length];
        return (u-x)**2+(v-z)**2>m2*1.94;
      });
      if(protahla && (typ==='church' || typ==='religious')) {
        b.tvar='gabled';
        b.vyskaStrechy=Math.min(h*.32,.72*m2/Math.max(d.x1-d.x0,d.z1-d.z0)+h*.085);
      }
    }
  }
}

// Mapa má někdy jako díly jen vršek stavby a spodek zůstal ve skrytém obrysu.
// Mrakodrap by visel ve vzduchu, proto pod něj obrys doplníme. Tenké střechy
// tržnic, spojovací lávky, převisy a stavby na sloupech se nemění.
function podlozVrsky(domy,obrysy,bunky,uvnitr) {
  let rozpocet=900000;
  const seznam=obrysy.filter(b=>!b.spodek && b.p.length<=200).map(prvek).filter(k=>k.m2>=3 && k.m2<=20000);
  // Větší obrys první. Menší uvnitř něj už pak pod sebou podklad má.
  for(const k of seznam.sort((a,b)=>b.m2-a.m2)) {
    if(rozpocet<=0) return;
    const okolo=new Set();
    let vrsku=0;
    uvnitr(k,i=>{
      for(const d of bunky.get(i)||[]) {
        if(--rozpocet<=0 || d.x1<=k.x0 || d.x0>=k.x1 || d.z1<=k.z0 || d.z0>=k.z1) continue;
        okolo.add(d);
        if(d.b.spodek>=4) vrsku++;
      }
    });
    if(!vrsku) continue;
    const dily=[...okolo], zeme=dily.filter(d=>!(d.b.spodek>=4));
    const visi=dily.filter(d=>d.b.spodek>=4 && d.b.h-d.b.spodek>=2.6 && d.m2<k.m2*1.75 && obsahuje(k,d.x,d.z));
    if(!visi.length || zeme.reduce((s,d)=>s+(obsahuje(k,d.x,d.z) ? d.m2 : 0),0)>k.m2*.5) continue;
    const patky=new Map();
    let bodu=0, nahore=0, dole=0;
    for(let i=0;i<14;i++) for(let j=0;j<14;j++) {
      const x=k.x0+(i+.5)/14*(k.x1-k.x0), z=k.z0+(j+.5)/14*(k.z1-k.z0);
      if(!obsahuje(k,x,z)) continue;
      bodu++;
      rozpocet-=dily.length;
      if(zeme.some(d=>obsahuje(d,x,z))) { dole++; continue; }
      const s=Math.min(...visi.filter(d=>obsahuje(d,x,z)).map(d=>d.b.spodek));
      if(s<Infinity) { nahore++; patky.set(s,(patky.get(s) || 0)+1); }
    }
    if(nahore<bodu*.15 || dole>=bodu*.5) continue;
    const h=Math.min(...[...patky].filter(([,n])=>n>=nahore*.25).map(([s])=>s));
    if(!(h<Infinity)) continue;
    // Shodná výška obrysu a spodku věže znamená, že obrys je její podnož.
    const podnoz=Math.abs(k.b.h-h)<=1.5;
    if(!podnoz && Math.max(...visi.map(d=>d.b.h))-h<6) continue;
    if(dole>=bodu*.1) {
      // Podnož má i vlastní díly. Obrys by se s nimi kryl, věž proto jen dosedne na zem.
      if(podnoz) for(const d of visi) if(Math.abs(d.b.spodek-h)<=1.5 && !zeme.some(q=>obsahuje(q,d.x,d.z))) delete d.b.spodek;
      continue;
    }
    if((!podnoz || k.m2<=475) && zeme.some(d=>d.b.h>=h-1.5 && obsahuje(k,d.x,d.z))) continue;
    const stihly=k.m2<=475 && h>=Math.sqrt(k.m2)*1.74;
    const drik={...k.b,h,tvar:'flat',drik:true};
    if(!drik.typ && stihly) {
      drik.typ='tower';
      for(const d of visi) if(!d.b.typ && !d.b.rodicTyp) d.b.rodicTyp='tower';
    }
    domy.push(drik);
    const cast={...k,b:drik};
    uvnitr(cast,i=>{ if(!bunky.has(i)) bunky.set(i,[]); bunky.get(i).push(cast); });
  }
}

// Modlitebna v přízemí ani kostel vedle neudělají chrám z celého mrakodrapu.
// Věž skutečného kostela zabírá jen menší část půdorysu, i když je široká jako Riverside Church.
export const mrakodrap=casti=>{
  let vse=0, vysoke=0;
  for(const {b,m2} of casti) if(!(b.spodek>.5*b.h)) { vse+=m2; if(b.h>=62) vysoke+=m2; }
  return vysoke>240 && vysoke>.45*vse;
};

// Malé muzeum nebo kino v přízemí věžáku mu okna nevezme. Číslo bodu končí jedničkou,
// když je v mapě jen jako bod v domě. Vídeňská opera je zakreslená jako celá budova.
const saly=new Set(['museum','theatre','cinema']);
const jenBod=p=>p.id%10===1;
const chramove=new Set(['mosque','temple','shrine','pagoda','stupa']);
const infraznacky=new Set(['attraction','parking','station','fuel','hotel','supermarket','monument','memorial']);
export function doplnUcel(domy,body,obrysy) {
  if(!domy.length || (!body.length && !obrysy.length)) return;
  const bunky=new Map();
  const uvnitr=(d,fn)=>{
    for(let i=Math.floor(d.x0/rozmer);i<=Math.floor(d.x1/rozmer);i++) {
      for(let j=Math.floor(d.z0/rozmer);j<=Math.floor(d.z1/rozmer);j++) fn(i*256+j);
    }
  };
  let limit=210000;
  for(const b of domy) {
    if(!limit) break;
    const d=prvek(b);
    uvnitr(d,i=>{
      if(!limit) return;
      if(!bunky.has(i)) bunky.set(i,[]);
      bunky.get(i).push(d);
      limit--;
    });
  }
  let dotazy=280000;
  const prunik=k=>{
    const casti=new Set();
    uvnitr(k,i=>{
      const list=bunky.get(i);
      if(!list) return;
      for(const d of list) {
        if(--dotazy<=0 || casti.size>=220) break;
        if(!casti.has(d) && spada(d,k)) casti.add(d);
      }
    });
    return [...casti];
  };
  // U staveb s dílčími objemy bývá identifikátor bodu shodný s vnějším
  // obrysem hide_3d. Samotný bod často leží jen v jedné z několika lodí.
  // Poslední číslice říká druh prvku a budova z relace ji má jinou než bod.
  const obalky=new Map(), koren=id=>String(id).split('/')[0].slice(0,-1);
  for (const b of obrysy) {
    const id=koren(b.id);
    if(!obalky.has(id)) obalky.set(id,[]);
    obalky.get(id).push(b);
  }
  podlozVrsky(domy,obrysy,bunky,uvnitr);
  const pouzite=new Set(), mimo=[];
  // Na zámku bývá i kaple, radnice nebo knihovna. Celá budova je ale pořád zámek,
  // Špilberk kvůli kapli v křídle nezačne vypadat jako kostel. Bod leží často na nádvoří.
  const sidla=new Set(), katedraly=body.filter(p=>p.hlavni);
  for(const p of body) {
    if(!p.jmenem) continue;
    const [d]=(bunky.get(klic(p.x,p.z)) || []).filter(d=>!d.b.spodek && d.m2>=150 && d.m2<26000 && vBudove({p:d.b.p},p.x,p.z)).sort((a,b)=>b.m2-a.m2);
    if(!d || d.b.typ || katedraly.some(q=>vBudove(d.b,q.x,q.z))) continue;
    d.b.typ='castle';
    sidla.add(d.b);
  }
  for(const p of body) {
    if(dotazy<=0) break;
    if(p.oblouk) {
      const [obalka]=obrysy.filter(b=>!pouzite.has(b) && vBudove(b,p.x,p.z)).map(prvek).filter(k=>k.m2<6500).sort((a,b)=>b.m2-a.m2);
      const casti=obalka ? prunik(obalka).filter(d=>!d.b.rodic) : [];
      if(casti.length>1) {
        pouzite.add(obalka.b);
        rodina(obalka,casti,'monument');
        for(const d of casti) { d.b.dilOMT=true; d.b.omitka??=0xdacdb2; }
        continue;
      }
    }
    if(p.kostel && p.id!=null) {
      const obalka=obalky.get(koren(p.id))?.find(b=>vBudove(b,p.x,p.z));
      if(obalka && pouzite.has(obalka)) continue;
      // Spojený obrys nese číslo jiné budovy. U katedrály stačí, že její bod
      // leží uvnitř. Vlastní díly s výškami už tvar mají, doplníme jen účel.
      const podlePolohy=!obalka && p.hlavni && obrysy.filter(b=>!b.typ && !pouzite.has(b) && vBudove(b,p.x,p.z))
        .map(prvek).filter(k=>k.m2>=500 && k.m2<22000).sort((a,b)=>b.m2-a.m2)[0];
      if(podlePolohy) {
        const casti=prunik(podlePolohy).filter(d=>!d.b.rodic && (!d.b.typ || d.b.typ===p.typ));
        if(casti.length>=2) {
          pouzite.add(podlePolohy.b);
          rodina(podlePolohy,casti,p.typ);
          continue;
        }
      }
      if(obalka && plocha(obalka.p)<22000) {
        const k=prvek(obalka), casti=prunik(k);
        if(casti.length) {
          pouzite.add(obalka);
          kostel(k,casti,p.typ);
          continue;
        }
      }
    }
    const skupina=[], verejna=jeReprezentacni(p.typ) && p.id!=null && !jenBod(p);
    for (const d of bunky.get(klic(p.x,p.z)) || []) {
      if(--dotazy<=0) break;
      if(!obsahuje(d,p.x,p.z)) continue;
      const shoda=p.id!=null && String(d.b.id).startsWith(p.id+'/');
      // Různé oddělené obrysy sdílejí f.id. Shoda ID bez polohy nestačí.
      // Letmý bod obchodu nebo pamětní desky neurčuje účel celého domu.
      if(!shoda && (infraznacky.has(p.typ) || d.m2<24 || d.m2>(p.hlavni || verejna ? 26000 : 6500) || d.b.spodek)) continue;
      skupina.push({d,shoda});
    }
    if(!skupina.length && p.vira && p.vira!=='christian') { mimo.push(p); continue; }
    if(!skupina.length || sidla.size && skupina.some(({d})=>sidla.has(d.b))) continue;
    skupina.sort((a,b)=>Number(b.shoda)-Number(a.shoda) || b.d.m2-a.d.m2);
    const k=skupina[0].d;
    // Národní muzeum v Praze má mapa zároveň jako kancelářskou budovu.
    if(verejna) k.b.verejna??=p.typ;
    if(p.novostavba && !jenBod(p)) k.b.novostavba=true;
    if(p.palac) k.b.palac=true;
    if(p.hlavni && k.m2>6500 && !k.b.typ && !k.b.rodic) {
      // Svatý Petr nebo Lateránská bazilika. Díly k nim přiřadí vrsky.js podle
      // překryvu, protože obrys tu může být vyšší než ony (Mexiko).
      for(const {d} of skupina) if(d.m2>.9*k.m2 && !d.b.typ && !d.b.rodic) d.b.typ=p.typ;
    } else if(p.kostel && !k.b.rodicTyp) {
      const hlavni=skupina.reduce((a,{d})=>d.m2>a.m2 && d.m2<6500 ? d : a,k);
      // Věžák bez udané víry chrámem není, ani když ho tak mapa značí celý (Los Angeles).
      if((jenBod(p) || p.typ==='religious') && !p.hlavni && mrakodrap([hlavni])) continue;
      // Víra rozhoduje o podobě chrámu (svatyne.js), typ sám ji neřekne.
      if(p.vira && !hlavni.b.vira) { hlavni.b.vira=p.vira; if(!chramove.has(hlavni.b.typ)) hlavni.b.viraZBodu=true; }
      hlavni.b.typ=p.typ;
      kostel(hlavni,prunik(hlavni),p.typ);
    } else if(!k.b.typ && !k.b.rodicTyp && !(jenBod(p) && saly.has(p.typ) && k.b.h>=38)) {
      k.b.typ=p.typ==='station' ? 'train_station' : p.typ==='fuel' ? 'canopy' : p.typ;
    }
  }
  // Bod celého areálu chrámu leží často na nádvoří. Patří mu největší stavba hned vedle.
  for(const p of mimo) {
    if(dotazy<=0) break;
    const dosah=p.id!=null && !jenBod(p) ? 24 : 9, blizke=new Set();
    let nej;
    for(let i=-1;i<2;i++) for(let j=-1;j<2;j++) for(const d of bunky.get(klic(p.x+i*dosah,p.z+j*dosah)) || []) blizke.add(d);
    for(const d of blizke) {
      if(--dotazy<=0) break;
      if(d.b.typ || d.b.vira || d.b.rodic || d.b.rodicTyp || d.b.spodek || d.m2<22 || d.m2>3200 || d.b.h>26) continue;
      const vzd=Math.hypot(Math.max(d.x0-p.x,0,p.x-d.x1),Math.max(d.z0-p.z,0,p.z-d.z1)), cena=Math.sqrt(d.m2)-1.1*vzd;
      if(vzd<dosah && !(nej?.cena>=cena)) nej={d,cena};
    }
    if(nej) Object.assign(nej.d.b,{typ:p.typ,vira:p.vira,viraZBodu:true});
  }
  // Ostatní obálky hide_3d jen vážou podpěry, překlady a střechy.
  for(const b of obrysy) {
    if(dotazy<=0) break;
    if(pouzite.has(b)) continue;
    const k=prvek(b);
    if(k.m2>12500) continue;
    const casti=prunik(k).filter(d=>!d.b.rodic);
    if(casti.length<2) continue;
    const stejne=casti.length>=3 && casti[0].b.omitka!=null &&
      casti.every(d=>d.b.omitka===casti[0].b.omitka && !d.b.typ);
    if(!stejne && !casti.some(d=>d.b.spodek)) continue;
    rodina(k,casti);
    for(const d of casti) d.b.dilOMT=true;
  }
}
