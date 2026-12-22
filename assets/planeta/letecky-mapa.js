// Poloha leteckých a družicových snímků v místních metrech hry.
// Bez prohlížeče, výpočty ověřuje tools/test_planeta_letecky.mjs.
import { metry } from './prostor.js?v=1d45c3c0';

const RAD = Math.PI/180;
// Celosvětová mřížka dlaždic Web Mercator, řádky rostou k jihu.
export function dlazdice([lon,lat],z) {
  const n = 2**z;
  return [(lon+180)/360*n, (1-Math.asinh(Math.tan(lat*RAD))/Math.PI)/2*n];
}

// Místní bod (x,z) leží v dlaždici [a+x·m, b+z·m+z²·q]. Kvadratický člen
// srovná Mercatorovu projekci i u snímku širokého desítky kilometrů.
// Počátek je blízko nuly, shader pracuje jen s jednoduchou přesností.
export function umisteni(origin,z,n) {
  const [x,y] = dlazdice(origin,z), lat = origin[1]*RAD;
  const zaklad = [Math.floor(x/n)*n, Math.floor(y/n)*n];
  const m = 2**z/360/metry(origin[1]);
  return { zaklad, misto:[x-zaklad[0], y-zaklad[1], m,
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

// Od středu ven, nejbližší okolí je na obrazovce největší.
export function poradi([x,y],n) {
  const s = (n-1)/2, seznam = [];
  for(let j=0;j<n;j++) for(let i=0;i<n;i++) seznam.push([x+i,y+j,(i-s)**2+(j-s)**2]);
  return seznam.sort((a,b)=>a[2]-b[2]).map(([a,b])=>[a,b]);
}

export const vCesku = ([lon,lat]) => lon>12.07 && lon<18.88 && lat>48.54 && lat<51.07;

// Za státní hranicí je dlaždice průhledná nebo černá. Osamocené tmavé body (stíny,
// střešní okna) zůstanou, vynechá se jen souvislá plocha i s okrajem.
export function vynechCerne(rgba,strana) {
  const cerny = new Uint8Array(strana*strana);
  let pocet = 0;
  for(let i=0;i<cerny.length;i++) if(rgba[i*4]<4 && rgba[i*4+1]<4 && rgba[i*4+2]<4) { cerny[i]=1; pocet++; }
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

// Průměrný jas snímku v lineárním prostoru. Vychází z každého třináctého bodu.
const linearni = Float32Array.from({length:256},(_,i)=>i<11 ? i/3294.6 : ((i/255+.055)/1.055)**2.4);
export function jasObrazu(rgba) {
  let s=0,n=0;
  for(let i=0;i<rgba.length;i+=52) if(rgba[i+3]>200) {
    s += .2126*linearni[rgba[i]]+.7152*linearni[rgba[i+1]]+.0722*linearni[rgba[i+2]]; n++;
  }
  return n>rgba.length/208 ? s/n : 0;
}
// Letecké snímky polí a lesů bývají exponované na světlé střechy. Tmavé místo
// zesvětlíme stejně, jako by to udělal fotograf stojící přímo v něm.
export const expozice = jas => jas>0 ? Math.min(1.4,Math.max(1,(.135/jas)**.85)) : 1;

// Odkud hledat na ročním snímku zimní sníh, metry nad mořem. S rezervou podle
// 24 pohoří: u moře leží sníh až od 67. stupně, v Alpách od 1 600 metrů.
// Blíž k rovníku je světlá země skála, písek nebo solná pláň, ne sníh.
export function dolniSnih(lat) {
  const s = Math.abs(lat);
  return 900-42*(s-43)+Math.max(0,42-s)*400;
}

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
