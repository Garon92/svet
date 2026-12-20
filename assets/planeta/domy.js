import { osazeni, typ } from './ctvrt.js?v=8a021b73';
import { ulice, celoDomu, stena } from './pruceli.js?v=8a021b73';
import { prizemi } from './parter.js?v=8a021b73';
import { druhStrechy, izolace, vikyr } from './krytina.js?v=8a021b73';
import { sitStrechy, rohy } from './strechy.js?v=8a021b73';
// Zdi, střechy a vybavení se vkládají do jediné sdílené sítě dlaždice.
import { ShapeUtils, Vector2 } from '../vendor/three-187/three.core.js';
import { bodySedla, svahySedla } from './prostor.js?v=8a021b73';

// Tatáž vrcholová vějířová síť se používá při přistání v indexBudov.
// Ze středu musí být vidět všechny hrany, bez překrývajících se ploch.
export function lzeZastresit(p, x, z) {
  let orientace = 0;
  for (let i = 0; i < p.length; i++) {
    const [a, b] = p[i], [c, d] = p[(i + 1) % p.length];
    const s = (c-a)*(z-b) - (d-b)*(x-a);
    if (Math.abs(s) < .02 || s * orientace < 0) return false;
    orientace = s;
  }
  return true;
}

// Litinový sloupek s lucernou. Stejná síť a materiál jako ulice, místo
// samostatného bodového světla se rozsvítí jen skla pod stříškou.
export function lucerna(x, y, z, bod, barva) {
  const kov = barva(0x3e4848), sklo = barva(0xf1efd9);
  const profil = [[0,.135],[.48,.135],[.62,.077],[3.58,.054],[3.68,.176],
    [4.1,.222],[4.14,.278],[4.36,0]];
  const rohy = [[-1,-1],[-1,1],[1,1],[1,-1]];
  for (let i = 1; i < profil.length; i++) {
    const sviti = i === 5;
    function vrchol(j, k) {
      const [a,b] = rohy[j % 4], [h,r] = profil[k];
      bod(x+a*r, y+h, z+b*r, sviti ? sklo : kov, sviti ? -10 : -1);
    }
    for (let j = 0; j < 4; j++) {
      vrchol(j,i-1); vrchol(j+1,i-1); vrchol(j,i);
      if (profil[i][1]) { vrchol(j,i); vrchol(j+1,i-1); vrchol(j+1,i); }
    }
  }
}

