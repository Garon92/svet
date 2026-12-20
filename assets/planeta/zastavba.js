// Nezávislé na vykreslovači. Každý půdorys nese původ výšky až k průzkumu.
import { meze, omez, generator } from './prostor.js?v=439cb937';
import { lzeZastresit } from './domy.js?v=439cb937';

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

// V některých městech má většina půdorysů tutéž obecnou hodnotu 5 m.
// V takové oblasti ji pro větší domy bez přesnějších značek bereme jen jako
// vodítko. Neopíráme odhady o jiné odhady ani o výšku horních částí budov.
export function okoliDomu(buildings) {
  const bunky = new Map();
  for (const b of buildings) {
    const {x0,x1,z0,z1} = meze(b.p);
    const k = index(Math.floor((x0+x1)/256), Math.floor((z0+z1)/256));
    if (!bunky.has(k)) bunky.set(k, { pocet:0, pet:0, vysky:[] });
    const bunka = bunky.get(k);
    if (b.spodek || b.min_height || b.kamen || b.greenhouse) continue;
    bunka.pocet++;
    if (b.h===5 && !b.mereni && b.zdroj!=='vyska' && !b.levels) bunka.pet++;
    else if (b.h>=3 && b.h<90 && plocha(b.p)>=55) bunka.vysky.push(b.h);
  }
  const cache = new Map();
  return (x,z) => {
    const a = Math.floor(x/128), b = Math.floor(z/128), id = index(a,b);
    if (!cache.has(id)) {
      let n = 0, pet = 0;
      const vysky = [];
      for (let i=a-1; i<=a+1; i++) for (let j=b-1; j<=b+1; j++) {
        const c = bunky.get(index(i,j));
        if (!c) continue;
        n += c.pocet;
        pet += c.pet;
        for (const h of c.vysky) vysky.push(h);
      }
      cache.set(id, { vyska:vysky.length>=5 ? stredni(vysky) : 0, jednotne:n>=16 && pet/n>.38 });
    }
    return cache.get(id);
  };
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
  if (b.greenhouse) { v = 3; zdroj = 'odhad'; }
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
  const spodek = podlaha > 0 && podlaha < v-.1 ? podlaha : 0;
  const rozpeti = Math.min(box.x1-box.x0, box.z1-box.z0);
  const sikma = ['gabled','hipped','pyramidal','half-hipped','half_hipped','mansard','gambrel',
    'onion','dome','round','skillion','saltbox'].includes(b.tvar);
  const stred = profil.region==='stred';
  const hala = ['warehouse','hangar','manufacture','industrial','garage','garages','shed'].includes(b.typ);
  const odhadSklonu = !b.tvar && !spodek && v<27 && rozpeti<96 && m2<4700 && !hala &&
    nahoda() < (stred && v<22 ? .92 : profil.valba);
  const stit = !b.kamen && !b.greenhouse && v>=2.6 && rozpeti>=1.8 &&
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
    const odhad=Math.min(zeZdi ? v*.61 : (v-spodek)*.35,7.5,sirka*(stred ? .31 : .21));
    hreben=b.vyskaStrechy>0 ? Math.min(zeZdi ? Infinity : v-spodek,b.vyskaStrechy) : odhad;
    // Výška z mapy zahrnuje i střechu. Počet běžných podlaží naopak ne.
    if (zeZdi) v+=hreben;
  }
  const h = b.p.map(([x,z]) => teren(x,z));
  // Výška je vztažená k terénu po obvodu, nikoli k nejvyššímu svahu.
  // Ponecháme malou rezervu, aby střechu neprořízl jediný vysoký roh.
  const zaklad = stredni(h), nejvyssi = h[h.length-1];
  const y = Math.max(zaklad+v-hreben, nejvyssi+Math.min(1.4, v*.3));
  const d = { ...box, stit, hreben, vyska:v-spodek-hreben, zdroj, vyskaOSM:zdroj==='vyska' ? b.h : 0,
    p:b.p, sklenik:b.greenhouse, kamen:b.kamen, min:spodek ? zaklad+spodek : h[0]-1.5, y, styl:nahoda() };
  if (spodek) d.podchod = true;
  if (b.diry?.length) d.diry = b.diry;
  if (b.overture) d.overture = true;
  if (b.tvar==='flat') d.plocha = true;
  if (b.levels > 0 && !spodek && d.vyska/b.levels >= 2.2 && d.vyska/b.levels <= 5) d.patra = Math.round(b.levels);
  // Okna věže, průmyslové haly a kancelářského bloku mají různé proporce.
  // Bez informace o materiálu je to lokální výtvarný odhad.
  const vez = v > 32 && rozpeti < 13 && profil.region === 'stred';
  const chram = ['church','chapel','cathedral','temple','mosque','synagogue','religious','tower'].includes(b.typ);
  if (chram || vez) d.povrch = 5;
  else if (hala || b.material==='metal') d.povrch = 4;
  else if (b.material==='wood' || b.material==='timber') d.povrch = 3;
  else if (b.material==='brick' || b.material==='bricks') d.povrch = 2;
  else if (b.material==='glass' || (!b.material && (b.typ==='office' ||
    (v>32 && rozpeti>15 && d.styl < (profil.region==='stred' ? .36 : .82))))) d.povrch = 1;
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
  if (d.modelStrechy==='jehlan' && stred && hreben>12 && b.p.length===8) d.fialy=true;
  if (stit && !d.modelStrechy && b.p.length===4 && (b.tvar==='gabled' || (!b.tvar && profil.valba>.5 && nahoda()<.72))) {
    const [a,c,e] = b.p;
    const delka = Math.hypot(c[0]-a[0],c[1]-a[1]), sirka = Math.hypot(e[0]-c[0],e[1]-c[1]);
    // Jen přibližně pravoúhlý půdorys. U kosých staveb zůstane valba.
    if (Math.abs((c[0]-a[0])*(e[0]-c[0])+(c[1]-a[1])*(e[1]-c[1])) < .14*delka*sirka) {
      d.sedlo = delka>=sirka ? 0 : 1;
    }
  }
  if (Number.isInteger(b.omitka ?? b.barva)) d.omitka = b.omitka ?? b.barva;
  if (Number.isInteger(b.barvaStrechy ?? b.krytina)) d.barvaStrechy = b.barvaStrechy ?? b.krytina;
  return d;
}
