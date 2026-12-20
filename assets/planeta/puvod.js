// „Jak to víme?“ zachovává polohu bodů z mapy. Odstín plochy střechy
// označuje zdroj výšky, její obrys i osa cesty jsou vždy mapové údaje.
import { povrch } from './prostor.js?v=472201b5';

const MAPA = 0x24e4ce, ODHAD = 0xffad43;

export function mapaPuvodu(T, scena, data, uspora) {
  const mapa = new T.Color(MAPA), odhad = new T.Color(ODHAD);
  const teren = povrch(data);
  const body = [], odstiny = [], plochy = [], cary = [];
  function bod(x, y, z, barva, kryti) {
    body.push(x, y, z);
    odstiny.push(barva.r, barva.g, barva.b, kryti);
    return body.length / 3 - 1;
  }

  for (const d of data.domy || []) {
    const obrys = d.p.map(([x, z]) => new T.Vector2(x, z));
    if (obrys.length && obrys[0].equals(obrys.at(-1))) obrys.pop();
    const n = obrys.length;
    if (n < 3) continue;
    const barva = d.vyskaOSM > 0 ? mapa : odhad;
    const start = body.length / 3, y = d.y + .075;
    // Valbovou střechu kopírujeme včetně sklonu. Svisle se základna
    // posouvá na úroveň římsy bez vodorovného zmenšení půdorysu.
    for (let i = 0; i < n; i++) {
      const { x, y: z } = obrys[i];
      bod(x, y, z, barva, .69);
      cary.push(start + i, start + (i + 1) % n);
    }
    if (d.stit) {
      const vrchol = bod((d.x0 + d.x1) / 2, y + 1.4, (d.z0 + d.z1) / 2, barva, .69);
      for (let i = 0; i < n; i++) plochy.push(start + i, vrchol, start + (i + 1) % n);
    } else {
      for (const [a, b, c] of T.ShapeUtils.triangulateShape(obrys, [])) {
        plochy.push(start + a, start + b, start + c);
      }
    }
  }

  for (const { p, w } of data.trasy || []) {
    // Osa má i při pohledu ze vzduchu čitelnou čáru. Zblízka ji zvýrazní
    // průsvitný pruh, který se směrem od středu ztrácí.
    const r = w > 0 ? w / 2 : .5, sirka = Math.min(1.35, r * .46);
    for (let j = 1; j < p.length; j++) {
      const [x0, z0] = p[j - 1], dx = p[j][0] - x0, dz = p[j][1] - z0;
      const delka = Math.hypot(dx, dz);
      if (delka < .01) continue;
      const n = Math.ceil(delka / (uspora ? 7 : 3.5));
      const nx = dz / delka, nz = -dx / delka;
      for (let i = 0; i <= n; i++) {
        const x = x0 + dx * i / n, z = z0 + dz * i / n;
        // Pruh vozovky využívá terén u krajů, uprostřed může překlenout prohlubeň.
        const vlevo = teren(x - nx * r, z - nz * r), vpravo = teren(x + nx * r, z + nz * r);
        const y = Math.max(teren(x, z), (vlevo + vpravo) / 2) + .18;
        const h = (vpravo - vlevo) * sirka / (2 * r);
        bod(x - nx * sirka, y - h, z - nz * sirka, mapa, .04);
        const k = bod(x, y, z, mapa, .99);
        bod(x + nx * sirka, y + h, z + nz * sirka, mapa, .04);
        if (i) {
          cary.push(k - 3, k);
          plochy.push(k - 4, k - 3, k - 1, k - 1, k - 3, k,
            k - 3, k - 2, k, k, k - 2, k + 1);
        }
      }
    }
  }

  // Dvě vykreslení pro celý výřez. Čáry i plochy sdílejí souřadnice.
  const vrstva = new T.Group();
  vrstva.name = 'Jak to víme?';
  if (body.length) {
    const pozice = new T.Float32BufferAttribute(body, 3);
    const vypln = new T.BufferGeometry(), obvod = new T.BufferGeometry();
    vypln.setAttribute('position', pozice);
    vypln.setAttribute('color', new T.Float32BufferAttribute(odstiny, 4));
    vypln.setIndex(plochy);
    obvod.setAttribute('position', pozice);
    obvod.setIndex(cary);
    const styl = { transparent: true, depthWrite: false, toneMapped: false };
    const pole = new T.Mesh(vypln, new T.MeshBasicMaterial({ ...styl, vertexColors: true, side: T.DoubleSide,
      forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    const tah = new T.LineSegments(obvod, new T.LineBasicMaterial({ ...styl, color: MAPA, opacity: .96 }));
    pole.renderOrder = 8;
    tah.renderOrder = 9;
    pole.raycast = tah.raycast = () => {}; // Průzkum dál míří na samotný dům nebo cestu.
    vrstva.add(pole, tah);
    scena.add(vrstva);
  }
  return {
    zrus() {
      vrstva.removeFromParent();
      for (const sit of vrstva.children) {
        sit.geometry.dispose();
        sit.material.dispose();
      }
      vrstva.clear();
    },
  };
}
