// Mapa určuje cesty a břehy. Veškerý život ve scéně je herní odhad.
// Pohyb počítáme z místního času výpravy a ujeté dráhy, nezávisle na FPS.
import { generator, indexBudov, omez, povrch } from './prostor.js?v=e41ce850';
import { modelZivota } from './zivot-modely.js?v=e41ce850';

const popisy = {
  cesta: ['chodec', 'Pěšky s batohem', 'Kam asi míří? Sleduj chodník a zjisti, kam až vede.'],
  beh: ['chodec', 'Běžec na tréninku', 'Ráno a k večeru potkáš na cestách víc běžců. Při běhu se paže pohybují proti nohám.'],
  nakup: ['chodec', 'Cesta z nákupu', 'V plátěné tašce je místo i na zeleninu. Takovou tašku lze používat znovu a znovu.'],
  foto: ['chodec', 'Fotografování krajiny', 'Zkus najít stejné místo pro fotku. Co se vejde do záběru z výšky očí?'],
  auto: ['auto', 'Osobní auto', 'Zkus sledovat dvě auta, která se míjejí.'],
  riksa: ['auto', 'Motorová rikša', 'Vepředu má jedno kolo a vzadu dvě. Krátká rikša se vejde i do úzkých ulic.'],
  terenni: ['auto', 'Terénní vůz', 'Mezi podvozkem a zemí má víc místa. Lépe tak překoná nerovnosti.'],
  racek: ['zvire', 'Racek jižní', 'Na tmavých křídlech vyniká bílá hlava. Na pláži hledá potravu i mezi tím, co přinesly vlny.'],
  volavka: ['zvire', 'Volavka stříbřitá', 'Má tmavé nohy a žluté prsty. V mělké vodě vyhlíží drobné ryby.'],
  hroch: ['zvire', 'Hroch obojživelný', 'Oči, uši i nozdry má vysoko na hlavě. Pod hladinou se tak může schovat skoro celý.'],
  zebra: ['zvire', 'Zebra stepní', 'Každá zebra má trochu jiné pruhy. Všimni si, jak se na nohách stáčejí napříč.'],
};

function popis(typ, vlevo) {
  const [id, nazev, text] = popisy[typ];
  const popis = id === 'auto' ? text + (vlevo ? ' Tady se jezdí vlevo.' : ' Tady se jezdí vpravo.') : text;
  const puvod = id === 'zvire' ? 'Druh žije v této oblasti. Konkrétní zvíře i jeho pohyb vytvořila hra.' :
    id === 'auto' ? 'Trasu a stranu jízdy známe z map. Auta i hustotu provozu odhaduje hra.' :
      'Postavu, její cestu a denní program vymyslela hra.';
  return { id, nazev, popis, puvod };
}

// Trasa se stejnou parametrizací v obou směrech. Nezáleží na hustotě bodů v mapě.
function cesta(p, w, plaz = false) {
  const s = [0];
  for (let i = 1; i < p.length; i++) {
    s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  }
  return { p, w, plaz, s, delka: s[s.length - 1] };
}

function bod({ p, s }, d, cil) {
  let a = 0, b = p.length - 1;
  while (b > a + 1) {
    const m = (a + b) >> 1;
    if (s[m] < d) a = m;
    else b = m;
  }
  const u = omez((d - s[a]) / (s[b] - s[a] || 1), 0, 1);
  cil.x = p[a][0] * (1 - u) + p[b][0] * u;
  cil.z = p[a][1] * (1 - u) + p[b][1] * u;
}

// Na konci obousměrného úseku auto opíše půlkruh a vrací se druhým pruhem.
// Kolmice doprava v osách východ–jih je (-dz, dx).
const pred = {}, za = {};
function poloha(o, cas, vlevo) {
  const { trasa, auto, rychlost, start } = o;
  const { w, delka, plaz } = trasa;
  const r = auto ? Math.min(2.5, w * .235) : 0;
  const odsazeni = auto ? (vlevo ? -r : r) : plaz ? 0 : o.strana * (w >= 5 ? w / 2 + .69 : w * .21);
  const okraj = auto ? r + 2.4 : 0;
  const obrat = auto ? Math.PI * r : rychlost * .74;
  const primka = delka - okraj * 2, pul = primka + obrat;
  const draha = (start * 2 * pul + rychlost * cas) % (2 * pul);
  const tam = draha < pul ? 1 : -1;
  const u = draha % pul, t = Math.min(primka, u);
  const d = okraj + (tam === 1 ? t : primka - t);
  const rozpeti = auto ? 1.86 : .43;
  bod(trasa, d, o);
  bod(trasa, d - rozpeti, pred);
  bod(trasa, d + rozpeti, za);
  const l = Math.hypot(za.x - pred.x, za.z - pred.z);
  if (l < .001) return false;
  const dx = (za.x - pred.x) / l, dz = (za.z - pred.z) / l;
  const a = obrat ? Math.PI * (u - t) / obrat : 0, c = Math.cos(a), s = Math.sin(a);
  o.krok = auto || !rychlost ? 0 : Math.min(1, rychlost, Math.min(t, primka - t) / (rychlost * .26));
  const bok = auto ? tam * c * odsazeni : odsazeni;
  o.x += dx * tam * r * s - dz * bok;
  o.z += dz * tam * r * s + dx * bok;
  const otoceni = vlevo ? -1 : 1;
  o.dx = tam * (dx * c + dz * s * otoceni);
  o.dz = tam * (dz * c - dx * s * otoceni);
  return true;
}

