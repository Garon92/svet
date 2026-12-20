// Modulový worker. Základ se přenese jednou, podrobnosti až na vyžádání, po dlaždicích.
import { Color, BufferGeometry, BufferAttribute } from '../vendor/three-187/three.core.js';
import { DIL, klic, generator, meze, uvnitr, indexBudov, omez, povrch } from './prostor.js?v=dab74465';
import { atlas, oblast, upravEverest } from './oblasti.js?v=dab74465';
import { upravPodklad } from './pamatky.js?v=dab74465';
import { modelDomu, okoliDomu } from './zastavba.js?v=dab74465';
import { oddelZvonice } from './zvonice.js?v=dab74465';
import { sjednotRady } from './rady-domu.js?v=dab74465';
import { postavDomy, rozdelPruh, lucerna } from './domy.js?v=dab74465';
import { mobiliar, smerMobiliaru } from './mobiliar.js?v=dab74465';

import { prechod, obruba } from './krizovatka.js?v=dab74465';
import { zahon } from './osev.js?v=dab74465';
import { obrysOkoli } from './horizont.js?v=dab74465';
import { okoliTerenu } from './podlozi.js?v=dab74465';

import { vyskyDomu, obyvatelstvo } from './vysky-domu.js?v=dab74465';
import { pruzkum, pouzijFotky } from './fotopruskum.js?v=dab74465';
import { ramec, druzice, barvaPole, strechaZeSnimku } from './snimky.js?v=dab74465';
import { podrobneDomy, spojDomy } from './overture.js?v=dab74465';
import { dokonciPodrobnosti, podrobnosti, dokonciVypravu } from './podrobnosti.js?v=dab74465';
import { upravBreh, zdiNabrezi } from './brehy.js?v=dab74465';
import { terenMesta } from './podklad-mesta.js?v=dab74465';
import { priradProvoz } from './provoz.js?v=dab74465';
import { pruchody } from './pruchody.js?v=dab74465';
import { mostniPole, urciPrechody } from './mostni-pole.js?v=dab74465';
import { pripravSpad, hloubkaVody } from './spad.js?v=dab74465';
import { profily } from './profily.js?v=dab74465';
import { kolejiste } from './koleje.js?v=dab74465';
import { pripravMosty, konstrukce, stupne } from './mosty.js?v=dab74465';
import { cetnost, rozestupy, vyberKmen } from './koruny.js?v=dab74465';
import { maskaZahrad, upravPokryv, krytina, ortofoto, ZAHRADA, PARK, LOUKA, HRISTE } from './puda.js?v=dab74465';
import { porost } from './porost.js?v=dab74465';

import { podrobneArealy, pripojArealy } from './arealy-data.js?v=dab74465';
import { navrhStani } from './zivot-stani.js?v=dab74465';

import { pripravSport, srovnejHriste } from './sport.js?v=dab74465';
import { rozmisteni, vykresliArealy } from './arealy.js?v=dab74465';

import { rozlisChodniky } from './chodniky.js?v=dab74465';
let obsazeno;
let data, teren, strecha, typ, lokalita, profil, mrizka, puvod;
const ctverce = new Map();
const useky = new Map();
const barvy = new Map();
function barva(hex) {
  if (!barvy.has(hex)) barvy.set(hex, new Color(hex));
  return barvy.get(hex);
}
function dil(x, z) {
  const id = klic(Math.floor(x / DIL), Math.floor(z / DIL));
  if (!ctverce.has(id)) ctverce.set(id, { domy: [], cesty: [], vybaveni: [], brehy: [], arealy: [], oploceni: [], stani: [] });
  return ctverce.get(id);
}

// Jemný index pro přerušení chodníků na křižovatkách a vynechání stromů u cesty.
function uCesty(x, z, rezerva, vlastni) {
  const okoli = useky.get(klic(Math.floor(x / 16), Math.floor(z / 16)));
  if (!okoli) return false;
  for (const r of okoli) {
    if (vlastni && (r === vlastni || r.w < 3 || !!r.most !== !!vlastni.most)) continue;
    const f = omez(((x - r.x) * r.dx + (z - r.z) * r.dz) / r.len ** 2, 0, 1);
    if ((x - r.x - r.dx * f) ** 2 + (z - r.z - r.dz * f) ** 2 < (r.w / 2 + rezerva) ** 2) return true;
  }
  return false;
}

function ulozUsek(x, z, dx, dz, w, len, delka, cesta, i, posun) {
  const {trida,podtrida,most,povrch}=cesta;
  const s = { x, z, dx, dz, w, len, delka, trida, podtrida, most, povrch, trasa:cesta, i, posun };
  const r = w / 2 + 3;
  const x0 = Math.min(x, x + dx) - r, x1 = Math.max(x, x + dx) + r;
  const z0 = Math.min(z, z + dz) - r, z1 = Math.max(z, z + dz) + r;
  for (let a = Math.floor(x0 / 16); a <= Math.floor(x1 / 16); a++) {
    for (let b = Math.floor(z0 / 16); b <= Math.floor(z1 / 16); b++) {
      const id = klic(a, b);
      if (!useky.has(id)) useky.set(id, []);
      useky.get(id).push(s);
    }
  }
  dil(x + dx/2, z + dz/2).cesty.push(s);
}

