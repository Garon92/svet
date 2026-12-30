// Skutečné snímky ve hře, ověřené na umělých dlaždicích: poloha, barva,
// výpadky služeb a přechod do sousedního výřezu. Cizí snímky test nestahuje.
//   PLANETA_URL=http://127.0.0.1:8000/ node tools/test_planeta_letecky.cjs [kriz|zdroje|barvy|voda|laguna|jezero|snih|vypadky|odpojeni|hranice|svet|cesta]
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { prohlizec, stranka, pristan, opust, postav, kolmo } = require('./planeta-zaber.cjs');

const POLE = [14.2722, 48.9697], TELC = [15.4537, 49.1841], ULURU = [131.0369, -25.3444], QUEENSTOWN = [168.6616, -45.0312], NICE = [7.267, 43.694], UYUNI = [-67.49, -20.13], ZENEVA = [6.55, 46.45], ZERMATT = [7.7491, 46.0207];
const NITRA = [18.0667, 48.3300], UTAH = [-110.105, 37.003], HODONIN = [17.1080, 48.8390];
const RAD = Math.PI / 180, STUPEN = 111320;
// Výpočet nezávislý na kódu hry: dlaždice → metry od místa přistání.
const rohDlazdice = (z, x, y, [lon, lat]) => {
  const n = 2 ** z, delka = x / n * 360 - 180, sirka = Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) / RAD;
  return [(delka - lon) * STUPEN * Math.cos(lat * RAD), (lat - sirka) * STUPEN];
};

// Kreslič dlaždic běží v prázdné kartě, repozitář tak nepotřebuje žádné obrázky.
async function kreslic(b) {
  const p = await b.newPage();
  await p.setContent('<title>dlaždice</title>');
  await p.evaluate(() => {
    window.kresli = async ({ x0, z0, x1, z1, krize = [], ctvrtiny, zrno, hranice, png, bodu = 256, zaklad = 'rgb(118,126,92)' }) => {
      const c = new OffscreenCanvas(bodu, bodu), g = c.getContext('2d');
      g.fillStyle = zaklad; g.fillRect(0, 0, bodu, bodu);
      if (ctvrtiny) ctvrtiny.forEach((b, i) => { g.fillStyle = `rgb(${b})`; g.fillRect(i % 2 * bodu / 2, Math.floor(i / 2) * bodu / 2, bodu / 2, bodu / 2); });
      g.setTransform(bodu / (x1 - x0), 0, 0, bodu / (z1 - z0), -x0 * bodu / (x1 - x0), -z0 * bodu / (z1 - z0));
      g.fillStyle = 'rgb(214,30,190)';
      for (const k of krize) { g.fillRect(k.x - k.r, k.z - k.s, 2 * k.r, 2 * k.s); g.fillRect(k.x - k.s, k.z - k.r, 2 * k.s, 2 * k.r); }
      if (zrno) {
        const o = g.getImageData(0, 0, bodu, bodu);
        for (let i = 0; i < o.data.length; i++) if (i % 4 < 3) o.data[i] += (i * 7919 % 101 / 50 - 1) * zrno;
        g.putImageData(o, 0, 0);
      }
      if (hranice != null) g.clearRect(hranice, z0, 1e6, z1 - z0);
      const b = new Uint8Array(await (await c.convertToBlob({ type: hranice == null && !png ? 'image/jpeg' : 'image/png', quality: .95 })).arrayBuffer());
      let s = ''; for (const v of b) s += String.fromCharCode(v);
      return btoa(s);
    };
  });
  // O dlaždici vyžádanou těsně před koncem testu už nikdo nestojí, zavřený prohlížeč proto není chyba.
  return u => p.evaluate(u => window.kresli(u), u).then(v => Buffer.from(v, 'base64'), e => { if (p.isClosed()) return Buffer.alloc(0); throw e; });
}
const jpeg = { contentType: 'image/jpeg', headers: { 'access-control-allow-origin': '*' } };

// Adresy úřadů ze seznamu hry: zdroj a dlaždice, nebo čtverec několika dlaždic
// od mapového serveru. Jiná žádost stejnému úřadu dlaždici nemá.
async function rozborAdres() {
  const { ORTOFOTA } = await import('../assets/planeta/ortofota.js'), OBVOD = 2 * Math.PI * 6378137;
  const tvary = Object.entries(ORTOFOTA).map(([id, { url }]) => [id, new RegExp('^' + url.replace(/[.*+?^$()|[\]\\]/g, '\\$&')
    .replace(/\{([xyz])\}/g, '(?<$1>\\d+)').replace('{-y}', '(?<odspodu>\\d+)').replace('{box}', '(?<box>[-\\d.,]+)').replace('{bodu}', '(?<bodu>\\d+)').replace(/\{bodu\}/g, '\\d+') + '$')]);
  const hostitele = new Set(Object.values(ORTOFOTA).flatMap(o => [o.url, o.vyrez].filter(Boolean)).map(u => new URL(u.replace(/[{}]/g, '')).hostname));
  return { jejich: u => hostitele.has(u.hostname), rozeber(url) {
    for (const [zdroj, tvar] of tvary) {
      const g = tvar.exec(url)?.groups;
      if (!g) continue;
      if (!g.box) { const z = +g.z; return { zdroj, z, x: +g.x, y: g.odspodu ? 2 ** z - 1 - g.odspodu : +g.y, strana: 1 }; }
      const [x0, , x1, y1] = g.box.split(',').map(Number), strana = g.bodu / 256, presne = Math.log2(OBVOD * strana / (x1 - x0));
      const z = Math.round(presne), k = OBVOD / 2 ** z, x = (x0 + OBVOD / 2) / k, y = (OBVOD / 2 - y1) / k;
      if ([presne, x, y, strana].every(v => Math.abs(v - Math.round(v)) < .01)) return { zdroj, z, x: Math.round(x), y: Math.round(y), strana };
    }
  } };
}

