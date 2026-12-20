import { typ, architektura, vlastnostiPruceli, ctvrt, secti, statistika, sklonStrechy } from './ctvrt.js?v=8a021b73';
// Nezávislé na vykreslovači. Každý půdorys nese původ výšky až k průzkumu.
import { meze, omez, generator } from './prostor.js?v=8a021b73';
import { lzeZastresit } from './domy.js?v=8a021b73';

const nazvy = { white:0xf2eee6, black:0x282728, brown:0x945d3d, gray:0x999994, grey:0x999994,
  darkgray:0x626568, red:0xb04e3e, yellow:0xe6c16c, beige:0xe6d7bd, bisque:0xffe4c4,
  sand:0xd9bf91, green:0x64906a, blue:0x5b80a5, orange:0xd17739, silver:0xb8bbba };
function odstin(text) {
  const k = String(text || '').toLowerCase().trim();
  if (/^#[0-9a-f]{6}$/.test(k)) return Number.parseInt(k.slice(1),16);
  if (/^#[0-9a-f]{3}$/.test(k)) return Number.parseInt(k.slice(1).replace(/./g,'$&$&'),16);
  return Object.hasOwn(nazvy,k) ? nazvy[k] : undefined;
}
function cislo(h, max) {
  const v = Number(String(h).replace(/\s*m$/i,'').replace(',','.'));
  return v > 0 && v < max ? v : 0;
}

export function atributyBudovy(t) {
  const vyska = cislo(t.height,1200), model = cislo(t.render_height,1200);
  const levels = cislo(t['building:levels'] ?? t.levels,300);
  const spodek = cislo(t.min_height ?? t.render_min_height,1200);
  const info = { h: vyska || model };
  if (vyska) info.mereni = true;
  if (levels) info.levels = levels;
  if (spodek) info.spodek = spodek;
  const zed = odstin(t['building:colour'] ?? t.colour), strecha = odstin(t['roof:colour']);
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
    return { o, pas, vyznam, n:pocetVrcholu(o) };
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
    if (b.spodek || b.min_height) k.zvyseni=true;
    if (b.material==='stone') {
      k.kamen=true;
      if (b.h>9 && plocha(b.p)<12 && b.h-(b.spodek || 0)>5) k.sloup=true;
    }
    if (b.tvar==='pyramidal' && b.spodek>0 && plocha(b.p)<4) k.fialy=true;
    k.x0=Math.min(k.x0,m.x0); k.x1=Math.max(k.x1,m.x1);
    k.z0=Math.min(k.z0,m.z0); k.z1=Math.max(k.z1,m.z1);
  }
  return (b,teren)=>{
    const k=celky.get(b.rodic || b.id);
    if (!k || !k.zvyseni || k.n<2) return;
    const spolecny=k.x1-k.x0<=19 && k.z1-k.z0<=19;
    return {
      zaklad:spolecny ? teren((k.x0+k.x1)/2,(k.z0+k.z1)/2) : undefined,
      kamen:spolecny && k.kamen, fialy:k.fialy, sloup:k.sloup && k.n>=4,
    };
  };
}

// V některých městech má většina půdorysů tutéž obecnou hodnotu 5 m.
// V takové oblasti ji pro větší domy bez přesnějších značek bereme jen jako
// vodítko. Neopíráme odhady o jiné odhady ani o výšku horních částí budov.
export function okoliDomu(buildings) {
  const bunky = new Map();
  for (const b of buildings) {
    const {x0,x1,z0,z1} = meze(b.p);
    const k = index(Math.floor((x0+x1)/256), Math.floor((z0+z1)/256));
    if (!bunky.has(k)) bunky.set(k, { pocet:0, pet:0, vysky:[], okolni:statistika() });
    const bunka = bunky.get(k);
    if (b.spodek || b.min_height || b.kamen || b.greenhouse) continue;
    const m2=plocha(b.p);
    secti(bunka.okolni,b,m2-(b.diry || []).reduce((a,p)=>a+plocha(p),0));
    if (b.dmp || b.openBuildings) continue;
    bunka.pocet++;
    if (b.h===5 && !b.mereni && b.zdroj!=='vyska' && !b.levels) bunka.pet++;
    else if (b.h>=3 && b.h<90 && m2>=55) bunka.vysky.push(b.h);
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
      cache.set(id, { ...ctvrt(mistni), vyska:vysky.length>=5 ? stredni(vysky) : 0, jednotne:n>=16 && pet/n>.38 });
    }
    return cache.get(id);
  };
  najdi.zalozeni=zalozeni(buildings);
  return najdi;
}

