import { typ, architektura, vlastnostiPruceli, ctvrt, secti, statistika, sklonStrechy } from './ctvrt.js?v=ee586d93';
// Nezávislé na vykreslovači. Každý půdorys nese původ výšky až k průzkumu.
import { meze, omez, generator, vBudove } from './prostor.js?v=ee586d93';
import { bezOmitky } from './mistni-raz.js?v=ee586d93';
import { lzeZastresit } from './domy.js?v=ee586d93';
import { zed, rozlis, odhadPrvku, jeReprezentacni, trida } from './ucel.js?v=ee586d93';
import { sikmyPrurez, ulozKrov } from './strechy.js?v=ee586d93';
import { krov } from './krov.js?v=ee586d93';
import { volbaKrovu, maSikmou } from './krov-domu.js?v=ee586d93';
import { podSklem, vyskaSkleniku } from './sklenik.js?v=ee586d93';
import { oznacUcel } from './stavby-popisy.js?v=ee586d93';
import { porovnani, vedlejsi, mezOdhadu, pomerRastru } from './podobne-domy.js?v=ee586d93';
import { barvyCelku, jadraVezaku } from './odskoky.js?v=ee586d93';
import { jePristresek, vyskaPristresku, postavPristresek } from './pristresky.js?v=ee586d93';
import { znakyPruceli, stara, jeHrazdeny, prostyUstav } from './sloh.js?v=ee586d93';
import { kodOken } from './okna-zeme.js?v=ee586d93';
import { barvaZMapy } from './barvy-mapy.js?v=ee586d93';
import { jeKulna, vzhledKulny } from './kulny.js?v=ee586d93';
import { obkladDomu } from './stavivo-kraje.js?v=ee586d93';
import { druhStavby, smisenyDum, rokStavby, stavivo, tvarStrechy } from './znacky-domu.js?v=ee586d93';

