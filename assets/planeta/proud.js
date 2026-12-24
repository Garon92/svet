// Nejdřív terén a kolize, potom geometrie v pořadí podle vzdálenosti.
// Během letu existuje nejvýše jeden soused. Každý worker patří k jedinému výřezu.
import * as T from '../vendor/three-187/three.module.js';
import { pametFotografii } from './foto-pamet.js?v=27da7ac0';
import { krajina } from './krajina.js?v=27da7ac0';
import { pohyb } from './pohyb.js?v=27da7ac0';
import { DIL, vBudove } from './prostor.js?v=27da7ac0';
import { soused, mistniBod, predpoved, prenes, prechod, zmerRychlost } from './cesta.js?v=27da7ac0';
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

export function proud({ uspora, internet, letecky, grafika, pocasi, oznam, zmena, chyba }) {
  let aktivni, dalsi, nahrada, odklad = 0, kandidat, od = 0, bezCile = 0, minule, rychlost = [0, 0];

  function zahod(a) {
    if (!a || a.zavreno) return;
    a.zavreno = true;
    a.worker?.terminate();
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
    a.zavreno = true;
    a.worker?.terminate();
    opusteny = { svet: a.svet, kdy: setTimeout(uklid, 500) };
  }
  function nacti(m, navazat, dostavba) {
    const a = { m, scena: new T.Scene() };
    if (navazat) letecky.chystej(m.origin);
    else letecky.pristan(m.origin, m.start);
    function selhani(text) {
      if (a.zavreno) return;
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
        if (z.druh === 'chyba') return selhani(m.id === 'online' ? z.chyba : 'Chybí mapová data. Zkus to znovu s připojením k internetu.');
        if (z.druh === 'dil') return a.svet.pridej(z);
        if (z.druh === 'zaplaty') return letecky.zalep(m.origin, z.zaplaty);
        if(z.druh==='fotopamet'||z.druh==='upresneni'){
          if(internet())fotografie.uloz(z.zaznam,performance.now());
          else{fotografie.smaz();return}
          if(z.druh==='upresneni'){
            Object.assign(a.data.oblast.snimky,z.snimky);
            for(const [i,d] of z.zmeny)Object.assign(a.data.domy[i],d);
            a.svet.obnovFotky(z.obnovit);
          }
          return;
        }
        a.zaklad = z;
        a.data = z.data;
        // Po výměně světů už soused není, od té doby si nový svět nové díly osadí sám.
        const porost = navazat && !dostavba ? ({ x, z, detail }) => {
          if (!aktivni?.svet || aktivni === a) return;
          const [i, j] = m.mrizka.map((v, k) => 4 * (v - aktivni.m.mrizka[k])), p = aktivni.svet.porost(x + i, z + j, detail);
          return p && { ...p, posun: [i * DIL, j * DIL] };
        } : undefined;
        a.svet = krajina(a.scena, w, z, m.id, uspora, letecky, grafika(), porost);
        const bod = navazat ? mistniBod(aktivni.m, aktivni.fyzika.p, m) : m.start || z.data.spawn;
        a.bod = bod;
        a.fyzika = pohyb(z.data, bod, m.smer, oznam, pocasi);
        if (!navazat) zmena(a, false);
        else a.svet.okoli(...bod);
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
    aktivni = dalsi = nahrada = kandidat = minule = null;
    odklad = bezCile = 0;
    rychlost = [0, 0];
  }
  // Předá hráče připravenému sousedovi.
  function vymen(t) {
    const { m, fyzika: { p } } = aktivni, [x, z] = mistniBod(m, p, dalsi.m);
    dalsi.svet.okoli(x, z);
    const [hotovo, celkem] = dalsi.svet.stav();
    if (!celkem || hotovo !== celkem || !prechod(m, p, dalsi.m)) return false;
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
    if (dalsi?.svet && vymen(t) || t < odklad) return;
    const cil = soused(m, p, rychlost);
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
    if (t - od <= 220 || dalsi && (dalsi.m.mrizka.join() === klic || prechod(m, predpoved(p, rychlost), dalsi.m))) return;
    zahod(dalsi); zahod(nahrada);
    nahrada = null;
    dalsi = nacti(cil, true);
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
    if (!b.svet) return;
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
  return { krok, dostav, zrus, spust(m) { zrus(); aktivni = nacti(m, false); } };
}
