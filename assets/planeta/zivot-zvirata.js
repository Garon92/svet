// Nejde o výskyt hlášený pozorovateli. Profil z atlasu vybere možné
// druhy, místní pokryv a terén omezí místa, kam je hra může doplnit.
import { generator, omez, klicBunky } from './prostor.js?v=27da7ac0';
import { pokryv, povrchCesty } from './meritko.js?v=27da7ac0';
import { prekazky } from './prekazky.js?v=27da7ac0';

const druhy={
  tukan:['Tukan','Všimni si dlouhého barevného zobáku. Při přeletu pod korunami se otevřou krátká zakulacená křídla.'],
  zoborozec:['Zoborožec','Všimni si zvláštního výrůstku na horní straně zobáku. Tito ptáci v lese roznášejí semena plodů.'],
  malpa:['Malpa','Dlouhý ocas pomáhá s rovnováhou. Sleduj, jak zvíře sedí na větvi a zvedá plod k tlamě.'],
  racekMorsky:['Racek u pobřeží','Při plachtění drží křídla roztažená. Všimni si tmavých konců dlouhých letek.'],
  ara:['Ara arakanga','Všimni si žlutého pásu na křídlech, zahnutého zobáku a dlouhého ocasu. Při letu se ary někdy drží ve dvojicích.'],
  morfo:['Motýl rodu Morpho','Modrá křídla při pohybu jako by blikala. Všimni si rozdílu mezi lícem a hnědým rubem křídel.'],
  motyl:['Motýl','Poznáš přední a zadní pár křídel? Sleduj, jak motýl mění směr nad porostem.'],
  holub:['Městský holub','Pozoruj, jak při hledání potravy kývá hlavou. Když se přiblížíš, může se celé hejno naráz zvednout.'],
  pevec:['Drobný pták v zeleni','Poslouchej, odkud se ozývá zpěv. Na zemi ptáček poskakuje a občas přeletí k jinému trsu trávy.'],
  kachna:['Kachna divoká','Zelenou hlavu a bílý proužek na krku má kačer ve svatebním šatu. Samice má nenápadné hnědé peří.'],
  liska:['Liška obecná','Poznáš ji podle huňatého ocasu se světlým koncem. Zkus se rozhlédnout na kraji lesa za soumraku.'],
  kapybara:['Kapybara','U vody se drží celá skupinka. Dokážeš najít i menší mláďata?'],
  tapir:['Tapír jihoamerický','Pohyblivý čenich vypadá trochu jako krátký chobot. Tapír se za potravou často vydává za šera.'],
};

const hrad=typ=>typ==='malpa'||typ==='tukan'||typ==='zoborozec';
const vzdalenost={tukan:61,zoborozec:61,malpa:64,racekMorsky:151,ara:185,morfo:36,motyl:27,holub:69,pevec:45,kachna:93,liska:102,kapybara:124,tapir:114,zebra:169};
const velikost={tukan:79,zoborozec:79,malpa:126,racekMorsky:146,ara:162,morfo:39,motyl:43,holub:78,pevec:43,kachna:76,liska:190,kapybara:116,tapir:166,zebra:176};
const mirnyPas=new Set(['CZE','SVK','POL','DEU','AUT','CHE','HUN','ROU','FRA','GBR',
  'ESP','ITA','LUX','NLD','BEL','DNK','SWE','FIN','NOR','EST','LVA','LTU','UKR','SVN','HRV','JPN']);
const amazonskeZeme=new Set(['BRA','PER','COL','BOL','ECU','VEN','GUY','SUR','GUF']);
const pi=Math.PI;
const tau=2*pi;
const sat=x=>omez(x,0,1);
const hladce=x=>x*x*(3-2*x);
const les=k=>k===10 || k===95;
const travnik=k=>k===20 || k===30;

export function amazonie(data) {
  const [delka,sirka]=data.origin;
  const oblast=data.oblast;
  return !!(oblast && (oblast.prales ?? oblast.biom===1) && amazonskeZeme.has(oblast.stat) &&
    delka>-78 && delka< -48 && sirka> -14 && sirka<6);
}

export function popisZvirete(typ) {
  if(typ==='pes') return {id:'zvire',nazev:'Pes na procházce',
    popis:'Sleduj vodítko. Když se člověk zastaví, pes má chvilku na očichání okolí.',
    puvod:'Cestu známe z mapy. Psa i člověka, který ho venčí, přidala hra.'};
  const druh=druhy[typ];
  if(!druh) return;
  return {id:'zvire',nazev:druh[0],popis:druh[1],puvod:
    'U tohoto zvířete hra vybrala vhodné prostředí podle oblasti a mapy povrchu. Nemáme zprávu o pozorování přímo na tomto místě. Polohu i chování vymyslela hra.'};
}

