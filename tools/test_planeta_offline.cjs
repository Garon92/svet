// Ověření offline balíčku v čistém místním profilu. Vyžaduje spuštěný místní server.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const b = await chromium.launch(process.platform === 'darwin'
    ? { channel: 'chromium', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] }
    : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const zaklad = process.env.PLANETA_URL || 'http://127.0.0.1:8000/';
  try {
    const profil = await b.newContext({ viewport: { width: 1024, height: 768 }, reducedMotion: 'reduce' });
    const p = await profil.newPage();
    const chyby = [], mapa = [];
    p.on('pageerror', (e) => chyby.push(String(e)));
    p.on('request', (r) => {
      // MapLibre po návratu na glóbus žádá vlastní světový přehled (úrovně 0–3).
      // Pro výřez hry jsou výšky na úrovni 5–13 včetně hor a vektory od úrovně 11.
      const doplnek = ['overpass.openstreetmap.fr','overpass.private.coffee','overpass-api.de','tiles.versatiles.org'].includes(new URL(r.url()).hostname) ||
        /^(?:api\.panoramax\.xyz|panoramax[.-]|titiler\.terrascope\.be|tiles\.maps\.eox\.at|overturemaps-extras-|jrc-ghsl\.s3\.)/.test(new URL(r.url()).hostname) ||
        r.url().startsWith('https://storage.googleapis.com/earthenginepartners-hansen/GLCLU') ||
        r.url().startsWith('https://ags.cuzk.gov.cz/') ||
        r.url().startsWith('https://geodata.csu.gov.cz/') || /\.(?:arcgis\.com|source\.coop)$/.test(new URL(r.url()).hostname) ||
        r.url().startsWith('https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/') ||
        /^https:\/\/storage\.googleapis\.com\/download\/storage\/v1\/b\/(open-buildings-temporal-data|climate-and-sustainability)\//.test(r.url()) ||
        (r.url().startsWith('https://api.open-meteo.com/') && r.url().includes('cloud_cover'));
      if (doplnek || (/^https:\/\/(tiles\.openfreemap\.org\/planet|(?:s3\.amazonaws\.com\/elevation-tiles-prod\/terrarium|tiles\.mapterhorn\.com)\/(?:[5-9]|1\d)\/)/.test(r.url()) && r.resourceType() === 'fetch')) mapa.push(r.url());
    });
    await p.goto(zaklad + '?test=1', { waitUntil: 'domcontentloaded' });
    await p.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; });
    await p.waitForFunction(() => navigator.serviceWorker.controller);
    await p.evaluate(() => new Promise((ok) => {
      navigator.serviceWorker.addEventListener('message', (e) => { if (e.data.hotovo) ok(); });
      navigator.serviceWorker.controller.postMessage({ typ: 'ulozVse', casti: ['data'], tise: true });
    }));
    assert.ok(await p.evaluate(async () => {
      const cache = await caches.open((await caches.keys()).find((n) => /^globus-[a-f0-9]{8}$/.test(n)));
      const seznam=await cache.keys();
      return ['etopo','povrchy'].every(k=>seznam.some(q=>q.url.includes('/data/planeta/'+k+'.bin?v=')));
    }));
    const cekej = (id) => p.waitForFunction((id) => {
      const m = document.querySelector('#zp')?.mereni;
      return m?.vyprava === id && m.hotovo > 0 && m.hotovo === m.celkem;
    }, id, { timeout: 50000 });
    const klik = async (id) => {
      await p.click('.zp-misto');
      await p.click('[data-vyprava=' + id + ']');
      await cekej(id);
    };
    await p.goto(zaklad + '?akce=zivaPlaneta', { waitUntil: 'domcontentloaded' });
    await cekej('rio');
    const rodic = await p.context().newPage();
    await rodic.goto(zaklad + 'assets/ikona.svg');
    await rodic.evaluate(() => localStorage.setItem('globus-zamek', JSON.stringify({ bezInternetu: true, bezOdkazu: true })));
    await p.bringToFront();
    await cekej('rio');
    mapa.length = 0;
    await klik('pariz');
    assert.ok(await p.locator('#zp').evaluate((d) => d.mereni.zaloha));
    await p.click('.zp-den');
    assert.equal(await p.locator('.zp-meteo').count(),0);
    await p.click('.zp-konec');
    assert.equal(await p.innerText('.zp-podklady'),'Jen hrubá mapa');
    await p.click('.zp-podklady');
    assert.match(await p.innerText('.zp-jistota'),/velké tvary/);
    assert.equal(await p.locator('.zp-jistota .zp-zapis').count(),0);
    assert.equal(await p.locator('.zp-obsah a[target]').count(), 0);
    await p.click('.zp-konec');
    assert.deepEqual(mapa, []);
    await rodic.evaluate(() => localStorage.removeItem('globus-zamek'));
    await rodic.close();
    await p.context().setOffline(true);
    await p.goto(zaklad + '?akce=zivaPlaneta', { waitUntil: 'domcontentloaded' });
    await cekej('rio');
    // Po načtení přes service worker může Chromium i při odpojené síti hlásit
    // navigator.onLine=true. Vyzkoušíme i tuto variantu před oznámením odpojení.
    await klik('giza');
    assert.ok(await p.locator('#zp').evaluate((d) => d.mereni.zaloha));
    await p.context().setOffline(false);
    await p.context().setOffline(true);
    await p.waitForFunction(() => !navigator.onLine, null, { timeout: 5000 });
    mapa.length = 0;
    for (const id of ['kochi', 'naivasha', 'giza', 'siva', 'everest', 'pariz']) {
      await klik(id);
      const m = await p.locator('#zp').evaluate((d) => d.mereni);
      assert.equal(m.zaloha, !['kochi', 'naivasha'].includes(id));
      assert.ok(!m.vrstvy.detailyOSM && !m.vrstvy.versatiles && !m.vrstvy.sportEsri && !m.vrstvy.ortofoto && !m.vrstvy.rso && !m.vrstvy.osmBudovy && !m.vrstvy.vida && !m.vrstvy.overture && !m.vrstvy.druzice && !m.vrstvy.foto && !m.vrstvy.populace && !m.vrstvy.ghsl);
      console.log(id, m.zaloha ? 'přehled' : 'místní mapa', m.startMs, 'ms');
    }
    assert.deepEqual(mapa, []);
    await p.click('.zp-horni .zp-zpet');
    assert.deepEqual(chyby, []);
    console.log('Zákaz internetu i spuštění bez sítě v pořádku.');
  } finally { await b.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