// Podrobnosti plánujeme jen pro nejbližší výřezy. U husté zástavby drží
// rozpočet stálou mez i při několika stech domech v jediné dlaždici.
export function postavDomy(domy, cesty, profil, detail, bod, barva, teren, okoli) {
  const rimsa = barva(0xffefd7);
  const cesta=detail && domy.length ? ulice(cesty) : null;
  const rozpocet={osteni:320,vyzdoba:12120,vchody:225,okapy:315};
  let zbyva=domy.length;
  const kamen = [0xc59c71, 0xd9b690, 0xd3a675, 0xe7c494];
  for (const d of domy) {
    zbyva--;
    const { min, y, p, styl } = d;
    const odstiny = d.kamen ? kamen : profil.fasady;
    const zaklad = odstiny[Math.floor(styl * odstiny.length)];
    const vezicka=d.clanek && d.stit && d.arch===typ.chram;
    const omitka=vezicka ? 0x5b5754 : d.clanek ? 0xb9a894 :
      d.arch===typ.radovy ? (styl<.5 ? 0x95513c : 0xb78463) :
      d.arch===typ.zdeny ? (styl<.48 ? 0xa68263 : 0xd1ae85) :
      d.povrch===2 ? 0xb0674e : d.povrch===3 && profil.region!=='sever' ? 0x9b6946 :
      d.povrch===4 ? 0xadb4b5 : zaklad;
    const c=barva(d.kamen ? zaklad : d.omitka ?? omitka);
    const povrch=druhStrechy(d,profil);
    const odstin=vezicka ? 0x44404a : d.modelStrechy==='jehlan' ? 0x46474c :
      d.modelStrechy==='dome' || d.modelStrechy==='onion' ? 0x608777 : povrch!==izolace ?
      profil.strechy[Math.floor((styl * 13 % 1) * profil.strechy.length)] :
      profil.region === 'suche' ? 0xdac6a9 : styl < .67 ? 0x94948c : 0xbeb9ae;
    const krytina=d.kamen || (d.clanek && !d.stit && d.barvaStrechy==null) ? c :
      barva(d.sklenik ? 0xdddfe2 : d.barvaStrechy ?? (vezicka ? odstin : d.krytina) ?? odstin);
    const cx = (d.x0 + d.x1) / 2, cz = (d.z0 + d.z1) / 2;
    const vektory = ring => ring.map(([x,z]) => new Vector2(x,z));
    const obrys = vektory(p);
    const hreben = d.hreben ?? 1.4;
    const zakladni=osazeni(d,d.pruceli?.hrana!=null ? null : d.pruceli);
    const zFotky=d.pruceli?.hrana!=null ? osazeni(d) : zakladni;
    const material=zakladni.arch;
    const {patra,krok:patro,posun}=zakladni;
    const smer = ShapeUtils.isClockWise(obrys) ? -1 : 1;
    const vchod=detail && !d.clanek && rozpocet.vchody && rozpocet.vyzdoba>32 ? celoDomu(d,zakladni,zFotky,smer,cesta,teren,okoli) : null;
    let nej = 0, sx = 1, sz = 0;
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i], [xx, zz] = p[(i + 1) % p.length];
      const delka = Math.hypot(xx - x, zz - z);
      if (delka < .01) continue;
      const ux = (xx - x) / delka, uz = (zz - z) / delka;
      const nx = uz * smer, nz = -ux * smer;
      if (delka > nej) { nej = delka; sx = ux; sz = uz; }
      const okna = !d.clanek && !d.kamen && !d.sklenik && !d.hospodarska && delka>=1.8 &&
        y-min>=2.25 && y-teren((x+xx)/2,(z+zz)/2)>=2.25;
      const hlavni = vchod?.i===i;
      if (okna) stena(d,i,hlavni ? vchod : null,d.pruceli?.hrana===i ? zFotky : zakladni,c,bod,rozpocet);
      else if (min<y) {
        const u=d.kamen || d.clanek ? -6 : d.hospodarska ? -27 : -1;
        bod(x,min,z,c,u,0,.7); bod(x,y,z,c,u); bod(xx,y,zz,c,u);
        bod(xx,y,zz,c,u); bod(xx,min,zz,c,u,0,.7); bod(x,min,z,c,u,0,.7);
      }
      if (d.stit && d.sedlo == null && !d.modelStrechy) {
        const hloubka = Math.hypot((cx-x)*nx + (cz-z)*nz, hreben);
        bod(x, y, z, krytina, povrch, 0);
        bod(cx, y + hreben, cz, krytina, povrch + (cx-x)*ux + (cz-z)*uz, hloubka, 1.08);
        bod(xx, y, zz, krytina, povrch + delka, 0);
      }
      if (detail && rozpocet.okapy && okna) {
        rozpocet.okapy--;
        // Profil římsy vystupuje 16 cm ven, zůstává pod hranou pro přistání.
        function kraj(k, pokles, sirka, jas) {
          bod((k ? xx : x) + nx*sirka, y-pokles, (k ? zz : z) + nz*sirka, rimsa, -1, 0, jas);
        }
        kraj(0,0,.16,.88); kraj(1,0,.16,.88); kraj(0,.22,.16,.67);
        kraj(0,.22,.16,.67); kraj(1,0,.16,.88); kraj(1,.22,.16,.67);
        kraj(0,.22,.16,.48); kraj(1,.22,.16,.48); kraj(0,.22,0,.33);
        kraj(0,.22,0,.33); kraj(1,.22,.16,.48); kraj(1,.22,0,.33);
      }
    }
    for (const dvur of d.diry || []) {
      for (let i=0; i<dvur.length; i++) {
        const [x,z] = dvur[i], [a,b] = dvur[(i+1)%dvur.length];
        const n = Math.min(275,Math.round(Math.hypot(a-x,b-z)/zakladni.modul));
        const u = n && !d.kamen ? material*1024 : -1, v = u>=0 ? u+n : -1;
        const dole = posun+patra-(y-min)/patro;
        bod(x,min,z,c,u,dole,.41); bod(x,y,z,c,u,posun+patra,.84); bod(a,y,b,c,v,posun+patra,.84);
        bod(a,y,b,c,v,posun+patra,.84); bod(a,min,b,c,v,dole,.41); bod(x,min,z,c,u,dole,.41);
      }
    }
    if (d.podchod && d.stit) {
      const vse = d.diry ? [p,...d.diry].flat() : p;
      for (const t of ShapeUtils.triangulateShape(obrys,(d.diry||[]).map(vektory))) {
        for (const k of t) bod(vse[k][0],min,vse[k][1],c,-1,0,.43);
      }
    }
    if (d.modelStrechy) {
      const vez=d.modelStrechy==='onion' || d.modelStrechy==='dome' || d.modelStrechy==='jehlan';
      for (const t of sitStrechy(d)) for (const [x,z,h,l,r] of t) {
        const u=(x-cx)*sx+(z-cz)*sz, v=(z-cz)*sx-(x-cx)*sz;
        if (t.material===2) bod(x,y+h,z,rimsa,vikyr+l,r,.92);
        else if (t.material===1) bod(x,y+h,z,c,-1,0,.72);
        else bod(x,y+h,z,krytina,povrch+u,vez ? h : v,.85+.23*h/hreben);
      }
      if (d.modelStrechy==='pult') {
        const q=rohy(d);
        for (const [i,h] of [[1,0],[2,1],[2,0],[2,0],[2,1],[3,1],[2,0],[3,1],[3,0],[3,0],[3,1],[0,0]]) {
          bod(q[i][0],y+h*hreben,q[i][1],c);
        }
      }
    }
    if (d.sedlo != null) {
      const vrcholy = bodySedla(d);
      const [x0,z0] = vrcholy[0], dx = vrcholy[1][0]-x0, dz = vrcholy[1][1]-z0;
      const delka = Math.hypot(dx,dz);
      if (!d.modelStrechy) for (const t of svahySedla) for (const k of t) {
        const [x,z] = vrcholy[k];
        const u = ((x-x0)*dx + (z-z0)*dz)/delka;
        const v = ((x-x0)*dz - (z-z0)*dx)/delka;
        bod(x,k>=4 ? y+hreben : y,z,krytina,povrch+u,v,k>=4 ? 1.08 : .9);
      }
      for (const i of [1,3]) {
        const [x,z] = vrcholy[i], [u,v] = vrcholy[(i+1)%4], [a,b] = vrcholy[i===1 ? 5 : 4];
        if (d.arch===typ.statek || d.arch===typ.vila || d.arch===typ.radovy) {
          bod(x,y,z,c,-26.2,0); bod(a,y+hreben,b,c,-26,1); bod(u,y,v,c,-25.8,0);
        } else { bod(x,y,z,c); bod(a,y+hreben,b,c); bod(u,y,v,c); }
      }
    } else if (!d.stit) {
      const diry = (d.diry || []).map(vektory);
      const vse = diry.length ? [p,...d.diry].flat() : p;
      for (const t of ShapeUtils.triangulateShape(obrys,diry)) {
        for (let j=2; j>=0; j--) {
          const [x,z] = vse[t[j]];
          const u = (x-cx)*sx+(z-cz)*sz, v = (z-cz)*sx-(x-cx)*sz;
          bod(x,y,z,krytina,d.kamen || d.clanek ? -1 : povrch+u,v);
        }
        if (d.podchod) for (const k of t) bod(vse[k][0],min,vse[k][1],c,-1,0,.43);
      }
    }
    if (vchod) {
      rozpocet.vchody--;
      // Z větší dávky nevyčerpáme vše na prvních pár domech. Rezerva na
      // základní vchody ve zbytku ulice zůstává i v husté zástavbě.
      const rezerva=Math.min(zbyva,rozpocet.vchody)*25;
      const limit=Math.max(26,rozpocet.vyzdoba-rezerva);
      const cast={vyzdoba:limit};
      prizemi(d,vchod,profil,bod,barva,teren,okoli,cast,c);
      rozpocet.vyzdoba-=limit-cast.vyzdoba;
    }
  }
}