// Odpovědi všech služeb řídí test. Zapisuje i adresy, na které se hra ptá.
// Záložní letní mozaika ani mapa vody bez vlastní odpovědi neexistují.
async function sluzby(kontext, kresli, bod, { dlazdice, druzice, zaloha, voda, vyrez }) {
  const dotazy = [], { jejich, rozeber } = await rozborAdres();
  await kontext.route(jejich, async r => {
    const d = rozeber(r.request().url());
    // Celý výřez kolem hráče si hra bere jedním obrázkem, který do sítě dlaždic nezapadá.
    if (!d && vyrez && /[?&]bbox=/i.test(r.request().url())) return r.fulfill({ ...jpeg, body: await vyrez() }).catch(() => {});
    // Glóbus sám ukazuje náhled od stejné služby, celou zem v hrubých dlaždicích. Do hry nepatří.
    if (!d || d.z < 12) return r.abort('failed').catch(() => {});
    dotazy.push(d);
    const o = await dlazdice(d);
    if (o === 'chyba') return r.abort('failed').catch(() => {});
    if (typeof o === 'number') return r.fulfill({ status: o, body: '' }).catch(() => {});
    if (o.telo) return r.fulfill({ ...jpeg, body: o.telo }).catch(() => {});
    const { z, y, strana } = d, x = d.x + (o.posun || 0), [x0, z0] = rohDlazdice(z, x, y, bod), [x1, z1] = rohDlazdice(z, x + strana, y + strana, bod);
    await r.fulfill({ ...jpeg, ...(o.hranice == null ? {} : { contentType: 'image/png' }), body: await kresli({ x0, z0, x1, z1, bodu: strana * 256, ...o }) }).catch(() => {});
  });
  await kontext.route('**/titiler.terrascope.be/**', async r => {
    if (/worldcover-map-/.test(r.request().url())) return (voda ? r.fulfill({ ...jpeg, contentType: 'image/png', body: await voda() }) : r.abort('failed')).catch(() => {});
    // Starší malý odběr barev pro mapu povrchu zůstává bez náhrady.
    if (!/height=(512|1024)/.test(r.request().url())) return r.abort('failed').catch(() => {});
    dotazy.push({ druzice: r.request().url() });
    const o = await (druzice ? druzice(r.request().url()) : 503);
    if (typeof o === 'number') return r.fulfill({ status: o, body: '' }).catch(() => {});
    await r.fulfill({ ...jpeg, body: o }).catch(() => {});
  });
  await kontext.route('**/tiles.maps.eox.at/**', async r => {
    dotazy.push({ zaloha: r.request().url() });
    const o = /height=(512|1024)/.test(r.request().url()) && await zaloha?.();
    if (!o) return r.abort('failed').catch(() => {});
    await r.fulfill({ ...jpeg, body: o }).catch(() => {});
  });
  return dotazy;
}

// Celý výřez kolem hráče jako jednobarevná louka.
const louka = kresli => () => kresli({ x0: 0, z0: 0, x1: 1, z1: 1, bodu: 1024, zaklad: 'rgb(96,110,78)' });

// Barvy ve čtvercích záběru, jeden bod obrazu = strana/bodu metrů.
const cti = (p, url, strana, body, pul) => p.evaluate(async ([url, strana, body, pul]) => {
  const o = await createImageBitmap(await (await fetch(url)).blob()), k = o.width / strana;
  const g = new OffscreenCanvas(o.width, o.height).getContext('2d', { willReadFrequently: true });
  g.drawImage(o, 0, 0);
  return body.map(([x, z]) => {
    const r = Math.max(1, Math.round(pul * k)), d = g.getImageData(Math.round(x * k + o.width / 2) - r, Math.round(z * k + o.height / 2) - r, 2 * r, 2 * r).data, s = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (const j of [0, 1, 2]) s[j] += d[i + j] * 4 / d.length;
    return s;
  });
}, [url, strana, body, pul]);
// Těžiště purpurových bodů v okolí očekávaného kříže, v metrech od středu.
const najdi = (p, url, strana, krize) => p.evaluate(async ([url, strana, krize]) => {
  const o = await createImageBitmap(await (await fetch(url)).blob()), k = o.width / strana;
  const g = new OffscreenCanvas(o.width, o.height).getContext('2d', { willReadFrequently: true });
  g.drawImage(o, 0, 0);
  return krize.map(({ x, z, r }) => {
    const pul = Math.round(r * 1.5 * k), i0 = Math.round(x * k + o.width / 2) - pul, j0 = Math.round(z * k + o.height / 2) - pul, d = g.getImageData(i0, j0, 2 * pul, 2 * pul).data;
    let a = 0, b = 0, v = 0;
    for (let i = 0; i < d.length; i += 4) {
      const w = Math.max(0, Math.min(d[i], d[i + 2]) - d[i + 1] - 25);
      a += (i / 4 % (2 * pul) + .5) * w; b += (Math.floor(i / 4 / (2 * pul)) + .5) * w; v += w;
    }
    return v > 200 ? [(i0 + a / v - o.width / 2) / k - x, (j0 + b / v - o.height / 2) / k - z] : null;
  });
}, [url, strana, krize]);
const lab = rgb => {
  const l = rgb.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  const f = [[.4124, .3576, .1805, .95047], [.2126, .7152, .0722, 1], [.0193, .1192, .9505, 1.08883]].map(([a, b, c, w]) => { const t = (a * l[0] + b * l[1] + c * l[2]) / w; return t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; });
  return [116 * f[1] - 16, 500 * (f[0] - f[1]), 200 * (f[1] - f[2])];
};
const deltaE = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// Volné místo bez domů. Stromy se pro měření země skryjí i se stínem, který by barvu posunul.
const volno = (p, body, r) => p.evaluate(([body, r]) => {
  const { data, scena, svet } = window.shora, { size, step, heights } = data;
  svet.stiny.krok = () => {};
  svet.stiny.uniformy.silaStinu.value = 0;
  scena.traverse(o => { if (['strom', 'ker', 'trava'].includes(o.userData.druh)) o.visible = false; });
  return body.filter(([x, z]) => !data.domy.some(d => d.x1 > x - r && d.x0 < x + r && d.z1 > z - r && d.z0 < z + r) &&
    (Math.abs(x) > 1200 || heights[Math.round(x / step) + (size - 1) / 2 + size * (Math.round(z / step) + (size - 1) / 2)] > 0));
}, [body, r]);