export function modelDomu(b, data, profil, teren, okoli) {
  const box = meze(b.p);
  const x = (box.x0+box.x1)/2, z = (box.z0+box.z1)/2;
  const nahoda = generator([data.meta ? 'osm' : data.origin, b.id]);
  const vyskaPatra = profil.region === 'vychod' ? 3 : profil.region === 'stred' ? 3.45 : 3.2;
  const m2 = plocha(b.p);
  const mistni = okoli?.(x,z);
  const primo = b.mereni || b.zdroj==='vyska' || (!data.meta && b.h);
  const podlaha = b.spodek || b.min_height;
  let v = b.h, zdroj = primo ? 'vyska' : 'model';
  if ((b.dmp || b.openBuildings) && Number.isFinite(v) && v>0) zdroj=b.openBuildings ? 'openBuildings' : 'dmp';
  else if (b.greenhouse) { v = 3; zdroj = 'odhad'; }
  else if (b.fotoVyska) zdroj='snimky';
  else if (b.levels && !primo && (!v || v===5)) {
    v = b.levels*vyskaPatra;
    zdroj = 'patra';
  } else if (!v || (v===5 && !primo && !podlaha && !b.kamen && m2>75 && mistni?.jednotne && (mistni.vyska || data.vyskyDomu))) {
    // Typická výška okolní zástavby v rastru 3″. Přímý údaj má vždy přednost.
    const okoliGHSL = data.vyskyDomu?.(x,z);
    if (okoliGHSL>0 && m2>38 && !podlaha && !b.kamen && !['garage','garages','shed'].includes(b.typ)) {
      const strop=m2<90 ? 2 : m2<160 ? 4 : m2<300 ? 10 : 24;
      const mistniVyska = mistni?.vyska ? .28*mistni.vyska + .72*okoliGHSL : okoliGHSL;
      v=vyskaPatra*omez(Math.round(mistniVyska*(.87+.28*nahoda())/vyskaPatra),1,strop);
      zdroj='ghsl';
    } else if (mistni?.vyska && m2>35) {
      // Sousední mnohopatrová věž nesmí udělat mrakodrap z malého domu.
      const strop = m2<135 ? 3 : m2<300 ? 5 : 8;
      v = vyskaPatra * omez(Math.round(mistni.vyska/vyskaPatra * (.76+.34*nahoda())),1,strop);
      zdroj = 'okoli';
    } else {
      const n = m2<40 ? 1 : profil.region === 'atlantik' ? 5 : 2;
      v = (1 + Math.floor(nahoda()*n))*vyskaPatra;
      zdroj = 'odhad';
    }
  }
  const celek=okoli?.zalozeni?.(b,teren);
  const clanek=!!((b.rodic && m2<4) || (celek?.sloup && b.material==='stone' && m2<230) || ((celek?.kamen || b.material==='stone') &&
    (m2<12 || v-(podlaha || 0)<2.4)));
  const spodek = podlaha > 0 && podlaha < v-.1 ? podlaha : 0;
  const rozpeti = Math.min(box.x1-box.x0, box.z1-box.z0);
  const sikma = ['gabled','hipped','pyramidal','half-hipped','half_hipped','mansard','gambrel',
    'onion','dome','round','skillion','saltbox'].includes(b.tvar);
  const stred = profil.region==='stred';
  const arch=architektura(b,profil,mistni,m2,v,rozpeti);
  const odhadSklonu = !clanek && !b.tvar && !spodek && v<27 && rozpeti<96 && m2<4700 &&
    nahoda() < sklonStrechy(arch,mistni,profil,v);
  const stit = !b.kamen && !b.greenhouse && v>=2.6 && rozpeti>=(sikma && b.vyskaStrechy>0 ? .23 : 1.8) &&
    pocetVrcholu(b)<=144 && (sikma || odhadSklonu);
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
    const zeZdi=zdroj==='ghsl' || zdroj==='patra' || zdroj==='okoli' || (zdroj==='odhad' && !spodek);
    const statek=arch===typ.statek;
    const odhad=Math.min(zeZdi ? v*(statek ? .99 : .61) : (v-spodek)*(statek ? .445 : .35),
      7.5,sirka*(statek ? .42 : stred ? .31 : .21));
    hreben=b.vyskaStrechy>0 ? Math.min(zeZdi ? Infinity : v-spodek,b.vyskaStrechy) : odhad;
    // Výška z mapy zahrnuje i střechu. Počet běžných podlaží naopak ne.
    if (zeZdi) v+=hreben;
  }
  const h = b.p.map(([x,z]) => teren(x,z));
  // Výška je vztažená k terénu po obvodu, nikoli k nejvyššímu svahu.
  // Ponecháme malou rezervu, aby střechu neprořízl jediný vysoký roh.
  const stredTerenu = stredni(h), nejvyssi = h[h.length-1];
  const zaklad = celek?.zaklad ?? stredTerenu;
  const y = Math.max(zaklad+v-hreben, nejvyssi+Math.min(1.4, v*.3));
  const d = { ...box, stit, hreben, vyska:v-spodek-hreben, zdroj, vyskaOSM:zdroj==='vyska' ? b.h : 0,
    p:b.p, sklenik:b.greenhouse, kamen:b.kamen, min:spodek ? zaklad+spodek : h[0]-1.5, y, styl:nahoda() };
  if (clanek) d.clanek=true;
  if (spodek) d.podchod = true;
  if (b.diry?.length) d.diry = b.diry;
  if (b.overture) d.overture = true;
  if (b.tvar==='flat') d.plocha = true;
  if (b.levels > 0 && !spodek && d.vyska/b.levels >= 2.2 && d.vyska/b.levels <= 5) d.patra = Math.round(b.levels);
  vlastnostiPruceli(d,b,arch,mistni);
  if (stit) {
    const jednoducha = !b.diry?.length && lzeZastresit(b.p,x,z);
    const mansarda = b.tvar==='mansard' || b.tvar==='gambrel';
    if (!jednoducha) d.modelStrechy=mansarda ? 'mansard' : 'sit';
    else if (b.tvar==='onion') d.modelStrechy='onion';
    else if (b.tvar==='dome' || b.tvar==='round') d.modelStrechy='dome';
    else if (mansarda) d.modelStrechy='mansarda';
    else if (v>=28 && hreben>7 && rozpeti<19 && (b.tvar==='pyramidal' || b.tvar==='hipped')) d.modelStrechy='jehlan';
    else if (b.p.length>4 && b.tvar!=='pyramidal') d.modelStrechy='sit';
  }
  if (!celek?.fialy && d.modelStrechy==='jehlan' && stred && hreben>12 && b.p.length===8) d.fialy=true;
  if (stit && (!d.modelStrechy || d.modelStrechy==='mansarda') && b.p.length===4 && b.tvar!=='pyramidal') {
    const [a,c,e]=b.p;
    const delka=Math.hypot(c[0]-a[0],c[1]-a[1]), sirka=Math.hypot(e[0]-c[0],e[1]-c[1]);
    // Při výrazném zkosení obrysu ponecháme společný vrchol.
    const pravy=b.p.every(([x,z],i)=>{
      const [u,v]=b.p[(i+1)%4], [a,c]=b.p[(i+3)%4];
      return Math.abs((x-u)*(x-a)+(z-v)*(z-c))<.32*Math.hypot(x-u,z-v)*Math.hypot(x-a,z-c);
    });
    if (pravy) {
      const osa=delka>=sirka ? 0 : 1;
      const sedlo=b.tvar==='gabled' || b.tvar==='saltbox' || (!b.tvar &&
        (arch===typ.statek || arch===typ.radovy || profil.valba>.5 && nahoda()<.72));
      if (sedlo) {
        d.sedlo=osa;
        if (stred && hreben>2.65 && d.vyska>5 && Math.max(delka,sirka)>=12 &&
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
  if (typeof b.materialStrechy==='string') d.materialStrechy=b.materialStrechy;
  if (Number.isInteger(b.omitka ?? b.barva)) d.omitka = b.omitka ?? b.barva;
  if (Number.isInteger(b.barvaStrechy ?? b.krytina)) d.barvaStrechy = b.barvaStrechy ?? b.krytina;
  return d;
}