function provoz(data, vlevo) {
  const ulice = [];
  for (const { p, w, id } of data.trasy || []) {
    const trasa = cesta(p, w);
    const l = trasa.delka;
    if (!(l > 22)) continue;
    const nahoda = generator([data.origin, 'zivot', id, p[0]]);
    const lide = [];
    function skupina(auto) {
      const n = Math.ceil(l / (auto ? 83 : 53)), faze = nahoda();
      const tempo = auto ? 5.6 + 2.5 * nahoda() : 1.22;
      for (let i = 0; i < n; i++) {
        const znak = nahoda();
        const typ = auto ? (data.oblast.stat === 'IND' && znak < .48 ? 'riksa' :
          data.oblast.stat === 'KEN' && znak < .6 ? 'terenni' : 'auto') :
          znak < .23 ? 'beh' : znak < .52 ? 'nakup' : 'cesta';
        lide.push({ trasa, typ, auto, start: (i * 1.5 + faze) / (1.5 * n), strana: nahoda() < .5 ? 1 : -1,
          rychlost: typ === 'beh' ? 2.65 : tempo, velikost: auto ? 1 : .9 + .16 * nahoda(), barva: nahoda(), rozvrh: nahoda() });
      }
    }
    if (w >= 5 && l > 35 && typeof vlevo === 'boolean') skupina(true);
    skupina(false);
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const [x, z] of p) {
      x0 = Math.min(x0, x); z0 = Math.min(z0, z);
      x1 = Math.max(x1, x); z1 = Math.max(z1, z);
    }
    ulice.push({ x0, x1, z0, z1, lide });
  }
  return ulice;
}

// Malé příběhy poblíž nástupních bodů. Postavy se pohybují i mimo vozovky.
// Souřadnice zde měříme od nástupního bodu ve směru výhledu a doprava.
function uVody(data, lokalita) {
  if (!['rio', 'kochi', 'naivasha'].includes(lokalita)) return [];
  const smer = { rio: 60, kochi: 30, naivasha: 235 }[lokalita] * Math.PI / 180;
  const c = Math.cos(smer), s = Math.sin(smer), lidi = [];
  const misto = (u, v) => [data.spawn[0] + s * u + c * v, data.spawn[1] - c * u + s * v];
  const nahoda = generator('u vody ' + lokalita);
  function putuje(typ, a, b, rychlost, start, velikost = 1, rozvrh = 0) {
    lidi.push({ trasa: cesta([misto(...a), misto(...b)], 0, true), typ, start, rychlost, velikost, barva: nahoda(), rozvrh });
  }
  if (lokalita === 'naivasha') {
    putuje('zebra', [8, -8.5], [10, -3.2], .32, .1);
    putuje('zebra', [11.4, -5], [12, -12], .24, .24, .77);
    putuje('zebra', [9, 6], [7, 11], .41, .67, .92);
    putuje('hroch', [39, -5], [35, 10], .34, .18);
    putuje('hroch', [40, 14], [41, 5], .28, .68, .71);
    putuje('hroch', [50, -30], [49, -19], .28, .23);
    putuje('foto', [10, 3.8], [48, 1], 0, 0, .94, .36);
  } else if (lokalita === 'kochi') {
    putuje('volavka', [10, -6.4], [17, -10], .36, .12);
    putuje('volavka', [18, -10], [22, -15], .32, .66);
    putuje('volavka', [25, -13], [14, -17], .24, .1);
    putuje('foto', [14, 6], [33, -16], 0, 0, 1, .34);
    putuje('cesta', [4, 4], [57, 8], 1.24, .21, .94);
    putuje('nakup', [2, 9], [63, 13], 1.38, .79, .98, .28);
    putuje('beh', [-18, -9], [28, -5], 2.77, .31, .97, .44);
  } else {
    putuje('racek', [7.6, 3.8], [10.5, 6.5], .32, .1);
    putuje('racek', [12, 4.2], [9, 8.3], .29, .67, 1.07);
    putuje('racek', [12.4, 10], [17, 7.4], .27, .16, .86);
    putuje('racek', [18, 8], [27, -4], .39, .87);
    putuje('foto', [11, -6.7], [30, 2], 0, 0, .95, .19);
    putuje('cesta', [28, -15], [2, 18], 1.21, .35, 1);
    putuje('beh', [29, -17], [-2, 26], 2.72, .62, .99, .28);
    putuje('cesta', [1, 21], [24, -23], 1.1, .71, .87, .4);
  }
  return lidi;
}

