// Kraje Česka: co v kraji najdeš (pohoří, řeky, přehrady a rybníky, národní parky a CHKO – předem spočítané
// z dat glóbu podle toho, kudy vedou a kde leží, tools/build_kraje_obsah.py), nejvyšší hora každého kraje a otázky pro rychlé kvízy
// „Kraj podle tvaru“, „Ve kterém kraji to je?“, „Hory Česka“ a „Která řeka teče městem?“.
import { silueta } from './kviz.js?v=57d77630';

const zamichej = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const cislo = new Intl.NumberFormat('cs-CZ');

// Nejvyšší hora (místo) každého kraje – česká Wikipedie a Wikidata.
export const NEJVYSSI = {
  'CZ-10': { n: 'Teleček', v: 399, wiki: 'Teleček', b: [14.2629, 50.0542], pozn: 'nenápadný kopec na kraji Zličína' },
  'CZ-20': { n: 'Tok', v: 865, wiki: 'Tok (Brdská vrchovina)', b: [13.8769, 49.7044], pozn: 'v Brdech' },
  'CZ-31': { n: 'Plechý', v: 1378, wiki: 'Plechý', b: [13.8572, 48.7711], pozn: 'na Šumavě' },
  'CZ-32': { n: 'Velká Mokrůvka', v: 1370, wiki: 'Velká Mokrůvka', b: [13.5067, 48.9547], pozn: 'na Šumavě' },
  'CZ-41': { n: 'Klínovec', v: 1244, wiki: 'Klínovec', b: [12.9678, 50.3961], pozn: 'nejvyšší hora Krušných hor' },
  'CZ-42': { n: 'svah Klínovce', v: 1225, wiki: 'Klínovec', b: [12.9806, 50.3928], pozn: 'vrchol Klínovce už je v Karlovarském kraji' },
  'CZ-51': { n: 'Kotel', v: 1435, wiki: 'Kotel (Krkonoše)', b: [15.5298, 50.7523], pozn: 'v Krkonoších' },
  'CZ-52': { n: 'Sněžka', v: 1603, wiki: 'Sněžka', b: [15.7403, 50.7361], pozn: 'nejvyšší hora celého Česka' },
  'CZ-53': { n: 'Králický Sněžník', v: 1423, wiki: 'Králický Sněžník (hora)', b: [16.8469, 50.2075], pozn: 'na hranici s Polskem' },
  'CZ-63': { n: 'Javořice', v: 837, wiki: 'Javořice', b: [15.3394, 49.2211], pozn: 'v Jihlavských vrších' },
  'CZ-64': { n: 'Čapec', v: 819, wiki: 'Čapec', b: [17.6204, 48.8469], pozn: 'v Bílých Karpatech u hranice se Slovenskem' },
  'CZ-71': { n: 'Praděd', v: 1491, wiki: 'Praděd', b: [17.2309, 50.0832], pozn: 'na hranici s Moravskoslezským krajem' },
  'CZ-72': { n: 'Čertův mlýn', v: 1206, wiki: 'Čertův mlýn (Moravskoslezské Beskydy)', b: [18.3017, 49.4894], pozn: 'v Beskydech na hranici s Moravskoslezským krajem' },
  'CZ-80': { n: 'Praděd', v: 1491, wiki: 'Praděd', b: [17.2309, 50.0832], pozn: 'v Jeseníkách na hranici s Olomouckým krajem' },
};

// Známá místa a hory pro kvíz (kraj ověřený ručně).
const ZNAMA_MISTA = [
  ['⛰️', 'hora Sněžka', 'CZ-52', 'Sněžka (1 603 m) je nejvyšší hora Česka.'], ['⛰️', 'hora Klínovec', 'CZ-41', 'Klínovec je nejvyšší hora Krušných hor.'],
  ['⛰️', 'hora Plechý', 'CZ-31', 'Plechý je nejvyšší hora české Šumavy.'], ['⛰️', 'hora Javořice', 'CZ-63', 'Javořice je nejvyšší hora Vysočiny.'],
  ['⛰️', 'Lysá hora', 'CZ-80', 'Lysá hora je nejvyšší hora Moravskoslezských Beskyd.'], ['⛰️', 'hora Milešovka', 'CZ-42', 'Na Milešovce je meteorologická stanice – fouká tam nejvíc v Česku.'],
  ['⛰️', 'hora Ještěd', 'CZ-51', 'Na Ještědu stojí slavný vysílač, ve kterém je i hotel.'], ['⛰️', 'hora Říp', 'CZ-42', 'Podle pověsti z Řípu praotec Čech uviděl zemi, kde se usadil.'],
  ['⛰️', 'hora Blaník', 'CZ-20', 'V Blaníku podle pověsti spí rytíři, kteří pomohou, až bude nejhůř.'], ['⛰️', 'hora Kleť', 'CZ-31', 'Na Kleti je nejstarší kamenná rozhledna v Česku a hvězdárna.'],
];
const KRAJ_SEZNAM = (cz) => cz.kraje.features.map((f) => f.properties);

