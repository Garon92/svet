// Skutečné ovládání mapy. Ze samotné změny středu či odkazu nesmí vzniknout přistání.
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const mobil = !!process.env.WEBKIT || !!process.env.DOTYK;
  const b = process.env.WEBKIT ? await webkit.launch() : await chromium.launch(process.platform === 'darwin'
    ? { channel: 'chromium', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] }
    : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const stranka = await b.newPage({ viewport: mobil ? { width: 390, height: 844 } : { width: 1280, height: 800 },
    hasTouch: mobil, reducedMotion: 'reduce' });
  const chyby = [];
  stranka.on('pageerror', e => chyby.push(String(e)));
  stranka.on('console', m => { if (m.type() === 'error' && /shader|THREE|WebGL/i.test(m.text())) chyby.push(m.text()); });
  const proved = (vyber) => mobil ? stranka.tap(vyber) : stranka.click(vyber);
  const pribliz = z => stranka.evaluate(z => window.globus.map.jumpTo({ center: [14.421, 50.0873], zoom: z,
    bearing: 13, pitch: 0 }) && true, z);
  const videt = (ano) => stranka.waitForSelector('.pristani-start', { state: ano ? 'visible' : 'hidden' });
  const zp = stranka.locator('#zp');
  const over = async () => {
    await stranka.waitForFunction(() => {
      const m = document.getElementById('zp')?.mereni;
      return m?.misto === 'online' && m.celkem > 0 && m.hotovo === m.celkem && m.uvod === 0;
    }, null, { timeout: 50000 });
    const m = await zp.evaluate(d => d.mereni);
    const stred = await stranka.evaluate(() => window.globus.map.getCenter().toArray());
    for (const i of [0, 1]) assert.ok(Math.abs(m.origin[i] - stred[i]) < 1e-6);
    assert.ok(!m.zaloha && m.x === 0 && m.z === 0);
    console.log(await stranka.innerText('.zp-misto strong'), m.origin, m.fps, 'FPS');
    // Kdo se nehnul z místa, najde glóbus přesně tak, jak ho opustil. Návrat po letu hlídá test_planeta_navrat.cjs.
    const pohled = () => stranka.evaluate(() => [...window.globus.map.getCenter().toArray(), window.globus.map.getZoom()]);
    const pred = await pohled();
    await proved('.zp-horni .zp-zpet');
    await zp.waitFor({ state: 'detached' });
    await videt(true);
    assert.deepEqual(await pohled(), pred);
  };
  try {
    await stranka.goto((process.env.PLANETA_URL || 'http://127.0.0.1:8000/') + '?test=1', { waitUntil: 'domcontentloaded' });
    await stranka.waitForFunction(() => window.globus?.map?.loaded());
    await pribliz(8);
    await videt(false);
    await pribliz(20);
    await videt(true);
    assert.equal(await zp.count(), 0);
    await proved('.pristani-zavrit');
    await videt(false);
    await pribliz(18.65);
    await videt(false);
    await pribliz(9);
    await pribliz(14);
    await videt(true);
    assert.equal(await stranka.evaluate(() => performance.getEntriesByType('resource').some(r => r.name.includes('/planeta/hra.js'))), false);
    await proved('.pristani-start');
    await over();
    await stranka.evaluate(() => window.globus.ovladani.otevri('skupina:svet', { fokus: false }));
    await proved('.list-dlazdice[data-klic=zivaPlaneta]');
    await over();
    await pribliz(18.65);
    if (!mobil) {
      await stranka.mouse.move(640, 400);
      await stranka.mouse.wheel(0, -640);
      await over();
      // Po návratu lze stejný výřez atlasu dál přibližovat.
      await proved('.maplibregl-ctrl-zoom-in');
      await stranka.waitForTimeout(600);
      assert.equal(await zp.count(), 0);
      await pribliz(14);
      await pribliz(18.65);
      await proved('.maplibregl-ctrl-zoom-in');
      await over();
    } else if (!process.env.WEBKIT) {
      const cdp = await stranka.context().newCDPSession(stranka);
      const prsty = async (type, r) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: r ?
        [{ x: 195 - r, y: 430, id: 1 }, { x: 195 + r, y: 430, id: 2 }] : [] });
      await prsty('touchStart', 42);
      for (let r = 52; r <= 142; r += 10) {
        await prsty('touchMove', r);
        await stranka.waitForTimeout(30);
      }
      await prsty('touchEnd', 0);
      await over();
    }
    await stranka.evaluate(() => localStorage.setItem('globus-skryt', JSON.stringify({ hry: true })));
    await pribliz(17);
    await videt(false);
    assert.deepEqual(chyby, []);
    console.log('Přistání z glóbu a rodičovské skrytí v pořádku.');
  } catch (e) {
    console.error(chyby, await stranka.evaluate(() => [window.globus?.map?.getZoom(), document.getElementById('pristani')?.hidden]));
    await stranka.screenshot({path: '/tmp/zp-pristani-chyba-' + (mobil ? 'dotyk' : 'pc') + '.png'});
    throw e;
  } finally { await b.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
