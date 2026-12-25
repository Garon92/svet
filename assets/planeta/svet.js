// Modulový worker. Základ se přenese jednou, podrobnosti až na vyžádání, po dlaždicích.
import { tunely } from './tunely.js?v=0e2abc97';
import { proraz } from './prurez-tunelu.js?v=0e2abc97';
import { portal } from './portal.js?v=0e2abc97';
import * as Jadro from '../vendor/three-187/three.core.js';
import { Color, BufferGeometry, BufferAttribute } from '../vendor/three-187/three.core.js';
import { DIL, klic, generator, meze, uvnitr, vPlose, indexBudov, omez, povrch, losBodu } from './prostor.js?v=0e2abc97';
import { pripravStrechy, vystrojStrechy } from './vybaveni-strech.js?v=0e2abc97';
import { atlas, oblast, jeKrida, lesVTundre, upravEverest } from './oblasti.js?v=0e2abc97';
import { upravPodklad, obrysPamatky, mistoPred } from './pamatky.js?v=0e2abc97';
import { startNaZdi } from './velka-zed.js?v=0e2abc97';
import { pripravVodopady, postavVodopady, vyhlidkaVodopadu } from './vodopady.js?v=0e2abc97';
import { zvysVrcholy, spojVrcholy } from './vrcholy.js?v=0e2abc97';
import { vychozisteSidla, mimoKoleje, naHore, odZdi } from './vychoziste.js?v=0e2abc97';
import { jmenoStavby } from './ulice.js?v=0e2abc97';
import { modelDomu, okoliDomu } from './zastavba.js?v=0e2abc97';
import { oznacBloky } from './bloky.js?v=0e2abc97';
import { postavHradby } from './hradby.js?v=0e2abc97';
import { rozdelSvatyne, osadSvatyne, postavSvatyne } from './svatyne.js?v=0e2abc97';
import { najdiKere, vzrustKeru, zahonyUDomu } from './kere.js?v=0e2abc97';
import { oddelZvonice } from './zvonice.js?v=0e2abc97';
import { doplnVrsky, uhladOblouky } from './vrsky.js?v=0e2abc97';
import { strechyLodi } from './lode.js?v=0e2abc97';
import { vymalujVasila } from './vasil.js?v=0e2abc97';
import { velkeHaly } from './haly.js?v=0e2abc97';
import { ucelDilu, sladTela, vratPodnoze } from './tela.js?v=0e2abc97';
import { podepriDily, dosedniDily } from './opory.js?v=0e2abc97';
import { srovnejPrekryvy } from './prekryvy.js?v=0e2abc97';
import { upravHrady } from './hrady.js?v=0e2abc97';
import { sjednotRady } from './rady-domu.js?v=0e2abc97';
import { hloubkaProVlny } from './barva-more.js?v=0e2abc97';
import { tramMosty, doprava } from './vedeni.js?v=0e2abc97';
import { lucerny, natocLampu, stozar } from './osvetleni.js?v=0e2abc97';
import { natahniDraty, kresliSloup } from './dratovi.js?v=0e2abc97';
import { postavDomy, rozdelPruh, lucerna } from './domy.js?v=0e2abc97';
import { mobiliar, smerMobiliaru } from './mobiliar.js?v=0e2abc97';

import { prechod, obruba } from './krizovatka.js?v=0e2abc97';
import { vyskovaMapa, vyskaVMape, zabal } from './vyskova-mapa.js?v=0e2abc97';
import { cistaZem, lesniPuda } from './cista-zem.js?v=0e2abc97';
import { obrysOkoli } from './horizont.js?v=0e2abc97';
import { okoliTerenu } from './podlozi.js?v=0e2abc97';

import { vyskyDomu, obyvatelstvo } from './vysky-domu.js?v=0e2abc97';
import { nactiDlazdici, pripojDlazdici } from './fotodlazdice.js?v=0e2abc97';
import { obnovSteny } from './ctvrt.js?v=0e2abc97';
import { souhrnDomu } from './fotodomy.js?v=0e2abc97';
import { souhrnPorostu } from './fotovegetace.js?v=0e2abc97';
import { zakladMereni, uklidMereni, pouzijZaznam, pudorys, lepsiSteny } from './foto-vyrez.js?v=0e2abc97';
import { pruzkum, pouzijFotky } from './fotopruskum.js?v=0e2abc97';
import { ramec, druzice, barvaPole, bilaZeme, dolniSnih, odstinStrech, strechaZeSnimku } from './snimky.js?v=0e2abc97';
import { podrobneDomy, spojDomy, statMista, uplnaMapa } from './overture.js?v=0e2abc97';
import { srovnejMapu } from './posun-mapy.js?v=0e2abc97';
import { dokresli } from './obkres.js?v=0e2abc97';
import { najdiLetadla, prohledejSnimek } from './letadla-misto.js?v=0e2abc97';
import { podilStrech } from './zastavena-plocha.js?v=0e2abc97';
import { dokonciPodrobnosti, podrobnosti, dokonciVypravu } from './podrobnosti.js?v=0e2abc97';
import { pripravPobrezi, upravPlaze } from './prirodni-breh.js?v=0e2abc97';
import { upravBreh, zdiNabrezi, orezNabrezi } from './brehy.js?v=0e2abc97';
import { pristavniRampy } from './nalodeni.js?v=0e2abc97';
import { terenMesta } from './podklad-mesta.js?v=0e2abc97';
import { priradProvoz } from './provoz.js?v=0e2abc97';
import { najdiPodloubi } from './podloubi.js?v=0e2abc97';
import { pruchody } from './pruchody.js?v=0e2abc97';
import { mostniPole, urciPrechody } from './mostni-pole.js?v=0e2abc97';
import { pripravSpad, hloubkaVody, naBreh } from './spad.js?v=0e2abc97';
import { predmosti } from './predmosti.js?v=0e2abc97';
import { profily } from './profily.js?v=0e2abc97';
import { kolejiste } from './koleje.js?v=0e2abc97';
import { pripravMosty, konstrukce, stupne } from './mosty.js?v=0e2abc97';
import { zarustani } from './nalety.js?v=0e2abc97';
import { stromoradi } from './aleje.js?v=0e2abc97';
import { rozmisteniZFotky, vlozZFotky, vynechZFotky } from './foto-porost.js?v=0e2abc97';
import { stejneDruhy, vysadPrevzaty } from './porost-souseda.js?v=0e2abc97';
import { cetnost, druhKoruny, rozestupy, vyberKmen } from './koruny.js?v=0e2abc97';
import { doplnDruhy, podilPalem, korunaNaPlazi, shluky } from './skladba.js?v=0e2abc97';
import { nakloneneStrechy } from './naklon-strech.js?v=0e2abc97';
import { NASOBEK } from './slepa-pole.js?v=0e2abc97';
import { maskaZahrad, upravPokryv, krytina, ortofoto, BYDLENI, ZAHRADA, PARK, LOUKA, HRISTE } from './puda.js?v=0e2abc97';
import { HLINA, mapaDlazby, spojMapy } from './dlazba.js?v=0e2abc97';
import { odstinVyrezu, sladOdstin, barvaUlic, kotvaUlic } from './letecky-mapa.js?v=0e2abc97';
import { porost, predemPokryv } from './porost.js?v=0e2abc97';
import { opravKoruny } from './koruny-strechy.js?v=0e2abc97';

import { podrobneArealy, pripojArealy } from './arealy-data.js?v=0e2abc97';
import { zdiMapy, pripojZdi } from './zdi-mapa.js?v=0e2abc97';
import { stavbyMapy, pripojStavby, sdilejStavbu } from './stavby-mapa.js?v=0e2abc97';
import { navrhStani } from './zivot-stani.js?v=0e2abc97';

import { pripravSport, srovnejHriste } from './sport.js?v=0e2abc97';
import { rozlisVrstvy } from './vrstvy-zeme.js?v=0e2abc97';
import { miraSten } from './mira-sten.js?v=0e2abc97';
import { rozmisteni, vykresliArealy } from './arealy.js?v=0e2abc97';
import { pripravLetiste, druhPlochy, srovnejLetiste, oznacLetiste, pokryjLetiste, zpevniMapu, bezPorostu, druhyBunek } from './letiste.js?v=0e2abc97';
import { rozlozLetiste, kresliLetiste } from './letiste-kresba.js?v=0e2abc97';
import { pripravNastup } from './nastupni-mosty.js?v=0e2abc97';

import { rozlisChodniky, zkratSchody } from './chodniky.js?v=0e2abc97';
import { navaznosti, zkoseni } from './ohyby.js?v=0e2abc97';
import { sirkyUlic, sirkyChodniku } from './sirky-ulic.js?v=0e2abc97';
import { radyAut } from './rady-aut.js?v=0e2abc97';
import { doplnPovrchyUlic, hlinenaCtvrt } from './ulice-kraje.js?v=0e2abc97';
import { znaceniVozovky, obrubnik, vodiciPas } from './znaceni.js?v=0e2abc97';
import { mapaTravy, suchoKraje, vzrustPoli } from './mapa-travy.js?v=0e2abc97';
import { paletaZeme, barvaPobliz } from './foto-povrch.js?v=0e2abc97';
import { barvaUlice } from './ulice-data.js?v=0e2abc97';
import { plotyDomu, plotyZMapy, kolizePozemku } from './ploty-domu.js?v=0e2abc97';
import { udajeVjezdu, snizenyObrubnik } from './vjezdy.js?v=0e2abc97';
import { kresliVjezd } from './vjezd-kresba.js?v=0e2abc97';
import { kresliPloty, barvyPlotu } from './plot-kresba.js?v=0e2abc97';
let obsazeno, paleta, ploty, naterPlotu;
let data, teren, strecha, typ, lokalita, profil, statJiste, mrizka, puvod;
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
// Vjezdy na dvory v něm leží také. Ulici nepřerušují a k jejich kraji smí růst cokoli blíž než k silnici.
function uCesty(x, z, rezerva, vlastni, bezDvoru) {
  const okoli = useky.get(klic(Math.floor(x / 16), Math.floor(z / 16)));
  if (!okoli) return false;
  for (const r of okoli) {
    if (r.dvur ? vlastni || bezDvoru : vlastni && (r === vlastni || r.w < 3 || !!r.most !== !!vlastni.most)) continue;
    const f = omez(((x - r.x) * r.dx + (z - r.z) * r.dz) / r.len ** 2, 0, 1);
    if ((x - r.x - r.dx * f) ** 2 + (z - r.z - r.dz * f) ** 2 < (r.w / 2 + (r.dvur ? Math.min(rezerva, .5) : rezerva)) ** 2) return true;
  }
  return false;
}
const uUlice = (x, z, rezerva) => uCesty(x, z, rezerva, undefined, true);

function ulozUsek(x, z, dx, dz, w, len, delka, cesta, i, posun) {
  const {trida,podtrida,most,povrch}=cesta;
  const s = { x, z, dx, dz, w, len, delka, trida, podtrida, most, povrch, trasa:cesta, i, posun };
  doIndexu(s, w / 2 + 3);
  dil(x + dx/2, z + dz/2).cesty.push(s);
}
function doIndexu(s, r) {
  const { x, z, dx, dz } = s;
  const x0 = Math.min(x, x + dx) - r, x1 = Math.max(x, x + dx) + r;
  const z0 = Math.min(z, z + dz) - r, z1 = Math.max(z, z + dz) + r;
  for (let a = Math.floor(x0 / 16); a <= Math.floor(x1 / 16); a++) {
    for (let b = Math.floor(z0 / 16); b <= Math.floor(z1 / 16); b++) {
      const id = klic(a, b);
      if (!useky.has(id)) useky.set(id, []);
      useky.get(id).push(s);
    }
  }
}

// Směry ulic, které v uzlu pokračují jinou linkou (ohyby.js).
let navazuje;

