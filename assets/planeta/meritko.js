import { omez, MEZ, povrch as vyskopis } from './prostor.js?v=0e2abc97';

import { stupne, nastup } from './mosty.js?v=0e2abc97';
import { vyskaLoze } from './koleje.js?v=0e2abc97';
import { obruba } from './krizovatka.js?v=0e2abc97';

// Jednotkou scény je metr. Výšku hledí počítáme ze stejných částí jako kostru.
export const POSTAVA = Object.freeze({
  stehno: .35, holen: .336, chodidlo: .14, trup: .04, krk: .55, prilba: .735,
  chuze: 1.42, beh: 8.4, let: 29, rychlyLet: 120, odraz: 3.14,
});
export const KYCLE = POSTAVA.chodidlo + POSTAVA.stehno + POSTAVA.holen;
export const OCI = KYCLE + POSTAVA.trup + POSTAVA.krk + .24 * POSTAVA.prilba;

// Blíž než dva a půl metru by záda zakryla celý obraz, hra přejde do pohledu z očí.
const NEJBLIZ = 2.45, MEZERA = .19, VRSEK = 1.7;

// Jak daleko za hráče se kamera vejde. Nad svah za zády se zvedne, ale jen tak,
// aby v obraze zůstala hlava i ramena. Zeď ani sráz přelézt nemá.
function zaHracem(p, zem, y, cil, uhel, smer, rameno) {
  const dx = -Math.sin(smer) * Math.cos(uhel), dz = Math.cos(smer) * Math.cos(uhel);
  const nejvys = Math.tan(Math.min(1.35, .35 - uhel));
  const rovne = .042 - Math.sin(uhel);
  let dy = rovne, i = 0, minule = y;
  for (let r = 0; r < rameno;) {
    r = Math.min(r + .17, rameno);
    const vyska = zem(p.x + dx*r, p.z + dz*r, cil + dy*r, MEZERA);
    // Střecha přečnívá zeď až o metr. Nad ní by okap hráče zakryl.
    const okap = vyska-minule > 1.2 ? Math.min(1.05, r*.6) : 0;
    const k = (vyska + MEZERA - cil) / (r-okap);
    minule = vyska;
    if (k <= dy) continue;
    if (cil + k*r > y + VRSEK + r*nejvys) break;
    dy = k;
  }
  if (dy > rovne && dy > nejvys) rameno = Math.min(rameno, (y + VRSEK - cil) / (dy - nejvys));
  while (i < rameno) {
    const r = Math.min(i + .17, rameno);
    const x = p.x + dx*r, z = p.z + dz*r, v = cil + dy*r + 1e-6;
    if (v < zem(x, z, v, MEZERA) + MEZERA || zem.naraz?.(x,z,v,MEZERA) ||
        v+MEZERA>zem.strop?.(x,z,v)) break;
    i = r;
  }
  return { i, dx, dy, dz };
}

// Na výšku potřebuje především blízké okolí více místa po stranách.
// Pohled z očí a dalekohled vycházejí ze stejného místa, bez kývání kamery.
export function pohled(kamera, p, zem, y, pristani, prvni, dalekohled) {
  const naVysku = kamera.aspect < .75;
  const fov = dalekohled ? 16 : naVysku ? 67 : 62;
  // Při pohledu z výšky by se čáry, dráhy a trávník lišily o méně
  // než jeden krok hloubkové paměti. U země zůstává sedm a půl cm.
  const blizko=omez((p.vyska||0)*.009,.075,1.35);
  if (kamera.fov !== fov || Math.abs(kamera.near-blizko)>.005) {
    kamera.fov = fov; kamera.near=blizko; kamera.updateProjectionMatrix();
  }
  const uhel = p.sklon - pristani * .54 + (p.ridi ?
    (p.sklonKamery||0)*Math.cos(p.rozhled||0)+(prvni ? .159 : 0) : 0);
  const smer=p.smer+(p.rozhled||0);
  kamera.rotation.set(uhel, -smer, 0, 'YXZ');
  kamera.position.set(p.x, y + (p.ridi?p.sedadlo:OCI), p.z);
  if (prvni || dalekohled) return false;

  // Při chůzi je záběr u ramen, při vzletu plynule ukáže i zem pod nohama.
  const vzlet = p.leti ? omez(p.vyska/10,0,1) : 0;
  const rameno = p.ridi ? (naVysku?10:8) : (naVysku ? 3.8 : 3.5) + 2.9*vzlet + 32*pristani;
  const cil = p.ridi ? y+1.35 : y + OCI - .43*(1-vzlet)*Math.cos(uhel);
  const { i, dx, dy, dz } = zaHracem(p, zem, y, cil, uhel, smer, rameno);
  if (i < (p.ridi ? 4.1 : NEJBLIZ)) return false;
  kamera.position.set(p.x + dx*i, cil + dy*i, p.z + dz*i);
  return true;
}