function mozneDruhy(data) {
  const {oblast:o,kod,domy}=data;
  if(!kod || ['led','tundra'].includes(o?.pas)) return [];
  const more=data.meta?.more || data.meta?.ocean || data.meta?.pobrezi;
  const vysledek=more && kod.includes(80) && (kod.includes(101) || domy?.length>12) ? ['racekMorsky'] : [];
  if(!o?.stat || !o.biom) return vysledek;
  const amazon=amazonie(data), [lon,lat]=data.origin;
  const koruny=o.prales && (o.stromy?.includes('prales') || o.dalsiStromy?.[6]==='prales');
  const dreviny=kod.includes(10)||kod.includes(95), zelen=kod.includes(30)||kod.includes(20);
  const lavka=data.trasy?.some(u=>u.most && !u.koleje && u.trida==='path' && u.w>=5);
  if(domy?.length>=6 && (kod.includes(102) || kod.includes(50) || zelen || lavka)) vysledek.push('holub');
  // U pobřeží a v ústí řek nemáme v rastru spolehlivou hranici
  // sladké a slané vody. Na smíšeném výřezu kachny vynecháme.
  const nejasnyBreh=o.pobrezi || data.meta && (data.meta.zaloha || data.waterLevel<1);
  if(!more && !nejasnyBreh && (mirnyPas.has(o.stat) || o.stat==='USA' || o.stat==='CAN') &&
     data.waterLevel<2350 && data.heights.some(y=>y<-.1)) vysledek.push('kachna');
  if(amazon) {
    if(dreviny) vysledek.push('morfo','ara','tapir');
    if(dreviny && koruny) {
      vysledek.push('tukan');
      if(lon> -73 && lon< -51 && lat> -11 && lat<3) vysledek.push('malpa');
    }
    if((dreviny || zelen || kod.includes(90)) && data.heights.some(y=>y<=0)) vysledek.push('kapybara');
  } else {
    const borneo=lon>108 && lon<120 && lat> -4.5 && lat<7.5 && ['MYS','BRN','IDN'].includes(o.stat);
    const kongo=lon>8 && lon<28 && lat> -6 && lat<5 && ['GAB','COG','COD','CMR','GNQ'].includes(o.stat);
    if(koruny && dreviny && (borneo || kongo)) vysledek.push('zoborozec');
    else if((dreviny || zelen) && (!o.prales || koruny)) vysledek.push('pevec');
    if(zelen || (dreviny && o.prales)) vysledek.push('motyl');
    if(mirnyPas.has(o.stat) && dreviny && zelen) vysledek.push('liska');
    if(o.pas==='savana' && ['KEN','TZA'].includes(o.stat) && zelen) vysledek.push('zebra');
  }
  return vysledek;
}

function vhodne(typ,data,x,z,y,k) {
  const vyska=y+(data.waterLevel||0);
  if(typ==='holub') return vyska<2400 && (k===102 || k===50 || k===30);
  if(typ==='pevec') return vyska<2390 && (les(k) || travnik(k) || k===41);
  if(typ==='motyl') return vyska<2460 && (travnik(k) || les(k));
  if(typ==='zebra') return vyska<2340 && travnik(k);
  if(typ==='liska') {
    if(vyska>2170 || !(les(k) || travnik(k))) return false;
    return [[16,0],[-16,0],[0,16],[0,-16]].some(([u,v])=>{
      const druh=pokryv(data,x+u,z+v);
      return les(k) ? travnik(druh) : les(druh);
    });
  }
  if(vyska>=1180) return false;
  return typ==='kapybara' ? les(k) || travnik(k) || k===90 : les(k);
}

// Plavání podél břehu. Ověříme obě strany dráhy i vodu mezi nimi,
// aby pár nevplul na pobřeží při otáčení. Samotné volné moře nestačí.
function zatoka(teren,budova,cesta,x,z,nahoda) {
  if(teren(x,z)>-.1 || budova(x,z)>0) return;
  const u=tau*nahoda();
  for(let i=0;i<8;i++) {
    const a=u+i*pi/4, dx=Math.cos(a), dz=Math.sin(a);
    if(teren(x+dx*18,z+dz*18)<.1) continue;
    const radius=3+3*nahoda();
    let volno=true;
    for(let n=-4;n<=4 && volno;n++) for(const k of [-1.6,0,1.6]) {
      const t=radius*n/4, b=x+dx*k-dz*t, c=z+dz*k+dx*t;
      if(teren(b,c)>-.06 || budova(b,c)>0 || cesta(b,c)) { volno=false; break; }
    }
    if(volno) return {x,z,dx:-dz,dz:dx,radius,start:nahoda()*tau};
  }
}