// Přechody i lucerny patří celé ulici. Fyzika a noční osvětlení musí
// znát jejich polohu i po výměně sítě za méně podrobnou.
function pripravUlice(){
  const svetla=[];
  for(const {domy,cesty} of ctverce.values()){
    if(!domy.length) continue;
    let lampy=24;
    for(const cesta of cesty){
      const {x,z,dx,dz,w,len,trasa,i,posun}=cesta, r=w/2;
      if(cesta.most || w<5 || cesta.povrch==='unpaved' || cesta.trida==='track') continue;
      let zebra;
      if(domy.length>=4 && typ(x+dx*.5,z+dz*.5)!==102){
        for(const konec of [false,true]){
          const a=konec?x+dx:x,b=konec?z+dz:z;
          const sousedi=useky.get(klic(Math.floor(a/16),Math.floor(b/16)));
          const t=prechod(cesta,sousedi,konec);
          if(t!=null && !uCesty(x+dx*t/len,z+dz*t/len,.95,cesta)){zebra=t;break;}
        }
      }
      if(zebra!=null) {
        cesta.zebra=zebra;
        ((trasa.zebry ??= {})[i] ??= []).push(zebra+posun);
      }
      // Rozestup 36 m se přenáší i přes krátké úseky jedné ulice.
      for (let d = 18 - cesta.delka % 36; lampy && d < len; d += 36) {
        if (d < 0 || zebra!=null && Math.abs(zebra-d)<2.1) continue;
        const k = (r + .46) * (profil.vlevo ? -1 : 1);
        const kraje=trasa.kraje?.[i];
        if(kraje && !kraje[k>0?0:1])continue;
        const a = x + (dx*d + dz*k)/len, b = z + (dz*d - dx*k)/len, h = teren(a,b);
        if (h <= 0 || strecha(a,b) > h || uCesty(a,b,.38,cesta)) continue;
        if (data.bezStromu?.some(p => uvnitr(p, a, b))) continue;
        (cesta.osvetleni ??= []).push([a,b,h]);
        svetla.push([a,b]);
        lampy--;
      }
    }
  }
  return svetla;
}

