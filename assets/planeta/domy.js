import { osazeni, typ } from './ctvrt.js?v=52053080';
import { ulice, celoDomu, stena } from './pruceli.js?v=52053080';
import { prizemi } from './parter.js?v=52053080';
import { druhStrechy, izolace, vikyr, otvorLucerny } from './krytina.js?v=52053080';
import { sitStrechy, rohy, vyplneStitu } from './strechy.js?v=52053080';
// Zdi, střechy a vybavení se vkládají do jediné sdílené sítě dlaždice.
import { ShapeUtils, Vector2 } from '../vendor/three-187/three.core.js';
import { bodySedla, svahySedla } from './prostor.js?v=52053080';
import { zed } from './ucel.js?v=52053080';
import { rozvrzeniSteny, celaStena } from './zdivo.js?v=52053080';
import { klenba, rezyZdi } from './klenba.js?v=52053080';
import { stenaProdejny } from './obchodni-dum.js?v=52053080';

// Značka barvy v mapě bývá plně sytý vzorník. Na velké ploše zdiva
// stáhneme jen jeho extrémy. V modelu domu zůstává původní hodnota.
export function stavebniBarva(rgb) {
  const r=rgb>>16, g=rgb>>8&255, b=rgb&255;
  const min=Math.min(r,g,b), max=Math.max(r,g,b), rozdil=max-min;
  if(rozdil<=77 || max<112) return rgb;
  const prebytek=rozdil-77;
  const dole=min+.55*prebytek, nahore=max-.16*prebytek-.48*Math.max(0,max-215);
  const k=(nahore-dole)/rozdil;
  const teple=r===max && g<=b+27 ? .31*prebytek : 0;
  const kanal=j=>dole+(j-min)*k;
  return Math.round(kanal(r))*65536+Math.round(kanal(g)+teple)*256+Math.round(kanal(b));
}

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
export function lucerna(x, y, z, bod, barva, vyska=4.36) {
  const kov = barva(0x3e4848), sklo = barva(0xf1efd9);
  const profil = [[0,.135],[.48,.135],[.62,.077],[3.58,.054],[3.68,.176],
    [4.1,.222],[4.14,.278],[4.36,0]];
  const rohy = [[-1,-1],[-1,1],[1,1],[1,-1]];
  for (let i = 1; i < profil.length; i++) {
    const sviti = i === 5;
    function vrchol(j, k) {
      const [a,b] = rohy[j % 4], [h,r] = profil[k];
      bod(x+a*r, y+(h<1?h:vyska-4.36+h), z+b*r, sviti ? sklo : kov, sviti ? -10 : -1);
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
  const cesta=domy.length ? ulice(cesty) : null;
  const rozpocet={osteni:320,vyzdoba:12120,vchody:225,okapy:315,osobite:1880};
  let zbyva=domy.length;
  const kamen = [0xc59c71, 0xd9b690, 0xd3a675, 0xe7c494];
  for (const d of domy) {
    zbyva--;
    const { min, y, p, styl } = d;
    const odstiny = d.kamen ? kamen : profil.fasady;
    const zaklad = odstiny[Math.floor(styl * odstiny.length)];
    const vezicka=d.clanek && d.stit && d.arch===typ.chram;
    const omitka=vezicka ? 0x5b5754 : d.clanek ? 0xb9a894 :
      d.zed===zed.pavilon ? 0x9e3024 : d.zed===zed.podstavec ? 0xbdb6a7 :
      d.zed===zed.lod || d.zed===zed.zvonice || d.zed===zed.vez ? 0xc3b395 :
      d.zed===zed.sport ? 0xb5c4c6 : d.zed===zed.sal ? 0xdacdb9 : d.zed===zed.silo ? 0xb1b5b6 :
      d.obchodniDum ? (styl<.32?0xb7b9b9:styl<.72?0x8c979b:0xc2b7a3) :
      d.arch===typ.dvorec ? (styl<.56 ? 0x9a9287 : 0xb8b8b0) :
      d.arch===typ.kancelare ? (styl<.5 ? 0x868b8f : 0xb4bbb9) :
      d.arch===typ.radovy ? (styl<.5 ? 0x95513c : 0xb78463) :
      d.arch===typ.zdeny ? (styl<.48 ? 0xa68263 : 0xd1ae85) :
      d.povrch===2 ? 0xb0674e : d.povrch===3 && profil.region!=='sever' ? 0x9b6946 :
      d.povrch===4 ? 0xadb4b5 : zaklad;
    const barvaZdi=d.omitka ?? omitka;
    const c=barva(d.kamen ? zaklad : d.zed===zed.pavilon ? barvaZdi : stavebniBarva(barvaZdi));
    const povrch=druhStrechy(d,profil);
    const odstin=vezicka ? 0x44404a : d.modelStrechy==='jehlan' ? 0x46474c :
      d.modelStrechy==='pagoda' ? 0x304d72 : d.zed===zed.sport ? 0x889da7 :
      d.arch===typ.dvorec ? (styl<.51 ? 0x505054 : 0x696b6d) :
      d.zed===zed.pavilon ? 0x4c5c6e :
      d.modelStrechy==='dome' || d.modelStrechy==='onion' ? 0x608777 : povrch!==izolace ?
      profil.strechy[Math.floor((styl * 13 % 1) * profil.strechy.length)] :
      profil.region === 'suche' ? 0xdac6a9 : styl < .67 ? 0x94948c : 0xbeb9ae;
    const barvaKrytiny=d.barvaStrechy ?? d.rada?.krytina ?? (vezicka ? odstin : d.krytina) ?? odstin;
    const krytina=d.kamen || d.schody || (d.clanek && !d.stit && d.barvaStrechy==null) ? c :
      barva(d.sklenik ? 0xdddfe2 : d.glazura ? barvaKrytiny : stavebniBarva(barvaKrytiny));
    const cx = (d.x0 + d.x1) / 2, cz = (d.z0 + d.z1) / 2;
    const vektory = ring => ring.map(([x,z]) => new Vector2(x,z));
    const obrys = vektory(p);
    const hreben = d.hreben ?? 1.4;
    const zakladni=osazeni(d,d.pruceli?.hrana!=null ? null : d.pruceli);
    const zFotky=d.pruceli?.hrana!=null ? osazeni(d) : zakladni;
    const smer = ShapeUtils.isClockWise(obrys) ? -1 : 1;
    // Směr k ulici vybíráme i za hranicí detailu. Obchodní parter a slepé
    // boky tak při přechodu mezi sítěmi nezmění umístění.
    const celo=d.clanek ? null : celoDomu(d,zakladni,zFotky,smer,cesta,teren,okoli);
    const vchod=detail && rozpocet.vchody && rozpocet.vyzdoba>32 ? celo : null;
    let nej = 0, sx = 1, sz = 0;
    for (let i=0,j=p.length-1;i<p.length;j=i++) {
      const dx=p[i][0]-p[j][0], dz=p[i][1]-p[j][1];
      const l=Math.hypot(dx,dz);
      if (l>nej) { nej=l; sx=dx/l; sz=dz/l; }
    }
    const otevrene=d.pruchod?.oblouk===0 ? new Set() : null;
    const vedlejsi=celo?.vedlejsi?.slice(0,vchod ? Math.max(0,Math.min(rozpocet.vchody-1,
      Math.floor((rozpocet.vyzdoba-32)/16))) : 0) || [];
    function fasada(f) {
      if(d.obchodniDum && !d.pruchod){
        const vstup=f.hlavni && (celo?.i===f.i?celo:celo?.vedlejsi.find(q=>q.i===f.i));
        stenaProdejny(d,f,bod,c,teren,vstup||null);
        return false;
      }
      const osy=!f.dvur && d.pruceli?.hrana===f.i ? zFotky : zakladni;
      rozvrzeniSteny(d,f,osy,teren,okoli?.strecha);
      if (f.kod || f.min>d.min) celaStena(d,f,c,bod,barva,detail && rozpocet);
      if (f.kod) return false;
      const vstup=f.hlavni && f.min===d.min ? (vchod?.i===f.i ? vchod : vedlejsi.find(q=>q.i===f.i)) : null;
      if(f.obchod) f.obchod=!!f.prodej;
      if(otevrene && !f.dvur && f.min===d.min){
        // Přízemí dlouhého bloku pokračuje na obou stranách průchodu.
        // Vyřízneme jen samotný otvor, včetně kratších odskočených stěn.
        otevrene.add(f.i);
        f.min=d.pruchod.pata;
        const rezy=rezyZdi(d.pruchod,f.x,f.z,f.ux,f.uz,f.delka);
        if(rezy.length)f.vyrezy=rezy.map(v=>({...v,strop:osy.patra-(d.y-d.min)/osy.krok}));
      }
      stena(d,f.i,vstup,osy,c,bod,f.vyrezy ? null : rozpocet,f);
      return true;
    }
    for (let i = 0; i < p.length; i++) {
      if(d.spoje?.includes(i)) continue;
      const [x, z] = p[i], [xx, zz] = p[(i + 1) % p.length];
      const delka = Math.hypot(xx - x, zz - z);
      if (delka < .01) continue;
      const ux = (xx - x) / delka, uz = (zz - z) / delka;
      const nx = uz * smer, nz = -ux * smer;
      const vstup=celo?.i===i ? celo : celo?.vedlejsi.find(q=>q.i===i);
      const okna=fasada({p,i,x,z,xx,zz,delka,ux,uz,nx,nz,nej,hlavni:!!vstup,dvur:false,
        prodej:vstup?.prodej,druh:vstup?.druh});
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
      const strana=ShapeUtils.isClockWise(vektory(dvur)) ? 1 : -1;
      for (let i=0; i<dvur.length; i++) {
        const [x,z]=dvur[i], [xx,zz]=dvur[(i+1)%dvur.length];
        const delka=Math.hypot(xx-x,zz-z);
        if (delka<.01) continue;
        const ux=(xx-x)/delka, uz=(zz-z)/delka;
        fasada({p:dvur,i,x,z,xx,zz,delka,ux,uz,nx:uz*strana,nz:-ux*strana,nej,hlavni:false,dvur:true});
      }
    }
    if (d.pruchod) klenba(d,detail,bod,c,barva,otevrene);
    else if (d.podchod && d.stit) {
      const vse = d.diry ? [p,...d.diry].flat() : p;
      for (const t of ShapeUtils.triangulateShape(obrys,(d.diry||[]).map(vektory))) {
        for (const k of t) bod(vse[k][0],min,vse[k][1],c,-1,0,.43);
      }
    }
    if (d.modelStrechy) {
      const vez=d.modelStrechy==='onion' || d.modelStrechy==='dome' || d.modelStrechy==='jehlan';
      const pagoda=d.modelStrechy==='pagoda';
      for (const t of sitStrechy(d)) for (const [x,z,h,l,r] of t) {
        const u=(x-cx)*sx+(z-cz)*sz, v=(z-cz)*sx-(x-cx)*sz;
        if (t.material===3) bod(x,y+h,z,barva(0x285e63),-1,0,.82);
        else if (t.material===4) bod(x,y+h,z,barva(0xd0a550),-1,0,1.08);
        else if (t.material===5) bod(x,y+h,z,krytina,otvorLucerny+l,r);
        else if (t.material===2) bod(x,y+h,z,rimsa,vikyr+l,r,.92);
        else if (t.material===1) bod(x,y+h,z,c,-1,0,.72);
        else if (d.schody) bod(x,y+h,z,c,-49,h,.92);
        else if (pagoda) {
          const a=Math.atan2(t[0][1]-cz,t[0][0]-cx), b=Math.atan2(z-cz,x-cx);
          const theta=b-a>Math.PI ? b-2*Math.PI : a-b>Math.PI ? b+2*Math.PI : b;
          bod(x,y+h,z,krytina,povrch+theta*38/Math.PI,h,.93-.11*h/hreben);
        }
        else bod(x,y+h,z,krytina,povrch+u,vez ? h : v,.85+.23*h/hreben);
      }
      if (d.modelStrechy==='pult') {
        const q=rohy(d);
        for (const [i,h] of [[1,0],[2,1],[2,0],[2,0],[2,1],[3,1],[2,0],[3,1],[3,0],[3,0],[3,1],[0,0]]) {
          bod(q[i][0],y+h*hreben,q[i][1],d.glazura ? krytina : c,d.schody ? -6 : -1);
        }
      }
      if (d.svah) vyplneStitu(d,(a,b,e)=>{
        for(const [x,z,h,u] of [a,b,e]) {
          if(d.zed===zed.lod) bod(x,y+h,z,c,-48.4+u*.8,h/hreben);
          else bod(x,y+h,z,d.glazura ? krytina : c,-1,0,.81);
        }
      });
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
        if (d.zed===zed.lod) {
          bod(x,y,z,c,-48.4,0); bod(a,y+hreben,b,c,-48,1); bod(u,y,v,c,-47.6,0);
        } else if (d.arch===typ.statek || d.arch===typ.vila || d.arch===typ.radovy) {
          bod(x,y,z,c,-26.2,0); bod(a,y+hreben,b,c,-26,1); bod(u,y,v,c,-25.8,0);
        } else { bod(x,y,z,c); bod(a,y+hreben,b,c); bod(u,y,v,c); }
      }
    } else if (!d.stit) {
      const diry = (d.diry || []).map(vektory);
      const vse = diry.length ? [p,...d.diry].flat() : p;
      const rx=d.rada?.x ?? cx, rz=d.rada?.z ?? cz;
      if(d.rada) { sx=d.rada.sx; sz=d.rada.sz; }
      for (const t of ShapeUtils.triangulateShape(obrys,diry)) {
        for (let j=2; j>=0; j--) {
          const [x,z] = vse[t[j]];
          const u = (x-rx)*sx+(z-rz)*sz, v = (z-rz)*sx-(x-rx)*sz;
          bod(x,y,z,krytina,d.kamen || d.clanek ? -1 : povrch+u,v);
        }
        if (d.podchod && !d.pruchod) for (const k of t) bod(vse[k][0],min,vse[k][1],c,-1,0,.43);
      }
    }
    if (vchod) {
      rozpocet.vchody-=1+vedlejsi.length;
      // Z větší dávky nevyčerpáme vše na prvních pár domech. Rezerva na
      // základní vchody ve zbytku ulice zůstává i v husté zástavbě.
      const rezerva=Math.min(zbyva,rozpocet.vchody)*25;
      const limit=Math.max(26,rozpocet.vyzdoba-rezerva);
      const cast={vyzdoba:limit};
      for(const q of vedlejsi) prizemi(d,q,profil,bod,barva,teren,okoli,cast,c,true);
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
