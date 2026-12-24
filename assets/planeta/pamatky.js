// Jednotky jsou metry. Zeměpisné body, rozměry a zdroje viz docs/planeta-pamatky.md.
// Worker připraví pouze polohu a podklad. Trojrozměrný model vznikne jednou pro celý výřez.
import { zMapy, omez, povrch, generator, meze, uvnitr } from './prostor.js?v=27da7ac0';
import { pripravZed } from './velka-zed.js?v=27da7ac0';
import { PARK } from './puda.js?v=27da7ac0';

const stavby = [
  { id: 'eiffel', nazev: 'Eiffelova věž', bod: [2.294479, 48.858296], a: 62.5, b: 62.5, h: 330, uhel: .716,
    popis: 'Věž postavili pro světovou výstavu v Paříži v roce 1889. I s anténou měří 330 metrů. Kolik nohou ji podpírá?' },
  { id: 'pyramida', nazev: 'Chufuova pyramida', bod: [31.13422, 29.97915], a: 115.2, b: 115.2, h: 138, rady: 202,
    popis: 'Největší pyramida v Gíze je jediný ze sedmi divů starověkého světa, který stojí dodnes. Původně měřila přes 146 metrů.' },
  { id: 'pyramida', nazev: 'Rachefova pyramida', bod: [31.130972, 29.976], a: 107.6, b: 107.6, h: 136.5, rady: 196, obklad: true,
    popis: 'Stojí na vyšším místě než Chufuova pyramida. Vyletíš až k jejímu vrcholu? Ještě tam zbyl kus hladkého vápencového obložení.' },
  { id: 'pyramida', nazev: 'Menkaureova pyramida', bod: [31.128333, 29.9725], a: 52.3, b: 51.1, h: 61, rady: 86, zula: true,
    popis: 'Nejmenší ze tří velkých pyramid má dole žulové kameny. Dělníci je přivezli z Asuánu vzdáleného přes 800 kilometrů.' },
  // Další stavby kreslí pamatky-modely.js. Průčelí míří podle buzoly na `celo`.
  // Půdorys, který není kolem středu, a srovnanou plochu udává [zleva, doprava, dozadu, dopředu].
  { id: 'koloseum', model: 'koloseum', nazev: 'Koloseum', bod: [12.492319, 41.890206], a: 94, b: 78, h: 48.5, celo: 200, odkud: 350, pokryv: 102,
    popis: 'V aréně zápasili gladiátoři asi před 50 tisíci diváky. Vysoká vnější zeď zbyla jen na severu. Do arény vejdeš branami na obou koncích delší osy.' },
  { id: 'tadzMahal', model: 'tadzMahal', nazev: 'Tádž Mahal', bod: [78.042088, 27.175023], a: 49.3, b: 49.3, h: 73, celo: 180, pokryv: 102, park: 330,
    popis: 'Hrobku z bílého mramoru dal postavit císař Šáhdžahán pro svou zesnulou manželku. Všechny čtyři strany vypadají stejně. Na podnož vedou schody uprostřed průčelí.' },
  { id: 'svoboda', model: 'svoboda', nazev: 'Socha Svobody', bod: [-74.044532, 40.689253], a: 50, b: 50, h: 93, celo: 147, pokryv: 102, park: 130,
    popis: 'Socha má kabát z měděných plechů. Měď časem zezelenala. I s podstavcem měří 93 metrů, zapálená pochodeň je pozlacená.' },
  { id: 'opera', model: 'opera', nazev: 'Opera v Sydney', bod: [151.215123, -33.857113], a: 58, b: 104, h: 64, celo: 193.3, okraj: 10, pokryv: 102,
    popis: 'Střechy vypadají jako plachty lodí. Všechny bílé skořepiny jsou kousky jedné velké koule o poloměru 75 metrů.' },
  { id: 'kristus', model: 'kristus', nazev: 'Kristus Spasitel', bod: [-43.210463, -22.951917], a: 8, b: 7, h: 38, celo: 81,
    rovina: [-14, 14, -10, 40], okraj: 3, prechod: 18, vrchol: 704, nizkeDomy: 160, pokryv: 102,
    popis: 'Socha na hoře Corcovado měří 30 metrů a stojí na osmimetrovém podstavci. Její rozpažené ruce jsou od sebe 28 metrů.' },
  { id: 'stonehenge', model: 'stonehenge', nazev: 'Stonehenge', bod: [-1.826205, 51.178861], a: 16, b: 16, h: 6.6, celo: 180, pokryv: 30, park: 190, louka: true,
    popis: 'Obří kameny tu lidé postavili asi před 4 500 lety. O letním slunovratu vychází slunce v ose kruhu.' },
  { id: 'kukulkan', model: 'kukulkan', nazev: 'Kukulkánova pyramida', bod: [-88.568641, 20.682989], a: 34, b: 36, h: 30, celo: 201.7, odkud: 21.7, pokryv: 30, park: 170, louka: true,
    popis: 'Na každé straně vede nahoru 91 schodů. S posledním stupněm u chrámu jich je 365 jako dní v roce.' },
  { id: 'moai', model: 'moai', nazev: 'Ahu Tongariki', bod: [-109.276965, -27.125788], a: 55.5, b: 10, h: 10.5, celo: 301, pokryv: 30, park: 120, louka: true,
    vysky: [6.5, 7.3, 8, 7.1, 7, 6.8, 6.6, 6.9, 6.6, 6, 8.7, 5.8, 6.4, 6.4, 6.1], pukao: [13],
    popis: 'Patnáct soch moai stojí zády k moři. V roce 1960 je odnesla vlna tsunami, v devadesátých letech je lidé znovu postavili.' },
  { id: 'pokladnice', model: 'pokladnice', nazev: 'Pokladnice v Petře', bod: [35.451555, 30.322085], a: 46, b: 36, h: 40, celo: 69,
    pudorys: [-46, 46, -61, 10], rovina: [-34, 34, -4, 40], okraj: 3, prechod: 12, dno: true, bezDomu: 150, pokryv: 60, stani: 37, pusto: 420, skaly: [0xa9735c, 0xc49a7e],
    popis: 'Průčelí vytesali Nabatejci do pískovcové skály asi před 2 000 lety. Do skalního města Petra se k němu chodí úzkou soutěskou.' },
  { id: 'louvre', model: 'louvre', nazev: 'Pyramida v Louvru', bod: [2.335854, 48.861013], a: 17.7, b: 17.7, h: 21.65, celo: 290.4, okraj: 4, prechod: 30, pokryv: 102,
    mensi: [[-45.6, 0], [45.6, 0], [0, -46.1]],
    popis: 'Skleněnou pyramidou se chodí do muzea Louvre. Má 603 kosočtverečných a 70 trojúhelníkových tabulí. Najdeš kolem ní tři malé pyramidy?' },
  // Věže kreslí pamatky-veze.js.
  { id: 'campanile', model: 'campanile', nazev: 'Zvonice svatého Marka', bod: [12.339047, 45.434036], a: 6.05, b: 6.05, h: 98.6, celo: 70.6, odkud: 262,
    pudorys: [-7.6, 7.6, -7.4, 13.5], okraj: 3, prechod: 14, pokryv: 102,
    popis: 'V roce 1902 se zvonice zřítila a za deset let stála na stejném místě znovu. Úplně nahoře je zlatý archanděl Gabriel. Měří přes 98 metrů.' },
  { id: 'bigben', model: 'bigben', nazev: 'Big Ben', bod: [-0.124578, 51.500706], a: 5.6, b: 5.6, h: 96.3, celo: 5.5, odkud: 300, okraj: 4, prechod: 14, pokryv: 102,
    popis: 'Big Ben je původně jméno největšího zvonu. Dnes se tak říká celé věži. Měří 96 metrů a každý její ciferník je široký 7 metrů.' },
  { id: 'sikmaVez', model: 'sikmaVez', nazev: 'Šikmá věž v Pise', bod: [10.396635, 43.723004], a: 8.6, b: 9.2, h: 56.6, celo: 180, odkud: 262, okraj: 5, prechod: 14, pokryv: 30,
    popis: 'Začala se naklánět už při stavbě, protože stojí na měkké půdě. Na konci 20. století ji inženýři zpevnili a kousek narovnali.' },
  { id: 'tokyoTower', model: 'tokyoTower', nazev: 'Tokyo Tower', bod: [139.745445, 35.65859], a: 44, b: 44, h: 332.9, celo: 213.6, okraj: 4, prechod: 24, pokryv: 102,
    popis: 'Televizní věž z roku 1958 měří 333 metrů, o tři víc než Eiffelova věž. Je oranžová a bílá, aby ji dobře viděli piloti.' },
  { id: 'taipei101', model: 'taipei101', nazev: 'Tchaj-pej 101', bod: [121.564803, 25.033671], a: 24, b: 24, h: 508, celo: 181.5, okraj: 8, prechod: 20, pokryv: 102,
    popis: 'Když mrakodrap v roce 2004 otevřeli, byl nejvyšší na světě. Měří 508 metrů. Uvnitř visí obří koule, která tlumí kývání při větru a zemětřesení.' },
  // České památky kreslí pamatky-cesko.js.
  { id: 'rozhledna', model: 'rozhledna', nazev: 'Petřínská rozhledna', bod: [14.395086, 50.083507], a: 14, b: 14, h: 65.5, celo: 183.6, pudorys: [-11, 11, -11, 11], rovina: [-14, 14, -14, 14], okraj: 4, prechod: 14, pokryv: 102,
    popis: 'Postavili ji v roce 1891 podle vzoru Eiffelovy věže, je ale asi pětkrát nižší. Nahoru vede 299 schodů. Najdeš odtud Pražský hrad?' },
  { id: 'mosteckaVez', model: 'mosteckaVez', nazev: 'Staroměstská mostecká věž', bod: [14.413608, 50.08617], a: 5.55, b: 5.55, h: 47, celo: 105.1, pudorys: [-8, 5.5, -5.5, 5.5], okraj: 3, prechod: 8, pokryv: 102,
    popis: 'Hlídá konec Karlova mostu. Nad obloukem sedí císař Karel IV. a jeho syn Václav IV., mezi nimi stojí svatý Vít. Na ochoz vede 138 schodů.' },
  { id: 'prasnaBrana', model: 'prasnaBrana', nazev: 'Prašná brána', bod: [14.427758, 50.087245], a: 6.1, b: 6.1, h: 65, celo: 106.8, pudorys: [-4.9, 4.9, -4.9, 4.9], okraj: 3, prechod: 8, pokryv: 102,
    popis: 'Stavět se začala v roce 1475 a dokončili ji až po 400 letech. Skladoval se v ní střelný prach, proto se jí říká Prašná.' },
  { id: 'tanciciDum', model: 'tanciciDum', nazev: 'Tančící dům', bod: [14.414167, 50.075556], a: 11, b: 17, h: 34.3, celo: 180, odkud: 335, pudorys: [-9.6, 9.4, -2, 31.5], okraj: 3, prechod: 8, pokryv: 102,
    popis: 'Dům z roku 1996 navrhli Vlado Milunić a Frank Gehry. Dvě věže vypadají jako tančící pár, proto se mu přezdívá Ginger a Fred.' },
];
const RAD = Math.PI / 180;

