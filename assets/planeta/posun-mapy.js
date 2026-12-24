// Mapa a letecký snímek na sebe na mnoha místech světa nesedí. Snímek má vlastní chybu
// polohy a obrysy domů někdo kreslil nad jiným. Střechy pak leží tři až šest metrů vedle
// svých domů. Posun mají domy v okolí společný a dá se změřit na hranách střech. Vedle
// něj hledáme i náklon snímku, který roste s výškou domu.
const DOMU = 900, BODU = 5200, MEZ = 9, NEJMENE = 1.2, ZISK = .025;

// Hrana mezi střechou a okolím bývá vidět jen v jedné barvě, bereme tu nejostřejší.
export function hranySnimku({ rgba, n }) {
  const gx = new Float32Array(n * n), gz = new Float32Array(n * n);
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
    const k = i + j * n;
    let nej = -1;
    for (let c = 0; c < 3; c++) {
      const a = rgba[k * 4 + 4 + c] - rgba[k * 4 - 4 + c], b = rgba[(k + n) * 4 + c] - rgba[(k - n) * 4 + c], m = a * a + b * b;
      if (m > nej) { nej = m; gx[k] = a; gz[k] = b; }
    }
  }
  return { gx, gz };
}

const vyska = b => b.vyskaOSM || b.levels * 3 || (b.h !== 5 && b.h) || 5;
function vhodne(domy, { n, krok, dx, dz }) {
  const pul = n * krok / 2 - 20, v = [];
  for (const b of domy) {
    if (b.spodek || b.min_height || b.rodic || !(b.p?.length > 3)) continue;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const [x, z] of b.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    if (x1 - x0 > 5 && z1 - z0 > 5 && x0 + dx > -pul && x1 + dx < pul && z0 + dz > -pul && z1 + dz < pul) v.push(b);
  }
  return v;
}

// Body na obrysech domů a směr kolmo ke stěně. Radši víc domů s řidšími body, chyba
// obrysu je pro celý dům stejná.
function bodyObrysu(vse, bodu = BODU) {
  const domy = vse.length > DOMU ? Array.from({ length:DOMU }, (_, i) => vse[Math.floor(i * vse.length / DOMU)]) : vse, body = [];
  const strana = (b, i) => { const [x, z] = b.p[i], [u, v] = b.p[(i + 1) % b.p.length]; return [x, z, u - x, v - z, Math.hypot(u - x, v - z)]; };
  let obvod = 0;
  for (const b of domy) for (let i = 0; i < b.p.length; i++) obvod += strana(b, i)[4];
  const krok = Math.max(2.4, obvod / bodu);
  let zbytek = krok / 2;
  for (const b of domy) for (let i = 0; i < b.p.length; i++) {
    const [x, z, u, v, l] = strana(b, i);
    for (; zbytek < l; zbytek += krok) if (l > 2) body.push(x + u * zbytek / l, z + v * zbytek / l, v / l, -u / l, vyska(b));
    zbytek -= l;
  }
  return Float32Array.from(body);
}

// Jak dobře obrysy sedí na hrany snímku při posunu (x, z) a náklonu (a, b) na metr výšky.
// Číslo 1 je průměr přes všechny posuny, tedy shoda náhodná.
function shoda(body, { n, krok, dx, dz }, { gx, gz }) {
  const u0 = n / 2 + dx / krok, v0 = n / 2 + dz / krok;
  const soucet = (x, z, a, b) => {
    let s = 0;
    for (let i = 0; i < body.length; i += 5) {
      const h = body[i + 4], u = Math.floor(u0 + (body[i] + x + a * h) / krok), v = Math.floor(v0 + (body[i + 1] + z + b * h) / krok);
      if (u < 1 || v < 1 || u > n - 2 || v > n - 2) continue;
      const k = u + v * n, q = Math.abs(gx[k] * body[i + 2] + gz[k] * body[i + 3]);
      s += q < 60 ? q : 60;
    }
    return s;
  };
  let celkem = 0, pocet = 0, nej;
  for (let x = -MEZ; x <= MEZ; x += 1.5) for (let z = -MEZ; z <= MEZ; z += 1.5) {
    const s = soucet(x, z, 0, 0);
    celkem += s; pocet++;
    if (!nej || s > nej[2]) nej = [x, z, s];
  }
  const prumer = celkem / pocet || 1;
  return { zmer:(x, z, a, b) => soucet(x, z, a, b) / prumer, posun:nej };
}