export function pokryv({size,step,kod}, x,z) {
  return kod?.[Math.round(x/step) + Math.round(z/step)*size + (size**2-1)/2];
}

// Chodník i vozovka mají proti terénu skutečný výškový rozdíl. Index
// omezuje zkoušení na několik místních úseků, na křižovatce vítězí vozovka.
const povrchy = new WeakMap();
export function povrchCesty(data) {
  if (povrchy.has(data)) return povrchy.get(data);
  const { trasy } = data;
  const bunky = new Map(), bunka = x => Math.floor(x / 24);
  let jsouMosty=false;
  const teren=vyskopis(data);
  for (const { p, w, trida, podtrida, povrch, zebry, niveleta, loze, kraje, chodnik } of trasy || []) for (let i = 1; i < p.length; i++) {
    const [x,z] = p[i-1], [xx,zz] = p[i];
    const dx = xx-x, dz = zz-z, delka2 = dx*dx+dz*dz;
    if (delka2 < .0025) continue;
    if (!niveleta && !chodnik && podtrida!=='steps' && w < 3 && pokryv(data, x+dx/2,z+dz/2) === 102) continue;
    const r = w/2, siroke = kraje?.[i], kraj = w >= 5 && trida!=='path' && trida!=='track' && povrch!=='unpaved' ? r+(siroke ? Math.max(...siroke) : 1.53) : r;
    const usek = { x, z, dx, dz, delka2, r, kraj, sypky:povrch==='unpaved'||trida==='track'&&povrch!=='paved', chodnik:chodnik && povrch!=='unpaved', kraje:kraje?.[i], prechody:zebry?.[i] };
    if(loze?.[i]) usek.loze=loze[i];
    if(podtrida==='steps' && !niveleta) usek.schody=stupne(teren(x,z),teren(xx,zz),Math.sqrt(delka2));
    if(niveleta){
      jsouMosty=true;
      usek.most=true; usek.od=niveleta[i-1]; usek.rozdil=niveleta[i]-usek.od;
    }
    for (let a = bunka(Math.min(x,xx)-kraj); a <= bunka(Math.max(x,xx)+kraj); a++) {
      for (let b = bunka(Math.min(z,zz)-kraj); b <= bunka(Math.max(z,zz)+kraj); b++) {
        const k = a*65536+b;
        if (!bunky.has(k)) bunky.set(k, []);
        bunky.get(k).push(usek);
      }
    }
  }
  // Vjezdy na dvory přicházejí až s díly krajiny. Pruh leží pět centimetrů nad zemí a chodník u něj klesá.
  const vjezdy = new Map(), hotove = new Set();
  const povrch = (x,z) => {
    const k = bunka(x)*65536+bunka(z), useky = bunky.get(k), dvory = vjezdy.get(k);
    let vyska = 0;
    if (dvory) for (const v of dvory) {
      const a = x-v.x, b = z-v.z, t = a*v.dx+b*v.dz;
      if (t >= 0 && t <= v.len && Math.abs(a*v.dz-b*v.dx) <= v.r) vyska = .05;
    }
    if (useky) for (const u of useky) {
      if(u.most) continue;
      const dx = x-u.x, dz = z-u.z;
      const t = omez((dx*u.dx+dz*u.dz)/u.delka2, 0, 1);
      const d = (dx-t*u.dx)**2 + (dz-t*u.dz)**2;
      if(u.loze) {
        if(d<u.r**2) {
          const bok=Math.sqrt(d);
          const nad=Math.abs(bok-.75)<.075 ? .235 : bok<1.23 ? .089 : .049;
          const svah=omez((2-bok)/.66,0,1);
          vyska=Math.max(vyska,svah*(vyskaLoze(u.loze,t)+nad-teren(x,z)));
        }
        continue;
      }
      if (u.chodnik && !u.schody && d<=u.r**2) {
        vyska=Math.max(vyska,.026+.089*omez((u.r-Math.sqrt(d))/.095,0,1));
        continue;
      }
      if (d <= u.r**2) return u.schody ? nastup(u.schody,t) : .048;
      if (d <= u.kraj**2) {
        if(u.kraje) { const k=u.kraje[dx*u.dz-dz*u.dx>0?0:1]; if(!k || d>(u.r+k)**2) continue; }
        let hrana=.17;
        if(u.prechody) for(const poloha of u.prechody) hrana=obruba(t*Math.sqrt(u.delka2),poloha,hrana);
        if(dvory) for(const v of dvory) if(v.chodnik) {
          const a=x-v.x-v.dx*v.len, b=z-v.z-v.dz*v.len;
          if(Math.abs(a*v.tz-b*v.tx)<3.5) hrana=obruba(a*v.tx+b*v.tz,0,hrana,v.pul);
        }
        vyska=Math.max(vyska,hrana);
      }
    }
    return vyska;
  };
  // Průjezd po mostě a průchod pod ním jsou dvě nezávislé úrovně.
  function most(x,z,y=Infinity,vyska=1.81,strop=false) {
    let vrch=strop?Infinity:-Infinity;
    if(!jsouMosty) return vrch;
    const seznam=bunky.get(bunka(x)*65536+bunka(z));
    if(seznam) for(const u of seznam){
      if(!u.most) continue;
      const dx=x-u.x,dz=z-u.z;
      const delka=(dx*u.dx+dz*u.dz)/u.delka2;
      if(delka<0 || delka>1){
        const presah=delka-omez(delka,0,1);
        if(presah*presah*u.delka2>.0225) continue;
      }
      const t=omez(delka,0,1);
      const d=(dx-t*u.dx)**2+(dz-t*u.dz)**2;
      if(d>u.kraj**2) continue;
      const h=u.od+u.rozdil*t;
      if(strop){
        if(y<h-.48) vrch=Math.min(vrch,h-.48);
      }else if(y+vyska>h-.48+1e-5){
        vrch=Math.max(vrch,h+(d<=u.r**2?.048:.17));
      }
    }
    return vrch;
  }
  povrch.vjezdy=(id,pole)=>{
    if(!pole?.length || hotove.has(id)) return;
    hotove.add(id);
    for(let i=0;i<pole.length;i+=9) {
      const [x,z,a,b,r,tx,tz,pul,chodnik]=pole.subarray(i,i+9), len=Math.hypot(a-x,b-z);
      if(!(len>.1)) continue;
      const v={x,z,dx:(a-x)/len,dz:(b-z)/len,len,r,tx,tz,pul,chodnik};
      for(let c=bunka(Math.min(x,a)-4.5);c<=bunka(Math.max(x,a)+4.5);c++) for(let d=bunka(Math.min(z,b)-4.5);d<=bunka(Math.max(z,b)+4.5);d++) {
        const k=c*65536+d;
        if(!vjezdy.has(k)) vjezdy.set(k,[]);
        vjezdy.get(k).push(v);
      }
    }
  };
  // Pro pneumatiky stačí místní výřez stejného indexu. Zpevněná hlavní
  // cesta má na křížení přednost před polní cestou.
  povrch.sypky=(x,z,y)=>{
    if(Number.isFinite(most(x,z,y)))return false;
    let sypky;
    for(const u of bunky.get(bunka(x)*65536+bunka(z))||[]){
      if(u.most || u.loze)continue;
      const dx=x-u.x,dz=z-u.z;
      const t=omez((dx*u.dx+dz*u.dz)/u.delka2,0,1);
      if((dx-t*u.dx)**2+(dz-t*u.dz)**2>u.kraj**2)continue;
      if(!u.sypky)return false;
      sypky=true;
    }
    return sypky;
  };
  povrch.zabradli=(x,z,y,predX,predZ)=>{
    if(!jsouMosty) return false;
    const seznam=bunky.get(bunka(x)*65536+bunka(z));
    if(seznam) for(const u of seznam){
      if(!u.most) continue;
      const dx=x-u.x,dz=z-u.z;
      const t=(dx*u.dx+dz*u.dz)/u.delka2;
      if(t<0 || t>1) continue;
      const h=u.od+u.rozdil*t;
      if(y<h-.31 || y>h+1.12) continue;
      const strana=(dx*u.dz-dz*u.dx)/Math.sqrt(u.delka2);
      const pred=((predX-u.x)*u.dz-(predZ-u.z)*u.dx)/Math.sqrt(u.delka2);
      if(Math.abs(Math.abs(strana)-u.kraj+.06)<.26 &&
        Math.abs(Math.abs(strana)-u.kraj+.06)<Math.abs(Math.abs(pred)-u.kraj+.06)) return true;
    }
    return false;
  };
  povrch.most=most;
  povrchy.set(data,povrch);
  return povrch;
}

