import { sitStrechy } from './strechy.js?v=439cb937';
// Zdi, střechy a vybavení se vkládají do jediné sdílené sítě dlaždice.
import { ShapeUtils, Vector2 } from '../vendor/three-187/three.core.js';
import { omez, bodySedla, svahySedla } from './prostor.js?v=439cb937';

// Tatáž vrcholová vějířová síť se používá při přistání v indexBudov.
// Ze středu musí být vidět všechny hrany, bez překrývajících se ploch.
export function lzeZastresit(p, x, z) {
  let orientace = 0;
  for (let i = 0; i < p.length; i++) {
    const [a, b] = p[i], [c, d] = p[(i + 1) % p.length];
    const s = (c-a)*(z-b) - (d-b)*(x-a);
    if (Math.abs(s) < .02 || s * orientace < 0) return false;
    orientace = s;
  }
  return true;
}

// Litinový sloupek s lucernou. Stejná síť a materiál jako ulice, místo
// samostatného bodového světla se rozsvítí jen skla pod stříškou.
export function lucerna(x, y, z, bod, barva) {
  const kov = barva(0x3e4848), sklo = barva(0xf1efd9);
  const profil = [[0,.135],[.48,.135],[.62,.077],[3.58,.054],[3.68,.176],
    [4.1,.222],[4.14,.278],[4.36,0]];
  const rohy = [[-1,-1],[-1,1],[1,1],[1,-1]];
  for (let i = 1; i < profil.length; i++) {
    const sviti = i === 5;
    function vrchol(j, k) {
      const [a,b] = rohy[j % 4], [h,r] = profil[k];
      bod(x+a*r, y+h, z+b*r, sviti ? sklo : kov, sviti ? -10 : -1);
    }
    for (let j = 0; j < 4; j++) {
      vrchol(j,i-1); vrchol(j+1,i-1); vrchol(j,i);
      if (profil[i][1]) { vrchol(j,i); vrchol(j+1,i-1); vrchol(j+1,i); }
    }
  }
}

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
  let okapy = detail ? 340 : 0;
  for (const d of domy) {
    const { min, y, p, styl } = d;
    const odstiny = d.kamen ? kamen : profil.fasady;
    const zaklad = odstiny[Math.floor(styl * odstiny.length)];
    const c = barva(d.kamen ? zaklad : d.omitka ??
      (d.povrch===2 ? 0xb0674e : d.povrch===3 ? 0x9b6946 : d.povrch===4 ? 0xadb4b5 : zaklad));
    const tasky = d.stit || (!d.plocha && !d.sklenik && profil.region !== 'suche' && styl < profil.valba && y - min < 28);
    const krytina = d.kamen ? c : barva(d.sklenik ? 0xdddfe2 : d.barvaStrechy ?? d.krytina ??
      (d.modelStrechy==='jehlan' ? 0x46474c :
      d.modelStrechy==='dome' || d.modelStrechy==='onion' ? 0x608777 : tasky ?
      profil.strechy[Math.floor((styl * 13 % 1) * profil.strechy.length)] :
      profil.region === 'suche' ? 0xdac6a9 : styl < .67 ? 0x94948c : 0xbeb9ae));
    const cx = (d.x0 + d.x1) / 2, cz = (d.z0 + d.z1) / 2;
    const vektory = ring => ring.map(([x,z]) => new Vector2(x,z));
    const obrys = vektory(p);
    const hreben = d.hreben ?? 1.4;
    const material = d.povrch || 0;
    const smer = ShapeUtils.isClockWise(obrys) ? -1 : 1;
    let vchod = null, cena = Infinity, nej = 0, sx = 1, sz = 0;
    const patra = d.patra || Math.max(1, Math.round((d.vyska || y - min - 1.5) /
      (material===5 ? 7.3 : material===4 ? 5.4 : 3.2)));
    const patro = Math.max(2.5, (d.vyska || y - min - 1.5) / patra);
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i], [xx, zz] = p[(i + 1) % p.length];
      const delka = Math.hypot(xx - x, zz - z);
      if (delka < .01) continue;
      const ux = (xx - x) / delka, uz = (zz - z) / delka;
      const nx = uz * smer, nz = -ux * smer;
      if (delka > nej) { nej = delka; sx = ux; sz = uz; }
      const modul = material===1 ? 1.63 : material===5 ? 4.5 : material===4 ? 5.7 : 2.91+styl*.65;
      const sloupce = Math.max(1, Math.round(delka/modul));
      const stred = (Math.floor(sloupce / 2) + .5) / sloupce;
      const a = x + (xx - x) * stred, b = z + (zz - z) * stred;
      const zem = teren(a, b), vyska = y - zem;
      // Shodná výška všech průčelí drží římsy v jedné rovině i ve svahu.
      const okna = !d.kamen && !d.sklenik && delka >= 2.25 && vyska >= 2.45 && y - min >= 2.25;
      const u = okna ? material * 8192 + Math.floor(styl * 233) + (i*19)%1200 : d.kamen ? -6 : -1;
      const v = okna ? u + sloupce : u, dole = patra - (y - min) / patro;
      bod(x, min, z, c, u, dole, .7); bod(x, y, z, c, u, patra); bod(xx, y, zz, c, v, patra);
      bod(xx, y, zz, c, v, patra); bod(xx, min, zz, c, v, dole, .7); bod(x, min, z, c, u, dole, .7);
      if (d.stit && d.sedlo == null && !d.modelStrechy) {
        const hloubka = Math.hypot((cx-x)*nx + (cz-z)*nz, hreben);
        bod(x, y, z, krytina, -3000, 0);
        bod(cx, y + hreben, cz, krytina, -3000 + (cx-x)*ux + (cz-z)*uz, hloubka, 1.08);
        bod(xx, y, zz, krytina, -3000 + delka, 0);
      }
      if (okapy && okna) {
        okapy--;
        // Profil římsy vystupuje 16 cm ven, zůstává pod hranou pro přistání.
        function kraj(k, pokles, sirka, jas) {
          bod((k ? xx : x) + nx*sirka, y-pokles, (k ? zz : z) + nz*sirka, rimsa, -1, 0, jas);
        }
        kraj(0,0,.16,.88); kraj(1,0,.16,.88); kraj(0,.22,.16,.67);
        kraj(0,.22,.16,.67); kraj(1,0,.16,.88); kraj(1,.22,.16,.67);
        kraj(0,.22,.16,.48); kraj(1,.22,.16,.48); kraj(0,.22,0,.33);
        kraj(0,.22,0,.33); kraj(1,.22,.16,.48); kraj(1,.22,0,.33);
      }
      if (!zbyva || !okna || d.podchod || vyska<2.75 || delka<3.8 || material===5) continue;
      const hodnota = ulice(a, b, nx, nz, cesty) - Math.min(delka, 24);
      if (hodnota < cena && Math.abs(teren(a + ux, b + uz) - teren(a - ux, b - uz)) < .45) {
        cena = hodnota;
        vchod = { a, b, zem, ux, uz, nx, nz, patro, patra };
      }
    }
    for (const dvur of d.diry || []) {
      for (let i=0; i<dvur.length; i++) {
        const [x,z] = dvur[i], [a,b] = dvur[(i+1)%dvur.length];
        const n = Math.round(Math.hypot(a-x,b-z)/3.2);
        const u = n && !d.kamen ? material*8192 : -1, v = u>=0 ? u+n : -1;
        const dole = patra - (y-min)/patro;
        bod(x,min,z,c,u,dole,.41); bod(x,y,z,c,u,patra,.84); bod(a,y,b,c,v,patra,.84);
        bod(a,y,b,c,v,patra,.84); bod(a,min,b,c,v,dole,.41); bod(x,min,z,c,u,dole,.41);
      }
    }
    if (d.podchod && d.stit) {
      const vse = d.diry ? [p,...d.diry].flat() : p;
      for (const t of ShapeUtils.triangulateShape(obrys,(d.diry||[]).map(vektory))) {
        for (const k of t) bod(vse[k][0],min,vse[k][1],c,-1,0,.43);
      }
    }
    if (d.modelStrechy) {
      for (const t of sitStrechy(d)) for (const [x,z,h] of t) {
        const u=(x-cx)*sx+(z-cz)*sz, v=(z-cz)*sx-(x-cx)*sz;
        bod(x,y+h,z,krytina,-3000+u,v,.85+.23*h/hreben);
      }
    } else if (d.sedlo != null) {
      const vrcholy = bodySedla(d);
      const [x0,z0] = vrcholy[0], dx = vrcholy[1][0]-x0, dz = vrcholy[1][1]-z0;
      const delka = Math.hypot(dx,dz);
      for (const t of svahySedla) for (const k of t) {
        const [x,z] = vrcholy[k];
        const u = ((x-x0)*dx + (z-z0)*dz)/delka;
        const v = ((x-x0)*dz - (z-z0)*dx)/delka;
        bod(x,k>=4 ? y+hreben : y,z,krytina,-3000+u,v,k>=4 ? 1.08 : .9);
      }
      for (const i of [1,3]) {
        const [x,z] = vrcholy[i], [u,v] = vrcholy[(i+1)%4], [a,b] = vrcholy[i===1 ? 5 : 4];
        bod(x,y,z,c); bod(a,y+hreben,b,c); bod(u,y,v,c);
      }
    } else if (!d.stit) {
      const diry = (d.diry || []).map(vektory);
      const vse = diry.length ? [p,...d.diry].flat() : p;
      for (const t of ShapeUtils.triangulateShape(obrys,diry)) {
        for (let j=2; j>=0; j--) {
          const [x,z] = vse[t[j]];
          const u = (x-cx)*sx+(z-cz)*sz, v = (z-cz)*sx-(x-cx)*sz;
          bod(x,y,z,krytina,d.kamen ? -1 : (tasky ? -3000 : -8000)+u,v);
        }
        if (d.podchod) for (const k of t) bod(vse[k][0],min,vse[k][1],c,-1,0,.43);
      }
    }
    if (!vchod) continue;
    zbyva--;
    const { a, b, zem, ux, uz, nx, nz } = vchod;
    const lak = barva(markyzy[Math.floor(styl * 4)]);
    // Místní souřadnice v metrech od středu vstupu. Výzdoba nepřidává kolizní objekty.
    function deska(c, l, r, h0, h1, d0, d1, material = -1) {
      function roh(s, h, k) { bod(a + s * ux + k * nx, zem + h, b + s * uz + k * nz, c, material, s); }
      roh(l, h0, d0); roh(l, h1, d1); roh(r, h1, d1);
      roh(r, h1, d1); roh(r, h0, d0); roh(l, h0, d0);
    }
    deska(rimsa, -1.24, 1.24, -.25, 2.62, .035, .035);
    deska(drevo, -.72, .72, -.2, 2.36, .053, .053, -7);
    deska(kov, -.54, .54, 1.19, 2.19, .07, .07);
    deska(drevo, -.037, .037, 1.18, 2.2, .073, .073);
    deska(drevo, -.55, .55, 1.78, 1.845, .073, .073);
    deska(kov, -.49, .49, .26, .83, .069, .069);
    deska(drevo, -.45, .45, .3, .79, .075, .075);
    deska(rimsa, .43, .58, .98, 1.05, .095, .095);
    if (material===1 || material===4) continue;
    if (y - zem > 2.8 && (patra < 3 || styl > .5)) {
      deska(lak, -1.47, 1.47, 2.75, 2.41, -.01, 1, -9);
      deska(lak, -1.47, 1.47, 2.24, 2.41, 1, 1);
      for (const s of [-1, 1]) deska(rimsa, s - .11, s + .11, 2.75, 2.41, .02, 1.02);
    }
    if (styl > .78) continue;
    for (let j = 1; j < Math.min(patra, 4); j++) {
      const h = y - zem - (patra - j) * patro;
      if (h < 2.9) continue;
      deska(rimsa, -1.55, 1.55, h, h, -.02, .92);
      deska(rimsa, -1.55, 1.55, h - .15, h, .92, .92);
      deska(kov, -1.55, 1.55, h + .85, h + .92, .92, .92);
      deska(kov, -1.51, 1.51, h, h + .85, .92, .92, -8);
      for (const s of [-1.51, 0, 1.51]) deska(kov, s - .035, s + .035, h, h + .87, .92, .92);
      deska(lak, -.98, -.28, h + .44, h + .7, .93, .93);
      deska(barva(0x4c8839), -1.06, -.22, h + .68, h + .86, .94, .94);
    }
  }
}