// Nejlepší společný posun a náklon a k tomu nejlepší náklon bez posunu. Menší posun
// a náklon jsou pravděpodobnější, velké musí snímek doložit.
function najdi(body, snimek, hrany) {
  const { zmer, posun } = shoda(body, snimek, hrany);
  let stredni = 0;
  for (let i = 4; i < body.length; i += 5) stredni += body[i] * 5 / body.length;
  const zkus = (x, z, a, b) => { const s = zmer(x, z, a, b); return { x, z, a, b, s, bez:s - .0008 * (x * x + z * z) - .35 * (a * a + b * b) }; };
  let naklon = zkus(0, 0, 0, 0);
  for (let a = -.36; a < .37; a += .09) for (let b = -.36; b < .37; b += .09) { const q = zkus(0, 0, a, b); if (q.s > naklon.s) naklon = q; }
  const dolad = (q, bezPosunu) => {
    for (let kolo = 0; kolo < 3; kolo++) {
      const pred = q.bez, krokA = kolo ? .03 : .09, r = kolo ? .09 : .36, stred = q;
      for (let a = stred.a - r; a < stred.a + r + .001; a += krokA) for (let b = stred.b - r; b < stred.b + r + .001; b += krokA) {
        if (Math.hypot(a, b) > .5) continue;
        // Náklon a posun se zastupují. Střecha průměrně vysokého domu proto při změně
        // náklonu zůstane na místě, jinak by hledání uvízlo na půl cesty.
        const p = bezPosunu ? zkus(0, 0, a, b) : zkus(stred.x - (a - stred.a) * stredni, stred.z - (b - stred.b) * stredni, a, b);
        if (p.bez > q.bez && Math.hypot(p.x, p.z) <= MEZ + 1) q = p;
      }
      if (!bezPosunu) {
        const krokX = kolo ? .75 : 1.5, R = kolo ? 2.25 : MEZ, { x:sx, z:sz, a, b } = q;
        for (let x = sx - R; x < sx + R + .01; x += krokX) for (let z = sz - R; z < sz + R + .01; z += krokX) {
          if (Math.hypot(x, z) > MEZ + 1) continue;
          const p = zkus(x, z, a, b);
          if (p.bez > q.bez) q = p;
        }
      }
      if (q.bez - pred < 1e-6) break;
    }
    return q;
  };
  const prvni = dolad(zkus(posun[0], posun[1], 0, 0)), druhy = dolad(naklon);
  return { ...prvni.bez > druhy.bez ? prvni : druhy, naklon:dolad(naklon, true), zmer, stredni };
}

// O kolik metrů [na východ, na jih] leží domy na snímku jinde než v mapě, nebo nic.
// Posun musí platit i pro domy, na kterých se nehledal: co se najde na jedné polovině,
// se zkouší na druhé a naopak. Jinak by se za něj dal vydávat náklon snímku.
export function posunDomu(domy, snimek, hrany = hranySnimku(snimek), minule) {
  const vse = vhodne(domy, snimek);
  // Mezi poli není na čem měřit, tam platí dál posun z místa, odkud hráč přišel.
  if (vse.length < 40) return minule || null;
  const q = najdi(bodyObrysu(vse), snimek, hrany), [mx, mz] = minule || [0, 0], vedle = [q.x - mx, q.z - mz];
  // Sousední výřez vidí skoro tytéž domy. Dokud ho nový snímek zřetelně nevyvrátí, platí
  // dál to, co našel on, jinak by fotka na rozhraní uskočila. Rozdíl do metru a půl za to nestojí.
  if (minule && Math.hypot(...vedle) < 1.6) return minule;
  if (minule !== undefined && Math.max(q.zmer(mx, mz, q.a, q.b), q.zmer(mx, mz, q.a + vedle[0] / q.stredni, q.b + vedle[1] / q.stredni)) > q.s - .04) return minule;
  if (Math.hypot(q.x, q.z) < NEJMENE || q.s - q.naklon.s < ZISK * .6) return null;
  const pul = [0, 1].map(k => najdi(bodyObrysu(vse.filter((_, i) => i % 2 === k), BODU * .6), snimek, hrany)), [a, b] = pul;
  const zisk = pul.map((p, k) => { const { zmer } = pul[1 - k]; return zmer(p.x, p.z, p.a, p.b) - zmer(0, 0, p.naklon.a, p.naklon.b); });
  return Math.min(...zisk) > ZISK && Math.hypot(a.x - b.x, a.z - b.z) < 2.3 && Math.hypot((a.x + b.x) / 2 - q.x, (a.z + b.z) / 2 - q.z) < 2 ? [q.x, q.z] : null;
}

// Čte barvu snímku v místě (x, z) mapy, bez stínů a přesvětlených bodů. Hledání náklonu
// a posunu je potřebuje také, dostane proto celý obraz.
export function cteniSnimku(obraz, zdroj) {
  const { rgba, n, krok } = obraz;
  const cti = (x, z) => {
    const i = Math.floor(n / 2 + (x + obraz.dx) / krok), j = Math.floor(n / 2 + (z + obraz.dz) / krok);
    if (i < 0 || j < 0 || i >= n || j >= n) return;
    const p = 4 * (i + n * j), s = rgba[p] + rgba[p + 1] + rgba[p + 2];
    if (s > 715 || s < 68) return;
    return rgba[p] << 16 | rgba[p + 1] << 8 | rgba[p + 2];
  };
  // Co na snímku leží v bodě (x + a, z + b), patří v mapě do (x, z).
  const posun = (a, b) => { const [u, v] = obraz.posun || [0, 0]; obraz.dx += a; obraz.dz += b; obraz.posun = [u + a, v + b]; };
  return Object.assign(cti, { obraz, zdroj, posun });
}

// Posune snímek na mapu a domy z počítačového rozpoznávání, které mají ještě jinou
// chybu, na snímek. Vrací, co a o kolik se pohnulo. „minule“ je výsledek předchozího
// světa, u snímku od jiného vydavatele neplatí.
export function srovnejMapu(domy, doplnene, orto, minule) {
  const o = orto?.obraz, zdroj = orto?.zdroj, drive = minule?.zdroj === zdroj ? minule : undefined;
  if (!o || !orto.posun) return null;
  const hrany = hranySnimku(o), snimek = posunDomu(domy, o, hrany, drive?.snimek);
  if (snimek) orto.posun(...snimek);
  const vedle = doplnene?.length ? posunDomu(doplnene, o, hrany, drive?.doplnene) : null;
  if (vedle) for (const b of doplnene) for (const p of [b.p, ...b.diry || []]) for (const v of p) { v[0] += vedle[0]; v[1] += vedle[1]; }
  return { zdroj, snimek, doplnene:vedle };
}