// Uprostřed dlouhého mostu nemusí být v okolí žádná dlažba ani trávník.
// Najdeme pěší pás v úrovni mostovky bez provozu a opřeme o něj i vzlet.
function mostovka(data,cesta,budova,x,z,smer) {
  let nej=14, misto;
  for(const u of data.trasy || []) {
    if(!u.most || u.koleje || u.trida!=='path' || u.w<5 || u.podtrida==='cycleway') continue;
    for(let i=1;i<u.p.length;i++) {
      const [a,b]=u.p[i-1],[c,d]=u.p[i],l=Math.hypot(c-a,d-b);
      if(l<.1) continue;
      const dx=(c-a)/l,dz=(d-b)/l;
      const t=omez((x-a)*dx+(z-b)*dz,0,l);
      const r=Math.hypot(x-a-dx*t,z-b-dz*t);
      if(r>=nej) continue;
      const od=dx*Math.sin(smer)-dz*Math.cos(smer)>0 ? 1 : -1;
      const px=a+dx*(t+od*8)-dz*u.w*.15, pz=b+dz*(t+od*8)+dx*u.w*.15;
      const h=cesta.most(px,pz);
      if(!Number.isFinite(h)) continue;
      const volno=(v,w)=>Math.abs(cesta.most(v,w)-h)<.41 && budova(v,w,h)<=h;
      if(!volno(px,pz) || !volno(px+dx,pz+dz) || !volno(px-dx,pz-dz)) continue;
      misto={x:px,z:pz,dx,dz,radius:1,volno,start:.46,most:true,cesta:cesta.most,
        rozlet:{uhel:Math.atan2(-dz,dx),r:3.47}};
      nej=r;
    }
  }
  return misto;
}

// Zvíře držíme na krátkém ověřeném úseku. Nevede přes zeď, skálu,
// vodu ani silnici. Hloubku lesa ověřujeme ještě v okolních buňkách.
function stanoviste(typ,data,teren,budova,cesta,x,z,nahoda) {
  if(typ==='racekMorsky') return morskyBreh(data,teren,budova,x,z,nahoda);
  if(typ==='kachna') return zatoka(teren,budova,cesta,x,z,nahoda);
  const y=teren(x,z);
  if(y<=.06 || !vhodne(typ,data,x,z,y,pokryv(data,x,z))) return;
  const holub=typ==='holub', drobny=holub || typ==='pevec';
  if(holub && pokryv(data,x,z)!==102) {
    // Otevřený trávník, širší chodník nebo nádvoří. Pole mimo město
    // ani hluboká zástavba bez volného prostranství nejsou stanovištěm.
    let obec=false;
    for(let i=0;i<8;i++) {
      const a=i*pi/4,u=x+27*Math.sin(a),v=z+27*Math.cos(a);
      if(pokryv(data,u,v)===50 || budova(u,v)>teren(u,v)) obec=true;
    }
    if(!obec) return;
  }
  const volno=(a,b)=>{
    const h=teren(a,b), u=cesta(a,b);
    return h>.04 && budova(a,b,h)<=h && (!u || holub && u>.15);
  };
  if(!volno(x,z)) return;
  if(typ==='kapybara') {
    let voda=false;
    for(let i=0;i<8;i++) {
      const t=i*pi/4;
      for(const r of [7,15,23]) if(teren(x+Math.cos(t)*r,z+Math.sin(t)*r)<=0) voda=true;
    }
    if(!voda) return;
  }
  if(typ==='ara'||typ==='tapir'||hrad(typ)) {
    let dreviny=0;
    for(let i=0;i<8;i++) {
      const t=i*pi/4;
      const a=x+Math.sin(t)*23, b=z+Math.cos(t)*23;
      if(les(pokryv(data,a,b)) && volno(a,b)) dreviny++;
    }
    if(dreviny<6) return;
  }
  const smer=tau*nahoda(),dx=Math.cos(smer),dz=Math.sin(smer);
  const radius=hrad(typ) ? 1 : typ==='liska' ? 8 : drobny ? 1 : typ==='motyl' || typ==='morfo' ? 2 : 5;
  for(let i=-radius;i<=radius;i++) {
    const a=x+dx*i, b=z+dz*i;
    if(!volno(a,b) || Math.abs(teren(a,b)-teren(a+dx,b+dz))>.48) return;
  }
  // Směr krátkého přeletu volíme jednou, v nejotevřenější části
  // prostoru. V úzkém dvoře nebo mezi domy je oblouk kratší.
  let rozlet;
  if(drobny) {
    let nej=-1;
    for(let i=0;i<8;i++) {
      const a=smer+i*pi/4;
      let r=0;
      for(;r<10;r++) {
        const u=x+Math.sin(a)*(r+1),v=z+Math.cos(a)*(r+1);
        if(teren(u,v)>y+1.6 || budova(u,v,y)>y+.72) break;
      }
      if(r>nej) { nej=r; rozlet={uhel:a,r:Math.max(1.05,r*.43)}; }
    }
  }
  return {x,z,dx,dz,radius,volno,start:nahoda()*tau,cesta,rozlet};
}

