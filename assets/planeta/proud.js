// Nejdřív terén a kolize, potom geometrie v pořadí podle vzdálenosti.
// Během letu existuje nejvýše jeden soused. Každý worker patří k jedinému výřezu.
import * as T from '../vendor/three-187/three.module.js';
import { pametFotografii } from './foto-pamet.js?v=20d2c876';
import { krajina } from './krajina.js?v=20d2c876';
import { pohyb } from './pohyb.js?v=20d2c876';
import { soused, mistniBod, prenes, prechod } from './cesta.js?v=20d2c876';
// Jeden veřejný dotaz na oplocení i při rychlém střídání směrů letu.
let dalsiOkraje=0;
const fotografie=pametFotografii();
const adresa = new URL('./svet.js', import.meta.url);
adresa.search = new URL(import.meta.url).search;

export function proud({ uspora, internet, letecky, oznam, zmena, chyba }) {
  let aktivni, dalsi, odklad = 0, kandidat, od = 0;

  function zahod(a) {
    if (!a || a.zavreno) return;
    a.zavreno = true;
    a.worker?.terminate();
    a.svet?.zrus();
  }
  function nacti(m, navazat) {
    const a = { m, scena: new T.Scene() };
    if (navazat) letecky.chystej(m.origin);
    else letecky.pristan(m.origin, m.start);
    function selhani(text) {
      if (a.zavreno) return;
      zahod(a);
      if (a === dalsi) {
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
        a.svet = krajina(a.scena, w, z, m.id, uspora, letecky);
        const bod = navazat ? mistniBod(aktivni.m, aktivni.fyzika.p, m) : m.start || z.data.spawn;
        a.fyzika = pohyb(z.data, bod, m.smer, oznam);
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
      w.postMessage({ id: m.id, bod: m.origin, pruzkumPMTiles, fotoPamet, uspora, soused:navazat, internet:online, letecky:letecky.aktivni(m.origin), okraje, puvod: m.puvod, mrizka: m.mrizka,
        dopad: m.id==='online' && !navazat && !m.start && !m.klic ? { smer:m.smer || 0 } : null });
    } catch { queueMicrotask(() => selhani('Prohlížeč neumí připravit mapu na pozadí.')); }
    return a;
  }
  function zrus() {
    zahod(aktivni); zahod(dalsi);
    aktivni = dalsi = kandidat = null;
    odklad = 0;
  }
  function krok(t) {
    const { m, fyzika: { p } } = aktivni;
    if (t < odklad) return;
    const cil = soused(m, p);
    if (!cil) {
      kandidat = null;
      if (dalsi && Math.max(Math.abs(p.x), Math.abs(p.z)) < 365) { zahod(dalsi); dalsi = null; }
      return;
    }
    // Než začneme stahovat, necháme krátce ustálit směr na rozhraní dvou čtverců.
    const klic = cil.mrizka.join();
    if (klic !== kandidat) { kandidat = klic; od = t; }
    if (dalsi?.m.mrizka.join() !== klic && t - od > 220) {
      zahod(dalsi);
      dalsi = nacti(cil, true);
    }
    if (!dalsi?.svet) return;
    const [x, z] = mistniBod(m, p, dalsi.m);
    dalsi.svet.okoli(x, z);
    if (!prechod(m, p, dalsi.m)) return;
    const [hotovo, celkem] = dalsi.svet.stav();
    if (!celkem || hotovo !== celkem) return;
    const stary = aktivni;
    aktivni = dalsi;
    kandidat = dalsi = null;
    prenes(m, p, aktivni.m, aktivni.fyzika, stary.data.waterLevel - aktivni.data.waterLevel);
    zmena(aktivni, true);
    zahod(stary);
  }
  return { krok, zrus, spust(m) { zrus(); aktivni = nacti(m, false); } };
}