const zkousky = {
  // Tři velikosti křížů, každá spadá do jiné úrovně dlaždic (z18, z17, z15).
  async kriz(b, kresli) {
    const krize = [];
    // Blízkých je víc, protože na některých podle mapy a druhého zdroje stojí domy.
    for (const [x, z] of [[70, -60], [-80, 50], [120, 90], [-120, -110], [-180, -50], [-170, 60], [-60, -170], [30, -180]]) krize.push({ x, z, r: 16, s: 2, z18: true });
    for (const [x, z] of [[300, -290], [-310, 280]]) krize.push({ x, z, r: 30, s: 4 });
    for (const [x, z] of [[860, -700], [-820, 760]]) krize.push({ x, z, r: 70, s: 14 });
    for (const posun of [0, 1]) {
      let dotazy;
      const { kontext, p } = await stranka(b, { priprav: async k => { dotazy = await sluzby(k, kresli, POLE, { dlazdice: () => ({ krize, posun }) }); } });
      await pristan(p, POLE);
      const { y, strop } = await postav(p);
      await p.waitForTimeout(1500);
      const volne = await volno(p, krize.map(k => [k.x, k.z]), 24), vyber = krize.filter(k => volne.some(([x, z]) => x === k.x && z === k.z));
      await p.waitForFunction(() => document.getElementById('zp').mereni.letecky.stav === 'hotovo');
      const odchylky = await najdi(p, await kolmo(p, 2000, Math.max(250, strop - y + 60), 4096), 2000, vyber);
      const nejvic = Math.max(...odchylky.map(v => v ? Math.hypot(...v) : Infinity));
      if (posun) assert.ok(nejvic > 5, 'Posun o dlaždici zkouška nepoznala');
      else {
        assert.ok(vyber.length >= 5 && vyber.some(k => k.z18), 'Málo volných míst: ' + vyber.length);
        assert.ok(nejvic < .5, 'Kříž je jinde: ' + JSON.stringify(odchylky));
        console.log('kříž · míst', vyber.length, '· největší odchylka', nejvic.toFixed(2), 'm · dlaždic', dotazy.filter(d => d.z).length, [18, 17, 15].map(z => 'z' + z + ' ' + dotazy.filter(d => d.z === z).length).join(', '));
        // Úroveň 16 doplňuje jen okraj výřezu pro střechy a čistou zem.
        assert.deepEqual([...new Set(dotazy.filter(d => d.z).map(d => d.z))].sort(), [15, 16, 17, 18]);
      }
      assert.deepEqual(p.chyby, []);
      await kontext.close();
    }
    console.log('kříž · posunutá sada dlaždic se pozná');
  },

  // Mimo Česko: mapový server posílá čtyři dlaždice v jednom obrázku a hrubší
  // zdroj se zvětšuje. Poloha musí sedět stejně a hra se nesmí ptát zbytečně.
  // V Utahu ostřejší snímky Esri v testu chybějí, zbude úřední zdroj do z16.
  async zdroje(b, kresli) {
    for (const [nazev, bod, zdroj, krize, presnost, urovne, chybi] of [
      ['čtveřice, Slovensko', NITRA, 'sk', [[70, -60], [-80, 50], [120, 90], [-120, -110], [60, 130], [-150, 40]].map(([x, z]) => ({ x, z, r: 16, s: 2 })), .5, [15, 17, 18]],
      ['hrubší zdroj, Utah', UTAH, 'us', [[210, -190], [-230, 170], [250, 240], [-200, -260], [90, 280]].map(([x, z]) => ({ x, z, r: 40, s: 7 })), 1.2, [15, 16], 'esri'],
    ]) {
      let dotazy;
      const { kontext, p } = await stranka(b, { priprav: async k => { dotazy = await sluzby(k, kresli, bod, { dlazdice: d => d.zdroj === chybi ? 404 : { krize }, vyrez: louka(kresli) }); } });
      await pristan(p, bod);
      const { y, strop } = await postav(p);
      await p.waitForTimeout(1500);
      const volne = await volno(p, krize.map(k => [k.x, k.z]), 24), vyber = krize.filter(k => volne.some(([x, z]) => x === k.x && z === k.z));
      await p.waitForFunction(() => document.getElementById('zp').mereni.letecky.stav === 'hotovo');
      const odchylky = await najdi(p, await kolmo(p, 1000, Math.max(250, strop - y + 60), 4096), 1000, vyber), nejvic = Math.max(...odchylky.map(v => v ? Math.hypot(...v) : Infinity));
      const stav = await p.evaluate(() => ({ ...document.getElementById('zp').mereni.letecky, zdroje: document.querySelector('.zp-zdroje').textContent }));
      console.log('zdroje ·', nazev, '· míst', vyber.length, '· největší odchylka', nejvic.toFixed(2), 'm · dotazů', dotazy.filter(d => d.z).length, '· dlaždic', stav.dlazdic, '·', stav.zdroje);
      if (chybi) assert.ok(dotazy.some(d => d.zdroj === chybi), 'Hra se na ostřejší zdroj ani nezeptala');
      dotazy = dotazy.filter(d => d.zdroj !== chybi);
      assert.ok(vyber.length >= 3, 'Málo volných míst: ' + vyber.length);
      assert.ok(nejvic < presnost, 'Kříž je jinde: ' + JSON.stringify(odchylky));
      assert.deepEqual([...new Set(dotazy.filter(d => d.z).map(d => d.zdroj))], [zdroj]);
      assert.deepEqual([...new Set(dotazy.filter(d => d.z).map(d => d.z))].sort(), urovne);
      // Tutéž dlaždici si zvlášť vezme země a zvlášť střechy, podruhé z mezipaměti.
      const pocty = {};
      for (const d of dotazy) if (d.z) { const k = [d.z, d.x, d.y].join(); pocty[k] = (pocty[k] || 0) + 1; }
      assert.ok(Math.max(...Object.values(pocty)) <= 2, 'Hra se na stejný obrázek ptá opakovaně');
      assert.ok(Object.keys(pocty).length < stav.dlazdic * .7, 'Dotazů je zbytečně moc: ' + Object.keys(pocty).length);
      assert.ok(!stav.chyb);
      assert.deepEqual(p.chyby, []);
      await kontext.close();
    }
  },

  // Čtyři odstíny v každé dlaždici. Hra je nesmí přebarvit, jen osvětlit.
  async barvy(b, kresli) {
    const ctvrtiny = [[96, 112, 62], [150, 96, 74], [168, 166, 158], [122, 100, 74]];
    let dotazy;
    const { kontext, p } = await stranka(b, { priprav: async k => { dotazy = await sluzby(k, kresli, POLE, { dlazdice: () => ({ ctvrtiny }) }); } });
    await pristan(p, POLE);
    const { y, strop } = await postav(p);
    await p.waitForTimeout(1500);
    const n = 2 ** 18, x0 = Math.floor((POLE[0] + 180) / 360 * n), y0 = Math.floor((1 - Math.asinh(Math.tan(POLE[1] * RAD)) / Math.PI) / 2 * n);
    // Každá úroveň má vlastní čtvrtiny. U kraje nejjemnější se dvě prolínají, tam neměříme.
    const okno = ['x', 'y'].map(o => { const v = dotazy.filter(d => d.z === 18).map(d => d[o]); return [Math.min(...v) + .5, Math.max(...v) + .5]; });
    const body = [];
    for (let i = -1; i <= 2; i++) for (let j = -1; j <= 2; j++) for (let k = 0; k < 4; k++) {
      const u = x0 + i + (k % 2 * .5 + .25), v = y0 + j + (Math.floor(k / 2) * .5 + .25);
      if (u < okno[0][0] || u > okno[0][1] || v < okno[1][0] || v > okno[1][1]) continue;
      const [a, c] = rohDlazdice(18, u, v, POLE);
      if (Math.max(Math.abs(a), Math.abs(c)) < 185) body.push([a, c, k]);
    }
    const volne = await volno(p, body.map(v => v.slice(0, 2)), 16), vyber = body.filter(v => volne.some(([x, z]) => x === v[0] && z === v[1]));
    const barvy = await cti(p, await kolmo(p, 400, Math.max(250, strop - y + 60)), 400, vyber, 7);
    const vysledek = [0, 1, 2, 3].map(k => { const c = barvy.filter((_, i) => vyber[i][2] === k); assert.ok(c.length, 'Pro barvu ' + k + ' není volné místo'); return [0, 1, 2].map(o => c.reduce((s, v) => s + v[o], 0) / c.length); });
    const a = vysledek.map(lab), c = ctvrtiny.map(lab), jas = c.reduce((s, v) => s + v[0], 0) / 4 - a.reduce((s, v) => s + v[0], 0) / 4;
    const odchylky = a.map((v, i) => deltaE([v[0] + jas, v[1], v[2]], c[i]));
    console.log('barvy · ΔE', odchylky.map(v => v.toFixed(1)).join(', '), '· na obrazovce', vysledek.map(v => v.map(Math.round).join('/')).join(' '));
    assert.ok(Math.max(...odchylky) <= 6, 'Barva snímku se ve hře změnila');
    assert.deepEqual(p.chyby, []);
    await kontext.close();
  },

  // Barva vody patří místu na snímku i poté, co hráč odejde od středu výřezu
  // a scéna se s ním posune. Rybník v Telči dostane purpurový čtverec.
  async voda(b, kresli) {
    const ctverec = { x: 300, z: -120, r: 90, s: 90 };
    const { kontext, p } = await stranka(b, { priprav: k => sluzby(k, kresli, TELC, { dlazdice: () => ({ krize: [ctverec] }) }) });
    await pristan(p, TELC);
    const { y } = await postav(p);
    const cervena = [];
    for (const x of [0, 400]) {
      await p.evaluate(x => { window.shora.fyzika.p.x = x; }, x);
      await p.waitForFunction(x => Math.abs(window.shora.pocatek.x - Math.round(x / 256) * 256) < 1, x);
      await p.waitForTimeout(700);
      const body = [[270, -104], [300, -100], [330, -108], [104, -128], [152, -112]];
      const mokro = await p.evaluate(body => { const { heights, hloubky, size, step } = window.shora.data; return body.every(([x, z]) => { const k = Math.round(x / step) + (size - 1) / 2 + size * (Math.round(z / step) + (size - 1) / 2); return heights[k] <= 0 || hloubky?.[k] > 0; }); }, body);
      assert.ok(mokro, 'Zkušební body neleží na vodě');
      const barvy = await cti(p, await kolmo(p, 900, 400), 900, body, 5);
      const pomer = barvy.map(([r, g]) => r / Math.max(1, g));
      cervena.push([Math.min(...pomer.slice(0, 3)), Math.max(...pomer.slice(3))]);
    }
    console.log('voda · poměr červené k zelené ve čtverci a mimo něj', cervena.map(v => v.map(c => c.toFixed(2)).join(' : ')).join(' · po posunu scény '), '· země', y.toFixed(0), 'm');
    for (const [uvnitr, vne] of cervena) assert.ok(uvnitr > vne * 1.25, 'Voda má barvu jiného místa');
    assert.deepEqual(p.chyby, []);
    await kontext.close();
  },

  // Ledovcové jezero, laguna nad pískem i růžové jezero zůstanou světlé.
  // Šedobílý odlesk slunce nebo mrak na snímku vodu nerozsvítí.
  async laguna(b, kresli) {
    const ctverec = { x0: 0, z0: 0, x1: 1, z1: 1 }, ctvrtiny = [[9, 52, 78], [91, 220, 225], [205, 212, 216], [226, 124, 100]];
    const obraz = await kresli({ ...ctverec, bodu: 1024, ctvrtiny, zrno: 2 }), mapa = await kresli({ ...ctverec, zaklad: 'rgb(0,100,200)', png: true });
    const { kontext, p } = await stranka(b, { priprav: k => sluzby(k, kresli, ZENEVA, { dlazdice: () => 404, druzice: () => obraz, voda: () => mapa }) });
    await pristan(p, ZENEVA);
    await postav(p);
    await p.waitForTimeout(1500);
    const barvy = await cti(p, await kolmo(p, 1000, 400), 1000, [[-300, -300], [300, -300], [-300, 300], [300, 300]], 60);
    const [tmava, laguna, odlesk, ruzova] = barvy.map(v => lab(v)[0]);
    console.log('laguna · světlost L tmavá', tmava.toFixed(0), '· laguna', laguna.toFixed(0), '· odlesk', odlesk.toFixed(0), '· růžová', ruzova.toFixed(0), '· na obrazovce', barvy.map(v => v.map(Math.round).join('/')).join(' '));
    // Dokud měla všechna voda stejný strop jasu, vyšlo 42, 43, 46 a 46.
    assert.ok(laguna > tmava + 15 && laguna > odlesk + 12, 'Laguna ztratila jas');
    assert.ok(ruzova > odlesk + 3 && barvy[3][0] > barvy[3][2] * 1.15, 'Růžové jezero ztratilo barvu');
    assert.ok(odlesk < 55, 'Odlesk na snímku vodu rozsvítil');
    assert.deepEqual(p.chyby, []);
    await kontext.close();
  },

  // Výpadky. Scéna se vždy načte a nikde nezůstane černá ani bílá plocha.
  async vypadky(b, kresli) {
    // Bez zrna by byl JPEG tak malý, že by ho hra brala jako prázdný oceán.
    const jasny = await kresli({ x0: 0, z0: 0, x1: 1, z1: 1, zaklad: 'rgb(98,104,80)', zrno: 4 });
    const stav = {}, dosud = {};
    const { kontext, p } = await stranka(b, { priprav: k => sluzby(k, kresli, POLE, {
      dlazdice: d => stav.dlazdice(d), druzice: u => stav.druzice(u, jasny), zaloha: () => stav.zaloha && jasny,
    }) });
    for (const [nazev, dlazdice, druzice, ceka, zaloha] of [
      ['vše selže', () => 500, () => 503, { chyb: [61, 97], dlazdic: 0 }],
      ['každá třetí selže', ({ x, y }) => (x + y) % 3 ? {} : 'chyba', (_, j) => j, { dlazdic: [64, 65], chyb: [32, 33] }],
      ['odpověď až po startu', async () => { await stav.brana; return {}; }, async (_, j) => { await stav.brana; return j; }, { dlazdic: [61, 97] }],
      ['hranice bez dlaždic', ({ x, y, z }) => rohDlazdice(z, x, y, POLE)[0] > 40 ? 404 : {}, (_, j) => j],
      ['jen vnitřní družice selže', () => ({}), (u, j) => /bbox=(-?[\d.]+),[^,]+,(-?[\d.]+)/.exec(u).slice(1).reduce((a, v) => v - a, 0) < 40000 ? 503 : j],
      ['družici zastoupí záloha', () => 404, () => 503, { dlazdic: 0, chybDruzice: 0 }, true],
    ]) {
      let pust;
      Object.assign(stav, { dlazdice, druzice, zaloha, brana: new Promise(ok => { pust = ok; }) });
      const pristani = pristan(p, POLE);
      const naStartu = await (await p.waitForFunction(() => {
        const m = document.getElementById('zp')?.mereni;
        return m?.startMs > 0 && { ...m.letecky };
      })).jsonValue();
      pust();
      await pristani;
      const { y, strop } = await postav(p);
      await p.waitForTimeout(900);
      const m = await p.evaluate(() => { const { startMs, letecky } = document.getElementById('zp').mereni; return { startMs, letecky, zdroje: document.querySelector('.zp-zdroje').textContent }; });
      // Podíl letního snímku a jméno poskytovatele jen tehdy, když je opravdu vidět.
      assert.deepEqual(m.letecky.leto.filter(Boolean), zaloha ? [1, 1] : [], nazev + ': záloha ' + JSON.stringify(m.letecky.leto));
      assert.equal(m.zdroje.includes('EOxCloudless'), !!zaloha, nazev + ': ' + m.zdroje);
      const url = await kolmo(p, 1200, Math.max(250, strop - y + 60));
      const [cerne, bile] = await p.evaluate(async url => {
        const o = await createImageBitmap(await (await fetch(url)).blob()), g = new OffscreenCanvas(256, 256).getContext('2d', { willReadFrequently: true });
        g.drawImage(o, 0, 0, 256, 256);
        const d = g.getImageData(0, 0, 256, 256).data; let c = 0, w = 0;
        for (let i = 0; i < d.length; i += 4) { c += Math.max(d[i], d[i + 1], d[i + 2]) < 14; w += Math.min(d[i], d[i + 1], d[i + 2]) > 246; }
        return [c / 65536, w / 65536];
      }, url);
      console.log('výpadky ·', nazev, '· start', m.startMs, 'ms ·', JSON.stringify(m.letecky), '· černé', (cerne * 100).toFixed(2), '% · bílé', (bile * 100).toFixed(2), '%');
      assert.ok(cerne < .01 && bile < .01, 'Zůstala prázdná plocha');
      // Nedodanou dlaždici hra po osmi sekundách zkusí znovu. Když se vytížený počítač rozjíždí
      // déle, stihne se to už během startu a chyb je víc.
      const znovu = m.startMs > 7000;
      for (const [k, v] of Object.entries(ceka || {})) assert.ok([v].flat().includes(m.letecky[k]) || k === 'chyb' && znovu && m.letecky[k] > Math.min(...[v].flat()), `${nazev} · ${k} ${m.letecky[k]}`);
      dosud[nazev] = { ...m, naStartu };
      await opust(p);
    }
    // Pomalá služba hru nezdrží. Test odpovědi pustí, až hra naběhne, čekající hra by se tu zasekla.
    const pred = dosud['odpověď až po startu'].naStartu;
    assert.ok(pred.stav === 'nacita' && !pred.dlazdic, 'Hra na snímky čekala');
    assert.ok(dosud['hranice bez dlaždic'].letecky.mimo > 10 && !dosud['hranice bez dlaždic'].letecky.chyb);
    assert.deepEqual(p.chyby, []);
    await kontext.close();
  },

  // Když se spojení ztratí uprostřed přistání, hra se na snímky znovu neptá.
  // Bez mezipaměti se tu nenačtou ani soubory webu, přistání proto nedoběhne
  // a chyby stránky se nehodnotí.
  async odpojeni(b, kresli) {
    let dotazu = 0;
    const { kontext, p } = await stranka(b, { priprav: k => sluzby(k, kresli, POLE, {
      dlazdice: () => { dotazu++; return 'chyba'; }, druzice: () => { dotazu++; return 503; },
    }) });
    const pristani = pristan(p, POLE).catch(() => {});
    while (dotazu < 4) await p.waitForTimeout(20);
    await kontext.setOffline(true);
    await p.waitForTimeout(400);
    const naZacatku = dotazu;
    // Opakování po výpadku by přišlo do 0,9 a 2,5 vteřiny.
    await p.waitForTimeout(3500);
    console.log('odpojení · dotazů', naZacatku, '→', dotazu);
    assert.equal(dotazu, naZacatku);
    await kontext.close();
    await pristani;
  },

  // Na státní hranici posílá ČÚZK PNG s průhledným okrajem, za ní prázdné PNG.
  // Skutečná část se nakreslí, v průhledné nesmí prosvítat předchozí dlaždice.
  async hranice(b, kresli) {
    // Hranice půlí dlaždici pod hráčem.
    const x = Math.floor((POLE[0] + 180) / 360 * 2 ** 18), hranice = (rohDlazdice(18, x, 0, POLE)[0] + rohDlazdice(18, x + 1, 0, POLE)[0]) / 2;
    let dotazy;
    const { kontext, p } = await stranka(b, { priprav: async k => { dotazy = await sluzby(k, kresli, POLE, {
      dlazdice: d => rohDlazdice(d.z, d.x + 1, d.y, POLE)[0] <= hranice ? { zaklad: 'rgb(60,90,170)' } : { zaklad: 'rgb(170,80,60)', hranice }, druzice: () => 503,
      vyrez: louka(kresli),
    }); } });
    await pristan(p, POLE);
    const { y: zem, strop } = await postav(p);
    await p.waitForTimeout(900);
    const stav = await p.evaluate(() => document.getElementById('zp').mereni.letecky);
    const url = await kolmo(p, 400, Math.max(250, strop - zem + 60)), [uvnitr, za] = await cti(p, url, 400, [[hranice - 20, 0], [hranice + 20, 0]], 6);
    console.log('hranice · uvnitř', uvnitr.map(Math.round).join(','), '· za', za.map(Math.round).join(','), '·', JSON.stringify(stav));
    assert.ok(uvnitr[0] > uvnitr[1] + 20 && uvnitr[0] > uvnitr[2] + 20, 'Skutečná část hraniční dlaždice chybí');
    assert.ok(za[2] < Math.max(za[0], za[1]), 'Za hranicí prosvítá jiná dlaždice');
    assert.ok(!stav.chyb && stav.mimo > 10 && stav.dlazdic + stav.mimo === 97);
    // Prázdné místo zkusí ještě další zdroj, každého se ale zeptá jen jednou.
    const adresy = dotazy.filter(d => d.z).map(d => [d.zdroj, d.z, d.x, d.y].join());
    assert.equal(new Set(adresy).size, adresy.length, 'Prázdná dlaždice se stahuje opakovaně');
    assert.deepEqual(p.chyby, []);
    await kontext.close();

    // Na hranici se Slovenskem doplní chybějící polovinu soused.
    const mez = 40, zdroje = {};
    const druhy = await stranka(b, { priprav: k => sluzby(k, kresli, HODONIN, { dlazdice: d => {
      zdroje[d.zdroj] = (zdroje[d.zdroj] || 0) + 1;
      if (d.zdroj === 'sk') return { zaklad: 'rgb(60,90,170)' };
      const [od, po] = [0, 1].map(i => rohDlazdice(d.z, d.x + i, d.y, HODONIN)[0]);
      return po <= mez ? { zaklad: 'rgb(170,80,60)' } : od >= mez ? 404 : { zaklad: 'rgb(170,80,60)', hranice: mez };
    }, druzice: () => 503 }) });
    await pristan(druhy.p, HODONIN);
    const vyska = await postav(druhy.p);
    await druhy.p.waitForTimeout(900);
    // Měří se na poli severně od lužního lesa, v lese by barvu snímku zakryly koruny.
    const [cesko, slovensko] = await cti(druhy.p, await kolmo(druhy.p, 400, Math.max(250, vyska.strop - vyska.y + 60)), 400, [[mez - 20, -120], [mez + 20, -120]], 6);
    const oba = await druhy.p.evaluate(() => document.querySelector('.zp-zdroje').textContent);
    console.log('hranice · dva úřady', JSON.stringify(zdroje), '·', cesko.map(Math.round).join(','), '·', slovensko.map(Math.round).join(','), '·', oba);
    assert.ok(cesko[0] > cesko[2] + 60 && slovensko[2] > slovensko[0] + 60, 'Soused chybějící část nedoplnil');
    assert.ok(oba.includes('ČÚZK') && oba.includes('GKÚ'), 'Chybí uvedení obou zdrojů');
    assert.deepEqual(druhy.p.chyby, []);
    await druhy.kontext.close();
  },

  // Voda za výřezem. Na jezeře s nerovným výškopisem musí tmavý družicový snímek
  // odrážet nebe jako blízká hladina, zakalený prales musí i na rovině zůstat zelený.
  // Kde je voda, poví mapa pokryvu, bez ní hra soudí podle barvy.
  // Vlastní hladina jezera končí na okraji výřezu, hladina moře 4,5 km od hráče.
  async jezero(b, kresli) {
    for (const [nazev, bod, azimut, hladina, zaklad, dalky, mapa] of [
      ['voda', QUEENSTOWN, 210, 310, 'rgb(5,22,40)', [1000, 1240, 1600, 2200, 3000, 4000, 5000]],
      ['prales', NICE, 180, 0, 'rgb(32,55,39)', [5000, 5500]],
      ['voda podle mapy', NICE, 180, 0, 'rgb(32,55,39)', [5000, 5500], 'rgb(0,100,200)'],
    ]) {
      const obraz = await kresli({ x0: 0, z0: 0, x1: 1, z1: 1, zaklad, zrno: 4 });
      const { kontext, p } = await stranka(b, { priprav: k => sluzby(k, kresli, bod, { dlazdice: () => 404, druzice: () => obraz, voda: mapa && (() => kresli({ x0: 0, z0: 0, x1: 1, z1: 1, zaklad: mapa, png: true })) }) });
      await pristan(p, bod);
      await postav(p);
      await p.waitForTimeout(1500);
      const { url, body, druzic } = await p.evaluate(([uhel, hladina, dalky]) => {
        const { T, pocatek, snimek } = window.shora, s = Math.sin(uhel), c = Math.cos(uhel);
        const k = new T.PerspectiveCamera(50, 16 / 9, 1, 60000);
        k.position.set(-pocatek.x, hladina + 200 - pocatek.y, -pocatek.z);
        k.rotation.set(-.12, -uhel, 0, 'YXZ'); k.updateMatrixWorld();
        const url = snimek(1280, 720, k), body = dalky.map(r => {
          const d = r / Math.max(Math.abs(s), Math.abs(c)), v = new T.Vector3(d * s, hladina - d * d / 12742000, -d * c).sub(pocatek).project(k);
          return [v.x * 640, -v.y * 360];
        });
        return { url, body, druzic: document.getElementById('zp').mereni.letecky.bajtuDruzice };
      }, [azimut * RAD, hladina, dalky]);
      const barvy = await cti(p, url, 1280, body, 2), skok = Math.max(...barvy.slice(1).map((v, i) => deltaE(lab(v), lab(barvy[i]))));
      console.log('jezero ·', nazev, '·', barvy.map((v, i) => dalky[i] + ' m ' + v.map(Math.round).join(',')).join(' · '), '· skok ΔE', skok.toFixed(1));
      assert.ok(druzic > 0, 'Umělý snímek se nepoužil');
      if (nazev === 'voda') assert.ok(skok < 7, 'Vzdálené jezero nenavazuje: ' + skok.toFixed(1));
      else if (mapa) for (const [, g, m] of barvy) assert.ok(m > g, 'Voda podle mapy zůstala zelená');
      else for (const [r, g, m] of barvy) assert.ok(g > r + 6 && g > m + 6, 'Prales se zbarvil jako voda');
      assert.deepEqual(p.chyby, []);
      await kontext.close();
    }
  },

  // Bílá na družicovém snímku: solná pláň zůstane bílá až k obzoru. Zimní sníh
  // v horách v létě nahradí letní mozaika, bez ní barva okolní země. Ledovec,
  // který je bílý i v létě, zůstane. V zimě se sníh zase ukáže.
  async snih(b, kresli) {
    const bila = [255, 255, 255], zeme = [128, 104, 76], louka = [70, 112, 52], mista = [];
    for (let z = -1900; z <= 1900; z += 380) for (const x of [-1950, -1750, 1750, 1950]) mista.push([x, z]);
    for (const [nazev, bod, ctvrtiny, letni] of [['solná pláň', UYUNI, [bila, bila, bila, bila]], ['hory', ZERMATT, [zeme, bila, zeme, bila]],
      ['hory s ledovcem', ZERMATT, [zeme, bila, zeme, bila], [louka, louka, louka, bila]]]) {
      const cely = o => kresli({ x0: 0, z0: 0, x1: 1, z1: 1, ctvrtiny: o, zrno: 4 });
      const { kontext, p } = await stranka(b, { priprav: k => sluzby(k, kresli, bod, { dlazdice: () => 404, druzice: () => cely(ctvrtiny), zaloha: letni && (() => cely(letni)) }) });
      await pristan(p, bod, 14);
      await postav(p);
      // Průměrná barva krajiny za výřezem vlevo a vpravo od místa přistání.
      const strany = async obdobi => {
        await p.evaluate(o => { window.shora.stav.obdobi = o; }, obdobi);
        await p.waitForTimeout(500);
        // Selhání zálohy hra po dvou a půl vteřinách nezkouší, hlavní snímek má.
        await p.waitForFunction(() => !document.getElementById('zp').mereni.letecky.druzice);
        await p.waitForTimeout(700);
        const barvy = (await cti(p, await kolmo(p, 4200, 3000), 4200, mista, 40)).map(lab);
        const prumer = kde => { const v = barvy.filter((_, i) => kde(...mista[i])); return [0, 1, 2].map(j => v.reduce((a, b) => a + b[j], 0) / v.length); };
        return letni ? [prumer((x, z) => x < 0), prumer((x, z) => x > 0 && z < -300), prumer((x, z) => x > 0 && z > 300)] : [prumer(x => x < 0), prumer(x => x > 0)];
      };
      const leto = await strany('leto'), text = v => v.map(b => b.map(Math.round).join('/')).join(' a ');
      if (letni) {
        const zima = await strany('zima'), znovu = await strany('leto');
        console.log('sníh ·', nazev, '· léto', text(leto), '· zima', text(zima), '· znovu léto', text(znovu));
        for (const [zem, svah, led] of [leto, znovu]) {
          assert.ok(svah[1] < -8 && svah[0] < 60 && deltaE(zem, svah) < 14, 'Sníh nenahradila letní louka: ' + text(leto));
          assert.ok(led[0] - svah[0] > 20 && Math.hypot(led[1], led[2]) < 12, 'Ledovec zmizel: ' + text(leto));
        }
        assert.ok(zima[1][0] - leto[1][0] > 20 && zima[0][1] > leto[0][1] + 6, 'V zimě sníh chybí: ' + text(zima));
      } else if (nazev === 'hory') {
        const zima = await strany('zima');
        console.log('sníh ·', nazev, '· léto', text(leto), '· zima', text(zima));
        // Vpravo se doplní i kresba skal, odstín ale zůstane po okolní zemi.
        assert.ok(deltaE(...leto) < 14 && leto[1][0] < 60 && leto[1][1] > -3, 'Zimní sníh zůstal v létě: ' + text(leto));
        assert.ok(zima[1][0] - leto[1][0] > 20, 'V zimě sníh chybí: ' + text(zima));
      } else {
        console.log('sníh ·', nazev, '·', text(leto));
        for (const [l, a, c] of leto) assert.ok(l > 86 && Math.hypot(a, c) < 9, 'Solná pláň není bílá: ' + text(leto));
      }
      assert.deepEqual(p.chyby, []);
      await kontext.close();
    }
  },

  // Kde žádný úřad snímky nenabízí, zeptá se hra jen Esri. Na moři má Esri náhradní obrázek
  // „bez dat“ a hra to po několika pokusech vzdá. Za polárním kruhem mapy a při úspoře dat neodejde nic.
  async svet(b, kresli) {
    const { ORTOFOTA } = await import('../assets/planeta/ortofota.js'), bezDat = Buffer.alloc(ORTOFOTA.esri.prazdna);
    const vyrez = louka(kresli);
    for (const [nazev, bod, priprav, druzic, [od, nejvic] = [0, 0], dlazdice = () => ({})] of [
      ['Uluru', ULURU, null, 2, [60, 200]],
      ['oceán', [-150.2, -38.6], null, 2, [1, 66], () => ({ telo: bezDat })],
      ['pól', [40, 84.6], null, 0],
      ['Save-Data v Česku', POLE, k => k.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true })), 0],
    ]) {
      let dotazy;
      const { kontext, p } = await stranka(b, { priprav: async k => { await priprav?.(k); dotazy = await sluzby(k, kresli, bod, { dlazdice, druzice: () => 503, vyrez }); } });
      await pristan(p, bod, 12);
      const stav = await p.evaluate(() => document.getElementById('zp').mereni.letecky);
      const adresy = new Set(dotazy.filter(d => d.druzice).map(d => d.druzice));
      console.log('svět ·', nazev, '· dlaždic', dotazy.filter(d => d.z).length, '· družice', adresy.size, '·', JSON.stringify(stav));
      const ostre = dotazy.filter(d => d.z);
      assert.ok(ostre.length >= od && ostre.length <= nejvic, nazev + ': dotazů na letecký snímek ' + ostre.length);
      assert.ok(ostre.every(d => d.zdroj === 'esri'), nazev + ': jiný zdroj než Esri');
      assert.equal(adresy.size, druzic, nazev + ': družicových snímků');
      // Adresa nese jen zaokrouhlený střed okolí, ne přesné místo.
      for (const a of adresy) assert.ok(!a.includes(String(bod[0])) && !a.includes(String(bod[1])));
      assert.deepEqual(p.chyby, []);
      await kontext.close();
    }
  },

  // Přelet do sousedního výřezu a zpět. Barva pevných bodů krajiny nesmí poskočit.
  async cesta(b, kresli) {
    // Koruny se hýbou ve větru a za rychlého letu se staví až po dílech.
    // Zkouška proto sleduje jen zem bez stromů a jejich stínů.
    const bezStromu = async r => {
      const o = await r.fetch();
      let s = await o.text();
      for (const [co, cim] of [["m.userData.druh = 'strom';", "{ m.userData.druh = 'strom'; m.layers.set(7); }"], ['skupina.add(h);', 'h.layers.set(7); skupina.add(h);'], ['podStromy(zaklad.data,noc,dosah,sezona,snih);', '$&\n  podrost.pridej = () => {};'], ['stiny.pridejKoruny(', '(() => {})(']]) {
        assert.equal(s.split(co).length, 2, 'Test neodpovídá krajina.js.');
        s = s.replace(co, cim);
      }
      await r.fulfill({ response: o, body: s });
    };
    const { kontext, p } = await stranka(b, { priprav: async k => { await k.route('**/planeta/krajina.js*', bezStromu); await sluzby(k, kresli, POLE, {
      dlazdice: ({ x, y, z }) => { const k = 2 ** (z - 15), u = Math.floor(x / k), v = Math.floor(y / k); return { zaklad: `rgb(${92 + u % 4 * 14},${104 + v % 3 * 12},${70 + (u + v) % 3 * 12})` }; },
      druzice: async () => kresli({ x0: 0, z0: 0, x1: 1, z1: 1, zaklad: 'rgb(120,122,96)' }),
    }); } });
    await pristan(p, POLE);
    await postav(p);
    await p.evaluate(() => {
      window.pohledShora = null;
      const { fyzika, data, postava } = window.shora, od = data.origin, k = 111320, c = Math.cos(od[1] * Math.PI / 180);
      // Postava před kamerou by některé body zakryla.
      postava.model.traverse(o => o.layers.set(7));
      Object.assign(fyzika.p, { leti: true, vyska: 260, y: fyzika.p.y + 260, smer: Math.PI / 2, sklon: -.35, stoji: false });
      window.zaznam = [];
      // Body v krajině mají pevné zeměpisné souřadnice, výřez se pod nimi vymění.
      // Tam se mění nejdřív u 562 metrů, zpět u 462 metrů, a oba výřezy sahají k 1280.
      const body = [];
      for (let z = -160; z <= 160; z += 40) for (const x of [420, 560, 700, 820, 940, 1060, 1130, 1170, 1210, 1250, 1265]) body.push([x, z]);
      const P = WebGL2RenderingContext.prototype, spoj = P.linkProgram;
      let programu = 0;
      P.linkProgram = function (...a) { programu++; return spoj.apply(this, a); };
      const platno = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
      window.poSnimku = ({ kamera, pocatek, data, platno: obraz, T, merit }) => {
        if (platno.canvas.width !== obraz.width) Object.assign(platno.canvas, { width: obraz.width, height: obraz.height });
        platno.drawImage(obraz, 0, 0);
        const [lon, lat] = data.origin, barvy = body.map(([x, z]) => {
          const mx = x - (lon - od[0]) * k * c, mz = z + (lat - od[1]) * k;
          const i = Math.round(mx / data.step) + (data.size - 1) / 2, j = Math.round(mz / data.step) + (data.size - 1) / 2;
          if (i < 0 || j < 0 || i >= data.size || j >= data.size) return null;
          const v = new T.Vector3(mx, data.heights[i + j * data.size], mz).sub(pocatek);
          const dal = v.distanceTo(kamera.position);
          v.project(kamera);
          if (Math.abs(v.x) > .95 || Math.abs(v.y) > .95 || v.z > 1 || v.z < (kamera.reversedDepth ? 0 : -1)) return null;
          const d = platno.getImageData(Math.round((v.x * .5 + .5) * obraz.width) - 2, Math.round((.5 - v.y * .5) * obraz.height) - 2, 5, 5).data, s = [0, 0, 0];
          for (let q = 0; q < 100; q += 4) for (const o of [0, 1, 2]) s[o] += d[q + o] / 25;
          return { barva: s, dal };
        });
        window.zaznam.push({ prechody: merit.prechody, barvy, programu });
        if (window.zaznam.length > 4000) window.zaznam.shift();
      };
    });
    const kl = p.keyboard;
    await kl.down('Shift');
    for (const [klavesa, n] of [['w', 1], ['s', 2]]) {
      await kl.down(klavesa);
      await p.waitForFunction(n => document.getElementById('zp').mereni.prechody === n, n, { timeout: 180000 });
      await p.waitForTimeout(350);
      await kl.up(klavesa);
      const zaznam = await p.evaluate(() => window.zaznam), i = zaznam.findIndex(v => v.prechody === n);
      assert.ok(i > 3, 'Přechod se nezaznamenal');
      // Stejný úsek před výměnou ukazuje, o kolik se barva mění samotným letem.
      const skoky = [], bezne = [];
      for (let o = 0; o < zaznam[i].barvy.length; o++) {
        const [a, c] = [zaznam[i - 1].barvy[o], zaznam[i].barvy[o]];
        if (a && c) skoky.push(deltaE(lab(a.barva), lab(c.barva)));
        for (let q = 2; q < 12 && i - q - 1 >= 0; q++) { const [u, v] = [zaznam[i - q - 1].barvy[o], zaznam[i - q].barvy[o]]; if (u && v) bezne.push(deltaE(lab(u.barva), lab(v.barva))); }
      }
      skoky.sort((a, b) => a - b); bezne.sort((a, b) => a - b);
      assert.ok(skoky.length >= 8, 'Málo bodů v záběru: ' + skoky.length);
      const median = skoky[Math.floor(skoky.length / 2)], prelozeno = zaznam[i].programu - zaznam[i - 1].programu;
      console.log('cesta · přechod', n, '· shaderů přeloženo', prelozeno, '· bodů', skoky.length, '· ΔE při výměně medián', median.toFixed(1), 'největší', skoky.at(-1).toFixed(1), '· běžně do', (bezne.at(-1) || 0).toFixed(1));
      assert.ok(median <= 1 && skoky.at(-1) <= 4, 'Obraz při výměně výřezu poskočil');
      // Nový svět převezme shadery od předchozího. Překlad všech by obraz na třetinu sekundy zastavil.
      assert.ok(prelozeno <= 2, `Při výměně se překládalo ${prelozeno} shaderů`);
    }
    await kl.up('Shift');
    assert.deepEqual(p.chyby, []);
    await kontext.close();
  },
};

(async () => {
  const b = await prohlizec(chromium), vyber = process.argv.slice(2);
  try {
    const kresli = await kreslic(b);
    for (const [nazev, zkus] of Object.entries(zkousky)) if (!vyber.length || vyber.includes(nazev)) await zkus(b, kresli);
    console.log('Skutečné snímky v pořádku.');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