function priprav() {
  const { size, step, buildings, roads, areas, heights } = data;
  if (data.meta?.spad) pripravSpad(data);
  else upravBreh(data,data.cover || []);
  if(data.hriste) { pripravSport(data); srovnejHriste(data); }
  profily(data);
  zdiNabrezi(data,(plocha,okraj)=>dil(okraj[0][0],okraj[0][2]).brehy.push({plocha,okraj}));
  teren = povrch(data);
  const voda = hloubkaVody(data);
  const mosty=pripravMosty(roads,teren,data.obrysyMostu,voda);
  mostniPole(roads,teren,buildings,voda);
  if(data.meta) {
    data.meta.mosty=mosty;
    data.meta.koleje=roads.filter(t=>t.koleje && t.most).length;
    data.meta.zavesy=roads.filter(t=>t.zavesy).length;
  }
  const stred = (size - 1) / 2;
  const kod = new Uint8Array(data.cover || heights.length);
  const index = (x, z) => (Math.round(z / step) + stred) * size + Math.round(x / step) + stred;
  typ = (x, z) => kod[index(x, z)];
  // Doplnění pokryvu z přesnějších polygonů mapy, pláž má přednost.
  for (const { p, kind } of areas) {
    const t = { wood: 10, grass: 30, rock: 60, beach: 101 }[kind];
    if (!t) continue;
    const { x0, x1, z0, z1 } = meze(p);
    for (let z = Math.max(-1280, Math.ceil(z0 / step) * step); z <= Math.min(z1, 1280); z += step) {
      for (let x = Math.max(-1280, Math.ceil(x0 / step) * step); x <= Math.min(x1, 1280); x += step) {
        const i = index(x, z);
        if (kod[i] !== 80 && kod[i] !== 101 && uvnitr(p, x, z)) kod[i] = t;
      }
    }
  }
  if(data.meta) priradProvoz(data);
  oddelZvonice(buildings,profil,data.meta);
  const domy = [], okoli = okoliDomu(buildings);
  for (const b of buildings) {
    if (b.p.length < 3) continue;
    const d = modelDomu(b, data, profil, teren, okoli);
    if(b.prstenec && d.vyska>8) {
      d.min=d.y-omez(d.vyska*.078,1,4.1);
      d.podchod=true;
      d.stadion=true;
      for(const t of data.tribuny) if(t.obvod===b.p)t.strecha=d.min;
    }
    if (b.zvoniceLod || b.zvoniceVez) d.odvozenyTvar = true;
    const x = (d.x0+d.x1)/2, z = (d.z0+d.z1)/2;
    if (d.zdroj==='ghsl') profil.snimky.odhady++;
    if (b.dmp) d.zdroj = 'dmp';
    if (b.openBuildings) d.zdroj = 'openBuildings';
    if (b.zFotky) d.zFotky = true;
    if (b.fotoVyska) d.zdroj = 'snimky';
    if (b.kamen) { d.zdroj = 'odhad'; d.vyskaOSM = 0; }
    const zeVzduchu = krytina(data.orto, d);
    if (zeVzduchu != null) d.letecky = true;
    const odstin = zeVzduchu ?? strechaZeSnimku(data.rgb, d);
    if (odstin != null) { d.krytina = odstin; profil.snimky.strechy++; }
    domy.push(d);
    dil(x, z).domy.push(d);
  }
  if(data.tunely && data.meta) data.meta.pruchody=pruchody(domy,roads,data.tunely,teren);
  if(data.meta){
    sjednotRady(domy,buildings,data.meta);
    data.meta.halyBudov=domy.filter(d=>d.sportovniHala).length;
  }
  strecha = indexBudov(domy);
  upravPokryv(data, kod, strecha, profil);
  const zahrady=maskaZahrad(data,kod);
  data.orto = null;
  const osazeno = new Map();
  for (const p of data.vybaveni || []) {
    const { x, z } = p, h = teren(x,z);
    if (h <= 0 || strecha(x,z) > h || data.bezStromu?.some(poly => uvnitr(poly,x,z))) continue;
    const { vybaveni } = dil(x,z);
    if (vybaveni.length >= 96) continue;
    // Stejný prvek může být i za hranicí sousedního dílu.
    const a = Math.floor(x), b = Math.floor(z);
    let duplicitni = false;
    for (let i=a-1; i<=a+1; i++) for (let j=b-1; j<=b+1; j++) {
      const prvky = osazeno.get(klic(i,j));
      if (prvky?.some(q => q.druh === p.druh && (q.x-x)**2 + (q.z-z)**2 < 1)) duplicitni = true;
    }
    if (duplicitni) continue;
    const id = klic(a,b);
    if (!osazeno.has(id)) osazeno.set(id, []);
    osazeno.get(id).push(p);
    vybaveni.push(p);
  }
  for (const cesta of roads) {
    const {w,p}=cesta;
    let delka = 0;
    for (let i = 1; i < p.length; i++) {
      const [x, z] = p[i - 1], [xx, zz] = p[i];
      const dx = xx - x, dz = zz - z, len = Math.hypot(dx, dz);
      if (len < .05) continue;
      const n = Math.ceil(len / 96);
      for (let j = 0; j < n; j++) {
        ulozUsek(x + dx*j/n, z + dz*j/n, dx/n, dz/n, w, len/n, delka + j * len / n, cesta, i, j * len / n);
      }
      delka += len;
    }
  }

  obsazeno=null;
  if (data.parkoviste) {
    function okoli(x,z) {
      const seznam=new Set();
      for(let i=Math.floor((x-24)/16);i<=Math.floor((x+24)/16);i++)
        for(let j=Math.floor((z-24)/16);j<=Math.floor((z+24)/16);j++)
          for(const s of useky.get(klic(i,j))||[]) seznam.add(s);
      return seznam;
    }
    obsazeno=rozmisteni(data,domy,{teren,voda,strecha,uCesty,typ,okoli},dil);
    data.stani=navrhStani(data.parkoviste,roads).filter(({x,z})=>teren(x,z)>0 && !(voda?.(x,z)>0) && strecha(x,z)<=teren(x,z));
    for(const s of data.stani) dil(s.x,s.z).stani.push(s);
    Object.assign(data.meta,{stani:data.stani.length,parkoviste:data.parkoviste.length,pristavy:data.pristavy.length});
  }
  const geo = new BufferGeometry(), body = new Float32Array(size * size * 3);
  const barvyZeme = new Float32Array(body.length), hloubka = new Uint8Array(heights.length);
  const pole = new Uint32Array(6 * (size - 1) ** 2);
  const rng = generator(data.origin);
  let t = 0;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const k = i + j * size, h = heights[k];
    body.set([(i - stred) * step, h, (j - stred) * step], k * 3);
    hloubka[k] = omez(128 + (data.hloubky?.[k] ?? -h) * 8, 0, 255);
    if (i < size - 1 && j < size - 1) {
      pole[t++] = k; pole[t++] = k + size; pole[t++] = k + 1;
      pole[t++] = k + 1; pole[t++] = k + size; pole[t++] = k + size + 1;
    }
  }
  geo.setAttribute('position', new BufferAttribute(body, 3));
  geo.setIndex(new BufferAttribute(pole, 1));
  geo.computeVertexNormals();
  const normaly = geo.attributes.normal.array;
  const { stiny, povrchy } = okoliTerenu(data, strecha, kod);
  const plaz = data.waterLevel < 5;
  const mapa = new Uint8ClampedArray(heights.length * 4);
  // U snímku je každý odstín jiný. Neukládat desetitisíce barev do sdílené mapy.
  const vzorek = new Color();
  for (let k = 0; k < heights.length; k++) {
    const h = heights[k], t = kod[k], sklon = normaly[k * 3 + 1];
    const les = t === 10 || t === 95, pisek = t === 101 || (plaz && h <= 1.8 && sklon > .91 && (t === 80 || t === 60));
    if (t===40) povrchy[k*2+1] = -1;
    if (les) povrchy[k*2] = -1;
    const nadMorem = h + data.waterLevel;
    const snih = t === 70 || nadMorem > profil.snih || (profil.pas === 'led' && !profil.vyskovyPas && !t);
    const skala = sklon < .71 || (t === 60 && h > 28 && profil.region === 'atlantik');
    const odstin = snih ? (sklon < .76 ? 0x677381 : 0xe9f3ff) : pisek ? 0xf3ce91 : skala ? profil.skala :
      t === 102 ? 0xa39e92 : t === 50 || (!t && povrchy[k * 2] > .36) ? 0xb5ab9a : t === 60 ? profil.hlina : les ? (profil.prales ? 0x645531 : profil.les) :
      (t === 41 || (t===30 && data.uziti?.[k]===ZAHRADA)) ? (profil.pas === 'sucho' ? 0x8c994e : 0x7d994d) :
      t === 90 ? 0x71a36a : t === 40 ? 0xb2b764 : profil.louka;
    const mistni = data.rgb && h > 0 && !snih && !skala ? barvaPole(odstin, data.rgb[k], t) : odstin;
    const c = vzorek.setHex(mistni);
    const jas = stiny[k] * (.87 + rng() * .21) * (skala ? .88 : les && profil.prales ? .79 : 1);
    barvyZeme.set([c.r * jas, c.g * jas, c.b * jas], k * 3);
    const m = h <= 0 || data.hloubky?.[k]>0 ? 0x218fa6 : mistni;
    const f = .82 + normaly[k * 3 + 1] * .18 - normaly[k * 3] * .25;
    mapa.set([(m >> 16) * f, (m >> 8 & 255) * f, (m & 255) * f, 255], k * 4);
  }
  for (const seznam of osazeno.values()) for (const p of seznam) {
    smerMobiliaru(p, useky.get(klic(Math.floor(p.x / 16), Math.floor(p.z / 16))), strecha, teren);
  }
  const horizont=obrysOkoli(teren,strecha,pripravUlice());
  postMessage({ druh: 'zaklad', horizont, zahrady, teren: { body, barvy: barvyZeme, normaly, pole, uv: povrchy }, hloubka, mapa,
    data: { size, step, heights, hloubky:data.hloubky, nabrezi:data.nabrezi, kod, domy, dalka: data.dalka, predhuri:data.predhuri, pohori:data.pohori, trasy: roads, oblast: profil, pamatky: data.pamatky, spawn: data.spawn, origin: data.origin, waterLevel: data.waterLevel,
      pristavy:data.pristavy, mola:data.mola, plotoveUseky:data.plotoveUseky, tribuny:data.tribuny, stani:data.stani, parkoviste:data.parkoviste,
      budovy: buildings.length, cesty: roads.length, vybaveni: data.vybaveni, populace: data.populace, lanovky: data.lanovky, pokryv: !!data.cover, meta: data.meta } },
  [horizont.body.buffer, body.buffer, barvyZeme.buffer, normaly.buffer, pole.buffer, povrchy.buffer, hloubka.buffer, mapa.buffer]);
}

