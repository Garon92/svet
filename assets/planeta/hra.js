import { napoveda } from './ovladani.js?v=fd36928f';
import { stavPodkladu, vyskyPobliz, popisDomu, zdrojVysek, ODKAZ_VYSEK } from './podklady.js?v=fd36928f';
import { pohled, vyhled, nejblizsiUlice, predCilem } from './meritko.js?v=fd36928f';
import * as T from '../vendor/three-187/three.module.js';
import { tipNaZvire } from './zivot.js?v=fd36928f';
import { nastup, pobliz } from './rizeni.js?v=fd36928f';
import { interier } from './kabina.js?v=fd36928f';
import { modelRidice } from './zivot-ridic.js?v=fd36928f';
import { zaZady } from './zivot-modely.js?v=fd36928f';
import { zdrojeModelu } from './zivot-nahrada.js?v=fd36928f';
import { panel } from './panel.js?v=fd36928f';
import { mapaPuvodu } from './puvod.js?v=fd36928f';
import { srazky } from './srazky.js?v=fd36928f';
import { pocasiVMiste, obdobi, sezona } from './obdobi.js?v=fd36928f';
import { muzeSnezit } from './snih.js?v=fd36928f';
import { ovzdusi, podoby, casNaHodinach } from './pocasi.js?v=fd36928f';
import { ozvuceni } from './zvuky.js?v=fd36928f';
import { zacatek } from './cesta.js?v=fd36928f';
import { proud } from './proud.js?v=fd36928f';
import { letecky } from './letecky.js?v=fd36928f';
import { ORTOFOTA } from './ortofota.js?v=fd36928f';
import { mekkaSvetla, okrajStinu, stinLicem } from './opar.js?v=fd36928f';
import { sestup, DOBA } from './sestup.js?v=fd36928f';
import { shadery } from './shadery.js?v=fd36928f';
import { presnaHloubka } from './presna-hloubka.js?v=fd36928f';
import { rozliseni, JEMNE, plynulost } from './rozliseni.js?v=fd36928f';
import { vytvorCestovatele } from './cestovatel.js?v=fd36928f';
import { DIL, vBudove, doMapy, zMapy, omez, MEZ } from './prostor.js?v=fd36928f';
import { polarniNazev } from './ulice.js?v=fd36928f';
import { evidence } from './evidence.js?v=fd36928f';

import { vypravy, rozpoznej, vypravaNaBodu, splneno } from './objevy.js?v=fd36928f';

const verze = new URL(import.meta.url).search;
const soubor = (cesta) => new URL(cesta + verze, import.meta.url);
function mistoBodu(bod) {
  if (!bod) return vypravy[0];
  for (const m of vypravy) {
    if (m.id === 'online') continue;
    const start = zMapy(m.origin, bod);
    if (start.every((s) => Math.abs(s) <= MEZ)) return { ...m, start };
  }
  // Mapa glóbu končí na 85. rovnoběžce, vrchlík za ní patří celý k pólu.
  const pol = Math.abs(bod[1]) > 85.05;
  return { id: 'online', nazev: 'Vybrané místo', origin: pol ? [bod[0], Math.sign(bod[1]) * 90] : bod, smer: 0 };
}

function prvek(typ, obsah) {
  const el = document.createElement(typ);
  el.textContent = obsah;
  return el;
}