// ------------------------------------------------------------------ geometrie
function polygony(g) { return g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []; }
// Bod v polygonu (paprsek doprava, sudý/lichý počet průsečíků).
function vPolygonu(g, bod) {
  const x = bod[0];
  const y = bod[1];
  for (const poly of polygony(g)) {
    let uvnitr = false;
    for (const ring of poly) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
        const a = ring[i];
        const b = ring[j];
        const yi = a[1];
        const yj = b[1];
        if ((yi > y) !== (yj > y) && x < ((b[0] - a[0]) * (y - yi)) / (yj - yi) + a[0]) uvnitr = !uvnitr;
      }
    }
    if (uvnitr) return true;
  }
  return false;
}
function body(c, out = []) {
  if (typeof c[0] === 'number') out.push(c);
  else for (const x of c) body(x, out);
  return out;
}
function ramecek(g) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of body(g.coordinates)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return [x0, y0, x1, y1];
}
/** Bod pro kartu a přelet: u čáry prostřední bod, u plochy střed rámečku (když je uvnitř), jinak její první bod uvnitř. */
export function bodPrvku(g) {
  const b = body(g.coordinates);
  if (g.type.includes('Line')) return b[Math.floor(b.length / 2)];
  const [x0, y0, x1, y1] = ramecek(g);
  const stred = [(x0 + x1) / 2, (y0 + y1) / 2];
  return vPolygonu(g, stred) ? stred : b[0];
}

/**
 * Co v kraji najdeš: { pohori, reky, vody, chranene } – prvky (features) seřazené od nejdůležitějších.
 * `obsah` je data/cesko_kraje_obsah.json (spočítá tools/build_kraje_obsah.py): [pořadí prvku v datech, jméno].
 */
export function obsahKraje(cz, obsah, id) {
  const out = { pohori: [], reky: [], vody: [], chranene: [] };
  for (const v of Object.keys(out)) {
    const prvky = cz[v]?.features || [];
    for (const [i, jmeno] of obsah?.[id]?.[v] || []) {
      // Pojistka, kdyby se data přestavěla bez nového výpočtu: prvek se najde aspoň podle jména.
      const f = prvky[i]?.properties.name === jmeno ? prvky[i] : prvky.find((x) => x.properties.name === jmeno);
      if (f) out[v].push(f);
    }
  }
  return out;
}

// ------------------------------------------------------------------ rychlé kvízy
const moznostiKraju = (kraje, spravne, n = 3) => zamichej([spravne, ...zamichej(kraje.filter((k) => k !== spravne)).slice(0, n)]);

/** Kraj podle tvaru: obrys kraje a čtyři možnosti. */
export function otazkyKrajTvar(cz, n = 8) {
  const kraje = cz.kraje.features;
  const jmena = kraje.map((f) => f.properties.name);
  return zamichej(kraje).slice(0, n).map((f) => {
    const obrazek = silueta(f.geometry);
    obrazek.setAttribute('aria-label', 'Obrys kraje');
    const p = f.properties;
    return {
      q: 'Který kraj má tenhle tvar?', a: p.name, moznosti: moznostiKraju(jmena, p.name), obrazek,
      vysvetleni: p.id === 'CZ-10' ? 'Praha je hlavní město a zároveň samostatný kraj.' : `Krajské město je ${p.mesto}.`,
    };
  });
}

const nazevHradu = (p) => {
  if (/hrad|zámek|klášter/i.test(p.n)) return p.n.replace(/^Zámek/, 'zámek').replace(/^Hrad /, 'hrad ');
  return `${p.typ === 'zřícenina' ? 'zřícenina hradu' : p.typ === 'zámek' ? 'zámek' : 'hrad'} ${p.n}`;
};
/** Ve kterém kraji to je? Hory, přehrady, národní parky a CHKO (jen ty, co leží v jediném kraji) a slavné hrady. */
export function otazkyKdeVKraji(cz, obsah, hrady, n = 10) {
  const kraje = KRAJ_SEZNAM(cz);
  const jmenoKraje = new Map(kraje.map((k) => [k.id, k.name]));
  const jmena = kraje.map((k) => k.name);
  // V kolika krajích je která přehrada / park – do kvízu jen ty z jednoho kraje.
  const kde = { vody: new Map(), chranene: new Map() };
  for (const k of kraje) {
    const o = obsahKraje(cz, obsah, k.id);
    for (const v of ['vody', 'chranene']) for (const f of o[v]) kde[v].set(f.properties.name, [...(kde[v].get(f.properties.name) || []), k.id]);
  }
  const jediny = (v) => [...kde[v]].filter(([, ids]) => ids.length === 1);
  const vody = zamichej(jediny('vody')).slice(0, 3).map(([jm, [id]]) => ['💧', /rybník|jezero|přehrada|nádrž/i.test(jm) ? jm : `vodní nádrž ${jm}`, id]);
  const parky = zamichej(jediny('chranene')).slice(0, 2).map(([jm, [id]]) => ['🌲', /park/i.test(jm) ? jm : `CHKO ${jm}`, id]);
  const VYNECHAT = new Set(['Hvězda', 'Sázavský klášter', 'zámek Troja']);
  const slavne = [...(hrady?.features || [])].map((f) => f.properties).filter((p) => p.kraj && jmenoKraje.has(p.kraj) && !VYNECHAT.has(p.n))
    .sort((a, b) => (b.linky || 0) - (a.linky || 0)).slice(0, 24);
  const zamky = zamichej(slavne).slice(0, 2).map((p) => ['🏰', nazevHradu(p), p.kraj]);
  const hory = zamichej(ZNAMA_MISTA).slice(0, n - vody.length - parky.length - zamky.length);
  return zamichej([...hory, ...vody, ...parky, ...zamky]).slice(0, n).map(([ikona, co, id, vysvetleni]) => {
    const a = jmenoKraje.get(id);
    return { q: `${ikona} Ve kterém kraji je ${co}?`, a, moznosti: moznostiKraju(jmena, a), vysvetleni };
  }).filter((o) => o.a);
}