function vytvorDil(a, b, detail) {
  const x0 = a * DIL, z0 = b * DIL;
  const { domy, cesty, vybaveni, brehy } = dil(x0, z0);
  const body = [], odstiny = [], uv = [], stromy = [], mladiny = [], byliny = [];
  function bod(x, y, z, c, u = -1, v = -1, jas = 1) {
    body.push(x, y, z);
    odstiny.push(c.r * jas, c.g * jas, c.b * jas);
    uv.push(u, v);
  }
  for(const {plocha,okraj:[a,b]} of brehy){
    for(let i=2;i<plocha.length;i++) for(const p of [plocha[0],plocha[i-1],plocha[i]])
      bod(p[0],p[1]+.014,p[2],barva(0xadaba3),-4,.37*p[0]+p[2]);
    // Světlá krycí hrana nábřeží, která sleduje skutečný průsečík
    // terénu a hladiny. Nezvedáme ji nad navazující pěší trasu.
    if(detail && Math.min(a[1],b[1])>.3){
      const dx=b[0]-a[0],dz=b[2]-a[2],d=Math.hypot(dx,dz);
      if(d>.08)for(const [p,u] of [[a,-1],[a,1],[b,1],[a,-1],[b,1],[b,-1]])
        bod(p[0]+u*dz*.15/d,p[1]+.045,p[2]-u*dx*.15/d,barva(0xd0c7ae),-6,dx*p[0]/d+dz*p[2]/d);
    }
    for(const [p,vrch] of [[a,0],[b,0],[a,1],[a,1],[b,0],[b,1]])
      bod(p[0],vrch?p[1]+.014:-.48,p[2],barva(0x958877),-6,0,vrch?.96:.44);
  }
  postavDomy(domy, cesty, profil, detail, bod, barva, teren, { strecha, uCesty, typ });
  // Sloučená geometrie zůstane jedinou sítí. Karta předmětu se váže
  // jen na jeho trojúhelníky, aby se pod ním dalo také kliknout na zem.
  const predmety = [], voda = hloubkaVody(data);
  if (data.parkoviste) vykresliArealy(dil(x0,z0),detail,bod,barva,teren,predmety,()=>body.length/9);
  if (detail) for (const p of vybaveni) {
    const od = body.length / 9;
    const okoli = useky.get(klic(Math.floor(p.x / 16), Math.floor(p.z / 16)));
    mobiliar(p, teren(p.x, p.z), okoli, bod, barva, profil);
    predmety.push({ druh: p.druh, od, do: body.length / 9 });
  }
  let lampy = detail && domy.length ? 24 : 0;
  for (const cesta of cesty) {
    const { x, z, w, dx, dz, len } = cesta;
    // Horolezecká trasa a průchod dlážděným náměstím nepotřebují vlastní dlažbu.
    const most=cesta.trasa.niveleta;
    const schody=!most && cesta.podtrida==='steps' && stupne(teren(x,z),teren(x+dx,z+dz),len);
    if (!most && !schody && !cesta.trasa.chodnik && w < 3 && (typ(x + dx/2, z + dz/2) === 102 || teren(x, z) + data.waterLevel > profil.snih)) continue;
    const sypka=cesta.povrch==='unpaved' || cesta.trida==='track';
    const chodnik = !cesta.trasa.koleje && w >= 5 && cesta.trida!=='path' && (detail || most) && !sypka;
    // Do průzkumu přeneseme jen původ mostu a rozsah trojúhelníků,
    // bez kopírování celé trasy pro každý úsek.
    const odMostu = body.length / 9;
    function oznacMost() {
      const { koleje, zObrysu, zakaz, trida, sirkaZMapy, zavesy, klenba, prihrada } = cesta.trasa;
      predmety.push({ druh: 'most', od: odMostu, do: body.length / 9, koleje, zObrysu, zakaz,
        lavka: trida === 'path', sirkaZMapy, zavesy: !!zavesy, klenba, prihrada });
    }
    if(most) konstrukce(cesta,teren,detail,bod,barva,voda);
    const zebra=chodnik ? cesta.zebra : undefined;
    function pruh(od, do_, c, h, povrch, kraj = h) {
      const odstin = barva(c);
      function vrchol(t, odsazeni, u, v) {
        return [x + (dx*t + dz*odsazeni)/len, z + (dz*t - dx*odsazeni)/len, u, t + cesta.delka, v];
      }
      function kus(a,b) {
        if(zebra!=null && povrch!==-3) {
          const body=[a,zebra-2.8,zebra-1.42,zebra+1.42,zebra+2.8,b].filter(v=>v>=a && v<=b);
          for(let i=1;i<body.length;i++) if(body[i]-body[i-1]>.005 &&
            !(povrch===-5 && body[i-1]>=zebra-2.8 && body[i]<=zebra+2.8)) castPruhu(body[i-1],body[i]);
        } else castPruhu(a,b);
      }
      function castPruhu(a,b){
        const vyska=(t,y)=>zebra==null || povrch===-3 ? y : obruba(t,zebra,y);
        const sirka = povrch === -3 || povrch === -4 ? .25 : 0;
        const p = [vrchol(a, od, povrch - sirka, vyska(a,h)), vrchol(b, od, povrch - sirka, vyska(b,h)),
          vrchol(b, do_, povrch + sirka, vyska(b,kraj)), vrchol(a, do_, povrch + sirka, vyska(a,kraj))];
        rozdelPruh(p, data.step, cast => {
          function pridej([x, z, u, v, y]) {
            const h=most ? most[cesta.i-1]+(most[cesta.i]-most[cesta.i-1])*(v-cesta.delka)/len : teren(x,z);
            bod(x,h+y,z,odstin,u,v);
          }
          for (let i = 2; i < cast.length; i++) { pridej(cast[0]); pridej(cast[i - 1]); pridej(cast[i]); }
        });
      }
      if(most) return kus(-.09,len+.09);
      if (!chodnik || povrch === -3) return kus(-.14, len + .14);
      // Na křižovatkách přerušíme obrubník, dlažbu i podélnou čáru.
      const n = Math.ceil(len / 1.8);
      const k = povrch === -5 ? 0 : Math.sign(od) * (w / 2 + .55) / len;
      let zacatek = 0;
      for (let i = 0; i < n; i++) {
        const t = (i + .5) / n;
        if (!uCesty(x + dx*t + dz*k, z + dz*t - dx*k, 0, cesta)) continue;
        if (i > zacatek) kus(zacatek * len / n, i * len / n);
        zacatek = i + 1;
      }
      if (zacatek < n) kus(zacatek * len / n, len);
    }
    if(cesta.trasa.koleje){
      // Na předmostí se obě kolejnice plynule vracejí k výškopisu.
      if (most) oznacMost();
      else if(!kolejiste(cesta,teren,bod,barva,detail)) {
        pruh(-w/2,w/2,0x645f56,.044,-3);
        for(const k of [-.75,.75]) pruh(k-.059,k+.059,0xbbbbb9,.104,-1);
      }
      continue;
    }
    const r = w / 2, dlazba = profil.region === 'monzun' ? 0xbf9a84 : 0xc3bdb0;
    const barvaCesty=cesta.trasa.dlazdeni==='asphalt'?0x777777:cesta.trasa.chodnik?dlazba:cesta.trasa.zavesy ? 0xaaa79c : sypka ? profil.hlina : cesta.trida==='path' && w>=3 ? 0xb7a78e : cesta.podtrida==='cycleway' ? 0x995344 : w<3 ? 0xc9baa4 : 0x686a6b;
    if(schody){
      const roh=(i,s,v,c)=>{
        const a=x+dx*i/schody.n+dz*r*s/len,b=z+dz*i/schody.n-dx*r*s/len;
        bod(a,teren(a,b)+.048+v,b,barva(c),-1,0);
      };
      for(let j=0;j<schody.n;j++){
        const a=schody.smer>0?j:j+1,b=schody.smer>0?j+1:j;
        for(const [k,s] of [[a,1],[a,-1],[b,-1],[a,1],[b,-1],[b,1]])
          roh(k,s,k===a?schody.v:0,0xbfb5a6);
        for(const [v,s] of [[0,1],[0,-1],[1,-1],[0,1],[1,-1],[1,1]])
          roh(a,s,v*schody.v,0x897e70);
      }
    }else if(cesta.trasa.chodnik && !most && !sypka) {
      // Chodník s vlastní osou. Úzká obruba sleduje skutečnou šířku.
      pruh(-r+.095,r-.095,barvaCesty,.115,cesta.trasa.dlazdeni==='asphalt'?-3:-4);
      for(const s of [-1,1]) pruh((r-.095)*s,r*s,0xaaa79c,.115,-1,.026);
    }else pruh(-r,r,barvaCesty,.048,(w<3 || cesta.trida==='path') && !sypka ? -4 : -3);
    if(zebra!=null){
      const pocet=Math.floor((w-.5)/.83);
      const vrchol=(t,k)=>[x+(dx*t+dz*k)/len,z+(dz*t-dx*k)/len];
      for(let j=0;j<pocet;j++){
        const s=(j-(pocet-1)*.5)*.83;
        const roh=[vrchol(zebra-1.37,s-.205),vrchol(zebra+1.37,s-.205),
          vrchol(zebra+1.37,s+.205),vrchol(zebra-1.37,s+.205)];
        rozdelPruh(roh,data.step,cast=>{
          const pridej=([a,b])=>bod(a,teren(a,b)+.064,b,barva(0xe4dfd1),-1,0);
          for(let i=2;i<cast.length;i++){pridej(cast[0]);pridej(cast[i-1]);pridej(cast[i]);}
        });
      }
    }
    if (chodnik) {
      const [vlevo,vpravo]=cesta.trasa.kraje?.[cesta.i]||[1.53,1.53];
      if(vpravo) {
        pruh(-r-vpravo,-r-.16,dlazba,.145,-4,.17);
        pruh(-r-.16,-r,0xb5b0a7,.18,-1,.05);
        pruh(-r-vpravo-.09,-r-vpravo,0x928d82,.015,-1,.145);
      }
      if(vlevo) {
        pruh(r+.16,r+vlevo,dlazba,.17,-4,.145);
        pruh(r,r+.16,0xb5b0a7,.05,-1,.18);
        pruh(r+vlevo,r+vlevo+.09,0x928d82,.145,-1,.015);
      }
      if (w >= 6 && cesta.podtrida!=='parking_aisle') pruh(-.065, .065, 0xe9e5d7, .061, -5);
      for(const [a,b,h] of cesta.osvetleni || []) lucerna(a,h,b,bod,barva);
    }
    if (most) oznacMost();
  }
  // Stabilní pořadí kandidátů drží stejné stromy při přepnutí detailu.
  const rng = generator([puvod, a + 4 * mrizka[0], b + 4 * mrizka[1]]);
  const sucho = profil.pas === 'sucho', zima = profil.pas === 'tundra';
  const park = data.meta?.vectorLoaded && profil.pas === 'mirne';
  const mez = (profil.pas === 'savana' ? .06 : profil.pas === 'tropy' ? .19 : .024);
  // Výška běžného modelu nad zemí po zapuštění paty kmene.
  const vysky = {prales:16.5,listnac:11.9,briza:13.6,akacie:7.1,oliva:5.6,ker:1.9,
    borovice:10.4,smrk:12.1,cypris:9.5,palma:12.5};
  const misto = rozestupy();
  const modely = profil.stromy.map(druh => vysky[druh]);
  for (let i = 0; i < (detail ? 900 : 486); i++) {
    const rx = rng(), rz = rng();
    // Řádky sadů drží rozestup přes hranice dílů. Prvních 486 bodů
    // z této permutace rovnoměrně pokryje i vzdálenou dlaždici.
    const j = (i * 337) % 900;
    const xs = x0 + (j % 30 + .35 + .3 * rx) * DIL / 30;
    const zs = z0 + (Math.floor(j / 30) + .35 + .3 * rz) * DIL / 30;
    const sad = profil.sady && typ(xs, zs) === 41;
    const lesni = typ(xs, zs) === 10;
    // Mřížka hlídá mezery mezi kmeny. Při větší hustotě se řady
    // lokálně ohýbají, sad drží rozestup pěstitelů.
    let x = sad ? xs : xs + (rx-.5)*3.1 + 1.35*Math.sin(.124*zs);
    let z = sad ? zs : zs + (rz-.5)*3.1 + 1.35*Math.sin(.22*xs);
    if(!sad && !lesni && data.koruna) [x,z]=vyberKmen(x,z,x0,z0,data.koruna,typ,teren,strecha,uCesty);
    const h = teren(x, z), t = typ(x, z);
    // Stejný počet odběrů náhody i při oříznutí cesty nebo lokálním zákazu stromů.
    const vyber = rng(), velikost = .56 + rng() * .78, otoceni = rng() * 6.28, druh = rng(), barva = rng();
    const nadMorem = h + data.waterLevel;
    const bunka = (data.size ** 2 - 1) / 2 + Math.round(z/data.step)*data.size + Math.round(x/data.step);
    const u = data.uziti?.[bunka];
    const prales = profil.prales && (t===10 || t===95);
    const presna = data.koruna?.(x,z);
    if (presna === 0 || t===80 || obsazeno?.(x,z)) continue;
    const koruna = presna ?? (data.koruny?.[bunka] || 0);
    let hustota = sad ? .82 : t === 10 || t === 95 ? .92 - .023*Math.max(0,koruna-14) :
      t === 20 || t === 90 ? .21 : t === 40 && data.meta?.worldcover ? .0014 :
      t === 30 ? (data.meta?.worldcover && !park ? .025 : .063) :
      t === 50 || t === 40 ? .026 : t ? 0 : sucho || zima ? .007 : mez;
    hustota=cetnost(t,u,presna,sad,hustota,data.koruna,x,z);
    if (presna == null && (t===30 || t===50) && profil.ulicniZelen) {
      let vaha=0, listy=0;
      for(const bod of profil.ulicniZelen){
        const sila = Math.max(0,1-Math.hypot(x-bod.x,z-bod.z)/100);
        vaha+=sila;
        listy+=sila*bod.podil;
      }
      if(vaha>.1) hustota*=1+Math.min(1,vaha)*omez((listy/vaha-.14)*1.8,-.25,.48);
    }
    if (vyber >= hustota || h < (sad || lesni || t===95 || presna>=3 ? .18 : .61) || nadMorem >= profil.hranice || profil.pas === 'led') continue;
    if (Math.hypot(teren(x + 2, z) - h, teren(x, z + 2) - h) > 2.35 || strecha(x, z) > h) continue;
    if (data.bezStromu?.some(p => uvnitr(p, x, z))) continue;
    // Okolo místa přistání necháme průchod i průhled k jezeru.
    const sx = x - data.spawn[0], sz = z - data.spawn[1];
    if (sx * sx + sz * sz < Math.max(sad ? 6 : profil.pas==='tropy' ? 23 : 12,koruna*koruna*(profil.pas==='tropy' ? .114 : .066)) || (lokalita === 'naivasha' && sx < 0 && sx > -48 && Math.abs(sz + sx * .7) < 14)) continue;
    if (profil.pas==='tropy' && koruna>4 && sx*sx+sz*sz<260) {
      // Na prudkém svahu může i vysoká koruna začínat u očí příchozího.
      const spad=teren(...data.spawn)-h;
      if(spad>koruna*.12 && spad<koruna && Math.hypot(sx,sz)<2.9+koruna*.51) continue;
    }
    if (uCesty(x, z, sad ? .91 : 1.63)) continue;
    if(!lesni && [-1.4,1.4].some(d=>strecha(x+d,z)>h+1 || strecha(x,z+d)>h+1)) continue;
    const polomer = sad ? 2.45 : omez((koruna || 12)*(lesni?.126:.20), 1.83, 4.12);
    if(!misto(x,z,polomer)) continue;
    const vlhko = t === 90 || t === 95 || h < 8;
    const podil = sad ? (sucho && Math.abs(data.origin[1]) < 36 && nadMorem < 900 ? .91 : 0) :
      sucho ? (vlhko && t ? .53 : .01) : zima ? .04 :
      prales ? (nadMorem>1150?.017:t===95?.34:.125) :
      profil.pas === 'tropy' ? (nadMorem > 300 ? 0 : profil.region === 'monzun' ? .66 : vlhko ? .55 : .13) :
      park && (t === 30 || u===PARK || u===LOUKA) ? .02 : profil.pas === 'mirne' ? omez(.14 + nadMorem / 1650, .14, .88) : .24;
    let varianta = druh < podil ? 1 : 0;
    // Keř nemůže nahradit vzrostlý strom. Horní třída GLAD pokrývá všechny koruny nad 25 m.
    if (koruna > 1.94*modely[varianta] && modely[1-varianta] > modely[varianta]) varianta = 1-varianta;
    let meritko = koruna ? omez(koruna*(presna ? .98+.022*velikost : .82+.18*velikost)/modely[varianta], .23, 2.25) :
      sad ? (sucho && druh < podil ? .58 + velikost * .78 : .4 + velikost * .29) :
      velikost * (t === 20 || zima ? .48 : t === 50 ? .81 : t === 10 ? 1.095 : 1);
    if(sad && profil.pas==='mirne'){
      varianta=3;
      meritko=koruna ? omez(koruna/4.85,.56,1.56) : .59+velikost*.37;
    }
    if(prales){
      if(varianta===1) meritko=omez(.45+.57*velikost,.58,meritko);
      else if(!koruna) meritko=.62+velikost*.95;
      // K hornímu patru přidáváme menší stromy ve stínu koruny.
      if(varianta===0 && meritko>.86){
        const px=x+Math.sin(otoceni)*3.3,pz=z+Math.cos(otoceni)*3.3;
        const ph=teren(px,pz),vel=.27+barva*.29;
        if(ph>0 && typ(px,pz)===10 && !uCesty(px,pz,2.2) && strecha(px,pz)<=ph &&
          Math.hypot(px-data.spawn[0],pz-data.spawn[1])>4.6 && misto(px,pz,1.05) && detail){
          mladiny.push(px,ph-.27*vel,pz,vel,otoceni+1.6,druh<.52?1:0,1-barva);
        }
        // Doplňky jsou žádané jen u nejbližších kmenů.
        if(detail) byliny.push(x,h,z,meritko,otoceni,barva<.43?10:11,druh);
      }
    }
    stromy.push(x, h - .27 * meritko, z, meritko, otoceni, varianta, barva);
    if(detail && !sucho && (lesni || t===95)) {
      const px=x+Math.sin(otoceni)*1.5,pz=z+Math.cos(otoceni)*1.5;
      if(!uCesty(px,pz,1.55) && strecha(px,pz)<=teren(px,pz))
        byliny.push(px,teren(px,pz),pz,.56+velikost*.55,otoceni,druh<.055 ? 6 : druh<.44 ? 7 : 4,barva);
    }
  }
  stromy.push(...mladiny);
  // Svazky trav jen na blízkém povrchu. Střídání holých a zarostlých míst
  // sleduje pokryv, trs nevyrůstá ze silnice, sněhu ani z budovy.
  if (detail && profil.pas !== 'led') {
    for (let i=0; i<88*88; i++) {
      const rx=rng(), rz=rng();
      const x = x0 + (i%88 + rx)*DIL/88, z = z0 + (Math.floor(i/88) + rz)*DIL/88;
      const t = typ(x,z), h = teren(x,z);
      const velikost = .64 + rng()*.82, otoceni = rng()*6.28, barva = rng();
      if ((t===60 || t===101 || t===20) && barva<.13 && h>.14 && !uCesty(x,z,.3) && strecha(x,z)<=h)
        byliny.push(x,h,z,t===101?.41:.52+velikost,otoceni,5,velikost*.69);
      if (![10,20,30,40,90,95,41].includes(t) || h < .24 || h > profil.snihNadHladinou) continue;
      if (sucho && t !== 40 && t !== 90) continue;
      if(data.uziti?.[Math.round(x/data.step)+Math.round(z/data.step)*data.size+(data.size**2-1)/2]===HRISTE) continue;
      if (obsazeno?.(x,z) || uCesty(x,z,1.9) || strecha(x,z)>h || data.bezStromu?.some(p=>uvnitr(p,x,z))) continue;
      if (Math.abs(teren(x+1,z)-h)>.51 || Math.abs(teren(x,z+1)-h)>.51) continue;
      const pole = t===40, les=t===10 || t===95;
      let mira=park && t===30 ? .31 : les ? .59 : .84;
      if(profil.prales && les){
        const shluk=.5+.24*Math.cos(x*.59+z*.18)+.26*Math.sin(z*.82-x*.32);
        const druh=barva<.15 ? 12 : barva<.34 ? 9 : barva<.62 ? 8 : 4;
        const mirka=(.62+.81*shluk)*velikost;
        byliny.push(x,h,z,mirka,otoceni,druh,barva);
        if(druh!==12 && shluk>.29) byliny.push(x+.6,teren(x+.6,z+.53),z+.53,.82*mirka,otoceni+1.1,12,1-barva);
        if(barva<.62) continue;
        mira=.36;
      }else if(t===30 || t===41){
        // Krátká stébla kolem nohou. Na trávníku nebudou vysoké řady obilí.
        const louka=t===30 && !park && profil.pas!=='tropy';
        mira=louka?.58:.31;
        byliny.push(x,h,z,velikost*(louka?1.18:.81),otoceni,13,barva);
        if(barva<.22) byliny.push(x,h,z,velikost*(louka?.83:.44),otoceni,3,barva);
        if(!louka || barva<.53) continue;
      }else if(pole){
        const [u,v]=profil.posun;
        const radek=zahon(x+u,z+v,profil.pas==='tropy');
        if(radek.kolej) continue;
        const xx=radek.x-u,zz=radek.z-v;
        byliny.push(xx,teren(xx,zz),zz,.86+barva*.22,radek.uhel,radek.druh,barva);
        for(let l=0;l<6;l++){
          const dx=((l%3)-1)*1.02, dz=(l<3 ? -.84 : .84);
          const m=zahon(xx+u+dx,zz+v+dz,profil.pas==='tropy');
          const a=m.x-u,b=m.z-v;
          if(m.kolej || typ(a,b)!==40 || uCesty(a,b,1.3) || strecha(a,b)>teren(a,b)) continue;
          byliny.push(a,teren(a,b),b,.71+.35*((barva+l*.43)%1),m.uhel,m.druh,(barva+l*.39)%1);
        }
        mira=radek.druh===1?1.73:1.04;
      } else if(les || barva<.65){
        const druh=les ? barva<.037 ? 6 : barva<.13 ? 5 : barva<.31 ? 7 : 4 : barva<.032 ? 5 : 3;
        byliny.push(x,h,z,velikost*(park && t===30?.37:les && druh===4 ? 1.53 : 1),otoceni,druh,barva);
      }
      stromy.push(x,h-.035,z,velikost*mira,otoceni,2,pole ? .48+barva*.52 : barva);
    }
  }
  const geo = new BufferGeometry();
  const pozice = new Float32Array(body), barvy = new Float32Array(odstiny), souradnice = new Float32Array(uv);
  geo.setAttribute('position', new BufferAttribute(pozice, 3));
  geo.computeVertexNormals();
  const normaly = geo.attributes.normal.array;
  const les = new Float32Array(stromy), detailZeme=new Float32Array(byliny);
  postMessage({ druh: 'dil', id: klic(a, b), detail, body: pozice, barvy, normaly, uv: souradnice, les, detailZeme, predmety },
    [pozice.buffer, barvy.buffer, normaly.buffer, souradnice.buffer, les.buffer, detailZeme.buffer]);
}

