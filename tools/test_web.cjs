// Kontrola webu v prohlížeči bez okna (spouští ji GitHub Actions před každým nasazením):
// glóbus se vykreslí, v konzoli nejsou chyby z našeho kódu a fungují hlavní části webu – Česko, hledání,
// karta státu, porovnání velikosti, měření, výpravy, pas, kvízy (i fotokvíz a rekordy), výzva, tisk,
// stroj času, odkazy na stát a výpravu a soubory pro aplikaci do zařízení.
// Lokálně:  npm i playwright && npx playwright install chromium && node tools/test_web.cjs
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const PORT = 8765;
const ADRESA = `http://localhost:${PORT}`;
const TYPY = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.pbf': 'application/x-protobuf',
  '.webmanifest': 'application/manifest+json',
};

const server = http.createServer((req, res) => {
  const cesta = decodeURIComponent(req.url.split('?')[0]);
  const soubor = path.join(ROOT, cesta === '/' ? 'index.html' : cesta);
  if (!soubor.startsWith(ROOT) || !fs.existsSync(soubor) || fs.statSync(soubor).isDirectory()) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, { 'Content-Type': TYPY[path.extname(soubor)] || 'application/octet-stream' });
  fs.createReadStream(soubor).pipe(res);
});

const chyby = [];
let posledni = Date.now();
const krok = (text) => {
  const ted = Date.now();
  console.log(`  (${((ted - posledni) / 1000).toFixed(1)} s)\n• ${text}`);
  posledni = ted;
};
function ocekavej(podminka, text) {
  if (!podminka) throw new Error(`Neprošlo: ${text}`);
}

// Klik na tlačítko v panelu přímo v DOM: Playwright by jinak čekal na „stabilní“ prvek, a to pod softwarovou
// grafikou při kreslení velkých ploch trvá desítky sekund.
async function klikni(page, selektor, timeout = 15_000) {
  await page.waitForSelector(selektor, { timeout });
  await page.$eval(selektor, (el) => el.click());
}

// Stačí počkat na HTML – na vykreslený glóbus čeká test sám (událost „load“ se pod softwarovou grafikou zdrží).
const OTEVRI = { waitUntil: 'domcontentloaded', timeout: 90_000 };

// Počká, až mapa doběhne (dlaždice načtené, nic se nepřekresluje) – pod softwarovou grafikou to chvíli trvá.
const cekejNaKlid = (page) => page.evaluate(() => new Promise((ok) => {
  const m = window.globus.map;
  if (m.loaded() && !m.isMoving()) return ok();
  const t = setTimeout(ok, 60_000);
  m.once('idle', () => { clearTimeout(t); ok(); });
}));

// Kliknutí do mapy na zeměpisné souřadnice (jako by kliklo dítě).
const klikNaMapu = (page, lng, lat) => page.evaluate(([x, y]) => {
  const m = window.globus.map;
  m.fire('click', { point: m.project([x, y]), lngLat: { lng: x, lat: y }, originalEvent: {} });
}, [lng, lat]);

// Počká, až se glóbus načte (styl hotový a na mapě jsou popisky států).
const cekejNaGlobus = (page) => page.waitForFunction(() => window.globus?.map?.isStyleLoaded()
  && window.globus.map.queryRenderedFeatures({ layers: ['staty-popisky-1'] }).length > 0, null, { timeout: 90_000 });

// Kolik prvků je teď ve zdroji GeoJSON (getData je asynchronní, proto vlastní smyčka).
async function cekejNaData(page, zdroj, minimum = 1, timeout = 15_000) {
  const konec = Date.now() + timeout;
  for (;;) {
    const n = await page.evaluate(async (id) => (await window.globus.map.getSource(id)?.getData())?.features?.length ?? 0, zdroj);
    if (n >= minimum) return n;
    if (Date.now() > konec) throw new Error(`Neprošlo: data ve zdroji ${zdroj} (${n} prvků)`);
    await page.waitForTimeout(250);
  }
}