function kolem({ x, z, c, s, a, b, pudorys: [u0, u1, v0, v1] = [-a, a, -b, b] }, okraj) {
  return [[u0 - okraj, v0 - okraj], [u1 + okraj, v0 - okraj], [u1 + okraj, v1 + okraj], [u0 - okraj, v1 + okraj]]
    .map(([u, v]) => [x + c * u - s * v, z + s * u + c * v]);
}

export const obrysPamatky = (m, okraj = 0) => kolem(m, okraj);
// Místo `stani` metrů před průčelím, kde má hráč začít.
export const mistoPred = ({ x, z, c, s, stani }) => stani && [x - s * stani, z + c * stani];

function mistni({ x, z, c, s }, px, pz) {
  return [(px - x) * c + (pz - z) * s, (pz - z) * c - (px - x) * s];
}

// Zasahuje půdorys do obdélníku stavby? Palác Louvre pyramidu ze tří stran jen
// obklopuje, jeho křídla proto musí zůstat.
function zasahuje(p, [u0, u1, v0, v1]) {
  const od = [u0 - 1, v0 - 1], po = [u1 + 1, v1 + 1];
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    let t0 = 0, t1 = 1;
    for (const o of [0, 1]) {
      const d = p[i][o] - p[j][o], a = od[o] - p[j][o], b = po[o] - p[j][o];
      if (!d) { if (a > 0 || b < 0) t1 = -1; continue; }
      t0 = Math.max(t0, Math.min(a / d, b / d)); t1 = Math.min(t1, Math.max(a / d, b / d));
    }
    if (t0 <= t1) return true;
  }
  return uvnitr(p, (u0 + u1) / 2, (v0 + v1) / 2);
}