// Vjezdy se vybírají zároveň s pozemky, tedy až pro díly, které jsou vidět. V indexu ulic leží proto,
// aby na nich nerostl strom, keř ani tráva, a ulice podle nich sníží obrubník.
const zapsane = new Set();
function zapisVjezdy(a, b) {
  const vse = ploty?.vjezdy.kolem(a, b) || [];
  for (const V of vse) {
    if (zapsane.has(V)) continue;
    zapsane.add(V);
    const [x, z] = V.od, dx = V.do_[0] - x, dz = V.do_[1] - z;
    doIndexu({ x, z, dx, dz, w:V.W, len:Math.hypot(dx, dz), delka:0, trida:'service', podtrida:'driveway', povrch:'paved', trasa:{}, i:1, posun:0, dvur:true }, V.W / 2 + 1);
    for (const q of snizenyObrubnik(V)) ((V.osa.t.vjezdy ??= {})[q.i] ??= []).push(q);
  }
  return vse;
}
// Strom, který by stál na vjezdu, se posune k jeho okraji.
function mimoVjezd(x, z) {
  for (const r of useky.get(klic(Math.floor(x / 16), Math.floor(z / 16))) || []) {
    if (!r.dvur) continue;
    const a = x - r.x, b = z - r.z, t = (a * r.dx + b * r.dz) / r.len, d = (a * r.dz - b * r.dx) / r.len, mez = r.w / 2 + .45;
    if (t < -.4 || t > r.len + .4 || Math.abs(d) >= mez) continue;
    const k = (d < 0 ? -mez : mez) - d;
    return [x + k * r.dz / r.len, z - k * r.dx / r.len];
  }
  return [x, z];
}

// Stébla nesmějí růst z vozovky, z chodníku, z domu ani z hřiště.
function travaDilu(a, b, voda) {
  const x0 = a * DIL, z0 = b * DIL, cesty = new Set(), plochy = [];
  for (let i = Math.floor(x0 / 16) - 1; i <= (x0 + DIL) / 16; i++) for (let j = Math.floor(z0 / 16) - 1; j <= (z0 + DIL) / 16; j++)
    for (const u of useky.get(klic(i, j)) || []) {
      const sypka = u.povrch === 'unpaved' || u.trida === 'track' && u.povrch !== 'paved';
      u.sChodnikem = !u.dvur && !u.trasa.koleje && u.w >= 5 && u.trida !== 'path' && !sypka;
      cesty.add(u);
    }
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const d = ctverce.get(klic(a + i, b + j));
    if (d) plochy.push(...d.domy, ...d.arealy.filter(p => p.p));
  }
  for (const p of data.bezStromu || []) plochy.push({ p, ...meze(p) });
  return mapaTravy({ x0, z0, data, profil, teren, voda, zahrady: data.zahrady, useky: cesty, plochy });
}

