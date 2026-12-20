import * as T from '../vendor/three-187/three.module.js';
import { panel } from './panel.js?v=86617177';
import { pohyb } from './pohyb.js?v=86617177';
import { krajina } from './krajina.js?v=86617177';
import { vytvorCestovatele } from './cestovatel.js?v=86617177';
import { DIL, uvnitr, doMapy, zMapy, omez, MEZ } from './prostor.js?v=86617177';

const vypravy = [
  { id: 'rio', nazev: 'Praia Vermelha', stat: 'BRA', vlajka: '🇧🇷', popis: 'Rio de Janeiro · Brazílie', origin: [-43.16425, -22.955], smer: 60 },
  { id: 'kochi', nazev: 'Fort Kochi', stat: 'IND', vlajka: '🇮🇳', popis: 'Kérala · Indie', origin: [76.242, 9.9655], smer: 30 },
  { id: 'naivasha', nazev: 'Jezero Naivasha', stat: 'KEN', vlajka: '🇰🇪', popis: 'Velká příkopová propadlina · Keňa', origin: [36.4185, -.772], smer: 235 },
];

const verze = new URL(import.meta.url).search;
const soubor = (cesta) => new URL(cesta + verze, import.meta.url);
function mistoBodu(bod) {
  if (!bod) return vypravy[0];
  for (const m of vypravy) {
    const start = zMapy(m.origin, bod);
    if (start.every((s) => Math.abs(s) <= MEZ)) return { ...m, start };
  }
  return { id: 'online', nazev: 'Vybrané místo', origin: bod, smer: 0 };
}

function prvek(typ, obsah) {
  const el = document.createElement(typ);
  el.textContent = obsah;
  return el;
}

