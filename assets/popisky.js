// Popisky na mapě (názvy států, měst, řek, hor…) rostou s posuvníkem „Velikost písma“ v Nastavení.
// Velikost se násobí přímo ve stylu mapy. Vrstvy, které moduly přidají až později, se zvětší také
// (hlídá se událost „styledata“; nová nebo znovu přidaná vrstva se pozná podle id, které tu minule nebylo).
const puvodni = new Map(); // id vrstvy → původní text-size (null = vrstva bez textu)
let zname = new Set();
let faktor = 1;
let sleduje = false;

/** Vynásobí hodnotu „text-size“: číslo, interpolaci či krok podle přiblížení (zoom musí zůstat navrchu výrazu) i jiný výraz. */
export function nasob(v, f) {
  if (typeof v === 'number') return Math.round(v * f * 100) / 100;
  if (Array.isArray(v)) {
    if (String(v[0]).startsWith('interpolate')) return [...v.slice(0, 3), ...v.slice(3).map((x, i) => (i % 2 ? nasob(x, f) : x))];
    if (v[0] === 'step') return [...v.slice(0, 2), ...v.slice(2).map((x, i) => (i % 2 ? x : nasob(x, f)))];
    return ['*', v, f];
  }
  if (v && Array.isArray(v.stops)) return { ...v, stops: v.stops.map(([z, x]) => [z, nasob(x, f)]) };
  return v;
}

function uprav(map, id, nova) {
  if (nova) {
    const l = map.getLayer(id);
    puvodni.set(id, l?.type === 'symbol' ? (map.getLayoutProperty(id, 'text-size') ?? 16) : null);
    if (faktor === 1) return; // nová vrstva má svou původní velikost
  }
  const p = puvodni.get(id);
  if (p == null) return;
  try { map.setLayoutProperty(id, 'text-size', faktor === 1 ? p : nasob(p, faktor)); } catch { /* vrstva mezitím zmizela */ }
}

function projdi(map, vse) {
  const ids = map.getLayersOrder?.() || [];
  for (const id of ids) {
    const nova = !zname.has(id);
    if (nova || vse) uprav(map, id, nova);
  }
  zname = new Set(ids);
}

/** Nastaví velikost popisků na mapě (1 = původní; rozumně omezeno, ať se popisky navzájem nevytlačí). */
export function nastavPopisky(map, f) {
  faktor = Math.min(1.45, Math.max(0.9, Number(f) || 1));
  if (!map?.getLayersOrder) return;
  projdi(map, true);
  if (!sleduje) {
    sleduje = true;
    let ceka = false;
    map.on('styledata', () => {
      if (ceka) return;
      ceka = true;
      requestAnimationFrame(() => { ceka = false; projdi(map, false); });
    });
  }
}
