// Nabídka je součástí atlasu. Three.js a podklady hry se načtou až při přistání.
export const ZOOM_PRISTANI = 12;
const SESTUP = 19;
const metruNaBod = (sirka, zoom) => 40075016.686 * Math.cos(sirka * Math.PI / 180) / (512 * 2 ** zoom);
// Přiblížení glóbu po návratu ze hry. Nové místo je uprostřed a odkud se přistávalo, to zůstane
// ve výřezu také. Značka musí být vidět. Mapa bez internetu ale zblízka žádná jména nemá, tam
// stačí šipka a obrys státu. Pól podrobná mapa nemá vůbec, ten je vidět jen na celém glóbu.
// Blíž než na 1,5 by ho mapa nechala nad horním okrajem okna.
export function zoomNavratu(zoom, metru, sirka, strana, online = true) {
  if (Math.abs(sirka) > 85.05) return 1.5;
  const obe = Math.log2(metruNaBod(sirka, 0) * strana / 3 / Math.max(1, metru));
  return Math.max(online ? ZOOM_PRISTANI + .02 : 5, Math.min(zoom, obe));
}
export function pristani(map, povoleno, otevri) {
  const panel = document.getElementById('pristani');
  const start = panel.querySelector('button');
  const napoveda = panel.querySelector('small');
  const plocha = map.getCanvasContainer();
  let skryto = false, navrat = false, nacitani = false, vstup = -Infinity;
  let posledni = map.getZoom(), sestup = false;
  function lze() {
    return !nacitani && !skryto && povoleno() && !document.querySelector('dialog[open]');
  }
  function obnov() {
    const z = map.getZoom();
    if (z < ZOOM_PRISTANI - 1) skryto = false;
    if (z < SESTUP - 1) navrat = false;
    panel.hidden = z < ZOOM_PRISTANI || !lze();
    if (panel.hidden) return;
    // Na telefonu MapLibre posouvá střed podle výšky otevřených panelů.
    const bod = map.project(map.getCenter());
    panel.style.left = bod.x + 'px';
    panel.style.top = bod.y + 'px';
    napoveda.hidden = navrat || z < SESTUP - 3;
  }
  // Co je právě na glóbu vidět: měřítko, místo přistání proti středu okna a kopie
  // obrazu. Hra na ně naváže. Obraz lze přečíst jen hned po vykreslení mapy.
  function zaber(stred) {
    const platno = map.getCanvas(), r = platno.getBoundingClientRect(), bod = map.project(stred);
    const kopie = document.createElement('canvas');
    Object.assign(kopie, { width: platno.width, height: platno.height });
    kopie.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    const udaje = {
      metru: metruNaBod(stred.lat, map.getZoom()),
      posun: [r.left + bod.x - innerWidth / 2, r.top + bod.y - innerHeight / 2],
      zdroje: document.querySelector('.maplibregl-ctrl-attrib-inner')?.textContent || '',
    };
    return new Promise((hotovo) => {
      const nejpozdeji = setTimeout(() => hotovo(udaje), 300);
      map.once('render', () => {
        clearTimeout(nejpozdeji);
        try { kopie.getContext('2d').drawImage(platno, 0, 0); hotovo({ ...udaje, obraz: kopie }); } catch { hotovo(udaje); }
      });
      map.triggerRepaint();
    });
  }
  async function pristat() {
    if (!lze() || map.getZoom() < ZOOM_PRISTANI) return;
    sestup = false;
    navrat = map.getZoom() >= SESTUP - 1;
    nacitani = true;
    const stred = map.getCenter().wrap();
    const smer = map.getBearing();
    panel.hidden = true;
    try {
      await otevri([stred.lng, stred.lat], smer, () => zaber(stred));
    } finally {
      nacitani = false;
      obnov();
    }
  }
  start.onclick = pristat;
  panel.querySelector('.pristani-zavrit').onclick = () => {
    skryto = true;
    sestup = false;
    obnov();
    map.getCanvas().focus({ preventScroll: true });
  };
  // Vyhledávání, odkazy, návrat z hry a programové přelety samy hru nespustí.
  function uzivatel() { vstup = performance.now(); }
  for (const typ of ['wheel', 'touchmove', 'dblclick', 'keydown']) {
    plocha.addEventListener(typ, (e) => {
      if (typ === 'keydown' && !['+', '='].includes(e.key)) return;
      if (typ === 'touchmove' && e.touches.length !== 2) return;
      if (typ === 'wheel' && e.deltaY >= 0) return;
      uzivatel();
      if (typ === 'wheel' && !navrat && map.getZoom() >= map.getMaxZoom() - .001) pristat();
    }, { capture: true, passive: true });
  }
  document.querySelector('.maplibregl-ctrl-zoom-in')?.addEventListener('click', uzivatel, true);
  map.on('zoom', () => {
    const z = map.getZoom();
    if (z < SESTUP) sestup = false;
    else if (!navrat && z > posledni && performance.now() - vstup < 700 && lze()) sestup = true;
    posledni = z;
    obnov();
  });
  map.on('zoomend', () => {
    vstup = -Infinity;
    if (sestup && !navrat && map.getZoom() >= SESTUP) pristat();
    sestup = false;
  });
  map.on('moveend', obnov);
  map.on('resize', obnov);
  window.addEventListener('storage', obnov);
  const zmeny = new MutationObserver(obnov);
  zmeny.observe(document.body, { attributes: true, attributeFilter: ['class'], childList: true });
  for (const id of ['info', 'list', 'vysledky']) zmeny.observe(document.getElementById(id), { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('close', obnov, true);
  obnov();
}