// Shluky starověkých staveb podle OSM. Dlaždice slučují půdorysy ruin a domů
// stejné výšky. Podle polohy odhadneme podobu, nikoli účel jednotlivé stavby.
const giza = [
  // Západní pohřebiště
  [[31.1256,29.9832],[31.1279,29.9832],[31.1306,29.9815],[31.1331,29.9815],
    [31.1331,29.9778],[31.1261,29.9781]],
  // Východní pohřebiště, jižní řada a menší pyramidy
  [[31.1326,29.9780],[31.1353,29.9781],[31.1353,29.9800],[31.1383,29.9800],
    [31.1383,29.9765],[31.1326,29.9768]],
  // Centrální pohřebiště a okolí chrámů
  [[31.1321,29.9764],[31.1381,29.9757],[31.1381,29.9724],[31.1330,29.9723]],
  // Menkaureův komplex
  [[31.1268,29.9737],[31.1311,29.9730],[31.1311,29.9712],[31.1268,29.9712]],
];

function kamenneStavby(data) {
  const pole = giza.map(p => p.map(bod => zMapy(data.origin, bod)));
  for (const b of data.buildings) {
    const { x0, x1, z0, z1 } = meze(b.p);
    if (!pole.some(p => uvnitr(p, (x0 + x1) / 2, (z0 + z1) / 2))) continue;
    b.kamen = true;
    const rng = generator(b.id);
    b.h = b.h > 8 ? Math.min(7, b.h / 3) : 1 + 2.4 * rng();
  }
}