export function otevri(api) {
  if (document.getElementById('zp')) return;
  const d = document.createElement('dialog');
  d.id = 'zp';
  d.setAttribute('aria-label', 'Živá planeta');
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = soubor('./hra.css');
  const zivot = new AbortController();
  const { signal } = zivot;
  const prvniMisto = mistoBodu(api.bod);
  let pripraveno = false, lokalita, worker, grafika, svet, postava, fyzika, data, snimek;
  let prvni, dalekohled, uvod, ulozeni = false;
  const ui = panel(d, akce, prvniMisto, () => pripraveno, signal);
  const kamera = new T.PerspectiveCamera(60, 1, .075, 6000);
  const scena = new T.Scene();
  const uspora = api.uspora || matchMedia('(pointer:coarse)').matches;
  const merit = {};
  // Základní měření je dostupné i bez vývojářských nástrojů v panelu Data.
  d.mereni = merit;
  let posledni, start, okno, pocet, meritko, snimky;
  function velikost() {
    if (!grafika) return;
    const w = Math.max(1, d.clientWidth), h = Math.max(1, d.clientHeight);
    const pomer = Math.min(devicePixelRatio, Math.sqrt((uspora ? 1250000 : 2250000) / (w * h)));
    grafika.setSize(Math.round(w * pomer * meritko), Math.round(h * pomer * meritko), false);
    kamera.aspect = w / h;
    kamera.updateProjectionMatrix();
  }
  function zrusVypravu() {
    cancelAnimationFrame(snimek);
    worker?.terminate();
    worker = null;
    svet?.zrus();
    svet = null;
    postava?.dispose();
    postava = null;
    fyzika = data = null;
    pripraveno = false;
    ui.uvolni();
    grafika?.renderLists.dispose();
  }
  function chyba(text) {
    zrusVypravu();
    ui.chyba(text);
  }
  d.addEventListener('close', () => {
    zivot.abort();
    zrusVypravu();
    grafika?.dispose();
    grafika?.forceContextLoss();
    d.remove();
    css.remove();
  }, { once: true });
  function spust(m) {
    zrusVypravu();
    lokalita = m;
    ui.zacni(m);
    if (m.id === 'online' && !api.internet) {
      return chyba('Nový výřez potřebuje internet. Vyber některou ze tří připravených výprav.');
    }
    prvni = dalekohled = false;
    uvod = api.bezPohybu ? 0 : 3.2;
    meritko = 1;
    velikost();
    start = performance.now();
    Object.assign(merit, { misto: m.id, fps: 0, dlouhe: 0, hotovo: 0, celkem: 0, startMs: 0 });
    pocet = snimky = 0;
    try {
      worker = new Worker(soubor('./svet.js'), { type: 'module' });
      worker.onerror = () => chyba('Příprava krajiny se nepovedla. Zkus jiné místo nebo obnov stránku.');
      worker.onmessage = ({ data: z }) => {
        if (z.druh === 'chyba') return chyba(m.id === 'online' ? z.chyba : 'Chybí mapová data. Zkus to znovu s připojením k internetu.');
        if (z.druh === 'dil') return svet.pridej(z);
        data = z.data;
        svet = krajina(scena, worker, z, m.id, uspora);
        postava = vytvorCestovatele(T, api.ikona);
        scena.add(postava.model);
        fyzika = pohyb(data, m.start || data.spawn, m.smer, ui.rekni);
        ui.hotovo(z);
        pripraveno = true;
        posledni = okno = performance.now();
        if (m.stat) {
          api.pas.stat(m.stat);
          api.pas.objev('zivaPlaneta', m.id);
        }
        if (m.id === 'online' && !data.meta.vectorLoaded) ui.rekni('Načetl se reliéf. Podrobnosti mapy tu chybí.');
        else if (fyzika.p.leti) ui.rekni('Jsme nad vodou. Doleť na břeh a přistaň.');
        else ui.rekni(uspora ? 'Táhni po krajině a rozhlédni se. Kolečkem vlevo se rozejdeš.' : 'Pohybuj se šipkami nebo WASD. Tažením myši se rozhlédneš.', 5600);
        snimek = requestAnimationFrame(krok);
      };
      worker.postMessage({ id: m.id, bod: m.origin });
    } catch { chyba('Prohlížeč neumí připravit mapu na pozadí.'); }
  }
  function nabidka() {
    const obsah = document.createElement('div');
    for (const m of vypravy) {
      const b = document.createElement('button');
      const span = prvek('span', m.nazev);
      span.append(prvek('small', m.popis));
      b.append(prvek('span', m.vlajka), span);
      b.onclick = () => spust(m);
      obsah.append(b);
    }
    if (api.bod) {
      const b = prvek('button', 'Zpět na bod vybraný na glóbu');
      b.onclick = () => spust(prvniMisto);
      obsah.append(b);
    }
    obsah.append(prvek('p', 'Chceš jinam? Vrať se na glóbus, podrž prst na mapě a zvol „Přistát tady“.'));
    ui.otevri('Kam poletíme?', obsah);
  }
  function informace(pomoc) {
    const obsah = document.createElement('div');
    function radek(n, text) {
      const p = prvek('p', text);
      p.prepend(prvek('strong', n + '  '));
      obsah.append(p);
    }
    if (pomoc) {
      radek('Rozhlédni se', 'Táhni prstem nebo myší po obloze. Tlačítkem Pohled se podíváš očima cestovatele.');
      radek('Projdi se', 'Použij kolečko vlevo, šipky nebo WASD. Přidrž Shift nebo posuň kolečko až na okraj pro běh. Mezerou skočíš.');
      radek('Vzlétnout a přistát', 'Zapni jetpack tlačítkem nebo klávesou J. Drž šipku výš nebo E pro stoupání, dolů nebo Q pro klesání. Nad vodou jetpack zůstane zapnutý.');
      radek('Na výpravě', 'V mění pohled, B přiblíží okolí a F uloží obrázek do deníku v pasu. Klepni na název místa pro další výpravy.');
      radek('Rozsah mapy', 'Z každého místa prozkoumáš čtverec o straně dvou kilometrů. Na okraji se otoč.');
      const reset = prvek('button', 'Znovu na místo přistání');
      reset.onclick = () => spust(lokalita);
      obsah.append(reset);
    } else {
      const online = lokalita.id === 'online';
      const [x, y] = doMapy(data.origin, fyzika.p.x, fyzika.p.z);
      radek('Tady jsi', y.toFixed(5) + '°, ' + x.toFixed(5) + '° · přibližně ' + Math.round(fyzika.p.y + data.waterLevel) + ' m n. m.');
      const pod = fyzika.p;
      const i = Math.round(pod.x / data.step) + data.size * Math.round(pod.z / data.step) + (data.size ** 2 - 1) / 2;
      const dum = data.domy.find((b) => pod.x >= b.x0 && pod.x <= b.x1 && pod.z >= b.z0 && pod.z <= b.z1 && uvnitr(b.p, pod.x, pod.z));
      const povrch = { 10: 'stromy', 20: 'keře', 30: 'tráva', 40: 'pole', 50: 'zástavba', 60: 'písek nebo skála',
        70: 'sníh nebo led', 80: 'voda', 90: 'mokřad', 95: 'mangrovy', 100: 'mechy a lišejníky', 101: 'pláž' };
      if (dum) radek('Pod tebou je dům.', 'Půdorys máme z mapy. ' + (dum.vyskaOSM ? 'V mapě je zapsaná výška ' + dum.vyskaOSM + ' m.' : 'Výška domu je odhad.'));
      else if (povrch[data.kod[i]]) radek('Přímo pod tebou', 'Nejbližší bod mapy má označení „' + povrch[data.kod[i]] + '“. Poloha se může o několik metrů lišit.');
      radek('Z mapy', 'Výšku kopců známe z výškových dlaždic. ' + (online ? 'V tomto náhledu mohou některé údaje chybět.' : 'Břeh, cesty a půdorysy domů určuje mapa. Družice ukazují, kde rostou lesy.') +
        ' Ve výřezu je ' + data.budovy + ' staveb a ' + data.cesty + ' cest.');
      radek('Hra doplnila', 'Barvy, okna a střechy domů, polohu jednotlivých stromů, vlny a oblohu. Lodě, slunečníky, rybářské sítě a ptáci jsou herní kulisy. Chybějící výšky budov a šířky cest odhadujeme.' +
        (lokalita.id === 'rio' ? ' Lanovka má skutečnou trasu, pohyb kabin je vymyšlený.' : ''));
      if (online) radek('Živý výřez', 'Načteno ' + data.meta.vectorLoaded + ' z ' + data.meta.vectorTiles + ' mapových dlaždic. ' + (data.meta.limited ? 'Podrobnosti jsme omezili podle výkonu.' : ''));
      obsah.append(prvek('small', 'Mapzen Terrain Tiles · USGS / NOAA · ' + (online ? 'OpenFreeMap © OpenMapTiles · ' : '') +
        '© OpenStreetMap contributors (ODbL 1.0) · openstreetmap.org/copyright' + (online ? '' :
          ' · © ESA WorldCover project 2021 v200 (CC BY 4.0) / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium.')));
      if (api.odkazy) {
        const a = prvek('a', 'Zdroje a licence ↗');
        a.href = 'https://github.com/Garon92/svet/blob/main/' + (online ? 'docs/planeta-online.md' : 'data/planeta/README.md');
        a.target = '_blank'; a.rel = 'noopener';
        obsah.append(a);
      }
      if (!online) {
        const a = prvek('a', 'Stáhnout mapová data');
        a.href = soubor('../../data/planeta/' + lokalita.id + '.json');
        a.download = lokalita.id + '.json';
        obsah.append(a);
      }
      const m = merit;
      obsah.append(prvek('p', `${m.fps} FPS · ${m.volani} volání · ${m.hotovo}/${m.celkem} dílů · ${m.dlouhe} snímků nad 50 ms · ${m.startMs} ms do prvního snímku`));
    }
    ui.otevri(pomoc ? 'Jak se hraje?' : 'Co víme z mapy?', obsah);
  }
  async function vyfot() {
    if (ulozeni) return;
    ulozeni = true;
    const misto = lokalita.nazev;
    const bod = doMapy(data.origin, fyzika.p.x, fyzika.p.z);
    try {
      grafika.render(scena, kamera);
      const c = document.createElement('canvas'), pomer = Math.min(1, 1024 / Math.max(ui.platno.width, ui.platno.height));
      c.width = Math.round(ui.platno.width * pomer); c.height = Math.round(ui.platno.height * pomer);
      const g = c.getContext('2d');
      g.drawImage(ui.platno, 0, 0, c.width, c.height);
      g.fillStyle = '#0a213bcc'; g.fillRect(0, c.height - 22, c.width, 22);
      g.font = '12px system-ui'; g.fillStyle = '#fff';
      g.fillText('Živá planeta  ·  © OpenStreetMap contributors  ·  ODbL  ·  Mapzen  ·  ' +
        (lokalita.id === 'online' ? 'OpenFreeMap © OpenMapTiles' : 'ESA WorldCover 2021'), 8, c.height - 7, c.width - 16);
      const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', .88));
      if (!await api.denik.snimekPlanety(misto, bod, blob)) throw new Error();
      if (!signal.aborted) ui.rekni('Fotka je v deníku v cestovatelském pasu.');
    } catch { if (!signal.aborted) ui.rekni('Fotku se nepodařilo uložit. Zkontroluj volné místo.'); }
    finally { ulozeni = false; }
  }
  function akce(j, dx, dy) {
    if (j === 'zpet') return d.close();
    if (j === 'mista') return nabidka();
    if (!pripraveno) return;
    if (j === 'pomoc' || j === 'info') return informace(j === 'pomoc');
    uvod = 0;
    const p = fyzika.p;
    if (j === 'raketa') fyzika.jetpack();
    if (j === 'nahoru') fyzika.skok();
    if (j === 'oci') { prvni = !prvni; dalekohled = false; }
    if (j === 'dalekohled') dalekohled = !dalekohled;
    if (j === 'fotka') vyfot();
    if (j === 'rozhled') {
      const k = dalekohled ? .0011 : .0046;
      p.smer += dx * k;
      p.sklon = omez(p.sklon - dy * k, -1.42, 1.24);
    }
    ui.platno.focus({ preventScroll: true });
  }

  const pocatek = new T.Vector3();
  function krok(t) {
    if (!pripraveno || !d.open) return;
    snimek = requestAnimationFrame(krok);
    if (ui.pauza()) { posledni = okno = t; pocet = 0; ui.uvolni(); return; }
    const rozdil = t - posledni;
    if (api.uspora && rozdil < 31) return;
    const dt = omez(rozdil / 1000, .001, .08);
    posledni = t;
    const vstup = ui.vstup();
    uvod = vstup.some(Boolean) ? 0 : Math.max(0, uvod - dt);
    fyzika.krok(dt, ...vstup);
    const { p, zem } = fyzika;
    const { model } = postava;
    const pristani = (uvod / 3.2) ** 3;
    const y = p.y + pristani * 140;
    model.visible = !prvni && !dalekohled;
    model.position.set(p.x, y + .043, p.z);
    model.rotation.y = -p.smer;
    postava.krok(dt, p.rychlost, p.leti || pristani > .002, p.stoji && pristani < .002, p.vy);
    const fov = dalekohled ? 16 : 60;
    if (kamera.fov !== fov) { kamera.fov = fov; kamera.updateProjectionMatrix(); }
    const uhel = p.sklon - pristani * .54;
    kamera.rotation.set(uhel, -p.smer, 0, 'YXZ');
    kamera.position.set(p.x, y + 1.38, p.z);
    if (model.visible) {
      const vzdalenost = (kamera.aspect < .75 ? 6.7 : 5.3) + (p.leti ? 1.1 : 0) + 32 * pristani;
      const cos = Math.cos(uhel);
      let i = 0;
      // Zkrať rameno kamery před zdí nebo svahem.
      while (i < vzdalenost) {
        const r = Math.min(i + .23, vzdalenost);
        const x = p.x - Math.sin(p.smer) * r * cos, z = p.z + Math.cos(p.smer) * r * cos;
        const v = y + 1.38 - Math.sin(uhel) * r + .089 * r;
        if (v < zem(x, z) + .19) break;
        kamera.position.set(x, v, z);
        i = r;
      }
      if (i < .95) model.visible = false;
    }
    // Odečti stejný počátek od celé scény i kamery, fyzika dále pracuje v souřadnicích výřezu.
    pocatek.set(Math.round(p.x / DIL) * DIL, 0, Math.round(p.z / DIL) * DIL);
    scena.position.copy(pocatek).negate();
    svet.krok(model.position, kamera.position, dt, pocatek, p.vyska + pristani * 140);
    kamera.position.sub(pocatek);
    grafika.render(scena, kamera);
    if (!(snimky++ % 3)) {
      ui.ukaz(p, prvni, dalekohled);
      Object.assign(merit, { x: p.x, z: p.z, vyska: p.vyska, leti: p.leti, stoji: p.stoji, uvod, sirka: ui.platno.width, vyskaPlatna: ui.platno.height });
    }
    if (!merit.startMs) merit.startMs = Math.round(performance.now() - start);
    if (rozdil > 50) merit.dlouhe++;
    pocet++;
    if (t - okno >= 1000) {
      const { render, memory } = grafika.info;
      merit.fps = Math.round(pocet * 1000 / (t - okno));
      Object.assign(merit, { volani: render.calls, trojuhelniky: render.triangles, geometrie: memory.geometries,
        textury: memory.textures, pametMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null });
      [merit.hotovo, merit.celkem] = svet.stav();
      const nova = omez(meritko + (merit.fps < 26 ? -.12 : merit.fps > 53 ? .04 : 0), .58, 1);
      if (nova !== meritko) { meritko = nova; velikost(); }
      okno = t; pocet = 0;
    }
  }

  css.onload = () => {
    if (signal.aborted) return;
    try {
      grafika = new T.WebGLRenderer({ canvas: ui.platno, antialias: !uspora, alpha: false });
      grafika.shadowMap.enabled = !uspora;
      grafika.shadowMap.type = T.PCFShadowMap;
    } catch {
      return ui.chyba('Pro výpravu potřebuješ WebGL 2. Zkus jiné zařízení nebo se vrať na glóbus.');
    }
    window.addEventListener('resize', velikost, { signal });
    ui.platno.addEventListener('webglcontextlost', () => chyba('Grafika se zastavila. Vrať se na glóbus a zkus to znovu.'), { signal });
    spust(prvniMisto);
  };
  css.onerror = () => { d.close(); api.chyba(); };
  document.body.append(d);
  d.showModal();
  document.head.append(css);
}
