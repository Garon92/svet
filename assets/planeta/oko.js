// Přizpůsobení oka. V ulici celé ve stínu se obraz zesvětlí, jako když si na ni oko nebo
// fotoaparát zvykne, a na slunci se zase vrátí. Kolik stínu je v záběru, odhadne pár paprsků
// ve výškové mapě města (vyskova-mapa.js) i s korunami stromů. Mosty ani auta v ní nejsou.
import * as T from '../vendor/three-187/three.module.js';
import { korunaZabalene, vyskaZabalene } from './vyskova-mapa.js?v=ee586d93';

// Co je dál než tolik metrů, o jasu záběru rozhoduje málo.
const DOHLED = 150;
// O kolik nejvýš se obraz zesvětlí. Ve stínu je 4,5krát míň světla než na slunci.
const NEJVIC = 1.4;
// Pod touhle částí výšky je les mezi kmeny průhledný.
const POD_KORUNOU = .35;
// Kolik slunce zachytí koruna plná listí a kolik metrů v ní paprsek urazí.
const LISTNATE = .92, KORUNA = 8;
const vKorune = (nad, vrchol) => vrchol > 2.5 && nad < vrchol && nad > POD_KORUNOU * vrchol;
const bezKorun = () => 0;
const SLOUPCE = [-.85, -.5, -.17, .17, .5, .85], RADKY = [-.8, -.45, -.1, .25, .6];

// Bod těsně před místem, kde paprsek narazí na povrch. Míří-li do nebe nebo daleko, nevrátí nic.
// Koruny bez listí jsou průhledné, zastaví ho jen stálezelené.
export function naraz(h, o, d, koruna = bezKorun, holo = false) {
  const VOLNO = 0, LISTI = 1, PEVNE = 2;
  const kde = s => {
    const x = o.x + d.x * s, y = o.y + d.y * s, z = o.z + d.z * s, zem = h(x, z);
    return y <= zem ? PEVNE : vKorune(y - zem, koruna(x, z, holo)) ? LISTI : VOLNO;
  };
  const bod = s => [o.x + d.x * s, o.y + d.y * s, o.z + d.z * s];
  // Kdo stojí v koruně, dohlédne jen z jejího kraje.
  let pred = 0, s = 1.2;
  for (; kde(s) === LISTI; s += 1.2) if ((pred = s) > 9) return bod(1.2);
  for (; s < DOHLED; pred = s, s = s * 1.16 + .4) {
    if (kde(s) === VOLNO) continue;
    for (let i = 0; i < 6; i++) {
      const m = (pred + s) / 2;
      if (kde(m) === VOLNO) pred = m; else s = m;
    }
    return bod(pred);
  }
}
// Kolik přímého světla k místu nedojde. Na zeď odvrácenou od slunce nesvítí, paprsek ke slunci
// vejde rovnou do domu. Koruny světlo zachytí jen zčásti, „listi“ říká kolik opadavá a „vrstev“,
// kolik holých korun za sebou se ještě počítá.
export function veStinu(h, [x, y, z], slunce, koruna = bezKorun, listi = LISTNATE, vrstev = 1) {
  const vodorovne = Math.hypot(slunce.x, slunce.z) || 1e-6, u = slunce.x / vodorovne, v = slunce.z / vodorovne;
  // Nízké slunce projde víc korunami za sebou a každá z něj kus ubere.
  const husta = Math.log(1 - LISTNATE) / KORUNA, ridka = Math.log(1 - listi) / KORUNA;
  let clona = 0, vetve = 0;
  for (let s = .9, krok; s < 450; s += krok) {
    krok = s * .17 + .5;
    const a = x + u * s, b = z + v * s, nad = y + .4 + s * slunce.y / vodorovne - h(a, b);
    if (nad < 0) return 1;
    if (!vKorune(nad, koruna(a, b, false))) continue;
    if (listi === LISTNATE || vKorune(nad, koruna(a, b, true))) clona += krok * husta;
    else vetve += krok * ridka;
  }
  return 1 - Math.exp(clona + Math.max(vetve, vrstev * Math.log(1 - listi)));
}

// Podíl stínu na tom, co je v záběru vidět, nebo undefined, když je v něm hlavně nebe.
// Mezi holými stromy vidí oko stinné strany větví a kmenů, z výšky jejich osvětlené vršky.
export function podilStinu(h, kamera, slunce, koruna, listi = LISTNATE) {
  const t = Math.tan(kamera.fov * Math.PI / 360), d = new T.Vector3(), holo = listi < .7;
  const oko = kamera.position, vrstev = 1 + 1.5 * (1 - T.MathUtils.smoothstep(oko.y - h(oko.x, oko.z), 12, 45));
  let stinu = 0, celkem = 0;
  for (const y of RADKY) for (const x of SLOUPCE) {
    const bod = naraz(h, oko, d.set(x * t * kamera.aspect, y * t, -1).applyQuaternion(kamera.quaternion).normalize(), koruna, holo);
    if (!bod) continue;
    celkem++;
    stinu += veStinu(h, bod, slunce, koruna, listi, vrstev);
  }
  return celkem < 6 ? undefined : stinu / celkem;
}

// Jas, na který se oko ustálí. V noci a pod mraky se nemění nic, tam slunce stíny nevrhá.
export const cilovyJas = (podil, slunce, zakryti) => podil === undefined ? 1 :
  1 + NEJVIC * T.MathUtils.smoothstep(podil, .5, .92) * T.MathUtils.smoothstep(slunce.y, .03, .13) * (1 - zakryti);

// Kreslení, které už má jas za sebou. První snímek po přistání se rozsvítí hned, sousední svět plynule naváže.
const zvykle = new WeakSet();
export function prizpusobeni(grafika, mapa) {
  const h = vyskaZabalene(mapa), koruna = korunaZabalene(mapa);
  let cil = 1, za = 0;
  return {
    // Kamera i slunce v souřadnicích světa a kolik světla zachytí koruny opadavých stromů.
    // Na světlo si oko zvyká rychleji než na šero.
    krok(kamera, slunce, zakryti, dt, listi) {
      if ((za -= dt) <= 0) {
        za = .15;
        cil = slunce.y > .03 && zakryti < .98 ? cilovyJas(podilStinu(h, kamera, slunce, koruna, listi), slunce, zakryti) : 1;
      }
      if (!zvykle.has(grafika)) { zvykle.add(grafika); grafika.toneMappingExposure = cil; }
      const ted = grafika.toneMappingExposure;
      grafika.toneMappingExposure = ted + (cil - ted) * (1 - Math.exp(-dt / (cil > ted ? .9 : .45)));
    },
  };
}
