// Návrat ze Živé planety: glóbus je nad místem, kam se doletělo, a značka Přistát tady i šipka leží přesně na něm.
//   PLANETA_URL=http://127.0.0.1:8000/ node tools/test_planeta_navrat.cjs [znacka] [karta] [zeme] [telefon] [minulost]
// Totéž v jádře Safari: WEBKIT=1. V úsporném režimu: USPORA=1.
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const adresa = process.env.PLANETA_URL || 'http://127.0.0.1:8000/', pouze = process.argv.slice(2);

async function otevri(b, mobil = false) {
  const kontext = await b.newContext({ viewport: mobil ? { width: 390, height: 844 } : { width: 1280, height: 800 }, hasTouch: mobil, isMobile: mobil, serviceWorkers: 'block' });
  await kontext.addInitScript((uspora) => {
    try { speechSynthesis.speak = () => {}; } catch {}
    HTMLMediaElement.prototype.play = () => Promise.resolve();
    localStorage.setItem('planeta.ticho', 'ano');
    if (uspora) localStorage.setItem('globus-uspora', '1');
  }, !!process.env.USPORA);
  const p = await kontext.newPage(), chyby = [];
  p.on('pageerror', (e) => chyby.push(String(e)));
  await p.goto(adresa + '?test=1', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.globus?.map?.loaded(), null, { timeout: 40000 });
  const proved = (vyber) => mobil ? p.tap(vyber) : p.click(vyber);
  const stoji = () => p.waitForFunction(() => !window.globus.map.isMoving());
  const pohled = () => p.evaluate(() => {
    const { map } = window.globus, nabidka = document.getElementById('pristani'), z = nabidka.getBoundingClientRect(), s = document.querySelector('.ja-sipka')?.getBoundingClientRect();
    return { stred: map.getCenter().wrap().toArray(), zoom: map.getZoom(), znacka: !nabidka.hidden, sipek: document.querySelectorAll('.ja-sipka').length,
      vedle: s ? Math.hypot(s.x + s.width / 2 - z.x, s.y + s.height / 2 - z.y) : NaN };
  });
  return {
    p, chyby, proved, stoji, pohled,
    async na(center, zoom, bearing = 0) {
      await p.evaluate(([center, zoom, bearing]) => window.globus.map.jumpTo({ center, zoom, bearing, pitch: 0 }) && true, [center, zoom, bearing]);
      await p.waitForTimeout(400);
    },
    zNabidky: () => p.evaluate(() => window.globus.ovladani.otevri('skupina:svet', { fokus: false })).then(() => proved('.list-dlazdice[data-klic=zivaPlaneta]')),
    // Po přistání odletí kousek dál a vrátí se zpátky. `s` jsou sekundy letu.
    async let_(misto, s, zpet = () => proved('.zp-horni .zp-zpet')) {
      await p.waitForFunction((misto) => { const m = document.getElementById('zp')?.mereni; return m?.misto === misto && m.startMs > 0 && m.uvod === 0; }, misto, { timeout: 60000 });
      await p.keyboard.press('KeyJ');
      await p.keyboard.down('Space'); await p.waitForTimeout(800); await p.keyboard.up('Space');
      await p.keyboard.down('ShiftLeft'); await p.keyboard.down('KeyW');
      await p.waitForTimeout(s * 1000);
      await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft');
      await p.waitForTimeout(700);
      const m = await p.evaluate(() => { const { origin, x, z, smer } = document.getElementById('zp').mereni; return { origin, x, z, smer }; });
      await zpet();
      await p.waitForSelector('#zp', { state: 'detached' });
      await p.waitForTimeout(100);
      await stoji();
      return m;
    },
    async over(nazev, m, zoomPred) {
      const g = await pohled(), sever = 111320, vychod = sever * Math.cos(m.origin[1] * Math.PI / 180);
      const chyba = Math.hypot((g.stred[0] - m.origin[0]) * vychod - m.x, (m.origin[1] - g.stred[1]) * sever - m.z), daleko = Math.hypot(m.x, m.z);
      const natoceni = await p.evaluate(() => { const t = new DOMMatrix(getComputedStyle(document.querySelector('.ja-sipka').parentElement).transform); return Math.atan2(t.b, t.a) + window.globus.map.getBearing() * Math.PI / 180; });
      const oKolik = Math.abs(Math.atan2(Math.sin(natoceni - m.smer), Math.cos(natoceni - m.smer))) * 180 / Math.PI;
      console.log(`${nazev}: letěl ${Math.round(daleko)} m · glóbus je ${chyba.toFixed(1)} m od cíle · přiblížení ${zoomPred} → ${g.zoom.toFixed(2)} · šipka ${g.vedle.toFixed(1)} px od značky, směr ±${oKolik.toFixed(1)}°`);
      assert.ok(daleko > 15, 'V testu se nikam neletělo');
      assert.ok(chyba < 2, 'Glóbus není nad místem, kam se doletělo');
      assert.ok(g.znacka && g.zoom >= 12, 'Značka Přistát tady není vidět');
      assert.ok(g.sipek === 1 && g.vedle < 2 && oKolik < 2, 'Šipka neleží pod značkou nebo míří jinam');
      return g;
    },
  };
}

