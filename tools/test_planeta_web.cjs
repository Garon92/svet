// Lokální server viz docs/vyvoj.md. Emulace dotyků nenahrazuje test na tabletu.
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const zaklad = process.env.PLANETA_URL || 'http://127.0.0.1:8000/';
  const dotyk = !!process.env.DOTYK;
  const browser = process.env.WEBKIT ? await webkit.launch() : await chromium.launch(process.platform === 'darwin'
    ? { channel: 'chromium', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] }
    : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: dotyk ? { width: 390, height: 844 } : { width: 1920, height: 1080 }, hasTouch: dotyk });
  const chyby = [];
  page.on('pageerror', (e) => chyby.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && /shader|THREE|WebGL/i.test(m.text())) chyby.push(m.text()); });
  const stav = () => page.locator('#zp').evaluate((d) => d.mereni);
  const klik = async (s) => dotyk ? page.tap(s) : page.click(s);
  const pripraveno = async (id) => {
    await page.waitForFunction((id) => {
      const m = document.querySelector('#zp')?.mereni;
      return m?.misto === id && m.uvod === 0 && m.celkem > 0 && m.celkem === m.hotovo && m.trojuhelniky > 200000;
    }, id, { timeout: 60000 });
    assert.ok(await page.locator('#zp').evaluate((d) => d.scrollWidth === d.clientWidth));
    console.log(await stav());
  };
  const navrat = async () => {
    await klik('.zp-horni .zp-zpet');
    await page.waitForSelector('#zp', { state: 'detached' });
    for (let i = 0; i < 10 && page.workers().some((w) => w.url().includes('planeta/svet.js')); i++) await page.waitForTimeout(100);
    assert.equal(page.workers().filter((w) => w.url().includes('planeta/svet.js')).length, 0);
    assert.ok(await page.evaluate(() => !!window.globus.map?.getCanvas()?.isConnected));
  };
  try {
    await page.goto(zaklad + '?akce=zivaPlaneta', { waitUntil: 'domcontentloaded' });
    await pripraveno('rio');
    const start = await stav();
    await klik('.zp-oci');
    await page.waitForSelector('.zp-oci[aria-pressed=true]');
    await klik('.zp-dalekohled');
    await page.waitForSelector('.zp-zoom');
    await klik('.zp-oci');
    await page.waitForSelector('.zp-oci[aria-pressed=false]');
    await klik('.zp-fotka');
    await page.waitForFunction(() => window.globus.denik.mista.some((m) => m.druh === 'planeta' && m.foto));
    assert.ok(await page.evaluate(async () => {
      const d = window.globus.denik, m = d.mista.at(-1), f = await d.fotka(m.id);
      return f.type === 'image/jpeg' && f.size > 2000 && window.globus.pas.d.staty.BRA === 1;
    }));
    await klik('.zp-nahoru');
    await page.waitForFunction(() => !document.querySelector('#zp').mereni.stoji);
    await page.waitForFunction(() => document.querySelector('#zp').mereni.stoji);
    await klik('.zp-raketa');
    await page.waitForFunction(() => document.querySelector('#zp').mereni.vyska >= 8);
    await klik('.zp-raketa');
    await page.waitForFunction(() => document.querySelector('#zp').mereni.stoji);
    await klik('.zp-info');
    assert.match(await page.locator('.zp-obsah').innerText(), /Hra doplnila/);
    await klik('.zp-konec');
    // Esc zavře kartu i několikrát po sobě a hra přitom běží dál.
    for (let i = 0; !dotyk && i < 4; i++) {
      await page.keyboard.press('KeyP');
      await page.waitForFunction(() => document.querySelector('.zp-okno')?.hidden === false);
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => document.querySelector('.zp-okno')?.hidden);
    }
    if (dotyk) {
      // Podržení virtuální páčky. Souběžně se dá pravým prstem zapnout jetpack.
      const r = await page.locator('.zp-palec').boundingBox();
      await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
      await page.mouse.down();
      await page.mouse.move(r.x + r.width / 2, r.y + 4);
      await page.waitForFunction(() => document.querySelector('#zp').mereni.x > -53);
      await page.mouse.up();
    } else {
      await page.keyboard.press('j');
      for (const k of ['e', 'Shift', 'w']) await page.keyboard.down(k);
      await page.waitForFunction(() => document.querySelector('#zp').mereni.x > 160, null, { timeout: 45000 });
      for (const k of ['w', 'Shift', 'e']) await page.keyboard.up(k);
      const let_ = await stav();
      console.log('Rychlý let', let_);
      assert.ok(let_.vyska > 0);
    }
    for (const id of ['kochi', 'naivasha', 'rio']) {
      await klik('.zp-misto');
      await klik('[data-vyprava=' + id + ']');
      await pripraveno(id);
    }
    assert.equal((await stav()).x, start.x);
    assert.equal((await stav()).z, start.z);
    await navrat();
    for (let i = 0; i < +(process.env.OPAKOVANI || 2); i++) {
      await page.evaluate(() => window.globus.ovladani.otevri('skupina:svet', { fokus: false }));
      await klik('.list-dlazdice[data-klic=zivaPlaneta]');
      await pripraveno('rio');
      await navrat();
    }
    await page.evaluate(() => {
      const map = window.globus.map;
      map.jumpTo({ center: [-43.16425, -22.955], zoom: 14, pitch: 0 });
      const c = map.getCanvasContainer(), r = c.getBoundingClientRect();
      const { x, y } = map.project([-43.16425, -22.955]);
      c.dispatchEvent(new MouseEvent('contextmenu', { clientX: Math.round(r.left + x), clientY: Math.round(r.top + y), bubbles: true }));
    });
    await klik('#info .tlacitko-start');
    await pripraveno('rio');
    const misto = await stav();
    assert.ok(Math.abs(misto.x) < 3 && Math.abs(misto.z) < 3);
    await navrat();
    assert.deepEqual(chyby, []);
    console.log('Živá planeta v pořádku.');
  } catch (e) {
    console.error(chyby, await page.locator('#zp').count() ? await stav() : 'Bez dialogu');
    await page.screenshot({ path: '/tmp/planeta-chyba.png' });
    throw e;
  } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
