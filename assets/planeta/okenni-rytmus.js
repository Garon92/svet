// Fotometrie na svislé rovině určené hranou půdorysu. Nevyžaduje přenos
// plného snímku. Histogramy a pracovní mřížky se nepředávají do hry.
import { omez } from './prostor.js?v=ca992a1f';

const krok = .20;
const radky = 42;
function median(a) { return a.sort((x,y)=>x-y)[a.length>>1]; }

// Opakující se tmavší výplně oddělené světlejší stěnou. Korelujeme na
// stejné výšce, aby sokl, nebe nebo dlouhá římsa netvořily zdánlivá okna.
export function rozvrh(jas, sirka, vyska, meritko=krok) {
  if(sirka*meritko<5 || jas.length!==sirka*vyska) return;
  const kontrast = new Float32Array(jas.length);
  let pruhu=0;
  for(let y=0;y<vyska;y++){
    const i=y*sirka, radek=[];
    for(let x=0;x<sirka;x++) if(jas[i+x]>0) radek.push(jas[i+x]);
    if(radek.length<sirka*.58) continue;
    radek.sort((a,b)=>a-b);
    const stin=radek[Math.floor(radek.length*.17)], svetlo=radek[Math.floor(radek.length*.83)];
    if(svetlo-stin<36 || svetlo<68) continue;
    pruhu++;
    const stred=(svetlo+stin)*.5;
    for(let x=0;x<sirka;x++) if(jas[i+x]>0) kontrast[i+x]=omez((stred-jas[i+x])/(svetlo-stin),-.6,.6);
  }
  if(pruhu<4) return;
  const srovnej=(d)=>{
    let a=0,b=0,c=0;
    for(let y=0;y<vyska;y++) for(let i=y*sirka;i<(y+1)*sirka-d;i++) {
      const m=kontrast[i], n=kontrast[i+d];
      if(!m || !n) continue;
      a+=m*n; b+=m*m; c+=n*n;
    }
    return a/Math.max(1,Math.sqrt(b*c));
  };
  let nej=0, perioda=0;
  const limit=Math.min(Math.floor(5.2/meritko),Math.floor(sirka/2.42));
  for(let d=Math.ceil(1.55/meritko);d<=limit;d++){
    const souhlas=srovnej(d), mezera=srovnej(Math.round(.5*d));
    if(souhlas<.32 || mezera>-.025) continue;
    const body=souhlas-.42*mezera;
    if(body>nej+.04) { nej=body; perioda=d; }
  }
  if(!perioda) return triOtvory(jas,sirka,vyska,meritko);
  // Hledání fáze a šířky opakování na modelu průčelí, bez textur snímku.
  const faze=Array.from({length:perioda},(_,x)=>{
    let s=0,n=0;
    for(let y=0;y<vyska;y++) for(let a=x;a<sirka;a+=perioda){
      const k=kontrast[y*sirka+a];
      if(k){s+=k;n++;}
    }
    return s/Math.max(1,n);
  });
  const vrchol=Math.max(...faze), pul=faze.filter(v=>v>0).length/perioda;
  if(vrchol<.12 || pul<.17 || pul>.81 || nej<.53) return triOtvory(jas,sirka,vyska,meritko);
  const osa=faze.indexOf(vrchol);
  let stred=0, hmotnost=0;
  for(let i=-Math.floor(perioda/2);i<Math.ceil(perioda/2);i++){
    const v=Math.max(0,faze[(osa+perioda+i)%perioda]);
    stred+=i*v; hmotnost+=v;
  }
  const prvni=((osa+stred/hmotnost+perioda)%perioda)*meritko;
  // Výška tmavého otvoru mezi dvěma světlými pásy.
  const otvory=[];
  let n=0;
  for(let y=0;y<vyska;y++){
    let soucet=0;
    for(let x=0;x<sirka;x++) soucet+=kontrast[y*sirka+x]*faze[x%perioda];
    if(soucet/sirka>.033) n++;
    else { if(n>=4 && n*meritko<=2.9 && y>n) otvory.push(n); n=0; }
  }
  return { roztec:perioda*meritko, sirka:omez(pul,.24,.77), prvni,
    vyska:otvory.length ? omez(median(otvory)*meritko/3.2,.31,.8) : undefined, sila:nej };
}

