import { puvodUcelu } from './stavby-popisy.js?v=ee586d93';
import { omez, vBudove } from './prostor.js?v=ee586d93';

// Pokrytí dat není měření přesnosti. Ani všechny načtené dlaždice nezaručí,
// že mapa obsahuje každou cestu nebo že je na ní správná výška domu.
export function stavPodkladu({ meta }) {
  if (meta?.zaloha) return { text: 'Jen hrubá mapa', duvod: 'Vidíš jen velké tvary souše a vody. Neznáme tu ani přesnou polohu břehů.' };
  if (meta?.vectorTiles && !meta.vectorLoaded) return { text: 'Chybí podrobná mapa', duvod: 'Podrobná mapa se nenačetla. Domy nebo cesty tu můžou být, i když je nevidíš.' };
  if (meta?.vectorLoaded < meta?.vectorTiles || meta?.maska) return { text: 'V mapě jsou mezery', duvod: 'Část mapy chybí. Třeba cesta může vypadat, jako by najednou končila.' };
  if (meta?.limited || meta?.domy?.vynechano || meta?.cesty?.vynechano) return { text: 'Zjednodušená mapa', duvod: 'Některé podrobnosti jsme vynechali, aby se hra nezpomalila.' };
  return { text: 'Mapa a odhady', duvod: 'I na podrobné mapě můžou chybět domy a cesty.' };
}

// Mapterhorn skládá národní měření a Copernicus GLO-30, Mapzen je jeho záloha.
export const ODKAZ_VYSEK = 'https://mapterhorn.com/attribution';
export function zdrojVysek(meta) {
  if (!meta?.mapterhorn) return 'Mapzen';
  return meta.mapzen ? 'Mapterhorn · Mapzen' : 'Mapterhorn';
}

export function puvodVysky(d) {
  if (d.vyskaOSM > 0 && (!d.zdroj || d.zdroj === 'vyska')) return 'zapis';
  if (['patra', 'dmp', 'openBuildings', 'snimky', 'registr'].includes(d.zdroj)) return 'odvozeno';
  return 'odhad';
}

export function popisDomu(d) {
  const tvar = d.odvozenyTvar ? 'Podle obrysu v mapě hra odhadla, kde končí hlavní část kostela a začíná věž. ' :
    d.vrsek ? 'Kulatý půdorys vychází z mapy, tvar ' + (d.vrsek==='spice' ? 'špice' : 'kupole') + ' hra odhadla. ' :
    d.hrad === 'zricenina' ? 'Půdorys zříceniny vychází z mapy, vzhled zdí hra odhadla. ' :
    d.hrad ? 'Půdorys ' + ({ zamek:'zámku', palac:'paláce' }[d.hrad] || 'hradu') + ' vychází z mapy. Střechy, okna a věže hra odhadla podle kraje. ' :
    d.cimburi ? 'Obrys zdi vychází z mapy, cimbuří doplnila hra. ' :
    d.obrys === 'snimek' ? 'V mapě tenhle dům chybí. Hra ho obkreslila z leteckého snímku. ' :
    d.obrys === 'pocitac' ? 'Obrys domu rozpoznal počítač na satelitním snímku. ' : 'Půdorys vychází z mapy. ';
  return tvar + (puvodVysky(d) === 'zapis' ? 'V mapě je zapsaná výška ' + d.vyskaOSM + ' m.' :
    d.zdroj === 'dmp' ? 'Výšku odhadujeme z rozdílu povrchu a terénu v datech ČÚZK.' :
    d.zdroj === 'openBuildings' ? 'Výška je odhad z modelu Open Buildings Temporal pro rok 2023.' :
    d.zdroj === 'snimky' ? 'Výšku jsme odhadli porovnáním fotografií z ulice.' :
    d.zdroj === 'podobne' ? 'Výšku jsme odhadli podle podobných staveb v okolí.' + (d.vzorky ? ' Počet porovnaných staveb je ' + d.vzorky + '.' : '') :
    d.zdroj === 'patra' && d.rsoPatra ? 'Výška je odhad podle počtu nadzemních podlaží z registru ČSÚ.' :
    d.zdroj === 'patra' && d.rozsahPater ? 'ČSÚ uvádí rozpětí počtu podlaží. Hra odhadla výšku budovy.' :
    d.zdroj === 'patra' && d.evidencePatra ? 'Výška je odhad podle počtu podlaží z úřední evidence budov.' :
    d.zdroj === 'patra' ? 'Hra odhadla výšku podle počtu podlaží v mapě.' :
    d.zdroj === 'registr' ? 'Výšku až po okap uvádí úřední evidence budov.' :
    d.zdroj === 'okoli' ? 'Hra odhadla výšku podle okolních domů.' :
    d.zdroj === 'ghsl' ? 'Hra odhadla výšku podle průměru okolní zástavby v mapě GHS-BUILT-H.' :
    d.zdroj === 'model' ? 'Výška je odhad z modelu v mapové dlaždici.' : 'Výšku odhadla hra.') +
    (d.rok && !d.hrad ? (d.rokZMapy ? ' Podle OpenStreetMap' : ' Podle evidence') + ' pochází z roku ' + d.rok + '.' : '') + puvodUcelu(d);
}

// Zahrneme i část dlouhého domu u hráče, i když je střed budovy daleko.
function vDosahu(d, x, z, r) {
  if (x + r < d.x0 || x - r > d.x1 || z + r < d.z0 || z - r > d.z1) return false;
  if (vBudove(d, x, z)) return true;
  function blizko(p) {
    for (let i=0, j=p.length-1; i<p.length; j=i++) {
      const dx=p[i][0]-p[j][0], dz=p[i][1]-p[j][1], a=x-p[j][0], b=z-p[j][1];
      const t=omez((a*dx+b*dz)/(dx*dx+dz*dz || 1),0,1);
      if ((a-t*dx)**2 + (b-t*dz)**2 <= r*r) return true;
    }
    return false;
  }
  return blizko(d.p) || d.diry?.some(blizko);
}

export function vyskyPobliz(domy, { x, z }, r = 150) {
  const n = { zapis: 0, odvozeno: 0, odhad: 0 };
  for (const d of domy) if (vDosahu(d, x, z, r)) n[puvodVysky(d)]++;
  return n;
}
