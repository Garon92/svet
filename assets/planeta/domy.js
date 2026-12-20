// Zdi, střechy a vybavení se vkládají do jediné sdílené sítě dlaždice.
import { ShapeUtils, Vector2 } from '../vendor/three-187/three.core.js';
import { omez } from './prostor.js?v=e41ce850';

// Volíme delší průčelí obrácené k cestě. Počet porovnávaných úseků je omezený.
function ulice(x, z, nx, nz, cesty) {
  let nej = 60 * 60;
  for (let i = 0; i < Math.min(cesty.length, 96); i++) {
    const r = cesty[i];
    const f = omez(((x - r.x) * r.dx + (z - r.z) * r.dz) / r.len ** 2, 0, 1);
    const dx = r.x + f * r.dx - x, dz = r.z + f * r.dz - z;
    if (dx * nx + dz * nz > 0) nej = Math.min(nej, dx * dx + dz * dz);
  }
  return nej;
}

export function postavDomy(domy, cesty, profil, detail, bod, barva, teren) {
  const rimsa = barva(0xffefd7), kov = barva(0x324044), drevo = barva(0x723f26);
  const markyzy = [0x2d8d85, 0xd25236, 0xe7a73b, 0x455b80];
  const kamen = [0xc59c71, 0xd9b690, 0xd3a675, 0xe7c494];
  let zbyva = detail ? 84 : 0;
  for (const d of domy) {
    const { min, y, p, styl } = d;
    const odstiny = d.kamen ? kamen : profil.fasady;
    const c = barva(odstiny[Math.floor(styl * odstiny.length)]);
    const krytina = d.kamen ? c : barva(d.sklenik ? 0xdddfe2 : profil.strechy[Math.floor((styl * 13 % 1) * profil.strechy.length)]);
    const cx = (d.x0 + d.x1) / 2, cz = (d.z0 + d.z1) / 2;
    const obrys = p.map(([x, z]) => new Vector2(x, z));
    const smer = ShapeUtils.isClockWise(obrys) ? -1 : 1;
    let vchod = null, cena = Infinity;
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i], [xx, zz] = p[(i + 1) % p.length];
      const delka = Math.hypot(xx - x, zz - z);
      if (delka < .01) continue;
      const ux = (xx - x) / delka, uz = (zz - z) / delka;
      const nx = uz * smer, nz = -ux * smer;
      const sloupce = Math.max(1, Math.round(delka / 3.55));
      const stred = (Math.floor(sloupce / 2) + .5) / sloupce;
      const a = x + (xx - x) * stred, b = z + (zz - z) * stred;
      const zem = teren(a, b), vyska = y - zem;
      const patra = Math.max(1, Math.round(vyska / 3.24));
      const patro = Math.max(2.5, vyska / patra);
      // UV má počátek na chodníku, i když je sokl pod svahem.
      const okna = !d.kamen && !d.sklenik && delka >= 2.45 && vyska >= 2.45;
      const u = okna ? Math.floor(styl * 31) : d.kamen ? -6 : -1;
      const v = okna ? u + sloupce : u, dole = (min - zem) / patro;
      bod(x, min, z, c, u, dole, .7); bod(x, y, z, c, u, patra); bod(xx, y, zz, c, v, patra);
      bod(xx, y, zz, c, v, patra); bod(xx, min, zz, c, v, dole, .7); bod(x, min, z, c, u, dole, .7);
      if (d.stit) {
        bod(x, y, z, krytina, -2); bod(cx, y + 1.4, cz, krytina, -2); bod(xx, y, zz, krytina, -2);
      }
      if (!zbyva || !okna || delka < 3.8) continue;
      const hodnota = ulice(a, b, nx, nz, cesty) - Math.min(delka, 24);
      if (hodnota < cena && Math.abs(teren(a + ux, b + uz) - teren(a - ux, b - uz)) < .45) {
        cena = hodnota;
        vchod = { a, b, zem, ux, uz, nx, nz, patro, patra };
      }
    }
    if (!d.stit) for (const t of ShapeUtils.triangulateShape(obrys, [])) {
      for (let j = 2; j >= 0; j--) {
        const [x, z] = p[t[j]];
        bod(x, y, z, krytina, d.kamen ? -1 : -2);
      }
    }
    if (!vchod) continue;
    zbyva--;
    const { a, b, zem, ux, uz, nx, nz, patro, patra } = vchod;
    const lak = barva(markyzy[Math.floor(styl * 4)]);
    // Místní souřadnice v metrech od středu vstupu. Výzdoba nepřidává kolizní objekty.
    function deska(c, l, r, h0, h1, d0, d1) {
      function roh(s, h, k) { bod(a + s * ux + k * nx, zem + h, b + s * uz + k * nz, c); }
      roh(l, h0, d0); roh(l, h1, d1); roh(r, h1, d1);
      roh(r, h1, d1); roh(r, h0, d0); roh(l, h0, d0);
    }
    deska(rimsa, -1.24, 1.24, -.25, 2.62, .035, .035);
    deska(drevo, -.72, .72, -.2, 2.36, .053, .053);
    deska(kov, -.54, .54, 1.19, 2.19, .07, .07);
    deska(rimsa, .43, .58, .98, 1.05, .095, .095);
    if (patra < 3 || styl > .5) {
      deska(lak, -1.47, 1.47, 2.75, 2.41, -.01, 1);
      deska(lak, -1.47, 1.47, 2.24, 2.41, 1, 1);
      for (const s of [-1, 1]) deska(rimsa, s - .11, s + .11, 2.75, 2.41, .02, 1.02);
    }
    if (styl > .78) continue;
    for (let j = 1; j < Math.min(patra, 4); j++) {
      const h = j * patro;
      deska(rimsa, -1.55, 1.55, h, h, -.02, .92);
      deska(rimsa, -1.55, 1.55, h - .15, h, .92, .92);
      deska(kov, -1.55, 1.55, h + .85, h + .92, .92, .92);
      for (const s of [-1.51, 0, 1.51]) deska(kov, s - .035, s + .035, h, h + .87, .92, .92);
      deska(lak, -.98, -.28, h + .44, h + .7, .93, .93);
      deska(barva(0x4c8839), -1.06, -.22, h + .68, h + .86, .94, .94);
    }
  }
}
