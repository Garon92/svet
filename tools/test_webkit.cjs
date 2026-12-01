// Krátká kontrola ve WebKitu – jádru Safari, ve kterém běží glóbus na iPadu a iPhonu. Hlídá hlavně chyby ve skriptech,
// které by se v Chromu neukázaly (jiná podpora JavaScriptu a CSS), a že jde ovládat to hlavní: hledání, karta státu,
// nápověda, hry a kvíz. Na GitHubu běží po hlavním testu (tools/test_web.cjs).
// Lokálně:  npm i playwright && npx playwright install webkit && PORT=8768 node tools/test_webkit.cjs
const http = require('http');
const fs = require('fs');
const path = require('path');
const { webkit, devices } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT) || 8766;
const ADRESA = `http://localhost:${PORT}`;
const TYPY = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.pbf': 'application/x-protobuf', '.webmanifest': 'application/manifest+json',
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
async function klikni(page, selektor, timeout = 15_000) {
  await page.waitForSelector(selektor, { timeout });
  await page.$eval(selektor, (el) => el.click());
}

(async () => {
  await new Promise((ok) => server.listen(PORT, ok));
  const browser = await webkit.launch();
  let page;
  try {
    const context = await browser.newContext({ ...devices['iPad Pro 11'], locale: 'cs-CZ', timezoneId: 'Europe/Prague' });
    // Průvodce pro nového návštěvníka zkouší test v Chromiu – tady by jen překážel.
    await context.addInitScript(() => { try { localStorage.setItem('globus-pruvodce', '1'); } catch { /* soukromé okno */ } });
    page = await context.newPage();
    page.on('pageerror', (e) => chyby.push(`chyba ve skriptu: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      const text = m.text();
      // Výpadky cizích služeb (dlaždice, Wikipedie) a chybějící WebGL v prohlížeči bez okna nejsou chyba webu.
      // „Button failed to load … placard“ hlásí sám WebKit u ikon přehrávače zvuku – není to chyba webu.
      if (/https?:\/\/(?!localhost)|WebGL|webgl|Failed to load resource|AJAXError|Button failed to load/i.test(text)) return;
      chyby.push(`konzole: ${text}`);
    });

    krok('načtení ve WebKitu (iPad)');
    await page.goto(ADRESA, { waitUntil: 'domcontentloaded', timeout: 90_000 });
    await page.waitForFunction(() => window.globus?.kviz && window.globus?.pas, null, { timeout: 90_000 });
    const mapa = await page.evaluate(() => !!window.globus.map);
    if (!mapa) {
      // WebKit bez okna na Linuxu někdy nemá WebGL – pak se kontroluje jen, že skripty běží a web to řekne.
      console.log('  (WebKit tu nemá WebGL – kontroluji jen skripty a ovládání bez glóbu)');
      ocekavej(await page.$('.chyba-webgl'), 'bez WebGL se ukáže vysvětlení');
    } else {
      await page.waitForFunction(() => window.globus.map.isStyleLoaded(), null, { timeout: 120_000 });
      await page.waitForFunction(() => Object.keys(window.globus.pas.api.info()).length > 150, null, { timeout: 60_000 });

      krok('hledání a karta státu');
      await page.fill('#hledat', 'francie');
      await page.waitForFunction(() => document.querySelector('#vysledky')?.textContent.includes('Francie'), null, { timeout: 30_000 });
      await page.keyboard.press('Enter');
      await page.waitForSelector('#info:not([hidden]) .fakta', { timeout: 30_000 });
      const karta = await page.textContent('#info');
      ocekavej(karta.includes('Paříž') && karta.includes('Hustota zalidnění'), 'karta Francie s hlavním městem a hustotou');
      ocekavej(!/\bnull\b|undefined/.test(karta), 'v kartě není „null“ ani „undefined“');
      await klikni(page, '#info .zavrit');

      krok('hledání obce (Čelákovice)');
      await page.fill('#hledat', 'Čelákovice.');
      await page.waitForFunction(() => window.globus.hledani?.radky?.find((r) => r.typ === 'polozka')?.e.name === 'Čelákovice', null, { timeout: 30_000 });
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => /Čelákovice/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''), null, { timeout: 30_000 });
      ocekavej(/Praha-východ/.test(await page.textContent('#info .fakta')), 'karta Čelákovic s okresem');
      await klikni(page, '#info .zavrit');

      krok('kvíz');
      await klikni(page, '#kviz-tlacitko');
      await page.waitForSelector('#kviz:not([hidden]) .kviz-volba', { timeout: 30_000 });
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => document.querySelector('#kviz').hidden, null, { timeout: 10_000 });

      krok('Souboj o mapu: rychlá hra, tah a otázka');
      const souboj = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
        const s = window.globus.souboj || await window.globus.nactiSouboj(); // modul se načítá až při prvním otevření
        Object.assign(s.nastaveni, { hlavni: 'nahodne', tempo: 'rychle' });
        s.otevri();
        document.querySelector('#souboj .souboj-rychla')?.click();
        const naTahu = () => s.hra?.faze === 'tah' && !s.hra.hraci[s.hra.naTahu].pc && document.querySelector('#souboj .souboj-moznosti .stitek');
        for (let i = 0; i < 500 && !naTahu(); i++) await cekej(50);
        const v = { tah: !!naTahu(), mapa: s.hra?.mapa, hradu: document.querySelectorAll('.souboj-hrad').length };
        document.querySelector('#souboj .souboj-moznosti .stitek')?.click();
        for (let i = 0; i < 100 && !s.otazkaTed; i++) await cekej(50);
        v.otazka = !!s.otazkaTed;
        s.zavri({ ulozit: false });
        return v;
      });
      ocekavej(souboj.tah && souboj.otazka && souboj.mapa === 'cesko' && souboj.hradu === 2, `Souboj: rychlá hra začne a tah položí otázku (${JSON.stringify(souboj)})`);
    }

    krok('nápověda a nastavení');
    await klikni(page, '#napoveda-tlacitko');
    await page.waitForSelector('#napoveda[open] .napoveda-nastaveni', { timeout: 15_000 });
    await page.$eval('#napoveda .napoveda-prepinac:has(input) input', (el) => el.click());
    await page.evaluate(() => document.querySelector('#napoveda').close());

    krok('hry: pexeso');
    await klikni(page, '#hry-tlacitko');
    await page.waitForSelector('#hry[open]', { timeout: 15_000 });
    await page.evaluate(() => window.globus.hry.otevri('pexeso'));
    await klikni(page, '#hry .tlacitko-start');
    await page.waitForSelector('#hry .pexeso-karta', { timeout: 15_000 });
    await page.$$eval('#hry .pexeso-karta', (k) => { k[0].click(); k[1].click(); });
    await page.waitForTimeout(300);
    ocekavej(await page.$('#hry .pexeso-karta.otocena'), 'kartička pexesa se otočí');
    await page.evaluate(() => document.querySelector('#hry').close());

    krok('pas');
    await klikni(page, '#pas-tlacitko');
    await page.waitForSelector('#pas[open] .pas-odznak', { timeout: 15_000 });
    await page.evaluate(() => document.querySelector('#pas').close());

    krok('iPad: nic nepřetéká a panely jsou celé na obrazovce');
    const rozlozeni = await page.evaluate(() => {
      const vid = (el) => { const st = getComputedStyle(el); const r = el.getBoundingClientRect(); return st.display !== 'none' && st.visibility !== 'hidden' && r.width > 0 && !el.closest('[hidden]'); };
      const mimo = [...document.querySelectorAll('.panel, dialog[open]')].filter(vid).filter((el) => {
        const r = el.getBoundingClientRect();
        return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1;
      }).map((el) => el.id || el.className);
      return { pretekani: document.documentElement.scrollWidth > innerWidth + 1, mimo };
    });
    ocekavej(!rozlozeni.pretekani && !rozlozeni.mimo.length, `rozložení na iPadu: ${JSON.stringify(rozlozeni)}`);
    if (mapa) {
      krok('vesmír na iPadu: tlačítkem ＋ až k přistání na Zemi');
      await page.evaluate(async () => (await window.globus.nactiVesmir()).otevri({ od: 'zeme', polomer: 150 }));
      await page.waitForFunction(() => window.globus.vesmir.otevreno && window.globus.vesmir.ukazatele.has('zeme'), null, { timeout: 30_000, polling: 250 });
      await page.waitForTimeout(1600);
      for (let i = 0; i < 12 && (await page.evaluate(() => window.globus.vesmir.otevreno)); i++) {
        await page.$eval('#vesmir .vesmir-zoom-tlacitko[aria-label="Přiblížit"]', (b) => b.click());
        await page.waitForTimeout(500);
      }
      ocekavej(await page.evaluate(() => !window.globus.vesmir.otevreno && !document.body.classList.contains('ve-vesmiru')), 'tlačítkem ＋ se ve vesmíru přistane na Zemi');
    }

    await page.waitForTimeout(500);
    ocekavej(!chyby.length, `bez chyb ve skriptech:\n  ${chyby.join('\n  ')}`);
    console.log('WebKit: vše v pořádku ✔');
  } catch (e) {
    console.error(e.message);
    if (chyby.length) console.error(chyby.join('\n'));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
})();