self.onmessage = async ({ data: zprava }) => {
  try {
    if (zprava.druh === 'dil') return vytvorDil(zprava.x, zprava.z, zprava.detail);
    lokalita = zprava.id;
    let vrstvy;
    const web = zprava.internet && globalThis.navigator?.onLine !== false;
    const onlineRezim = lokalita === 'online';
    let zaklad;
    if (onlineRezim) {
      const { online } = await import('./online.js?v=dab74465');
      vrstvy = atlas();
      zaklad = online(zprava.bod, zprava.internet);
    } else {
      const url = new URL('../../data/planeta/' + lokalita + '.json', import.meta.url);
      url.search = new URL(import.meta.url).search;
      const r = await fetch(url);
      if (!r.ok) throw new Error('Balíček není dostupný');
      data = await r.json();
    }
    const bod = onlineRezim ? zprava.bod : data.origin;
    const pripojeno = web && Math.abs(bod[1]) < 85;
    const r = pripojeno ? ramec(bod) : null;
    // Různé servery pracují současně. Čtení výřezu nemá čekat na součet lhůt.
    const domy = pripojeno && onlineRezim ? podrobneDomy(bod,zprava.pruzkumPMTiles===true,vrstvy) : null;
    const rgb = druzice(r);
    const pomalu = globalThis.navigator?.connection?.saveData;
    const arealy = onlineRezim && pripojeno && !pomalu ? podrobneArealy(bod,vrstvy,zprava.okraje!==false) : null;
    const letecky = pripojeno && onlineRezim && !pomalu ? ortofoto(bod) : null;
    const ulice = pomalu ? null : pruzkum(r,bod);
    const zastavba = pripojeno && !pomalu ? vyskyDomu(bod) : null;
    const jemne = pripojeno && !onlineRezim ? podrobnosti(bod,false,true) : null;
    const hory = pripojeno && !onlineRezim && !pomalu ?
      import('./online.js?v=dab74465').then(m=>m.dohled(data)).catch(()=>{}) : null;
    const obyvatele = pripojeno && !pomalu ? obyvatelstvo(bod) : null;
    if (onlineRezim) {
      data = await zaklad;
      vrstvy = await vrstvy;
    }
    const info = data.meta || {};
    let fota;
    if (!info.zaloha && pripojeno) {
      // U připravených výprav zachováme původní půdorysy, trasy i místo startu.
      const vegetace = onlineRezim ? data : { ...data, meta:info };
      const [sektory, snimek, fotky, vysky, lide] = await Promise.all([
        domy,rgb,ulice,zastavba,obyvatele,porost(vegetace,web).catch(()=>{}),hory]);
      spojDomy(data,sektory);
      if (vegetace.koruny) data.koruny = vegetace.koruny;
      if (onlineRezim) {
        dokonciPodrobnosti(data);
        pripojArealy(data,await arealy);
      }
      else if(jemne) dokonciVypravu(data, info, await jemne);
      data.orto = await letecky;
      data.rgb = snimek;
      data.vyskyDomu = vysky;
      if (lide) {
        const bunky = Float32Array.from({length:32*32}, (_,i) =>
          lide((i%32-15.5)*100,(Math.floor(i/32)-15.5)*100) ?? -1);
        if (bunky.some(h => h>=0)) data.populace = bunky;
      }
      fota = fotky;
    }
    const everest = upravEverest(data);
    const vyska = data.heights[Math.floor(data.heights.length / 2)] + data.waterLevel;
    profil = oblast(data.origin, lokalita, vrstvy, vyska);
    profil.snimky = { druzice: !!data.rgb, strechy:0, odhady:0, populace:!!data.populace,
      chm:!!info.chm, porost:!!info.porost, pocetKorun:info.pocetKorun || 0 };
    pouzijFotky(data,fota,profil);
    profil.everest = everest;
    profil.sady = !!data.cover?.includes(41);
    profil.snihNadHladinou = profil.snih - data.waterLevel;
    puvod = zprava.puvod || data.origin;
    mrizka = zprava.mrizka || [0, 0];
    // Posun parcel a kresby povrchu vychází z polohy prvního výřezu.
    // Při pohybu používáme tutéž mřížku na obou stranách přechodu.
    const kotva=[puvod[0]*111320*Math.cos(puvod[1]*Math.PI/180),-puvod[1]*111320];
    profil.posun = mrizka.map((v,i) => v * DIL * 4 + kotva[i]%8192);
    ctverce.clear();
    useky.clear();
    if(data.meta) rozlisChodniky(data);
    urciPrechody(data.roads,data.obrysyMostu);
    terenMesta(data);
    upravPodklad(data);
    priprav();
  } catch (e) {
    postMessage({ druh: 'chyba', chyba: String(e.message) });
  }
};
