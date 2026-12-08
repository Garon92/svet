// Počasí a podnebí: aktuální počasí z Open-Meteo (zdarma, bez klíče) a podnebné diagramy
// z měsíčních průměrů NASA POWER (data/podnebi.json, vyrábí tools/build_podnebi.py).
const cislo1 = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 });
const cislo = new Intl.NumberFormat('cs-CZ');
const ZKRATKY = ['L', 'Ú', 'B', 'D', 'K', 'Č', 'Č', 'S', 'Z', 'Ř', 'L', 'P'];
const MESICE = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
const V_MESICI = ['v lednu', 'v únoru', 'v březnu', 'v dubnu', 'v květnu', 'v červnu', 'v červenci', 'v srpnu', 'v září', 'v říjnu', 'v listopadu', 'v prosinci'];
const SVG = 'http://www.w3.org/2000/svg';

// Typy podnebí podle Köppena – názvy pro děti.
export function typPodnebi(k = '') {
  if (k.startsWith('Af')) return ['tropické deštné', 'teplo a prší celý rok'];
  if (k.startsWith('Am')) return ['monzunové', 'teplo celý rok, v období monzunů velké deště'];
  if (k.startsWith('Aw') || k.startsWith('As')) return ['savanové', 'teplo celý rok, střídá se období dešťů a sucha'];
  if (k === 'BWh') return ['horká poušť', 'skoro vůbec neprší, horko'];
  if (k === 'BWk') return ['studená poušť', 'skoro vůbec neprší, v zimě mrzne'];
  if (k === 'BSh') return ['horká step', 'málo prší, horko'];
  if (k === 'BSk') return ['studená step', 'málo prší, v zimě mrzne'];
  if (k.startsWith('Cs')) return ['středomořské', 'léta suchá a teplá až horká, zimy mírné a deštivé'];
  if (k.startsWith('Cw')) return [k === 'Cwa' ? 'subtropické s deštivým létem' : 'horské s deštivým létem', 'nejvíc prší v létě, zimy jsou suché'];
  if (k === 'Cfa') return ['vlhké subtropické', 'horká léta, mírné zimy, prší celý rok'];
  if (k.startsWith('Cf')) return ['mírné', 'teplá léta, chladnější zimy, prší celý rok'];
  if (/^D[fws][cd]/.test(k)) return ['subarktické (tajga)', 'krátká léta a velmi studené zimy'];
  if (k.startsWith('D')) return ['kontinentální', 'teplá léta a mrazivé zimy'];
  if (k === 'ET') return ['tundra', 'i v létě je chladno'];
  if (k === 'EF') return ['věčný led', 'celý rok mrzne'];
  return ['', ''];
}

// Kód počasí WMO → [ikona, popis, typ ikony na mapě].
export function popisPocasi(kod, den = true) {
  if (kod === 0) return den ? ['☀️', 'jasno', 'jasno'] : ['🌙', 'jasno', 'noc'];
  if (kod <= 2) return den ? ['🌤️', 'polojasno', 'polojasno'] : ['🌙', 'polojasno', 'noc'];
  if (kod === 3) return ['☁️', 'zataženo', 'zatazeno'];
  if (kod === 45 || kod === 48) return ['🌫️', 'mlha', 'mlha'];
  if (kod >= 51 && kod <= 57) return ['🌦️', 'mrholí', 'prehanky'];
  if ((kod >= 61 && kod <= 67) || (kod >= 80 && kod <= 82)) return ['🌧️', kod >= 80 ? 'přeháňky' : 'prší', 'dest'];
  if ((kod >= 71 && kod <= 77) || kod === 85 || kod === 86) return ['🌨️', 'sněží', 'snih'];
  if (kod >= 95) return ['⛈️', 'bouřka', 'bourka'];
  return ['🌡️', '', 'jine'];
}
export const IKONY_POCASI = {
  jasno: '☀️', noc: '🌙', polojasno: '🌤️', zatazeno: '☁️', mlha: '🌫️', prehanky: '🌦️', dest: '🌧️', snih: '🌨️', bourka: '⛈️', jine: '🌡️',
};

let podnebiP = null;
export function nactiPodnebi(data) {
  podnebiP ||= data('podnebi.json').then((d) => d.mesta).catch((e) => { podnebiP = null; throw e; });
  return podnebiP;
}

// Podnebí města: přednostně podle jména a státu, jinak hlavní město státu.
export function podnebiMesta(mesta, stat, jmeno) {
  return mesta.find((m) => m.s === stat && m.n === jmeno) || (jmeno ? null : mesta.find((m) => m.s === stat));
}