// Kratší fronty a nerovnoměrné nasvícení: hledáme trojici tmavších
// otvorů ve stejném pásu několika řádků. Okno musí mít ostění z obou stran.
// Přednost má delší opakování s větším rozdílem jasů.
function triOtvory(jas,n,h,m) {
  let nej;
  const dvojice=[];
  for(let y=0;y<=h-5;y+=2) {
    const pas=[];
    for(let x=0;x<n;x++){
      const a=[];
      for(let j=0;j<5;j++) if(jas[x+n*(j+y)]) a.push(jas[x+n*(j+y)]);
      pas.push(a.length>=4 ? median(a) : 0);
    }
    const okna=[];
    for(let x=2;x<n-2;x++){
      if(!pas[x]) continue;
      let max=0, otvor;
      for(let sir=3;sir<=12 && x+sir<n-1;sir++){
        const okraj=Math.min((pas[x-1]+pas[x-2])*.5,(pas[x+sir]+pas[x+sir+1])*.5);
        if(okraj<74) continue;
        const stred=pas.slice(x,x+sir);
        if(stred.includes(0)) break;
        const rozdil=okraj-stred.reduce((s,t)=>s+t,0)/sir;
        if(rozdil<29 || Math.max(...stred)>okraj-7 || rozdil<max) continue;
        max=rozdil;
        otvor={x:x+(sir-1)*.5,sir,rozdil};
      }
      if(otvor){okna.push(otvor);x+=otvor.sir;}
    }
    // I bez pravidelné rozteče lze ve dvou sousedních pásech porovnat
    // šířku páru otvorů s ostěním. Přenos polohy v tom případě zakážeme.
    for(let j=1;j<okna.length;j++) {
      const a=okna[j-1], b=okna[j], d=b.x-a.x;
      if(d*m<1.6 || d*m>5.6 || Math.min(a.rozdil,b.rozdil)<35 ||
         Math.max(a.sir,b.sir)>1.8*Math.min(a.sir,b.sir)) continue;
      const podil=(a.sir+b.sir)*.5/d;
      if(podil<.22 || podil>.74) continue;
      const predchozi=dvojice.find(p=>p.y===y-2 && Math.abs(p.x-a.x)<1.6 && Math.abs(p.d-d)<1.6);
      if(predchozi) predchozi.souhlas=true;
      dvojice.push({y,x:a.x,d,podil});
    }
    for(let j=2;j<okna.length;j++){
      const [a,b,c]=okna.slice(j-2,j+1);
      const d=(c.x-a.x)/2;
      if(d*m<1.6 || d*m>5.6 || Math.abs(b.x-a.x-d)>d*.15) continue;
      const sirky=[a.sir,b.sir,c.sir], sirka=median(sirky)/d;
      if(sirka<.2 || sirka>.73 || Math.max(...sirky)>1.94*Math.min(...sirky)) continue;
      let radku=0;
      for(let r=y;r<y+5;r++){
        const svetlo=o=>jas[r*n+Math.round(o)];
        const mez=Math.min(svetlo(a.x+.5*d),svetlo(b.x+.5*d));
        if([a,b,c].every(o=>svetlo(o.x)>0 && svetlo(o.x)<mez-14)) radku++;
      }
      if(radku<3) continue;
      const sila=.43+.045*radku+Math.min(.18,Math.min(a.rozdil,b.rozdil,c.rozdil)/490);
      if(!nej || nej.sila<sila) nej={roztec:d*m, sirka, prvni:a.x*m, sila, konec:c.x*m};
    }
  }
  if(nej) return nej;
  const sirky=dvojice.filter(p=>p.souhlas).map(p=>p.podil);
  if(sirky.length) return {sirka:median(sirky),sila:.38};
}