// Rozřízneme pruh přesně v hranách trojúhelníků výškové sítě (SV–JZ).
// Odpadá podélné vzorkování po 2 m, tráva tak nevystoupí středem vozovky
// a řídký i blízký model leží ve stejné výšce. Zbývající složky nesou UV a výšku.
export function rozdelPruh(pas, krok, vloz) {
  function del(p, osa) {
    if (osa === 3) {
      vloz(p);
      return;
    }
    function souradnice(v) { return osa === 2 ? v[0] + v[1] : v[osa]; }
    let a = Infinity, b = -Infinity;
    for (const v of p) {
      const t = souradnice(v);
      a = Math.min(t, a);
      b = Math.max(t, b);
    }
    for (let hrana = (Math.floor((a + 1e-6) / krok) + 1) * krok; hrana < b - 1e-6; hrana += krok) {
      const pred = [], za = [];
      let v = p[p.length - 1], x = souradnice(v) - hrana;
      for (const w of p) {
        const y = souradnice(w) - hrana;
        if (x * y < 0) {
          const t = x / (x - y);
          const prusecik = v.map((n, i) => n + (w[i] - n) * t);
          pred.push(prusecik);
          za.push(prusecik);
        }
        if (y <= 0) pred.push(w);
        if (y >= 0) za.push(w);
        v = w;
        x = y;
      }
      if (pred.length >= 3) del(pred, osa + 1);
      p = za;
    }
    if (p.length >= 3) del(p, osa + 1);
  }
  del(pas, 0);
}