function skupina(typ,s,teren,budova,nahoda) {
  const lide=[], {x,z,dx,dz}=s;
  const n=typ==='malpa' ? 2 : typ==='racekMorsky' ? 1+Math.floor(nahoda()*3) : typ==='ara' ? 2+Math.floor(nahoda()*3) :
    typ==='holub' ? 3+Math.floor(nahoda()*3) :
    typ==='kachna' ? 2 : typ==='pevec' ? 1+Math.floor(1.47*nahoda()) :
    typ==='kapybara'||typ==='zebra' ? 3+Math.floor(nahoda()*3) :
    typ==='morfo' ? 4 : typ==='motyl' ? 2 : 1;
  if(typ==='ara') {
    let y=teren(x,z);
    for(let i=0;i<24;i++) {
      const t=i*pi/12,a=x+27*Math.sin(t),b=z+27*Math.cos(t);
      y=Math.max(y,teren(a,b),budova(a,b));
    }
    if(y-teren(x,z)>15) return [];
    s.vyska=y+21+nahoda()*8;
  }
  const rychlost=typ==='ara' ? 9.84 : typ==='liska' ? 1.06 : typ==='holub' ? .34 : .64;
  for(let i=0;i<n;i++) {
    let u=x,v=z;
    if(i && typ!=='kachna' && typ!=='racekMorsky' && !hrad(typ)) {
      const r=typ==='zebra' ? 5 : typ==='holub' ? 1.64 : typ==='kapybara' ? 2.5 : 1.4;
      u+=r*Math.cos(tau*i/n);
      v+=r*Math.sin(tau*i/n);
      if(typ!=='ara' && (!s.volno(u,v) || !s.volno(u+dx*s.radius,v+dz*s.radius) ||
        !s.volno(u-dx*s.radius,v-dz*s.radius))) continue;
    }
    const mlade=(typ==='kapybara'||typ==='zebra'||typ==='malpa') && i===n-1;
    const meritko=mlade ? .62 : (typ==='motyl' ? .71 : 1)*(.9+.16*nahoda());
    const barva=typ==='kachna' ? (i+nahoda())*.5 : nahoda();
    lide.push({typ,barva,rychlost,velikost:meritko,trasa:{plaz:true,vozovka:typ==='holub'},
      tvor:{s,x:u,z:v,i},pricny:0,dx,dz,krok:0,dohled:vzdalenost[typ]});
  }
  return lide;
}

