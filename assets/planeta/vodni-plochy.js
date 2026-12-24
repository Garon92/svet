import { omez } from './prostor.js?v=ca992a1f';

// Při překryvu odlišně výškově usazených rastrů nesmí přechod přes
// masku přesnějšího zdroje vytvořit nový kopec. Měříme pouze na souši.
// Plošnou opravu připustíme jen při velké, velmi soudržné odchylce
// v nejméně čtyřech různých částech výřezu. Místní sklon zůstává.
const voda=t=>t>=80 && t<=83;
const cisla=(a,b)=>a-b;
const q=(a,r)=>a[Math.floor(a.length*r)];

export function srovnejPodklady({size:n,heights:h,cover,meta},presne,ok) {
  if(!cover) return;
  const vzorky=[], casti=Array.from({length:16},()=>[]);
  for(let z=0;z<n;z+=3) for(let x=0;x<n;x+=3) {
    const k=x+z*n;
    if(!ok[k] || voda(cover[k])) continue;
    const d=h[k]-presne[k];
    if(Math.abs(d)>160) continue;
    vzorky.push(d);
    casti[Math.floor(4*x/n)+4*Math.floor(4*z/n)].push(d);
  }
  if(vzorky.length<80) return;
  vzorky.sort(cisla);
  const posun=q(vzorky,.5), mez=Math.abs(posun);
  if(mez<18 || q(vzorky,.75)-q(vzorky,.25)>Math.max(4,.18*mez)) return;
  const platne=casti.filter(a=>a.length>=12);
  const shoda=platne.filter(a=>Math.abs(q(a.sort(cisla),.5)-posun)<.18*mez);
  if(shoda.length<4 || shoda.length<.8*platne.length) return;
  // U kladného posunu zahrnují vysoké rozdíly i střechy. Nižší
  // kvartil lépe odpovídá otevřenému terénu na okraji vody.
  const oprava=q(vzorky,.3),pobrezi=cover.includes(81);
  for(let i=0;i<h.length;i++) {
    if(cover[i]===81) continue;
    const v=h[i]-oprava;
    if(ok[i]) {
      // Lokální měření má přednost před chybnou hranou původního rastru.
      h[i]=presne[i]+omez(v-presne[i],-2,2);
    } else if(mez>30 && Math.abs(h[i])<5 && Math.abs(v)>mez*.7 && pobrezi) {
      // V nule bývá zakódována již původní úroveň moře.
      continue;
    } else h[i]=v;
  }
  meta.posunGEM=Math.round(oprava*10)/10;
}

// Nejbližší prstenec horizontu se vzorkuje ze stejné dlaždice jako
// původní terén. Při výškové chybě využijeme nezávislou nižší úroveň
// pouze tam, kde překryv se zpřesněným terénem potvrzuje lepší shodu.
function srovnejObzor(data) {
  const {size:n,step,heights:h,cover,dalka,predhuri,meta}=data;
  const posun=meta.posunGEM;
  if(!posun || !dalka || dalka.length!==161*161) return;
  const druha=predhuri?.krok===64 && predhuri.n===193 && predhuri.pole;
  const odchylky=[];
  if(druha) for(let j=-19;j<=19;j++) for(let i=-19;i<=19;i++){
    const k=(n*n-1)/2+Math.round(i*64/step)+n*Math.round(j*64/step);
    if(!voda(cover[k]) && Number.isFinite(h[k])) {
      const d=druha[i+96+(j+96)*193]-h[k];
      if(Number.isFinite(d)) odchylky.push(Math.abs(d));
    }
  }
  if(odchylky.length>=60 && q(odchylky.sort(cisla),.5)<.3*Math.abs(posun)) {
    delete data.dalka;
    return;
  }
  const more=cover.includes(81);
  for(let i=0;i<dalka.length;i++) if(!more || dalka[i]>5) dalka[i]-=posun;
}

// U širokého ústí nebo zálivu někdy celý výřez obsahuje jen mapovou
// třídu „lake“. Zkontrolujeme rozsah vody v nulové výšce na hranicích.
function zaliv(cover,h,n) {
  const vysky=[];
  let l=0,r=0,a=0,b=0;
  for(let i=0;i<h.length;i++) if(cover[i]===82) {
    vysky.push(h[i]);
    if(i%n===0) l++;
    if(i%n===n-1) r++;
    if(i<n) a++;
    if(i>=h.length-n) b++;
  }
  if(vysky.length<h.length*.15 || [l,r,a,b].filter(v=>v>=5).length<3) return false;
  vysky.sort(cisla);
  return Math.abs(q(vysky,.5))<1 && q(vysky,.25)<.12;
}

