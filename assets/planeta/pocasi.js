import { generator, omez } from './prostor.js?v=e41ce850';
export const podoby = { auto: 'Proměnlivo', jasno: 'Slunce', oblacno: 'Oblačno', dest: 'Déšť', snih: 'Sníh', mlha: 'Mlha' };
export const casNaHodinach = (hodina) => [Math.floor(hodina), Math.floor(hodina * 60) % 60].map((n) => String(n).padStart(2, '0')).join(':');
const hladce = (a, b, x) => {
  const k = omez((x - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};
export function ovzdusi() {
  const stav = { hodina: 14.5, plyne: true, volba: 'auto', pocasi: 'jasno', cas: 0,
    den: 1, soumrak: 0, mraky: .14, mlha: 0, voda: 0, snih: false, vitr: .4 };
  let etapa = 0, aktualni = 'jasno';
  function krok(dt, data, p) {
    stav.cas += dt;
    if (stav.plyne) stav.hodina = (stav.hodina + dt / 45) % 24;
    const uhel = (stav.hodina - 6) * Math.PI / 12;
    const vyska = Math.sin(uhel);
    stav.den = hladce(-.21, .28, vyska);
    stav.soumrak = hladce(-.23, .04, vyska) * (1 - hladce(.04, .43, vyska));
    stav.uhel = uhel;
    const obdobi = Math.floor(stav.cas / 80);
    if (etapa !== obdobi) {
      etapa = obdobi;
      const sance = generator([data.origin, etapa])();
      const chlad = Math.abs(data.origin[1]) > 63 || data.waterLevel + p.y > 3200;
      const sucho = data.oblast?.region === 'suche';
      aktualni = etapa % 2 ? 'oblacno' : sance < (sucho ? .07 : .53) ? (chlad ? 'snih' : 'dest') : !sucho && sance < .66 ? 'mlha' : 'jasno';
    }
    const volba = stav.pocasi = stav.volba === 'auto' ? aktualni : stav.volba;
    const pada = volba === 'snih' || volba === 'dest';
    const k = 1 - Math.exp(-dt * (stav.volba === 'auto' ? .19 : 2.8));
    stav.mraky += ((pada ? .96 : volba === 'oblacno' ? .74 : volba === 'mlha' ? .85 : .14) - stav.mraky) * k;
    stav.mlha += ((volba === 'mlha' ? 1 : pada ? .23 : 0) - stav.mlha) * k;
    stav.voda += (Number(pada) - stav.voda) * k;
    if (pada) stav.snih = volba === 'snih';
    stav.vitr = .35 + stav.mraky + .18 * Math.sin(stav.cas * .74);
  }
  return { stav, krok };
}
