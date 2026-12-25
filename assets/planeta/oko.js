// Přizpůsobení oka. V ulici celé ve stínu se obraz zesvětlí, jako když si na ni oko nebo
// fotoaparát zvykne, a na slunci se zase vrátí. Kolik stínu je v záběru, odhadne pár paprsků
// ve výškové mapě města (vyskova-mapa.js). Koruny stromů, mosty ani auta v ní nejsou.
import * as T from '../vendor/three-187/three.module.js';
import { vyskaZabalene } from './vyskova-mapa.js?v=12371438';

// Co je dál než tolik metrů, o jasu záběru rozhoduje málo.
const DOHLED = 150;
// O kolik nejvýš se obraz zesvětlí. Ve stínu je 4,5krát míň světla než na slunci.
const NEJVIC = 1.4;
const SLOUPCE = [-.85, -.5, -.17, .17, .5, .85], RADKY = [-.8, -.45, -.1, .25, .6];

// Bod těsně před místem, kde paprsek narazí na povrch. Míří-li do nebe nebo daleko, nevrátí nic.
export function naraz(h, o, d) {
  for (let pred = 0, s = 1.2; s < DOHLED; pred = s, s = s * 1.16 + .4) {
    if (o.y + d.y * s > h(o.x + d.x * s, o.z + d.z * s)) continue;
    for (let i = 0; i < 6; i++) {
      const m = (pred + s) / 2;
      if (o.y + d.y * m > h(o.x + d.x * m, o.z + d.z * m)) pred = m; else s = m;
    }
    return [o.x + d.x * pred, o.y + d.y * pred, o.z + d.z * pred];
  }
}
// Na zeď odvrácenou od slunce nesvítí, paprsek ke slunci vejde rovnou do domu.
export function veStinu(h, [x, y, z], slunce) {
  const vodorovne = Math.hypot(slunce.x, slunce.z) || 1e-6, u = slunce.x / vodorovne, v = slunce.z / vodorovne;
  for (let s = .9; s < 450; s = s * 1.17 + .5)
    if (h(x + u * s, z + v * s) > y + .4 + s * slunce.y / vodorovne) return true;
  return false;
}

// Podíl stínu na tom, co je v záběru vidět, nebo undefined, když je v něm hlavně nebe.
export function podilStinu(h, kamera, slunce) {
  const t = Math.tan(kamera.fov * Math.PI / 360), d = new T.Vector3();
  let stinu = 0, celkem = 0;
  for (const y of RADKY) for (const x of SLOUPCE) {
    const bod = naraz(h, kamera.position, d.set(x * t * kamera.aspect, y * t, -1).applyQuaternion(kamera.quaternion).normalize());
    if (!bod) continue;
    celkem++;
    if (veStinu(h, bod, slunce)) stinu++;
  }
  return celkem < 6 ? undefined : stinu / celkem;
}

// Jas, na který se oko ustálí. V noci a pod mraky se nemění nic, tam slunce stíny nevrhá.
export const cilovyJas = (podil, slunce, zakryti) => podil === undefined ? 1 :
  1 + NEJVIC * T.MathUtils.smoothstep(podil, .5, .92) * T.MathUtils.smoothstep(slunce.y, .03, .13) * (1 - zakryti);

// Kreslení, které už má jas za sebou. První snímek po přistání se rozsvítí hned, sousední svět plynule naváže.
const zvykle = new WeakSet();
export function prizpusobeni(grafika, mapa) {
  const h = vyskaZabalene(mapa);
  let cil = 1, za = 0;
  return {
    // Kamera i slunce v souřadnicích světa. Na světlo si oko zvyká rychleji než na šero.
    krok(kamera, slunce, zakryti, dt) {
      if ((za -= dt) <= 0) {
        za = .15;
        cil = slunce.y > .03 && zakryti < .98 ? cilovyJas(podilStinu(h, kamera, slunce), slunce, zakryti) : 1;
      }
      if (!zvykle.has(grafika)) { zvykle.add(grafika); grafika.toneMappingExposure = cil; }
      const ted = grafika.toneMappingExposure;
      grafika.toneMappingExposure = ted + (cil - ted) * (1 - Math.exp(-dt / (cil > ted ? .9 : .45)));
    },
  };
}