const zkousky = {
  async znacka(b) {
    const s = await otevri(b);
    await s.na([14.421, 50.0873], 17, 24);
    await s.proved('.pristani-start');
    const m = await s.let_('online', 6, () => s.p.keyboard.press('Escape')), g = await s.over('Ze značky', m, 17);
    // Místo přistání zůstalo ve výřezu a znovu se přistane přesně tam, kde cesta skončila.
    const start = await s.p.evaluate(() => { const { x, y } = window.globus.map.project([14.421, 50.0873]); return [x, y]; });
    assert.ok(start[0] > 0 && start[0] < 1280 && start[1] > 0 && start[1] < 800, 'Místo přistání je mimo výřez');
    await s.proved('.pristani-start');
    await s.p.waitForFunction(() => document.getElementById('zp')?.mereni?.startMs > 0, null, { timeout: 60000 });
    const znovu = await s.p.evaluate(() => document.getElementById('zp').mereni.origin);
    assert.ok(Math.abs(znovu[0] - g.stred[0]) < 1e-6 && Math.abs(znovu[1] - g.stred[1]) < 1e-6);
    return s;
  },
  async karta(b) {
    const s = await otevri(b);
    await s.na([18.2836, 49.8344], 13);
    await s.p.mouse.click(640, 400, { button: 'right' });
    await s.p.waitForSelector('#info .tlacitko-start');
    await s.p.waitForTimeout(200);
    await s.stoji();
    assert.equal((await s.pohled()).sipek, 0);
    await s.p.click('#info .tlacitko-start');
    await s.over('Z karty', await s.let_('online', 3), 8.5);
    // Karta popisuje nové místo a její tlačítko vede tam, kde cesta skončila.
    await s.p.waitForFunction(() => /Vybrané místo[\s\S]*Ostrava/.test(document.querySelector('#info:not([hidden])')?.innerText));
    assert.equal(await s.p.locator('#info .karta-zpet').count(), 0);
    const { stred } = await s.pohled();
    await s.p.click('#info .tlacitko-start');
    const m = await s.let_('online', 2);
    assert.ok(Math.abs(m.origin[0] - stred[0]) < 1e-6 && Math.abs(m.origin[1] - stred[1]) < 1e-6);
    await s.over('Znovu z karty', m, 12.02);
    await s.p.click('#info .zavrit');
    // Šipka zůstane na místě i po oddálení. Klepnutím otevře kartu místa.
    await s.na([18.6, 49.7], 7);
    assert.equal((await s.pohled()).znacka, false);
    await s.p.locator('.ja-sipka').click();
    await s.p.waitForFunction(() => /Vybrané místo[\s\S]*Ostrava/.test(document.querySelector('#info:not([hidden])')?.innerText));
    assert.equal((await s.pohled()).sipek, 1);
    return s;
  },
  async zeme(b) {
    const s = await otevri(b);
    await s.na([15, 28], 2);
    await s.zNabidky();
    const g = await s.over('Z celé Země', await s.let_('rio', 3), 2);
    assert.ok(Math.abs(g.stred[0] + 43.16) < .05 && Math.abs(g.stred[1] + 22.95) < .05, 'Glóbus není nad Riem: ' + g.stred);
    return s;
  },
  async telefon(b) {
    const s = await otevri(b, true);
    await s.na([14.421, 50.0873], 14, 20);
    await s.proved('.pristani-start');
    // Zpět v prohlížeči zavře hru a mapa po něm nesmí skočit na starší pohled z adresy.
    const m = await s.let_('online', 3, () => s.p.goBack({ waitUntil: 'commit' }).catch(() => {}));
    await s.p.waitForTimeout(500);
    await s.over('Na telefonu tlačítkem Zpět', m, 14);
    return s;
  },
  // Otevřená mapa minulosti po návratu ze hry zůstane, jak byla.
  async minulost(b) {
    const s = await otevri(b);
    await s.p.evaluate(() => window.globus.akce?.dejiny?.());
    await s.p.waitForFunction(() => window.globus.dejiny?.otevreno, null, { timeout: 20000 });
    await s.p.waitForTimeout(2500);
    await s.stoji();
    const pred = await s.pohled();
    await s.zNabidky();
    await s.let_('rio', 2);
    const po = await s.pohled();
    assert.ok(await s.p.evaluate(() => window.globus.dejiny.otevreno), 'Mapa minulosti se zavřela');
    assert.deepEqual([po.stred, po.zoom, po.sipek], [pred.stred, pred.zoom, 0]);
    console.log('Otevřená mapa minulosti zůstala beze změny.');
    return s;
  },
};

(async () => {
  const b = process.env.WEBKIT ? await webkit.launch() : await chromium.launch(process.platform === 'darwin' ? { channel: 'chromium', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio'] }
    : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  try {
    for (const nazev of pouze.length ? pouze : Object.keys(zkousky)) {
      const s = await zkousky[nazev](b);
      assert.deepEqual(s.chyby, []);
      await s.p.context().close();
    }
    console.log('Návrat ze Živé planety v pořádku.');
  } finally { await b.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