function cislo(h, max) {
  if(typeof h==='number') return h>0 && h<max ? h : 0;
  if(typeof h!=='string' || h.length>35) return 0;
  const text=h.trim().toLowerCase().replace(',','.');
  const m=/^(\d+(?:\.\d+)?|\.\d+)\s*(m|cm|metres?|meters?)?$/.exec(text);
  if(m) {
    const n=+m[1]/(m[2]==='cm'?100:1);
    return n>0 && n<max ? n : 0;
  }
  // Některé stavební údaje používají stopy a palce. Ověříme celou
  // hodnotu včetně jednotek, takže rozsah ani volný text není výška.
  const f=/^(\d+(?:\.\d+)?)\s*(?:ft\.?|feet|foot|'|′)(?:\s*(\d+(?:\.\d+)?)\s*(?:in\.?|"|″))?$/.exec(text);
  if(!f || f[2] && (+f[2]>=12 || !Number.isInteger(+f[1]))) return 0;
  const v = (+f[1]*12+(+f[2] || 0))*.0254;
  return v > 0 && v < max ? v : 0;
}

// Dlaždice OpenMapTiles nemají pole pro stavivo. Dům bez vlastní barvy dostane místo ní
// pevnou barvu podle building:material, pro sklo vždy #5a81a0. Je to kód, ne nátěr.
// https://github.com/openmaptiles/openmaptiles/blob/master/layers/building/building.sql
const kodyStaviva={'#5a81a0':'glass','#bd8161':'brick','#dadbdb':'plaster','#d48741':'wood','#d3c2b0':'concrete',
  '#b7b1a6':'metal','#b4a995':'stone','#9d8b75':'mud','#6a7880':'cement_block','#b3b0a9':'timber_framing'};
// Pilíře, atiky a jiné díly bez oken nemají styl domu, barvu jim dá přímo stavivo.
const barvaStaviva={glass:0x64879f,brick:0xa5694f,plaster:0xdadbdb,wood:0x8a6242,concrete:0xc4beb3,
  metal:0xaaadac,stone:0xb4a995,mud:0xa98a68,cement_block:0x9f9d97,timber_framing:0xb3b0a9};
// Tahle staviva rozhodují o podobě stěny sama, u ostatních se díl řídí hlavní hmotou budovy.
const urcujici=new Set(['glass','brick','wood']);

export function atributyBudovy(t) {
  const vyska = cislo(t.height,1200), model = cislo(t.render_height,1200);
  const pocet = t['building:levels'] ?? t.levels;
  const levels = typeof pocet==='string' && !/^\d+(?:[.,]\d+)?$/.test(pocet.trim()) ? 0 : cislo(pocet,300);
  const spodek = cislo(t.min_height ?? t.render_min_height,1200);
  const info = { h: vyska || model };
  const druh=t.building && t.building!=='yes' ? t.building : t.class;
  for (const [k,v] of [['typ',druhStavby(druh)],['subtype',t.subtype],['tvar',tvarStrechy(t['roof:shape'])],
      ['material',stavivo(t['building:material'])],['materialStrechy',t['roof:material']]]) {
    if (typeof v==='string' && /^[a-z_-]{2,43}$/.test(v)) info[k]=v;
  }
  if (smisenyDum(druh)) info.sObchodem=true;
  const rok=rokStavby(t.start_date);
  if (rok) { info.rok=rok; info.rokZMapy=true; }
  if (+t['roof:levels']>0 && +t['roof:levels']<9) info.podkrovi=true;
  const hreben=cislo(t['roof:height'],250);
  if (hreben) info.vyskaStrechy=hreben;
  if (['along','across'].includes(t['roof:orientation'])) info.orientaceStrechy=t['roof:orientation'];
  const azimut=t['roof:direction'];
  if (azimut!=null && azimut!=='' && +azimut>=0 && +azimut<=360) info.smerStrechy=+azimut;
  if (vyska) info.mereni = true;
  if (levels) info.levels = levels;
  if (spodek) info.spodek = spodek;
  const kod = typeof t.colour==='string' ? kodyStaviva[t.colour.toLowerCase()] : undefined;
  if (kod && !info.material) { info.material=kod; info.kodStaviva=barvaZMapy(t.colour); }
  const zed = barvaZMapy(t['building:colour'] ?? (kod ? undefined : t.colour)), strecha = barvaZMapy(t['roof:colour'], true);
  if (zed !== undefined) info.omitka = zed;
  if (strecha !== undefined) info.barvaStrechy = strecha;
  return info;
}

function pocetVrcholu(o) {
  let n = o.p.length;
  for (const dvur of o.diry || []) n += dvur.length;
  return n;
}

// Dlaždice pro hráče se mění až při 846 m od středu. Vybereme postupně
// čtvercové pásy o šířce jednoho dílu včetně všech ulic a malých domů.
// Při vyčerpání rozpočtu rozhoduje v posledním pásu význam pro siluetu.
export function vyberSektory(seznam, pocet, limit) {
  const vse = seznam.length;
  let vrcholy = 0;
  for (const o of seznam) vrcholy += pocetVrcholu(o);
  if (vse <= pocet && vrcholy <= limit) return { vse, vynechano:0, vnitrek:0, vrcholy };
  const serazeno = seznam.map(o => {
    const {x0,x1,z0,z1} = meze(o.p);
    const vzd = Math.max(x0,-x1,z0,-z1,0);
    const pas = Math.floor(vzd / 256);
    const vyznam = Math.hypot(x1-x0,z1-z0) * (o.w || Math.sqrt(Math.max(1,o.h || 5)));
    // Při omezení hustého města nesmí krátká lávka vypadnout jen
    // proto, že má menší plochu než běžná ulice ve stejném pásu.
    return { o, pas:o.most ? -1 : pas, vyznam, n:pocetVrcholu(o) };
  });
  serazeno.sort((a,b) => a.pas-b.pas || b.vyznam-a.vyznam);
  let i = 0, vnitrek = 0;
  vrcholy = 0;
  for (const {o,pas,n} of serazeno) {
    if (i >= pocet || vrcholy+n > limit) { if (pas < 4) vnitrek++; continue; }
    seznam[i++] = o;
    vrcholy += n;
  }
  seznam.length = i;
  return { vse, vynechano:vse-i, vnitrek, vrcholy };
}

export function plocha(p) {
  let soucet = 0;
  for (let i=0, j=p.length-1; i<p.length; j=i++) {
    soucet += p[j][0]*p[i][1] - p[j][1]*p[i][0];
  }
  return Math.abs(soucet) / 2;
}

const stredni = a => a.sort((x,y) => x-y)[a.length >> 1];
const index = (x,z) => x*256 + z;

// Články úzké věže nebo sloupu v jednom objektu sdílejí výškový bod.
// Samostatné vzorkování terénu po obvodu každého článku by i na mírném
// svahu nechalo mezeru. Podchod zachováme včetně každé spodní hrany.
function zalozeni(buildings) {
  const celky=new Map();
  for (const b of buildings) {
    if (!b.rodic) continue;
    if (!celky.has(b.rodic)) celky.set(b.rodic,{x0:Infinity,x1:-Infinity,z0:Infinity,z1:-Infinity,n:0});
    const k=celky.get(b.rodic);
    const m=meze(b.p);
    k.n++;
    if (b.spodek || b.min_height) {
      k.zvyseni=true;
      if (b.dilOMT && b.h-(b.spodek || b.min_height)<=4.1) k.presahy=(k.presahy || 0)+1;
    }
    if (b.material==='stone') {
      k.kamen=true;
      if (b.h>9 && plocha(b.p)<12 && b.h-(b.spodek || 0)>5) k.sloup=true;
    }
    if (b.tvar==='pyramidal' && b.spodek>0 && plocha(b.p)<4) k.fialy=true;
    if (b.tvar==='pyramidal' && b.h>24 && b.vyskaStrechy>7) k.spice=true;
    if(b.dilOMT && b.h>(k.vrchol || 0)) {
      k.vrchol=b.h;
      k.vysokaVez=b.spodek>14 && b.h-b.spodek>=8 && b.p.length>=6 &&
        b.p.length<=18 && plocha(b.p)<110;
    }
    if (b.material==='wood') k.drevo=true;
    const nater=b.omitka ?? b.kodStaviva;
    if(b.dilOMT && nater!=null) {
      const r=nater>>16, g=nater>>8&255, mod=nater&255;
      if (Math.max(r,g,mod)-Math.min(r,g,mod)<40 && r>110 && b.h<=11) k.terasy=(k.terasy || 0)+1;
      if (r>138 && r>g*1.73 && r>mod*1.9) k.drevo=true;
      if (r>160 && r>g*1.3 && g>mod*1.27 && b.h>5) k.taska=true;
    }
    if (b.barvaStrechy!=null && b.vyskaStrechy>0) k.taska=true;
    // Kostelní věže a fiály jsou štíhlé. Tak vysokou hmotu má jen mrakodrap s ozdobným vrškem.
    if (b.h>62 && !(b.spodek>.5*b.h) && plocha(b.p)>240) k.vezak=true;
    k.x0=Math.min(k.x0,m.x0); k.x1=Math.max(k.x1,m.x1);
    k.z0=Math.min(k.z0,m.z0); k.z1=Math.max(k.z1,m.z1);
  }
  return (b,teren)=>{
    const k=celky.get(b.rodic || b.id);
    if (!k || k.n<2) return;
    const x=(k.x0+k.x1)/2, z=(k.z0+k.z1)/2;
    const mala=k.x1-k.x0<=19 && k.z1-k.z0<=19;
    const pavilon=k.drevo && (k.taska || k.presahy>=3) && k.zvyseni;
    const spolecny=mala || ((k.spice || k.zvyseni) && k.x1-k.x0<102 && k.z1-k.z0<102);
    return {
      x,z,pavilon,terasy:k.terasy>=3,zaklad:spolecny ? teren(x,z) : undefined,
      vrcholVeze:k.vysokaVez && k.vrchol>29 && k.x1-k.x0<23 && k.z1-k.z0<23 ? k.vrchol : 0,
      kamen:mala && k.kamen, fialy:k.fialy, spice:k.spice, vezak:k.vezak, sloup:k.sloup && k.n>=4,
    };
  };
}

// V některých městech má většina půdorysů tutéž obecnou hodnotu 5 m.
// V takové oblasti ji pro větší domy bez přesnějších značek bereme jen jako
// vodítko. Neopíráme odhady o jiné odhady ani o výšku horních částí budov.
export function okoliDomu(buildings) {
  const bunky = new Map();
  const podobne=porovnani();
  for (const b of buildings) {
    const {x0,x1,z0,z1} = meze(b.p);
    const k = index(Math.floor((x0+x1)/256), Math.floor((z0+z1)/256));
    if (!bunky.has(k)) bunky.set(k, { pocet:0, pet:0, vysky:[], okolni:statistika() });
    const bunka = bunky.get(k);
    if (b.spodek || b.min_height || b.kamen || b.greenhouse) continue;
    const m2=plocha(b.p)-(b.diry || []).reduce((a,p)=>a+plocha(p),0);
    secti(bunka.okolni,b,m2);
    if (b.dmp || b.openBuildings || b.zvoniceVez || b.zvoniceLod || b.fotoVyska ||
        b.rodic || b.rodicTyp || vedlejsi(b)) continue;
    const pouzitelny=podobne.pridej(b,(x0+x1)/2,(z0+z1)/2,m2);
    bunka.pocet++;
    if (b.h===5 && !b.mereni && b.zdroj!=='vyska' && !b.levels) bunka.pet++;
    else if (pouzitelny && b.h>=3 && b.h<90 && m2>=55) bunka.vysky.push(b.h);
  }
  const cache = new Map();
  const najdi=(x,z) => {
    const a = Math.floor(x/128), b = Math.floor(z/128), id = index(a,b);
    if (!cache.has(id)) {
      const mistni=statistika();
      let n = 0, pet = 0;
      const vysky = [];
      for (let i=a-1; i<=a+1; i++) for (let j=b-1; j<=b+1; j++) {
        const c = bunky.get(index(i,j));
        if (!c) continue;
        for (const k in mistni) mistni[k]+=c.okolni[k];
        n += c.pocet;
        pet += c.pet;
        for (const h of c.vysky) vysky.push(h);
      }
      cache.set(id, { ...ctvrt(mistni), vyska:vysky.length>=5 ? stredni(vysky) : 0,
        jednotne:n>=16 && pet/n>.38, opakovane:pet>=5 && pet/n>.11, pocet:n });
    }
    return cache.get(id);
  };
  najdi.zalozeni=zalozeni(buildings);
  najdi.podobne=podobne;
  najdi.jadro=jadraVezaku(buildings);
  najdi.barvy=barvyCelku(buildings);
  return najdi;
}

// Mezi dvěma rohy může být příkop, svah nebo okraj nábřeží. Minimum
// a maximum na stěně leží buď v rohu, nebo na jedné ze tří os sítě
// v povrch(). Do mediánu rohových výšek tyto průsečíky nezapočítáváme.
function krajeTerenu(b,teren,krok,rohy) {
  let min=rohy[0], max=rohy[rohy.length-1];
  if (!(krok>=.5)) krok=8;
  for (const p of b.diry ? [b.p,...b.diry] : [b.p]) {
    for (let i=0,j=p.length-1;i<p.length;j=i++) {
      const [x,z]=p[j], [u,v]=p[i];
      if (p!==b.p) {
        const h=teren(x,z);
        min=Math.min(min,h); max=Math.max(max,h);
      }
      for (let osa=0;osa<3;osa++) {
        const a=osa===0 ? x : osa===1 ? z : x+z;
        const c=osa===0 ? u : osa===1 ? v : u+v;
        const konec=Math.max(a,c)-.00001;
        for (let r=(Math.floor(Math.min(a,c)/krok)+1)*krok;r<konec;r+=krok) {
          const f=(r-a)/(c-a), h=teren(x+(u-x)*f,z+(v-z)*f);
          min=Math.min(min,h); max=Math.max(max,h);
        }
      }
    }
  }
  return {min,max};
}

// U pultové střechy je prvním okrajem nejnižší hrana. Azimut ukazuje
// směr spádu. Chybí-li u dílčího přesahu, míří ven ze společného tělesa.
function osaStrechy(b,delka,sirka,celek,x,z) {
  if(b.silueta?.strecha && !b.orientaceStrechy && !Number.isFinite(b.smerStrechy))
    return (b.silueta.hrana+1)%2;
  const napric=b.orientaceStrechy==='across';
  const bezna=(delka>=sirka)!==napric ? 0 : 1;
  const pult=b.tvar==='skillion', azimut=b.smerStrechy;
  let dx, dz;
  if (Number.isFinite(azimut)) {
    dx=Math.sin(azimut*Math.PI/180); dz=-Math.cos(azimut*Math.PI/180);
  } else if (pult && celek) {
    dx=x-celek.x; dz=z-celek.z;
    if (Math.hypot(dx,dz)<1) return bezna;
  } else return bezna;
  let osa=bezna, nej=-Infinity;
  for (let i=0;i<4;i++) {
    const [a,c]=b.p[i], [u,v]=b.p[(i+1)%4];
    const nx=a+u-2*x, nz=c+v-2*z;
    const shoda=(nx*dx+nz*dz)/Math.max(.01,Math.hypot(nx,nz));
    if (shoda>nej) { nej=shoda; osa=i; }
  }
  return pult ? osa : osa%2;
}

// Prostřední hodnota rastru z bodů uvnitř půdorysu. Buňka má sto metrů, okraj
// stavby už proto míchá i sousedy.
export function vyskaVelke(b,box,rastr) {
  if(!rastr) return 0;
  const h=[];
  for(let i=1;i<8;i++) for(let j=1;j<8;j++) {
    const x=box.x0+(box.x1-box.x0)*i/8, z=box.z0+(box.z1-box.z0)*j/8;
    if(!vBudove(b,x,z)) continue;
    const v=rastr(x,z);
    if(v>0) h.push(v);
  }
  return h.length>4 ? h.sort((a,b)=>a-b)[h.length>>1] : 0;
}

export function modelDomu(b, data, profil, teren, okoli) {
  const box = meze(b.p);
  const x = (box.x0+box.x1)/2, z = (box.z0+box.z1)/2;
  const m2 = plocha(b.p), jadro=okoli?.jadro?.(b,m2);
  const nahoda = generator([data.meta ? 'osm' : data.origin, (jadro?.b || b).id]);
  const panel=['apartments','flats','dormitory','residential'].includes(b.typ) &&
    (b.levels>=5 || b.rozsahPater?.[0]>=5 || b.h>=17) && !b.obchody?.length && !b.diry?.length &&
    (b.tvar==='flat' || !b.tvar && (b.sklonDmp<2.2 || b.rozsahPater?.[0]>=6));
  const zakladPatra = panel ? 3 : profil.region === 'vychod' ? 3 : profil.region === 'stred' ? 3.45 : 3.2;
  const vyskaPatra = okoli?.podobne?.patro(b,zakladPatra) ?? zakladPatra;
  const mistni = okoli?.(x,z);
  const primo = b.mereni || b.vyskaOSM>0 || b.zdroj==='vyska' || (!data.meta && b.h);
  const podlaha = b.spodek || b.min_height;
  const skolniKridlo=b.kridlo || b.odhadZony && (b.typ==='school' || b.typ==='kindergarten') &&
    m2<1450 && (m2<340 || Math.max(box.x1-box.x0,box.z1-box.z0)**2>2.75*m2);
  let v = b.hradVyska || (b.vyskaOSM>0 ? b.vyskaOSM : b.h), zdroj = b.hradVyska ? 'odhad' : primo ? 'vyska' : 'model', shoda;
  if ((b.dmp || b.openBuildings) && Number.isFinite(v) && v>0) zdroj=b.openBuildings ? 'openBuildings' : 'dmp';
  else if(b.zvoniceVez || b.zvoniceLod || b.hradVyska || b.podnoz) zdroj='odhad';
  else if (b.fotoVyska) zdroj='snimky';
  else if (b.okap && !primo) { v = b.okap; zdroj = 'registr'; }
  else if (b.levels && !primo && (!v || v===5)) {
    v = b.levels*vyskaPatra;
    zdroj = 'patra';
  } else if (!v || (v===5 && !primo && !b.modelVysky && !podlaha && !b.kamen && m2>38 &&
      !b.rodic && !b.rodicTyp && !skolniKridlo && !vedlejsi(b) && (mistni?.jednotne || mistni?.opakovane))) {
    const zastaveno=m2-(b.diry || []).reduce((a,p)=>a+plocha(p),0);
    const bezny=!podlaha && !b.kamen && !vedlejsi(b) && zastaveno>35;
    const okoliGHSL = bezny ? data.vyskyDomu?.(x,z) : 0;
    shoda=bezny && okoli?.podobne?.odhad(b,x,z,zastaveno,vyskaPatra);
    // Pokud všechny okolní modely uvádějí stejnou výšku jako celá čtvrť,
    // není bez přímého údaje důvod mluvit o přesnějším srovnání.
    if(shoda && !shoda.dolozene && !okoliGHSL && Math.abs(shoda.h-mistni.vyska)<.01) shoda=null;
    const strop=mezOdhadu(b,zastaveno,vyskaPatra);
    if(shoda) {
      v=shoda.h;
      zdroj='podobne';
    } else if (v===5 && !mistni.jednotne) {
      // Jednotlivou výšku 5 m bez přesvědčivého srovnání ponecháme.
      zdroj='model';
    } else if (okoliGHSL>0 && zastaveno>38) {
      const pomer=m=>pomerRastru(m,profil.stat || profil.odhadJizdy), podlePlochy=okoliGHSL*pomer(b.usek ? Math.max(b.usek,zastaveno) : zastaveno);
      const rastr=okoli?.podobne?.opravRastr(b,zastaveno,podlePlochy,data.vyskyDomu,pomer) ?? podlePlochy;
      const mistniVyska = mistni?.vyska ? .28*mistni.vyska + .72*rastr : rastr;
      v=vyskaPatra*omez(Math.round(mistniVyska*(.87+.28*nahoda())/vyskaPatra),1,strop);
      zdroj='ghsl';
    } else if (mistni?.vyska && bezny) {
      // Sousední mnohopatrová věž nesmí udělat mrakodrap z malého domu.
      v = vyskaPatra * omez(Math.round(mistni.vyska/vyskaPatra * (.9+.2*nahoda())),1,strop);
      zdroj = 'okoli';
    } else if(!v) {
      const n = m2<40 || vedlejsi(b) ? 1 : profil.region === 'atlantik' ? 5 : 2;
      v = (1 + Math.floor(nahoda()*n))*vyskaPatra;
      zdroj = 'odhad';
    }
  }
  const rozsah=b.rozsahPater;
  const interval=Array.isArray(rozsah) && rozsah.length===2 && rozsah.every(Number.isInteger) &&
    rozsah[0]>=1 && rozsah[1]>=rozsah[0] && rozsah[1]<=300 && !podlaha && !b.levels;
  if (interval && (!b.h || zdroj==='ghsl' || zdroj==='okoli' || zdroj==='podobne' || zdroj==='odhad')) {
    v=omez(Math.round(v/vyskaPatra),...rozsah)*vyskaPatra;
    zdroj='patra';
  }
  const celek=okoli?.zalozeni?.(b,teren);
  let odhadLodi=false;
  // Na samostatném půdorysu velké chrámové lodi bez výšky může být
  // totéž výchozí číslo jako na zahradním domku. Odhad z krátkého
  // rozměru a plochy ponechá stranou věže i zvlášť zakreslené části.
  // Menší rajský dvůr nevadí (Segovia), klášter kolem velkého dvora ano.
  const dvory=(b.diry || []).reduce((a,p)=>a+plocha(p),0), lod=m2-dvory;
  // Bazilika nemá výšku podle okolních domů, ani když ji mapa neuvádí (Lateran).
  const bazilika=b.h===5 && lod>1500 && ['ghsl','okoli','podobne'].includes(zdroj) && ['church','cathedral','basilica'].includes(b.typ);
  if((zdroj==='model' && v===5 || bazilika) && !b.modelVysky && (!celek || b.rodic==='omt/'+b.id) && !podlaha && !b.levels && dvory<.25*m2 &&
      ['church','cathedral','basilica','mosque','synagogue','temple'].includes(b.typ) && lod>170 && lod<16000){
    const hala=Math.min(Math.sqrt(lod),1.54*Math.min(box.x1-box.x0,box.z1-box.z0));
    const rastr=data.vyskyDomu?.(x,z), hmota=omez(4.5+hala*.302,7.3,25.5);
    const vyska=rastr>5?.72*hmota+.28*omez(rastr,.76*hmota,1.3*hmota):hmota;
    if(hala>12 && vyska>v){
      v=vyska;
      odhadLodi=true;
      zdroj='odhad';
    }
  }
  // Skleník nemá výšku podle domů kolem ani podle družicového rastru celé čtvrti.
  if(b.greenhouse && !(primo && v>1.8 && v<14) && !((b.dmp || b.fotoVyska) && v>1.9 && v<9)) {
    v=vyskaSkleniku(m2,podSklem(profil.stat || profil.odhadJizdy),generator(['sklenik',b.id])());
    zdroj='odhad';
  }
  const pristresek=jePristresek(b);
  // Družicová výška malé stříšky patří věži za ní (La Paz: tržnice na 28metrových nohách).
  const cizi=zdroj==='openBuildings' && lod<2400 && v>1.6*vyskaPristresku(lod);
  if(pristresek && (v===5 || !(v>0) || cizi) && !primo && zdroj!=='snimky' && zdroj!=='registr') {
    v=vyskaPristresku(lod,lod>2400 ? vyskaVelke(b,box,data.vyskyDomu) : 0);
    zdroj='odhad';
  }
  // Stánek nebo kůlna bez výšky mají v dlaždici stejných pět metrů jako dům.
  if(zdroj==='model' && v===5 && b.h===5 && m2<45 && !primo && !b.modelVysky && !podlaha && !b.levels && !b.rodic && !b.rodicTyp && !b.naTele && !b.kamen && !celek && !(b.dotyk>.25)) {
    v=2.55+(m2>18 ? .45 : .1)+.35*generator(['stanek',b.id])();
    zdroj='odhad';
  }
  const stat=profil.stat || profil.odhadJizdy;
  if(!pristresek && jeKulna(b,{m2,v,primo,podlaha,celek,pocet:mistni?.pocet,stat})) {
    const strany=[box.x1-box.x0,box.z1-box.z0], delsi=b.p.length===4 ? Math.hypot(b.p[1][0]-b.p[0][0],b.p[1][1]-b.p[0][1]) : Math.max(...strany);
    const [sirka,delka]=[delsi,m2/delsi].sort((a,c)=>a-c);
    b={...b,...vzhledKulny(b,{m2,delka,sirka,stat,cihla:profil.obklad?.cihla || 0,stred:!!(mistni?.stred || mistni?.bloky)})};
    if(!primo && v===5) { v=2.6+.4*generator(['stanek',b.id])(); zdroj='odhad'; }
  }
  // Stavba přes celý blok zabírá v družicovém rastru výšek vlastní buňky, takže
  // jejich hodnota patří jí (Přírodovědné muzeum v Londýně).
  if(zdroj==='model' && v===5 && b.h===5 && !b.modelVysky && (!celek || b.rodic==='omt/'+b.id) && !podlaha && !b.levels && lod>2400) {
    const h=vyskaVelke(b,box,data.vyskyDomu);
    if(h>7.4) { v=omez(h,7.4,46); zdroj='ghsl'; }
  }
  // Velké muzeum, divadlo nebo radnice bez výšky nejsou nižší než domy kolem (Britské muzeum).
  // To má v mapě dva metry, neznámou výšku dlaždice uvádí jako pět.
  if(zdroj==='model' && v===b.h && (v===5 || v<3) && !b.modelVysky && (!celek || b.rodic==='omt/'+b.id) && !podlaha && !b.levels &&
      lod>600 && jeReprezentacni(trida(b)) && (mistni?.vyska>8 || b.palac)){
    // Petit Palais stojí v parku, výšku domů kolem tam není odkud vzít.
    v=mistni?.vyska>8 ? omez(mistni.vyska,9.5,21) : 15;
    zdroj=mistni?.vyska>8 ? 'okoli' : 'odhad';
  }
  // Hrubá výška 5 m v dlaždici nemusí být změřená. Rozhodnutí o vzhledu
  // porovnáme ještě s výsledkem odhadu z okolí a rastru výšek.
  if(b.obchodniDum==='prodejna' && v>14.5)b={...b,obchodniDum:undefined};
  b=odhadPrvku(b,profil,celek,m2,v);
  const spodek = podlaha > 0 && podlaha < v-.1 ? podlaha : 0;
  const rozpeti = Math.min(box.x1-box.x0, box.z1-box.z0);
  // Díly jedné budovy se řídí její hlavní hmotou, jinak by křídla muzea vypadala každé jinak.
  const vlastni=b.material && (b.kodStaviva==null || jadro && b.material!==jadro.b.material &&
    (urcujici.has(b.material) || urcujici.has(jadro.b.material)));
  const vzor = jadro && !vlastni ? {...jadro,v:jadro.b===b || jadro.b.h===5 ? v : jadro.b.h,c:okoli(jadro.x,jadro.z)} :
    {b,m2,v,rozpeti,c:mistni,pruh:jadro?.pruh};
  const {povrch,clanek,pagoda}=b.kulna ? {} : rozlis(b,profil,celek,m2,v,spodek,vzor);
  const sport=povrch===zed.sport;
  const nakupy=b.obchodniDum || ['retail','supermarket','mall','department_store','shop'].includes(b.typ);
  // U typických hal hledáme valenou střechu s dlouhou vodorovnou osou.
  // Plochá střecha z mapy nebo vyrovnaný výškový profil mají přednost.
  const klenuti=sport && !b.tvar && m2>=300 && v>=5.6 && v<=26 && !(b.levels>2) &&
    !(b.dmp && b.sklonDmp<.86) && sikmyPrurez({...b,tvar:'round'},celek,m2);
  if(klenuti) b={...b,tvar:'round',vyskaStrechy:Math.min(v*.245,klenuti[3]*.123,6.6)};
  // Nad hledištěm a jevištěm starého divadla bývá vysoká střecha, ne další patra oken.
  if(!b.tvar && !spodek && !clanek && v>22 && v<60 && m2>700 && stara(b) && ['theatre','opera'].includes(trida(b)))
    b={...b,tvar:'mansard',vyskaStrechy:.28*v};
  const sikma = ['gabled','hipped','pyramidal','half-hipped','half_hipped','mansard','gambrel',
    'onion','dome','round','skillion','saltbox'].includes(b.tvar);
  const stred = profil.region==='stred';
  let arch=sport ? typ.hala : b.kridlo ? typ.skola : nakupy && !spodek && (v<=10 || b.obchodniDum) ? typ.obchod :
    architektura(vzor.b,profil,vzor.c,vzor.m2,vzor.v,vzor.rozpeti,povrch);
  const kostra=povrch==null && !clanek ? bezOmitky(typ,profil.raz,vzor.b,arch,vzor.c,vzor.v,generator(['kostra',vzor.b.id])()) : undefined;
  if(kostra) arch=typ.prosty;
  const sklon=b.dmp && Number.isFinite(b.sklonDmp) && b.sklonDmp>=0 ? b.sklonDmp : null;
  const lzeOdhadnout=povrch==null || povrch===zed.lod || povrch===zed.pavilon || povrch===zed.oblouk;
  const mestsky=arch===typ.palac || arch===typ.mestsky;
  const odhadSklonu = !panel && !skolniKridlo && lzeOdhadnout && !b.obchodniDum && (!nakupy || sklon>=1.65) && !clanek && !b.tvar && !spodek && !celek?.pavilon &&
    v<(mestsky ? sklon>=1.65 ? 62 : 36 : 27) && rozpeti<96 && m2<(mestsky && b.diry ? 6500 : 4700) &&
    (sklon==null || sklon>=.7 && sklon<1.65 ? b.podkrovi || maSikmou(b,data,stat,{arch,p:sklonStrechy(arch,mistni,profil,v,kostra),v,m2,podnebi:profil.podnebi}) : sklon>=1.65);
  const stit = !b.kamen && !b.greenhouse && v>=2.6 && rozpeti>=(sikma && b.vyskaStrechy>0 ? .23 : 1.8) &&
    pocetVrcholu(b)<=(b.hrad ? 200 : 144) && (sikma || odhadSklonu);
  // Obyčejný dům dostane střechu složenou podle půdorysu a společných zdí.
  const volba = stit && povrch==null && !clanek && !spodek && !pagoda && !b.schody && !b.vrsek && !b.hrad && (!celek || b.rodic==='omt/'+b.id) ?
    volbaKrovu(b,data,profil,arch,v,m2) : undefined;
  const slozena = volba && krov(b.p,volba.volby);
  let hreben=0;
  if (stit) {
    // Dům kolem dvora nebývá širší než řadový. Plocha/obvod je měřítkem
    // šířky křídel i tehdy, když každý z rozměrů celého bloku přesáhne 50 m.
    let obvod=0, zastaveno=m2;
    for (const r of [b.p,...(b.diry || [])]) {
      if (r!==b.p) zastaveno-=plocha(r);
      for (let i=0,j=r.length-1;i<r.length;j=i++) obvod+=Math.hypot(r[i][0]-r[j][0],r[i][1]-r[j][1]);
    }
    const sirka=Math.min(rozpeti,Math.max(1.8,3.35*zastaveno/obvod));
    const zeZdi=zdroj==='ghsl' || zdroj==='registr' || zdroj==='patra' || zdroj==='okoli' || zdroj==='podobne' && shoda.zeZdi ||
      (zdroj==='odhad' && !spodek && !b.zvoniceVez && !b.zvoniceLod && !odhadLodi);
    const statek=arch===typ.statek;
    // Sklon je u širokých domů stejný jako u úzkých, nízký a hluboký dům má proto střechu vyšší než zdi.
    const odhad=slozena ? Math.min(zeZdi ? 1.5*v : .58*(v-spodek),10,slozena.rozpon*volba.sklon) :
      Math.min(zeZdi ? v*(statek ? .99 : .61) : (v-spodek)*(statek ? .445 : .35),7.5,sirka*(statek ? .42 : stred ? .31 : .21));
    const patra=b.levels || (interval ? rozsah[0] : 0);
    const patroMin=b.dmp ? 2.55 : 2.35;
    const misto=(!zeZdi && !spodek && patra) ? Math.max(.19,v-patra*patroMin) : Infinity;
    const zeSnimku=sklon>=1.65 ? Math.min(.55*v,1.65*sklon,1.5*odhad) : odhad;
    hreben=b.vyskaStrechy>0 ? Math.min(zeZdi ? Infinity : v-spodek,b.vyskaStrechy) :
      pagoda ? Math.min(rozpeti*1.04,(v-spodek)*.693) : Math.min(misto,zeSnimku);
    // Výška z mapy zahrnuje i střechu. Počet běžných podlaží naopak ne.
    if (zeZdi) v+=hreben;
  }
  const h = b.p.map(([x,z]) => teren(x,z));
  // Výška je vztažená k terénu po obvodu, nikoli k nejvyššímu svahu.
  // Ponecháme malou rezervu, aby střechu neprořízl jediný vysoký roh.
  h.sort((a,b)=>a-b);
  const stredTerenu=(h[(h.length-1)>>1]+h[h.length>>1])*.5;
  const kraj=krajeTerenu(b,teren,data.step,h);
  const zaklad = celek?.zaklad ?? stredTerenu;
  // Samostatný přesah může mít nulovou výšku stěny. Výšku střechy
  // odečteme ještě před přičtením výšky terénu, aby okap nemohl skončit
  // o zaokrouhlovací chybu níž než podhled téže konstrukce.
  const vyska=Math.max(0,v-spodek-hreben);
  const y=Math.max(zaklad+spodek+vyska,kraj.max+Math.min(1.4,(spodek+vyska)*.3));
  const d = { ...box, stit, hreben, vyska, zdroj, vyskaOSM:zdroj==='vyska' ? b.vyskaOSM || b.h : 0,
    p:b.p, sklenik:b.greenhouse, napric:b.napric, kamen:b.kamen, min:spodek ? zaklad+spodek : kraj.min-1.5, y, styl:nahoda() };
  if(zdroj==='podobne') {
    d.vzorky=shoda.n;
    if(shoda.zeZdi) d.podlePodlazi=true;
  }
  if (clanek) d.clanek=true;
  if (kostra) d.kostra=kostra;
  else if (povrch==null && !clanek && !vzor.b.kridlo && !jeHrazdeny(vzor.b,profil,vzor.c,vzor.m2,vzor.v)) {
    const obklad=obkladDomu(typ,profil,vzor.b,arch,vzor.c,vzor.v);
    if (obklad) d.obklad=obklad;
  }
  if (b.komin)d.komin=b.komin;
  if (b.sloh)d.sloh=b.sloh;
  if (arch===typ.ustav && (prostyUstav(b,profil,vzor.c) || !b.sloh && m2>660 && v<13 && profil.region==='sever'))d.moderni=true;
  if (povrch) d.zed=povrch;
  oznacUcel(d,b,m2);
  if(sport) d.sportovniHala=true;
  if(['apartments','flats','dormitory'].includes(b.typ)) d.bytovy=true;
  if(['bungalow','house','detached','semidetached_house','farm','cabin','villa'].includes(b.typ))d.rodinny=true;
  if(['wood','timber','stone','glass','concrete','panels','brick','metal','plaster','mud','cement_block'].includes(b.material))d.material=b.material;
  if (b.schody) d.schody=true;
  if (b.zvoniceVez) d.zvoniceVez=true;
  if (celek?.pavilon && d.stit && ['CHN','TWN','KOR','PRK','JPN','VNM','MNG'].includes(profil.stat)) d.glazura=true;
  if (b.rso) d.rso=true;
  if (b.rsoPatra) d.rsoPatra=true;
  if (b.evidencePatra) d.evidencePatra=true;
  if (b.typ==='garage' || b.typ==='garages') d.garaz=true;
  if (b.kulna) d.kulna=b.kulna;
  if (b.letiste && b.typ==='hangar' && povrch===zed.svetlik) d.hangar=true;
  if (b.letiste && b.typ==='control_tower') d.ridiciVez=true;
  if (b.rok) { d.rok=b.rok; if (b.rokZMapy) d.rokZMapy=true; }
  if (interval) d.rozsahPater=rozsah;
  if (spodek) d.podchod = true;
  if (b.diry?.length) d.diry = b.diry;
  if (pristresek) postavPristresek(d,lod,teren,b.material==='wood' || b.material==='timber' || lod<34 && generator(['drevo',b.id])()<.35,generator(['pristresek',b.id])());
  if (b.overture) d.overture = true;
  if (b.telo) d.telo=b.id;
  if (b.podnoz) d.podnoz=true;
  if (b.naTele) d.naTele=b.naTele;
  if (b.hrad || b.vezHradu || b.zricenina) d.hrad=b.hrad || (b.zricenina ? 'zricenina' : 'vez');
  if (b.sidlo) d.sidlo=b.sidlo;
  if (b.cimburi) d.cimburi=true;
  if (b.zidka) d.zidka=true;
  if (b.svy) d.svy=b.svy;
  if (b.vzor) d.vzor=b.vzor;
  if (b.tvar==='flat') d.plocha = true;
  // U hradů bývá v mapě jediné patro. Na dvacetimetrové zdi by z něj vyšla kostelní okna.
  if (b.levels > 0 && !spodek && (b.dmp && !b.hrad || d.vyska/b.levels >= 2.2 && d.vyska/b.levels <= 5.8)) d.patra = Math.max(1,Math.round(b.levels));
  if (interval) d.patra=omez(Math.round(d.vyska/vyskaPatra),...rozsah);
  // Reprezentační sály jsou vyšší než byty.
  if (!d.patra && arch===typ.palac && !spodek && jeReprezentacni(vzor.b.verejna || trida(vzor.b)))
    d.patra=Math.max(2,Math.round(d.vyska/(d.vyska>13 ? 5.5 : 4.5)));
  vlastnostiPruceli(d,b,arch,mistni,profil.raz);
  // Hrázdění má husté řady menších oken a nízká patra.
  if(!d.zed && arch===typ.omitka && jeHrazdeny(vzor.b,profil,vzor.c,vzor.m2,vzor.v)) {
    d.hrazdeni=true;
    d.pruceli??={roztec:2.45,sirka:.42,vyska:.48,odhad:true};
    if(!d.patra) d.patra=Math.max(1,Math.round(d.vyska/2.75));
  }
  d.znaky=d.zed ? 0 : znakyPruceli(typ,d,vzor.b,profil);
  d.stylOken=kodOken(d,vzor.b,profil);
  if(b.vchody?.length && !spodek) d.vchody=b.vchody;
  if(!spodek && !povrch && !d.hospodarska && !d.sklenik && d.vyska>=2.6){
    if(b.obchodniDum && !d.pruceli?.presne && d.vyska<40){
      d.obchodniDum=b.obchodniDum;
      if(b.material==='glass')d.obchodniDum='sklo';
      d.prodejna=true;
    }
    if(nakupy && v<7.6 && !b.levels && !interval) d.patra=1;
    if(b.obchody?.length && ![typ.chram,typ.skola,typ.ustav].includes(arch)){
      d.obchody=b.obchody;
      d.prodejna=true;
    } else if(data.provozovny && !nakupy && !((profil.raz?.obchod ?? 1)>=1.4) && !['restaurant','cafe','marketplace','kiosk'].includes(b.typ)) {
      // Při dostupné mapě nehádejme náhodnou výlohu u každého dalšího
      // domu. Ani v hustém centru nelze tímto způsobem určit provozovnu.
      // Kde má krámek skoro každý dům v ulici, zná mapa jen zlomek, odhad zůstane.
      delete d.prodejna;
    }
  }
  if (slozena) {
    d.modelStrechy='krov';
    d.krov=volba.volby;
    ulozKrov(d,slozena);
  } else if (stit) {
    const jednoducha = !b.diry?.length && lzeZastresit(b.p,x,z);
    const mansarda = b.tvar==='mansard' || b.tvar==='gambrel';
    if (!jednoducha) d.modelStrechy=mansarda ? 'mansard' : 'sit';
    else if (pagoda) d.modelStrechy='pagoda';
    else if (b.tvar==='onion') {
      d.modelStrechy='onion';
      if(b.ban && hreben>18 && b.p.length>=6 && b.p.length<=16) d.lucerna=true;
    }
    else if (b.tvar==='dome' || b.tvar==='round') {
      d.modelStrechy='dome';
      if(b.vrsek) d.bane=b.vrsek==='lucerna' ? 'kupoleLucerna' : b.vrsek;
    }
    else if (mansarda) d.modelStrechy='mansarda';
    else if (v>=28 && hreben>7 && rozpeti<19 && (b.tvar==='pyramidal' || b.tvar==='hipped')) d.modelStrechy='jehlan';
    else if (b.p.length>4 && b.tvar!=='pyramidal') d.modelStrechy='sit';
  }
  if (!celek?.fialy && d.modelStrechy==='jehlan' && stred && hreben>12 && b.p.length===8) d.fialy=true;
  if (stit && !slozena && (!d.modelStrechy || d.modelStrechy==='mansarda') && b.p.length===4 && b.tvar!=='pyramidal') {
    const [a,c,e]=b.p;
    const delka=Math.hypot(c[0]-a[0],c[1]-a[1]), sirka=Math.hypot(e[0]-c[0],e[1]-c[1]);
    // Při výrazném zkosení obrysu ponecháme společný vrchol.
    const pravy=b.p.every(([x,z],i)=>{
      const [u,v]=b.p[(i+1)%4], [a,c]=b.p[(i+3)%4];
      return Math.abs((x-u)*(x-a)+(z-v)*(z-c))<.32*Math.hypot(x-u,z-v)*Math.hypot(x-a,z-c);
    });
    if (pravy) {
      const osa=osaStrechy(b,delka,sirka,celek,x,z);
      const sedlo=b.tvar==='gabled' || b.tvar==='saltbox' || (!b.tvar &&
        (arch===typ.statek || arch===typ.radovy || profil.valba>.5 && nahoda()<.72));
      if (sedlo) {
        d.sedlo=osa;
        if (stred && !d.zed && !d.clanek && !d.hospodarska && hreben>2.65 && d.vyska>5 && Math.max(delka,sirka)>=12 &&
            Math.min(delka,sirka)>=5 && d.styl>.33) {
          d.osa=osa;
          d.modelStrechy='vikyre';
        }
      } else {
        d.osa=osa;
        d.modelStrechy=b.tvar==='skillion' ? 'pult' : d.modelStrechy==='mansarda' ? 'mansardaHreben' : 'valba';
      }
    }
  }
  if (stit && !slozena && d.sedlo==null && d.osa==null && (b.tvar==='skillion' || b.tvar==='gabled')) {
    const svah=sikmyPrurez(b,celek,m2);
    if (svah) {
      d.svah=svah;
      d.modelStrechy=b.tvar==='skillion' ? 'pultSlozeny' : 'sedloSlozene';
    }
  }
  if(stit && b.tvar==='round'){
    const svah=klenuti || sikmyPrurez(b,celek,m2);
    if(svah){ d.svah=svah; d.modelStrechy='valena'; }
  }
  if (b.vrsek && stit) d.vrsek=b.vrsek;
  if (Number.isInteger(b.barvaBane)) d.barvaBane=b.barvaBane;
  if (typeof b.materialStrechy==='string') d.materialStrechy=b.materialStrechy;
  const spolecna = okoli?.barvy?.(b), omitka = b.omitka ?? b.barva ??
    (b.kodStaviva==null ? spolecna?.omitka : d.zed || d.clanek ? barvaStaviva[b.material] : undefined);
  if (Number.isInteger(omitka)) d.omitka = omitka;
  else if (spolecna) d.odstin = spolecna.odstin;
  if (Number.isInteger(b.barvaStrechy ?? b.krytina)) d.barvaStrechy = b.barvaStrechy ?? b.krytina;
  return d;
}