/** Hory Česka: nejvyšší hora pohoří (jen kde se hora jmenuje jinak než pohoří). */
export function otazkyHoryCeska(cz, n = 8) {
  const pary = [];
  const videno = new Set();
  for (const f of cz.pohori.features) {
    const m = /^(.+?) \((\d+) m\)( na české straně)?/.exec(f.properties.vrchol || ''); // Šumava a Jizerské hory: nejvyšší vrchol je za hranicí
    if (!m || m[1] === f.properties.name || videno.has(m[1])) continue;
    videno.add(m[1]);
    pary.push({ pohori: f.properties.name, hora: m[1], vyska: Number(m[2]), jenCeska: Boolean(m[3]) });
  }
  const hory = pary.map((x) => x.hora);
  return zamichej(pary).slice(0, n).map((x) => ({
    q: `⛰️ Která hora je nejvyšší v ${x.jenCeska ? 'české části pohoří' : 'pohoří'} ${x.pohori}?`, a: x.hora,
    moznosti: zamichej([x.hora, ...zamichej(hory.filter((y) => y !== x.hora)).slice(0, 3)]), vysvetleni: `${x.hora} má ${cislo.format(x.vyska)} m.`,
  }));
}

// Vzdálenost bodu od úsečky v km (na malém území stačí rovinné přiblížení).
function odUsecky(p, a, b) {
  const k = Math.cos((p[1] * Math.PI) / 180);
  const [ax, ay, bx, by] = [(a[0] - p[0]) * k, a[1] - p[1], (b[0] - p[0]) * k, b[1] - p[1]];
  const [dx, dy] = [bx - ax, by - ay];
  const t = dx || dy ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(ax + t * dx, ay + t * dy) * 111.2;
}
const cary = (g) => (g.type === 'LineString' ? [g.coordinates] : g.coordinates);
/** Která řeka teče městem? Řeky do 1,3 km od středu města; odpověď je ta největší, ostatní řeky města nejsou mezi možnostmi. */
export function otazkyRekyMest(cz, n = 10) {
  const reky = cz.reky.features;
  const velke = [...new Set(reky.filter((r) => (r.properties.r || 9) <= 2).map((r) => r.properties.name))];
  const kandidati = [];
  for (const m of cz.mesta.features) {
    if (kandidati.length >= 30) break;
    const p = m.geometry.coordinates;
    const blizko = reky.filter((r) => cary(r.geometry).some((c) => c.some((_, i) => i > 0 && odUsecky(p, c[i - 1], c[i]) < 1.3)))
      .sort((a, b) => (a.properties.r || 9) - (b.properties.r || 9));
    if (!blizko.length) continue;
    const jmena = [...new Set(blizko.map((r) => r.properties.name))];
    kandidati.push({ mesto: m.properties.name, reka: jmena[0], dalsi: jmena.slice(1) });
  }
  return zamichej(kandidati).slice(0, n).map((k) => ({
    q: `🌊 Která řeka teče městem ${k.mesto}?`, a: k.reka,
    moznosti: zamichej([k.reka, ...zamichej(velke.filter((x) => x !== k.reka && !k.dalsi.includes(x))).slice(0, 3)]),
    vysvetleni: k.dalsi.length ? `Městem ${k.mesto} teče i ${k.dalsi.join(' a ')}.` : undefined,
  }));
}

/** Popis nejvyšší hory kraje do karty. */
export const popisHory = (id) => { const x = NEJVYSSI[id]; return x ? `${x.n} (${cislo.format(x.v)} m)` : null; };
