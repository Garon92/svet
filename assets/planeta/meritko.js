import { omez, MEZ, povrch as vyskopis } from './prostor.js?v=8a021b73';

import { obruba } from './krizovatka.js?v=8a021b73';

// Jednotkou scény je metr. Výšku hledí počítáme ze stejných částí jako kostru.
export const POSTAVA = Object.freeze({
  stehno: .35, holen: .336, chodidlo: .14, trup: .04, krk: .55, prilba: .735,
  chuze: 1.42, beh: 3.2, odraz: 3.14,
});
export const KYCLE = POSTAVA.chodidlo + POSTAVA.stehno + POSTAVA.holen;
export const OCI = KYCLE + POSTAVA.trup + POSTAVA.krk + .24 * POSTAVA.prilba;

// Na výšku potřebuje především blízké okolí více místa po stranách.
// Pohled z očí a dalekohled vycházejí ze stejného místa, bez kývání kamery.
export function pohled(kamera, p, zem, y, pristani, prvni, dalekohled) {
  const naVysku = kamera.aspect < .75;
  const fov = dalekohled ? 16 : naVysku ? 67 : 62;
  if (kamera.fov !== fov) { kamera.fov = fov; kamera.updateProjectionMatrix(); }
  const uhel = p.sklon - pristani * .54;
  kamera.rotation.set(uhel, -p.smer, 0, 'YXZ');
  kamera.position.set(p.x, y + OCI, p.z);
  if (prvni || dalekohled) return false;

  // Při chůzi je záběr u ramen, při vzletu plynule ukáže i zem pod nohama.
  const vzlet = p.leti ? omez(p.vyska/10,0,1) : 0;
  const rameno = (naVysku ? 3.8 : 3.5) + 2.9*vzlet + 32*pristani;
  const cil = y + OCI - .43*(1-vzlet)*Math.cos(uhel);
  const dx = -Math.sin(p.smer) * Math.cos(uhel), dz = Math.cos(p.smer) * Math.cos(uhel);
  const dy = .042 - Math.sin(uhel);
  let i = 0;
  while (i < rameno) {
    const r = Math.min(i + .17, rameno);
    const x = p.x + dx*r, z = p.z + dz*r, v = cil + dy*r;
    if (v < zem(x, z, v, .19) + .19) break;
    i = r;
  }
  // U zdi je čitelnější přejít do pohledu z očí než zvětšovat záda přes celý obraz.
  if (i < 2.45) return false;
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
  for (const { p, w, trida, povrch, zebry } of trasy || []) for (let i = 1; i < p.length; i++) {
    const [x,z] = p[i-1], [xx,zz] = p[i];
    const dx = xx-x, dz = zz-z, delka2 = dx*dx+dz*dz;
    if (delka2 < .0025) continue;
    if (w < 3 && pokryv(data, x+dx/2,z+dz/2) === 102) continue;
    const r = w/2, kraj = w >= 5 && trida!=='track' && povrch!=='unpaved' ? r+1.53 : r;
    const usek = { x, z, dx, dz, delka2, r, kraj, prechody:zebry?.[i] };
    for (let a = bunka(Math.min(x,xx)-kraj); a <= bunka(Math.max(x,xx)+kraj); a++) {
      for (let b = bunka(Math.min(z,zz)-kraj); b <= bunka(Math.max(z,zz)+kraj); b++) {
        const k = a*65536+b;
        if (!bunky.has(k)) bunky.set(k, []);
        bunky.get(k).push(usek);
      }
    }
  }
  const povrch = (x,z) => {
    const useky = bunky.get(bunka(x)*65536+bunka(z));
    let vyska = 0;
    if (useky) for (const u of useky) {
      const dx = x-u.x, dz = z-u.z;
      const t = omez((dx*u.dx+dz*u.dz)/u.delka2, 0, 1);
      const d = (dx-t*u.dx)**2 + (dz-t*u.dz)**2;
      if (d <= u.r**2) return .048;
      if (d <= u.kraj**2) {
        let hrana=.17;
        if(u.prechody) for(const poloha of u.prechody) hrana=obruba(t*Math.sqrt(u.delka2),poloha,hrana);
        vyska=Math.max(vyska,hrana);
      }
    }
    return vyska;
  };
  povrchy.set(data,povrch);
  return povrch;
}

// Dobrovolný přesun z vybraného bodu (třeba střechy) k nejbližší
// pěší cestě. Přednost má chodník s výhledem a volným místem před sebou.
export function nejblizsiUlice(data, {p,zem,strop}) {
  const teren=vyskopis(data), cesta=povrchCesty(data);
  const kandidat=[];
  for(const {p:linie,w,trida,most,povrch,podtrida,zakaz,bezPesich} of data.trasy || []){
    if(most || zakaz || bezPesich || w>12 || ['trunk','motorway','primary','rail','transit'].includes(trida) ||
       ['cycleway','steps','via_ferrata'].includes(podtrida)) continue;
    const okraj=w>=5 && trida!=='track' && povrch!=='unpaved';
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
        kandidat.push({x:u,z:v,vzd,smer:Math.atan2(dx,-dz),okraj});
      }
    }
  }
  kandidat.sort((a,b)=>a.vzd-b.vzd);
  let vysledek, cena=Infinity;
  for(const {x,z,vzd,smer,okraj} of kandidat){
    if(vzd>cena) break;
    const h=teren(x,z);
    if(!(h>0) || okraj && cesta(x,z)<.055) continue;
    const y=zem(x,z,h);
    if(y-h>.24 || strop(x,z,h)<y+2) continue;
    if([[.45,0],[-.45,0],[0,.45],[0,-.45]].some(([u,v])=>Math.abs(zem(x+u,z+v,h)-y)>.5)) continue;
    for(const dir of [smer,smer+Math.PI]){
      const dx=Math.sin(dir),dz=-Math.cos(dir);
      let d=1;
      for(;d<=12;d++){
        const a=x+d*dx,b=z+d*dz,t=teren(a,b);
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
// Souřadnice i zvolený směr mapy zachováme všude, kde je před hráčem místo.
export function vyhled(p,zem) {
  function dohled(smer) {
    const dx=Math.sin(smer), dz=-Math.cos(smer);
    for(let d=.4; d<18; d+=.4) {
      if(zem(p.x+dx*d,p.z+dz*d,p.y+OCI,.12)>p.y+OCI-.1) return d;
    }
    return 18;
  }
  if(p.leti || dohled(p.smer)>5) return p.smer;
  let nej=-Infinity, uhel=p.smer;
  for(let i=0;i<24;i++) {
    const s=p.smer+i*Math.PI/12;
    const volno=dohled(s)*.55+.225*(dohled(s-.29)+dohled(s+.29));
    const skore=volno+Math.cos(s-p.smer)*2.5;
    if(skore>nej) { nej=skore; uhel=s; }
  }
  return uhel;
}