export function otevri(api) {
  if (document.getElementById('zp')) return;
  const d = document.createElement('dialog');
  d.id = 'zp';
  d.setAttribute('aria-label', 'Živá planeta');
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = soubor('./hra.css');
  const zivot = new AbortController();
  const { signal } = zivot;
  const prvniMisto = mistoBodu(api.bod);
  if (Number.isFinite(api.smer)) prvniMisto.smer = api.smer;
  let pripraveno = false, lokalita, scena, grafika, preklad, svet, postava, fyzika, data, snimek;
  let ridic, vuz, kabina;
  function zrusAuto() {
    if(!vuz) return;
    kabina?.zrus();
    kabina=null;
    vuz.removeFromParent();
    vuz.dispose(); vuz.geometry.dispose(); vuz.material.dispose(); vuz.customDepthMaterial?.dispose();
    vuz=ridic=null;
  }
  let prvni, dalekohled, uvod, klesani, zGlobu, cekani = 0, ulozeni = false, naposled;
  const ui = panel(d, akce, prvniMisto, () => pripraveno, signal);
  // Do prvního snímku hry zůstává pod ukazatelem načítání poslední obraz glóbu.
  const { zaber } = api;
  if (zaber?.obraz) ui.globus(zaber.obraz, zaber.zdroje);
  const kamera = new T.PerspectiveCamera(60, 1, .075, 66000);

  const uspora = api.uspora || matchMedia('(pointer:coarse)').matches;
  const merit = {};
  const den = ovzdusi(), zvuk = ozvuceni();
  const { stav } = den;
  let cil, ztlumeno=false;
  try {
    ztlumeno=localStorage.getItem('planeta.ticho')==='ano';
    const hlas=Number(localStorage.getItem('planeta.hlasitost'));
    if(hlas>0 && hlas<=1)zvuk.hlasitost(hlas);
  }catch{}
  function prepnoutZvuk(zapnout=!zvuk.zapnuto()){
    if(zapnout && !zvuk.zapni()){
      ui.rekni('Na tomto zařízení se zvuk nepodařilo spustit.');
      return false;
    }
    ztlumeno=!zapnout;
    if(ztlumeno)zvuk.zrus();
    ui.reproduktor(zvuk.zapnuto());
    try{localStorage.setItem('planeta.ticho',ztlumeno?'ano':'ne')}catch{}
    return true;
  }
  // Zachytíme gesto dřív, než klávesu zpracuje panel. Výběr místa
  // ani pouhé čtení nápovědy nezapne reproduktor.
  function priPohybu(e){
    if(ztlumeno || zvuk.zapnuto() || !pripraveno || ui.pauza() || e.ctrlKey || e.altKey || e.metaKey)return;
    const ovlada=e.type==='keydown'?/^(Key[WASDEJQ]|Arrow(Up|Down|Left|Right)|Space)$/.test(e.code):
      e.target.closest('.zp-palec,.zp-nahoru,.zp-raketa,.zp-dolu,.zp-auto');
    if(ovlada)prepnoutZvuk(true);
  }
  d.addEventListener('keydown',priPohybu,{capture:true,signal});
  d.addEventListener('pointerdown',priPohybu,{capture:true,signal});
  let upravenyCas = false, puvod;
  function vrstva(zapnout) {
    puvod?.zrus();
    puvod = null;
    if (zapnout && (data.domy.length || data.trasy.length)) puvod = mapaPuvodu(T, scena, data, uspora);
    merit.puvod = !!puvod;
    ui.legenda(!!puvod);
    if (zapnout && !puvod) ui.rekni('Na tomto místě nemáme v mapě cesty ani domy.');
  }
  const kapky = srazky(ui.platno, uspora, signal);
  // Skutečné snímky krajiny z letadel a družic.
  const snimkyZeme = letecky({ uspora, internet: api.internet,
    zima: lat => sezona(lat, stav.obdobi, new Date().getUTCMonth()).zima > .4 });
  const cesta = proud({ uspora, internet: api.internet, letecky: snimkyZeme, grafika: () => grafika, shadery: () => preklad, pocasi: den.stav, oznam: ui.rekni, zmena, chyba });
  // Základní měření je dostupné i bez vývojářských nástrojů v panelu Data.
  d.mereni = merit;
  merit.letecky = snimkyZeme.stav;
  let posledni, start, okno, pocet, snimky, jemnost = rozliseni();
  let zmenitVelikost=false;
  let rychlych=0, pomalych=0, kvalita=uspora ? 1 : 2;
  // Jak jemný obraz tohle zařízení zvládlo minule.
  function minulyObraz() {
    try { return Number(localStorage.getItem('planeta.obraz')) || 1; } catch { return 1; }
  }
  function zapisObraz() {
    try { localStorage.setItem('planeta.obraz', jemnost.overeno.toFixed(3)); } catch { /* Bez paměti začne příště od základu. */ }
  }
  function velikost() {
    if (!grafika) return;
    const w = Math.max(1, d.clientWidth), h = Math.max(1, d.clientHeight);
    const pomer = Math.min(devicePixelRatio, Math.sqrt((uspora ? 1250000 : 2250000) / (w * h)));
    const m = Math.min(devicePixelRatio, pomer * jemnost.meritko);
    const sirka=Math.round(w*m), vyska=Math.round(h*m);
    if(ui.platno.width!==sirka || ui.platno.height!==vyska)grafika.setSize(sirka,vyska,false);
    kamera.aspect = w / h;
    kamera.updateProjectionMatrix();
  }
  let meteo, dlouho, snehove;
  // Skutečná výška sněhu v okolí. Ptáme se jen tam a tehdy, kde může ležet, a posíláme
  // bod zaokrouhlený na desetiny stupně. Bez odpovědi rozhodne podnebí.
  function zjistiSneh(bod) {
    snehove?.abort();
    stav.mereni = null;
    if (!bod || stav.obdobi !== 'ted' || !api.internet() || navigator.onLine === false) return;
    if (!muzeSnezit(bod[1], sezona(bod[1], 'ted', new Date().getUTCMonth()).jmeno)) return;
    const akce = snehove = new AbortController(), konec = setTimeout(() => akce.abort(), 9000);
    pocasiVMiste(bod, akce.signal, 1).then((u) => {
      if (!akce.signal.aborted && api.internet() && u.sneh != null) stav.mereni = { sneh: u.sneh };
    }).catch(() => {}).finally(() => clearTimeout(konec));
  }
  const zmerenySnih = () => stav.obdobi === 'ted' && stav.mereni?.sneh >= .015 && stav.lezi > .05;
  function zrusVypravu() {
    if (fyzika) naposled = { bod: doMapy(data.origin, fyzika.p.x, fyzika.p.z), smer: fyzika.p.smer };
    meteo?.abort();
    snehove?.abort();
    clearTimeout(dlouho);
    stav.zdroj=null;
    cancelAnimationFrame(snimek);
    kapky.odpoj();
    vrstva(false);
    zvuk.krok(null, null, null, true);
    zrusAuto();
    cesta.zrus();
    scena = null;
    svet = null;
    postava?.dispose();
    postava = null;
    fyzika = data = null;
    pripraveno = false;
    ui.uvolni();
    grafika?.renderLists.dispose();
  }
  function chyba(text) {
    zrusVypravu();
    ui.zavri();
    ui.chyba(text, grafika && !grafika.getContext().isContextLost());
  }
  let internet = api.internet();
  window.addEventListener('storage', (e) => {
    if (e.key && !['globus-zamek', 'globus-skryt'].includes(e.key)) return;
    if (!api.povoleno()) return d.close();
    if (!api.odkazy() && d.querySelector('.zp-obsah a[target]')) ui.zavri();
    // Při novém zákazu ukončíme i sousední worker, který už mohl začít stahovat.
    const povolen = api.internet();
    if (internet && !povolen && grafika && lokalita) {
      const m = lokalita;
      spust({ ...m, start: fyzika ? [fyzika.p.x, fyzika.p.z] : m.start });
    }
    internet = povolen;
  }, { signal });
  d.addEventListener('close', () => {
    zivot.abort();
    zvuk.zrus();
    zrusVypravu();
    snimkyZeme.zrus();
    grafika?.dispose();
    grafika?.forceContextLoss();
    d.remove();
    css.remove();
    if (naposled) api.navrat?.(naposled);
  }, { once: true });
  function spust(m) {
    zrusVypravu();
    lokalita = m;
    cil=null;
    d.classList.remove('zp-ciste');
    ui.zacni(m);
    prvni = dalekohled = false;
    uvod = api.bezPohybu ? 0 : DOBA;
    klesani = null;
    zGlobu = m === prvniMisto && zaber;
    // Obrácená hloubka nechá grafickému čipu výkon na ostřejší obraz.
    jemnost = rozliseni(merit.hloubka==='obracena' && !uspora ? JEMNE : 1, minulyObraz());
    rychlych=pomalych=0;
    kvalita=uspora ? 1 : 2;
    velikost();
    start = performance.now();
    zjistiSneh(m.origin);
    Object.assign(merit, { misto: m.id, fps: 0, dlouhe: 0, hotovo: 0, celkem: 0, startMs: 0 });
    pocet = snimky = 0;
    if (!upravenyCas && m.hodina != null) stav.hodina = m.hodina;
    merit.prechody = 0;
    dlouho = setTimeout(() => { if (!pripraveno) ui.cekame(); }, 8000);
    cesta.spust(zacatek(m));
  }
  // Kdyby předtím nějaké kreslení stranou skončilo chybou, mířila by karta dál mimo obrazovku
  // a hlavní obraz by zůstal stát.
  function nakresli() {
    grafika.setRenderTarget(null);
    grafika.render(scena, kamera);
  }
  function zmena(a, navazuje, novyStart = !navazuje) {
    const puvodni = data;
    if (navazuje && !api.bezPohybu) {
      nakresli();
      ui.prolinani();
    }
    kapky.odpoj();
    ({ m: lokalita, data, scena, svet, fyzika } = a);
    if(cil && navazuje){
      const [x,z]=zMapy(data.origin,doMapy(puvodni.origin,cil.x,cil.z));
      cil={...cil,x,z};
    }
    svet.detail(kvalita);
    if (navazuje) {
      merit.prechody++;
    } else postava = vytvorCestovatele(T, api.ikona);
    scena.add(postava.model);
    if(vuz) {
      // Při změně podkladů může pod autem chybět dříve zakreslený most.
      if(fyzika.p.leti) {
        zrusAuto();
        Object.assign(fyzika.p,{ridi:false,rozhled:0,rychlost:0,svahVozu:0,naklonVozu:0});
        ui.rekni('Na další mapě chybí pevná cesta. Pokračuješ s jetpackem.');
      } else { scena.add(vuz); if(kabina) scena.add(kabina.skupina); }
    }
    const snimky = data.oblast.snimky;
    merit.vrstvy = {
      domy: data.domy.length, ulice: data.trasy.length, overture: data.meta?.overture || 0,
      plne: data.domy.reduce((n,d)=>n+(d.pruceli?.plne?.length || 0),0),
      podobne: data.domy.filter(d => d.zdroj === 'podobne').length,
      patra: data.domy.filter(d => d.zdroj === 'patra').length,
      vysky: data.domy.filter(d => d.zdroj === 'vyska').length,
      worldcover: !data.meta || !!data.meta.worldcover, porost: snimky.pocetKorun, ghsl: snimky.odhady, populace: snimky.populace,
      druzice: snimky.druzice, strechy: snimky.strechy,
      // Fotky z ulic se vyhodnocují i po startu, počet proto čteme průběžně.
      get foto() { return snimky.prameny?.length || 0; },
      fasady: snimky.fasady || 0, obrysy: snimky.vysky || 0,
      fotodetail:snimky.detail?.pocet||0, fotopixely:snimky.detail?.pixely||0, fotopamet:!!snimky.pamet,
      fotopozadi:snimky.detail?.podrobne||false, fotoplochy:snimky.fotodomy?.textury||0,
      fotoprvky:snimky.fotodomy?.pole||0, fotokoruny:snimky.fotovegetace?.prostorove||0,
      fotodomy: snimky.fotodomy?.domy||0, fotosteny:snimky.fotodomy?.steny||0,
      fotoosy:snimky.fotodomy?.osy||0, fotorady:snimky.fotodomy?.rady||0,
      fotokalibrace:snimky.kalibrace?.upraveno||0, fotobody:snimky.stereo?.potvrzene||0,
      fotostromy:snimky.fotovegetace?.stromy||0, fotokere:snimky.fotovegetace?.kere||0,
      fotoploty:snimky.fotovegetace?.ploty||0, fotomerene:snimky.fotovegetace?.merene||0,
      vyplne: snimky.vyplne || 0, cleneni: snimky.clenenych || 0, dvojice: snimky.shod || 0, okoli: snimky.okolnich || 0,
      ...Object.fromEntries(['oddeleneChodniky','lampyMapa','lampyOdhad','sloupyOdhad','tramMetry','tramZastavky','lanovky','tunely','nadrze','profily','stani','parkoviste','mola','pristavy','sportoviste','stadiony','plotyMapa','plotyOdhad','plotyDomu','vjezdy','provozovny','vstupy','vstupyCesty','halyBudov','sportEsri','detailyOSM','versatiles',
        'mistaMapa','mistaOdhad','povrchyCest','odhadPovrchu','sirkyCest','parkovaniUlice','obchodniDomy','odhadZony','obkres','obkresEsri','haly'].map(k=>[k,data.meta?.[k]||0])),
      mista:data.meta?.mista||{},
      zvonice: data.meta?.zvonice || 0, rady: data.meta?.rady || 0, sekce: data.meta?.sekce || 0,
      koleje: data.meta?.koleje || 0, zavesy: data.meta?.zavesy || 0,
      spad: !!data.meta?.spad, dohled: data.pohori ? 40960 : 0, usgs3dep: !!data.meta?.usgs3dep, laser: !!data.meta?.laser,
      gem15: !!data.meta?.gem15, chm: !!snimky.chm, dmr5g: !!data.meta?.dmr5g, dmp: !!data.meta?.dmp, dmpDomy: data.meta?.dmpDomy || 0,
      osmBudovy: data.meta?.osmBudovy || 0, vida: data.meta?.vida || 0, mosty: data.meta?.mosty || 0, pruchody: data.meta?.pruchody || 0,
      ortofoto: !!data.meta?.ortofoto, zdrojOrtofota: data.meta?.zdrojOrtofota, travniky: data.meta?.travniky || 0, sady: data.meta?.sady || 0,
      rso: data.meta?.rso || 0, rsoPatra: data.meta?.rsoPatra || 0, rsoRozsah: data.meta?.rsoRozsah || 0,
      evidence: data.meta?.evidence, zastaveno: !!data.meta?.zastaveno,
      prales: data.oblast.prales,
      openBuildings: data.meta?.openBuildings || 0,
    };
    const okoli = data.meta?.okoli;
    // V poušti ani na širém moři mapa žádné jméno nemá, stát ale známe.
    if (!lokalita.klic) lokalita.nazev = polarniNazev(data) || okoli?.nazev || api.nazevStatu?.(data.oblast?.stat || data.oblast?.odhadJizdy) || 'Vybrané místo';
    ui.hotovo(a.zaklad, lokalita);
    if (puvod) vrstva(true);
    pripraveno = true;
    const stat = lokalita.stat || data.oblast?.stat;
    if (stat && /^[A-Z]{3}$/.test(stat)) api.pas.stat(stat);
    if (lokalita.stat) api.pas.objev('zivaPlaneta', klic(lokalita));
    if (novyStart && lokalita.id === 'online' && !lokalita.klic) {
      if (!lokalita.start && data.start?.smer != null) Object.assign(fyzika.p, { smer:data.start.smer+(kamera.aspect>1.3 ? data.start.vedle||0 : 0), sklon:data.start.sklon });
      else fyzika.p.smer = vyhled(fyzika.p, fyzika.zem);
      if (!lokalita.start && !upravenyCas && data.start?.hodina != null) stav.hodina = data.start.hodina;
    }
    if (!navazuje && lokalita.sklon != null) fyzika.p.sklon = lokalita.sklon;
    // Vodopád v nepřístupné soutěsce ukážeme rovnou ze vzduchu.
    const vzlet = lokalita.vzlet || !lokalita.start && data.start?.vzlet;
    if (!navazuje && vzlet) {
      const { p, zem } = fyzika;
      p.stoji = false; p.leti = true;
      p.vyska = vzlet;
      p.y = zem(p.x, p.z) + p.vyska;
      // Úvodní snímek výpravy musí vycházet i s rozdílným výškopisem.
      // Volného přistání z glóbu se natočení netýká.
      if(lokalita.cil==='pyramida'){
        const vzd=m=>Math.hypot(m.x-p.x,m.z-p.z);
        const cil=data.pamatky?.filter(m=>m.id===lokalita.cil).sort((a,b)=>vzd(a)-vzd(b))[0];
        if(cil) {
          p.smer=Math.atan2(cil.x-p.x,p.z-cil.z)+(kamera.aspect>1.3?.12:0);
          p.sklon=Math.atan2(cil.y+.36*cil.h-p.y-2.7,vzd(cil));
        }
      }
      fyzika.pokracuj();
    }
    Object.assign(merit, { misto: lokalita.id, vyprava: klic(lokalita), zaloha: !!data.meta?.zaloha, origin: data.origin, hotovo: 0, celkem: 0 });
    if (!navazuje && data.meta?.mapaChybi && !data.meta.vectorLoaded) ui.rekni('Mapa ještě nedorazila. Zkoušíme to dál, ulice i domy se doplní samy.', 6800);
    else if (data.meta?.zaloha && !puvodni?.meta?.zaloha) ui.rekni('Používáme přehledovou mapu. Tvary krajiny jsou tu přibližné.', 4700);
    else if (!navazuje && data.meta && !data.meta.vectorLoaded) ui.rekni('Načetl se reliéf. Podrobnosti mapy tu chybí.');
    else if (!navazuje && lokalita.ukol && !mam(lokalita) && !lokalita.start) ui.rekni(lokalita.ukol, 6800);
    else if (!navazuje && vzlet && !lokalita.vzlet) ui.rekni('Vznášíme se naproti vodopádu. Obleť ho, nebo přistaň.', 5600);
    else if (!navazuje && fyzika.p.leti && !lokalita.vzlet) ui.rekni('Jsme nad vodou. Doleť na břeh a přistaň.');
    else if (!navazuje) ui.rekni(uspora ? 'Táhni po krajině a rozhlédni se. Kolečkem vlevo se rozejdeš.' : 'Pohybuj se šipkami nebo WASD. Tažením myši se rozhlédneš.', 5600);
    if (!navazuje && uvod) {
      klesani = sestup(zGlobu || { metru:.45 }, zMapy(data.origin, lokalita.origin || data.origin),
        zGlobu ? (api.smer || 0) * Math.PI / 180 : fyzika.p.smer);
    }
    if (!navazuje) {
      posledni = okno = performance.now();
      snimek = requestAnimationFrame(krok);
    }
  }
  function poznej(x, y) {
    const r = ui.platno.getBoundingClientRect();
    const objev = rozpoznej(scena, kamera, x == null ? 0 : (x - r.left) * 2 / r.width - 1,
      y == null ? 0 : 1 - (y - r.top) * 2 / r.height, data, lokalita);
    const obsah = prvek('div', '');
    obsah.append(prvek('p', objev.popis), prvek('strong', 'Jak to víme?'), prvek('p', objev.puvod));
    obsah.append(prvek('small', 'Klepni přímo na další věc v krajině. Tlačítko Poznat prozkoumá střed záběru.'));
    api.pas.objev('planetaPoznavani', objev.id);
    ui.otevri(objev.nazev, obsah);
  }
  const klic = (m) => m.klic || m.id;
  const mam = (m) => !!api.pas.d.objev?.planetaFoto?.[klic(m)];
  function okoli(obsah){
    const p=fyzika.p;
    const body=(data.meta?.uzitecnaMista||[]).map(b=>({...b,vzd:Math.hypot(p.x-b.x,p.z-b.z)}))
      .filter(b=>b.vzd<950).sort((a,b)=>a.vzd-b.vzd);
    const volby=[];
    for(const [typ,nazev] of [['hriste','Hřiště'],['pruchod','Průchod']]){
      const bod=body.find(b=>b.typ===typ);
      if(!bod)continue;
      const b=prvek('button',nazev+' · '+Math.round(bod.vzd)+' m · '+(bod.odhad?'odhad':'z mapy'));
      b.dataset.cil=typ;
      b.onclick=()=>{
        ui.zavri();
        cil={...bod,nazev};
        if(!p.ridi)p.smer=Math.atan2(bod.x-p.x,p.z-bod.z);
        uvod=0;
        ui.rekni('Sleduj šipku. Ukazuje směr vzdušnou čarou.',2600);
      };
      const radek=prvek('div','');
      radek.className='zp-trasa';
      b.title='Ukázat směr';
      radek.append(b);
      if(!p.ridi){
        const ukaz=prvek('button','Přejít');
        ukaz.setAttribute('aria-label','Přejít k místu · '+nazev);
        ukaz.dataset.presun=typ;
        ukaz.onclick=()=>{
          ui.zavri();
          const kam=predCilem(data,fyzika,bod,svet.auta);
          if(!kam){b.onclick();ui.rekni('U cíle není dost místa na přistání. Sleduj šipku.');return}
          Object.assign(p,kam,{vyska:0,rychlost:0,vy:0,stoji:true,leti:false,pristava:false,rozhled:0});
          fyzika.pokracuj();
          prvni=true;dalekohled=false;uvod=0;cil=null;
          ui.rekni(nazev+(bod.odhad?' · odhad':' · z mapy'));
        };
        radek.append(ukaz);
      }
      volby.push(radek);
    }
    if(!volby.length && !cil)return false;
    obsah.append(prvek('strong','V okolí'),...volby);
    if(cil){
      const b=prvek('button','Ukončit navádění');
      b.onclick=()=>{cil=null;ui.zavri();};
      obsah.append(b);
    }
    obsah.append(prvek('small','Název zapne šipku vzdušnou čarou. Tlačítko Přejít tě přenese poblíž. Vybavení hřišť a tvar průchodu hra často odhaduje.'));
    return true;
  }
  function nabidka() {
    const obsah = document.createElement('div');
    if(pripraveno && data.trasy?.length) {
      const pobliz=nejblizsiUlice(data,fyzika);
      if(pobliz){
        const b=prvek('button','Přejít na ulici (U) · '+Math.round(pobliz.vzd)+' m');
        b.className='zp-ulice';
        b.onclick=()=>{ ui.zavri(); akce('ulice'); };
        obsah.append(b);
      }
    }
    if(pripraveno)okoli(obsah);
    const pocet = vypravy.filter(mam).length;
    obsah.append(prvek('strong', 'Fotografické výpravy · ' + pocet + ' ze ' + vypravy.length));
    for (const m of vypravy) {
      if (m.klic === 'pariz') obsah.append(prvek('strong', 'Další místa na glóbu'));
      const b = document.createElement('button');
      b.dataset.vyprava = klic(m);
      const span = prvek('span', m.nazev);
      span.append(prvek('small', m.popis), prvek('small', m.ukol));
      b.append(prvek('span', m.vlajka), span);
      if (mam(m)) b.append(prvek('strong', '✓'));
      b.onclick = () => spust(m);
      obsah.append(b);
    }
    if (api.bod) {
      const b = prvek('button', 'Zpět na bod vybraný na glóbu');
      b.onclick = () => spust(prvniMisto);
      obsah.append(b);
    }
    obsah.append(prvek('small', 'První tři místa mají připravené mapy. Další výpravy potřebují pro detaily připojení.'));
    obsah.append(prvek('p', 'Chceš jinam? Na glóbu přibliž mapu, namiř značku na místo a zvol „Přistát tady“.'));
    ui.otevri('Kam poletíme?', obsah);
  }
  function informace(pomoc) {
    const obsah = document.createElement('div');
    function radek(n, text) {
      const p = prvek('p', text);
      p.prepend(prvek('strong', n + '  '));
      obsah.append(p);
    }
    if (pomoc) {
      napoveda(obsah,prvek,puvod,j=>{
        ui.zavri();
        if(j==='auto' && fyzika.p.leti) ui.rekni('Nejdřív přistaň poblíž auta.');
        else akce(j);
      });
      const reset = prvek('button', 'Znovu na místo přistání');
      reset.onclick = () => spust(lokalita.startovni);
      obsah.append(reset);
    } else {
      const online = lokalita.id === 'online';
      const [x, y] = doMapy(data.origin, fyzika.p.x, fyzika.p.z);
      const stav = stavPodkladu(data);
      const karta = prvek('div', '');
      karta.className = 'zp-jistota';
      karta.append(prvek('strong', stav.text),
        prvek('p', stav.duvod + ' Přesná místa stromů, lidí a zvířat vybírá hra.'));
      if (!data.meta?.zaloha) {
        const { zapis, odvozeno, odhad } = vyskyPobliz(data.domy, fyzika.p);
        if (zapis + odvozeno + odhad) {
          karta.append(prvek('strong', 'Výšky staveb do 150 m od tebe'));
          for (const [k, text, n] of [['zapis', 'Zapsané v mapě', zapis],
            ['odvozeno', 'Odhad z pater nebo snímků', odvozeno], ['odhad', 'Ostatní odhady', odhad]]) {
            const r = prvek('div', text);
            r.className = 'zp-' + k;
            r.append(prvek('b', n.toLocaleString('cs-CZ')));
            karta.append(r);
          }
          karta.append(prvek('small', 'Části jednoho domu počítáme zvlášť. I zapsaná výška může být chybná.'));
        } else karta.append(prvek('small', 'Do 150 m tu nemáme žádné půdorysy. Ve skutečnosti tu stavby být můžou.'));
      }
      if (data.pamatky?.length) karta.append(prvek('small', 'Známé památky tu mají vlastní modely podle zveřejněných rozměrů. Do počtu okolních staveb je nezahrnujeme.'));
      obsah.append(karta);
      if (data.domy.length || data.trasy.length) {
        const prepinac = prvek('button', puvod ? 'Vypnout zvýraznění' : 'Zvýraznit původ v krajině');
        prepinac.className = 'zp-puvod';
        prepinac.onclick = () => { ui.zavri(); vrstva(!puvod); };
        obsah.append(prepinac, prvek('small', data.domy.length ? 'Barvy střech ukazují, odkud známe výšku. Čáry sledují obrysy staveb a středy cest. Zvýraznění přepneš i klávesou M.' : 'Čáry sledují středy cest v mapě. Zvýraznění přepneš i klávesou M.'));
      }
      radek('Tady jsi', y.toFixed(5) + '°, ' + x.toFixed(5) + '° · přibližně ' + Math.round(fyzika.p.y + data.waterLevel) + ' m n. m.');
      const tip = tipNaZvire(data, fyzika.p);
      if (tip) radek('Zvířata poblíž', tip);
      const pod = fyzika.p;
      const i = Math.round(pod.x / data.step) + data.size * Math.round(pod.z / data.step) + (data.size ** 2 - 1) / 2;
      const dum = data.domy.find((b) => pod.x >= b.x0 && pod.x <= b.x1 && pod.z >= b.z0 && pod.z <= b.z1 && vBudove(b, pod.x, pod.z) && (!b.podchod || pod.y >= b.min));
      const povrch = { 10: 'stromy', 20: 'keře', 30: 'tráva', 40: 'pole', 41: 'sad', 50: 'zástavba', 60: 'písek nebo skála',
        70: 'sníh nebo led', 80: 'voda', 90: 'mokřad', 95: 'mangrovy', 100: 'mechy a lišejníky', 101: 'pláž', 102: 'pěší plocha', 103: 'solná nebo bahnitá pláň' };
      const pokryv = [, 'vzletová dráha', 'pojezdová dráha', 'letištní plocha', 'trávník na letišti', 'travnatá dráha'][data.letiste?.plocha?.[i]] || povrch[data.kod[i]];
      if (dum) radek('Stavba pod tebou', popisDomu(dum));
      else if (pokryv) radek('Přímo pod tebou', 'Nejbližší bod mapy má označení „' + pokryv + '“. Poloha se může o několik metrů lišit.');
      if (data.oblast?.nazev) radek('Krajina', data.oblast.nazev + '. Podle této oblasti hra vybírá podobu domů a rostlin.');
      const sn = data.oblast.snimky, v = merit.vrstvy;
      const zdrojEvidence = evidence.find((z) => z.id === v.evidence?.zdroj);
      if (v.osmBudovy) radek('Podrobnosti z mapy', 'K ' + v.osmBudovy + ' půdorysům jsme doplnili údaje o stavbě z další vrstvy OpenStreetMap.');
      if (v.vida) radek('Další půdorysy', 'Z mapy VIDA pochází ' + v.vida + ' půdorysů. Některé vznikly automaticky ze snímků.');
      if (v.obkres) radek('Domy ze snímku', 'V mapě tu chybí část domů, které jsou vidět z družice. Hra jich ' + v.obkres + ' obkreslila z leteckého snímku. Místo sedí na pár metrů, přesný tvar, výšku a vzhled odhaduje.');
      if (v.parkoviste || v.parkovaniUlice) radek('Parkoviště', 'V mapě hledáme obrysy parkovišť a omezení stání na ulicích. Značky jednotlivých míst, počet aut a jejich rozmístění odhaduje hra.');
      if (v.odhadSirek || v.radyAut) radek('Šířka ulic a stojící auta', 'Jak široká ulice je, mapa většinou neříká. Hra to odhaduje z mezery mezi domy, hustoty obyvatel a zvyklostí země. Obvykle se splete asi o metr, někdy i o několik. ' +
        'Podle šířky a země pak k obrubníkům postaví auta. Kde doopravdy parkují, hra neví.');
      if(v.mistaMapa || v.mistaOdhad) radek('Vybavení okolí',
        (v.mistaMapa ? 'Počet modelů umístěných přímo podle OpenStreetMap je ' + v.mistaMapa + '. ' : '') +
        (v.mistaOdhad ? 'U některých modelů (' + v.mistaOdhad + ') hra polohu odhaduje podle okolí v mapě. ' : '') +
        'Podobu a barvy doplňuje hra. Stánky a venkovní posezení tu nemusí být po celý rok.');
      if (v.sportoviste) radek('Sportoviště', 'Hra zná polohu hřišť. Čáry, vybavení a tvar tribun odhaduje podle sportu a rozměrů plochy.');
      if (v.pristavy) radek('V přístavu', 'Na mapě hledáme mola, přístaviště a kotviště. Lodě a jejich místa vybírá hra. Skutečné lodě odsud mohou odplout.');
      if (v.plotyMapa || v.plotyOdhad || v.plotyDomu) radek('Ploty a zídky',
        (v.plotyMapa ? 'Mapa ukazuje průběh asi ' + v.plotyMapa + ' m oplocení. ' : '') +
        (v.plotyOdhad ? 'Kolem hřišť a areálů hra odhadla dalších ' + v.plotyOdhad + ' m. ' : '') +
        (v.plotyDomu ? 'Zahrady u domů hra rozdělila podle mezer mezi domy a druh plotu vybrala podle toho, jaké se v zemi stavějí. Skutečné hranice pozemků nezná. ' : '') +
        'Plotem neprojdeš, brankou a vraty ano. Podle hry se nedá určit, kam se ve skutečnosti smí vstoupit.');
      if (v.vjezdy) radek('Vjezdy a garáže', 'Kudy se k domu jezdí, v mapě většinou není. Hra to hledá na leteckém snímku podle barvy dlažby a trávníku. ' +
        'Kde snímek nic neukáže, vybere místo podle mezer mezi domy. Garážová vrata, auta na dvorech a povrch vjezdů jsou odhad podle zvyků v zemi.');
      if(v.obchodniDomy || v.odhadZony)radek('Typy budov',
        'Mapa rozlišuje i obchodní a průmyslové zóny. Když chybí účel domu, hra ho někdy odhadne podle těchto ploch, rozměrů a tvaru budovy.');
      const haly = v.haly ? [['Skleníky', v.haly.skleniky], ['Haly', v.haly.haly], ['Dílny a sklady', v.haly.dilny], ['Prodejny', v.haly.prodejny]].filter(q=>q[1]) : [];
      if (haly.length) radek('Haly a skleníky', 'U velkých staveb často v mapě chybí, k čemu slouží. Hra to odhadla podle rozměrů, okolí a leteckého snímku. ' +
        haly.map(q=>q.join(': ')).join(', ') + '.');
      if (v.provozovny || v.vstupy || v.vstupyCesty) radek('Výlohy a dveře',
        (v.provozovny ? 'Některé obchody a služby jsou v mapě označené bodem. ' : '') +
        (v.vstupy ? 'Počet vchodů podle bodů v mapě je ' + v.vstupy + '. ' : '') +
        (v.vstupyCesty ? 'Konce pěšin pomohly určit dalších ' + v.vstupyCesty + '. ' : '') +
        'Přesnou podobu dveří, výloh a balkonů hra odhaduje.');
      if(v.obchodniDomy) radek('Obchodní domy','Podle využití stavby, obchodů v mapě a velikosti půdorysu hra odhadla, které domy mají velké prosklené vstupy a převážně plné boční stěny.');
      if (v.halyBudov) radek('Sportovní haly', 'K rozpoznání hal pomáhají značky v mapě. Stěny a okna jsou herní model. Pokud v mapě chybí tvar střechy, odhadujeme ho.');
      if (v.ulice) radek('Život na ulici', 'Postavy a vozidla jsou vymyšlené. Oblečení se mění s počasím. Na druhy vozidel mají vliv ulice a okolní zástavba.');
      if (v.profily || v.oddeleneChodniky) radek('Sklony a chodníky', 'Podél cest a kolejí hra vyrovnává krátké hrboly výškopisu. Chodníky můžou mít vlastní trasu v mapě. Šířku, dlažbu a obrubníky většinou odhadujeme.');
      if(v.povrchyCest || v.sirkyCest) radek('Povrch cest','U cest v okolí pomohla další data OpenStreetMap. ' +
        (v.povrchyCest ? 'Druh povrchu jsme doplnili u ' + v.povrchyCest + ' cest. ' : '') +
        (v.sirkyCest ? 'Šířku jsme zpřesnili u ' + v.sirkyCest + ' cest. ' : '') +
        'Barvy a kresbu povrchů odhaduje hra.');
      if(v.odhadPovrchu) radek('Asfalt, nebo hlína', 'U ' + v.odhadPovrchu.neznamych + ' ulic mapa neříká, z čeho jsou. Podle okolních ulic, hustoty domů a zvyku v zemi hra ' +
        (v.odhadPovrchu.nezpevnenych ? 'jako nezpevněné odhadla ' + v.odhadPovrchu.nezpevnenych + ' z nich.' : 'odhadla, že jsou zpevněné.') + ' Čáry na silnici a nátěr obrubníků jsou také odhad podle země.');
      if(v.lampyMapa || v.lampyOdhad) radek('Pouliční světla', 'Z mapy máme '+v.lampyMapa+' lamp. V zastavěných ulicích hra odhadla dalších '+v.lampyOdhad+'. Dosvit a vzhled jsou herní.');
      if(v.sloupyOdhad) radek('Sloupy a dráty', 'V této zemi často vede proud nad ulicí. Mapa sloupy u ulic nezná, hra jich '+v.sloupyOdhad+' rozmístila odhadem.');
      if(zmerenySnih()) radek('Sníh', 'Open-Meteo tu teď v okolí odhaduje '+Math.max(2,Math.round(merit.sneh*100))+' cm sněhu. Kolik ho zbylo na silnicích, střechách a v kopcích, domýšlí hra.');
      else if(merit.lezi>.05) radek('Sníh', 'Jestli tu v tomhle období leží sníh, hra odhaduje z dlouhodobých teplot a srážek.');
      if(v.tunely) radek('Horské tunely','Počet průjezdů podle mapy je '+v.tunely+'. Výšku, tvar portálů a světla odhaduje hra. Krátké mezery ve skále může spojit do jediného tunelu.');
      if(v.tramMetry) radek('Tramvaje', 'V okolí je zakresleno '+(v.tramMetry/1000).toLocaleString('cs',{maximumFractionDigits:1})+' km kolejí. Počet rozpoznaných zastávek je '+v.tramZastavky+'. Pohyb vozů, troleje a barvy doplňuje hra bez jízdních řádů.');
      if(v.lanovky) radek('Lanovky','Trasy najdeme na mapě, podobu kabin, výšku lan i rozestupy sloupů odhadujeme.');
      if (v.mosty) radek('Mosty', 'Polohu mostů ukazuje mapa. Výšku nad hladinou, tvar mostovky, pilíře a zábradlí odhadla hra.');
      if (v.koleje) radek('Železnice', 'Polohu kolejí známe z mapy. Příhradové nosníky jsou odhad. Hra při přesunu na ulici vynechává koleje i neveřejné lávky.');
      if (v.zvonice) radek('Věže kostelů', 'U některých kostelů lze z půdorysu a dostupných výšek odhadnout samostatnou zvonici. Její silueta je přibližná.');
      if (v.rady) radek('Souvislé domy', 'Počet dílů seskupených do souvislých řad je ' + v.sekce + '. Odhadujeme je podle společných zdí, výšek a tvaru.');
      if (v.pruchody) radek('Průchody', 'Některé krátké pěší spojky vedou skrz budovy. Šířku, výšku i tvar průchodu odhadujeme podle mapy stavby a cest.');
      if (v.overture) radek('Podrobné budovy', 'Z mapy Overture pochází ' + v.overture + ' půdorysů včetně částí staveb.');
      if (v.podobne) radek('Podobné stavby', 'U ' + v.podobne + ' částí staveb ve výřezu jsme výšku odhadli porovnáním s podobnými stavbami v okolí.');
      if (v.domy) radek('Rozměry staveb', 'V celém výřezu u ' + v.vysky + ' půdorysů je v mapě zapsaná výška. U ' + v.patra + ' ji odvozujeme z počtu pater.');
      obsah.append(prvek('small','Eurostat · osobní auta 2024. Podíly za stát přepočítává hra, chybějící údaje odhaduje. Eurostat za úpravy ani herní model neodpovídá.'));
      for(const [kod,nazev] of [['road_eqs_carage','Stáří aut'],['road_eqs_carpda','Pohon aut']]){
        const href='https://doi.org/10.2908/'+kod;
        const a=prvek(api.odkazy()?'a':'small',nazev+' · '+kod);
        if(api.odkazy()){a.href=href;a.target='_blank';a.rel='noopener noreferrer'}
        obsah.append(a);
      }
      if (v.ortofoto) radek('Letecký snímek', 'Podle leteckého snímku odhadujeme trávníky a odstíny střech. Snímky mohou pocházet z jiného roku než mapa.');
      if (v.rso) radek('České budovy', 'S půdorysy jsme spojili údaje ČSÚ. Počet nadzemních podlaží známe u ' + v.rsoPatra + ' budov' + (v.rsoRozsah ? ', u dalších ' + v.rsoRozsah + ' známe rozpětí' : '') + '. Přiřazení i výška v metrech jsou odhady.');
      if (v.evidence) radek('Úřední evidence budov', 'S registrem ' + zdrojEvidence.nazev + ' jsme spojili ' + v.evidence.domy + ' domů. ' + [
        v.evidence.roky && 'Rok stavby známe u ' + v.evidence.roky, v.evidence.patra && 'počet podlaží u ' + v.evidence.patra].filter(Boolean).join(', ').replace(/^p/, 'P') +
        '. Podle těchto údajů hra vybírá okna, omítku a balkony. Přesnou podobu průčelí registr neuvádí, tu hra odhaduje.');
      if (v.stavby) radek('Známé stavby', 'U ' + v.stavby + ' staveb v okolí známe účel, rok nebo sloh z OpenStreetMap a Wikidat. Podle nich hra vybírá okna a střechu. Jak přesně vypadají, neví.');
      if (v.hradby?.mapa) radek('Hradby', 'Trasu hradeb známe z mapy. Pokud v ní chybí výška, odhaduje ji hra. Ve svahu zeď stoupá s terénem.');
      if (v.zastaveno) radek('Stáří zástavby', 'Kde rok stavby neznáme, pomáhá družicová mapa. Ukazuje, od kterého roku mezi lety 1985 a 2015 je místo zastavěné. Novější čtvrti proto mají novější domy.');
      if (v.dmr5g || v.dmp) radek('Český výškopis', (v.dmr5g ? 'Terén v okolí vychází z DMR 5G. ' : '') +
        (v.dmp ? 'Srovnáním povrchu se zemí jsme zpřesnili odhad výšky ' + v.dmpDomy + ' staveb nebo jejich částí. Stromy mohou zakrývat střechy.' : ''));
      if (v.spad) radek('Voda ve svahu', 'Mapa ukazuje obrysy vody. Výšku hladiny a spád řeky hra odhaduje z okolního terénu.');
      if (v.dohled) radek('Hory na obzoru', 'Reliéf v okolí do 41 km pochází z ' + (data.meta?.zaloha ? 'hrubého přehledu ETOPO.' : 'výškových dlaždic ' + zdrojVysek(data.meta) + '.') + ' Dohled závisí na počasí. Pro výhled na hory zkus v nabídce počasí Slunce.');
      if (v.usgs3dep) radek('Podklad ulic', 'Mapzen v USA kombinuje výškopis USGS NED / 3DEP s dalšími daty. Ulice v zástavbě navíc vyhlazujeme.');
      if (v.laser && !v.dmr5g) radek('Skutečný tvar terénu', 'Kopce, skály a údolí mají tvar z národního měření výšek, většinou laserem z letadla.');
      if (v.gem15) radek('Podrobnější terén', 'Tvar krajiny v okolí pomohl určit experimentální model GEM-15 s rozestupem vzorků asi 15 metrů.');
      if (v.chm) radek('Koruny stromů', 'V okolí jsme využili podrobnější mapu výšek korun CHMv2. Výšku odhaduje z družicových snímků. Jednotlivé druhy a polohu kmenů odhaduje hra.');
      if (v.openBuildings) radek('Výška ze snímků', 'U ' + v.openBuildings + ' částí staveb vycházíme z modelu Open Buildings Temporal pro rok 2023.');
      if (sn.odhady) radek('Výška okolních domů', 'U ' + sn.odhady + ' staveb jsme využili průměr z okolí podle družicové mapy GHSL z roku 2018. Na výšku konkrétního domu je taková mapa příliš hrubá.');
      if (sn.populace) radek('Ruch v ulicích', 'Počet lidí a vozidel hra odhaduje podle místních cest, domů, zastávek, denní doby a hustoty obyvatel z roku 2020. V chudších zemích, kde má auto málokdo, je vozidel méně.');
      if (sn.druzice) radek('Pohled z družice', 'Barvy země a některých střech vycházejí ze snímků Sentinel-2 z ' + (sn.letni ? 'let 2016 a 2017' : 'roku 2021') + '. Jeden bod zachycuje asi 10 × 10 m. Ze všech dostupných snímků máme odhad pro ' + sn.strechy + ' střešních ploch.');
      if (snimkyZeme.vidim('ortofoto')) radek('Letecký snímek', 'Povrch země, střechy a odstín stromů kolem tebe ukazují skutečný snímek z letadla. Vidíš na něm i auta a stíny ze dne, kdy vznikl. Ulice a trávu pod nohama a stěny domů kreslí hra.');
      if (snimkyZeme.vidim('druzice')) radek('Krajina z družice', 'Barvy krajiny na obzoru pocházejí z družice Sentinel-2. Snímek je složený z celého roku 2021 a jeden bod zachycuje asi 10 × 10 m.');
      if (snimkyZeme.vidim('leto')) radek('Letní krajina', 'Snímek hor z roku 2021 může mít zimní sníh a jeho služba občas neodpovídá. Taková místa ukazuje letní snímek stejné družice z let 2016 a 2017.');
      if (sn.prameny?.length) {
        const pocet=(n,jeden,malo,hodne)=>n+' '+(n===1?jeden:n<5?malo:hodne);
        radek('Fotky z ulic', 'V okolí jsme využili ' + pocet(sn.prameny.length,'snímek','snímky','snímků') + ' z Panoramaxu.' +
          (sn.fasady ? ' Podle nich jsme obarvili ' + pocet(sn.fasady,'fasádu','fasády','fasád') + '.' : '') +
          (sn.predpocet ? ' Část odhadů je z předem zpracované série.' : '') +
          (sn.paleta ? ' Fotky pomohly určit obvyklé odstíny v okolí.' : '') +
          (data.oblast.ulicniZelen ? ' V blízkosti záběrů pomohl odhad viditelné zeleně.' : '') +
          (sn.povrch ? ' Odstín cest nebo náměstí vychází i ze shody několika snímků.' : '') +
          (sn.vysky ? ' Z obrysů na více snímcích jsme odhadli výšku pro ' + pocet(sn.vysky,'část budovy','části budov','částí budov') + '.' : ''));
        if(sn.detail)radek('Podrobnosti z ulice',pocet(sn.detail.pocet,'záběr','záběry','záběrů')+
          ' ve vyšším rozlišení. Nejdrobnější prvky zůstávají odhadem.'+
          (sn.pamet?' Při návratu využíváme měření z této návštěvy.':'')+
          (sn.pozadi?' Další porovnání na pozadí je hotové.':''));
        if(sn.kalibrace?.upraveno)radek('Poloha fotoaparátu','Podle hran a mapy jsme upravili ' +
          sn.kalibrace.upraveno+' z '+sn.kalibrace.celkem+' záběrů. Směr i poloha mohou být dál nepřesné.');
        if(v.fotobody)radek('Pohled z více stran','Alespoň na třech snímcích jsme našli '+pocet(v.fotobody,'společný bod','společné body','společných bodů')+'.');
        const domy=sn.fotodomy;
        if(domy?.textury)radek('Povrch fasád','Podle světlých a tmavých ploch jsme odhadli členění pro '+
          pocet(domy.textury,'stěnu','stěny','stěn')+'. Materiál ani poloha otvorů nemusí odpovídat skutečnosti.');
        if(domy?.dvere||domy?.balkony||domy?.vylohy||domy?.prujezdy)
          radek('Odhady z více záběrů','Dveře '+domy.dvere+' · balkony '+domy.balkony+' · výlohy '+
            domy.vylohy+' · průjezdy '+domy.prujezdy+'.');
        if(domy?.steny)radek('Jednotlivé stěny','Z různých míst jsme viděli '+pocet(domy.steny,'stěnu','stěny','stěn')+'. '+
          (domy.osy?'U oken jsme odhadli '+pocet(domy.osy,'svislou osu','svislé osy','svislých os')+
            ' a '+pocet(domy.rady,'řadu','řady','řad')+'. ':'')+
          'Každá viditelná strana může být jiná. Skryté části dotváří hra.');
        if(v.fotostromy+v.fotokere+v.fotoploty)radek('Zeleň v záběru','Stromy '+v.fotostromy+' · keře '+v.fotokere+' · živé ploty '+v.fotoploty+
          '. '+(v.fotomerene?'Podle průsečíku pohledů jsme určili polohu a výšku pro '+
            pocet(v.fotomerene,'rostlinu','rostliny','rostlin')+'. ':'')+(sn.fotovegetace?.prostorove?
              'U části korun jsme z obrysů odhadli i tvar. Druh je odhad.':'Tvar i druh doplnila hra.'));
        if (v.plne) radek('Stěny bez oken', 'U ' + v.plne + ' stěn jsme na dvou snímcích nenašli zřetelné otvory. Okna tam hra vynechala.');
        if (v.vyplne) radek('Šířka oken', 'U ' + v.vyplne + ' průčelí jsme podle tmavších ploch odhadli podíl oken. Umístění doplnila hra.');
        if (v.cleneni) radek('Rozložení oken', 'Z opakování tmavých a světlých ploch jsme odhadli členění u ' + v.cleneni + ' průčelí. ' +
          'Shodu polohy otvorů ze dvou úhlů jsme našli u ' + v.dvojice + ' z nich.' + (v.okoli ? ' Podobný vzor dostalo dalších ' + v.okoli + ' domů v okolí.' : ''));
      }
      if (data.meta?.worldcover) radek('Pokryv krajiny', 'Mapa ESA WorldCover z roku 2021 rozlišuje lesy, louky, pole a zastavěné plochy po 10 m. Hranice zahrad a trávníků upřesňujeme podle mapy a snímků.');
      if (sn.porost && v.porost) radek('Výška porostu', 'Výšku korun odhadujeme z družicové mapy GLAD z roku 2020 po 30 metrech. Kmeny a druhy stromů doplňuje hra.');
      if (data.oblast?.everest) radek('Mount Everest', 'V okolí vrcholu jsme opravili tvar svahu podle změřené polohy a výšky 8 848,86 m.');
      if (data.oblast?.sady) radek('Sady', 'Obrysy sadů známe z mapy. Druh a rozestupy stromů jsme odhadli.');
      if (data.oblast?.vyskovyPas) radek('Ve vysokých horách', 'Vzhled krajiny odhadujeme také podle nadmořské výšky.');
      if (data.meta?.okoli) {
        const { nazev, vzdalenost } = data.meta.okoli;
        radek(vzdalenost ? 'Nedaleko středu mapy' : 'Název místa', nazev + (vzdalenost ? ' · přibližně ' + vzdalenost + ' m od středu výřezu' : '') + '. Název z mapy je orientační.');
      }
      if (data.meta?.zaloha) {
        radek('Přehledová mapa', 'Znázorňuje velké tvary souše a oceánů. Tvar pobřeží a detaily jsou přibližné.' + (data.meta.led ? ' Ledové kry rozmístila hra.' : ''));
      } else radek('Z mapy', 'Výšku kopců známe z výškových dlaždic. ' + (online ? 'V tomto náhledu mohou některé údaje chybět.' : 'Břeh, cesty a půdorysy domů určuje mapa. Družice ukazují, kde rostou lesy.') +
        ' Ve výřezu je ' + data.budovy + ' staveb a ' + data.cesty + ' cest.');
      radek('Hra doplnila', 'Chybějící barvy, okna a tvary střech, polohu kmenů, druhy rostlin, plodiny, přechody, vlny a oblohu. Lodě, slunečníky, rybářské sítě a ptáci jsou herní kulisy. Chybějící výšky budov a šířky cest odhadujeme.' +
        (lokalita.id === 'rio' ? ' Lanovka má skutečnou trasu, pohyb kabin je vymyšlený.' : ''));
      if (online && !data.meta.zaloha) radek('Živý výřez', 'Načteno ' + data.meta.vectorLoaded + ' z ' + data.meta.vectorTiles + ' mapových dlaždic. ' + (data.meta.limited ? stav.duvod : ''));
      obsah.append(prvek('small', 'Ecoregions 2017 © RESOLVE (CC BY 4.0) · Natural Earth · Wikidata · Světová banka (CC BY 4.0)' + (data.oblast?.podnebi ? ' · University of Delaware V5.01, NOAA PSL' : '')));
      if (data.meta?.maska) radek('Mezery v mapě', 'V chybějících částech jsme odhadli břeh podle světového přehledu.');
      if (data.meta?.zaloha || data.meta?.maska) obsah.append(prvek('small', 'NOAA NCEI ETOPO 2022 (CC0)'));
      if (data.meta?.mapterhorn) {
        const a = prvek(api.odkazy() ? 'a' : 'small', '© Mapterhorn · ' + (v.laser ? 'národní výškopisy a ' : '') + 'Copernicus DEM GLO-30 · mapterhorn.com/attribution');
        if (api.odkazy()) { a.href = ODKAZ_VYSEK; a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        obsah.append(a);
      }
      if (!data.meta?.zaloha) obsah.append(prvek('small', (data.meta?.mapterhorn && !data.meta.mapzen ? '' : 'Mapzen Terrain Tiles · USGS / NOAA · ') + (online ? 'OpenFreeMap © OpenMapTiles · ' : '') +
        '© OpenStreetMap contributors (ODbL 1.0) · openstreetmap.org/copyright' + (online ? '' :
          ' · © ESA WorldCover project 2021 v200 (CC BY 4.0) / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium.')));
      obsah.append(prvek('small','Povrchové materiály z ambientCG.com · CC0'));
      for (const [text, odkaz] of zdrojeModelu(merit.modely)) {
        const a = prvek(api.odkazy() ? 'a' : 'small', text);
        if (api.odkazy()) { a.href = odkaz; a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        obsah.append(a);
      }
      const naZemi = snimkyZeme.ortofota(), zBarev = ORTOFOTA[v.zdrojOrtofota], proDomy = v.obkresEsri && ORTOFOTA.esri;
      for (const z of new Set([...naZemi, zBarev, proDomy].filter(Boolean))) {
        const a = prvek(api.odkazy() ? 'a' : 'small', [z.kredit, z.nazev, [naZemi.includes(z) && 'upravený snímek na povrchu krajiny',
          z === zBarev && 'odvozené barvy a pokryv', z === proDomy && 'odvozené obrysy domů'].filter(Boolean).join(', '), z.licence].join(' · '));
        if (api.odkazy()) { a.href = z.odkaz; a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        obsah.append(a);
      }
      if (v.rso) {
        const a = prvek(api.odkazy() ? 'a' : 'small','© ČSÚ · Registr sčítacích obvodů a budov · odvozené údaje · CC BY 4.0');
        if(api.odkazy()) {
          a.href='https://csu.gov.cz/podminky_pro_vyuzivani_a_dalsi_zverejnovani_statistickych_udaju_csu';
          a.target='_blank'; a.rel='noopener noreferrer';
        }
        obsah.append(a);
      }
      if (zdrojEvidence) {
        const a = prvek(api.odkazy() ? 'a' : 'small', [zdrojEvidence.kredit, zdrojEvidence.nazev, 'odvozené údaje', zdrojEvidence.licence].join(' · '));
        if (api.odkazy()) { a.href = zdrojEvidence.odkaz; a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        obsah.append(a);
      }
      if (v.zastaveno) obsah.append(prvek('small', '© DLR 2024 · World Settlement Footprint Evolution · CC BY 4.0'));
      if (v.dmr5g || v.dmp) obsah.append(prvek('small','© ČÚZK · ' + [v.dmr5g && 'DMR 5G', v.dmp && 'DMP OK'].filter(Boolean).join(' a ') + ' · upravená výšková data · CC BY 4.0 · ags.cuzk.gov.cz/opendata/'));
      if (v.usgs3dep) obsah.append(prvek('small','USGS · NED / 3DEP · The National Map přes Mapzen'));
      if (v.gem15) obsah.append(prvek('small','GEM-15 v1.1 · This dataset is produced by Google · CC BY 4.0 · převzorkováno'));
      if (v.chm) obsah.append(prvek('small','© Meta / Data for Good a WRI · CHMv2 · Taylor Geospatial Engine Labs, CC BY 4.0 · převzorkováno · source.coop/tge-labs/meta-chm-v2'));
      if (v.openBuildings) obsah.append(prvek('small','Google Open Buildings Temporal 2023 · obsahuje upravená data Copernicus Sentinel · ODbL 1.0'));
      if (v.vida) obsah.append(prvek('small','Google–Microsoft–OSM Open Buildings © VIDA, © OpenStreetMap contributors · ODbL 1.0'));
      if (v.sportEsri || v.versatiles || v.detailyOSM) obsah.append(prvek('small','© OpenStreetMap contributors · ODbL 1.0 · ' +
        [v.sportEsri && 'OSM Leisure, Esri',v.versatiles && 'VersaTiles',v.detailyOSM && 'Overpass, OSM France'].filter(Boolean).join(' · ')));
      if (v.osmBudovy) obsah.append(prvek('small','© OpenStreetMap contributors · ODbL 1.0 · OpenStreetMap Buildings, Esri'));
      if (v.overture) obsah.append(prvek('small','© Overture Maps Foundation · © OpenStreetMap contributors · ODbL 1.0 · otevřené půdorysy včetně Google Open Buildings a Microsoft ML Buildings'));
      if (sn.letni || snimkyZeme.vidim('leto')) {
        const a = prvek(api.odkazy() ? 'a' : 'small', 'EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016 & 2017) · CC BY 4.0 · upraveno');
        if (api.odkazy()) { a.href='https://cloudless.eox.at'; a.target='_blank'; a.rel='noopener noreferrer'; }
        obsah.append(a);
      }
      if (online && (sn.druzice && !sn.letni || data.meta?.worldcover || snimkyZeme.vidim('druzice'))) obsah.append(prvek('small', '© ESA WorldCover project 2021 (CC BY 4.0) / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium.'));
      if (sn.odhady) obsah.append(prvek('small','© Evropská unie, JRC · Pesaresi a Politis (2023), GHS-BUILT-H R2023A · CC BY 4.0'));
      if (v.obkres) obsah.append(prvek('small','© Evropská unie, JRC · Pesaresi a Politis (2023), GHS-BUILT-S R2023A · CC BY 4.0'));
      if (sn.populace) obsah.append(prvek('small','© Evropská unie, JRC · Schiavina, Freire, Carioli a MacManus (2023), GHS-POP R2023A · CC BY 4.0'));
      if (sn.porost) obsah.append(prvek('small','GLAD / University of Maryland 2020 · Potapov et al. (2022), CC BY 4.0'));
      for (const p of sn.prameny || []) {
        const a = prvek(api.odkazy() ? 'a' : 'small', 'Panoramax · ' + p.autor + ' (' + p.rok + ') · ' + p.licence + ' · odvozené údaje');
        if (api.odkazy()) {
          a.href='https://api.panoramax.xyz/api/collections/' + p.sada + '/items/' + p.id;
          a.target='_blank';
          a.rel='noopener noreferrer';
        }
        obsah.append(a);
      }
      if (api.odkazy()) {
        const a = prvek('a', 'Zdroje a licence ↗');
        a.href = 'https://github.com/Garon92/svet/blob/main/' + (online ? 'docs/planeta-online.md' : 'data/planeta/README.md');
        a.target = '_blank'; a.rel = 'noopener';
        obsah.append(a);
      }
      if (!online) {
        const a = prvek('a', 'Stáhnout mapová data');
        a.href = soubor('../../data/planeta/' + lokalita.id + '.json');
        a.download = lokalita.id + '.json';
        obsah.append(a);
      }
      radek('Život kolem tebe', 'Lidé, zvířata, provoz a počasí jsou součástí hry. Skutečný svět se právě teď může lišit.');
      const m = merit;
      obsah.append(prvek('p', `${m.fps} FPS · ${m.volani} volání · ${m.hotovo}/${m.celkem} dílů · ${m.dlouhe} snímků nad 50 ms · ${m.startMs} ms do prvního snímku · srážky ${kapky.zdroj()}`));
    }
    ui.otevri(pomoc ? 'Ovládání' : 'Co víme z mapy?', obsah);
  }
  function nastaveniDne() {
    const obsah = prvek('div', '');
    obsah.className = 'zp-podminky';
    function vyber(pole, vybrane, volba, trida) {
      const seznam = prvek('div', '');
      seznam.className = 'zp-rada';
      for (const [k, popis] of Object.entries(pole)) {
        const b = prvek('button', popis);
        b.dataset[trida] = k;
        b.setAttribute('aria-pressed', vybrane === k);
        b.onclick = () => {
          volba(k);
          for (const el of seznam.children) el.setAttribute('aria-pressed', el === b);
        };
        seznam.append(b);
      }
      obsah.append(seznam);
    }
    const cas = prvek('strong', '');
    const hodiny = prvek('input', '');
    hodiny.type = 'range'; hodiny.min = 0; hodiny.max = 1439; hodiny.step = 1;
    hodiny.setAttribute('aria-label', 'Čas ve hře');
    const bezi = prvek('button', '');
    function nastav(t, plyne = false, rucne = true) {
      if (rucne) upravenyCas = true;
      stav.hodina = t; stav.plyne = plyne;
      hodiny.value = Math.floor(t * 60);
      cas.textContent = 'Čas ve hře · ' + casNaHodinach(t);
      hodiny.setAttribute('aria-valuetext', casNaHodinach(t));
      bezi.textContent = plyne ? 'Zastavit hodiny' : 'Spustit hodiny';
      bezi.setAttribute('aria-pressed', plyne);
    }
    hodiny.oninput = () => {
      nastav(+hodiny.value / 60);
      for (const el of obsah.querySelectorAll('[data-hodina]')) el.setAttribute('aria-pressed', false);
    };
    bezi.onclick = () => nastav(stav.hodina, !stav.plyne);
    nastav(stav.hodina, stav.plyne, false);
    obsah.append(cas, hodiny);
    vyber({ 7: 'Ráno', 12: 'Poledne', 18: 'Západ', 23: 'Noc' }, String(stav.hodina), (k) => nastav(+k), 'hodina');
    obsah.append(bezi, prvek('strong', 'Počasí ve hře'));
    meteo?.abort();
    const mistni = prvek('button', 'Načíst zdejší počasí a vítr');
    mistni.className = 'zp-meteo';
    const vypis=()=>{
      const v=stav.zdroj;
      mistni.setAttribute('aria-pressed',!!v);
      mistni.textContent=v ? 'Open-Meteo · '+v.teplota+' °C · '+podoby[v.pocasi]+' · vítr '+v.vitr+' m/s z '+v.smer+'°' : 'Načíst zdejší počasí a vítr';
    };
    vyber(podoby, stav.zdroj ? '' : stav.volba, (k) => {
      meteo?.abort(); stav.zdroj=null; stav.volba=k; vypis(); mistni.disabled=false;
    }, 'pocasi');
    if (api.internet() && navigator.onLine!==false) {
      vypis();
      mistni.onclick=async()=>{
        if(!api.internet() || !data) return;
        meteo?.abort();
        const akce=meteo=new AbortController();
        const timeout=setTimeout(()=>akce.abort(),4200);
        mistni.textContent='Zjišťuji počasí…'; mistni.disabled=true;
        const puvodni=data;
        try {
          const hodnoty=await pocasiVMiste(doMapy(data.origin,fyzika.p.x,fyzika.p.z),akce.signal);
          if(signal.aborted || akce.signal.aborted || !api.internet() || data!==puvodni) return;
          stav.zdroj=hodnoty;
          if(hodnoty.sneh!=null) stav.mereni={sneh:hodnoty.sneh};
          for(const el of obsah.querySelectorAll('[data-pocasi]')) el.setAttribute('aria-pressed',false);
          vypis();
        } catch {
          if(meteo===akce && mistni.disabled) mistni.textContent='Počasí se nepodařilo načíst. Zkusit znovu';
        } finally { clearTimeout(timeout); mistni.disabled=false; }
      };
      obsah.append(mistni,prvek('small','Odhad pro okolí při načtení · Open-Meteo, CC BY 4.0. Ruční volbou počasí ho vypneš.'));
    }
    obsah.append(prvek('strong','Roční období'));
    vyber(obdobi,stav.obdobi,k=>{
      stav.obdobi=k;
      if(k==='ted' && !stav.mereni && data) zjistiSneh(doMapy(data.origin,fyzika.p.x,fyzika.p.z));
    },'obdobi');
    const b = prvek('button', '');
    b.className = 'zp-zvuk';
    const napis = () => {
      b.textContent = zvuk.zapnuto() ? 'Vypnout zvuk krajiny' : 'Zapnout zvuk krajiny';
      b.setAttribute('aria-pressed', zvuk.zapnuto());
    };
    napis();
    b.onclick = () => {
      if (!prepnoutZvuk()) { b.textContent = 'Zvuk není na zařízení dostupný'; return; }
      napis();
    };
    const hlas=prvek('input',''), popis=prvek('label','Hlasitost hry');
    hlas.type='range';hlas.min=1;hlas.max=100;hlas.value=Math.round(zvuk.hlasitost()*100);
    hlas.oninput=()=>{
      zvuk.hlasitost(hlas.valueAsNumber/100);
      try{localStorage.setItem('planeta.hlasitost',zvuk.hlasitost())}catch{}
    };
    popis.className='zp-hlasitost';
    popis.append(hlas);
    obsah.append(b,popis,prvek('small','Zvuk se spouští při prvním pohybu. Vypnutí i hlasitost si hra pamatuje.'), prvek('small', 'Čas a počasí si tu můžeš zvolit. Ve hře trvá den 18 minut. V tropech zůstává řada stromů zelená celý rok.'));
    const vyhled = prvek('button', 'Schovat panely a mapku (C)');
    vyhled.className='zp-vyhled';
    vyhled.onclick=()=>{ ui.zavri(); akce('cisty'); };
    obsah.append(vyhled);
    const hotovo = prvek('button', 'Zpět do krajiny');
    hotovo.className = 'zp-potvrd';
    hotovo.onclick = ui.zavri;
    obsah.append(hotovo);
    ui.otevri('Obloha a zvuk', obsah);
  }
  async function vyfot() {
    if (ulozeni) return;
    ulozeni = true;
    const bod = doMapy(data.origin, fyzika.p.x, fyzika.p.z);
    const vyprava = vypravaNaBodu(bod);
    const misto = vyprava?.nazev || lokalita.nazev;
    try {
      if(zmenitVelikost){velikost();zmenitVelikost=false;}
      kapky.priprav(scena, kamera, stav, pocatek);
      nakresli();
      const splnil = vyprava && !mam(vyprava) && !uvod && splneno(vyprava, fyzika.p, stav, scena, kamera);
      const c = document.createElement('canvas'), pomer = Math.min(1, 1024 / Math.max(ui.platno.width, ui.platno.height));
      c.width = Math.round(ui.platno.width * pomer); c.height = Math.round(ui.platno.height * pomer);
      const g = c.getContext('2d');
      g.drawImage(ui.platno, 0, 0, c.width, c.height);
      if (!kapky.vrstva.hidden) g.drawImage(kapky.vrstva, 0, 0, c.width, c.height);
      const titulky = data.meta?.zaloha ? ['Živá planeta · NOAA ETOPO 2022 · Natural Earth', '© RESOLVE 2017 CC BY 4.0 · Wikidata'] :
        ['Živá planeta · © OpenStreetMap contributors · ODbL · ' + zdrojVysek(data.meta), lokalita.id === 'online' ?
          'OpenFreeMap © OpenMapTiles · © RESOLVE 2017 CC BY 4.0' + (data.meta.maska ? ' · NOAA ETOPO' : '') : '© ESA WorldCover 2021 v200 CC BY 4.0'];
      const radky = c.width >= 850 ? [titulky.join(' · ')] : titulky;
      const sn = data.oblast.snimky;
      const navic = [data.meta?.overture && '© Overture Maps Foundation',
        (sn.druzice && !sn.letni || data.meta?.worldcover || snimkyZeme.vidim('druzice')) && 'ESA WorldCover / Sentinel-2 2021',
        (sn.letni || snimkyZeme.vidim('leto')) && 'EOxCloudless (cloudless.eox.at) by EOX IT Services GmbH',
        sn.porost && 'GLAD / UMD 2020', (sn.odhady || sn.populace || data.meta?.obkres) && 'EU, JRC GHSL'].filter(Boolean);
      if (navic.length) radky.push(navic.join(' · ') + ' · podrobnosti v Data');
      if (data.meta?.vida) radky.push('Google–Microsoft–OSM Open Buildings © VIDA · © OpenStreetMap contributors · ODbL 1.0');
      if (data.meta?.sportEsri) radky.push('OSM Leisure, Esri');
      if (data.meta?.versatiles) radky.push('VersaTiles');
      if (data.meta?.detailyOSM) radky.push('Overpass, OSM France');
      if (data.meta?.osmBudovy) radky.push('© OpenStreetMap contributors · ODbL 1.0 · OpenStreetMap Buildings, Esri');
      if (data.meta?.rso) radky.push('© ČSÚ · Registr sčítacích obvodů a budov · odvozené údaje · CC BY 4.0');
      const naZemi = snimkyZeme.ortofota(), zBarev = ORTOFOTA[data.meta?.zdrojOrtofota];
      for (const z of naZemi) radky.push([z.kredit, z.nazev, 'upraveno', z.licence].join(' · '));
      if (zBarev && !naZemi.includes(zBarev)) radky.push([zBarev.kredit, zBarev.nazev, 'odvozené barvy a pokryv', zBarev.licence].join(' · '));
      if (data.meta?.obkresEsri && zBarev !== ORTOFOTA.esri && !naZemi.includes(ORTOFOTA.esri)) radky.push([ORTOFOTA.esri.kredit, ORTOFOTA.esri.nazev, 'odvozené obrysy domů'].join(' · '));
      if (data.meta?.mapterhorn) radky.push('Výšky · národní výškopisy a Copernicus DEM GLO-30 · mapterhorn.com/attribution');
      if (data.meta?.dmr5g || data.meta?.dmp) radky.push('© ČÚZK · odvozený výškopis · CC BY 4.0');
      const kEvidenci = evidence.find((z) => z.id === data.meta?.evidence?.zdroj);
      if (kEvidenci) radky.push([kEvidenci.kredit, 'odvozené údaje o domech', kEvidenci.licence].join(' · '));
      if (data.meta?.usgs3dep) radky.push('USGS · NED / 3DEP · The National Map přes Mapzen');
      if (data.meta?.gem15) radky.push('GEM-15 v1.1 · This dataset is produced by Google · CC BY 4.0 · převzorkováno');
      if (sn.chm) radky.push('CHMv2 © Meta / WRI a Taylor Geospatial Engine Labs · převzorkováno · CC BY 4.0');
      if (data.meta?.openBuildings) radky.push('Google Open Buildings Temporal 2023 · upravená data Copernicus Sentinel · ODbL 1.0');
      if (stav.zdroj || zmerenySnih()) radky.push('Počasí a výška sněhu v okolí · Open-Meteo · CC BY 4.0');
      if (zdrojeModelu(merit.modely).length) radky.push('Modely aut a lidí · Sketchfab, ACCAD, 100STYLE · CC BY · autoři v Data');
      if (sn.prameny) radky.push('Panoramax · odvozené údaje · ' + [...new Set(sn.prameny.map(p=>p.autor + ' ' + p.licence))].join(' · '));
      radky.unshift('Herní model · ' + stavPodkladu(data).text);
      const paticka = 7 + radky.length * 15;
      g.fillStyle = '#0a213bcc'; g.fillRect(0, c.height - paticka, c.width, paticka);
      g.font = '12px system-ui'; g.fillStyle = '#fff';
      radky.forEach((radek, i) => g.fillText(radek, 8, c.height - paticka + 15 * (i + 1), c.width - 16));
      const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', .88));
      if (!await api.denik.snimekPlanety(misto, bod, blob)) throw new Error();
      if (splnil) api.pas.objev('planetaFoto', klic(vyprava));
      if (!signal.aborted) ui.rekni(splnil ? 'Výprava splněna! ' + misto + ' máš v deníku.' :
        vyprava && !mam(vyprava) ? 'Fotka uložena. ' + vyprava.ukol : 'Fotka je v deníku v cestovatelském pasu.', 4400);
    } catch { if (!signal.aborted) ui.rekni('Fotku se nepodařilo uložit. Zkontroluj volné místo.'); }
    finally { ulozeni = false; }
  }
  function akce(j, dx, dy) {
    if (j === 'zpet') return d.close();
    if (j === 'mista' && grafika && !grafika.getContext().isContextLost()) return nabidka();
    if (!pripraveno) return;
    if(j==='hlas'){prepnoutZvuk();ui.platno.focus({preventScroll:true});return}
    if(j==='zrusCil'){cil=null;ui.platno.focus({preventScroll:true});return}
    if(j==='okoli'){
      const obsah=prvek('div','');
      if(!okoli(obsah))obsah.append(prvek('p','V načtené části modelu jsme nenašli hřiště ani průchod. Ve skutečnosti tu mohou být.'));
      return ui.otevri('Hřiště a průchody',obsah);
    }
    if (j === 'cisty') {
      d.classList.toggle('zp-ciste');
      ui.platno.focus({preventScroll:true});
      return;
    }
    if (j === 'puvod') return vrstva(!puvod);
    if (j === 'poznej') return poznej(dx, dy);
    if (j === 'den') return nastaveniDne();
    if (j === 'pomoc' || j === 'info') return informace(j === 'pomoc');
    uvod = 0;
    const p = fyzika.p;
    if (j === 'auto' && !p.leti) {
      if(ridic) {
        if(!ridic.vystup(fyzika,svet.auta)) return ui.rekni('Není kudy vystoupit. Popojeď kousek.');
        zrusAuto();
        fyzika.pokracuj();
        ui.rekni(uspora ? 'Zaparkováno. Tlačítkem Nastoupit se vrátíš.' : 'Zaparkováno. E tě vrátí za volant.');
      } else {
        ridic=nastup(fyzika,svet.auta);
        if(!ridic) return ui.rekni('Přijdi blíž k osobnímu autu nebo dodávce a zvol Nastoupit.');
        vuz=modelRidice(T,ridic.vuz);
        scena.add(vuz);
        prvni=dalekohled=false;
        ui.rekni(uspora ? 'Kolečkem řídíš i couváš. Tlačítkem Vystoupit zaparkuješ.' : 'WASD · řízení    Mezera · brzda    E · vystoupit');
      }
    }
    if (ridic && (j === 'ulice' || j === 'raketa')) return ui.rekni('Nejdřív vystup z auta pomocí E.');
    if (j === 'ulice') {
      const cil=nejblizsiUlice(data,fyzika);
      if(cil) {
        const {x,y,z,smer,vzd}=cil;
        Object.assign(p,{x,y,z,smer,sklon:-.044,vyska:0,rychlost:0,vy:0,stoji:true,leti:false,pristava:false});
        fyzika.pokracuj();
        prvni=true; dalekohled=false;
        ui.rekni(vzd<1 ? 'Pohled z ulice' : 'Pěší cesta · přesun o '+Math.round(vzd)+' m');
      } else ui.rekni('Do 150 m jsme v mapě nenašli vhodnou cestu.');
    }
    if (j === 'raketa') fyzika.jetpack();
    if (j === 'nahoru' && !ridic) fyzika.skok();
    if (j === 'oci') { prvni = !prvni; dalekohled = false; }
    if (j === 'dalekohled') dalekohled = !dalekohled;
    if (j === 'fotka') vyfot();
    if (j === 'rozhled') {
      const k = dalekohled ? .0011 : .0046;
      if(ridic) { p.rozhled+=dx*k; p.rozhlizi=true; }
      else p.smer += dx * k;
      p.sklon = omez(p.sklon - dy * k, -1.42, 1.24);
    }
    ui.platno.focus({ preventScroll: true });
  }

  const pocatek = new T.Vector3();
  // Chyba v jednom snímku dřív obraz zastavila navždy, protože se opakovala v každém dalším.
  // Vadný snímek teď přeskočíme, a když jich je dvacet za sebou, postavíme krajinu na místě znovu.
  let vadnych = 0, obnoveno = -Infinity, nakresleno = false;
  function krok(t) {
    if (!pripraveno || !d.open) return;
    snimek = requestAnimationFrame(krok);
    nakresleno = false;
    try { kresliSnimek(t); }
    catch (e) {
      if (!vadnych) console.error('Snímek hry se nepovedl.', e);
      if (!nakresleno) vadnych++;
      if (vadnych < 20) return;
      vadnych = 0;
      if (t - obnoveno < 30000) return chyba('Hra se zasekla. Vrať se na glóbus a zkus to znovu.');
      obnoveno = t;
      const { x, z } = fyzika?.p || {};
      return spust({ ...lokalita, start: Number.isFinite(x + z) ? [x, z] : lokalita.start });
    }
    if (nakresleno) vadnych = 0;
  }
  // Dokud je vidět úvodní obrázek, čekání na kartu nevadí. Za letu by kvůli němu obraz stál.
  let zahrato = false;
  function zahrejKartu() {
    let vzory;
    try {
      // Vzorky stačí jednou za hru, přeložené shadery si karta podrží i pro další místa.
      if (!zahrato) vzory = svet.vzory();
      preklad.zahrej(scena, vzory?.site);
      preklad.podrz();
      zahrato = true;
    } catch (e) { console.error('Příprava grafické karty se nepovedla.', e); }
    vzory?.uklid();
  }
  function kresliSnimek(t) {
    if (ui.pauza()) { zvuk.krok(null, null, null, true); posledni = okno = t; pocet = 0; ui.uvolni(); return; }
    const rozdil = t - posledni;
    if (api.uspora && rozdil < 31) return;
    const dt = omez(rozdil / 1000, .001, .08);
    posledni = t;
    const vstup = ui.vstup(!!ridic);
    cekani = Math.max(0, cekani - dt);
    uvod = vstup.some(Boolean) ? 0 : Math.max(0, uvod - (cekani ? 0 : dt));
    cesta.pracuj(dt);
    const nejvic = cesta.tempo(dt, vstup);
    if(ridic) ridic.krok(fyzika,svet.auta,dt,...vstup,nejvic);
    else fyzika.krok(dt, ...vstup, nejvic);
    // Po přistání z glóbu i u okraje balíčku počkej, až se hráč vydá na cestu.
    if (!uvod && (vstup[0] || vstup[1] || ridic?.rychlost)) cesta.krok(t);
    if (!uvod) cesta.dostav(t);
    const { p, zem } = fyzika;
    den.krok(dt, data, p);
    zvuk.krok(p, stav, data, false);
    const { model } = postava;
    const pristani = klesani ? 0 : (uvod / 3.2) ** 3;
    const y = p.y + pristani * 140;
    const smer = vstup[1] < 0 && !p.leti ? -1 : 1;
    const bokem = vstup[0] && p.stoji ? Math.atan2(smer*vstup[0], Math.abs(vstup[1])) : 0;
    let videt = pohled(kamera, p, zem, y, pristani, prvni, dalekohled);
    if (klesani) {
      videt = klesani.krok(kamera, p, zem, dt, uvod, d.clientHeight, videt);
      if (klesani.konec()) klesani = null;
    }
    model.visible = videt && !ridic;
    zaZady.value = model.visible ? 1 : 0;
    if(ridic) {
      ridic.zobraz(vuz,p,dt,1-stav.den,videt);
      if(!videt && !dalekohled && !kabina) {
        kabina=interier(T,ridic.vuz,data.oblast.vlevo);
        scena.add(kabina.skupina);
      }
      kabina?.krok(p,kamera,ridic.rejdy,ridic.rychlost,!videt && !dalekohled);
    }
    model.position.set(p.x, y, p.z);
    model.rotation.y = -p.smer - bokem;
    if(!ridic) postava.krok(dt, p.rychlost, p.leti || pristani > .002, p.stoji && pristani < .002, p.vy, smer);
    // Odečti stejný počátek od celé scény i kamery, fyzika dále pracuje v souřadnicích výřezu.
    pocatek.set(Math.round(p.x / DIL) * DIL, 0, Math.round(p.z / DIL) * DIL);
    scena.position.copy(pocatek).negate();
    svet.krok(model.position, kamera.position, dt, pocatek, p.vyska + pristani * 140, stav, p, kamera);
    kamera.position.sub(pocatek);
    snimkyZeme.krok(grafika, data.origin, p, dt);
    if(zmenitVelikost){velikost();zmenitVelikost=false;}
    kapky.priprav(scena, kamera, stav, pocatek);
    if (!merit.startMs) zahrejKartu();
    else zvuk.priprav(3);
    nakresli();
    nakresleno = true;
    if (!(snimky++ % 3)) {
      p.autoPobliz=!!pobliz(fyzika,svet.auta);
      Object.assign(merit,{ridi:!!ridic,autoPobliz:p.autoPobliz,kmh:Math.round((ridic?.rychlost||0)*3.6),smer:p.smer});
      ui.ukaz(p, prvni, dalekohled, casNaHodinach(stav.hodina),cil);
      Object.assign(merit,{cil:cil?.typ,otacky:p.otacky,stupen:p.stupen,motor:p.motor});
      if (pripraveno) ui.snimky(snimkyZeme.ortofota(), snimkyZeme.vidim('druzice'), snimkyZeme.vidim('leto'), stav.zdroj || zmerenySnih());
      Object.assign(merit, { srazky: kapky.zdroj(), hodina: stav.hodina, pocasi: stav.pocasi, obdobi: stav.rok?.jmeno, meteo: !!stav.zdroj, lezi: stav.lezi, sneh: stav.mereni?.sneh, zvuk: zvuk.zapnuto(), x: p.x, z: p.z, vyska: p.vyska, rychlost: p.rychlost, vyskaKamery: kamera.position.y-y, leti: p.leti, stoji: p.stoji, uvod, sirka: ui.platno.width, vyskaPlatna: ui.platno.height });
    }
    if (!merit.startMs) {
      merit.startMs = Math.round(performance.now() - start);
      cekani = ui.odkryj(klesani ? klesani.zvetseni(d.clientHeight, kamera.fov) : 1, zaber?.posun, !api.bezPohybu && !api.uspora);
    }
    if (rozdil > 50) merit.dlouhe++;
    pocet++;
    if (t - okno >= 1000) {
      const { render, memory } = grafika.info;
      merit.fps = Math.round(pocet * 1000 / (t - okno));
      Object.assign(merit, { volani: render.calls, trojuhelniky: render.triangles, geometrie: memory.geometries,
        textury: memory.textures, pametMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null });
      [merit.hotovo, merit.celkem] = svet.stav();
      merit.modely = svet.modely;
      const plynule = plynulost(merit.fps, api.uspora);
      // Ustálený pokles snímkové frekvence omezí počet podrobných
      // dlaždic. Větší prodleva při vracení detailu brání přepínání tam a zpět.
      if(merit.startMs && t-start>3400 && !document.hidden){
        rychlych=plynule>=49 ? rychlych+1 : 0;
        pomalych=plynule<29 ? pomalych+1 : 0;
        if(pomalych>=3 || rychlych>=9 && jemnost.meritko>=.95){
          kvalita=svet.detail(kvalita+(pomalych>=3 ? -1 : 1));
          rychlych=pomalych=0;
        }
      }
      merit.detail=kvalita;
      merit.obraz=ui.platno.width+' × '+ui.platno.height;
      // Těsně po přistání se krajina teprve staví, o rychlosti počítače to nic neříká.
      if (merit.startMs && t - start > merit.startMs + 3000) {
        const { overeno } = jemnost;
        if (jemnost.vterina(plynule, !uvod && !vstup.some(Boolean) && !(p.rychlost > 1))) zmenitVelikost = true;
        if (jemnost.overeno !== overeno) zapisObraz();
      }
      okno = t; pocet = 0;
    }
  }

  css.onload = () => {
    if (signal.aborted) return;
    d.style.opacity = '';
    try {
      grafika = new T.WebGLRenderer({ canvas: ui.platno, antialias: !uspora, alpha: false, logarithmicDepthBuffer:true,
        reversedDepthBuffer: presnaHloubka(ui.platno, !uspora) });
      merit.hloubka = grafika.capabilities.reversedDepthBuffer ? 'obracena' : 'logaritmicka';
      // Dotaz na výpis překladače čeká, až karta dožene celou frontu. Za letu by obraz stál.
      grafika.debug.checkShaderErrors = false;
      preklad = shadery(grafika, kamera);
      mekkaSvetla(T, grafika);
      okrajStinu(T);
      stinLicem(T);
      grafika.shadowMap.enabled = !uspora;
      grafika.shadowMap.type = T.PCFShadowMap;
    } catch {
      return ui.chyba('Pro výpravu potřebuješ WebGL 2. Zkus jiné zařízení nebo se vrať na glóbus.');
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden) zvuk.krok(null, null, null, true); }, { signal });
    window.addEventListener('resize',()=>{zmenitVelikost=true;},{signal});
    ui.platno.addEventListener('webglcontextlost', () => chyba('Grafika se zastavila. Vrať se na glóbus a zkus to znovu.'), { signal });
    spust(prvniMisto);
  };
  css.onerror = () => { d.close(); api.chyba(); };
  document.body.append(d);
  // Než dorazí styly, je dál vidět glóbus.
  if (zaber?.obraz) d.style.opacity = 0;
  d.showModal();
  document.head.append(css);
}
