// Kontrola webu v prohlížeči bez okna (spouští ji GitHub Actions před každým nasazením):
// glóbus se vykreslí, v konzoli nejsou chyby z našeho kódu, funguje Česko, hledání, kvíz a tisk.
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
const krok = (text) => console.log(`• ${text}`);
function ocekavej(podminka, text) {
  if (!podminka) throw new Error(`Neprošlo: ${text}`);
}

(async () => {
  await new Promise((ok) => server.listen(PORT, ok));
  // Na serverech bez grafiky kreslí WebGL softwarově (SwiftShader).
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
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
    await page.goto(`${ADRESA}/#pohled=2.5/48/15`);
    await page.waitForFunction(() => window.globus?.map?.isStyleLoaded()
      && window.globus.map.queryRenderedFeatures({ layers: ['staty-popisky-1'] }).length > 0, null, { timeout: 90_000 });
    const popisky = await page.evaluate(() => window.globus.map.queryRenderedFeatures({ layers: ['staty-popisky-1', 'staty-popisky-2'] }).map((f) => f.properties.name));
    ocekavej(popisky.some((n) => ['Německo', 'Francie', 'Polsko', 'Itálie', 'Česko', 'Rakousko'].includes(n)), `české názvy států na glóbu (${popisky.slice(0, 8).join(', ')})`);

    krok('Česko po přiblížení');
    await page.evaluate(() => window.globus.map.jumpTo({ center: [15.45, 49.8], zoom: 6.5 }));
    await page.waitForFunction(() => window.globus.map.querySourceFeatures('cz-kraje').length > 0, null, { timeout: 60_000 });

    krok('hledání');
    await page.fill('#hledat', 'sněžka');
    await page.waitForSelector('#vysledky li[role="option"]', { timeout: 30_000 });
    ocekavej((await page.textContent('#vysledky')).includes('Sněžka'), 'hledání najde Sněžku');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#info:not([hidden]) h2', { timeout: 10_000 });

    krok('karta státu');
    await page.evaluate(() => {
      const m = window.globus.map;
      const f = m.queryRenderedFeatures({ layers: ['stat-vyber-plocha'] }).find((x) => x.id === 'CZE');
      if (f) m.fire('click', { point: m.project([15.0, 49.4]), lngLat: { lng: 15.0, lat: 49.4 }, originalEvent: {} });
    });

    krok('kvíz');
    await page.click('#kviz-tlacitko');
    await page.waitForSelector('#kviz:not([hidden]) .tlacitko-start', { timeout: 30_000 });
    await page.click('#kviz .tlacitko-start');
    await page.waitForSelector('#kviz .kviz-hlava', { timeout: 30_000 });
    await page.click('#kviz > .zavrit');

    krok('tisk');
    await page.click('#tisk-tlacitko');
    await page.waitForFunction(() => /popis|Slepá mapa|nic takového/.test(document.querySelector('#tisk-stav').textContent), null, { timeout: 60_000 });
    await page.keyboard.press('Escape');

    krok('živá Země');
    await page.evaluate(() => document.getElementById('vrstva-noc').click());
    await page.waitForFunction(() => window.globus.map.querySourceFeatures('noc').length > 0, null, { timeout: 30_000 });

    ocekavej(chyby.length === 0, `bez chyb v konzoli:\n${chyby.join('\n')}`);
    console.log('Vše v pořádku ✔');
  } catch (e) {
    console.error(e.message);
    if (chyby.length) console.error(chyby.join('\n'));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
})();