// Nezjištěná perioda ještě neznamená plnou zeď. Požadujeme dostatečné
// rozlišení, téměř celou šířku, svislý rozsah i mírnou kresbu omítky.
// Plochy zakryté listím, oblohou, temné nebo přepálené vynecháme.
function souvislaStena(jas,sirka,b,k,delka,odM,hrana) {
  const h=b.levels ? b.levels*3.2 : b.h;
  if(!(h>=4.5 && h<=11.8 && k.odchylka<=4.2) || b.spodek || b.greenhouse ||
    sirka*krok<.87*delka || odM>.12*delka || !Number.isInteger(hrana)) return;
  const radek=Math.min(radky,Math.floor((h*.8-1.6)/krok));
  if(radek<10) return;
  const [x0,z0]=b.p[hrana], [x1,z1]=b.p[(hrana+1)%b.p.length];
  const vzd=Math.hypot((x0+x1)*.5-k.x,(z0+z1)*.5-k.z);
  const px=k.sirka/(k.zaber>6 ? 2*Math.PI : 2*Math.tan(k.zaber/2))/vzd;
  if(!(vzd>3 && px*delka>46 && px*radek*krok>22)) return;
  let malba=0, chybi=0;
  for(let y=0;y<radek;y++) {
    let min=255,max=0,s=0,n=0;
    for(let i=0;i<sirka;i++) {
      const v=jas[i+y*sirka];
      if(!v) { chybi++; continue; }
      if(v<54 || v>240) return;
      s+=v; n++; min=Math.min(min,v); max=Math.max(max,v);
    }
    if(n<sirka*.84 || max-min>42 || s/n<75 || s/n>220) return;
    if(max-min>=6) malba++;
  }
  if(malba<radek*.65 || chybi>radek*sirka*.075) return;
  return {plna:true,sila:0,hrana,x:k.x,z:k.z,chyba:k.odchylka,od:odM,doM:odM+sirka*krok};
}

export function rozbor(k,b,stena) {
  const {hrana,od,doM}=stena;
  if(!k.detail || doM-od<5) return;
  const [x0,z0]=b.p[hrana], [x1,z1]=b.p[(hrana+1)%b.p.length];
  const delka=Math.hypot(x1-x0,z1-z0), ux=(x1-x0)/delka, uz=(z1-z0)/delka;
  const s=Math.sin(k.smer), c=Math.cos(k.smer), pano=k.zaber>6, f=Math.tan(k.zaber/2);
  const odM=Math.max(od,(od+doM)*.5-18);
  const sirka=Math.floor(Math.min(36,doM-odM)/krok);
  const jas=new Uint8Array(sirka*radky);
  let zelene=0, celkem=0;
  const sklo=[];
  for(let i=0;i<sirka;i++){
    const d=odM+(i+.5)*krok;
    const x=x0+d*ux-k.x, z=z0+d*uz-k.z;
    const kolmo=x*s-z*c, vlevo=x*c+z*s, vzd=Math.hypot(x,z);
    if((!pano && kolmo<1) || Math.abs(ux*z-uz*x)<.43*vzd) continue;
    const u=pano ? .5+Math.atan2(vlevo,kolmo)/(2*Math.PI) : .5+vlevo/(2*kolmo*f);
    const ix=Math.floor(k.sirka*u);
    if(ix<0 || ix>=k.sirka) continue;
    for(let j=0;j<radky;j++){
      const h=1.6+j*krok; // měříme nad úrovní očí, mimo většinu aut a lidí
      if((b.mereni || b.levels) && h>(b.mereni ? b.h : b.levels*3.35)) break;
      const v=pano ? .5-Math.atan2(h-1.6,vzd)/Math.PI : .5-(h-1.6)/(2*kolmo*f*k.pomer);
      const iy=Math.floor(k.vyska*v);
      if(iy<0 || iy>=k.vyska) continue;
      const a=4*(iy*k.sirka+ix);
      const r=k.detail[a], g=k.detail[a+1], mod=k.detail[a+2];
      if(mod>r+21 && mod>150 && mod>g+3) continue;
      celkem++;
      if(g>r*1.1 && g>mod*1.2 && g>38){zelene++;continue;}
      jas[j*sirka+i]=(r+2*g+mod)>>2;
      if(g>35 && g<124 && mod>=r && mod>g-7 && mod<r+68 && g<r+48) sklo.push([r,g,mod]);
    }
  }
  if(celkem<140 || zelene>celkem*.39) return;
  const m=rozvrh(jas,sirka,radky);
  if(!m) return souvislaStena(jas,sirka,b,k,delka,odM,hrana);
  const barva=sklo.length<16 ? undefined : [0,1,2].reduce((hex,j)=>hex*256+median(sklo.map(px=>px[j])),0);
  if(!m.roztec) return {...m,hrana,sklo:barva};
  return {...m, hrana, sklo:barva, osa:odM+m.prvni, od:odM, doM:odM+(m.konec ? m.konec+.1 : sirka*krok), x:k.x,z:k.z, chyba:k.odchylka};
}

