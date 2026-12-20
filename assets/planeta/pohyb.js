import { kolizePamatek } from './pamatky.js?v=6898a4cb';
import { MEZ, povrch, indexBudov, omez } from './prostor.js?v=6898a4cb';
import { POSTAVA, povrchCesty } from './meritko.js?v=6898a4cb';

// Fyzika nečeká na grafiku. Vysoká zeď nepřenese běžce na střechu.
// Voda vrací jetpack do visu, na suchu stačí spustit automatické klesání.
export function pohyb(data, start, smer, zprava) {
  const teren = povrch(data), budova = indexBudov(data.domy);
  const stavby = kolizePamatek(data.pamatky);
  const cesta = povrchCesty(data);
  const zem = (x, z, y = Infinity, vyska = 1.8) => {
    const h = teren(x,z);
    return Math.max(h > 0 ? h + cesta(x,z) : 0, budova(x,z,y,vyska), stavby(x,z));
  };
  const p = { x: start[0], z: start[1], y: zem(...start, teren(...start)), vy: 0, rychlost: 0,
    smer: smer * Math.PI / 180, sklon: -.075, leti: false, stoji: true, pristava: false, vyska: 0 };
  let vzlet = 0, predHranou = false;
  function zapni() {
    p.leti = true;
    p.stoji = p.pristava = false;
    vzlet = zem(p.x, p.z, p.y) + 10;
  }
  if (p.y <= 0) { zapni(); p.y = p.vyska = 10; }
  function jetpack() {
    if (!p.leti) zapni();
    else if (p.pristava) p.pristava = false;
    else if (zem(p.x, p.z, p.y) === 0) zprava('Nad vodou zůstaň ve vzduchu. Přistaň na břehu.');
    else p.pristava = true;
  }
  function skok() {
    if (p.stoji) { p.vy = POSTAVA.odraz; p.stoji = false; }
  }
  function krok(dt, smerX, smerZ, stoupani, rychle) {
    if (!(dt > 0)) return;
    if (stoupani) { p.pristava = false; vzlet = -Infinity; }
    const rychlost = p.leti ? (rychle ? 48 : 29) : rychle ? POSTAVA.beh : POSTAVA.chuze;
    const k = rychlost / Math.max(1, Math.hypot(smerX, smerZ));
    const dx = (Math.cos(p.smer) * smerX + Math.sin(p.smer) * smerZ) * k;
    const dz = (Math.sin(p.smer) * smerX - Math.cos(p.smer) * smerZ) * k;
    const puvodniX = p.x, puvodniZ = p.z;
    // Maximálně 10 cm za podkrok při nejrychlejším letu.
    const n = Math.max(1, Math.ceil(dt * Math.max(100, 10 * rychlost))), t = dt / n;
    for (let i = 0; i < n; i++) {
      for (const osa of ['x', 'z']) {
        const d = (osa === 'x' ? dx : dz) * t;
        if (!d) continue;
        const cil = omez(p[osa] + d, -MEZ, MEZ);
        const x = osa === 'x' ? cil : p.x, z = osa === 'z' ? cil : p.z;
        const h = zem(x, z, p.y);
        const pred = budova(x + (osa === 'x' ? Math.sign(d) * .28 : 0), z + (osa === 'z' ? Math.sign(d) * .28 : 0), p.y);
        if (pred > p.y + .16 || h > p.y + (p.leti ? 1 : .24)) continue;
        if (h > p.y && h + 1.81 > budova.strop(x,z,p.y)) continue;
        if (!p.leti && h <= 0) { zapni(); zprava('Jetpack tě nad vodou podrží.'); }
        p[osa] = cil;
      }
      const h = zem(p.x, p.z, p.y);
      const strop = budova.strop(p.x, p.z, p.y);
      if (p.leti) {
        if (p.pristava && h === 0) { p.pristava = false; zprava('K přistání potřebuješ souš.'); }
        const rychlostY = p.pristava ? -omez((p.y - h) * 2, 1.8, 24) : stoupani ? 21 * stoupani : omez((vzlet - p.y) * 3, 0, 13);
        p.vy += (rychlostY - p.vy) * (1 - Math.exp(-7 * t));
        if (p.y >= vzlet - .15) vzlet = -Infinity;
        p.y = Math.min(Math.max(600, h + 300), p.y + p.vy * t);
        if (!p.pristava && p.y < h + 1.4 && stoupani >= 0) p.y = h + 1.4;
        if (h === 0 && p.y < 1.4) { p.y = 1.4; p.vy = 0; }
      } else {
        p.vy = Math.max(-13, p.vy - 9.81 * t);
        p.y += p.vy * t;
      }
      if (p.y + 1.81 > strop) {
        p.y = Math.max(h, strop - 1.81);
        p.vy = Math.min(0, p.vy);
        vzlet = -Infinity;
      }
      p.stoji = h > 0 && p.y <= h + (p.stoji ? .13 : 0);
      if (p.stoji) {
        p.y = h; p.vy = 0; p.leti = false; p.pristava = false;
      }
      p.vyska = p.y - h;
    }
    const uKraje = !!(smerX || smerZ) && Math.max(Math.abs(p.x), Math.abs(p.z)) >= MEZ - 1;
    if (uKraje && !predHranou) zprava('Chvilku počkej, připravujeme další krajinu.');
    predHranou = uKraje;
    p.rychlost = Math.hypot(p.x - puvodniX, p.z - puvodniZ) / dt;
  }
  return { p, zem, strop: budova.strop, krok, skok, jetpack, pokracuj() { vzlet = -Infinity; } };
}