// Výšková mapa může obsahovat samotnou stavbu. Výšku terénu proto odečteme za jejími rohy.
export function upravPodklad(data) {
  const { size, step, heights, origin } = data;
  const stred = (size - 1) / 2, mez = stred * step;
  for (const popis of stavby) {
    if (Math.abs(origin[1] - popis.bod[1]) > .025) continue;
    const [x, z] = zMapy(origin, popis.bod);
    const { a, b, uhel = popis.celo == null ? 0 : (popis.celo - 180) * RAD, okraj = 12, prechod = 36,
      pudorys = [-a, a, -b, b], rovina = pudorys, pokryv = popis.id === 'eiffel' ? 50 : 60 } = popis;
    const r = Math.max(popis.vrchol ? 460 : 0, popis.park || popis.pusto || 0, Math.max(...[...pudorys, ...rovina].map(Math.abs)) * 1.42 + 60);
    if (Math.abs(x) > mez + r || Math.abs(z) > mez + r) continue;
    const m = { ...popis, uhel, x, z, c: Math.cos(uhel), s: Math.sin(uhel) };
    const teren = povrch(data);
    const rohy = kolem(m, 10).map(([u, v]) => teren(u, v)).sort((a, b) => a - b);
    // Ostrý skalní štít výšková mapa shladí, nadmořskou výšku vrcholu proto známe
    // předem. Průčelí v soutěsce stojí naopak na jejím dně.
    m.y = popis.vrchol ? popis.vrchol - (data.waterLevel || 0) : Math.max(.5, popis.dno ? rohy[0] : (rohy[1] + rohy[2]) / 2);
    (data.pamatky ||= []).push(m);
    if (popis.skaly) data.barvySkal = popis.skaly;
    // Drobné stavby u vyhlídky mají v odhadech výšku paneláku.
    if (popis.nizkeDomy) for (const d of data.buildings) if (d.p.some(([px, pz]) => Math.hypot(px - x, pz - z) < popis.nizkeDomy)) d.h = Math.min(d.h, 4.5);
    (data.bezStromu ||= []).push(kolem(m, 6));
    if (popis.rovina) data.bezStromu.push(kolem({ ...m, pudorys: rovina }, 2));
    // Kolem kamenů a soch je ve skutečnosti holá louka, ne městský park.
    if (popis.louka) data.bezStromu.push(kolem(m, popis.park));
    // Zábrany by zakryly podnož i výhled od místa přistání a hráč by k modelu nedošel.
    if (popis.model) (data.bezPlotu ||= []).push(kolem(m, 45), kolem({ ...m, pudorys: rovina }, 4));
    // Odebrat i úlomky půdorysů rozdělených na hranici mapových dlaždic.
    data.buildings = data.buildings.filter(({ p, spodek }) => {
      // Ciferníky Big Benu má mapa jako samostatné desky těsně před věží.
      if (spodek > 25 && p.every(([px, pz]) => { const [u, v] = mistni(m, px, pz); return u > pudorys[0] - 5 && u < pudorys[1] + 5 && v > pudorys[2] - 5 && v < pudorys[3] + 5; })) return false;
      if (popis.bezDomu && p.some(([px, pz]) => Math.hypot(px - x, pz - z) < popis.bezDomu)) return false;
      // Doplňky stavby kreslí model také, z mapy by na jejich místě zbyly kvádry.
      if (popis.mensi?.some(([u, v]) => p.every(([px, pz]) => { const q = mistni(m, px, pz); return Math.hypot(q[0] - u, q[1] - v) < 9; }))) return false;
      return !zasahuje(p.map(([px, pz]) => mistni(m, px, pz)), pudorys);
    });
    for (let j = Math.max(0, Math.ceil((z - r) / step) + stred); j < size && (j - stred) * step <= z + r; j++) {
      for (let i = Math.max(0, Math.ceil((x - r) / step) + stred); i < size && (i - stred) * step <= x + r; i++) {
        const [u, v] = mistni(m, (i - stred) * step, (j - stred) * step);
        const bok = Math.max(rovina[0] - u, u - rovina[1]), delka = Math.max(rovina[2] - v, v - rovina[3]);
        const d = Math.max(bok, delka), k = i + size * j;
        if (popis.vrchol) {
          // Dopředu spadá stěna strmě, dozadu pokračuje hřeben.
          const q = Math.max(0, Math.hypot(Math.max(0, bok), Math.max(0, delka)) - okraj), kam = v / Math.max(1, Math.hypot(u, v));
          const svah = 1.35 + (kam > 0 ? .35 : -.9) * kam * kam + .12 * Math.sin(u * .021 + 1) * Math.sin(v * .017);
          heights[k] = Math.max(heights[k], m.y - svah * q);
        }
        if (popis.pusto && data.cover && d < popis.pusto && [20, 30, 40].includes(data.cover[k])) data.cover[k] = 60;
        if (popis.park && data.cover && d < popis.park && [20, 30, 40, 90].includes(data.cover[k])) {
          data.cover[k] = 30;
          (data.uziti ||= new Uint8Array(size * size))[k] = PARK;
        }
        if (d > okraj + prechod || (d > okraj && heights[k] <= 0)) continue;
        const t = omez((d - okraj) / prechod, 0, 1);
        heights[k] = m.y + (heights[k] - m.y) * t * t * (3 - 2 * t);
        if (data.cover && (d < 5 || d <= okraj && data.cover[k] === 80)) data.cover[k] = pokryv;
      }
    }
  }
  if (data.pamatky?.some(m => m.id === 'pyramida')) kamenneStavby(data);
  const zed = pripravZed(data);
  if (zed) (data.pamatky ||= []).push(zed);
}

