// Sezónní výzdoba glóbu: v adventu (1. prosince až 6. ledna) letí kolem světa sáně se soby 🦌🛷.
// Klepnutí na ně nabídne vánoční kvíz. Nezobrazí se při omezeném pohybu, v klidném režimu, bez animací,
// v úsporném režimu ani při vypnuté výzdobě v Nastavení; schovají se po přiblížení a během kvízu a her.
const KLIC = 'globus-sezona';
export const jeAdvent = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
export const vyzdobaZapnuta = () => { try { return localStorage.getItem(KLIC) !== '0'; } catch { return true; } };
export function nastavVyzdobu(zap) {
  try { localStorage.setItem(KLIC, zap ? '1' : '0'); } catch { /* soukromé okno */ }
  document.dispatchEvent(new CustomEvent('globus-sezona', { detail: !!zap }));
}

const klidno = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('p-klid')
  || document.body.classList.contains('p-bezAnimaci') || document.documentElement.classList.contains('uspora');

/** Sáně se soby: marker, který každých ~120 ms poposkočí po vlnité trase kolem Země (celé kolo asi za minutu). */
export function spustSane({ map, maplibregl, onKlik, vynutit = false }) {
  if (!map || !maplibregl || (!vynutit && (!jeAdvent() || !vyzdobaZapnuta() || klidno()))) return null;
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'sane-soby';
  el.textContent = '🦌🛷';
  el.setAttribute('aria-label', 'Sáně se soby letí kolem světa – klepni');
  el.addEventListener('click', (e) => { e.stopPropagation(); onKlik?.(); });
  const marker = new maplibregl.Marker({ element: el }).setLngLat([0, 52]).addTo(map);
  const start = performance.now();
  let posledni = 0;
  const krok = (t) => {
    if (!el.isConnected) return;
    if (t - posledni > 120) {
      posledni = t;
      // Letí na západ (sob vede) – zhruba 6° za sekundu, po vlnce mezi 40° a 64° severní šířky.
      const lon = 180 - ((((t - start) / 1000) * 6) % 360);
      marker.setLngLat([lon, 52 + 12 * Math.sin((lon * Math.PI) / 60)]);
      el.hidden = map.getZoom() > 4.5 || document.body.classList.contains('rezim-hry') || !vyzdobaZapnuta();
    }
    requestAnimationFrame(krok);
  };
  requestAnimationFrame(krok);
  const vypni = (e) => { if (!e.detail) { marker.remove(); document.removeEventListener('globus-sezona', vypni); } };
  document.addEventListener('globus-sezona', vypni);
  return marker;
}
