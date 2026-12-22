// Plynulý sestup z glóbu do hry (jen s ?letecky=1): první záběr navazuje na mapu,
// mezi glóbem a hrou není jednobarevná obrazovka a zásah do ovládání sestup ukončí.
//   PLANETA_URL=http://127.0.0.1:8000/ [PLANETA_FOTO=složka] node tools/test_planeta_sestup.cjs [klíče]
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const mista = JSON.parse(fs.readFileSync(__dirname + '/planeta-shora.json', 'utf8'));
const adresa = process.env.PLANETA_URL || 'http://127.0.0.1:8000/', slozka = process.env.PLANETA_FOTO;
const pouze = process.argv.slice(2);
const zkousky = [['telc', 17, 0], ['praha-haje', 17, 24], ['queenstown', 17, -35]].filter(([k]) => !pouze.length || pouze.includes(k));

// Hra zůstává stejná, test si z ní jen čte polohu kamery v souřadnicích výřezu.
const uprav = (src) => {
  const s = src.replace('kamera.position.sub(pocatek);', `(window.dráha ||= []).push({ t: performance.now(), uvod, x: kamera.position.x, y: kamera.position.y - p.y, z: kamera.position.z,
      sklon: kamera.rotation.x, smer: -kamera.rotation.y, fov: kamera.fov, pomer: kamera.aspect, dom: zem(kamera.position.x, kamera.position.z, kamera.position.y, .2) - kamera.position.y, origin: data.origin });
      kamera.position.sub(pocatek);`);
  assert(s !== src, 'Test neodpovídá hra.js.');
  return s;
};

