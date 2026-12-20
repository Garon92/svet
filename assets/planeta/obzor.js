import { omez } from './prostor.js?v=043d9c8a';

// Soustředné pásy od všech čtyř hran sítě bez mezer mezi vrcholy.
// Vzdálená mapa má menší rozlišení. Za dosahem dlaždic necháme v oparu
// pokračovat poslední dostupnou výšku, nepřidáváme náhodné pohoří.
export function obzor(T, data, teren, uspora) {
  const { size, step, dalka, waterLevel } = data;
  const n = size - 1, r = n * step * .5, delka = 4 * n;
  const pasy = uspora ? [0, 60, 135, 250, 405, 600, 870, 1250, 1740, 2620] :
    [0, 42, 91, 145, 210, 285, 365, 450, 545, 650, 770, 910, 1070, 1260, 1500, 1810, 2180, 2660, 3300];
  const body = new Float32Array(delka * pasy.length * 3);
  const barvy = new Float32Array(body.length);
  const index = new Uint16Array((pasy.length - 1) * delka * 6);
  let poradi = 0;
  function vyska(x, z) {
    const a = 80 + x / 64, b = 80 + z / 64;
    const i = Math.floor(a), j = Math.floor(b), k = i + j * 161, u = a - i, v = b - j;
    return (1 - v) * ((1 - u) * dalka[k] + u * dalka[k + 1]) +
      v * ((1 - u) * dalka[k + 161] + u * dalka[k + 162]) - waterLevel;
  }
  for (let i = 0; i < delka; i++) {
    const strana = Math.floor(i / n), t = i % n;
    const k = [t, n + t * size, n * size + n - t, (n - t) * size][strana];
    const x = teren.body[k * 3], z = teren.body[k * 3 + 2], h = teren.body[k * 3 + 1];
    let dal = h;
    for (let j = 0; j < pasy.length; j++) {
      const krok = pasy[j], a = j * delka + i, b = j * delka + (i + 1) % delka;
      const xx = x * (1 + krok / r), zz = z * (1 + krok / r);
      const vzorek = dalka && vyska(xx, zz);
      if (Number.isFinite(vzorek)) dal = vzorek;
      const f = omez(krok / 195, 0, 1);
      const y = h + (dal - h) * f;
      body.set([xx, y, zz], a * 3);
      if (j) {
        index.set([a - delka, b - delka, a, b - delka, b, a], poradi);
        poradi += 6;
      }
      for (let c = 0; c < 3; c++) {
        const snih = y + waterLevel > 4500;
        const barva = snih ? [.71, .8, .91][c] : data.oblast?.region === 'suche' ? [.56, .34, .18][c] : [.09, .208, .135][c];
        barvy[a * 3 + c] = teren.barvy[k * 3 + c] * (1 - f) + barva * f;
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(body, 3));
  geo.setAttribute('color', new T.BufferAttribute(barvy, 3));
  geo.setIndex(new T.BufferAttribute(index, 1));
  geo.computeVertexNormals();
  const sit = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true }));
  sit.userData.druh = 'obzor';
  return sit;
}
