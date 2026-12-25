// Stojící auta se nehýbou, a tak mají vlastní vrstvu. Výška, sklon a stín se spočítají jednou a pole pro
// grafiku se přeskládají, jen když hráč popojde nebo se otočí. V ulici jich proto může být několik set.
import { omez } from './prostor.js?v=0e2abc97';
import { kontaktniStiny } from './zivot-stiny.js?v=0e2abc97';
import { zavazi } from './zivot-parkovani.js?v=0e2abc97';

const B = 64, VJEZD = 16, klic = (x, z, b) => Math.floor(x / b) * 65536 + Math.floor(z / b);

// zem(o, x, z) je výška povrchu pod koly, priprav(o) určí vůz a jeho tvar, vyrob(tvar, zdálky, počet) síť.
export function stojiciAuta(T, scena, { ukoly, dosah, uspora, zem, smi, priprav, vyrob, uklid }) {
  const NEJVIC = uspora ? 90 : 420, ZBLIZKA = uspora ? 28 : 46, bunky = new Map(), site = new Map(), plna = new Set();
  const vjezdy = new Map(), dvory = new Set(), ploty = new Map(), smerKamery = new T.Vector3(), matice = new T.Object3D();
  let fronta = [], videt = [], stiny, x0 = NaN, z0 = NaN, x1 = NaN, z1 = NaN, uhel = NaN, zmena = false;

  function vloz(o) {
    const k = klic(o.x, o.z, B);
    if (!bunky.has(k)) bunky.set(k, []);
    bunky.get(k).push(o);
    zmena = true;
  }
  function vyrad(podminka, m) {
    for (const [k, auta] of bunky) {
      const x = Math.floor(k / 65536 + .5) * B, z = (k - Math.floor(k / 65536 + .5) * 65536) * B;
      if (m && (x > m.x1 + 9 || x + B < m.x0 - 9 || z > m.z1 + 9 || z + B < m.z0 - 9)) continue;
      const zbyla = auta.filter(o => !podminka(o));
      if (zbyla.length < auta.length) { bunky.set(k, zbyla); zmena = true; }
    }
  }

  // Auto u obrubníku nesmí zahradit vjezd na dvůr ani stát v plotě.
  const prekazi = o => {
    if (o.dvur || o.prevzaty || o.vyskaStani != null) return false;
    if (o.parkoviste) { for (const q of ploty.values()) if (o.x > q.x0 - 3 && o.x < q.x1 + 3 && o.z > q.z0 - 3 && o.z < q.z1 + 3 && zavazi(o, q.naraz, (x, z) => zem(o, x, z))) return true; return false; }
    for (const [x, z, tx, tz, pul] of vjezdy.get(klic(o.x, o.z, VJEZD)) || []) {
      const a = o.x - x, b = o.z - z;
      if (Math.abs(a * tx + b * tz) < pul + (o.napric ? 1.3 : 2.5) && Math.abs(a * tz - b * tx) < 3.6) return true;
    }
    return false;
  };

  // Místo i sklon vozu. Na špatném místě se auto nenakreslí nikdy.
  function usad(o) {
    const pul = o.vuz ? o.vuz[4] / 2 : 1.25, r = o.vuz ? o.vuz[1] * .429 : .705;
    let y = o.vyskaStani ?? zem(o, o.x, o.z);
    o.nejde = y < .02 || !smi(o, y);
    const vpredu = zem(o, o.x + pul * o.dx, o.z + pul * o.dz), vzadu = zem(o, o.x - pul * o.dx, o.z - pul * o.dz);
    if (Math.min(vpredu, vzadu) <= 0 || Math.abs(vpredu - vzadu) > .84) o.nejde = true;
    if (o.vyskaStani == null) {
      const stred = (vpredu + vzadu) / 2;
      if (Math.abs(stred - y) < .135) y = stred;
      if (o.parkoviste) y += .043;
    }
    const bok = zem(o, o.x - o.dz * r, o.z + o.dx * r) - zem(o, o.x + o.dz * r, o.z - o.dx * r);
    if (Math.abs(bok) < .32) o.pricny = Math.atan2(bok, 2 * r);
    Object.assign(o, { y, vpredu, vzadu, pul, podelny:Math.atan2(vpredu - vzadu, 2 * pul), jizda:0 });
    matice.position.set(o.x, y + .006, o.z);
    matice.rotation.set(o.podelny, Math.atan2(-o.dx, -o.dz), o.pricny || 0, 'YXZ');
    if (o.vuz) matice.scale.set(.987 + .026 * (o.barva * 7 % 1), 1, .982 + .036 * (o.barva * 13 % 1)); else matice.scale.setScalar(1);
    matice.updateMatrix();
    o.matice = Float32Array.from(matice.matrix.elements);
  }

  function sit(tvar, zdalky, pocet) {
    const k = tvar + (zdalky ? '/zdalky' : '');
    let s = site.get(k);
    if (s && s.instanceMatrix.count >= pocet) return s;
    if (s) { scena.remove(s); uklid(s); }
    s = vyrob(tvar, zdalky, Math.ceil(pocet * 1.3 / 8) * 8);
    s.count = 0;
    site.set(k, s);
    scena.add(s);
    return s;
  }

  function preskladej(p, kamera) {
    x1 = p.x; z1 = p.z; zmena = false;
    const kuzel = kamera && Math.abs(smerKamery.y) < .5 ? Math.cos(Math.min(3.1, Math.atan(Math.tan(kamera.fov * Math.PI / 360) * kamera.aspect) + .55)) : -2;
    const n = Math.hypot(smerKamery.x, smerKamery.z) || 1, sx = smerKamery.x / n, sz = smerKamery.z / n, D = dosah * dosah;
    let blizka = [];
    for (let i = Math.floor((p.x - dosah) / B); i <= Math.floor((p.x + dosah) / B); i++) for (let j = Math.floor((p.z - dosah) / B); j <= Math.floor((p.z + dosah) / B); j++)
      for (const o of bunky.get(i * 65536 + j) || []) {
        if (o.prevzaty) continue;
        const x = o.x - p.x, z = o.z - p.z, d = x * x + z * z;
        // Co je dál a daleko mimo záběr, to se nekreslí. Nablízku zůstává všechno kvůli stínům.
        if (d > D || d > 46 ** 2 && x * sx + z * sz < kuzel * Math.sqrt(d)) continue;
        o.dalka = d;
        blizka.push(o);
      }
    if (blizka.length > NEJVIC) blizka = blizka.sort((a, b) => a.dalka - b.dalka).slice(0, NEJVIC);
    const podle = new Map();
    videt = [];
    stiny?.zacni();
    for (const o of blizka) {
      if (!o.sit) priprav(o);
      if (!o.matice) usad(o);
      if (o.nejde || p.y - o.y > dosah * 1.4) continue;
      const zdalky = o.dalka > (ZBLIZKA + o.barva * 4) ** 2, k = o.sit + (zdalky ? '/zdalky' : '');
      let s = podle.get(k);
      if (!s) podle.set(k, s = { tvar:o.sit, zdalky, auta:[] });
      s.auta.push(o);
      videt.push(o);
    }
    // Kontaktních stínů je omezený počet, patří nejbližším.
    if (stiny) for (const o of videt.filter(o => o.dalka < 68 ** 2).sort((a, b) => a.dalka - b.dalka)) stiny.pridej(o, o.y, o.vpredu, o.vzadu, o.pul, 1);
    stiny?.hotovo();
    for (const s of plna) { s.count = 0; s.visible = false; }
    plna.clear();
    for (const { tvar, zdalky, auta } of podle.values()) {
      const s = sit(tvar, zdalky, auta.length), vuz = s.geometry.attributes.zivot;
      auta.forEach((o, i) => {
        s.instanceMatrix.array.set(o.matice, 16 * i);
        vuz.setXYZ(i, o.barva * 6.28, o.stari ?? 0, o.barva);
        o.zobrazenaSit = s; o.poradiSite = i;
      });
      s.count = auta.length;
      s.visible = true;
      s.instanceMatrix.needsUpdate = vuz.needsUpdate = true;
      s.computeBoundingSphere();
      plna.add(s);
    }
  }

  return {
    vloz,
    vyrad:o => vyrad(q => q === o),
    vsechna:() => [...bunky.values()].flat(),
    kontakt() { stiny ||= kontaktniStiny(T, scena, (x, z, most) => zem({ most }, x, z), uspora, uspora ? 40 : 110); },
    // Nové tvary po načtení modelů. Sítě vzniknou při dalším přeskládání.
    prekresli() {
      for (const s of site.values()) { scena.remove(s); uklid(s); }
      site.clear(); plna.clear();
      for (const auta of bunky.values()) for (const o of auta) o.sit = null;
      zmena = true;
    },
    uhniPlotu(q) {
      if (!q) return;
      ploty.set(q.x0 + ',' + q.z0, q);
      vyrad(o => o.parkoviste && prekazi(o), q);
    },
    dvur(id, d) {
      if (!d || dvory.has(id)) return false;
      dvory.add(id);
      const m = { x0:Infinity, x1:-Infinity, z0:Infinity, z1:-Infinity };
      for (let i = 0; i < d.vjezdy.length; i += 9) {
        const [, , x, z, , tx, tz, pul] = d.vjezdy.subarray(i, i + 9), v = [x, z, tx, tz, pul];
        m.x0 = Math.min(m.x0, x); m.x1 = Math.max(m.x1, x); m.z0 = Math.min(m.z0, z); m.z1 = Math.max(m.z1, z);
        for (let a = Math.floor((x - 9) / VJEZD); a <= Math.floor((x + 9) / VJEZD); a++) for (let b = Math.floor((z - 9) / VJEZD); b <= Math.floor((z + 9) / VJEZD); b++) {
          const k = a * 65536 + b;
          if (!vjezdy.has(k)) vjezdy.set(k, []);
          vjezdy.get(k).push(v);
        }
      }
      if (m.x0 < m.x1 + 1) vyrad(prekazi, m);
      return true;
    },
    krok(p, kamera, auta, pohyb) {
      if (!(Math.abs(x0 - p.x) <= 40 && Math.abs(z0 - p.z) <= 40)) {
        const poprve = !(Math.hypot(x0 - p.x, z0 - p.z) < 90), r = dosah + 60;
        x0 = p.x; z0 = p.z;
        const vzdal = u => Math.hypot(Math.max(u.x0 - x0, 0, x0 - u.x1), Math.max(u.z0 - z0, 0, z0 - u.z1));
        fronta = ukoly.filter(u => !u.hotovo && (u.dal = vzdal(u)) < r).sort((a, b) => b.dal - a.dal);
        // Po přistání a po skoku mají být blízká auta na místě hned, vzdálenější se doplní v dalších snímcích.
        if (poprve) while (fronta.at(-1)?.dal < 70) zpracuj(fronta.pop());
      }
      for (const konec = performance.now() + 1.4; fronta.length && performance.now() < konec;) zpracuj(fronta.pop());
      kamera?.getWorldDirection(smerKamery);
      const smer = kamera ? Math.atan2(smerKamery.x, smerKamery.z) + (Math.abs(smerKamery.y) < .5 ? 0 : 9) : 0;
      for (const o of videt) if (o.prevzaty) zmena = true;
      if (zmena || !(Math.hypot(x1 - p.x, z1 - p.z) < 4) || !(Math.cos(uhel - smer) > .966) || uhel > 5 !== smer > 5) { uhel = smer; preskladej(p, kamera); }
      for (const o of videt) {
        auta.pridej(o, o.zobrazenaSit, o.poradiSite, o.podelny);
        // Auto, které odstavil hráč, může stát i v jízdním pruhu a ostatní před ním brzdí.
        if (o.vyskaStani != null) { o.dalka = (o.x - p.x) ** 2 + (o.z - p.z) ** 2; pohyb.zarad(o); }
      }
    },
    zrus() {
      stiny?.zrus();
      for (const s of site.values()) { scena.remove(s); uklid(s); }
      site.clear(); bunky.clear();
      videt = fronta = [];
    },
  };
  function zpracuj(u) {
    u.hotovo = true;
    for (const o of u.auta()) if (!prekazi(o)) vloz(o);
  }
}
