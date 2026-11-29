// Drobní pomocníci pro práci se stránkou.
export const $ = (s, el = document) => el.querySelector(s);

// Vytvoří prvek bez innerHTML – texty z Wikipedie apod. se nikdy nevkládají jako HTML.
export function h(tag, attrs = {}, ...deti) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') el.style.cssText = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const d of deti.flat()) if (d != null && d !== false) el.append(d.nodeType ? d : String(d));
  return el;
}