// Výškopis v zastavěném údolí mívá nad vodou náhodné vrcholky
// okolních střech. Rozlišujeme je od soustavného poklesu řeky podle
// toho, kolik variability výšek vysvětluje poloha podél skloněné roviny.
function souvislySpad(pole,od,konec,h,n) {
  let x=0,z=0,y=0;
  const pocet=konec-od;
  for(let i=od;i<konec;i++) {
    const k=pole[i];
    x+=k%n;z+=Math.floor(k/n);y+=h[k];
  }
  x/=pocet;z/=pocet;y/=pocet;
  let xx=0,xz=0,zz=0,xy=0,zy=0,yy=0;
  for(let i=od;i<konec;i++) {
    const k=pole[i],dx=k%n-x,dz=Math.floor(k/n)-z,dy=h[k]-y;
    xx+=dx*dx;zz+=dz*dz;xz+=dx*dz;
    xy+=dx*dy;zy+=dz*dy;yy+=dy*dy;
  }
  const delitel=xx*zz-xz*xz;
  return !delitel || xx*zy*zy+zz*xy*xy-2*xz*xy*zy>.44*delitel*yy;
}

// Hledání komponent probíhá po šesti hranách skutečné trojúhelníkové
// sítě. Roh dvou rybníků přes opačnou úhlopříčku není spojení hrází.
// 80 voda bez podrobnějšího určení, 81 oceán, 82 jezero, 83 řeka.
export function rozlisHladiny(data) {
  const {size:n,step,cover,heights:h,meta}=data;
  if(!n || meta.zaloha || !meta.vectorLoaded) {
    for(let k=0;k<cover.length;k++) if(cover[k]===82 || cover[k]===83) cover[k]=80;
    return;
  }
  srovnejObzor(data);
  // Proudící voda zamrzá mnohem později než stojatá, viz snih.js.
  let sladka=0,tekouci=0;
  for(const c of cover) if(voda(c) && c!==81) { sladka++; if(c===83) tekouci++; }
  if(tekouci) meta.reka=tekouci/sladka;
  if(!cover.includes(80) && !cover.includes(82) && !cover.includes(83)) return;
  let more=cover.includes(81);
  const pristav=!more && zaliv(cover,h,n);
  const mapa=new Uint8Array(h.length), pole=new Int32Array(h.length);
  const sousedi=[1,-1,n,-n,n-1,1-n], skupiny=[];
  let konec=0, minimum=Infinity, spodni=Infinity, horni=-Infinity, spad=false;
  for(let i=0;i<h.length;i++){
    if(!voda(cover[i])) { minimum=Math.min(minimum,h[i]); continue; }
    if(mapa[i]) continue;
    const od=konec, hodnoty=[],vnitrni=[],brehy=[];
    let ocean=false,jezero=0,reka=0,okraj=false,usti=false;
    mapa[i]=1;
    pole[konec++]=i;
    for(let j=od;j<konec;j++) {
      const k=pole[j];
      if(cover[k]===81) ocean=true;
      if(cover[k]===82) jezero++;
      if(cover[k]===83) reka++;
      let breh=false;
      for(const d of sousedi) {
        const q=k+d;
        if(q<0 || q>=h.length || Math.abs(q%n-k%n)>1) {okraj=true;continue;}
        if(!voda(cover[q])) {brehy.push(h[q]);breh=true;continue;}
        // Ústí není důvod snížit celý horní tok na nulu. V některých
        // dlaždicích i horská řeka nese obecnou značku stojaté vody.
        if((cover[q]===81)!==(cover[k]===81)) {usti=true;continue;}
        if(!mapa[q]) {
          mapa[q]=1;
          pole[konec++]=q;
        }
      }
      hodnoty.push(h[k]);
      if(!breh && (!data.breh || data.breh[k]>step)) vnitrni.push(h[k]);
    }
    const pocet=konec-od;
    if(ocean) {
      skupiny.push({od,konec,more:true});
      continue;
    }
    const uvnitr=vnitrni.length>Math.max(3,.12*pocet)?vnitrni:hodnoty;
    uvnitr.sort(cisla);
    const rozpeti=q(uvnitr,.9)-q(uvnitr,.1);
    let vyska=q(uvnitr,.5);
    // Mapa rozlišuje i velké stojaté plochy. U neoznačené tůně
    // spoléháme na uzavřený obrys a nízký podíl břehů vůči ploše.
    const tok=pocet>=18 && rozpeti>=4 && (usti || okraj || brehy.length>pocet*.67) &&
      souvislySpad(pole,od,konec,h,n);
    const stojata=!tok && (jezero>pocet*.6 || (!okraj && !reka && pocet>=8 && vnitrni.length>.28*pocet));
    if(pristav && okraj && pocet>h.length*.1 && Math.abs(vyska)<1.1) {
      cover[i]=81;more=true;
      skupiny.push({od,konec,more:true});
      continue;
    }
    const sum=reka>pocet*.6 && pocet>=200 && rozpeti>=2.5 && rozpeti<22 &&
      !souvislySpad(pole,od,konec,h,n);
    const rovina=stojata || sum || rozpeti<2.5;
    if(sum) vyska=q(uvnitr,.25);
    if(stojata && brehy.length>6) {
      brehy.sort(cisla);
      const nizko=q(brehy,.22);
      // Chybějící údaje nad jezerem bývají vyplněny nulou.
      // Nevyzvedneme ústí řeky nebo otevřený záliv pod skalami.
      if(!okraj && Math.abs(vyska)<.2 && nizko>3 && q(brehy,.8)-nizko<7) vyska=nizko-.55;
      if(rozpeti>2.5) vyska=Math.min(vyska,nizko+.35);
    }
    // Těsně u ústí nebo v přístavu je rozdíl menší než nejistota
    // výškopisu. Zůstává zde jedna společná hladina moře.
    const uMore=more && (usti && !tok || vyska<1.1 && !tok || pocet<5 && vyska<3);
    if(!uMore && (pocet>=5 || more && vyska>=3)) {
      spodni=Math.min(spodni,vyska);
      horni=Math.max(horni,vyska);
      if(tok || !rovina && rozpeti>3.5 && pocet>=40) spad=true;
    }
    skupiny.push({od,konec,more:uMore,rovina,vyska});
  }
  const vysoko=horni-minimum>5 && h.some((v,i)=>!mapa[i] && v<horni-5);
  let nizina=0;
  if(vysoko && !more) for(let k=0;k<h.length;k++) if(!mapa[k] && h[k]<horni-5) nizina++;
  if(!spad && horni-spodni<1.4 && !(more && horni>=1.1) && nizina<h.length*.012) {
    // I jediná nádrž může mít v původním rastru místo hladiny nuly.
    // Před společným přepočtem zachováme případnou opravu podle břehů.
    if(!more) for(const s of skupiny) if(s.rovina && s.konec-s.od>=5) {
      for(let j=s.od;j<s.konec;j++) h[pole[j]]=s.vyska;
    }
    for(let k=0;k<konec;k++) if(cover[pole[k]]!==81) cover[pole[k]]=80;
    return;
  }
  // Zachování výškového základu u pobřeží umožní nadále zobrazovat
  // nekonečnou rovinu oceánu i její odraz nezávisle na vodě nad ní.
  data.waterLevel=more ? 0 : Math.min(0,Math.floor(Math.min(minimum,spodni))-3);
  if(!Number.isFinite(data.waterLevel)) data.waterLevel=0;
  meta.spad=true;
  if(more) meta.pobrezi=true;
  let nadrze=0;
  for(const s of skupiny) {
    if(!s.more && s.rovina && s.konec-s.od>=5) nadrze++;
    for(let j=s.od;j<s.konec;j++) {
      const k=pole[j];
      cover[k]=80;
      if(s.more) { h[k]=Math.min(-.6,h[k]); mapa[k]=2; }
      else if(s.rovina) h[k]=s.vyska;
    }
  }
  for(let i=0;i<h.length;i++) if(mapa[i]!==2) h[i]=Math.max(.45,h[i]-data.waterLevel);
  meta.nadrze=nadrze;
  return true;
}
