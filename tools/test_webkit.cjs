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
    // Ticho: test nesmí nic předčítat ani přehrávat nahlas (ani při spuštění na počítači).
    await context.addInitScript(() => {
      try {
        const s = window.speechSynthesis;
        if (s) { s.getVoices = () => []; s.speak = () => {}; }
        const prehraj = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function play() { this.muted = true; return prehraj.call(this); };
      } catch { /* bez řeči */ }
      // Nabídka prohlídky na novém zařízení (dávka 563) by překryla, co test měří – zařízení se tváří jako známé.
      try { if (!localStorage.getItem('globus-uvitani')) localStorage.setItem('globus-uvitani', 'hotovo'); } catch { /* about:blank */ }
    });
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
      // Dávka 549: 🎯 Hraj → Kvízy → Kvíz na mapě (List).
      await klikni(page, '#hraj-tlacitko');
      await page.evaluate(() => { const o = window.globus.ovladani; for (let i = 0; i < 20 && o.stranka !== 'hraj'; i++) o.zpet(); });
      await klikni(page, '#list-telo .list-karta[data-stranka="skupina:kvizy"]');
      await klikni(page, '#list-telo .list-dlazdice[data-klic="kviz"]');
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
        // Před první hrou ukázka pravidel (E001) – Hrát ▶ ji zavře a hra začne.
        const navod = !!document.querySelector('#souboj .souboj-navod');
        document.querySelector('#souboj .souboj-navod-hrat')?.click();
        const naTahu = () => s.hra?.faze === 'tah' && !s.hra.hraci[s.hra.naTahu].pc && document.querySelector('#souboj .souboj-moznosti .stitek');
        for (let i = 0; i < 500 && !naTahu(); i++) await cekej(50);
        const v = { tah: !!naTahu(), mapa: s.hra?.mapa, hradu: document.querySelectorAll('.souboj-hrad').length, navod };
        document.querySelector('#souboj .souboj-moznosti .stitek')?.click();
        for (let i = 0; i < 100 && !s.otazkaTed; i++) await cekej(50);
        v.otazka = !!s.otazkaTed;
        s.zavri({ ulozit: false });
        return v;
      });
      ocekavej(souboj.navod && souboj.tah && souboj.otazka && souboj.mapa === 'cesko' && souboj.hradu === 2, `Souboj: ukázka pravidel, rychlá hra začne a tah položí otázku (${JSON.stringify(souboj)})`);
    }

    krok('nápověda a nastavení');
    // Dávka 549: 🛂 Moje → Nastavení a pomoc → Nastavení.
    await klikni(page, '#moje-tlacitko');
    await page.evaluate(() => { const o = window.globus.ovladani; for (let i = 0; i < 20 && o.stranka !== 'moje'; i++) o.zpet(); });
    await klikni(page, '#list-telo .list-karta[data-stranka="skupina:nastaveni"]');
    await klikni(page, '#list-telo .list-dlazdice[data-klic="nastaveni"]');
    await page.waitForSelector('#napoveda[open] .napoveda-nastaveni', { timeout: 15_000 });
    await page.$eval('#napoveda .napoveda-prepinac:has(input) input', (el) => el.click());
    await page.evaluate(() => document.querySelector('#napoveda').close());

    krok('hry: pexeso');
    // Dávka 549: 🎯 Hraj → Hry → Pexeso.
    await klikni(page, '#hraj-tlacitko');
    await page.evaluate(() => { const o = window.globus.ovladani; for (let i = 0; i < 20 && o.stranka !== 'hraj'; i++) o.zpet(); });
    await klikni(page, '#list-telo .list-karta[data-stranka="skupina:hry"]');
    await klikni(page, '#list-telo .list-dlazdice[data-klic="pexeso"]');
    // Dlaždice sama otevře rovnou pexeso (nastavení s tlačítkem Hrát), ne nabídku všech her.
    await page.waitForSelector('#hry[open] .tlacitko-start', { timeout: 15_000 });
    await klikni(page, '#hry .tlacitko-start');
    await page.waitForSelector('#hry .pexeso-karta', { timeout: 15_000 });
    await page.$$eval('#hry .pexeso-karta', (k) => { k[0].click(); k[1].click(); });
    await page.waitForTimeout(300);
    ocekavej(await page.$('#hry .pexeso-karta.otocena'), 'kartička pexesa se otočí');
    await page.evaluate(() => document.querySelector('#hry').close());

    krok('pas');
    // Dávka 549: 🛂 Moje → Pas a sbírky → Cestovatelský pas.
    await klikni(page, '#moje-tlacitko');
    await page.evaluate(() => { const o = window.globus.ovladani; for (let i = 0; i < 20 && o.stranka !== 'moje'; i++) o.zpet(); });
    await klikni(page, '#list-telo .list-karta[data-stranka="skupina:pas"]');
    await klikni(page, '#list-telo .list-dlazdice[data-klic="pas"]');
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

      krok('iPad: vítr, kreslení a časová osa');
      await page.route((u) => u.hostname === 'api.open-meteo.com' && u.search.includes('wind_speed_10m'), (route) => {
        const n = new URL(route.request().url()).searchParams.get('latitude').split(',').length;
        route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
          body: JSON.stringify(Array.from({ length: n }, (_, i) => ({ current: { wind_speed_10m: 5 + (i % 9), wind_direction_10m: (i * 41) % 360 } }))) });
      });
      // Dlaždice nabídky přes List (dávka 549): projde skupiny všech tří domovů a klepne na dlaždici podle začátku názvu.
      const objevuj = async (nazev) => {
        await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); });
        const nasel = await page.evaluate((n) => {
          const o = window.globus.ovladani;
          for (const domov of ['objevuj', 'hraj', 'moje']) {
            o.otevri(domov, { fokus: false });
            for (let i = 0; i < 20 && o.stranka !== domov; i++) o.zpet();
            for (const s of [...document.querySelectorAll('#list-telo .list-karta[data-stranka^="skupina:"]')].map((b) => b.dataset.stranka)) {
              document.querySelector(`#list-telo .list-karta[data-stranka="${s}"]`).click();
              const b = [...document.querySelectorAll('#list-telo .list-dlazdice')].find((x) => x.querySelector('strong').textContent.startsWith(n));
              if (b) { b.click(); return true; }
              o.zpet();
            }
          }
          o.zavri();
          return false;
        }, nazev);
        if (!nasel) throw new Error(`dlaždice „${nazev}“ v nabídce není`);
      };
      const naObrazovce = (sel) => page.evaluate((s) => {
        const r = document.querySelector(s).getBoundingClientRect();
        return r.width > 0 && r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
      }, sel);
      // Vítr je od dávky 549 přepínač: 🚀 Objevuj → Na glóbu → Živě → Vítr teď.
      await page.evaluate(() => window.globus.ovladani.otevri('vrstvy:zive'));
      await klikni(page, '#list:not([hidden]) #vrstva-vitr + .prepinac-ui');
      await page.waitForFunction(() => document.querySelector('.vitr-platno'), null, { timeout: 30_000 });
      await page.waitForTimeout(1500);
      const vitr = await page.evaluate(() => {
        const c = document.querySelector('.vitr-platno');
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let n = 0;
        for (let i = 3; i < d.length; i += 4 * 5) if (d[i] > 0) n += 1;
        document.querySelector('#legenda-mapy .legenda-mapy-vypnout')?.click();
        return n;
      });
      ocekavej(vitr > 100, `vítr se na iPadu kreslí (${vitr} bodů)`);
      await objevuj('Kreslení po glóbu');
      await page.waitForSelector('.kresleni-panel', { timeout: 10_000 });
      ocekavej(await naObrazovce('.kresleni-panel'), 'panel kreslení je celý na obrazovce');
      await page.evaluate(() => [...document.querySelectorAll('.kresleni-panel button')].find((b) => /Hotovo/.test(b.textContent)).click());
      await objevuj('Časová osa Země');
      await page.waitForSelector('dialog#casova-osa-zeme[open]', { timeout: 10_000 });
      ocekavej(await naObrazovce('dialog#casova-osa-zeme'), 'časová osa je celá na obrazovce');
      await page.evaluate(() => document.getElementById('casova-osa-zeme').close());

      krok('iPad: souboj dvou hráčů, raketa a hra na cestovatele');
      await objevuj('Souboj dvou hráčů');
      await page.waitForSelector('dialog#duel[open] .duel-pul.otocena', { timeout: 10_000 });
      await page.evaluate(() => [...document.querySelectorAll('#duel .tlacitko-start')][0].click());
      await page.waitForSelector('#duel .duel-odpoved', { timeout: 5_000 });
      const duel = await page.evaluate(() => {
        const [horni, dolni] = [...document.querySelectorAll('#duel .duel-pul')].map((el) => el.getBoundingClientRect());
        const tlacitka = [...document.querySelectorAll('#duel .duel-odpoved')].every((b) => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.height >= 44; });
        window.globus.duel.zavri();
        return { horni: Math.round(horni.height), dolni: Math.round(dolni.height), tlacitka, vyska: innerHeight };
      });
      ocekavej(Math.abs(duel.horni - duel.dolni) < 4 && duel.horni + duel.dolni <= duel.vyska + 2 && duel.tlacitka, `souboj na iPadu: dvě stejné poloviny, velká tlačítka (${JSON.stringify(duel)})`);
      await objevuj('Přistaň s raketou');
      await page.waitForSelector('dialog#raketa[open] .objevuj-dlazdice', { timeout: 10_000 });
      await page.evaluate(() => document.querySelector('#raketa .objevuj-dlazdice').click());
      await page.waitForSelector('#raketa .raketa-tlacitko', { timeout: 5_000 });
      ocekavej(await naObrazovce('dialog#raketa') && await naObrazovce('#raketa .raketa-motor'), 'raketa i tlačítko motoru jsou na obrazovce');
      await page.evaluate(() => document.getElementById('raketa').close());
      await objevuj('Hra na cestovatele');
      await page.waitForSelector('.cestovatel-panel .cestovatel-moznost', { timeout: 10_000 });
      ocekavej(await naObrazovce('.cestovatel-panel'), 'panel hry na cestovatele je celý na obrazovce');
      await page.evaluate(() => window.globus.cestovatel.ukonci());

      krok('iPad: slovníček, roční období a karta státu s počítáním');
      await objevuj('Slovníček');
      await page.waitForSelector('dialog#slovnicek[open] .slovnicek-pojem', { timeout: 10_000 });
      ocekavej(await naObrazovce('dialog#slovnicek'), 'slovníček je celý na obrazovce');
      await page.evaluate(() => document.getElementById('slovnicek').close());
      await objevuj('Proč máme roční období?');
      await page.waitForSelector('dialog#rocni-obdobi[open] canvas', { timeout: 10_000 });
      ocekavej(await page.waitForFunction(() => /V Praze trvá den/.test(document.querySelector('#rocni-obdobi .rocni-fakta')?.textContent || ''), null, { timeout: 10_000 }).then(() => true, () => false), 'roční období na iPadu počítá délku dne');
      await page.evaluate(() => document.getElementById('rocni-obdobi').close());
      await page.evaluate(() => window.globus.ukazStat('FRA'));
      await page.waitForFunction(() => /un|deux/.test(document.querySelector('#info .karta-navic')?.textContent || ''), null, { timeout: 15_000 });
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