const vrch = .038; // dnešní neúplné vrcholky
export function kolizePamatek(pamatky) {
  // Modely počítají podlahu ze svých trojúhelníků, proto záleží i na výšce postavy.
  const zem = (x, z, y = Infinity, vyska = 1.8) => {
    let nejvys = 0;
    for (const m of pamatky || []) {
      const [u, v] = mistni(m, x, z);
      if (m.srazky) nejvys = Math.max(nejvys, m.y + m.srazky.podlaha(u, v, y - m.y, vyska));
      else if (m.id === 'eiffel') {
        // Pod oblouky lze procházet, na kamenné patky se dá přistát.
        if (Math.max(Math.abs(Math.abs(u) - 50), Math.abs(Math.abs(v) - 50)) <= 12.5) return m.y + 6;
      } else if (!m.model) {
        const t = Math.min(1, (1 - Math.max(Math.abs(u) / m.a, Math.abs(v) / m.b)) / (1 - vrch));
        if (t > 0) return m.y + m.h * (m.obklad && t > Math.ceil(.8 * m.rady) / m.rady ? t : Math.ceil(t * m.rady) / m.rady);
      }
    }
    return nejvys;
  };
  zem.strop = (x, z, y) => {
    let nejniz = Infinity;
    for (const m of pamatky || []) if (m.srazky) nejniz = Math.min(nejniz, m.y + m.srazky.strop(...mistni(m, x, z), y - m.y));
    return nejniz;
  };
  return zem;
}