// Stanoviště dopočítáme až poblíž hráče. Při odletu a návratu zůstávají
// stejná, protože osivo určuje poloha výřezu, druh a buňka.
export function prirodaKolem(data,teren,budova,lokalita) {
  const typy=lokalita==='online' ? mozneDruhy(data) : [];
  const cesty=povrchCesty(data);
  const {naraz:kmen,kmen:vyhledej}=prekazky(data);
  // Síť buněk začíná uprostřed prvního světa a pokračuje i do sousedních. Buňku s místem
  // přistání hráč uvidí jako první, zvířata se proto usadí kolem něj.
  const [sx,sz]=data.spawn || [0,0], ulozene=new Map(), [px,pz]=data.posunSveta || [0,0], prvniSvet=!px && !pz;
  function pobliz(x,z,lide,smer=0) {
    for(const typ of typy) {
      const krok=velikost[typ], dosah=vzdalenost[typ]+56+krok*.5;
      const domaX=Math.round(sx/krok), domaZ=Math.round(sz/krok);
      for(let a=Math.ceil((x-dosah+px)/krok);a<=(x+dosah+px)/krok;a++)
        for(let b=Math.ceil((z-dosah+pz)/krok);b<=(z+dosah+pz)/krok;b++) {
          const k=typ+' '+a+' '+b;
          if(!ulozene.has(k)) {
            const doma=prvniSvet && a===domaX && b===domaZ, X=doma ? sx : a*krok-px, Z=doma ? sz : b*krok-pz;
            const nahoda=generator(['zvirata',typ,klicBunky(data,a*krok-px,b*krok-pz,krok)]);
            const ptak=typ==='holub' || typ==='pevec';
            const n=typ==='racekMorsky' ? 19 : hrad(typ) || typ==='tapir' ? 13 : typ==='kapybara' ? 18 : typ==='kachna' ? 32 :
              typ==='liska' ? 13 : ptak ? (doma ? 46 : 10) : 4;
            let oblast=typ==='holub' && doma ? mostovka(data,cesty,budova,sx,sz,smer) : null;
            for(let i=0;i<n && !oblast;i++) {
              // Podrost u výchozího bodu se dá prohlédnout i bez letu.
              // Platí pro něj stejné podmínky výšky a pokryvu.
              const rozsah=doma && (typ==='morfo' || typ==='motyl') && !i ? 9 : krok*.84;
              let u=X+(nahoda()-.5)*rozsah, v=Z+(nahoda()-.5)*rozsah;
              // Jen při prvním načtení výchozí buňky upřednostníme u ptáků
              // volné místo na dohled. Při otočení kamery už hejno nepřesouváme.
              if(doma && i<9 && (hrad(typ)||typ==='tapir')) {
                const r=(typ==='tapir'?14:typ==='malpa'?10.5:6.4)+nahoda()*3.4;
                const azimut=smer+(typ==='malpa'?-.36:typ==='tapir'?.48:.062)+(nahoda()-.5)*.49;
                u=sx+r*Math.sin(azimut);
                v=sz-r*Math.cos(azimut);
              }
              if(ptak && doma && i<39) {
                const r=typ==='pevec' && i<15 ? 4.25+nahoda()*2.13 : 5.1+nahoda()*(i<15 ? 4.3 : 12.2);
                const azimut=smer+(i<15 ? (.5-nahoda())*(typ==='pevec' ? .81 : 1.25) : i*2.4);
                u=sx+r*Math.sin(azimut);
                v=sz-r*Math.cos(azimut);
                if(i<15 && budova((u+sx)/2,(v+sz)/2)>teren(sx,sz)+1.4) continue;
              }
              if(Math.max(Math.abs(u),Math.abs(v))>1040) continue;
              oblast=stanoviste(typ,data,teren,budova,cesty,u,v,nahoda);
            }
            if(oblast) {
              oblast.kmen=kmen;
              oblast.vyhledej=vyhledej;
              oblast.vychozi=doma;
            }
            ulozene.set(k,oblast ? skupina(typ,oblast,teren,budova,nahoda) : []);
          }
          lide.push(...ulozene.get(k));
        }
    }
  }
  return {typy,pobliz,vetve:typy.some(hrad)};
}

// Kmeny přijdou až s detailní dlaždicí lesa. Hledáme volný průchod
// v okolí původní stezky a po obou stranách zkontrolujeme i délku těla.
function obejdiKmen(o,t,teren) {
  const s=o.tvor.s;
  if(o.typ==='ara' || o.typ==='racekMorsky' || (o.typ==='holub' || o.typ==='pevec') && o.vyskaLetu) return true;
  const vzduch=!!o.vyskaLetu;
  const r=vzduch ? .09 : o.typ==='tapir' || o.typ==='zebra' ? .4 : o.typ==='kapybara' ? .255 : .158;
  const n= vzduch ? .17 : r*1.57;
  const x=o.x,z=o.z,y=o.vyskaLetu || (s.most ? s.cesta(x,z) : teren(x,z));
  const puvodni=o.bok || 0;
  const bezpecne=(k,d)=>{
    const a=x-s.dz*k+o.dx*d,b=z+s.dx*k+o.dz*d;
    return !s.kmen(a,b,y,r) && (vzduch || (s.volno(a,b) && (s.most || Math.abs(teren(a,b)-y)<.67)));
  };
  const volno=k=>bezpecne(k,0) && bezpecne(k,n) && bezpecne(k,-n);
  let nej=Infinity, posun;
  for(let i=0;i<15;i++) {
    const k=(i%2 ? -1 : 1)*Math.ceil(i*.5)*.352;
    const cena=Math.abs(k)+Math.abs(k-puvodni)*.83;
    if(cena>=nej || !volno(k)) continue;
    const vyhled=bezpecne(k,n+.54) ? 0 : 1.64;
    if(cena+vyhled<nej) { nej=cena+vyhled; posun=k; }
    if(nej<.01) break;
  }
  if(posun==null) return false;
  const dt=t-o.casObchazky;
  if(dt>=0 && dt<.5) {
    const k=omez(posun,puvodni-1.6*dt,puvodni+1.6*dt);
    if(volno(k)) posun=k;
  }
  o.casObchazky=t;
  o.bok=posun;
  o.x=x-s.dz*posun;
  o.z=z+s.dx*posun;
  return true;
}

