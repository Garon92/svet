// Nejdřív terén a kolize, potom geometrie v pořadí podle vzdálenosti.
// Během letu existuje nejvýše jeden soused. Každý worker patří k jedinému výřezu.
import * as T from '../vendor/three-187/three.module.js';
import { pametFotografii } from './foto-pamet.js?v=433f4177';
import { krajina } from './krajina.js?v=433f4177';
import { pohyb } from './pohyb.js?v=433f4177';
import { DIL, vBudove } from './prostor.js?v=433f4177';
import { soused, mistniBod, predpoved, prenes, prechod, zmerRychlost, doKraje, stropKeKraji, vyrovnejTempo, NEJRYCHLEJI } from './cesta.js?v=433f4177';
import { POSTAVA } from './meritko.js?v=433f4177';
import { chvili, najednou } from './po-kouscich.js?v=433f4177';
// Kdo je blíž než šest vteřin od kraje, nečeká na díly, které před sebou neuvidí.
const SPECH = 6;
// Jeden veřejný dotaz na oplocení i při rychlém střídání směrů letu.
let dalsiOkraje=0;
const fotografie=pametFotografii();
const adresa = new URL('./svet.js', import.meta.url);
adresa.search = new URL(import.meta.url).search;

async function mapaOdpovida() {
  try {
    const r = await fetch('https://tiles.openfreemap.org/planet', { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(5000) });
    return r.ok && !!(await r.arrayBuffer()).byteLength;
  } catch { return false; }
}

