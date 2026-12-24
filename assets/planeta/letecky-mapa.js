// Poloha leteckých a družicových snímků v místních metrech hry.
// Bez prohlížeče, výpočty ověřuje tools/test_planeta_letecky.mjs.
import { metry } from './prostor.js?v=d3991962';
export { dolniSnih } from './snimky.js?v=d3991962';

const RAD = Math.PI/180;
// Celosvětová mřížka dlaždic Web Mercator, řádky rostou k jihu.
export function dlazdice([lon,lat],z) {
  const n = 2**z;
  return [(lon+180)/360*n, (1-Math.asinh(Math.tan(lat*RAD))/Math.PI)/2*n];
}

// Místní bod (x,z) leží v dlaždici [a+x·m, b+z·m+z²·q]. Kvadratický člen
// srovná Mercatorovu projekci i u snímku širokého desítky kilometrů.
// Počátek je blízko nuly, shader pracuje jen s jednoduchou přesností.
// „posun“ říká, o kolik metrů na východ a na jih leží na snímku to, co je v mapě tady.
export function umisteni(origin,z,n,[vychod,jih]=[0,0]) {
  const [x,y] = dlazdice(origin,z), lat = origin[1]*RAD;
  const zaklad = [Math.floor(x/n)*n, Math.floor(y/n)*n];
  const m = 2**z/360/metry(origin[1]);
  return { zaklad, misto:[x-zaklad[0]+vychod*m, y-zaklad[1]+jih*m, m,
    -(2**z)*Math.tan(lat)/Math.cos(lat)/(4*Math.PI)*(RAD/111320)**2] };
}

// Čtverec družicového snímku v Mercatorově projekci. Střed se zaokrouhlí,
// aby dotaz neprozradil přesné místo přistání. Strana je v metrech na zemi.
const OBVOD = 2*Math.PI*6378137;
export function ctverecDruzice([lon,lat],strana) {
  const stred = [Math.round(lon*250)/250,Math.round(lat*250)/250];
  const sirka = strana/Math.cos(stred[1]*RAD)/OBVOD, [x,y] = dlazdice(stred,0);
  const [a,b] = [x-sirka/2,y-sirka/2];
  // Přes datovou hranici ani k pólu služba snímek nesloží.
  if(a<0 || a+sirka>1 || stred[1]<-59 || stred[1]>82) return null;
  const metru = v => ((v-.5)*OBVOD).toFixed(1);
  return { stred, strana, roh:[a,b], sirka, box:[metru(a),metru(1-b-sirka),metru(a+sirka),metru(1-b)].join(',') };
}
// Místní bod (x,z) → podíl šířky a výšky snímku, stejný zápis jako u dlaždic.
export function umisteniObrazu(origin,{roh,sirka}) {
  const [x,y] = dlazdice(origin,0), {misto} = umisteni(origin,0,1);
  return [(x-roh[0])/sirka,(y-roh[1])/sirka,misto[2]/sirka,misto[3]/sirka];
}

// Levý horní roh čtverce n × n dlaždic kolem bodu. Posouvá se jen po hranách
// o straně „hrana“ dlaždic, aby z dotazu nešla vyčíst přesná poloha hráče.
// Malý přesah brání přepínání tam a zpět při chůzi po rozhraní.
export function okno([x,y],n,hrana,stare) {
  const okraj = (n/hrana-1)/2*hrana;
  return [x,y].map((v,i) => {
    if(stare) {
      const u = (v-stare[i]-okraj)/hrana;
      if(u>-.06 && u<1.06) return stare[i];
    }
    return Math.floor(v/hrana)*hrana-okraj;
  });
}