// Při rekonstrukci z různých pohledů nestačí stejná barva ani počet oken.
// Odstup kamer, shodná hrana, společný úsek a souhlas os alespoň dvou otvorů.
export function prekryti(a,b){
  if(![a,b].every(p=>Number.isFinite(p.roztec) && p.roztec>=1.55 && Number.isFinite(p.osa) &&
    Number.isFinite(p.od) && Number.isFinite(p.doM) && p.doM-p.od<=37 && p.osa>=p.od &&
    Number.isFinite(p.x) && Number.isFinite(p.z) && Number.isFinite(p.chyba))) return;
  if(a.hrana!==b.hrana || Math.hypot(a.x-b.x,a.z-b.z)<5 ||
    a.chyba>6 || b.chyba>6 || Math.abs(a.roztec-b.roztec)>.13*a.roztec) return;
  const konec=Math.min(a.doM,b.doM), zacatek=Math.max(a.od,b.od);
  const osy=[];
  for(let x=a.osa;x<konec;x+=a.roztec){
    if(x<zacatek) continue;
    const y=b.osa+Math.round((x-b.osa)/b.roztec)*b.roztec;
    if(y>=zacatek && y<konec && Math.abs(y-x)<.4) osy.push((x+y)/2);
  }
  if(osy.length<2) return;
  return { roztec:(osy.at(-1)-osy[0])/(osy.length-1), osy };
}

export function spojRozvrhy(zhlednuto){
  const list=zhlednuto.filter(a=>a && !a.plna).sort((a,b)=>b.sila-a.sila);
  const plne=[];
  const zdi=zhlednuto.filter(a=>a?.plna && a.chyba<=4.2 && Number.isInteger(a.hrana));
  for(let i=0;i<zdi.length;i++) {
    const a=zdi[i];
    if(plne.includes(a.hrana) || list.some(p=>p.hrana===a.hrana)) continue;
    for(let j=0;j<i;j++) {
      const b=zdi[j];
      if(a.hrana!==b.hrana || !(Math.hypot(a.x-b.x,a.z-b.z)>=5)) continue;
      const vse=Math.max(a.doM,b.doM)-Math.min(a.od,b.od);
      if(Math.min(a.doM,b.doM)-Math.max(a.od,b.od)>=Math.max(4.5,vse*.75)) {
        plne.push(a.hrana);
        break;
      }
    }
  }
  const cela=plne.length ? {plne} : undefined;
  for(const a of list) {
    for(const b of list){
      const spolu=prekryti(a,b);
      if(!spolu || spolu.roztec>5.3) continue;
      return {...cela,...spolu,hrana:a.hrana,sirka:(a.sirka+b.sirka)/2, vyska:a.vyska ?? b.vyska,
        sklo:a.sklo ?? b.sklo,presne:true};
    }
  }
  const a=list[0];
  if(a?.sila>.52) return {...cela,hrana:a.hrana,roztec:a.roztec,sirka:a.sirka,vyska:a.vyska,sklo:a.sklo,presne:false};
  if(a?.sirka && !a.roztec) return {...cela,hrana:a.hrana,sirka:a.sirka,sklo:a.sklo,presne:false};
  return cela;
}

// Zeleň měříme v prostředním pásu snímku. Rozsah využijeme jen jako
// slabé vodítko k umístění městské zeleně v téže ulici.
export function podilZelene(k){
  if(!k.detail) return;
  let n=0, zelena=0;
  for(let y=Math.floor(k.vyska*.26);y<k.vyska*.69;y+=3){
    for(let x=0;x<k.sirka;x+=3){
      const i=4*(y*k.sirka+x),r=k.detail[i],g=k.detail[i+1],b=k.detail[i+2];
      if(g<28 || g>244 || b>r+18 && b>g && b>152) continue;
      n++;
      if(g>r*1.075 && g>b*1.18 && g-Math.max(r,b)>7) zelena++;
    }
  }
  return n>90 ? zelena/n : undefined;
}