function zaLetu(o,x,z,vx,vz,y,sklon,naklon) {
  const v=Math.max(.001,Math.hypot(vx,vz));
  o.x=x; o.z=z;
  o.dx=vx/v; o.dz=vz/v;
  o.vyskaLetu=y;
  o.sklon=sklon; o.pricny=naklon;
}

function ptak(o,t) {
  const {s,i}=o.tvor,more=o.typ==='racekMorsky';
  const a=.349*t+s.start-.139*i,r=(more?19:28)+1.3*(i%2 ? i : -i);
  const v=Math.sin(a), u=Math.cos(a);
  const f=t*21+o.barva*17;
  const y=s.vyska+3.1*Math.sin(a*2)+i*.44+.19*Math.sin(f);
  zaLetu(o,s.x+r*u,s.z+r*v,-v,u,y,.19*Math.cos(a*2),-.216);
  o.krok=hladce(sat((more?.27:.66)+Math.sin(a*4+o.barva)));
  o.faze=f;
}

function motyl(o,t,teren) {
  const {x,z}=o.tvor;
  const u=t*(.84+.24*o.barva)+o.barva*35;
  const a=x+1.52*Math.cos(u)+.39*Math.sin(2.4*u);
  const b=z+1.13*Math.sin(u)+.54*Math.sin(2*u);
  const h=teren(a,b)+1.08+.484*Math.sin(1.71*u)+.106*Math.sin(7.7*u);
  zaLetu(o,a,b,-1.52*Math.sin(u)+.936*Math.cos(2.4*u),1.13*Math.cos(u)+1.08*Math.cos(2*u),
    h,.288*Math.cos(1.71*u),.58*Math.sin(2.4*u));
  o.faze=t*(34+o.barva*13)+o.barva*84;
}

function prelet(o,t,p,teren) {
  const {s,x,z,i}=o.tvor;
  const maly=o.typ==='pevec';
  o.most=s.most;
  if(s.ulekl!=null && t<s.ulekl) s.ulekl=undefined;
  const u=t*.487+o.barva*13.7;
  const rytmus=maly ? 9+s.start : 24+3*s.start;
  const zacatek=s.vychozi && maly ? 6.41-s.start*.14 : s.start*1.21+rytmus*.4;
  const delka=maly ? 3.86 : 5.34;
  // Při přiblížení k hejnu, které už je ve vzduchu, nezačínáme nový
  // vzlet. Další přelety se počítají od posledního skutečného vzletu.
  let odlet=(t-(s.ulekl ?? -zacatek))%rytmus;
  if(odlet>delka+.34 && (s.ulekl==null || t>s.ulekl+9) && !p.leti &&
     Math.abs((s.most ? s.cesta(x,z) : teren(x,z))-p.y)<2 &&
     (p.x-x)**2+(p.z-z)**2<(maly ? 10 : 16)) {
    s.ulekl=t;
    odlet=0;
  }
  const a=odlet-.062*i;
  const v=x+.81*Math.sin(u),w=z+.51*Math.cos(u);
  o.vyskaLetu=0;
  o.faze=t*9+o.barva*34;
  o.krok=.57;
  if(a<0 || a>delka) {
    zaLetu(o,v,w,.81*Math.cos(u),-.51*Math.sin(u),0,0,0);
    if(maly) o.poskoceni=.065*Math.max(0,Math.sin(t*7.33+o.barva*19))**6;
    return;
  }
  const h=pi*a/delka, r=s.rozlet.r*(1+.12*o.barva), k=s.rozlet.uhel+pi+.094*i;
  const X=v+r*(Math.sin(2*h+k)-Math.sin(k)),Z=w+r*(Math.cos(2*h+k)-Math.cos(k));
  const vyska=(maly ? 2.56 : 4.72)*Math.sin(h)+.41*Math.sin(2*h);
  const zem=s.most ? s.cesta(v,w) : teren(v,w)+(maly ? 0 : s.cesta(v,w));
  if(!Number.isFinite(zem)) {
    zaLetu(o,x,z,s.dx,s.dz,0,0,0);
    return;
  }
  o.poskoceni=0;
  zaLetu(o,X,Z,Math.cos(2*h+k),-Math.sin(2*h+k),zem+vyska,.42*Math.cos(h),.21);
  o.faze=t*(maly ? 67 : 41)+o.barva*31; o.krok=0;
}