// Která místa mapy překrývá obdélník v místních metrech: levý horní a pravý dolní roh v dlaždicích.
export function naDlazdicich(origin,z,[x0,z0,x1,z1]) {
  const {zaklad,misto:[a,b,m,q]} = umisteni(origin,z,1);
  return [zaklad[0]+a+x0*m,zaklad[1]+b+z0*m+z0*z0*q,zaklad[0]+a+x1*m,zaklad[1]+b+z1*m+z1*z1*q];
}
// Přelepí dlaždici záplatami. Záplata je obrázek v místních metrech, krytí má ve čtvrtém kanálu.
export function zalepDlazdici(rgba,{z,x,y},origin,zaplaty) {
  const {zaklad,misto:[a,b,m,q]} = umisteni(origin,z,1);
  for(const {x0,z0,krok,w,h,rgba:p} of zaplaty) {
    const [l,n,r,d] = naDlazdicich(origin,z,[x0,z0,x0+(w-1)*krok,z0+(h-1)*krok]);
    if(l>x+1 || r<x || n>y+1 || d<y) continue;
    const i0 = Math.max(0,Math.ceil((l-x)*256-.5)), i1 = Math.min(255,Math.floor((r-x)*256-.5)), j1 = Math.min(255,Math.floor((d-y)*256-.5));
    for(let j=Math.max(0,Math.ceil((n-y)*256-.5));j<=j1;j++) {
      const t = y+(j+.5)/256-zaklad[1]-b, v = Math.min(h-1.001,Math.max(0,((t-(t/m)**2*q)/m-z0)/krok)), J = Math.floor(v), f = v-J;
      for(let i=i0;i<=i1;i++) {
        const u = Math.min(w-1.001,Math.max(0,((x+(i+.5)/256-zaklad[0]-a)/m-x0)/krok)), I = Math.floor(u), g = u-I, k = 4*(J*w+I), s = 4*(j*256+i);
        const smes = c => (p[k+c]*(1-g)+p[k+4+c]*g)*(1-f)+(p[k+4*w+c]*(1-g)+p[k+4*w+4+c]*g)*f, kryje = smes(3)/255;
        if(kryje>.004) for(let c=0;c<3;c++) rgba[s+c] += (smes(c)-rgba[s+c])*kryje;
      }
    }
  }
}

// Od středu ven, nejbližší okolí je na obrazovce největší.
export function poradi([x,y],n) {
  const s = (n-1)/2, seznam = [];
  for(let j=0;j<n;j++) for(let i=0;i<n;i++) seznam.push([x+i,y+j,(i-s)**2+(j-s)**2]);
  return seznam.sort((a,b)=>a[2]-b[2]).map(([a,b])=>[a,b]);
}

// Blok n × n dlaždic je u rovníku široký přes kilometr a půl, na severu Evropy ani ne kilometr.
// Vrátí hrubší dlaždice [x, y, úroveň], které ho doplní na čtverec do „pul“ metrů od středu.
// Kvůli posledním třiceti metrům další řadu nestahuje.
export function okrajVyrezu(stred,z,[x0,y0],n,pul) {
  const metru = OBVOD*Math.cos(stred[1]*RAD);
  let u = z-1;
  // Za polárním kruhem jsou i dlaždice o úroveň hrubší malé a bylo by jich přes padesát.
  while(metru/2**u<240) u--;
  const k = 2**(z-u), [x,y] = dlazdice(stred,z), r = (pul-30)/(metru/2**z), seznam = [];
  for(let j=Math.floor((y-r)/k);j*k<y+r;j++) for(let i=Math.floor((x-r)/k);i*k<x+r;i++)
    if(Math.max(i*k,x-r)<x0 || Math.max(j*k,y-r)<y0 || Math.min((i+1)*k,x+r)>x0+n || Math.min((j+1)*k,y+r)>y0+n) seznam.push([i,j,u]);
  return seznam;
}

// Kolik polí 16 × 16 bodů je beze zbytku bílých. Přesvětlená střecha jich má
// pár, místo bez snímku hodně.
function bilychPoli(rgba,strana) {
  let pocet = 0;
  for(let j=0;j<strana;j+=16) for(let i=0;i<strana;i+=16) {
    let bile = true;
    for(let y=j;y<j+16 && bile;y++) for(let x=i;x<i+16 && bile;x++) {
      const p = 4*(y*strana+x);
      bile = rgba[p]>252 && rgba[p+1]>252 && rgba[p+2]>252;
    }
    pocet += bile;
  }
  return pocet;
}

