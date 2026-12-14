// Nejpoužitelnější souvislý obdélník pro zobrazení místa mezi právě otevřenými panely.
const PANELY = 'body > .info, body > .cas-panel, #list, .hlavicka, .uvitani, .mapove-pomucky, .akce, #radio-prehravac, .radio-pisen, #legenda-mapy';
const mobil = matchMedia('(max-width: 899px), (pointer: coarse)');

export function volnyVyrez(map) {
  const platno = map.getContainer().getBoundingClientRect();
  let volne = [platno];
  const plocha = (r) => (r.right - r.left) * (r.bottom - r.top);
  const nejvetsi = () => volne.reduce((nej, x) => !nej || plocha(x) > plocha(nej) ? x : nej, null) || platno;
  const panely = [...document.querySelectorAll(PANELY)];
  const oznameni = mobil.matches && document.getElementById('oznameni');
  if (oznameni && !oznameni.hidden) panely.push(oznameni);
  for (const el of panely) {
    const p = el.getBoundingClientRect();
    if (!p.width || !p.height || getComputedStyle(el).visibility === 'hidden') continue;
    // Krátká hláška mapou nehýbe. Až když v úzkém pruhu nad kartou zakrývá
    // vybraný bod, hledáme místo ve zbytku mapy.
    if (el === oznameni) {
      const v = nejvetsi(), x = (v.left + v.right) / 2, y = (v.top + v.bottom) / 2;
      if (x < p.left || x > p.right || y < p.top - 10 || y > p.bottom + 10) continue;
    }
    // Kolem každé překážky lze ponechat celý pruh nahoře, dole, vlevo nebo vpravo.
    // Pruhy se smějí překrývat: cíl bude uprostřed toho s největší volnou plochou.
    const dalsi = [];
    for (const r of volne) {
      if (p.left >= r.right || p.right <= r.left || p.top >= r.bottom || p.bottom <= r.top) {
        dalsi.push(r);
        continue;
      }
      if (p.top > r.top) dalsi.push({ left: r.left, right: r.right, top: r.top, bottom: p.top });
      if (p.bottom < r.bottom) dalsi.push({ left: r.left, right: r.right, top: p.bottom, bottom: r.bottom });
      if (p.left > r.left) dalsi.push({ left: r.left, right: p.left, top: r.top, bottom: r.bottom });
      if (p.right < r.right) dalsi.push({ left: p.right, right: r.right, top: r.top, bottom: r.bottom });
    }
    volne = dalsi;
  }
  const r = nejvetsi();
  const sirka = r.right - r.left, vyska = r.bottom - r.top;
  const rezerva = Math.min(24, Math.min(sirka, vyska) / 8);
  const vodorovne = (platno.width - sirka) / 2 + rezerva;
  const svisle = (platno.height - vyska) / 2 + rezerva;
  return {
    posun: [Math.round((r.left + r.right - platno.left - platno.right) / 2), Math.round((r.top + r.bottom - platno.top - platno.bottom) / 2)],
    pouzitelny: sirka >= 70 && vyska >= 65,
    // Symetrické okraje určí zoom. Posun se aplikuje na konci letu i při omezení maximálního zoomu.
    okraje: { left: vodorovne, right: vodorovne, top: svisle, bottom: svisle },
  };
}

// Na mobilu střed určuje přímo kamera. Pak i špendlík, zoom nebo další stanice míří
// do stejného místa a změna rozměru karty může zachovat zeměpisný střed i u celé koule.
let predPreletem;
export function posunNaMape(map) {
  if (!mobil.matches || !predPreletem) return volnyVyrez(map).posun;
  predPreletem();
  return [0, 0];
}

export function sledujVyrezMapy(map) {
  const platno = map.getCanvas();
  const prsty = new Set();
  let rucni = false, srovnatPoGestu = false, melMobilniOkraje = false, snimek = 0;
  function srovnej(predLetem = false) {
    if (!mobil.matches && !melMobilniOkraje) return;
    const v = mobil.matches ? volnyVyrez(map) : null;
    if (v && !v.pouzitelny && !predLetem) return;
    const [x, y] = v?.posun || [0, 0];
    const padding = { left: Math.max(0, 2 * x), right: Math.max(0, -2 * x),
      top: Math.max(0, 2 * y), bottom: Math.max(0, -2 * y) };
    const dosud = map.getPadding();
    if (Object.keys(padding).every((k) => padding[k] === dosud[k])) {
      srovnatPoGestu = false;
      return;
    }
    if (prsty.size || rucni) {
      srovnatPoGestu = true;
      return;
    }
    if (!predLetem && map.isMoving()) return; // moveend objedná nové změření
    // Pokud se rozložení změnilo pod prsty, vycházíme z toho, kam si uživatel
    // mezitím mapu posunul. Bod pod novým středem tak zůstane na místě i po puštění.
    const novyStred = [platno.clientWidth / 2 + x, platno.clientHeight / 2 + y];
    let center = map.getCenter();
    if (srovnatPoGestu && !predLetem) {
      const misto = map.unproject(novyStred);
      const p = map.project(misto);
      if (Math.hypot(p.x - novyStred[0], p.y - novyStred[1]) < 2) center = misto;
    }
    srovnatPoGestu = false;
    melMobilniOkraje = mobil.matches;
    map.jumpTo({ padding, center });
  }
  function naplanuj() {
    if (!snimek) snimek = requestAnimationFrame(() => { snimek = 0; srovnej(); });
  }
  predPreletem = () => srovnej(true);
  platno.addEventListener('pointerdown', (e) => prsty.add(e.pointerId), { passive: true });
  function pust(e) { if (prsty.delete(e.pointerId)) naplanuj(); }
  window.addEventListener('pointerup', pust, { passive: true, capture: true });
  window.addEventListener('pointercancel', pust, { passive: true, capture: true });
  map.on('movestart', (e) => { if (e.originalEvent) rucni = true; });
  map.on('moveend', () => { rucni = false; naplanuj(); });
  map.on('resize', naplanuj);
  window.addEventListener('blur', () => { prsty.clear(); rucni = false; naplanuj(); });
  const velikost = new ResizeObserver(naplanuj);
  function sledujPanely() {
    for (const el of document.querySelectorAll(PANELY + ', #oznameni')) velikost.observe(el);
    naplanuj();
  }
  sledujPanely();
  new MutationObserver(sledujPanely).observe(document.body, { childList: true });
  new MutationObserver(naplanuj).observe(document.body, { attributes: true, attributeFilter: ['class'] });
}