// Aktuální počasí pro seznam bodů [lon, lat] (po 100 na jeden dotaz), na 15 minut si ho pamatuje.
const pamet = new Map();
export async function pocasiTed(body) {
  const klic = body.map((b) => b.join(',')).join(';');
  const ulozeno = pamet.get(klic);
  if (ulozeno && Date.now() - ulozeno.cas < 15 * 60_000) return ulozeno.data;
  const vysledek = [];
  for (let i = 0; i < body.length; i += 100) {
    const cast = body.slice(i, i + 100);
    const url = 'https://api.open-meteo.com/v1/forecast?current=temperature_2m,weather_code,is_day,wind_speed_10m'
      + `&latitude=${cast.map((b) => b[1].toFixed(2)).join(',')}&longitude=${cast.map((b) => b[0].toFixed(2)).join(',')}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`Open-Meteo ${r.status}`);
    const d = await r.json();
    vysledek.push(...(Array.isArray(d) ? d : [d]).map((x) => x.current));
  }
  vysledek.cas = Date.now(); // kdy se data opravdu načetla (i když se pak vrací z mezipaměti)
  pamet.set(klic, { cas: Date.now(), data: vysledek });
  return vysledek;
}

// Podnebný diagram: modré sloupce = srážky, červená čára = teplota.
export function diagramPodnebi(m) {
  const W = 320;
  const H = 170;
  const L = 34;
  const R = 34;
  const T = 10;
  const B = 22;
  const tMin = Math.min(-10, Math.floor(Math.min(...m.t) / 10) * 10);
  const tMax = Math.max(30, Math.ceil(Math.max(...m.t) / 10) * 10);
  const pMax = Math.max(100, Math.ceil(Math.max(...m.p) / 50) * 50);
  const sirka = (W - L - R) / 12;
  const yT = (t) => T + ((tMax - t) / (tMax - tMin)) * (H - T - B);
  const yP = (p) => H - B - (p / pMax) * (H - T - B);
  const el = (jmeno, atributy, ...deti) => {
    const e = document.createElementNS(SVG, jmeno);
    for (const [k, v] of Object.entries(atributy)) e.setAttribute(k, v);
    e.append(...deti);
    return e;
  };
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'diagram-podnebi', role: 'img', 'aria-label': 'Podnebný diagram: teploty a srážky po měsících' });
  // Mřížka a osy
  for (let t = tMin; t <= tMax; t += 10) {
    svg.append(el('line', { x1: L, x2: W - R, y1: yT(t), y2: yT(t), class: t === 0 ? 'mriz nula' : 'mriz' }),
      el('text', { x: L - 5, y: yT(t) + 4, class: 'osa-t', 'text-anchor': 'end' }, `${t}°`));
  }
  for (let p = 0; p <= pMax; p += pMax / 4) svg.append(el('text', { x: W - R + 5, y: yP(p) + 4, class: 'osa-p' }, cislo.format(p)));
  m.p.forEach((p, i) => {
    svg.append(el('rect', { x: L + i * sirka + 3, y: yP(p), width: sirka - 6, height: Math.max(0, H - B - yP(p)), rx: 2, class: 'sloupec' },
      el('title', {}, `${MESICE[i]}: ${cislo1.format(m.t[i])} °C, ${cislo.format(p)} mm`)));
    svg.append(el('text', { x: L + (i + 0.5) * sirka, y: H - 7, class: 'mesic', 'text-anchor': 'middle' }, ZKRATKY[i]));
  });
  const body = m.t.map((t, i) => `${(L + (i + 0.5) * sirka).toFixed(1)},${yT(t).toFixed(1)}`);
  svg.append(el('polyline', { points: body.join(' '), class: 'teplota' }));
  m.t.forEach((t, i) => svg.append(el('circle', { cx: L + (i + 0.5) * sirka, cy: yT(t), r: 2.8, class: 'teplota-bod' },
    el('title', {}, `${MESICE[i]}: ${cislo1.format(t)} °C`))));
  return svg;
}

// Shrnutí podnebí slovy (+ srovnání s Prahou).
export function shrnutiPodnebi(m, praha) {
  const iMax = m.t.indexOf(Math.max(...m.t));
  const iMin = m.t.indexOf(Math.min(...m.t));
  const iDest = m.p.indexOf(Math.max(...m.p));
  const rok = m.p.reduce((a, b) => a + b, 0);
  const prumer = m.t.reduce((a, b) => a + b, 0) / 12;
  const vety = [
    `Nejtepleji je ${V_MESICI[iMax]} (${cislo1.format(m.t[iMax])} °C), nejchladněji ${V_MESICI[iMin]} (${cislo1.format(m.t[iMin])} °C).`,
    `Nejvíc prší ${V_MESICI[iDest]} (${cislo.format(m.p[iDest])} mm), za celý rok spadne asi ${cislo.format(Math.round(rok / 10) * 10)} mm.`,
  ];
  if (praha && praha !== m) {
    const rozdil = prumer - praha.t.reduce((a, b) => a + b, 0) / 12;
    const rokPraha = praha.p.reduce((a, b) => a + b, 0);
    const pomer = rok / rokPraha;
    const teplo = Math.abs(rozdil) < 1 ? 'Teplota je přes rok podobná jako v Praze' : `Přes rok je tam průměrně o ${cislo.format(Math.round(Math.abs(rozdil)))} °C ${rozdil > 0 ? 'tepleji' : 'chladněji'} než v Praze`;
    const dest = pomer >= 1.4 ? `a naprší ${cislo1.format(Math.round(pomer * 10) / 10)}× víc` : pomer <= 0.7 ? `a naprší jen ${cislo.format(Math.round(pomer * 100))} % toho, co v Praze` : 'a naprší zhruba stejně';
    vety.push(`${teplo} ${dest}.`);
  }
  return vety.join(' ');
}