// Přechody i lucerny patří celé ulici. Fyzika a noční osvětlení musí
// znát jejich polohu i po výměně sítě za méně podrobnou.
function pripravUlice(){
  const {svetla,pridej}=lucerny(data,teren,strecha,dil), [posunX,posunZ]=data.posunSveta || [0,0];
  for(const {domy,cesty} of ctverce.values()){
    let lampy=48;
    // Pořadí ulic v dlaždicích závisí na středu výřezu. Lampy ho mít nesmí, v dalším světě by přeskočily.
    const poradi=cesty.map(c=>[c,-c.w,Math.round(c.x+c.dx/2+posunX),Math.round(c.z+c.dz/2+posunZ)]).sort((a,b)=>a[1]-b[1] || a[2]-b[2] || a[3]-b[3]);
    for(const [cesta] of poradi){
      const {x,z,dx,dz,w,len,trasa,i,posun}=cesta, r=w/2;
      const oznaceno=trasa.lit==='yes';
      if(cesta.most || trasa.koleje || !oznaceno &&
        (!domy.length || w<2.1 || cesta.povrch==='unpaved' || ['motorway','track','trunk'].includes(cesta.trida))) continue;
      let zebra;
      if(w>=5 && domy.length>=4 && typ(x+dx*.5,z+dz*.5)!==102){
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
      // Opatrně doplníme jen zastavěné úseky. Doplňování vynechá
      // přístupové cesty, parkovací pruhy a výslovně neosvětlené ulice.
      if(!oznaceno && (trasa.lit==='no' || trasa.zakaz || cesta.trida==='service' ||
         (w<5 && !trasa.chodnik && (w<3.2 || domy.length<10)))) continue;
      const krok=w>=10?28:w>=5?34:44;
      for(let d=(1.5*krok-cesta.delka%krok)%krok; lampy && d<len; d+=krok) {
        if(zebra!=null && Math.abs(zebra-d)<2.1) continue;
        const s=(profil.vlevo?-1:1)*(w>=10 && Math.floor((cesta.delka+d)/krok)%2?-1:1);
        for(const strana of [s,-s]) {
          const pas=trasa.delici?.[cesta.i];
          if(pas && pas.str===(strana>0?0:1))continue;
          const k=(r+.47)*strana;
          const a=x+(dx*d+dz*k)/len,b=z+(dz*d-dx*k)/len;
          if(uCesty(a,b,.31,cesta) || vPlose(data.bezStromu,a,b)) continue;
          if(pridej(a,b,w>=10?7.2:4.36)){ lampy--; break; }
        }
      }
    }
  }
  for(const l of svetla)natocLampu(l,useky.get(klic(Math.floor(l[0]/16),Math.floor(l[1]/16))));
  if(data.meta) data.meta.lampyOdhad=svetla.length-data.meta.lampyMapa;
  return svetla;
}

// Při dopadu na střechu přesuneme start před stavbu, viz vychoziste.js.
function postavPredStavbu(domy,voda) {
  const {smer}=data.dopad;
  const vyhlidka=vyhlidkaVodopadu(data,teren,{ voda:(x,z)=>teren(x,z)<=0 || voda?.(x,z)>0,
    stavba:(x,z,y=-Infinity)=>strecha(x,z)>Math.max(teren(x,z)+.6,y) },data.spawn);
  if(vyhlidka){
    data.spawn=[vyhlidka.x,vyhlidka.z];
    data.start=vyhlidka;
    data.meta.okoli={nazev:vyhlidka.nazev,vzdalenost:0,cena:-1e6};
    return;
  }
  const zed=data.pamatky?.find(m=>m.useky), naZdi=startNaZdi(zed,data.spawn,teren);
  if(naZdi){
    data.spawn=[naZdi.x,naZdi.z];
    data.start=naZdi;
    data.meta.okoli={nazev:zed.nazev,vzdalenost:0,cena:-1e6};
    return;
  }
  const trasa=(x,z)=>{
    const u=useky.get(klic(Math.floor(x/16),Math.floor(z/16)))?.find(r=>{
      const f=omez(((x-r.x)*r.dx+(z-r.z)*r.dz)/r.len**2,0,1);
      return Math.hypot(x-r.x-r.dx*f,z-r.z-r.dz*f)<r.w/2+.4;
    });
    return u && {w:u.w,most:u.most,trida:u.trida,podtrida:u.podtrida,koleje:u.trasa.koleje};
  };
  const ploty=(data.ploty||[]).filter(b=>b.druh!=='quay').flatMap(b=>b.p.slice(1).map((q,i)=>[...b.p[i],...q]))
    .filter(([a,b,c,d])=>Math.max(Math.abs(a),Math.abs(b),Math.abs(c),Math.abs(d))<700 && !data.bezPlotu?.some(p=>uvnitr(p,(a+c)/2,(b+d)/2)));
  const plot=(x,z,r)=>ploty.some(([a,b,c,d])=>{
    const u=c-a,v=d-b,t=omez(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1);
    return Math.hypot(x-a-u*t,z-b-v*t)<r;
  });
  const start=vychozisteSidla({domy,celky:data.celky,pamatky:data.pamatky?.filter(m=>!m.useky).map(m=>({nazev:m.nazev,odkud:m.odkud ?? m.celo,y:m.y,h:m.h,obrys:obrysPamatky(m),dosah:m.model && obrysPamatky(m,45),misto:mistoPred(m)})),
    dopad:data.spawn,smer:smer*Math.PI/180,sirka:data.origin[1]},
    {teren,strecha,typ,voda,trasa,plot,koruna:data.koruna,plno:(x,z)=>data.vybaveni?.some(p=>Math.hypot(p.x-x,p.z-z)<1.6)});
  if(!start){
    const okoli={teren,strecha,typ,voda,trasa,plot,plno:(x,z)=>data.vybaveni?.some(p=>Math.hypot(p.x-x,p.z-z)<1.6)};
    const vedle=mimoKoleje(data.spawn,okoli) || naHore(data.spawn,okoli) || odZdi(data.spawn,okoli);
    if(vedle)data.spawn=[vedle.x,vedle.z];
    return;
  }
  data.spawn=[start.x,start.z];
  data.start=start;
  // Průčelí obrácené k východu má slunce jen dopoledne.
  const m=start.nazev && data.pamatky.find(m=>m.nazev===start.nazev);
  const odkud=m ? m.odkud ?? m.celo : start.sidlo && start.smer!=null ? (start.smer*180/Math.PI+180)%360 : 0;
  if(odkud>45 && odkud<160)start.hodina=9.7;
  const stavba=start.nazev ? {nazev:start.nazev,vzdalenost:Math.round(start.vzdalenost),cena:-1e6} :
    jmenoStavby(data.jmena,(x,z)=>uvnitr(start.obrys,x,z));
  if(stavba)data.meta.okoli=stavba;
}

function priprav(uspora) {
  const { size, step, roads, areas, heights } = data;
  if (data.meta?.spad) pripravSpad(data);
  else upravBreh(data,data.cover || []);
  upravPlaze(data);
  if(data.hriste) pripravSport(data);
  srovnejLetiste(data);
  predmosti(data);
  profily(data);
  if(data.hriste) srovnejHriste(data);
  pristavniRampy(data);
  zdiNabrezi(data,(plocha,okraj)=>dil(okraj[0][0],okraj[0][2]).brehy.push({plocha,okraj}));
  const prujezdy=tunely(data);
  for(const {q,r} of prujezdy)for(let i=1;i<q.length;i++){
    const a=q[i-1],b=q[i];
    (dil((a.x+b.x)*.5,(a.z+b.z)*.5).tunely??=[]).push({a,b,r,zacatek:i===1,konec:i===q.length-1});
  }
  teren = povrch(data);
  const voda = hloubkaVody(data);
  tramMosty(data);
  const mosty=pripravMosty(roads,teren,data.obrysyMostu,voda);
  const visute=mostniPole(roads,teren,data.buildings,voda);
  // Podklady i modely ponecháme ve stejném pořadí pro spojování řad.
  let buildings=visute ? data.buildings.filter(b=>!b.nosnikMostu) : data.buildings;
  if(data.meta) {
    data.meta.mosty=mosty;
    if(visute)data.meta.visute=visute;
    data.meta.koleje=roads.filter(t=>t.koleje && t.most).length;
    data.meta.zavesy=roads.filter(t=>t.zavesy).length;
  }
  const stred = (size - 1) / 2;
  const kod = new Uint8Array(data.cover || heights.length);
  const index = (x, z) => (Math.round(z / step) + stred) * size + Math.round(x / step) + stred;
  typ = (x, z) => kod[index(x, z)];
  // Doplnění pokryvu z přesnějších polygonů mapy, pláž má přednost.
  for (const { p, kind, diry } of areas) {
    const t = { wood: 10, grass: 30, rock: 60, beach: 101 }[kind];
    if (!t) continue;
    const { x0, x1, z0, z1 } = meze(p);
    for (let z = Math.max(-1280, Math.ceil(z0 / step) * step); z <= Math.min(z1, 1280); z += step) {
      for (let x = Math.max(-1280, Math.ceil(x0 / step) * step); x <= Math.min(x1, 1280); x += step) {
        const i = index(x, z);
        if (kod[i] !== 80 && kod[i] !== 101 && data.pasBrehu?.p[i]!==2 && uvnitr(p, x, z) && !diry?.some(q=>uvnitr(q,x,z))) kod[i] = t;
      }
    }
  }
  if(data.meta) {
    // Provozovny zóny po sobě uklidí, velké stavby bez účelu je ještě potřebují.
    const {zony}=data;
    priradProvoz(data);
    data.meta.haly=velkeHaly({...data,zony},profil.stat || profil.odhadJizdy);
  }
  ucelDilu(buildings);
  sdilejStavbu(buildings);
  upravHrady(buildings,profil,data.hrady,data.meta,teren);
  oddelZvonice(buildings,profil,data.meta);
  doplnVrsky(buildings,profil,data.meta);
  strechyLodi(buildings,profil,data.meta);
  vymalujVasila(buildings,data.origin);
  buildings=postavHradby(buildings,data,profil,teren);
  oznacBloky(buildings);
  vratPodnoze(buildings);
  const opory=podepriDily(buildings,roads);
  if(data.meta && opory) data.meta.opory=opory;
  let domy = [];
  const okoli = okoliDomu(buildings), dvojice = [];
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
    dvojice.push([b,d]);
  }
  dosedniDily(dvojice);
  domy=srovnejPrekryvy(domy);
  for(const d of domy) dil((d.x0+d.x1)/2,(d.z0+d.z1)/2).domy.push(d);
  sladTela(domy);
  if(data.letecky && data.orto?.obraz){
    // Se snímkem na střechách záleží i na tom, kam se na něm vyšší dům naklonil.
    data.letecky=nakloneneStrechy(domy,data.orto.obraz);
    for(const d of domy) if(d.letecky) d.krytina=krytina(data.orto,d)??d.krytina;
  }
  odstinStrech(domy,data.rgb,suchoKraje(profil.podnebi));
  if(data.tunely && data.meta) data.meta.pruchody=pruchody(domy,roads,data.tunely,teren);
  if(data.meta){
    sjednotRady(domy,buildings,data.meta,profil.stat);
    if(data.tunely)data.meta.podloubi=najdiPodloubi(domy,data.tunely,teren);
    data.meta.halyBudov=domy.filter(d=>d.sportovniHala).length;
  }
  // Chrám dostane vlastní díl nebo víc síní, dlaždicím se proto seznam domů přepíše.
  const sChramy=rozdelSvatyne(domy,buildings,profil,data.origin,roads);
  if(sChramy.some((d,i)=>d!==domy[i])) {
    for(const c of ctverce.values()) c.domy.length=0;
    for(const d of sChramy) dil((d.x0+d.x1)/2,(d.z0+d.z1)/2).domy.push(d);
  }
  domy=sChramy;
  strecha = indexBudov(domy);
  pripravStrechy(domy,profil,strecha,data.meta);
  vystrojStrechy(domy,profil,strecha,data.meta,data.origin[1]);
  lesVTundre(profil, kod, data.origin[0]);
  upravPokryv(data, kod, strecha, profil);
  if(data.pasBrehu) for(let k=0;k<kod.length;k++) {
    const t=data.pasBrehu.p[k];
    if(t)kod[k]=t===1?101:60;
  }
  pokryjLetiste(data,kod);
  if(data.letiste?.rastr)(data.bezStromu ||= []).mimo=bezPorostu(data.letiste);
  data.kod=kod;
  data.nalet=zarustani(data,profil,kod);
  data.kere=najdiKere(data,{strecha,teren,klic,profil});
  doplnDruhy(data,profil,kod);
  const hlina=hlinenaCtvrt(data.roads), zahrady=spojMapy(maskaZahrad(data,kod),mapaDlazby(domy,profil.zpevneni,(x,z)=>typ(x,z)===102,hlina,data));
  zpevniMapu(zahrady,data.letiste);
  const zpevnena=profil.zpevneni.volno===HLINA || hlina.celkem>.5 ? 0xb99c78 : 0xb5ab9a;
  // Mapa zahrad se předá grafice, pro rozmístění trávy zůstane kopie.
  data.zahrady = zahrady.slice();
  data.vzrustPoli = vzrustPoli(data, kod);
  const snimekZeme = data.orto?.obraz, obrazLetiste = data.letiste && snimekZeme;
  data.orto = null;
  const osazeno = new Map();
  for (const p of data.vybaveni || []) {
    const { x, z } = p, h = teren(x,z);
    if (h <= 0 || strecha(x,z) > h || vPlose(data.bezStromu,x,z)) continue;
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
  navazuje = navaznosti(roads);
  for (const cesta of roads) {
    const {w,p}=cesta;
    let delka = cesta.usek?.[0] || 0;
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
  osadSvatyne(domy,data.origin,{teren,strecha,uCesty});
  const vodopady=postavVodopady(data,teren,voda);
  if(data.dopad) postavPredStavbu(domy,voda);

  paleta=[];
  if(data.vzorkyZeme?.length>=2){
    const sn=profil.snimky, prameny=sn.prameny||[];
    paleta=paletaZeme(data.vzorkyZeme,typ,uCesty,prameny);
    if(paleta.length){
      sn.prameny=prameny;
      sn.fasady??=0;
      sn.povrch=paleta.length;
    }
  }
  delete data.vzorkyZeme;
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
    data.stani=navrhStani(data.parkoviste,roads).filter(({x,z})=>teren(x,z)>0 && !(voda?.(x,z)>0) &&
      strecha(x,z)<=teren(x,z) && !obsazeno(x,z,true));
    for(const s of data.stani) dil(s.x,s.z).stani.push(s);
    Object.assign(data.meta,{stani:data.stani.length,parkoviste:data.parkoviste.length,pristavy:data.pristavy.length});
  }
  // Lampě, sloupu ani lavičce vjezd neuhne z cesty, on se musí vyhnout jim.
  const uVjezdu = (x, z, r) => {
    const ven = [];
    for (let i = Math.floor((x - r) / DIL); i <= Math.floor((x + r) / DIL); i++) for (let j = Math.floor((z - r) / DIL); j <= Math.floor((z + r) / DIL); j++) {
      const d = ctverce.get(klic(i, j));
      if (d) for (const [a, b] of [...(d.lampy || []), ...(d.sloupy || []).map(s => [s.x, s.z]), ...d.vybaveni.map(p => [p.x, p.z])])
        if (Math.abs(a - x) < r && Math.abs(b - z) < r) ven.push([a, b]);
    }
    return ven;
  };
  ploty = plotyDomu({ data, domy, cesty:roads, profil, teren, voda, obraz:snimekZeme, body:uVjezdu, zabrano:(x, z) => !!obsazeno?.(x, z) });
  if (data.meta) Object.assign(data.meta, { plotyDomu:ploty.obvykle, vjezdy:ploty.vjezdy.bezne && domy.some(d => d.vyska <= 11.8) });
  naterPlotu = barvyPlotu(profil);
  const geo = new BufferGeometry(), body = new Float32Array(size * size * 3);
  const barvyZeme = new Float32Array(body.length), hloubka = new Uint8Array(heights.length), sit8 = data.posunSveta.map(v=>v/step);
  const pole = new Uint32Array(6 * (size - 1) ** 2);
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
  hloubkaProVlny(data,hloubka);
  geo.setAttribute('position', new BufferAttribute(body, 3));
  geo.setIndex(new BufferAttribute(pole, 1));
  geo.computeVertexNormals();
  const normaly = geo.attributes.normal.array;
  const { stiny, povrchy } = okoliTerenu(data, strecha, kod);
  const plaz = data.waterLevel < 5, snezna = dolniSnih(data.origin[1]), stena = new Uint8Array(heights.length);
  const mapa = new Uint8ClampedArray(heights.length * 4);
  // U snímku je každý odstín jiný. Neukládat desetitisíce barev do sdílené mapy.
  const vzorek = new Color();
  const utesBrehu = k => data.pasBrehu?.p[k]===2 || data.druhBrehu?.[k]===3 && kod[k]===60;
  // Stěna za vodopádem je z jednoho kamene, i když ji mapa značí jen zčásti.
  const uVody = data.utes ? Array.from(data.utes.keys()).filter(k => data.utes[k]) : [];
  const stenaJakoBreh = uVody.filter(utesBrehu).length > uVody.length*.6;
  for (let k = 0; k < heights.length; k++) {
    const h = heights[k], t = kod[k], sklon = normaly[k * 3 + 1];
    const les = t === 10 || t === 95, pisek = t === 101 || (plaz && h <= 1.8 && sklon > .91 && (t === 80 || t === 60));
    if (t===40) povrchy[k*2+1] = -1;
    if (les) povrchy[k*2] = -1;
    const nadMorem = h + data.waterLevel;
    const snih = t === 70 || nadMorem > profil.snih || (profil.pas === 'led' && !profil.vyskovyPas && !t);
    const utes=data.utes?.[k] ? stenaJakoBreh : utesBrehu(k);
    if(t===60 && data.druhBrehu?.[k]!==2) povrchy[k*2+1]=0;
    if(pisek && !utes) { povrchy[k*2]=0;povrchy[k*2+1]=1; }
    if(utes) { povrchy[k*2]=-2.3;povrchy[k*2+1]=0; }
    if(data.utes?.[k] && sklon < .88) stena[k] = data.utes[k];
    const skala = utes || stena[k] > 90 || sklon < .71 || (t === 60 && h > 28 && profil.region === 'atlantik');
    const odstin = snih ? barvaSnehu(sklon) : skala ? profil.skala : pisek ? (profil.pas === 'led' || profil.pas === 'tundra' ? 0x8f8a82 : 0xf5dba6) :
      t === 102 ? barvaPobliz(paleta,body[k*3],body[k*3+2],'namesti',0xa39e92) : t === 50 || (!t && povrchy[k * 2] > .36) ? zpevnena : t === 60 ? profil.hlina : t === 103 ? 0xc9bda8 : les ? (profil.prales ? 0x645531 : profil.les) :
      (t === 41 || (t===30 && data.uziti?.[k]===ZAHRADA)) ? (profil.pas === 'sucho' ? 0x8c994e : 0x7d994d) :
      t === 90 ? 0x71a36a : t === 40 ? 0xb2b764 : profil.louka;
    const mistni = data.rgb && h > 0 && !snih && !skala ? barvaPole(odstin, data.rgb[k], t, nadMorem > snezna) : odstin;
    const c = vzorek.setHex(mistni);
    const jas = stiny[k] * (.87 + .21*losBodu(k%size+sit8[0],Math.floor(k/size)+sit8[1])) * (skala ? .88 : les && profil.prales ? .79 : 1);
    barvyZeme.set([c.r * jas, c.g * jas, c.b * jas], k * 3);
    const m = h <= 0 || data.hloubky?.[k]>0 ? 0x218fa6 : mistni;
    const f = .82 + normaly[k * 3 + 1] * .18 - normaly[k * 3] * .25;
    mapa.set([(m >> 16) * f, (m >> 8 & 255) * f, (m & 255) * f, 255], k * 4);
  }
  for (const seznam of osazeno.values()) for (const p of seznam) {
    smerMobiliaru(p, useky.get(klic(Math.floor(p.x / 16), Math.floor(p.z / 16))), strecha, teren);
  }
  rozlisVrstvy(ctverce.values());
  const lampy=pripravUlice();
  const naLetisti=data.letiste && rozlozLetiste(data.letiste,dil,{usa:(profil.stat || profil.odhadJizdy)==='USA',obraz:obrazLetiste,teren,strecha,letadla:data.letadla?.mista});
  natahniDraty(ctverce.values(),data,profil,{teren,strecha,uCesty,vPlose,dil});
  rozmisteniZFotky(data,profil,{teren,strecha,uCesty,obsazeno,typ},dil);
  stromoradi(data,profil,{teren,strecha,uCesty,obsazeno,typ},(x,h,z,vyska,u,f)=>{
    if(vynechZFotky(data,x,z))return false;
    const pole=dil(x,z);
    if(pole.lampy?.some(([a,b])=>(x-a)**2+(z-b)**2<1.6) || pole.sloupy?.some(s=>(x-s.x)**2+(z-s.z)**2<2.6))return false;
    const k=stred*(size+1)+Math.round(x/step)+size*Math.round(z/step);
    const palma=f<(profil.palmyMesta || 0) || profil.palmy && f<podilPalem(profil,data.pasBrehu?.d[k]??Infinity,50,0,h+data.waterLevel,vyska)*.78;
    const druh=palma?(profil.stromy[1]==='palma'?1:4):8;
    (pole.aleje??=[]).push(x,h,z,vyska,u,druh,f);
  });
  doprava(data);
  const mapaVysek=vyskovaMapa(domy,data,uspora?2:1), vrsek=vyskaVMape(mapaVysek), vyskova=zabal(mapaVysek);
  const cista=snimekZeme ? cistaZem(domy,snimekZeme,mapaVysek,data.origin[1],voda,{koruna:data.koruna || ((x,z)=>typ(x,z)===10 ? 12 : 0),puda:lesniPuda(profil)}) : null;
  if(cista && data.meta) data.meta.cistaZem=cista.zprava;
  const horizont=obrysOkoli(teren,(x,z,zem)=>{ const y=vrsek(x,z); return y>zem+1.2 ? y : -Infinity; },lampy,naLetisti?.reflektory);
  const sit=proraz({body, barvy:barvyZeme, normaly, pole, uv:povrchy, stena},data,prujezdy);
  postMessage({ druh: 'zaklad', horizont, vyskova, cista, zahrady, teren: sit, hloubka, mapa,
    data: { size, step, heights, letiste:naLetisti && {plocha:druhyBunek(data),pevne:naLetisti.pevne,svetla:naLetisti.svetla.map(([x,z,druh,h=.35])=>[x,teren(x,z)+h,z,druh])}, hloubky:data.hloubky, utes:data.utes, vodopady, nabrezi:data.nabrezi, kod, domy, dalka: data.dalka, predhuri:data.predhuri, pohori:data.pohori, vrcholy:spojVrcholy(data), trasy: roads, silnicniTunely:prujezdy, oblast: { ...profil, stat:statJiste }, pamatky: data.pamatky, spawn: data.spawn, start: data.start, origin: data.origin, posunSveta: data.posunSveta, prvniStred: data.prvniStred, waterLevel: data.waterLevel,
      obkres:data.obkres, letadla:data.letadla, posunMapy:data.posunMapy, barvaUlic:data.barvaUlic, pristavy:data.pristavy, mola:data.mola, terasy:data.terasy, plotoveUseky:data.plotoveUseky, tribuny:data.tribuny, stani:data.stani, parkoviste:data.parkoviste,
      budovy: buildings.length, cesty: roads.length, vybaveni: data.vybaveni, populace: data.populace, lanovky: data.lanovky, tramvaje:data.tramvaje, lampy, draty:data.draty, pokryv: !!data.cover, meta: data.meta } },
  [horizont.body.buffer, vyskova.body.buffer, ...(cista ? [cista.body.buffer] : []), zahrady.buffer, ...Object.values(sit).map(a=>a.buffer), hloubka.buffer, mapa.buffer, ...(data.draty ? [data.draty.buffer] : [])]);
  return domy;
}

// Na prudkém svahu se sníh neudrží. Přechod je plynulý, ostrá mez by na hladkém
// výškopisu kreslila hranaté fleky.
function barvaSnehu(sklon) {
  const f=omez((sklon-.64)/.22,0,1), s=f*f*(3-2*f), slozka=(a,b)=>Math.round(a+(b-a)*s);
  return slozka(0x67,0xe9)<<16 | slozka(0x73,0xf3)<<8 | slozka(0x81,0xff);
}

const ZLUTY_PAS=0xcfa02b;
// Obrubníky se natírají po celých čtvrtích, ne po jednotlivých úsecích ulice.
const losCtvrti=t=>t.kotva ? generator(['obrubnik',...t.kotva.slice(0,2).map(v=>Math.floor(v*4))])() : 0;
// Odhadnutý povrch má barvu místní půdy, ne obecnou hnědou.
const mistniPuda=(c,puda,kolik)=>[16,8,0].reduce((q,b)=>q|Math.round((c>>b&255)*(1-kolik)+(puda>>b&255)*kolik)<<b,0);
// Porost dílů, které hráč viděl v sousedním světě.
const prevzate = new Map();
function vytvorDil(a, b, detail, px=0, pz=0, porost) {
  const x0 = a * DIL, z0 = b * DIL;
  const orezBreh=orezNabrezi(data);
  const { domy, cesty, vybaveni, brehy } = dil(x0, z0);
  const body = [], odstiny = [], uv = [], stromy = [], mladiny = [], byliny = [];
  const naklon = [], oble = [], balkony = [];
  // Pozemky se dělí až pro díly, které jsou opravdu vidět. Domy se z nich dozvědí, že plot už mají.
  const kusyPlotu = ploty?.dil(a, b) || [], vjezdy = zapisVjezdy(a, b).filter(V => Math.floor(V.x / DIL) === a && Math.floor(V.z / DIL) === b);
  let dum, udajePlotu;
  function bod(x, y, z, c, u = -1, v = -1, jas = 1) {
    // Vedlejší údaj vrcholu. U střechy říká, kam se tento bod promítl na snímku,
    // v centimetrech. Okraj bereme o kousek dovnitř, aby se na střechu nedostala
    // ulice. Stěna místo toho nese příznaky průčelí a náhodné číslo domu.
    if(dum && u >= 0) naklon.push((dum.d.znaky || 0)+dum.pole*NASOBEK,dum.los);
    else if(dum && u < -100 && data.letecky) {
      const {d,cx,cz,zem} = dum, h = Math.max(0,y-zem), [a,b] = d.naklon || [0,0];
      const uz = x-cx, vz = z-cz, dovnitr = s => -Math.sign(s)*Math.min(.7,.14*Math.abs(s));
      const p = uz*dum.sx+vz*dum.sz, q = vz*dum.sx-uz*dum.sz, dp = dovnitr(p), dq = dovnitr(q);
      naklon.push(100*(a*h+dp*dum.sx-dq*dum.sz),100*(b*h+dp*dum.sz+dq*dum.sx));
    } else if(udajePlotu) naklon.push(udajePlotu[0],udajePlotu[1]);
    else naklon.push(dum?.dvere || 0,dum?.dvere2 || 0);
    body.push(x, y, z);
    odstiny.push(c.r * jas, c.g * jas, c.b * jas);
    uv.push(u, v);
  }
  const vrstvy=[], stat=profil.stat || profil.odhadJizdy;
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
  postavDomy(domy, cesty, profil, detail, bod, barva, teren, { strecha, uCesty:uUlice, uVjezdu:uCesty, typ, px, pz,
    dum:(d,sx,sz) => {
      const cx=(d.x0+d.x1)/2, cz=(d.z0+d.z1)/2;
      dum={d,cx,cz,sx,sz,zem:teren(cx,cz),pole:0,
        // Do jednoho čísla se vejde náhodné číslo domu i druh jeho oken (okna-zeme.js).
        los:Math.floor(((d.stylSekce ?? d.styl)*7919)%1*1000)+1000*(d.stylOken>31 ? d.stylOken-64 : d.stylOken || 0)};
    }, pole:kod => { if(dum) dum.pole=kod; },
    balkon:kod => { if(kod) balkony.push([body.length/3,0,kod]); else balkony.at(-1)[1]=body.length/3; }, dvere:(a,b) => { if(dum){ dum.dvere=a; dum.dvere2=b; } }, hladce: ano => { if(ano) oble.push([body.length/3,0]); else oble.at(-1)[1]=body.length/3; } });
  // Sloučená geometrie zůstane jedinou sítí. Karta předmětu se váže
  // jen na jeho trojúhelníky, aby se pod ním dalo také kliknout na zem.
  const predmety = [], voda = hloubkaVody(data);
  for(const s of dil(x0,z0).tunely||[]){
    const od=body.length/9;
    portal(s,bod,barva,teren);
    predmety.push({druh:'tunel',od,do:body.length/9});
  }
  const letiste = dil(x0,z0).letiste;
  if (letiste) {
    kresliLetiste(letiste, detail, { bod, pocet: () => body.length / 3, barva, teren, strecha, krok: data.step, vrstvy, predmety });
  }
  const zMapy = plotyZMapy(dil(x0, z0).oploceni, data, profil);
  if (data.parkoviste) vykresliArealy({ ...dil(x0,z0), oploceni:zMapy.zbytek },detail,bod,barva,teren,predmety,()=>body.length/9,vrstvy,data.step);
  if (detail) for (const p of vybaveni) {
    const od = body.length / 9;
    const okoli = useky.get(klic(Math.floor(p.x / 16), Math.floor(p.z / 16)))?.filter(u => !u.dvur);
    mobiliar(p, teren(p.x, p.z), okoli, bod, barva, profil);
    predmety.push({ druh: p.druh, od, do: body.length / 9 });
  }
  if(detail) for(const [x,z,y,h,,dx,dz] of dil(x0,z0).lampy || []){
    if(dx||dz)stozar(x,y,z,h,dx,dz,bod,barva);
    else lucerna(x,y,z,bod,barva,h);
  }
  if(detail) for(const s of dil(x0,z0).sloupy || []) kresliSloup(s,bod,barva);
  if(detail) for(const V of vjezdy) {
    const od=body.length/3;
    kresliVjezd(V,data.step,{bod,barva,teren,orez:orezBreh,rozdelPruh});
    vrstvy.push([od,body.length/3,1]);
    predmety.push({druh:'vjezd',povrch:V.povrch,foto:V.foto,od:od/3,do:body.length/9});
  }
  for (const cesta of cesty) {
    const { x, z, w, dx, dz, len } = cesta;
    // Horolezecká trasa a průchod dlážděným náměstím nepotřebují vlastní dlažbu.
    const most=cesta.trasa.niveleta;
    const schody=!most && cesta.podtrida==='steps' && stupne(teren(x,z),teren(x+dx,z+dz),len);
    if (!most && !schody && !cesta.trasa.chodnik && w < 3 && (typ(x + dx/2, z + dz/2) === 102 || teren(x, z) + data.waterLevel > profil.snih)) continue;
    const sypka=cesta.povrch==='unpaved' || cesta.trida==='track' && cesta.povrch!=='paved';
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
    const zebra=chodnik ? cesta.zebra : undefined, sikmo=most ? [] : zkoseni(cesta,navazuje);
    // Vjezdy na dvory sníží obrubník jen na své straně ulice.
    const vjezdyUlice=chodnik && !most ? (cesta.trasa.vjezdy?.[cesta.i] || []).map(V=>({t:V.s-cesta.posun,pul:V.pul,vlevo:V.vlevo})).filter(V=>V.t>-V.pul-1.3 && V.t<len+V.pul+1.3) : [];
    // Rozhodne jen pořadí při kreslení, skutečná výška zůstává stejná
    // pro pohyb, stíny i geometrii. Značení má přednost před vozovkou.
    function vrchol(t, odsazeni, u, v) {
      return [x + (dx*t + dz*odsazeni)/len, z + (dz*t - dx*odsazeni)/len, u, t + cesta.delka, v];
    }
    function poloz(p, odstin) {
      rozdelPruh(p, data.step, cast => {
        if(!most && orezBreh)cast=orezBreh(cast);
        function pridej([x, z, u, v, y]) {
          const h=most ? most[cesta.i-1]+(most[cesta.i]-most[cesta.i-1])*(v-cesta.delka)/len : teren(x,z);
          bod(x,h+y,z,odstin,u,v);
        }
        for (let i = 2; i < cast.length; i++) { pridej(cast[0]); pridej(cast[i - 1]); pridej(cast[i]); }
      });
    }
    // Pěšina ani polní cesta nekončí rovným řezem. Půlkruh zaplní i místo, kde se jich sejde víc.
    function zaobli(c, povrch) {
      const odBodu=body.length/3, volna=povrch<=-79, kraj=volna ? .42 : povrch===-3 ? .19 : Math.min(.4,w/32);
      for(const k of [0,1]) if(sikmo[k]===undefined) {
        const obvod=j=>{ const f=(j/6-.5)*Math.PI, s=Math.sin(f); return vrchol(k*len+(k-.5)*w*Math.cos(f),w/2*s,povrch+kraj*(volna ? 1 : s),.048); };
        for(let j=0;j<6;j++) poloz([vrchol(k*len,0,povrch,.048),obvod(j+1-k),obvod(j+k)],barva(c));
      }
      if(body.length/3>odBodu)vrstvy.push([odBodu,body.length/3,cesta.vrstva]);
    }
    function pruh(od, do_, c, h, povrch, kraj = h, nad = h===.061) {
      const odBodu=body.length/3;
      nakresliPruh(od,do_,c,h,povrch,kraj);
      if(body.length/3>odBodu)vrstvy.push([odBodu,body.length/3,cesta.vrstva+(nad?12:0)]);
    }
    function nakresliPruh(od, do_, c, h, povrch, kraj) {
      const odstin = barva(c);
      // Souvislou vozovku od obrubníku rozliší šířka pásu. I vozovka
      // může být dlažební a chodník naopak asfaltový.
      const vozovka=do_-od>=w-.01;
      const snizeni=!vozovka && Math.min(Math.abs(od),Math.abs(do_))>=w/2-.01 ? vjezdyUlice.filter(V=>V.vlevo===(od+do_>0)) : [];
      function kus(a,b) {
        if(!vozovka && (zebra!=null || snizeni.length)) {
          const body=[a,b];
          if(zebra!=null)body.push(zebra-2.8,zebra-1.42,zebra+1.42,zebra+2.8);
          for(const V of snizeni)body.push(V.t-V.pul-1.24,V.t-V.pul,V.t+V.pul,V.t+V.pul+1.24);
          const meze=body.filter(v=>v>=a && v<=b).sort((a,b)=>a-b);
          for(let i=1;i<meze.length;i++) if(meze[i]-meze[i-1]>.005 &&
            !(povrch===-5 && zebra!=null && meze[i-1]>=zebra-2.8 && meze[i]<=zebra+2.8)) castPruhu(meze[i-1],meze[i]);
        } else castPruhu(a,b);
      }
      function castPruhu(a,b){
        const vyska=(t,y)=>{
          if(vozovka)return y;
          if(zebra!=null)y=obruba(t,zebra,y);
          for(const V of snizeni)y=obruba(t,V.t,y,V.pul);
          return y;
        };
        // Pěšina nemá u kraje silniční vpusti, jejich pás proto vynechá.
        const sirka = povrch === -3 ? cesta.trida === 'path' ? .19 : .25 : povrch === -4 ? Math.min(.39,Math.abs(do_-od)/32) : povrch<=-79 ? .42 : povrch<=-76 ? Math.min(.42,Math.abs(do_-od)/32) : 0;
        // Krajní kus se seřízne podle sousedního úseku. V krátkém ostrém ohybu by se rohy překřížily.
        const odkud = s => a <= 0 && sikmo[0] !== undefined ? s*sikmo[0] - .01 : a;
        const kam = s => b >= len - 1e-6 && sikmo[1] !== undefined ? len + s*sikmo[1] + .01 : b;
        const zkosit = Math.min(kam(od) - odkud(od), kam(do_) - odkud(do_)) > .05;
        const [a1, a2, b1, b2] = zkosit ? [odkud(od), odkud(do_), kam(od), kam(do_)] : [a, a, b, b];
        poloz([vrchol(a1, od, povrch - sirka, vyska(a1,h)), vrchol(b1, od, povrch - sirka, vyska(b1,h)),
          vrchol(b2, do_, povrch + sirka, vyska(b2,kraj)), vrchol(a2, do_, povrch + sirka, vyska(a2,kraj))], odstin);
      }
      if(most) return kus(-.09,len+.09);
      if (vozovka || !chodnik && h !== .061) return kus(-.14, len + .14);
      // Na křižovatkách přerušíme obrubník, dlažbu i podélnou čáru, tu i v úzké ulici bez chodníku.
      const n = Math.ceil(len / 1.8);
      const k = h===.061 ? (od+do_)*.5/len : Math.sign(od) * (w / 2 + .55) / len;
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
    const r = w / 2, dlazba = profil.zpevneni.chodnikBarva;
    const vychozi=cesta.trasa.chodnik?dlazba:cesta.trasa.zavesy ? 0xaaa79c : sypka ? profil.hlina : cesta.trida==='path' && w>=3 ? 0xb7a78e : cesta.podtrida==='cycleway' ? 0x995344 : w<3 ? 0xc9baa4 : 0x686a6b;
    const barvaMistni=paleta.length && !sypka && !most && !cesta.trasa.dlazdeni && !cesta.trasa.chodnik && cesta.podtrida!=='cycleway' ?
      barvaPobliz(paleta,x+dx/2,z+dz/2,'vozovka',vychozi):vychozi;
    let [vzor,barvaCesty]=barvaUlice(cesta.trasa.dlazdeni,barvaMistni,(w<3 || cesta.trida==='path') && !sypka ? -4 : -3);
    if(cesta.trasa.odhadPovrchu) barvaCesty=mistniPuda(barvaCesty,profil.hlina,{dirt:.85,compacted:.45}[cesta.trasa.dlazdeni] ?? .25);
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
      pruh(-r+.095,r-.095,barvaCesty,.115,vzor);
      for(const s of [-1,1]) pruh((r-.095)*s,r*s,0xaaa79c,.115,-1,.026);
    }else{
      // Mezi vyjetými kolejemi hliněné polní cesty roste tráva.
      const mezi=cesta.trida==='track' && vzor===-80 && w>2.2 && w<3.8 && cesta.trasa.dlazdeni!=='sand' && [10,20,30,40,41,90].includes(typ(x+dx/2,z+dz/2)) ? .3 : 0;
      if(mezi) for(const s of [-1,1]) pruh(Math.min(s*r,s*mezi),Math.max(s*r,s*mezi),barvaCesty,.048,vzor);
      else pruh(-r,r,barvaCesty,.048,vzor);
      // Dlažba by na cizí pěšině ležela jako jazyk s jiným směrem kamenů, ta zůstane rovná.
      if(detail && !most && (sypka || cesta.trida==='path' && vzor===-3)) zaobli(barvaCesty,vzor);
    }
    if(zebra!=null){
      const odCary=body.length/3;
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
      vrstvy.push([odCary,body.length/3,cesta.vrstva+12]);
    }
    if (chodnik) {
      const [vlevo,vpravo]=cesta.trasa.kraje?.[cesta.i]||[1.53,1.53], t=cesta.trasa;
      const [bo,ko]=obrubnik(stat,t.trida,losCtvrti(t)), slepi=[vlevo,vpravo].map(s=>detail && s && !most && zebra==null ? vodiciPas(stat,t.trida,s) : 0);
      if(vpravo) {
        const [k,c]=barvaUlice(cesta.trasa.chodnikPovrch?.[1],dlazba,-4);
        pruh(-r-vpravo,-r-.16,c,.145,k,.17);
        pruh(-r-.16,-r,bo,.18,ko,.05);
        if(slepi[1]) pruh(-r-slepi[1]-.15,-r-slepi[1]+.15,ZLUTY_PAS,.163,-1,.166,true);
        pruh(-r-vpravo-.09,-r-vpravo,0x928d82,.015,-1,.145);
      }
      if(vlevo) {
        const [k,c]=barvaUlice(cesta.trasa.chodnikPovrch?.[0],dlazba,-4);
        pruh(r+.16,r+vlevo,c,.17,k,.145);
        pruh(r,r+.16,bo,.05,ko,.18);
        if(slepi[0]) pruh(r+slepi[0]-.15,r+slepi[0]+.15,ZLUTY_PAS,.166,-1,.163,true);
        pruh(r+vlevo,r+vlevo+.09,0x928d82,.145,-1,.015);
      }
      for(const [a,b,c,k] of znaceniVozovky(t,w,stat,[vlevo,vpravo])) pruh(a,b,c,.061,k);
    } else if(detail && !most && !sypka && w<5) for(const [a,b,c,k] of znaceniVozovky(cesta.trasa,w,stat)) pruh(a,b,c,.061,k);
    const pas=cesta.trasa.delici?.[cesta.i];
    if(detail && !most && pas && pas.mezera>.42 && !sypka){
      // Úzký dělicí pás. Mezeru u souběžných jednosměrek nepovažujeme
      // za chodník. Na dlažbě nebo u vyznačeného přechodu zachováme povrch.
      const s=pas.str===0?1:-1;
      const stred=(r+pas.mezera*.5)*s;
      const a=x+dx*.5+dz*stred/len, b=z+dz*.5-dx*stred/len;
      const q=typ(a,b);
      const n=(data.size**2-1)/2+Math.round(a/data.step)+data.size*Math.round(b/data.step);
      const rgb=data.rgb?.[n], g=rgb>>8&255;
      const zelen=[10,20,30].includes(q)||q===50 && rgb && g>(rgb>>16)*1.03 && g>(rgb&255)*1.09;
      if(pas.mezera>1.3 && zelen && zebra==null)pruh((r+.11)*s,stred,0x7b8548,.025,-1);
      pruh(r*s,(r+.12)*s,0xb7b3a5,.06,-1,.098);
    }
    if (most) oznacMost();
  }
  // Stabilní pořadí kandidátů drží stejné stromy při přepnutí detailu.
  const rng = generator([puvod, a + 4 * mrizka[0], b + 4 * mrizka[1]]);
  const sucho = profil.pas === 'sucho', zima = profil.pas === 'tundra', {vyska:vzrust,podil:podilKeru}=vzrustKeru(profil);
  const mez = (profil.pas === 'savana' ? .06 : profil.pas === 'tropy' ? .19 : .024);
  // Výška běžného modelu nad zemí po zapuštění paty kmene.
  const vysky = {prales:16.5,listnac:11.9,briza:13.6,akacie:7.1,oliva:5.6,ker:1.9,
    borovice:10.4,smrk:12.1,cypris:9.5,palma:12.5,baobab:10.8};
  const misto = rozestupy();
  if(porost && stejneDruhy(porost,profil)) prevzate.set(klic(a,b),porost);
  // Celý převzatý díl už nic nepotřebuje, k základním stromům se zblízka doplní zbytek.
  const prevzaty=prevzate.get(klic(a,b)), cely=prevzaty && (prevzaty.detail || !detail);
  const fotoStromy=prevzaty ? undefined : vlozZFotky(dil(x0,z0),profil,stromy,misto,mimoVjezd,teren);
  const modely = profil.stromy.map(druh => vysky[druh]);
  for(const [k,druh] of Object.entries(profil.dalsiStromy))modely[k]=vysky[druh];
  let zakladnich=prevzaty ? vysadPrevzaty(prevzaty,detail,{teren,strecha,stromy,rostliny:byliny,
    misto:cely ? undefined : (x,z,s,druh)=>misto(x,z,omez(s*modely[druh]*(typ(x,z)===10?.114:.2),1.83,4.12))}) : 0;
  const alej=prevzaty ? null : dil(x0,z0).aleje;
  if(alej)for(let i=0;i<alej.length;i+=7) {
    const breh=naBreh(voda,alej[i],alej[i+2]);
    if(!breh)continue;
    const [x,z]=mimoVjezd(...breh),h=teren(x,z),vyska=alej[i+3],druh=alej[i+5];
    const s=vyska/modely[druh];
    if(misto(x,z,omez(vyska*.25,2.75,4.2)))stromy.push(x,h-.27*s,z,s,alej[i+4],druh,alej[i+6]);
  }
  // Úzké koruny na promenádě mohou ležet přesně mezi body základní
  // sítě. Doplňková síť má vlastní posloupnost shodnou v obou detailech.
  const pas=!prevzaty && profil.palmy && data.koruna && data.pasBrehu &&
    data.pasBrehu.d[(data.size**2-1)/2+Math.round((x0+DIL/2)/data.step)+
      data.size*Math.round((z0+DIL/2)/data.step)]<355;
  const navic=pas?generator([puvod,a+4*mrizka[0],b+4*mrizka[1],'breh']):null;
  for (let i = pas?-900:0; i < (cely ? 0 : detail ? 900 : 486); i++) {
    const nahoda=i<0?navic:rng;
    const rx = nahoda(), rz = nahoda();
    if(prevzaty && i<486) { for(let n=0;n<5;n++) nahoda(); continue; }
    if(!prevzaty && i===486) zakladnich=stromy.length/7;
    // Řádky sadů drží rozestup přes hranice dílů. Prvních 486 bodů
    // z této permutace rovnoměrně pokryje i vzdálenou dlaždici.
    const j = ((i+900) * 337) % 900;
    const kraj=i<0?.045:.35;
    const xs = x0 + (j % 30 + kraj + .3 * rx) * DIL / 30;
    const zs = z0 + (Math.floor(j / 30) + kraj + .3 * rz) * DIL / 30;
    if(i<0){
      const k=(data.size**2-1)/2+Math.round(xs/data.step)+data.size*Math.round(zs/data.step);
      if(data.pasBrehu.d[k]>192 || ![30,50,101].includes(typ(xs,zs)))continue;
    }
    const sad = profil.sady && typ(xs, zs) === 41;
    const lesni = typ(xs, zs) === 10;
    // Mřížka hlídá mezery mezi kmeny. Při větší hustotě se řady
    // lokálně ohýbají, sad drží rozestup pěstitelů.
    let x = sad || i<0 ? xs : xs + (rx-.5)*3.1 + 1.35*Math.sin(.124*(zs+data.posunSveta[1]));
    let z = sad || i<0 ? zs : zs + (rz-.5)*3.1 + 1.35*Math.sin(.22*(xs+data.posunSveta[0]));
    if(!sad && !lesni && data.koruna) [x,z]=vyberKmen(x,z,x0,z0,data.koruna,typ,teren,strecha,uCesty);
    // Mangrovy rostou přímo ve vodě, ostatní stromy na břehu.
    const breh=typ(x,z)===95 ? [x,z] : naBreh(voda,x,z);
    if(breh) [x,z]=breh;
    const h = teren(x, z), t = typ(x, z);
    // Stejný počet odběrů náhody i při oříznutí cesty nebo lokálním zákazu stromů.
    const vyber = nahoda(), velikost = .56 + nahoda() * .78, otoceni = nahoda() * 6.28, druh = nahoda(), barva = nahoda();
    const nadMorem = h + data.waterLevel;
    const bunka = (data.size ** 2 - 1) / 2 + Math.round(z/data.step)*data.size + Math.round(x/data.step);
    const u = data.uziti?.[bunka];
    const park=u===PARK || u===ZAHRADA;
    const prales = (profil.prales || profil.dalsiStromy[6] && (t===95 || data.koruna?.(x,z)>=13)) && (t===10 || t===95);
    const presna = data.koruna?.(x,z);
    if (presna === 0 || t===80 || !breh || obsazeno?.(x,z) || i<0 && !(presna>=3)) continue;
    const koruna = presna ?? (data.koruny?.[bunka] || 0);
    const vzd=data.pasBrehu?.d[bunka]??Infinity;
    const palmy=podilPalem(profil,vzd,t,u,nadMorem,koruna);
    let hustota = sad ? .82 : t === 10 || t === 95 ? .92 - .023*Math.max(0,koruna-14) :
      t === 20 || t === 90 ? .21 : t === 40 && data.meta?.worldcover ? .0014 :
      t === 30 ? (data.meta?.worldcover && !park ? .025 : .063) :
      t === 50 || t === 40 ? .026 : t ? 0 : sucho || zima ? .007 : mez;
    const naPisku=t===101 && palmy>0 && korunaNaPlazi(x,z,vzd,presna,data.koruna);
    hustota=cetnost(naPisku?50:t,u,presna,sad,hustota,data.koruna,x,z);
    if((t===30 || t===50) && presna>=3 && data.nalet[bunka]>85)
      hustota=Math.max(hustota,.55+.32*data.nalet[bunka]/255);
    if(prales && presna>=3)hustota=Math.max(hustota,.81);
    if(palmy && (t===30 || t===50 || t===10)){
      if(presna>=3)hustota=Math.min(.99,hustota*1.35);
      else if(presna==null && t!==10 && u!==LOUKA)hustota=Math.max(hustota,.22*palmy);
    }
    if (presna == null && (t===30 || t===50) && profil.ulicniZelen) {
      let vaha=0, listy=0;
      for(const bod of profil.ulicniZelen){
        const sila = Math.max(0,1-Math.hypot(x-bod.x,z-bod.z)/100);
        vaha+=sila;
        listy+=sila*bod.podil;
      }
      if(vaha>.1) hustota*=1+Math.min(1,vaha)*omez((listy/vaha-.14)*1.8,-.25,.48);
    }
    if (vyber >= hustota || h < (sad || lesni || t===95 || presna>=3 ? .18 : .61) || nadMorem >= profil.hranice && t !== 10 && !(presna >= 3) || profil.pas === 'led') continue;
    if (Math.hypot(teren(x + 2, z) - h, teren(x, z + 2) - h) > 2.35 || strecha(x, z) > h) continue;
    // Na římse uprostřed skalní stěny vzrostlý strom nestojí.
    if (Math.hypot(teren(x + 8, z) - teren(x - 8, z), teren(x, z + 8) - teren(x, z - 8)) > 20) continue;
    if (vPlose(data.bezStromu,x,z)) continue;
    // Okolo místa přistání necháme průchod i průhled k jezeru.
    const sx = x - data.spawn[0], sz = z - data.spawn[1];
    // Kdo se přišel podívat na stavbu, nesmí mít korunu přímo nad kamerou.
    const mytina = data.start && !sad ? 3 + .28 * koruna : 0;
    if (sx * sx + sz * sz < Math.max(sad ? 6 : profil.pas==='tropy' ? 23 : 12,koruna*koruna*(profil.pas==='tropy' ? .114 : .066),mytina*mytina) || (lokalita === 'naivasha' && sx < 0 && sx > -48 && Math.abs(sz + sx * .7) < 14)) continue;
    if (profil.pas==='tropy' && koruna>4 && sx*sx+sz*sz<260) {
      // Na prudkém svahu může i vysoká koruna začínat u očí příchozího.
      const spad=teren(...data.spawn)-h;
      if(spad>koruna*.12 && spad<koruna && Math.hypot(sx,sz)<2.9+koruna*.51) continue;
    }
    if (uCesty(x, z, sad ? .91 : 1.63)) continue;
    if(!lesni && [-1.4,1.4].some(d=>strecha(x+d,z)>h+1 || strecha(x,z+d)>h+1)) continue;
    const polomer = sad ? 2.45 : omez((koruna || 12)*(lesni?.114:palmy>.25?.155:.20), 1.83, 4.12);
    if(vynechZFotky(data,x,z)||!misto(x,z,polomer)) continue;
    const vlhko = t === 90 || t === 95 || h < 8;
    const podil = sad ? (sucho && profil.stromy[1]==='palma' && Math.abs(data.origin[1]) < 36 && nadMorem < 900 ? .91 : 0) :
      profil.podilDruhe ??
      (sucho ? (vlhko && t ? .53 : .01) : zima ? .04 :
      prales ? (nadMorem>1150?.017:t===95?.34:.125) :
      profil.pas === 'tropy' ? (nadMorem > 300 ? 0 : profil.region === 'monzun' ? .66 : vlhko ? .55 : .13) :
      park && (t === 30 || u===PARK || u===LOUKA) ? .02 : profil.pas === 'mirne' ? omez(.14 + nadMorem / 1650, .14, .88) : .24);
    let varianta = druhKoruny(druh < podil ? 1 : 0,koruna,modely,profil.stromy);
    if(!sad && profil.palmy && vzd<540 && nadMorem<165) {
      if(druh<palmy)varianta=profil.stromy[1]==='palma'?1:4;
      else if(profil.dalsiStromy[8] && (t===50 || park || naPisku) &&
        (profil.stromy[varianta]==='cypris' || koruna>10))varianta=8;
      else if(profil.stromy[varianta]==='smrk' && profil.stromy[0]==='listnac')varianta=0;
    }else if(!sad && profil.palmyMesta && koruna<24 && (t===50 || u===BYDLENI || u===ZAHRADA || u===PARK) && (barva*7.7+druh*3.3)%1<profil.palmyMesta)
      varianta=profil.stromy[1]==='palma'?1:4;
    // Baobab stojí v krajině sám, ne v zapojeném lese.
    if(profil.baobaby && !sad && !lesni && koruna>8 && barva<profil.baobaby)varianta=19;
    if(prales && varianta===0 && barva<.39 && (!koruna || koruna>10))varianta=6;
    let meritko = koruna ? omez(koruna*(presna ? .98+.022*velikost : .82+.18*velikost)/modely[varianta], .23, 2.25) :
      sad ? (sucho && druh < podil ? .58 + velikost * .78 : .4 + velikost * .29) :
      velikost * (t === 20 || zima ? .48 : t === 50 ? .81 : t === 10 ? 1.095 : 1);
    if(!koruna && !sad && profil.stromy[varianta]==='ker') meritko*=vzrust;
    if(sad && profil.pas==='mirne'){
      varianta=3;
      meritko=koruna ? omez(koruna/4.85,.56,1.56) : .59+velikost*.37;
    }
    if(prales){
      if(varianta===1 && !presna) meritko=omez(.45+.57*velikost,.58,meritko);
      else if(!koruna) meritko=.62+velikost*.95;
      // K hornímu patru přidáváme menší stromy ve stínu koruny.
      if((varianta===0 || varianta===6) && meritko>.86){
        if(detail)mladiny.push(x,z,polomer,barva,otoceni,druh);
        // Doplňky jsou žádané jen u nejbližších kmenů.
        if(detail && barva<.74) byliny.push(x,h,z,meritko,otoceni,varianta===6?10:11,druh);
      }
    }
    // Smrk má větve až u země. Kamera za zády hráče by se ocitla mezi nimi.
    if(profil.stromy[varianta]==='smrk' && Math.hypot(sx,sz)<4.6+.22*meritko*modely[varianta]) continue;
    stromy.push(x, h - .27 * meritko, z, meritko, otoceni, varianta, barva);
    if(detail && !sucho && (lesni || t===95)) {
      const px=x+Math.sin(otoceni)*1.5,pz=z+Math.cos(otoceni)*1.5;
      if(!uCesty(px,pz,1.55) && strecha(px,pz)<=teren(px,pz))
        byliny.push(px,teren(px,pz),pz,.56+velikost*.55,otoceni,druh<.055 ? 6 : druh<.44 ? 7 : 4,barva);
    }
  }
  if(!prevzaty && !detail) zakladnich=stromy.length/7;
  // U vzrostlého stromu přesahuje rozestup i čtyři metry. Pevný
  // posun 3,3 m by vyloučil všechny semenáče právě v nejvyšším lese.
  // Nejprve osadíme dospělé kmeny, aby mlází nezměnilo vzdálenou vrstvu.
  for(let i=0;i<mladiny.length;i+=6) {
    const x=mladiny[i],z=mladiny[i+1],od=mladiny[i+2]+1.2,f=mladiny[i+3];
    for(let j=0;j<3;j++){
      const u=mladiny[i+4]+j*2.39,r=od+1.46*(j%2);
      const px=x+Math.sin(u)*r,pz=z+Math.cos(u)*r,h=teren(px,pz);
      if(px<x0 || px>=x0+DIL || pz<z0 || pz>=z0+DIL ||
         h<.2 || typ(px,pz)!==10 || Math.hypot(px-data.spawn[0],pz-data.spawn[1])<4.2 ||
         uCesty(px,pz,1.6) || strecha(px,pz)>h || obsazeno?.(px,pz) || vynechZFotky(data,px,pz) ||
         vPlose(data.bezStromu,px,pz) || !misto(px,pz,1.02))continue;
      const vel=.24+.36*f, list=mladiny[i+5];
      stromy.push(px,h-.27*vel,pz,vel,u+1.61,list<.38?1:0,1-f);
      if(f<.78)break;
    }
  }
  if(detail && !cely && profil.dalsiStromy[20]) {
    // Vysoký keř je i široký, do ulice nesmí přerůst.
    const volno=(x,z,v=.5)=>teren(x,z)>.2 && !(voda?.(x,z)>.1) && !uCesty(x,z,.3+.5*v) && !obsazeno?.(x,z) && !vPlose(data.bezStromu,x,z) && data.uziti?.[
      (data.size**2-1)/2+Math.round(z/data.step)*data.size+Math.round(x/data.step)]!==HRISTE;
    const zelene=(x,z)=>volno(x,z) && [10,20,30,41,50].includes(typ(x,z)) && strecha(x,z)<=teren(x,z);
    // Záhon s okrasným keřem patří do obce, do zahrady nebo k domu. Jinde keř roste z trávy.
    const uDomu=[7,15].flatMap(r=>[0,1,2,3,4,5,6,7].map(k=>[r*Math.cos(k*.785),r*Math.sin(k*.785)]));
    const divoky=(x,z)=>typ(x,z)!==50 && ![BYDLENI,ZAHRADA,PARK,HRISTE].includes(data.uziti?.[
      (data.size**2-1)/2+Math.round(z/data.step)*data.size+Math.round(x/data.step)]) &&
      !uDomu.some(([a,b])=>strecha(x+a,z+b)>teren(x+a,z+b)+1.5);
    for(const [kere,ok] of [[data.kere?.get(klic(a,b)) || [],volno],[zahonyUDomu(dil(x0,z0).domy,{ker:data.nizkaZelen,teren,volno:zelene}),()=>true]])
      for(let i=0;i<kere.length;i+=5) {
        const x=kere[i], z=kere[i+1], v=kere[i+2];
        if(!ok(x,z,v) || Math.hypot(x-data.spawn[0],z-data.spawn[1])<3.2 || vynechZFotky(data,x,z)) continue;
        stromy.push(x,teren(x,z)-.05,z,v/1.32,(kere[i+4]*97)%6.283,profil.dalsiStromy[22] && divoky(x,z) ? 22 : kere[i+3],kere[i+4]);
      }
  }
  // Kameny, křoví, kapradí a houby. Trávu, plodiny na poli a květiny na louce
  // osadí grafická karta podle mapy porostu, viz mapa-travy.js.
  if (detail && !cely && profil.pas !== 'led') {
    const pocet=profil.prales?107:96, snezna=dolniSnih(data.origin[1])-data.waterLevel;
    for (let i=0; i<pocet*pocet; i++) {
      const rx=rng(), rz=rng();
      const x = x0 + (i%pocet + rx)*DIL/pocet, z = z0 + (Math.floor(i/pocet) + rz)*DIL/pocet;
      const t = typ(x,z), h = teren(x,z);
      const velikost = .64 + rng()*.82, otoceni = rng()*6.28, barva = rng();
      const k=Math.round(x/data.step)+Math.round(z/data.step)*data.size+(data.size**2-1)/2;
      const u=data.uziti?.[k];
      if ((t===60 || t===101 || t===20) && barva<.13 && h>.14 && !uCesty(x,z,.3) && strecha(x,z)<=h && !(h<snezna && bilaZeme(data.rgb?.[k],t)>.5))
        byliny.push(x,h,z,t===101?.41:.52+velikost,otoceni,5,velikost*.69);
      const nalet=data.nalet[k]/255;
      if (!(t===50 && nalet>.25) && ![10,20,30,40,90,95,41].includes(t) || h < .24 || h > profil.snihNadHladinou || t!==90 && t!==95 && voda?.(x,z)>.08) continue;
      if (sucho && t !== 40 && t !== 90) continue;
      if(u===HRISTE) continue;
      if (obsazeno?.(x,z) || uCesty(x,z,1.9) || strecha(x,z)>h || vPlose(data.bezStromu,x,z)) continue;
      if (Math.abs(teren(x+1,z)-h)>.51 || Math.abs(teren(x,z+1)-h)>.51) continue;
      const les=t===10 || t===95;
      const shluk=shluky(x+profil.posun[0],z+profil.posun[1]);
      const odStartu=(x-data.spawn[0])**2+(z-data.spawn[1])**2;
      const stin=les && (profil.prales || profil.dalsiStromy[6] && (t===95 || data.koruna?.(x,z)>=13));
      // V poušti rostou keře řídce a zůstávají nízké, nad hranicí lesa jen kleč.
      const nadLesem=omez((h+data.waterLevel-profil.hranice)/260,0,1);
      const krovi=(t===20?(profil.pas==='sucho'?.3:.65):t===90?.37:stin?.48:les?.18:nalet*.74)*podilKeru*(1-nadLesem);
      if(krovi && profil.dalsiStromy[5] && !(voda?.(x,z)>.1) && barva<krovi*(.18+shluk*1.56) && odStartu>12 && !vynechZFotky(data,x,z)) {
        const s=(.34+.62*shluk)*velikost*(t===20?(profil.pas==='sucho'?.9:1.39):stin?1.27:1+.45*nalet)*vzrust*(nadLesem?.42:1);
        stromy.push(x,h-.16*s,z,s,otoceni,5,.64*rx+.28*rz);
      }
      if(stin){
        const druh=barva<.16 ? 12 : barva<.27 ? 9 : barva<.46 ? 8 : barva<.74 ? 15 : 4;
        const mirka=(.52+1.09*shluk)*velikost*(odStartu<9?.52:1);
        byliny.push(x,h,z,mirka,otoceni,druh,barva);
        if(druh!==12 && shluk>.22) byliny.push(x+.6,teren(x+.6,z+.53),z+.53,.82*mirka,otoceni+1.1,12,1-barva);
        if(shluk>.4 && rx>.29) byliny.push(x-.44,teren(x-.44,z-.71),z-.71,.78*mirka,otoceni+2,rz>.4?15:4,1-barva);
      }else if(les){
        const druh=barva<.037 ? 6 : barva<.13 ? 5 : barva<.31 ? 7 : 4;
        byliny.push(x,h,z,velikost*(druh===4 ? 1.53 : 1),otoceni,druh,barva);
        if(shluk>.36 && rx>.31) byliny.push(x+.51,teren(x+.51,z-.46),z-.46,velikost*.86,otoceni+.75,16,1-barva);
      }else if((t===20 || t===90) && barva<.032) byliny.push(x,h,z,velikost,otoceni,5,barva);
    }
  }
  // Ploty se kreslí až po všem ostatním, na konci zůstanou ty, kterými prosvítá slunce.
  const plotyVDilu = [...zMapy.kusy, ...kusyPlotu];
  const prosvita = plotyVDilu.length ? kresliPloty(plotyVDilu, detail, { bod, barva, predmety, pozice:() => body.length / 9, nater:naterPlotu, stat,
    udaj:(k, m) => { udajePlotu = k === undefined ? null : [k, m]; } }) : body.length / 9;
  const geo = new BufferGeometry();
  const pozice = new Float32Array(body), barvy = new Float32Array(odstiny), souradnice = new Float32Array(uv);
  geo.setAttribute('position', new BufferAttribute(pozice, 3));
  geo.computeVertexNormals();
  const normaly = geo.attributes.normal.array;
  uhladOblouky(pozice,normaly,oble);
  const les = new Float32Array(stromy), detailZeme=new Float32Array(byliny);
  const poradi=new Uint8Array(pozice.length/3);
  for(const [od,do_,vrstva] of vrstvy)poradi.fill(vrstva,od,do_);
  const trava=detail ? travaDilu(a,b,voda) : null;
  const plotyDilu = kolizePozemku([...zMapy.kusy.filter(q => !q.zMapy), ...kusyPlotu]);
  // Auta na dvorech a snížené obrubníky pro hlavní vlákno.
  const dvory = { vjezdy:Float32Array.from(vjezdy.flatMap(udajeVjezdu)),
    auta:Float32Array.from(vjezdy.flatMap(V => V.auta)) };
  const mira=miraSten(pozice,souradnice,poradi,balkony), svatyne=postavSvatyne(Jadro,domy,detail,{px,pz});
  postMessage({ druh: 'dil', poradi: mira, naklon: Int16Array.from(naklon), id: klic(a, b), detail, body: pozice, barvy, normaly, uv: souradnice, les, zakladnich, fotoStromy, detailZeme, predmety, svatyne, trava, ploty:plotyDilu, dvory, prosvita },
    [plotyDilu.buffer, dvory.vjezdy.buffer, dvory.auta.buffer, ...(trava ? [trava.mapa.buffer] : []), ...(svatyne ? [svatyne.pozice.buffer,svatyne.normaly.buffer,svatyne.barvy.buffer,svatyne.vzor.buffer] : []), mira.buffer, pozice.buffer, barvy.buffer, normaly.buffer, souradnice.buffer, les.buffer, detailZeme.buffer]);
}

// Neobvyklá data v jednom dílu nesmějí zastavit celou krajinu. Díl zůstane prázdný a ostatní se dokreslí.
function dilNeboPrazdny(z) {
  try { vytvorDil(z.x, z.z, z.detail, z.px, z.pz, z.porost); }
  catch (e) {
    const n = () => new Float32Array();
    postMessage({ druh:'dil', id:klic(z.x, z.z), detail:z.detail, body:n(), les:n(), detailZeme:n(), ploty:n(), zakladnich:0, predmety:[], prosvita:0, vada:String(e.stack || e) });
  }
}

// Při první návštěvě zachováme výšku budov a polohu kmenů, o které
// se hráč už může opírat. Zpřesníme povrch a tvar korun. Změny kolizí
// se promítnou až do příštího přistání z hotové rekonstrukce.
function upresniOkoli(q,domy){
  const sn=profil.snimky,mereni=q.mereni,obnovit=new Set(),zmeny=[];
  const oznac=(x,z)=>obnovit.add(klic(Math.floor(x/DIL),Math.floor(z/DIL)));
  const index=new Map(),budovy=new Map(data.buildings.map(b=>[b.p,b]));
  for(const [i,d] of domy.entries()){
    if(d.x0>220||d.z0>220||d.x1< -220||d.z1< -220)continue;
    const k=pudorys(d.p);
    index.set(k,index.has(k)?null:i);
  }
  for(const s of mereni.domy){
    const i=index.get(pudorys(s.p));
    if(i==null)continue;
    const d=domy[i],b=budovy.get(d.p);
    if(!b||b.kamen||b.spodek||b.zvoniceLod||b.zvoniceVez)continue;
    const fotosteny=lepsiSteny(d.fotosteny,s.steny);
    if(!fotosteny)continue;
    const navrh={...d};
    obnovSteny(navrh,{...b,fotosteny,fotoPatra:undefined});
    if(navrh.fotosteny===d.fotosteny)continue;
    const zmena={fotosteny:navrh.fotosteny,pruceli:navrh.pruceli};
    Object.assign(d,zmena);
    zmeny.push([i,zmena]);oznac((d.x0+d.x1)/2,(d.z0+d.z1)/2);
  }
  const f=sn.fotovegetace;
  let koruny=0;
  for(const b of f?.objekty||[]){
    if(b.delka)continue;
    const shoda=mereni.porost.filter(a=>a.koruna3d && a.druh===b.druh &&
      Math.hypot(a.x-b.x,a.z-b.z)<Math.min(1.75,b.polomer*.64) &&
      a.zdroje.some(id=>b.zdroje.includes(id)) && a.jistota>=b.jistota-.02);
    if(shoda.length!==1)continue;
    const a=shoda[0];
    if(Math.abs(b.vyska-a.vyska)>.3*b.vyska||Math.abs(b.polomer-a.polomer)>.35*b.polomer)continue;
    if(b.koruna3d && b.koruna3d.hd>=a.koruna3d.hd && a.jistota<=b.jistota)continue;
    Object.assign(b,{koruna3d:a.koruna3d,objem:a.objem,polomer:a.polomer,od:a.od,vyska:a.vyska,zdroje:a.zdroje,jistota:a.jistota});
    koruny++;oznac(b.x,b.z);
  }
  if(koruny)souhrnPorostu(f,f.objekty);
  if(zmeny.length)sn.fotodomy=souhrnDomu(domy.filter(d=>d.fotosteny?.length));
  if(obnovit.size)sn.prameny=[...new Map([...(sn.prameny||[]),...mereni.prameny].map(p=>[p.id,p])).values()];
  sn.pozadi={steny:zmeny.length,koruny,pocet:mereni.prameny.length};
  postMessage({druh:'upresneni',snimky:sn,zmeny,obnovit:[...obnovit],zaznam:q});
}

function vypocetNaPozadi(podklady,domy){
  let w;
  try{
    const url=new URL('./foto-pozadi.js',import.meta.url);
    url.search=new URL(import.meta.url).search;
    w=new Worker(url,{type:'module'});
    w.onerror=e=>{e.preventDefault();w.terminate()};
    w.onmessage=({data:q})=>{
      w.terminate();
      if(q)upresniOkoli(q,domy);
    };
    w.postMessage(podklady);
  }catch{w?.terminate()}
}

self.onmessage = async ({ data: zprava }) => {
  try {
    if (zprava.druh === 'dil') return dilNeboPrazdny(zprava);
    lokalita = zprava.id;
    let vrstvy;
    const web = zprava.internet && globalThis.navigator?.onLine !== false;
    const onlineRezim = lokalita === 'online';
    let zaklad;
    if (onlineRezim) {
      const { online } = await import('./online.js?v=0e2abc97');
      vrstvy = atlas();
      zaklad = online(zprava.bod, zprava.internet, zprava.soused);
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
    const domy = pripojeno && onlineRezim ? podrobneDomy(bod,zprava.pruzkumPMTiles===true,vrstvy,zprava) : null;
    const rgb = druzice(r);
    const pomalu = globalThis.navigator?.connection?.saveData;
    const arealy = onlineRezim && pripojeno && !pomalu ? podrobneArealy(bod,vrstvy,zprava.okraje!==false,zprava.soused) : null;
    const zdi = onlineRezim && pripojeno ? zdiMapy(bod).catch(()=>{}) : null;
    const stavby = onlineRezim && pripojeno ? stavbyMapy(bod).catch(()=>{}) : null;
    const letecky = pripojeno && onlineRezim && !pomalu ? ortofoto(bod,zprava.soused ? 6000 : 3100) : null;
    const archivFoto = onlineRezim && pripojeno && !pomalu ? nactiDlazdici(bod) : null;
    const pamet=pripojeno && onlineRezim && !pomalu && zprava.fotoPamet;
    const pozadi=pripojeno && onlineRezim && !pomalu && !zprava.uspora &&
      !zprava.soused && typeof Worker==='function' && typeof structuredClone==='function' &&
      (globalThis.navigator?.deviceMemory??8)>=4;
    const ulice = pomalu || pamet ? null : pruzkum(r,bod,zprava.uspora,pozadi);
    const zastavba = pripojeno && !pomalu ? vyskyDomu(bod) : null;
    // Kolik střech vidí družice. V zemích s domy z katastru se na to neptáme.
    const stat = onlineRezim && pripojeno && !pomalu ? statMista(bod,vrstvy) : null;
    const strechy = stat?.then(s=>uplnaMapa(s?.id) ? undefined : podilStrech(bod,1290)).catch(()=>{});
    const jemne = pripojeno && !onlineRezim ? podrobnosti(bod,false,true) : null;
    const hory = pripojeno && !onlineRezim && !pomalu ?
      import('./online.js?v=0e2abc97').then(async m=>{await m.dohled(data); m.srovnejMore(data);}).catch(()=>{}) : null;
    const obyvatele = pripojeno && !pomalu ? obyvatelstvo(bod) : null;
    const pokryvZeme = pripojeno && !pomalu ? predemPokryv(bod) : null;
    let parkuje;
    if (onlineRezim) {
      data = await zaklad;
      // Letadla na snímku hledají vedlejší vlákna, zatímco se staví město.
      if (data.letiste) parkuje = letecky?.then(q=>prohledejSnimek(data,q?.obraz,zprava.uspora)).catch(()=>null);
      vrstvy = await vrstvy;
    }
    const info = data.meta || {};
    let fota, letni = false;
    if (!info.zaloha && pripojeno) {
      // U připravených výprav zachováme původní půdorysy, trasy i místo startu.
      const vegetace = onlineRezim ? data : { ...data, meta:info };
      const [sektory, snimek, fotky, vysky, lide] = await Promise.all([
        domy,rgb,ulice,zastavba,obyvatele,porost(vegetace,web,pokryvZeme).catch(()=>{}),hory]);
      const podil = await strechy;
      data.orto = await letecky;
      // Doplněné domy se srovnají dřív, než se porovnají s těmi z mapy a s ulicemi.
      data.posunMapy = srovnejMapu(data.buildings,sektory?.[0]?.vida,data.orto,zprava.posunMapy);
      spojDomy(data,sektory,podil);
      if (vegetace.koruny) data.koruny = vegetace.koruny;
      if (onlineRezim) {
        dokonciPodrobnosti(data);
        pripojArealy(data,await arealy);
        pripojZdi(data,await zdi);
        info.stavby = pripojStavby(data,await stavby);
        data.obrysyStaveb = null;
      }
      else if(jemne) dokonciVypravu(data, info, await jemne);
      // Bez téhle mapy střech, při výpadku nebo po chybě zůstanou domy, které zná mapa.
      if (podil) await dokresli(data,podil,{ mrizka:zprava.mrizka, minule:zprava.obkres, stat:await stat, vyska:vysky, uspora:zprava.uspora }).catch(()=>{});
      data.letecky = zprava.letecky && !!data.orto;
      data.rgb = snimek?.rgb;
      letni = !!snimek?.leto;
      // Střechy a trávníky mají odstín bez nádechu, který snímku dal jeho vydavatel.
      const odstin = data.orto && data.rgb && odstinVyrezu(data.orto.obraz,data.rgb);
      data.barvaUlic = data.orto ? barvaUlic(data.orto.obraz,data.roads) : null;
      const ladeni = odstin || [1,1,1];
      if (odstin || data.barvaUlic) data.orto.obraz.odstiny = sladOdstin(data.orto.obraz.rgba,ladeni,kotvaUlic(ladeni,data.barvaUlic));
      info.falesneKoruny = opravKoruny(data);
      data.vyskyDomu = vysky;
      if (lide) {
        const bunky = Float32Array.from({length:32*32}, (_,i) =>
          lide((i%32-15.5)*100,(Math.floor(i/32)-15.5)*100) ?? -1);
        if (bunky.some(h => h>=0)) data.populace = bunky;
      }
      fota = fotky;
      data.letadla = data.letiste && await najdiLetadla(data,{ mrizka:zprava.mrizka, minule:zprava.letadla, uspora:zprava.uspora, nalez:parkuje }).catch(()=>null);
      if(data.letadla?.zaplaty) {
        const { zaplaty } = data.letadla;
        delete data.letadla.zaplaty;
        postMessage({ druh:'zaplaty', zaplaty }, zaplaty.map(z=>z.rgba.buffer));
      }
    }
    pokryvZeme?.zrus();
    if(onlineRezim) data.dopad=zprava.dopad;
    const everest = upravEverest(data);
    info.zvyseno = zvysVrcholy(data);
    const vyska = data.heights[Math.floor(data.heights.length / 2)] + data.waterLevel;
    profil = oblast(data.origin, lokalita, vrstvy, vyska);
    // Zjednodušené pobřeží odřízne i celá města, třeba Cardiff. Podoba domů se tam řídí nejbližší
    // zemí. Do pasu a k výběru zvířat jde dál jen země, kterou známe jistě.
    statJiste = profil.stat;
    profil.stat ??= profil.odhadJizdy;
    profil.snimky = { druzice: !!data.rgb, letni, strechy:0, odhady:0, populace:!!data.populace,
      chm:!!info.chm, porost:!!info.porost, pocetKorun:info.pocetKorun || 0 };
    const pamatuje=web && !info.zaloha && pamet && pouzijZaznam(data,profil,pamet);
    if(web && !info.zaloha && pamet && !pamatuje)fota=await pruzkum(r,bod,zprava.uspora,pozadi);
    let podklady;
    if(web && pozadi && fota?.length>=2){
      try{podklady=structuredClone(zakladMereni(data,profil,fota))}catch{ /* Zůstane první měření. */ }
    }
    pouzijFotky(data,fota,profil);
    if(archivFoto)pripojDlazdici(data,profil,await archivFoto);
    if(web && onlineRezim && fota?.length){
      const zaznam=uklidMereni(data,profil);
      if(zaznam)postMessage({druh:'fotopamet',zaznam});
      if(podklady)podklady.prvni=zaznam?.mereni;
    }
    profil.everest = everest;
    profil.krida = jeKrida(data.origin);
    profil.sady = !!data.cover?.includes(41);
    profil.snihNadHladinou = profil.snih - data.waterLevel;
    puvod = zprava.puvod || data.origin;
    mrizka = zprava.mrizka || [0, 0];
    // Kolik metrů je střed tohoto světa od místa přistání. Podle toho drží sousední světy společnou síť.
    data.posunSveta = mrizka.map(v => v * DIL * 4);
    data.prvniStred = puvod;
    // Posun parcel a kresby povrchu vychází z polohy prvního výřezu.
    // Při pohybu používáme tutéž mřížku na obou stranách přechodu.
    const kotva=[puvod[0]*111320*Math.cos(puvod[1]*Math.PI/180),-puvod[1]*111320];
    profil.posun = data.posunSveta.map((v,i) => v + kotva[i]%8192);
    ctverce.clear();
    useky.clear();
    if(data.meta) {
      if(data.letiste && pripravLetiste(data)) {
        info.letiste=oznacLetiste(data);
        Object.assign(info.letiste,pripravNastup(data,(x,z)=>druhPlochy(data.letiste,x,z),data.letiste.krabice));
      } else data.letadla=null;
      const pul=(data.size**2-1)/2, voda=(x,z)=>data.cover?.[pul+Math.round(x/data.step)+data.size*Math.round(z/data.step)]===80;
      const sirky=sirkyUlic(data,profil.stat,voda);
      doplnPovrchyUlic(data,profil);
      rozlisChodniky(data);
      sirkyChodniku(sirky);
      data.meta.radyAut = radyAut(sirky, profil.stat, profil.vlevo);
      zkratSchody(data.roads);
    }
    urciPrechody(data.roads,data.obrysyMostu);
    pripravPobrezi(data,profil);
    terenMesta(data);
    upravPodklad(data);
    pripravVodopady(data);
    if(data.barvySkal)[profil.skala,profil.hlina]=data.barvySkal;
    const modely=priprav(zprava.uspora);
    if(podklady)setTimeout(()=>vypocetNaPozadi(podklady,modely),2700);
  } catch (e) {
    postMessage({ druh: 'chyba', chyba: String(e.message) });
  }
};
