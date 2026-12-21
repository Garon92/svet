// Počítá se skutečným serverem a dostupnou mapou. BEZ_GPU=1 otestuje variantu čistě ve WebGL 2.
// CESTA=1 přidá rychlý přelet do sousední oblasti a zpět se stejnou kamerou.
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const adresa = process.env.PLANETA_URL || 'http://127.0.0.1:8000/';
  const dotyk = !!process.env.DOTYK;
  const b = process.env.WEBKIT ? await webkit.launch() : await chromium.launch(process.platform === 'darwin'
    ? { channel: 'chromium', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] }
    : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const stranka = await b.newPage({ viewport: dotyk ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    hasTouch: dotyk, reducedMotion: 'reduce' });
  const chyby = [];
  stranka.on('pageerror', (e) => chyby.push(String(e)));
  stranka.on('console', (m) => { if (m.type() === 'error' && /shader|THREE|WebGL|WebGPU/i.test(m.text())) chyby.push(m.text()); });
  const klik = (s) => dotyk ? stranka.tap(s) : stranka.click(s);
  const cti = () => stranka.locator('#zp').evaluate((d) => d.mereni);
  const vypravy = ['rio', 'kochi', 'naivasha', 'pariz', 'giza', 'siva', 'everest'];
  const cekej = (id) => stranka.waitForFunction((id) => {
    const m = document.querySelector('#zp')?.mereni;
    return m?.vyprava === id && !m.uvod && m.celkem > 0 && m.celkem === m.hotovo;
  }, id, { timeout: 60000 });
  const kl = stranka.keyboard;
  const vys = async (cil) => {
    if (!(await cti()).leti) await klik('.zp-raketa');
    await kl.down('e');
    await stranka.waitForFunction((v) => document.querySelector('#zp').mereni.vyska >= v, cil);
    await kl.up('e');
  };
  try {
    if (process.env.BEZ_GPU) await stranka.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }));
    await stranka.goto(adresa + '?akce=zivaPlaneta', { waitUntil: 'domcontentloaded' });
    await cekej('rio');
    assert.equal(await stranka.innerText('.zp-podklady'), 'Mapa a odhady');
    await klik('.zp-podklady');
    assert.match(await stranka.innerText('.zp-jistota'),/150 m/);
    await klik('.zp-puvod');
    assert.ok((await cti()).puvod);
    assert.equal(await stranka.locator('.zp-legenda span').count(),3);
    await klik('.zp-legenda');
    assert.equal((await cti()).puvod, false);
    // Po kliknutí na mizející legendu musí hra dál přijímat klávesy.
    if (!dotyk) {
      await kl.press('m');
      assert.equal((await cti()).puvod,true);
      await kl.press('m');
      assert.equal((await cti()).puvod,false);
    }

    // Přímé klepnutí do krajiny i výběr středu záběru musí otevřít encyklopedii.
    await klik('.zp-svet');
    assert.match(await stranka.innerText('.zp-obsah'), /Jak to víme/);
    await klik('.zp-konec');
    for (const id of vypravy) {
      if (id !== 'rio') {
        await klik('.zp-misto');
        await klik('[data-vyprava=' + id + ']');
        await cekej(id);
      }
      if (id === 'rio' || id === 'siva') await vys(83);
      if (id === 'everest') {
        await klik('.zp-den');
        await klik('[data-hodina="18"]');
        await klik('.zp-potvrd');
        await stranka.waitForFunction(() => document.querySelector('#zp').mereni.hodina === 18);
      }
      await klik('.zp-poznej');
      const nadpis = await stranka.innerText('.zp-okno h2');
      if (id === 'pariz') assert.match(nadpis, /Eiffelova věž/);
      if (id === 'giza') assert.match(nadpis, /pyramida/);
      await klik('.zp-konec');
      await klik('.zp-fotka');
      await stranka.waitForFunction((id) => !!window.globus.pas.d.objev?.planetaFoto?.[id], id, { timeout: 12000 });
      const m = await cti();
      console.log(id, nadpis, m.fps, 'FPS', m.startMs, 'ms', m.zaloha ? 'přehled' : 'podrobná mapa');
    }
    assert.equal(await stranka.evaluate(() => window.globus.denik.mista.filter((m) => m.druh === 'planeta' && m.foto).length), vypravy.length);
    assert.ok(await stranka.evaluate(() => window.globus.pas.d.odznaky.planetaFoto));
    await klik('.zp-den');
    await klik('[data-pocasi=snih]');
    if(await stranka.getAttribute('.zp-zvuk','aria-pressed')!=='true')await klik('.zp-zvuk');
    await klik('.zp-potvrd');
    await stranka.waitForFunction(() => {
      const m = document.querySelector('#zp').mereni;
      return m.pocasi === 'snih' && m.zvuk;
    });
    await stranka.waitForTimeout(1400);
    if (process.env.BEZ_GPU) assert.equal((await cti()).srazky, 'WebGL2');
    console.log('Srážky', (await cti()).srazky);
    await klik('.zp-den');
    await klik('[data-pocasi=jasno]');
    await klik('.zp-zvuk');
    await klik('.zp-potvrd');
    if (process.env.CESTA) {
      await klik('.zp-misto');
      await klik('[data-vyprava=rio]');
      await cekej('rio');
      await vys(420);
      await kl.down('Shift');
      for (const [k, n] of [['w', 1], ['s', 2]]) {
        await kl.down(k);
        await stranka.waitForFunction((n) => document.querySelector('#zp').mereni.prechody === n, n, { timeout: 65000 });
        await kl.up(k);
        const m = await cti();
        assert.equal(m.misto, n === 1 ? 'online' : 'rio');
        assert.ok(m.leti && m.vyska >= 0);
      }
      await kl.up('Shift');
    }
    await klik('.zp-horni .zp-zpet');
    await stranka.waitForSelector('#zp', { state: 'detached' });
    await stranka.waitForTimeout(400);
    assert.equal(stranka.workers().filter((w) => w.url().includes('planeta/svet.js')).length, 0);
    assert.deepEqual(chyby, []);
    console.log('Všechny výpravy a ovládání v pořádku.');
  } catch (e) {
    console.error(chyby, await stranka.locator('#zp').count() ? await cti() : 'Bez dialogu');
    await stranka.screenshot({ path: '/tmp/vypravy-chyba-' + (dotyk ? 'dotyk' : 'pc') + '.png' });
    throw e;
  } finally { await b.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