function plave(o,t,teren,pocasi) {
  const {s,i}=o.tvor;
  const u=t*.61/s.radius+s.start-.15*i;
  const krok=u+.14*Math.sin(u*2);
  const a=Math.sin(krok)*s.radius,b=Math.cos(krok)*.789+(i ? .497 : -.497);
  const x=s.x+s.dx*a-s.dz*b,z=s.z+s.dz*a+s.dx*b;
  const hloubka=-teren(x,z);
  if(hloubka<.055) return false;
  const v=Math.cos(krok)*s.radius,w=-Math.sin(krok)*.789;
  const vlna=.027*Math.sin(.31*x+.73*z-2.79*t)+.014*Math.sin(-1.04*x+.91*z-3.68*t);
  zaLetu(o,x,z,s.dx*v-s.dz*w,s.dz*v+s.dx*w,.025+vlna*(.44+.66*(pocasi?.vitr||.36))*sat(hloubka),.037*Math.sin(t*2.7),vlna);
  o.faze=t*2.7+o.barva*12;
  return true;
}

function savec(o,t,p,teren) {
  const {x,z,s}=o.tvor;
  const q=t*o.rychlost/s.radius+s.start+o.barva;
  const a=q+.72*Math.sin(q*2)*.5;
  const u=Math.cos(a), v=Math.sin(a);
  let poloha=s.radius*v;
  const b=x+s.dx*poloha, c=z+s.dz*poloha;
  if(o.lek && t<o.lek.od) o.lek=null;
  if(!p.leti && !o.lek && (p.x-b)**2+(p.z-c)**2<29 && Math.abs(teren(b,c)-p.y)<2) {
    const kam=(p.x-b)*s.dx+(p.z-c)*s.dz<0 ? 1 : -1;
    o.lek={od:t,kam};
  }
  if(o.lek) {
    const vek=t-o.lek.od;
    const vaha=hladce(sat(Math.min(vek/2.54,(10-vek)/3.2)));
    poloha+=(o.lek.kam*s.radius-poloha)*vaha;
    if(vek>=10) o.lek=null;
  }
  let rychlost=u*(1+.72*Math.cos(2*q))*o.rychlost;
  const dt=t-o.minule;
  if(dt>0 && dt<.6) rychlost=(poloha-o.posun)/dt;
  const smer=omez(rychlost*4,-1,1);
  const stranou=Math.sqrt(Math.max(0,1-smer*smer))*Math.sign(v);
  o.minule=t; o.posun=poloha;
  o.x=x+s.dx*poloha; o.z=z+s.dz*poloha;
  o.dx=s.dx*smer-s.dz*stranou; o.dz=s.dz*smer+s.dx*stranou;
  o.krok=sat(Math.abs(rychlost)/o.rychlost);
  o.faze=(poloha/s.radius+1)*s.radius/(o.typ==='zebra' ? .19 : o.typ==='liska' ? .1 : .128);
}