export function vyskaTrasy(data) {
  const teren=vyskopis(data), cesta=povrchCesty(data);
  return (x,z,most=false)=>{
    if(most){
      const h=cesta.most(x,z);
      if(Number.isFinite(h)) return h;
    }
    return teren(x,z)+cesta(x,z);
  };
}

// Dobrovolný přesun z vybraného bodu (třeba střechy) k nejbližší
// pěší cestě. Přednost má chodník s výhledem a volným místem před sebou.
export function nejblizsiUlice(data, {p,zem,strop}) {
  const teren=vyskopis(data), cesta=povrchCesty(data);
  const kandidat=[];
  for(const {p:linie,w,trida,most,povrch,podtrida,zakaz,bezPesich} of data.trasy || []){
    if(zakaz || bezPesich || w>12 || ['trunk','motorway','primary','rail','transit'].includes(trida) ||
       ['cycleway','steps','via_ferrata'].includes(podtrida)) continue;
    const okraj=w>=5 && trida!=='path' && trida!=='track' && povrch!=='unpaved';
    if(!okraj && w>=3 && !['path','pedestrian'].includes(trida)) continue;
    for(let i=1;i<linie.length;i++){
      const [x,z]=linie[i-1],[a,b]=linie[i];
      const dx=a-x,dz=b-z,d=Math.hypot(dx,dz);
      if(d<3) continue;
      const t=omez(((p.x-x)*dx+(p.z-z)*dz)/(d*d),.4/d,1-.4/d);
      for(const k of (okraj?[w/2+.92,-w/2-.92]:[0])){
        const u=x+dx*t+dz*k/d, v=z+dz*t-dx*k/d;
        const vzd=Math.hypot(u-p.x,v-p.z);
        if(vzd>150 || Math.max(Math.abs(u),Math.abs(v))>=MEZ-2) continue;
        kandidat.push({x:u,z:v,vzd,smer:Math.atan2(dx,-dz),okraj,most});
      }
    }
  }
  kandidat.sort((a,b)=>a.vzd-b.vzd);
  let vysledek, cena=Infinity;
  for(const {x,z,vzd,smer,okraj,most} of kandidat){
    if(vzd>cena) break;
    const h=most ? cesta.most(x,z) : teren(x,z);
    if(!(h>0) || !most && okraj && cesta(x,z)<.055) continue;
    const y=zem(x,z,h);
    if(zem.nadVodou?.(x,z,y) || y-h>.24 || strop(x,z,h)<y+2 || zem.naraz?.(x,z,y,.35)) continue;
    if([[.45,0],[-.45,0],[0,.45],[0,-.45]].some(([u,v])=>Math.abs(zem(x+u,z+v,h)-y)>.5)) continue;
    for(const dir of [smer,smer+Math.PI]){
      const dx=Math.sin(dir),dz=-Math.cos(dir);
      let d=1;
      for(;d<=12;d++){
        const a=x+d*dx,b=z+d*dz,t=most ? Math.max(cesta.most(a,b,y),teren(a,b)) : teren(a,b);
        if(t<=0 || zem(a,b,t)>t+.38 || Math.abs(y-t)>d*.25+.58) break;
      }
      if(d<4) continue;
      const skore=vzd+(13-d)*.75+(1-Math.cos(dir-p.smer))*1.5;
      if(skore<cena){ cena=skore; vysledek={x,y,z,smer:dir,vzd}; }
    }
  }
  return vysledek;
}

