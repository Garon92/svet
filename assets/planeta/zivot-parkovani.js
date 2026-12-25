// Kde v ulici a na parkovišti stojí auta. Řady u obrubníku určil rady-aut.js, tady z nich vzniknou
// jednotlivá stání. Předem vyřadíme křižovatky, přechody, zastávky a svahy, kde by vozu viselo kolo.
import { generator, omez, klicMista } from './prostor.js?v=0e2abc97';
import { pokryv } from './meritko.js?v=0e2abc97';

// Auto v podélné řadě zabere i s mezerou šest metrů, kolmo k obrubníku 2,65 a šikmo 2,95.
const PODELNE = 6.1, KOLME = 2.65, SIKME = 2.95, USEK = 96, B = 24;

// Auta vznikají po kusech ulice, až když se hráč přiblíží. Kusy i místa v nich počítáme od začátku celé
// mapové ulice, ne od okraje výřezu, takže v sousedním světě stojí na stejném místě tatáž auta.
export function mistaStani(data, teren, budova, vlevo, intenzita, motory = 1) {
  const ukoly = [], osy = new Map(), bunka = (x, z) => Math.floor(x / B) * 65536 + Math.floor(z / B);
  const zastavky = (data.vybaveni || []).filter(v => v.druh === 'bus');

  // Osy cest se do mřížky zapíšou, až když je první řada potřebuje.
  function pripravOsy() {
    for (const t of data.trasy || []) {
      if (t.most || t.koleje || t.trida === 'rail') continue;
      const cesta = t.trida === 'path', prijezd = t.trida === 'service' || ['driveway', 'alley', 'parking_aisle'].includes(t.podtrida);
      const r = t.w / 2 + (cesta ? 2.7 : prijezd ? 2.8 : 4.8);
      for (let i = 1; i < t.p.length; i++) {
        const [x, z] = t.p[i - 1], [u, v] = t.p[i], l = Math.hypot(u - x, v - z);
        if (l < .05) continue;
        const s = { t, x, z, dx:(u - x) / l, dz:(v - z) / l, l, r, cesta };
        for (let a = Math.floor((Math.min(x, u) - r) / B); a <= Math.floor((Math.max(x, u) + r) / B); a++)
          for (let b = Math.floor((Math.min(z, v) - r) / B); b <= Math.floor((Math.max(z, v) + r) / B); b++) {
            const k = a * 65536 + b;
            if (!osy.has(k)) osy.set(k, []);
            osy.get(k).push(s);
          }
      }
    }
  }
  function mimoKrizovatku(x, z, t, tx, tz, bok) {
    if (!osy.size) pripravOsy();
    for (const s of osy.get(bunka(x, z)) || []) {
      const a = x - s.x, b = z - s.z, u = omez(a * s.dx + b * s.dz, 0, s.l), d2 = (a - u * s.dx) ** 2 + (b - u * s.dz) ** 2;
      if (d2 >= s.r ** 2) continue;
      const soubezne = Math.abs(s.dx * tx + s.dz * tz) > .9;
      if (s.t === t) { if (d2 < (bok - .5) ** 2) return false; continue; }
      // Chodník s vlastní osou řadu neruší a stejně tak ne pokračování téže ulice.
      if (soubezne && (s.cesta || Math.abs(Math.abs(a * s.dz - b * s.dx) - bok) < .9 || d2 > (s.t.w / 2 + .9) ** 2)) continue;
      return false;
    }
    return !zastavky.some(v => (v.x - x) ** 2 + (v.z - z) ** 2 < 121);
  }

  function rada(t, S, posun, j, k, ven) {
    const hloubka = t.rady[2 * k], podil = t.rady[2 * k + 1], strana = k ? 1 : -1, napric = hloubka > 3;
    const sikmo = napric && t.jednosmerka, krok = napric ? sikmo ? SIKME : KOLME : PODELNE, delka = S.at(-1), okraj = napric ? 1.6 : 2.5;
    const zebry = Object.entries(t.zebry || {}).flatMap(([i, body]) => body.map(d => S[i - 1] + d));
    const naOse = s => { let i = 1; while (i < S.length - 1 && S[i] < s) i++;
      const u = (s - S[i - 1]) / (S[i] - S[i - 1] || 1), [x, z] = t.p[i - 1]; return [x + u * (t.p[i][0] - x), z + u * (t.p[i][1] - z)]; };
    for (let n = Math.ceil(j * USEK / krok - .5); (n + .5) * krok < (j + 1) * USEK; n++) {
      let s = (n + .5) * krok - posun;
      if (s < okraj || s > delka - okraj) continue;
      const rng = generator(['auto', ...(t.kotva || [klicMista(data, ...t.p[0])]), k, n]);
      if (rng() > podil) continue;
      const barva = rng(), odchylka = rng() - .5;
      if (!napric) s = omez(s + .7 * (rng() - .5), okraj, delka - okraj);
      if (zebry.some(d => Math.abs(d - s) < (napric ? 4.4 : 5.6))) continue;
      const [ax, az] = naOse(Math.max(0, s - 2.2)), [bx, bz] = naOse(Math.min(delka, s + 2.2)), l = Math.hypot(bx - ax, bz - az);
      // V ostrém ohybu by auto trčelo do jízdního pruhu.
      if (l < (napric ? 3 : 4.3)) continue;
      const tx = (bx - ax) / l, tz = (bz - az) / l, bok = t.w / 2 - (napric ? 2.42 : hloubka / 2) + .1 * odchylka;
      const x = (ax + bx) / 2 - tz * bok * strana, z = (az + bz) / 2 + tx * bok * strana;
      if (!mimoKrizovatku(x, z, t, tx, tz, bok) || pokryv(data, x, z) === 102) continue;
      if (data.spawn && Math.hypot(data.spawn[0] - x, data.spawn[1] - z) < 3.8) continue;
      const smer = t.jednosmerka || (vlevo ? -strana : strana);
      let dx = tx * smer, dz = tz * smer;
      if (napric) {
        // Kolmo se zajíždí předkem k chodníku, jen občas couvá. Šikmo vždycky po směru jízdy.
        const u = sikmo ? .5 : 0, c = Math.sqrt(1 - u * u), nx = -tz * strana, nz = tx * strana, otoc = !sikmo && rng() < .28 ? -1 : 1;
        [dx, dz] = [otoc * (c * nx + u * dx), otoc * (c * nz + u * dz)];
      }
      const e = .045 * odchylka;
      [dx, dz] = [dx - e * dz, dz + e * dx];
      const o = stoji(x, z, dx, dz, { w:t.w, ruch:intenzita(x, z) }, barva, .17, .085);
      if (o) { o.napric = napric; ven.push(o); }
    }
  }

  // Auto patří jen na rovný kus země, kam nezasahuje dům.
  function stoji(x, z, dx, dz, trasa, barva, nejvicPodel, nejvicPricne) {
    const y = teren(x, z), podel = (teren(x + 1.25 * dx, z + 1.25 * dz) - teren(x - 1.25 * dx, z - 1.25 * dz)) / 2.5;
    const pricny = (teren(x - .85 * dz, z + .85 * dx) - teren(x + .85 * dz, z - .85 * dx)) / 1.7;
    if (y < .08 || Math.abs(podel) > nejvicPodel || Math.abs(pricny) > nejvicPricne) return;
    for (const a of [-2.2, 0, 2.2]) for (const b of a ? [-.85, .85] : [0]) {
      const u = x + dx * a - dz * b, v = z + dz * a + dx * b;
      if (budova(u, v) > y || a && Math.abs(teren(u, v) - y - a * podel - b * pricny) > .09) return;
    }
    return { typ:'stani', stoji:true, auto:true, trasa, x, z, dx, dz, ujeto:0, krok:0, velikost:1, barva, pricny:Math.atan(pricny) };
  }

  if (typeof vlevo === 'boolean') for (const t of data.trasy || []) {
    if (!t.rady || t.zakaz || t.most) continue;
    const S = [0], posun = t.usek?.[0] || 0;
    for (let i = 1; i < t.p.length; i++) S.push(S[i - 1] + Math.hypot(t.p[i][0] - t.p[i - 1][0], t.p[i][1] - t.p[i - 1][1]));
    for (let j = Math.floor(posun / USEK); j * USEK < posun + S.at(-1); j++) {
      const od = Math.max(0, j * USEK - posun), do_ = Math.min(S.at(-1), (j + 1) * USEK - posun);
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      t.p.forEach(([x, z], i) => { if ((S[i + 1] ?? S[i]) >= od && (S[i - 1] ?? 0) <= do_) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } });
      ukoly.push({ x0, x1, z0, z1, auta() { const ven = []; for (const k of [0, 1]) if (t.rady[2 * k]) rada(t, S, posun, j, k, ven); return ven; } });
    }
  }

  // Polygon parkoviště a polohy průjezdů jsou z mapy. Na dlažbě i v živé scéně používáme stejné osy míst
  // z navrhStani(), aby se kola vešla mezi čáry.
  const skupiny = new Map();
  for (const misto of data.stani || []) {
    const i = Math.floor(misto.x / 48), j = Math.floor(misto.z / 48), k = i * 65536 + j;
    if (!skupiny.has(k)) { const mista = []; skupiny.set(k, mista); ukoly.push({ x0:i * 48, x1:i * 48 + 48, z0:j * 48, z1:j * 48 + 48, auta:() => mista.flatMap(naParkovisti) }); }
    skupiny.get(k).push(misto);
  }
  function naParkovisti({ x, z, dx, dz }) {
    const nahoda = generator(['stani', klicMista(data, x, z)]), ruch = intenzita(x, z);
    if (nahoda() > (.3 + .7 * motory) * (.31 + .46 * ruch) || data.spawn && Math.hypot(data.spawn[0] - x, data.spawn[1] - z) < 3.15) return [];
    const smer = nahoda() < .31 ? -1 : 1, odchylka = .032 * (nahoda() - .5), u = .116 * (nahoda() - .5);
    const o = stoji(x - dz * u, z + dx * u, smer * (dx - odchylka * dz), smer * (dz + odchylka * dx), { plaz:true, w:6.7, ruch }, nahoda(), .16, .12);
    return o ? [Object.assign(o, { parkoviste:true })] : [];
  }
  return ukoly;
}

// Zasahuje do plotu půdorys stojícího auta?
export function zavazi({ x, z, dx, dz }, naraz, teren) {
  const y = teren(x, z);
  for (const a of [-2.1, -1.05, 0, 1.05, 2.1]) for (const b of [-.6, 0, .6]) if (naraz(x + dx * a - dz * b, z + dz * a + dx * b, y, .3)) return true;
  return false;
}