export function proud({ uspora, internet, letecky, grafika, shadery, pocasi, oznam, zmena, chyba }) {
  let aktivni, dalsi, nahrada, odklad = 0, kandidat, od = 0, bezCile = 0, minule, rychlost = [0, 0];
  // Kolik vteřin trvá podklad světa a jeden díl a kolik dílů je potřeba k výměně. První odhad
  // dá přistání, každý další soused ho upřesní.
  const doba = { podklad: 8, dil: .15, dilu: 16 };
  const uprav = (co, s) => { doba[co] += .5 * (s - doba[co]); };
  const naDily = () => doba.dilu * doba.dil, priprava = () => 1.15 * (doba.podklad + naDily());
  let strop = NEJRYCHLEJI, brzdi = 0, receno = -Infinity;
  // Rozestavěné světy, do kterých hráč nakonec nevletěl. Dostaví se a hned uklidí, po půlce stavby
  // by zůstaly viset sdílené modely a snímky.
  const odpad = [];

  function zahod(a) {
    if (!a || a.zavreno) return;
    a.zavreno = true;
    a.worker?.terminate();
    if (a.stavba) odpad.push(a);
    else a.svet?.zrus();
  }
  function dostavAZrus(a) {
    try { najednou(a.stavba); } catch { /* Rozbitý svět nemá co uklízet. */ }
    a.stavba = null;
    a.svet?.zrus();
  }
  // Opuštěný svět zmizí, až se nový párkrát vykreslí. Do té doby drží přeložené shadery. Bez
  // nich by je karta překládala znovu a obraz by se při každé výměně na třetinu sekundy zastavil.
  let opusteny;
  function uklid() {
    clearTimeout(opusteny?.kdy);
    opusteny?.svet.zrus();
    opusteny = null;
  }
  function opust(a) {
    uklid();
    shadery().podrz();
    a.zavreno = true;
    a.worker?.terminate();
    opusteny = { svet: a.svet, kdy: setTimeout(uklid, 500) };
  }
  // Postaví svět a připraví ho ke vstupu. Za letu to jde po kouscích mezi snímky, viz pracuj().
  function* osidli(a, navazat, dostavba) {
    const { m, zaklad: z } = a;
    // Po výměně světů už soused není, od té doby si nový svět nové díly osadí sám.
    const porost = navazat && !dostavba ? ({ x, z, detail }) => {
      if (!aktivni?.svet || aktivni === a) return;
      const [i, j] = m.mrizka.map((v, k) => 4 * (v - aktivni.m.mrizka[k])), p = aktivni.svet.porost(x + i, z + j, detail);
      return p && { ...p, posun: [i * DIL, j * DIL] };
    } : undefined;
    const bod = a.bod = navazat ? mistniBod(aktivni.m, aktivni.fyzika.p, m) : m.start || z.data.spawn;
    a.svet = yield* krajina(a.scena, a.worker, z, m.id, uspora, letecky, grafika(), bod, porost);
    if (a.zavreno) return;
    a.fyzika = pohyb(z.data, bod, m.smer, oznam, pocasi);
    if (!navazat) return shadery().svetla(a.scena);
    // Na slabším počítači nebude čekat na vzdálené díly, které stejně nekreslí.
    a.svet.detail(aktivni.svet.detail());
    // Karta zatím překládá shadery, které dnešní svět nemá. V jednom snímku by to obraz zastavilo.
    for (const cast of a.svet.casti()) {
      yield;
      if (a.zavreno) return;
      shadery().chystej(cast, a.scena);
      a.nahrat.push(cast);
    }
    a.pripraveno = true;
  }
  // V každém snímku kousek práce na dalším světě. Při nízké snímkové frekvenci delší, ať nečekáme věčně.
  function pracuj(dt) {
    const ms = Math.min(12, Math.max(4, 250 * dt)), dalsiSvet = dalsi || nahrada;
    for (const a of [aktivni, dalsiSvet]) {
      if (!a) continue;
      try {
        if (a.stavba) {
          if (chvili(a.stavba, ms)) a.stavba = null;
        } else for (const konec = performance.now() + ms; performance.now() < konec;) {
          if (a.zpravy.length) a.prijmi(a.zpravy.shift());
          else if (a !== aktivni && a.nahrat.length && shadery().hotovo()) shadery().nahraj(a.nahrat.shift(), a.scena);
          else break;
        }
      } catch (e) {
        console.error('Krajinu se nepovedlo postavit.', e);
        a.stavba = null;
        a.selhani();
      }
    }
    if (odpad.length && !dalsiSvet?.stavba) {
      const a = odpad[0];
      let konec = true;
      try { konec = chvili(a.stavba, ms); } catch { /* Rozbitý svět nemá co uklízet. */ }
      if (konec) { odpad.shift(); a.stavba = null; a.svet?.zrus(); }
    }
    // Vlákno mohlo skončit i potichu. Bez téhle pojistky by hráč stál na kraji navždy.
    const b = dalsi || nahrada;
    if (!b || b.stavba || b.zpravy.length || b.svet && !b.svet.cekaNaDil()) return;
    b.ticho += dt;
    if (b.ticho > (b.svet ? 30 : Math.max(45, 4 * doba.podklad))) b.selhani();
  }
  function nacti(m, navazat, dostavba) {
    // Zprávy sousedního světa čekají na chvíli mezi snímky, „ticho“ měří vteřiny od poslední z nich.
    if (navazat && aktivni.dilu && !aktivni.zmereno) {
      aktivni.zmereno = true;
      doba.dil = (aktivni.posledniDil - aktivni.podkladOd) / 1000 / aktivni.dilu;
    }
    const a = { m, scena: new T.Scene(), od: performance.now(), ticho: 0, zpravy: [], nahrat: [], dilu: 0 };
    if (navazat) letecky.chystej(m.origin);
    else letecky.pristan(m.origin, m.start);
    a.selhani = selhani;
    function selhani(text) {
      if (a.zavreno) return;
      // Kdo už krajinu vidí, o ni kvůli chybě ve vlákně nepřijde, jen mu může chybět některý díl.
      if (a === aktivni && a.svet) return;
      zahod(a);
      if (a === nahrada) nahrada = null;
      else if (a === dalsi) {
        dalsi = null;
        odklad = performance.now() + 5500;
        oznam('Další krajinu se nepovedlo načíst. Za chvíli to zkusíme znovu.');
      } else chyba(text);
    }
    try {
      const w = a.worker = new Worker(adresa, { type: 'module' });
      w.onerror = () => selhani('Příprava krajiny se nepovedla. Zkus jiné místo nebo obnov stránku.');
      w.onmessage = ({ data: z }) => {
        if (a.zavreno) return;
        a.ticho = 0;
        if (z.druh === 'chyba') return selhani(m.id === 'online' ? z.chyba : 'Chybí mapová data. Zkus to znovu s připojením k internetu.');
        if (a.zaklad) {
          if (a !== aktivni || a.zpravy.length) a.zpravy.push(z);
          else a.prijmi(z);
          return;
        }
        if (!z.data) return;
        a.zaklad = z;
        a.data = z.data;
        a.podkladOd = performance.now();
        const trvalo = (a.podkladOd - a.od) / 1000;
        if (navazat) uprav('podklad', trvalo);
        else doba.podklad = .8 * trvalo;
        a.stavba = osidli(a, navazat, dostavba);
        if (navazat) return;
        try {
          najednou(a.stavba);
          a.stavba = null;
          zmena(a, false);
        } catch (e) {
          console.error('Krajinu se nepovedlo postavit.', e);
          a.stavba = null;
          chyba('Příprava krajiny se nepovedla. Zkus jiné místo nebo obnov stránku.');
        }
      };
      a.prijmi = z => {
        if (z.druh === 'dil') {
          const dil = a.svet.pridej(z);
          a.dilu++;
          a.posledniDil = performance.now();
          if (dil && a !== aktivni) {
            shadery().chystej(dil, a.scena);
            a.nahrat.push(dil);
          }
          return;
        }
        if (z.druh === 'zaplaty') return letecky.zalep(m.origin, z.zaplaty);
        if(z.druh==='fotopamet'||z.druh==='upresneni'){
          if(internet())fotografie.uloz(z.zaznam,performance.now());
          else{fotografie.smaz();return;}
          if(z.druh==='upresneni'){
            Object.assign(a.data.oblast.snimky,z.snimky);
            for(const [i,d] of z.zmeny)Object.assign(a.data.domy[i],d);
            a.svet.obnovFotky(z.obnovit);
          }
        }
      };
      const pruzkumPMTiles = ['localhost','127.0.0.1','[::1]'].includes(location.hostname) &&
        new URLSearchParams(location.search).get('pruzkum')==='overture';
      const online=internet() && navigator.onLine!==false;
      const okraje=online && m.id==='online' && performance.now()>=dalsiOkraje;
      if(okraje)dalsiOkraje=performance.now()+6000;
      if(!online)fotografie.smaz();
      const fotoPamet=online && m.id==='online' && !navigator.connection?.saveData ?
        fotografie.najdi(m.origin,performance.now()) : undefined;
      w.postMessage({ id: m.id, bod: m.origin, pruzkumPMTiles, fotoPamet, obkres: navazat && !dostavba ? aktivni?.data?.obkres : undefined, letadla: navazat && !dostavba ? aktivni?.data?.letadla : undefined, posunMapy: navazat && !dostavba ? aktivni?.data?.posunMapy : undefined, uspora, soused:navazat && !dostavba, internet:online, letecky:letecky.aktivni(m.origin), okraje, puvod: m.puvod, mrizka: m.mrizka,
        dopad: m.id==='online' && (!navazat || dostavba) && !m.start && !m.klic ? { smer:m.smer || 0 } : null });
    } catch { queueMicrotask(() => selhani('Prohlížeč neumí připravit mapu na pozadí.')); }
    return a;
  }
  function zrus() {
    uklid();
    zahod(aktivni); zahod(dalsi); zahod(nahrada);
    odpad.splice(0).forEach(dostavAZrus);
    aktivni = dalsi = nahrada = kandidat = minule = null;
    odklad = bezCile = brzdi = 0;
    strop = NEJRYCHLEJI;
    rychlost = [0, 0];
  }
  // Předá hráče připravenému sousedovi.
  function vymen(t) {
    const { m, svet, fyzika: { p } } = aktivni, [x, z] = mistniBod(m, p, dalsi.m);
    const [i, j] = dalsi.m.mrizka.map((v, k) => 4 * (v - m.mrizka[k]));
    dalsi.svet.okoli(x, z, vpred());
    dalsi.chybi = dalsi.svet.chybi(x, z, p.smer, (a, b) => svet.ma(a + i, b + j), doKraje(p, rychlost) < SPECH);
    if (dalsi.chybi) return false;
    if (!dalsi.zmereno) {
      dalsi.zmereno = true;
      if (dalsi.dilu) { uprav('dilu', dalsi.dilu); uprav('dil', (performance.now() - dalsi.podkladOd) / 1000 / dalsi.dilu); }
    }
    if (!prechod(m, p, dalsi.m)) return false;
    // Na kartu počkáme, ale jen chvíli. Pomalá by hráče držela u kraje.
    dalsi.naRade ??= t;
    if (t - dalsi.naRade < 2500 && (dalsi.nahrat.length || !shadery().hotovo())) return false;
    const stary = aktivni;
    aktivni = dalsi;
    kandidat = dalsi = null;
    prenes(m, p, aktivni.m, aktivni.fyzika, stary.data.waterLevel - aktivni.data.waterLevel);
    minule = { t, x, z };
    zmena(aktivni, true);
    opust(stary);
    return true;
  }
  function krok(t) {
    const { m, fyzika: { p } } = aktivni;
    const ted = { t, x: p.x, z: p.z };
    rychlost = zmerRychlost(rychlost, minule, ted);
    minule = ted;
    if (dalsi?.pripraveno && vymen(t) || t < odklad) return;
    const cil = soused(m, p, rychlost, priprava());
    if (!cil) {
      kandidat = null;
      bezCile ||= t;
      // Kdo jen odbočil, ten se k rozestavěnému sousedovi může za chvíli vrátit.
      if (dalsi && (t - bezCile > 20000 || Math.max(...mistniBod(m, p, dalsi.m).map(Math.abs)) > 1000)) { zahod(dalsi); dalsi = null; }
      return;
    }
    bezCile = 0;
    // Než začneme stahovat, necháme krátce ustálit směr na rozhraní dvou čtverců.
    const klic = cil.mrizka.join();
    if (klic !== kandidat) { kandidat = klic; od = t; }
    // Rozestavěný soused zůstane, dokud hráče dokáže převzít i jinudy, než se čekalo.
    if (t - od <= 220 || dalsi && (dalsi.m.mrizka.join() === klic || prechod(m, predpoved(p, rychlost, priprava()), dalsi.m))) return;
    zahod(dalsi); zahod(nahrada);
    nahrada = null;
    dalsi = nacti(cil, true);
  }
  const vpred = () => { const v = Math.hypot(...rychlost); return v > 3 ? rychlost.map(q => q / v) : [0, 0]; };
  // Za kolik vteřin nejspíš bude hotový svět, který hráče převezme v daném místě na kraji.
  function zbyva(kraj) {
    const ted = performance.now();
    if (!dalsi || !prechod(aktivni.m, kraj, dalsi.m)) return Math.max(0, odklad - ted) / 1000 + priprava();
    const uz = (ted - dalsi.od) / 1000, podklad = dalsi.zaklad ? (ted - dalsi.podkladOd) / 1000 : 0;
    // Když se příprava protáhne přes odhad, čekáme, že bude trvat ještě o polovinu déle.
    if (!dalsi.zaklad) return Math.max(1.15 * doba.podklad - uz, .5 * uz) + naDily();
    if (!dalsi.pripraveno) return Math.max(1.15 * naDily() - podklad, .5 * podklad, .4);
    return dalsi.chybi ? dalsi.chybi * doba.dil + .4 : dalsi.naRade ? .4 : 0;
  }
  // Nejvyšší rychlost pro pohyb daným směrem, aby hráč ke kraji nedoletěl dřív, než bude kam.
  function tempo(dt, [bokem, rovne, , rychle]) {
    const { p } = aktivni.fyzika, s = Math.sin(p.smer), c = Math.cos(p.smer), jede = bokem || rovne;
    // Auto volant jen natáčí, jede vždy dopředu nebo dozadu.
    if (p.ridi) { bokem = 0; rovne ||= 1; }
    const d = Math.hypot(bokem, rovne), smer = [(c * bokem + s * rovne) / d, (s * bokem - c * rovne) / d];
    strop = vyrovnejTempo(strop, d ? stropKeKraji(p, smer, zbyva) : NEJRYCHLEJI, dt);
    brzdi = jede && strop < .5 * (p.ridi ? 20 : !p.leti ? POSTAVA.chuze : rychle ? POSTAVA.rychlyLet : POSTAVA.let) ? brzdi + dt : 0;
    if (brzdi > 1.2 && performance.now() - receno > 30000) {
      receno = performance.now();
      oznam('Zpomalujeme, další krajina se ještě chystá.');
    }
    return strop;
  }
  // Na pomalé síti se mapa při přistání nemusí stihnout a hráč stojí na louce
  // místo ve městě. Zkoušíme ji dál a město kolem něj dostavíme, až dorazí.
  function dostav(t) {
    const a = aktivni, chybi = a?.data?.meta?.mapaChybi;
    if (!chybi || !a.svet || a.m.id !== 'online') return;
    if (!nahrada) {
      a.znovu ??= t + 2200;
      if (dalsi || t < a.znovu || !internet() || navigator.onLine === false) return;
      a.pokusu = (a.pokusu || 0) + 1;
      a.znovu = Infinity;
      // Nejdřív jen krátký dotaz, jestli mapa odpovídá. Celá krajina se chystá až potom.
      mapaOdpovida().then(ano => {
        if (a !== aktivni || a.zavreno) return;
        a.znovu = performance.now() + (ano ? 9000 * a.pokusu : Math.min(30000, 1700 * 1.4 ** a.pokusu));
        if (ano && !dalsi && internet()) nahrada = nacti(a.m, true, true);
      });
      return;
    }
    const b = nahrada, { p } = a.fyzika;
    if (!b.pripraveno) return;
    if ((b.data.meta?.mapaChybi || 0) >= chybi) { zahod(b); nahrada = null; return; }
    b.svet.okoli(p.x, p.z);
    const [hotovo, celkem] = b.svet.stav();
    if (!celkem || hotovo !== celkem) return;
    // Kdo se ještě nehnul, začne na místě vybraném podle nové mapy. Ostatní
    // zůstanou, kde jsou, jen když by stáli uvnitř domu, vyjdou před něj.
    const nehnul = !a.m.start && Math.hypot(p.x - a.bod[0], p.z - a.bod[1]) < 2.5;
    prenes(a.m, p, b.m, b.fyzika, a.data.waterLevel - b.data.waterLevel);
    if (nehnul || !p.leti && b.data.domy.some(d => vBudove(d, p.x, p.z))) b.fyzika = pohyb(b.data, b.data.spawn, p.smer, oznam, pocasi);
    aktivni = b;
    nahrada = null;
    zmena(b, true, nehnul);
    zahod(a);
    oznam('Mapa dorazila. Teď je tu všechno na svém místě.');
  }
  return { krok, dostav, pracuj, tempo, zrus, spust(m) { zrus(); aktivni = nacti(m, false); } };
}