// V úzkém dvoře nebo při přistání u zdi měníme jen směr pohledu.
// Souřadnice i zvolený směr mapy zachováme všude, kde je před hráčem i za ním místo.
export function vyhled(p,zem) {
  function dohled(smer) {
    const dx=Math.sin(smer), dz=-Math.cos(smer);
    for(let d=.4; d<18; d+=.4) {
      const x=p.x+dx*d, z=p.z+dz*d;
      // Hradby a vysoké ploty stojí v mapě zvlášť, nejsou součástí domů.
      if(zem(x,z,p.y+OCI,.12)>p.y+OCI-.1 || zem.naraz?.(x,z,p.y+OCI,.15)) return d;
    }
    return 18;
  }
  const sklon=p.sklon||0, cil=p.y+OCI-.43*Math.cos(sklon);
  const kamera=s=>zaHracem(p,zem,p.y,cil,sklon,s,3.5).i>=NEJBLIZ;
  if(p.leti || dohled(p.smer)>10 && kamera(p.smer)) return p.smer;
  let nej=-Infinity, uhel=p.smer;
  for(let i=0;i<48;i++) {
    const s=p.smer+i*Math.PI/24;
    // Tenká mezera mezi stěnami nestačí. Vyhodnotíme i prostor
    // po obou stranách očí a velmi úzké průhledy ohodnotíme níž.
    const volno=dohled(s)*.42+.18*(dohled(s-.17)+dohled(s+.17))+.11*(dohled(s-.47)+dohled(s+.47));
    // Kamera stojí za zády, bez místa by se přepnula do očí hráče.
    const skore=volno+Math.cos(s-p.smer)*2.5+.5*Math.min(4,dohled(s+Math.PI))+(kamera(s)?4:0);
    if(skore>nej) { nej=skore; uhel=s; }
  }
  return uhel;
}