async function stranka(b, bezPohybu) {
  const kontext = await b.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: bezPohybu ? 'reduce' : 'no-preference', serviceWorkers: 'block' });
  await kontext.addInitScript(() => {
    try { speechSynthesis.speak = () => {}; } catch {}
    HTMLMediaElement.prototype.play = () => Promise.resolve();
    localStorage.setItem('planeta.ticho', 'ano');
  });
  await kontext.route('**/planeta/hra.js*', async (r) => { const o = await r.fetch(); await r.fulfill({ response: o, body: uprav(await o.text()) }); });
  const p = await kontext.newPage();
  p.chyby = [];
  p.on('pageerror', (e) => p.chyby.push(String(e)));
  p.on('console', (z) => { if (z.type() === 'error' && /shader|WebGL|THREE|program/i.test(z.text())) p.chyby.push(z.text().slice(0, 700)); });
  await p.goto(adresa + '?test=1&letecky=1', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.globus?.map?.loaded());
  return p;
}
async function kMistu(p, bod, zoom, smer) {
  await p.evaluate(([center, zoom, bearing]) => window.globus.map.jumpTo({ center, zoom, bearing, pitch: 0 }), [bod, zoom, smer]);
  await p.waitForFunction(() => window.globus.map.areTilesLoaded(), null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(500);
}
const doletel = (p) => p.waitForFunction(() => { const m = document.getElementById('zp')?.mereni; return m?.startMs > 0 && m.uvod === 0; }, null, { timeout: 90000 });

(async () => {
  const b = await chromium.launch(process.platform === 'darwin' ? { channel: 'chromium', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] }
    : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const p = await stranka(b, false);
    for (const [klic, zoom, smer] of zkousky) {
      const { bod } = mista.find((m) => m.klic === klic);
      await kMistu(p, bod, zoom, smer);
      const mapa = await p.evaluate(() => { const { map } = window.globus, c = map.getCenter(); return { c: [c.lng, c.lat], metru: 40075016.686 * Math.cos(c.lat * Math.PI / 180) / (512 * 2 ** map.getZoom()) }; });
      // Záznam obrazovky po 100 ms z nástrojů prohlížeče, včetně obrazu glóbu nad hrou.
      const cdp = await p.context().newCDPSession(p), snimky = [];
      cdp.on('Page.screencastFrame', async (e) => { snimky.push({ t: e.metadata.timestamp * 1000, data: e.data }); await cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}); });
      await p.evaluate(() => { window.dráha = []; });
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 72, maxWidth: 640, maxHeight: 360, everyNthFrame: 1 });
      await p.click('.pristani-start');
      await doletel(p);
      await p.waitForTimeout(400);
      await cdp.send('Page.stopScreencast');
      const draha = await p.evaluate(() => window.dráha), k = draha[0];
      // Průsečík osy kamery se zemí je při pohledu kolmo dolů přímo pod kamerou.
      const sirka = 2 * k.y * Math.tan(k.fov * Math.PI / 360) * k.pomer, naMape = mapa.metru * 1280;
      const stred = Math.hypot(k.x, k.z), natoceni = Math.abs(((k.smer * 180 / Math.PI - smer) % 360 + 540) % 360 - 180);
      assert.ok(Math.abs(k.sklon + Math.PI / 2) < .01, 'První záběr nemíří kolmo dolů');
      assert.ok(stred < 5, 'Střed prvního záběru je ' + stred.toFixed(1) + ' m od středu mapy');
      assert.ok(Math.abs(sirka / naMape - 1) < .1, 'Šířka prvního záběru ' + sirka.toFixed(0) + ' m, mapa ' + naMape.toFixed(0) + ' m');
      assert.ok(natoceni < 2, 'Natočení se liší o ' + natoceni.toFixed(1) + '°');
      const doba = (draha.find((v) => !v.uvod).t - k.t) / 1000, uvnitr = draha.filter((v) => v.dom > .05).length;
      assert.ok(doba >= 3.5 && doba <= 5.6, 'Sestup trval ' + doba.toFixed(1) + ' s');
      assert.equal(uvnitr, 0, 'Kamera prošla domem nebo zemí');
      const skok = Math.max(...draha.slice(1).map((v, i) => Math.abs(v.sklon - draha[i].sklon)));
      // Jednobarevný snímek: téměř všechny body mají stejnou barvu.
      const jednobarevne = await p.evaluate(async (pole) => {
        const g = new OffscreenCanvas(64, 36).getContext('2d', { willReadFrequently: true }), v = [];
        for (const { t, data } of pole) {
          const o = await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + data)).blob());
          g.drawImage(o, 0, 0, 64, 36); o.close();
          const d = g.getImageData(0, 0, 64, 36).data; let s = [0, 0, 0], q = 0;
          for (let i = 0; i < d.length; i += 4) for (const j of [0, 1, 2]) s[j] += d[i + j] / 2304;
          for (let i = 0; i < d.length; i += 4) for (const j of [0, 1, 2]) q += (d[i + j] - s[j]) ** 2 / 6912;
          v.push([t, Math.sqrt(q)]);
        }
        return v;
      }, snimky);
      let nejdelsi = 0;
      jednobarevne.forEach(([t, odchylka], i) => { if (odchylka < 5 && i + 1 < jednobarevne.length) nejdelsi = Math.max(nejdelsi, jednobarevne[i + 1][0] - t); });
      assert.ok(nejdelsi <= 150, 'Jednobarevná obrazovka trvala ' + Math.round(nejdelsi) + ' ms');
      console.log(klic, '· střed', stred.toFixed(2), 'm · šířka', sirka.toFixed(0), '/', naMape.toFixed(0), 'm · natočení', natoceni.toFixed(2), '° · sestup', doba.toFixed(1),
        's · snímků záznamu', snimky.length, '· nejmenší pestrost', Math.min(...jednobarevne.map((v) => v[1])).toFixed(1), '· největší sklopení mezi snímky', (skok * 180 / Math.PI).toFixed(1), '°');
      if (slozka) {
        const cil = slozka + '/sestup'; fs.mkdirSync(cil, { recursive: true });
        const od = snimky[0].t; let dalsi = 0;
        for (const s of snimky) if (s.t - od >= dalsi) { fs.writeFileSync(`${cil}/${klic}-${String(Math.round(s.t - od)).padStart(5, '0')}.jpg`, Buffer.from(s.data, 'base64')); dalsi = s.t - od + 100; }
      }
      await cdp.detach();
      await p.click('.zp-horni .zp-zpet');
      await p.waitForSelector('#zp', { state: 'detached' });
    }
    // Vstup hráče sestup ukončí a kamera se do půl vteřiny usadí v běžném pohledu.
    const { bod } = mista.find((m) => m.klic === 'telc');
    await kMistu(p, bod, 17, 0);
    await p.evaluate(() => { window.dráha = []; });
    await p.click('.pristani-start');
    await p.waitForFunction(() => window.dráha.length > 12, null, { timeout: 90000 });
    await p.keyboard.down('KeyW');
    await p.waitForTimeout(700);
    await p.keyboard.up('KeyW');
    const po = await p.evaluate(() => { const v = window.dráha.at(-1), od = window.dráha.find((d) => !d.uvod); return { ...v, za: v.t - od.t, x: document.getElementById('zp').mereni.x, z: document.getElementById('zp').mereni.z }; });
    assert.ok(po.uvod === 0 && po.y < 6 && Math.abs(po.sklon) < .5, 'Kamera se po zásahu neusadila: ' + JSON.stringify(po));
    assert.ok(Math.hypot(po.x, po.z) > .3, 'Hráč se po zásahu nerozešel');
    assert.deepEqual(p.chyby, []);
    await p.context().close();
    // S omezením pohybu začíná hra rovnou běžným pohledem ze země.
    const q = await stranka(b, true);
    await kMistu(q, bod, 17, 0);
    await q.evaluate(() => { window.dráha = []; });
    await q.click('.pristani-start');
    await doletel(q);
    const prvni = await q.evaluate(() => window.dráha[0]);
    assert.ok(prvni.y < 6 && Math.abs(prvni.sklon) < .5 && prvni.uvod === 0, 'Bez animací má hra začít běžným pohledem');
    assert.equal(await q.locator('.zp-globus').count(), 0);
    assert.deepEqual(q.chyby, []);
    console.log('Sestup z glóbu, zásah do ovládání i vypnuté animace v pořádku.');
  } finally { await b.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