function vez(T) {
  const dily = [];
  const svisle = new T.Vector3(0, 1, 0), smer = new T.Vector3(), q = new T.Quaternion();
  const tmava = 0x563e33, ocel = 0x845d45, hrana = 0xac825b, zlata = 0xd8ae6d, sklo = 0x47616d;
  function kvadr(x, y, z, w, h, d, barva) {
    dily.push({ mat: new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z), barva });
  }
  function nosnik([x, y, z], [a, b, c], w, barva = ocel) {
    smer.set(a - x, b - y, c - z);
    const h = smer.length();
    q.setFromUnitVectors(svisle, smer.normalize());
    const mat = new T.Matrix4().makeRotationFromQuaternion(q);
    mat.scale(smer.set(w, h + w * .35, w)).setPosition((x + a) / 2, (y + b) / 2, (z + c) / 2);
    dily.push({ mat, barva });
  }
  // Vodorovné řezy jedné nohy – výška, odklon od osy, šířka příhrady.
  const noha = [[6, 50, 23], [14, 46, 22], [23, 42, 20], [32, 38, 18],
    [41, 34, 16], [49, 31, 15], [57, 28, 14], [68, 24, 13], [80, 20.5, 12],
    [92, 17.2, 10.6], [104, 14.3, 9.5], [115, 11.6, 8.6]];
  const zn = [-1, 1];
  function mriz(y, x, z, w) {
    return [[x-w/2,y,z-w/2], [x+w/2,y,z-w/2], [x+w/2,y,z+w/2], [x-w/2,y,z+w/2]];
  }
  function patro(a, b, tl, barva) {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      nosnik(a[i], b[i], tl, barva);
      nosnik(a[i], a[j], tl * .55, tmava);
      nosnik(a[i], b[j], tl * .45);
      nosnik(a[j], b[i], tl * .45, hrana);
    }
  }
  for (const i of zn) for (const j of zn) {
    const x = 50 * i, z = 50 * j;
    kvadr(x, 2.4, z, 25, 5.2, 25, 0xb7aa93);
    kvadr(x, 5.5, z, 25, 1, 25, 0xdfd4bc);
    kvadr(x, 6.5, z, 23.8, 1, 23.8, tmava);
    let pred;
    for (const [y, r, w] of noha) {
      const rez = mriz(y, i * r, j * r, w);
      if (pred) patro(pred, rez, y < 58 ? 1.65 : 1.15, ocel);
      pred = rez;
    }
  }
  // Čtyři oblouky na nakloněných stranách věže a šikmé táhlo mezi žebry.
  for (const s of zn) for (const otoc of [false, true]) {
    const bod = (x, y) => otoc ? [s * (64.5 - .52 * y), y, x] : [x, y, s * (64.5 - .52 * y)];
    let a, b;
    for (let i = 0; i <= 28; i++) {
      const t = (i - 14) * .083, x = 39 * Math.sin(t), y = 1.5 + 39 * Math.cos(t);
      const u = bod(x, y), v = bod(42 * Math.sin(t), 1.5 + 42 * Math.cos(t));
      if (a) {
        nosnik(a, u, 1.25, tmava);
        nosnik(b, v, .85, hrana);
        nosnik(a, v, .4);
      }
      if (!(i % 2) && Math.abs(x) <= 29) nosnik(v, bod(x, 54), .58, ocel);
      a = u; b = v;
    }
  }
  // Zúžení nad druhou terasou, uprostřed výtahová šachta.
  const vrsek = [[115, 31.8], [130, 27], [145, 23], [160, 20], [175, 18], [190, 16],
    [205, 14.8], [220, 13.5], [235, 12.5], [250, 11.7], [263, 11], [276, 10.6]];
  for (let k = 1; k < vrsek.length; k++) {
    const [y, w] = vrsek[k], [v, b] = vrsek[k - 1];
    patro(mriz(v, 0, 0, b), mriz(y, 0, 0, w), .93, hrana);
  }
  kvadr(0, 195, 0, 3.5, 160, 3.5, tmava);
  // Terasy z prstenců se zábradlím, skleněné sály a průhledný střed prvního patra.
  for (const [y, w, hloubka] of [[57, 71, 15], [115, 38, 10], [276, 17, 7]]) {
    for (const s of zn) for (const otoc of [false, true]) {
      const okraj = w / 2;
      function pruh(t, v, r, delka, vyska, sirka, barva) {
        if (otoc) kvadr(r*s, y+v, t, sirka, vyska, delka, barva);
        else kvadr(t, y+v, r*s, delka, vyska, sirka, barva);
      }
      pruh(0, -2.4, okraj - hloubka/2, otoc ? w - 2*hloubka : w, 4.8, hloubka, tmava);
      pruh(0, -.2, okraj, w, .46, .52, zlata);
      pruh(0, -4.7, okraj, w, .5, .42, hrana);
      pruh(0, 1.3, okraj, w, .16, .16, zlata);
      pruh(0, 2.1, okraj - 4.5, w * .56, 4.2, 5, sklo);
      pruh(0, 4.3, okraj - 4.5, w * .6, .32, 5.7, hrana);
      const pocet = Math.round(w / 3.5);
      for (let i = 0; i < pocet; i++) {
        const x = (i + .5) * w/pocet - okraj;
        pruh(x, .66, okraj, .14, 1.3, .14, ocel);
        pruh(x, -2.4, okraj, .46, 4.1, .32, hrana);
        if (Math.abs(x) < w * .28) pruh(x, 2.1, okraj - 2, .22, 4.2, .25, zlata);
      }
    }
  }
  kvadr(0, 284, 0, 9, 10, 9, ocel);
  kvadr(0, 289, 0, 11, 1, 11, zlata);
  kvadr(0, 296, 0, 5, 14, 5, hrana);
  kvadr(0, 311, 0, 2, 20, 2, 0xd8cebc);
  kvadr(0, 325, 0, .85, 10, .85, 0xe9e3da);
  for (let y = 302; y < 321; y += 5) kvadr(0, y, 0, 3, 1.5, 3, 0x98422e);
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), dily.length);
  dily.forEach(({ mat, barva }, i) => { mesh.setMatrixAt(i, mat); mesh.setColorAt(i, new T.Color(barva)); });
  mesh.computeBoundingSphere();
  return mesh;
}