// Volitelný pohled k vybranému objektu. Zkoušíme zem před průchodem
// a z více stran hřiště. Nepřesazujeme hráče na střechu ani do vody.
export function predCilem(data,{p,zem,strop},cil,auta) {
  const teren=vyskopis(data), otvor=cil.typ==='pruchod';
  const osa=otvor ? Math.atan2(cil.dx,-cil.dz):Math.atan2(cil.x-p.x,p.z-cil.z);
  const uhly=otvor?[0,.14,-.14,.28,-.28]:[0,.25,-.25,.5,-.5,.75,-.75,1].map(n=>n*Math.PI);
  for(const u of uhly)for(const d of (otvor?[5,3.8,2.4,1.6]:[8,6,4,3])){
    const smer=osa+u, dx=Math.sin(smer), dz=-Math.cos(smer);
    const x=cil.x-d*dx,z=cil.z-d*dz,h=teren(x,z);
    if(!(h>0) || Math.max(Math.abs(x),Math.abs(z))>MEZ-3)continue;
    const y=zem(x,z,h);
    if(Math.abs(y-h)>.34 || zem.nadVodou?.(x,z,y) || strop(x,z,h)<y+2 ||
        zem.naraz?.(x,z,y,.55) || auta?.okoli({x,y,z},6).some(a=>Math.abs(a.y-y)<1.9 &&
          Math.hypot(a.x-x,a.z-z)<a.delka*.5+.52))continue;
    let volno=true, pred=y;
    for(let i=.2;i<=d+(otvor?1.5:-.75);i+=.2){
      const a=x+i*dx,b=z+i*dz,t=zem(a,b,pred);
      if(Math.abs(t-pred)>.28 || zem.nadVodou?.(a,b,t) || strop(a,b,t)<t+1.86 ||
          zem.naraz?.(a,b,t,.31,a-.2*dx,b-.2*dz)){volno=false;break}
      pred=t;
    }
    if(volno)return {x,z,y,smer,sklon:otvor?-.025:-.119};
  }
}
