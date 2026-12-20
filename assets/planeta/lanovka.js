import { objev } from './objevy.js?v=f9996463';
// Půdorysy obou úseků jsou z OSM. Výšku lana, průvěs, vzhled i jízdní řád odhadujeme.
import { indexBudov, povrch } from './prostor.js?v=f9996463';

// Sloučí barevné části do jedné sítě. Všechny čtyři kabiny sdílejí geometrii.
function model(T, sestav) {
  const body = [], odstiny = [], bod = new T.Vector3(), barva = new T.Color();
  const kvadr = new T.BoxGeometry();
  sestav((rgb, x, y, z, w, h, d, sklon = 0, otoceni = 0) => {
    barva.setHex(rgb);
    const matice = new T.Matrix4().makeRotationFromEuler(new T.Euler(sklon, otoceni, 0, 'YXZ'));
    matice.scale(new T.Vector3(w, h, d)).setPosition(x, y, z);
    for (let i = 0; i < kvadr.index.count; i++) {
      bod.fromBufferAttribute(kvadr.attributes.position, kvadr.index.getX(i)).applyMatrix4(matice);
      bod.toArray(body, body.length);
      barva.toArray(odstiny, odstiny.length);
    }
  });
  kvadr.dispose();
  const sit = new T.BufferGeometry();
  sit.setAttribute('position', new T.Float32BufferAttribute(body, 3));
  sit.setAttribute('color', new T.Float32BufferAttribute(odstiny, 3));
  sit.computeVertexNormals();
  return sit;
}

function kabina(kvadr) {
  const ram = 0x20354a, kremova = 0xfff1cf;
  kvadr(ram, 0, 0, 0, .56, .42, 2.4);
  for (const s of [-1, 1]) {
    kvadr(ram, 0, -1.32, s * .89, .22, 3.15, .24, -s * .56);
  }
  kvadr(kremova, 0, -2.72, 0, 3.95, .25, 6.24);
  kvadr(0x256081, 0, -3.72, 0, 3.68, 1.8, 5.96);
  kvadr(0xf6af28, 0, -5, 0, 3.8, .91, 6);
  kvadr(ram, 0, -5.49, 0, 3.7, .15, 5.88);
  kvadr(kremova, 0, -4.67, 0, 3.85, .17, 6.07);
  for (const x of [-1.83, 1.83]) {
    for (const z of [-2.94, -1.47, 0, 1.47, 2.94]) kvadr(ram, x, -3.7, z, .12, 1.8, .13);
    kvadr(0xf57b26, x, -5.09, 0, .16, .64, 1.43);
  }
}

// Osa kabiny zůstává svislá i při stoupání. Protisměrné kabiny se míjejí
// na rovnoběžných lanech, obě vždy současně zastaví ve stanicích.
export function lanovka(T, scena, data) {
  if (!data.lanovky?.length) return () => {};
  const teren = povrch(data), strecha = indexBudov(data.domy || []);
  const podklad = (x, z) => Math.max(teren(x, z), strecha(x, z));
  const sit = model(T, kabina), material = new T.MeshLambertMaterial({ vertexColors: true });
  const lana = [], pohyby = [];
  const podpory = model(T, (kvadr) => {
    for (const { p } of data.lanovky) {
      const [[x, z], [xx, zz]] = p;
      const dx = xx - x, dz = zz - z, delka = Math.hypot(dx, dz);
      const smer = Math.atan2(dx, dz);
      const pruh = 3.6, bokX = pruh * dz / delka, bokZ = -pruh * dx / delka;
      const vrch = (a, b) => Math.max(podklad(a, b), podklad(a + bokX, b + bokZ), podklad(a - bokX, b - bokZ));
      const y = vrch(x, z) + 10, yy = vrch(xx, zz) + 10;
      const vyska = (t) => y + (yy - y) * t - delka * .075 * t * (1 - t);
      // Korekce kvůli možné odchylce reliéfu a odhadnutým výškám střech u nástupiště.
      let zdvih = 0;
      for (let i = 0; i <= 160; i++) {
        const t = i / 160;
        zdvih = Math.max(zdvih, vrch(x + t * dx, z + t * dz) + 8 - vyska(t));
      }
      for (const [a, b, h] of [[x, z, y + zdvih], [xx, zz, yy + zdvih]]) {
        kvadr(0x324855, a, h + .32, b, 11, .65, .82, 0, smer);
        for (const s of [-1, 1]) {
          const u = a + s * 1.32 * bokX, v = b + s * 1.32 * bokZ;
          const dole = teren(u, v) - 1;
          kvadr(0xd6e0e1, u, (h + dole) / 2, v, .53, h - dole, .53, 0, smer);
        }
      }
      for (const s of [-1, 1]) {
        const a = x + s * bokX, b = z + s * bokZ;
        const vuz = new T.Mesh(sit, material);
        vuz.userData.objev = objev.lanovka;
        vuz.rotation.y = smer;
        scena.add(vuz);
        for (let i = 0; i < 48; i++) for (const t of [i / 48, (i + 1) / 48]) {
          lana.push(a + dx * t, vyska(t) + zdvih, b + dz * t);
        }
        pohyby.push((cas) => {
          const faze = (cas * 10 / delka + .32) % 2;
          const u = Math.min(1, (1 - Math.abs(1 - faze)) / .93);
          const f = u * u * (3 - 2 * u), t = s < 0 ? 1 - f : f;
          vuz.position.set(a + dx * t, vyska(t) + zdvih, b + dz * t);
        });
      }
    }
  });
  const draha = new T.BufferGeometry();
  draha.setAttribute('position', new T.Float32BufferAttribute(lana, 3));
  scena.add(new T.Mesh(podpory, material), new T.LineSegments(draha, new T.LineBasicMaterial({ color: 0x293d54 })));
  const krok = (cas) => { for (const pohyb of pohyby) pohyb(cas); };
  krok(0);
  return krok;
}