function hustota(typ, hodina, noc) {
  if (typ === 'cesta') return noc ? .06 : hodina < 10 || hodina > 15 ? .95 : .65;
  if (typ === 'nakup') return hodina >= 8 && hodina < 19 ? .86 : 0;
  if (typ === 'beh') return noc ? 0 : hodina < 9 || hodina > 16 ? .93 : .32;
  if (typ === 'foto') return noc ? 0 : 1;
  return noc ? .29 : hodina < 9 || hodina > 16 ? 1 : .84;
}

export function zivot(T, scena, data, lokalita, uspora) {
  const teren = povrch(data), budova = indexBudov(data.domy || []);
  const vlevo = data.oblast?.vlevo;
  const ulice = provoz(data, vlevo), pobrezi = uVody(data, lokalita);
  const cas = { value: 0 }, noc = { value: 0 }, matice = new T.Object3D();
  const dosah = uspora ? 125 : 188, limit = uspora ? 9 : 18;
  const site = new Map(), pobliz = [];
  const typy = new Set(pobrezi.map((o) => o.typ));
  for (const { lide } of ulice) for (const o of lide) typy.add(o.typ);
  for (const typ of typy) {
    const sit = modelZivota(T, typ, limit, cas, noc);
    sit.userData.objev = popis(typ, vlevo);
    sit.name = typ;
    site.set(typ, sit);
    scena.add(sit);
  }
  let x0 = Infinity, z0 = Infinity;
  function krok(t, p, hodina = 14.5) {
    cas.value = t;
    const tma = hodina < 5.5 || hodina >= 20;
    noc.value = tma ? 1 : 0;
    for (const sit of site.values()) sit.count = 0;
    if (Math.abs(x0 - p.x) > 40 || Math.abs(z0 - p.z) > 40) {
      x0 = p.x; z0 = p.z;
      pobliz.length = 0;
      pobliz.push(...pobrezi);
      for (const u of ulice) {
        const r = dosah + 54;
        if (u.x0 <= x0 + r && u.z0 <= z0 + r && u.x1 >= x0 - r && u.z1 >= z0 - r) pobliz.push(...u.lide);
      }
    }
    for (const o of pobliz) {
      const sit = site.get(o.typ);
      const zvire = sit.userData.objev.id === 'zvire';
      if (sit.count >= limit || (!zvire && o.rozvrh >= hustota(o.typ, hodina, tma))) continue;
      if (!poloha(o, t, vlevo) || (o.x - p.x) ** 2 + (o.z - p.z) ** 2 > dosah ** 2) continue;
      let y = teren(o.x, o.z);
      const hroch = o.typ === 'hroch';
      if ((!hroch && y < .02) || budova(o.x, o.z) > y || p.y - y > dosah * 1.4) continue;
      const delka = o.auto ? 1.25 : hroch || o.typ === 'zebra' ? .61 : .17;
      const vpredu = teren(o.x + delka * o.dx, o.z + delka * o.dz);
      const vzadu = teren(o.x - delka * o.dx, o.z - delka * o.dz);
      if (o.auto && (Math.min(vpredu, vzadu) <= 0 || Math.abs(vpredu - vzadu) > .84)) continue;
      if (!o.trasa.plaz) y += !o.auto && o.trasa.w >= 5 ? .17 : .065;
      const sklon = hroch || o.auto || o.typ === 'zebra' ? Math.atan2(vpredu - vzadu, 2 * delka) : 0;
      const faze = o.rychlost * t / (o.auto ? .32 : zvire ? .18 : .23) + o.barva * 6.28;
      y += o.krok * (o.typ === 'beh' ? .047 : .012) * Math.cos(faze) ** 2;
      if (hroch) y = Math.max(-1.11 * o.velikost, y);
      matice.position.set(o.x, y + .009, o.z);
      matice.rotation.set(sklon, Math.atan2(-o.dx, -o.dz), 0, 'YXZ');
      matice.scale.setScalar(o.velikost);
      matice.updateMatrix();
      sit.setMatrixAt(sit.count, matice.matrix);
      sit.geometry.attributes.zivot.setXYZ(sit.count, faze, o.krok, o.barva);
      sit.count++;
    }
    for (const sit of site.values()) {
      sit.visible = sit.count > 0;
      if (!sit.visible) continue;
      sit.instanceMatrix.needsUpdate = true;
      sit.geometry.attributes.zivot.needsUpdate = true;
      sit.computeBoundingSphere(); // stejný aktuální objem pro kameru i paprsek encyklopedie
    }
  }
  function zrus() {
    for (const sit of site.values()) {
      sit.removeFromParent();
      sit.dispose();
      sit.geometry.dispose();
      sit.material.dispose();
      sit.customDepthMaterial.dispose();
    }
    site.clear();
  }
  return { krok, zrus };
}
