import { teplotaOkoli } from './zivot-teplota.js?v=bfd31c0c';
import { generator, omez } from './prostor.js?v=bfd31c0c';
import { sezona, smerSlunce } from './obdobi.js?v=bfd31c0c';
import { pokryvka, lezi, zamrzlo } from './snih.js?v=bfd31c0c';
export const podoby = { auto: 'Proměnlivo', jasno: 'Slunce', oblacno: 'Oblačno', dest: 'Déšť', snih: 'Sníh', mlha: 'Mlha' };
export const casNaHodinach = (hodina) => [Math.floor(hodina), Math.floor(hodina * 60) % 60].map((n) => String(n).padStart(2, '0')).join(':');
const hladce = (a, b, x) => {
  const k = omez((x - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};
export function ovzdusi() {
  const mesic = new Date().getUTCMonth();
  const stav = { obdobi:'ted', zdroj:null, vitrX:1, vitrZ:0, unosX:0, unosZ:0, hodina: 14.5, plyne: true, volba: 'auto', pocasi: 'jasno', cas: 0,
    den: 1, soumrak: 0, mraky: .14, mlha: 0, voda: 0, snih: false, vitr: .4,
    // Naměřená výška sněhu v místě přistání, ležící sníh, jeho díl pod nohama a led na vodě.
    mereni:null, pokryvka:{cara:99999,mira:0}, lezi:0, led:{jezera:0,more:0,mraz:0} };
  let etapa = 0, aktualni = 'jasno', mereni, cil;
  function krok(dt, data, p) {
    stav.cas += dt;
    if (stav.plyne) stav.hodina = (stav.hodina + dt / 45) % 24;
    const uhel = (stav.hodina - 6) * Math.PI / 12;
    const vyska = Math.sin(uhel);
    stav.den = hladce(-.21, .28, vyska);
    stav.soumrak = hladce(-.23, .04, vyska) * (1 - hladce(.04, .43, vyska));
    stav.uhel = uhel;
    const lat=data.origin?.[1] ?? 0;
    const zmena=stav.volene!==stav.obdobi || stav.poloha!==data.origin;
    if(zmena) {
      stav.volene=stav.obdobi; stav.poloha=data.origin;
      stav.rok=sezona(lat,stav.obdobi,mesic,data.oblast?.pas,data.oblast?.podnebi);
      stav.led=zamrzlo(data,stav.rok,stav.obdobi,mesic);
    }
    smerSlunce(stav,lat);
    const obdobi = Math.floor(stav.cas / 80);
    if (etapa !== obdobi || zmena && obdobi>0) {
      etapa = obdobi;
      const sance = generator([data.origin?.map(Math.round), etapa])();
      const sucho = data.oblast?.region === 'suche' || data.oblast?.pas === 'sucho';
      aktualni = etapa % 2 ? 'oblacno' : sance < (sucho ? .07 : .53) ? 'dest' : !sucho && sance < .66 ? 'mlha' : 'jasno';
    }
    // Rozhoduje teplota u země. Výlet jetpackem nad mraky ji nezmění.
    // Malá hystereze zabraňuje střídání vloček s deštěm na hranici tání.
    const zeme=(p.y||0)-(p.vyska||0);
    if(zmena || mereni!==stav.mereni) {
      mereni=stav.mereni;
      if(mereni) mereni.vyska??=(data.waterLevel||0)+zeme;
      cil=pokryvka(data,stav.rok,stav.obdobi,mereni);
      if(zmena) stav.pokryvka={...cil};
    }
    // Zpráva o výšce sněhu může dorazit až po přistání. Sníh pak plynule přibude.
    const vrstva=stav.pokryvka, blize=1-Math.exp(-dt*1.7);
    if(vrstva.cara>zeme+500) vrstva.cara=Math.max(cil.cara,zeme+500);
    vrstva.cara+=(cil.cara-vrstva.cara)*blize;
    vrstva.mira+=(cil.mira-vrstva.mira)*blize;
    stav.lezi=lezi(vrstva,zeme);
    const mraz=aktualni==='dest' && teplotaOkoli(data,stav,stav.hodina,zeme)<(stav.snih ? .85 : .05);
    const volba = stav.pocasi = stav.zdroj?.pocasi ?? (stav.volba === 'auto' ? (mraz ? 'snih' : aktualni) : stav.volba);
    const pada = volba === 'snih' || volba === 'dest';
    const k = 1 - Math.exp(-dt * (!stav.zdroj && stav.volba === 'auto' ? .19 : 2.8));
    const mraky=stav.zdroj?.obloha ?? (pada ? .96 : volba === 'oblacno' ? .74 : volba === 'mlha' ? .85 : .14);
    stav.mraky += (mraky - stav.mraky) * k;
    stav.mlha += ((volba === 'mlha' ? 1 : pada ? .23 : 0) - stav.mlha) * k;
    stav.voda += (Number(pada) - stav.voda) * k;
    if (pada || stav.voda<.03) stav.snih = volba === 'snih';
    const smer=stav.zdroj ? stav.zdroj.smer*Math.PI/180 : -.9+.42*Math.cos(stav.cas*.031);
    stav.vitrX=-Math.sin(smer);
    stav.vitrZ=Math.cos(smer);
    const naraz=.91+.16*Math.sin(stav.cas*.74)+.077*Math.sin(stav.cas*2.7);
    stav.vitr=naraz*(stav.zdroj ? Math.min(1.95,stav.zdroj.vitr*.19) : .42+stav.mraky);
    stav.unosX+=dt*stav.vitrX*stav.vitr;
    stav.unosZ+=dt*stav.vitrZ*stav.vitr;
  }
  return { stav, krok };
}