// Rozřízneme pruh přesně v hranách trojúhelníků výškové sítě (SV–JZ).
// Odpadá podélné vzorkování po 2 m, tráva tak nevystoupí středem vozovky
// a řídký i blízký model leží ve stejné výšce. Zbývající složky nesou UV a výšku.
export function rozdelPruh(pas, krok, vloz) {
  function del(p, osa) {
    if (osa === 3) {
      vloz(p);
      return;
    }
    function souradnice(v) { return osa === 2 ? v[0] + v[1] : v[osa]; }
    let a = Infinity, b = -Infinity;
    for (const v of p) {
      const t = souradnice(v);
      a = Math.min(t, a);
      b = Math.max(t, b);
    }
    for (let hrana = (Math.floor((a + 1e-6) / krok) + 1) * krok; hrana < b - 1e-6; hrana += krok) {
      const pred = [], za = [];
      let v = p[p.length - 1], x = souradnice(v) - hrana;
      for (const w of p) {
        const y = souradnice(w) - hrana;
        if (x * y < 0) {
          const t = x / (x - y);
          const prusecik = v.map((n, i) => n + (w[i] - n) * t);
          pred.push(prusecik);
          za.push(prusecik);
        }
        if (y <= 0) pred.push(w);
        if (y >= 0) za.push(w);
        v = w;
        x = y;
      }
      if (pred.length >= 3) del(pred, osa + 1);
      p = za;
    }
    if (p.length >= 3) del(p, osa + 1);
  }
  del(pas, 0);
}