// Kalná řeka má na družici stejnou barvu jako břeh. Kde mapa pokryvu ESA
// WorldCover uvádí vodu, dostane bod snímku krytí 84 %. Barva se zmenší ve
// stejném poměru, shader ji proto přečte beze změny a vodu pozná podle krytí.
export const KRYTI_VODY = 214;
export function oznacVodu(rgba,strana,mapa,n) {
  naVode(rgba,strana,mapa,n,p => {
    for(let c=0;c<3;c++) rgba[p+c] = Math.round(rgba[p+c]*KRYTI_VODY/255);
    rgba[p+3] = KRYTI_VODY;
  });
}
function naVode(rgba,strana,mapa,n,udelej) {
  const k = n/strana;
  for(let y=0;y<strana;y++) for(let x=0;x<strana;x++) {
    const m = 4*(Math.floor((y+.5)*k)*n+Math.floor((x+.5)*k)), p = 4*(y*strana+x);
    if(rgba[p+3]===255 && mapa[m]<13 && Math.abs(mapa[m+1]-100)<13 && Math.abs(mapa[m+2]-200)<13) udelej(p);
  }
}
// Letní mozaika má tmavou vodu mdlou, ledovcové jezero v ní přijde o tyrkys.
// Kde jezero na hlavním snímku nezamrzlo, nechá si barvu z něj. Led i stín na
// něm jsou bílé nebo šedé, nezamrzlá voda je sytě modrá.
export function barvaJezer(rgba,hlavni,strana,mapa,n) {
  naVode(rgba,strana,mapa,n,p => {
    const r = hlavni[p], g = hlavni[p+1], b = hlavni[p+2];
    if(hlavni[p+3]<192 || b<r || Math.min(r,g,b)>.55*Math.max(r,g,b) || r+g+b<=rgba[p]+rgba[p+1]+rgba[p+2]) return;
    rgba[p] = r; rgba[p+1] = g; rgba[p+2] = b;
  });
}

// Za hranicí území je snímek průhledný, černý nebo u některých služeb bílý.
// Osamocené body (stíny, střešní okna, světlé střechy) zůstanou, vynechá se jen
// souvislá plocha i s okrajem. Vrací její podíl.
export function vynechPrazdne(rgba,strana,bila) {
  const cerny = new Uint8Array(strana*strana);
  let pocet = 0;
  if(bila) bila = bilychPoli(rgba,strana)>5;
  for(let i=0;i<cerny.length;i++) {
    const [r,g,b] = [rgba[i*4],rgba[i*4+1],rgba[i*4+2]];
    if(r<4 && g<4 && b<4 || bila && r>252 && g>252 && b>252) { cerny[i]=1; pocet++; }
  }
  if(pocet<strana) return 0;
  let ven = 0;
  const plocha = new Uint8Array(cerny.length);
  for(let j=0;j<strana;j++) for(let i=0;i<strana;i++) {
    let soused = 0, celkem = 0;
    for(let b=Math.max(0,j-1);b<=Math.min(strana-1,j+1);b++) for(let a=Math.max(0,i-1);a<=Math.min(strana-1,i+1);a++) {
      celkem++; soused += cerny[b*strana+a];
    }
    if(soused===celkem) plocha[j*strana+i]=1;
  }
  for(let j=0;j<strana;j++) for(let i=0;i<strana;i++) {
    let blizko = 0;
    for(let b=Math.max(0,j-3);b<=Math.min(strana-1,j+3) && !blizko;b++) for(let a=Math.max(0,i-3);a<=Math.min(strana-1,i+3);a++) if(plocha[b*strana+a]) { blizko=1; break; }
    if(blizko) { rgba.fill(0,4*(j*strana+i),4*(j*strana+i)+4); ven++; }
  }
  return ven/cerny.length;
}

// Snímky z družic mívají černé stíny s modrým nádechem oblohy a asfalt skoro
// černý. Tmavá místa proto zesvětlíme a zbavíme nádechu, listí svůj odstín
// nechá, a nejsvětlejší střechy ztlumíme, aby po expozici nepřetekly.
export function zjemniStiny(rgba) {
  for(let i=0;i<rgba.length;i+=4) {
    const r = rgba[i], g = rgba[i+1], b = rgba[i+2], l = .3*r+.59*g+.11*b;
    let t = Math.max(0,Math.min(1,(125-l)/100));
    t *= t*(3-2*t);
    let cil = l*(1+.62*t)+9*t;
    if(cil>196) cil = 196+(cil-196)*.62;
    const listi = Math.max(0,Math.min(1,(Math.min(g-r,g-b)-2)/14)), k = cil/Math.max(1,l);
    // Slabý modrozelený nádech mívá asfalt i dlažba na slunci. Bazén nebo
    // tyrkysová střecha jsou mnohem sytější a barvu si nechají.
    const chladny = r<=Math.min(g,b) ? Math.max(0,Math.min(1,(.42-(Math.max(g,b)-r)/Math.max(1,g,b))/.16)) : 0;
    // Hluboký stín, do kterého svítí jen obloha, bývá na snímku sytě modrý a na zemi by vypadal
    // jako nátěr. Modrá střecha na slunci je mnohem světlejší.
    const modry = Math.max(0,Math.min(1,(62-l)/22))*Math.max(0,Math.min(1,((b-r)/Math.max(1,b)-.3)/.4))*(1-listi);
    const sytost = (1-t*(.72-.4*listi))*(1-.7*chladny*(1-listi))*(1-.85*modry);
    rgba[i] = cil+(r*k-cil)*sytost; rgba[i+1] = cil+(g*k-cil)*sytost; rgba[i+2] = cil+(b*k-cil)*sytost;
  }
}