// Nejdříve skutečně načtený kmen, potom volné místo na větvi proti
// otevřené straně podrostu. Bez vhodného stromu nezůstane ve vzduchu
// viset zvíře ani větev. Polohu sdílí celá skupina.
function naVetvi(o,t,p,teren) {
  const {s,i}=o.tvor;
  if(s.aktualizace!==t) {
    s.aktualizace=t;
    const k=s.vyhledej(s.x,s.z,s.vychozi?15:11.5);
    if(k!==s.strom) {
      s.strom=k;
      s.vetev=null;
      if(k) {
        const y=k.y+2.139+.197*s.start;
        const smer=Math.atan2(s.z-k.z,s.x-k.x);
        for(let j=0;j<8;j++) {
          const a=smer+j*2.39996,dx=Math.cos(a),dz=Math.sin(a);
          let volna=true;
          for(let d=Math.max(1.14,k.r+.54);d<=3.81;d+=.42) {
            const x=k.x+d*dx,z=k.z+d*dz;
            if(teren(x,z)>y-2.02 || !s.volno(x,z) || s.kmen(x,z,y,.29)) { volna=false;break; }
          }
          if(volna) {s.vetev={x:k.x,y,z:k.z,dx,dz};break;}
        }
      }
    }
  }
  const v=s.vetev;
  if(!v) return false;
  const primat=o.typ==='malpa';
  const d=i ? 1.516 : 2.296;
  const x=v.x+v.dx*d,z=v.z+v.dz*d;
  const poloha=t+o.barva*17;
  // Orientaci volíme bez kmitání hlavy, jinak by se při pohledu
  // kolmo na větev celá postava v každé periodě otočila o půl kruhu.
  const zaklad=(i?-1:1)*.94;
  const uhel=zaklad+.206*Math.sin(poloha*.64);
  const keMne=(v.dx*x+v.dz*z)*Math.cos(zaklad)+(v.dx*z-v.dz*x)*Math.sin(zaklad);
  const smer=s.vychozi && keMne>0 ? -1:1;
  const a=smer*(v.dx*Math.cos(uhel)-v.dz*Math.sin(uhel));
  const b=smer*(v.dz*Math.cos(uhel)+v.dx*Math.sin(uhel));
  o.faze=t*34+o.barva*8;
  o.sedi=true;
  zaLetu(o,x,z,a,b,v.y,0,0);
  if(primat) return true;
  const perioda=13.7+o.barva*6.8;
  let doba=(t+s.start*.364+perioda-.21)%perioda;
  if(s.odlet!=null && s.odlet>t) s.odlet=undefined;
  if(s.odlet!=null && t-s.odlet<perioda) doba=t-s.odlet;
  if(doba>6 && Math.hypot(p.x-x,p.z-z,p.y+1.6-v.y)<2.57) { s.odlet=t; doba=0; }
  if(doba<0 || doba>4.17) return true;
  // Krátký přelet pod klenbou, mimo vlastní kmen. Při sednutí se
  // roztažené letky složí, dráha končí v úrovni větve.
  const h=doba*pi/4.17;
  const u=3.12*(1-Math.cos(2*h)), w=2.15*Math.sin(2*h);
  const x1=x+u*v.dx-w*v.dz, z1=z+u*v.dz+w*v.dx;
  const dopredu=3.12*Math.sin(2*h),stranou=2.15*Math.cos(2*h);
  const y=v.y+Math.sin(h)*Math.max(1.84,teren(x1,z1)-v.y+2);
  o.sedi=false;
  zaLetu(o,x1,z1,dopredu*v.dx-stranou*v.dz,dopredu*v.dz+stranou*v.dx,y,
    .293*Math.cos(h),-.237*Math.sin(h));
  return obejdiKmen(o,t,teren);
}

// Bílá silueta nad pobřežím. Hledáme moře s blízkou souší, nikoli
// neurčenou vodní plochu či otevřený oceán uprostřed výřezu.
function morskyBreh(data,teren,budova,x,z,nahoda) {
  if(teren(x,z)>-.08 || pokryv(data,x,z)!==80) return;
  for(let i=0;i<8;i++) {
    const a=pi*i/4,dx=Math.sin(a),dz=Math.cos(a);
    const v=teren(x+48*dx,z+48*dz);
    if(v<=0 || v>13) continue;
    const u=x-dx*14,w=z-dz*14;
    let volno=true;
    for(let j=0;j<16;j++) {
      const t=pi*j/8,b=u+Math.sin(t)*23,c=w+Math.cos(t)*23;
      if(teren(b,c)>1.4 || budova(b,c)>2) {volno=false;break;}
    }
    if(volno) return {x:u,z:w,dx,dz,start:nahoda()*tau,vyska:4.7+nahoda()*4.1};
  }
}

export function polohaZvirete(o,t,p,hodina,pocasi,teren) {
  const noc=pocasi?.den!=null ? pocasi.den<.39 : hodina<5.5 || hodina>=19;
  switch(o.typ) {
    case 'morfo': case 'motyl':
      if(noc || pocasi?.voda>.43 || pocasi?.zdroj?.teplota<10 || pocasi?.rok?.zima>.52) return false;
      motyl(o,t,teren); break;
    case 'malpa': case 'tukan': case 'zoborozec':
      return !noc && naVetvi(o,t,p,teren);
    case 'ara': case 'racekMorsky':
      if(noc) return false;
      ptak(o,t); break;
    case 'kachna':
      return !noc && !(pocasi?.led?.jezera>.6) && plave(o,t,teren,pocasi);
    case 'pevec': case 'holub':
      if(noc) return false;
      prelet(o,t,p,teren); break;
    default:
      if((o.typ==='tapir'||o.typ==='liska') && hodina>9 && hodina<16 && o.barva<.59) return false;
      savec(o,t,p,teren);
  }
  return obejdiKmen(o,t,teren);
}