function pyramida(T, m) {
  const body = [], odstiny = [], spary = [], sklony = [], nahoda = generator(m.nazev);
  const sx = m.a * (1 - vrch) / m.h, sz = m.b * (1 - vrch) / m.h;
  const smery = [[0, sz, -1], [1, sx, 0], [0, sz, 1], [-1, sx, 0], [0, 1, 0]];
  function obvod(zmenseni, vyska) {
    const a = zmenseni * m.a, b = zmenseni * m.b;
    return [[-a, vyska, -b], [a, vyska, -b], [a, vyska, b], [-a, vyska, b]];
  }
  function plocha(a, b, c, d, barva, strana = 4) {
    for (const p of [a, b, c, a, c, d]) {
      body.push(...p);
      odstiny.push(barva.r, barva.g, barva.b);
      spary.push((p[0] + p[2]) * .55, p[1] * m.rady / m.h);
      sklony.push(...smery[strana]);
    }
  }
  function spoj(a, b, barva) {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      plocha(a[i], b[i], b[j], a[j], barva, i);
    }
  }
  let spodek = obvod(1, -.2);
  for (let i = 0; i < m.rady; i++) {
    const t = i / m.rady, pristi = (i + 1) / m.rady;
    const vrsek = obvod(1 - pristi * (1 - vrch), pristi * m.h);
    if (m.obklad && t >= .8) spoj(spodek, vrsek, new T.Color(0xf8e3b8));
    else {
      const odstin = new T.Color(m.zula && t < .25 ? 0xb67757 : 0xe7be82).multiplyScalar(.87 + .2 * nahoda());
      const schod = obvod(1 - t * (1 - vrch), pristi * m.h);
      spoj(spodek, schod, odstin);
      spoj(schod, vrsek, odstin.multiplyScalar(1.05));
    }
    spodek = vrsek;
  }
  plocha(spodek[0], spodek[3], spodek[2], spodek[1], new T.Color(0xf4d8a6));
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(body, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(odstiny, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(spary, 2));
  g.setAttribute('sklon', new T.Float32BufferAttribute(sklony, 3));
  g.computeVertexNormals();
  // Z dálky se schody vejdou do jediného pixelu. Souvislé osvětlení stěny
  // zabrání blikání hran. Zblízka jsou vidět stupně i spáry jednotlivých kamenů.
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 kamen; attribute vec3 sklon;\n' + shader.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float vzdalenost = length((modelViewMatrix * vec4(position, 1.)).xyz);
        objectNormal = mix(objectNormal, normalize(sklon), smoothstep(45., 260., vzdalenost));`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n kamen = uv;');
    shader.fragmentShader = 'varying vec2 kamen;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
      float rada = floor(kamen.y - .0001);
      float kvadr = kamen.x + rada * .43;
      float odstin = fract(sin(dot(vec2(floor(kvadr), rada), vec2(12.9898, 78.233))) * 43758.54);
      float spara = 1. - smoothstep(.0, .04, abs(fract(kvadr + .5) - .5));
      diffuseColor.rgb *= mix(1., .89 + .2 * odstin - .23 * spara, smoothstep(.003, .014, gl_FragCoord.w));`);
  };
  material.customProgramCacheKey = () => 'pyramida';
  return new T.Mesh(g, material);
}

export function postavPamatky(T, scena, pamatky, postavModel) {
  for (const m of pamatky || []) {
    const mesh = m.model ? postavModel(T, m) : m.id === 'eiffel' ? vez(T) : pyramida(T, m);
    if (m.model) m.srazky = mesh.userData.srazky;
    mesh.position.set(m.x, m.y, m.z);
    mesh.rotation.y = -(m.uhel || 0);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.objev = {
      id: m.id, nazev: m.nazev, popis: m.popis,
      puvod: 'Polohu známe z mapy. Tvar a barvy jsme podle skutečné památky vymodelovali pro hru.',
    };
    scena.add(mesh);
  }
}