(async () => {
  await new Promise((ok) => server.listen(PORT, ok));
  // Na serverech bez grafiky kreslí WebGL softwarově (SwiftShader).
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  // Omezený pohyb = přelety mapy proběhnou hned (softwarová grafika by jinak každý přelet kreslila desítky sekund).
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(60_000);
  page.on('pageerror', (e) => chyby.push(`chyba skriptu: ${e.message}`));
  page.on('console', (m) => {
    // Chyby cizích serverů (dlaždice, Wikipedie…) nás nezajímají – jen naše soubory.
    const url = m.location()?.url || '';
    if (m.type() === 'error' && (url.startsWith(ADRESA) || !url)) chyby.push(`konzole: ${m.text()} (${url})`);
  });
  page.on('response', (r) => {
    if (r.url().startsWith(ADRESA) && r.status() >= 400) chyby.push(`HTTP ${r.status()}: ${r.url()}`);
  });
  try {
    krok('načtení glóbu');
    await page.goto(`${ADRESA}/#pohled=2.5/48/15`, OTEVRI);
    await cekejNaGlobus(page);
    const popisky = await page.evaluate(() => window.globus.map.queryRenderedFeatures({ layers: ['staty-popisky-1', 'staty-popisky-2'] }).map((f) => f.properties.name));
    ocekavej(popisky.some((n) => ['Německo', 'Francie', 'Polsko', 'Itálie', 'Česko', 'Rakousko'].includes(n)), `české názvy států na glóbu (${popisky.slice(0, 8).join(', ')})`);
    const chybi = await page.evaluate(() => ['biomy-plochy', 'pasy-plochy', 'rekordy-ikony', 'slunce', 'mereni-cara', 'porovnani-plocha', 'kviz-pomoc-cara']
      .filter((id) => !window.globus.map.getLayer(id)));
    ocekavej(chybi.length === 0, `vrstvy krajin, pásů, rekordů, měření a porovnání (chybí: ${chybi.join(', ')})`);

    krok('Česko po přiblížení');
    await page.evaluate(() => window.globus.map.jumpTo({ center: [15.45, 49.8], zoom: 6.5 }));
    await page.waitForFunction(() => window.globus.map.querySourceFeatures('cz-kraje').length > 0, null, { timeout: 60_000 });

    krok('hledání');
    await page.fill('#hledat', 'sněžka');
    await page.waitForSelector('#vysledky li[role="option"]', { timeout: 30_000 });
    ocekavej((await page.textContent('#vysledky')).includes('Sněžka'), 'hledání najde Sněžku');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#info:not([hidden]) h2', { timeout: 10_000 });

    krok('karta státu a porovnání velikosti');
    await page.fill('#hledat', 'francie');
    await page.waitForSelector('#vysledky li[role="option"]', { timeout: 30_000 });
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('#info:not([hidden]) h2')?.textContent.includes('Francie'), null, { timeout: 15_000 });
    await klikni(page, '#info button:has-text("Porovnat velikost")');
    await page.waitForSelector('#porovnani-lista:not([hidden])', { timeout: 15_000 });
    await cekejNaData(page, 'porovnani');
    await klikni(page, '#porovnani-zrusit');
    ocekavej(await page.isHidden('#porovnani-lista'), 'zrušení porovnání schová lištu');

    krok('měření vzdálenosti');
    await klikni(page, '#mereni-tlacitko');
    await klikNaMapu(page, 14.42, 50.09); // Praha
    await klikNaMapu(page, 2.35, 48.86); // Paříž
    await page.waitForFunction(() => /\d km/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''), null, { timeout: 10_000 });
    const km = await page.evaluate(() => +document.querySelector('#info h2').textContent.replace(/\D/g, ''));
    ocekavej(km > 850 && km < 910, `Praha – Paříž asi 880 km (vyšlo ${km})`);
    await cekejNaData(page, 'mereni', 3);
    await klikni(page, '#info button:has-text("Ukončit měření")');
    ocekavej(await page.isHidden('#info'), 'ukončení měření zavře kartu');

    krok('výprava s průvodcem');
    await klikni(page, '#vypravy-tlacitko');
    await page.waitForSelector('#vyprava:not([hidden]) .vyprava-karta', { timeout: 10_000 });
    const vypravy = await page.$$eval('#vyprava .vyprava-karta', (b) => b.length);
    ocekavej(vypravy >= 5, `nabídka výprav (${vypravy})`);
    await klikni(page, '#vyprava .vyprava-karta');
    for (let i = 0; i < 25; i++) {
      const tlacitko = await page.waitForSelector('#vyprava .vyprava-ovladani .tlacitko-start', { timeout: 10_000 });
      const text = await tlacitko.textContent();
      await tlacitko.evaluate((el) => el.click());
      if (text.includes('Dokončit')) break;
    }
    await page.waitForFunction(() => /Další výprava/.test(document.querySelector('#vyprava').textContent), null, { timeout: 10_000 });
    await klikni(page, '#vyprava .zavrit');

    krok('cestovatelský pas');
    await klikni(page, '#pas-tlacitko');
    await page.waitForSelector('dialog#pas[open] .pas-odznak', { timeout: 10_000 });
    const pas = await page.evaluate(() => ({
      razitka: document.querySelectorAll('#pas .pas-razitko:not(.prazdne)').length,
      odznaky: document.querySelectorAll('#pas .pas-odznak.ziskany').length,
    }));
    ocekavej(pas.razitka >= 1 && pas.odznaky >= 2, `razítko za Francii a odznaky za první stát a výpravu (${pas.razitka} razítek, ${pas.odznaky} odznaků)`);
    await klikni(page, '#pas .zavrit');

    krok('kvíz');
    await klikni(page, '#kviz-tlacitko');
    await page.waitForSelector('#kviz:not([hidden]) .tlacitko-start', { timeout: 30_000 });
    await klikni(page, '#kviz .tlacitko-start');
    await page.waitForSelector('#kviz .kviz-hlava', { timeout: 30_000 });
    await klikni(page, '#kviz > .zavrit');

    let vyzva = null;
    for (const [tema, kde] of [['Přírodní krajiny', false], ['Fotokvíz', true], ['Rekordy Země', true], ['Rekordy Česka', true]]) {
      krok(`kvíz: ${tema}`);
      await klikni(page, '#kviz-tlacitko');
      await klikni(page, `#kviz .kviz-volba:has-text("${tema}")`, 30_000);
      await page.waitForSelector('#kviz .tlacitko-start:has-text("Začít kvíz")', { timeout: 30_000 });
      await klikni(page, '#kviz .tlacitko-start');
      await page.waitForSelector('#kviz .kviz-hlava', { timeout: 30_000 });
      if (tema === 'Fotokvíz') ocekavej(await page.getAttribute('#kviz .kviz-foto', 'src'), 'fotka ve fotokvízu');
      if (kde) {
        // Klik přesně na cíl = trefa.
        const [x, y] = await page.evaluate(() => window.globus.kviz.cil.body[0]);
        await klikNaMapu(page, x, y);
        await page.waitForSelector('#kviz .kviz-ok', { timeout: 10_000 });
        await cekejNaData(page, 'kviz-pomoc');
      } else {
        ocekavej(await page.evaluate(() => window.globus.map.getLayoutProperty('biomy-plochy', 'visibility') === 'visible'), 'krajiny jsou při kvízu vidět');
      }
      vyzva = await page.evaluate(() => {
        const k = window.globus.kviz;
        return { t: k.nastaveni.tema, r: k.rezim, k: k.otazky.map((p) => p.klic), b: 7, z: k.otazky.length };
      });
      await klikni(page, '#kviz > .zavrit');
      await cekejNaKlid(page);
    }

    krok('tisk');
    await klikni(page, '#tisk-tlacitko');
    await page.waitForFunction(() => /popis|Slepá mapa|nic takového/.test(document.querySelector('#tisk-stav').textContent), null, { timeout: 60_000 });
    await page.keyboard.press('Escape');

    krok('živá Země a stroj času');
    await page.evaluate(() => document.getElementById('vrstva-noc').click());
    await page.waitForFunction(() => window.globus.map.querySourceFeatures('noc').length > 0, null, { timeout: 30_000 });
    await page.waitForSelector('#cas-panel:not([hidden])', { timeout: 10_000 });
    await klikni(page, '#cas-panel [data-den="171"]');
    const leto = await page.textContent('#cas-info');
    ocekavej(/severní polokouli je léto/.test(leto) && /obratníkem Raka/.test(leto), `stroj času v létě (${leto})`);
    await klikni(page, '#cas-zavrit');

    krok('aplikace do zařízení');
    const pwa = await page.evaluate(async () => {
      const man = await (await fetch('manifest.webmanifest')).json();
      const ikony = await Promise.all(man.icons.map(async (i) => (await fetch(i.src)).ok));
      const sw = await (await fetch('sw.js')).text();
      return { ikony: ikony.filter(Boolean).length, vsech: ikony.length, verze: /const VERZE = '([^']+)'/.exec(sw)?.[1] };
    });
    ocekavej(pwa.vsech >= 3 && pwa.ikony === pwa.vsech && pwa.verze, `manifest, ikony a service worker (${JSON.stringify(pwa)})`);

    krok('odkaz s výzvou pro kamaráda');
    const token = Buffer.from(JSON.stringify(vyzva)).toString('base64url');
    await page.goto(`${ADRESA}/?vyzva=${token}#pohled=2.5/48/15`, OTEVRI);
    await page.waitForSelector('#kviz:not([hidden]) .tlacitko-start:has-text("Přijmout výzvu")', { timeout: 90_000 });
    await klikni(page, '#kviz .tlacitko-start');
    await page.waitForSelector('#kviz .kviz-hlava', { timeout: 30_000 });
    const stejne = await page.evaluate((k) => JSON.stringify(window.globus.kviz.otazky.map((p) => p.klic)) === JSON.stringify(k), vyzva.k);
    ocekavej(stejne, 'výzva má stejné otázky jako kamarád');
    await klikni(page, '#kviz > .zavrit');

    krok('odkaz na stát a na výpravu');
    await page.goto(`${ADRESA}/?stat=FRA#pohled=2.5/48/15`, OTEVRI);
    await page.waitForFunction(() => document.querySelector('#info:not([hidden]) h2')?.textContent.includes('Francie'), null, { timeout: 90_000 });
    await page.goto(`${ADRESA}/?vyprava=vltava#pohled=2.5/48/15`, OTEVRI);
    await page.waitForSelector('#vyprava:not([hidden]) .vyprava-krok-text', { timeout: 90_000 });
    // V Praze se Vltava zvýrazní podrobnou českou řekou (ne hrubou světovou čarou).
    await page.evaluate(() => { const v = window.globus.vypravy; v.krok = 5; v.ukazKrok(); });
    await page.waitForFunction(() => window.globus.vypravy.zvyraznene.some(([z]) => z === 'cz-reky'), null, { timeout: 60_000, polling: 500 });

    ocekavej(chyby.length === 0, `bez chyb v konzoli:\n${chyby.join('\n')}`);
    console.log('Vše v pořádku ✔');
  } catch (e) {
    console.error(e.message);
    if (chyby.length) console.error(chyby.join('\n'));
    await page.screenshot({ path: path.join(require('os').tmpdir(), 'globus-test.png') }).catch(() => {});
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
})();