// Úpravy, které potřebují jen některé zdroje. Jejich popis je v ortofota.js.
export function pripravSnimek(rgba,{stiny,sytost}) {
  if(stiny) zjemniStiny(rgba);
  if(sytost) for(let i=0;i<rgba.length;i+=4) {
    const l = .3*rgba[i]+.59*rgba[i+1]+.11*rgba[i+2];
    for(let k=i;k<i+3;k++) rgba[k] = l+(rgba[k]-l)*sytost;
  }
}

// Průměrný jas snímku v lineárním prostoru. Vychází z každého třináctého bodu.
export const linearni = Float32Array.from({length:256},(_,i)=>i<11 ? i/3294.6 : ((i/255+.055)/1.055)**2.4);
export function jasObrazu(rgba) {
  let s=0,n=0;
  for(let i=0;i<rgba.length;i+=52) if(rgba[i+3]>200) {
    s += .2126*linearni[rgba[i]]+.7152*linearni[rgba[i+1]]+.0722*linearni[rgba[i+2]]; n++;
  }
  return n>rgba.length/208 ? s/n : 0;
}
// Každý úřad snímky vyvažuje jinak: slovenské jsou do modra, riodejaneirské
// tmavé, saské světlé. Družice je na celém světě stejná, proto se podle ní
// snímek srovná. Obojí se porovná po čtvercích země o straně asi 200 metrů,
// voda, sníh a místa bez dat se vynechají.
const SITO = 64, PREVOD = [.514,.523,.58];
export function sitoDruzice(rgba,strana) {
  const v = new Float32Array(SITO*SITO*3), k = strana/SITO;
  for(let j=0;j<SITO;j++) for(let i=0;i<SITO;i++) {
    let r=0,g=0,b=0,n=0,celkem=0;
    for(let y=j*k|0;y<(j+1)*k;y+=2) for(let x=i*k|0;x<(i+1)*k;x+=2) {
      const p = 4*(y*strana+x), [c,d,e,a] = [rgba[p],rgba[p+1],rgba[p+2],rgba[p+3]];
      celkem++;
      if(a<=KRYTI_VODY || e>d*1.12 && e>c || Math.min(c,d,e)>(c-e<d*.1 ? 150 : 205) || c+d+e<36) continue;
      r+=c; g+=d; b+=e; n++;
    }
    if(n>.8*celkem) v.set([r,g,b].map((u,c)=>u/n/255*PREVOD[c]),3*(j*SITO+i));
  }
  return v;
}
export function sitoDlazdice(rgba) {
  const v = new Float32Array(48);
  for(let j=0;j<4;j++) for(let i=0;i<4;i++) {
    const s = [0,0,0];
    let n = 0;
    for(let y=j*64;y<j*64+64;y+=3) for(let x=i*64;x<i*64+64;x+=3) {
      const p = 4*(y*256+x);
      if(rgba[p+3]>200) { for(let c=0;c<3;c++) s[c]+=linearni[rgba[p+c]]; n++; }
    }
    if(n>400) v.set(s.map(u=>u/n),3*(j*4+i));
  }
  return v;
}
// Letecký a družicový součet barev ve čtvercích, kde platí oba.
export function porovnej(dlazdice,{roh,sirka},sito) {
  const o = [0,0,0], s = [0,0,0];
  let n = 0;
  for(const d of dlazdice) for(let k=0;k<16;k++) {
    const u = Math.floor(((d.x+(k%4+.5)/4)/2**15-roh[0])/sirka*SITO), v = Math.floor(((d.y+((k>>2)+.5)/4)/2**15-roh[1])/sirka*SITO);
    if(u<0 || v<0 || u>=SITO || v>=SITO || !sito[3*(v*SITO+u)] || !d.sito?.[3*k]) continue;
    for(let c=0;c<3;c++) { o[c]+=d.sito[3*k+c]; s[c]+=sito[3*(v*SITO+u)+c]; }
    n++;
  }
  return n<24 ? null : {o,s};
}
const svetlost = ([r,g,b]) => .2126*r+.7152*g+.0722*b;
// Odstín srovnáme skoro celý, jas z poloviny: město je na snímku ze stínu
// domů opravdu tmavší a pole po sklizni světlejší než v ročním průměru.
// Celosvětový zdroj má barvy vyvážené sám. Plné srovnání by podle namodralé
// družice obarvilo asfalt do tyrkysova, proto pro něj platí menší mocnina.
export function ladeniMista({o,s},mira=.75) {
  const meze = (v,a,b) => Math.min(b,Math.max(a,v)), l = svetlost(s)/svetlost(o);
  const odstin = o.map((v,c) => meze((s[c]/v/l)**mira,.7,1.4)), k = meze(l**.5,.7,1.5);
  const jas = svetlost(o)/svetlost(odstin.map((v,c)=>v*o[c]));
  return odstin.map(v=>v*k*jas);
}
// Násobky samotného odstínu pro barvy střech a trávníků, jas zůstane.
export const jenOdstin = k => { const s = svetlost(k); return k.map(v=>v/s); };
// Totéž pro výřez, ze kterého se odhadují střechy a trávníky. Družice má
// mřížku 321 × 321 bodů po osmi metrech, porovnává se po čtvercích 96 metrů.
export function odstinVyrezu({rgba,n,krok,dx,dz},rgb) {
  const o = [0,0,0], s = [0,0,0];
  let pocet = 0;
  for(let j=0;j<321-12;j+=12) for(let i=0;i<321-12;i+=12) {
    const a = [0,0,0], b = [0,0,0];
    let platne = 0, videt = 0;
    for(let y=j;y<j+12;y++) for(let x=i;x<i+12;x++) {
      const v = rgb[y*321+x], [c,d,e] = [v>>16,v>>8&255,v&255];
      const p = 4*(Math.floor(n/2+((y-160)*8+dz)/krok)*n+Math.floor(n/2+((x-160)*8+dx)/krok));
      const u = Math.floor(n/2+((x-160)*8+dx)/krok);
      if(u<0 || u>=n || p<0 || p>=rgba.length) continue;
      videt++;
      if(!v || e>d*1.12 && e>c || Math.min(c,d,e)>(c-e<d*.1 ? 150 : 205) || rgba[p+3]<200) continue;
      platne++;
      [c,d,e].forEach((w,k) => { b[k] += w/255*PREVOD[k]; a[k] += linearni[rgba[p+k]]; });
    }
    if(videt<144 || platne<116) continue;
    pocet++;
    for(let k=0;k<3;k++) { o[k] += a[k]/platne; s[k] += b[k]/platne; }
  }
  return pocet<24 ? null : jenOdstin(ladeniMista({o,s}));
}
// Asfalt je šedý na celém světě, a přesto na snímcích Esri vychází do zelena (měřeno v 33 městech)
// a na některých místních snímcích do modra. Podle zpevněných ulic se dá nádech změřit.
// Vrací střední barvu ulic v lineárním prostoru, nebo null, když jich je málo.
const HLAVNI = new Set(['motorway','trunk','primary','secondary','tertiary']);
export function barvaUlic({rgba,n,krok,dx,dz},cesty=[]) {
  const hlavni = [], male = [], videl = new Set();
  for(const c of cesty || []) {
    const kam = HLAVNI.has(c.trida) ? hlavni : c.trida==='minor' ? male : null;
    if(!kam || !c.p || c.most || c.tunel || c.vrstva<0 || c.povrch==='unpaved') continue;
    for(let i=1;i<c.p.length;i++) {
      const [x0,z0] = c.p[i-1], ux = c.p[i][0]-x0, uz = c.p[i][1]-z0, l = Math.hypot(ux,uz);
      for(let t=2;t<l-2;t+=2.5) {
        const a = Math.floor(n/2+(x0+ux*t/l+dx)/krok), b = Math.floor(n/2+(z0+uz*t/l+dz)/krok), o = b*n+a;
        if(a<0 || b<0 || a>=n || b>=n || videl.has(o)) continue;
        videl.add(o);
        const r = rgba[4*o], g = rgba[4*o+1], m = rgba[4*o+2], s = r+g+m;
        // Stín, bílá auta a listí nad ulicí o barvě asfaltu nic neřeknou.
        if(rgba[4*o+3]<200 || s<150 || s>620 || Math.min(g-r,g-m)>14) continue;
        kam.push([linearni[r],linearni[g],linearni[m]]);
      }
    }
  }
  const vse = hlavni.length>=300 ? hlavni : hlavni.concat(male);
  if(vse.length<300) return null;
  // Nejzelenější třetina bývá pod stromy.
  const zelenost = ([r,g,b]) => g/(r+b);
  const vzorky = vse.sort((a,b)=>zelenost(a)-zelenost(b)).slice(0,Math.ceil(vse.length*.7));
  return [0,1,2].map(k => { const s = vzorky.map(v=>v[k]).sort((a,b)=>a-b); return s[s.length>>1]; });
}
// Nádech je nejsilnější ve stínu a v šedi, bílá střecha ho skoro nemá (změřeno na střechách a ulicích
// 32 měst: v šedi 15 %, v bílé 3 %). Vrací proto násobky pro tmavé tóny, se světlem slábnou k jedné.
// Asfalt po nich nevyjde zelený ani modrý, jas mu zůstane. Hliněné a cihlové ulice zůstanou teplé.
// Žlutohnědá hlína odráží zelené o pár procent víc než šedá (barvy půd podle Munsella), cíl je proto o kus výš.
export const SVETLA = 1.25;
export function kotvaUlic(ladeni,ulice) {
  if(!ulice) return [1,1,1];
  const meze = (v,a,b) => Math.min(b,Math.max(a,v));
  const c = ulice.map((v,i)=>v*ladeni[i]), teplo = c[0]/c[2], m = teplo<.95 ? Math.min(1.25,Math.sqrt(.95/teplo)) : 1;
  const cil = 1+.05*meze((teplo-1.3)/.7,0,1);
  const k = [m,meze(cil*(c[0]*m+c[2]/m)/2/c[1],.8,1),1/m], jas = svetlost(c)/svetlost(c.map((v,i)=>v*k[i]));
  return k.map((v,i) => { const s = Math.min(.8,SVETLA*c[i]); return meze((v*jas-s)/(1-s),.6,1.6); });
}
export const obrazovkove = v => 255*(v<.0031308 ? 12.92*v : 1.055*v**(1/2.4)-.055);
export function sladOdstin(rgba,ladeni,kotva=[1,1,1]) {
  // Stejný výpočet má bezNadechu v letecky-kresba.js.
  const [r,g,b] = ladeni.map((k,i) => Uint8ClampedArray.from(linearni,v => {
    const c = v*k;
    return obrazovkove(Math.min(1,c*(kotva[i]+(1-kotva[i])*Math.min(1,SVETLA*c))));
  }));
  for(let i=0;i<rgba.length;i+=4) { rgba[i] = r[rgba[i]]; rgba[i+1] = g[rgba[i+1]]; rgba[i+2] = b[rgba[i+2]]; }
  return [r,g,b];
}
// Opačná cesta: k sladěné barvě najde tu, kterou měl snímek od vydavatele.
export const zpetOdstin = tabulky => tabulky.map(t => {
  const z = new Uint8Array(256);
  for(let v=0,i=0;v<256;v++) { while(i<255 && t[i]<v) i++; z[v] = i>0 && v-t[i-1]<t[i]-v ? i-1 : i; }
  return z;
});
// Letecké snímky polí a lesů bývají exponované na světlé střechy. Tmavé místo
// zesvětlíme stejně, jako by to udělal fotograf stojící přímo v něm.
export const expozice = jas => jas>0 ? Math.min(1.4,Math.max(1,(.135/jas)**.85)) : 1;

// Průměrná odrazivost souše. Vodu, sníh a místa bez dat nepočítá.
export function barvaSouse(rgba) {
  let r=0,g=0,b=0,n=0;
  for(let i=0;i<rgba.length;i+=52) {
    const [x,y,z,a] = [rgba[i],rgba[i+1],rgba[i+2],rgba[i+3]];
    if(a<200 || z>y*1.12 && z>x || Math.min(x,y,z)>(x-z<y*.1 ? 150 : 205) || x+y+z<36) continue;
    r+=x; g+=y; b+=z; n++;
  }
  return n>rgba.length/52*.04 ? [r,g,b].map(v=>v/n/255) : null;
}

// Průměrný jas mapy povrchů ve výřezu, také bez vody a sněhu.
export function jasPovrchu({body,barvy}={}) {
  let s=0,n=0;
  for(let i=0;i<(barvy?.length||0);i+=39) if(body[i+1]>0 && barvy[i+2]<.72) { s += .2126*barvy[i]+.7152*barvy[i+1]+.0722*barvy[i+2]; n++; }
  return n>50 ? s/n : .3;
}
