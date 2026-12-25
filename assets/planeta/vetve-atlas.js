// Větvičky s listy pro koruny zblízka. Každá buňka nese jednu větev, patu má dole
// uprostřed. Kreslíme jen jas a drobný posun odstínu, barvu dodá druh stromu.
// Obrázek vznikne při prvním použití a nic se kvůli němu nestahuje.
import { generator } from './prostor.js?v=bfd31c0c';

export const VETVE = { listnac: 0, siroke: 1, drobne: 2, uzke: 3, tropy: 4, smrk: 5, borovice: 6, akacie: 7, palma: 8, vejir: 9, ker: 10, kvety: 11 };
const B = 512;
export const SLOUPCE = 4, RADY = 3, SIRKA = SLOUPCE * B, VYSKA = RADY * B;
// Neprůhledný roh první buňky. Berou si ho tenké větve, vzor kůry dopočítá materiál.
export const KURA = 14;

const TAU = Math.PI * 2;

function kresli(g, seme) {
  const los = generator('vetve-' + seme);
  const jas = (t, h = 0) => {
    const v = q => Math.max(0, Math.min(255, Math.round(q)));
    return `rgb(${v(t * (1 + h))},${v(t)},${v(t * (1 - 1.2 * h))})`;
  };
  // List se dvěma různě nasvícenými půlkami a světlou žilkou. Pod sebe vrhne
  // slabý stín, jinak by překryté listy splynuly v jednu plochu.
  function list(x, y, uhel, d, s, ton, bricho = .4) {
    const c = Math.cos(uhel), q = Math.sin(uhel), k = (los() - .5) * s * .9;
    const bod = (a, b) => [x + c * a - q * b, y + q * a + c * b];
    const h = (los() - .42) * .2, svetla = los() < .5 ? -1 : 1;
    const pulka = strana => {
      g.moveTo(x, y);
      g.bezierCurveTo(...bod(d * bricho * .3, strana * s), ...bod(d * (bricho + .3), strana * s * 1.15 + k), ...bod(d, k * .5));
      g.quadraticCurveTo(...bod(d * .5, k), x, y);
    };
    g.save();
    g.globalCompositeOperation = 'source-atop';
    g.translate(1.5, 3.5);
    g.fillStyle = 'rgba(0,0,0,.34)';
    g.beginPath(); pulka(-1); pulka(1); g.fill();
    g.restore();
    for (const strana of [-1, 1]) {
      g.fillStyle = jas(ton * (strana === svetla ? 1.13 : .83), h);
      g.beginPath(); pulka(strana); g.fill();
    }
    if (s > 4) {
      g.strokeStyle = jas(ton * 1.32, h);
      g.lineWidth = Math.max(.7, s * .08);
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(...bod(d * .5, k), ...bod(d * .93, k * .5)); g.stroke();
    }
  }
  // Výhon je mírně prohnutá čára. Vrátí body i se směrem.
  function vyhon(x, y, uhel, delka, ohyb, sirka, n = 12) {
    const body = [[x, y, uhel]];
    for (let i = 0; i < n; i++) {
      uhel += ohyb / n + (los() - .5) * .09;
      x += Math.cos(uhel) * delka / n;
      y += Math.sin(uhel) * delka / n;
      body.push([x, y, uhel]);
    }
    g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      g.strokeStyle = jas(78 + 26 * los(), .2);
      g.lineWidth = Math.max(.9, sirka * (1 - .75 * i / n));
      g.beginPath(); g.moveTo(body[i][0], body[i][1]); g.lineTo(body[i + 1][0], body[i + 1][1]); g.stroke();
    }
    return body;
  }
  const naVyhonu = (body, t) => {
    const i = Math.min(body.length - 2, Math.floor(t * (body.length - 1))), f = t * (body.length - 1) - i, [a, b] = [body[i], body[i + 1]];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2]];
  };
  // Střední osa a střídavé postranní výhony. Listy se kreslí odspodu, tmavší pod světlejšími.
  function vetev({ vyhonu, delka, uhel, rozestup, list: [d, s], bricho, vrstev = 2, visi = 0, okraj = .06 }) {
    const osa = vyhon(B / 2, B - 6, -Math.PI / 2 + (los() - .5) * .1, B * .8, (los() - .5) * .3, 7), listy = [];
    const osad = (body, od, vaha) => {
      const celkem = body.length > 1 ? Math.hypot(body.at(-1)[0] - body[0][0], body.at(-1)[1] - body[0][1]) : 0;
      const n = Math.max(2, Math.round(celkem * (1 - od) / rozestup));
      for (let v = 0; v < vrstev; v++) for (let i = 0; i <= n; i++) {
        const t = Math.min(1, od + (1 - od) * (i + (los() - .5) * .7) / n), [x, y, u] = naVyhonu(body, Math.max(0, t));
        const strana = (i + v) % 2 ? 1 : -1, konec = i === n;
        const mira = (.78 + .44 * los()) * (konec ? 1.06 : 1);
        listy.push({ x: x + (los() - .5) * 9, y: y + (los() - .5) * 9, u: u + (konec ? (los() - .5) * .5 : strana * (.62 + .75 * los())) + visi * Math.cos(u) * .6,
          d: d * mira, s: s * mira, z: v / vrstev + los() * .5 + vaha });
      }
    };
    for (let i = 0; i < vyhonu; i++) {
      const t = okraj + (.88 - okraj) * i / (vyhonu - 1), [x, y, u] = naVyhonu(osa, t), strana = i % 2 ? 1 : -1;
      osad(vyhon(x, y, u + strana * (uhel + (los() - .5) * .3), B * delka * (1 - .62 * t) * (.84 + .3 * los()), -strana * .5 + visi * strana, 3.4, 8), .16, 0);
    }
    osad(osa, .3, .12);
    listy.sort((a, b) => a.z - b.z);
    for (const l of listy) {
      // Listy se nesmí dotknout okraje buňky, menší úrovně textury by je přenesly vedle.
      const cx = l.x + Math.cos(l.u) * l.d, cy = l.y + Math.sin(l.u) * l.d;
      if (Math.min(l.x, l.y, cx, cy, B - l.x, B - cx, B - cy) < 9) continue;
      // Každý list je natočený jinak a svítí proto jinak, i když leží vedle stejného.
      list(l.x, l.y, l.u, l.d, l.s, (78 + 104 * Math.min(1, l.z / 1.1)) * (.62 + .74 * los()), bricho);
    }
  }
  // Větévka obalená jehlicemi. Světlejší jsou nahoře a na konci.
  function jehlice(body, od, d, sklon, hustota, ton) {
    const n = Math.round(hustota * body.length);
    for (let i = 0; i < n; i++) {
      const t = od + (1 - od) * i / n, [x, y, u] = naVyhonu(body, Math.min(.999, t)), strana = i % 2 ? 1 : -1;
      const a = u + strana * (sklon + (los() - .5) * .5), l = d * (.75 + .5 * los()) * (1 - .35 * t);
      g.strokeStyle = jas(ton * (.66 + .62 * los()) * (.85 + .3 * t), (los() - .5) * .16);
      g.lineWidth = 1.5 + los();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  }
  // Smrková větev: řídce posazené větévky, každá jako úzký kartáč. Mezery mezi nimi
  // jsou důležitější než jehlice, plná větev by z dálky vypadala jako jediný list.
  function smrk() {
    const osa = vyhon(B / 2, B - 6, -Math.PI / 2, B * .92, (los() - .5) * .16, 7, 20), vetve = [];
    for (let i = 0; i < 17; i++) {
      const t = .04 + .84 * (i + (los() - .5) * .5) / 16;
      vetve.push([Math.max(.02, t), i % 2 ? 1 : -1, B * .46 * (1 - t) ** .62 * (.74 + .36 * los()) + 16, .6 + .65 * los()]);
    }
    vetve.sort((a, b) => a[3] - b[3]);
    for (const [t, strana, delka, ton] of vetve) {
      const [x, y, u] = naVyhonu(osa, t);
      const b = vyhon(x, y, u + strana * (.86 + (los() - .5) * .24), delka, -strana * .3, 2.8, 10);
      for (let k = 1; k < 5; k++) if (delka > 70) {
        const [p, q, w] = naVyhonu(b, .16 * k + .1 + .06 * los()), s = k % 2 ? 1 : -1;
        jehlice(vyhon(p, q, w + s * (.62 + .2 * los()), delka * (.36 - .05 * k) * (.8 + .4 * los()), 0, 1.7, 6), .02, 12, .7, 10, 150 * ton * (.75 + .5 * los()));
      }
      jehlice(b, .02, 13, .72, 11, 165 * ton);
    }
    jehlice(osa, .1, 14, .62, 7, 150);
  }
  // Borovice: chomáče dlouhých jehlic na koncích větví. Okraj tvoří jednotlivé jehlice.
  function borovice() {
    const osa = vyhon(B / 2, B - 6, -Math.PI / 2, B * .68, (los() - .5) * .3, 7), trsy = [];
    for (let i = 0; i < 9; i++) {
      const [x, y, u] = naVyhonu(osa, .1 + .88 * i / 8), strana = i % 2 ? 1 : -1;
      const b = vyhon(x, y, u + (i === 8 ? 0 : strana * (.95 + .3 * los())), B * (i === 8 ? .1 : (.3 - .014 * i) * (.8 + .3 * los())), -strana * .6, 4, 8);
      for (const t of [.99, .62]) trsy.push([...naVyhonu(b, t), .6 + .65 * los()]);
    }
    for (const [x, y, u, ton] of trsy.sort((a, b) => a[3] - b[3])) for (let i = 0; i < 105; i++) {
      const v = i / 105, a = u + (los() + los() - 1) * 2.7, l = (40 + 38 * los()) * (1 - .2 * v), k = (los() - .5) * 11;
      const cx = x + Math.cos(a) * l, cy = y + Math.sin(a) * l;
      if (Math.min(cx, cy, B - cx, B - cy) < 8) continue;
      g.strokeStyle = jas((70 + 120 * v) * ton * (.72 + .56 * los()), (los() - .45) * .18);
      g.lineWidth = 1.3 + .8 * los();
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 - Math.sin(a) * k, y + Math.sin(a) * l * .5 + Math.cos(a) * k, cx, cy); g.stroke();
    }
  }
  // Dvakrát zpeřený list akácie: na výhonech řady drobných lístků proti sobě.
  function akacie() {
    const osa = vyhon(B / 2, B - 6, -Math.PI / 2, B * .86, (los() - .5) * .3, 5, 16);
    for (let i = 0; i < 13; i++) {
      const [x, y, u] = naVyhonu(osa, .1 + .88 * i / 12), strana = i % 2 ? 1 : -1, ton = .62 + .7 * los();
      const b = vyhon(x, y, u + (i === 12 ? 0 : strana * (.92 + (los() - .5) * .5)), B * .42 * (1 - .035 * i) * (.74 + .36 * los()), -strana * .5, 1.8, 12);
      for (let j = 1; j < 19; j++) for (const s of [-1, 1]) {
        const [p, q, w] = naVyhonu(b, j / 19);
        if (Math.min(p, q, B - p, B - q) < 24) continue;
        list(p, q, w + s * (1.12 + (los() - .5) * .4), 17 + 6 * los(), 4.6, (96 + 82 * los()) * ton);
      }
    }
  }
  // Zpeřený list palmy. Lístky míří ke špičce a svěšují se vlastní vahou.
  function palma() {
    const osa = vyhon(B / 2, B - 6, -Math.PI / 2, B * .95, 0, 7, 30), listky = [];
    for (let i = 0; i < 58; i++) for (const s of [-1, 1]) {
      const t = .09 + .9 * (i + .5 * los()) / 58, [x, y, u] = naVyhonu(osa, Math.min(.995, t));
      const d = B * .29 * Math.sin(Math.PI * Math.min(1, .16 + .84 * t)) ** .55 * (.88 + .2 * los()) + 10;
      listky.push([x, y, u + s * (1.12 - .55 * t + (los() - .5) * .2), d, s, los()]);
    }
    listky.sort((a, b) => a[5] - b[5]);
    for (const [x, y, u, d, s, q] of listky) {
      const cx = x + Math.cos(u) * d, cy = Math.max(8, y + Math.sin(u) * d + d * .2), kx = x + Math.cos(u) * d * .55, ky = y + Math.sin(u) * d * .55, w = 5.6;
      const ton = (92 + 84 * q) * (s < 0 ? 1.08 : .9), h = (los() - .4) * .16, nx = -Math.sin(u) * w, ny = Math.cos(u) * w;
      for (const strana of [-1, 1]) {
        g.fillStyle = jas(ton * (strana > 0 ? 1.12 : .82), h);
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(kx + strana * nx, ky + strana * ny, cx, cy); g.quadraticCurveTo(kx, ky, x, y); g.fill();
      }
    }
    vyhon(B / 2, B - 6, -Math.PI / 2, B * .9, 0, 6, 30);
  }
  // Vějíř palmy na dlouhém řapíku: čepele z jednoho bodu, konce se třepí.
  function vejir() {
    const sx = B / 2, sy = B * .5;
    vyhon(sx, B - 6, -Math.PI / 2, B * .5, 0, 9, 10);
    const cepele = Array.from({ length: 46 }, (_, i) => [-Math.PI / 2 + (i / 45 - .5) * 4.5, los()]).sort((a, b) => a[1] - b[1]);
    for (const [u, q] of cepele) {
      const d = B * (.455 - .045 * Math.abs(u + Math.PI / 2)) * (.92 + .1 * los()), c = Math.cos(u), s = Math.sin(u), w = 13, ton = 92 + 80 * q, h = (los() - .4) * .16;
      for (const strana of [-1, 1]) {
        g.fillStyle = jas(ton * (strana > 0 ? 1.14 : .8), h);
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + c * d * .58 - s * strana * w, sy + s * d * .58 + c * strana * w);
        g.lineTo(sx + c * d + (los() - .5) * 10, sy + s * d + 8 * los()); g.lineTo(sx + c * d * .55, sy + s * d * .55); g.fill();
      }
    }
  }
  // Květy bez listů, barvu dostanou podle keře.
  function kvety() {
    for (let i = 0; i < 30; i++) {
      const a = los() * TAU, m = Math.sqrt(los()) * B * .4, x = B / 2 + Math.cos(a) * m, y = B / 2 + Math.sin(a) * m, r = 17 + 11 * los(), u = los() * TAU, z = .55 + .45 * los();
      for (let k = 0; k < 5; k++) {
        const w = u + k * TAU / 5, cx = x + Math.cos(w) * r * .62, cy = y + Math.sin(w) * r * .62 * z, ton = 190 + 60 * los();
        g.fillStyle = jas(ton);
        g.beginPath(); g.ellipse(cx, cy, r * .56, r * .42 * z, w, 0, TAU); g.fill();
        g.strokeStyle = jas(ton * .8); g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(x, y); g.lineTo(cx + Math.cos(w) * r * .3, cy + Math.sin(w) * r * .3 * z); g.stroke();
      }
      g.fillStyle = jas(150, .25); g.beginPath(); g.arc(x, y, r * .2, 0, TAU); g.fill();
    }
  }
  return {
    palma, vejir, kvety,
    ker: () => vetev({ vyhonu: 12, delka: .5, uhel: .72, rozestup: 27, list: [38, 15], vrstev: 2, bricho: .46 }),
    listnac: () => vetev({ vyhonu: 12, delka: .56, uhel: .92, rozestup: 26, list: [36, 11.5] }),
    siroke: () => vetev({ vyhonu: 10, delka: .54, uhel: .96, rozestup: 36, list: [46, 18], bricho: .34 }),
    drobne: () => vetev({ vyhonu: 10, delka: .6, uhel: .84, rozestup: 25, list: [31, 11], visi: .12 }),
    uzke: () => vetev({ vyhonu: 9, delka: .56, uhel: .82, rozestup: 25, list: [58, 6.6], bricho: .42 }),
    tropy: () => vetev({ vyhonu: 9, delka: .48, uhel: .95, rozestup: 36, list: [68, 17], bricho: .44 }),
    smrk, borovice, akacie,
  };
}

export function nakresliVetve() {
  const platno = document.createElement('canvas');
  platno.width = SIRKA;
  platno.height = VYSKA;
  const g = platno.getContext('2d');
  for (const [druh, i] of Object.entries(VETVE)) {
    g.save();
    g.translate(i % SLOUPCE * B, Math.floor(i / SLOUPCE) * B);
    g.beginPath(); g.rect(0, 0, B, B); g.clip();
    kresli(g, druh)[druh]();
    g.restore();
  }
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = 'rgb(150,140,128)';
  g.fillRect(0, 0, KURA, KURA);
  return platno;
}
