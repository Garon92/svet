// Kontrola webu v prohlížeči bez okna (spouští ji GitHub Actions před každým nasazením):
// glóbus se vykreslí, v konzoli nejsou chyby z našeho kódu a fungují hlavní části webu – Česko, hledání,
// karta státu, porovnání velikosti, měření a výškový profil, výpravy, škola, pas a stránka pro rodiče, kvízy
// (i fotokvíz, rekordy, dinosauři, hrady, jídla a rodinný kvíz), výzva, tisk, stroj času, pravěká Země, planety,
// hrady a jídla na mapě, svátky, plánovač cesty, „Kde jsem?“, hry (pexeso, kvarteto, skládačka), nápověda,
// anglické názvy, hledání s překlepy, odkazy na stát a výpravu a soubory pro aplikaci do zařízení.
// Lokálně:  npm i playwright && npx playwright install chromium && node tools/test_web.cjs
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT) || 8765; // jiný port: PORT=8767 node tools/test_web.cjs
const ADRESA = `http://localhost:${PORT}`;
const TYPY = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.pbf': 'application/x-protobuf',
  '.webmanifest': 'application/manifest+json',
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
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(soubor).pipe(res);
});

const chyby = [];
let posledni = Date.now();
const casyKroku = [];
let nazevKroku = 'start';
const krok = (text) => {
  const ted = Date.now();
  console.log(`  (${((ted - posledni) / 1000).toFixed(1)} s)\n• ${text}`);
  casyKroku.push([nazevKroku, (ted - posledni) / 1000]);
  nazevKroku = text;
  posledni = ted;
};
// Na GitHubu: časy kroků jako tabulka v souhrnu běhu (nejpomalejší nahoře) – podle ní se posouvají hranice částí.
process.on('exit', (kod) => {
  if (!process.env.GITHUB_STEP_SUMMARY) return;
  casyKroku.push([nazevKroku, (Date.now() - posledni) / 1000]);
  const radky = casyKroku.filter(([, s]) => s >= 0.5).sort((a, b) => b[1] - a[1])
    .map(([n, s]) => `| ${n.replace(/\|/g, '/').slice(0, 90)} | ${s.toFixed(1)} |`);
  const celkem = casyKroku.reduce((a, [, s]) => a + s, 0);
  try {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Část ${process.env.CAST || '1/1'} ${kod ? '❌' : '✅'} – ${Math.round(celkem)} s\n\n`
      + `| krok | s |\n|---|---:|\n${radky.join('\n')}\n\n`);
  } catch { /* souhrn není povinný */ }
});
function ocekavej(podminka, text) {
  if (!podminka) throw new Error(`Neprošlo: ${text}`);
}

// Klik na tlačítko v panelu přímo v DOM: Playwright by jinak čekal na „stabilní“ prvek, a to pod softwarovou
// grafikou při kreslení velkých ploch trvá desítky sekund.
async function klikni(page, selektor, timeout = 15_000) {
  await page.waitForSelector(selektor, { timeout });
  await page.$eval(selektor, (el) => el.click());
}

// Skutečný tah kontroluje i zachycení ukazatele a to, že po puštění neproběhne ještě klepnutí.
async function overVyskyPanelu(page) {
  const vyska = (id) => page.locator(id).evaluate((el) => el.offsetHeight);
  const tahni = async (id, dy) => {
    const madlo = page.locator(id + ' > .madlo-panelu');
    await madlo.waitFor();
    const r = await madlo.boundingBox();
    const x = r.x + r.width / 2, y = r.y + r.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    try { await page.mouse.move(x, y + dy, { steps: 4 }); } finally { await page.mouse.up(); }
  };
  await page.evaluate(() => window.globus.ovladani.otevri('vrstvy:cesko'));
  const vrstvy = await vyska('#list');
  await tahni('#list', -110);
  ocekavej(await vyska('#list') > vrstvy + 40, 'tah nahoru odkryje další vrstvy v nabídce');
  await page.locator('#list .madlo-panelu').press('Enter');
  ocekavej(Math.abs(await vyska('#list') - vrstvy) < 2, 'Enter vrátí nabídku nad mapou do původní výšky');
  await page.evaluate(() => { window.globus.ovladani.zavri(); window.globus.ukazStat('CZE'); });
  const madlo = page.locator('#info .madlo-panelu');
  await madlo.waitFor();
  const karta = await vyska('#info');
  await tahni('#info', -82);
  ocekavej(await vyska('#info') > karta + 40, 'za úchyt se karta vytáhne výš');
  await madlo.press('ArrowDown');
  await tahni('#info', 118);
  ocekavej(await page.locator('#info.sbaleny .info-hlava').isVisible(), 'tažení dolů kartu sbalí bez zavření');
  await madlo.click();
  ocekavej(Math.abs(await vyska('#info') - karta) < 2, 'klepnutí na úchyt rozbalí kartu');
  await klikni(page, '#info .info-ovladani .zavrit');
}

// Stačí počkat na HTML – na vykreslený glóbus čeká test sám (událost „load“ se pod softwarovou grafikou zdrží).
const OTEVRI = { waitUntil: 'domcontentloaded', timeout: 90_000 };

// Počká, až mapa doběhne (dlaždice načtené, nic se nepřekresluje) – pod softwarovou grafikou to chvíli trvá.
// Po napsání počkat na výsledky právě tohoto dotazu, až zmizí nabídka pro prázdné pole.
const cekejNaVysledky = (page, dotaz) => page.waitForFunction((d) => window.globus.hledani?.text === d && !window.globus.hledani.rezimNabidky
  && document.querySelector('#vysledky [role="option"]'), dotaz, { timeout: 30_000 });
const cekejNaKlid = (page) => page.evaluate(() => new Promise((ok) => {
  const m = window.globus.map;
  if (m.loaded() && !m.isMoving()) return ok();
  const t = setTimeout(ok, 60_000);
  m.once('idle', () => { clearTimeout(t); ok(); });
}));

// Kliknutí do mapy na zeměpisné souřadnice (jako by kliklo dítě).
const klikNaMapu = (page, lng, lat) => page.evaluate(([x, y]) => {
  const m = window.globus.map;
  m.fire('click', { point: m.project([x, y]), lngLat: { lng: x, lat: y }, originalEvent: {} });
}, [lng, lat]);

// Počká, až se glóbus načte (styl hotový a na mapě jsou popisky států).
const cekejNaGlobus = async (page, { hry = true } = {}) => {
  await page.waitForFunction(() => window.globus?.map?.isStyleLoaded()
    && window.globus.map.queryRenderedFeatures({ layers: ['staty-popisky-1'] }).length > 0, null, { timeout: 90_000 });
  // Hry se načítají až při prvním otevření (A004) – testy s nimi pracují přímo přes window.globus.hry.
  if (hry) await page.evaluate(() => window.globus.nactiHry?.()).catch(() => {});
};

// Čekání s popisem: když vyprší, chyba řekne, na co se čekalo.
const cekejNa = (page, popis, fn, arg = null, timeout = 30_000) => page.waitForFunction(fn, arg, { timeout, polling: 250 })
  .catch((e) => { throw new Error(`Neprošlo (čekání ${timeout / 1000} s): ${popis} – ${String(e.message).split('\n')[0]}`); });

// Kolik prvků je teď ve zdroji GeoJSON (getData je asynchronní, proto vlastní smyčka).
async function cekejNaData(page, zdroj, minimum = 1, timeout = 15_000) {
  const konec = Date.now() + timeout;
  for (;;) {
    const n = await page.evaluate(async (id) => (await window.globus.map.getSource(id)?.getData())?.features?.length ?? 0, zdroj);
    if (n >= minimum) return n;
    if (Date.now() > konec) throw new Error(`Neprošlo: data ve zdroji ${zdroj} (${n} prvků)`);
    await page.waitForTimeout(250);
  }
}

// Ticho: na Macu má prohlížeč systémové české hlasy a předčítání by bylo slyšet. Skutečná řeč se proto vypne
// (žádné hlasy, nic se nepřečte) – stejně jako na GitHubu, kde hlasy nejsou. Kroky, které čtení zkoušejí,
// si podvrhnou vlastní hlas, který jen zaznamená, co by se četlo.
// Nabídka prohlídky na novém zařízení (dávka 563) by překážela ostatním krokům – „už odpovězeno“; zkouší ji jen
// krok uvítání (noveZarizeni).
const ticho = (k, { noveZarizeni = false } = {}) => k.addInitScript((nove) => {
  try {
    const s = window.speechSynthesis;
    if (s) { s.getVoices = () => []; s.speak = () => {}; }
  } catch { /* prohlížeč bez řeči */ }
  try { if (!nove && !localStorage.getItem('globus-uvitani')) localStorage.setItem('globus-uvitani', 'hotovo'); } catch { /* about:blank */ }
}, noveZarizeni);

(async () => {
  await new Promise((ok) => server.listen(PORT, ok));
  // Na serverech bez grafiky kreslí WebGL softwarově (SwiftShader).
  // --mute-audio: test nesmí být slyšet (zvuky zvířat, hymny, rádia) – ani na počítači, kde běží lokálně.
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
  // Omezený pohyb = přelety mapy proběhnou hned (softwarová grafika by jinak každý přelet kreslila desítky sekund).
  // Poloha pro „Kde jsem?“ je pevně Brno (prohlížeč ji dostane od testu, nikam se neposílá).
  const kontext = await browser.newContext({
    viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce', geolocation: { latitude: 49.195, longitude: 16.608 }, permissions: ['geolocation'],
  });
  await ticho(kontext);
  // Služba Glóbu (adresa v assets/sluzba.js) se v testu doopravdy nevolá – odpoví prázdně; testy živých dat si ji podvrhnou samy.
  const sluzbaTest = (fs.readFileSync(path.join(ROOT, 'assets', 'sluzba.js'), 'utf8').match(/SLUZBA = '([^']+)'/) || [])[1];
  if (sluzbaTest) await kontext.route(`${sluzbaTest}**`, (r) => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
    body: JSON.stringify({ t: null, cas: Date.now(), letadla: [], kamery: [] }) }));
  const page = await kontext.newPage();
  page.setDefaultTimeout(60_000);
  // Při pádu vypsat začátek posledního page.evaluate – hned je vidět, která kontrola spadla (i v CI).
  let posledniEvaluate = '';
  const evaluate = page.evaluate.bind(page);
  // Chromium občas „ztratí“ promise rozběhnutého page.evaluate („Resulting promise was garbage collected“ – inspektor
  // drží výsledek jen slabě). Kontrola proto běží přes obal, který svůj promise drží ve stránce (window.__bezi), dokud
  // nedoběhne; kdyby se přesto ztratil, zkusí se znovu. A žádná kontrola nesmí viset donekonečna (page.evaluate sám
  // časový limit nemá).
  const vStrance = (fn, arg, maArg) => evaluate(async ([src, ma, a]) => {
    const f = new Function(`return (${src}\n)`)();
    const p = Promise.resolve(ma ? f(a) : f());
    const bezi = (window.__bezi ||= new Set());
    bezi.add(p);
    try { return await p; } finally { bezi.delete(p); }
  }, [String(fn), maArg, arg]);
  page.evaluate = async (fn, ...args) => {
    posledniEvaluate = String(fn).replace(/\s+/g, ' ').slice(0, 240);
    if (typeof fn !== 'function') return evaluate(fn, ...args);
    let limit;
    const hlidac = new Promise((_, ne) => { limit = setTimeout(() => ne(new Error(`page.evaluate běží přes 150 s: ${posledniEvaluate.slice(0, 120)}`)), 150_000); });
    hlidac.catch(() => {});
    try {
      for (let pokus = 1; ; pokus += 1) {
        try {
          return await Promise.race([vStrance(fn, args[0], args.length > 0), hlidac]);
        } catch (e) {
          if (!/promise was garbage collected/i.test(e.message) || pokus >= 3) throw e;
          console.log(`  (ztracený promise – opakuji page.evaluate: ${posledniEvaluate.slice(0, 90)}…)`);
          await new Promise((ok) => setTimeout(ok, 1000));
        }
      }
    } finally {
      clearTimeout(limit);
    }
  };
  // ZPOMALENI=3 node tools/test_web.cjs – zpomalí procesor jako na GitHubu (odhalí kontroly, které nečekají).
  if (Number(process.env.ZPOMALENI) > 1) {
    const cdp = await kontext.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.ZPOMALENI) });
  }
  page.on('pageerror', (e) => chyby.push(`chyba skriptu: ${e.message}`));
  page.on('console', (m) => {
    // Chyby cizích serverů (dlaždice, Wikipedie…) nás nezajímají – jen naše soubory. Prohlížeč je občas hlásí
    // s adresou naší stránky (CORS, „Failed to fetch“), proto rozhoduje i adresa v textu chyby.
    const url = m.location()?.url || '';
    const vTextu = /https?:\/\/[^\s'"()]+/.exec(m.text())?.[0];
    if (vTextu && !vTextu.startsWith(ADRESA)) return;
    // Úmyslně shozený požadavek z testu opakovaného načtení dat (krok „ovládání“).
    if (/test-opakovani\.json/.test(`${m.text()} ${url}`)) return;
    if (m.type() === 'error' && (url.startsWith(ADRESA) || !url)) chyby.push(`konzole: ${m.text()} (${url})`);
  });
  page.on('response', (r) => {
    if (r.url().startsWith(ADRESA) && r.status() >= 400) chyby.push(`HTTP ${r.status()}: ${r.url()}`);
  });
  try {
    // Pomocníci a hodnoty, které používá víc kroků – jsou tu nahoře, ať je má i každá část testu
    // (na GitHubu běží test rozdělený na souběžné části, viz tools/test_casti.cjs).
    // Nabídka (dávka 549): dok 🚀 Objevuj · 🎯 Hraj · 🛂 Moje → karta skupiny → dlaždice v Listu. PROJDI_NABIDKU projde
    // v prohlížeči všechny skupiny všech tří domovů jako dítě; každá(skupina) vrátí true = konec (List zůstane, jak je).
    const PROJDI_NABIDKU = `(kazda) => {
      const o = window.globus.ovladani;
      for (const domov of ['objevuj', 'hraj', 'moje']) {
        o.otevri(domov, { fokus: false });
        for (let i = 0; i < 20 && o.stranka !== domov; i++) o.zpet();
        for (const s of [...document.querySelectorAll('#list-telo .list-karta[data-stranka^="skupina:"]')].map((b) => b.dataset.stranka)) {
          document.querySelector('#list-telo .list-karta[data-stranka="' + s + '"]').click();
          // Dlouhá témata (Kvízy) ukazují jen prvních osm dlaždic – „Ukázat všech“ rozbalí zbytek (dávka 565).
          for (let i = 0, b; i < 20 && (b = document.querySelector('#list-telo .list-vsechny')); i++) b.click();
          if (kazda(s)) return true;
          o.zpet();
        }
      }
      o.zavri();
      return false;
    }`;
    // Spustí dlaždici nabídky podle názvu (přednost má přesný název – „Hledačka“ není „Hledačka zvířat“). Co je od dávky 549
    // přepínač Na glóbu (Vítr teď, Jezera světa…), spustí hledání – najde to s „🚀 Objevuj → Vrstvy mapy → …“.
    const objevuj = async (nazev, klic) => {
      await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click(); });
      const nasel = await page.evaluate(([projdi, n]) => {
        const jmeno = (b) => b.querySelector('strong').textContent.replace(/ ✓$/, '').trim();
        const projdiNabidku = new Function(`return (${projdi})`)();
        return [(b) => jmeno(b) === n, (b) => jmeno(b).startsWith(n)].some((shoda) => projdiNabidku(() => {
          const b = [...document.querySelectorAll('#list-telo .list-dlazdice')].find(shoda);
          b?.click();
          return !!b;
        }));
      }, [PROJDI_NABIDKU, nazev]);
      if (nasel) return;
      await page.fill('#hledat', nazev);
      // V hledání může mít trochu jiný název (dlaždice, ze které je přepínač: „Letový provoz“ → „Letadla – letový provoz“).
      // Přednost má stejný název – jinak by „Gejzíry a horké prameny“ našlo dřív „Kvíz: gejzíry a horké prameny“.
      const sedi = (n) => {
        const norm = (t) => t.toLowerCase().replace(/[?!.…]/g, '').trim();
        return (x, presne) => x.e?.druh === 'rezim' && (presne ? norm(x.e.name) === norm(n) : norm(x.e.name).includes(norm(n)));
      };
      await page.waitForFunction(([n, f]) => window.globus.hledani?.radky?.some((x) => new Function(`return (${f})`)()(n)(x, false)), [nazev, sedi.toString()], { timeout: 30_000 })
        .catch(async () => { throw new Error(`dlaždice „${nazev}“ není v nabídce ani v hledání (${await page.textContent('#vysledky')})`); });
      // S klíčem má přednost výsledek, který tu dlaždici spustí (vrstva gejzírů je v hledání „Gejzíry a horké
      // prameny – Old Faithful…“ a před ní je plakát se stejným začátkem).
      await page.evaluate(([n, f, k]) => {
        const hl = window.globus.hledani;
        const s = new Function(`return (${f})`)()(n);
        const podleKlice = k ? hl.radky.findIndex((x) => x.e?.druh === 'rezim' && (x.e.akce === k || x.e.vrstva === k)) : -1;
        const i = podleKlice >= 0 ? podleKlice : hl.radky.findIndex((x) => s(x, true));
        hl.vyber(i >= 0 ? i : hl.radky.findIndex((x) => s(x, false)));
      }, [nazev, sedi.toString(), klic]);
    };
    // Spustí dlaždici podle klíče akce (kviz, pas, vypravy…) – projde nabídku jako dítě a klepne na ni v Listu.
    // Dřív na to byla tlačítka v hlavičce (Kvíz, Pas, Výpravy, Škola…), od dávky 549 jsou to dlaždice.
    const spust = async (klic) => {
      await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); });
      const nasel = await page.evaluate(([projdi, k]) => new Function(`return (${projdi})`)()(() => {
        const b = document.querySelector(`#list-telo .list-dlazdice[data-klic="${k}"]`);
        b?.click();
        return !!b;
      }), [PROJDI_NABIDKU, klic]);
      if (!nasel) throw new Error(`dlaždice „${klic}“ v nabídce není`);
    };
    // Názvy všech dlaždic, jak je List právě ukazuje (skrytá témata, rodičovský zámek, předškolák…).
    const nazvyDlazdic = () => page.evaluate((projdi) => {
      const nazvy = [];
      new Function(`return (${projdi})`)()(() => {
        nazvy.push(...[...document.querySelectorAll('#list-telo .list-dlazdice strong')].map((x) => x.textContent.replace(/ ✓$/, '').trim()));
        return false;
      });
      return nazvy;
    }, PROJDI_NABIDKU);
    let vyzva = null; // výzva pro kamaráda z kvízu (krok „odkaz s výzvou“)
    let odkazPasu = null; // odkaz s pasem (krok „odkaz s pasem z jiného zařízení“)

    krok('načtení glóbu');
    const startNacteni = Date.now();
    await page.goto(`${ADRESA}/#pohled=2.5/48/15`, OTEVRI);
    await cekejNaGlobus(page, { hry: false });
    // Rychlost startu: vypsat do logu (porovnání mezi verzemi); spadnout jen při opravdu dlouhém startu.
    // Rejstřík pro hledání se stahuje předem až 3 s po startu, když glóbus nic nedělá – na vytíženém stroji (pomalý
    // start) by se jinak započítal do rozpočtu startu, i když ke startu nepatří.
    const LIMIT_DAT_KB = 500; // dnes asi 250 kB – velká data (obce, popisky, města) se stahují až po startu
    const nacteni = await page.evaluate(() => {
      const PREDEM = /(staty_popisky|mesta|priroda_popisky|reky_rejstrik|cesko_obce|cesko_casti)\.json/;
      const zdroje = performance.getEntriesByType('resource').filter((e) => !(e.startTime > 2900 && PREDEM.test(e.name)));
      return {
        skriptu: zdroje.filter((e) => /\.m?js(\?|$)/.test(e.name)).length,
        kB: Math.round(zdroje.reduce((s, e) => s + (e.encodedBodySize || 0), 0) / 1024),
        dataKB: Math.round(zdroje.filter((e) => /\/data\//.test(e.name)).reduce((s, e) => s + (e.encodedBodySize || 0), 0) / 1024),
      };
    });
    console.log(`  start glóbu ${((Date.now() - startNacteni) / 1000).toFixed(1)} s, skriptů ${nacteni.skriptu}, staženo ${nacteni.kB} kB (z toho data ${nacteni.dataKB} kB)`);
    // Hry se při startu nestahují (A004) – načtou se až po klepnutí na 🎲 Hry.
    const hryPriStartu = await page.evaluate(() => performance.getEntriesByType('resource').some((e) => /\/hry\.js/.test(e.name)) || !!window.globus.hry);
    ocekavej(!hryPriStartu, 'hry se při startu glóbu nenačítají');
    await page.evaluate(() => window.globus.nactiHry());
    ocekavej(Date.now() - startNacteni < 90_000, 'glóbus naběhne do 90 s (i v prohlížeči bez grafické karty)');
    // Rozpočet startu: kolik skriptů a dat se stáhne, než je glóbus vidět (hlídá, aby start nebobtnal).
    // Na hodně vytíženém počítači (start přes 30 s) se mezitím stáhne i to, co ke startu nepatří (glóbus „nic nedělá“
    // a stahuje předem) – tam se rozpočet jen vypíše. Na GitHubu (start kolem 10 s) se hlídá vždy.
    if (Date.now() - startNacteni > 30_000) console.log(`  rozpočet startu se nehodnotí – start trval přes 30 s (${nacteni.skriptu} skriptů, ${nacteni.kB} kB)`);
    else {
      ocekavej(nacteni.skriptu <= 50 && nacteni.kB < 6000, `rozpočet startu: nejvýš 50 skriptů a 6 MB (${nacteni.skriptu} skriptů, ${nacteni.kB} kB)`);
      // Data zvlášť (A016): datové soubory při startu (mapa, státy, popisky) – ať nenarostou nepozorovaně.
      ocekavej(nacteni.dataKB < LIMIT_DAT_KB, `rozpočet dat při startu: nejvýš ${LIMIT_DAT_KB} kB (${nacteni.dataKB} kB)`);
    }
    ocekavej(await page.evaluate(() => !window.globus.vesmir && !window.globus.souboj), 'vesmír a Souboj o mapu se nenačítají hned při startu');
    // Plynulost (A082): kolik snímků za sekundu glóbus nakreslí, když se otáčí – jen do logu (CI kreslí softwarově,
    // čísla se porovnávají mezi verzemi, test kvůli nim nespadne). Jen v první části (a v celém testu).
    if (!process.env.CAST || /^1\//.test(process.env.CAST)) {
      const fps = await page.evaluate(() => new Promise((ok) => {
        const m = window.globus.map;
        const puvodni = m.getBearing();
        const t0 = performance.now();
        let n = 0;
        const krok = () => {
          n += 1;
          m.setBearing((puvodni + n * 2) % 360);
          if (performance.now() - t0 < 3000) requestAnimationFrame(krok);
          else { m.setBearing(puvodni); ok(Math.round((n * 1000) / (performance.now() - t0))); }
        };
        requestAnimationFrame(krok);
      }));
      console.log(`  plynulost: ${fps} snímků za sekundu při otáčení glóbu`);
    }
    // Content Security Policy (A057): je v hlavičce, otisky vložených skriptů sedí a oba skripty proběhly.
    const csp = await page.evaluate(async () => {
      const m = document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content || '';
      const otisk = async (t) => `sha256-${btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))))}`;
      const otisky = await Promise.all([...document.querySelectorAll('script:not([src]):not([type])')].map((s) => otisk(s.textContent)));
      return { objekty: m.includes("object-src 'none'"), sedi: otisky.length === 2 && otisky.every((o) => m.includes(`'${o}'`)), predem: !!window.globusPredem };
    });
    ocekavej(csp.objekty && csp.sedi && csp.predem, `Content Security Policy v hlavičce, otisky vložených skriptů sedí (${JSON.stringify(csp)})`);
    await page.waitForFunction(() => !/Načítám glóbus/.test(document.getElementById('stav').hidden ? '' : document.getElementById('stav').textContent), null, { timeout: 30_000 });
    const popisky = await page.evaluate(() => window.globus.map.queryRenderedFeatures({ layers: ['staty-popisky-1', 'staty-popisky-2'] }).map((f) => f.properties.name));
    ocekavej(popisky.some((n) => ['Německo', 'Francie', 'Polsko', 'Itálie', 'Česko', 'Rakousko'].includes(n)), `české názvy států na glóbu (${popisky.slice(0, 8).join(', ')})`);
    const chybi = await page.evaluate(() => ['biomy-plochy', 'pasy-plochy', 'rekordy-ikony', 'slunce', 'mereni-cara', 'porovnani-plocha', 'kviz-pomoc-cara',
      'tema-plochy', 'pocasi-ikony', 'dejiny-plochy', 'dejiny-popisky', 'planeta-mista-body', 'denik-body', 'stopy-cara', 'vyprava-trasa-hotovo']
      .filter((id) => !window.globus.map.getLayer(id)));
    ocekavej(chybi.length === 0, `vrstvy krajin, pásů, rekordů, měření a porovnání (chybí: ${chybi.join(', ')})`);

    krok('klidný start pro nového návštěvníka');
    // Nový návštěvník vidí jen glóbus: nic samo nevyskočí (průvodce, okno Co je nového, panel Vrstvy, zajímavost dne).
    // Čekáme i na opožděné otevření průvodce, který se dřív ukazoval po 2,6 s.
    await page.waitForTimeout(3500);
    const klid = await page.evaluate(() => {
      const vidim = (el) => {
        if (!el.getClientRects().length || getComputedStyle(el).visibility === 'hidden' || el.closest('[hidden], dialog:not([open])')) return false;
        const r = el.getBoundingClientRect();
        return r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight;
      };
      return {
        okna: [...document.querySelectorAll('dialog[open]')].map((d) => d.id || d.className),
        bubliny: document.querySelectorAll('.pruvodce-bublina, .pruvodce-kruh, .prohlidka, .uvitani').length,
        list: !document.getElementById('list').hidden,
        karta: !document.getElementById('info').hidden,
        stav: document.getElementById('stav').hidden ? '' : document.getElementById('stav').textContent,
        prvku: [...document.querySelectorAll('button, input, select, a[href]')].filter(vidim).length,
        // Vlastní ovládání glóbu (bez tlačítek mapy MapLibre vpravo dole): hledání, 🎤, 🔈, dok a 🌍.
        vlastni: [...document.querySelectorAll('button, input, select, a[href]')].filter((el) => vidim(el) && !el.closest('.maplibregl-ctrl'))
          .map((el) => el.classList.contains('tlacitko-hlas') ? 'tlacitko-hlas' : el.id || el.className),
      };
    });
    ocekavej(!klid.okna.length && !klid.bubliny && !klid.list && !klid.karta && !/Věděl jsi/.test(klid.stav), `klidný start: nic se samo neotevře (${JSON.stringify(klid)})`);
    // Nový návštěvník má vedle čtyř hlavních akcí jeden poslech u každé a jedno společné ovládání.
    // Původní limit stále platí pro samostatné akce, mapa i ostatní ovládání mají stejný rozpočet.
    const poslech = klid.vlastni.filter((id) => id === 'tlacitko-hlas');
    const zakladni = klid.vlastni.filter((id) => id !== 'tlacitko-hlas' && id !== 'tlampace');
    ocekavej(poslech.length === 4 && klid.vlastni.includes('tlampace') && zakladni.length <= 7 && klid.prvku <= 21,
      `ovládání po startu: čtyři poslechy a jedno společné schování vedle nejvýš sedmi hlavních prvků (${klid.vlastni.join(', ')}; celkem ${klid.prvku})`);
    await page.locator('#tlampace').click();
    ocekavej(await page.locator('.dok-volba .tlacitko-hlas:visible').count() === 0 && await page.getByRole('button', { name: 'Ukázat tlampače', exact: true }).isVisible(),
      'schování tlampačů zachová přepínač pro jejich návrat');
    await page.locator('#tlampace').click();
    ocekavej(await page.locator('.dok-volba .tlacitko-hlas:visible').count() === 4, 'opětovné zobrazení všech čtyř poslechů');

    krok('uvítání na novém zařízení: jediná nabídka prohlídky, Přeskočit navždy, Ukaž mi to spustí prohlídku, vracející se zařízení nic');
    {
      // Dávka 563: zařízení bez uložených věcí dostane po startu jedinou nabídku prohlídky – dokud neodpoví, i po dalším
      // otevření. Zařízení, kde se Glóbus už používal, ji nedostane nikdy.
      const nove = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
      await ticho(nove, { noveZarizeni: true });
      try {
        const p = await nove.newPage();
        const otevri = async (cekat = true) => {
          await cekejNaGlobus(p, { hry: false });
          if (cekat) await p.waitForSelector('.uvitani', { timeout: 15_000 }).catch(() => {});
          else await p.waitForTimeout(3500);
        };
        const stavUvitani = () => p.evaluate(() => {
          const u = document.querySelector('.uvitani');
          const box = (e) => { const r = e?.getBoundingClientRect(); return r ? [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] : null; };
          return { je: !!u, videt: !!u?.getClientRects().length, box: box(u), dok: box(document.querySelector('.dok')), hledani: box(document.querySelector('.hledani')),
            tlacitka: [...(u?.querySelectorAll('button') || [])].map((b) => b.textContent.trim() || b.getAttribute('aria-label')).join('|'),
            okna: document.querySelectorAll('dialog[open]').length, list: !document.getElementById('list').hidden, prohlidka: document.querySelector('.prohlidka')?.dataset.krok || null,
            ulozeno: localStorage.getItem('globus-uvitani'), sirka: innerWidth };
        });
        const prekryva = (a, b) => !!(a && b && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]);
        await p.goto(ADRESA, OTEVRI);
        await otevri();
        const u1 = await stavUvitani();
        ocekavej(u1.je && u1.videt && !u1.okna && !u1.list && !u1.prohlidka && u1.ulozeno === 'ceka' && /Ukaž mi to/.test(u1.tlacitka) && /Přeskočit/.test(u1.tlacitka)
          && !prekryva(u1.box, u1.dok) && !prekryva(u1.box, u1.hledani) && u1.box[0] >= 0 && u1.box[2] <= u1.sirka, `nové zařízení: jen nabídka prohlídky (${JSON.stringify(u1)})`);
        // Dokud neodpoví, ukáže se i po dalším otevření; na telefonu celá na obrazovce nad dokem.
        await p.reload(OTEVRI);
        await otevri();
        const u2 = await stavUvitani();
        await p.setViewportSize({ width: 390, height: 844 });
        await p.waitForTimeout(500);
        const tel = await stavUvitani();
        await p.setViewportSize({ width: 1280, height: 800 });
        await p.waitForTimeout(300);
        // Esc hned po napsání, kdy se rejstřík teprve načítá: seznam se po načtení sám znovu neotevře (dávka 564).
        const nacitalo = await p.evaluate(() => !window.globus.hledani?.hotovo);
        await p.fill('#hledat', 'pra');
        await p.keyboard.press('Escape');
        await p.waitForFunction(() => !!window.globus.hledani?.hotovo, null, { timeout: 30_000 }).catch(() => {});
        await p.waitForTimeout(400);
        const poEscPriNacitani = await p.evaluate(() => document.getElementById('vysledky').hidden);
        ocekavej(poEscPriNacitani, `Esc při načítání rejstříku: výsledky se znovu neotevřou (načítalo: ${nacitalo})`);
        // Rozepsané hledání: nabídka se schová, aby nepřekryla výsledky. Esc v hledání zavře výsledky (ne nabídku) –
        // nabídka se vrátí a čeká dál.
        await p.fill('#hledat', 'pra');
        // Na novém zařízení se rejstřík teprve načítá – Esc až nad hotovými výsledky (jinak by je hledání otevřelo znovu).
        await p.waitForFunction(() => !document.getElementById('vysledky').hidden && /Praha/.test(document.getElementById('vysledky').textContent), null, { timeout: 30_000 }).catch(() => {});
        const hledani = (await stavUvitani()).videt;
        await p.keyboard.press('Escape');
        await p.waitForFunction(() => document.getElementById('vysledky').hidden, null, { timeout: 10_000 }).catch(() => {});
        const poHledani = await stavUvitani();
        ocekavej(!hledani && poHledani.videt && poHledani.ulozeno === 'ceka', `nabídka se při hledání schová, Esc v hledání ji nezavře (${hledani}, ${JSON.stringify(poHledani)})`);
        // Přeskočit → pryč navždy (ani po dalším otevření).
        await p.click('.uvitani .uvitani-ne');
        const u3 = await stavUvitani();
        await p.reload(OTEVRI);
        await otevri(false);
        const u4 = await stavUvitani();
        ocekavej(u2.je && tel.je && tel.box[0] >= 0 && tel.box[2] <= 390 && tel.box[3] <= 844 && !prekryva(tel.box, tel.dok) && !u3.je && u3.ulozeno === 'hotovo' && !u4.je,
          `nabídka: znovu po dalším otevření, Přeskočit navždy (${JSON.stringify({ u2: u2.je, tel: tel.box, dok: tel.dok, u3: [u3.je, u3.ulozeno], u4: u4.je })})`);
        // Ukaž mi to → Prohlídka za minutu od prvního kroku; Přeskočit vše ji celou ukončí.
        await p.evaluate(() => localStorage.setItem('globus-uvitani', 'ceka'));
        await p.reload(OTEVRI);
        await otevri();
        await p.click('.uvitani .uvitani-ano');
        await p.waitForSelector('.prohlidka .prohlidka-bublina', { timeout: 30_000 }).catch(() => {});
        const u5 = await stavUvitani();
        const preskocit = await p.evaluate(() => document.querySelector('.prohlidka .prohlidka-preskocit')?.textContent);
        await p.click('.prohlidka .prohlidka-preskocit');
        const u6 = await stavUvitani();
        ocekavej(!u5.je && u5.prohlidka === 'globus' && u5.ulozeno === 'hotovo' && preskocit === 'Přeskočit vše' && !u6.prohlidka,
          `Ukaž mi to spustí prohlídku, Přeskočit vše ji ukončí (${JSON.stringify({ u5, preskocit, po: u6.prohlidka })})`);
        // Esc s fokusem v nabídce (po otevření je na „Ukaž mi to“) ji přeskočí navždy.
        await p.evaluate(() => localStorage.setItem('globus-uvitani', 'ceka'));
        await p.reload(OTEVRI);
        await otevri();
        const fokusNaAno = await p.evaluate(() => !!document.activeElement?.classList.contains('uvitani-ano'));
        await p.keyboard.press('Escape');
        const u9 = await stavUvitani();
        ocekavej(fokusNaAno && !u9.je && u9.ulozeno === 'hotovo' && !u9.prohlidka, `Esc v nabídce ji přeskočí (${JSON.stringify({ fokusNaAno, je: u9.je, ulozeno: u9.ulozeno })})`);
        // Odkaz na konkrétní věc otevře rovnou ji: nabídka na ni nepoleze a počká na další otevření.
        await p.evaluate(() => localStorage.setItem('globus-uvitani', 'ceka'));
        await p.goto(`${ADRESA}/?akce=krmeniZvirat`, OTEVRI);
        await otevri(false);
        const u10 = await stavUvitani();
        const zOdkazu = await p.evaluate(() => document.querySelector('dialog[open] h2')?.textContent || '');
        ocekavej(!u10.je && u10.ulozeno === 'ceka' && /Krmení zvířat/.test(zOdkazu), `odkaz: rovnou jeho obsah bez uvítání (${JSON.stringify({ je: u10.je, ulozeno: u10.ulozeno, zOdkazu })})`);
        // Prohlídka spuštěná jinudy (hlas, hledání) nabídku taky vyřídí.
        await p.evaluate(() => localStorage.setItem('globus-uvitani', 'ceka'));
        await p.reload(OTEVRI);
        await otevri();
        const u8pred = (await stavUvitani()).je;
        await p.evaluate(() => window.globus.akce.prohlidka());
        await p.waitForSelector('.prohlidka .prohlidka-bublina', { timeout: 30_000 }).catch(() => {});
        const u8 = await stavUvitani();
        await p.evaluate(() => document.querySelector('.prohlidka .zavrit')?.click());
        ocekavej(u8pred && !u8.je && u8.prohlidka === 'globus' && u8.ulozeno === 'hotovo', `prohlídka odjinud nabídku vyřídí (${JSON.stringify({ u8pred, u8 })})`);
        // Zařízení, kde se Glóbus už používal (uložený pohled), nabídku nedostane a nic si nezapíše.
        await p.evaluate(() => { localStorage.clear(); localStorage.setItem('globus-pohled', JSON.stringify({ c: [15, 50], z: 2, b: 0, p: 0, t: Date.now() })); });
        await p.reload(OTEVRI);
        await otevri(false);
        const u7 = await stavUvitani();
        ocekavej(!u7.je && u7.ulozeno === null, `vracející se zařízení: žádná nabídka (${JSON.stringify(u7)})`);
      } finally {
        await nove.close();
      }
    }

    krok('Česko po přiblížení');
    // jumpTo vrací celou mapu – do testu ji neposíláme, serializace by trvala i minuty.
    await page.evaluate(() => void window.globus.map.jumpTo({ center: [15.45, 49.8], zoom: 6.5 }));
    await page.waitForFunction(() => window.globus.map.querySourceFeatures('cz-kraje').length > 0, null, { timeout: 60_000 });

    krok('hledání');
    {
      // Na telefonu patří celý první řádek dotazu. I nad klávesnicí musí jít projít výsledky v pořadí shody.
      const rozmer = page.viewportSize();
      await page.setViewportSize({ width: 360, height: 740 });
      const vyska = await page.locator('.hlavicka').evaluate((el) => el.offsetHeight);
      await page.fill('#hledat', 'iss');
      await page.locator('#vysledky [aria-selected="true"][data-typ="mapa"]').filter({ hasText: 'Vesmírná stanice ISS' }).waitFor();
      const seznam = page.locator('#vysledky');
      ocekavej(await page.locator('#hledat-zpet').isVisible() && await page.locator('#tlampace').isHidden()
        && (await page.locator('.hlavicka').evaluate((el) => el.offsetHeight)) <= vyska,
      'hledání na telefonu zůstane na jednom řádku');
      ocekavej(await seznam.locator('[data-typ="misto"]').filter({ hasText: 'Issyk-kul' }).count() === 1
        && await seznam.locator('[data-typ="nabidka"]').filter({ hasText: 'Přelety ISS' }).count() === 1,
      'výsledky rozliší místo, vrstvu a další akci se stejnou zkratkou');
      await page.evaluate(() => {
        Object.defineProperty(visualViewport, 'height', { configurable: true, value: 265 });
        visualViewport.dispatchEvent(new Event('resize'));
      });
      for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowDown');
      ocekavej(await seznam.evaluate((el) => {
        const seznam = el.getBoundingClientRect();
        const volba = el.querySelector('[aria-selected="true"]');
        const r = volba.getBoundingClientRect();
        return volba.id === document.getElementById('hledat').getAttribute('aria-activedescendant')
          && r.top >= seznam.top && r.bottom <= seznam.bottom && seznam.bottom <= visualViewport.height;
      }), 'výběr šipkami zůstane nad klávesnicí');
      await page.evaluate(() => { delete visualViewport.height; visualViewport.dispatchEvent(new Event('resize')); });
      await page.locator('#hledat-zpet').click();
      ocekavej(await seznam.isHidden() && await page.locator('#tlampace').isVisible() && await page.inputValue('#hledat') === 'iss',
        'šipka zpět vrátí ovládání a ponechá dotaz');
      await page.fill('#hledat', 'Austrálie');
      await seznam.locator('[aria-selected="true"]').filter({ hasText: /Austrálie.*stát/ }).waitFor();
      ocekavej(await seznam.locator('[data-typ="misto"]').filter({ hasText: /Austrálie.*světadíl/ }).count() === 1,
        'Austrálie nabídne jako první stát a zachová i světadíl');
      await seznam.locator('[data-typ="misto"]').filter({ hasText: /Austrálie.*světadíl/ }).click();
      await page.locator('#info > .stat-objevy .stat-zeme').filter({ hasText: 'Austrálie' }).click();
      await page.locator('#info .stat-zvire').filter({ hasText: 'Klokan rudý' }).waitFor();
      await page.locator('#info .karta-zpet').click();
      ocekavej(await page.locator('#info [data-oddil="staty"] .stat-zeme').count() > 4
        && await page.locator('#info .co-dal').isVisible(), 'návrat ze státu k seznamu zemí a aktivitám světadílu');
      await klikni(page, '#info .info-ovladani .zavrit');
      await page.fill('#hledat', 'pexeso');
      await seznam.locator('[aria-selected="true"][data-typ="hra"]').filter({ hasText: 'Pexeso' }).waitFor();
      await page.keyboard.press('Escape');
      ocekavej(await seznam.isHidden() && await page.locator('#tlampace').isVisible(), 'Esc vrátí ovládání');
      await page.setViewportSize(rozmer);
    }
    // Světadíl na celé kouli (dávka 593): vybrané místo leží na přivrácené straně koule, ne u jejího okraje,
    // i když vedle karty svítí legenda Světadílů, kterou výběr sám zapnul. Panely ho přitom nezakryjí.
    {
      const zapnuto = await page.evaluate(() => {
        const m = window.globus.map, let0 = m.flyTo;
        m.jumpTo({ center: [15, 30], zoom: 1.6, pitch: 0, bearing: 0 });
        window.__cilSvetadilu = null;
        m.flyTo = (o, d) => { m.flyTo = let0; window.__cilSvetadilu = o.center; return let0.call(m, o, d); };
        return document.getElementById('vrstva-svetadily')?.checked;
      });
      await page.fill('#hledat', 'Afrika');
      await page.locator('#vysledky [data-typ="misto"]').filter({ hasText: /Afrika.*světadíl/ }).first().click();
      await cekejNa(page, 'přelet k Africe', () => window.__cilSvetadilu && !window.globus.map.isMoving());
      const afrika = await page.evaluate(() => {
        const m = window.globus.map, s = m.getCenter(), rad = Math.PI / 180;
        const c = window.__cilSvetadilu, [lng, lat] = Array.isArray(c) ? c : [c.lng, c.lat];
        const cos = Math.sin(lat * rad) * Math.sin(s.lat * rad) + Math.cos(lat * rad) * Math.cos(s.lat * rad) * Math.cos((lng - s.lng) * rad);
        const p = m.project([lng, lat]), r = m.getCanvas().getBoundingClientRect();
        return {
          uhel: Math.round(Math.acos(Math.min(1, cos)) / rad), zoom: +m.getZoom().toFixed(1), legenda: !document.getElementById('legenda-mapy')?.hidden,
          naMape: document.elementFromPoint(r.left + p.x, r.top + p.y) === m.getCanvas(),
        };
      });
      ocekavej(afrika.uhel <= 40 && afrika.naMape, `Afrika na celé kouli zepředu a nezakrytá kartou ani legendou (${JSON.stringify(afrika)})`);
      await klikni(page, '#info .info-ovladani .zavrit');
      if (!zapnuto) await page.evaluate(() => { const v = document.getElementById('vrstva-svetadily'); if (v?.checked) v.click(); });
    }
    await page.fill('#hledat', 'sněžka');
    await cekejNaVysledky(page, 'sněžka');
    ocekavej((await page.textContent('#vysledky')).includes('Sněžka'), 'hledání najde Sněžku');
    for (const [dotaz, cil] of [['anglie', 'Spojené království'], ['francje', 'Francie'], ['germany', 'Německo']]) {
      await page.fill('#hledat', dotaz);
      await page.waitForFunction((c) => document.querySelector('#vysledky')?.textContent.includes(c), cil, { timeout: 30_000 });
    }
    await page.fill('#hledat', 'sněžka');
    await page.waitForFunction(() => document.querySelector('#vysledky')?.textContent.includes('Sněžka'), null, { timeout: 30_000 });
    await page.keyboard.press('Enter');
    await page.waitForSelector('#info:not([hidden]) h2', { timeout: 30_000 });
    await page.fill('#hledat', 'iss');
    await page.locator('#vysledky [aria-selected="true"]').filter({ hasText: 'Vesmírná stanice ISS' }).waitFor();
    await page.keyboard.press('Escape');
    ocekavej(await page.locator('#vysledky').isHidden() && await page.locator('#info').isVisible(), 'Esc zavře jen hledání nad kartou');
    await page.keyboard.press('Escape');
    // Karta Mount Everestu z hledání: výška a první výstup (G031).
    await page.fill('#hledat', 'mount everest');
    await page.waitForFunction(() => document.querySelector('#vysledky')?.textContent.includes('Mount Everest'), null, { timeout: 30_000 });
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => /Mount Everest/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''), null, { timeout: 30_000 });
    ocekavej(/První výstup\s*1953/.test(await page.textContent('#info')), 'karta Mount Everestu: první výstup 1953');
    await page.keyboard.press('Escape');
    // Česká památka UNESCO z hledání (H030): karta nabídne výpravu po českých památkách UNESCO.
    await page.fill('#hledat', 'lednicko');
    const iUnesco = await page.waitForFunction(() => {
      const i = window.globus.hledani.radky.findIndex((r) => r.e?.druh === 'unesco');
      return i >= 0 ? i + 1 : false;
    }, null, { timeout: 30_000 }).then(async (x) => (await x.jsonValue()) - 1, () => -1);
    await page.evaluate((i) => window.globus.hledani.vyber(i), iUnesco);
    await page.waitForFunction(() => /Památka UNESCO/.test(document.querySelector('#info:not([hidden])')?.textContent || ''), null, { timeout: 30_000 }).catch(() => {});
    ocekavej(iUnesco >= 0 && await page.evaluate(() => !!document.querySelector('#info:not([hidden]) .unesco-vyprava')), `česká památka UNESCO: tlačítko výpravy (řádek ${iUnesco})`);
    await page.keyboard.press('Escape');

    krok('hledání obcí, diktování, okresu, souřadnic a na internetu');
    // Všechny obce i části obcí Česka; nadiktovaný text (tečka, „najdi“, skloňování, rozdělené slovo, i/y).
    const prvni = () => window.globus.hledani.radky.find((r) => r.typ === 'polozka' && !r.navrh)?.e.name;
    for (const [dotaz, cil] of [['Čelákovice.', 'Čelákovice'], ['najdi čelákovice', 'Čelákovice'], ['v Čelákovicích', 'Čelákovice'],
      ['čelá kovice', 'Čelákovice'], ['celakovyce', 'Čelákovice'], ['do Prahy', 'Praha'], ['Ústí n. L.', 'Ústí nad Labem'], ['Smíchov', 'Smíchov']]) {
      await page.fill('#hledat', dotaz);
      await page.waitForFunction(([d, c, f]) => window.globus.hledani.text === d.replace(/[.?!…]+$/, '') && new Function(`return (${f})()`)() === c,
        [dotaz, cil, prvni.toString()], { timeout: 30_000 }).catch(async () => {
        throw new Error(`hledání „${dotaz}“ nenašlo napřed ${cil}: ${await page.textContent('#vysledky')}`);
      });
    }
    await page.fill('#hledat', 'čelákovice');
    await page.waitForFunction((f) => new Function(`return (${f})()`)() === 'Čelákovice', prvni.toString(), { timeout: 30_000 });
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => /Čelákovice/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || '')
      && /Praha-východ/.test(document.querySelector('#info .fakta')?.textContent || '') && /Obyvatel/.test(document.querySelector('#info .fakta')?.textContent || ''), null, { timeout: 30_000 });
    ocekavej(await page.$('.znacka-hledani'), 'hledaná obec má kartu s okresem a značku na mapě');
    // Obec v Česku: odkaz na turistickou mapu (Mapy.cz) s bodem obce.
    const vylet = await page.evaluate(() => document.querySelector('#info .odkaz-vylet')?.getAttribute('href') || '');
    ocekavej(/^https:\/\/mapy\.cz\/turisticka\?source=coor&id=14\.[0-9]+%2C50\.[0-9]+/.test(vylet), `karta obce: odkaz Na výlet (Mapy.cz) (${vylet})`);
    await page.keyboard.press('Escape');
    ocekavej(!(await page.$('.znacka-hledani')), 'značka zmizí se zavřením karty');
    await page.fill('#hledat', 'okres nymburk');
    await page.waitForFunction((f) => new Function(`return (${f})()`)() === 'okres Nymburk', prvni.toString(), { timeout: 30_000 });
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => /Okres Nymburk/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || '') && document.querySelectorAll('#info .stitky .stitek').length >= 3, null, { timeout: 30_000 });
    await page.keyboard.press('Escape');
    // Hledání okresu podle staré SPZ (K130, K279): „BN“ → okres Benešov, „spz kv“ → okres Karlovy Vary.
    for (const [dotaz, cil] of [['BN', 'okres Benešov'], ['spz kv', 'okres Karlovy Vary']]) {
      await page.fill('#hledat', dotaz);
      await page.waitForFunction(([d, c, f]) => window.globus.hledani.text === d && new Function(`return (${f})()`)() === c, [dotaz, cil, prvni.toString()], { timeout: 30_000 })
        .catch(async () => { throw new Error(`hledání podle SPZ „${dotaz}“ nenašlo napřed ${cil}: ${await page.textContent('#vysledky')}`); });
    }
    ocekavej(/starou SPZ KV/.test(await page.textContent('#vysledky')), 'hledání podle SPZ: u okresu je napsaná stará SPZ');
    // Nové vrstvy v rejstříku hledání (K263): „gejzíry“, „majáky“, „orloje“ najdou svou vrstvu.
    for (const [dotaz, akce] of [['gejzíry', 'gejziry'], ['majáky', 'majaky'], ['orloje', 'orloje']]) {
      await page.fill('#hledat', dotaz);
      await page.waitForFunction(([d, a]) => window.globus.hledani.text === d && window.globus.hledani.radky.slice(0, 8).some((r) => r.e?.druh === 'rezim' && r.e.akce === a),
        [dotaz, akce], { timeout: 30_000 }).catch(async () => { throw new Error(`hledání „${dotaz}“ nenašlo vrstvu ${akce}: ${await page.textContent('#vysledky')}`); });
    }
    // Výškový profil napříč pohořím (G032): v kartě Krkonoš tlačítko spočítá řez přes hory a ukáže profil.
    await page.fill('#hledat', 'krkonoše');
    await page.waitForFunction((f) => new Function(`return (${f})()`)() === 'Krkonoše', prvni.toString(), { timeout: 30_000 });
    await page.keyboard.press('Enter');
    await page.waitForSelector('#info:not([hidden]) .karta-profil-pohori', { timeout: 30_000 });
    await page.evaluate(() => document.querySelector('#info .karta-profil-pohori').click());
    await page.waitForFunction(() => document.querySelector('#info .profil-pohori')?.dataset.km, null, { timeout: 30_000 });
    const rez = await page.evaluate(() => ({ km: +document.querySelector('#info .profil-pohori').dataset.km, profil: !!document.querySelector('#info .profil-pohori .profil') }));
    ocekavej(rez.km >= 15 && rez.km <= 90 && rez.profil, `výškový profil napříč Krkonošemi (${JSON.stringify(rez)})`);
    await page.keyboard.press('Escape');
    // Citlivé fotky (G089): u článků o válkách a bitvách se fotka z Wikipedie neukáže, u státu nebo města ano.
    const citlive = await page.evaluate(() => {
      const c = window.globus.citlivyClanek;
      return [
        c({ title: 'Druhá světová válka', extract: 'Druhá světová válka byl globální vojenský konflikt. Trvala šest let.' }),
        c({ title: 'Bitva u Slavkova', description: 'bitva napoleonských válek', extract: 'Bitva u Slavkova se odehrála roku 1805.' }),
        !c({ title: 'Francie', description: 'stát v západní Evropě', extract: 'Francie je stát v západní Evropě. Po válce se stala zakládajícím členem Evropského společenství.' }),
        !c({ title: 'Praha', extract: 'Praha je hlavní město České republiky.' }),
        !c({ title: 'Bítov', extract: 'Bítov je hrad na Vranovské přehradě.' }),
      ];
    });
    ocekavej(citlive.every(Boolean), `citlivé fotky z Wikipedie (${citlive})`);
    await page.fill('#hledat', '50.16 14.75');
    await page.waitForFunction(() => window.globus.hledani.radky[0]?.e?.druh === 'souradnice', null, { timeout: 30_000 });
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => /stát Česko/.test(document.querySelector('#info:not([hidden])')?.textContent || ''), null, { timeout: 30_000 });
    await page.keyboard.press('Escape');
    // „S“ anglicky = jih (Kapské Město), česky „s“ = sever.
    await page.fill('#hledat', '33.9 S 18.4 E');
    await page.waitForFunction(() => /^33,9° j\. š\., 18,4° v\. d\.$/.test(window.globus.hledani.radky[0]?.e?.name || ''), null, { timeout: 30_000 });
    // Hodně stejnojmenných obcí: „Ukázat další“.
    await page.fill('#hledat', 'Lhota');
    await page.waitForFunction(() => window.globus.hledani.radky.some((r) => r.akce === 'vice'), null, { timeout: 30_000 });
    // Hlas: z více přepisů se vezme ten, pro který se něco najde.
    await page.evaluate(() => window.globus.hledani.hledejHlasem(['čtyři kovice', 'Čelákovice']));
    await page.waitForFunction(() => document.querySelector('#hledat').value === 'Čelákovice', null, { timeout: 30_000 });
    // Nic nenalezeno → Enter hledá na internetu (OpenStreetMap; v testu podvržená odpověď, ven se nechodí).
    let dotazyNominatim = 0;
    await page.route('https://nominatim.openstreetmap.org/**', (route) => (dotazyNominatim += 1) && route.fulfill({
      status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify([{ lat: '50.1', lon: '14.87', name: 'Testovací Ves', display_name: 'Testovací Ves, okres Praha-východ, Česko', type: 'village', boundingbox: ['50.09', '50.11', '14.86', '14.88'], address: { country_code: 'cz', county: 'okres Praha-východ', country: 'Česko' } }]),
    }));
    await page.fill('#hledat', 'Qwertzuio');
    await page.waitForFunction(() => window.globus.hledani.text === 'Qwertzuio' && window.globus.hledani.radky.some((r) => r.akce === 'online'), null, { timeout: 30_000 });
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => /Testovací Ves/.test(document.querySelector('#vysledky')?.textContent || ''), null, { timeout: 30_000 });
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => /Testovací Ves/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''), null, { timeout: 30_000 });
    // Mezipaměť (A042): nový text = dotaz na internet, stejný text znovu v téže návštěvě = bez dotazu.
    for (const [text, novych] of [['Asdfghjk', 1], ['Qwertzuio', 0]]) {
      const pred = dotazyNominatim;
      await page.fill('#hledat', text);
      await page.waitForFunction((t) => window.globus.hledani.text === t && window.globus.hledani.radky.some((r) => r.akce === 'online'), text, { timeout: 30_000 });
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => /Testovací Ves/.test(document.querySelector('#vysledky')?.textContent || ''), null, { timeout: 30_000 });
      ocekavej(dotazyNominatim - pred === novych, `hledání na internetu „${text}“: ${novych ? 'nový dotaz' : 'z mezipaměti'} (dotazů ${dotazyNominatim - pred})`);
    }
    await page.unroute('https://nominatim.openstreetmap.org/**');
    await page.keyboard.press('Escape');

    krok('karta státu a porovnání velikosti');
    await page.fill('#hledat', 'francie');
    await cekejNaVysledky(page, 'francie');
    ocekavej(await page.$('#vysledky li .ikona img'), 've výsledcích hledání je u státu vlajka');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('#info:not([hidden]) h2')?.textContent.includes('Francie'), null, { timeout: 30_000 });
    // karta souseda a zpátky tlačítkem „← Zpět“
    await page.evaluate(() => [...document.querySelectorAll('#info .sousede .stitek')].find((b) => b.textContent === 'Belgie').click());
    await page.waitForFunction(() => /Belgie/.test(document.querySelector('#info h2')?.textContent || ''), null, { timeout: 30_000 });
    await klikni(page, '#info .karta-zpet');
    await page.waitForFunction(() => /Francie/.test(document.querySelector('#info h2')?.textContent || ''), null, { timeout: 30_000 });
    ocekavej(!/\bnull\b/.test(await page.textContent('#info')), 'v kartě státu není text „null“');
    // Hlavní město vybraného státu vždy vidět (I002): Paříž ve vlastní vrstvě, běžný popisek ji zatím vynechá.
    await cekejNa(page, 'Paříž ve vrstvě vybraného hlavního města',
      () => window.globus.map.queryRenderedFeatures({ layers: ['hlavni-vybrane'] }).some((f) => f.properties.name === 'Paříž'));
    ocekavej(await page.evaluate(() => JSON.stringify(window.globus.map.getFilter('hlavni-popisky')).includes('"!=",["get","id"],"FRA"')),
      'běžný popisek hlavních měst vynechá vybranou Paříž');
    // tlačítko × zůstane vidět i v posunuté dlouhé kartě
    await page.evaluate(() => { document.getElementById('info').scrollTop = 600; });
    ocekavej(await page.evaluate(() => {
      const i = document.getElementById('info').getBoundingClientRect();
      const z = document.querySelector('#info .zavrit').getBoundingClientRect();
      return z.top >= i.top - 2 && z.bottom <= i.bottom;
    }), 'zavírací tlačítko karty zůstane vidět při posouvání');
    await page.evaluate(() => { document.getElementById('info').scrollTop = 0; });
    await klikni(page, '#info button:has-text("Porovnat velikost")');
    await page.waitForSelector('#porovnani-lista:not([hidden])', { timeout: 30_000 });
    await cekejNaData(page, 'porovnani');
    await klikni(page, '#porovnani-zrusit');
    ocekavej(await page.isHidden('#porovnani-lista'), 'zrušení porovnání schová lištu');

    krok('měření vzdálenosti');
    // Tlačítko na mapě musí jít stisknout ještě před výběrem obou bodů. Další režimy se nesmí překrýt.
    await spust('mereni');
    await page.locator('#stav').getByRole('button', { name: 'Ukončit měření' }).click();
    ocekavej(!await page.evaluate(() => window.globus.mereniZapnute()), 'ukončení měření před prvním bodem');
    await spust('mereniPlochy');
    await klikNaMapu(page, 14.42, 50.09);
    await page.keyboard.press('Escape');
    ocekavej(!await page.evaluate(() => window.globus.mereniZapnute()), 'Esc zruší nedokončené měření plochy');
    await spust('zapisyZCest');
    await page.getByRole('button', { name: /Přidat místo kliknutím/ }).click();
    await page.locator('#stav').getByRole('button', { name: 'Zrušit přidání' }).waitFor();
    await page.evaluate(() => history.back());
    await page.waitForSelector('#stav[data-ukol]', { state: 'detached' });
    await spust('poklad');
    const konecHledani = page.locator('#stav').getByRole('button', { name: 'Konec hledání' });
    await page.waitForFunction(() => document.querySelector('#stav[data-ukol="poklad"]')?.textContent.includes('schovaný poklad'));
    const docasnaHlaska = await page.evaluate(async () => {
      window.globus.sNacitanim(new Promise((ok) => { window.dokonciNacitani = ok; }), 0);
      await new Promise((ok) => setTimeout(ok, 0));
      return document.getElementById('stav').textContent;
    });
    ocekavej(docasnaHlaska.includes('Načítám…'), 'během hledání pokladu se zobrazila dočasná hláška');
    await konecHledani.click();
    await page.evaluate(() => { window.dokonciNacitani(); delete window.dokonciNacitani; });
    ocekavej(!await page.locator('#stav[data-ukol]').count(), 'dočasná hláška ponechá funkční konec hledání pokladu');
    await spust('mereni');
    await klikNaMapu(page, 14.42, 50.09); // Praha
    await klikNaMapu(page, 2.35, 48.86); // Paříž
    await page.waitForFunction(() => /\d\skm/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''), null, { timeout: 30_000 });
    const km = await page.evaluate(() => +document.querySelector('#info h2').textContent.replace(/\D/g, ''));
    ocekavej(km > 850 && km < 910, `Praha – Paříž asi 880 km (vyšlo ${km})`);
    ocekavej(/Na kole/.test(await page.textContent('#info')), 'měření ukáže i cestu na kole');
    // Po silnici (I053): asi o pětinu dál než vzdušnou čarou (Praha – Paříž asi 1 060 km).
    const poSilnici = await page.evaluate(() => +(/Po silnici\s*asi ([\d\s]+?)\s*km/.exec(document.querySelector('#info').textContent)?.[1] || '').replace(/\D/g, ''));
    ocekavej(poSilnici > 1000 && poSilnici < 1100, `měření: po silnici asi o pětinu dál (${poSilnici} km)`);
    await page.waitForSelector('#info .profil', { timeout: 30_000 });
    ocekavej(!/\bnull\b/.test(await page.textContent('#info')), 'v kartě měření není text „null“');
    await cekejNaData(page, 'mereni', 3);
    // Měření plochy (I052): trojúhelník Praha – Brno – České Budějovice (asi 9 700 km²), pak čtvrtý roh Plzeň a zpět o roh.
    await klikni(page, '#info button:has-text("Změřit plochu")');
    await klikNaMapu(page, 14.42, 50.09);
    await klikNaMapu(page, 16.61, 49.20);
    await klikNaMapu(page, 14.47, 48.97);
    await page.waitForFunction(() => /km²/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''), null, { timeout: 30_000 });
    const km2 = async () => page.evaluate(() => +document.querySelector('#info h2').textContent.replace(/\D/g, ''));
    const trojuhelnik = await km2();
    await klikNaMapu(page, 13.38, 49.75);
    await page.waitForFunction((p) => +document.querySelector('#info h2').textContent.replace(/\D/g, '') !== p, trojuhelnik, { timeout: 30_000 });
    const ctyruhelnik = await km2();
    const plochaText = await page.textContent('#info');
    await klikni(page, '#info .mereni-zpet');
    await page.waitForFunction((p) => +document.querySelector('#info h2').textContent.replace(/\D/g, '') === p, trojuhelnik, { timeout: 30_000 });
    ocekavej(trojuhelnik > 9400 && trojuhelnik < 10100 && ctyruhelnik > 14000 && ctyruhelnik < 14900,
      `měření plochy: trojúhelník ${trojuhelnik} km², čtyřúhelník ${ctyruhelnik} km²`);
    ocekavej(/Obvod/.test(plochaText) && /Prah|Česk/.test(plochaText) && /Podobně velký stát/.test(plochaText), 'karta plochy: obvod, porovnání a podobně velký stát');
    ocekavej(await page.evaluate(async () => ((await window.globus.map.getSource('mereni').getData()).features || []).some((f) => f.geometry.type === 'Polygon')), 'měření plochy vybarví tvar');
    await klikni(page, '#info button:has-text("Ukončit měření")');
    ocekavej(await page.isHidden('#info'), 'ukončení měření zavře kartu');

    krok('výprava s průvodcem');
    await spust('vypravy');
    await page.waitForSelector('#vyprava:not([hidden]) .vyprava-karta', { timeout: 30_000 });
    const vypravy = await page.$$eval('#vyprava .vyprava-karta', (b) => b.length);
    ocekavej(vypravy >= 5, `nabídka výprav (${vypravy})`);
    const razitekPred = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('globus-pas') || '{}').staty || {}).length);
    await klikni(page, '#vyprava .vyprava-karta');
    for (let i = 0; i < 25; i++) {
      const tlacitko = await page.waitForSelector('#vyprava .vyprava-ovladani .tlacitko-start', { timeout: 30_000 });
      const text = await tlacitko.textContent();
      await tlacitko.evaluate((el) => el.click());
      if (text.includes('Dokončit')) break;
    }
    await page.waitForFunction(() => /Další výprava/.test(document.querySelector('#vyprava').textContent), null, { timeout: 30_000 });
    ocekavej(await page.evaluate(() => !!document.querySelector('#vyprava .zavrit')
      && ![...document.querySelectorAll('#vyprava .vyprava-konec-tlacitka button')].some((b) => b.textContent.trim() === 'Zavřít')), 'konec výpravy: zavírá ✕ nahoře, žádné druhé „Zavřít“ dole');
    // Zastávky v nových státech daly razítka do pasu (první výprava je Karel IV., v adventu Vánoce ve světě).
    await cekejNa(page, 'razítko z výpravy', (n) => Object.keys(JSON.parse(localStorage.getItem('globus-pas') || '{}').staty || {}).length > n, razitekPred, 20_000);
    // Kvíz z výpravy: po dokončení výpravy přes víc států (Livingstone) se nabídne kvíz „Ve kterém státě je zastávka…?“.
    const kvizVypravy = await page.evaluate(async () => {
      const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
      const { VYPRAVY } = await import(`/assets/vypravy.js?v=${v}`);
      const vp = window.globus.vypravy;
      vp.otevri();
      const l = VYPRAVY.find((x) => x.id === 'livingstone');
      vp.start(l, l.kroky.length - 1);
      vp.konec();
      for (let i = 0; i < 60 && !document.querySelector('#vyprava .vyprava-kviz'); i += 1) await new Promise((ok) => setTimeout(ok, 250));
      const b = document.querySelector('#vyprava .vyprava-kviz');
      if (!b) return { tlacitko: false };
      b.click();
      for (let i = 0; i < 40 && !document.querySelector('#kvizy3[open] .kvizy3-otazka'); i += 1) await new Promise((ok) => setTimeout(ok, 250));
      const d = document.getElementById('kvizy3');
      const r = { tlacitko: true, otazka: d?.querySelector('.kvizy3-otazka')?.textContent || '', moznosti: d?.querySelectorAll('.kviz-moznost').length };
      d?.close();
      vp.otevri(); // kvíz výpravu zavřel – další kroky testu počítají s otevřeným panelem výprav
      return r;
    });
    ocekavej(kvizVypravy.tlacitko && /Ve kterém státě je zastávka/.test(kvizVypravy.otazka) && kvizVypravy.moznosti === 4, `kvíz z výpravy (${JSON.stringify(kvizVypravy)})`);
    // Výprava Marco Polo (F035): mezi objevnými cestami; na konci trasa vede z Benátek až do Pekingu a zpátky.
    const marco = await page.evaluate(async () => {
      const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
      const { VYPRAVY } = await import(`/assets/vypravy.js?v=${v}`);
      const vp = window.globus.vypravy;
      const mp = VYPRAVY.find((x) => x.id === 'marco-polo');
      vp.otevri();
      const karta = [...document.querySelectorAll('#vyprava .vyprava-karta')].some((b) => /Marco Polo do Číny/.test(b.textContent));
      vp.start(mp, mp.kroky.length - 1);
      await new Promise((ok) => setTimeout(ok, 500));
      const d = await window.globus.map.getSource('vyprava-trasa')?.getData();
      const body = (d?.features || []).flatMap((f) => f.geometry.coordinates.flat());
      vp.otevri();
      return { karta, kroku: mp.kroky.length, peking: body.some(([x, y]) => Math.abs(x - 116.4) < 0.5 && Math.abs(y - 39.9) < 0.5), body: body.length };
    });
    ocekavej(marco.karta && marco.kroku === 10 && marco.peking && marco.body > 40, `výprava Marco Polo (${JSON.stringify(marco)})`);
    // Odkazy na weby stejného autora: v „Co dál?“ po výpravě Českem po stopách pravěku skládačka trilobita jen od 8 let,
    // po lekci slepá mapa (kraje, řeky, hory od 8 let) nebo cvičení podle věku na Domškolácích, u lekcí z jiného předmětu
    // nic. Vedle odkazu adresa webu, rel="noopener" bez noreferrer; se zámkem „nepouštět odkazy ven“ žádný odkaz.
    // Na konci Moje → Nastavení a pomoc řádek Od stejného autora (Domškoláci a garon.cz), se zámkem taky pryč.
    const mosty = await page.evaluate(() => {
      const g = window.globus;
      const puvodni = { vek: localStorage.getItem('globus-vek'), zamek: localStorage.getItem('globus-zamek') };
      const vrat = (k, v) => (v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v));
      const most = (el) => {
        const p = el?.querySelector('.most-ven');
        const a = p?.querySelector('a');
        return p ? { text: p.textContent, href: a?.href, target: a?.target, rel: a?.rel, odkazu: p.querySelectorAll('a').length } : null;
      };
      const radek = () => {
        g.ovladani.otevri('skupina:nastaveni', { fokus: false });
        const p = document.querySelector('#list-telo .od-autora');
        const r = p ? { text: p.textContent, odkazy: [...p.querySelectorAll('a')].map((a) => `${a.href} ${a.target} ${a.rel}`) } : null;
        g.ovladani.zavri();
        return r;
      };
      const r = {};
      localStorage.setItem('globus-vek', '8-10');
      r.pravek = most(g.vypravy.api.coDal('pravek-cesko'));
      r.tlacitka = g.vypravy.api.coDal('pravek-cesko')?.querySelectorAll('.co-dal-tlacitka button').length;
      r.kraje = most(g.skola.api.coDal('kraje'));
      r.jinaVyprava = most(g.vypravy.api.coDal('vltava'));
      localStorage.setItem('globus-vek', '11+');
      r.evropa = most(g.skola.api.coDal('evropa'));
      r.vesmir = g.skola.api.coDal('vesmir');
      r.vesmir = r.vesmir ? { blok: true, most: most(r.vesmir) } : null;
      localStorage.setItem('globus-vek', '5-7');
      r.pravekMali = most(g.vypravy.api.coDal('pravek-cesko'));
      r.krajeMali = most(g.skola.api.coDal('kraje'));
      r.radek = radek();
      localStorage.setItem('globus-vek', '8-10');
      localStorage.setItem('globus-zamek', JSON.stringify({ bezOdkazu: true }));
      r.zamek = [most(g.vypravy.api.coDal('pravek-cesko')), most(g.skola.api.coDal('kraje')), radek()];
      vrat('globus-vek', puvodni.vek);
      vrat('globus-zamek', puvodni.zamek);
      return r;
    });
    const jeOdkaz = (m, href, text) => m && m.href === href && m.target === '_blank' && m.rel === 'noopener' && m.odkazu === 1 && m.text.startsWith(text);
    ocekavej(jeOdkaz(mosty.pravek, 'https://trilobiti.info/skladacka/', 'Chceš trilobita vidět zblízka? Poskládej si ho ze sedmi částí.')
      && /\(trilobiti\.info\)$/.test(mosty.pravek.text) && mosty.tlacitka === 2 && !mosty.pravekMali && !mosty.jinaVyprava,
    `Co dál? po výpravě Českem po stopách pravěku: skládačka trilobita od 8 let (${JSON.stringify([mosty.pravek, mosty.tlacitka, mosty.pravekMali, mosty.jinaVyprava])})`);
    ocekavej(jeOdkaz(mosty.kraje, 'https://domskolaci.info/cesko-a-svet/slepa-mapa/', 'Procvič si to: slepá mapa na Domškolácích.') && /\(domskolaci\.info\)$/.test(mosty.kraje.text)
      && jeOdkaz(mosty.evropa, 'https://domskolaci.info/cesko-a-svet/?vek=12', 'Procvič si to:') && jeOdkaz(mosty.krajeMali, 'https://domskolaci.info/cesko-a-svet/?vek=6', 'Procvič si to:')
      && mosty.vesmir?.blok && !mosty.vesmir.most,
    `Co dál? po lekci: slepá mapa nebo cvičení podle věku na Domškolácích (${JSON.stringify([mosty.kraje, mosty.evropa, mosty.krajeMali, mosty.vesmir])})`);
    ocekavej(mosty.radek?.text === 'Od stejného autora: Domškoláci, cvičení do školy ↗ (domskolaci.info) · všechny projekty na garon.cz ↗'
      && mosty.radek.odkazy.join(' | ') === 'https://domskolaci.info/ _blank noopener | https://garon.cz/ _blank noopener',
    `Nastavení a pomoc: řádek Od stejného autora (${JSON.stringify(mosty.radek)})`);
    ocekavej(mosty.zamek.every((x) => x === null), `zámek „nepouštět odkazy ven“ schová odkazy na weby autora (${JSON.stringify(mosty.zamek)})`);
    // Věděl jsi? u první zastávky v Česku (výprava Po stopách Karla IV.).
    await page.evaluate(async () => {
      const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
      const m = await import(`/assets/vypravy.js?v=${v}`);
      window.globus.vypravy.start(m.VYPRAVY.find((x) => x.id === 'karel4'));
    });
    await cekejNa(page, 'Věděl jsi? na výpravě', () => /Věděl jsi\?/.test(document.querySelector('#vyprava .vyprava-vedel')?.textContent || ''), null, 20_000);
    await klikni(page, '#vyprava .zavrit');
    // Rozjetá výprava (3. zastávka) se po zavření nabídne v seznamu jako „Pokračovat“; karty mají mapku a název.
    await spust('vypravy');
    await page.waitForSelector('#vyprava:not([hidden]) .vyprava-karta', { timeout: 30_000 });
    const pokracovani = await page.evaluate(async () => {
      const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
      const vp = window.globus.vypravy;
      const v = { mapky: document.querySelectorAll('#vyprava .vyprava-karta .vyprava-mapka').length, podtitul: !!document.querySelector('#vyprava .vyprava-karta small') };
      document.querySelectorAll('#vyprava .vyprava-karta')[1].click();
      await cekej(300);
      vp.dalsi();
      vp.dalsi();
      await cekej(300);
      // Přejetí prstem: doprava = Zpět, doleva = Další.
      const prejed = (dx) => {
        const cil = document.querySelector('#vyprava .vyprava-krok-text');
        const udalost = (typ, x) => {
          const e = new Event(typ, { bubbles: true });
          Object.defineProperty(e, typ === 'touchend' ? 'changedTouches' : 'touches', { value: [{ clientX: x, clientY: 300 }] });
          cil.dispatchEvent(e);
        };
        udalost('touchstart', 300);
        udalost('touchend', 300 + dx);
      };
      prejed(140);
      v.poZpet = vp.krok;
      prejed(-140);
      v.poDalsi = vp.krok;
      // Rozhlédni se (F046): glóbus se na zastávce nakloní (a otáčí dokola).
      document.querySelector('#vyprava .vyprava-rozhledni')?.click();
      await cekej(1600);
      v.naklon = Math.round(window.globus.map.getPitch());
      vp.zavri();
      await cekej(300);
      vp.otevri();
      await cekej(300);
      const tl = document.querySelector('#vyprava .vyprava-pokracovat');
      v.nabidka = tl?.textContent || '';
      tl?.click();
      await cekej(300);
      v.krok = vp.krok;
      vp.zavri();
      localStorage.removeItem('globus-vyprava-rozehrana');
      return v;
    });
    ocekavej(pokracovani.poZpet === 1 && pokracovani.poDalsi === 2, `výprava: listování prstem (${JSON.stringify(pokracovani)})`);
    ocekavej(pokracovani.naklon > 40, `výprava: Rozhlédni se nakloní glóbus (${pokracovani.naklon})`);
    ocekavej(pokracovani.mapky >= 20 && !pokracovani.podtitul && /zastávka 3 z/.test(pokracovani.nabidka) && pokracovani.krok === 2,
      `výpravy: mapka, název a Pokračovat (${JSON.stringify(pokracovani)})`);
    await cekejNaKlid(page);

    krok('škola');
    await spust('skola');
    await page.waitForSelector('#skola:not([hidden]) .vyprava-karta', { timeout: 30_000 });
    const lekci = await page.$$eval('#skola .vyprava-karta', (b) => b.length);
    ocekavej(lekci >= 8, `nabídka lekcí (${lekci})`);
    await klikni(page, '#skola .vyprava-karta');
    await page.waitForSelector('#skola .vyprava-krok-text', { timeout: 30_000 });
    await klikni(page, '#skola .vyprava-ovladani .tlacitko-start');
    await klikni(page, '#skola > .zavrit');
    ocekavej(await page.isHidden('#skola'), 'zavření školy');
    await cekejNaKlid(page);

    krok('plánovač cesty');
    await spust('cesta');
    await klikni(page, '#info .stitek:has-text("Japonsko")');
    await page.waitForFunction(() => /Letadlem/.test(document.querySelector('#info:not([hidden])')?.textContent || ''), null, { timeout: 30_000 });
    await page.waitForSelector('#info .cesta-zabalit li', { timeout: 30_000 });
    await cekejNaData(page, 'mereni', 1);

    krok('Kde jsem?');
    await spust('kdeJsem');
    await page.waitForFunction(() => /Tady jsi/.test(document.querySelector('#info:not([hidden])')?.textContent || ''), null, { timeout: 30_000 });
    await page.waitForFunction(() => /Česko/.test(document.querySelector('#info').textContent), null, { timeout: 30_000 });
    await page.waitForSelector('.ja-tecka', { timeout: 5_000 });
    await page.waitForFunction(() => /Nejbližší obec\s*Brno/.test(document.querySelector('#info').textContent), null, { timeout: 30_000 });

    krok('cestovatelský pas');
    await spust('pas');
    await page.waitForSelector('dialog#pas[open] .pas-odznak', { timeout: 30_000 });
    const pas = await page.evaluate(() => ({
      razitka: document.querySelectorAll('#pas .pas-razitko:not(.prazdne)').length,
      odznaky: document.querySelectorAll('#pas .pas-odznak.ziskany').length,
      knizka: document.querySelectorAll('#pas .pas-knizka > .pas-kontinent').length,
      strana: document.querySelector('#pas .pas-strana')?.textContent || '',
      naposledy: /Naposledy objeveno/.test(document.querySelector('#pas').innerText),
    }));
    ocekavej(pas.razitka >= 1 && pas.odznaky >= 2, `razítko za Francii a odznaky za první stát a výpravu (${pas.razitka} razítek, ${pas.odznaky} odznaků)`);
    ocekavej(!pas.naposledy, 'pas zobrazuje získaná razítka bez zvláštního seznamu posledních objevů');
    // Pas jako knížka (B055): stránka za každý světadíl, šipka ▶ přelistuje na další stranu.
    await page.evaluate(() => document.querySelector('#pas .pas-listuj[aria-label="Další strana pasu"]').click());
    await cekejNa(page, 'pas: další strana', () => /strana 2 z\s6/.test(document.querySelector('#pas .pas-strana')?.textContent || ''), null, 10_000);
    ocekavej(pas.knizka === 6 && /strana 1 z\s6/.test(pas.strana), `pas jako knížka (${pas.knizka} stran, ${pas.strana})`);
    // Při prvním otevření nápověda k listování a ukázka, až je knížka vidět (K238); klávesy Page Down, End, Page Up
    // a Home listují (K239, K276).
    const napovedaPasu = await page.evaluate(() => !!document.querySelector('#pas .pas-napoveda'));
    await page.evaluate(() => document.querySelector('#pas .pas-knizka').scrollIntoView({ block: 'center' }));
    await cekejNa(page, 'pas: ukázka listování', () => localStorage.getItem('globus-pas-listovani') === '1', null, 10_000);
    await page.focus('#pas .pas-knizka');
    for (const [klavesa, strana] of [['PageDown', 3], ['End', 6], ['PageUp', 5], ['Home', 1]]) {
      await page.keyboard.press(klavesa);
      await cekejNa(page, `pas: ${klavesa}`, (s) => new RegExp(`strana ${s} z 6`).test(document.querySelector('#pas .pas-strana')?.textContent || ''), strana, 10_000);
    }
    ocekavej(napovedaPasu, 'pas: nápověda k listování při prvním otevření');
    await klikni(page, '#pas .zavrit');

    krok('kvíz');
    await spust('kviz');
    await page.waitForSelector('#kviz:not([hidden]) .tlacitko-start', { timeout: 30_000 });
    // Kolik otázek: rychlovka = 5 (pak zpátky na normální počet, ať další kroky počítají s 10).
    const poradiPoctu = await page.evaluate(() => [...document.querySelectorAll('#kviz .kviz-volby-pocet .kviz-volba')].map((b) => b.textContent.split(' ')[0]).join(','));
    ocekavej(poradiPoctu === '5,10,20,∞', `kvíz: volby počtu otázek popořadě (${poradiPoctu})`);
    await klikni(page, '#kviz .kviz-volby-pocet .kviz-volba:has-text("5 – rychlovka")');
    await klikni(page, '#kviz .tlacitko-start');
    await page.waitForSelector('#kviz .kviz-hlava', { timeout: 30_000 });
    const pocet5 = await page.evaluate(() => {
      const k = window.globus.kviz;
      const v = { otazek: k.otazky.length };
      k.nastaveni.pocet = 'normal';
      localStorage.setItem('globus-kviz', JSON.stringify(k.nastaveni));
      return v;
    });
    ocekavej(pocet5.otazek === 5, `kvíz: výběr 5 otázek (${JSON.stringify(pocet5)})`);
    // Dvojí klepnutí na „Začít“: kvíz se spustí jen jednou (start čeká na data a podruhé se nespustí).
    const dvakrat = await page.evaluate(async () => {
      const k = window.globus.kviz;
      let pocet = 0;
      const puvodni = k.spust.bind(k);
      k.spust = async () => { pocet += 1; return puvodni(); };
      await Promise.all([k.start(), k.start()]);
      delete k.spust;
      return pocet;
    });
    ocekavej(dvakrat === 1, `kvíz: dvojí start spustí kvíz jen jednou (${dvakrat})`);
    // Pohoří se stejným jménem (Sierra Nevada v USA a ve Španělsku): otázka je jedna a správně jsou obě místa.
    const stejna = await page.evaluate(async () => {
      const k = window.globus.kviz, puvodni = { ...k.nastaveni };
      const stav = { cil: k.cil, hraje: k.hraje, vyreseno: k.vyreseno };
      const vyber = async (oblast) => { Object.assign(k.nastaveni, { tema: 'pohori', oblast, vyber: 'vse' }); return k.vyberPolozky(); };
      const [svet, evropa] = [await vyber('07_Cely_svet'), await vyber('01_Evropa')];
      const sierra = svet.find((p) => p.name === 'Sierra Nevada'), spravne = [];
      k.spravne = () => spravne.push(1);
      k.nastaveni.rezim = 'najdi';
      Object.assign(k, { cil: sierra, hraje: true });
      for (const pid of sierra.ids) {
        k.vyreseno = false;
        k.map.queryRenderedFeatures = () => [{ id: pid, properties: { pid } }];
        k.klik({ point: { x: 400, y: 300 }, lngLat: { lng: 0, lat: 0 } });
      }
      delete k.spravne;
      delete k.map.queryRenderedFeatures;
      Object.assign(k, stav, { nastaveni: puvodni });
      const jmena = svet.map((p) => p.name);
      return { mist: sierra.ids.length, spravne: spravne.length, evropa: evropa.find((p) => p.name === 'Sierra Nevada')?.bod[0] > -10, dvakrat: jmena.filter((n, i) => jmena.indexOf(n) !== i) };
    });
    ocekavej(stejna.mist === 2 && stejna.spravne === 2 && stejna.evropa && !stejna.dvakrat.length, `kvíz: stejně pojmenovaná pohoří (${JSON.stringify(stejna)})`);
    // Světový kvíz: nejvýš dvě otázky ze stejného světadílu za sebou.
    const svetadily = await page.evaluate(() => {
      const k = window.globus.kviz;
      const info = k.api.info();
      const out = k.promichejSvetadily(['NGA', 'KEN', 'EGY', 'ETH', 'GHA', 'FRA', 'DEU', 'ITA'].map((id) => ({ id, klic: id })));
      const kont = out.map((p) => info[p.id].kont);
      let nejvic = 1;
      let rada = 1;
      for (let i = 1; i < kont.length; i += 1) { rada = kont[i] === kont[i - 1] ? rada + 1 : 1; nejvic = Math.max(nejvic, rada); }
      return { n: out.length, nejvic, poradi: out.map((p) => p.id).join(',') };
    });
    ocekavej(svetadily.n === 8 && svetadily.nejvic <= 2, `kvíz: světadíly se střídají (${JSON.stringify(svetadily)})`);
    await klikni(page, '#kviz > .zavrit');
    // „∞ do první chyby“: dvě správně, pak špatně → konec, „2 správně v řadě“ a rekord pod vlastním klíčem.
    const nekonecno = await page.evaluate(async () => {
      const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
      const k = window.globus.kviz;
      Object.assign(k.nastaveni, { tema: 'staty', rezim: 'poznej', oblast: '01_Evropa', pocet: 'nekonecno', hraci: '1', vyber: 'vse' });
      localStorage.removeItem('globus-znalosti');
      const odpovedi = [];
      k.otevri();
      await k.start();
      await cekej(50);
      const v = { otazek: k.otazky.length, hlava: document.querySelector('#kviz .kviz-hlava')?.textContent, otaceniVKvizu: window.globus.map.dragRotate.isEnabled() };
      for (let i = 0; i < 2; i += 1) {
        odpovedi.push([k.cil.id, 2]);
        document.querySelector(`#kviz .kviz-moznost[data-klic="${CSS.escape(k.cil.klic)}"]`).click();
        document.querySelector('#kviz .kviz-tlacitka .tlacitko-start').click();
        await cekej(50);
      }
      odpovedi.push([k.cil.id, 1]);
      [...document.querySelectorAll('#kviz .kviz-moznost')].find((b) => b.dataset.klic !== k.cil.klic).click();
      v.tlacitko = document.querySelector('#kviz .kviz-tlacitka .tlacitko-start')?.textContent;
      document.querySelector('#kviz .kviz-tlacitka .tlacitko-start').click();
      await cekej(50);
      v.vysledek = document.querySelector('#kviz h2')?.textContent;
      // Shrnutí na glóbu: dvě zeleně, poslední (špatně) červeně.
      v.shrnuti = odpovedi.map(([id]) => window.globus.map.getFeatureState({ source: 'staty', id }).kviz).join(',');
      const klic = Object.keys(k.rekordy).find((kl) => kl.endsWith('|nekonecno'));
      v.rekord = k.rekordy[klic]?.body;
      delete k.rekordy[klic];
      localStorage.setItem('globus-kviz-rekordy', JSON.stringify(k.rekordy));
      k.nastaveni.pocet = 'normal';
      localStorage.setItem('globus-kviz', JSON.stringify(k.nastaveni));
      k.zavri();
      // Co už umím: dvě správné odpovědi = „učím se“ (2), špatná = „pletu si“ (1) – obarví vrstva.
      await cekej(100);
      v.otaceniPo = window.globus.map.dragRotate.isEnabled();
      v.znalosti = Object.keys(JSON.parse(localStorage.getItem('globus-znalosti') || '{}')).length;
      document.getElementById('vrstva-znalosti').click();
      await cekej(100);
      const m = window.globus.map;
      v.barvy = odpovedi.map(([id, cekam]) => m.getFeatureState({ source: 'staty', id }).znalost === cekam);
      v.vrstva = m.getLayoutProperty('znalosti-plochy', 'visibility');
      document.getElementById('vrstva-znalosti').click();
      localStorage.removeItem('globus-znalosti');
      return v;
    });
    ocekavej(nekonecno.znalosti === 3 && nekonecno.barvy.every(Boolean) && nekonecno.vrstva === 'visible', `Co už umím: zapsané odpovědi a barvy (${JSON.stringify(nekonecno)})`);
    ocekavej(nekonecno.shrnuti === 'spravne,spravne,spatne', `kvíz: shrnutí na glóbu zeleně a červeně (${JSON.stringify(nekonecno)})`);
    ocekavej(nekonecno.otaceniVKvizu === false && nekonecno.otaceniPo === true, `kvíz: glóbus se během kvízu neotáčí, potom zase ano (${nekonecno.otaceniVKvizu}, ${nekonecno.otaceniPo})`);
    // ✂️ Polovička: jednou za kvíz vyřadí polovinu špatných možností, v další otázce už není.
    const polovicka = await page.evaluate(async () => {
      const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
      const k = window.globus.kviz;
      Object.assign(k.nastaveni, { tema: 'staty', rezim: 'poznej', oblast: '01_Evropa', pocet: 'normal', hraci: '1', vyber: 'vse' });
      k.otevri();
      await k.start();
      await cekej(50);
      const moznosti = document.querySelectorAll('#kviz .kviz-moznost').length;
      document.querySelector('#kviz .kviz-polovicka').click();
      const v = {
        moznosti,
        vyrazene: document.querySelectorAll('#kviz .kviz-moznost.vyrazena:disabled').length,
        spravnaZustala: !document.querySelector(`#kviz .kviz-moznost[data-klic="${CSS.escape(k.cil.klic)}"]`).disabled,
        tlacitkoPryc: !document.querySelector('#kviz .kviz-polovicka'),
      };
      document.querySelector(`#kviz .kviz-moznost[data-klic="${CSS.escape(k.cil.klic)}"]`).click();
      document.querySelector('#kviz .kviz-tlacitka .tlacitko-start').click();
      await cekej(50);
      v.dalsiBez = !document.querySelector('#kviz .kviz-polovicka');
      k.zavri();
      return v;
    });
    ocekavej(polovicka.vyrazene === Math.floor(polovicka.moznosti / 2) && polovicka.spravnaZustala && polovicka.tlacitkoPryc && polovicka.dalsiBez,
      `kvíz: ✂️ Polovička (${JSON.stringify(polovicka)})`);
    // Režim pro předškoláky: jen dvě možnosti.
    const dveMoznosti = await page.evaluate(async () => {
      const k = window.globus.kviz;
      document.body.classList.add('predskolak');
      Object.assign(k.nastaveni, { tema: 'staty', rezim: 'poznej', oblast: '01_Evropa', pocet: 'normal', hraci: '1', vyber: 'vse' });
      k.otevri();
      await k.start();
      await new Promise((r) => setTimeout(r, 50));
      const n = document.querySelectorAll('#kviz .kviz-moznost').length;
      document.body.classList.remove('predskolak');
      k.zavri();
      return n;
    });
    ocekavej(dveMoznosti === 2, `kvíz pro předškoláky: dvě možnosti (${dveMoznosti})`);
    // Česky i anglicky (D085): u možností i u zadání „Najdi na mapě“ anglický název, v češtině nic navíc.
    const dvojjazycne = await page.evaluate(async () => {
      const k = window.globus.kviz;
      const ulozene = localStorage.getItem('globus-kviz');
      const puvodni = { ...k.nastaveni };
      const r = {};
      Object.assign(k.nastaveni, { tema: 'staty', rezim: 'poznej', oblast: '01_Evropa', pocet: 'normal', hraci: '1', vyber: 'vse', odpocet: 'ne', jazyk: 'oba' });
      k.otevri();
      r.volba = !!document.querySelector('#kviz .kviz-volby-jazyk');
      await k.start();
      await new Promise((ok) => setTimeout(ok, 50));
      r.moznostiEn = document.querySelectorAll('#kviz .kviz-moznost .kviz-en[lang="en"]').length;
      k.zavri();
      Object.assign(k.nastaveni, { rezim: 'najdi' });
      k.otevri();
      await k.start();
      await new Promise((ok) => setTimeout(ok, 50));
      r.zadani = document.querySelector('#kviz h2 .kviz-en')?.textContent || '';
      r.cilEn = k.cil.en;
      k.zavri();
      Object.assign(k.nastaveni, { jazyk: 'cs', rezim: 'poznej' });
      k.otevri();
      await k.start();
      await new Promise((ok) => setTimeout(ok, 50));
      r.cesky = document.querySelectorAll('#kviz .kviz-en').length;
      k.zavri();
      localStorage.removeItem('globus-kviz-pauza');
      Object.assign(k.nastaveni, puvodni);
      if (ulozene == null) localStorage.removeItem('globus-kviz'); else localStorage.setItem('globus-kviz', ulozene);
      return r;
    });
    ocekavej(dvojjazycne.volba && dvojjazycne.moznostiEn >= 2 && (dvojjazycne.zadani === dvojjazycne.cilEn || !dvojjazycne.zadani) && dvojjazycne.cesky === 0,
      `kvíz česky i anglicky (${JSON.stringify(dvojjazycne)})`);
    // Najdi na mapě ze seznamu (C021): šest možností, špatná ubere pokus, správná otázku vyřeší.
    const zeSeznamu = await page.evaluate(async () => {
      const k = window.globus.kviz;
      const ulozene = localStorage.getItem('globus-kviz');
      const puvodni = { ...k.nastaveni };
      Object.assign(k.nastaveni, { tema: 'staty', rezim: 'najdi', oblast: '01_Evropa', pocet: 'normal', hraci: '1', vyber: 'vse' });
      k.otevri();
      await k.start();
      await new Promise((r) => setTimeout(r, 50));
      document.querySelector('#kviz .kviz-seznam-tl')?.click();
      const tl = [...document.querySelectorAll('#kviz .kviz-seznam .kviz-moznost')];
      const r = { n: tl.length, fokus: document.activeElement === tl[0] };
      tl.find((b) => b.dataset.klic !== k.cil.klic)?.click();
      r.pokusy = k.pokusy;
      r.zprava = document.querySelector('#kviz .kviz-zprava')?.textContent || '';
      tl.find((b) => b.dataset.klic === k.cil.klic)?.click();
      r.vyreseno = k.vyreseno;
      r.ok = !!document.querySelector('#kviz .kviz-seznam .kviz-moznost.ok');
      k.zavri();
      Object.assign(k.nastaveni, puvodni);
      if (ulozene == null) localStorage.removeItem('globus-kviz'); else localStorage.setItem('globus-kviz', ulozene);
      return r;
    });
    // Rozehraný kvíz počká (D096): po zavření uprostřed se nabídne Pokračovat – stejné otázky, další na řadě, body zůstanou.
    const pauza = await page.evaluate(async () => {
      const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
      const k = window.globus.kviz;
      const ulozene = localStorage.getItem('globus-kviz');
      const puvodni = { ...k.nastaveni };
      localStorage.removeItem('globus-kviz-pauza');
      Object.assign(k.nastaveni, { tema: 'staty', rezim: 'poznej', oblast: '01_Evropa', pocet: 'normal', hraci: '1', vyber: 'vse', odpocet: 'ne' });
      k.otevri();
      await k.start();
      await cekej(50);
      const klice = k.otazky.map((p) => p.klic);
      document.querySelector(`#kviz .kviz-moznost[data-klic="${CSS.escape(k.cil.klic)}"]`).click();
      document.querySelector('#kviz .kviz-tlacitka .tlacitko-start').click();
      await cekej(50);
      k.zavri();
      const r = { ulozeno: !!localStorage.getItem('globus-kviz-pauza') };
      k.otevri();
      for (let i = 0; i < 40 && !document.querySelector('#kviz .kviz-pauza'); i += 1) await cekej(50);
      r.nabidka = document.querySelector('#kviz .kviz-pauza')?.textContent || '';
      r.hnedPrvni = document.querySelector('#kviz .tlacitko-start')?.classList.contains('kviz-hned-start');
      document.querySelector('#kviz .kviz-pokracovat')?.click();
      for (let i = 0; i < 60 && !k.hraje; i += 1) await cekej(50);
      r.poradi = k.poradi;
      r.body = k.body;
      r.stejne = k.otazky.map((p) => p.klic).join() === klice.join();
      r.smazano = !localStorage.getItem('globus-kviz-pauza');
      k.zavri();
      r.znovu = !!localStorage.getItem('globus-kviz-pauza');
      localStorage.removeItem('globus-kviz-pauza');
      Object.assign(k.nastaveni, puvodni);
      if (ulozene == null) localStorage.removeItem('globus-kviz'); else localStorage.setItem('globus-kviz', ulozene);
      return r;
    });
    ocekavej(pauza.ulozeno && /otázka 2 z\s10/.test(pauza.nabidka) && pauza.hnedPrvni && pauza.poradi === 1 && pauza.body === 1 && pauza.stejne && pauza.smazano && pauza.znovu,
      `rozehraný kvíz počká (${JSON.stringify(pauza)})`);
    ocekavej(zeSeznamu.n === 6 && zeSeznamu.fokus && zeSeznamu.pokusy === 1 && /to není/.test(zeSeznamu.zprava) && zeSeznamu.vyreseno && zeSeznamu.ok,
      `najdi na mapě ze seznamu (${JSON.stringify(zeSeznamu)})`);
    await cekejNaKlid(page);
    ocekavej(nekonecno.otazek > 20 && /∞/.test(nekonecno.hlava || '') && /výsledek/i.test(nekonecno.tlacitko || '') && /2 správně v\sřadě/.test(nekonecno.vysledek || '')
      && nekonecno.rekord === 2, `kvíz: ∞ do první chyby (${JSON.stringify(nekonecno)})`);
    await cekejNaKlid(page);

    for (const [tema, kde] of [['Přírodní krajiny', false], ['Fotokvíz', true], ['Rekordy Země', true], ['Dinosauři', true], ['Rekordy Česka', true]]) {
      krok(`kvíz: ${tema}`);
      await spust('kviz');
      await klikni(page, `#kviz .kviz-volba:has-text("${tema}")`, 30_000);
      await page.waitForSelector('#kviz .tlacitko-start:has-text("Začít kvíz")', { timeout: 30_000 });
      await klikni(page, '#kviz .tlacitko-start');
      await page.waitForSelector('#kviz .kviz-hlava', { timeout: 30_000 });
      if (tema === 'Fotokvíz') ocekavej(await page.getAttribute('#kviz .kviz-foto', 'src'), 'fotka ve fotokvízu');
      if (kde) {
        // Klik přesně na cíl = trefa.
        const [x, y] = await page.evaluate(() => window.globus.kviz.cil.body[0]);
        await klikNaMapu(page, x, y);
        await page.waitForSelector('#kviz .kviz-ok', { timeout: 30_000 });
        await cekejNaData(page, 'kviz-pomoc');
      } else {
        ocekavej(await page.evaluate(() => window.globus.map.getLayoutProperty('biomy-plochy', 'visibility') === 'visible'), 'krajiny jsou při kvízu vidět');
      }
      vyzva = await page.evaluate(() => {
        const k = window.globus.kviz;
        return { t: k.nastaveni.tema, r: k.rezim, k: k.otazky.map((p) => p.klic), b: 7, z: k.otazky.length };
      });
      await klikni(page, '#kviz > .zavrit');
      await cekejNaKlid(page);
    }

    krok('obnovení atlasových vrstev a vypnutí v legendě');
    {
      const novy = await browser.newContext({ viewport: { width: 1200, height: 800 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
      await ticho(novy);
      try {
        const atlas = await novy.newPage();
        await atlas.goto(ADRESA, OTEVRI);
        await cekejNaGlobus(atlas, { hry: false });
        await atlas.click('#objevuj-tlacitko');
        await atlas.click('#list .list-volba[aria-controls="list-vrstvy"]');
        await atlas.click('#list [data-stranka="vrstvy:priroda"]');
        await atlas.click('#list .prepinac:has(#vrstva-pouste)');
        await atlas.click('#list-zavrit');
        await atlas.evaluate(() => {
          // Lekce zapůjčí gejzíry. Uložení další běžné volby při otevřené lekci je nesmí převzít.
          const skola = window.globus.skola;
          skola.startId('voda-pod-zemi');
          skola.krok = 2;
          skola.ukazZastavku();
          document.getElementById('vrstva-mesta').click();
        });
        await atlas.waitForFunction(() => window.globus.map.getLayer('body-gejziry'));
        await atlas.reload(OTEVRI);
        await atlas.waitForFunction(() => {
          const m = window.globus?.map;
          return m?.getLayer('body-pouste') && m.getLayoutProperty('body-pouste', 'visibility') === 'visible';
        });
        ocekavej(await atlas.isChecked('#vrstva-pouste') && !await atlas.isChecked('#vrstva-gejziry'), 'obnoví se vybrané Pouště, nikoli dočasné gejzíry z lekce');
        await atlas.click('#legenda-mapy [data-vrstva="pouste"] .legenda-mapy-vypnout');
        await atlas.reload(OTEVRI);
        await atlas.waitForFunction(() => window.globus?.map?.isStyleLoaded());
        ocekavej(!await atlas.isChecked('#vrstva-pouste') && !await atlas.locator('#legenda-mapy [data-vrstva="pouste"]').count(), 'vypnutí Pouští v legendě vydrží i další obnovení');
      } finally { await novy.close(); }
    }

    krok('rekordy podle tvaru, přehled a kamera po odpovědi');
    // Rekordy počasí Česka (H027) a nový teplotní rekord z Doksan (28. 6. 2026).
    const pocasiCz = await page.evaluate(async () => {
      const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
      const d = await (await fetch(`data/rekordy.json?v=${v}`)).json();
      const p = (id) => d?.features.find((f) => f.properties.id === id)?.properties;
      return { teplo: `${p('teplo-cz')?.misto} ${p('teplo-cz')?.hodnota}`, nove: ['sucho-cz', 'dest-cz', 'vitr-cz', 'dzakarta', 'la-paz', 'reykjavik', 'wellington'].filter((id) => p(id)).length };
    });
    ocekavej(/^Doksany 41,9\s°C/.test(pocasiCz.teplo) && pocasiCz.nove === 7, `rekordy počasí Česka a hlavních měst (${JSON.stringify(pocasiCz)})`);
    const tvar = await page.evaluate(async () => {
      const k = window.globus.kviz;
      k.nastaveni.tema = 'rekordy';
      k.otevri();
      await k.start();
      const nil = k.pool.find((p) => p.id === 'nil');
      k.otazky.splice(k.poradi, 1, nil);
      k.otazka();
      // Káhira: Nil tu teče, i když daleko od „středu“ řeky.
      k.klik({ lngLat: { lng: 31.23, lat: 30.05 }, point: { x: 0, y: 0 } });
      const ok = !!document.querySelector('#kviz .kviz-ok');
      const data = await window.globus.map.getSource('kviz-pomoc').getData();
      const m = window.globus.map;
      const p = m.project([31.23, 30.05]);
      const r = m.getCanvas().getBoundingClientRect();
      k.zavri();
      return { ok, tvar: data.features.some((f) => f.properties.druh === 'tvar'), vidim: p.x >= 0 && p.y >= 0 && p.x <= r.width && p.y <= r.height };
    });
    ocekavej(tvar.ok && tvar.tvar && tvar.vidim, `nejdelší řeka se počítá podle celého toku a cíl je vidět (${JSON.stringify(tvar)})`);
    // Vlajka správného státu po odpovědi (D006) – u kvízu států ano, u kvízu vlajek ne (ta už je v panelu).
    const vlajkaOdpovedi = await page.evaluate(async () => {
      const k = window.globus.kviz;
      const zkus = async (tema) => {
        k.nastaveni.tema = tema;
        k.otevri();
        await k.start();
        k.spravne();
        const img = document.querySelector('#kviz .kviz-zprava img.kviz-vlajka-odpoved');
        const r = { img: !!img, alt: img?.alt || '', cil: k.cil?.name || '' };
        k.zavri();
        return r;
      };
      return { staty: await zkus('staty'), vlajky: await zkus('vlajky') };
    });
    ocekavej(vlajkaOdpovedi.staty.img && vlajkaOdpovedi.staty.alt === `Vlajka – ${vlajkaOdpovedi.staty.cil}` && !vlajkaOdpovedi.vlajky.img,
      `vlajka státu po odpovědi v kvízu (${JSON.stringify(vlajkaOdpovedi)})`);
    await cekejNaKlid(page);

    for (const tema of ['Mapy minulosti', 'Planety']) {
      krok(`kvíz: ${tema}`);
      await spust('kviz');
      await klikni(page, `#kviz .kviz-volba:has-text("${tema}")`, 30_000);
      await page.waitForSelector('#kviz .tlacitko-start:has-text("Začít kvíz")', { timeout: 30_000 });
      await klikni(page, '#kviz .tlacitko-start');
      await page.waitForSelector('#kviz .kviz-moznost', { timeout: 30_000 });
      if (tema === 'Planety') ocekavej(await page.$('#kviz .kviz-planeta'), 'obrázek planety v kvízu');
      else ocekavej(await page.evaluate(async () => (await window.globus.map.getSource('kviz-pomoc').getData()).features.some((f) => f.properties.druh === 'tvar')), 'území říše svítí na glóbu');
      await page.evaluate(() => { const k = window.globus.kviz; [...document.querySelectorAll('#kviz .kviz-moznost')].find((b) => b.dataset.klic === k.cil.klic).click(); });
      await page.waitForSelector('#kviz .kviz-ok', { timeout: 30_000 });
      if (tema === 'Mapy minulosti') ocekavej(/Dnes je tu|v roce/.test(await page.textContent('#kviz .kviz-zprava')), 'po odpovědi řekne, co je tam dnes');
      await klikni(page, '#kviz > .zavrit');
      await cekejNaKlid(page);
    }

    for (const tema of ['Obrysy států', 'Hymny', 'Jídla světa', 'Anglicky', 'Hrady a zámky', 'Stopovačka', 'Souřadnice']) {
      krok(`kvíz: ${tema}`);
      await spust('kviz');
      await klikni(page, `#kviz .kviz-volba:has-text("${tema}")`, 30_000);
      const poznej = ['Obrysy států', 'Hymny', 'Jídla světa', 'Anglicky', 'Hrady a zámky'].includes(tema);
      if (poznej && await page.$('#kviz .kviz-volby-rezim .kviz-volba:has-text("Poznej")')) await klikni(page, '#kviz .kviz-volby-rezim .kviz-volba:has-text("Poznej")');
      await page.waitForSelector('#kviz .tlacitko-start:has-text("Začít kvíz")', { timeout: 30_000 });
      await klikni(page, '#kviz .tlacitko-start');
      await page.waitForSelector('#kviz .kviz-hlava', { timeout: 30_000 });
      if (tema === 'Obrysy států' || tema === 'Jídla světa' || tema === 'Anglicky' || tema === 'Hrady a zámky') {
        if (tema === 'Obrysy států') ocekavej(((await page.getAttribute('#kviz .kviz-silueta path', 'd')) || '').length > 50, 'obrys státu v kvízu');
        if (tema === 'Jídla světa') ocekavej(await page.$('#kviz .kviz-jidlo'), 'jídlo v kvízu');
        if (tema === 'Hrady a zámky') ocekavej(await page.getAttribute('#kviz .kviz-foto', 'src'), 'fotka hradu v kvízu');
        await page.evaluate(() => { const k = window.globus.kviz; [...document.querySelectorAll('#kviz .kviz-moznost')].find((b) => b.dataset.klic === k.cil.klic).click(); });
        await page.waitForSelector('#kviz .kviz-ok', { timeout: 30_000 });
      } else if (tema === 'Hymny') {
        ocekavej(await page.$('#kviz audio source'), 'nahrávka hymny v kvízu');
        // Krátká ukázka (D053): ve 20. sekundě se hymna zastaví a nabídne „Pustit celou“.
        const ukazka = await page.evaluate(() => {
          const a = document.querySelector('#kviz audio.kviz-hymna');
          let pauza = 0;
          a.pause = () => { pauza += 1; };
          Object.defineProperty(a, 'currentTime', { configurable: true, get: () => 21, set: () => {} });
          a.dispatchEvent(new Event('timeupdate'));
          return { pauza, tlacitko: !!document.querySelector('#kviz .hymna-cela button') };
        });
        ocekavej(ukazka.pauza >= 1 && ukazka.tlacitko, `hymna: krátká ukázka a „Pustit celou“ (${JSON.stringify(ukazka)})`);
      } else if (tema === 'Stopovačka') {
        ocekavej((await page.$$('#kviz .stopy-seznam li')).length >= 2, 'první stopy papouška');
        const [x, y] = await page.evaluate(() => window.globus.kviz.cil.bodMesta);
        await page.evaluate((b) => window.globus.map.jumpTo({ center: b, zoom: 4 }), [x, y]);
        await cekejNaKlid(page);
        await klikNaMapu(page, x, y);
        await page.waitForSelector('#kviz .kviz-ok', { timeout: 30_000 });
        await cekejNaData(page, 'stopy-trasa');
      } else {
        const [x, y] = await page.evaluate(() => window.globus.kviz.cil.body[0]);
        await klikNaMapu(page, x, y);
        await page.waitForSelector('#kviz .kviz-ok', { timeout: 30_000 });
      }
      await klikni(page, '#kviz > .zavrit');
      await cekejNaKlid(page);
    }

    ocekavej(await page.evaluate(() => ['mereni-popisek', 'porovnani-popisek', 'dejiny-popisky']
      .every((l) => window.globus.map.getLayoutProperty(l, 'visibility') !== 'none')), 'po kvízu se vrátí popisky měření, porovnání a map minulosti');

    krok('rodinný kvíz');
    await spust('kviz');
    await klikni(page, '#kviz .kviz-volba:has-text("Státy")', 30_000);
    await klikni(page, '#kviz .kviz-volby-hraci .kviz-volba:has-text("2 hráči")');
    await page.waitForSelector('#kviz .kviz-jmena input', { timeout: 30_000 });
    await page.evaluate(() => { const c = document.querySelectorAll('#kviz .kviz-mladsi input')[1]; if (!c.checked) c.click(); });
    await klikni(page, '#kviz .tlacitko-start:has-text("Začít kvíz")');
    await page.waitForSelector('#kviz .kviz-hrac', { timeout: 30_000 });
    ocekavej(/Na řadě/.test(await page.textContent('#kviz .kviz-hrac')), 'rodinný kvíz ukazuje, kdo je na řadě');
    // Handicap pro mladší (E072): hráč s 👶 ×2 dostane za správnou odpověď dvojnásobek bodů (zkouška bez hraní, pak vrátit).
    const handicap = await page.evaluate(() => {
      const k = window.globus.kviz;
      const p0 = k.poradi;
      const r = {};
      for (const i of [0, 1]) {
        k.poradi = i;
        const h = k.hrac();
        const pred = h.body;
        k.pricti(1);
        r[i] = h.body - pred;
        h.body = pred;
        k.body -= 1;
      }
      k.poradi = p0;
      k.ukazSerii();
      k.nastaveni.mladsi = [];
      try { const n = JSON.parse(localStorage.getItem('globus-kviz') || '{}'); n.mladsi = []; localStorage.setItem('globus-kviz', JSON.stringify(n)); } catch { /* nic */ }
      return r;
    });
    ocekavej(handicap[0] === 1 && handicap[1] === 2, `rodinný kvíz: mladší hráč dostává dvojnásobek bodů (${JSON.stringify(handicap)})`);
    await klikni(page, '#kviz > .zavrit');
    // zpátky na jednoho hráče (nastavení si kvíz pamatuje)
    await spust('kviz');
    await klikni(page, '#kviz .kviz-volby-hraci .kviz-volba:has-text("Jen já")', 30_000);
    await klikni(page, '#kviz > .zavrit');
    await cekejNaKlid(page);

    krok('otázka dne');
    await spust('den');
    await page.waitForSelector('#den[open] .kviz-moznost', { timeout: 30_000 });
    await page.$eval('#den .kviz-moznost', (b) => b.click());
    await page.waitForFunction(() => (document.querySelector('#den .den-zprava')?.textContent || '').length > 5, null, { timeout: 30_000 });
    ocekavej(await page.evaluate(() => window.globus.denni.serie === 1), 'série otázek dne začala');
    ocekavej((await page.$$('#den .svatky li')).length >= 1, 'svátky ve světě v okně otázky dne');
    const rozmerPredDnem = page.viewportSize();
    await page.setViewportSize({ width: 844, height: 390 });
    const denLzeZavrit = await page.locator('#den').evaluate((d) => {
      const telo = d.querySelector('.den-telo');
      telo.scrollTop = telo.scrollHeight;
      const tl = d.querySelector('.zavrit'), r = tl.getBoundingClientRect();
      return telo.scrollTop > 0 && tl.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    });
    ocekavej(denLzeZavrit, 'Otázka dne má po odrolování ke svátkům viditelný a kliknutelný křížek');
    await klikni(page, '#den .zavrit');
    await page.setViewportSize(rozmerPredDnem);

    krok('tematické mapy');
    const tema = (hodnota) => page.evaluate((v) => {
      const sel = document.querySelector('#tema-vyber');
      sel.value = v;
      sel.dispatchEvent(new Event('change'));
    }, hodnota);
    // Na GitHubu (bez grafické karty) se tematická mapa občas přebarvuje přes půl minuty – proto 60 s.
    await tema('hustota');
    await page.waitForFunction(() => !!window.globus.map.getFeatureState({ source: 'staty', id: 'CZE' }).tema, null, { timeout: 60_000, polling: 250 });
    // S tematickou mapou se samy zapnou vlajky v názvech států a barvy v legendě jdou rozbalit na vlajky a státy.
    const vlajkyVNazvech = () => page.evaluate(() => JSON.stringify(window.globus.map.getLayoutProperty('staty-popisky-1', 'text-field')).includes('vlajka-'));
    ocekavej(await vlajkyVNazvech(), 'tematická mapa: vlajky u názvů států');
    const legenda = await page.evaluate(() => {
      const tridy = [...document.querySelectorAll('#legenda-tema details.legenda-trida')];
      tridy.at(-1).open = true;
      const posledni = tridy.at(-1).querySelectorAll('.stitek');
      return { tridy: tridy.length, statu: posledni.length, vlajky: tridy.at(-1).querySelectorAll('.stitek img.stitek-vlajka').length, prepinac: document.querySelector('#tema-vlajky')?.checked };
    });
    ocekavej(legenda.tridy >= 5 && legenda.statu > 0 && legenda.vlajky === legenda.statu && legenda.prepinac, `tematická mapa: legenda s vlajkami států (${JSON.stringify(legenda)})`);
    await tema('jizda');
    await page.waitForFunction(() => window.globus.map.getFeatureState({ source: 'staty', id: 'GBR' }).tema === '#e4572e', null, { timeout: 60_000, polling: 250 });
    // Podnebí: v lednu je Helsinky pod nulou a Káhira v teple, v Káhiře skoro neprší.
    await tema('teplota1');
    await page.waitForFunction(() => window.globus.map.getFeatureState({ source: 'staty', id: 'FIN' }).tema === '#6f91f2'
      && window.globus.map.getFeatureState({ source: 'staty', id: 'EGY' }).tema === '#f6d8a8', null, { timeout: 60_000, polling: 250 });
    await tema('srazky');
    await page.waitForFunction(() => window.globus.map.getFeatureState({ source: 'staty', id: 'EGY' }).tema === '#f2deb0', null, { timeout: 60_000, polling: 250 });
    // Karta státu ukáže, kam stát na zapnuté tematické mapě patří.
    await page.evaluate(() => window.globus.ukazStat('EGY'));
    await page.waitForFunction(() => /Srážky za rok/.test(document.querySelector('#info:not([hidden]) .fakta')?.textContent || '')
      && /méně než 250\s*mm/.test(document.querySelector('#info .fakta')?.textContent || ''), null, { timeout: 30_000, polling: 250 });
    await page.evaluate(() => document.querySelector('#info .info-ovladani .zavrit')?.click());
    await tema('zadne');
    ocekavej(!(await vlajkyVNazvech()) && await page.evaluate(() => !document.querySelector('#vrstva-vlajky').checked), 'po vypnutí tematické mapy vlajky zmizí');
    // Vlajky bez názvů států (hádej, čí je vlajka) a obrázek vlajky se nahraje, až ho mapa potřebuje.
    await page.evaluate(() => { document.querySelector('#vrstva-vlajky').click(); document.querySelector('#vrstva-staty').click(); window.globus.map.jumpTo({ center: [15, 50], zoom: 3 }); });
    // queryRenderedFeatures je drahé – nezkoušet ho při každém snímku (softwarová grafika na GitHubu je pomalá).
    await page.waitForFunction(() => window.globus.map.getLayoutProperty('vlajky-ikony', 'visibility') === 'visible'
      && window.globus.map.queryRenderedFeatures({ layers: ['vlajky-ikony'] }).length > 3, null, { timeout: 60_000, polling: 500 });
    await page.evaluate(() => { document.querySelector('#vrstva-staty').click(); document.querySelector('#vrstva-vlajky').click(); });
    ocekavej(await page.evaluate(() => window.globus.map.getLayoutProperty('vlajky-ikony', 'visibility') === 'none'), 'vlajky bez názvů jdou zase vypnout');

    krok('karta státu: pozdrav, podnebí a deník');
    await page.fill('#hledat', 'japonsko');
    await cekejNaVysledky(page, 'japonsko');
    await page.keyboard.press('Enter');
    // Pozdrav a podnebí jsou ve sbalených oddílech (dávka 552) – stačí, že v kartě jsou.
    await page.waitForSelector('#info .pozdrav', { state: 'attached', timeout: 30_000 });
    await page.waitForSelector('#info .podnebi .diagram-podnebi', { state: 'attached', timeout: 30_000 });
    await page.waitForFunction(() => /Suši/.test(document.querySelector('#info').textContent), null, { timeout: 30_000 });
    ocekavej(/Svátek/.test(await page.textContent('#info')), 'svátek v kartě státu');
    ocekavej(/Anglicky: Japan/.test(await page.textContent('#info')), 'anglický název v kartě státu');
    // Opakuj po mně (C061): podvržené rozpoznávání řeči – „Japan“ sedí, „banana“ ne.
    const opakuj = await page.evaluate(async () => {
      const puvodni = window.SpeechRecognition;
      window.__prepis = 'japan';
      window.SpeechRecognition = class { start() { setTimeout(() => { this.onresult?.({ results: [[{ transcript: window.__prepis }]] }); this.onend?.(); }, 10); } };
      window.globus.ukazStat('JPN');
      for (let i = 0; i < 40 && !document.querySelector('#info .opakuj-po-mne'); i += 1) await new Promise((ok) => setTimeout(ok, 100));
      const tl = document.querySelector('#info .opakuj-po-mne');
      const vysl = () => document.querySelector('#info .opakuj-vysledek')?.textContent || '';
      tl?.click();
      for (let i = 0; i < 30 && !vysl(); i += 1) await new Promise((ok) => setTimeout(ok, 100));
      const dobre = vysl();
      window.__prepis = 'banana';
      tl?.click();
      for (let i = 0; i < 30 && !/banana/.test(vysl()); i += 1) await new Promise((ok) => setTimeout(ok, 100));
      const spatne = vysl();
      if (puvodni) window.SpeechRecognition = puvodni; else delete window.SpeechRecognition;
      delete window.__prepis;
      return { tlacitko: !!tl, dobre, spatne };
    });
    ocekavej(opakuj.tlacitko && /Výborně/.test(opakuj.dobre) && /banana/.test(opakuj.spatne) && /Japan/.test(opakuj.spatne), `opakuj po mně anglicky (${JSON.stringify(opakuj)})`);
    ocekavej(/Děkuji: ありがとう \(čti arigató\)/.test(await page.textContent('#info')), 'děkuji v místním jazyce v kartě státu');
    await page.evaluate(() => { document.querySelector('#info details.karta-oddil[data-oddil="moje"]').open = true; });
    await klikni(page, '#info .denik-pridat .stitek');
    ocekavej(await page.evaluate(() => window.globus.denik.mista.length === 1), 'zápis do deníku');
    // Fotka nebo kresba k místu (E090): zmenší se na 1024 px, uloží jen v zařízení (IndexedDB) a jde smazat.
    const fotka = await page.evaluate(async () => {
      const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
      const c = document.createElement('canvas');
      c.width = 2400;
      c.height = 1600;
      const g = c.getContext('2d');
      const sum = g.createImageData(2400, 1600);
      for (let i = 0; i < sum.data.length; i += 1) sum.data[i] = i % 4 === 3 ? 255 : (Math.random() * 256) | 0;
      g.putImageData(sum, 0, 0);
      const puvodni = await new Promise((ok) => c.toBlob(ok, 'image/png'));
      const vstup = document.querySelector('#info .denik-foto input[type=file]');
      const dt = new DataTransfer();
      dt.items.add(new File([puvodni], 'kresba.png', { type: 'image/png' }));
      vstup.files = dt.files;
      vstup.dispatchEvent(new Event('change'));
      for (let i = 0; i < 80 && !document.querySelector('#info .denik-foto-nahled'); i += 1) await cekej(100);
      const img = document.querySelector('#info .denik-foto-nahled');
      const m = window.globus.denik.mista[0];
      const ulozena = await window.globus.denik.fotka(m.id);
      const r = { nahled: !!img, sirka: img ? await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i.naturalWidth); i.src = img.src; }) : 0,
        mensi: !!ulozena && ulozena.size < puvodni.size, foto: !!m.foto };
      [...document.querySelectorAll('#info .denik-foto .stitek')].find((b) => /Smazat fotku/.test(b.textContent))?.click();
      for (let i = 0; i < 30 && document.querySelector('#info .denik-foto-nahled'); i += 1) await cekej(100);
      r.smazano = !document.querySelector('#info .denik-foto-nahled') && !(await window.globus.denik.fotka(m.id)) && !window.globus.denik.mista[0].foto;
      return r;
    });
    ocekavej(fotka.nahled && fotka.sirka === 1024 && fotka.mensi && fotka.foto && fotka.smazano, `fotka k místu v deníku (${JSON.stringify(fotka)})`);

    krok('karta státu 2: nahoře hlavní údaje, zbytek ve sbalených oddílech, 🔊 čte, co je vidět, tisk všechno');
    {
      const karta = await page.evaluate(async () => {
        const g = window.globus;
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const info = document.getElementById('info');
        const vidno = (el) => !!el && el.checkVisibility() && el.getClientRects().length > 0;
        const oddil = (k) => info.querySelector(`details.karta-oddil[data-oddil="${k}"]`);
        const stavy = () => [...info.querySelectorAll('.karta-oddily > details.karta-oddil')].map((d) => `${d.dataset.oddil}${d.open ? '+' : ''}`).join(' ');
        const ulozeno = () => localStorage.getItem('globus-karta-oddily');
        const ukaz = async (id, jmeno) => {
          g.ukazStat(id);
          for (let i = 0; i < 100 && (info.hidden || !jmeno.test(info.querySelector('h2')?.textContent || '') || !oddil('cesta')); i += 1) await cekej(100);
        };
        const cteni = (o) => g.textKarty(o).map((c) => (typeof c === 'string' ? c : c.text)).join('');
        localStorage.removeItem('globus-karta-oddily');
        await ukaz('FRA', /Francie/);
        const v = {};
        v.hlavni = [...info.querySelectorAll('.fakta-hlavni > div > dt')].map((d) => d.textContent.trim());
        v.oddily = stavy();
        // Jedna věc jednou: žádný řádek údajů není v kartě dvakrát.
        const dt = [...info.querySelectorAll('.fakta dt')].map((d) => d.textContent.trim());
        v.radku = dt.length;
        v.dvakrat = dt.filter((x, i) => dt.indexOf(x) !== i);
        // Místní tipy mají vlastní krátkou řadu, běžných akcí nepřibylo.
        v.tlacitka = [...info.querySelectorAll('button')].filter((b) => vidno(b) && !b.closest('.info-ovladani, .info-hlava, .wiki, .stat-objevy') && !b.matches('.tlacitko-hlas, .madlo-panelu'))
          .map((b) => b.textContent.trim());
        v.souhrny = [...info.querySelectorAll('details.karta-oddil > summary')].filter(vidno).length;
        // 🔊 čte jen to, co je vidět – sbalený oddíl ne, rozbalený ano.
        v.cteniSbalene = /Hlavní město: /.test(cteni({})) && !/Měna: /.test(cteni({})) && !/Nejvyšší hora: /.test(cteni({}));
        oddil('cesta').open = true;
        v.cteniRozbalene = /Měna: /.test(cteni({}));
        // Rozbalení z programu (tisk, test) se nepamatuje – jen klepnutí dítěte.
        v.poProgramu = ulozeno();
        oddil('priroda').querySelector('summary').click();
        await cekej(50);
        v.klepnuti = [oddil('priroda').open, ulozeno()];
        await ukaz('DEU', /Německo/);
        v.dalsiKarta = stavy();
        oddil('priroda').querySelector('summary').click();
        await cekej(50);
        v.sbaleni = [oddil('priroda').open, ulozeno()];
        // Tři otázky přímo z horní části karty, bez otevírání oddílu Zahraj si.
        v.kvizNahore = vidno(info.querySelector('.stat-objevy .karta-zopakuj'));
        info.querySelector('.karta-zopakuj').click();
        for (let i = 0; i < 50 && !document.querySelector('dialog#kvizy3[open] .kviz-moznost'); i += 1) await cekej(100);
        v.zopakuj = [!!document.querySelector('dialog#kvizy3[open] .kviz-moznost'), /Německo/.test(document.querySelector('dialog#kvizy3')?.textContent || ''), !info.hidden];
        document.getElementById('kvizy3')?.close();
        await ukaz('AUS', /Austrálie/);
        for (let i = 0; i < 50 && info.querySelectorAll('.stat-objevy .karta-volba').length < 4; i++) await cekej(100);
        const tipy = info.querySelector('.stat-objevy');
        v.mistni = [/Klokan rudý/.test(tipy.textContent), /Velký bariérový útes/.test(tipy.textContent),
          /Rádia.*Sydney/.test(tipy.textContent), tipy.querySelectorAll('.karta-volba > button + .tlacitko-hlas').length === 4];
        const zvire = tipy.querySelector('.stat-zvire');
        zvire?.focus();
        zvire?.click();
        v.mistni.push(/Klokan rudý/.test(info.querySelector('h2').textContent));
        info.querySelector('.karta-zpet')?.click();
        v.mistni.push(document.activeElement === zvire && /Austrálie/.test(info.querySelector('h2').textContent));
        tipy.querySelector('.stat-unesco')?.click();
        v.mistni.push(/Velký bariérový útes/.test(info.querySelector('h2').textContent));
        info.querySelector('.karta-zpet')?.click();
        // Tisk karty vytiskne i sbalené oddíly a po tisku je zase sbalí.
        await ukaz('FRA', /Francie/);
        const tisk = window.print;
        let priTisku = null;
        window.print = () => { priTisku = [...info.querySelectorAll('details.karta-oddil')].every((d) => d.open) && document.body.classList.contains('tisk-karty'); };
        oddil('vytvor').querySelector('.info-tlacitka button').click();
        for (let i = 0; i < 40 && priTisku === null; i += 1) await cekej(50);
        window.dispatchEvent(new Event('afterprint'));
        window.print = tisk;
        v.tisk = [priTisku, stavy(), document.body.classList.contains('tisk-karty'), ulozeno()];
        // Předškolák: nahoře tři údaje, krátký text pro malé a Zahraj si – ostatní oddíly ne.
        document.body.classList.add('predskolak');
        await ukaz('FRA', /Francie/);
        for (let i = 0; i < 50 && !info.querySelector('.pro-male'); i += 1) await cekej(100);
        v.predskolak = [[...info.querySelectorAll('details.karta-oddil')].filter(vidno).map((d) => d.dataset.oddil).join(' '), vidno(info.querySelector('.pro-male')),
          [...info.querySelectorAll('.fakta-hlavni > div')].filter(vidno).length];
        document.body.classList.remove('predskolak');
        // Anglický režim přeloží názvy oddílů (a vypnutí je vrátí).
        const ver = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const en = await import(`/assets/anglicky-rezim.js?v=${ver}`);
        en.nastavAnglicky(true);
        await ukaz('FRA', /France|Francie/);
        await cekej(200);
        v.anglicky = [...info.querySelectorAll('details.karta-oddil .karta-oddil-nazev')].map((x) => x.textContent).join(' | ');
        // Texty s čísly: slova se přeloží, čísla zůstanou, po vypnutí zpět česky.
        const cisla = document.createElement('div');
        cisla.innerHTML = '<span>Otázka 3 z 10</span><span>Kolo 2 z 5 · 4 b. · rekord 9</span><button aria-label="Hráč 2">Hráč 1</button><span>Ukázat všech 47 ›</span><span>Otázka 7 · ∞ do první chyby</span><span>Kvíz: měny světa</span><span aria-label="Přečíst: Zvuky v kvízu a ve hrách">🔊</span>';
        document.body.append(cisla);
        await cekej(200);
        const texty = () => [...cisla.children].map((x) => x.textContent + (x.getAttribute('aria-label') ? `/${x.getAttribute('aria-label')}` : '')).join(' | ');
        v.cislaEn = texty();
        en.nastavAnglicky(false);
        await cekej(200);
        v.cislaCs = texty();
        cisla.remove();
        v.cesky = info.querySelector('details.karta-oddil .karta-oddil-nazev')?.textContent;
        info.querySelector('.info-ovladani .zavrit')?.click();
        localStorage.removeItem('globus-karta-oddily');
        // Nastavení v angličtině: nadpisy skupin, volby a tlačítka bez češtiny.
        en.nastavAnglicky(true);
        window.globus.akce.nastaveni();
        await cekej(600);
        const dlg = document.querySelector('dialog[open]');
        v.nastaveniCesky = dlg ? [...dlg.querySelectorAll('h2, h3, label span, button')].map((x) => x.textContent.trim()).filter((t) => /[ěščřžýáíéůú]/i.test(t)) : ['žádný dialog'];
        dlg?.close();
        // Hra o území v angličtině: nastavení souboje (mapy, hráči, druhy otázek, další možnosti) bez češtiny.
        const s = window.globus.souboj || await window.globus.nactiSouboj();
        s.otevri();
        await cekej(400);
        const panel = document.getElementById('souboj');
        panel?.querySelectorAll('details').forEach((d) => { d.open = true; });
        await cekej(300);
        v.soubojCesky = panel ? [...panel.querySelectorAll('button, summary, .nadtitul, h2, strong, small, label')]
          .filter((x) => !x.closest('.souboj-pravidla-det'))
          .map((x) => x.textContent.trim()).filter((t) => /[ěščřžýáíéůú]/i.test(t)) : ['žádný souboj'];
        s.zavri({ ulozit: false });
        en.nastavAnglicky(false);
        await cekej(200);
        return v;
      });
      ocekavej(['Hlavní město', 'Světadíl', 'Obyvatel', 'Rozloha'].every((x) => karta.hlavni.includes(x)) && karta.hlavni.length <= 6
        && karta.oddily === 'o-state+ priroda lide zvyky historie cesta hrat vytvor moje zdroje' && karta.radku >= 20 && !karta.dvakrat.length
        && karta.tlacitka.length <= 6 && karta.tlacitka.includes('📏 Porovnat velikost') && karta.souhrny === 10,
      `karta státu: nahoře hlavní údaje, oddíly sbalené, nic dvakrát (${JSON.stringify(karta)})`);
      ocekavej(karta.cteniSbalene && karta.cteniRozbalene && karta.poProgramu === null, `karta státu: 🔊 čte jen to, co je vidět (${JSON.stringify(karta)})`);
      ocekavej(karta.klepnuti[0] && karta.klepnuti[1] === '{"priroda":true}' && karta.dalsiKarta === 'o-state+ priroda+ lide zvyky historie cesta hrat vytvor moje zdroje'
        && !karta.sbaleni[0] && karta.sbaleni[1] === '{"priroda":false}', `karta státu: rozbalení oddílu si zařízení pamatuje (${JSON.stringify(karta)})`);
      ocekavej(karta.kvizNahore && karta.zopakuj.every(Boolean), `karta státu: Zopakuj si – 3 otázky (${JSON.stringify(karta.zopakuj)})`);
      ocekavej(karta.mistni.every(Boolean), `karta státu: místní objevy, poslech a návrat (${JSON.stringify(karta.mistni)})`);
      ocekavej(karta.tisk[0] === true && karta.tisk[1] === 'o-state+ priroda lide zvyky historie cesta hrat vytvor moje zdroje' && !karta.tisk[2]
        && karta.tisk[3] === '{"priroda":false}', `karta státu: tisk rozbalí všechno a pak zase sbalí (${JSON.stringify(karta.tisk)})`);
      ocekavej(karta.predskolak[0] === 'o-state hrat' && karta.predskolak[1] && karta.predskolak[2] === 3, `karta státu pro předškoláky (${JSON.stringify(karta.predskolak)})`);
      ocekavej(/^About the country \| Nature and weather \| People and language \| Food, holidays and sport \| History and symbols \| Neighbours and travel \| Let's\splay \| Make something \| My visit \| Where the facts come from$/.test(karta.anglicky)
        && karta.cesky === 'O státě', `karta státu anglicky (${karta.anglicky} → ${karta.cesky})`);
      ocekavej(karta.cislaEn === 'Question 3 of 10 | Round 2 of 5 · 4 pts · record 9 | Player 1/Player 2 | Show all 47 › | Question 7 · ∞ until the first mistake | Quiz: world currencies | 🔊/Read aloud: Sounds in quizzes and games'
        && karta.cislaCs === 'Otázka 3 z 10 | Kolo 2 z 5 · 4 b. · rekord 9 | Hráč 1/Hráč 2 | Ukázat všech 47 › | Otázka 7 · ∞ do první chyby | Kvíz: měny světa | 🔊/Přečíst: Zvuky v kvízu a ve hrách',
      `anglický režim: texty s čísly (${karta.cislaEn} → ${karta.cislaCs})`);
      ocekavej(karta.nastaveniCesky.length === 0, `anglický režim: Nastavení bez češtiny (${karta.nastaveniCesky.join(' | ')})`);
      ocekavej(karta.soubojCesky.length === 0, `anglický režim: nastavení Hry o území bez češtiny (${karta.soubojCesky.join(' | ')})`);
    }

    krok('mapy minulosti a objevné plavby');
    await page.evaluate(() => document.getElementById('vrstva-dejiny').click());
    await page.waitForSelector('#dejiny-panel:not([hidden]) .dejiny-era', { timeout: 30_000 });
    await cekejNaData(page, 'dejiny', 10, 30_000);
    await page.evaluate(() => [...document.querySelectorAll('#dejiny-panel .dejiny-era')].find((b) => b.textContent === '1378').click());
    await page.waitForFunction(() => /Karel IV/.test(document.querySelector('#dejiny-panel').textContent), null, { timeout: 30_000 });
    // Rok z klávesnice (B094): 1620 → nejbližší starší mapa 1600, 50 → mapa z roku 1, 120 → 117.
    const rokMapy = await page.evaluate(async () => {
      const zadej = async (r) => {
        const f = document.querySelector('#dejiny-panel .dejiny-rok');
        f.querySelector('input').value = String(r);
        f.requestSubmit();
        await new Promise((ok) => setTimeout(ok, 300));
        return document.querySelector('#dejiny-panel [aria-checked="true"].dejiny-era')?.textContent;
      };
      return [await zadej(1620), await zadej(50), await zadej(120)];
    });
    ocekavej(rokMapy[0] === '1600' && rokMapy[1] === '1' && rokMapy[2] === '117', `mapy minulosti: rok z klávesnice (${rokMapy.join(', ')})`);
    // Dnešní Česko v každé době (I090): oranžový obrys a vysvětlivka v panelu.
    await cekejNaData(page, 'dejiny-cesko', 1, 30_000);
    ocekavej(await page.evaluate(() => /dnešní hranice Česka/.test(document.querySelector('#dejiny-panel .dejiny-cesko-vysvetlivka')?.textContent || '')), 'mapy minulosti: obrys dnešního Česka s vysvětlivkou');
    await cekejNaData(page, 'dejiny', 10, 30_000);
    // Dobová jména měst (I091): v roce 117 Vindobona (Vídeň), Londinium (Londýn)…
    const dobova = await page.evaluate(async () => {
      for (let i = 0; i < 100; i += 1) {
        const jmena = (await window.globus.map.getSource('dejiny').getData()).features.filter((f) => f.properties.mesto).map((f) => `${f.properties.mesto}/${f.properties.dnes}`);
        if (jmena.some((x) => x.startsWith('Vindobona'))) return jmena;
        await new Promise((ok) => setTimeout(ok, 100));
      }
      return [];
    });
    ocekavej(dobova.includes('Vindobona/Vídeň') && dobova.length >= 10, `mapy minulosti: dobová jména měst v roce 117 (${dobova.join(', ')})`);
    await klikni(page, '#dejiny-panel .zavrit');
    ocekavej(await page.evaluate(() => window.globus.map.getLayoutProperty('hranice', 'visibility') !== 'none'), 'po mapách minulosti jsou zpátky dnešní hranice');
    await spust('vypravy');
    await klikni(page, '#vyprava .vyprava-karta:has-text("Kolumbus")');
    for (let i = 0; i < 12; i++) {
      const tlacitko = await page.waitForSelector('#vyprava .vyprava-ovladani .tlacitko-start', { timeout: 30_000 });
      const text = await tlacitko.textContent();
      await tlacitko.evaluate((el) => el.click());
      if (text.includes('Dokončit')) break;
    }
    await cekejNaData(page, 'vyprava-trasa');
    // Rodinná výprava (F048): po zastávce hlasování o další ze dvou, dva hlasy pro druhou → letí se tam; Zpět vrací.
    const rodinna = await page.evaluate(async () => {
      const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
      const vp = window.globus.vypravy;
      vp.seznam();
      const volba = document.querySelector('#vyprava .vyprava-rodinna-volba');
      volba.checked = true;
      volba.dispatchEvent(new Event('change'));
      [...document.querySelectorAll('#vyprava .vyprava-karta')].find((b) => /Karla IV/.test(b.textContent)).click();
      for (let i = 0; i < 30 && !document.querySelector('#vyprava .vyprava-ovladani .tlacitko-start'); i += 1) await cekej(100);
      document.querySelector('#vyprava .vyprava-ovladani .tlacitko-start').click();
      for (let i = 0; i < 30 && document.querySelectorAll('#vyprava .vyprava-volba').length < 2; i += 1) await cekej(100);
      const volby = [...document.querySelectorAll('#vyprava .vyprava-volba')];
      const druha = Number(volby[1]?.dataset.krok);
      volby[1]?.click();
      volby[1]?.click();
      const hlasy = volby[1]?.querySelector('.vyprava-hlasy')?.textContent;
      document.querySelector('#vyprava .vyprava-letime').click();
      await cekej(200);
      const r = { volby: volby.length, druha, hlasy, krok: vp.krok, poradi: document.querySelector('#vyprava .kviz-body')?.textContent };
      [...document.querySelectorAll('#vyprava .vyprava-ovladani button')].find((b) => /Zpět/.test(b.textContent)).click();
      await cekej(200);
      r.zpet = vp.krok;
      r.poradiZpet = document.querySelector('#vyprava .kviz-body')?.textContent;
      vp.rodinna = false;
      vp.seznam();
      return r;
    });
    ocekavej(rodinna.volby === 2 && rodinna.hlasy === '2' && rodinna.krok === rodinna.druha && /^2 \//.test(rodinna.poradi || '') && rodinna.zpet === 0 && /^1 \//.test(rodinna.poradiZpet || ''),
      `rodinná výprava (${JSON.stringify(rodinna)})`);
    // Kdo hlasuje (K223): popořadě, u zastávky kdo pro ni byl, čtvrtý hlas se nepočítá; hlasem „druhá“ (K237);
    // u zastávky místo pro obrázek (K250). Pak znovunačtení stránky a pokračování i s tím, kde už rodina byla (K277).
    const jmenaVyprava = await page.evaluate(async () => {
      const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
      const vp = window.globus.vypravy;
      localStorage.setItem('globus-rodina-hlasujici', JSON.stringify(['Máma', 'Táta', 'Ema']));
      const puvodni = window.SpeechRecognition;
      window.SpeechRecognition = class { start() { setTimeout(() => { this.onresult?.({ results: [[{ transcript: 'druhá' }]] }); this.onend?.(); }, 10); } };
      vp.rodinna = true;
      vp.seznam();
      const r = { pole: document.querySelector('#vyprava .vyprava-hlasujici')?.value, poleVidet: document.querySelector('#vyprava .vyprava-rodina-jmena')?.hidden === false };
      [...document.querySelectorAll('#vyprava .vyprava-karta')].find((b) => /Karla IV/.test(b.textContent)).click();
      for (let i = 0; i < 30 && !document.querySelector('#vyprava .vyprava-ovladani .tlacitko-start'); i += 1) await cekej(100);
      document.querySelector('#vyprava .vyprava-ovladani .tlacitko-start').click();
      for (let i = 0; i < 30 && document.querySelectorAll('#vyprava .vyprava-volba').length < 2; i += 1) await cekej(100);
      const volby = [...document.querySelectorAll('#vyprava .vyprava-volba')];
      const naRade = () => document.querySelector('#vyprava .vyprava-na-rade')?.textContent;
      r.naRade = naRade();
      volby[0].click();
      r.naRade2 = naRade();
      document.querySelector('#vyprava .kviz-hlasem')?.click();
      for (let i = 0; i < 30 && volby[1].querySelector('.vyprava-hlasy').textContent !== '1'; i += 1) await cekej(50);
      volby[1].click();
      volby[1].click();
      r.hlasy = volby.map((b) => b.querySelector('.vyprava-hlasy').textContent).join('/');
      r.kdo = volby.map((b) => b.querySelector('.vyprava-volba-kdo')?.textContent);
      r.hotovo = naRade();
      r.misto = volby.filter((b) => b.querySelector('.vyprava-volba-foto')).length;
      r.druha = Number(volby[1].dataset.krok);
      document.querySelector('#vyprava .vyprava-letime').click();
      await cekej(300);
      r.krok = vp.krok;
      r.ulozeno = JSON.parse(localStorage.getItem('globus-vyprava-rozehrana') || 'null');
      if (puvodni) window.SpeechRecognition = puvodni; else delete window.SpeechRecognition;
      localStorage.removeItem('globus-rodina-hlasujici');
      return r;
    });
    ocekavej(jmenaVyprava.poleVidet && jmenaVyprava.pole === 'Máma, Táta, Ema' && jmenaVyprava.naRade === '🗳️ Hlasuje: Máma' && jmenaVyprava.naRade2 === '🗳️ Hlasuje: Táta'
      && jmenaVyprava.hlasy === '1/2' && jmenaVyprava.kdo[0] === 'Máma' && jmenaVyprava.kdo[1] === 'Táta, Ema' && /Všichni hlasovali/.test(jmenaVyprava.hotovo || '')
      && jmenaVyprava.misto === 2 && jmenaVyprava.krok === jmenaVyprava.druha && jmenaVyprava.ulozeno?.rodinna && jmenaVyprava.ulozeno.navstivene?.length === 2,
      `rodinná výprava se jmény a hlasováním hlasem (${JSON.stringify(jmenaVyprava)})`);
    await page.reload(OTEVRI);
    // Po znovunačtení je glóbus přiblížený na poslední zastávce (názvy států nejsou vidět) – stačí načtený styl a výpravy.
    await page.waitForFunction(() => window.globus?.map?.isStyleLoaded() && window.globus.vypravy, null, { timeout: 90_000 });
    await page.evaluate(() => window.globus.nactiHry?.()).catch(() => {});
    await spust('vypravy');
    const obnovaVypravy = await page.evaluate(async () => {
      const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
      for (let i = 0; i < 50 && !document.querySelector('#vyprava .vyprava-pokracovat'); i += 1) await cekej(100);
      const b = document.querySelector('#vyprava .vyprava-pokracovat');
      const r = { text: b?.textContent };
      b?.click();
      for (let i = 0; i < 50 && !document.querySelector('#vyprava .kviz-body'); i += 1) await cekej(100);
      const vp = window.globus.vypravy;
      Object.assign(r, { rodinna: vp.rodinnaVyprava, navstivene: vp.navstivene, krok: vp.krok, poradi: document.querySelector('#vyprava .kviz-body')?.textContent });
      vp.rodinna = false;
      localStorage.removeItem('globus-vyprava-rozehrana');
      vp.seznam();
      return r;
    });
    ocekavej(/👨‍👩‍👧/.test(obnovaVypravy.text || '') && /zastávka 2 z/.test(obnovaVypravy.text || '') && obnovaVypravy.rodinna && obnovaVypravy.navstivene?.length === 2
      && obnovaVypravy.krok === jmenaVyprava.druha && /^2 \//.test(obnovaVypravy.poradi || ''), `rodinná výprava po znovunačtení stránky (${JSON.stringify(obnovaVypravy)})`);
    await klikni(page, '#vyprava .zavrit');

    krok('Měsíc a Mars');
    await page.evaluate(() => document.getElementById('vrstva-planety').click());
    await page.waitForFunction(() => window.globus.map.getLayer('planeta-obraz-mesic') && window.globus.map.getLayoutProperty('planeta-obraz-mesic', 'visibility') === 'visible', null, { timeout: 30_000 });
    ocekavej(await page.evaluate(() => !!window.globus.map.getLayer('planeta-detail-mesic') && window.globus.map.getMaxZoom() === 9), 'Měsíc má podrobné snímky z NASA Trek a omezené přiblížení');
    // Na telefonu naležato detail uvolní levý panel pro mapu a křížek vrátí výběr na původní místo.
    const rozmerPredMesicem = page.viewportSize();
    await page.setViewportSize({ width: 844, height: 390 });
    const mesicniPanel = page.locator('#planety-panel');
    const apollo = mesicniPanel.getByRole('button', { name: /Apollo 11/ }).first();
    await apollo.scrollIntoViewIfNeeded();
    const posunMesice = await mesicniPanel.evaluate((el) => el.scrollTop);
    await apollo.click();
    await cekejNa(page, 'místo přistání Apollo 11 leží vedle karty', () => {
      const m = window.globus.map;
      const p = m.project([23.473, 0.674]), r = m.getCanvas().getBoundingClientRect();
      return !m.isMoving() && document.querySelector('#info:not([hidden]) h2')?.textContent.includes('Apollo 11')
        && document.elementFromPoint(r.left + p.x, r.top + p.y) === m.getCanvas();
    });
    ocekavej(!await mesicniPanel.isVisible(), 'detail místa skryje ovládání Měsíce na telefonu');
    await page.locator('#info .info-ovladani .zavrit').click();
    ocekavej(await apollo.isVisible() && await mesicniPanel.evaluate((el) => el.scrollTop) === posunMesice, 'zavření detailu vrátí posunutý výběr míst na Měsíci');
    await page.setViewportSize(rozmerPredMesicem);
    await page.evaluate(() => [...document.querySelectorAll('#planety-panel .dejiny-era')].find((b) => b.textContent.includes('Mars')).click());
    await page.waitForFunction(() => window.globus.map.getLayer('planeta-obraz-mars') && window.globus.map.getLayoutProperty('planeta-obraz-mars', 'visibility') === 'visible', null, { timeout: 30_000 });
    await page.evaluate(() => [...document.querySelectorAll('#planety-panel .dejiny-era')].find((b) => b.textContent.includes('Jupiter')).click());
    await page.waitForFunction(() => window.globus.map.getLayer('planeta-obraz-jupiter') && window.globus.map.getLayoutProperty('planeta-obraz-jupiter', 'visibility') === 'visible', null, { timeout: 30_000 });
    await klikni(page, '#planety-panel .zavrit');
    ocekavej(await page.evaluate(() => window.globus.map.getLayoutProperty('staty-popisky-1', 'visibility') !== 'none' && !document.querySelector('#hledat').disabled), 'návrat na Zemi');
    ocekavej(await page.evaluate(() => window.globus.map.getMaxZoom() > 20 && window.globus.pas.d.objev?.planeta?.mars), 'po návratu jde zase přiblížit a v pasu je razítko z Marsu');

    krok('výpravy a lekce přepínají minulost a planety');
    const casem = await page.evaluate(async () => {
      const g = window.globus;
      const { VYPRAVY } = await import(`./assets/vypravy.js${new URL(document.querySelector('script[type=module]').src).search}`);
      g.vypravy.otevri();
      g.vypravy.start(VYPRAVY.find((v) => v.id === 'cas-cesko'));
      await new Promise((r) => setTimeout(r, 300));
      const krok1 = { dejiny: g.dejiny.otevreno, rok: g.dejiny.era?.rok, vyprava: g.vypravy.otevrena, panel: getComputedStyle(document.querySelector('#dejiny-panel')).display };
      g.vypravy.start(VYPRAVY.find((v) => v.id === 'vesmir'));
      g.vypravy.dalsi();
      await new Promise((r) => setTimeout(r, 300));
      const krok2 = { planeta: g.planety.planeta, dejiny: g.dejiny.otevreno, vyprava: g.vypravy.otevrena };
      g.vypravy.zavri();
      await new Promise((r) => setTimeout(r, 300));
      return { krok1, krok2, potom: { planety: g.planety.otevreno, dejiny: g.dejiny.otevreno, vyprava: g.vypravy.otevrena } };
    });
    ocekavej(casem.krok1.dejiny && casem.krok1.rok === 117 && casem.krok1.vyprava && casem.krok1.panel === 'none', `výprava Cesta časem otevře mapu roku 117 (${JSON.stringify(casem.krok1)})`);
    ocekavej(casem.krok2.planeta === 'mesic' && !casem.krok2.dejiny && casem.krok2.vyprava, `výprava Na Měsíc přepne glóbus na Měsíc (${JSON.stringify(casem.krok2)})`);
    ocekavej(!casem.potom.planety && !casem.potom.dejiny && !casem.potom.vyprava, `po výpravě je glóbus zpátky na dnešní Zemi (${JSON.stringify(casem.potom)})`);
    await cekejNaKlid(page);

    krok('přenos pasu a deníku');
    await spust('pas');
    await page.waitForSelector('dialog#pas[open] .pas-denik', { timeout: 30_000 });
    // Tisk pasu: obálka a strany s razítky (samotný tisk se v testu nespouští).
    const tiskPasu = await page.evaluate(() => {
      const d = new DOMParser().parseFromString(window.globus.pas.htmlTisku(), 'text/html');
      return { obalka: !!d.querySelector('.obalka'), nadpis: d.querySelector('h1')?.textContent || '', tlacitko: !!document.querySelector('#pas .pas-tisk') };
    });
    ocekavej(tiskPasu.obalka && /Cestovatelský pas/.test(tiskPasu.nadpis) && tiskPasu.tlacitko, `tisk pasu (${JSON.stringify(tiskPasu)})`);
    // Tisk deníku: HTML se zapsanými místy (samotný tisk se v testu nespouští).
    const tiskDeniku = await page.evaluate(() => {
      const d = window.globus.denik;
      const puvodni = JSON.stringify(d.mista);
      d.mista.push({ id: 'test-tisk', n: 'Sněžka <test>', bod: [15.74, 50.74], druh: 'byl', pozn: 'výlet s tátou', datum: '2026-07-01' });
      const html = d.htmlTisku();
      d.mista = JSON.parse(puvodni);
      return { snezka: html.includes('Sněžka &lt;test&gt;'), pozn: html.includes('výlet s tátou'), nadpis: html.includes('Tady jsem byl/a') };
    });
    ocekavej(Object.values(tiskDeniku).every(Boolean), `tisk deníku (${JSON.stringify(tiskDeniku)})`);
    // Rodinný výlet (J084): domov a dvě místa „⭐ chci“ v Česku → cesta vždy k nejbližšímu, kilometry, odkaz do navigace.
    const planVyl = await page.evaluate(() => {
      const d = window.globus.denik;
      const puvodni = JSON.stringify(d.mista);
      d.mista.push({ id: 'test-domov', n: 'Praha test', bod: [14.42, 50.08], druh: 'domov', datum: '2026-07-01' },
        { id: 'test-a', n: 'Brno test', bod: [16.61, 49.2], druh: 'chci', datum: '2026-07-01' },
        { id: 'test-b', n: 'Kutná Hora test', bod: [15.27, 49.95], druh: 'chci', datum: '2026-07-01' });
      window.globus.otevriPlanVyletu();
      const r = { ...window.globus.planVyletu, navigace: document.querySelector('#info .vylet-navigace')?.href || '' };
      d.mista = JSON.parse(puvodni);
      document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click();
      return r;
    });
    ocekavej(planVyl.zastavky?.join('|') === 'Praha test|Kutná Hora test|Brno test|Praha test' && planVyl.km > 350 && planVyl.km < 450
      && /destination=49\.2/.test(planVyl.navigace) && /waypoints=49\.95/.test(planVyl.navigace) && !/50\.08/.test(planVyl.navigace), `plán výletu (${JSON.stringify(planVyl)})`);
    await klikni(page, '#pas .pas-prenos button');
    await page.waitForSelector('#pas .prenos-qr svg', { timeout: 30_000 });
    odkazPasu = await page.inputValue('#pas .kviz-odkaz');
    ocekavej(odkazPasu.includes('?pas='), 'odkaz s pasem');
    await page.keyboard.press('Escape');

    krok('pro rodiče');
    await spust('pas');
    await klikni(page, '#pas .pas-prenos button:has-text("Pro rodiče")', 10_000);
    await page.waitForSelector('#pas .rodice-prehled', { timeout: 30_000 });
    await klikni(page, '#pas .stitek:has-text("Státy Evropské unie")');
    ocekavej(/27 vybráno/.test(await page.textContent('#pas .rodice-vlastni')), 'vlastní kvíz: státy EU');
    await page.keyboard.press('Escape');

    krok('tisk');
    await spust('tisk');
    await page.waitForFunction(() => /popis|Slepá mapa|nic takového/.test(document.querySelector('#tisk-stav').textContent), null, { timeout: 60_000 });
    // Stránka na šířku / na výšku: náhled se otočí.
    const strana = await page.evaluate(() => {
      const c = document.getElementById('tisk-nahled');
      const volba = (k) => document.querySelector(`#tisk-volby input[name="tisk-strana"][value="${k}"]`);
      volba('vyska').click();
      const vyska = [c.width, c.height, c.classList.contains('na-vysku')];
      volba('sirka').click();
      return { vyska, sirka: [c.width, c.height, c.classList.contains('na-vysku')] };
    });
    ocekavej(strana.vyska.join() === '496,702,true' && strana.sirka.join() === '702,496,false', `tisk: A4 na výšku i na šířku (${JSON.stringify(strana)})`);
    // Mapa Evropy s názvy (J038): předvolba přepne popisky na názvy států (a jde zase přepnout).
    const tiskEvropy = await page.evaluate(async () => {
      const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
      document.getElementById('tisk-dialog')?.close?.();
      window.globus.tisk.dialog.close();
      window.globus.akce.tiskEvropy();
      for (let i = 0; i < 60 && !window.globus.tisk.dialog.open; i += 1) await cekej(100);
      await cekej(300);
      const r = { otevreno: window.globus.tisk.dialog.open, popisky: document.querySelector('#tisk-volby input[name="tisk-popisky"]:checked')?.value,
        stred: window.globus.map.getCenter().toArray().map((x) => Math.round(x)) };
      document.querySelector('#tisk-volby input[name="tisk-popisky"][value="cisla"]').click();
      // Náhled se po změně překreslí – další test (černobíle) počítá barevné body, tak počkat, až bude hotový.
      for (let i = 0; i < 50 && /Připravuji/.test(document.getElementById('tisk-stav').textContent); i += 1) await cekej(100);
      await cekej(1200);
      return r;
    });
    ocekavej(tiskEvropy.otevreno && tiskEvropy.popisky === 'nazvy' && Math.abs(tiskEvropy.stred[0] - 15) <= 3 && Math.abs(tiskEvropy.stred[1] - 53) <= 3,
      `tisk: mapa Evropy s názvy (${JSON.stringify(tiskEvropy)})`);
    // Černobíle: v náhledu nezůstane žádný barevný bod (moře i řeky jsou šedé).
    const barvy = await page.evaluate(async () => {
      const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
      const c = document.getElementById('tisk-nahled');
      const barevnych = () => {
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let n = 0;
        for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - d[i + 1]) > 2 || Math.abs(d[i + 1] - d[i + 2]) > 2) n += 1;
        return n;
      };
      const volba = (k) => document.querySelector(`#tisk-volby input[name="tisk-barvy"][value="${k}"]`);
      const pred = barevnych();
      volba('cernobile').click();
      await cekej(400);
      const sede = barevnych();
      volba('barevne').click();
      await cekej(400);
      return { pred, sede, zpet: barevnych() > 1000 };
    });
    ocekavej(barvy.pred > 1000 && barvy.sede === 0 && barvy.zpet, `tisk: černobílá mapa (${JSON.stringify(barvy)})`);
    const rozmerPredTiskem = page.viewportSize();
    await page.setViewportSize({ width: 568, height: 320 });
    const tiskLzeZavrit = await page.locator('#tisk').evaluate((d) => {
      const obsah = d.querySelector('.tisk-obsah');
      d.querySelector('#tisk-pdf').focus();
      obsah.scrollTop = obsah.scrollHeight;
      const tl = d.querySelector('.zavrit'), r = tl.getBoundingClientRect();
      return obsah.scrollTop > 0 && tl.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    });
    ocekavej(tiskLzeZavrit, 'po posunu ke stažení výřezu mapy jde na otočeném telefonu stále zavřít tisk');
    await page.setViewportSize(rozmerPredTiskem);
    // Hotové mapy ke stažení (modul se načte až teď).
    await page.evaluate(() => document.getElementById('tisk-hotove').click());
    await page.waitForSelector('#stahovani[open] .mapa-karta .tlacitko-stahnout', { timeout: 30_000 });
    // Slepé a obrysové mapy jsou přesně na A4 (Jižní Amerika na výšku) a všechny soubory z katalogu existují.
    await page.locator('#stahovani-oblast').selectOption({ label: 'Jižní Amerika' });
    await cekejNa(page, 'mapy ke stažení: Jižní Amerika na výšku', () => [...document.querySelectorAll('#stahovani .mapa-karta.a4 .meta')].some((p) => /A4 na výšku/.test(p.textContent)));
    const soubory = await page.evaluate(async () => {
      const k = await fetch('mapy/katalog.json', { cache: 'no-store' }).then((r) => r.json());
      const mapy = k.oblasti.flatMap((o) => o.mapy);
      const a4 = mapy.filter((m) => /^A4/.test(m.format || ''));
      const cesty = a4.flatMap((m) => [m.png, m.pdf, m.nahled, m.nahled_velky]).filter(Boolean);
      const chybi = [];
      await Promise.all(cesty.map((c) => fetch(c, { method: 'HEAD', cache: 'no-store' }).then((r) => { if (!r.ok) chybi.push(c); })));
      return { a4: a4.length, pdf: a4.filter((m) => m.pdf).length, cesko: a4.filter((m) => m.png.includes('08_Cesko')).map((m) => m.format).join('|'), chybi };
    });
    ocekavej(soubory.a4 === 17 && soubory.pdf === 17 && soubory.cesko === 'A4 na šířku|A4 na šířku|A4 na šířku' && !soubory.chybi.length,
      `mapy ke stažení: slepé mapy na A4 a všechny soubory (${JSON.stringify(soubory)})`);
    const predMapami = page.viewportSize();
    await page.setViewportSize({ width: 844, height: 390 });
    await page.locator('#stahovani-oblast').selectOption({ label: 'Česko' });
    const pdfCeska = page.locator('#stahovani .druh-slepa_mapa a[download]').first();
    const pdfNaDohled = await pdfCeska.evaluate((odkaz) => {
      const r = odkaz.getBoundingClientRect();
      const obsah = odkaz.closest('.stahovani-obsah').getBoundingClientRect();
      return r.top >= obsah.top && r.bottom <= obsah.bottom && r.bottom <= innerHeight;
    });
    ocekavej(pdfNaDohled, 'slepá mapa Česka: PDF je na otočeném telefonu vidět hned po výběru oblasti');
    await pdfCeska.click({ trial: true });
    ocekavej((await pdfCeska.getAttribute('href')).endsWith('_A4.pdf'), 'slepá mapa Česka: PDF je dostupné i na otočeném telefonu');
    await page.setViewportSize(predMapami);
    await page.evaluate(() => document.getElementById('stahovani').close());
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));

    krok('živá Země a stroj času');
    // Celý glóbus – noční stín je tak vidět kdykoli během dne (přiblížené místo může mít zrovna den).
    await page.evaluate(() => void window.globus.map.jumpTo({ center: [15, 20], zoom: 1.4 }));
    await page.evaluate(() => document.getElementById('vrstva-noc').click());
    await page.waitForFunction(() => window.globus.map.querySourceFeatures('noc').length > 0, null, { timeout: 30_000 });
    await page.waitForSelector('#cas-panel:not([hidden])', { timeout: 30_000 });
    await klikni(page, '#cas-panel [data-obdobi="Léto"]');
    const leto = await page.textContent('#cas-info');
    // Tlačítka mají letošní data slunovratů a rovnodenností (Meeus) – v létě polární den od 67° severní šířky.
    const letoTlacitko = await page.textContent('#cas-panel [data-obdobi="Léto"]');
    ocekavej(/severní polokouli je léto/.test(leto) && /obratníkem Raka/.test(leto) && /Od 67° severní šířky k\spólu je polární den/.test(leto)
      && /^Léto 2[01]\. 6\.$/.test(letoTlacitko), `stroj času v létě (${letoTlacitko}: ${leto})`);
    // ± hodina a ± den (B093): 21. 6. v poledne → +1 h = 13:00, −1 h přes půlnoc vrátí den zpátky.
    const strojKrok = await page.evaluate(() => {
      const klik = (sel) => document.querySelector(`#cas-panel ${sel}`).click();
      const stav = () => ({ den: document.getElementById('cas-den').value, cas: document.getElementById('cas-cas').value });
      const den0 = stav().den;
      klik('[data-krok-min="60"]');
      const plus = stav();
      klik('[data-krok-den="1"]');
      const zitra = stav();
      document.getElementById('cas-cas').value = '30';
      klik('[data-krok-min="-60"]');
      const predPulnoci = stav();
      return { den0, plus, zitra, predPulnoci, popis: document.getElementById('cas-popis').textContent };
    });
    ocekavej(strojKrok.plus.cas === '780' && +strojKrok.zitra.den === +strojKrok.den0 + 1 && strojKrok.predPulnoci.den === strojKrok.den0 && strojKrok.predPulnoci.cas === '1410' && /23:30/.test(strojKrok.popis),
      `stroj času ± hodina a den (${JSON.stringify(strojKrok)})`);
    await klikni(page, '#cas-zavrit');
    // Světla měst v noci (I043): 3. 12. 2026 v 15:00 UTC je v Tokiu tma (svítí), v New Yorku den (nesvítí).
    const svetla = await page.evaluate(async () => {
      const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
      const m = await import(`/assets/zive.js?v=${v}`);
      const d = m.noc(new Date(Date.UTC(2026, 11, 3, 15, 0)), [[139.69, 35.69, 3], [-74.0, 40.71, 3]]);
      const sviti = d.features.filter((f) => f.properties.svetlo).map((f) => f.geometry.coordinates[0]);
      return { tokio: sviti.includes(139.69), newYork: sviti.includes(-74.0), vrstva: !!window.globus.map.getLayer('noc-svetla') };
    });
    ocekavej(svetla.tokio && !svetla.newYork && svetla.vrstva, `světla měst na noční straně (${JSON.stringify(svetla)})`);
    // Družice nad námi (I037): vedle ISS i Hubble a Tchien-kung – poloha ze satellite.js a TLE (tady podvržené, bez sítě).
    await page.route('https://api.wheretheiss.at/**', (r) => {
      const u = r.request().url();
      const body = u.includes('/positions') ? [...Array(10)].map((_, i) => ({ longitude: -40 + i * 8, latitude: -20 + i * 4 }))
        : { latitude: 10, longitude: 20, altitude: 420, velocity: 27600, visibility: 'daylight' };
      return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
    });
    await page.route('https://celestrak.org/**', (r) => r.fulfill({ status: 200, contentType: 'text/plain', headers: { 'access-control-allow-origin': '*' },
      body: r.request().url().includes('CATNR=20580') ? 'HST\n1 20580U 90037B   26336.38423000  .00004905  00000+0  14462-3 0  9991\n2 20580  28.4751   9.5091 0002045 207.9497 152.0989 15.32477390814386\n' : 'CSS (TIANHE)\n1 48274U 21035A   26336.16761173  .00014622  00000+0  17984-3 0  9994\n2 48274  41.4710  21.1219 0008952 336.0403  24.0018 15.59913831319400\n' }));
    await page.evaluate(() => window.globus.akce.iss());
    await cekejNaData(page, 'iss', 4, 30_000);
    const druhyDruzic = await page.evaluate(async () => (await window.globus.map.getSource('iss').getData()).features.map((f) => f.properties.druh).filter(Boolean).sort().join(','));
    ocekavej(druhyDruzic === 'hubble,iss,tiangong', `družice na vrstvě ISS (${druhyDruzic})`);
    const hubble = await page.evaluate(async () => {
      const m = window.globus.map;
      const f = (await m.getSource('iss').getData()).features.find((x) => x.properties.druh === 'hubble');
      m.jumpTo({ center: f.geometry.coordinates, zoom: 3 });
      await new Promise((ok) => m.once('idle', ok));
      // Ikona se na vytíženém stroji vykreslí s prodlevou – klepnout, až je Hubble na mapě opravdu k nalezení (nejvýš 15 s).
      const najdi = () => m.queryRenderedFeatures({ layers: ['iss'] }).find((x) => x.properties.druh === 'hubble');
      for (let i = 0; i < 60 && !najdi(); i += 1) await new Promise((ok) => setTimeout(ok, 250));
      const p = m.project((najdi() || f).geometry.coordinates);
      m.fire('click', { point: p, lngLat: m.unproject(p), originalEvent: {} });
      for (let i = 0; i < 40 && !/Hubble/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''); i += 1) await new Promise((ok) => setTimeout(ok, 100));
      return { nadpis: document.querySelector('#info:not([hidden]) h2')?.textContent || '', vyska: f.properties.vyska, text: document.querySelector('#info:not([hidden])')?.textContent.slice(0, 200) || '' };
    });
    await page.unroute('https://api.wheretheiss.at/**');
    await page.unroute('https://celestrak.org/**');
    await page.evaluate(() => { document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click(); document.querySelector('#legenda-mapy .legenda-mapy-vypnout[aria-label*="ISS"]')?.click(); });
    ocekavej(/Hubble/.test(hubble.nadpis) && hubble.vyska > 400 && hubble.vyska < 650 && /1990/.test(hubble.text), `Hubble na vrstvě ISS (${JSON.stringify(hubble).slice(0, 300)})`);

    krok('pravěká Země');
    await page.evaluate(() => document.getElementById('vrstva-pravek').click());
    await page.waitForSelector('#pravek-panel:not([hidden]) .dejiny-era', { timeout: 30_000 });
    await cekejNaData(page, 'pravek', 3, 30_000);
    ocekavej(await page.evaluate(() => [...document.querySelectorAll('#pravek-panel .dejiny-era .era-obdobi')].map((x) => x.textContent).join('|') === 'kambrium|devon|karbon|konec prvohor|trias a jura|jura|křída|konec křídy'),
      'pravěk: tlačítka dob s názvem období');
    await page.evaluate(() => [...document.querySelectorAll('#pravek-panel .dejiny-era')].find((b) => b.textContent.includes('66')).click());
    await cekejNaData(page, 'pravek-dino', 3, 30_000);
    // Podnebí v pravěku (I088): u textu doby (konec křídy – ochlazení po dopadu planetky); každé období ho má.
    ocekavej(await page.evaluate(async () => {
      const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
      const { ERY_PRAVEK } = await import(`/assets/pravek.js?v=${v}`);
      return /Podnebí: .*planetky/.test(document.querySelector('#pravek-panel .pravek-klima')?.textContent || '') && ERY_PRAVEK.every((e) => e.klima && e.klima.length > 30);
    }), 'pravěk: podnebí v každém období');
    ocekavej(await page.$('.pravek-cesko'), 'v pravěku je značka „Tady je dnes Česko“');
    await page.evaluate(() => [...document.querySelectorAll('#pravek-panel button')].find((b) => /Kde bylo Česko/.test(b.textContent)).click());
    ocekavej(/rovnoběžce/.test(await page.textContent('#pravek-panel')), 'pravěk řekne, kde leželo Česko');
    // Klepnutí na ikonu dinosaura (MapLibre vrací polohu jako pole – dřív to spadlo na JSON.parse).
    const otevriDinosaura = () => page.evaluate(async () => {
      const m = window.globus.map;
      // Dinosaurus (ne kráter Chicxulub – ten siluetu nemá): nejdřív k němu přiletět, ať je na přivrácené straně glóbu.
      const jeDino = (x) => x.properties.ikona !== '☄️';
      const cil = window.globus.pravek.dino.find(jeDino);
      m.jumpTo({ center: cil.geometry.coordinates, zoom: 3 });
      const point = m.project(cil.geometry.coordinates);
      const kolem = [[point.x - 10, point.y - 10], [point.x + 10, point.y + 10]];
      const ikonaNaMiste = () => m.queryRenderedFeatures(kolem, { layers: ['pravek-dino-ikony'] }).some(jeDino);
      for (let i = 0; i < 150 && !ikonaNaMiste(); i++) await new Promise((r) => setTimeout(r, 100));
      if (!ikonaNaMiste()) return 'bez ikony';
      window.globus.pravek.klik({ point });
      for (let i = 0; i < 30 && !document.querySelector('#info:not([hidden]) h2'); i++) await new Promise((r) => setTimeout(r, 100));
      return document.querySelector('#info:not([hidden]) h2')?.textContent || 'bez karty';
    });
    const dino = await otevriDinosaura();
    ocekavej(dino !== 'bez karty' && dino !== 'bez ikony', `klepnutí na dinosaura otevře kartičku (${dino})`);
    // Každý dinosaurus má vlastní siluetu (PhyloPic) – v seznamu, v kartě (i s autorem) a na mapě.
    await page.waitForFunction(() => document.querySelector('#info:not([hidden]) .dino-silueta-velka'), null, { timeout: 30_000 }).catch(() => {});
    const siluety = await page.evaluate(() => ({
      seznam: document.querySelectorAll('#pravek-panel img.dino-ikonka').length,
      karta: !!document.querySelector('#info:not([hidden]) .dino-silueta-velka'),
      autor: document.querySelector('#info:not([hidden]) .dino-autor')?.textContent || '',
    }));
    ocekavej(siluety.seznam >= 8 && siluety.karta && /PhyloPic/.test(siluety.autor), `siluety dinosaurů v seznamu a v kartě s autorem (${JSON.stringify(siluety)})`);
    await page.evaluate(() => document.querySelector('#info:not([hidden]) .zavrit')?.click());
    // Přehrát pohyb pevnin (I087): začne od 250 mil. let a po chvíli přejde na 200; Zastavit přehrávání ukončí.
    const eraPred = await page.evaluate(() => window.globus.pravek.era.ma);
    await page.evaluate(() => document.querySelector('#pravek-panel .pravek-prehrat').click());
    await cekejNa(page, 'přehrávání pevnin – druhá doba', () => window.globus.pravek.era.ma === 200, null, 15_000);
    const prehrani = await page.evaluate(() => {
      const tl = document.querySelector('#pravek-panel .pravek-prehrat');
      const r = { text: tl?.textContent, stisknuto: tl?.getAttribute('aria-pressed') };
      tl?.click();
      r.zastaveno = !window.globus.pravek.prehravani && /Přehrát/.test(document.querySelector('#pravek-panel .pravek-prehrat')?.textContent || '');
      return r;
    });
    await page.waitForTimeout(2500);
    const eraPo = await page.evaluate(() => window.globus.pravek.era.ma);
    await page.evaluate((ma) => window.globus.pravek.ukaz(ma), eraPred);
    // Po přehrání jde dinosaurus dál otevřít (karta se ukáže do 3 s).
    const dinoPo = await otevriDinosaura();
    await page.evaluate(() => document.querySelector('#info:not([hidden]) .zavrit')?.click());
    ocekavej(dinoPo !== 'bez karty' && dinoPo !== 'bez ikony', `po přehrání pevnin jde otevřít dinosaura (${dinoPo})`);
    ocekavej(/Zastavit/.test(prehrani.text || '') && prehrani.stisknuto === 'true' && prehrani.zastaveno && eraPo === 200, `přehrání pohybu pevnin (${JSON.stringify({ ...prehrani, eraPo })})`);
    await page.evaluate(() => document.querySelector('#pravek-panel .tlacitko-sbalit').click());
    ocekavej(await page.evaluate(() => document.querySelector('#pravek-panel').classList.contains('sbaleny') && document.querySelector('#pravek-panel').getBoundingClientRect().height < 120), 'panel pravěku jde schovat na jeden řádek');
    await page.evaluate(() => [...document.querySelectorAll('#pravek-panel .tlacitko-sipka')].find((x) => x.getAttribute('aria-label') === 'Dřív').click());
    ocekavej(await page.evaluate(() => window.globus.pravek.era.ma === 100 && document.querySelector('#pravek-panel').classList.contains('sbaleny')), 've schovaném panelu jdou doby přepínat šipkami');
    await page.evaluate(() => document.querySelector('#pravek-panel .tlacitko-sbalit').click());
    // Kambrium (trilobiti): pod textem doby odkaz na skládačku trilobita (trilobiti.info) – jen od 8 let, v jiné době ne.
    const kambrium = await page.evaluate(async () => {
      const p = window.globus.pravek;
      const vekPred = localStorage.getItem('globus-vek');
      const odkaz = () => {
        const el = document.querySelector('#pravek-panel .most-ven');
        const a = el?.querySelector('a');
        return el ? { text: el.textContent, href: a?.href, rel: a?.rel, target: a?.target, zaTextem: el.previousElementSibling?.classList.contains('dejiny-text') } : null;
      };
      localStorage.setItem('globus-vek', '11+');
      await p.ukaz(500);
      const r = { kambrium: odkaz() };
      localStorage.setItem('globus-vek', '5-7');
      p.vykresli();
      r.mali = odkaz();
      localStorage.setItem('globus-vek', '8-10');
      await p.ukaz(250);
      r.pangea = odkaz();
      if (vekPred === null) localStorage.removeItem('globus-vek'); else localStorage.setItem('globus-vek', vekPred);
      return r;
    });
    ocekavej(kambrium.kambrium?.href === 'https://trilobiti.info/skladacka/' && kambrium.kambrium.rel === 'noopener' && kambrium.kambrium.target === '_blank'
      && kambrium.kambrium.zaTextem && /\(trilobiti\.info\)$/.test(kambrium.kambrium.text) && !kambrium.mali && !kambrium.pangea,
    `pravěk: u kambria odkaz na skládačku trilobita od 8 let (${JSON.stringify(kambrium)})`);
    await klikni(page, '#pravek-panel .zavrit');
    ocekavej(await page.evaluate(() => window.globus.map.getLayoutProperty('staty-popisky-1', 'visibility') !== 'none'), 'návrat do dnešní doby');

    krok('hrady a jídla na mapě');
    for (const [vrstva, zdroj, minimum] of [['hrady', 'hrady', 100], ['jidla', 'jidla', 50]]) {
      await page.evaluate((id) => document.getElementById(`vrstva-${id}`).click(), vrstva);
      await cekejNaData(page, zdroj, minimum, 30_000);
      await page.evaluate((id) => document.getElementById(`vrstva-${id}`).click(), vrstva);
    }
    await page.fill('#hledat', 'pizza');
    await cekejNaVysledky(page, 'pizza');
    ocekavej(/typické jídlo/.test(await page.textContent('#vysledky')), 'hledání najde jídlo');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => /Pizza/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''), null, { timeout: 30_000 });

    krok('hry: pexeso a kvarteto');
    // 🎯 Hraj → Hry → Pexeso otevře rovnou pexeso. Hlavička jako v Listu (dávka 553): ← · název · 🔊 · ✕ – i když
    // se při spuštění hry složí znovu; ← vrátí na stránku Hry v Listu (stará nabídka her v dialogu už není).
    const hlavickaDialogu = (id) => page.evaluate((x) => [...document.querySelector(`#${x} .dialog-hlava`).children].map((c) => {
      if (c.querySelector('.dialog-zpet + .tlacitko-hlas')) return '←🔊';
      if (c.matches('.dialog-hlava-text')) return c.querySelector('h2')?.textContent.trim();
      if (c.matches('.dialog-hlas')) return '🔊';
      if (c.querySelector('.zavrit + .dialog-hlas-zavrit')) return '✕🔊';
      return c.className;
    }).join(' · '), id);
    await spust('pexeso');
    await page.waitForSelector('#hry[open] .tlacitko-start', { timeout: 30_000 });
    const hlavaNastaveni = await hlavickaDialogu('hry');
    await klikni(page, '#hry .tlacitko-start');
    await page.waitForSelector('#hry .pexeso-karta', { timeout: 30_000 });
    const hlavaHry = await hlavickaDialogu('hry');
    ocekavej([hlavaNastaveni, hlavaHry].every((x) => /^←🔊 · [^·]*Pexeso[^·]* · 🔊 · ✕🔊$/.test(x)) && !(await page.$('#hry .hry-hlava-tlacitka')),
      `pexeso: hlavička ← · název · 🔊 · ✕ i po spuštění hry (${hlavaNastaveni} | ${hlavaHry})`);
    // Otočit a zkontrolovat najednou – nespárované kartičky se po 1,2 s otočí zpátky (na vytíženém stroji by to test nestihl).
    const pexeso = await page.evaluate(() => {
      const k = document.querySelectorAll('#hry .pexeso-karta');
      k[0].click();
      k[1].click();
      const otocene = document.querySelectorAll('#hry .pexeso-karta.otocena');
      return {
        otocene: otocene.length, karet: k.length, viditelna: otocene[0] ? getComputedStyle(otocene[0].querySelector('.pexeso-predni')).visibility : null,
        zprava: document.querySelector('#hry .pexeso-zprava')?.textContent, druh: window.globus.hry.n.pexeso.druh,
      };
    });
    ocekavej(pexeso.otocene === 2 && pexeso.viditelna === 'visible', `pexeso: otočené kartičky jsou vidět (${JSON.stringify(pexeso)})`);
    // ← z rozehrané hry: dialog se zavře a List je zpátky na stránce Hry (s dlaždicemi Pexeso a Kvarteto) – odtud Kvarteto.
    await page.evaluate(() => document.querySelector('#hry .dialog-zpet').click());
    await cekejNa(page, 'po ← zpátky na stránce Hry v Listu', () => !document.getElementById('hry').open && window.globus.ovladani.stranka === 'skupina:hry'
      && !!document.querySelector('#list-telo .list-dlazdice[data-klic="pexeso"]') && !!document.querySelector('#list-telo .list-dlazdice[data-klic="kvarteto"]'), null, 10_000);
    await page.evaluate(() => document.querySelector('#list-telo .list-dlazdice[data-klic="kvarteto"]').click());
    await klikni(page, '#hry .tlacitko-start');
    await page.waitForSelector('#hry button.kvarteto-obsah', { timeout: 30_000 });
    await page.evaluate(() => document.querySelector('#hry button.kvarteto-obsah').click());
    await page.waitForFunction(() => /Bereš|Bere počítač|Remíza/.test(document.querySelector('#hry .kvarteto-zprava')?.textContent || ''), null, { timeout: 30_000 });
    await page.keyboard.press('Escape');

    await spust('kvarteto');
    await page.waitForSelector('#hry[open]', { timeout: 30_000 });
    await page.mouse.click(8, 8);
    await page.waitForFunction(() => !document.getElementById('hry').open, null, { timeout: 5_000 });
    // Dialog se statickou hlavičkou (pas): z dlaždice ← · název · 🔊 · ✕ a ← vrátí na stránku Pas a sbírky; otevřený odjinud (zkratka,
    // odkaz, hledání) ← nemá – jen 🔊 a ✕. Dlaždice „Hry“ (staré oblíbené, ?akce=hry) otevře stránku Hry v Listu.
    await spust('pas');
    await page.waitForSelector('dialog#pas[open] .dialog-hlava .dialog-zpet', { timeout: 30_000 });
    const hlavaPasu = await hlavickaDialogu('pas');
    const pasZpet = await page.evaluate(async () => {
      document.querySelector('#pas .dialog-zpet').click();
      await new Promise((ok) => setTimeout(ok, 200));
      const v = { zavreno: !document.getElementById('pas').open, list: window.globus.ovladani.stranka };
      window.globus.ovladani.zavri();
      window.globus.akce.pas();
      for (let i = 0; i < 50 && !document.getElementById('pas').open; i += 1) await new Promise((ok) => setTimeout(ok, 100));
      await new Promise((ok) => setTimeout(ok, 100));
      v.odjinud = [!!document.querySelector('#pas .dialog-zpet'), !!document.querySelector('#pas .dialog-hlava .tlacitko-hlas')];
      document.getElementById('pas').close();
      window.globus.akce.hry();
      await new Promise((ok) => setTimeout(ok, 200));
      v.hry = [window.globus.ovladani.stranka, document.getElementById('hry').open];
      window.globus.ovladani.zavri();
      return v;
    });
    ocekavej(/^←🔊 · [^·]*pas[^·]* · 🔊 · ✕🔊$/i.test(hlavaPasu) && pasZpet.zavreno && pasZpet.list === 'skupina:pas' && !pasZpet.odjinud[0] && pasZpet.odjinud[1]
      && pasZpet.hry[0] === 'skupina:hry' && !pasZpet.hry[1], `pas: ← zpátky do Moje, odjinud bez ← (${hlavaPasu} ${JSON.stringify(pasZpet)})`);
    // Panel z dlaždice (dávka 554): výprava Po Labi má ← vlevo nahoře (✕ vpravo) – zavře výpravu a vrátí List na stránku
    // Výpravy; první řádek panelu je vedle šipky. Kvíz otevřený odjinud (zkratka) ← nemá.
    await spust('vypravaLabe');
    await page.waitForSelector('#vyprava:not([hidden]) > .panel-zpet', { timeout: 30_000 });
    const panelZpet = await page.evaluate(async () => {
      const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
      const p = document.getElementById('vyprava');
      const ram = p.getBoundingClientRect();
      const zpet = p.querySelector(':scope > .panel-zpet').getBoundingClientRect();
      const zavrit = p.querySelector(':scope > .zavrit').getBoundingClientRect();
      const prvni = p.querySelector(':scope > .zavrit + *').getBoundingClientRect();
      const v = { vlevo: zpet.left - ram.left < 20 && zavrit.right > zpet.right + 150, vedle: prvni.left >= zpet.right - 2 };
      p.querySelector(':scope > .panel-zpet').click();
      await cekej(300);
      v.zavreno = p.hidden;
      v.list = window.globus.ovladani.stranka;
      window.globus.ovladani.zavri();
      window.globus.akce.kviz();
      for (let i = 0; i < 50 && document.getElementById('kviz').hidden; i += 1) await cekej(100);
      v.kvizOdjinud = [!document.getElementById('kviz').hidden, !!document.querySelector('#kviz > .panel-zpet')];
      return v;
    });
    ocekavej(panelZpet.vlevo && panelZpet.vedle && panelZpet.zavreno && panelZpet.list === 'skupina:vypravy' && panelZpet.kvizOdjinud[0] && !panelZpet.kvizOdjinud[1],
      `panel výpravy z dlaždice: ← zpátky na stránku Výpravy, kvíz odjinud bez ← (${JSON.stringify(panelZpet)})`);
    // Kliknutí podle souřadnic nic samo nepřeroluje. Křížek musí fungovat i z konce seznamu témat.
    const konecKvizu = await page.locator('#kviz').evaluate(async (panel) => {
      panel.scrollTop = panel.scrollHeight;
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
      const tl = panel.querySelector('.zavrit');
      const r = tl.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      return { x, y, videt: panel.scrollTop > 0 && tl.contains(document.elementFromPoint(x, y)) };
    });
    ocekavej(konecKvizu.videt, 'mapový kvíz má křížek i po odrolování až na poslední téma');
    await page.mouse.click(konecKvizu.x, konecKvizu.y);
    await page.waitForSelector('#kviz', { state: 'hidden' });

    krok('hry: skládačka');
    await page.evaluate(() => window.globus.skladacka.start('evropa'));
    // Pod softwarovou grafikou na vytíženém serveru GitHubu trvá přelet a vykreslení dílku i přes půl minuty.
    await page.waitForFunction(() => window.globus.skladacka.aktivni && window.globus.skladacka.cil, null, { timeout: 60_000 });
    await cekejNaKlid(page);
    // Dílek se táhne myší z místa, kde je, na jeho místo – až když je opravdu vykreslený (jinak by se táhla mapa).
    // Chytá se za bod uvnitř dílku – u úzkých států (Norsko, Chorvatsko) leží střed mimo jejich tvar.
    const najdiDilek = async (timeout) => (await page.waitForFunction(() => {
      const m = window.globus.map;
      const s = window.globus.skladacka;
      const a = m.project(s.api.presun.stred);
      const b = m.project(s.cil);
      // Chytit i pustit jen tam, kde je opravdu mapa – ne panel hry nebo oznámení nad ní (myš by chytila je).
      const naMape = (x, y) => document.elementFromPoint(x, y)?.classList.contains('maplibregl-canvas');
      for (let r = 0; r <= 90; r += 6) {
        for (let k = 0; k < (r ? 16 : 1); k += 1) {
          const x = a.x + r * Math.cos((k / 16) * 2 * Math.PI);
          const y = a.y + r * Math.sin((k / 16) * 2 * Math.PI);
          if (m.queryRenderedFeatures([x, y], { layers: ['skladacka-plocha'] }).length && naMape(x, y) && naMape(x + b.x - a.x, y + b.y - a.y)) {
            return [x, y, x + b.x - a.x, y + b.y - a.y];
          }
        }
      }
      return null;
    }, null, { timeout, polling: 300 })).jsonValue();
    // Na vytíženém serveru GitHubu se vykreslení výjimečně zasekne (jednou čekal dílek přes minutu) – pak ho položit znovu.
    let tah = await najdiDilek(40_000).catch(() => null);
    if (!tah) {
      console.log('  (dílek se nevykreslil – pokládám ho znovu)');
      await page.evaluate(() => window.globus.skladacka.dalsi());
      await cekejNaKlid(page);
      tah = await najdiDilek(60_000);
    }
    // pomalu = 0, 1, 2: při opakování chvíli držet dílek po chycení a táhnout po menších krocích s pauzami
    // (softwarová grafika na GitHubu stihne jen pár snímků za sekundu a rychlý tah jí uteče).
    const pretahni = async ([x1, y1, x2, y2], pomalu = 0) => {
      await page.mouse.move(x1, y1);
      await page.mouse.down();
      if (pomalu) await page.waitForTimeout(250 * pomalu);
      const kroku = 8 * (pomalu + 1);
      for (let k = 1; k <= kroku; k++) {
        await page.mouse.move(x1 + ((x2 - x1) * k) / kroku, y1 + ((y2 - y1) * k) / kroku);
        if (pomalu) await page.waitForTimeout(30 * pomalu);
      }
      if (pomalu) await page.waitForTimeout(200 * pomalu);
      await page.mouse.up();
      return page.waitForFunction(() => /na svém místě|Ještě ne|blízko/.test(document.querySelector('#hry-panel .kviz-zprava')?.textContent || ''),
        null, { timeout: 30_000 }).then(() => true, () => false);
    };
    // Na pomalém GitHubu tah výjimečně nezabere (skládačka neodpoví vůbec) – pak dílek najít a přetáhnout znovu, pomaleji.
    let tahZabral = await pretahni(tah);
    for (let pokus = 1; !tahZabral && pokus <= 2; pokus += 1) {
      console.log(`  (skládačka na tah nezareagovala – táhnu znovu pomaleji, ${pokus + 1}. pokus)`);
      await cekejNaKlid(page);
      tahZabral = await pretahni(await najdiDilek(60_000), pokus);
    }
    ocekavej(tahZabral, 'skládačka zareagovala na přetažení dílku');
    const poTahu = await page.textContent('#hry-panel .kviz-zprava');
    ocekavej(/na svém místě/.test(poTahu), `dílek skládačky zapadl na své místo (${poTahu})`);
    await page.evaluate(() => window.globus.skladacka.start('kraje'));
    await page.waitForFunction(() => window.globus.skladacka.aktivni, null, { timeout: 30_000 });
    await page.keyboard.press('Escape');
    ocekavej(await page.evaluate(() => document.getElementById('hry-panel').hidden
      && window.globus.map.getLayoutProperty('staty-popisky-1', 'visibility') !== 'none'), 'po skládačce jsou zpátky názvy států');

    krok('hra Souboj o mapu: nastavení, tah, polovička, útok a obrana, uložení, mapová otázka, shrnutí');
    const souboj = await page.evaluate(async () => {
      const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
      const s = window.globus.souboj || await window.globus.nactiSouboj(); // modul se načítá až při prvním otevření
      Object.assign(s.nastaveni, {
        mapa: 'cesko', delka: 'kratka', hlavni: 'nahodne', tempo: 'rucne',
        mista: [{ typ: 'clovek', jmeno: '', avatar: '🦁', lehci: false }, { typ: 'pc' }, { typ: 'nikdo' }, { typ: 'nikdo' }],
      });
      s.otevri();
      // Nastavení: rychlý start, dlaždice map, přidat a odebrat hráče, „Další možnosti“ zůstanou po změně otevřené.
      const panel = document.getElementById('souboj');
      const n = { rychle: panel.querySelectorAll('.souboj-rychla').length, mapy: panel.querySelectorAll('.souboj-mapa-dlazdice').length };
      [...panel.querySelectorAll('.souboj-pridat button')].find((b) => /Hráč/.test(b.textContent))?.click();
      n.pridano = panel.querySelectorAll('.souboj-misto').length;
      panel.querySelectorAll('.souboj-misto .souboj-odebrat')[2]?.click();
      n.odebrano = panel.querySelectorAll('.souboj-misto').length;
      panel.querySelector('.souboj-dalsi').open = true;
      [...panel.querySelectorAll('.souboj-dalsi .kviz-volba')].find((b) => /^Střední/.test(b.textContent))?.click();
      n.otevrene = panel.querySelector('.souboj-dalsi')?.open && s.nastaveni.delka === 'stredni';
      n.zacatecnik = [...panel.querySelectorAll('.souboj-dalsi .kviz-volba')].some((b) => /Začátečník/.test(b.textContent));
      // Ukázka pravidel před první hrou (E001): „⚔️ Začít souboj“ ukáže návod, Hrát ▶ ho zavře a příště už nebude.
      localStorage.removeItem('globus-souboj-navod');
      [...panel.querySelectorAll('button')].find((b) => /Začít souboj/.test(b.textContent))?.click();
      n.navod = !!panel.querySelector('.souboj-navod') && /●/.test(panel.querySelector('.souboj-navod-tecky')?.textContent || '');
      panel.querySelector('.souboj-navod-hrat')?.click();
      n.navodVidel = localStorage.getItem('globus-souboj-navod') === '1';
      for (let i = 0; i < 100 && !s.hra?.uzemi; i += 1) await cekej(50);
      // Hru z ukázky ukončit bez uložení a vrátit se k nastavení (rozehraná by zůstala v seznamu uložených).
      s.zavri({ ulozit: false });
      s.otevri();
      s.nastaveni.delka = 'kratka';
      await s.start({ zacinal: 0 });
      const hra = s.hra;
      const v = { hracu: hra.hraci.length, hradu: document.querySelectorAll('.souboj-hrad').length, uzemi: hra.uzemi.length, n };
      const odpovez = (o) => {
        if (o.mapa) s.mapovaOtazka.odpovez(o.cil);
        else document.querySelectorAll('#souboj .kviz-moznost')[o.spravne].click();
      };
      // Člověk: volné sousední území; u otázky s možnostmi vyzkoušet polovičku; správná odpověď.
      const volne = s.moznosti(hra.hraci[0]).find((id) => hra.vlastnik[id] == null);
      s.vyber(volne);
      for (let i = 0; i < 60 && !s.otazkaTed; i++) await cekej(50);
      const zolik = document.querySelector('#souboj .souboj-zolik');
      if (zolik && !s.otazkaTed.mapa) { zolik.click(); v.zolik = document.querySelectorAll('#souboj .kviz-moznost.vyrazeno').length; }
      odpovez(s.otazkaTed);
      v.ziskal = hra.vlastnik[volne] === 0;
      v.vysvetleni = !!document.querySelector('#souboj .kviz-zprava p');
      // Barvy pro barvoslepé (C027): na obsazených územích je i znak hráče (u hlavního města je hrad).
      const pristup0 = localStorage.getItem('globus-pristupnost');
      localStorage.setItem('globus-pristupnost', JSON.stringify({ ...JSON.parse(pristup0 || '{}'), barvoslepost: true }));
      s.obarvi();
      v.znaky = document.querySelectorAll('.souboj-znak').length;
      v.obsazeno = hra.uzemi.filter((id) => hra.vlastnik[id] != null && hra.hraci[hra.vlastnik[id]].hlavni !== id).length;
      if (pristup0 === null) localStorage.removeItem('globus-pristupnost'); else localStorage.setItem('globus-pristupnost', pristup0);
      s.obarvi();
      v.znakyPo = document.querySelectorAll('.souboj-znak').length;
      // Útok na území počítače: správná odpověď, pak se brání počítač.
      s.otazkaTed = null;
      const cil = hra.sousede[volne].find((id) => hra.vlastnik[id] == null) || hra.sousede[volne][0];
      hra.vlastnik[cil] = 1;
      s.vyber(cil);
      for (let i = 0; i < 60 && !s.otazkaTed; i++) await cekej(50);
      odpovez(s.otazkaTed);
      document.querySelector('#souboj .souboj-dal').click();
      const obrana = () => /braň/.test(document.querySelector('#souboj .souboj-tah strong')?.textContent || '');
      for (let i = 0; i < 100 && !(obrana() && document.querySelector('#souboj .souboj-vysledek')); i++) await cekej(50);
      v.obrana = document.querySelector('#souboj .souboj-tah strong')?.textContent;
      v.text = document.querySelector('#souboj .souboj-vysledek')?.textContent;
      // Odejít (hra se uloží) a pokračovat.
      const vlastnici = JSON.stringify(hra.vlastnik);
      s.zavri();
      v.ulozeno = !!localStorage.getItem('globus-souboj-hra');
      // Víc rozehraných her (E008): seznam, nejnovější první, nejvýš tři; starší formát (jedna hra) se načte jako seznam.
      {
        const s = window.globus.souboj;
        const pred = localStorage.getItem('globus-souboj-hra');
        const vzor = s.ulozeneHry()[0];
        if (vzor) {
          localStorage.setItem('globus-souboj-hra', JSON.stringify({ ...vzor, id: undefined }));
          v.staryFormat = s.ulozeneHry().length === 1;
          localStorage.setItem('globus-souboj-hra', JSON.stringify([1, 2, 3, 4].map((k) => ({ ...vzor, id: `t${k}`, kolo: k }))));
          v.ctyri = s.ulozeneHry().length;
          s.smazHru('t2');
          v.poSmazani = s.ulozeneHry().map((x) => x.id).join(',');
        }
        if (pred == null) localStorage.removeItem('globus-souboj-hra'); else localStorage.setItem('globus-souboj-hra', pred);
      }
      s.otevri();
      [...document.querySelectorAll('#souboj button')].find((b) => /Pokračovat ve hře/.test(b.textContent))?.click();
      for (let i = 0; i < 60 && !s.hra; i++) await cekej(50);
      v.obnoveno = JSON.stringify(s.hra?.vlastnik) === vlastnici;
      // Otázka „na mapě“ (krajské město) jde sestavit u všech krajů (i u Středočeského – úřad má v Praze).
      const mapove = await Promise.all(s.hra.uzemi.map((id) => s.sestavOtazku(id, 'mapa', true)));
      v.mapova = mapove.every((o) => o?.mapa && o.cil && o.tolerance);
      // Náhodné události (E011): se zapnutou volbou a „náhodou“ 0 padne štěstí – hvězda navíc a zápis do „Co se stalo“.
      s.hra.udalosti = true;
      s.nahoda = () => 0;
      const naTahu = s.hra.hraci[s.hra.naTahu];
      const hvezdyPred = naTahu.hvezdy;
      s.zacniTah();
      for (const t of s.casovace) clearTimeout(t);
      s.casovace = [];
      v.udalost = /Štěstí/.test(s.hra.log.at(-1)?.text || '') && naTahu.hvezdy === hvezdyPred + 1;
      s.hra.udalosti = false;
      s.nahoda = null;
      // Náhled „Co získáš“ (B049): s volbou se po klepnutí na území nejdřív ukáže, komu patří a co přinese;
      // „Vybrat jiné“ vrátí tah bez útoku.
      s.hra.nahled = true;
      const hracNahledu = s.hra.hraci[s.hra.naTahu];
      const cilNahledu = s.moznosti(hracNahledu)[0];
      if (cilNahledu) {
        s.nahled(hracNahledu, cilNahledu);
        v.nahled = document.querySelector('#souboj .souboj-nahled')?.textContent || '';
        document.querySelector('#souboj .souboj-nahled-ne')?.click();
        for (const t of s.casovace) clearTimeout(t);
        s.casovace = [];
        v.nahledZpet = !document.querySelector('#souboj .souboj-nahled') && s.cil == null;
      }
      s.hra.nahled = false;
      // Konec hry, shrnutí a úklid mapy.
      s.hra.kolo = s.hra.kol;
      s.hra.naTahu = s.hra.hraci.length - 1;
      s.dalsiTah();
      v.konec = document.querySelector('#souboj h2')?.textContent;
      v.shrnuti = !!document.querySelector('#souboj .souboj-shrnuti');
      v.graf = document.querySelectorAll('#souboj .souboj-graf polyline').length;
      v.historie = s.hra.historie?.length || 0;
      v.nauceno = document.querySelectorAll('#souboj .souboj-nauceno li, #souboj .souboj-zlepseni li').length;
      v.odveta = [...document.querySelectorAll('#souboj button')].some((b) => /Odveta/.test(b.textContent));
      s.zavri({ ulozit: false });
      v.uklizeno = document.querySelector('#souboj').hidden && window.globus.map.getLayoutProperty('souboj-kraje', 'visibility') === 'none'
        && !document.querySelector('#hledat').disabled && !localStorage.getItem('globus-souboj-hra');
      return v;
    });
    ocekavej(souboj.n.navod && souboj.n.navodVidel, `souboj: ukázka pravidel před první hrou (${JSON.stringify(souboj.n)})`);
    ocekavej(souboj.n.rychle === 3 && souboj.n.mapy === 7 && souboj.n.pridano === 3 && souboj.n.odebrano === 2 && souboj.n.otevrene && souboj.n.zacatecnik,
      `souboj: nastavení – rychlý start, mapy, přidat a odebrat hráče (${JSON.stringify(souboj.n)})`);
    ocekavej(souboj.hracu === 2 && souboj.hradu === 2 && souboj.uzemi === 14, `souboj: 14 krajů, dva hráči s hlavním městem (${JSON.stringify(souboj)})`);
    ocekavej(souboj.ziskal && souboj.vysvetleni && (souboj.zolik === undefined || souboj.zolik === 2), `souboj: zisk území, vysvětlení a polovička (${JSON.stringify(souboj)})`);
    ocekavej(souboj.obsazeno >= 1 && souboj.znaky === souboj.obsazeno && souboj.znakyPo === 0, `souboj: znaky hráčů pro barvoslepé (${JSON.stringify(souboj)})`);
    ocekavej(souboj.udalost, `souboj: náhodná událost štěstí (${JSON.stringify(souboj)})`);
    ocekavej(/(Zaútočit na|Obsadit) .+\?.*Získáš: /.test(souboj.nahled || '') && souboj.nahledZpet, `souboj: náhled Co získáš (${JSON.stringify(souboj)})`);
    ocekavej(/braň/.test(souboj.obrana || '') && souboj.ulozeno && souboj.obnoveno && souboj.mapova && souboj.staryFormat && souboj.ctyri === 4 && souboj.poSmazani === 't1,t3,t4',
      `souboj: obrana počítače, uložení a pokračování, víc rozehraných her, otázka na mapě (${JSON.stringify(souboj)})`);
    ocekavej(/Vyhrává|Remíza/.test(souboj.konec || '') && souboj.shrnuti && souboj.odveta && souboj.uklizeno && souboj.graf === 2 && souboj.historie >= 2 && souboj.nauceno >= 1,
      `souboj: konec se shrnutím, grafem území, tím, co ses dozvěděl, odvetou a úklid (${JSON.stringify(souboj)})`);

    krok('Souboj o mapu: výběr druhů otázek');
    // Česko pro nejmenší (E003): předvolba „Pro malé“ nechá jen krajská města a otázky na mapě.
    const malyCesko = await page.evaluate(() => {
      const s = window.globus.souboj;
      const predtim = s.nastaveni.druhy?.cesko ?? null;
      Object.assign(s.nastaveni, { mapa: 'cesko' });
      s.otevri();
      const vyber = document.querySelector('#souboj .souboj-druhy-vyber');
      vyber.open = true;
      [...vyber.querySelectorAll('button')].find((b) => /Pro malé/.test(b.textContent))?.click();
      const druhy = [...(s.nastaveni.druhy?.cesko || [])];
      const souhrn = document.querySelector('#souboj .souboj-druhy-vyber summary')?.textContent || '';
      s.nastaveni.druhy.cesko = predtim;
      s.zavri({ ulozit: false });
      return { druhy: druhy.join(','), souhrn };
    });
    ocekavej(malyCesko.druhy === 'mesto,mapa', `souboj: Česko pro malé (${JSON.stringify(malyCesko)})`);
    // Moje území (B050): tlačítko přiblíží všechna území hráče na tahu (fitBounds kolem jejich bodů).
    const mojeUzemi = await page.evaluate(async () => {
      const s = window.globus.souboj;
      Object.assign(s.nastaveni, { mapa: 'cesko', delka: 'kratka', hlavni: 'nahodne', tempo: 'rucne',
        mista: [{ typ: 'clovek', jmeno: '', avatar: '🦁', lehci: false }, { typ: 'pc' }, { typ: 'nikdo' }, { typ: 'nikdo' }] });
      s.otevri();
      await s.start({ zacinal: 0 });
      const hra = s.hra;
      const moje = hra.uzemi.filter((id) => hra.vlastnik[id] === 0);
      const m = window.globus.map;
      const puvodni = m.fitBounds;
      let volani = null;
      m.fitBounds = (b, o) => { volani = { b, o }; return m; };
      s.zacniTah();
      document.querySelector('#souboj .souboj-moje')?.click();
      m.fitBounds = puvodni;
      const body = moje.map((id) => hra.body[id]);
      const uvnitr = !!volani && body.every(([x, y]) => x >= volani.b[0][0] && x <= volani.b[1][0] && y >= volani.b[0][1] && y <= volani.b[1][1]);
      const cela = !!document.querySelector('#souboj .souboj-cela');
      s.zavri({ ulozit: false });
      return { moje: moje.length, volani: !!volani, uvnitr, cela };
    });
    ocekavej(mojeUzemi.moje >= 1 && mojeUzemi.volani && mojeUzemi.uvnitr && mojeUzemi.cela, `souboj: moje území (${JSON.stringify(mojeUzemi)})`);
    const druhy = await page.evaluate(async () => {
      const s = window.globus.souboj;
      Object.assign(s.nastaveni, { mapa: 'evropa', hlavni: 'nahodne', mista: [{ typ: 'clovek', jmeno: '', avatar: '🦁', lehci: false }, { typ: 'pc' }, { typ: 'nikdo' }, { typ: 'nikdo' }] });
      s.otevri();
      const vyber = document.querySelector('#souboj .souboj-druhy-vyber');
      vyber.open = true;
      // Předvolba „Pro malé“ (na mapě Evropy bez světadílů = 4 druhy otázek i se zvířaty); pak zpět na jen vlajky.
      [...vyber.querySelectorAll('button')].find((b) => /Pro malé/.test(b.textContent)).click();
      const predvolba = document.querySelector('#souboj .souboj-druhy-vyber summary')?.textContent || '';
      const vyberP = document.querySelector('#souboj .souboj-druhy-vyber');
      vyberP.open = true;
      [...vyberP.querySelectorAll('button')].find((b) => /Jen vlajky/.test(b.textContent)).click();
      const souhrn = document.querySelector('#souboj .souboj-druhy-vyber summary')?.textContent || '';
      await s.start({ zacinal: 0 });
      const otazky = [];
      for (const id of s.hra.uzemi.slice(0, 6)) otazky.push((await s.sestavOtazku(id, null, true, s.hra.hraci[0]))?.druh);
      // Obrana území, kde už vlajková otázka padla: zase vlajka (dřív záložní „Na kterém světadílu leží…“).
      const hra = s.hra;
      const uzemi = hra.uzemi.find((id) => s.api.info()[id]?.iso2);
      const obrana = [];
      for (let k = 0; k < 3; k++) {
        s.otazkaTed = null;
        s.utok = { id: uzemi, utocnik: hra.hraci[1], obrance: hra.hraci[0] };
        await s.otazka(hra.hraci[0], 'obrana');
        obrana.push(s.otazkaTed?.druh);
      }
      // Herní režim na počítači: z hlavičky jen řádek s logem, panel otázky začíná výš (MacBook Air bez rolování).
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const panel = document.getElementById('souboj');
      const rozlozeni = { hledani: getComputedStyle(document.querySelector('.hlavicka .hledani')).display, nahore: Math.round(panel.getBoundingClientRect().top),
        roluje: panel.scrollHeight > panel.clientHeight + 2 };
      // 🔊 u možností (kromě vlajek): klepnutí jen čte, neodpoví.
      hra.druhy = ['mesto'];
      s.otazkaTed = null;
      s.utok = { id: uzemi, utocnik: hra.hraci[0], obrance: null };
      await s.otazka(hra.hraci[0], 'volne');
      const reproduktory = panel.querySelectorAll('.moznost-obal .moznost-hlas');
      reproduktory[0]?.click();
      const hlas = { moznosti: panel.querySelectorAll('.kviz-moznost').length, reproduktory: reproduktory.length, odpovezeno: !!panel.querySelector('.kviz-moznost.ok, .kviz-moznost:disabled') };
      s.zavri({ ulozit: false });
      s.otevri();
      const vyber2 = document.querySelector('#souboj .souboj-druhy-vyber');
      vyber2.open = true;
      [...vyber2.querySelectorAll('button')].find((b) => /Všechny/.test(b.textContent)).click();
      const vse = document.querySelector('#souboj .souboj-druhy-vyber summary')?.textContent || '';
      s.zavri({ ulozit: false });
      const hledaniPotom = getComputedStyle(document.querySelector('.hlavicka .hledani')).display;
      return { souhrn, otazky, vse, obrana, rozlozeni, hlas, hledaniPotom, predvolba };
    });
    ocekavej(/4 z\s\d+ druhů/.test(druhy.predvolba), `Souboj: předvolba Pro malé (${druhy.predvolba})`);
    ocekavej(/jen vlajky/.test(druhy.souhrn) && druhy.otazky.length && druhy.otazky.every((d) => d === 'vlajka') && /všechny/.test(druhy.vse),
      `souboj: jen vlajky → jen otázky na vlajky, pak zase všechny druhy (${JSON.stringify(druhy)})`);
    ocekavej(druhy.obrana.join() === 'vlajka,vlajka,vlajka', `souboj: jen vlajky i při obraně už použitého území (${JSON.stringify(druhy.obrana)})`);
    // Souboj o mapu (K118): „Které zvíře žije ve státě…?“ – správně zvíře, které ve státě žije, špatně zvířata jiných států.
    const zvireSouboj = await page.evaluate(async () => {
      const s = window.globus.souboj;
      Object.assign(s.nastaveni, { mapa: 'afrika', hlavni: 'nahodne', mista: [{ typ: 'clovek', jmeno: '', avatar: '🦁', lehci: false }, { typ: 'pc' }, { typ: 'nikdo' }, { typ: 'nikdo' }] });
      s.otevri();
      await s.start({ zacinal: 0 });
      const mapa = await s.zvirataStatu();
      const id = s.hra.uzemi.find((x) => mapa.get(x)?.length);
      const o = id ? await s.otazkaStatu(id, 'zvire', s.hra.hraci[0], true) : null;
      const tady = (mapa.get(id) || []).map((z) => `${z.ikona} ${z.name}`);
      s.zavri({ ulozit: false });
      return { id, statu: mapa.size, druh: o?.druh, text: o?.text, moznosti: o?.moznosti, spravna: o?.moznosti?.[o.spravne], tady };
    });
    ocekavej(zvireSouboj.druh === 'zvire' && /Které zvíře žije ve státě/.test(zvireSouboj.text) && zvireSouboj.moznosti?.length >= 3 && zvireSouboj.tady.includes(zvireSouboj.spravna)
      && zvireSouboj.moznosti.filter((m) => zvireSouboj.tady.includes(m)).length === 1 && zvireSouboj.statu >= 50, `souboj: otázka o zvířeti státu (${JSON.stringify(zvireSouboj)})`);
    ocekavej(druhy.rozlozeni.hledani === 'none' && druhy.rozlozeni.nahore < 150 && !druhy.rozlozeni.roluje && druhy.hledaniPotom !== 'none',
      `souboj: na počítači panel hned pod logem a otázka bez rolování (${JSON.stringify(druhy.rozlozeni)}, potom ${druhy.hledaniPotom})`);
    ocekavej(druhy.hlas.moznosti >= 2 && druhy.hlas.reproduktory === druhy.hlas.moznosti && !druhy.hlas.odpovezeno,
      `souboj: 🔊 u každé možnosti a klepnutí na něj neodpoví (${JSON.stringify(druhy.hlas)})`);

    krok('nápověda a kalendář svátků');
    await spust('napoveda');
    await page.waitForSelector('#napoveda[open] .napoveda-polozka', { timeout: 30_000 });
    ocekavej((await page.$$('#napoveda .napoveda-polozka')).length >= 20, 'nápověda vypíše, co všechno jde dělat');
    // Hledání v nápovědě: „radi“ najde rádia, nesmysl nic, „pismo“ nechá nastavení; prázdné vrátí vše.
    const hledaniNap = await page.evaluate(() => {
      const d = document.getElementById('napoveda');
      const pole = d.querySelector('.napoveda-hledat');
      const hledej = (q) => { pole.value = q; pole.dispatchEvent(new Event('input')); };
      const viditelne = () => [...d.querySelectorAll('.napoveda-polozka')].filter((li) => li.offsetParent).map((li) => li.querySelector('strong').textContent);
      hledej('radi');
      const v = { radia: viditelne() };
      hledej('xyzxyz');
      v.nic = !d.querySelector('.napoveda-nic').hidden && viditelne().length === 0;
      hledej('pismo');
      v.nastaveni = !!d.querySelector('.napoveda-nastaveni')?.offsetParent;
      hledej('');
      v.vse = viditelne().length;
      v.obsah = d.querySelectorAll('.napoveda-obsah .stitek').length;
      // Rychlé velikosti písma A / A+ / A++ u posuvníku.
      const volby = [...d.querySelectorAll('.napoveda-pismo-volby button')];
      volby[2]?.click();
      v.pismo = [getComputedStyle(document.documentElement).getPropertyValue('--pismo').trim(), d.querySelector('.napoveda-pismo input[type=range]')?.value];
      volby[0]?.click();
      v.pismoZpet = getComputedStyle(document.documentElement).getPropertyValue('--pismo').trim();
      return v;
    });
    ocekavej(hledaniNap.radia.length >= 1 && hledaniNap.radia.length < 15 && hledaniNap.radia.some((n) => /rádi/i.test(n)) && hledaniNap.nic && hledaniNap.nastaveni && hledaniNap.vse >= 20 && hledaniNap.obsah >= 5
      && hledaniNap.pismo[0] === '1.5' && hledaniNap.pismo[1] === '1.5' && hledaniNap.pismoZpet === '1',
      `hledání v nápovědě (${JSON.stringify(hledaniNap)})`);
    // Hledání v nápovědě najde i dlaždice nabídky (K265) – „gejzír“ → řádek s „Vyzkoušet“ (kvíz a kartičky s gejzíry);
    // každá jednou – dřívější oddíl „🚀 V Objevuj“ je ukazoval podruhé.
    const napovedaObjevuj = await page.evaluate(async () => {
      const d = document.getElementById('napoveda');
      const pole = d.querySelector('.napoveda-hledat');
      pole.value = 'gejzir';
      pole.dispatchEvent(new Event('input'));
      const radky = [...d.querySelectorAll('.napoveda-polozka:not([hidden])')].filter((li) => !li.closest('[hidden]'));
      const v = { radky: radky.map((li) => li.querySelector('strong')?.firstChild?.textContent || ''), vyzkouset: radky.filter((li) => [...li.querySelectorAll('button')].some((b) => /Vyzkoušet/.test(b.textContent))).length,
        dvojnik: d.querySelectorAll('.napoveda-objevuj').length };
      pole.value = '';
      pole.dispatchEvent(new Event('input'));
      return v;
    });
    ocekavej(napovedaObjevuj.radky.some((t) => /gejzír/i.test(t)) && napovedaObjevuj.vyzkouset >= 1 && napovedaObjevuj.dvojnik === 0
      && new Set(napovedaObjevuj.radky).size === napovedaObjevuj.radky.length, `nápověda najde i dlaždice nabídky, každou jednou (${JSON.stringify(napovedaObjevuj)})`);
    await page.evaluate(() => [...[...document.querySelectorAll('#napoveda .napoveda-polozka')].find((li) => li.textContent.includes('Kalendář svátků')).querySelectorAll('button')]
      .find((b) => /Vyzkoušet/.test(b.textContent)).click());
    await page.waitForSelector('#info:not([hidden]) .kalendar-mesic', { timeout: 30_000 });
    ocekavej((await page.$$('#info .kalendar-mesic')).length >= 8, 'kalendář svátků na celý rok');
    // Svátky do kalendáře (.ics): celodenní události na rok dopředu, řádky nejvýš 75 bajtů.
    const ics = await page.evaluate(async () => {
      const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
      const t = (await import(`/assets/kultura.js?v=${v}`)).icsSvatku();
      const enc = new TextEncoder();
      return { udalosti: (t.match(/BEGIN:VEVENT/g) || []).length, dlouhe: t.split('\r\n').filter((r) => enc.encode(r).length > 75).length,
        zacatek: t.startsWith('BEGIN:VCALENDAR'), datum: /DTSTART;VALUE=DATE:\d{8}/.test(t), tlacitko: !!document.querySelector('#info .svatky-ics') };
    });
    ocekavej(ics.udalosti >= 20 && ics.dlouhe === 0 && ics.zacatek && ics.datum && ics.tlacitko, `svátky do kalendáře (${JSON.stringify(ics)})`);
    // I se starší uloženou historií mají všechny tři domovy jen aktuální nabídku.
    const domovy = await page.evaluate(() => {
      const o = window.globus.ovladani;
      const klice = ['globus-objevuj-vyzkousene', 'globus-objevuj-oblibene', 'globus-objevuj-posledni'];
      const puvodni = klice.map((k) => localStorage.getItem(k));
      for (const k of klice) localStorage.removeItem(k);
      const otevri = (id) => {
        o.otevri(id, { fokus: false, naGlobu: true });
        return document.getElementById('list-telo');
      };
      const zacni = otevri('objevuj').querySelectorAll('[data-rychle="zacni"] .list-dlazdice').length;
      localStorage.setItem('globus-objevuj-vyzkousene', JSON.stringify(['kviz']));
      localStorage.setItem('globus-objevuj-posledni', JSON.stringify(['sopky', 'pexeso', 'pas']));
      const obsahy = ['objevuj', 'hraj', 'moje'].map((id) => {
        const telo = otevri(id);
        return {
          skupin: telo.querySelectorAll('.list-karta').length,
          historie: !!telo.querySelector('[data-rychle="naposledy"], [data-rychle="nove"], [data-rychle="zacni"]') || /Naposledy|🆕/.test(telo.innerText),
          podtitul: !!telo.querySelector('.list-karta small, .list-dlazdice small'),
        };
      });
      o.zavri();
      klice.forEach((k, i) => (puvodni[i] === null ? localStorage.removeItem(k) : localStorage.setItem(k, puvodni[i])));
      return { zacni, obsahy };
    });
    ocekavej(domovy.zacni === 3 && domovy.obsahy.every((d) => d.skupin > 0 && !d.historie && !d.podtitul),
      `nabídky pro nováčka a po používání (${JSON.stringify(domovy)})`);

    krok('kontrola dat (svátky, lekce, výpravy, jídla, jazyky, satelit, vlajky)');
    const nahledy = await page.evaluate(async () => {
      const v = new URL(document.querySelector('script[type=module]').src).search;
      const { ostrejsiNahled } = await import(`./assets/dom.js${v}`);
      const s = (orig) => ({ thumbnail: { source: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/F.jpg/330px-F.jpg?utm_source=x' }, originalimage: { width: orig } });
      return [ostrejsiNahled(s(4000), { dpr: 1, sirka: 1280 }), ostrejsiNahled(s(4000), { dpr: 2, sirka: 1024 }), ostrejsiNahled(s(700), { dpr: 2, sirka: 1024 }),
        ostrejsiNahled(s(400), { dpr: 2, sirka: 1024 }), ostrejsiNahled({}, {})].map((x) => (x ? x.match(/\/(\d+)px-F\.jpg(\?utm_source=x)?$/)?.slice(1).join('') || x : 'null'));
    });
    ocekavej(nahledy.join(',') === '500?utm_source=x,960?utm_source=x,500?utm_source=x,330?utm_source=x,null', `ostřejší náhledy fotek (${nahledy.join(', ')})`);
    // Autor a licence fotek z Commons (G087): jméno souboru z obou druhů odkazů, místní soubory Wikipedie ne, popisek s odkazem.
    const zdrojeFotek = await page.evaluate(async () => {
      const v = new URL(document.querySelector('script[type=module]').src).search;
      const { souborCommons, popisekFotky } = await import(`./assets/dom.js${v}`);
      return [souborCommons('https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/F_x.jpg/330px-F_x.jpg'),
        souborCommons('https://commons.wikimedia.org/wiki/Special:FilePath/Aapravasi%20Ghat%20Museum%2C%20Mauritius%20(41).jpg?width=640'),
        souborCommons('https://upload.wikimedia.org/wikipedia/cs/thumb/a/ab/X.jpg/330px-X.jpg'), popisekFotky('Aapravasi Ghat Museum, Mauritius (41).jpg').querySelector('a').href];
    });
    ocekavej(zdrojeFotek[0] === 'F_x.jpg' && zdrojeFotek[1] === 'Aapravasi Ghat Museum, Mauritius (41).jpg' && zdrojeFotek[2] === null
      && /commons\.wikimedia\.org\/wiki\/File:Aapravasi_Ghat_Museum/.test(zdrojeFotek[3]), `zdroj fotek z Commons (${JSON.stringify(zdrojeFotek)})`);
    ocekavej(await page.evaluate(() => JSON.stringify(window.globus.map.getPaintProperty('mesta-body', 'circle-radius')).includes('"pop"')),
      'tečky velkých měst podle počtu obyvatel');
    // Data Česka (A067): žádná prázdná jména, obce uvnitř Česka se správným krajem a okresem (bez okresu jen Praha), žádné duplicity
    // (stejné jméno smí mít jen opravdu různá místa – obce v jednom okrese odliší odkaz na Wikipedii, řeky taky).
    {
      const json = (f) => JSON.parse(fs.readFileSync(`data/${f}`, 'utf8'));
      const chyby = [];
      const o = json('cesko_obce.json');
      for (const [n, lon, lat, , kraj, okres] of o.obce) {
        if (!n || !(lon >= 12 && lon <= 18.9 && lat >= 48.5 && lat <= 51.1) || !o.kraje[kraj] || (okres === -1 ? o.kraje[kraj][0] !== 'CZ-10' : !o.okresy[okres])) chyby.push(`obec ${n || '?'}`);
      }
      const klicObce = (x) => `${x[0]}|${x[5]}|${x[7] || ''}`;
      const obce = o.obce.map(klicObce);
      chyby.push(...obce.filter((k, i) => obce.indexOf(k) !== i).map((k) => `obec dvakrát ${k}`));
      for (const [f, min] of [['cesko_kraje.json', 14], ['cesko_reky.json', 40], ['cesko_mesta.json', 50], ['cesko_pohori.json', 25]]) {
        const p = json(f).features.map((x) => x.properties);
        if (p.length < min) chyby.push(`${f}: jen ${p.length}`);
        if (p.some((x) => !x.name)) chyby.push(`${f}: prázdné jméno`);
        const k = p.map((x) => `${x.name}|${x.wiki || ''}`);
        chyby.push(...k.filter((x, i) => k.indexOf(x) !== i).map((x) => `${f}: dvakrát ${x}`));
      }
      ocekavej(o.obce.length > 6000 && chyby.length === 0, `data Česka bez prázdných jmen a duplicit (${o.obce.length} obcí; ${chyby.slice(0, 5).join(', ')})`);
    }
    // Vynálezy (F059): aspoň 36, každý s rokem (nebo stoletím) v podtitulku a s odkazem na Wikipedii.
    {
      const zdroj = fs.readFileSync('assets/body-vrstvy.js', 'utf8');
      const od = zdroj.indexOf('vynalezy: {');
      const radky = zdroj.slice(od, zdroj.indexOf('\n    ],', od)).split('\n').filter((r) => /^\s+\['/.test(r));
      const bezRoku = radky.filter((r) => !/'[^']*\d[^']*'\],?\s*$/.test(r));
      ocekavej(radky.length >= 36 && !bezRoku.length, `vynálezy: ${radky.length}, bez roku: ${bezRoku.length}`);
    }
    // Památky UNESCO: i ty s ID „…rev“ nebo „…quater“ (upravené hranice) – olomoucký sloup, opera v Sydney, Florencie.
    {
      const u = JSON.parse(fs.readFileSync('data/unesco.json', 'utf8')).features.map((f) => f.properties);
      const ma = (n) => u.some((p) => p.name.includes(n));
      ocekavej(u.length >= 1250 && ma('Sloup Nejsvětější Trojice') && ma('opery v Sydney') && ma('Florencie'), `památky UNESCO (${u.length}; Olomouc, Sydney, Florencie)`);
    }
    // Náhledy map ke stažení (A006): WebP, všechny soubory existují.
    {
      const k = JSON.parse(fs.readFileSync('mapy/katalog.json', 'utf8'));
      const mapy = k.oblasti.flatMap((o) => o.mapy);
      const spatne = mapy.flatMap((m) => [m.nahled, m.nahled_velky]).filter((f) => !/\.webp$/.test(f) || !fs.existsSync(f));
      ocekavej(mapy.length >= 40 && !spatne.length, `náhledy map jako WebP (${mapy.length} map, chybí/špatně: ${spatne.slice(0, 3).join(', ')})`);
    }
    // Historické země (H083): tři země, dohromady rozloha Česka, každá blízko oficiální rozloze (hranice po obcích).
    {
      const z = Object.fromEntries(JSON.parse(fs.readFileSync('data/cesko_zeme.json', 'utf8')).features.filter((f) => f.properties.km2).map((f) => [f.properties.id, f.properties.km2]));
      const oficialne = { cechy: 52065, morava: 22349, slezsko: 4450 };
      const spatne = Object.entries(oficialne).filter(([id, km2]) => !(Math.abs((z[id] || 0) - km2) / km2 < 0.1)).map(([id]) => `${id} ${z[id]}`);
      ocekavej(Object.keys(z).length === 3 && !spatne.length, `historické země: rozlohy (${spatne.join(', ')})`);
    }
    // Okresy (H005): 76 okresů a Praha, každý s kódem staré SPZ a písmenem kraje; dohromady rozloha Česka.
    {
      const o = JSON.parse(fs.readFileSync('data/cesko_okresy.json', 'utf8')).features.filter((f) => f.properties.km2);
      const bez = o.filter((f) => !/^[A-Z]{1,2}( · [A-Z]{2})*$/.test(f.properties.spz) || !/^[A-Z]$/.test(f.properties.pk)).map((f) => f.properties.n);
      const km2 = o.reduce((a, f) => a + f.properties.km2, 0);
      ocekavej(o.length === 77 && !bez.length && Math.abs(km2 - 78871) < 400, `okresy: ${o.length}, bez SPZ: ${bez.join(', ')}, rozloha ${km2} km²`);
    }
    // Hrát znovu (B095): v hrách a kvízech vždy stejné tlačítko „↺ Hrát znovu“.
    {
      const jine = fs.readdirSync('assets').filter((f) => f.endsWith('.js')).flatMap((f) => [...fs.readFileSync(`assets/${f}`, 'utf8').matchAll(/\}, '([^']*Hrát znovu[^']*)'\)/g)]
        .map((m) => m[1]).filter((t) => t !== '↺ Hrát znovu').map((t) => `${f}: ${t}`));
      ocekavej(!jine.length, `tlačítko Hrát znovu všude stejně (${jine.join(', ')})`);
    }
    // Zvuky zvířat (G045): aspoň 35 nahrávek s MP3 a stránkou souboru; zvířata mimo mapu mají jméno a ikonu.
    {
      const zv = Object.entries(JSON.parse(fs.readFileSync('data/zvuky.json', 'utf8')));
      const spatne = zv.filter(([, v]) => !/\.mp3$/.test(v.mp3) || !/commons\.wikimedia\.org\/wiki\/File:/.test(v.stranka) || ('n' in v && !(v.n && v.i))).map(([k]) => k);
      ocekavej(zv.length >= 35 && !spatne.length, `zvuky zvířat (${zv.length}, neúplné: ${spatne.join(', ')})`);
    }
    // Nejrušnější letiště (G057): každé s kódem a počtem cestujících, žádné dvakrát (Atlanta je v ručním seznamu).
    {
      const t = fs.readFileSync('assets/letiste-data.js', 'utf8');
      const radky = t.split('\n').filter((r) => r.startsWith('  ['));
      const kody = radky.map((r) => /kód ([A-Z]{3})"\]/.exec(r)?.[1]);
      ocekavej(radky.length >= 40 && kody.every(Boolean) && new Set(kody).size === kody.length && !kody.includes('ATL') && radky.every((r) => /milionů cestujících/.test(r)),
        `nejrušnější letiště (${radky.length}, kódy ${kody.slice(0, 5).join(',')}…)`);
    }
    // První výstupy (G031): slavné hory mají v datech rok a kdo první stál na vrcholu.
    {
      const vrcholy = JSON.parse(fs.readFileSync('data/priroda_popisky.json', 'utf8')).features.map((f) => f.properties).filter((p) => p.vrstva === 'vrchol');
      const pv = vrcholy.filter((p) => p.pv);
      const everest = vrcholy.find((p) => p.name === 'Mount Everest')?.pv || '';
      ocekavej(pv.length >= 25 && /^1953 /.test(everest), `první výstupy na hory (${pv.length}, Everest: ${everest})`);
    }
    // Náhledy z Wikimedie jen ve standardních šířkách – jiné (480, 640…) vrací chybu 400 a fotka se nenačte.
    {
      const povolene = new Set([60, 120, 250, 330, 500, 960, 1280, 1920]);
      const spatne = fs.readdirSync('assets').filter((f) => f.endsWith('.js')).flatMap((f) => [...fs.readFileSync(`assets/${f}`, 'utf8').matchAll(/['"`]\/(\d+)px-/g)]
        .map((m) => Number(m[1])).filter((w) => !povolene.has(w)).map((w) => `${f}: ${w}px`));
      ocekavej(!spatne.length, `náhledy z Wikimedie ve standardních šířkách (${spatne.join(', ')})`);
    }
    // Znaky obcí (H006): data pro největší obce a karta Brna se znakem z Commons.
    {
      const znaky = JSON.parse(fs.readFileSync('data/znaky_obci.json', 'utf8')).znaky;
      ocekavej(Object.keys(znaky).length >= 150 && /\.(svg|png|jpg)$/i.test(znaky.Brno || ''), `znaky obcí: ${Object.keys(znaky).length}, Brno: ${znaky.Brno}`);
      const znakBrna = await page.evaluate(async () => {
        window.globus.ukazMisto({ name: 'Brno', typ: 'cz_kraj_mesto', wiki: 'Brno', pop: 400000 }, [16.608, 49.195]);
        for (let i = 0; i < 60 && !document.querySelector('#info:not([hidden]) .obec-znak'); i++) await new Promise((r) => setTimeout(r, 100));
        return document.querySelector('#info .obec-znak')?.getAttribute('src') || '';
      });
      ocekavej(/Special:FilePath\/Brno/.test(znakBrna), `karta Brna se znakem (${znakBrna})`);
    }
    // Kód (A031): v objektu AKCE v app.js žádný klíč dvakrát (druhý by tiše přepsal první).
    {
      const zdroj = fs.readFileSync('assets/app.js', 'utf8');
      const od = zdroj.indexOf('const AKCE = {');
      const klice = [...zdroj.slice(od, zdroj.indexOf('\n};', od)).matchAll(/^ {2}([a-zA-Z_]\w*): /gm)].map((m) => m[1]);
      const dvakrat = klice.filter((k, i) => klice.indexOf(k) !== i);
      ocekavej(klice.length > 150 && dvakrat.length === 0, `AKCE bez duplicitních klíčů (${klice.length} klíčů, dvakrát: ${dvakrat.join(', ')})`);
      // Stejně tak seznamy poznámek u států (druhý klíč by tiše přepsal první – stalo se u Palau).
      for (const nazev of ['POZNAMKY_HLAVNI', 'POZNAMKY_UZEMI']) {
        const od2 = zdroj.indexOf(`const ${nazev} = {`);
        const k2 = [...zdroj.slice(od2, zdroj.indexOf('\n};', od2)).matchAll(/^ {2}([A-Z]{3}): /gm)].map((m) => m[1]);
        const dvakrat2 = k2.filter((k, i) => k2.indexOf(k) !== i);
        ocekavej(k2.length > 3 && !dvakrat2.length, `${nazev} bez duplicitních klíčů (${k2.length}, dvakrát: ${dvakrat2.join(', ')})`);
      }
    }
    const kontrola = await page.evaluate(async () => {
      const v = new URL(document.querySelector('script[type=module]').src).search;
      const [{ SVATKY, datumSvatku }, { LEKCE }, { VYPRAVY }, { JAZYKY, SATELIT_MISTA }, { ZAJIMAVOSTI_VLAJEK }] = await Promise.all(
        ['kultura', 'skola', 'vypravy', 'kvizdata', 'vlajky'].map((m) => import(`./assets/${m}.js${v}`)));
      const info = window.globus.pas.api.info();
      const jidla = await (await fetch(`data/jidla.json${v}`)).json();
      const chyby = [];
      // Obce a části obcí pro hledání (tools/build_obce.py).
      const obce = await (await fetch(`data/cesko_obce.json${v}`)).json();
      const casti = await (await fetch(`data/cesko_casti.json${v}`)).json();
      if (obce.obce.length < 6000 || !obce.obce.some((o) => o[0] === 'Čelákovice')) chyby.push(`obcí je jen ${obce.obce.length} (nebo chybí Čelákovice)`);
      if (obce.okresy.length < 70) chyby.push(`okresů je jen ${obce.okresy.length}`);
      if (casti.casti.length < 8000 || casti.casti.some((c) => !obce.obce[c[3]])) chyby.push(`části obcí: ${casti.casti.length} nebo odkaz na neznámou obec`);
      const rok = new Date().getFullYear();
      // Svátky podle měsíčního kalendáře mají tabulku let – rok dopředu musí být doplněný.
      for (const s of SVATKY) for (const r of [rok, rok + 1]) if (!datumSvatku(s, r)) chyby.push(`svátek ${s.id} nemá datum na rok ${r} – doplň tabulku v assets/kultura.js`);
      // Významné dny (G064): aspoň 80 svátků a dnů, Den otců 2026 = třetí červnová neděle (21. 6.), id bez opakování.
      if (SVATKY.length < 80) chyby.push(`svátků je jen ${SVATKY.length}`);
      const otcu = SVATKY.find((s) => s.id === 'den-otcu');
      if (!otcu || datumSvatku(otcu, 2026)?.getDate() !== 21 || datumSvatku(otcu, 2026)?.getMonth() !== 5) chyby.push('Den otců 2026 není 21. června');
      if (new Set(SVATKY.map((s) => s.id)).size !== SVATKY.length) chyby.push('svátky: opakované id');
      for (const s of SVATKY) for (const id of s.staty || []) if (!info[id]) chyby.push(`svátek ${s.id}: neznámý stát ${id}`);
      for (const l of LEKCE) {
        for (const [otazka, spravne, ...spatne] of l.otazky) {
          if (!spatne.length || spatne.includes(spravne) || new Set(spatne).size !== spatne.length) chyby.push(`lekce ${l.id}: otázka „${otazka}“`);
        }
        for (const z of l.zastavky) {
          if (!z.text || !z.pohled?.center || z.pohled.zoom == null) chyby.push(`lekce ${l.id}: zastávka ${z.nadpis}`);
          for (const id of z.staty || []) if (!info[id]) chyby.push(`lekce ${l.id}: neznámý stát ${id}`);
          for (const id of z.vrstvy || []) if (!document.getElementById(`vrstva-${id}`)) chyby.push(`lekce ${l.id}: neznámá vrstva ${id}`);
        }
      }
      // Každý stát má české jméno, hlavní město (Nauru úřední nemá) a vlajku.
      for (const [id, s] of Object.entries(info)) {
        if (!s.stat) continue;
        if (!s.name || s.name === id || /^[A-Z]{3}$/.test(s.name)) chyby.push(`stát ${id}: bez českého jména`);
        if (!s.iso2) chyby.push(`stát ${id}: bez vlajky`);
        if (!s.mesta?.[0] && id !== 'NRU') chyby.push(`stát ${id}: bez hlavního města`);
      }
      for (const vy of VYPRAVY) {
        for (const id of [...(vy.vrstvy || []), ...vy.kroky.flatMap((k) => k.vrstvy || [])]) if (!document.getElementById(`vrstva-${id}`)) chyby.push(`výprava ${vy.id}: neznámá vrstva ${id}`);
        for (const k of vy.kroky) {
          const [x, y] = k.bod || [];
          if (!(Math.abs(x) <= 180 && Math.abs(y) <= 90) || !(k.zoom >= 0 && k.zoom <= 18) || !k.text) chyby.push(`výprava ${vy.id}: zastávka ${k.nadpis}`);
        }
      }
      // Nové výpravy po Česku (K134, K135, K137): osm zastávek ve střední Evropě (Greenways končí ve Vídni).
      for (const id of ['labska-stezka', 'greenways', 'ceske-zeme']) {
        const vy = VYPRAVY.find((x) => x.id === id);
        if (!vy || vy.kroky.length !== 8 || !vy.kroky.every((k) => k.bod[0] > 12 && k.bod[0] < 19 && k.bod[1] > 48 && k.bod[1] < 51.1 && k.wiki)) chyby.push(`výprava ${id}`);
      }
      // Okresní města (K159): 72 teček ve vrstvě Okresy (Praha, Brno a Plzeň jednou), vrstva na mapě.
      const okresyData = await fetch(`data/cesko_okresy.json${v}`).then((r) => r.json());
      const mestaOkresu = okresyData.features.filter((f) => f.properties.vrstva === 'mesto');
      if (mestaOkresu.length !== 72 || !mestaOkresu.some((f) => f.properties.n === 'Frýdek-Místek') || !window.globus.map.getLayer('okresy-mesta')) chyby.push('okresní města');
      for (const f of jidla.features) if (!info[f.properties.id] || !f.properties.wiki || !f.properties.n) chyby.push(`jídlo ${f.properties.n} (${f.properties.id})`);
      for (const [id, , taky = []] of JAZYKY) for (const x of [id, ...taky]) if (!info[x]) chyby.push(`jazyk: neznámý stát ${x}`);
      for (const m of SATELIT_MISTA) if (!info[m.stat] || !(Math.abs(m.bod[0]) <= 180 && Math.abs(m.bod[1]) <= 90)) chyby.push(`satelit: ${m.nazev}`);
      for (const id of Object.keys(ZAJIMAVOSTI_VLAJEK)) if (!info[id]) chyby.push(`vlajka: neznámý stát ${id}`);
      const { ZAJIMAVOSTI, NAZVY } = await import(`./assets/zajimavosti.js${v}`);
      for (const k of Object.keys(ZAJIMAVOSTI)) if (!NAZVY[k] || ZAJIMAVOSTI[k].length < 5) chyby.push(`zajímavosti: skupina ${k}`);
      if ((ZAJIMAVOSTI.cesko || []).length < 20) chyby.push('zajímavosti: Česko má mít aspoň 20');
      if ((ZAJIMAVOSTI.zvirata || []).length + (ZAJIMAVOSTI.rostliny || []).length < 30 || (ZAJIMAVOSTI.mista || []).length < 20) chyby.push('zajímavosti: zvířata, rostliny a místa');
      const [tvary, minulost, kvizMinulosti] = await Promise.all(['rekordy_tvary', 'dejiny_staty', 'dejiny_kviz'].map((s) => fetch(`data/${s}.json${v}`).then((r) => r.json())));
      if (tvary.features.length < 12) chyby.push('rekordy_tvary.json: málo tvarů');
      if (!minulost.staty.CZE?.some((r) => r?.[0]?.[0] === 'Československo')) chyby.push('dejiny_staty.json: Česko bez Československa');
      if (kvizMinulosti.features.length < 40) chyby.push('dejiny_kviz.json: málo otázek');
      const souboj = await fetch(`data/souboj.json${v}`).then((r) => r.json());
      for (const [klic, m] of Object.entries(souboj.mapy)) {
        for (const id of m.uzemi) {
          if (!m.sousede[id]?.length) chyby.push(`souboj ${klic}: ${id} nemá souseda`);
          if (klic !== 'cesko' && !info[id]) chyby.push(`souboj ${klic}: neznámý stát ${id}`);
        }
      }
      for (const vy of VYPRAVY) for (const k of vy.kroky) if (k.planeta && !window.globus.planety && !k.dejiny) chyby.push(`výprava ${vy.id}: planeta bez glóbu`);
      return chyby;
    });
    ocekavej(!kontrola.length, `data jsou v pořádku:\n  ${kontrola.join('\n  ')}`);

    krok('kvalita: 30 karet států bez „undefined/NaN/null“, obrázky s popisem, odkazy ven s noopener');
    {
      const kvalita = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
        const info = window.globus.kviz.api.info();
        const ids = Object.keys(info).filter((id) => info[id].stat).sort();
        // Česko vždy – má v kartě vlastní řádky („stejně jako u nás“ chybí jen u něj).
        const vzorek = [...new Set(['CZE', ...ids.filter((_, i) => i % Math.max(1, Math.floor(ids.length / 30)) === 0).slice(0, 30)])];
        const spatne = [];
        for (const id of vzorek) {
          window.globus.ukazStat(id);
          await cekej(150);
          // „null“ i přilepené za slovem („🚗 vpravonull“ – DOM vypíše null jako text), ne ale uvnitř slova.
          const m = (document.querySelector('#info')?.textContent || '').match(/(undefined|NaN|\[object Object\]|null(?![a-zá-ž]))/);
          if (m) spatne.push(`${id}: ${m[1]}`);
        }
        document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click();
        return {
          pocet: vzorek.length, spatne,
          bezAlt: [...document.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt')).map((i) => `${i.className}|${i.src.slice(-40)}`).slice(0, 5),
          odkazy: [...document.querySelectorAll('a[target="_blank"]')].filter((a) => !/noopener/.test(a.rel)).map((a) => a.href).slice(0, 5),
        };
      });
      ocekavej(kvalita.pocet >= 25 && !kvalita.spatne.length, `karty států bez undefined/NaN/null (${JSON.stringify(kvalita.spatne)})`);
      ocekavej(!kvalita.bezAlt.length, `obrázky bez alt (${kvalita.bezAlt.join(', ')})`);
      ocekavej(!kvalita.odkazy.length, `odkazy ven bez rel=noopener (${kvalita.odkazy.join(', ')})`);
    }

    krok('ovládání: dok a List – tři domovy, ← zpět, Esc, Zpět v prohlížeči, stránka Bez internetu, karta zavře List');
    {
      // Výchozí stav: všechny domovy na úvodní stránce, List zavřený.
      await page.evaluate(() => {
        const o = window.globus.ovladani;
        for (const d of ['objevuj', 'hraj', 'moje']) { o.otevri(d, { fokus: false }); for (let i = 0; i < 20 && o.stranka !== d; i++) o.zpet(); }
        o.zavri();
        for (const d of document.querySelectorAll('dialog[open]')) d.close();
      });
      const stav = () => page.evaluate(() => {
        const l = document.getElementById('list');
        const tl = document.querySelector('.dok-tlacitko.aktivni');
        return { otevreno: !l.hidden, stranka: window.globus.ovladani.stranka, domov: l.dataset.domov, nadpis: document.getElementById('list-nadpis').textContent.trim(),
          zpet: !document.getElementById('list-zpet').hidden, aktivni: tl?.id || '', expanded: tl?.getAttribute('aria-expanded') || '' };
      });
      const kroky = [];
      await page.click('#hraj-tlacitko');
      kroky.push(['Hraj', await stav()]);
      await page.click('#list-telo .list-karta[data-stranka="skupina:kvizy"]');
      kroky.push(['Kvízy', await stav()]);
      const dlouheTema = page.locator('#list-telo [data-podskupina]:has(.list-vsechny, .list-mene)').first();
      const polozkyTematu = dlouheTema.locator('.list-dlazdice');
      const puvodniPocet = await polozkyTematu.count();
      await dlouheTema.locator('.list-vsechny').click();
      ocekavej(await polozkyTematu.count() > puvodniPocet && await polozkyTematu.nth(puvodniPocet).evaluate((b) => document.activeElement === b),
        'rozbalení kvízů zaměří první přidanou položku');
      await dlouheTema.locator('.list-mene').click();
      ocekavej(await polozkyTematu.count() === puvodniPocet && await dlouheTema.locator('.list-vsechny').evaluate((b) => document.activeElement === b),
        'zkrácení kvízů vrátí původní počet položek i fokus na tlačítko');
      const temata = page.locator('#list-telo .list-tema select');
      const pocetTemat = await temata.locator('option').count();
      await temata.selectOption('Česko');
      const jenCesko = await page.$$eval('#list-telo [data-podskupina]', (s) => s.length === 1 && s[0].dataset.podskupina === 'Česko' && !!s[0].querySelector('.list-dlazdice'));
      await page.click('#moje-tlacitko');
      kroky.push(['Moje', await stav()]);
      await page.click('#hraj-tlacitko');
      kroky.push(['Hraj znovu (kde jsem skončil)', await stav()]);
      const stejneTema = await temata.inputValue() === 'Česko';
      await page.click('#list-zpet');
      kroky.push(['← zpět', await stav()]);
      const fokusZpet = await page.evaluate(async () => {
        const karta = document.activeElement;
        window.globus.ovladani.obnov();
        await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
        return karta?.dataset.stranka === 'skupina:kvizy' && document.activeElement === karta && karta.isConnected;
      });
      await page.click('#list-telo .list-karta[data-stranka="skupina:hry"]');
      await page.keyboard.press('Escape');
      kroky.push(['Esc ze skupiny', await stav()]);
      await page.keyboard.press('Escape');
      kroky.push(['Esc z domova', await stav()]);
      await page.click('#objevuj-tlacitko');
      await page.click('#objevuj-tlacitko');
      kroky.push(['dvakrát Objevuj', await stav()]);
      const ocekavane = [
        ['Hraj', (x) => x.otevreno && x.stranka === 'hraj' && x.domov === 'hraj' && /Hraj/.test(x.nadpis) && !x.zpet && x.aktivni === 'hraj-tlacitko' && x.expanded === 'true'],
        ['Kvízy', (x) => x.stranka === 'skupina:kvizy' && /Kvízy/.test(x.nadpis) && x.zpet],
        ['Moje', (x) => x.stranka === 'moje' && x.domov === 'moje' && x.aktivni === 'moje-tlacitko'],
        ['Hraj znovu (kde jsem skončil)', (x) => x.stranka === 'skupina:kvizy'],
        ['← zpět', (x) => x.stranka === 'hraj'],
        ['Esc ze skupiny', (x) => x.otevreno && x.stranka === 'hraj'],
        ['Esc z domova', (x) => !x.otevreno && !x.aktivni],
        ['dvakrát Objevuj', (x) => !x.otevreno],
      ];
      const spatne = ocekavane.filter(([n, f], i) => kroky[i][0] !== n || !f(kroky[i][1])).map(([n]) => `${n}: ${JSON.stringify(kroky.find((k) => k[0] === n)?.[1])}`);
      ocekavej(!spatne.length && pocetTemat > 2 && jenCesko && stejneTema, `dok a List: domovy, stránky, ← a Esc (${spatne.join(' | ') || 'ok'}; výběr tématu kvízu ${jenCesko}, zachování při návratu ${stejneTema})`);
      ocekavej(fokusZpet, 'Návrat ze skupiny zaměří původní kartu a změna vrstev ji při otevřené nabídce nenahradí.');
      // Zpět v prohlížeči (Android, gesto): o stránku zpět jako Esc – glóbus neopustí.
      await page.click('#objevuj-tlacitko');
      const poznavani = page.locator('.list-volba[aria-controls="list-poznavani"]');
      const vrstvyMapy = page.locator('.list-volba[aria-controls="list-vrstvy"]');
      await poznavani.click();
      ocekavej(await page.locator('#list-poznavani').isVisible() && await page.locator('#list-vrstvy').isHidden(), 'Poznávej zobrazí témata');
      await vrstvyMapy.click();
      await page.click('#list-telo .list-karta[data-stranka="vrstvy:priroda"]');
      ocekavej(await page.evaluate(() => history.state?.globus === 'zpet'), 'po klepnutí je v historii záchytný záznam pro Zpět');
      await page.evaluate(() => history.back());
      await cekejNa(page, 'Zpět v prohlížeči: List o stránku zpět', () => window.globus.ovladani.stranka === 'objevuj', null, 10_000);
      ocekavej(await vrstvyMapy.getAttribute('aria-pressed') === 'true' && await page.locator('#list-vrstvy').isVisible()
        && await page.locator('#list-poznavani').isHidden(), 'Zpět z Přírody se vrátí na Vrstvy mapy');
      // Hned ještě jednou Zpět (bez dalšího klepnutí): List je pořád otevřený, takže se záznam obnovil – List se zavře.
      await cekejNa(page, 'po Zpět nový záchytný záznam (List je pořád otevřený)', () => history.state?.globus === 'zpet', null, 5_000);
      await page.evaluate(() => history.back());
      await cekejNa(page, 'druhé Zpět zavře List', () => !window.globus.ovladani.otevreny, null, 10_000);
      ocekavej(await page.evaluate(() => location.pathname === '/' && !!window.globus.map), 'Zpět v prohlížeči ani dvakrát neopustí glóbus');
      await page.evaluate(() => window.globus.ovladani.zavri());
      // Moje → Nastavení a pomoc → Bez internetu: stránka Listu, ← vede zpátky do Nastavení a pomoc.
      await page.click('#moje-tlacitko');
      await page.click('#list-telo .list-karta[data-stranka="skupina:nastaveni"]');
      await page.click('#list-telo .list-dlazdice[data-klic="offline"]');
      await cekejNa(page, 'stránka Bez internetu', () => window.globus.ovladani.stranka === 'vrstvy:offline', null, 10_000);
      const offline = await page.evaluate(() => ({ tlacitko: !!document.getElementById('offline-ulozit')?.offsetParent, domov: document.getElementById('list').dataset.domov,
        nadpis: document.getElementById('list-nadpis').textContent.trim(), dvojiNadpis: [...document.querySelectorAll('#list .offline > h3')].some((x) => x.offsetParent) }));
      await page.click('#list-zpet');
      offline.zpet = await page.evaluate(() => window.globus.ovladani.stranka);
      ocekavej(await page.evaluate(() => document.activeElement?.dataset.klic === 'offline'), 'Bez internetu vrací fokus na původní dlaždici v Nastavení.');
      ocekavej(offline.tlacitko && offline.domov === 'moje' && /Bez internetu/.test(offline.nadpis) && !offline.dvojiNadpis && offline.zpet === 'skupina:nastaveni',
        `Moje → Bez internetu a ← zpět (${JSON.stringify(offline)})`);
      // Vzhled mapy: podklad a pod ním přepínače s vlastním nadpisem.
      await page.evaluate(() => window.globus.ovladani.otevri('vrstvy:vzhled'));
      const vzhled = await page.evaluate(() => ({ podklad: !!document.getElementById('podklady')?.offsetParent,
        nadpisy: [...document.querySelectorAll('#vrstvy h3')].filter((x) => x.offsetParent).map((x) => x.textContent.trim()),
        staty: !!document.getElementById('vrstva-staty')?.closest('.prepinac')?.offsetParent, priroda: !!document.getElementById('vrstva-sopky')?.closest('.prepinac')?.offsetParent }));
      ocekavej(vzhled.podklad && vzhled.staty && !vzhled.priroda && vzhled.nadpisy.some((t) => /Podklad/i.test(t)) && vzhled.nadpisy.some((t) => /Názvy, čáry a\s3D/i.test(t)),
        `Vzhled mapy: podklad a přepínače (${JSON.stringify(vzhled)})`);
      // Karta státu (z mapy, z hledání) List zavře – nezakrývá ji.
      await page.evaluate(() => window.globus.ukazStat('FRA'));
      await cekejNa(page, 'karta zavře List', () => !document.getElementById('info').hidden && document.getElementById('list').hidden, null, 15_000);
      await page.evaluate(() => document.querySelector('#info .info-ovladani .zavrit')?.click());
    }

    krok('ovládání 2: hledání nad Listem, odjinud do svého domova, V = Na glóbu, klávesy pod Listem, Esc v hledání, ⭐ klávesnicí, poškozené oblíbené, ↺ Výchozí v Moje mapy, otáčení');
    {
      const domuVse = () => page.evaluate(() => {
        const o = window.globus.ovladani;
        for (const d of ['objevuj', 'hraj', 'moje']) { o.otevri(d, { fokus: false }); for (let i = 0; i < 20 && o.stranka !== d; i++) o.zpet(); }
        o.zavri();
      });
      await domuVse();
      // Výsledky hledání jsou nad otevřeným Listem: výsledek jde opravdu kliknout myší (Playwright ověří, že klik dopadne
      // na něj, ne na List).
      await page.click('#objevuj-tlacitko');
      await page.fill('#hledat', 'Francie');
      // Shodná část názvu je v <mark> – proto filtr podle celého textu názvu, ne :text-is.
      const francie = page.locator('#vysledky [role="option"]', { has: page.locator('.nazev', { hasText: /^Francie$/ }) }).first();
      await francie.waitFor({ timeout: 30_000 });
      await francie.click({ timeout: 10_000 });
      await cekejNa(page, 'výsledek hledání nad Listem jde kliknout (otevře kartu a List zavře)', () => !document.getElementById('info').hidden && document.getElementById('list').hidden, null, 15_000);
      await page.evaluate(() => { document.querySelector('#info .info-ovladani .zavrit')?.click(); document.getElementById('hledat').blur(); });

      // Stránka otevřená odjinud (hledání → Bez internetu) patří do svého domova, ne do toho, který je zrovna otevřený.
      const cizi = await page.evaluate(() => {
        const o = window.globus.ovladani;
        o.otevri('hraj', { fokus: false });
        window.globus.akce.offline();
        const r = { domov: o.domov, stranka: o.stranka };
        o.zpet();
        r.zpet = o.stranka;
        o.otevri('hraj', { fokus: false });
        r.hraj = o.stranka;
        o.zavri();
        return r;
      });
      ocekavej(cizi.domov === 'moje' && cizi.stranka === 'vrstvy:offline' && cizi.zpet === 'moje' && cizi.hraj === 'hraj', `Bez internetu z hledání ve svém domově (${JSON.stringify(cizi)})`);

      // V = Na glóbu: Objevuj od začátku (i když tam dítě naposledy skončilo ve Vesmíru) a Na glóbu je vidět.
      await page.evaluate(() => { const o = window.globus.ovladani; o.otevri('skupina:vesmir', { fokus: false }); o.zavri(); document.activeElement?.blur(); });
      await page.keyboard.press('v');
      const poV = await page.evaluate(() => {
        const s = document.querySelector('#list-telo [data-na-globu]')?.getBoundingClientRect();
        const l = document.querySelector('#list .list-obsah').getBoundingClientRect();
        return { stranka: window.globus.ovladani.stranka, naGlobu: !!s && s.top >= l.top - 2 && s.top < l.bottom - 40 };
      });
      ocekavej(poV.stranka === 'objevuj' && poV.naGlobu, `V otevře Objevuj na Na glóbu (${JSON.stringify(poV)})`);

      // Pod otevřeným Listem schovaný kvíz nedostane klávesy 1–4 (dítě by v neviditelném kvízu odpovídalo).
      const klavesy = await page.evaluate(() => {
        let dostal = 0;
        const spion = (e) => { if (e.key === '1') dostal += 1; };
        document.addEventListener('keydown', spion);
        document.activeElement?.blur();
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }));
        window.globus.ovladani.zavri();
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }));
        document.removeEventListener('keydown', spion);
        return dostal;
      });
      ocekavej(klavesy === 1, `klávesa 1 pod otevřeným Listem nepropadne (dostal ${klavesy}×, čekám 1× – až po zavření)`);

      // Esc v hledání: nejdřív zavře našeptávač, další Esc jde v Listu o stránku zpět.
      await page.evaluate(() => window.globus.ovladani.otevri('skupina:hry', { fokus: false }));
      await page.focus('#hledat');
      await page.waitForTimeout(300);
      const bylSeznam = await page.evaluate(() => !document.getElementById('vysledky').hidden);
      if (bylSeznam) await page.keyboard.press('Escape');
      const predEsc = await page.evaluate(() => ({ stranka: window.globus.ovladani.stranka, seznam: !document.getElementById('vysledky').hidden }));
      await page.keyboard.press('Escape');
      const poEsc = await page.evaluate(() => window.globus.ovladani.stranka);
      ocekavej(predEsc.stranka === 'skupina:hry' && !predEsc.seznam && poEsc === 'hraj', `Esc v hledání: našeptávač, pak List zpět (${JSON.stringify({ bylSeznam, predEsc, poEsc })})`);

      // ⭐ klávesnicí: po přidání do oblíbených zůstane fokus na hvězdičce té dlaždice.
      const oblibenePred = await page.evaluate(() => localStorage.getItem('globus-objevuj-oblibene'));
      await page.evaluate(() => window.globus.ovladani.otevri('skupina:hry', { fokus: false }));
      await page.focus('#list-telo .list-hvezda[data-klic="pexeso"]');
      await page.keyboard.press('Space');
      const hvezda = await page.evaluate(() => ({ klic: document.activeElement?.dataset?.klic, hvezda: document.activeElement?.classList.contains('list-hvezda'), stisknuto: document.activeElement?.getAttribute('aria-pressed') }));
      await page.evaluate((pred) => { if (pred == null) localStorage.removeItem('globus-objevuj-oblibene'); else localStorage.setItem('globus-objevuj-oblibene', pred); window.globus.ovladani.zavri(); }, oblibenePred);
      ocekavej(hvezda.klic === 'pexeso' && hvezda.hvezda && hvezda.stisknuto === 'true', `⭐ klávesnicí: fokus zůstane na hvězdičce (${JSON.stringify(hvezda)})`);

      // Poškozená starší záloha domovy nerozbije. Dříve přidaná oblíbená dlaždice zůstane dostupná.
      const pamet = await page.evaluate(() => {
        const klice = ['globus-objevuj-oblibene', 'globus-objevuj-posledni', 'globus-objevuj-vyzkousene'];
        const ulozene = klice.map((k) => [k, localStorage.getItem(k)]);
        const o = window.globus.ovladani;
        const r = {};
        localStorage.setItem('globus-objevuj-oblibene', 'null');
        localStorage.setItem('globus-objevuj-posledni', '{"a":1}');
        try {
          o.zavri();
          for (const d of ['objevuj', 'hraj', 'moje']) o.otevri(d, { fokus: false });
          r.karet = document.querySelectorAll('#list-telo .list-karta').length;
        } catch (e) { r.chyba = e.message; }
        localStorage.removeItem('globus-objevuj-vyzkousene');
        localStorage.setItem('globus-objevuj-posledni', JSON.stringify(['sopky', 'kviz']));
        localStorage.setItem('globus-objevuj-oblibene', JSON.stringify(['hrady']));
        o.otevri('objevuj', { fokus: false });
        const klic = (sel) => [...document.querySelectorAll(`#list-telo [data-rychle="${sel}"] .list-dlazdice`)].map((b) => b.dataset.klic);
        Object.assign(r, { oblibene: klic('oblibene'), naposledy: !!document.querySelector('#list-telo [data-rychle="naposledy"]') });
        o.zavri();
        for (const [k, v] of ulozene) if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v);
        return r;
      });
      ocekavej(!pamet.chyba && pamet.karet > 2 && pamet.oblibene.includes('hrady') && !pamet.naposledy,
        `poškozené oblíbené a dřívější naposledy (${JSON.stringify(pamet)})`);

      // ↺ Výchozí v liště Moje mapy (dřív „Vypnout vše navíc“) vypne i mřížku z Vzhledu mapy, nejen vrstvy Na glóbu.
      const navic = await page.evaluate(async () => {
        for (const id of ['sit', 'vodopady']) { const cb = document.getElementById(`vrstva-${id}`); if (!cb.checked) cb.click(); }
        const o = window.globus.ovladani;
        o.otevri('objevuj', { fokus: false });
        await new Promise((r) => setTimeout(r, 100));
        const vychozi = () => document.querySelector('#list-telo .list-mapy [data-mapa="vychozi"]');
        const r = { tlacitko: !!vychozi(), predtim: vychozi()?.getAttribute('aria-pressed') };
        vychozi()?.click();
        // Lišta se obnoví v dalším snímku – se softwarovou grafikou to chvíli trvá.
        for (let i = 0; i < 80 && vychozi()?.getAttribute('aria-pressed') !== 'true'; i += 1) await new Promise((x) => setTimeout(x, 100));
        Object.assign(r, { sit: document.getElementById('vrstva-sit').checked, vodopady: document.getElementById('vrstva-vodopady').checked,
          potom: vychozi()?.getAttribute('aria-pressed') });
        o.zavri();
        return r;
      });
      ocekavej(navic.tlacitko && navic.predtim === 'false' && !navic.sit && !navic.vodopady && navic.potom === 'true',
        `↺ Výchozí v liště Moje mapy i s mřížkou (${JSON.stringify(navic)})`);

      // Vzhled mapy: přepínač Otáčet Zemí – zapne a vypne otáčení (a ukazuje, jestli se Země točí).
      const otaceni = await page.evaluate(() => {
        const o = window.globus.ovladani;
        o.otevri('vrstvy:vzhled', { fokus: false });
        const p = document.getElementById('otaceni-prepinac');
        const r = { vidim: !!p?.closest('.prepinac')?.offsetParent, pred: window.globus.otaceni(), ukazujePred: p.checked };
        p.click();
        Object.assign(r, { po: window.globus.otaceni(), zaskrtnuto: p.checked });
        p.click();
        Object.assign(r, { zpatky: window.globus.otaceni(), ukazujeZpatky: p.checked });
        o.zavri();
        return r;
      });
      ocekavej(otaceni.vidim && otaceni.ukazujePred === otaceni.pred && otaceni.po === !otaceni.pred && otaceni.zaskrtnuto === otaceni.po
        && otaceni.zpatky === otaceni.pred && otaceni.ukazujeZpatky === otaceni.pred, `Vzhled mapy: Otáčet Zemí (${JSON.stringify(otaceni)})`);

      // Přepínač bez dlaždice jde najít hledáním a výsledek ho zapne („Teplotní pásy“).
      await page.fill('#hledat', 'Teplotní pásy');
      await page.waitForFunction(() => window.globus.hledani?.radky?.some((x) => x.e?.druh === 'rezim' && x.e.vrstva === 'pasy'), null, { timeout: 30_000 })
        .catch(async () => { throw new Error(`„Teplotní pásy“ v hledání chybí: ${await page.textContent('#vysledky')}`); });
      await page.evaluate(() => { const hl = window.globus.hledani; hl.vyber(hl.radky.findIndex((x) => x.e?.druh === 'rezim' && x.e.vrstva === 'pasy')); });
      await cekejNa(page, 'Teplotní pásy zapnuté z hledání', () => document.getElementById('vrstva-pasy').checked, null, 15_000);
      await page.evaluate(() => { document.getElementById('vrstva-pasy').click(); document.getElementById('hledat').blur(); });
    }

    krok('ovládání 3: Na glóbu – na stránce každé jméno a ikonka jednou, Na mapě a Zajímavá místa, vodopády jednou, legenda s ikonkou přepínače, telefon');
    {
      // Na každé stránce Na glóbu má každý přepínač jiné jméno i jinou ikonku (dřív dvakrát „Moře a oceány“, 🌊 a 💧 třikrát).
      const naGlobu = await page.evaluate(() => {
        const dvakrat = (xs) => xs.filter((x, i) => xs.indexOf(x) !== i);
        const r = { dvakrat: [], stranek: 0 };
        for (const sek of document.querySelectorAll('#skupiny > section[data-skupina]')) {
          const radky = [...sek.querySelectorAll('.prepinac, .vrstva-rezim')];
          if (!radky.length) continue;
          r.stranek += 1;
          const jmena = radky.map((x) => (x.querySelector('.prepinac-text')?.firstChild?.textContent || x.textContent).replace(/ →$/, '').trim());
          const ikony = radky.map((x) => x.querySelector('.vrstva-ikona')?.textContent || '');
          for (const x of [...dvakrat(jmena), ...dvakrat(ikony)]) r.dvakrat.push(`${sek.dataset.skupina}: ${x}`);
        }
        // Příroda a Česko: nahoře „Na mapě“ (názvy, čáry, plochy), pod tím „Zajímavá místa“ s kartou.
        const o = window.globus.ovladani;
        for (const id of ['priroda', 'cesko']) {
          o.otevri(`vrstvy:${id}`, { fokus: false });
          const sek = document.querySelector(`#skupiny > section[data-skupina="${id}"]`);
          r[id] = [...sek.querySelectorAll('h3.vrstvy-podnadpis, input[id^="vrstva-"]')].map((e) => (e.matches('h3') ? `|${e.textContent}` : e.id.slice(7))).join(' ');
          r[`${id}Vidim`] = [...sek.querySelectorAll('h3.vrstvy-podnadpis')].every((x) => x.getBoundingClientRect().height > 0);
        }
        o.zavri();
        return r;
      });
      ocekavej(naGlobu.stranek >= 10 && !naGlobu.dvakrat.length, `Na glóbu: na stránce každé jméno a ikonka jednou (${naGlobu.stranek} stránek, dvakrát: ${naGlobu.dvakrat.join(', ')})`);
      ocekavej(/^\|🗺️ Na mapě more reky jezera pohori krajiny ostrovy desky proudy \|📍 Zajímavá místa sopky /.test(naGlobu.priroda) && naGlobu.prirodaVidim
        && /^\|🗺️ Na mapě kraje .* \|📍 Zajímavá místa hrady /.test(naGlobu.cesko) && naGlobu.ceskoVidim, `Na mapě a Zajímavá místa (${naGlobu.priroda} ‖ ${naGlobu.cesko})`);

      // Vodopády jen ve vrstvě Vodopády: vodopád z hledání zapne ji (dřív „Pouště, nížiny, vodopády“, kde byly
      // čtyři z nich podruhé). Legenda má stejnou ikonku jako přepínač.
      await page.fill('#hledat', 'Viktoriiny vodopády');
      await page.waitForFunction(() => window.globus.hledani?.radky?.some((x) => x.e?.druh === 'vodopad'), null, { timeout: 30_000 })
        .catch(async () => { throw new Error(`vodopád v hledání chybí: ${await page.textContent('#vysledky')}`); });
      await page.evaluate(() => { const hl = window.globus.hledani; hl.vyber(hl.radky.findIndex((x) => x.e?.druh === 'vodopad')); });
      await cekejNa(page, 'vodopád z hledání zapne vrstvu Vodopády', () => document.getElementById('vrstva-vodopady').checked, null, 15_000);
      await page.waitForFunction(() => [...document.querySelectorAll('#legenda-mapy .legenda-mapy-hlava strong')].some((s) => /Vodopády/.test(s.textContent)), null, { timeout: 15_000 }).catch(() => {});
      // Karta je stejná jako po klepnutí na vodopád ve vrstvě (výška, kde, zajímavost), ne obecná karta popisku.
      await page.waitForFunction(() => /Viktoriiny vodopády/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''), null, { timeout: 15_000 }).catch(() => {});
      const vodopad = await page.evaluate(() => ({
        karta: document.querySelector('#info:not([hidden]) h2')?.firstChild?.textContent,
        fakta: document.querySelector('#info:not([hidden]) .fakta')?.textContent || '',
        krajiny: document.getElementById('vrstva-krajiny').checked,
        filtr: JSON.stringify(window.globus.map.getFilter('zajimavosti')),
        ikona: document.getElementById('vrstva-vodopady').closest('.prepinac').querySelector('.vrstva-ikona').textContent,
        legenda: [...document.querySelectorAll('#legenda-mapy .legenda-mapy-hlava strong')].map((s) => s.textContent),
        nazevKrajin: document.querySelector('#vrstva-krajiny').closest('.prepinac').querySelector('.prepinac-text').firstChild.textContent,
      }));
      await page.evaluate(() => { document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click(); document.getElementById('hledat').blur(); });
      ocekavej(!vodopad.krajiny && !/vodopad/.test(vodopad.filtr) && vodopad.legenda.includes(`${vodopad.ikona} Vodopády`) && vodopad.nazevKrajin === 'Názvy krajin a pouští'
        && vodopad.karta === `${vodopad.ikona} Viktoriiny vodopády` && /Výška\s*108\s*m/.test(vodopad.fakta) && /Zambie a\s+Zimbabwe/.test(vodopad.fakta),
        `vodopády jednou a legenda s ikonkou přepínače (${JSON.stringify(vodopad)})`);

      // Skrytá témata (Pro rodiče): hledání nenabídne místo ze skryté vrstvy, mapu minulosti, lekci ani výpravu, které
      // by je ukázaly (dřív šlo přes hledání zapnout třeba Ohrožená zvířata nebo Mapy minulosti).
      const hledejDruhy = (q) => page.evaluate(async (q) => {
        const hl = window.globus.hledani;
        hl.input.value = q;
        await hl.hledej();
        return hl.radky.map((x) => x.e?.druh).filter(Boolean);
      }, q);
      const dotazy = [['Tygr ussurijský', 'bod'], ['Římská říše', 'era'], ['Jak se měnila mapa Evropy', 'lekce'], ['Sopky a zemětřesení', 'vyprava']];
      const predtim = [];
      for (const [q, druh] of dotazy) predtim.push((await hledejDruhy(q)).includes(druh));
      await page.evaluate(() => localStorage.setItem('globus-skryt', JSON.stringify({ ohrozena: true, valky: true, katastrofy: true })));
      const potom = [];
      for (const [q, druh] of dotazy) potom.push((await hledejDruhy(q)).includes(druh));
      await page.evaluate(() => { localStorage.removeItem('globus-skryt'); const hl = window.globus.hledani; hl.input.value = ''; hl.zavri(); });
      ocekavej(predtim.every(Boolean) && !potom.some(Boolean), `skrytá témata hledání nenabídne (${JSON.stringify({ predtim, potom })})`);

      // Telefon: legenda je ze začátku sbalená (nezabere čtvrtinu mapy), hláška je nahoře pod hledáním (dole by
      // překryla legendu a panel stroje času); legenda jde rozbalit a zařízení si to pamatuje.
      await page.evaluate(() => localStorage.removeItem('globus-legenda-sbalena'));
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(400);
      await page.fill('#hledat', 'Teplotní pásy');
      await page.waitForFunction(() => window.globus.hledani?.radky?.some((x) => x.e?.druh === 'rezim' && x.e.vrstva === 'pasy'), null, { timeout: 30_000 });
      await page.evaluate(() => { const hl = window.globus.hledani; hl.vyber(hl.radky.findIndex((x) => x.e?.druh === 'rezim' && x.e.vrstva === 'pasy')); document.getElementById('hledat').blur(); });
      await cekejNa(page, 'Teplotní pásy zapnuté (telefon)', () => document.getElementById('vrstva-pasy').checked && !document.getElementById('stav').hidden, null, 15_000);
      const telefon = await page.evaluate(async () => {
        const st = document.getElementById('stav').getBoundingClientRect();
        const hl = document.querySelector('.hlavicka').getBoundingClientRect();
        const leg = document.getElementById('legenda-mapy');
        const r = { nahore: st.top >= hl.bottom - 1 && st.bottom < innerHeight / 2, sbalena: !leg.hidden && leg.classList.contains('sbalena'), vyska: Math.round(leg.getBoundingClientRect().height) };
        leg.querySelector('.legenda-mapy-sbalit').click();
        await new Promise((x) => setTimeout(x, 100));
        Object.assign(r, { rozbalena: !leg.classList.contains('sbalena'), pamet: localStorage.getItem('globus-legenda-sbalena') });
        for (const id of ['pasy', 'vodopady']) { const cb = document.getElementById(`vrstva-${id}`); if (cb.checked) cb.click(); }
        localStorage.removeItem('globus-legenda-sbalena');
        return r;
      });
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.waitForTimeout(300);
      ocekavej(telefon.nahore && telefon.sbalena && telefon.vyska < 60 && telefon.rozbalena && telefon.pamet === '0', `telefon: sbalená legenda a hláška nahoře (${JSON.stringify(telefon)})`);
    }

    krok('ovládání 4: telefon – stránka Na glóbu zabere jen spodní část, nad ní je mapa, přelet na Česko skončí nad Listem');
    {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(400);
      const list = await page.evaluate(async () => {
        const o = window.globus.ovladani;
        const cekej = () => new Promise((x) => setTimeout(x, 300));
        const r = { okno: innerHeight, hlava: Math.round(document.querySelector('.hlavicka').getBoundingClientRect().bottom) };
        // Domov se otevře na stránce, kde dítě naposledy bylo (třeba Na glóbu → Příroda) – ← vrátí na samotný domov.
        o.otevri('objevuj', { fokus: false });
        for (let i = 0; i < 20 && o.stranka !== 'objevuj'; i++) o.zpet();
        await cekej();
        r.domov = Math.round(document.getElementById('list').getBoundingClientRect().height);
        o.otevri('vrstvy:cesko', { fokus: false });
        await cekej();
        const b = document.getElementById('list').getBoundingClientRect();
        Object.assign(r, { vyska: Math.round(b.height), horni: Math.round(b.top) });
        window.globus.map.jumpTo({ center: [60, 20], zoom: 2 });
        document.getElementById('vrstva-zeme').click();
        return r;
      });
      await page.waitForTimeout(500);
      await page.waitForFunction(() => !window.globus.map.isMoving(), null, { timeout: 15_000 });
      const cesko = await page.evaluate(() => {
        const p = window.globus.map.project([15.5, 49.8]);
        const r = { y: Math.round(p.y), zeme: document.getElementById('vrstva-zeme').checked };
        document.getElementById('vrstva-zeme').click();
        window.globus.ovladani.zavri();
        return r;
      });
      await overVyskyPanelu(page);
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.waitForTimeout(300);
      ocekavej(list.vyska <= list.okno * 0.5 && list.horni >= list.hlava + 150 && list.domov > list.vyska + 100,
        `telefon: Na glóbu jen spodní část, nabídka vysoká (${JSON.stringify(list)})`);
      ocekavej(cesko.zeme && cesko.y > list.hlava && cesko.y < list.horni, `telefon: přelet na Česko nad List (${JSON.stringify({ ...cesko, ...list })})`);
    }

    krok('ovládání: ✕ v hledání, hledání v Objevuj, oblíbené, vypnutí vrstvy z dlaždice, jezera');
    {
      // Při dostupném mikrofonu a českém hlasu dřív ovladače zabraly skoro celé pole.
      const rozmer = page.viewportSize();
      const pred = await page.evaluate(() => {
        const mikrofon = document.getElementById('hledat-hlasem');
        const stav = { mikrofonSkryty: mikrofon.hidden, hlas: document.body.classList.contains('hlas-ok'),
          opakovaniSkryte: document.getElementById('cteni-znovu').hidden, pismo: document.documentElement.style.getPropertyValue('--pismo') };
        mikrofon.hidden = false;
        document.body.classList.add('hlas-ok');
        return stav;
      });
      const pole = page.locator('#hledat'), smazat = page.locator('#hledat-smazat');
      await pole.fill('');
      for (const [width, height] of [[1280, 800], [320, 568], [568, 320], [411, 820]]) {
        await page.setViewportSize({ width, height });
        if (width === 568) await page.evaluate(() => {
          document.documentElement.style.setProperty('--pismo', '1.6');
          document.getElementById('cteni-znovu').hidden = false;
        });
        await pole.evaluate((el) => el.blur());
        await page.locator('#vysledky').waitFor({ state: 'hidden' });
        const prazdne = await pole.boundingBox();
        ocekavej(prazdne?.width >= 44, `do prázdného hledání při ${width}×${height} lze klepnout (${JSON.stringify(prazdne)})`);
        await pole.click();
        ocekavej(await pole.evaluate((el) => el === document.activeElement), 'první klepnutí do prázdného hledání umístí kurzor');
        for (const dotaz of ['iss', 'Portugalsko']) {
          await pole.pressSequentially(dotaz);
          if (dotaz === 'iss' && width === 1280) {
            await page.locator('#vysledky [role="option"][aria-selected="true"]').filter({ hasText: 'Vesmírná stanice ISS' }).waitFor({ timeout: 15_000 });
            ocekavej(await page.locator('#vysledky [role="option"]').filter({ hasText: 'Issyk-kul' }).count() === 1,
              'při hledání ISS je stanice první a stejné jezero ze dvou vrstev se ukáže jen jednou');
          }
          const stav = await pole.evaluate((el) => {
            const styl = getComputedStyle(el), text = document.createElement('canvas').getContext('2d');
            text.font = styl.font;
            return { sirka: el.clientWidth - parseFloat(styl.paddingLeft) - parseFloat(styl.paddingRight),
              y: el.getBoundingClientRect().top, text: text.measureText(el.value).width, posun: el.scrollLeft, hodnota: el.value, kurzor: el.selectionStart };
          });
          ocekavej(stav.hodnota === dotaz && stav.kurzor === dotaz.length && stav.posun === 0 && stav.sirka >= stav.text + 1 && Math.abs(stav.y - prazdne.y) < 1,
            `celý dotaz „${dotaz}“ a kurzor při šířce ${width} px (${JSON.stringify(stav)})`);
          await page.locator('#hledat-hlasem').click({ trial: true, timeout: 3000 });
          await smazat.click();
          ocekavej(await pole.inputValue() === '' && await smazat.isHidden(), '✕ smaže dotaz a skryje se');
        }
      }
      await page.setViewportSize(rozmer);
      await page.evaluate(({ mikrofonSkryty, hlas, opakovaniSkryte, pismo }) => {
        document.getElementById('hledat-hlasem').hidden = mikrofonSkryty;
        document.getElementById('cteni-znovu').hidden = opakovaniSkryte;
        document.documentElement.style.setProperty('--pismo', pismo);
        document.body.classList.toggle('hlas-ok', hlas);
      }, pred);
      await page.evaluate(() => document.getElementById('hledat').blur());
      // Starší uložená historie se ve vyhledávací nabídce neobjeví.
      const hledanoPred = await page.evaluate(() => {
        const v = localStorage.getItem('globus-hledano');
        localStorage.setItem('globus-hledano', JSON.stringify([{ name: 'Francie', druh: 'stat' }, { name: 'Japonsko', druh: 'stat' }]));
        return v;
      });
      await page.focus('#hledat');
      await page.locator('#vysledky [role="option"]').filter({ hasText: 'Náhodný stát' }).waitFor();
      ocekavej(!/Naposledy|Francie|Japonsko/.test(await page.locator('#vysledky').innerText()), 'prázdné hledání nezobrazuje dřívější výběr');
      await page.evaluate((pred) => {
        document.getElementById('hledat').blur();
        if (pred === null) localStorage.removeItem('globus-hledano'); else localStorage.setItem('globus-hledano', pred);
      }, hledanoPred);
      // Jezera a nádrže (plochy) a Největší jezera (ikonky) jsou dvě různé vrstvy.
      const jezera = await page.evaluate(() => {
        const cb = document.getElementById('vrstva-jezera');
        if (!cb.checked) cb.click();
        const v = { plochy: window.globus.map.getLayoutProperty('jezera-plochy', 'visibility'), duplicitni: document.querySelectorAll('[id="vrstva-jezera"]').length };
        cb.click();
        return v;
      });
      ocekavej(jezera.plochy === 'visible' && jezera.duplicitni === 1, `vrstva Jezera a nádrže zapne plochy jezer (${JSON.stringify(jezera)})`);
      // List (dávka 549): přepínač Na glóbu, počet na kartě skupiny, štítek „Zapnuto“ (klepnutí vypne), barvy skupin,
      // spuštěná hra zavře List a tlačítko ⭐ ji ve skupině přidá do oblíbených.
      const obj = await page.evaluate(async () => {
        const o = window.globus.ovladani;
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const domov = (d) => { o.otevri(d, { fokus: false }); for (let i = 0; i < 20 && o.stranka !== d; i++) o.zpet(); };
        const v = {};
        domov('objevuj');
        document.querySelector('#list-telo .list-karta[data-stranka="vrstvy:priroda"]').click();
        v.stranka = o.stranka;
        v.zpet = !document.getElementById('list-zpet').hidden;
        const cb = document.getElementById('vrstva-jezeraSveta');
        v.prepinac = !!cb?.closest('.prepinac')?.offsetParent;
        if (!cb.checked) cb.click();
        await cekej(200);
        v.zapnuto = cb.checked;
        document.getElementById('list-zpet').click();
        v.domov = o.stranka === 'objevuj';
        v.pocet = Number(document.querySelector('#list-telo .list-karta[data-stranka="vrstvy:priroda"] .list-karta-pocet')?.textContent || 0);
        const stitek = document.querySelector('#list-telo .list-stitek[data-vrstva="jezeraSveta"]');
        v.stitek = stitek?.textContent || '';
        stitek?.click();
        await cekej(300);
        v.vypnuto = !cb.checked && !document.querySelector('#list-telo .list-stitek[data-vrstva="jezeraSveta"]');
        // Barvy skupin (B081): každá skupina má svou barvu, dlaždice barvu své skupiny.
        domov('hraj');
        const karty = [...document.querySelectorAll('#list-telo .list-karta[data-stranka^="skupina:"]')];
        v.barvy = karty.length >= 4 && new Set(karty.map((k) => k.style.getPropertyValue('--barva-skupiny'))).size === karty.length;
        document.querySelector('#list-telo .list-karta[data-stranka="skupina:hry"]').click();
        const pexeso = document.querySelector('#list-telo .list-dlazdice[data-klic="pexeso"]');
        v.barvaDlazdice = !!pexeso?.style.getPropertyValue('--barva-skupiny');
        pexeso.click();
        v.zavreno = !o.otevreny;
        for (let i = 0; i < 100 && !document.querySelector('dialog[open]'); i += 1) await cekej(100);
        v.hra = !!document.querySelector('dialog[open]');
        for (const d of document.querySelectorAll('dialog[open]')) d.close();
        domov('hraj');
        v.naposledy = !!document.querySelector('#list-telo [data-rychle="naposledy"]');
        const puvodniOblibene = localStorage.getItem('globus-objevuj-oblibene');
        document.querySelector('#list-telo .list-karta[data-stranka="skupina:hry"]').click();
        document.querySelector('#list-telo .list-hvezda[data-klic="pexeso"]').click();
        document.getElementById('list-zpet').click();
        v.oblibene = [...(document.querySelector('#list-telo [data-rychle="oblibene"]')?.querySelectorAll('.list-dlazdice') || [])].some((b) => b.dataset.klic === 'pexeso');
        document.querySelector('#list-telo [data-rychle="oblibene"] .list-hvezda[data-klic="pexeso"]')?.click();
        v.odebrano = !document.querySelector('#list-telo [data-rychle="oblibene"]');
        if (puvodniOblibene === null) localStorage.removeItem('globus-objevuj-oblibene'); else localStorage.setItem('globus-objevuj-oblibene', puvodniOblibene);
        o.zavri();
        return v;
      });
      ocekavej(obj.stranka === 'vrstvy:priroda' && obj.zpet && obj.prepinac && obj.zapnuto && obj.domov && obj.pocet >= 1 && /Jezera světa/.test(obj.stitek) && obj.vypnuto
        && obj.barvy && obj.barvaDlazdice && obj.zavreno && obj.hra && !obj.naposledy && obj.oblibene && obj.odebrano,
      `List: Na glóbu, počet a štítek zapnuté vrstvy, barvy skupin a oblíbené (${JSON.stringify(obj)})`);
      // Vrstvy: „Vypnout vše“ = čistý glóbus, „Výchozí vrstvy“ vrátí hranice a názvy.
      const vse = await page.evaluate(async () => {
        const m = window.globus.map;
        document.getElementById('vrstvy-vypnout').click();
        await new Promise((r) => setTimeout(r, 300));
        const pocty = () => [...document.querySelectorAll('#skupiny .vrstvy-pocet')].map((e) => e.textContent).filter(Boolean);
        const v = {
          zapnute: [...document.querySelectorAll('#skupiny input[type=checkbox]')].filter((c) => c.checked).map((c) => c.id),
          popisky: m.getLayoutProperty('staty-popisky-1', 'visibility'),
          poctyVypnuto: pocty().length,
        };
        document.getElementById('vrstvy-vychozi').click();
        await new Promise((r) => setTimeout(r, 300));
        v.zpet = ['vrstva-staty', 'vrstva-hranice'].every((id) => document.getElementById(id)?.checked);
        v.pocty = pocty();
        return v;
      });
      ocekavej(vse.zapnute.length === 0 && vse.popisky === 'none' && vse.zpet && vse.poctyVypnuto === 0 && vse.pocty.some((t) => /zapnut/.test(t)),
        `Vrstvy: Vypnout vše a zpět, počty zapnutých u skupin (${JSON.stringify(vse)})`);
      // Zeměpisná síť: klepnutí na rovník (nad oceánem, ostatní vrstvy vypnuté) ukáže vysvětlení.
      await page.evaluate(() => {
        document.getElementById('vrstvy-vypnout').click();
        document.getElementById('vrstva-sit').click();
        window.globus.map.jumpTo({ center: [-20, 0], zoom: 3 });
      });
      await cekejNaKlid(page);
      await klikNaMapu(page, -20, 0);
      await cekejNa(page, 'karta rovníku', () => /Rovník/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || '')
        && /40\s000\skm/.test(document.querySelector('#info .popis-mista')?.textContent || ''));
      await page.evaluate(() => { document.querySelector('#info .info-ovladani .zavrit')?.click(); document.getElementById('vrstvy-vychozi').click(); });
      // Tektonické desky: data se načtou až se zapnutím vrstvy, klepnutí na název desky ji vysvětlí.
      await page.evaluate(() => { window.globus.akce.desky(); });
      await cekejNaData(page, 'desky', 200);
      await page.evaluate(() => void window.globus.map.jumpTo({ center: [-150, 5], zoom: 2.6 }));
      await cekejNaKlid(page);
      // Klepnout tam, kde je některý název desky opravdu vykreslený (popisky se mohou překrývat s jinými).
      const deska = await page.waitForFunction(() => {
        const m = window.globus.map;
        const f = m.queryRenderedFeatures({ layers: ['desky-popisky'] })[0];
        if (!f) return false;
        const p = m.project(f.geometry.coordinates);
        m.fire('click', { point: p, lngLat: m.unproject(p), originalEvent: {} });
        return f.properties.n;
      }, null, { timeout: 20_000, polling: 500 }).then((x) => x.jsonValue());
      await cekejNa(page, 'karta tektonické desky', (n) => document.querySelector('#info:not([hidden]) h2')?.textContent.includes(n)
        && /desky/.test(document.querySelector('#info .popis-mista')?.textContent || ''), deska);
      await page.evaluate(() => { document.querySelector('#info .info-ovladani .zavrit')?.click(); if (document.getElementById('vrstva-desky').checked) document.getElementById('vrstva-desky').click(); });
      // Vodopády: 30 vodopádů s výškou – klepnutí ukáže kartu s výškou, porovnáním a zajímavostí.
      await page.evaluate(() => { window.globus.akce.vodopady(); });
      await cekejNaData(page, 'vodopady', 25);
      await page.evaluate(() => void window.globus.map.jumpTo({ center: [-62.5, 6], zoom: 5 }));
      await cekejNaKlid(page);
      const vodopad = await page.waitForFunction(() => {
        const m = window.globus.map;
        const f = m.queryRenderedFeatures({ layers: ['vodopady-body'] })[0];
        if (!f) return false;
        const p = m.project(f.geometry.coordinates);
        m.fire('click', { point: p, lngLat: m.unproject(p), originalEvent: {} });
        return f.properties.n;
      }, null, { timeout: 20_000, polling: 500 }).then((x) => x.jsonValue());
      await cekejNa(page, 'karta vodopádu', (n) => document.querySelector('#info:not([hidden]) h2')?.textContent.includes(n)
        && /Výška/.test(document.querySelector('#info .fakta')?.textContent || '') && /Petřínsk|patrový/.test(document.querySelector('#info .fakta')?.textContent || ''), vodopad);
      await page.evaluate(() => { document.querySelector('#info .info-ovladani .zavrit')?.click(); if (document.getElementById('vrstva-vodopady').checked) document.getElementById('vrstva-vodopady').click(); });
      // Olympijské hry: klepnutí na město ukáže roky letních/zimních her.
      await page.evaluate(() => { window.globus.akce.olympiady(); });
      await cekejNaData(page, 'olympiady', 40);
      await page.evaluate(() => void window.globus.map.jumpTo({ center: [10, 50], zoom: 3.6 }));
      await cekejNaKlid(page);
      const olympiada = await page.waitForFunction(() => {
        const m = window.globus.map;
        const f = m.queryRenderedFeatures({ layers: ['olympiady-body'] })[0];
        if (!f) return false;
        const p = m.project(f.geometry.coordinates);
        m.fire('click', { point: p, lngLat: m.unproject(p), originalEvent: {} });
        return f.properties.n;
      }, null, { timeout: 20_000, polling: 500 }).then((x) => x.jsonValue());
      await cekejNa(page, 'karta olympijských her', (n) => document.querySelector('#info:not([hidden]) h2')?.textContent.includes(n)
        && /(Letní|Zimní) hry\s*\d{4}/.test(document.querySelector('#info .fakta')?.textContent || ''), olympiada);
      await page.evaluate(() => { document.querySelector('#info .info-ovladani .zavrit')?.click(); if (document.getElementById('vrstva-olympiady').checked) document.getElementById('vrstva-olympiady').click(); });
      // Slavní Češi: místo narození s lidmi a čím jsou slavní.
      await page.evaluate(() => { window.globus.akce.osobnosti(); });
      await cekejNaData(page, 'osobnosti', 20);
      await page.evaluate(() => window.globus.ukazOsobnosti({ misto: 'Praha', lidi: JSON.stringify([{ n: 'Karel IV.', ik: '👑', cim: 'Český král.', nar: 1316, zem: 1378 }, { n: 'Václav Havel', ik: '🕊️', cim: 'Prezident.', nar: 1936, zem: 2011 }]) }, [14.42, 50.09]));
      await cekejNa(page, 'karta slavných Čechů', () => document.querySelectorAll('#info:not([hidden]) .osobnost').length === 2
        && /1316–1378/.test(document.querySelector('#info .osobnost')?.textContent || ''), null, 15_000);
      await page.evaluate(() => { document.querySelector('#info .info-ovladani .zavrit')?.click(); if (document.getElementById('vrstva-osobnosti').checked) document.getElementById('vrstva-osobnosti').click(); });
      // Polární stanice: 9 stanic, česká Mendelova červeně; karta stanice.
      await page.evaluate(() => { window.globus.akce.stanice(); });
      await cekejNaData(page, 'stanice', 9);
      await page.evaluate(() => window.globus.ukazStanici({ n: 'Mendelova stanice', stat: 'Česko', z: 'Česká vědecká stanice na ostrově Jamese Rosse.', cz: 1 }, [-57.88, -63.8]));
      await cekejNa(page, 'karta polární stanice', () => /Mendelova/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || '')
        && /Česko/.test(document.querySelector('#info .fakta')?.textContent || ''), null, 15_000);
      await page.evaluate(() => { document.querySelector('#info .info-ovladani .zavrit')?.click(); if (document.getElementById('vrstva-stanice').checked) document.getElementById('vrstva-stanice').click(); });
      // ZOO v Česku: 19 zoo, karta s webem a výletem.
      await page.evaluate(() => { window.globus.akce.zoo(); });
      await cekejNaData(page, 'zoo', 15);
      await page.evaluate(async () => { const d = await window.globus.map.getSource('zoo').getData(); const f = d.features.find((x) => x.properties.n === 'Zoo Praha'); window.globus.ukazZoo(f.properties, f.geometry.coordinates); });
      await cekejNa(page, 'karta zoo', () => /Zoo Praha/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || '')
        && !!document.querySelector('#info .zoo-web') && !!document.querySelector('#info .odkaz-vylet'), null, 15_000);
      // Přiblížení při otevřené kartě: bod se posune mimo kartu (na širší obrazovce doprava, na užší nahoru).
      const posun = await page.evaluate(async () => {
        const m = window.globus.map;
        const bod = [14.4069, 50.1167]; // Zoo Praha
        window.globus.priletNaBod(bod, 9);
        await new Promise((ok) => { if (!m.isMoving()) setTimeout(ok, 50); m.once('moveend', ok); });
        await new Promise((ok) => setTimeout(ok, 300));
        const p = m.project(bod);
        const c = m.getContainer();
        return { dx: Math.round(p.x - c.clientWidth / 2), dy: Math.round(p.y - c.clientHeight / 2), siroke: window.innerWidth > 900 };
      });
      ocekavej(posun.siroke ? posun.dx > 80 : posun.dy < -40, `přiblížení mimo otevřenou kartu (${JSON.stringify(posun)})`);
      await page.evaluate(() => { document.querySelector('#info .info-ovladani .zavrit')?.click(); if (document.getElementById('vrstva-zoo').checked) document.getElementById('vrstva-zoo').click(); });
      // Kde jsem: v Česku i nejbližší hrady a zoo.
      await page.evaluate(() => window.globus.ukazKdeJsem([14.42, 50.09]));
      await cekejNa(page, 'hrady a zoo kolem v Kde jsem', () => !!document.querySelector('#info .kolem-hrady button') && /Zoo Praha/.test(document.querySelector('#info .kolem-zoo')?.textContent || ''), null, 30_000);
      // Tipy na výlet (J014): v Praze nejbližší muzea pro děti a výlety (jeskyně, rozhledny).
      await cekejNa(page, 'tipy na výlet v Kde jsem', () => document.querySelectorAll('#info .kolem-vylety button').length >= 3, null, 30_000);
      ocekavej(await page.evaluate(() => /k\smoři asi [\d\s ]+\skm \(Baltské moře\).*na Sněžku/.test(document.querySelector('#info .kde-vzdalenosti')?.textContent || '')), 'Kde jsem v Praze: k moři (Baltské) a na Sněžku');
      ocekavej(await page.evaluate(() => document.querySelectorAll('#info .delka-dne-graf svg rect').length === 12
        && /Nejdelší den je v\sčervnu.*nejkratší v\sprosinci/.test(document.querySelector('#info .delka-dne-graf')?.textContent || '')), 'Kde jsem: graf délky dne během roku');
      // Můj domov (Brno): nadpis domova, nejbližší moře je Jaderské a do Prahy je přes 150 km.
      await page.evaluate(() => window.globus.ukazKdeJsem([16.61, 49.2], { domov: 'Brno' }));
      await cekejNa(page, 'Můj domov v Brně', () => /Můj domov/.test(document.querySelector('#info')?.textContent || '')
        && /do Prahy 1\d\d\skm.*\(Jaderské moře\)/.test(document.querySelector('#info .kde-vzdalenosti')?.textContent || ''), null, 30_000);
      // Okres a historická země v kartě domova (K144).
      await cekejNa(page, 'okres a historická země v kartě domova', () => /Okres\s*Brno-město/.test(document.querySelector('#info .fakta')?.textContent || '')
        && /Historická země\s*Morava/.test(document.querySelector('#info .fakta')?.textContent || ''), null, 30_000);
      // Tečku „Tady jsi“ zase schovat (jinak by zůstala na mapě pro další testy).
      await page.evaluate(() => [...document.querySelectorAll('#info .info-tlacitka button')].find((b) => /Schovat tečku/.test(b.textContent))?.click());
      // Měřítko i v čase cesty.
      await cekejNa(page, 'měřítko v čase', () => /≈ .+ (autem|pěšky|letadlem)/.test(document.querySelector('.meritko-doba')?.textContent || ''), null, 15_000);
      // Malé státy: kroužek kolem Lichtenštejnska jde trefit a otevře kartu státu (ne hlavního města Vaduz).
      await page.evaluate(() => void window.globus.map.jumpTo({ center: [9.56, 47.11], zoom: 4.5 }));
      await cekejNaKlid(page);
      const kruhy = await page.waitForFunction(() => {
        const m = window.globus.map;
        const vse = m.queryRenderedFeatures({ layers: ['male-staty'] });
        const f = vse.find((x) => x.properties.id === 'LIE');
        if (!f) return false;
        const p = m.project(f.geometry.coordinates);
        m.fire('click', { point: p, lngLat: m.unproject(p), originalEvent: {} });
        return vse.length;
      }, null, { timeout: 20_000, polling: 500 }).then((x) => x.jsonValue());
      await cekejNa(page, 'karta Lichtenštejnska z kroužku', () => /Lichtenštejnsko/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''), null, 15_000);
      await page.evaluate(() => document.querySelector('#info .info-ovladani .zavrit')?.click());
      ocekavej(kruhy >= 3, `kroužky malých států (${kruhy})`);
      // Vrstvy se od dávky 549 hledají hledáním nahoře: „sopky“ najde vrstvu i s místem v nabídce (Objevuj → Vrstvy mapy → Příroda).
      await page.fill('#hledat', 'činné sopky');
      await page.waitForFunction(() => window.globus.hledani?.radky?.some((x) => x.e?.druh === 'rezim' && x.e.akce === 'sopky' && /Vrstvy mapy → Příroda/.test(x.e.popis || '')), null, { timeout: 30_000 })
        .catch(async () => { throw new Error(`hledání „činné sopky“ nenašlo vrstvu s místem v nabídce: ${await page.textContent('#vysledky')}`); });
      // Dlaždice, která zapíná jinou vrstvu: „Přírodní krajiny“ jsou barvy krajin, ne názvy pouští v Přírodě.
      await page.fill('#hledat', 'přírodní krajiny');
      await page.waitForFunction(() => window.globus.hledani?.radky?.some((x) => x.e?.druh === 'rezim' && x.e.akce === 'krajiny' && /Vrstvy mapy → Barvy na mapě/.test(x.e.popis || '')), null, { timeout: 30_000 })
        .catch(async () => { throw new Error(`„Přírodní krajiny“ v hledání bez správného místa v nabídce: ${await page.textContent('#vysledky')}`); });
      await page.fill('#hledat', '');
      // Zpět v prohlížeči (gesto na iPadu) zavře kartu, glóbus zůstane. Záchytný záznam v historii vznikne
      // až po skutečné klávese nebo dotyku – proto Shift.
      // Glóbus se mezitím posune (adresa #pohled=… v historii je pak starší) – po Zpět musí zůstat, kde je.
      await page.evaluate(() => window.globus.ukazStat('FRA'));
      await cekejNa(page, 'karta Francie', () => !document.getElementById('info').hidden);
      await page.keyboard.press('Shift');
      await page.evaluate(() => { window.globus.zastavOtaceni?.(); window.globus.map.jumpTo({ center: [2.3, 46.6], zoom: 4.2 }); });
      await page.waitForTimeout(700);
      const predZpet = await page.evaluate(() => ({ stranka: location.pathname, c: window.globus.map.getCenter().toArray(), z: window.globus.map.getZoom() }));
      await page.evaluate(() => history.back());
      await cekejNa(page, 'Zpět zavře kartu', () => document.getElementById('info').hidden);
      await page.waitForTimeout(300);
      const poZpet = await page.evaluate(() => ({ stranka: location.pathname, c: window.globus.map.getCenter().toArray(), z: window.globus.map.getZoom() }));
      // Datový soubor: první požadavek spadne (slabá Wi-Fi) → glóbus to po chvíli zkusí znovu.
      let pokusuDat = 0;
      await page.route('**/data/test-opakovani.json*', (route) => (++pokusuDat === 1 ? route.abort('failed')
        : route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":1}' })));
      const opakovani = await page.evaluate(() => window.globus.hry.api.data('test-opakovani.json').then((d) => d.ok).catch((e) => `chyba: ${e.message}`));
      await page.unroute('**/data/test-opakovani.json*');
      ocekavej(opakovani === 1 && pokusuDat === 2, `data: druhý pokus po chybě sítě (${opakovani}, ${pokusuDat} pokusy)`);
      ocekavej(poZpet.stranka === predZpet.stranka && Math.abs(poZpet.c[0] - predZpet.c[0]) < 0.5 && Math.abs(poZpet.c[1] - predZpet.c[1]) < 0.5 && Math.abs(poZpet.z - predZpet.z) < 0.2,
        `Zpět zavře kartu a glóbus zůstane, kde byl (${JSON.stringify({ predZpet, poZpet })})`);
    }

    krok('karta státu: V minulosti a Dnes je tu; legenda na mapě');
    await page.evaluate(() => window.globus.ukazStat?.('CZE'));
    await page.waitForSelector('#info:not([hidden]) details.minulost', { state: 'attached', timeout: 30_000 });
    await page.evaluate(() => { const d = document.querySelector('#info details.minulost'); d.open = true; d.dispatchEvent(new Event('toggle')); });
    await page.waitForFunction(() => /Velkomoravská říše/.test(document.querySelector('#info details.minulost')?.textContent || ''), null, { timeout: 30_000 });
    ocekavej(await page.$('#info .co-dal'), 'karta státu nabízí, co dál (kvíz, lekce, skládačka)');
    await page.evaluate(() => [...document.querySelectorAll('#info .minulost-rok')].find((b) => b.textContent.includes('1925')).click());
    await page.waitForFunction(() => window.globus.dejiny.otevreno && window.globus.dejiny.era?.rok === 1925 && /Dnes/.test(document.querySelector('#info:not([hidden])')?.textContent || ''), null, { timeout: 30_000 });
    ocekavej(/Slovensko/.test(await page.textContent('#info')), 'karta Československa ukáže dnešní státy');
    await klikni(page, '#dejiny-panel .zavrit');
    await page.evaluate(() => document.getElementById('vrstva-pasy').click());
    ocekavej(await page.evaluate(() => !document.querySelector('#legenda-mapy').hidden && /Teplotní pásy/.test(document.querySelector('#legenda-mapy').textContent)), 'legenda zapnuté vrstvy na mapě');
    // Legenda jde sbalit na jeden řádek a zase rozbalit (B024).
    const sbaleni = await page.evaluate(() => {
      const el = document.getElementById('legenda-mapy');
      el.querySelector('.legenda-mapy-sbalit').click();
      const r = { sbalena: el.classList.contains('sbalena') && !/Teplotní pásy/.test(el.textContent) && /Legenda \(1\)/.test(el.textContent) };
      el.querySelector('.legenda-mapy-sbalit').click();
      r.zpet = !el.classList.contains('sbalena') && /Teplotní pásy/.test(el.textContent);
      return r;
    });
    ocekavej(sbaleni.sbalena && sbaleni.zpet, `legenda jde sbalit (${JSON.stringify(sbaleni)})`);
    const sbalLegendu = page.locator('#legenda-mapy .legenda-mapy-sbalit');
    await sbalLegendu.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    ocekavej(await sbalLegendu.evaluate((tl) => document.activeElement === tl && tl.getAttribute('aria-expanded') === 'true'),
      'legenda se dá sbalit a znovu rozbalit klávesnicí');
    ocekavej(await page.evaluate(() => document.querySelector('#legenda-mapy').getBoundingClientRect().bottom
      <= document.querySelector('.maplibregl-ctrl-scale').getBoundingClientRect().top), 'legenda ponechá celé měřítko viditelné');
    await page.getByRole('button', { name: /Vypnout:.*Teplotní pásy/ }).click();
    ocekavej(await page.evaluate(() => document.querySelector('#legenda-mapy').hidden && !document.getElementById('vrstva-pasy').checked), 'Vypnout v legendě odstraní příslušnou vrstvu z mapy');

    krok('z legendy rovnou na všechny zapnuté vrstvy, také ty výchozí');
    await page.evaluate(() => {
      for (const id of ['pouste', 'ledovce']) document.getElementById('vrstva-' + id).click();
    });
    await page.locator('#legenda-mapy .legenda-vrstvy').click();
    const zapnuteVListu = page.locator('#list .list-zapnuto details[open] [data-vrstva]');
    await zapnuteVListu.first().waitFor();
    const vrstvyPred = await zapnuteVListu.evaluateAll((tl) => tl.map((b) => b.dataset.vrstva));
    ocekavej(vrstvyPred.length > 6 && ['pouste', 'ledovce'].every((id) => vrstvyPred.slice(0, 2).includes(id)),
      'přidané vrstvy jsou před těmi výchozími a seznam nekončí po šesté položce');
    for (const id of ['pouste', 'ledovce']) {
      const stitek = page.locator(`#list .list-zapnuto [data-vrstva="${id}"]`);
      await stitek.click();
      await stitek.waitFor({ state: 'detached' });
      ocekavej(!await page.isChecked('#vrstva-' + id), 'štítek vypne vrstvu ' + id);
    }
    ocekavej(await zapnuteVListu.count() === vrstvyPred.length - 2 && await page.isHidden('#legenda-mapy'),
      'po vypnutí poslední přidané vrstvy zůstanou v přehledu výchozí vrstvy');
    await klikni(page, '#list-zavrit');

    krok('hledání: nabídka, výpravy a lekce; karta státu a porovnání');
    for (const [dotaz, akce] of [['pas', 'pas'], ['kviz', 'kviz'], ['sopky', 'sopky']]) {
      await page.fill('#hledat', dotaz);
      await page.waitForFunction(([q, k]) => {
        const hl = window.globus.hledani;
        return hl.text === q && hl.radky[hl.aktivni]?.e?.akce === k;
      }, [dotaz, akce]);
    }
    await page.fill('#hledat', 'slepou mapu Česka');
    await page.locator('#vysledky [role="option"][aria-selected="true"]').filter({ hasText: 'Slepá mapa Česka' }).waitFor();
    await page.keyboard.press('Enter');
    await page.locator('#foto[open] a[download][href*="08_Cesko"][href$="_A4.pdf"]').waitFor();
    await page.keyboard.press('Escape');
    ocekavej(await page.locator('#stahovani-oblast').inputValue() === '08_Cesko', 'návrat z náhledu zachová vybranou oblast Česko');
    await page.keyboard.press('Escape');
    ocekavej(await page.locator('#hledat').evaluate((pole) => document.activeElement === pole), 'návrat z katalogu otevřeného klávesnicí vrátí fokus do hledání');
    await page.evaluate(() => { const i = document.querySelector('#hledat'); i.value = ''; i.blur(); });
    await page.focus('#hledat');
    await page.waitForFunction(() => document.querySelector('#vysledky')?.textContent.includes('Náhodný stát'), null, { timeout: 30_000 });
    await page.fill('#hledat', 'sopky');
    await page.waitForFunction(() => document.querySelector('#vysledky')?.textContent.includes('Sopky a zemětřesení'), null, { timeout: 30_000 });
    await page.fill('#hledat', 'oceány a moře');
    await page.waitForFunction(() => document.querySelector('#vysledky')?.textContent.includes('Oceány a moře (lekce)'), null, { timeout: 30_000 });
    await page.evaluate(() => [...document.querySelectorAll('#vysledky [role="option"]')].find((li) => li.textContent.includes('Oceány a moře (lekce)'))
      .click());
    await page.waitForFunction(() => !document.querySelector('#skola').hidden && document.querySelector('#skola').textContent.includes('Modrá planeta'), null, { timeout: 30_000 });
    await page.keyboard.press('Escape');
    await page.fill('#hledat', 'česko');
    await page.waitForFunction(() => [...document.querySelectorAll('#vysledky [role="option"]')].some((li) => li.textContent.startsWith('Česko')), null, { timeout: 30_000 });
    await page.keyboard.press('Enter');
    await page.waitForSelector('#info:not([hidden]) .fakta', { timeout: 30_000 });
    await page.waitForFunction(() => /Roční období teď/.test([...document.querySelectorAll('#info .fakta')].map((d) => d.textContent).join(' ')) && !/…/.test([...document.querySelectorAll('#info .fakta')].map((d) => d.textContent).join(' ')), null, { timeout: 30_000 });
    const kartaCz = await page.textContent('#info');
    ocekavej(/Hustota zalidnění/.test(kartaCz) && /Bez moře/.test(kartaCz) && /na světě/.test(kartaCz) && await page.$('#info .vlajka-zajimavost'),
      'karta Česka: hustota, moře, pořadí ve světě a zajímavost o vlajce');
    await page.evaluate(() => [...document.querySelectorAll('#info .info-tlacitka button')].find((b) => b.textContent.includes('Porovnat s')).click());
    await page.waitForSelector('#info .porovnani-statu section', { timeout: 30_000 });
    await page.selectOption('#info .porovnani-vyber select', 'FRA');
    await page.waitForFunction(() => document.querySelector('#info .porovnani-statu')?.textContent.includes('Francie'), null, { timeout: 5_000 });
    ocekavej((await page.$$('#info .porovnani-statu section')).length >= 4, 'porovnání Česka s Francií má aspoň 4 údaje');
    await page.keyboard.press('Escape');

    krok('kvízy Sousedé, Jazyky a Satelitní hádanka');
    for (const [tema, otazka] of [['Sousedé', 'sousedí se státem'], ['Jazyky', 'hlavním jazykem'], ['Satelitní hádanka', 'tohle místo']]) {
      await spust('kviz');
      await klikni(page, `#kviz .kviz-volba:has-text("${tema}")`, 30_000);
      if (await page.$('#kviz .kviz-volby-rezim .kviz-volba:has-text("Poznej")')) await klikni(page, '#kviz .kviz-volby-rezim .kviz-volba:has-text("Poznej")');
      await page.waitForFunction(() => /z\s\d+/.test(document.querySelector('#kviz .kviz-info')?.textContent || ''), null, { timeout: 30_000 });
      await klikni(page, '#kviz .tlacitko-start');
      await page.waitForSelector('#kviz .kviz-moznost', { timeout: 30_000 });
      ocekavej((await page.textContent('#kviz h2')).includes(otazka) && (await page.$$('#kviz .kviz-moznost')).length >= 3, `kvíz ${tema}: otázka a možnosti`);
      if (tema === 'Satelitní hádanka') ocekavej(await page.evaluate(() => window.globus.map.getLayoutProperty('podklad-satelit', 'visibility') === 'visible'), 'Satelitní hádanka je na satelitních snímcích');
      await page.evaluate(() => { const k = window.globus.kviz; [...document.querySelectorAll('#kviz .kviz-moznost')].find((b) => b.dataset.klic === k.cil.klic).click(); });
      await page.waitForSelector('#kviz .kviz-moznost.ok', { timeout: 30_000 });
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => document.querySelector('#kviz').hidden, null, { timeout: 30_000 });
    }

    krok('pexeso vlajka + hlavní město, skládačka Střední Evropa, výprava Sopky');
    await page.evaluate(() => window.globus.hry.otevri('pexeso'));
    await page.getByLabel('Dvojice', { exact: true }).selectOption('vlajkymesta');
    await klikni(page, '#hry .tlacitko-start');
    await page.waitForSelector('#hry .pexeso-karta', { timeout: 30_000 });
    await page.evaluate(() => document.querySelector('#hry').close());
    await page.evaluate(() => window.globus.skladacka.start('stredni'));
    await page.waitForFunction(() => window.globus.skladacka.aktivni && window.globus.skladacka.dilky?.length === 8, null, { timeout: 60_000 });
    await page.evaluate(() => window.globus.skladacka.ukonci());
    await page.evaluate(async () => {
      const v = new URL(document.querySelector('script[type=module]').src).search;
      const { VYPRAVY } = await import(`./assets/vypravy.js${v}`);
      window.globus.vypravy.otevri();
      window.globus.vypravy.start(VYPRAVY.find((x) => x.id === 'sopky'));
    });
    await page.waitForFunction(() => document.querySelector('#vyprava')?.textContent.includes('Komorní hůrka'), null, { timeout: 30_000 });
    await page.keyboard.press('Escape');
    await cekejNa(page, 'výprava se zavře klávesou Esc', () => !window.globus.vypravy.otevrena, null, 10_000);

    krok('pas: diplom a objevené státy na glóbu; nastavení');
    // Nálepky za hvězdy (E050): Státy 9/10 = 3 ★, Vlajky 6/10 = 2 ★ a dva rychlé kvízy = 7 ★ → 3 nálepky, další za 1 ★.
    const predNalepkami = await page.evaluate(() => ({ r: localStorage.getItem('globus-kviz-rekordy'), q: localStorage.getItem('globus-rychle-kvizy') }));
    await page.evaluate(() => {
      localStorage.setItem('globus-kviz-rekordy', JSON.stringify({ 'staty|najdi|01_Evropa||': { body: 9, z: 10 }, 'staty|poznej|01_Evropa||': { body: 5, z: 10 }, 'vlajky|poznej|01_Evropa||': { body: 6, z: 10 } }));
      localStorage.setItem('globus-rychle-kvizy', JSON.stringify({ meny: '2026-12-01', zasuvky: '2026-12-02' }));
    });
    await spust('pas');
    await page.waitForSelector('#pas[open] .pas-akce', { timeout: 30_000 });
    const nalepky = await page.evaluate(() => {
      const r = { odemcene: document.querySelectorAll('#pas .pas-nalepky .nalepka:not(.zamcena)').length, zamcene: document.querySelectorAll('#pas .pas-nalepky .nalepka.zamcena').length,
        text: document.querySelector('#pas .pas-nalepky')?.textContent || '' };
      document.querySelector('#pas .pas-nalepky button.nalepka')?.click();
      r.fakt = document.querySelector('#pas .nalepka-fakt')?.textContent || '';
      return r;
    });
    await page.evaluate((p) => {
      for (const [k, v] of [['globus-kviz-rekordy', p.r], ['globus-rychle-kvizy', p.q]]) { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); }
    }, predNalepkami);
    ocekavej(nalepky.odemcene === 3 && nalepky.zamcene === 14 && /7 ★/.test(nalepky.text) && /chybí 1 ★/.test(nalepky.text) && /^🐧 Tučňák: /.test(nalepky.fakt),
      `nálepky za hvězdy v pasu (${JSON.stringify(nalepky).slice(0, 300)})`);
    await page.evaluate(() => [...document.querySelectorAll('#pas .pas-akce button')].find((b) => b.textContent.includes('Diplom')).click());
    await page.waitForSelector('#pas .diplom-platno', { timeout: 30_000 });
    // Motivy diplomu (J035): vesmírný motiv = tmavě modré pozadí.
    const motivDiplomu = await page.evaluate(() => {
      const barva = () => [...document.querySelector('#pas .diplom-platno').getContext('2d').getImageData(10, 10, 1, 1).data].slice(0, 3);
      const pred = barva();
      document.querySelector('#pas .diplom-motivy [data-motiv="vesmir"]').click();
      return { pred, po: barva(), motivu: document.querySelectorAll('#pas .diplom-motivy button').length };
    });
    ocekavej(motivDiplomu.motivu === 4 && motivDiplomu.pred[0] > 200 && motivDiplomu.po[0] < 40 && motivDiplomu.po[2] > 40, `motivy diplomu (${JSON.stringify(motivDiplomu)})`);
    await page.evaluate(() => [...document.querySelectorAll('#pas button')].find((b) => b.textContent.includes('Zpět do pasu')).click());
    await page.evaluate(() => [...document.querySelectorAll('#pas .pas-akce button')].find((b) => b.textContent.includes('na glóbu')).click());
    ocekavej(await page.evaluate(() => window.globus.map.getLayoutProperty('pas-objevene', 'visibility') === 'visible'), 'objevené státy jsou na glóbu vidět');
    await page.evaluate(() => document.querySelector('#vrstva-objevene').click());
    await page.keyboard.press('?');
    await page.waitForSelector('#napoveda[open] .napoveda-nastaveni', { timeout: 30_000 });
    await page.evaluate(() => [...document.querySelectorAll('#napoveda .napoveda-prepinac')].find((l) => l.textContent.includes('Výrazné panely')).querySelector('input').click());
    ocekavej(await page.evaluate(() => document.documentElement.classList.contains('vyrazne-panely')), 'nastavení Výrazné panely');
    await page.evaluate(() => [...document.querySelectorAll('#napoveda .napoveda-prepinac')].find((l) => l.textContent.includes('Výrazné panely')).querySelector('input').click());
    await page.evaluate(() => document.querySelector('#napoveda').close());

    krok('aplikace do zařízení');
    const pwa = await page.evaluate(async () => {
      const man = await (await fetch('manifest.webmanifest')).json();
      const ikony = await Promise.all(man.icons.map(async (i) => (await fetch(i.src)).ok));
      const sw = await (await fetch('sw.js')).text();
      return { ikony: ikony.filter(Boolean).length, vsech: ikony.length, verze: /const VERZE = '([^']+)'/.exec(sw)?.[1], noCache: (sw.match(/cache: 'no-cache'/g) || []).length };
    });
    // Po nasazení nová verze hned (ne až za 10 minut): stránka i instalace se ptají serveru (cache: 'no-cache').
    ocekavej(pwa.vsech >= 3 && pwa.ikony === pwa.vsech && pwa.verze && pwa.noCache >= 2, `manifest, ikony a service worker (${JSON.stringify(pwa)})`);

    krok('předčítání: 🔊 karty, režim „Čti mi nahlas“, nápověda');
    // Prohlížeč v testu český hlas nemá – podvržený hlas jen zaznamená, co by se četlo.
    await page.evaluate(() => {
      const puvodni = window.speechSynthesis;
      const zaznam = [];
      window.__cteni = zaznam;
      const hlas = { lang: 'cs-CZ', name: 'Test', localService: true, default: true, voiceURI: 'cs-test' };
      let fronta = [];
      let mluvi = false;
      const dalsi = () => {
        const u = fronta.shift();
        if (!u) { mluvi = false; return; }
        mluvi = true;
        zaznam.push(u.text);
        setTimeout(() => { u.onstart?.({}); setTimeout(() => { u.onend?.({}); dalsi(); }, 30); }, 5);
      };
      window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        value: {
          getVoices: () => [hlas], speak: (u) => { fronta.push(u); if (!mluvi) dalsi(); },
          cancel: () => { for (const u of fronta) u.onerror?.({ error: 'interrupted' }); fronta = []; mluvi = false; },
          get speaking() { return mluvi; }, get pending() { return fronta.length > 0; }, addEventListener() {},
        },
      });
      puvodni?.dispatchEvent?.(new Event('voiceschanged'));
    });
    await page.waitForFunction(() => document.body.classList.contains('hlas-ok'), null, { timeout: 5_000 });
    const prectiNazev = async (reproduktor, nazev) => {
      await page.evaluate(() => { window.__cteni.length = 0; });
      await reproduktor.click();
      await cekejNa(page, `dokončení čtení „${nazev}“`, () => window.__cteni.length > 0 && !document.querySelector('.tlacitko-hlas[aria-pressed="true"]'));
      const rec = await page.evaluate(() => window.__cteni.join(' '));
      ocekavej(rec === nazev, `tlampač má přečíst „${nazev}“, přečetl „${rec}“`);
    };
    // Každé písmeno tlačítka se dá stisknout i s reproduktorem v jeho rohu.
    const overNazevAKlep = async (text, akce) => {
      await text.scrollIntoViewIfNeeded();
      const vsechnaPismena = await text.evaluate((el, selektor) => {
        const cil = el.closest(selektor);
        if (!cil) return false;
        const hlas = cil.nextElementSibling;
        if (!hlas?.matches('button.tlacitko-hlas')) return false;
        const h = hlas.getBoundingClientRect();
        const stredHlasu = document.elementFromPoint(h.left + h.width / 2, h.top + h.height / 2);
        if (!hlas.contains(stredHlasu)) return false;
        const strom = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let uzel;
        while ((uzel = strom.nextNode())) {
          if (!uzel.textContent.trim()) continue;
          const rozsah = document.createRange();
          rozsah.selectNodeContents(uzel);
          for (const r of rozsah.getClientRects()) {
            if (!r.width || !r.height) continue;
            if (r.left < h.right && r.right > h.left && r.top < h.bottom && r.bottom > h.top) return false;
            const y = r.top + r.height / 2;
            for (const x of [r.left + 1, r.left + r.width / 2, r.right - 1]) {
              if (!cil.contains(document.elementFromPoint(x, y))) return false;
            }
          }
        }
        return true;
      }, akce);
      ocekavej(vsechnaPismena, `název „${await text.innerText()}“ zůstává dosažitelný po celé šířce`);
    };
    await overNazevAKlep(page.locator('#hraj-tlacitko .dok-popisek'), 'button');
    await prectiNazev(page.locator('#hraj-tlacitko + .tlacitko-hlas'), 'Hraj');
    ocekavej(await page.locator('#list').isHidden(), 'přečtení Hraj neotevřelo nabídku');
    await page.evaluate(() => window.globus.akce.tisk());
    const prvniVolbaTisku = page.locator('#tisk[open] .tisk-volba').first();
    const volbaPredCtenim = await prvniVolbaTisku.locator('input').isChecked();
    await overNazevAKlep(prvniVolbaTisku, 'label');
    await prectiNazev(page.locator('#tisk .tisk-volba + .tlacitko-hlas').first(), 'Zeměpisná síť');
    ocekavej(await prvniVolbaTisku.locator('input').isChecked() === volbaPredCtenim, 'Přečtení volby tisku nezměnilo zaškrtnutí.');
    await prectiNazev(page.locator('#tisk .dialog-hlas-zavrit'), 'Zavřít');
    ocekavej(await page.locator('#tisk[open]').isVisible(), 'Přečtení křížku nezavřelo tisk.');
    await page.locator('#tisk .zavrit').click();
    // 🔊 v nadpisu karty přečte i údaje z karty (ne jen název).
    await page.fill('#hledat', 'francie');
    await cekejNaVysledky(page, 'francie');
    const vysledekFrancie = page.locator('#vysledky .vysledek-radek').filter({ has: page.getByText('Francie', { exact: true }) }).first();
    await overNazevAKlep(vysledekFrancie.locator('.nazev'), '[role="option"]');
    await prectiNazev(vysledekFrancie.locator('.tlacitko-hlas'), 'Francie');
    ocekavej(await vysledekFrancie.isVisible() && await page.locator('#info').isHidden(), 'poslech výsledku hledání ponechal otevřený seznam');
    await vysledekFrancie.getByRole('option').click();
    await cekejNa(page, 'načtené údaje před čtením karty Francie', () => /Francie/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || '')
      && [...document.querySelectorAll('#info .fakta dt')].some((d) => /Rozloha/.test(d.textContent)));
    await page.evaluate(() => { window.__cteni.length = 0; document.querySelector('#info .info-hlava .tlacitko-hlas').click(); });
    await page.waitForFunction(() => /Francie/.test(window.__cteni.join(' ')) && /Rozloha/.test(window.__cteni.join(' ')), null, { timeout: 30_000 });
    await page.keyboard.press('Escape');
    // Hlavička na různých stránkách přečte pouze aktuální nadpis.
    for (const stranka of ['skupina:hry', 'vrstvy:offline', 'vrstvy:priroda', 'vrstvy:vzhled', 'vrstvy:barvy']) {
      await page.evaluate((s) => window.globus.ovladani.otevri(s, { fokus: false }), stranka);
      const nadpis = await page.locator('#list-nadpis > span:last-child').innerText();
      await prectiNazev(page.locator('#list .list-hlas'), nadpis);
    }
    // Poslech jednotlivé volby nesmí přejít na jinou stránku, spustit hru ani měnit přepínač nebo filtr.
    await page.evaluate(() => {
      const o = window.globus.ovladani;
      o.otevri('skupina:hry');
      o.zpet();
    });
    const stavListu = () => page.evaluate(() => [window.globus.ovladani.stranka, !!document.querySelector('dialog[open]'),
      document.getElementById('vrstva-pouste').checked, document.querySelector('.list-tema select')?.value || '']);
    for (const [stranka, volba, nazev] of [
      [null, '.list-karta[data-stranka="skupina:hry"]', 'Hry'],
      ['skupina:hry', '.list-dlazdice[data-klic="pexeso"]', 'Pexeso'],
      ['skupina:hry', '.list-tema', 'Všechna témata'],
      ['vrstvy:priroda', '.prepinac:has(#vrstva-pouste)', 'Pouště světa'],
      ['vrstvy:priroda', '#list-zpet', 'Zpět'],
      ['vrstvy:priroda', '#list-zavrit', 'Zavřít'],
    ]) {
      if (stranka) await page.evaluate((s) => window.globus.ovladani.otevri(s), stranka);
      const predPoslechem = await stavListu();
      if (nazev === 'Pexeso') {
        const hra = page.locator(`#list ${volba}`).first();
        await overNazevAKlep(hra.locator('strong'), 'button');
        const sPoslechem = await hra.boundingBox();
        await page.locator('#tlampace').click();
        const bezPoslechu = await hra.boundingBox();
        ocekavej(Math.abs(sPoslechem.width - bezPoslechu.width) < 1 && Math.abs(sPoslechem.height - bezPoslechu.height) < 1, 'poslech nemění rozměry herní dlaždice');
        await page.locator('#tlampace').click();
      }
      await prectiNazev(page.locator(`#list ${volba} + .list-hlas-akce`).first(), nazev);
      ocekavej(JSON.stringify(await stavListu()) === JSON.stringify(predPoslechem), `hlavní nabídka zůstala po předčítání ${volba} nezměněná`);
    }
    await page.evaluate(() => window.globus.ovladani.zavri());
    // Režim „Čti mi nahlas“ (přepínač v horní liště): otevřená karta se přečte sama.
    await page.evaluate(() => document.querySelector('#cteni-tlacitko').click());
    ocekavej(await page.evaluate(() => document.querySelector('#cteni-tlacitko').getAttribute('aria-pressed') === 'true'), 'přepínač „Čti mi nahlas“ v horní liště');
    await page.fill('#hledat', 'čelákovice');
    await cekejNaVysledky(page, 'čelákovice');
    await page.evaluate(() => { window.__cteni.length = 0; });
    await page.keyboard.press('Enter');
    // Při neúspěchu vypsat, co se opravdu přečetlo a co je v kartě (jednou to na vytíženém stroji nedoběhlo).
    await page.waitForFunction(() => /Čelákovice/.test(window.__cteni.join(' ')) && /Obyvatel/.test(window.__cteni.join(' ')), null, { timeout: 30_000 })
      .catch(async (e) => {
        const stav = await page.evaluate(() => ({
          precteno: window.__cteni.join(' | ').slice(0, 300),
          fakta: [...document.querySelectorAll('#info .fakta dt')].map((d) => d.textContent).join(', '),
          nadtitul: document.querySelector('#info .nadtitul')?.textContent.replace(/\u00a0/g, ' '),
        })).catch(() => null);
        throw new Error(`${e.message} – čtení karty Čelákovice: ${JSON.stringify(stav)}`);
      });
    // 🔁 vedle přepínače (jen při čtení nahlas) přečte poslední text znovu; po vypnutí čtení zmizí.
    const znovu = await page.evaluate(async () => {
      const tl = document.getElementById('cteni-znovu');
      const v = { videt: !tl.hidden && getComputedStyle(tl).display !== 'none' };
      const pred = window.__cteni.length;
      tl.click();
      await new Promise((r) => setTimeout(r, 500));
      v.precteno = window.__cteni.slice(pred).join(' ').slice(0, 80);
      return v;
    });
    await page.keyboard.press('Escape');
    await page.evaluate(() => document.querySelector('#cteni-tlacitko').click());
    znovu.poVypnuti = await page.evaluate(() => getComputedStyle(document.getElementById('cteni-znovu')).display === 'none');
    ocekavej(znovu.videt && /Čelákovice/.test(znovu.precteno) && znovu.poVypnuti, `🔁 Přečti znovu (${JSON.stringify(znovu)})`);
    // Nápověda: 🔊 u každé položky a v Nastavení rychlost čtení.
    await spust('napoveda');
    await page.waitForSelector('#napoveda[open] .napoveda-nastaveni', { timeout: 30_000 });
    ocekavej(await page.evaluate(() => document.querySelectorAll('#napoveda .napoveda-polozka .tlacitko-hlas').length >= 20
      && document.querySelectorAll('#napoveda .napoveda-rychlost:not(.napoveda-vek) button').length === 3 && document.querySelectorAll('#napoveda .napoveda-vek button').length === 3), 'nápověda: 🔊 u položek, rychlost čtení a věk hráče');
    await page.evaluate(() => document.querySelector('#napoveda').close());
    // Čísla a jednotky česky celými slovy, cizí slova cizím hlasem (pozdrav německy, anglický název státu).
    const cteni = await page.evaluate(async () => {
      const m = await import('/assets/hlas.js');
      const zprava = document.createElement('p');
      zprava.append('Pozdrav německy: ', Object.assign(document.createElement('span'), { lang: 'de', textContent: 'Guten Tag' }));
      return { cisla: m.proRec('Rozloha 643 801 km², 68,6 mil. obyvatel'), casti: m.castiPrvku(zprava) };
    });
    ocekavej(/643801 kilometrů čtverečních/.test(cteni.cisla) && /milionu/.test(cteni.cisla), `předčítání: čísla a jednotky celými slovy (${cteni.cisla})`);
    ocekavej(cteni.casti.some((c) => typeof c === 'object' && /^de/.test(c.jazyk || c.lang || '') && /Guten Tag/.test(c.text)), `předčítání: cizí slovo se čte svým jazykem (${JSON.stringify(cteni.casti)})`);

    krok('vrstvy: ikonky, křížek zůstane vidět, názvy obcí na satelitu, otázka dne bez upozornění');
    await page.evaluate(() => window.globus.ovladani.otevri('vrstvy:priroda'));
    {
      const pouste = page.locator('label:has(#vrstva-pouste)');
      const byloZapnuto = await page.locator('#vrstva-pouste').isChecked();
      const stavPanelu = () => page.evaluate(() => {
        const panel = document.getElementById('list');
        const tlacitka = [...panel.querySelectorAll('#list-zpet, #list-zavrit')];
        const dosazitelna = tlacitka.every((tl) => {
          const r = tl.getBoundingClientRect();
          return tl.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        });
        const ikonky = [...panel.querySelectorAll('#vrstvy .vrstva-ikona')].filter((i) => i.offsetParent);
        return { dosazitelna, rolovalObsah: panel.querySelector('.list-obsah').scrollTop > 0, posunPanelu: panel.scrollTop,
          ikonek: ikonky.length, bezIkony: ikonky.filter((i) => i.textContent.trim() === '•').length };
      });
      await pouste.click();
      const poKliknuti = await stavPanelu();
      ocekavej(poKliknuti.dosazitelna && poKliknuti.rolovalObsah && poKliknuti.posunPanelu === 0 && await page.locator('#vrstva-pouste').isChecked() !== byloZapnuto,
        `Pouště světa: skutečný klik přepne vrstvu a nechá šipku i křížek na místě (${JSON.stringify(poKliknuti)})`);
      ocekavej(poKliknuti.ikonek >= 15 && !poKliknuti.bezIkony, 'Na glóbu: pojmenované ikony u přepínačů');
      await page.click('#objevuj-tlacitko');
      await page.click('#objevuj-tlacitko');
      const poNavratu = await stavPanelu();
      ocekavej(poNavratu.dosazitelna && poNavratu.rolovalObsah && poNavratu.posunPanelu === 0, 'Po opětovném otevření Objevuj drží seznam místo a záhlaví jde ovládat.');
      await pouste.click();
      await page.click('#list-zpet');
      ocekavej(await page.locator('#list').getAttribute('data-stranka') === 'objevuj', 'Šipka z přírodních vrstev vede zpět do Objevuj.');
      await page.click('#list-zavrit');
    }
    const satelit = await page.evaluate(() => {
      const m = window.globus.map;
      const vidim = () => m.getLayoutProperty('satelit-mista', 'visibility');
      const puvodni = document.querySelector('input[name="podklad"]:checked')?.value;
      document.querySelector('input[name="podklad"][value="politicka"]').click();
      const politicka = vidim();
      document.querySelector('input[name="podklad"][value="satelit"]').click();
      const sat = vidim();
      document.querySelector(`input[name="podklad"][value="${puvodni}"]`)?.click();
      return { politicka, sat };
    });
    ocekavej(satelit.sat === 'visible' && satelit.politicka === 'none', `satelit: názvy měst a vesnic po přiblížení (${JSON.stringify(satelit)})`);

    krok('vesmír: oddálení do vesmíru, přistání přiblížením, žádný skok zpět, Slunce, hvězdy a galaxie, dalekohled');
    // Vesmír se načítá až při první cestě do vesmíru – tady rovnou, ať jdou podmínky níž psát přímo.
    ocekavej(await page.evaluate(async () => !!(await window.globus.nactiVesmir())), 'vesmír se načte (při startu se nenačítá – viz první krok)');
    // Při selhání vypsat, kde vesmír je (kamera, vybrané těleso, co je vidět).
    const stavVesmiru = () => page.evaluate(() => {
      const v = window.globus.vesmir;
      return JSON.stringify({ otevreno: v.otevreno, rezim: v.rezim, stupen: v.stupen, kam: v.kam, R: v.R(), cil: !!v.cil, letD: !!v.letD, prechod: !!v.prechod, sleduj: v.sleduj, vybrane: v.vybrane,
        vybraneDal: v.vybraneDal, vidim: [...v.ukazatele.keys()], w: v.w, h: v.h, zoom: window.globus.map.getZoom(), planeta: window.globus.planety.planeta,
        vyprava: !!window.globus.vypravy?.otevrena, karta: !document.getElementById('info').hidden, dialog: document.querySelector('dialog[open]')?.id || null });
    });
    const cekejVesmir = (fn, popis) => page.waitForFunction(fn, null, { timeout: 30_000, polling: 250 }).catch(async () => { throw new Error(`vesmír: ${popis} – ${await stavVesmiru()}`); });
    await page.evaluate(() => { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); window.globus.map.jumpTo({ center: [15, 30], zoom: 2.5 }); });
    // Sevření prstů na úplně oddáleném glóbu (dotykové události jako z iPadu) poletí do vesmíru, Esc zpátky.
    await page.evaluate(async () => {
      const map = window.globus.map;
      map.jumpTo({ center: [15, 30], zoom: map.getMinZoom() });
      const el = map.getCanvasContainer();
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dotek = (id, x) => new Touch({ identifier: id, target: el, clientX: x, clientY: cy, pageX: x, pageY: cy });
      const posli = (typ, a, b) => el.dispatchEvent(new TouchEvent(typ, {
        touches: typ === 'touchend' ? [] : [a, b], targetTouches: typ === 'touchend' ? [] : [a, b], changedTouches: [a, b], bubbles: true, cancelable: true,
      }));
      posli('touchstart', dotek(1, cx - 160), dotek(2, cx + 160));
      for (let k = 1; k <= 6; k++) {
        await new Promise((ok) => setTimeout(ok, 20));
        posli('touchmove', dotek(1, cx - 160 + k * 20), dotek(2, cx + 160 - k * 20));
      }
      posli('touchend', dotek(1, cx - 40), dotek(2, cx + 40));
    });
    await cekejVesmir(() => window.globus.vesmir.otevreno, 'sevření prstů na oddáleném glóbu poletí do vesmíru');
    await page.keyboard.press('Escape');
    // Když Esc zavřel něco jiného (kartu, výpravu), vypsat co a zmáčknout ho znovu – vesmír se pak musí zavřít.
    const zavrenoHned = await page.waitForFunction(() => !window.globus.vesmir.otevreno && !document.body.classList.contains('ve-vesmiru'), null, { timeout: 10_000, polling: 250 }).then(() => true, () => false);
    if (!zavrenoHned) {
      console.log(`  Esc nezavřel vesmír napoprvé: ${await stavVesmiru()}`);
      await page.keyboard.press('Escape');
    }
    await cekejVesmir(() => !window.globus.vesmir.otevreno && !document.body.classList.contains('ve-vesmiru'), 'Esc zavře vesmír');
    await page.evaluate(() => void window.globus.map.jumpTo({ center: [15, 30], zoom: 2.5 }));
    await page.mouse.move(640, 400);
    for (let i = 0; i < 60 && !(await page.evaluate(() => window.globus.vesmir.otevreno)); i++) {
      await page.mouse.wheel(0, 200);
      await page.waitForTimeout(150);
    }
    await cekejVesmir(() => window.globus.vesmir.otevreno && window.globus.vesmir.ukazatele.has('zeme'), 'po oddálení glóbu není vidět Země');
    ocekavej(await page.evaluate(() => document.body.classList.contains('ve-vesmiru') && !document.getElementById('vesmir-panel').hidden), 'oddálení glóbu vede do vesmíru');
    // Celá soustava se zastaveným časem a kolečkem přibližovat Mars: přistane se na něm samo (bez tlačítka).
    await page.evaluate(() => { const v = window.globus.vesmir; v.rychlost = 0; v.sleduj = null; v.letNaCelou(); });
    await cekejVesmir(() => !window.globus.vesmir.cil && window.globus.vesmir.ukazatele.has('mars'), 'přelet na celou soustavu');
    // Tlačítko ＋ (malé děti bez gest) a sevření prstů ve vesmíru přiblíží.
    const sPred = await page.evaluate(() => window.globus.vesmir.kam.s);
    await page.click('#vesmir .vesmir-zoom-tlacitko[aria-label="Přiblížit"]');
    await page.waitForFunction((s0) => window.globus.vesmir.kam.s > s0 * 1.5 && !window.globus.vesmir.zoomTlacitko, sPred, { timeout: 30_000, polling: 250 }).catch(() => null);
    const sPoPlus = await page.evaluate(() => window.globus.vesmir.kam.s);
    ocekavej(sPoPlus > sPred * 1.5, `tlačítko ＋ ve vesmíru přiblíží (${sPred.toFixed(1)} → ${sPoPlus.toFixed(1)})`);
    await page.evaluate(() => {
      const c = document.querySelector('#vesmir canvas');
      const r = c.getBoundingClientRect();
      const ev = (typ, id, x) => c.dispatchEvent(new PointerEvent(typ, { pointerId: id, pointerType: 'touch', isPrimary: id === 11, clientX: r.left + x, clientY: r.top + 260, bubbles: true }));
      ev('pointerdown', 11, 560);
      ev('pointerdown', 12, 620);
      for (let k = 1; k <= 5; k++) { ev('pointermove', 11, 560 - k * 30); ev('pointermove', 12, 620 + k * 30); }
      ev('pointerup', 11, 410);
      ev('pointerup', 12, 770);
    });
    const sPoPrstech = await page.evaluate(() => window.globus.vesmir.kam.s);
    ocekavej(sPoPrstech > sPoPlus * 1.5, `sevření prstů ve vesmíru přiblíží (${sPoPlus.toFixed(1)} → ${sPoPrstech.toFixed(1)})`);
    await page.evaluate(() => { const v = window.globus.vesmir; v.sleduj = null; v.letNaCelou(); });
    await cekejVesmir(() => !window.globus.vesmir.cil && window.globus.vesmir.ukazatele.has('mars'), 'zpátky na celou soustavu');
    const mars = await page.evaluate(() => { const v = window.globus.vesmir; return v.naObrazovku(v.poloha('mars')); });
    await page.mouse.move(mars.x, mars.y);
    for (let i = 0; i < 90 && (await page.evaluate(() => window.globus.vesmir.otevreno)); i++) await page.mouse.wheel(0, -120);
    await cekejVesmir(() => !window.globus.vesmir.otevreno && window.globus.planety.planeta === 'mars', 'přiblížením k Marsu se na něm přistane');
    // Hned po přistání: přiblížení glóbu Marsu nesmí hodit zpátky do Sluneční soustavy.
    await page.waitForTimeout(1500);
    for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, -100); await page.waitForTimeout(150); }
    await page.waitForTimeout(600);
    ocekavej(await page.evaluate(() => !window.globus.vesmir.otevreno && window.globus.planety.planeta === 'mars'), `přiblížení glóbu Marsu nevede zpátky do vesmíru (${await stavVesmiru()})`);
    // Saturn: prstence se kreslí přes glóbus.
    await page.evaluate(() => window.globus.planety.nastav('saturn'));
    await page.waitForFunction(() => !!document.querySelector('#mapa canvas.prstence'), null, { timeout: 30_000, polling: 250 });
    await page.evaluate(() => window.globus.planety.nastav('slunce'));
    await page.waitForFunction(() => window.globus.map.getLayoutProperty('planeta-obraz-slunce', 'visibility') === 'visible', null, { timeout: 30_000, polling: 250 });
    // Slunce dnes (I061): po rozbalení se načtou dva snímky sondy SDO (tady podvržené – malý obrázek bez sítě).
    await page.route('https://sdo.gsfc.nasa.gov/**', (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><circle cx="4" cy="4" r="4" fill="orange"/></svg>' }));
    const slunceDnes = await page.evaluate(async () => {
      const d = [...document.querySelectorAll('#planety-panel details')].find((x) => /Slunce dnes/.test(x.textContent));
      if (!d) return { je: false };
      d.open = true;
      for (let i = 0; i < 40 && d.querySelectorAll('img:not([hidden])').length < 2; i += 1) await new Promise((ok) => setTimeout(ok, 100));
      const r = { je: true, vidim: d.querySelectorAll('img:not([hidden])').length, popisky: d.querySelectorAll('figcaption').length };
      d.open = false;
      return r;
    });
    await page.unroute('https://sdo.gsfc.nasa.gov/**');
    ocekavej(slunceDnes.je && slunceDnes.vidim === 2 && slunceDnes.popisky === 2, `Slunce dnes: snímky sondy SDO (${JSON.stringify(slunceDnes)})`);
    await page.evaluate(() => [...document.querySelectorAll('#planety-panel button')].find((b) => /Vesmír/.test(b.textContent)).click());
    await page.waitForFunction(() => window.globus.vesmir.otevreno && window.globus.vesmir.vybrane === 'slunce', null, { timeout: 30_000, polling: 250 });
    ocekavej(await page.evaluate(() => !document.querySelector('#mapa canvas.prstence')), 'prstence Saturnu zmizí, když glóbus není Saturn');
    // Měsíce Jupiteru, Halleyova kometa a nástroje ve vesmíru.
    await page.evaluate(() => window.globus.vesmir.vyber('jupiter'));
    await cekejVesmir(() => window.globus.vesmir.ukazatele.has('io') && window.globus.vesmir.ukazatele.has('ganymed'), 'u Jupiteru jsou vidět jeho měsíce');
    await page.evaluate(() => window.globus.vesmir.vyber('halley'));
    await cekejVesmir(() => /2061/.test(document.getElementById('vesmir-panel').textContent), 'karta Halleyovy komety (příště v roce 2061)');
    await page.evaluate(() => [...document.querySelectorAll('#vesmir-panel button')].find((b) => /Dnes večer/.test(b.textContent)).click());
    await page.waitForFunction(() => /Kdy se setmí/.test(document.querySelector('#nebe .nebe-obsah')?.textContent || '') && document.querySelectorAll('#nebe .nebe-den').length === 30, null, { timeout: 30_000, polling: 250 });
    await page.evaluate(() => document.getElementById('nebe').close());
    await page.evaluate(() => [...document.querySelectorAll('#vesmir-panel button')].find((b) => /Vesmírný kvíz/.test(b.textContent)).click());
    await page.waitForSelector('#nastroj-kviz[open] .kviz-volba', { timeout: 30_000 });
    await page.evaluate(() => document.querySelector('#nastroj-kviz .kviz-volba').click());
    ocekavej(await page.evaluate(() => /Správně|Ne tak docela/.test(document.querySelector('#nastroj-kviz .kviz-zprava').textContent)), 'vesmírný kvíz odpoví na volbu');
    await page.evaluate(() => document.getElementById('nastroj-kviz').close());
    await page.evaluate(() => window.globus.vesmir.vyber('slunce', { kamera: false }));
    // Hvězdy a galaxie: stupeň „Mléčná dráha“ v řadě „kde jsem“ (přes přechod ze Sluneční soustavy).
    await page.click('.vesmir-stupen[data-stupen="galaxie"]');
    await cekejVesmir(() => { const v = window.globus.vesmir; return v.rezim === 'dal' && !v.prechod && !v.letD && v.stupen === 'galaxie' && v.ukazateleDal.has('stred'); }, 'stupeň Mléčná dráha');
    ocekavej(await page.evaluate(() => document.querySelector('.vesmir-stupen[aria-current="step"]')?.dataset.stupen === 'galaxie'), 'řada „kde jsem“ svítí u Mléčné dráhy');
    // Andromeda: karta se vzdáleností a dalekohled (s grafickou kartou snímky z Aladin Lite, bez ní – test v CI – slušná zpráva).
    await page.evaluate(() => window.globus.vesmir.ukazDal('andromeda'));
    await cekejVesmir(() => { const v = window.globus.vesmir; return v.vybraneDal === 'andromeda' && !v.letD && v.stupen === 'skupina' && /2,5 milionu světelných let/.test(v.panel.textContent); }, 'karta Andromedy');
    await page.evaluate(() => [...document.querySelectorAll('#vesmir-panel button')].find((b) => /dalekohledem/.test(b.textContent)).click());
    await page.waitForFunction(() => window.globus.obloha.otevreno && !/Načítám/.test(document.querySelector('#obloha-panel .obloha-uvod')?.textContent || 'Načítám'), null, { timeout: 60_000, polling: 250 });
    ocekavej(await page.evaluate(() => { const t = document.getElementById('obloha-panel').textContent; return /Andromed|grafickou kartou/.test(t) && /Zpět do vesmíru/.test(t); }), 'dalekohled ukáže Andromedu (nebo vysvětlí, co potřebuje) a nabídne cestu zpět do vesmíru');
    // Planety a Měsíc v dalekohledu (jen když se dalekohled opravdu načetl – v CI bez grafické karty ne).
    if (await page.evaluate(() => !!window.globus.obloha.planety)) {
      await cekejNa(page, 'planety v dalekohledu', () => (window.globus.obloha.planety.getSources?.() || window.globus.obloha.planety.sources || []).length === 8, null, 20_000);
    }
    await page.keyboard.press('Escape');
    ocekavej(await page.evaluate(() => { const v = window.globus.vesmir; return !window.globus.obloha.otevreno && v.otevreno && v.rezim === 'dal' && v.vybraneDal === 'andromeda'; }), 'Esc z dalekohledu vede zpátky do vesmíru k Andromedě');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !window.globus.vesmir.otevreno && !document.body.classList.contains('ve-vesmiru'), null, { timeout: 30_000, polling: 250 });
    await page.fill('#hledat', 'galaxie v andromede');
    await page.waitForFunction(() => window.globus.hledani.radky.some((r) => r.e?.druh === 'obloha' && /Andromed/.test(r.e.name)), null, { timeout: 30_000, polling: 250 });
    await page.fill('#hledat', '');

    krok('rádia světa: karta místa a přehrávač (bez zvuku)');
    // Žádný skutečný zvuk ani stahování streamu: play() jen ohlásí, že rádio hraje.
    await page.evaluate(() => {
      HTMLMediaElement.prototype.play = function play() { setTimeout(() => this.dispatchEvent(new Event('playing')), 30); return Promise.resolve(); };
      HTMLMediaElement.prototype.load = function load() {};
    });
    await page.evaluate(() => { if (!document.getElementById('vrstva-radia').checked) document.getElementById('vrstva-radia').click(); });
    await page.waitForFunction(() => window.globus.radia?.data && window.globus.map.getLayoutProperty('radia-body', 'visibility') === 'visible', null, { timeout: 30_000 });
    const radio = await page.evaluate(async () => {
      const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
      const R = window.globus.radia;
      const praha = R.data.mista.features.find((f) => f.properties.s === 'CZE').properties;
      await R.api.ukazMisto(praha.i);
      const v = { misto: praha.n, radku: document.querySelectorAll('#info .radio-stanice').length, okoli: document.querySelectorAll('#info .radia-okoli .stitek').length };
      document.querySelector('#info .radio-stanice').click();
      for (let i = 0; i < 40 && R.stav !== 'hraje'; i++) await cekej(25);
      v.hraje = R.stav;
      v.radek = document.querySelector('#info .radio-stanice').classList.contains('hraje');
      v.prehravac = !document.getElementById('radio-prehravac').hidden && /hraje/.test(document.body.className);
      v.kruh = JSON.stringify(window.globus.map.getFilter('radia-hraje')).includes(String(praha.i));
      document.querySelector('#radio-prehravac .radio-hlavni').click();
      v.pauza = R.stav;
      [...document.querySelectorAll('#radio-prehravac button')].find((b) => b.getAttribute('aria-label') === 'Vypnout rádio').click();
      v.konec = R.stav;
      v.skryty = document.getElementById('radio-prehravac').hidden;
      document.querySelector('#info .zavrit')?.click();
      document.getElementById('vrstva-radia').click();
      return v;
    });
    ocekavej(radio.radku > 0 && radio.okoli > 0 && radio.hraje === 'hraje' && radio.radek && radio.prehravac && radio.kruh, `rádia: karta místa, ▶ hraje, přehrávač a kroužek na mapě (${JSON.stringify(radio)})`);
    ocekavej(radio.pauza === 'pauza' && radio.konec === 'stop' && radio.skryty, `rádia: pauza a vypnutí (${JSON.stringify(radio)})`);
    // Nefunkční rádio (A044): zapamatuje se na týden podle id stanice; nové načtení dat ho označí, přehrání ho zase smaže.
    const nevysila = await page.evaluate(async () => {
      const R = window.globus.radia;
      const id = R.idStanice(0);
      localStorage.setItem('globus-radia-nefunkcni', JSON.stringify({ [id]: Date.now(), stara: Date.now() - 8 * 24 * 3600 * 1000 }));
      const kopie = Object.create(Object.getPrototypeOf(R));
      Object.assign(kopie, { data: null, podleMista: new Map(), nefunguje: new Set() });
      kopie.nastavData(R.data);
      const v = { oznaceno: kopie.nefunguje.has(0), pocet: kopie.nefunguje.size };
      localStorage.removeItem('globus-radia-nefunkcni');
      return v;
    });
    ocekavej(nevysila.oznaceno && nevysila.pocet === 1, `rádia: nefunkční stanice se pamatuje týden (${JSON.stringify(nevysila)})`);
    // ♥ Oblíbená rádia: 🤍 v kartě přidá, karta pak ukáže „❤️ Moje rádia“ (klepnutí pustí), ❤️ v přehrávači odebere.
    const oblibena = await page.evaluate(async () => {
      const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
      const R = window.globus.radia;
      localStorage.removeItem('globus-radia-oblibena');
      const praha = R.data.mista.features.find((f) => f.properties.s === 'CZE').properties;
      await R.api.ukazMisto(praha.i);
      const v = { srdci: document.querySelectorAll('#info .radio-srdce').length, mojeNejdriv: !!document.querySelector('#info .radia-oblibena') };
      document.querySelector('#info .radio-srdce').click();
      v.ulozeno = JSON.parse(localStorage.getItem('globus-radia-oblibena') || '[]').length;
      v.plne = document.querySelector('#info .radio-srdce').getAttribute('aria-pressed');
      await R.api.ukazMisto(praha.i);
      v.moje = document.querySelectorAll('#info .radia-oblibena .stitek').length;
      document.querySelector('#info .radia-oblibena .stitek').click();
      for (let i = 0; i < 40 && R.stav !== 'hraje'; i++) await cekej(25);
      v.hraje = R.stav;
      const srdceHrac = document.querySelector('#radio-prehravac .radio-oblibene');
      v.hrac = srdceHrac?.textContent;
      srdceHrac?.click();
      v.odebrano = JSON.parse(localStorage.getItem('globus-radia-oblibena') || '[]').length;
      v.hracPo = document.querySelector('#radio-prehravac .radio-oblibene')?.textContent;
      [...document.querySelectorAll('#radio-prehravac button')].find((b) => b.getAttribute('aria-label') === 'Vypnout rádio')?.click();
      document.querySelector('#info .info-ovladani .zavrit')?.click();
      if (document.getElementById('vrstva-radia').checked) document.getElementById('vrstva-radia').click();
      localStorage.removeItem('globus-radia-oblibena');
      return v;
    });
    ocekavej(oblibena.srdci > 0 && !oblibena.mojeNejdriv && oblibena.ulozeno === 1 && oblibena.plne === 'true' && oblibena.moje === 1 && oblibena.hraje === 'hraje'
      && oblibena.hrac === '❤️' && oblibena.odebrano === 0 && oblibena.hracPo === '🤍', `oblíbená rádia (${JSON.stringify(oblibena)})`);
    // Telefon: 🎲 v přehrávači jen přeletí a hraje (velká karta by přehrávač i s kostkou zakryla);
    // v kartě je 🎲 přichycené dole, takže jde házet dokola.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(async () => {
      document.getElementById('vrstva-radia').click();
      const R = window.globus.radia;
      const praha = R.data.mista.features.find((f) => f.properties.s === 'CZE').properties;
      await R.api.ukazMisto(praha.i);
    });
    // Výběr sousedního města nechá na mapě vidět i jeho značku. Cílové místo vezmeme z otevřené karty,
    // střed volné mapy určíme podle skutečných panelů, nezávisle na tom, jak jej počítá aplikace.
    const prvniStanice = page.locator('#info .radio-stanice').first();
    for (const [width, height] of [[568, 320], [844, 390], [390, 844]]) {
      await page.setViewportSize({ width, height });
      if (width === 568) {
        // Dřív se přichycená volba náhodného rádia překrývala s hlavičkou a žádná stanice nešla vybrat.
        await page.locator('#info').evaluate((el) => el.style.setProperty('--pismo', '1.6'));
        await page.locator('#info .radia-uvod .stitek').last().click();
        const volbaViditelna = await page.locator('#info .radia-filtr-vyber').first().evaluate((el) => {
          const r = el.getBoundingClientRect();
          return el === document.activeElement && el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
        });
        ocekavej(volbaViditelna, 'zkratka k náhodnému rádiu odkryje a zaměří výběr světadílu');
        await page.locator('#info .radia-uvod .stitek').first().click();
      }
      const puvodni = await prvniStanice.getAttribute('data-stanice');
      await page.locator('#info .radia-okoli .stitek').first().click();
      await cekejNa(page, 'přelet k jiné stanici se stejnou otevřenou kartou', (i) => {
        const j = document.querySelector('#info:not([hidden]) .radio-stanice')?.dataset.stanice;
        return j && j !== i && !window.globus.map.isMoving();
      }, puvodni);
      const poloha = await page.evaluate(() => {
        const { map, radia } = window.globus;
        const id = Number(document.querySelector('#info .radio-stanice').dataset.stanice);
        const { n, bod } = radia.misto(radia.stanice(id).misto);
        const { x, y } = map.project(bod);
        const platno = map.getContainer().getBoundingClientRect();
        const hlavicka = document.querySelector('.hlavicka').getBoundingClientRect();
        const karta = document.getElementById('info').getBoundingClientRect();
        const dok = document.querySelector('.akce').getBoundingClientRect();
        const sirka = innerWidth > innerHeight;
        const pravy = sirka ? karta.left : platno.right;
        const spodni = sirka ? dok.top : karta.top;
        const px = platno.left + x, py = platno.top + y;
        return {
          misto: n, x: (px - platno.left) / (pravy - platno.left), y: (py - hlavicka.bottom) / (spodni - hlavicka.bottom),
          naMape: !!document.elementFromPoint(px, py)?.closest('.maplibregl-canvas-container'),
        };
      });
      ocekavej(poloha.naMape && Math.abs(poloha.x - 0.5) <= 0.18 && Math.abs(poloha.y - 0.5) <= 0.18,
        `stanice uprostřed odkryté mapy při otevřené kartě ${width}×${height} (${JSON.stringify(poloha)})`);
      if (width === 568) await page.locator('#info').evaluate((el) => el.style.removeProperty('--pismo'));
    }
    await page.locator('#info .radio-stanice').first().click();
    await cekejNa(page, 'spuštěný přehrávač rádia', () => window.globus.radia.stav === 'hraje');
    await page.locator('#objevuj-tlacitko .dok-popisek').click();
    ocekavej(await page.locator('#list').isVisible(), 'Objevuj lze otevřít přímo z karty hrající stanice');
    await page.locator('#list-zavrit').click();
    const zavritKartuRadia = page.locator('#info .info-ovladani .zavrit');
    if (await zavritKartuRadia.isVisible()) await zavritKartuRadia.click();
    for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) {
      await page.setViewportSize({ width, height });
      const rozmeryDoku = () => page.locator('.dok-tlacitko, #domu').evaluateAll((tlacitka) => tlacitka.map((b) => {
        const { x, y, width, height } = b.getBoundingClientRect();
        return [x, y, width, height];
      }));
      await page.locator('#radio-prehravac .radio-hlavni').waitFor();
      const sPoslechem = await rozmeryDoku();
      const prekryti = await page.evaluate(() => {
        const r = document.getElementById('radio-prehravac').getBoundingClientRect();
        const chyby = [];
        for (const b of document.querySelectorAll('.dok-tlacitko, #domu, .dok-volba .tlacitko-hlas')) {
          const box = b.getBoundingClientRect();
          if (r.left < box.right && box.left < r.right && r.top < box.bottom && box.top < r.bottom) chyby.push(b.id || b.getAttribute('aria-label'));
        }
        return chyby;
      });
      ocekavej(!prekryti.length, `rádio zakrývá ovládání glóbu na ${width}×${height}: ${prekryti.join(', ')}`);
      await page.locator('#tlampace').click();
      const bezPoslechu = await rozmeryDoku();
      ocekavej(sPoslechem.length === 4 && bezPoslechu.every((r, i) => r.every((v, j) => Math.abs(v - sPoslechem[i][j]) < 1)),
        `dok drží polohu i rozměry při přepnutí poslechu na ${width}×${height} (${JSON.stringify({ sPoslechem, bezPoslechu })})`);
      await page.locator('#tlampace').click();
      await page.locator('#objevuj-tlacitko .dok-popisek').click();
      ocekavej(await page.locator('#list').isVisible() && await page.locator('#objevuj-tlacitko').getAttribute('aria-expanded') === 'true',
        `při poslechu rádia lze na ${width}×${height} otevřít Objevuj`);
      await page.locator('#list-zavrit').click();
    }
    await page.setViewportSize({ width: 390, height: 844 });
    const kostka = await page.evaluate(async () => {
      const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
      const R = window.globus.radia;
      const praha = R.data.mista.features.find((f) => f.properties.s === 'CZE').properties;
      const pred = R.ted;
      [...document.querySelectorAll('#radio-prehravac button')].find((b) => b.getAttribute('aria-label') === 'Náhodné rádio ze světa').click();
      for (let i = 0; i < 80 && R.ted === pred; i++) await cekej(25);
      await cekej(300);
      const prehravac = document.getElementById('radio-prehravac');
      const v = { jine: R.ted !== pred, karta: !document.getElementById('info').hidden, prehravac: !prehravac.hidden && getComputedStyle(prehravac).display !== 'none' };
      await R.api.ukazMisto(praha.i);
      const pata = document.querySelector('#info .radia-pata');
      const r = pata?.getBoundingClientRect();
      v.pataPosledni = pata === document.querySelector('#info').lastElementChild;
      v.pataVidet = !!r && r.height > 0 && r.bottom <= innerHeight + 1 && r.top >= 0;
      const ted = R.ted;
      pata?.querySelector('.radia-kostka').click();
      for (let i = 0; i < 80 && R.ted === ted; i++) await cekej(25);
      await cekej(300);
      v.znovu = R.ted !== ted && !document.getElementById('info').hidden && !!document.querySelector('#info .radia-pata .radia-kostka');
      [...document.querySelectorAll('#radio-prehravac button')].find((b) => b.getAttribute('aria-label') === 'Vypnout rádio')?.click();
      document.querySelector('#info .info-ovladani .zavrit')?.click();
      document.getElementById('vrstva-radia').click();
      return v;
    });
    // Otevírání karty bez přeletu má ponechat původní místo uprostřed odkryté mapy.
    // Očekávaný bod vychází z viditelných hran panelů, bez použití výpočtu kamery aplikace.
    {
      await page.evaluate(() => {
        document.querySelector('#vrstvy-vychozi').click();
        window.globus.map.jumpTo({ center: [15, 49], zoom: 6, bearing: 0, pitch: 0 });
      });
      const stredMeziPanely = () => page.evaluate(() => {
        const hlavicka = document.querySelector('.hlavicka').getBoundingClientRect();
        const karta = document.querySelector('#info').getBoundingClientRect();
        const dok = document.querySelector('.akce').getBoundingClientRect();
        const vpravo = innerWidth > innerHeight && karta.width ? karta.left : innerWidth;
        const dole = Math.min(dok.height ? dok.top : innerHeight, innerWidth < innerHeight && karta.height ? karta.top : innerHeight);
        return [vpravo / 2, (hlavicka.bottom + dole) / 2];
      });
      const zemepisnyBod = (misto) => page.evaluate((p) => window.globus.map.unproject(p).toArray(), misto);
      const overBod = (bod, misto, popis) => cekejNa(page, popis, ({ bod, misto }) => {
        const p = window.globus.map.project(bod);
        return Math.hypot(p.x - misto[0], p.y - misto[1]) < 12;
      }, { bod, misto });
      const sbalit = page.locator('#info .karta-sbalit');
      const zavrit = page.locator('#info .info-ovladani .zavrit');
      // Po zavření rádia se prostor pro mapu přeměří v dalším snímku.
      await overBod([15, 49], await stredMeziPanely(), 'střed před otevřením karty bez rádia');
      const puvodni = await zemepisnyBod(await stredMeziPanely());
      await page.evaluate(() => { window.globus.ukazStat('CZE'); });
      await sbalit.waitFor();
      await overBod(puvodni, await stredMeziPanely(), 'střed po otevření dlouhé karty');
      await page.setViewportSize({ width: 844, height: 390 });
      await overBod(puvodni, await stredMeziPanely(), 'střed po otočení telefonu s kartou');
      await page.setViewportSize({ width: 390, height: 844 });
      await overBod(puvodni, await stredMeziPanely(), 'střed po návratu na výšku');
      await sbalit.click();
      await overBod(puvodni, await stredMeziPanely(), 'střed po sbalení karty');
      await zavrit.click();
      await overBod(puvodni, await stredMeziPanely(), 'střed po zavření karty');

      // Dítě drží mapu. Změna panelu mu nesmí vytáhnout místo zpod prstu ani mapu vrátit po puštění.
      await page.evaluate(() => { window.globus.ukazStat('CZE'); });
      await overBod(puvodni, await stredMeziPanely(), 'střed před ručním tahem');
      const [x, y] = await stredMeziPanely();
      const uchopeny = await zemepisnyBod([x, y]);
      await page.mouse.move(x, y);
      await page.mouse.down();
      try {
        await page.mouse.move(x + 36, y, { steps: 4 });
        await sbalit.evaluate((tl) => tl.click());
        await page.mouse.move(x + 80, y, { steps: 5 });
        await overBod(uchopeny, [x + 80, y], 'místo pod prstem při sbalení karty během tahu');
        await page.waitForTimeout(300); // puštění v klidu bez setrvačného posunu
      } finally {
        await page.mouse.up();
      }
      await page.waitForTimeout(400);
      await overBod(uchopeny, [x + 80, y], 'mapa po puštění zůstala v ručně zvolené poloze');
      await zavrit.click();
    }
    // Velké písmo na úzkém telefonu (A090, C066): nic nepřeteče přes okraj – Objevuj, pas, nápověda, seznam států.
    const preteka = await page.evaluate(async () => {
      const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
      const m = await import(`/assets/pristupnost.js?v=${v}`);
      m.nastavVelikostPisma(1.6);
      const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
      const out = [];
      // I nová okna a minihry (K258): listy k tisku, Česko v číslech, sbírka zvířat, Zvířata do domečků, Kterým směrem?
      for (const a of ['pas', 'napoveda', 'seznamStatu', 'listyKTisku', 'ceskoVCislech', 'sbirkaZvirat', 'domecky', 'kterymSmerem']) { // Objevuj je List, ne dialog
        for (const d of document.querySelectorAll('dialog[open]')) d.close();
        window.globus.akce[a]();
        for (let i = 0; i < 40 && !document.querySelector('dialog[open]'); i += 1) await cekej(100);
        await cekej(600);
        const d = document.querySelector('dialog[open]');
        if (!d) continue;
        out.push(...[...d.querySelectorAll('*')].filter((e) => {
          const cs = getComputedStyle(e);
          if (['auto', 'scroll', 'hidden'].includes(cs.overflowX)) return false;
          // Stránky pasu-knížky (B055) leží záměrně vedle sebe ve vodorovně rolovaném pruhu – mimo obrazovku nejsou chybou.
          if (e.closest('.pas-knizka')) return false;
          const r = e.getBoundingClientRect();
          return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1);
        }).slice(0, 2).map((e) => `${a}: ${e.tagName}.${String(e.className).slice(0, 30)}`));
        d.close();
      }
      m.nastavVelikostPisma(1);
      return out;
    });
    await page.setViewportSize({ width: 1280, height: 800 });
    ocekavej(!preteka.length, `velké písmo na telefonu nepřeteče (${preteka.join(', ')})`);
    ocekavej(kostka.jine && !kostka.karta && kostka.prehravac && kostka.pataPosledni && kostka.pataVidet && kostka.znovu,
      `rádia na telefonu: kostka v přehrávači bez karty, v kartě 🎲 vždy vidět (${JSON.stringify(kostka)})`);
    // Teď hraje: písnička z vysílání se ověří v katalogu iTunes a ukáže nad přehrávačem s odkazy do Spotify a YouTube
    // (nové okno). Platforma rádia (Triton) i katalog jsou podvržené – test nic nestahuje a nic nehraje.
    const HLAVICKY_PISNE = { 'access-control-allow-origin': '*' };
    await page.route('https://np.tritondigital.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/xml', headers: HLAVICKY_PISNE,
      body: '<?xml version="1.0" encoding="UTF-8"?><nowplaying-info-list><nowplaying-info mountName="TESTAAC" type="track">'
        + '<property name="cue_title"><![CDATA[Bohemian Rhapsody]]></property><property name="track_artist_name"><![CDATA[QUEEN]]></property>'
        + '</nowplaying-info></nowplaying-info-list>' }));
    await page.route('https://itunes.apple.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: HLAVICKY_PISNE,
      body: JSON.stringify({ resultCount: 2, results: [{ kind: 'song', artistName: 'Queen', trackName: 'We Will Rock You' },
        { kind: 'song', artistName: 'Queen', trackName: 'Bohemian Rhapsody (Remastered 2011)', artworkUrl100: 'https://obaly.test/100x100bb.png' }] }) }));
    await page.route('https://obaly.test/**', (r) => r.fulfill({ status: 200, contentType: 'image/png',
      body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') }));
    const tedHraje = await page.evaluate(async () => {
      const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
      const R = window.globus.radia;
      await R.nacti();
      const i = R.data.stanice.findIndex((s) => /streamtheworld|livestream-redirect/.test(s[2]));
      const puvodni = R.data.stanice[i][2];
      R.data.stanice[i][2] = 'https://playerservices.streamtheworld.com/api/livestream-redirect/TESTAAC.aac';
      R.hraj(i);
      for (let t = 0; t < 40 && R.stav !== 'hraje'; t += 1) await cekej(50);
      for (let t = 0; t < 100 && !document.querySelector('#radio-prehravac .radio-pisen'); t += 1) await cekej(100);
      const b = document.querySelector('#radio-prehravac .radio-pisen');
      const v = {
        text: b?.textContent, obal: b?.querySelector('img.radio-obal')?.src, trida: document.body.classList.contains('radio-s-pisni'),
        odkazy: [...(b?.querySelectorAll('a') || [])].map((a) => ({ text: a.textContent, href: a.href, target: a.target, rel: a.rel })),
        zamcena: navigator.mediaSession?.metadata?.title,
      };
      R.pauza();
      v.poPauze = !document.querySelector('#radio-prehravac .radio-pisen') && !document.body.classList.contains('radio-s-pisni');
      R.zastav();
      R.data.stanice[i][2] = puvodni;
      return v;
    });
    await page.unroute('https://np.tritondigital.com/**');
    await page.unroute('https://itunes.apple.com/**');
    await page.unroute('https://obaly.test/**');
    // Šetření dotazů (služba Glóbu má denní limit): po změně písničky se známou délkou se další dotaz pošle až před
    // jejím koncem, první písnička po naladění se hlídá normálně, rádio, které dlouho nic neposílá, se ptá řidčeji.
    const planDotazu = await page.evaluate(async () => {
      const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
      const { TedHraje } = await import(`/assets/radio-pisen.js?v=${v}`);
      const t = new TedHraje(() => {});
      const s = { id: 'test', url: 'https://radio.test/proud', nazev: 'Testovací rádio' };
      t.stanice = s;
      t.katalog.set('queen we will rock you', { kind: 'song', artistName: 'Queen', trackName: 'We Will Rock You', trackTimeMillis: 122_000 });
      t.katalog.set('queen bohemian rhapsody', { kind: 'song', artistName: 'Queen', trackName: 'Bohemian Rhapsody', trackTimeMillis: 354_000 });
      t.katalog.set('queen radio ga ga', { kind: 'song', artistName: 'Queen', trackName: 'Radio Ga Ga', trackTimeMillis: 100_000 });
      await t.zpracuj('Queen - We Will Rock You', s, 0);
      const plan = { prvni: t.dalsiDotaz() };
      await t.zpracuj('Queen - Bohemian Rhapsody', s, Date.now() - 20_000);
      plan.dlouha = t.dalsiDotaz();
      await t.zpracuj('Queen - Radio Ga Ga', s, Date.now() - 20_000);
      plan.kratka = t.dalsiDotaz();
      for (let i = 0; i < 6; i += 1) await t.zpracuj('', s, Date.now());
      plan.ticho = t.dalsiDotaz();
      for (let i = 0; i < 12; i += 1) await t.zpracuj('', s, Date.now());
      plan.dlouheTicho = t.dalsiDotaz();
      t.zastav();
      // Písnička, kterou katalog nezná, se ukáže podle rádia (s hledáním); zprávy, pořad a název rádia ne.
      // Po třech prázdných odpovědích po sobě přehrávač řekne, že rádio název neposílá.
      const zmeny = [];
      const t2 = new TedHraje((x) => zmeny.push(x));
      const s2 = { id: 'test2', url: 'https://radio.test/proud2', nazev: 'Fresh radio 103.6' };
      t2.stanice = s2;
      for (const k of ['in memory thousand stories', 'fresh radio bud fresh', 'ranni vc repriza']) t2.katalog.set(k, null);
      await t2.zpracuj('IN MEMORY - THOUSAND STORIES', s2, 0);
      plan.mimoKatalog = zmeny.at(-1) && [zmeny.at(-1).overeno, zmeny.at(-1).hledat, zmeny.at(-1).spotify];
      await t2.zpracuj('!!! FRESH RADIO - BUD FRESH', s2, 0);
      plan.nazevRadia = zmeny.at(-1);
      await t2.zpracuj('Ranní VC - repríza', s2, 0);
      plan.porad = zmeny.at(-1);
      for (let i = 0; i < 3; i += 1) await t2.zpracuj('Zprávy -', s2, 0);
      plan.bezNazvu = t2.bezNazvu;
      t2.zastav();
      return plan;
    });
    ocekavej(planDotazu.prvni === 20_000 && planDotazu.dlouha > 295_000 && planDotazu.dlouha <= 300_000 && planDotazu.kratka > 45_000 && planDotazu.kratka <= 50_000
      && planDotazu.ticho === 60_000 && planDotazu.dlouheTicho === 180_000
      && planDotazu.mimoKatalog?.[0] === false && planDotazu.mimoKatalog[1] === 'IN MEMORY THOUSAND STORIES'
      && planDotazu.mimoKatalog[2] === 'https://open.spotify.com/search/IN%20MEMORY%20THOUSAND%20STORIES'
      && planDotazu.nazevRadia === null && planDotazu.porad === null && planDotazu.bezNazvu === true,
    `Teď hraje: další dotaz až před koncem písničky, písnička mimo katalog, pořady ne (${JSON.stringify(planDotazu)})`);
    ocekavej(/Bohemian Rhapsody/.test(tedHraje.text) && /Queen/.test(tedHraje.text) && tedHraje.odkazy.length === 2
      && tedHraje.odkazy.every((a) => a.target === '_blank' && /noopener/.test(a.rel))
      && tedHraje.odkazy[0].href === 'https://open.spotify.com/search/Queen%20Bohemian%20Rhapsody'
      && tedHraje.odkazy[1].href === 'https://www.youtube.com/results?search_query=Queen%20Bohemian%20Rhapsody'
      && tedHraje.obal === 'https://obaly.test/200x200bb.png' && tedHraje.trida && tedHraje.poPauze
      && (tedHraje.zamcena === undefined || /Bohemian/.test(tedHraje.zamcena)), `Teď hraje: písnička s odkazy do Spotify a YouTube (${JSON.stringify(tedHraje)})`);
    // Náhodné rádio podle světadílu a stylu: 🎲 hraje jen takové rádio; když žádné není, stejný styl odjinud.
    const nahodneFiltr = await page.evaluate(async () => {
      const R = window.globus.radia;
      const kont = (i) => R.api.info()[R.data.mista.features[R.data.stanice[i][0]].properties.s]?.kont;
      localStorage.setItem('globus-radia-nahodne', JSON.stringify({ k: 'afrika', s: 'zpravy' }));
      const v = { kostka: R.textKostky(), kde: [], styl: [] };
      for (let n = 0; n < 4; n += 1) {
        await R.nahodne();
        v.kde.push(kont(R.ted));
        v.styl.push(/news|talk|noticias|nachrichten|zpravodaj|information|sports?\b|public radio|speech/.test(`${R.data.stanice[R.ted][4]} ${R.data.stanice[R.ted][1]}`.toLowerCase()));
      }
      localStorage.setItem('globus-radia-nahodne', JSON.stringify({ k: 'oceanie', s: 'latino' }));
      await R.nahodne();
      v.odjinud = [kont(R.ted), /latin|salsa|merengue|bachata|reggaeton|cumbia|tropical|tango|samba|bossa|banda|ranchera|vallenato|baladas|espa/.test(`${R.data.stanice[R.ted][4]} ${R.data.stanice[R.ted][1]}`.toLowerCase())];
      // Elektro a techno zvlášť od tance; karta místa pak ukáže nejbližší rádia toho stylu (nejvýš 8, klepnutím hrají).
      const ELEKTRO = /electro|techno|house|trance|\bedm\b|drum.?(and|n|&).?bass|\bdnb\b|dubstep|minimal|psytrance|darkpsy|\bgoa\b|hardstyle|breakbeat|synth|\bidm\b/;
      localStorage.setItem('globus-radia-nahodne', JSON.stringify({ k: '', s: 'elektro' }));
      await R.nahodne();
      v.elektro = [R.textKostky(), ELEKTRO.test(`${R.data.stanice[R.ted][4]} ${R.data.stanice[R.ted][1]}`.toLowerCase())];
      R.zastav();
      const bod = R.data.mista.features[R.data.stanice[R.ted ?? 0]?.[0] ?? 0].geometry.coordinates;
      const st = R.radiaStylu(bod);
      v.stylu = [...(st?.querySelectorAll('.stitek') || [])].map((b) => ELEKTRO.test(`${R.data.stanice[b.dataset.stanice][4]} ${R.data.stanice[b.dataset.stanice][1]}`.toLowerCase()));
      v.styly = (await import(`/assets/radia.js?v=${[...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1]}`)).STYLY.map(([id]) => id).join();
      localStorage.removeItem('globus-radia-nahodne');
      v.bezVolby = R.textKostky();
      R.zastav();
      document.querySelector('#info .info-ovladani .zavrit')?.click();
      return v;
    });
    ocekavej(nahodneFiltr.kostka === 'Náhodné rádio: Afrika · Zprávy a povídání' && nahodneFiltr.kde.every((k) => k === 'afrika') && nahodneFiltr.styl.every(Boolean)
      && nahodneFiltr.odjinud[0] !== 'oceanie' && nahodneFiltr.odjinud[1] && nahodneFiltr.bezVolby === 'Náhodné rádio ze světa'
      && nahodneFiltr.elektro[0] === 'Náhodné rádio: Elektro, techno a house' && nahodneFiltr.elektro[1]
      && nahodneFiltr.stylu.length >= 3 && nahodneFiltr.stylu.length <= 8 && nahodneFiltr.stylu.every(Boolean)
      && /tanec,elektro/.test(nahodneFiltr.styly) && /duchovni/.test(nahodneFiltr.styly) && /film/.test(nahodneFiltr.styly),
    `náhodné rádio podle světadílu a stylu (${JSON.stringify(nahodneFiltr)})`);

    krok('ovládání 5: přechody mezi aktivitami – výprava z dlaždice zavře kvíz, šipky pod Listem, klávesy pod oknem, Hledačka, poklad');
    {
      // Výprava z dlaždice (Po Labi) nad rozehraným kvízem: kvíz se zavře jako při cestě přes výběr výprav.
      // Pak List nad výpravou: šipky výpravě nepatří, ani když je fokus na nadpisu Listu (po otevření tam je).
      const vyprava = await page.evaluate(async () => {
        const g = window.globus;
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        for (const d of document.querySelectorAll('dialog[open]')) d.close();
        g.kviz.otevri();
        const r = { kvizPred: g.kviz.otevreny };
        g.akce.vypravaLabe();
        for (let i = 0; i < 50 && document.getElementById('vyprava').hidden; i += 1) await cekej(100);
        Object.assign(r, { kvizPo: g.kviz.otevreny, vyprava: !document.getElementById('vyprava').hidden });
        let sipek = 0;
        const spion = (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') sipek += 1; };
        document.addEventListener('keydown', spion);
        g.ovladani.otevri('hraj', { fokus: true });
        r.fokus = document.activeElement?.id;
        document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        g.ovladani.zavri();
        document.activeElement?.blur();
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
        document.removeEventListener('keydown', spion);
        r.sipek = sipek;
        document.querySelector('#vyprava .zavrit')?.click();
        return r;
      });
      ocekavej(vyprava.kvizPred && !vyprava.kvizPo && vyprava.vyprava && vyprava.fokus === 'list-nadpis' && vyprava.sipek === 1,
        `výprava z dlaždice zavře kvíz, šipka pod Listem výpravu neposune (${JSON.stringify(vyprava)})`);

      // Kvíz pod otevřeným oknem (nápověda) nedostane 1–4 – dítě by odpovídalo do kvízu, který nevidí.
      const podOknem = await page.evaluate(async () => {
        const g = window.globus;
        const k = g.kviz;
        Object.assign(k.nastaveni, { tema: 'staty', rezim: 'poznej', oblast: '01_Evropa', hraci: '1', vyber: 'vse' });
        k.otevri();
        await k.start();
        await g.akce.napoveda();
        const r = { okno: document.getElementById('napoveda').open };
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }));
        r.vOkne = !!k.vyreseno;
        document.getElementById('napoveda').close();
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }));
        r.bezOkna = !!k.vyreseno;
        k.zavri();
        k.zahodPauzu?.();
        return r;
      });
      ocekavej(podOknem.okno && !podOknem.vOkne && podOknem.bezOkna, `kvíz pod otevřenou nápovědou na 1 neodpoví (${JSON.stringify(podOknem)})`);

      // Hledačka: kvíz (klávesa K) ji ukončí – jinak by si dál brala klepnutí do mapy; Esc ji ukončí taky.
      const hledacka = await page.evaluate(async () => {
        const g = window.globus;
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        g.akce.hledacka();
        for (let i = 0; i < 100 && !g.hledacka?.aktivni; i += 1) await cekej(100);
        const r = { start: !!g.hledacka?.aktivni };
        g.akce.kviz();
        await cekej(100);
        Object.assign(r, { poKvizu: g.hledacka?.aktivni, kviz: g.kviz.otevreny, panel: !!document.querySelector('.hledacka-panel') });
        g.kviz.zavri();
        g.akce.hledacka();
        for (let i = 0; i < 100 && !g.hledacka?.aktivni; i += 1) await cekej(100);
        r.znovu = !!g.hledacka?.aktivni;
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
        await cekej(100);
        Object.assign(r, { poEsc: g.hledacka?.aktivni, panelPoEsc: !!document.querySelector('.hledacka-panel') });
        return r;
      });
      ocekavej(hledacka.start && !hledacka.poKvizu && hledacka.kviz && !hledacka.panel && hledacka.znovu && !hledacka.poEsc && !hledacka.panelPoEsc,
        `Hledačka: kvíz i Esc ji ukončí (${JSON.stringify(hledacka)})`);

      // Tajný poklad: v hlášce „✕ Konec hledání“ (na telefonu Esc není); Esc, který zavírá okno, hledání neukončí.
      const poklad = await page.evaluate(async () => {
        const g = window.globus;
        const stav = () => document.getElementById('stav');
        const konec = () => [...stav().querySelectorAll('button')].find((b) => /Konec hledání/.test(b.textContent));
        await g.akce.poklad();
        const r = { tlacitko: !!konec() };
        await g.akce.napoveda();
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
        document.getElementById('napoveda').close();
        r.poEscVOkne = !!konec();
        konec()?.click();
        r.konec = /Hledání pokladu skončilo/.test(stav().textContent);
        return r;
      });
      ocekavej(poklad.tlacitko && poklad.poEscVOkne && poklad.konec, `Tajný poklad: Konec hledání v hlášce, Esc v okně ho neukončí (${JSON.stringify(poklad)})`);
    }

    krok('ovládání 6: ← z dlaždice u karty a Skládačky, Enter a Esc, klepnutí vedle okna, hlas v Listu, Souboj na dvou zařízeních');
    {
      // Karta z dlaždice (Náhodný stát) má „← Zpět“ do Listu – na stránku, odkud dítě přišlo.
      const karta = await page.evaluate(async () => {
        const g = window.globus;
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        for (const d of document.querySelectorAll('dialog[open]')) d.close();
        g.ovladani.otevri('skupina:svet', { fokus: false });
        document.querySelector('#list .list-dlazdice[data-klic="nahodnyStat"]').click();
        for (let i = 0; i < 100 && document.getElementById('info').hidden; i += 1) await cekej(100);
        const zpet = document.querySelector('#info .karta-zpet');
        const r = { karta: !document.getElementById('info').hidden, zpet: zpet?.textContent.trim() || null };
        zpet?.click();
        await cekej(100);
        Object.assign(r, { kartaPo: !document.getElementById('info').hidden, list: g.ovladani.otevreny, stranka: g.ovladani.stranka });
        g.ovladani.zavri();
        return r;
      });
      ocekavej(karta.karta && karta.zpet === '← Zpět' && !karta.kartaPo && karta.list && karta.stranka === 'skupina:svet',
        `karta z dlaždice: „← Zpět“ do Listu (${JSON.stringify(karta)})`);

      // Skládačka: ← z okna nastavení přejde po „Začít skládat“ na panel hry a vrátí do Listu.
      const sklad = await page.evaluate(async () => {
        const g = window.globus;
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        g.ovladani.otevri('skupina:hry', { fokus: false });
        document.querySelector('#list .list-dlazdice[data-klic="skladacka"]').click();
        let start = null;
        for (let i = 0; i < 150 && !start; i += 1) {
          start = [...document.querySelectorAll('dialog[open] .tlacitko-start')].find((b) => /Začít skládat/.test(b.textContent));
          if (!start) await cekej(100);
        }
        const r = { okno: !!start?.closest('dialog')?.querySelector('.dialog-zpet') };
        start?.click();
        const p = document.getElementById('hry-panel');
        for (let i = 0; i < 100 && (p.hidden || !p.querySelector(':scope > .panel-zpet')); i += 1) await cekej(100);
        r.panel = !p.hidden && !!p.querySelector(':scope > .panel-zpet');
        p.querySelector(':scope > .panel-zpet')?.click();
        await cekej(300);
        Object.assign(r, { panelPo: !p.hidden, hra: !!g.skladacka?.aktivni, stranka: g.ovladani.stranka });
        g.ovladani.zavri();
        return r;
      });
      ocekavej(sklad.okno && sklad.panel && !sklad.panelPo && !sklad.hra && sklad.stranka === 'skupina:hry', `Skládačka: ← i po „Začít skládat“ (${JSON.stringify(sklad)})`);

      // Rychlý kvíz vrací příslib (společné „⏳ Načítám…“ a ← i po dlouhém načítání).
      const rychly = await page.evaluate(async () => {
        const r = window.globus.rychlyKviz('meny');
        const slib = typeof r?.then === 'function';
        await r;
        const okno = !!document.querySelector('dialog[open]');
        for (const d of document.querySelectorAll('dialog[open]')) d.close();
        return { slib, okno };
      });
      ocekavej(rychly.slib && rychly.okno, `rychlý kvíz vrací příslib (${JSON.stringify(rychly)})`);

      // Klávesnice: Enter na dlaždici Kvíz na mapě → fokus v panelu kvízu; Esc kvíz zavře → fokus na „Hraj“ v doku.
      await page.evaluate(() => {
        window.globus.ovladani.otevri('skupina:kvizy', { fokus: false });
        document.querySelector('#list .list-dlazdice[data-klic="kviz"]').focus();
      });
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => window.globus.kviz.otevreny && !!document.activeElement?.closest?.('#kviz'), null, { timeout: 10_000 }).catch(() => {});
      const fokusKviz = await page.evaluate(() => ({ kviz: window.globus.kviz.otevreny, vKvizu: !!document.activeElement?.closest?.('#kviz'), prvek: document.activeElement?.tagName }));
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !window.globus.kviz.otevreny, null, { timeout: 10_000 }).catch(() => {});
      await page.waitForTimeout(200);
      const fokusDok = await page.evaluate(() => { window.globus.kviz.zahodPauzu?.(); return document.activeElement?.id; });
      ocekavej(fokusKviz.kviz && fokusKviz.vKvizu && fokusDok === 'hraj-tlacitko', `klávesnice: Enter na dlaždici → fokus v kvízu, Esc → Hraj v doku (${JSON.stringify({ ...fokusKviz, fokusDok })})`);

      // Klepnutí vedle okna zavře i okno, které vzniklo až později (Přistaň s raketou); tah z okna ven ne.
      const bodVedle = () => page.evaluate(() => {
        const r = document.getElementById('raketa').getBoundingClientRect();
        const x = r.left > 20 ? r.left / 2 : r.right < innerWidth - 20 ? (r.right + innerWidth) / 2 : null;
        return x == null ? null : { x, y: (r.top + r.bottom) / 2, stred: { x: (r.left + r.right) / 2, y: r.top + 20 } };
      });
      await page.evaluate(() => window.globus.akce.raketa());
      await page.waitForSelector('#raketa[open]', { timeout: 30_000 });
      const vedle = await bodVedle();
      if (vedle) {
        await page.mouse.move(vedle.stred.x, vedle.stred.y);
        await page.mouse.down();
        await page.mouse.move(vedle.x, vedle.y, { steps: 4 });
        await page.mouse.up();
      }
      const poTahu = await page.evaluate(() => document.getElementById('raketa').open);
      if (vedle) await page.mouse.click(vedle.x, vedle.y);
      const raketa = await page.evaluate(() => document.getElementById('raketa').open);
      await page.evaluate(() => document.getElementById('raketa')?.close());
      ocekavej(vedle && poTahu && !raketa, `klepnutí vedle zavře i okno Rakety, tah z okna ven ne (${JSON.stringify({ vedle, poTahu, raketa })})`);

      // Hlas: „zpět“ jde v otevřeném Listu o stránku zpátky, „zavři“ ho zavře.
      const hlas = await page.evaluate(() => {
        const g = window.globus;
        // List si pamatuje, kde dítě skončilo; otevřený znovu odjinud je stránka hned pod úvodní stránkou domova.
        g.ovladani.zavri(false);
        g.ovladani.otevri('skupina:hry', { fokus: false });
        const r = { pred: g.ovladani.stranka, zpet: g.povel('zpět') };
        r.po = g.ovladani.stranka;
        r.zavri = g.povel('zavři');
        r.otevreny = g.ovladani.otevreny;
        return r;
      });
      ocekavej(hlas.pred === 'skupina:hry' && hlas.zpet && hlas.po === 'hraj' && hlas.zavri && !hlas.otevreny, `hlas „zpět“ a „zavři“ v Listu (${JSON.stringify(hlas)})`);

      // Moje na mapě: stejná ikona v deníku i na stránce; starý panel vrstev (skrytá hlavička, hledání) je pryč.
      const moje = await page.evaluate(() => {
        const g = window.globus;
        g.ovladani.otevri('skupina:denik', { fokus: false });
        const tl = document.querySelector('#list .list-dlazdice[data-klic="mojeNaMape"]');
        const ikona = tl?.querySelector('.list-ikona')?.textContent;
        tl?.click();
        const r = { ikona, stranka: g.ovladani.stranka, nadpis: document.querySelector('#list-nadpis .list-nadpis-ikona')?.textContent,
          stare: document.querySelectorAll('.vrstvy-hlava, .vrstvy-hledat, .vrstvy-nic, [data-zavrit-vrstvy]').length };
        g.ovladani.zavri();
        g.ovladani.prevezmiPuvod?.();
        return r;
      });
      ocekavej(moje.stranka === 'vrstvy:moje' && moje.ikona && moje.ikona === moje.nadpis && moje.stare === 0,
        `Moje na mapě: stejná ikona v deníku i na stránce, bez starého panelu vrstev (${JSON.stringify(moje)})`);

      // Souboj na dvou zařízeních: panel má stejný název jako dlaždice, žádné „iPady“ ani „tablety“.
      const dva = await page.evaluate(async () => {
        window.globus.akce.dvaIpady();
        let panel = null;
        for (let i = 0; i < 100 && !(panel = document.querySelector('.dva-panel')); i += 1) await new Promise((ok) => setTimeout(ok, 100));
        const r = { nadtitul: panel?.querySelector('.nadtitul')?.textContent.replace(/\u00a0/g, ' '), ipad: /iPad|tablet/i.test(panel?.textContent || '') };
        window.globus.dvaIpady?.ukonci?.();
        return r;
      });
      ocekavej(dva.nadtitul === '📲 Souboj na dvou zařízeních' && !dva.ipad, `Souboj na dvou zařízeních – název jako dlaždice (${JSON.stringify(dva)})`);
    }

    krok('ovládání 7: Hledačka, Hra na cestovatele a Souboj na dvou zařízeních – ← z dlaždice i po další obrazovce, pod Listem schované, oznámení na telefonu');
    {
      // Hry skládají panel při každé obrazovce znovu: ← z dlaždice vydrží i další obrazovku a vrátí do Listu.
      const hry = await page.evaluate(async () => {
        const g = window.globus;
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const vysledky = {};
        const HRY = [
          ['hledacka', 'skupina:hry', 'hledacka-panel', async (p) => {
            p.querySelector('.kviz-tlacitka .tlacitko-sekundarni')?.click(); // Nevím – ukaž mi to
            await cekej(50);
            document.querySelector('body > .hledacka-panel .kviz-tlacitka .tlacitko-start')?.click(); // Další úkol →
          }],
          ['cestovatel', 'skupina:hry', 'cestovatel-panel', async (p) => p.querySelector('.cestovatel-moznost:not([disabled])')?.click()],
          ['dvaIpady', 'skupina:spolu', 'dva-panel', async (p) => p.querySelector('.kviz-tlacitka .tlacitko-sekundarni')?.click()], // Připojit se ke hře
        ];
        for (const [klic, stranka, trida, dalsiObrazovka] of HRY) {
          for (const d of document.querySelectorAll('dialog[open]')) d.close();
          g.ovladani.otevri(stranka, { fokus: false });
          document.querySelector(`#list .list-dlazdice[data-klic="${klic}"]`).click();
          const panel = () => document.querySelector(`body > .panel.${trida}`);
          const zpet = () => panel()?.querySelector(':scope > .panel-zpet');
          for (let i = 0; i < 150 && !zpet(); i += 1) await cekej(100);
          const prvni = panel();
          const r = { zpet: zpet()?.getAttribute('aria-label') || null, list: g.ovladani.otevreny };
          await dalsiObrazovka(prvni);
          for (let i = 0; i < 30 && panel() === prvni; i += 1) await cekej(100);
          r.dalsi = !!panel() && panel() !== prvni;
          r.zpetDalsi = zpet()?.getAttribute('aria-label') || null;
          zpet()?.click();
          await cekej(300);
          Object.assign(r, { panelPo: !!panel(), listPo: g.ovladani.otevreny, strankaPo: g.ovladani.stranka });
          g.ovladani.zavri();
          vysledky[klic] = r;
        }
        return vysledky;
      });
      for (const [klic, r] of Object.entries(hry)) {
        ocekavej(r.zpet === 'Zpět' && !r.list && r.dalsi && r.zpetDalsi === r.zpet && !r.panelPo && r.listPo
          && r.strankaPo === (klic === 'dvaIpady' ? 'skupina:spolu' : 'skupina:hry'), `${klic}: ← z dlaždice i po další obrazovce (${JSON.stringify(r)})`);
      }

      // Hra spuštěná odjinud (ne z dlaždice): List se zavře a uvolní jí místo, ← nemá. Otevřený List hru zakryje.
      const odjinud = await page.evaluate(async () => {
        const g = window.globus;
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        g.ovladani.otevri('moje', { fokus: false });
        await g.akce.hledacka();
        const panel = () => document.querySelector('body > .panel.hledacka-panel');
        for (let i = 0; i < 50 && !panel(); i += 1) await cekej(100);
        const r = { panel: !!panel(), list: g.ovladani.otevreny, zpet: !!panel()?.querySelector('.panel-zpet') };
        g.ovladani.otevri('hraj', { fokus: false });
        r.podListem = panel() ? getComputedStyle(panel()).visibility : null;
        g.ovladani.zavri();
        r.poListu = panel() ? getComputedStyle(panel()).visibility : null;
        return r;
      });
      ocekavej(odjinud.panel && !odjinud.list && !odjinud.zpet && odjinud.podListem === 'hidden' && odjinud.poListu === 'visible',
        `Hledačka odjinud: List se zavře, bez ←, pod Listem schovaná (${JSON.stringify(odjinud)})`);

      // Telefon: oznámení nepřekryje hru ani otevřený List (jde nahoru).
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(300);
      const oznameni = await page.evaluate(async () => {
        const g = window.globus;
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const prekryv = (a, b) => !(a.bottom <= b.top || b.bottom <= a.top || a.right <= b.left || b.right <= a.left);
        const el = document.getElementById('oznameni');
        const zkus = async (co) => {
          el.textContent = '🏅 Zkouška';
          el.hidden = false;
          el.classList.add('vidim');
          const animace = el.getAnimations()[0];
          animace?.pause();
          await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
          const prekryva = [0, 100, 500].some((ms) => {
            if (animace) animace.currentTime = ms;
            const r = el.getBoundingClientRect();
            return prekryv(r, co.getBoundingClientRect()) || prekryv(r, document.querySelector('.hlavicka').getBoundingClientRect());
          });
          el.hidden = true;
          return prekryva;
        };
        const r = { hra: await zkus(document.querySelector('body > .panel.hledacka-panel')) };
        g.hledacka.ukonci();
        g.ovladani.otevri('hraj', { fokus: false });
        await cekej(300);
        r.list = await zkus(document.getElementById('list'));
        g.ovladani.zavri();
        return r;
      });
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.waitForTimeout(300);
      ocekavej(!oznameni.hra && !oznameni.list, `telefon: oznámení nepřekryje hledání, hru ani List (${JSON.stringify(oznameni)})`);
    }

    krok('oznámení: ✕ a klepnutí zavře, prst odšmahne, podržení zastaví odpočet, akce jen klepnutím');
    {
      // Dávka 559: žluté oznámení nikoho nezdržuje – jde odšmahnout, zavřít ✕ a podržením si ho dítě v klidu dočte.
      await page.evaluate(() => {
        const el = document.getElementById('oznameni');
        for (let i = 0; i < 20 && !el.hidden; i += 1) window.globus.dalsiOznameni();
      });
      // Ukáže zkušební oznámení s vlastní značkou (jiná oznámení mohou čekat ve frontě) a změří ho bez příletové animace.
      const ukaz = (ms, sAkci) => page.evaluate(([ms, sAkci]) => {
        const el = document.getElementById('oznameni');
        const znacka = `Zkouška ${Math.random().toString(36).slice(2, 7)}`;
        window.akce559 = 0;
        window.globus.oznam(`🧪 ${znacka}`, ms, sAkci ? () => { window.akce559 += 1; } : null, { prednost: true });
        for (const a of el.getAnimations()) a.finish();
        const r = el.getBoundingClientRect();
        return { znacka, x: r.left, y: r.top, w: r.width, h: r.height, vpravo: r.right,
          krizek: getComputedStyle(el, '::after').content, dotyk: getComputedStyle(el).touchAction };
      }, [ms, sAkci]);
      const stav = (znacka) => page.evaluate((z) => {
        const el = document.getElementById('oznameni');
        return { vidim: !el.hidden && el.textContent.includes(z), akce: window.akce559, posun: el.style.translate };
      }, znacka);
      const tahni = async (o, dx, dy, kroky) => {
        const x = o.x + o.w / 2 - 30;
        const y = o.y + o.h / 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        for (let i = 1; i <= kroky; i += 1) await page.mouse.move(x + (dx * i) / kroky, y + (dy * i) / kroky);
        await page.mouse.up();
      };

      // a) Odšmahnutí do strany: hned zmizí a akce se nespustí.
      let o = await ukaz(8000, true);
      ocekavej(/✕/.test(o.krizek) && o.dotyk === 'none', `oznámení má ✕ a prst ho může táhnout (${o.krizek}, ${o.dotyk})`);
      await tahni(o, 140, 0, 7);
      await page.waitForTimeout(450);
      let s = await stav(o.znacka);
      ocekavej(!s.vidim && s.akce === 0, `odšmahnutí do strany oznámení hned zavře a nic nespustí (${JSON.stringify(s)})`);

      // b) Odšmahnutí nahoru.
      o = await ukaz(8000, false);
      await tahni(o, 0, -60, 6);
      await page.waitForTimeout(450);
      s = await stav(o.znacka);
      ocekavej(!s.vidim, `odšmahnutí nahoru oznámení zavře (${JSON.stringify(s)})`);

      // c) Podržení: oznámení na 1 s vydrží, dokud je na něm prst; puštění nic nespustí a pak samo zmizí.
      o = await ukaz(1000, true);
      await page.mouse.move(o.x + o.w / 2 - 30, o.y + o.h / 2);
      await page.mouse.down();
      await page.waitForTimeout(1800);
      const drzene = await stav(o.znacka);
      await page.mouse.up();
      await page.waitForTimeout(150);
      const pustene = await stav(o.znacka);
      await page.waitForTimeout(2200);
      const pozdeji = await stav(o.znacka);
      ocekavej(drzene.vidim && pustene.vidim && pustene.akce === 0 && !pozdeji.vidim && pozdeji.akce === 0,
        `podržené oznámení nezmizí, puštění nic nespustí a pak zmizí (${JSON.stringify({ drzene, pustene, pozdeji })})`);

      // d) Malý tah (kus pod hranicí): oznámení se vrátí na místo, zůstane a nic nespustí.
      o = await ukaz(8000, true);
      await tahni(o, 14, 0, 3);
      await page.waitForTimeout(300);
      s = await stav(o.znacka);
      ocekavej(s.vidim && s.akce === 0 && s.posun === '', `malý tah oznámení vrátí na místo a nic nespustí (${JSON.stringify(s)})`);

      // e) ✕ vpravo zavře i oznámení s akcí – akce se nespustí. f) Klepnutí na text akci spustí.
      await page.mouse.click(o.vpravo - 18, o.y + o.h / 2);
      await page.waitForTimeout(200);
      s = await stav(o.znacka);
      ocekavej(!s.vidim && s.akce === 0, `✕ oznámení zavře bez akce (${JSON.stringify(s)})`);
      o = await ukaz(8000, true);
      await page.mouse.click(o.x + o.w / 2 - 30, o.y + o.h / 2);
      await page.waitForTimeout(200);
      s = await stav(o.znacka);
      ocekavej(!s.vidim && s.akce === 1, `klepnutí na text spustí akci a zavře (${JSON.stringify(s)})`);
    }

    krok('Moje mapy: ↺ Výchozí a 🧹 Čistý glóbus v liště, uložit sadu vrstev, zapnout, přejmenovat, smazat s vrácením, odkaz do mobilu');
    {
      // Dávka 560: uložené sady vrstev na jedno klepnutí (Objevuj → Vrstvy mapy, v Moje, stránka ⭐ Moje mapy).
      const mapy = await page.evaluate(async () => {
        const g = window.globus;
        const o = g.ovladani;
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const cb = (id) => document.getElementById(`vrstva-${id}`);
        const rada = () => document.querySelector('#list-telo [data-na-globu] .list-mapy');
        const stisknute = () => [...(rada()?.querySelectorAll('.list-mapa[aria-pressed="true"]') || [])].map((b) => b.dataset.mapa);
        const ulozene = () => JSON.parse(localStorage.getItem('globus-moje-mapy') || '[]');
        // Lišta se obnoví v dalším snímku (se softwarovou grafikou i za několik sekund) – čeká se na ni, ne na pevný čas.
        const dokud = async (f) => { for (let i = 0; i < 80 && !f(); i += 1) await cekej(100); };
        const jen = (...ids) => () => stisknute().join() === ids.join();
        localStorage.removeItem('globus-moje-mapy');
        g.akce.vychoziVrstvy();
        await cekej(300);
        // naGlobu: domov od začátku – předchozí kroky mohly v Objevuj nechat otevřenou jinou stránku.
        o.otevri('objevuj', { fokus: false, naGlobu: true });
        await dokud(() => rada());
        const r = { zacatek: { mapy: [...rada().querySelectorAll('.list-mapa')].map((b) => b.dataset.mapa), stisknute: stisknute(),
          uloz: !!rada().querySelector('.list-mapa-uloz'), uprav: !!rada().querySelector('.list-mapa-uprav') } };
        // Vlastní mapa: vlajky a velkoměsta navíc, bez hlavních měst – pak 💾 Uložit tuhle.
        for (const [id, zap] of [['vlajky', true], ['mesta', true], ['hlavni', false]]) if (cb(id).checked !== zap) cb(id).click();
        await dokud(() => rada()?.querySelector('.list-mapa-uloz'));
        r.poZmene = { stisknute: stisknute(), uloz: !!rada().querySelector('.list-mapa-uloz') };
        rada().querySelector('.list-mapa-uloz').click();
        await dokud(() => ulozene().length && stisknute().length);
        const m = ulozene()[0];
        r.ulozena = { pocet: ulozene().length, nazev: m?.nazev, vrstvy: ['vlajky', 'mesta', 'hlavni'].map((id) => m?.vrstvy.includes(id)),
          stisknute: stisknute(), uloz: !!rada().querySelector('.list-mapa-uloz'), uprav: !!rada().querySelector('.list-mapa-uprav') };
        // ↺ Výchozí → zpátky; uložená mapa jedním klepnutím; 🧹 Čistý glóbus vypne i hranice.
        rada().querySelector('[data-mapa="vychozi"]').click();
        await dokud(jen('vychozi'));
        r.vychozi = { vlajky: cb('vlajky').checked, hlavni: cb('hlavni').checked, stisknute: stisknute() };
        rada().querySelector(`[data-mapa="${m.id}"]`).click();
        await dokud(jen(m.id));
        r.moje = { vlajky: cb('vlajky').checked, mesta: cb('mesta').checked, hlavni: cb('hlavni').checked, stisknute: stisknute() };
        rada().querySelector('[data-mapa="cista"]').click();
        await dokud(jen('cista'));
        r.cista = { hranice: cb('hranice').checked, staty: cb('staty').checked, stisknute: stisknute() };
        // Hlasem: „výchozí vrstvy“ a „ulož mapu“ (stejná mapa se podruhé neuloží).
        g.povel('výchozí vrstvy');
        await dokud(jen('vychozi'));
        r.hlasem = { hranice: cb('hranice').checked, stisknute: stisknute() };
        rada().querySelector(`[data-mapa="${m.id}"]`).click();
        await dokud(jen(m.id));
        g.povel('ulož mapu');
        await cekej(200);
        r.podruhe = ulozene().length;
        // V Moje je stejná lišta (bez popisku).
        o.otevri('moje', { fokus: false, naGlobu: true });
        await cekej(200);
        r.vMoje = [...document.querySelectorAll('#list-telo [data-moje-mapy] .list-mapa')].map((b) => `${b.dataset.mapa}:${b.getAttribute('aria-pressed')}`);
        // ✏️ → stránka ⭐ Moje mapy: přejmenovat, odkaz do mobilu (QR), smazat a vrátit z oznámení.
        o.otevri('objevuj', { fokus: false, naGlobu: true });
        await cekej(200);
        rada().querySelector('.list-mapa-uprav').click();
        await cekej(200);
        r.stranka = o.stranka;
        const radek = document.querySelector(`#list-telo .list-mapa-radek[data-mapa="${m.id}"]`);
        const pole = radek.querySelector('.list-mapa-pole');
        pole.value = 'Moje vlajky';
        pole.dispatchEvent(new Event('change', { bubbles: true }));
        r.prejmenovana = ulozene()[0]?.nazev;
        [...radek.querySelectorAll('button')].find((b) => /Do mobilu/.test(b.textContent)).click();
        for (let i = 0; i < 50 && !radek.querySelector('.list-mapa-qr input'); i += 1) await cekej(100);
        r.odkaz = radek.querySelector('.list-mapa-qr input')?.value || '';
        r.qr = !!radek.querySelector('.list-mapa-qr svg');
        const modul = await import(new URL('assets/moje-mapy.js', location.href).href);
        const z = await modul.prectiOdkazMapy(new URL(r.odkaz).searchParams.get('mapa'));
        r.zOdkazu = { nazev: z?.nazev, vlajky: z?.vrstvy.includes('vlajky'), hlavni: z?.vrstvy.includes('hlavni') };
        radek.querySelector('[aria-label^="Smazat"]').click();
        await cekej(200);
        r.smazano = { pocet: ulozene().length, radky: document.querySelectorAll('#list-telo .list-mapa-radek').length,
          oznameni: document.getElementById('oznameni').textContent };
        document.getElementById('oznameni').click();
        await cekej(200);
        r.vraceno = { nazev: ulozene()[0]?.nazev, radky: document.querySelectorAll('#list-telo .list-mapa-radek').length };
        o.zavri();
        return r;
      });
      const z = mapy.zacatek;
      ocekavej(z.mapy.join() === 'vychozi,cista' && z.stisknute.join() === 'vychozi' && !z.uloz && !z.uprav,
        `Moje mapy na začátku: ↺ Výchozí (zvýrazněná) a 🧹 Čistý glóbus, bez 💾 a ✏️ (${JSON.stringify(z)})`);
      ocekavej(!mapy.poZmene.stisknute.length && mapy.poZmene.uloz, `po změně vrstev se ukáže 💾 Uložit tuhle (${JSON.stringify(mapy.poZmene)})`);
      const u = mapy.ulozena;
      ocekavej(u.pocet === 1 && /Vlajky u\sstátů/.test(u.nazev) && /velkoměsta/.test(u.nazev) && u.vrstvy.join() === 'true,true,false'
        && u.stisknute.length === 1 && !u.uloz && u.uprav, `uložená mapa: název, vrstvy, zvýraznění, ✏️ (${JSON.stringify(u)})`);
      ocekavej(!mapy.vychozi.vlajky && mapy.vychozi.hlavni && mapy.vychozi.stisknute.join() === 'vychozi', `↺ Výchozí vrátí mapu (${JSON.stringify(mapy.vychozi)})`);
      ocekavej(mapy.moje.vlajky && mapy.moje.mesta && !mapy.moje.hlavni && mapy.moje.stisknute.length === 1 && mapy.moje.stisknute[0] !== 'vychozi',
        `uložená mapa jedním klepnutím (${JSON.stringify(mapy.moje)})`);
      ocekavej(!mapy.cista.hranice && !mapy.cista.staty && mapy.cista.stisknute.join() === 'cista', `🧹 Čistý glóbus (${JSON.stringify(mapy.cista)})`);
      ocekavej(mapy.hlasem.hranice && mapy.hlasem.stisknute.join() === 'vychozi' && mapy.podruhe === 1, `hlasem výchozí vrstvy a ulož mapu bez dvojice (${JSON.stringify([mapy.hlasem, mapy.podruhe])})`);
      ocekavej(mapy.vMoje.length === 3 && mapy.vMoje.some((x) => /:true$/.test(x) && !/^(vychozi|cista):/.test(x)), `lišta Moje mapy i v Moje (${JSON.stringify(mapy.vMoje)})`);
      ocekavej(mapy.stranka === 'vrstvy:mapy' && mapy.prejmenovana === 'Moje vlajky' && /\?mapa=/.test(mapy.odkaz) && mapy.qr
        && mapy.zOdkazu.nazev === 'Moje vlajky' && mapy.zOdkazu.vlajky && !mapy.zOdkazu.hlavni,
        `stránka Moje mapy: přejmenovat, QR a odkaz (${JSON.stringify({ s: mapy.stranka, n: mapy.prejmenovana, q: mapy.qr, z: mapy.zOdkazu, o: mapy.odkaz.length })})`);
      ocekavej(mapy.smazano.pocet === 0 && mapy.smazano.radky === 0 && /Smazáno/.test(mapy.smazano.oznameni) && mapy.vraceno.nazev === 'Moje vlajky' && mapy.vraceno.radky === 1,
        `smazání a vrácení z oznámení (${JSON.stringify([mapy.smazano, mapy.vraceno])})`);

      // Odkaz z jiného zařízení (?mapa=…): mapu zapne a uloží (tady už uložená je – jen ji zapne).
      await page.evaluate(() => localStorage.removeItem('globus-moje-mapy'));
      const druhy = await kontext.newPage();
      await druhy.goto(`${ADRESA}/?mapa=${new URL(mapy.odkaz).searchParams.get('mapa')}`);
      await druhy.waitForFunction(() => /z\sodkazu je na glóbu/.test(document.getElementById('oznameni')?.textContent || ''), null, { timeout: 60_000 });
      const prijato = await druhy.evaluate(() => ({ ulozene: JSON.parse(localStorage.getItem('globus-moje-mapy') || '[]').map((m) => m.nazev),
        vlajky: document.getElementById('vrstva-vlajky')?.checked, hlavni: document.getElementById('vrstva-hlavni')?.checked, adresa: location.search }));
      await druhy.close();
      ocekavej(prijato.ulozene.join() === 'Moje vlajky' && prijato.vlajky && !prijato.hlavni && !prijato.adresa,
        `odkaz ?mapa= mapu zapne a uloží (${JSON.stringify(prijato)})`);

      // Telefon: lišta se zalomí a nic nepřeteče do strany.
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(300);
      const telefon = await page.evaluate(async () => {
        const o = window.globus.ovladani;
        o.otevri('objevuj', { fokus: false, naGlobu: true });
        await new Promise((ok) => setTimeout(ok, 300));
        const rada = document.querySelector('#list-telo [data-na-globu] .list-mapy');
        const r = { sirka: rada.scrollWidth - rada.clientWidth, list: document.getElementById('list').getBoundingClientRect().width };
        o.zavri();
        localStorage.removeItem('globus-moje-mapy');
        window.globus.akce.vychoziVrstvy();
        return r;
      });
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.waitForTimeout(300);
      ocekavej(telefon.sirka <= 1, `telefon: lišta Moje mapy nepřeteče (${JSON.stringify(telefon)})`);
    }

    krok('Mapa Glóbusu: 🗺️ v hlavičce, myšlenková mapa (Glóbus → dveře → kategorie), rozbalení jedné větve, Spustit a ← zpátky na mapu i do Listu, vrstva a návrat z oznámení, 📍 do nabídky, Esc, dlaždice v Moje, hlas, hledání, telefon');
    {
      // Dávka 561, od dávky 563 myšlenková mapa: uprostřed Glóbus, větve k trojím dveřím a od nich ke kategoriím (vždy
      // s názvem a počtem); kategorie se rozbalí klepnutím (podskupiny nebo krabička s věcmi), vždy jen jedna větev.
      const mg = await page.evaluate(async () => {
        const g = window.globus;
        const o = g.ovladani;
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        // Modul mapy se načítá až při prvním otevření a hry (Pexeso) taky – na pomalém CI se čeká na stav, ne na pevný čas.
        const dokud = async (f, n = 300) => { for (let i = 0; i < n && !f(); i += 1) await cekej(100); return f(); };
        const mapa = () => document.getElementById('mapa-globusu');
        const otevrena = () => !!mapa()?.open;
        const karta = () => mapa()?.querySelector('.mg-karta:not([hidden])');
        const cb = (id) => document.getElementById(`vrstva-${id}`);
        const uzel = (id) => mapa().querySelector(`.mg-uzel[data-uzel="${id}"]`);
        const videt = (sel) => [...mapa().querySelectorAll(sel)].filter((e) => e.getClientRects().length);
        const krabice = (id) => mapa().querySelector(`.mg-krabice[data-krabice="${id}"]`);
        const v = {};
        for (const d of document.querySelectorAll('dialog[open]')) d.close();
        if (cb('sopky')?.checked) cb('sopky').click();
        // 1) 🗺️ v hlavičce Listu (Hraj): mapa nad Listem, 📍 u Hraj, celá myšlenková mapa – kořen, troje dveře a všechny
        //    kategorie s názvem a počtem, žádná věc ani podskupina; nic se nepřekrývá a všechno je v okně.
        o.otevri('hraj', { fokus: false, naGlobu: true });
        await dokud(() => o.otevreny);
        const tl = document.getElementById('list-mapa');
        v.tlacitko = { videt: !!tl?.getClientRects().length, popis: tl?.getAttribute('aria-label') };
        tl.click();
        await dokud(() => otevrena() && uzel('globus'));
        await cekej(100);
        const c0 = o.mapaGlobusu;
        const kategorie = c0.pevniny.flatMap((p) => p.deti);
        const boxy = videt('.mg-uzel').map((e) => e.getBoundingClientRect());
        const okno = mapa().querySelector('.mg-pohled').getBoundingClientRect();
        const horni = mapa().querySelector('.mg-horni').getBoundingClientRect().bottom;
        let prekryvu = 0;
        for (let i = 0; i < boxy.length; i += 1) for (let j = i + 1; j < boxy.length; j += 1) {
          const [a, b] = [boxy[i], boxy[j]];
          if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) prekryvu += 1;
        }
        v.hlavicka = { otevrena: otevrena(), list: o.otevreny, tady: mapa().querySelector('.mg-tady')?.textContent.trim(), rezim: mapa().dataset.rezim,
          koren: !!videt('.mg-koren').length, dvere: videt('.mg-dvere').map((e) => e.querySelector('strong')?.textContent).join(','),
          kategorii: videt('.mg-kategorie').length, ocekavano: kategorie.length,
          bezNazvu: videt('.mg-kategorie').filter((e) => !e.querySelector('.mg-uzel-nazev')?.textContent.trim() || !(Number(e.querySelector('.mg-pocet')?.textContent) > 0)).length,
          podskupin: videt('.mg-podskupina').length, veci: videt('.mg-mesto').length, mest: mapa().querySelectorAll('.mg-mesto').length,
          prekryvu, mimo: boxy.filter((r) => r.left < okno.left - 1 || r.right > okno.right + 1 || r.top < horni - 1 || r.bottom > okno.bottom + 1).length,
          k: c0.pohled.k, zpet: !!mapa().querySelector('.dialog-zpet'), sebe: !!mapa().querySelector('.mg-mesto[data-klic="mapaGlobusu"]'), aktivni: !!c0 };
        // 2) Kolečko přiblíží.
        const k0 = c0.pohled.k;
        mapa().querySelector('.mg-pohled').dispatchEvent(new WheelEvent('wheel', { deltaY: -400, clientX: 640, clientY: 420, bubbles: true, cancelable: true }));
        v.kolecko = { pred: k0, po: c0.pohled.k };
        // 3) Rozbalení: Svět a lidé → krabička s věcmi; Kvízy → podskupiny (Svět a lidé se sbalí); Česko → krabička a 📍 cesta;
        //    druhé klepnutí na Kvízy větev sbalí.
        uzel('svet').click();
        await cekej(450);
        v.svet = { rozbaleno: uzel('svet').getAttribute('aria-expanded'), krabice: !!krabice('svet')?.getClientRects().length,
          veci: videt('.mg-krabice .mg-mesto').length, ma: c0.mesta.filter((m) => m.ostrov.id === 'svet').length };
        uzel('kvizy').click();
        await cekej(450);
        v.kvizy = { svet: uzel('svet').getAttribute('aria-expanded'), krabiceSvet: !!krabice('svet')?.getClientRects().length,
          podskupin: videt('.mg-podskupina').length, veci: videt('.mg-mesto').length };
        uzel('kvizy-2').click();
        await cekej(450);
        const kr = krabice('kvizy-2')?.getBoundingClientRect();
        v.cesko = { veci: videt('.mg-krabice .mg-mesto').length, kde: mapa().querySelector('.mg-kde:not([hidden])')?.textContent.trim(),
          vOkne: !!kr && kr.left >= okno.left - 1 && kr.right <= okno.right + 1 && kr.top >= horni - 1, otevrene: c0.otevrene.join(',') };
        uzel('kvizy').click();
        await cekej(450);
        v.sbaleno = { podskupin: videt('.mg-podskupina').length, veci: videt('.mg-mesto').length, otevrene: c0.otevrene.join(','), kde: !mapa().querySelector('.mg-kde').hidden };
        // Klepnutí na Glóbus sbalí všechno a ukáže celou mapu.
        uzel('svet').click();
        await cekej(450);
        uzel('globus').click();
        await cekej(450);
        v.koren = { otevrene: c0.otevrene.length, veci: videt('.mg-mesto').length };
        mapa().close();
        await dokud(() => !otevrena() && !o.mapaGlobusu, 40);
        v.poZavreni = { list: o.otevreny, aktivni: !!o.mapaGlobusu };
        // 4) Spustit z mapy (Pexeso – kategorie se sama rozbalí) → hra má ← → zpátky na mapu se stejnou kartičkou → ← do Listu (Hraj).
        let c = await o.mapa();
        c.ukazKartu('pexeso');
        v.kartaPexeso = { h3: karta()?.querySelector('h3')?.textContent, rozbaleno: c.otevrene.join(','), videt: !!mapa().querySelector('.mg-mesto[data-klic="pexeso"]')?.getClientRects().length };
        [...karta().querySelectorAll('button')].find((x) => /Spustit/.test(x.textContent)).click();
        const zpetHry = () => document.querySelector('dialog[open] .dialog-zpet') || document.querySelector('.panel:not([hidden]) > .panel-zpet');
        await dokud(() => !otevrena() && zpetHry());
        v.spusteno = { mapa: otevrena(), list: o.otevreny, zpet: !!zpetHry(), kde: zpetHry()?.closest('dialog, .panel')?.id };
        zpetHry()?.click();
        await dokud(() => otevrena() && karta() && mapa().querySelector('.dialog-zpet'));
        v.zpetNaMapu = { mapa: otevrena(), karta: karta()?.querySelector('h3')?.textContent, vybrane: mapa().querySelector('.mg-vybrane')?.dataset.klic,
          zpetDoListu: !!mapa().querySelector('.dialog-zpet'), vyzkousene: JSON.parse(localStorage.getItem('globus-objevuj-vyzkousene') || '[]').includes('pexeso'),
          hotovo: !!mapa().querySelector('.mg-mesto[data-klic="pexeso"].mg-hotovo'), rozbaleno: o.mapaGlobusu?.otevrene.join(','),
          videt: !!mapa().querySelector('.mg-mesto[data-klic="pexeso"]')?.getClientRects().length };
        mapa().querySelector('.dialog-zpet')?.click();
        await dokud(() => o.otevreny && !otevrena());
        v.doListu = { mapa: otevrena(), list: o.otevreny, stranka: o.stranka };
        // 5) Vrstva: ▶ Ukázat na glóbu → zapnutá, mapa zavřená, oznámení vrátí mapu se stejnou kartičkou; přepínač ✅/➕ vrstvu vypne.
        c = await o.mapa();
        c.ukazKartu('vrstva:sopky');
        v.kartaVrstvy = { nazev: karta()?.querySelector('h3')?.textContent, tlacitka: [...karta().querySelectorAll('.mg-karta-tlacitka button')].map((x) => x.textContent),
          null: /null/.test(karta().textContent) };
        [...karta().querySelectorAll('button')].find((x) => /Ukázat na glóbu/.test(x.textContent)).click();
        const oznameni = document.getElementById('oznameni');
        await dokud(() => !otevrena() && /vrátíš se na mapu/.test(oznameni.textContent));
        v.ukazano = { mapa: otevrena(), zap: cb('sopky')?.checked, oznameni: oznameni.textContent.trim() };
        oznameni.click();
        await dokud(() => otevrena() && karta());
        const prepinac = karta()?.querySelector('.mg-prepinac');
        v.poOznameni = { karta: karta()?.querySelector('h3')?.textContent, text: prepinac?.textContent };
        prepinac?.click();
        await dokud(() => !cb('sopky')?.checked, 40);
        v.prepnuto = { otevrena: otevrena(), aktivni: !!o.mapaGlobusu, zap: cb('sopky')?.checked, text: prepinac?.textContent, pressed: prepinac?.getAttribute('aria-pressed') };
        // 6) 📍 Kde jsem (rozbalená podskupina) → klepnutím do nabídky na tu stránku.
        c = o.mapaGlobusu;
        v.aktualni = !!c;
        c?.vyber('kvizy-0');
        await dokud(() => !mapa().querySelector('.mg-kde').hidden, 40);
        v.kde = mapa().querySelector('.mg-kde').textContent.trim();
        mapa().querySelector('.mg-kde').click();
        await dokud(() => o.otevreny && !otevrena());
        v.doNabidky = { mapa: otevrena(), stranka: o.stranka };
        o.zavri();
        // 7) Dlaždice Mapa Glóbusu v Moje → Nastavení a pomoc: 📍 u kategorie (rozbalená), ← zpátky na tu stránku Listu.
        o.otevri('skupina:nastaveni', { fokus: false });
        await dokud(() => document.querySelector('#list-telo .list-dlazdice[data-klic="mapaGlobusu"]'));
        document.querySelector('#list-telo .list-dlazdice[data-klic="mapaGlobusu"]')?.click();
        await dokud(() => otevrena() && mapa().querySelector('.dialog-zpet'));
        v.zDlazdice = { mapa: otevrena(), list: o.otevreny, tady: mapa().querySelector('.mg-tady')?.textContent.trim(), zpet: !!mapa().querySelector('.dialog-zpet'),
          rozbaleno: !!krabice('nastaveni')?.getClientRects().length };
        mapa().querySelector('.dialog-zpet')?.click();
        await dokud(() => o.otevreny && !otevrena());
        v.zDlazdiceZpet = { mapa: otevrena(), stranka: o.stranka };
        o.zavri();
        // 8) Hlasem.
        g.povel('mapa glóbusu');
        await dokud(() => otevrena(), 100);
        v.hlasem = otevrena();
        mapa().close();
        await dokud(() => !o.mapaGlobusu, 40);
        return v;
      });
      ocekavej(mg.tlacitko.videt && /Mapa Glóbusu/.test(mg.tlacitko.popis || ''), `🗺️ v hlavičce Listu (${JSON.stringify(mg.tlacitko)})`);
      const hl = mg.hlavicka;
      ocekavej(hl.otevrena && hl.list && /Hraj/.test(hl.tady || '') && hl.rezim === 'siroky' && hl.koren && hl.dvere === 'Objevuj,Hraj,Moje' && hl.kategorii === hl.ocekavano
        && hl.kategorii >= 15 && !hl.bezNazvu && !hl.podskupin && !hl.veci && hl.mest > 200 && !hl.prekryvu && !hl.mimo && hl.k >= 0.8 && !hl.zpet && !hl.sebe && hl.aktivni,
        `mapa z hlavičky: Glóbus, troje dveře a všechny kategorie s názvem, nic navíc, 📍 u Hraj, List zůstane pod ní (${JSON.stringify(hl)})`);
      ocekavej(mg.kolecko.po > mg.kolecko.pred, `kolečko přiblíží (${JSON.stringify(mg.kolecko)})`);
      ocekavej(mg.svet.rozbaleno === 'true' && mg.svet.krabice && mg.svet.veci === mg.svet.ma && mg.svet.ma > 5, `klepnutí na kategorii ukáže její věci (${JSON.stringify(mg.svet)})`);
      ocekavej(mg.kvizy.svet === 'false' && !mg.kvizy.krabiceSvet && mg.kvizy.podskupin >= 5 && !mg.kvizy.veci, `jen jedna rozbalená větev: Kvízy ukážou podskupiny, Svět a lidé se sbalí (${JSON.stringify(mg.kvizy)})`);
      ocekavej(mg.cesko.veci > 15 && /Hraj › Kvízy › Česko/.test(mg.cesko.kde || '') && mg.cesko.vOkne && mg.cesko.otevrene === 'kvizy,kvizy-2', `podskupina Česko: krabička v okně a 📍 cesta (${JSON.stringify(mg.cesko)})`);
      ocekavej(!mg.sbaleno.podskupin && !mg.sbaleno.veci && !mg.sbaleno.otevrene && !mg.sbaleno.kde && !mg.koren.otevrene && !mg.koren.veci,
        `druhé klepnutí větev sbalí, Glóbus sbalí všechno (${JSON.stringify(mg.sbaleno)}, ${JSON.stringify(mg.koren)})`);
      ocekavej(mg.poZavreni.list && !mg.poZavreni.aktivni, `po zavření mapy zůstane List (${JSON.stringify(mg.poZavreni)})`);
      ocekavej(/Pexeso/.test(mg.kartaPexeso.h3 || '') && /hry-0/.test(mg.kartaPexeso.rozbaleno) && mg.kartaPexeso.videt && !mg.spusteno.mapa && !mg.spusteno.list && mg.spusteno.zpet,
        `Spustit z mapy: kategorie se rozbalí, hra má ← (${JSON.stringify(mg.kartaPexeso)}, ${JSON.stringify(mg.spusteno)})`);
      const zn = mg.zpetNaMapu;
      ocekavej(zn.mapa && /Pexeso/.test(zn.karta || '') && zn.vybrane === 'pexeso' && zn.zpetDoListu && zn.vyzkousene && zn.hotovo && /hry-0/.test(zn.rozbaleno || '') && zn.videt,
        `← ze hry zpátky na mapu se stejnou kartičkou, rozbalením a ✓ vyzkoušeno (${JSON.stringify(zn)})`);
      ocekavej(!mg.doListu.mapa && mg.doListu.list && mg.doListu.stranka === 'hraj', `← z mapy zpátky do Listu Hraj (${JSON.stringify(mg.doListu)})`);
      const kv = mg.kartaVrstvy;
      ocekavej(/sopky/i.test(kv.nazev || '') && kv.tlacitka.join('|') === '▶ Ukázat na glóbu|➕ Zapnout' && !kv.null, `kartička vrstvy (${JSON.stringify(kv)})`);
      ocekavej(!mg.ukazano.mapa && mg.ukazano.zap && /vrátíš se na mapu/.test(mg.ukazano.oznameni), `Ukázat na glóbu: vrstva zapnutá, oznámení vede zpátky (${JSON.stringify(mg.ukazano)})`);
      ocekavej(/sopky/i.test(mg.poOznameni.karta || '') && /Zapnuto/.test(mg.poOznameni.text || ''), `klepnutí na oznámení vrátí mapu s kartičkou (${JSON.stringify(mg.poOznameni)})`);
      const pr = mg.prepnuto;
      ocekavej(pr.otevrena && pr.aktivni && !pr.zap && /Zapnout/.test(pr.text || '') && pr.pressed === 'false', `přepínač na kartičce vrstvu vypne (${JSON.stringify(pr)})`);
      ocekavej(mg.aktualni && /Hraj › Kvízy/.test(mg.kde) && !mg.doNabidky.mapa && mg.doNabidky.stranka === 'skupina:kvizy', `📍 do nabídky (${mg.kde}, ${JSON.stringify(mg.doNabidky)})`);
      const zd = mg.zDlazdice;
      ocekavej(zd.mapa && !zd.list && /Nastavení/.test(zd.tady || '') && zd.zpet && zd.rozbaleno && !mg.zDlazdiceZpet.mapa && mg.zDlazdiceZpet.stranka === 'skupina:nastaveni',
        `dlaždice Mapa Glóbusu v Moje: rozbalená kategorie s 📍 a ← zpátky (${JSON.stringify(zd)}, ${JSON.stringify(mg.zDlazdiceZpet)})`);
      ocekavej(mg.hlasem, 'hlasem „mapa glóbusu“');

      // Esc opravdovou klávesou: první zavře kartičku, druhé mapu.
      await page.evaluate(async () => { const c = await window.globus.ovladani.mapa(); c.ukazKartu('kviz'); });
      await page.waitForFunction(() => document.querySelector('#mapa-globusu .mg-karta:not([hidden])'), null, { timeout: 30_000 });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
      const esc1 = await page.evaluate(() => ({ mapa: document.getElementById('mapa-globusu').open, karta: !!document.querySelector('#mapa-globusu .mg-karta:not([hidden])') }));
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.getElementById('mapa-globusu').open, null, { timeout: 10_000 }).catch(() => {});
      const esc2 = await page.evaluate(() => document.getElementById('mapa-globusu').open);
      ocekavej(esc1.mapa && !esc1.karta && !esc2, `Esc: nejdřív kartička, pak mapa (${JSON.stringify(esc1)}, potom ${esc2 ? 'otevřená' : 'zavřená'})`);

      // Hledání: „mapa glóbusu“ i „co tu jde dělat“ najdou mapu na prvním místě.
      const hledani = [];
      for (const dotaz of ['mapa glóbusu', 'co tu jde dělat']) {
        await page.fill('#hledat', dotaz);
        await page.waitForFunction(() => window.globus.hledani?.radky?.some((x) => x.e?.akce === 'mapaGlobusu'), null, { timeout: 20_000 }).catch(() => {});
        hledani.push(await page.evaluate(() => window.globus.hledani?.radky?.findIndex((x) => x.e?.akce === 'mapaGlobusu')));
      }
      await page.fill('#hledat', '');
      ocekavej(hledani.every((i) => i === 0), `hledání najde Mapu Glóbusu jako první (${hledani.join(', ')})`);

      // Hlavička Listu s tlačítky 🔊 (režim čtení): ←, nadpis, 🗺️ a ✕ se nepřekrývají a nic nepřeteče.
      const hlavickaCteni = await page.evaluate(async () => {
        const o = window.globus.ovladani;
        const bylo = document.body.classList.contains('hlas-rucni');
        document.body.classList.add('hlas-rucni');
        o.otevri('skupina:kvizy', { fokus: false });
        await new Promise((ok) => setTimeout(ok, 300));
        const box = (sel) => { const r = document.querySelector(sel)?.getBoundingClientRect(); return r && r.width ? r : null; };
        const prvky = ['#list-zpet', '#list-nadpis', '#list-mapa', '#list-zavrit'].map((s) => [s, box(s)]);
        const list = box('#list');
        const prekryvy = [];
        for (const [a, ra] of prvky) for (const [b, rb] of prvky) {
          if (a < b && ra && rb && ra.left < rb.right - 1 && rb.left < ra.right - 1 && ra.top < rb.bottom - 1 && rb.top < ra.bottom - 1) prekryvy.push(`${a}×${b}`);
        }
        const r = { chybi: prvky.filter(([, x]) => !x).map(([s]) => s), prekryvy, mimo: prvky.filter(([, x]) => x && (x.left < list.left - 1 || x.right > list.right + 1)).map(([s]) => s) };
        o.zavri();
        if (!bylo) document.body.classList.remove('hlas-rucni');
        return r;
      });
      ocekavej(!hlavickaCteni.chybi.length && !hlavickaCteni.prekryvy.length && !hlavickaCteni.mimo.length, `hlavička Listu v režimu čtení (${JSON.stringify(hlavickaCteni)})`);

      // Telefon: mapa přes celou obrazovku jako osnova (kořen nahoře), celá na šířku; rozbalená krabička celá na šířku;
      // kartička dole uvnitř; nic nepřeteče do strany.
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(400);
      const telefon = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const c = await window.globus.ovladani.mapa();
        const d = document.getElementById('mapa-globusu');
        const box = (e) => { const q = e.getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top), Math.round(q.right), Math.round(q.bottom)]; };
        const uzly = [...d.querySelectorAll('.mg-uzel')].filter((e) => e.getClientRects().length).map(box);
        const r = { okno: box(d), rezim: d.dataset.rezim, k: c.pohled.k, sirka: [Math.min(...uzly.map((q) => q[0])), Math.max(...uzly.map((q) => q[2]))] };
        d.querySelector('.mg-uzel[data-uzel="svet"]').click();
        await cekej(450);
        r.krabice = box(d.querySelector('.mg-krabice[data-krabice="svet"]'));
        c.ukazKartu('pexeso');
        await cekej(300);
        r.karta = box(d.querySelector('.mg-karta'));
        r.stranka = document.documentElement.scrollWidth - innerWidth;
        r.oknoSirsi = d.scrollWidth - d.clientWidth;
        d.close();
        return r;
      });
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.waitForTimeout(300);
      ocekavej(telefon.okno.join() === '0,0,390,844' && telefon.rezim === 'uzky' && telefon.k >= 0.75 && telefon.sirka[0] >= 0 && telefon.sirka[1] <= 390
        && telefon.krabice[0] >= 0 && telefon.krabice[2] <= 390 && telefon.karta[0] >= 0 && telefon.karta[2] <= 390 && telefon.karta[3] <= 844
        && telefon.stranka <= 0 && telefon.oknoSirsi <= 1, `telefon: myšlenková mapa přes celou obrazovku (${JSON.stringify(telefon)})`);
    }

    krok('Prohlídka za minutu a stezky: jen na přání, každý krok jde zkusit, ✕ a Esc; stezka s čárou a čísly, další zastávka, návrat na další, hotová stezka, hlas, telefon');
    {
      // Dávka 562. Prohlídka: krok 1 Glóbus (ruka, bez rámečku) → tah myší ho splní a prohlídka sama jde dál.
      await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); window.globus.ovladani.zavri(); });
      await page.fill('#hledat', '');
      await page.evaluate(() => window.globus.akce.prohlidka());
      await page.waitForSelector('.prohlidka .prohlidka-bublina', { timeout: 30_000 });
      const stavProhlidky = () => page.evaluate(() => {
        const p = document.querySelector('.prohlidka');
        if (!p) return null;
        const b = p.querySelector('.prohlidka-bublina').getBoundingClientRect();
        const r = p.querySelector('.prohlidka-ramecek');
        return { krok: p.dataset.krok, ramecek: !r.hidden, ruka: !p.querySelector('.prohlidka-ruka').hidden, nadpis: p.querySelector('.prohlidka-nadpis').textContent,
          uvnitr: b.left >= 0 && b.right <= innerWidth + 0.5 && b.top >= 0 && b.bottom <= innerHeight + 0.5, zpet: !p.querySelector('.prohlidka-zpet').hidden,
          dal: p.querySelector('.prohlidka-dal').textContent, ramecekBox: r.hidden ? null : r.getBoundingClientRect().toJSON() };
      });
      const kolem = (box, sel) => page.evaluate(([b, s]) => {
        const c = document.querySelector(s)?.getBoundingClientRect();
        return !!(b && c && b.left <= c.left + 1 && b.right >= c.right - 1 && b.top <= c.top + 1 && b.bottom >= c.bottom - 1);
      }, [box, sel]);
      const p1 = await stavProhlidky();
      const fokus = await page.evaluate(() => document.activeElement?.classList.contains('prohlidka-dal'));
      ocekavej(p1?.krok === 'globus' && !p1.ramecek && p1.ruka && /Glóbus/.test(p1.nadpis) && p1.uvnitr && !p1.zpet && fokus, `prohlídka: krok 1 Glóbus (${JSON.stringify(p1)}, fokus na Dál: ${fokus})`);
      await page.mouse.move(640, 260);
      await page.mouse.down();
      await page.mouse.move(540, 290, { steps: 8 });
      await page.mouse.up();
      await page.waitForFunction(() => document.querySelector('.prohlidka')?.dataset.krok === 'hledani', null, { timeout: 15_000 }).catch(() => {});
      const p2 = await stavProhlidky();
      ocekavej(p2?.krok === 'hledani' && p2.ramecek && await kolem(p2.ramecekBox, '.hledani') && p2.uvnitr && p2.zpet, `prohlídka: tah glóbem → Hledání s rámečkem (${JSON.stringify(p2)})`);
      // Krok 2: psaní do hledání → krok 3 Troje dveře (rámeček kolem doku); skutečný klik na dok projde rámečkem.
      await page.fill('#hledat', 'pr');
      await page.waitForFunction(() => document.querySelector('.prohlidka')?.dataset.krok === 'dvere', null, { timeout: 15_000 }).catch(() => {});
      await page.fill('#hledat', '');
      const p3 = await stavProhlidky();
      ocekavej(p3?.krok === 'dvere' && p3.ramecek && await kolem(p3.ramecekBox, '.dok') && p3.uvnitr, `prohlídka: psaní → Troje dveře kolem doku (${JSON.stringify(p3)})`);
      await page.click('#objevuj-tlacitko');
      await page.waitForFunction(() => document.querySelector('.prohlidka')?.dataset.krok === 'mapa', null, { timeout: 15_000 }).catch(() => {});
      const p4 = await stavProhlidky();
      ocekavej(p4?.krok === 'mapa' && p4.ramecek && await kolem(p4.ramecekBox, '#list-mapa') && p4.uvnitr && /Otevřít mapu/.test(p4.dal),
        `prohlídka: otevřená nabídka → rámeček kolem 🗺️ (${JSON.stringify(p4)})`);
      // Krok 4: klepnutí na 🗺️ otevře mapu – prohlídka skončí a mapa dole napíše, co dál.
      await page.click('#list-mapa');
      await page.waitForFunction(() => document.getElementById('mapa-globusu')?.open && !document.querySelector('.prohlidka'), null, { timeout: 30_000 }).catch(() => {});
      const konec = await page.evaluate(() => ({ prohlidka: !!document.querySelector('.prohlidka'), mapa: !!document.getElementById('mapa-globusu')?.open,
        napoveda: document.querySelector('#mapa-globusu .mg-napoveda')?.textContent }));
      ocekavej(!konec.prohlidka && konec.mapa && /Hotovo/.test(konec.napoveda || ''), `prohlídka: 🗺️ ji dokončí na Mapě Glóbusu (${JSON.stringify(konec)})`);
      await page.evaluate(() => { document.getElementById('mapa-globusu').close(); window.globus.ovladani.zavri(); });
      // Dál a ‹ Zpět bez zkoušení; Esc i ✕ prohlídku zavřou.
      await page.evaluate(() => window.globus.akce.prohlidka());
      await page.waitForSelector('.prohlidka .prohlidka-dal', { timeout: 30_000 });
      await page.click('.prohlidka .prohlidka-dal');
      const poDal = (await stavProhlidky())?.krok;
      await page.click('.prohlidka .prohlidka-zpet');
      const poZpet = (await stavProhlidky())?.krok;
      await page.keyboard.press('Escape');
      const poEsc = await stavProhlidky();
      await page.evaluate(() => window.globus.akce.prohlidka());
      await page.waitForSelector('.prohlidka .zavrit', { timeout: 30_000 });
      await page.click('.prohlidka .zavrit');
      const poX = await stavProhlidky();
      ocekavej(poDal === 'hledani' && poZpet === 'globus' && poEsc === null && poX === null, `prohlídka: Dál, Zpět, Esc a ✕ (${poDal}, ${poZpet}, ${JSON.stringify(poEsc)}, ${JSON.stringify(poX)})`);

      // Stezky: 🧭 v hlavičce mapy → nabídka stezek; Pro malé: čára přes 5 očíslovaných zastávek, ostatní ztlumené.
      const stezky = await page.evaluate(async () => {
        const o = window.globus.ovladani;
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const dokud = async (f, n = 300) => { for (let i = 0; i < n && !f(); i += 1) await cekej(100); return f(); };
        const mapa = () => document.getElementById('mapa-globusu');
        const otevrena = () => !!mapa()?.open;
        const karta = () => mapa()?.querySelector('.mg-karta:not(.mg-stezky):not([hidden])');
        const nabidka = () => mapa()?.querySelector('.mg-stezky:not([hidden])');
        const tl = () => mapa()?.querySelector('.mg-stezky-tl');
        const tlacitko = (re) => [...(karta()?.querySelectorAll('button') || [])].find((b) => re.test(b.textContent));
        const zpetHry = () => document.querySelector('dialog[open] .dialog-zpet') || document.querySelector('.panel:not([hidden]) > .panel-zpet');
        const KLIC = 'globus-objevuj-vyzkousene';
        const puvodni = localStorage.getItem(KLIC);
        localStorage.setItem(KLIC, '[]');
        const r = {};
        try {
          for (const d of document.querySelectorAll('dialog[open]')) d.close();
          await o.mapa();
          await dokud(() => otevrena() && tl());
          r.tlacitko = tl()?.textContent.trim();
          tl().click();
          await dokud(() => nabidka());
          r.nabidka = { stezek: nabidka()?.querySelectorAll('.mg-stezka').length, prvni: nabidka()?.querySelector('.mg-stezka')?.dataset.stezka,
            zastavek: nabidka()?.querySelector('.mg-stezka .mg-stezka-zastavky')?.children.length, stav: nabidka()?.querySelector('.mg-stezka-stav')?.textContent,
            prohlidka: !!nabidka()?.querySelector('.mg-prohlidka-tl'), rozbaleno: tl().getAttribute('aria-expanded') };
          // Esc zavře jen nabídku stezek, mapa zůstane.
          mapa().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
          await cekej(100);
          r.esc = { nabidka: !!nabidka(), mapa: otevrena() };
          tl().click();
          await dokud(() => nabidka());
          nabidka().querySelector('.mg-stezka[data-stezka="mali"]').click();
          await dokud(() => karta());
          const cara = mapa().querySelector('.mg-stezka-cara');
          r.zacatek = { cara: (cara?.getAttribute('d') || '').split('C').length - 1, cisla: [...mapa().querySelectorAll('.mg-mesto[data-zastavka]')].map((m) => [Number(m.dataset.zastavka), m.dataset.klic]).sort((a, b) => a[0] - b[0]).map(([n, k]) => `${n}:${k}`).join(),
            tlumene: mapa().querySelectorAll('.mg-mesto.mg-tlumene').length, mest: mapa().querySelectorAll('.mg-mesto').length,
            videt: [...mapa().querySelectorAll('.mg-mesto')].filter((e) => e.getClientRects().length).length,
            karta: karta()?.querySelector('.mg-karta-stezka')?.textContent, h3: karta()?.querySelector('h3')?.textContent, tlacitko: tl().getAttribute('aria-label'),
            nabidka: !!nabidka() };
          // ⏭ Další zastávka → 2 z 5.
          tlacitko(/Další zastávka/).click();
          await cekej(100);
          r.dalsi = { karta: karta()?.querySelector('.mg-karta-stezka')?.textContent, h3: karta()?.querySelector('h3')?.textContent };
          // ▶ Spustit (Balónky) → hra má ← → zpátky na mapu: stezka běží dál a kartička ukazuje 3. zastávku.
          tlacitko(/Spustit/).click();
          await dokud(() => !otevrena() && zpetHry());
          r.spusteno = { mapa: otevrena(), zpet: !!zpetHry() };
          zpetHry()?.click();
          await dokud(() => otevrena() && karta() && mapa().querySelector('.mg-stezka-cara'));
          r.navrat = { karta: karta()?.querySelector('.mg-karta-stezka')?.textContent, h3: karta()?.querySelector('h3')?.textContent,
            hotova: !!mapa().querySelector('.mg-mesto[data-klic="balonky"].mg-hotovo'), cisla: mapa().querySelectorAll('.mg-cislo').length, tlacitko: tl()?.getAttribute('aria-label') };
          // Poslední nevyzkoušená zastávka (Omalovánka) → po návratu 🎉 Stezka je hotová.
          localStorage.setItem(KLIC, JSON.stringify(['pexeso', 'balonky', 'kvizZvuky', 'krmeniZvirat']));
          tlacitko(/Spustit/)?.click();
          await dokud(() => !otevrena() && zpetHry());
          r.posledni = { mapa: otevrena(), zpet: !!zpetHry() };
          zpetHry()?.click();
          await dokud(() => otevrena() && karta() && /hotová/.test(karta()?.textContent || ''));
          r.hotovo = { h3: karta()?.querySelector('h3')?.textContent, fajfek: karta()?.querySelectorAll('.mg-stezka-hotova .mg-hotova').length,
            tlacitka: [...(karta()?.querySelectorAll('.mg-karta-tlacitka button') || [])].map((b) => b.textContent).join('|') };
          // Konec stezky: čára, čísla i ztlumení zmizí, v hlavičce zase 🧭 Stezky.
          tlacitko(/Konec stezky/)?.click();
          await cekej(100);
          r.konec = { cara: !!mapa().querySelector('.mg-stezka-cara'), cisla: mapa().querySelectorAll('.mg-cislo').length, tlumene: mapa().querySelectorAll('.mg-mesto.mg-tlumene').length,
            tlacitko: tl()?.textContent.trim() };
          // Za stezky se dá klepnout i na kategorii (rozbalí se vedle zastávek); tlačítko stezky v hlavičce ji ukončí.
          o.mapaGlobusu.zacniStezku('zvirata');
          await cekej(100);
          r.zvirata = mapa().querySelectorAll('.mg-cislo').length;
          mapa().querySelector('.mg-uzel[data-uzel="svet"]').click();
          await cekej(450);
          r.zaStezky = { cisla: mapa().querySelectorAll('.mg-cislo').length, krabice: !!mapa().querySelector('.mg-krabice[data-krabice="svet"]')?.getClientRects().length };
          tl().click();
          await cekej(450);
          r.ukonceno = { cara: !!mapa().querySelector('.mg-stezka-cara'), cisla: mapa().querySelectorAll('.mg-cislo').length, tlacitko: tl()?.textContent.trim(),
            veci: [...mapa().querySelectorAll('.mg-mesto')].filter((e) => e.getClientRects().length).length,
            svet: !!mapa().querySelector('.mg-krabice[data-krabice="svet"]')?.getClientRects().length, veciSveta: o.mapaGlobusu.mesta.filter((m) => m.ostrov.id === 'svet').length,
            tlumene: mapa().querySelectorAll('.mg-mesto.mg-tlumene').length };
          mapa().close();
          await dokud(() => !o.mapaGlobusu, 40);
          // Hlasem „nevím co dělat“ → mapa s nabídkou stezek; 👋 v nabídce spustí prohlídku.
          window.globus.povel('nevím co dělat');
          await dokud(() => otevrena() && nabidka());
          r.hlas = { mapa: otevrena(), nabidka: !!nabidka() };
          nabidka()?.querySelector('.mg-prohlidka-tl')?.click();
          await dokud(() => !otevrena() && document.querySelector('.prohlidka'));
          r.zNabidky = { mapa: otevrena(), prohlidka: document.querySelector('.prohlidka')?.dataset.krok };
          document.querySelector('.prohlidka .zavrit')?.click();
        } finally {
          if (puvodni === null) localStorage.removeItem(KLIC); else localStorage.setItem(KLIC, puvodni);
        }
        return r;
      });
      ocekavej(stezky.tlacitko === '🧭 Stezky' && stezky.nabidka.stezek >= 5 && stezky.nabidka.prvni === 'mali' && stezky.nabidka.zastavek === 5 && stezky.nabidka.stav === '0/5'
        && stezky.nabidka.prohlidka && stezky.nabidka.rozbaleno === 'true', `stezky: nabídka v hlavičce mapy (${JSON.stringify(stezky.nabidka)})`);
      ocekavej(!stezky.esc.nabidka && stezky.esc.mapa, `stezky: Esc zavře jen nabídku (${JSON.stringify(stezky.esc)})`);
      const z = stezky.zacatek;
      ocekavej(z.cara === 4 && z.cisla === '1:pexeso,2:balonky,3:omalovanka,4:kvizZvuky,5:krmeniZvirat' && z.tlumene === z.mest - 5 && /Pro malé · zastávka 1 z\s5/.test(z.karta || '')
        && z.videt === 5 && /Pexeso/.test(z.h3 || '') && /Ukončit stezku Pro malé/.test(z.tlacitko || '') && !z.nabidka, `stezka Pro malé: čára, jen 5 očíslovaných zastávek, 1. zastávka (${JSON.stringify(z)})`);
      ocekavej(/zastávka 2 z\s5/.test(stezky.dalsi.karta || '') && /Balónky/.test(stezky.dalsi.h3 || ''), `stezka: ⏭ Další zastávka (${JSON.stringify(stezky.dalsi)})`);
      ocekavej(!stezky.spusteno.mapa && stezky.spusteno.zpet, `stezka: Spustit otevře hru s ← (${JSON.stringify(stezky.spusteno)})`);
      const n = stezky.navrat;
      ocekavej(/zastávka 3 z\s5/.test(n.karta || '') && /Omalovánka/.test(n.h3 || '') && n.hotova && n.cisla === 5 && /Pro malé/.test(n.tlacitko || ''),
        `stezka: ← ze hry vrátí na mapu s další zastávkou (${JSON.stringify(n)})`);
      ocekavej(!stezky.posledni.mapa && stezky.posledni.zpet && /hotová/.test(stezky.hotovo.h3 || '') && stezky.hotovo.fajfek === 5 && /Další stezka/.test(stezky.hotovo.tlacitka)
        && /Konec stezky/.test(stezky.hotovo.tlacitka), `stezka: poslední zastávka → 🎉 hotová (${JSON.stringify(stezky.hotovo)})`);
      ocekavej(!stezky.konec.cara && !stezky.konec.cisla && !stezky.konec.tlumene && stezky.konec.tlacitko === '🧭 Stezky', `stezka: Konec stezky uklidí mapu (${JSON.stringify(stezky.konec)})`);
      const uk = stezky.ukonceno;
      ocekavej(stezky.zvirata === 5 && stezky.zaStezky.cisla === 5 && stezky.zaStezky.krabice && !uk.cara && !uk.cisla && !uk.tlumene && uk.tlacitko === '🧭 Stezky'
        && uk.svet && uk.veci === uk.veciSveta, `stezka: kategorie jde rozbalit i za stezky, tlačítko v hlavičce stezku ukončí a rozbalená kategorie zůstane (${stezky.zvirata}, ${JSON.stringify(stezky.zaStezky)}, ${JSON.stringify(uk)})`);
      ocekavej(stezky.hlas.mapa && stezky.hlas.nabidka && !stezky.zNabidky.mapa && stezky.zNabidky.prohlidka === 'globus', `hlasem „nevím co dělat“ a 👋 z nabídky stezek (${JSON.stringify(stezky.hlas)}, ${JSON.stringify(stezky.zNabidky)})`);

      // Telefon: 🧭 jen jako ikonka, hlava v jednom řádku, nabídka stezek pod ní a bublina prohlídky celé na obrazovce.
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(400);
      const tel = await page.evaluate(async () => {
        const c = await window.globus.ovladani.mapa();
        c.ukazStezky();
        await new Promise((ok) => setTimeout(ok, 300));
        const d = document.getElementById('mapa-globusu');
        const box = (e) => { const q = e.getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top), Math.round(q.right), Math.round(q.bottom)]; };
        const hlava = d.querySelector('.mg-hlava');
        const r = { tlacitko: Math.round(d.querySelector('.mg-stezky-tl').getBoundingClientRect().width), napis: getComputedStyle(d.querySelector('.mg-stezky-napis')).display,
          hlava: box(hlava), nabidka: box(d.querySelector('.mg-stezky')), stranka: document.documentElement.scrollWidth - innerWidth,
          hlavaPretece: hlava.scrollWidth - hlava.clientWidth };
        d.close();
        return r;
      });
      await page.evaluate(() => window.globus.akce.prohlidka());
      await page.waitForSelector('.prohlidka .prohlidka-bublina', { timeout: 30_000 });
      tel.bublina = await page.evaluate(() => { const q = document.querySelector('.prohlidka-bublina').getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top), Math.round(q.right), Math.round(q.bottom)]; });
      await page.evaluate(() => document.querySelector('.prohlidka .zavrit').click());
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.waitForTimeout(300);
      ocekavej(tel.tlacitko <= 60 && tel.napis === 'none' && tel.hlava[3] - tel.hlava[1] <= 60 && tel.nabidka[0] >= 0 && tel.nabidka[2] <= 390
        && tel.nabidka[1] >= tel.hlava[3] - 1 && tel.nabidka[3] <= 844 && tel.stranka <= 0 && tel.hlavaPretece <= 1 && tel.bublina[0] >= 0 && tel.bublina[2] <= 390 && tel.bublina[3] <= 844,
        `telefon: stezky a prohlídka (${JSON.stringify(tel)})`);
    }

    krok('glóbus a mapy: vítr, radar, letadla, stěhování zvířat, kapka, časová osa, dřív a dnes, události, kreslení, 3D, kompas, kde jsme byli');
    // Vítr a radar bez opravdových služeb – test nemá záviset na cizím serveru (a zbytečně ho zatěžovat).
    const PNG_1x1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
    const CORS = { 'access-control-allow-origin': '*' };
    await page.route((u) => u.hostname === 'api.open-meteo.com' && u.search.includes('wind_speed_10m'), (route) => {
      const n = new URL(route.request().url()).searchParams.get('latitude').split(',').length;
      route.fulfill({ contentType: 'application/json', headers: CORS,
        body: JSON.stringify(Array.from({ length: n }, (_, i) => ({ current: { wind_speed_10m: 3 + (i % 17), wind_direction_10m: (i * 37) % 360 } }))) });
    });
    await page.route('https://api.rainviewer.com/**', (route) => route.fulfill({ contentType: 'application/json', headers: CORS,
      body: JSON.stringify({ host: 'https://tilecache.rainviewer.com', radar: { past: Array.from({ length: 13 }, (_, i) => ({ time: 1764590000 + i * 600, path: `/v2/radar/test${i}` })) } }) }));
    await page.route('https://tilecache.rainviewer.com/**', (route) => route.fulfill({ contentType: 'image/png', headers: CORS, body: PNG_1x1 }));
    const vypniZLegendy = (nazev) => page.evaluate((n) => [...document.querySelectorAll('#legenda-mapy .legenda-mapy-vypnout')].find((b) => b.getAttribute('aria-label').includes(n))?.click(), nazev);
    await page.evaluate(() => void window.globus.map.jumpTo({ center: [15, 45], zoom: 2.5, pitch: 0, bearing: 0 }));

    await objevuj('Vítr teď');
    await page.waitForFunction(() => document.querySelector('.vitr-platno') && localStorage.getItem('globus-vitr'), null, { timeout: 30_000 });
    // Čárky větru se kreslí animací – na pomalém stroji (CI) chvíli trvá, než jich je dost.
    await page.waitForFunction(() => {
      const c = document.querySelector('.vitr-platno');
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 4 * 5) if (d[i] > 0) n += 1;
      return n > 100;
    }, null, { timeout: 30_000, polling: 250 }).catch(() => {});
    const vitr = await page.evaluate(() => {
      const c = document.querySelector('.vitr-platno');
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 4 * 5) if (d[i] > 0) n += 1;
      return { n, legenda: /Vítr teď/.test(document.getElementById('legenda-mapy').textContent), zap: !!document.getElementById('vrstva-vitr')?.checked,
        zdroj: /Zdroj: Open-Meteo · načteno v\s\d{2}:\d{2}/.test(document.getElementById('legenda-mapy').textContent) };
    });
    ocekavej(vitr.n > 100 && vitr.legenda && vitr.zap && vitr.zdroj, `vítr: čárky na glóbu, legenda se zdrojem a zaškrtnutá vrstva (${JSON.stringify(vitr)})`);
    await vypniZLegendy('Vítr');
    await page.waitForFunction(() => !document.querySelector('.vitr-platno'), null, { timeout: 5_000 });

    await objevuj('Srážkový radar');
    await page.waitForFunction(() => window.globus.map.getLayer('radar-6'), null, { timeout: 30_000 });
    const radar = await page.evaluate(async () => {
      const m = window.globus.map;
      const ids = m.getStyle().layers.map((l) => l.id);
      const zapnute = () => ids.filter((id) => id.startsWith('radar-') && m.getLayoutProperty(id, 'visibility') !== 'none').length;
      const v = { vrstev: ids.filter((id) => id.startsWith('radar-')).length, zapnute: zapnute(), posledni: m.getPaintProperty('radar-6', 'raster-opacity'), podNazvy: ids.indexOf('radar-0') < ids.indexOf('staty-popisky-1'),
        zdroj: /Zdroj: RainViewer/.test(document.getElementById('legenda-mapy').textContent) };
      const tl = [...document.querySelectorAll('#legenda-mapy button')].find((b) => /Přehrát/.test(b.textContent));
      tl.click();
      await new Promise((ok) => setTimeout(ok, 900));
      v.prehrava = /⏵/.test(tl.textContent) && m.getPaintProperty('radar-6', 'raster-opacity') === 0;
      v.zapnutePriPrehravani = zapnute();
      return v;
    });
    ocekavej(radar.vrstev === 7 && radar.zapnute === 1 && radar.zapnutePriPrehravani <= 2 && radar.posledni > 0 && radar.podNazvy && radar.prehrava && radar.zdroj,
      `radar: 7 snímků pod názvy, stahuje se jen ukázaný a další, přehrávání, zdroj (${JSON.stringify(radar)})`);
    await vypniZLegendy('Srážky');
    await page.waitForFunction(() => !window.globus.map.getStyle().layers.some((l) => l.id.startsWith('radar-')), null, { timeout: 5_000 });

    // Kde leží sníh (I092): osmidenní souhrn NASA (začíná 1. ledna + násobky 8 dní, aspoň 14 dní zpět), pod názvy.
    await page.route('https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_L3_Snow_Extent_8Day/**', (route) => route.fulfill({ status: 404, body: '' }));
    await objevuj('Kde leží sníh');
    await page.waitForFunction(() => window.globus.map.getLayer('snih'), null, { timeout: 30_000 });
    const snih = await page.evaluate(async () => {
      const m = window.globus.map;
      const ids = m.getStyle().layers.map((l) => l.id);
      const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
      const { zacatekSouhrnu } = await import(`/assets/snih.js?v=${v}`);
      const den = (t) => zacatekSouhrnu(new Date(t)).toISOString().slice(0, 10);
      return { url: m.getStyle().sources.snih?.tiles?.[0] || '', podNazvy: ids.indexOf('snih') < ids.indexOf('staty-popisky-1'), d1: den('2026-12-02T12:00Z'), d2: den('2027-01-05T12:00Z'), d3: den('2026-01-20T12:00Z'),
        zdroj: /Zdroj: NASA MODIS, \d+\. \d+\.–\d+\. \d+\./.test(document.getElementById('legenda-mapy')?.textContent || '') };
    });
    ocekavej(/MODIS_Terra_L3_Snow_Extent_8Day\/default\/\d{4}-\d{2}-\d{2}\//.test(snih.url) && snih.podNazvy && snih.d1 === '2026-11-17' && snih.d2 === '2026-12-19' && snih.d3 === '2026-01-01' && snih.zdroj,
      `vrstva Kde leží sníh (${JSON.stringify(snih)})`);
    await vypniZLegendy('sníh');
    await page.waitForFunction(() => !window.globus.map.getLayer('snih'), null, { timeout: 5_000 });

    // Polární záře teď (G079): podvržená data NOAA – slabé hodnoty se vynechají, délky 0–359° se převedou, legenda se zdrojem.
    await page.route('https://services.swpc.noaa.gov/json/ovation_aurora_latest.json', (route) => route.fulfill({ contentType: 'application/json', headers: CORS,
      body: JSON.stringify({ 'Observation Time': '2026-12-02T08:37:00Z', 'Forecast Time': '2026-12-02T09:45:00Z', 'Data Format': '[Longitude, Latitude, Aurora]', type: 'MultiPoint',
        coordinates: [[0, 70, 50], [10, 69, 20], [350, 68, 30], [200, 65, 12], [5, 50, 1], [0, -70, 10]] }) }));
    await objevuj('Polární záře teď');
    await cekejNaData(page, 'zare', 5);
    const zare = await page.evaluate(async () => {
      const d = await window.globus.map.getSource('zare').getData();
      const delky = d.features.map((f) => f.geometry.coordinates[0]).sort((a, b) => a - b);
      return { pocet: d.features.length, delky: delky.join(','), legenda: /Polární záře teď/.test(document.getElementById('legenda-mapy').textContent),
        zdroj: /Zdroj: NOAA SWPC · načteno v\s\d{2}:\d{2}/.test(document.getElementById('legenda-mapy').textContent), zap: !!document.getElementById('vrstva-zare')?.checked };
    });
    ocekavej(zare.pocet === 5 && zare.delky === '-160,-10,0,0,10' && zare.legenda && zare.zdroj && zare.zap, `polární záře teď (${JSON.stringify(zare)})`);
    await vypniZLegendy('Polární záře');

    await objevuj('Letový provoz');
    // Ukázka rušných tras (bez služby): služba se v testu vypne a mapa se vrátí nad Evropu.
    await page.evaluate(async () => {
      (await window.globus.modulVrstvy('letadla')).sluzba = '';
      window.globus.map.jumpTo({ center: [10, 45], zoom: 2.6, pitch: 0, bearing: 0 });
    });
    await cekejNaData(page, 'letadla', 40);
    await cekejNaKlid(page);
    await page.evaluate(() => {
      const m = window.globus.map;
      const f = m.queryRenderedFeatures({ layers: ['letadla'] }).find((x) => { const p = m.project(x.geometry.coordinates); return p.x > 450 && p.x < 1200 && p.y > 120 && p.y < 700; });
      const p = m.project(f.geometry.coordinates);
      m.fire('click', { point: p, lngLat: m.unproject(p), originalEvent: {} });
    });
    await cekejNa(page, 'letadla: karta letadla', () => /Letový provoz – ukázka/.test(document.querySelector('#info:not([hidden])')?.textContent || ''));
    ocekavej(/km\/h/.test(await page.textContent('#info')) && /Není to skutečné letadlo/.test(await page.textContent('#info')), 'karta letadla: trasa, rychlost a že jde o ukázku');
    // Skutečná letadla (služba Glóbu → adsb.fi): podvržená služba, trasa letu (adsbdb.com) a fotka (planespotters.net).
    await page.route('https://sluzba.test/**', (route) => route.fulfill({ contentType: 'application/json', headers: CORS, body: JSON.stringify({ cas: Date.now(), zdroj: 'adsb.fi',
      letadla: [['49d3c1', 'CSA123', 50.1, 14.5, 10668, 830, 270, 'A320', 'Airbus A320', 'OK-HEU', 'A3'], ['4ca123', '', 49.9, 14.0, 0, 0, null, null, null, null, null]] }) }));
    await page.route('https://api.adsbdb.com/**', (route) => route.fulfill({ contentType: 'application/json', headers: CORS, body: JSON.stringify({ response: { flightroute: {
      callsign: 'CSA123', airline: { name: 'Czech Airlines' }, origin: { municipality: 'Prague', country_iso_name: 'CZ' }, destination: { municipality: 'Paris', country_iso_name: 'FR' } } } }) }));
    await page.route('https://api.planespotters.net/**', (route) => route.fulfill({ contentType: 'application/json', headers: CORS, body: JSON.stringify({ photos: [{
      thumbnail_large: { src: 'https://fotky.test/letadlo.png' }, link: 'https://www.planespotters.net/photo/1', photographer: 'Jan Fotograf' }] }) }));
    await page.route('https://fotky.test/**', (route) => route.fulfill({ contentType: 'image/png', headers: CORS, body: PNG_1x1 }));
    const puvodniPohled = await page.evaluate(async () => {
      const m = window.globus.map;
      const pohled = { center: m.getCenter().toArray(), zoom: m.getZoom() };
      const L = await window.globus.modulVrstvy('letadla');
      L.sluzba = 'https://sluzba.test/';
      m.jumpTo({ center: [14.4, 50.07], zoom: 6.5 });
      await L.obnovZive();
      return pohled;
    });
    // Na vytíženém CI se letadla někdy vykreslí pozdě (nebo se první dotaz ztratí) – při čekání si řekneme o překreslení
    // a občas letadla načteme znovu.
    await page.waitForFunction(() => {
      const m = window.globus.map;
      if (m.queryRenderedFeatures({ layers: ['letadla'] }).some((f) => f.properties.volaci === 'CSA123')) return true;
      window.__cekaniLetadla = (window.__cekaniLetadla || 0) + 1;
      if (window.__cekaniLetadla % 24 === 0) window.globus.modulVrstvy('letadla').then((L) => L.obnovZive()).catch(() => {});
      m.triggerRepaint();
      return false;
    }, null, { timeout: 30_000, polling: 250 });
    const ziveNaMape = await page.evaluate(() => {
      const m = window.globus.map;
      const fs = m.queryRenderedFeatures({ layers: ['letadla'] });
      const f = fs.find((x) => x.properties.volaci === 'CSA123');
      const p = m.project(f.geometry.coordinates);
      m.fire('click', { point: p, lngLat: m.unproject(p), originalEvent: {} });
      return { zive: new Set(fs.filter((x) => x.properties.zive === 1).map((x) => x.properties.hex)).size, ukazka: fs.filter((x) => x.properties.zive !== 1).length };
    });
    ocekavej(ziveNaMape.zive === 2 && ziveNaMape.ukazka === 0, `zblízka jen skutečná letadla ze služby (${JSON.stringify(ziveNaMape)})`);
    await cekejNa(page, 'letadla: karta živého letadla', () => /Letadlo – živě/.test(document.querySelector('#info:not([hidden])')?.textContent || '')
      && /Prague \(Česko\) → Paris \(Francie\)/.test(document.querySelector('#info').textContent) && !document.querySelector('#info .letadlo-foto').hidden);
    const kartaZive = await page.evaluate(() => {
      const i = document.querySelector('#info');
      const a = i.querySelector('.letadlo-foto a');
      return { text: i.textContent, odkaz: a?.href, okno: a?.target, rel: a?.rel, popisek: i.querySelector('.letadlo-foto figcaption')?.textContent };
    });
    ocekavej(/CSA123/.test(kartaZive.text) && /Czech Airlines/.test(kartaZive.text) && /Airbus A320/.test(kartaZive.text) && /10\s?668\sm/.test(kartaZive.text) && /830\skm\/h/.test(kartaZive.text)
      && /západ/.test(kartaZive.text) && /OK-HEU/.test(kartaZive.text), `karta živého letadla: typ, výška, rychlost, směr a registrace (${kartaZive.text.slice(0, 300)})`);
    ocekavej(kartaZive.odkaz === 'https://www.planespotters.net/photo/1' && kartaZive.okno === '_blank' && /noopener/.test(kartaZive.rel) && kartaZive.popisek === 'Foto: Jan Fotograf / Planespotters.net',
      `fotka letadla s autorem a odkazem do nového okna (${JSON.stringify({ ...kartaZive, text: undefined })})`);
    // Šetření dotazů: posun mapy v okruhu čerstvého dotazu se znovu neptá, posun daleko ano.
    const usporaLetadel = await page.evaluate(async () => {
      const m = window.globus.map;
      const L = await window.globus.modulVrstvy('letadla');
      const v = { okruh: !!L.okruh };
      if (L.okruh) L.okruh.cas = Date.now(); // karta letadla se na pomalém stroji mohla načítat déle než 20 s
      m.jumpTo({ center: [14.45, 50.08], zoom: 7.5 });
      v.blizko = L.pokryto();
      m.jumpTo({ center: [2.35, 48.85], zoom: 6.5 });
      v.daleko = L.pokryto();
      return v;
    });
    ocekavej(usporaLetadel.okruh && usporaLetadel.blizko && !usporaLetadel.daleko, `letadla: posun v okruhu dotazu se neptá znovu (${JSON.stringify(usporaLetadel)})`);
    await page.evaluate(async (pohled) => {
      (await window.globus.modulVrstvy('letadla')).sluzba = '';
      window.globus.map.jumpTo(pohled);
    }, puvodniPohled);
    for (const adresa of ['https://sluzba.test/**', 'https://api.adsbdb.com/**', 'https://api.planespotters.net/**', 'https://fotky.test/**']) await page.unroute(adresa);
    await vypniZLegendy('etový provoz');

    // Webkamery (služba Glóbu → Windy): podvržená služba – žluté body zblízka, karta se snímkem a odkazem na windy.com.
    // Přehled světa (/kamery/svet?k=EU) a státu (?z=cz) vrací jen [id, lat, lon]; jedna kamera (?id=) snímek.
    const KAMERY_TEST = [
      ['1234567890', 'Praha – Staroměstské náměstí', 50.087, 14.421, 'https://fotky.test/kamera.png', 'Praha', 'cz', 'https://www.windy.com/webcams/1234567890', Date.UTC(2026, 11, 3, 9, 30)],
      ['2234567890', 'Sněžka', 50.736, 15.74, 'https://fotky.test/snezka.png', 'Pec pod Sněžkou', 'cz', 'https://www.windy.com/webcams/2234567890', null],
      ['3234567890', 'Vídeň – Stephansdom', 48.208, 16.373, 'https://fotky.test/viden.png', 'Vídeň', 'at', 'https://www.windy.com/webcams/3234567890', null]];
    await page.route('https://sluzba.test/**', (route) => {
      const u = new URL(route.request().url());
      const id = u.searchParams.get('id');
      const kamery = u.pathname === '/kamery/svet' ? (u.searchParams.get('k') === 'EU' ? [['3234567890', 48.208, 16.373]] : u.searchParams.get('z') === 'cz' ? [['5234567890', 49.195, 16.608]] : [])
        : id ? KAMERY_TEST.filter((k) => k[0] === id) : KAMERY_TEST.slice(0, 2);
      return route.fulfill({ contentType: 'application/json', headers: CORS, body: JSON.stringify({ cas: Date.now(), kamery }) });
    });
    await page.route('https://fotky.test/**', (route) => route.fulfill({ contentType: 'image/png', headers: CORS, body: PNG_1x1 }));
    const pohledPredKamerami = await page.evaluate(async () => {
      const m = window.globus.map;
      const pohled = { center: m.getCenter().toArray(), zoom: m.getZoom() };
      const K = await window.globus.modulVrstvy('kamery');
      K.sluzba = 'https://sluzba.test/';
      m.jumpTo({ center: [15.0, 50.3], zoom: 6.5 });
      K.nastav(true);
      return pohled;
    });
    await page.waitForFunction(() => window.globus.map.queryRenderedFeatures({ layers: ['kamery'] }).some((f) => f.properties.id === '1234567890'), null, { timeout: 15_000 });
    await page.evaluate(() => {
      const m = window.globus.map;
      const f = m.queryRenderedFeatures({ layers: ['kamery'] }).find((x) => x.properties.id === '1234567890');
      const p = m.project(f.geometry.coordinates);
      m.fire('click', { point: p, lngLat: m.unproject(p), originalEvent: {} });
    });
    await cekejNa(page, 'webkamery: karta kamery', () => /Webkamera – živě/.test(document.querySelector('#info:not([hidden])')?.textContent || ''));
    const kamera = await page.evaluate(() => {
      const i = document.querySelector('#info');
      const a = i.querySelector('.kamera-foto a');
      return { text: i.textContent, odkaz: a?.href, okno: a?.target, obr: i.querySelector('.kamera-foto img')?.src, windy: [...i.querySelectorAll('.poznamka a')].map((x) => x.href) };
    });
    // Šetření dotazů: kde se kamery nedávno hledaly, tam se znovu nehledá (posun dovnitř oblasti), jinde ano.
    const pametKamer = await page.evaluate(async () => {
      const K = await window.globus.modulVrstvy('kamery');
      return { uvnitr: K.pokryto({ lat: 50.35, lon: 15.1, r: 30 }), venku: K.pokryto({ lat: 48.2, lon: 16.37, r: 30 }) };
    });
    ocekavej(pametKamer.uvnitr && !pametKamer.venku, `webkamery: oblast se znovu nehledá (${JSON.stringify(pametKamer)})`);
    ocekavej(/Staroměstské náměstí/.test(kamera.text) && /Praha, Česko/.test(kamera.text) && /Snímek z\s\d{1,2}:\d{2}/.test(kamera.text) && kamera.odkaz === 'https://www.windy.com/webcams/1234567890'
      && kamera.okno === '_blank' && kamera.obr === 'https://fotky.test/kamera.png' && kamera.windy.includes('https://www.windy.com/'), `karta webkamery: místo, snímek a odkaz na windy.com (${JSON.stringify({ ...kamera, text: kamera.text.slice(0, 200) })})`);
    // Kamery z celého světa (přehled Windy po světadílech) a ze státu pod středem mapy (Česko); karta kamery z přehledu
    // si čerstvý snímek řekne zvlášť (?id=).
    const svetKamer = await page.evaluate(async () => {
      const K = await window.globus.modulVrstvy('kamery');
      for (let i = 0; i < 100 && !(K.svet.has('3234567890') && K.svet.has('5234567890')); i += 1) await new Promise((ok) => setTimeout(ok, 100));
      const body = K.data().features.filter((f) => f.properties.s === 1).map((f) => f.properties.id);
      await K.karta('3234567890');
      const info = document.querySelector('#info:not([hidden])');
      return { svet: K.svet.has('3234567890'), stat: K.svet.has('5234567890'), staty: [...K.staty], body, text: info?.textContent || '', obr: info?.querySelector('.kamera-foto img')?.src || '' };
    });
    ocekavej(svetKamer.svet && svetKamer.stat && svetKamer.staty.includes('cz') && svetKamer.body.includes('5234567890') && /Stephansdom/.test(svetKamer.text)
      && svetKamer.obr === 'https://fotky.test/viden.png', `webkamery z celého světa a ze státu (${JSON.stringify({ ...svetKamer, text: svetKamer.text.slice(0, 120) })})`);
    await page.evaluate(async (pohled) => {
      const K = await window.globus.modulVrstvy('kamery');
      K.nastav(false);
      K.sluzba = '';
      window.globus.map.jumpTo(pohled);
    }, pohledPredKamerami);
    for (const adresa of ['https://sluzba.test/**', 'https://fotky.test/**']) await page.unroute(adresa);

    // Webkamery bez klíče (L005): data/kamery.json – žluté body hor, sopek, hvězdáren i Antarktidy, vidět i z dálky; karta
    // se snímkem (adresa s časem podle obnovy kamery), státem, zdrojem a licencí; služba bez klíče Windy (503) → Windy se vynechá.
    const CHMI = /^https:\/\/produkty\.chmi\.cz\//;
    await page.route('https://sluzba.test/**', (route) => route.fulfill({ status: 503, contentType: 'application/json', headers: CORS,
      body: JSON.stringify({ chyba: 'webkamery nejsou nastavené', kamery: [] }) }));
    await page.route(CHMI, (route) => route.fulfill({ contentType: 'image/png', headers: CORS, body: PNG_1x1 }));
    const volneKamery = await page.evaluate(async () => {
      const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
      const m = window.globus.map;
      const pohled = { center: m.getCenter().toArray(), zoom: m.getZoom() };
      const K = await window.globus.modulVrstvy('kamery');
      K.sluzba = 'https://sluzba.test/';
      K.windy = true;
      K.kamery.clear();
      K.oblasti = [];
      m.jumpTo({ center: [15.0, 50.3], zoom: 6.5 });
      K.nastav(true);
      for (let i = 0; i < 100 && (K.windy !== false || !K.volne.length); i += 1) await cekej(100);
      const info = K.api.info();
      const spatne = K.volne.filter((k) => !(/^https:\/\//.test(k.o) && /^https:\/\//.test(k.w) && k.n && k.p && k.p.length <= 120 && k.z && k.m > 0
        && Math.abs(k.b[0]) <= 180 && Math.abs(k.b[1]) <= 90 && info?.[k.s])).map((k) => k.n);
      const blizko = K.volne.filter((a, i) => K.volne.some((b, j) => j > i && Math.hypot(a.b[0] - b.b[0], a.b[1] - b.b[1]) < 0.01)).map((k) => k.n);
      // Z dálky (celý glóbus nad Evropou) jsou volné kamery v dlaždicích mapy. (Dotaz na vykreslené body na malém glóbu
      // vrací jen část z nich – proto dlaždice zdroje.) Počkat, až se mapa po skoku dokreslí (softwarová grafika).
      const klid = new Promise((ok) => {
        const t = setTimeout(ok, 30_000);
        m.once('idle', () => { clearTimeout(t); ok(); });
      });
      m.jumpTo({ center: [10, 45], zoom: 1.6 });
      await klid;
      const zDalky = new Set(m.querySourceFeatures('kamery').filter((f) => f.properties.v === 1).map((f) => f.properties.id)).size;
      await K.karta(`v${K.volne.findIndex((k) => k.n === 'Sněžka')}`);
      const el = document.querySelector('#info:not([hidden])');
      const a = el?.querySelector('.kamera-foto a');
      const v = {
        pocet: K.volne.length, body: K.data().features.filter((f) => f.properties.v === 1).length, windy: K.windy, spatne, blizko, zDalky,
        nadpis: el?.querySelector('h2')?.textContent || '', obr: el?.querySelector('.kamera-foto img')?.src || '', odkaz: a?.href || '', okno: a?.target || '',
        zdroj: el?.querySelector('.kamera-zdroj')?.textContent || '', stat: el?.querySelector('.popis-mista')?.textContent || '',
        // Noc na Sněžce o půlnoci, den v poledne; v červnu je na jižním pólu půlroční noc.
        noc: [K.vyskaSlunce(50.74, 15.74, Date.UTC(2026, 11, 3, 23)) < -6, K.vyskaSlunce(50.74, 15.74, Date.UTC(2026, 11, 3, 11)) > 5,
          K.vyskaSlunce(-89.99, 0, Date.UTC(2026, 5, 21, 12)) < 0],
      };
      el?.querySelector('.info-ovladani .zavrit')?.click();
      K.nastav(false);
      K.sluzba = '';
      K.windy = true;
      m.jumpTo(pohled);
      return v;
    });
    ocekavej(volneKamery.pocet >= 50 && volneKamery.body === volneKamery.pocet && volneKamery.windy === false && !volneKamery.spatne.length && !volneKamery.blizko.length
      && volneKamery.zDalky >= 20 && /Sněžka/.test(volneKamery.nadpis) && volneKamery.obr.startsWith('https://produkty.chmi.cz/webkamery/input_data/kam/snezka.jpg?t=')
      && volneKamery.odkaz === 'https://www.chmi.cz/namerena-data/webkamery' && volneKamery.okno === '_blank' && /ČHMÚ/.test(volneKamery.zdroj)
      && /CC BY 4\.0/.test(volneKamery.zdroj) && volneKamery.stat === 'Česko' && volneKamery.noc.every(Boolean),
      `webkamery bez klíče: body, karta se snímkem a zdrojem, služba bez klíče (${JSON.stringify(volneKamery)})`);
    await page.unroute('https://sluzba.test/**');
    await page.unroute(CHMI);

    // Webkamery z otevřených dat (data/kamery_svet.json): tisíce bodů z víc zdrojů, karta španělské kamery se snímkem ze
    // šablony zdroje (s časem), státem, zdrojem a licencí; víc pohledů z jednoho místa (Island) se přepíná tlačítky 👁️;
    // dopravní kamery jdou v legendě schovat (filtr vrstvy, zařízení si to pamatuje) a zase ukázat.
    const OTEVRENE_OBR = /^https:\/\/(etraffic\.dgt\.es|www\.vegagerdin\.is)\//;
    await page.route(OTEVRENE_OBR, (route) => route.fulfill({ contentType: 'image/png', headers: CORS, body: PNG_1x1 }));
    const otevreneKamery = await page.evaluate(async () => {
      const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
      const K = await window.globus.modulVrstvy('kamery');
      K.sluzba = '';
      window.globus.akce.kamery();
      for (let i = 0; i < 150 && !K.otevrene.length; i += 1) await cekej(100);
      const info = K.api.info();
      const body = K.data().features.filter((x) => x.properties.o === 1);
      const spatne = K.otevrene.filter((k) => !(k.n && Math.abs(k.lat) <= 90 && Math.abs(k.lon) <= 180 && /^https:\/\/[^{}]+\{id\}[^{}]*$/.test(k.z.o)
        && /^https:\/\//.test(k.z.w) && k.z.z && k.z.l && k.z.m > 0 && k.z.p && info?.[k.z.s]
        && (Array.isArray(k.id) ? k.id.length > 1 && k.id.every((x) => typeof x === 'string' && x) : typeof k.id === 'string' && k.id))).map((k) => k.n).slice(0, 5);
      const i = K.otevrene.findIndex((k) => k.z.k === 'dgt' && !Array.isArray(k.id));
      await K.karta(`o${i}`);
      const el = document.querySelector('#info:not([hidden])');
      const dgt = { nazev: K.otevrene[i]?.n, id: K.otevrene[i]?.id, nadpis: el?.querySelector('h2')?.textContent || '', obr: el?.querySelector('.kamera-foto img')?.src || '',
        stat: el?.querySelector('.popis-mista')?.textContent || '', zdroj: el?.querySelector('.kamera-zdroj')?.textContent || '', pohledy: el?.querySelectorAll('.kamera-pohledy button').length };
      const j = K.otevrene.findIndex((k) => k.z.k === 'vegagerdin' && Array.isArray(k.id) && k.id.length >= 2);
      await K.karta(`o${j}`);
      const el2 = document.querySelector('#info:not([hidden])');
      const tl = [...(el2?.querySelectorAll('.kamera-pohledy button') || [])];
      tl[1]?.click();
      const island = { pocet: tl.length, ocekavano: K.otevrene[j]?.id.length, druhy: K.otevrene[j]?.id[1], obr: el2?.querySelector('.kamera-foto img')?.src || '',
        stisk: tl.map((b) => b.getAttribute('aria-pressed')), stat: el2?.querySelector('.popis-mista')?.textContent || '' };
      el2?.querySelector('.info-ovladani .zavrit')?.click();
      return { pocet: K.otevrene.length, zdroje: [...new Set(K.otevrene.map((k) => k.z.k))], body: body.length, doprava: body.filter((x) => x.properties.d === 1).length, spatne, dgt, island };
    });
    ocekavej(otevreneKamery.pocet >= 3000 && otevreneKamery.zdroje.length >= 6 && otevreneKamery.body === otevreneKamery.pocet && otevreneKamery.doprava > 1000
      && otevreneKamery.doprava < otevreneKamery.body && !otevreneKamery.spatne.length && otevreneKamery.dgt.nadpis.includes(otevreneKamery.dgt.nazev)
      && otevreneKamery.dgt.obr.startsWith(`https://etraffic.dgt.es/camarasEtraffic/${otevreneKamery.dgt.id}.jpg?t=`) && otevreneKamery.dgt.stat === 'Španělsko'
      && /DGT/.test(otevreneKamery.dgt.zdroj) && /CC BY/.test(otevreneKamery.dgt.zdroj) && otevreneKamery.dgt.pohledy === 0
      && otevreneKamery.island.pocet === otevreneKamery.island.ocekavano && otevreneKamery.island.stat === 'Island'
      && otevreneKamery.island.obr.startsWith(`https://www.vegagerdin.is/vgdata/vefmyndavelar/${otevreneKamery.island.druhy}.jpg?t=`)
      && otevreneKamery.island.stisk[0] === 'false' && otevreneKamery.island.stisk[1] === 'true',
      `webkamery z otevřených dat: body ze zdrojů, karta se snímkem a licencí, víc pohledů (${JSON.stringify({ ...otevreneKamery, zdroje: otevreneKamery.zdroje.join(',') })})`);
    const dopravniKamery = await page.evaluate(async () => {
      const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
      const m = window.globus.map;
      const radek = () => [...document.querySelectorAll('#legenda-mapy .legenda-filtr')].find((b) => /dopravní kamery/.test(b.textContent));
      const v = { radek: !!radek() };
      radek()?.click();
      await cekej(300);
      v.schovane = JSON.stringify(m.getFilter('kamery')) === JSON.stringify(['!=', ['get', 'd'], 1]) && radek()?.getAttribute('aria-pressed') === 'true'
        && localStorage.getItem('globus-kamery-bez-dopravy') === '1';
      radek()?.click();
      await cekej(300);
      v.zpet = !m.getFilter('kamery') && radek()?.getAttribute('aria-pressed') === 'false' && localStorage.getItem('globus-kamery-bez-dopravy') === '0';
      localStorage.removeItem('globus-kamery-bez-dopravy');
      return v;
    });
    ocekavej(dopravniKamery.radek && dopravniKamery.schovane && dopravniKamery.zpet, `webkamery: dopravní kamery jdou v legendě schovat a ukázat (${JSON.stringify(dopravniKamery)})`);
    await vypniZLegendy('Webkamery');
    await page.unroute(OTEVRENE_OBR);

    await objevuj('Stěhování zvířat');
    await page.waitForFunction(() => document.querySelectorAll('.trasa-znacka').length >= 6, null, { timeout: 30_000 });
    await page.evaluate(() => document.querySelector('.trasa-znacka').click());
    await cekejNa(page, 'stěhování: karta zvířete', () => /Stěhování zvířat/.test(document.querySelector('#info:not([hidden])')?.textContent || ''));
    await page.evaluate(() => [...document.querySelectorAll('#info button')].find((b) => /Leť s\snimi/.test(b.textContent)).click());
    await page.waitForSelector('.trasa-panel', { timeout: 30_000 });
    await cekejNaData(page, 'trasa-stopa', 1);
    await page.evaluate(() => document.querySelector('.trasa-panel .zavrit').click());
    ocekavej(await page.evaluate(() => !document.querySelector('.trasa-panel')), 'let se zvířaty jde ukončit');
    await vypniZLegendy('Stěhování');
    await page.waitForFunction(() => !document.querySelector('.trasa-znacka'), null, { timeout: 5_000 });

    await objevuj('Pusť kapku');
    await page.waitForFunction(() => document.querySelectorAll('#info:not([hidden]) .stitky .stitek').length === 3, null, { timeout: 30_000 });
    await page.evaluate(() => document.querySelector('#info .stitky .stitek').click());
    await cekejNa(page, 'kapka: popisek u místa na Vltavě', () => /Pramen Vltavy|Lipno|Krumlov|Budějovic|Orlík|Slap|Praha|Mělník/.test(document.querySelector('.trasa-panel .trasa-popisek')?.textContent || ''));
    await page.evaluate(() => document.querySelector('.trasa-panel .zavrit').click());

    await objevuj('Časová osa Země');
    await page.waitForSelector('dialog#casova-osa-zeme[open] .casova-osa-zeme li', { timeout: 30_000 });
    const osa = await page.evaluate(() => ({ polozek: document.querySelectorAll('#casova-osa-zeme .casova-osa-zeme li').length, den: document.querySelectorAll('#casova-osa-zeme .den-zeme li').length }));
    ocekavej(osa.polozek >= 10 && osa.den >= 6, `časová osa Země: doby a „jeden den“ (${JSON.stringify(osa)})`);
    await page.evaluate(() => [...document.querySelectorAll('#casova-osa-zeme .casova-osa-zeme button')].find((b) => b.closest('li').textContent.includes('mil. let')).click());
    await cekejNa(page, 'časová osa: otevře pravěk', () => window.globus.pravek?.otevreno);
    ocekavej(await page.evaluate(() => !document.getElementById('casova-osa-zeme').open), 'časová osa se po výběru doby zavře a otevře pravěk');
    await page.keyboard.press('Escape');
    await cekejNa(page, 'časová osa: Esc zavře pravěk', () => !window.globus.pravek?.otevreno);

    await objevuj('Dřív a dnes');
    await page.waitForSelector('.drive-dnes-panel', { timeout: 30_000 });
    const drive = await page.evaluate(() => {
      const m = window.globus.map;
      const v = { vrstvy: !!(m.getLayer('drive-dnes-0') && m.getLayer('drive-dnes-1')), pred: m.getPaintProperty('drive-dnes-1', 'raster-opacity') };
      const r = document.querySelector('.drive-dnes-panel input[type=range]');
      r.value = 100;
      r.dispatchEvent(new Event('input'));
      v.po = m.getPaintProperty('drive-dnes-1', 'raster-opacity');
      v.rok = document.querySelector('.drive-dnes-rok').textContent;
      [...document.querySelectorAll('.drive-dnes-panel .stitek')].find((b) => b.textContent === 'Jezero Mead v USA').click();
      v.jine = /Colorado/.test(document.querySelector('.drive-dnes-panel').textContent);
      document.querySelector('.drive-dnes-panel .zavrit').click();
      v.zavreno = !document.querySelector('.drive-dnes-panel') && !m.getLayer('drive-dnes-0');
      return v;
    });
    ocekavej(drive.vrstvy && drive.pred === 0 && drive.po === 1 && drive.rok === '2024' && drive.jine && drive.zavreno, `dřív a dnes: prolnutí snímků, jiné místo a zavření (${JSON.stringify(drive)})`);

    await objevuj('Slavné sopky a zemětřesení');
    await cekejNaData(page, 'udalosti', 12);
    await cekejNaKlid(page);
    ocekavej(await page.evaluate(() => window.globus.map.hasImage('udalost-sopka') && window.globus.map.hasImage('udalost-zemetreseni')), 'ikony sopek a zemětřesení');
    // Přílet k vrstvě může začít až po klidu mapy. Vesuv by byl za obzorem a klik by trefil okraj glóbu (Portugalsko).
    await cekejNa(page, 'události: Vesuv vykreslený na přivrácené straně', () => {
      const m = window.globus.map, { lng, lat } = m.getCenter();
      if (m.isMoving()) return false;
      if (Math.abs(lng - 14.4) + Math.abs(lat - 40.8) > 60) { m.jumpTo({ center: [14.4, 40.8] }); return false; }
      return m.queryRenderedFeatures(m.project([14.426, 40.821])).some((f) => f.source === 'udalosti');
    });
    await klikNaMapu(page, 14.426, 40.821);
    await cekejNa(page, 'události: karta Vesuvu', () => /Vesuv/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''));
    ocekavej(/79 n\. l\./.test(await page.textContent('#info')) && /Pompeje/.test(await page.textContent('#info')), 'karta Vesuvu: rok a příběh');
    await vypniZLegendy('Slavné sopky');

    await objevuj('Kreslení po glóbu');
    await page.waitForSelector('.kresleni-panel', { timeout: 30_000 });
    const stredPred = await page.evaluate(() => window.globus.map.getCenter().toArray());
    {
      const box = await page.locator('.maplibregl-canvas').boundingBox();
      const y = box.y + box.height * 0.45;
      await page.mouse.move(box.x + box.width * 0.4, y);
      await page.mouse.down();
      for (let i = 1; i <= 12; i += 1) await page.mouse.move(box.x + box.width * 0.4 + i * 18, y + i * 6);
      await page.mouse.up();
    }
    const kresba = await page.evaluate(async (pred) => {
      const m = window.globus.map;
      const v = { car: JSON.parse(localStorage.getItem('globus-kresby') || '[]').length, stoji: Math.abs(m.getCenter().lng - pred[0]) < 0.01, prvku: (await m.getSource('kresba').getData()).features.length };
      [...document.querySelectorAll('.kresleni-panel button')].find((b) => /Zpět/.test(b.textContent)).click();
      v.poZpet = JSON.parse(localStorage.getItem('globus-kresby') || '[]').length;
      [...document.querySelectorAll('.kresleni-panel button')].find((b) => /Hotovo/.test(b.textContent)).click();
      v.hotovo = !document.querySelector('.kresleni-panel') && !document.body.classList.contains('kresli') && m.dragPan.isEnabled();
      return v;
    }, stredPred);
    ocekavej(kresba.car === 1 && kresba.prvku === 1 && kresba.stoji && kresba.poZpet === 0 && kresba.hotovo, `kreslení: čára se uloží, glóbus stojí, zpět a hotovo (${JSON.stringify(kresba)})`);
    // Apple Pencil (B036): tah perem se silným přítlakem je tlustší (tl > 1,5), průběžný přítlak se neukládá.
    await objevuj('Kreslení po glóbu');
    await page.waitForSelector('.kresleni-panel', { timeout: 30_000 });
    const pero = await page.evaluate(() => {
      const k = window.globus.map.getCanvasContainer();
      const r = k.getBoundingClientRect();
      const ev = (typ, i) => k.dispatchEvent(new PointerEvent(typ, { pointerId: 7, pointerType: 'pen', pressure: 0.9, clientX: r.left + r.width * 0.3 + i * 20, clientY: r.top + r.height * 0.5 + i * 5, bubbles: true, button: 0, buttons: 1 }));
      ev('pointerdown', 0);
      for (let i = 1; i <= 8; i += 1) ev('pointermove', i);
      ev('pointerup', 8);
      const cary = JSON.parse(localStorage.getItem('globus-kresby') || '[]');
      const posledni = cary[cary.length - 1] || {};
      [...document.querySelectorAll('.kresleni-panel button')].find((b) => /Zpět/.test(b.textContent)).click();
      [...document.querySelectorAll('.kresleni-panel button')].find((b) => /Hotovo/.test(b.textContent)).click();
      return { tl: posledni.tl, tlak: 'tlak' in posledni, bodu: posledni.body?.length || 0 };
    });
    ocekavej(pero.tl > 1.5 && !pero.tlak && pero.bodu > 3, `kreslení perem podle přítlaku (${JSON.stringify(pero)})`);
    // Snímek s rámečkem: obrázek je o rámeček a patičku větší než mapa.
    const ramecek = await page.evaluate(async () => {
      const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
      const m = await import(`/assets/zabava3.js?v=${v}`);
      const p = document.createElement('canvas');
      p.width = 200;
      p.height = 100;
      const c = m.snimekSRameckem(p, 'Test');
      return [c.width, c.height];
    });
    ocekavej(ramecek[0] === 248 && ramecek[1] === 212, `snímek glóbu s rámečkem (${ramecek.join('×')})`);
    // Razítko: vybrat lva, klepnout do glóbu – otiskne se (zdroj kresba-razitka), Zpět ho zase smaže.
    await objevuj('Kreslení po glóbu');
    await page.waitForSelector('.kresleni-panel .kresleni-razitko', { timeout: 30_000 });
    await page.click('.kresleni-panel .kresleni-razitko[aria-label="razítko lev"]');
    {
      const box = await page.locator('.maplibregl-canvas').boundingBox();
      await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.5);
    }
    const razitko = await page.evaluate(async () => {
      const m = window.globus.map;
      const v = { ulozeno: JSON.parse(localStorage.getItem('globus-kresby') || '[]').filter((c) => c.razitko === '🦁').length, prvku: (await m.getSource('kresba-razitka').getData()).features.length, obrazek: m.hasImage('razitko-1f981') };
      [...document.querySelectorAll('.kresleni-panel button')].find((b) => /Zpět/.test(b.textContent)).click();
      v.poZpet = (await m.getSource('kresba-razitka').getData()).features.length;
      [...document.querySelectorAll('.kresleni-panel button')].find((b) => /Hotovo/.test(b.textContent)).click();
      return v;
    });
    ocekavej(razitko.ulozeno === 1 && razitko.prvku === 1 && razitko.obrazek && razitko.poZpet === 0, `kreslení: razítko se otiskne a jde vrátit (${JSON.stringify(razitko)})`);
    // Guma: otisknout razítko, vybrat gumu a klepnout na stejné místo – razítko zmizí.
    await objevuj('Kreslení po glóbu');
    await page.waitForSelector('.kresleni-panel .kresleni-guma', { timeout: 30_000 });
    await page.click('.kresleni-panel .kresleni-razitko[aria-label="razítko lev"]');
    {
      const box = await page.locator('.maplibregl-canvas').boundingBox();
      await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.5);
      await page.click('.kresleni-panel .kresleni-guma');
      await page.mouse.click(box.x + box.width * 0.5 + 4, box.y + box.height * 0.5 + 3);
    }
    const guma = await page.evaluate(async () => {
      const r = (await window.globus.map.getSource('kresba-razitka').getData()).features.length;
      [...document.querySelectorAll('.kresleni-panel button')].find((b) => /Hotovo/.test(b.textContent)).click();
      return r;
    });
    ocekavej(guma === 0, `kreslení: guma smaže razítko (${guma})`);

    // „Co je tady?“ (B005): pravé tlačítko na Brazílii otevře kartu místa se státem.
    await page.evaluate(() => void window.globus.map.jumpTo({ center: [-52, -10], zoom: 3, pitch: 0, bearing: 0 }));
    await cekejNaKlid(page);
    {
      const bod = await page.evaluate(() => { const m = window.globus.map; const p = m.project([-52, -10]); const r = m.getCanvas().getBoundingClientRect(); return [r.left + p.x, r.top + p.y]; });
      await page.mouse.click(bod[0], bod[1], { button: 'right' });
    }
    await cekejNa(page, 'Co je tady? na Brazílii', () => /Co je tady|Vybrané místo/.test(document.querySelector('#info:not([hidden]) .info-hlava')?.textContent || '')
      && /Brazílie/.test(document.querySelector('#info .fakta')?.textContent || ''), null, 20_000);
    await page.evaluate(() => [...document.querySelectorAll('#info .info-tlacitka button')].find((b) => /Schovat tečku/.test(b.textContent))?.click());
    // Popis pohledu pro čtečku (C073): po přiblížení na Brazílii plátno mapy řekne „Glóbus: Brazílie, …“.
    await page.evaluate(() => void window.globus.map.jumpTo({ center: [-52, -10], zoom: 4.2, pitch: 0, bearing: 0 }));
    await cekejNa(page, 'popis pohledu pro čtečku', () => /^Glóbus: Brazílie, pohled na stát/.test(window.globus.map.getCanvas().getAttribute('aria-label') || ''), null, 15_000);
    // Dvojité klepnutí na stát přiblíží celý stát (B004).
    await page.evaluate(() => void window.globus.map.jumpTo({ center: [-52, -10], zoom: 1.6, pitch: 0, bearing: 0 }));
    await cekejNaKlid(page);
    {
      const bod = await page.evaluate(() => { const m = window.globus.map; const p = m.project([-52, -10]); const r = m.getCanvas().getBoundingClientRect(); return [r.left + p.x, r.top + p.y]; });
      await page.mouse.dblclick(bod[0], bod[1]);
    }
    await page.waitForFunction(() => window.globus.posledniDvojklik === 'BRA', null, { timeout: 20_000 }).catch(() => {});
    ocekavej(await page.evaluate(() => window.globus.posledniDvojklik === 'BRA'), 'dvojité klepnutí na Brazílii ji přiblíží celou');

    await objevuj('Města ve 3D');
    await page.waitForFunction(() => document.querySelectorAll('#info:not([hidden]) .stitky .stitek').length === 7, null, { timeout: 30_000 });
    const podkladPred = await page.evaluate(() => document.querySelector('input[name="podklad"]:checked')?.value);
    await page.evaluate(() => [...document.querySelectorAll('#info .stitky .stitek')].find((b) => b.textContent === 'Praha').click());
    await cekejNa(page, '3D: přelet nad Prahu nakloněně', () => window.globus.map.getPitch() > 40 && window.globus.map.getZoom() > 15, null, 45_000);
    const mesto = await page.evaluate(() => ({ budovy: window.globus.map.getLayoutProperty('podrobna-budovy', 'visibility'), podklad: document.querySelector('input[name="podklad"]:checked')?.value }));
    ocekavej(mesto.budovy === 'visible', `3D: budovy podrobné mapy jsou vidět (${JSON.stringify(mesto)})`);
    await page.evaluate(() => [...document.querySelectorAll('#info button')].find((b) => /Zpátky z\s3D/.test(b.textContent)).click());
    await cekejNa(page, '3D: návrat do pohledu shora', () => window.globus.map.getPitch() < 1);
    ocekavej(await page.evaluate((p) => document.querySelector('input[name="podklad"]:checked')?.value === p, podkladPred), 'po 3D se vrátí původní podklad');
    await page.evaluate(() => void window.globus.map.jumpTo({ center: [15, 45], zoom: 2.5, pitch: 0, bearing: 0 }));

    await objevuj('Kompas');
    // Kompas se načítá až při zapnutí – natočení tabletu posílat, dokud se glóbus neotočí (pomalé CI).
    await cekejNa(page, 'kompas natočí glóbus podle tabletu', () => {
      window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 90, beta: 0, gamma: 0, absolute: true }));
      return Math.abs(window.globus.map.getBearing() + 90) < 1;
    });
    const natoceni = await page.evaluate(() => window.globus.map.getBearing());
    await objevuj('Kompas');
    await cekejNa(page, 'kompas: vypnutí srovná sever', () => Math.abs(window.globus.map.getBearing()) < 1);
    ocekavej(Math.abs(natoceni + 90) < 1, `kompas natočí glóbus podle tabletu a vypne se (${natoceni})`);

    const zapisy = await page.evaluate(() => {
      const d = window.globus.denik;
      d.pridej({ n: 'Test – Paříž', bod: [2.35, 48.86], druh: 'byl' });
      d.pridej({ n: 'Test – domov', bod: [16.6, 49.2], druh: 'domov' });
      d.pridej({ n: 'Test – Ulánbátar', bod: [106.9, 47.9], druh: 'chci' });
      return d.mista.filter((m) => m.n.startsWith('Test – ')).map((m) => m.id);
    });
    await objevuj('Kde jsme byli');
    await cekejNa(page, 'kde jsme byli: Francie obarvená', () => window.globus.map.getFeatureState({ source: 'staty', id: 'FRA' }).navstiveno === true);
    const byli = await page.evaluate(() => ['FRA', 'CZE', 'MNG'].map((id) => !!window.globus.map.getFeatureState({ source: 'staty', id }).navstiveno));
    ocekavej(JSON.stringify(byli) === '[true,true,false]', `kde jsme byli: Francie a Česko ano, Mongolsko (jen „chci“) ne (${byli})`);
    await vypniZLegendy('Kde jsme byli');
    await page.evaluate((ids) => { for (const id of ids) window.globus.denik.smaz(id); }, zapisy);
    await page.unrouteAll({ behavior: 'ignoreErrors' });

    krok('hry a kvízy: věk, rychlé prsty, hledačka, rádio, zvířata, obrysy, hlas, chyby, cestovatel, raketa, duel, dva iPady, turnaj, pexeso a kvarteto, nálepky');
    {
      // Bez zvuku: rádio ve hře „jako by hrálo“.
      await page.evaluate(() => {
        HTMLMediaElement.prototype.play = function play() { setTimeout(() => this.dispatchEvent(new Event('playing')), 30); return Promise.resolve(); };
        HTMLMediaElement.prototype.load = function load() {};
      });

      // Věk 5–7: v kvízu Poznej jen 3 možnosti.
      await page.evaluate(() => localStorage.setItem('globus-vek', '5-7'));
      await page.evaluate(() => { const k = window.globus.kviz; k.nastaveni.tema = 'staty'; k.nastaveni.rezim = 'poznej'; k.nastaveni.vyber = 'vse'; k.nastaveni.casovka = 'ne'; k.nastaveni.hraci = '1'; k.otevri(); });
      await klikni(page, '#kviz .tlacitko-start');
      await page.waitForSelector('#kviz .kviz-moznost', { timeout: 30_000 });
      ocekavej(await page.$$eval('#kviz .kviz-moznost', (b) => b.length) === 3, 'věk 5–7: kvíz Poznej má 3 možnosti');
      await page.evaluate(() => { localStorage.setItem('globus-vek', '8-10'); window.globus.kviz.zavri(); });

      // Rychlé prsty: odpočet, vedle = hledá se dál, správně = hned další, konec času = výsledek.
      await objevuj('Rychlé prsty');
      await page.waitForSelector('#kviz:not([hidden]) .tlacitko-start', { timeout: 30_000 });
      await page.evaluate(() => { const k = window.globus.kviz; k.nastaveni.tema = 'staty'; k.nastaveni.oblast = '01_Evropa'; });
      await klikni(page, '#kviz .tlacitko-start');
      await page.waitForSelector('#kviz .kviz-cas', { timeout: 30_000 });
      const rychle = await page.evaluate(async () => {
        const k = window.globus.kviz;
        const v = { cas: document.querySelector('#kviz .kviz-cas').textContent };
        const prvni = k.cil.klic;
        // Klepnutí na jiný stát: otázka zůstane.
        const jiny = k.cil.id === 'FRA' ? [10.4, 51.1] : [2.35, 46.8];
        const m = window.globus.map;
        m.fire('click', { point: m.project(jiny), lngLat: { lng: jiny[0], lat: jiny[1] }, originalEvent: {} });
        await new Promise((ok) => setTimeout(ok, 200));
        v.zustava = k.cil.klic === prvni;
        k.spravne();
        await new Promise((ok) => setTimeout(ok, 600));
        v.dalsi = k.cil.klic !== prvni && k.body === 1;
        k.konecCasu = performance.now() - 1;
        await new Promise((ok) => setTimeout(ok, 500));
        v.vysledek = document.querySelector('#kviz h2')?.textContent;
        return v;
      });
      // Odpočet začíná na 60 s – na pomalém počítači (CI) mezi startem a kontrolou uběhnou i 2–3 s.
      ocekavej(/⏱ (5[5-9]|60) s/.test(rychle.cas) && rychle.zustava && rychle.dalsi && rychle.vysledek === 'Za minutu: 1', `rychlé prsty: odpočet, vedle, správně, konec času (${JSON.stringify(rychle)})`);
      await page.evaluate(() => { window.globus.kviz.nastaveni.casovka = 'ne'; window.globus.kviz.zavri(); });

      // Hlasová odpověď: přepis → možnost (i s drobnou chybou rozpoznávání).
      const hlas = await page.evaluate(() => {
        const k = window.globus.kviz;
        const m = [{ name: 'Francie', klic: 'FRA' }, { name: 'Finsko', klic: 'FIN' }, { name: 'Řecko', klic: 'GRC' }];
        return [k.najdiHlasem(['je to francie'], m)?.klic, k.najdiHlasem(['fransie'], m)?.klic, k.najdiHlasem(['recko'], m)?.klic, k.najdiHlasem(['nemecko'], m)?.klic ?? null];
      });
      ocekavej(JSON.stringify(hlas) === '["FRA","FRA","GRC",null]', `odpověď hlasem: ${JSON.stringify(hlas)}`);

      // Procvič chyby: špatně zodpovězená otázka se v kole vrátí.
      const vraci = await page.evaluate(() => {
        const k = window.globus.kviz;
        const zaloha = { otazky: k.otazky, poradi: k.poradi, cil: k.cil, vyber: k.nastaveni.vyber, db: JSON.stringify(k.chybyDb) };
        k.nastaveni.vyber = 'chyby';
        k.hraci = null;
        k.casovka = false;
        k.otazky = ['a', 'b', 'c', 'd'].map((x) => ({ klic: `test-${x}`, name: x }));
        k.poradi = 0;
        k.cil = k.otazky[0];
        k.zapisChybu(true);
        const v = k.otazky.map((x) => x.klic).join(',');
        Object.assign(k, { otazky: zaloha.otazky, poradi: zaloha.poradi, cil: zaloha.cil });
        k.nastaveni.vyber = zaloha.vyber;
        k.chybyDb = JSON.parse(zaloha.db);
        localStorage.setItem('globus-kviz-chyby', zaloha.db);
        return v;
      });
      ocekavej(vraci === 'test-a,test-b,test-c,test-a,test-d', `procvič chyby: otázka se vrátí (${vraci})`);

      // Obrysy řek, ostrovů a hor.
      await page.evaluate(() => { const k = window.globus.kviz; k.nastaveni.tema = 'obrysy'; k.nastaveni.rezim = 'poznej'; k.otevri(); });
      await klikni(page, '#kviz .tlacitko-start');
      await page.waitForSelector('#kviz .kviz-obrys svg', { timeout: 30_000 });
      const obrys = await page.evaluate(async () => {
        const k = window.globus.kviz;
        const druh = k.cil.druhObrysu;
        const stejne = [...document.querySelectorAll('#kviz .kviz-moznost')].every((b) => k.pool.find((p) => p.klic === b.dataset.klic)?.druhObrysu === druh);
        document.querySelector(`#kviz .kviz-moznost[data-klic="${CSS.escape(k.cil.klic)}"]`).click();
        await new Promise((ok) => setTimeout(ok, 300));
        const data = await window.globus.map.getSource('kviz-pomoc').getData();
        const poloostrovy = k.pool.filter((p) => p.druhObrysu === 'poloostrov');
        const arabsky = poloostrovy.find((p) => p.name === 'Arabský poloostrov');
        return { druh, stejne, tvar: data.features.length, pocet: k.pool.length, ok: k.body, poloostrovu: poloostrovy.length, arabsky: arabsky?.tvar.coordinates.length };
      });
      ocekavej(obrys.stejne && obrys.tvar === 1 && obrys.pocet >= 47 && obrys.ok === 1 && obrys.poloostrovu === 7 && obrys.arabsky === 6,
        `obrysy: možnosti stejného druhu, tvar na glóbu, poloostrovy (${JSON.stringify(obrys)})`);
      await page.evaluate(() => window.globus.kviz.zavri());

      // Kde žije zvíře?
      await objevuj('Kde žije zvíře?');
      await page.waitForSelector('#kviz:not([hidden]) .tlacitko-start', { timeout: 30_000 });
      await klikni(page, '#kviz .tlacitko-start');
      await page.waitForFunction(() => /Kde žije/.test(document.querySelector('#kviz h2')?.textContent || ''), null, { timeout: 30_000 });
      ocekavej(await page.evaluate(() => !!document.querySelector('#kviz img.kviz-foto')), 'kvíz zvířat má fotku');
      await page.evaluate(() => { const b = window.globus.kviz.cil.body[0]; const m = window.globus.map; m.fire('click', { point: m.project(b), lngLat: { lng: b[0], lat: b[1] }, originalEvent: {} }); });
      await page.waitForFunction(() => window.globus.kviz.vyreseno && /–/.test(document.querySelector('#kviz .kviz-zprava')?.textContent || ''), null, { timeout: 30_000 });
      await page.evaluate(() => window.globus.kviz.zavri());

      // Hledačka: zima/teplo a nalezení.
      await objevuj('Hledačka');
      await page.waitForSelector('.hledacka-panel', { timeout: 30_000 });
      const hled = await page.evaluate(async () => {
        const hl = window.globus.hledacka;
        const m = window.globus.map;
        const u = hl.ukoly[hl.index];
        const v = { popisky: m.getLayoutProperty('staty-popisky-1', 'visibility') };
        const daleko = u.cil.sirka ? [0, u.cil.sirka[0] < 0 ? 60 : -60] : [u.cil.bod ? u.cil.bod[0] + 150 : 0, 0];
        m.fire('click', { point: m.project(daleko), lngLat: { lng: daleko[0], lat: daleko[1] }, originalEvent: {} });
        v.vedle = document.querySelector('.hledacka-panel .kviz-zprava').textContent;
        const cil = u.cil.bod || (u.cil.cara ? u.cil.cara[2] : [20, (u.cil.sirka[0] + u.cil.sirka[1]) / 2]);
        m.fire('click', { point: m.project(cil), lngLat: { lng: cil[0], lat: cil[1] }, originalEvent: {} });
        v.nalezeno = u.stav;
        v.zprava = document.querySelector('.hledacka-panel .kviz-zprava').textContent.slice(0, 40);
        hl.ukonci();
        v.zpet = m.getLayoutProperty('staty-popisky-1', 'visibility');
        return v;
      });
      ocekavej(hled.popisky === 'none' && /Zima|Vlažno|Teplo|Horko/.test(hled.vedle) && hled.nalezeno === 'ok' && hled.zpet !== 'none', `hledačka: bez názvů, teplo/zima, nalezení, názvy zpět (${JSON.stringify(hled)})`);
      // Dinosauří expedice (E038): stejná hra s nalezišti dinosaurů – název v panelu a jen dinosauří úkoly.
      const dinoExp = await page.evaluate(async () => {
        window.globus.akce.dinoExpedice();
        for (let i = 0; i < 60 && !(window.globus.hledacka?.aktivni && /Dinosauří/.test(document.querySelector('.hledacka-panel')?.textContent || '')); i += 1) await new Promise((ok) => setTimeout(ok, 100));
        const hl = window.globus.hledacka;
        const v = { nazev: document.querySelector('.hledacka-panel .kviz-hlava')?.textContent || '', ukoly: (hl?.ukoly || []).map((u) => u.id) };
        hl?.ukonci();
        return v;
      });
      const DINO_IDS = ['tyranosaurus', 'velociraptor', 'spinosaurus', 'iguanodon', 'archeopteryx', 'stegosaurus', 'argentinosaurus', 'burianosaurus'];
      ocekavej(/Dinosauří expedice/.test(dinoExp.nazev) && dinoExp.ukoly.length >= 4 && dinoExp.ukoly.every((id) => DINO_IDS.includes(id)), `dinosauří expedice (${JSON.stringify(dinoExp)})`);
      // Hledačka zvířat (K104) a Najdi trojmezí (K128): vlastní sada, trefa do jednoho z míst zvířete, „Další kolo“ zůstane u sady.
      const hledSady = await page.evaluate(async () => {
        const cekej = async (re) => { for (let i = 0; i < 80 && !(window.globus.hledacka?.aktivni && re.test(document.querySelector('.hledacka-panel')?.textContent || '')); i += 1) await new Promise((ok) => setTimeout(ok, 100)); };
        const v = {};
        await window.globus.akce.hledackaZvirat();
        await cekej(/Hledačka zvířat/);
        let hl = window.globus.hledacka;
        const m = window.globus.map;
        const u = hl.ukoly[hl.index];
        v.zvirata = { nazev: document.querySelector('.hledacka-panel .kviz-hlava')?.textContent || '', ukoly: hl.ukoly.map((x) => x.id), mist: u.cil.body?.length || 0 };
        const cil = u.cil.body[u.cil.body.length - 1];
        m.fire('click', { point: m.project(cil), lngLat: { lng: cil[0], lat: cil[1] }, originalEvent: {} });
        v.zvirata.stav = u.stav;
        hl.index = hl.ukoly.length - 1;
        hl.konec();
        [...document.querySelectorAll('.hledacka-panel button')].find((b) => /Další kolo/.test(b.textContent)).click();
        v.zvirata.dalsi = /Hledačka zvířat/.test(document.querySelector('.hledacka-panel')?.textContent || '') && hl.ukoly.every((x) => x.id.startsWith('zvire-'));
        hl.ukonci();
        await window.globus.akce.najdiTrojmezi();
        await cekej(/trojmezí/);
        hl = window.globus.hledacka;
        v.trojmezi = { nazev: document.querySelector('.hledacka-panel .kviz-hlava')?.textContent || '', ukoly: hl.ukoly.map((x) => x.id), text: hl.ukoly[0]?.ukol };
        hl.ukonci();
        return v;
      });
      ocekavej(/Hledačka zvířat – /.test(hledSady.zvirata.nazev) && hledSady.zvirata.ukoly.length === 5 && hledSady.zvirata.ukoly.every((id) => id.startsWith('zvire-'))
        && hledSady.zvirata.mist >= 1 && hledSady.zvirata.stav === 'ok' && hledSady.zvirata.dalsi
        && /Najdi trojmezí/.test(hledSady.trojmezi.nazev) && hledSady.trojmezi.ukoly.length === 5 && hledSady.trojmezi.ukoly.every((id) => id.startsWith('trojmezi-'))
        && /Najdi trojmezí: .+ a\s.+/.test(hledSady.trojmezi.text), `hledačka zvířat a trojmezí (${JSON.stringify(hledSady)})`);

      // Odkud hraje tohle rádio? (bez zvuku)
      await objevuj('Odkud hraje tohle rádio?');
      await page.waitForFunction(() => /Hraje živě/.test(document.querySelector('#info:not([hidden]) .radiohra-stav')?.textContent || ''), null, { timeout: 30_000 });
      for (let i = 0; i < 5; i += 1) {
        await page.evaluate(() => document.querySelector('#info .radiohra-moznost').click());
        await page.waitForSelector('#info .radiohra-zprava .tlacitko-start', { timeout: 30_000 });
        await page.evaluate(() => document.querySelector('#info .radiohra-zprava .tlacitko-start').click());
        if (i < 4) await page.waitForFunction((n) => document.querySelector('#info .radiohra-kolo')?.textContent.startsWith(`Kolo ${n}`), i + 2, { timeout: 30_000 });
      }
      await page.waitForFunction(() => /z\s5/.test(document.querySelector('#info .radiohra h3')?.textContent || ''), null, { timeout: 30_000 });
      await page.evaluate(() => document.querySelector('#info .info-ovladani .zavrit')?.click());

      // Hra na cestovatele: přímým letem do New Yorku za 3 hvězdy.
      await objevuj('Hra na cestovatele');
      await page.waitForSelector('.cestovatel-panel .cestovatel-moznost', { timeout: 30_000 });
      const cesta = await page.evaluate(async () => {
        const c = window.globus.cestovatel;
        c.start('NYC');
        const v = { rozpocet: c.rozpocet, moznosti: document.querySelectorAll('.cestovatel-panel .cestovatel-moznost').length };
        [...document.querySelectorAll('.cestovatel-panel .cestovatel-moznost')].find((b) => /Letadlem do: New York/.test(b.textContent)).click();
        await new Promise((ok) => setTimeout(ok, 200));
        v.konec = document.querySelector('.cestovatel-panel h2')?.textContent;
        v.hvezdy = document.querySelector('.cestovatel-panel .kviz-hvezdy')?.textContent;
        v.cara = (await window.globus.map.getSource('cestovatel').getData()).features.filter((f) => f.geometry.type === 'LineString').length;
        c.ukonci();
        return v;
      });
      ocekavej(cesta.rozpocet === 19000 && cesta.moznosti >= 8 && /New York/.test(cesta.konec) && cesta.hvezdy === '★★★' && cesta.cara === 1, `hra na cestovatele (${JSON.stringify(cesta)})`);

      // Přistaň s raketou.
      await objevuj('Přistaň s raketou');
      await page.waitForSelector('dialog#raketa[open] .objevuj-dlazdice', { timeout: 30_000 });
      // Šest těles (E037): Pluto, Měsíc, Titan, Mars, Venuše a Země – každé se svou obtížností.
      ocekavej(await page.evaluate(() => [...document.querySelectorAll('#raketa .objevuj-dlazdice strong')].map((x) => x.textContent).join(',')) === 'Pluto,Měsíc,Titan,Mars,Venuše,Země', 'raketa: šest těles k přistání');
      // Na pomalém GitHubu se nabídka těles občas překreslí až po klepnutí – pak klepnout znovu.
      for (let pokus = 1; pokus <= 3; pokus += 1) {
        await page.evaluate(() => document.querySelector('#raketa .objevuj-dlazdice')?.click());
        if (await page.waitForSelector('#raketa .raketa-platno', { timeout: 10_000 }).then(() => true, () => false)) break;
        ocekavej(pokus < 3, 'raketa: po klepnutí na těleso se hra spustí');
      }
      const raketa = await page.evaluate(async () => {
        const r = window.globus.raketa;
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        // Simulace běží po snímcích – na vytíženém stroji (glóbus za dialogem kreslí softwarově) jich je
        // málo. Hra se proto jen ověří, že běží, a fyzika se pak dopočítá napřímo pevnými kroky.
        const bezi = async () => { for (let i = 0; i < 100 && !(r.s?.cas > 0); i += 1) await cekej(50); return r.s.cas > 0; };
        const pristane = () => { for (let i = 0; i < 3000 && !r.s.konec; i += 1) r.fyzika(0.02); };
        const v = { bezi: await bezi() };
        Object.assign(r.s, { x: r.s.plocha, y: 1, vx: 0, vy: -1 });
        pristane();
        await cekej(50);
        Object.assign(v, { konec: r.s.konec, text: document.querySelector('#raketa .raketa-zprava')?.textContent });
        r.start('mars');
        Object.assign(r.s, { y: 3, vy: -30 });
        pristane();
        v.naraz = r.s.konec;
        document.getElementById('raketa').close();
        return v;
      });
      // Jestli hra stihla nakreslit první snímek (bezi), se jen vypíše – v kontejneru na GitHubu to občas trvá déle než 5 s.
      ocekavej(raketa.konec === 'ok' && /povedlo/.test(raketa.text) && raketa.naraz === 'naraz', `raketa: měkké přistání a náraz (${JSON.stringify(raketa)})`);

      // Souboj dvou hráčů na jednom tabletu.
      await objevuj('Souboj dvou hráčů');
      await page.waitForSelector('dialog#duel[open] .duel-pul.otocena', { timeout: 30_000 });
      const duel = await page.evaluate(async () => {
        const krizek = () => document.querySelectorAll('#duel > .duel-zavrit').length;
        const naUvodu = krizek();
        [...document.querySelectorAll('#duel .tlacitko-start')][0].click();
        const d = window.globus.duel;
        const o = d.o;
        document.querySelector(`#duel .duel-odpoved[data-hrac="0"][data-text="${CSS.escape(o.spravne)}"]`).click();
        const v = { body: d.body.join(':'), otazek: d.otazky.length, zamceno: document.querySelectorAll('#duel .duel-odpoved:disabled').length > 0, krizek: [naUvodu, krizek()] };
        document.querySelector('#duel > .duel-zavrit')?.click();
        v.zavreno = !document.getElementById('duel').open;
        d.zavri();
        return v;
      });
      ocekavej(duel.body === '1:0' && duel.otazek === 10 && duel.zamceno && duel.krizek.join() === '1,1' && duel.zavreno, `souboj dvou hráčů, ✕ i během hry (${JSON.stringify(duel)})`);

      // Souboj na dvou zařízeních: dvě okna, spojení kódem (BroadcastChannel), dvě kola.
      await page.evaluate(() => history.replaceState(null, '', `${location.pathname}?spojeni=kanal${location.hash}`));
      await objevuj('Souboj na dvou zařízeních');
      await page.waitForSelector('.dva-panel .tlacitko-start', { timeout: 30_000 });
      // Na odpověď je 20 s – na GitHubu (bez grafické karty) se druhé okno rozbíhá déle a kolo by se vyhodnotilo bez
      // odpovědí. Test si čas prodlouží; hra sama se tím nemění.
      await page.evaluate(() => { window.globus.dvaIpady.kol = 2; window.globus.dvaIpady.limitOdpovedi = 300_000; document.querySelector('.dva-panel .tlacitko-start').click(); });
      await page.waitForSelector('.dva-panel .dva-kod', { timeout: 30_000 });
      const kod = await page.textContent('.dva-panel .dva-kod');
      // Připojení odkazem nebo QR kódem (E076): hostitel ukáže QR kód s odkazem ?pripojit=kód, druhé okno se otevře
      // tím odkazem a připojí se samo (bez psaní kódu).
      await page.waitForSelector('.dva-panel .dva-qr svg', { timeout: 15_000 });
      // Klepnutím se QR kód zvětší a dalším zmenší (K249).
      const qrVelikost = await page.evaluate(async () => {
        const qr = document.querySelector('.dva-panel .dva-qr');
        const sirka = () => Math.round(qr.getBoundingClientRect().width);
        const r = { pred: sirka() };
        qr.click();
        await new Promise((ok) => setTimeout(ok, 400));
        Object.assign(r, { velky: sirka(), stisknuto: qr.getAttribute('aria-pressed') });
        qr.click();
        await new Promise((ok) => setTimeout(ok, 400));
        r.po = sirka();
        return r;
      });
      ocekavej(qrVelikost.velky > qrVelikost.pred * 1.5 && qrVelikost.stisknuto === 'true' && qrVelikost.po === qrVelikost.pred, `QR kód se zvětší klepnutím (${JSON.stringify(qrVelikost)})`);
      const odkaz = await page.evaluate(() => window.globus.dvaIpady.odkaz);
      ocekavej(new RegExp(`\\?pripojit=${kod.trim()}$`).test(odkaz), `odkaz na hru na dvou zařízeních (${odkaz})`);
      const page2 = await kontext.newPage();
      page2.on('pageerror', (e) => chyby.push(`chyba skriptu (2. okno): ${e.message}`));
      await page2.goto(`${ADRESA}/?spojeni=kanal&pripojit=${kod.trim()}#pohled=2.5/48/15`, OTEVRI);
      await cekejNaGlobus(page2);
      // Odkaz se zpracuje až po načtení mapy – na pomalém stroji (CI) to chvíli trvá.
      await page2.waitForFunction(() => window.globus.dvaIpady?.spojeni?.otevreno, null, { timeout: 90_000 });
      const odpovez = (p, dobre) => p.evaluate((ok) => {
        const d = window.globus.dvaIpady;
        const o = d.otazky[d.index];
        [...document.querySelectorAll('.dva-panel .kviz-moznost')].find((b) => (b.dataset.text === o.spravne) === ok).click();
      }, dobre);
      const zaber = (p, bod) => p.evaluate((b) => { const m = window.globus.map; m.fire('click', { point: m.project(b), lngLat: { lng: b[0], lat: b[1] }, originalEvent: {} }); }, bod);
      for (const p of [page, page2]) await p.waitForSelector('.dva-panel .kviz-moznost', { timeout: 60_000 });
      // Smajlíci (E014): 😂 z prvního tabletu se ukáže na druhém; cizí obsah (text) se nezobrazí.
      await page.evaluate(() => document.querySelector('.dva-panel .dva-smajlik[aria-label="Poslat 😂"]').click());
      await page2.waitForFunction(() => [...document.querySelectorAll('.dva-smajlik-letici:not(.muj)')].some((x) => x.textContent === '😂'), null, { timeout: 60_000 });
      const cizi = await page2.evaluate(() => { window.globus.dvaIpady.zprava({ typ: 'smajlik', s: '<b>ahoj</b>' }); return [...document.querySelectorAll('.dva-smajlik-letici')].some((x) => /ahoj/.test(x.textContent)); });
      ocekavej(!cizi, 'dva iPady: cizí obsah místo smajlíka se nezobrazí');
      await odpovez(page, true);
      await odpovez(page2, false);
      await page.waitForFunction(() => window.globus.dvaIpady.vybira, null, { timeout: 60_000 }).catch(async (e) => {
        const hra = await page.evaluate(() => { const d = window.globus.dvaIpady; return { index: d.index, vyhodnoceno: d.vyhodnoceno, odpovedi: d.odpovedi, konec: !!d.konecHry, zprava: d.zpravaEl?.textContent }; });
        throw new Error(`dva iPady: hostitel si nevybírá stát – ${JSON.stringify(hra)} (${String(e.message).split('\n')[0]})`);
      });
      await zaber(page, [2.35, 46.8]);
      await page2.waitForFunction(() => window.globus.dvaIpady.index === 1 && window.globus.map.getFeatureState({ source: 'staty', id: 'FRA' }).dva === 1, null, { timeout: 60_000 });
      await page.waitForFunction(() => window.globus.dvaIpady.index === 1, null, { timeout: 60_000 });
      await odpovez(page, false);
      await odpovez(page2, true);
      await page2.waitForFunction(() => window.globus.dvaIpady.vybira, null, { timeout: 60_000 });
      await zaber(page2, [10.4, 51.1]);
      await page.waitForFunction(() => /Remíza/.test(document.querySelector('.dva-panel h2')?.textContent || ''), null, { timeout: 60_000 });
      await page2.waitForFunction(() => /Remíza/.test(document.querySelector('.dva-panel h2')?.textContent || ''), null, { timeout: 60_000 });
      const dva = await page.evaluate(() => ({ fra: window.globus.map.getFeatureState({ source: 'staty', id: 'FRA' }).dva, deu: window.globus.map.getFeatureState({ source: 'staty', id: 'DEU' }).dva }));
      ocekavej(dva.fra === 1 && dva.deu === 2, `dva iPady: Francie modrá, Německo červené (${JSON.stringify(dva)})`);
      await page2.close();
      await page.evaluate(() => { window.globus.dvaIpady.ukonci(); history.replaceState(null, '', `${location.pathname}${location.hash}`); });

      // Rodinný turnaj.
      await page.evaluate(() => { const k = window.globus.kviz; k.otevri(); k.hraci = [{ jmeno: 'Test A', body: 3 }, { jmeno: 'Test B', body: 1 }]; k.vysledekHracu(); });
      const turnaj = await page.evaluate(() => ({ tabulka: document.querySelector('#kviz .turnaj')?.textContent || '', ulozeno: JSON.parse(localStorage.getItem('globus-turnaj') || '{}').hraci?.['Test A']?.body }));
      await page.evaluate(() => window.globus.kviz.zavri());
      await objevuj('Rodinný turnaj');
      await page.waitForSelector('dialog#turnaj[open] .turnaj', { timeout: 30_000 });
      ocekavej(/Test A/.test(turnaj.tabulka) && turnaj.ulozeno >= 3 && /Test A/.test(await page.textContent('#turnaj')), `rodinný turnaj (${JSON.stringify(turnaj)})`);
      await page.evaluate(() => document.getElementById('turnaj').close());

      // Pexeso a kvarteto s planetami a dinosaury.
      const sady = await page.evaluate(async () => {
        const hry = window.globus.hry;
        const v = {};
        hry.n.pexeso.druh = 'planety';
        hry.n.pexeso.pary = 6;
        await hry.pexeso();
        v.pexeso = document.querySelectorAll('#hry-obsah .pexeso-karta').length;
        v.planeta = /prstence|Slunce|Mars|Jupiter|Saturn|Merkur|Venuše|Země|Měsíc|Uran|Neptun|Pluto|kometa/.test(document.getElementById('hry-obsah').textContent);
        hry.n.kvarteto.balicek = 'planety';
        await hry.kvarteto();
        v.kvartetoPlanet = /Průměr/.test(document.getElementById('hry-obsah').textContent);
        hry.n.kvarteto.balicek = 'dinosauri';
        await hry.kvarteto();
        v.kvartetoDino = /Hmotnost/.test(document.getElementById('hry-obsah').textContent) && hry.kv.vsechny.length >= 16;
        hry.n.kvarteto.balicek = 'staty';
        hry.n.pexeso.druh = 'vlajky';
        hry.uklid?.();
        return v;
      });
      ocekavej(sady.pexeso === 12 && sady.planeta && sady.kvartetoPlanet && sady.kvartetoDino, `nové sady pexesa a kvarteta (${JSON.stringify(sady)})`);
      // Pexeso z vrstev mapy a kvarteto zvířat (dávka 537): žádné dvě stejné kartičky, žádné „undefined“.
      const sady537 = await page.evaluate(async () => {
        const hry = window.globus.hry;
        const v = {};
        for (const druh of ['zvirata', 'rostliny', 'spz', 'sporty', 'reky', 'gejziry', 'majaky']) {
          const pary = await hry.dvojiceVrstev(druh, 12);
          const texty = pary.flatMap((p) => [p.a.text, p.b.text]);
          v[druh] = [pary.length, new Set(texty).size === texty.length, pary.every((p) => p.popis && !/undefined|null|NaN/.test(p.popis + texty.join('')))];
        }
        hry.n.pexeso.druh = 'spz';
        hry.n.pexeso.pary = 6;
        await hry.pexeso();
        v.karet = document.querySelectorAll('#hry-obsah .pexeso-karta').length;
        hry.n.kvarteto.balicek = 'zvirata';
        await hry.kvarteto();
        v.kvarteto = [hry.kv.vsechny.length, /Rychlost/.test(document.getElementById('hry-obsah').textContent),
          hry.kv.vsechny.every((k) => k.s.velikost > 0 && k.s.hmotnost > 0 && k.s.rychlost > 0 && k.s.zivot > 0)];
        hry.n.kvarteto.balicek = 'staty';
        hry.n.pexeso.druh = 'vlajky';
        hry.uklid?.();
        return v;
      });
      const okPary = (x, min) => x?.[0] >= min && x[1] && x[2];
      ocekavej(okPary(sady537.zvirata, 9) && okPary(sady537.rostliny, 12) && okPary(sady537.spz, 12) && okPary(sady537.sporty, 10) && okPary(sady537.reky, 12)
        && okPary(sady537.gejziry, 10) && okPary(sady537.majaky, 11) && sady537.karet === 12 && sady537.kvarteto[0] === 20 && sady537.kvarteto[1] && sady537.kvarteto[2],
        `pexeso z vrstev a kvarteto zvířat (${JSON.stringify(sady537)})`);

      // Nálepky do pasu za vesmír a dalekohled.
      const nalepky = await page.evaluate(() => {
        const p = window.globus.pas;
        p.objev('vesmir', 'start');
        p.objev('galaxie', 'galaxie');
        for (const n of ['A', 'B', 'C', 'D', 'E']) p.objev('dalekohled', `test ${n}`);
        return ['vesmir-let', 'galaxie', 'dalekohled'].map((id) => !!p.d.odznaky[id]);
      });
      ocekavej(nalepky.every(Boolean), `nálepky za vesmír, galaxie a dalekohled (${nalepky})`);
      // Odznak za téma rychlého kvízu: 3 hvězdy ve Sportovním kvízu = Sportovec (2 hvězdy nestačí).
      const sportovec = await page.evaluate(() => {
        const p = window.globus.pas;
        p.kviz(2, 'rychly-symboly');
        p.kviz(3, 'rychly-sport');
        return [!!p.d.odznaky['sport-kviz'], !!p.d.odznaky['symboly-kviz']];
      });
      ocekavej(sportovec[0] && !sportovec[1], `odznaky za rychlé kvízy (${sportovec})`);
    }

    krok('učení a obsah: pověsti, vynálezy, ohrožená zvířata, nástroje, výlety, slovníček, roční období, kalendář, počítání a ceny, škola od 1. třídy, výpravy');
    {
      await page.evaluate(() => {
        HTMLMediaElement.prototype.play = function play() { setTimeout(() => this.dispatchEvent(new Event('playing')), 30); return Promise.resolve(); };
      });
      for (const [nazev, sada, nadtitul] of [['Pověsti a báje', 'povesti', 'Pověst'], ['Vynálezy', 'vynalezy', 'Vynález'], ['Ohrožená zvířata', 'ohrozena', 'Ohrožené zvíře'],
        ['Hudební nástroje světa', 'nastroje', 'Hudební nástroj'], ['Jeskyně a rozhledny Česka', 'vylety', 'Výlet po Česku']]) {
        await objevuj(nazev);
        await cekejNaData(page, `body-${sada}`, 15);
        await cekejNaKlid(page);
        // Ikonky se na vytíženém stroji kreslí s prodlevou – zkoušet je najít každou půlsekundu až 20 s.
        const karta = await page.waitForFunction((sd) => {
          const m = window.globus.map;
          const f = m.queryRenderedFeatures({ layers: [`body-${sd}`] }).find((x) => { const p = m.project(x.geometry.coordinates); return p.x > 420 && p.x < 1240 && p.y > 140 && p.y < 760; });
          if (!f) return false;
          const p = m.project(f.geometry.coordinates);
          m.fire('click', { point: p, lngLat: m.unproject(p), originalEvent: {} });
          return 'ok';
        }, sada, { timeout: 20_000, polling: 500 }).then((x) => x.jsonValue(), () => 'žádná ikonka na obrazovce');
        if (karta === 'ok') {
          await page.waitForFunction((t) => document.querySelector('#info:not([hidden]) .nadtitul')?.textContent.replace(/\u00a0/g, ' ') === t, nadtitul, { timeout: 30_000 }).catch(() => {});
        }
        const nadtitulKarty = await page.evaluate(() => document.querySelector('#info:not([hidden]) .nadtitul')?.textContent.replace(/\u00a0/g, ' ') || 'karta se neotevřela');
        ocekavej(karta === 'ok' && nadtitulKarty === nadtitul, `vrstva ${nazev}: karta po klepnutí (${karta}, ${nadtitulKarty})`);
        if (sada === 'nastroje') {
          await page.evaluate(() => [...document.querySelectorAll('#info button')].find((b) => /Poslechnout/.test(b.textContent)).click());
          await cekejNa(page, 'nástroj hraje', () => /Zastavit/.test(document.querySelector('#info')?.textContent || ''), null, 10_000);
        }
        await page.evaluate((id) => document.querySelector(`#legenda-mapy .legenda-mapy-vypnout[aria-label*="${id}"]`)?.click(), nazev.split(' ')[0]);
      }

      // Slovníček: hledání a „Ukaž na glóbu“.
      await objevuj('Slovníček');
      await page.waitForSelector('dialog#slovnicek[open] .slovnicek-pojem', { timeout: 30_000 });
      const slov = await page.evaluate(async () => {
        const v = { vse: document.querySelectorAll('#slovnicek .slovnicek-pojem').length, bezKresby: [...document.querySelectorAll('#slovnicek .slovnicek-pojem')].filter((x) => !x.querySelector('.slovnicek-obrazek svg')).map((x) => x.querySelector('h3')?.textContent) };
        const pole = document.querySelector('#slovnicek .slovnicek-hledat');
        pole.value = 'fjord';
        pole.dispatchEvent(new Event('input'));
        v.fjord = document.querySelectorAll('#slovnicek .slovnicek-pojem').length;
        pole.value = 'nato';
        pole.dispatchEvent(new Event('input'));
        v.nato = [...document.querySelectorAll('#slovnicek .slovnicek-pojem h3')].map((x) => x.textContent).join('|');
        pole.value = 'fjord';
        pole.dispatchEvent(new Event('input'));
        [...document.querySelectorAll('#slovnicek button')].find((b) => /Ukaž na glóbu/.test(b.textContent)).click();
        await new Promise((ok) => setTimeout(ok, 500));
        const c = window.globus.map.getCenter();
        v.zavreno = !document.getElementById('slovnicek').open;
        v.norsko = Math.abs(c.lng - 6.5) < 3 && Math.abs(c.lat - 61.1) < 3;
        return v;
      });
      ocekavej(slov.vse >= 30 && !slov.bezKresby.length && slov.fjord === 1 && /NATO/.test(slov.nato) && slov.zavreno && slov.norsko, `slovníček (${JSON.stringify(slov)})`);
      // Kvíz pojmů ze Slovníčku: popis bez samotného slova a 4 možnosti, mezi nimi správný pojem.
      await objevuj('Slovníček');
      await page.waitForSelector('dialog#slovnicek[open] .slovnicek-kviz', { timeout: 30_000 });
      await page.evaluate(() => document.querySelector('#slovnicek .slovnicek-kviz').click());
      await page.waitForSelector('dialog#kvizy3[open] .kviz-moznost', { timeout: 30_000 });
      const pojmy = await page.evaluate(() => {
        const d = document.getElementById('kvizy3');
        const v = { otazka: d.querySelector('.kvizy3-otazka')?.textContent || '', moznosti: [...d.querySelectorAll('.kviz-moznost')].map((b) => b.textContent) };
        d.querySelector('.kviz-moznost').click();
        v.spravne = d.querySelector('.kviz-moznost.ok')?.textContent || '';
        // Stejný kmen slova jako v kvízu: pojem se v popisu nesmí objevit (je schovaný „…“).
        const kmen = v.spravne.toLowerCase().slice(0, Math.max(4, v.spravne.length - 2)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        v.prozrazeno = new RegExp(`(?<!\\p{L})${kmen}`, 'iu').test(v.otazka);
        d.close();
        return v;
      });
      ocekavej(pojmy.moznosti.length === 4 && pojmy.moznosti.includes(pojmy.spravne) && pojmy.otazka.length > 20 && !pojmy.prozrazeno,
        `kvíz pojmů ze Slovníčku (${JSON.stringify(pojmy)})`);

      // Roční období: délka dne v Praze v červnu a v prosinci.
      await objevuj('Proč máme roční období?');
      await page.waitForSelector('dialog#rocni-obdobi[open] canvas', { timeout: 30_000 });
      const obdobi = await page.evaluate(() => {
        const r = document.querySelector('#rocni-obdobi input[type=range]');
        const fakta = () => document.querySelector('#rocni-obdobi .rocni-fakta').textContent;
        r.value = 172; r.dispatchEvent(new Event('input'));
        const leto = fakta() + ' | ' + document.querySelector('#rocni-obdobi .rocni-mesic').textContent;
        r.value = 355; r.dispatchEvent(new Event('input'));
        const zima = fakta();
        document.getElementById('rocni-obdobi').close();
        return { leto, zima };
      });
      ocekavej(/16 h/.test(obdobi.leto) && /červen/.test(obdobi.leto) && /8 h/.test(obdobi.zima), `roční období: délka dne (${JSON.stringify(obdobi)})`);

      // Vesmírný kalendář (starty raket z náhradních dat – test nezávisí na cizím serveru).
      await page.route('https://ll.thespacedevs.com/**', (route) => route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({ results: [{ name: 'Testovací raketa | Družice', net: '2026-12-10T12:00:00Z', location: 'Kosmodrom Test', lsp_name: 'Test' }] }) }));
      await page.evaluate(() => sessionStorage.removeItem('globus-starty'));
      await objevuj('Vesmírný kalendář');
      await cekejNa(page, 'vesmírný kalendář: události a starty', () => document.querySelectorAll('#vesmirny-kalendar .kalendar li').length >= 10
        && /Testovací raketa/.test(document.querySelector('#vesmirny-kalendar .kalendar-rakety')?.textContent || ''));
      const kal = await page.evaluate(() => document.querySelector('#vesmirny-kalendar .kalendar').textContent);
      ocekavej(/Perseidy/.test(kal) && /Zatmění/.test(kal) && /slunovrat/.test(kal), 'kalendář: roje, zatmění a slunovraty');
      await page.evaluate(() => document.getElementById('vesmirny-kalendar').close());
      await page.unroute('https://ll.thespacedevs.com/**');

      // Karta Japonska: počítání a zmrzlina.
      await page.evaluate(() => window.globus.ukazStat('JPN'));
      await cekejNa(page, 'karta Japonska: počítání a ceny', () => /いち/.test(document.querySelector('#info .karta-navic-jazyk')?.textContent || '')
        && /zmrzlin/.test(document.querySelector('#info .karta-navic-ceny')?.textContent || ''));
      const navic = await page.evaluate(() => { const d = document.querySelector('#info .ceny'); d.open = true; return d.textContent; });
      ocekavej(/japonský jen/.test(navic) && /Kč/.test(navic), `karta Japonska: měna a zmrzlina v korunách (${navic.slice(0, 120)})`);
      // Na které straně se jezdí (doplní se z data/jizda.json).
      await cekejNa(page, 'karta Japonska: jízda vlevo', () => [...document.querySelectorAll('#info .fakta > div')].some((d) => /Auta jezdí/.test(d.textContent) && /vlevo/.test(d.textContent)));
      // 🎲 Jiný náhodný stát v kartě otevře kartu jiného státu.
      await page.evaluate(() => document.querySelector('#info .karta-nahodny').click());
      await cekejNa(page, 'karta náhodného státu', () => { const n = document.querySelector('#info:not([hidden]) h2')?.textContent || ''; return n && !/Japonsko/.test(n); });
      await page.evaluate(() => document.querySelector('#info .info-ovladani .zavrit')?.click());

      // Lekce Jak vzniká mapa (F094): druhá zastávka přepne podklad na podrobnou mapu, po zavření lekce je zase původní.
      const vznikMapy = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
        const pozadi = () => window.globus.map.getPaintProperty('pozadi', 'background-color');
        const pred = pozadi();
        const sk = window.globus.skola;
        sk.startId('mapa-vznik');
        await cekej(300);
        sk.krok = 1;
        sk.ukazZastavku();
        await cekej(300);
        const podrobna = pozadi();
        const nadpis = document.querySelector('#skola h2')?.textContent || '';
        sk.zavri?.();
        await cekej(300);
        return { pred, podrobna, po: pozadi(), nadpis };
      });
      ocekavej(vznikMapy.podrobna === '#f2efe9' && vznikMapy.po === vznikMapy.pred && /Z\sfotky mapa/.test(vznikMapy.nadpis), `lekce Jak vzniká mapa přepne podklad a vrátí ho (${JSON.stringify(vznikMapy)})`);
      // Škola: filtr 1.–3. třída a pracovní list.
      await page.evaluate(() => window.globus.akce.skola());
      await page.waitForSelector('#skola:not([hidden]) .skola-filtr', { timeout: 30_000 });
      const skola = await page.evaluate(async () => {
        [...document.querySelectorAll('#skola .skola-filtr button')].find((b) => /1\.–3\./.test(b.textContent)).click();
        const v = { lekce: [...document.querySelectorAll('#skola .vyprava-karta strong')].map((x) => x.textContent.replace(/ [★☆]+$/, '')) };
        return v;
      });
      ocekavej(skola.lekce.length >= 7 && skola.lekce.includes('Náš domov Česko') && skola.lekce.includes('Mapa a plán obce') && skola.lekce.includes('Světadíly pro nejmenší')
        && !skola.lekce.includes('Evropa'), `škola: lekce pro 1.–3. třídu (${skola.lekce.join(', ')})`);
      const list = await page.evaluate(async () => {
        const sk = window.globus.skola;
        [...document.querySelectorAll('#skola .vyprava-karta')].find((b) => /Náš domov Česko/.test(b.textContent)).click();
        sk.sada = sk.lekce.otazky.map((o) => o);
        sk.spravne = sk.sada.length;
        sk.konec();
        const tl = [...document.querySelectorAll('#skola button')].find((b) => /Pracovní list/.test(b.textContent));
        tl.click();
        for (let i = 0; i < 80 && !document.querySelector('iframe.tisk-ramec')?.contentDocument?.title; i += 1) await new Promise((r) => setTimeout(r, 50));
        const ram = document.querySelector('iframe.tisk-ramec');
        const doc = ram?.contentDocument;
        const v = { titulek: doc?.title, otazky: doc?.querySelectorAll('ol li').length, kresli: !!doc?.querySelector('.kresli'), qr: !!doc?.querySelector('.qr svg'), jmeno: doc?.querySelector('.jmeno')?.textContent };
        ram?.remove();
        return v;
      });
      ocekavej(/Náš domov Česko/.test(list.titulek || '') && list.otazky === 4 && list.kresli && list.qr && /Jméno:.*Datum:\s*\d+\.\s*\d+\.\s*\d{4}/.test(list.jmeno || ''),
        `pracovní list k lekci s QR kódem, jménem a datem (${JSON.stringify(list)})`);
      await page.evaluate(() => document.querySelector('#skola > .zavrit')?.click());

      // Nové výpravy.
      await page.evaluate(() => window.globus.akce.vypravy());
      await page.waitForSelector('#vyprava:not([hidden]) .vyprava-karta', { timeout: 30_000 });
      const nazvyVyprav = await page.$$eval('#vyprava .vyprava-karta strong', (b) => b.map((x) => x.textContent).join('|'));
      ocekavej(['Safari v Africe', 'Amazonským pralesem', 'Výprava do Antarktidy', 'Hedvábná stezka', 'Cesta po Japonsku', 'Po Nilu od pramene k moři', 'Austrálie a její zvířata', 'Island – země ohně a ledu', 'Napříč Saharou', 'Za českými pověstmi', 'Rekordy Země', 'Za dinosaury', 'Vánoce ve světě', 'Slavné cesty a průplavy']
      .every((n) => nazvyVyprav.includes(n)), 'nabídka výprav má safari, Amazonii, Antarktidu, Hedvábnou stezku, Japonsko, Nil, Austrálii, Island, Saharu a české pověsti');
      await page.evaluate(() => document.querySelector('#vyprava .zavrit')?.click());
    }

    krok('čtení a ovládání: předškolák, velká písmena, slova, titulky, anglický režim, povely, vesmír klávesnicí');
    {
      const nastaveni = async (popis) => {
        await page.evaluate(() => { if (!document.getElementById('napoveda').open) window.globus.akce.napoveda(); });
        await page.waitForSelector('dialog#napoveda[open] .napoveda-prepinac', { timeout: 30_000 });
        await page.evaluate((p) => [...document.querySelectorAll('#napoveda .napoveda-prepinac')].find((l) => l.textContent.includes(p)).querySelector('input').click(), popis);
      };
      await nastaveni('Režim pro předškoláky');
      const pred = await page.evaluate(() => ({ trida: document.body.classList.contains('predskolak'), vek: localStorage.getItem('globus-vek'), cteni: localStorage.getItem('globus-cti-nahlas') }));
      await nastaveni('Režim pro předškoláky');
      await page.evaluate(() => { localStorage.setItem('globus-vek', '8-10'); localStorage.setItem('globus-cti-nahlas', '0'); });
      ocekavej(pred.trida && pred.vek === '5-7' && pred.cteni === '1' && await page.evaluate(() => !document.body.classList.contains('predskolak')), `režim pro předškoláky (${JSON.stringify(pred)})`);

      await nastaveni('VELKÁ TISKACÍ PÍSMENA');
      const velka = await page.evaluate(() => ({ trida: document.body.classList.contains('velka-pismena'), mapa: window.globus.map.getLayoutProperty('staty-popisky-1', 'text-transform') }));
      await nastaveni('VELKÁ TISKACÍ PÍSMENA');
      const zpet = await page.evaluate(() => window.globus.map.getLayoutProperty('staty-popisky-1', 'text-transform'));
      ocekavej(velka.trida && velka.mapa === 'uppercase' && zpet === 'none', `velká písmena i na glóbu (${JSON.stringify(velka)}, ${zpet})`);

      await nastaveni('Anglicky');
      await page.evaluate(() => document.getElementById('napoveda').close());
      await cekejNa(page, 'anglický režim: tlačítko Explore', () => /Explore/.test(document.querySelector('#objevuj-tlacitko').textContent), null, 10_000);
      const en = await page.evaluate(async () => {
        const v = { objevuj: document.querySelector('#objevuj-tlacitko').textContent.trim(), hraj: document.querySelector('#hraj-tlacitko').textContent.trim() };
        const o = window.globus.ovladani;
        o.otevri('skupina:hry');
        await new Promise((ok) => setTimeout(ok, 300));
        v.nadpis = document.getElementById('list-nadpis').textContent.trim();
        v.dlazdice = [...document.querySelectorAll('#list-telo .list-dlazdice strong')].map((x) => x.textContent).includes('Traveller game');
        // Podnadpisy v Na glóbu → Příroda se přeloží (ikonka je zvlášť, text sám).
        o.otevri('vrstvy:priroda');
        await new Promise((ok) => setTimeout(ok, 300));
        v.podnadpisy = [...document.querySelectorAll('#skupiny > section[data-skupina="priroda"] h3.vrstvy-podnadpis')].map((x) => x.textContent.trim()).join(' | ');
        o.zavri();
        return v;
      });
      await nastaveni('Anglicky');
      await page.evaluate(() => document.getElementById('napoveda').close());
      await cekejNa(page, 'anglický režim vypnutý: tlačítko Objevuj', () => /Objevuj/.test(document.querySelector('#objevuj-tlacitko').textContent), null, 10_000);
      const cz = await page.evaluate(() => `${document.querySelector('#objevuj-tlacitko').textContent.trim()} | ${document.querySelector('#skupiny > section[data-skupina="priroda"] h3.vrstvy-podnadpis')?.textContent.trim()}`);
      ocekavej(/Explore/.test(en.objevuj) && /Play/.test(en.hraj) && /Games/.test(en.nadpis) && en.dlazdice && en.podnadpisy === '🗺️ On the map | 📍 Interesting places'
        && /Objevuj/.test(cz) && / \| 🗺️ Na mapě$/.test(cz), `anglický režim a zpět (${JSON.stringify(en)}, ${cz})`);

      // Titulek při přehrávání hymny.
      await page.evaluate(() => window.globus.ukazStat('FRA'));
      await page.waitForSelector('#info .hymna audio', { state: 'attached', timeout: 30_000 });
      const titulek = await page.evaluate(async () => {
        const a = document.querySelector('#info .hymna audio');
        a.dispatchEvent(new Event('play'));
        const t = document.querySelector('.titulky');
        const v = { text: t?.textContent, vidno: t && !t.hidden };
        a.dispatchEvent(new Event('pause'));
        v.skryto = t?.hidden;
        return v;
      });
      ocekavej(/hymna/i.test(titulek.text || '') && titulek.vidno && titulek.skryto, `titulky ke zvuku (${JSON.stringify(titulek)})`);

      // Zvýraznění slova: text odstavce se rozdělí na věty a slova.
      const slova = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/hlas.js?v=${v}`);
        const p = document.createElement('p');
        p.textContent = 'Paříž je hlavní město Francie. Stojí tam Eiffelova věž.';
        document.body.append(p);
        m.ctiPrvek(p);
        const r = { vet: p.querySelectorAll('.veta').length, slov: p.querySelectorAll('.slovo').length };
        p.remove();
        return r;
      });
      ocekavej(slova.vet === 2 && slova.slov === 9, `čtený text je rozdělený na věty a slova (${JSON.stringify(slova)})`);

      // Hlasové povely.
      await page.evaluate(() => window.globus.povel('ukaž Německo'));
      await cekejNa(page, 'povel „ukaž Německo“ otevře kartu', () => /Německo/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''));
      // „Přečti to“ a „zpět“: Německo → Rakousko → zpět na Německo.
      const povely3 = await page.evaluate(() => ({ cti: window.globus.povel('přečti to'), dalsi: (window.globus.ukazStat('AUT'), true) }));
      await cekejNa(page, 'karta Rakouska', () => /Rakousko/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''));
      await page.evaluate(() => window.globus.povel('zpět'));
      await cekejNa(page, 'povel „zpět“ vrátí kartu Německa', () => /Německo/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''));
      ocekavej(povely3.cti === true, `povel „přečti to“ (${JSON.stringify(povely3)})`);
      await page.evaluate(() => window.globus.povel('zavři'));
      ocekavej(await page.evaluate(() => document.getElementById('info').hidden), 'povel „zavři“ zavře kartu');
      await page.evaluate(() => window.globus.povel('kvíz'));
      ocekavej(await page.evaluate(() => window.globus.kviz.otevreny), 'povel „kvíz“ otevře kvíz');
      await page.evaluate(() => window.globus.kviz.zavri());
      // Nejčastější povely (A023): kvíz s tématem, světadíl, čas jinde, přiblížení a oddálení, domů, s háčky i bez.
      const povely10 = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const g = window.globus;
        const m = g.map;
        const r = {};
        g.povel('kvíz vlajky');
        await cekej(300);
        r.kvizVlajky = g.kviz.otevreny && g.kviz.nastaveni.tema === 'vlajky';
        g.kviz.zavri();
        g.povel('ukaž Afriku');
        await cekej(2200);
        r.afrika = Math.abs(m.getCenter().lat) < 30 && m.getCenter().lng > -20 && m.getCenter().lng < 55;
        g.povel('kolik je hodin v Japonsku');
        r.cas = g.posledniCas?.id === 'JPN' && /\d:\d\d/.test(g.posledniCas.cas);
        const z = m.getZoom();
        g.povel('přiblížit');
        await cekej(900);
        r.blize = m.getZoom() > z + 0.5;
        g.povel('oddálit');
        await cekej(900);
        r.dal = m.getZoom() < z + 0.5;
        g.povel('domů');
        for (let i = 0; i < 40 && !/Česko/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''); i += 1) await cekej(100);
        r.domu = /Česko/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || '');
        g.povel('zavři');
        return r;
      });
      ocekavej(Object.values(povely10).every(Boolean), `nejčastější hlasové povely (${JSON.stringify(povely10)})`);
      ocekavej(await page.evaluate(() => window.globus.povel('blablabla něco') === false), 'neznámá věta není povel (hledá se)');
      // Povely ve výpravě: „pokračuj“ = další zastávka, „zpátky“ = předchozí.
      const povelyVypravy = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const { VYPRAVY } = await import(`/assets/vypravy.js?v=${v}`);
        const vp = window.globus.vypravy;
        vp.otevri();
        vp.start(VYPRAVY.find((x) => x.id === 'karel4'));
        const r = { start: vp.krok };
        window.globus.povel('pokračuj');
        r.dal = vp.krok;
        window.globus.povel('zpátky');
        r.zpet = vp.krok;
        vp.zavri();
        return r;
      });
      ocekavej(povelyVypravy.start === 0 && povelyVypravy.dal === 1 && povelyVypravy.zpet === 0, `povely ve výpravě (${JSON.stringify(povelyVypravy)})`);

      // Vesmír klávesnicí.
      await page.evaluate(() => window.globus.povel('leť do vesmíru'));
      await cekejNa(page, 'povel „leť do vesmíru“', () => window.globus.vesmir?.otevreno);
      await page.waitForTimeout(800);
      const klav = await page.evaluate(async () => {
        const v = window.globus.vesmir;
        v.canvas.focus();
        const stisk = (key) => document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
        stisk('ArrowRight');
        const prvni = v.vybrane;
        stisk('ArrowRight');
        const druhy = v.vybrane;
        const ohlas = v.ohlas?.textContent;
        stisk('Escape');
        await new Promise((ok) => setTimeout(ok, 1500));
        return { prvni, druhy, ohlas, role: v.canvas.getAttribute('role'), rychlost: v.rychlost };
      });
      await cekejNa(page, 'Esc vrátí z vesmíru na Zemi', () => !window.globus.vesmir.otevreno);
      ocekavej(klav.prvni && klav.druhy && klav.prvni !== klav.druhy && klav.ohlas && klav.role === 'application', `vesmír klávesnicí (${JSON.stringify(klav)})`);
      // Omezený pohyb (test běží s reducedMotion) – planety stojí, dokud je dítě nepustí.
      ocekavej(klav.rychlost === 0, `vesmír s omezeným pohybem stojí (rychlost ${klav.rychlost})`);

      // Přístupnost podle zařízení: „Zvýšit kontrast“ zapne vysoký kontrast (a po vypnutí ho zase vypne). Událost změny
      // v Chromiu v kontejneru nechodí – proto se nastavení použije ručně a hlídá se, že logika čte nastavení zařízení.
      const kontrastPodle = async () => page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/pristupnost.js?v=${v}`);
        m.pouzij();
        return { system: matchMedia('(prefers-contrast: more)').matches, trida: document.body.classList.contains('p-kontrast') };
      });
      await page.emulateMedia({ contrast: 'more' });
      const kontrast = await kontrastPodle();
      await page.emulateMedia({ contrast: null });
      const kontrastPryc = await kontrastPodle();
      ocekavej((!kontrast.system || kontrast.trida) && !kontrastPryc.trida, `vysoký kontrast podle zařízení (${JSON.stringify({ kontrast, kontrastPryc })})`);
      // Hlas: kvalitnější napřed, předškolák čte pomaleji (dokud rodič nezvolí rychlost), návod pro iPad a Mac.
      const hlas = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/hlas.js?v=${v}`);
        const seznam = [{ name: 'Zuzana', voiceURI: 'com.apple.voice.compact.cs-CZ.Zuzana', localService: true },
          { name: 'Microsoft Jakub', voiceURI: 'jakub', localService: true },
          { name: 'Zuzana (vylepšený)', voiceURI: 'com.apple.voice.enhanced.cs-CZ.Zuzana', localService: true },
          { name: 'Microsoft Vlasta Online (Natural) - Czech', voiceURI: 'vlasta', localService: false }];
        const serazeno = [...seznam].sort((a, b) => m.kvalitaHlasu(b) - m.kvalitaHlasu(a)).map((x) => x.name);
        const puvodni = ['globus-predskolak', 'globus-hlas-rychlost'].map((k) => [k, localStorage.getItem(k)]);
        localStorage.setItem('globus-predskolak', '1');
        localStorage.removeItem('globus-hlas-rychlost');
        const pred = m.rychlostCteni();
        localStorage.setItem('globus-hlas-rychlost', 'rychle');
        const vlastni = m.rychlostCteni();
        for (const [k, x] of puvodni) { if (x === null) localStorage.removeItem(k); else localStorage.setItem(k, x); }
        return { serazeno, pred, vlastni, ipad: m.navodHlas('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15', 5),
          mac: m.navodHlas('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/140', 0), bezHlasu: !document.body.classList.contains('hlas-ok'),
          teplota: m.proRec('V lednu je −5 °C, v červenci −10 až 0 °C.') };
      });
      ocekavej(hlas.serazeno[0] === 'Zuzana (vylepšený)' && /Natural/.test(hlas.serazeno[1]) && hlas.pred === 'pomalu' && hlas.vlastni === 'rychle'
        && /Mluvený obsah/.test(hlas.ipad) && /Macu/.test(hlas.mac) && hlas.teplota === 'V lednu je minus 5 stupňů Celsia, v červenci minus 10 až 0 stupňů Celsia.',
        `hlas: kvalita, rychlost pro předškoláky, návod, mráz (${JSON.stringify(hlas)})`);
      if (hlas.bezHlasu) {
        // Bez českého hlasu Nastavení poradí, kde ho přidat.
        await page.evaluate(() => { if (!document.getElementById('napoveda').open) window.globus.akce.napoveda(); });
        await page.waitForSelector('dialog#napoveda[open] .napoveda-prepinac', { timeout: 30_000 });
        ocekavej(await page.evaluate(() => /český hlas Glóbusu/.test(document.querySelector('#napoveda .hlas-navod')?.textContent || '')), 'Nastavení odlišuje vestavěný hlas Glóbusu od systémového čtení');
        await page.evaluate(() => document.getElementById('napoveda').close());
      }
      const bezRece = await browser.newPage();
      try {
        await bezRece.route(`${ADRESA}/test-hlas`, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }));
        await bezRece.goto(`${ADRESA}/test-hlas`);
        await bezRece.evaluate(async () => {
          Object.defineProperty(window, 'speechSynthesis', { value: undefined });
          const m = await import('/assets/hlas.js');
          m.nastavHlasitostHlasu(0);
          const start = AudioBufferSourceNode.prototype.start;
          AudioBufferSourceNode.prototype.start = function (...args) {
            window.__zaznelaRec = this.buffer?.getChannelData(0).some((vzorek) => Math.abs(vzorek) > 0.01);
            // Krátká věta by na pomalém stroji mohla dohrát před druhým kliknutím.
            // V testu zní ztlumená ve smyčce, takže skončí až po skutečném zastavení zdroje.
            this.loop = true;
            this.addEventListener('ended', () => { window.__zastavenaRec = true; }, { once: true });
            return start.apply(this, args);
          };
          document.body.append(m.tlacitkoHlas(null, 'Největší řeky v Česku.', 'Přečíst řeky'));
        });
        const cteni = bezRece.getByRole('button');
        await cteni.click();
        await bezRece.waitForFunction(() => window.__zaznelaRec === true, null, { timeout: 15_000 });
        ocekavej(await cteni.getAttribute('aria-pressed') === 'true', 'během lokálního čtení je tlampač aktivní');
        await cteni.click();
        ocekavej(await cteni.getAttribute('aria-pressed') === 'false', 'druhé kliknutí zastaví lokální čtení bez systémové řeči');
        await bezRece.waitForFunction(() => window.__zastavenaRec === true, null, { timeout: 15_000 });
      } finally { await bezRece.close(); }
    }

    krok('pro rodiče: profily, PIN, bez internetu, přestávka, skrytá témata, projektor, přehled, soukromí, chyba, úkol, tisk karet');
    {
      const modul = (jmeno) => page.evaluate(async (j) => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        window.__m = await import(`/assets/${j}?v=${v}`);
        return true;
      }, jmeno);
      // Týdenní přehled počítá otázky z kvízů – v celém testu je nasbírají dřívější kroky, samostatná část testu ne.
      await page.evaluate(() => {
        const a = JSON.parse(localStorage.getItem('globus-aktivita') || '{}');
        const d = new Date();
        const den = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        a[den] = { ...(a[den] || {}), otazky: (a[den]?.otazky || 0) + 5, spravne: (a[den]?.spravne || 0) + 4, noveStaty: [...(a[den]?.noveStaty || []), 'FRA', 'ITA'],
          zvirata: (a[den]?.zvirata || 0) + 2, noveZvirata: [...(a[den]?.noveZvirata || []), 'Testovací lev', 'Testovací panda'],
          historie: (a[den]?.historie || 0) + 1, noveHistorie: [...(a[den]?.noveHistorie || []), 'Testovací stát'] };
        localStorage.setItem('globus-aktivita', JSON.stringify(a));
      });
      // Pas → Pro rodiče.
      await objevuj('Cestovatelský pas');
      await page.waitForSelector('dialog#pas[open]', { timeout: 30_000 });
      // Na pomalém stroji (CI) se pas vykresluje chvíli – klepnout až na hotové tlačítko; nástroje se načítají z pěti modulů.
      await cekejNa(page, 'Pro rodiče: tlačítko v pasu', () => [...document.querySelectorAll('#pas button')].some((b) => /Pro rodiče/.test(b.textContent)), null, 20_000);
      await page.evaluate(() => [...document.querySelectorAll('#pas button')].find((b) => /Pro rodiče/.test(b.textContent))?.click());
      await cekejNa(page, 'Pro rodiče: sekce nástrojů', () => document.querySelectorAll('#pas .rodice-sekce').length >= 6, null, 30_000);
      const prehled = await page.evaluate(() => ({ graf: document.querySelectorAll('#pas .tyden-sloupec').length, text: document.querySelector('#pas .tyden-cisla')?.textContent }));
      // Přehled do tabulky (D078): CSV se středníky, BOM pro Excel, 30 dní + hlavička, dnešní řádek s úspěšností.
      const csv = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/rodice-nastroje.js?v=${v}`);
        const d = new Date(2026, 11, 2);
        const t = m.csvAktivity({ '2026-12-02': { minuty: 12, otazky: 8, spravne: 6, staty: 2, lekce: 1 } }, 30, d);
        const radky = t.replace(/^﻿/, '').trim().split('\r\n');
        // Kvízy po tématech (J079): nejlepší výsledek ze dvou variant, hvězdy a chyby k procvičení.
        const k = m.csvKvizu({ 'staty|najdi|01_Evropa||': { body: 7, z: 10 }, 'staty|poznej|01_Evropa||': { body: 9, z: 10 }, 'vlajky|poznej|svet||': { body: 2, z: 10 } },
          { staty: { FRA: 2, DEU: 1 }, reky: { Nil: 1 } }).replace(/^\ufeff/, '').trim().split('\r\n');
        return { bom: t.charCodeAt(0) === 0xfeff, radku: radky.length, hlava: radky[0], posledni: radky.at(-1), tlacitko: !!document.querySelector('#pas .rodice-csv'),
          kvizy: k, tlacitkoKvizy: !!document.querySelector('#pas .rodice-csv-kvizy') };
      });
      ocekavej(csv.bom && csv.radku === 31 && /^Datum;Minuty;/.test(csv.hlava) && csv.posledni === '2. 12. 2026;12;8;6;75;2;1' && csv.tlacitko, `přehled do CSV (${JSON.stringify(csv)})`);
      ocekavej(csv.kvizy.length === 4 && /^Téma;Nejlepší výsledek;/.test(csv.kvizy[0]) && csv.kvizy.includes('Státy;9 z 10;90;3;2;2') && csv.kvizy.some((r) => /^Vlajky;2 z\s10;20;0;1;0$/.test(r))
        && csv.kvizy.some((r) => /;;;;0;1$/.test(r)) && csv.tlacitkoKvizy, `kvízy po tématech do CSV (${JSON.stringify(csv.kvizy)})`);
      // Diplom za 30 dní (J100): jméno, šest políček se souhrnem, úspěšnost a období.
      const diplom = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/rodice-nastroje.js?v=${v}`);
        const html = m.htmlDiplomuMesice({ '2026-12-02': { minuty: 12, otazky: 8, spravne: 6, staty: 2, lekce: 1 }, '2026-11-20': { minuty: 5 } }, 'Toník', new Date(2026, 11, 2));
        return { jmeno: html.includes('Toník'), poli: (html.match(/class="pol"/g) || []).length, uspesnost: html.includes('75 %'), dni: /<b>2<\/b><small>dní s\sglóbem/.test(html),
          minuty: /<b>17<\/b><small>minut/.test(html), od: html.includes('3. 11. 2026'), tlacitko: !!document.querySelector('#pas .rodice-diplom') };
      });
      ocekavej(Object.values(diplom).every(Boolean) && diplom.poli === 6, `diplom za 30 dní (${JSON.stringify(diplom)})`);
      ocekavej(prehled.graf === 7 && /Otázek v\skvízech: [1-9]/.test(prehled.text) && /Francie/.test(prehled.text) && /Itálie/.test(prehled.text), `týdenní přehled i s novými státy (${JSON.stringify(prehled)})`);
      // Co dítě nově objevilo (K221): nová zvířata a přečtené historie se jmény.
      ocekavej(/Nová zvířata: [2-9]/.test(prehled.text) && /Testovací panda/.test(prehled.text) && /Nové rostliny: \d/.test(prehled.text)
        && /Přečtené historie států: [1-9]/.test(prehled.text) && /Testovací stát/.test(prehled.text), `týdenní přehled: nová zvířata, rostliny a historie (${prehled.text})`);

      // Skrytá témata: zemětřesení zmizí z Objevuj; projektor.
      await page.evaluate(() => [...document.querySelectorAll('#pas .rodice-sekce label')].find((l) => /Zemětřesení, sopky/.test(l.textContent)).querySelector('input').click());
      await page.evaluate(() => [...document.querySelectorAll('#pas .rodice-sekce label')].find((l) => /Velké písmo a\sbez nastavení/.test(l.textContent)).querySelector('input').click());
      const skryte = await page.evaluate(async () => {
        const projektor = document.body.classList.contains('projektor');
        document.getElementById('pas').close();
        const o = window.globus.ovladani;
        const vidim = (id) => !!document.getElementById(`vrstva-${id}`)?.closest('.prepinac')?.offsetParent;
        o.otevri('vrstvy:zive');
        const v = { projektor, zemetreseni: vidim('zemetreseni'), pocasi: vidim('pocasi') };
        o.otevri('vrstvy:priroda');
        v.udalosti = vidim('udalosti');
        o.zavri();
        return v;
      });
      skryte.zbytek = (await nazvyDlazdic()).length;
      await page.evaluate(() => { localStorage.removeItem('globus-skryt'); localStorage.setItem('globus-projektor', '0'); document.body.classList.remove('projektor'); });
      ocekavej(skryte.projektor && !skryte.zemetreseni && skryte.pocasi && !skryte.udalosti && skryte.zbytek > 40, `skrytá témata a projektor (${JSON.stringify(skryte)})`);

      // Rodičovský zámek: PIN na nastavení a „bez internetu“.
      await modul('rodice-zaklad.js');
      await page.evaluate(async () => { const m = window.__m; m.ulozZamek({ pin: await m.hashPinu('1234'), nastaveni: true, bezInternetu: true }); });
      const radiaVNabidce = (await nazvyDlazdic()).some((n) => /Pusť náhodné rádio/.test(n));
      const zamek = await page.evaluate(async (radia) => {
        window.globus.akce.napoveda();
        await new Promise((ok) => setTimeout(ok, 300));
        const zamceno = /zamčené rodičovským PINem/.test(document.querySelector('#napoveda .napoveda-nastaveni')?.textContent || '');
        [...document.querySelectorAll('#napoveda .napoveda-nastaveni button')].find((b) => /Odemknout/.test(b.textContent)).click();
        return { radia, zamceno };
      }, radiaVNabidce);
      await page.waitForSelector('dialog.pin-dialog[open] input', { timeout: 30_000 });
      await page.fill('dialog.pin-dialog input', '9999');
      await page.keyboard.press('Enter');
      await cekejNa(page, 'špatný PIN', () => /Špatný PIN/.test(document.querySelector('dialog.pin-dialog')?.textContent || ''), null, 5_000);
      // Další dva špatné pokusy → čekání; ani správný PIN během něj neodemkne. Pak se čekání „přetočí“.
      for (const spatny of ['1111', '2222']) {
        await page.fill('dialog.pin-dialog input', spatny);
        await page.keyboard.press('Enter');
        await page.waitForTimeout(150);
      }
      await cekejNa(page, 'čekání po 3 pokusech', () => /Další pokus za \d+ s/.test(document.querySelector('dialog.pin-dialog')?.textContent || ''), null, 5_000);
      zamek.zablokovano = await page.evaluate(() => document.querySelector('dialog.pin-dialog input').disabled
        && JSON.parse(localStorage.getItem('globus-zamek-pokusy')).spatne === 3);
      await page.evaluate(() => {
        localStorage.setItem('globus-zamek-pokusy', JSON.stringify({ spatne: 3, do: Date.now() - 1 }));
      });
      await cekejNa(page, 'konec čekání', () => !document.querySelector('dialog.pin-dialog input').disabled, null, 12_000);
      await page.fill('dialog.pin-dialog input', '1234');
      await page.keyboard.press('Enter');
      await cekejNa(page, 'nastavení po odemknutí', () => document.querySelectorAll('#napoveda .napoveda-prepinac').length > 5, null, 10_000);
      zamek.vynulovano = await page.evaluate(() => localStorage.getItem('globus-zamek-pokusy') === null);
      await page.evaluate(() => { localStorage.removeItem('globus-zamek'); document.getElementById('napoveda').close(); });
      ocekavej(!zamek.radia && zamek.zamceno && zamek.zablokovano && zamek.vynulovano, `rodičovský zámek (${JSON.stringify(zamek)})`);
      // Zámek „Nepouštět odkazy ven“: odkaz na Wikipedii se neotevře, jen se ukáže oznámení.
      const stranekPred = page.context().pages().length;
      const zruseno = await page.evaluate(() => {
        window.__m.ulozZamek({ bezOdkazu: true });
        const a = Object.assign(document.createElement('a'), { href: 'https://cs.wikipedia.org/wiki/Gl%C3%B3bus', target: '_blank', rel: 'noopener', textContent: 'test' });
        document.body.append(a);
        const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
        a.dispatchEvent(ev);
        a.remove();
        window.__m.ulozZamek({});
        return ev.defaultPrevented;
      });
      await cekejNa(page, 'oznámení o vypnutých odkazech', () => /Odkazy ven jsou vypnuté/.test(document.getElementById('oznameni')?.textContent || ''), null, 10_000);
      ocekavej(zruseno && page.context().pages().length === stranekPred, `zámek: odkazy ven vypnuté (${zruseno}, ${stranekPred} → ${page.context().pages().length} stránek)`);

      // Přestávka, soukromí a nahlášení chyby.
      await modul('rodice-nastroje.js');
      const nastroje = await page.evaluate(async () => {
        const m = window.__m;
        m.ukazPrestavku();
        const d = document.getElementById('prestavka');
        const v = { prestavka: d.open && /přestávku/.test(d.textContent) && d.querySelector('button').disabled && !!d.querySelector('.prestavka-pruh') && !!d.querySelector('.prestavka-napad')?.textContent };
        d.close();
        localStorage.setItem('globus-hledano', '["test"]');
        m.otevriSoukromi();
        const s = document.getElementById('soukromi');
        v.radku = s.querySelectorAll('.soukromi-tabulka tr').length;
        const radek = [...s.querySelectorAll('.soukromi-tabulka tr')].find((r) => /Historie vyhledávání/.test(r.textContent));
        radek.querySelector('button').click();
        radek.querySelector('button').click();
        v.smazano = localStorage.getItem('globus-hledano') === null;
        // Fotky a kresby v deníku (J011): databáze s fotkou a místo s 📷 – po Smazat (dvakrát) je databáze pryč a značka zmizí.
        await new Promise((ok) => {
          const q = indexedDB.open('globus-denik-fotky', 1);
          q.onupgradeneeded = () => q.result.createObjectStore('fotky');
          q.onsuccess = () => { const t = q.result.transaction('fotky', 'readwrite'); t.objectStore('fotky').put(new Blob(['x']), 'testfoto'); t.oncomplete = () => { q.result.close(); ok(); }; };
          q.onerror = () => ok();
        });
        window.globus.denik.mista.push({ id: 'testfoto', n: 'Testovací místo', bod: [14, 50], druh: 'byl', foto: true, datum: '2026-12-02' });
        const db = s.querySelector('.soukromi-db button');
        db.click();
        db.click();
        for (let i = 0; i < 50 && !s.querySelector('.soukromi-db-smazano'); i += 1) await new Promise((ok) => setTimeout(ok, 100));
        const databaze = (await indexedDB.databases?.()) || [];
        v.fotkySmazany = !databaze.some((x) => x.name === 'globus-denik-fotky') && !window.globus.denik.najdi('testfoto')?.foto;
        v.sluzby = /CDS/.test(s.textContent) && /Nominatim/.test(s.textContent);
        window.globus.denik.smaz('testfoto');
        s.close();
        const udaje = await m.technickeUdaje();
        v.udaje = /Glóbus – verze/.test(udaje) && /Obrazovka:/.test(udaje) && !/Test – /.test(udaje);
        return v;
      });
      ocekavej(nastroje.prestavka && nastroje.radku >= 8 && nastroje.smazano && nastroje.fotkySmazany && nastroje.sluzby && nastroje.udaje, `přestávka, soukromí a technické údaje (${JSON.stringify(nastroje)})`);
      // Plné úložiště (A034): zápis přes kvótu chybu pořád vyhodí (moduly ji ošetří), ale jednou se oznámí.
      const plne = await page.evaluate(async () => {
        let chyba = '';
        try { localStorage.setItem('globus-test-plne', 'x'.repeat(6 * 1024 * 1024)); } catch (e) { chyba = e.name; }
        localStorage.removeItem('globus-test-plne');
        for (let i = 0; i < 30 && !/Paměť prohlížeče je plná/.test(document.getElementById('oznameni')?.textContent || ''); i += 1) await new Promise((ok) => setTimeout(ok, 100));
        return { chyba, oznameno: window.globus.plneUlozisteOznameno(), text: /Paměť prohlížeče je plná/.test(document.getElementById('oznameni')?.textContent || '') };
      });
      ocekavej(plne.chyba === 'QuotaExceededError' && plne.oznameno && plne.text, `plné úložiště se oznámí (${JSON.stringify(plne)})`);
      await page.evaluate(() => document.getElementById('oznameni')?.click());

      // Výsledek úkolu pro učitele: odkaz a karta.
      const odkaz = await page.evaluate(() => window.__m.odkazVysledku({ nazev: 'Státy EU', body: 7, z: 10, chyby: ['Lotyšsko', 'Slovinsko'], jmeno: 'Testík' }));
      await page.goto(odkaz.replace(/^https?:\/\/[^/]+/, ADRESA) + '#pohled=2.5/48/15', OTEVRI);
      await cekejNaGlobus(page);
      await cekejNa(page, 'karta výsledku úkolu', () => /Výsledek úkolu/.test(document.querySelector('#info:not([hidden])')?.textContent || ''));
      const karta = await page.textContent('#info');
      ocekavej(/Státy EU/.test(karta) && /7 z\s10/.test(karta) && /Lotyšsko/.test(karta) && /Testík/.test(karta), 'výsledek úkolu z odkazu');

      // Pexeso a kvarteto k tisku.
      const tisk = await page.evaluate(async () => {
        const hry = window.globus.hry;
        const puvodni = { ...hry.n.pexeso };
        Object.assign(hry.n.pexeso, { druh: 'obrysy', oblast: 'evropa', pary: 6 });
        await hry.tiskPexesa();
        const p = hry.posledniTisk.contentDocument.querySelectorAll('.karta').length;
        const obrysy = hry.posledniTisk.contentDocument.querySelectorAll('img[src^="data:image/svg+xml"]').length;
        hry.posledniTisk.remove();
        Object.assign(hry.n.pexeso, puvodni);
        hry.n.kvarteto.balicek = 'planety';
        await hry.tiskKvarteta();
        const k = hry.posledniTisk.contentDocument.querySelectorAll('.karta').length;
        const radky = hry.posledniTisk.contentDocument.querySelector('.karta table')?.rows.length;
        hry.posledniTisk.remove();
        hry.n.kvarteto.balicek = 'staty';
        return { p, obrysy, k, radky };
      });
      ocekavej(tisk.p === 12 && tisk.obrysy === 6 && tisk.k === 10 && tisk.radky === 5, `pexeso a kvarteto k tisku (${JSON.stringify(tisk)})`);

      // Profily dětí: přepnout na nové dítě (prázdný pas) a zpátky (pas se vrátí).
      const pasPred = await page.evaluate(() => localStorage.getItem('globus-pas'));
      await modul('rodice-zaklad.js');
      await page.evaluate(() => {
        const m = window.__m;
        const d = m.profily();
        d.seznam.push({ id: 'ptest', jmeno: 'Test B', ikona: '🐸' });
        m.ulozProfily(d);
        m.prepniProfil('ptest');
      });
      await page.reload(OTEVRI);
      await cekejNaGlobus(page);
      const druhe = await page.evaluate(() => ({ pas: localStorage.getItem('globus-pas'), cip: document.querySelector('.logo p')?.textContent, aktivni: JSON.parse(localStorage.getItem('globus-profily')).aktivni }));
      // Přepnutí na jiné dítě s PINem (J008): zámek profilů zapnutý → místo přepnutí okno s PINem; Zpět nic nezmění.
      const pinProfilu = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const puvodni = localStorage.getItem('globus-zamek');
        localStorage.setItem('globus-zamek', JSON.stringify({ ...JSON.parse(puvodni || '{}'), pin: 'test', profily: true }));
        for (let i = 0; i < 40 && !document.getElementById('profil-prepinac'); i += 1) await cekej(100);
        document.getElementById('profil-prepinac')?.click();
        await cekej(200);
        [...document.querySelectorAll('#profil-volba .profil-volba')].find((b) => !b.classList.contains('aktivni'))?.click();
        for (let i = 0; i < 40 && !document.querySelector('dialog.pin-dialog[open]'); i += 1) await cekej(100);
        const pin = !!document.querySelector('dialog.pin-dialog[open]');
        [...document.querySelectorAll('dialog.pin-dialog[open] button')].find((b) => /Zpět/.test(b.textContent))?.click();
        await cekej(200);
        if (puvodni == null) localStorage.removeItem('globus-zamek'); else localStorage.setItem('globus-zamek', puvodni);
        return { pin, aktivni: JSON.parse(localStorage.getItem('globus-profily')).aktivni };
      });
      ocekavej(pinProfilu.pin && pinProfilu.aktivni === 'ptest', `profily dětí: přepnutí chráněné PINem (${JSON.stringify(pinProfilu)})`);
      await modul('rodice-zaklad.js');
      await page.evaluate(() => { const m = window.__m; m.prepniProfil('p1'); m.smazProfil('ptest'); localStorage.removeItem('globus-profily'); });
      await page.reload(OTEVRI);
      await cekejNaGlobus(page);
      const zpet = await page.evaluate(() => localStorage.getItem('globus-pas'));
      ocekavej(druhe.aktivni === 'ptest' && !druhe.pas && /Test B/.test(druhe.cip || '') && zpet === pasPred, `profily dětí: druhé dítě má prázdný pas, po návratu je pas zpátky (${JSON.stringify({ ...druhe, pas: !!druhe.pas, zpet: zpet === pasPred })})`);
      // Přístupnost a rozehraný kvíz patří dítěti (C100): druhé dítě je nemá, po návratu jsou zpátky.
      await modul('rodice-zaklad.js');
      const vlastni = await page.evaluate(() => {
        const m = window.__m;
        const pred = { pristupnost: localStorage.getItem('globus-pristupnost'), pauza: localStorage.getItem('globus-kviz-pauza') };
        localStorage.setItem('globus-pristupnost', '{"dyslexie":true}');
        localStorage.setItem('globus-kviz-pauza', '{"t":"staty","k":["CZE","SVK"],"p":1,"b":1}');
        const d = m.profily();
        const puvodni = d.aktivni;
        d.seznam.push({ id: 'ptest2', jmeno: 'Test C', ikona: '🐢' });
        m.ulozProfily(d);
        m.prepniProfil('ptest2');
        const r = { druhe: [localStorage.getItem('globus-pristupnost'), localStorage.getItem('globus-kviz-pauza')] };
        m.prepniProfil(puvodni);
        r.zpet = [localStorage.getItem('globus-pristupnost'), localStorage.getItem('globus-kviz-pauza')];
        m.smazProfil('ptest2');
        localStorage.removeItem('globus-profily');
        for (const [k, v] of [['globus-pristupnost', pred.pristupnost], ['globus-kviz-pauza', pred.pauza]]) {
          if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v);
        }
        return r;
      });
      ocekavej(vlastni.druhe.every((v) => v == null) && vlastni.zpet[0] === '{"dyslexie":true}' && /"p":1/.test(vlastni.zpet[1] || ''),
        `profily dětí: přístupnost a rozehraný kvíz má každé dítě svoje (${JSON.stringify(vlastni)})`);
    }

    krok('glóbus a mapa 2: sopky, stavby, mosty, parky, koruna, pouště, jezera, proudy, výšková mapa, města Česka, let přes pásma, Slunce a domov v kartě');
    {
      for (const [dlazdice, sada, nadtitul, legenda] of [['Činné sopky', 'sopky', 'Sopka', 'Činné'], ['Nejvyšší stavby světa', 'stavby', 'Stavba', 'Nejvyšší stavby'],
        ['Mosty a tunely', 'mosty', 'Most nebo tunel', 'Mosty'], ['Národní parky', 'parky', 'Národní park', 'Národní parky'], ['Koruna Země', 'koruna', ['Nejvyšší hora světadílu', 'Nejvyšší hora Alp', 'Nejvyšší hora australské pevniny', 'Nejvyšší hora Česka'], 'Koruna'],
        ['Pouště světa', 'pouste', 'Poušť', 'Pouště'], ['Jezera světa', 'jezera', 'Jezero', 'Jezera světa']]) {
        await objevuj(dlazdice);
        await cekejNaData(page, `body-${sada}`, 8);
        await cekejNaKlid(page);
        // Ikonky se na vytíženém stroji kreslí s prodlevou – zkoušet je najít každou půlsekundu až 20 s.
        const klik = await page.waitForFunction((sd) => {
          const m = window.globus.map;
          const f = m.queryRenderedFeatures({ layers: [`body-${sd}`] }).find((x) => { const p = m.project(x.geometry.coordinates); return p.x > 420 && p.x < 1240 && p.y > 140 && p.y < 760; });
          if (!f) return false;
          const p = m.project(f.geometry.coordinates);
          m.fire('click', { point: p, lngLat: m.unproject(p), originalEvent: {} });
          return 'ok';
        }, sada, { timeout: 20_000, polling: 500 }).then((x) => x.jsonValue(), () => 'žádná ikonka na obrazovce');
        // Koruna Země: body „pro srovnání“ (Mont Blanc, Kosciuszko, Sněžka) mají vlastní nadtitul (dávka 565).
        const nadtituly = [nadtitul].flat();
        if (klik === 'ok') await page.waitForFunction((t) => t.includes(document.querySelector('#info:not([hidden]) .nadtitul')?.textContent.replace(/\u00a0/g, ' ')), nadtituly, { timeout: 30_000 }).catch(() => {});
        const karta = await page.evaluate(() => ({ nadtitul: document.querySelector('#info:not([hidden]) .nadtitul')?.textContent.replace(/\u00a0/g, ' '), udaje: /Údaje/.test(document.querySelector('#info:not([hidden]) .fakta')?.textContent || ''),
          soptila: /Kdy soptila/.test(document.querySelector('#info:not([hidden]) .fakta')?.textContent || '') }));
        // Sopky mají i druhý údaj – kdy naposledy soptily (G042).
        ocekavej(klik === 'ok' && nadtituly.includes(karta.nadtitul) && karta.udaje && (sada !== 'sopky' || karta.soptila), `vrstva ${dlazdice}: karta (${klik}, ${JSON.stringify(karta)})`);
        // Koruna Země (K025): v kartě štítky ostatních nejvyšších hor – klepnutí ukáže další horu.
        if (sada === 'koruna' && klik === 'ok') {
          const dalsi = await page.evaluate(async () => {
            const st = [...document.querySelectorAll('#info:not([hidden]) .koruna-dalsi .stitek')];
            const pred = document.querySelector('#info:not([hidden]) h2')?.textContent;
            st[0]?.click();
            for (let i = 0; i < 50 && document.querySelector('#info:not([hidden]) h2')?.textContent === pred; i += 1) await new Promise((r) => setTimeout(r, 100));
            return { pocet: st.length, pred, po: document.querySelector('#info:not([hidden]) h2')?.textContent };
          });
          ocekavej(dalsi.pocet === 9 && dalsi.po && dalsi.po !== dalsi.pred, `Koruna Země: štítky dalších hor (${JSON.stringify(dalsi)})`);
        }
        await page.evaluate((t) => document.querySelector(`#legenda-mapy .legenda-mapy-vypnout[aria-label*="${t}"]`)?.click(), legenda);
      }

      // Mořské proudy: klepnutí na Golfský proud.
      await objevuj('Mořské proudy');
      await cekejNa(page, 'proudy na mapě', () => window.globus.map.getLayer('proudy-cary') && window.globus.map.getLayoutProperty('proudy-cary', 'visibility') === 'visible');
      await cekejNaKlid(page);
      await page.evaluate(() => { const m = window.globus.map; m.jumpTo({ center: [-50, 40], zoom: 2.6 }); });
      await cekejNaKlid(page);
      await klikNaMapu(page, -65, 39);
      await cekejNa(page, 'karta Golfského proudu', () => /Golfský proud/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''));
      ocekavej(/Teplý mořský proud/.test(await page.textContent('#info')), 'karta mořského proudu');
      await page.evaluate(() => document.querySelector('#legenda-mapy .legenda-mapy-vypnout[aria-label*="Mořské"]')?.click());

      // Výšková mapa a města Česka.
      await objevuj('Výšková mapa');
      await cekejNa(page, 'výšková mapa zapnutá', () => window.globus.map.getLayoutProperty('vyska-barvy', 'visibility') === 'visible');
      await page.evaluate(() => document.querySelector('#legenda-mapy .legenda-mapy-vypnout[aria-label*="Výšková"]')?.click());
      await objevuj('Města Česka');
      await cekejNaData(page, 'mesta-kruhy', 50);
      // Kde v Česku bydlí lidé (H087): pod kruhy měst tečky všech menších obcí.
      await cekejNaData(page, 'obce-tecky', 5000, 30_000);
      await page.evaluate(() => document.querySelector('#legenda-mapy .legenda-mapy-vypnout[aria-label*="Města Česka"]')?.click());

      // Let přes časová pásma.
      await objevuj('Let přes časová pásma');
      await page.waitForSelector('dialog#letovy-cas[open] .letovy-vysledek', { timeout: 30_000 });
      const let1 = await page.evaluate(() => {
        const v = { tokio: document.querySelector('#letovy-cas .letovy-vysledek').textContent };
        const kam = document.querySelectorAll('#letovy-cas select')[1];
        kam.value = [...kam.options].find((o) => o.textContent === 'Los Angeles').value;
        kam.dispatchEvent(new Event('change'));
        v.la = document.querySelector('#letovy-cas .letovy-vysledek').textContent;
        document.getElementById('letovy-cas').close();
        return v;
      });
      ocekavej(/Praha → Tokio/.test(let1.tokio) && /Přílet/.test(let1.tokio) && /Los Angeles/.test(let1.la), `let přes časová pásma (${let1.tokio.slice(0, 80)})`);
      ocekavej(/V cíli mají o [78] hodin víc než v Praze\.$/.test(let1.tokio) && /V cíli mají o [89] hodin míň než v Praze\.$/.test(let1.la), `rozdíl časových pásem je v celých hodinách (${let1.tokio.slice(-45)} / ${let1.la.slice(-45)})`);

      // Kam o víkendu (H037): domov v Brně, předpověď podvržená (celý týden prší) – první skupina tipů je pod střechu.
      const dnyTydne = await page.evaluate(() => [...Array(9)].map((_, i) => { const x = new Date(); x.setDate(x.getDate() + i - 1);
        return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; }));
      const jePredpoved = (u) => u.hostname === 'api.open-meteo.com' && u.searchParams.has('daily');
      await page.route(jePredpoved, (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({ daily: { time: dnyTydne, weather_code: dnyTydne.map(() => 61), temperature_2m_max: dnyTydne.map(() => 7.6), precipitation_probability_max: dnyTydne.map(() => 85) } }) }));
      const vikend = await page.evaluate(async () => {
        const d = window.globus.denik;
        d.pridej({ n: 'Test – víkend', bod: [16.6, 49.2], druh: 'domov' });
        const id = d.mista.find((m) => m.n === 'Test – víkend').id;
        await window.globus.akce.kamOVikendu();
        const o = document.getElementById('kam-o-vikendu');
        const r = { dnu: o.querySelectorAll('.vikend-den').length, den: o.querySelector('.vikend-den')?.textContent || '', nadpisy: [...o.querySelectorAll('.vikend-skupina h3')].map((x) => x.textContent),
          tipu: o.querySelectorAll('.vikend-tip').length, prvni: o.querySelector('.vikend-tip')?.textContent || '', sada: o.querySelector('.vikend-tip')?.dataset.sada };
        o.querySelector('.vikend-tip').click();
        r.zavreno = !o.open;
        d.smaz(id);
        return r;
      });
      await page.unroute(jePredpoved);
      await page.evaluate(() => { for (const b of document.querySelectorAll('#legenda-mapy .legenda-mapy-vypnout')) if (/Muzea pro děti|Jeskyně a\srozhledny|Rozhledny Česka|ZOO/i.test(b.getAttribute('aria-label'))) b.click(); });
      ocekavej(vikend.dnu >= 1 && /prší/.test(vikend.den) && /pršet/.test(vikend.nadpisy[0] || '') && vikend.tipu === 6 && /\d\skm/.test(vikend.prvni)
        && ['muzeaDeti', 'vylety'].includes(vikend.sada) && vikend.zavreno, `kam o víkendu (${JSON.stringify(vikend).slice(0, 400)})`);
      // Dobrodružství kolem světa (E073): odkazy vedou na existující místa; vždy první volba → po 7 krocích domů, 6 míst.
      const pribeh = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/pribeh.js?v=${v}`);
        await window.globus.akce.pribeh();
        const r = { chyby: m.kontrolaPribehu(), start: /Praha – začátek cesty/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''), voleb: document.querySelectorAll('#info .pribeh-volba').length };
        let kroku = 0;
        for (; kroku < 12 && document.querySelector('#info .pribeh-volba'); kroku += 1) document.querySelector('#info .pribeh-volba').click();
        r.kroku = kroku;
        r.konec = document.querySelector('#info:not([hidden]) h2')?.textContent || '';
        r.mist = document.querySelector('#info .pribeh-pocet')?.textContent || '';
        document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click();
        return r;
      });
      ocekavej(!pribeh.chyby.length && pribeh.start && pribeh.voleb === 2 && pribeh.kroku === 7 && /Zpátky v\sPraze/.test(pribeh.konec) && /6 míst/.test(pribeh.mist),
        `dobrodružství kolem světa (${JSON.stringify(pribeh)})`);
      // Karta státu: od domova a východ a západ Slunce.
      const domovId = await page.evaluate(() => { window.globus.denik.pridej({ n: 'Test – domov', bod: [16.6, 49.2], druh: 'domov' }); return window.globus.denik.mista.find((m) => m.n === 'Test – domov').id; });
      await page.evaluate(() => window.globus.ukazStat('FRA'));
      await cekejNa(page, 'karta Francie: od domova a Slunce', () => /Od domova/.test([...document.querySelectorAll('#info .fakta')].map((d) => d.textContent).join(' ')) && /vyjde v/.test([...document.querySelectorAll('#info .fakta')].map((d) => d.textContent).join(' ')));
      const fakta = await page.evaluate(() => [...document.querySelectorAll('#info .fakta')].map((d) => d.textContent).join(' '));
      ocekavej(/od domova/.test(fakta) && /zapadne v/.test(fakta), 'karta státu: od domova a Slunce dnes');
      // Karta místa (město v Česku): od domova vzdušnou čarou a odkaz na výlet.
      await page.evaluate(() => window.globus.ukazMistoKarta({ name: 'Praha', typ: 'cz_mesto', pop: 1300000, kraj: 'Praha' }, [14.42, 50.09]));
      await cekejNa(page, 'karta místa: od domova', () => /Od domova\s*1[89]\d\s*km/.test(document.querySelector('#info .fakta')?.textContent || ''));
      await page.evaluate((id) => { window.globus.denik.smaz(id); document.querySelector('#info .info-ovladani .zavrit')?.click(); }, domovId);
    }

    krok('vesmír 2: já ve vesmíru, Voyager, astronauti, deník pozorování, měřítko, seřaď planety, příliv, sluneční hodiny, rekordy, kvíz souhvězdí');
    {
      await objevuj('Já ve vesmíru');
      await page.waitForSelector('dialog#ja-ve-vesmiru[open] table', { timeout: 30_000 });
      const ja = await page.evaluate(() => {
        const v = document.querySelector('#ja-ve-vesmiru input[type=number]');
        v.value = 30;
        v.dispatchEvent(new Event('input'));
        const radek = (n) => [...document.querySelectorAll('#ja-ve-vesmiru tbody tr')].find((r) => r.textContent.includes(n))?.textContent;
        return { mesic: radek('Měsíc'), mars: radek('Mars'), radku: document.querySelectorAll('#ja-ve-vesmiru tbody tr').length };
      });
      ocekavej(/5\skg/.test(ja.mesic) && /11,4\skg/.test(ja.mars) && ja.radku === 11, `já ve vesmíru (${JSON.stringify(ja)})`);

      await objevuj('Voyager právě teď');
      await page.waitForSelector('dialog#voyager[open] .voyager-km', { timeout: 30_000 });
      const v1 = await page.evaluate(() => document.querySelector('#voyager .voyager-km').textContent);
      await page.waitForFunction((a) => document.querySelector('#voyager .voyager-km').textContent !== a, v1, { timeout: 8_000 }).catch(() => {});
      const v2 = await page.evaluate(() => document.querySelector('#voyager .voyager-km').textContent);
      ocekavej(/km od Slunce/.test(v1) && v1 !== v2, `Voyager: počítadlo běží (${v1} → ${v2})`);

      await page.route('https://ll.thespacedevs.com/**', (route) => route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({ results: [{ name: 'Testovací Astronautka', agency: { abbrev: 'ESA' }, nationality: 'Czech' }, { name: 'Test Druhý', agency: { abbrev: 'NASA' }, nationality: 'American' }] }) }));
      await page.evaluate(() => sessionStorage.removeItem('globus-astronauti'));
      await objevuj('Kdo je teď ve vesmíru');
      await cekejNa(page, 'astronauti', () => /Testovací Astronautka/.test(document.querySelector('#astronauti')?.textContent || ''), null, 15_000);
      ocekavej(/ve vesmíru 2 lidé/.test(await page.textContent('#astronauti')), 'kdo je teď ve vesmíru: počet a jména');
      await page.unroute('https://ll.thespacedevs.com/**');

      await objevuj('Můj deník pozorování');
      await page.waitForSelector('dialog#pozorovani[open] input', { timeout: 30_000 });
      await page.fill('#pozorovani input', 'Test – úplněk nad lesem');
      await page.evaluate(() => [...document.querySelectorAll('#pozorovani button')].find((b) => /Zapsat/.test(b.textContent)).click());
      const poz = await page.evaluate(() => ({ li: document.querySelector('#pozorovani .pozorovani li')?.textContent, ulozeno: JSON.parse(localStorage.getItem('globus-pozorovani') || '[]').length }));
      await page.evaluate(() => localStorage.removeItem('globus-pozorovani'));
      ocekavej(/úplněk nad lesem/.test(poz.li) && poz.ulozeno === 1, `deník pozorování (${JSON.stringify(poz)})`);

      await objevuj('Kdyby Slunce bylo míč');
      await cekejNa(page, 'měřítko vesmíru: 8 planet', () => document.querySelectorAll('#meritko-vesmiru tbody tr').length === 8);

      await objevuj('Seřaď planety');
      await page.waitForSelector('dialog#poradi-planet[open] .poradi-tlacitka button', { timeout: 30_000 });
      const poradi = await page.evaluate(() => {
        for (const n of ['Merkur', 'Venuše', 'Země', 'Mars', 'Jupiter', 'Saturn', 'Uran', 'Neptun']) [...document.querySelectorAll('#poradi-planet .poradi-tlacitka button')].find((b) => b.textContent.includes(n)).click();
        return document.querySelector('#poradi-planet .kviz-zprava').textContent;
      });
      ocekavej(/Správně/.test(poradi), `seřaď planety (${poradi.slice(0, 40)})`);

      await objevuj('Příliv a odliv');
      await cekejNa(page, 'příliv a odliv: animace', () => !!document.querySelector('#priliv-odliv[open] canvas'));
      await objevuj('Sluneční hodiny');
      await cekejNa(page, 'sluneční hodiny: výška Slunce', () => /°|pod obzorem/.test(document.querySelector('#slunecni-hodiny .rocni-fakta')?.textContent || ''));
      await objevuj('Vesmírné rekordy');
      await cekejNa(page, 'vesmírné rekordy', () => document.querySelectorAll('#vesmirne-rekordy li').length === 13 && /Artemis II/.test(document.getElementById('vesmirne-rekordy').textContent));
      await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); });

      // Kvíz souhvězdí podle tvaru.
      await page.evaluate(() => { const k = window.globus.kviz; k.nastaveni.tema = 'souhvezdi'; k.nastaveni.rezim = 'poznej'; k.otevri(); });
      await klikni(page, '#kviz .tlacitko-start');
      await page.waitForSelector('#kviz svg.kviz-souhvezdi circle', { timeout: 30_000 });
      const souhv = await page.evaluate(() => {
        const k = window.globus.kviz;
        const hvezd = document.querySelectorAll('#kviz svg.kviz-souhvezdi circle').length;
        document.querySelector(`#kviz .kviz-moznost[data-klic="${CSS.escape(k.cil.klic)}"]`).click();
        const v = { hvezd, body: k.body, pocet: k.pool.length };
        k.zavri();
        return v;
      });
      ocekavej(souhv.hvezd >= 3 && souhv.body === 1 && souhv.pocet >= 25, `kvíz souhvězdí (${JSON.stringify(souhv)})`);
    }

    krok('hry a kvízy 2: minihry, zvuky zvířat, města s fotkou, odpočet, klávesy 1–4, stát dne, pexeso s obrysy');
    {
      await page.evaluate(() => { HTMLMediaElement.prototype.play = function play() { setTimeout(() => this.dispatchEvent(new Event('playing')), 30); return Promise.resolve(); }; });

      await objevuj('Výš nebo níž?');
      await page.waitForSelector('dialog#minihry[open] .minihra-karta', { timeout: 30_000 });
      // Karta nese svou hodnotu (rozloha, obyvatelé, hora nebo obyvatelé města) – správná je ta větší.
      const vys = await page.evaluate(() => {
        const karty = [...document.querySelectorAll('#minihry .minihra-karta')];
        karty.sort((a, b) => Number(b.dataset.hodnota) - Number(a.dataset.hodnota))[0].click();
        return document.querySelector('#minihry .kviz-zprava').textContent;
      });
      ocekavej(/Správně/.test(vys), `výš nebo níž (${vys})`);
      // Kolo se dvěma městy (vynucené první náhodou < 0,35): u města je i stát, správně je to lidnatější.
      const mesto = await page.evaluate(async () => {
        const data = window.globus.hry.api.data;
        await data('mesta.json');
        const puvodni = Math.random;
        let prvni = true;
        Math.random = () => { if (prvni) { prvni = false; return 0.1; } return puvodni(); };
        try {
          await window.globus.minihry.vysNiz({ info: window.globus.kviz.api.info(), data });
        } finally {
          Math.random = puvodni;
        }
        const d = document.getElementById('minihry');
        const v = { vl: d.dataset.vlastnost, maly: d.querySelectorAll('.minihra-karta .minihra-maly').length, otazka: d.querySelector('.minihra-otazka')?.textContent };
        [...d.querySelectorAll('.minihra-karta')].sort((a, b) => Number(b.dataset.hodnota) - Number(a.dataset.hodnota))[0].click();
        v.zprava = d.querySelector('.kviz-zprava').textContent;
        return v;
      });
      ocekavej(mesto.vl === 'mesto' && mesto.maly === 2 && /Které město/.test(mesto.otazka || '') && /Správně/.test(mesto.zprava), `výš nebo níž: města (${JSON.stringify(mesto)})`);
      // Kolo o teplotě (E040, vynucené náhodou 0,45): dvě hlavní města, správně je to teplejší, ve zprávě i proč.
      const teplo = await page.evaluate(async () => {
        const data = window.globus.hry.api.data;
        await Promise.all([data('mesta.json'), data('podnebi.json')]);
        const puvodni = Math.random;
        let prvni = true;
        Math.random = () => { if (prvni) { prvni = false; return 0.45; } return puvodni(); };
        try {
          await window.globus.minihry.vysNiz({ info: window.globus.kviz.api.info(), data });
        } finally {
          Math.random = puvodni;
        }
        const d = document.getElementById('minihry');
        const v = { vl: d.dataset.vlastnost, otazka: d.querySelector('.minihra-otazka')?.textContent };
        [...d.querySelectorAll('.minihra-karta')].sort((a, b) => Number(b.dataset.hodnota) - Number(a.dataset.hodnota))[0].click();
        v.zprava = d.querySelector('.kviz-zprava').textContent;
        v.hodnoty = [...d.querySelectorAll('.minihra-karta small:last-child')].map((x) => x.textContent);
        return v;
      });
      ocekavej(teplo.vl === 'teplo' && /Ve kterém městě je v\s\S+ průměrně tepleji/.test(teplo.otazka || '') && /Správně/.test(teplo.zprava) && teplo.zprava.length > 30
        && teplo.hodnoty.every((x) => /°C/.test(x)), `výš nebo níž: kde je tepleji (${JSON.stringify(teplo)})`);

      // Kdo jsem?: jedna nápověda, špatná odpověď odkryje další (pak 5 b.), napoprvé 6 b.; po 5 kolech 29 z 30.
      await objevuj('Kdo jsem?');
      await page.waitForSelector('dialog#minihry[open] .kdojsem-moznost', { timeout: 30_000 });
      const kdo = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
        const d = document.getElementById('minihry');
        const v = { napovedy: d.querySelectorAll('.kdojsem-napovedy li').length, moznosti: d.querySelectorAll('.kdojsem-moznost').length };
        const spatna = [...d.querySelectorAll('.kdojsem-moznost')].find((b) => b.dataset.id !== d.dataset.cil);
        spatna.click();
        v.poChybe = d.querySelectorAll('.kdojsem-napovedy li').length;
        d.querySelector(`.kdojsem-moznost[data-id="${d.dataset.cil}"]`).click();
        v.zprava = d.querySelector('.kviz-zprava').textContent;
        for (let i = 0; i < 4; i += 1) {
          [...d.querySelectorAll('.kviz-zprava .tlacitko-start')].pop().click();
          await cekej(20);
          d.querySelector(`.kdojsem-moznost[data-id="${d.dataset.cil}"]`).click();
        }
        [...d.querySelectorAll('.kviz-zprava .tlacitko-start')].pop().click();
        v.vysledek = d.querySelector('.dialog-hlava p')?.textContent;
        v.rekord = localStorage.getItem('globus-kdojsem');
        localStorage.removeItem('globus-kdojsem');
        d.close();
        return v;
      });
      ocekavej(kdo.napovedy === 1 && kdo.moznosti === 4 && kdo.poChybe === 2 && /\+5 bodů/.test(kdo.zprava) && /Hotovo – 29 z\s30/.test(kdo.vysledek || '') && kdo.rekord === '29',
        `Kdo jsem? (${JSON.stringify(kdo)})`);

      // Kdo sem nepatří?: 4 státy, „vetřelec“ je jeden; vysvětlení řekne, co mají ti tři společného; 6 kol.
      await objevuj('Kdo sem nepatří?');
      await page.waitForSelector('dialog#minihry[open] .nepatri-karta', { timeout: 30_000 });
      const nepatri = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
        const d = document.getElementById('minihry');
        const v = { karet: d.querySelectorAll('.nepatri-karta').length };
        for (let i = 0; i < 6; i += 1) {
          d.querySelector(`.nepatri-karta[data-id="${d.dataset.vetrelec}"]`).click();
          if (i === 0) v.zprava = d.querySelector('.kviz-zprava').textContent;
          [...d.querySelectorAll('.kviz-zprava .tlacitko-start')].pop().click();
          await cekej(20);
        }
        v.vysledek = d.querySelector('.dialog-hlava p')?.textContent;
        v.rekord = localStorage.getItem('globus-nepatri');
        localStorage.removeItem('globus-nepatri');
        d.close();
        return v;
      });
      ocekavej(nepatri.karet === 4 && /Správně/.test(nepatri.zprava) && /všech|všechny/.test(nepatri.zprava) && /Hotovo – 6 z\s6/.test(nepatri.vysledek || '') && nepatri.rekord === '6',
        `Kdo sem nepatří? (${JSON.stringify(nepatri)})`);

      await objevuj('Co je dál na sever?');
      await page.waitForSelector('dialog#minihry[open] .minihra-karta', { timeout: 30_000 });
      const sever = await page.evaluate(() => { document.querySelector('#minihry .minihra-karta').click(); return document.querySelector('#minihry .kviz-zprava').textContent; });
      ocekavej(/je dál (na sever|na jih|na východ|na západ)/.test(sever), `co je dál na sever (${sever})`);

      await objevuj('Hádej stát (balónky)');
      await page.waitForSelector('dialog#minihry[open] .sibenice-klavesy', { timeout: 30_000 });
      const sib = await page.evaluate(() => {
        for (let i = 0; i < 40; i += 1) {
          const b = [...document.querySelectorAll('#minihry .sibenice-klavesy button:not(:disabled)')][0];
          if (!b) break;
          b.click();
        }
        return document.querySelector('#minihry .sibenice-slovo').textContent;
      });
      ocekavej(sib && !/_/.test(sib), `hádej stát s balónky – hra skončí a ukáže stát (${sib})`);

      await objevuj('Slovní fotbal');
      await page.waitForSelector('dialog#minihry[open] input', { timeout: 30_000 });
      const fotbal = await page.evaluate(() => {
        const info = window.globus.kviz.api.info();
        const pismeno = document.querySelector('#minihry input').placeholder.match(/„(.)“/)[1];
        const bez = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
        const slovo = Object.values(info).filter((s) => s.stat).flatMap((s) => [s.name, ...(s.mesta || [])]).find((n) => bez(n).startsWith(pismeno));
        document.querySelector('#minihry input').value = slovo;
        [...document.querySelectorAll('#minihry button')].find((b) => /Kopnout/.test(b.textContent)).click();
        return document.querySelectorAll('#minihry .fotbal-historie li').length;
      });
      ocekavej(fotbal >= 2, `slovní fotbal: tah a odpověď počítače (${fotbal})`);

      const osm = await page.evaluate(() => {
        const m = window.globus.minihry;
        const puvodni = localStorage.getItem('globus-osmismerka');
        const u = m.osmismerka({ info: window.globus.kviz.api.info(), tema: 'reky', n: 8 })[0];
        const bunka = (r, c) => document.querySelector(`#minihry .osmismerka-pismeno[data-r="${r}"][data-c="${c}"]`);
        bunka(u.r, u.c).click();
        bunka(u.r + u.dr * (u.w.length - 1), u.c + u.dc * (u.w.length - 1)).click();
        const vysledek = { nalezeno: document.querySelectorAll('#minihry .osmismerka-slova li.nalezeno').length, slov: document.querySelectorAll('#minihry .osmismerka-slova li').length,
          bunek: document.querySelectorAll('#minihry .osmismerka-pismeno').length, tema: document.getElementById('minihry').dataset.tema };
        // Přepnutí tématu a velikosti tlačítkem.
        [...document.querySelectorAll('#minihry .osmismerka-volby .stitek')].find((b) => /Velká/.test(b.textContent)).click();
        vysledek.velka = document.querySelectorAll('#minihry .osmismerka-pismeno').length;
        [...document.querySelectorAll('#minihry .osmismerka-volby .stitek')].find((b) => /Česko/.test(b.textContent)).click();
        vysledek.cesko = document.getElementById('minihry').dataset.tema;
        // Tisk: mřížka a slova, na druhé stránce řešení.
        document.querySelector('#minihry .osmismerka-tisk').click();
        const d = window.globus.posledniTiskOsmismerky?.contentDocument;
        vysledek.tisk = { tabulek: d?.querySelectorAll('table.mrizka').length, bunek: d?.querySelectorAll('table.mrizka td').length, reseni: d?.querySelectorAll('td.r').length, slov: d?.querySelectorAll('.slova li').length };
        window.globus.posledniTiskOsmismerky?.remove();
        if (puvodni === null) localStorage.removeItem('globus-osmismerka'); else localStorage.setItem('globus-osmismerka', puvodni);
        return vysledek;
      });
      ocekavej(osm.nalezeno === 1 && osm.slov >= 5 && osm.bunek === 64 && osm.tema === 'reky' && osm.velka === 144 && osm.cesko === 'cesko'
        && osm.tisk.tabulek === 2 && osm.tisk.bunek === 288 && osm.tisk.reseni > 10 && osm.tisk.slov >= 5, `osmisměrka s tématy, velikostí a tiskem (${JSON.stringify(osm)})`);
      const osm537 = await page.evaluate(() => {
        const m = window.globus.minihry;
        const puvodni = localStorage.getItem('globus-osmismerka');
        const v = {};
        for (const t of ['zvirata', 'rostliny', 'okresy']) {
          const u = m.osmismerka({ info: window.globus.kviz.api.info(), tema: t, n: 10 });
          v[t] = [u.length, document.getElementById('minihry').dataset.tema];
        }
        if (puvodni === null) localStorage.removeItem('globus-osmismerka'); else localStorage.setItem('globus-osmismerka', puvodni);
        return v;
      });
      ocekavej(['zvirata', 'rostliny', 'okresy'].every((t) => osm537[t][0] >= 7 && osm537[t][1] === t), `osmisměrka: zvířata, vzácné rostliny a okresní města (${JSON.stringify(osm537)})`);

      const balonky = await page.evaluate(() => {
        const m = window.globus.minihry;
        m.balonky({ info: window.globus.kviz.api.info(), vek: '8-10' });
        const okno = document.getElementById('minihry');
        const v = { pocet: okno.querySelectorAll('.balonek').length, otazka: okno.querySelector('.minihra-otazka')?.textContent };
        okno.querySelector(`.balonek[data-id="${okno.dataset.cil}"]`).click();
        v.zprava = okno.querySelector('.kviz-zprava')?.textContent;
        return v;
      });
      ocekavej(balonky.pocet === 5 && /Kde je vlajka/.test(balonky.otazka || '') && /Správně/.test(balonky.zprava || ''), `balónky s vlajkami (${JSON.stringify(balonky)})`);
      // Úsporný režim ve stylech vypíná všechny animace. Balónky pak stojí v ploše, jinak by zůstaly schované pod ní.
      const balonkyUsporne = await page.evaluate(() => {
        localStorage.setItem('globus-uspora', '1');
        document.documentElement.classList.add('uspora');
        window.globus.minihry.balonky({ info: window.globus.kviz.api.info(), vek: '8-10' });
        const okno = document.getElementById('minihry'), plocha = okno.querySelector('.balonky-plocha').getBoundingClientRect();
        const videt = [...okno.querySelectorAll('.balonek')].map((b) => b.getBoundingClientRect()).filter((r) => r.top >= plocha.top && r.bottom <= plocha.bottom).length;
        localStorage.removeItem('globus-uspora');
        document.documentElement.classList.remove('uspora');
        return videt;
      });
      ocekavej(balonkyUsporne === 5, `balónky v úsporném režimu jsou vidět (${balonkyUsporne} z 5)`);
      const odhadLidi = await page.evaluate(() => {
        const m = window.globus.minihry;
        const info = window.globus.kviz.api.info();
        m.odhadniObyvatele({ info });
        const okno = document.getElementById('minihry');
        const s = info[okno.dataset.cil];
        // Posuvník přesně na skutečný počet (log stupnice) → tři hvězdy.
        const p = okno.querySelector('input[type=range]');
        p.value = String(Math.round(((Math.log10(s.obyvatel) - 4) / 5.18) * 1000));
        p.dispatchEvent(new Event('input'));
        okno.querySelector('.odhad-tipnout').click();
        const zprava = okno.querySelector('.kviz-zprava')?.textContent || '';
        // „Další →“ už body nepřičte znovu (dřív se počítaly dvakrát).
        okno.querySelector('.odhad-tipnout').click();
        return `${zprava} | ${okno.querySelector('.dialog-hlava p')?.textContent || ''}`;
      });
      ocekavej(/\(\+3\)/.test(odhadLidi) && /Kolo 2 z\s5 · ★ 3$/.test(odhadLidi), `kolik lidí tam žije? (${odhadLidi})`);

      const serad = await page.evaluate(() => {
        const m = window.globus.minihry;
        const info = window.globus.kviz.api.info();
        const ids = m.seradStaty({ info });
        for (const id of ids) [...document.querySelectorAll('#minihry .stitky button')].find((b) => b.textContent.trim() === info[id].name).click();
        return document.querySelector('#minihry .kviz-zprava').textContent;
      });
      ocekavej(/Přesně tak/.test(serad), `seřaď státy podle velikosti (${serad.slice(0, 40)})`);
      // Minihry se zvířaty a státy (dávka 536, K275, K294): každá dojde do konce a správné odpovědi dají plný počet bodů
      // (bez animací – závod skončí hned). Předškolák má u domečků 6 kol a 3 domečky.
      const hry536 = await page.evaluate(async () => {
        document.body.classList.add('p-bezAnimaci');
        const A = window.globus.akce;
        const o = () => document.getElementById('minihry');
        const v = {};
        const konec = () => o().querySelector('.minihra-otazka')?.textContent.slice(0, 18) || '';
        const rozrad = async (klic, spust) => {
          await spust();
          const kose = o().querySelectorAll('.rozrad-kos').length;
          let kol = 0;
          while (o().dataset.spravne && kol < 20) {
            o().querySelector(`.rozrad-kos[data-kos="${o().dataset.spravne.split(' ')[0]}"]`).click();
            o().querySelector('.rozrad-dalsi').click();
            kol += 1;
          }
          v[klic] = [kol, kose, konec(), o().querySelectorAll('.rozrad-sbirka > *').length];
        };
        await rozrad('domecky', A.domecky);
        await rozrad('krmeni', A.krmeniZvirat);
        await rozrad('vnitrozemi', A.vnitrozemiMore);
        await rozrad('ostrov', A.ostrovPevnina);
        document.body.classList.add('predskolak');
        await rozrad('maly', A.domecky);
        document.body.classList.remove('predskolak');
        const serad = async (klic, spust) => {
          await spust();
          let kol = 0;
          while (o().dataset.poradi && kol < 10) {
            for (const id of o().dataset.poradi.split('|')) o().querySelector(`.serad-karta[data-id="${CSS.escape(id)}"]`).click();
            o().querySelector('.serad-dalsi').click();
            kol += 1;
          }
          v[klic] = [kol, konec()];
        };
        await serad('odMalych', A.odMalych);
        await serad('osa', A.casovaOsaStatu);
        await A.zavodZvirat();
        let kol = 0;
        while (o().dataset.vitez && kol < 10) {
          o().querySelector(`.zavod-tip[data-id="${CSS.escape(o().dataset.vitez)}"]`).click();
          o().querySelector('.zavod-dalsi').click();
          kol += 1;
        }
        v.zavod = [kol, konec()];
        await A.houpacka();
        kol = 0;
        const rovne = [];
        while (o().dataset.spravne && kol < 10) {
          o().querySelector(`.houpacka-moznost[data-pocet="${o().dataset.spravne}"]`).click();
          rovne.push(o().querySelector('.houpacka').style.getPropertyValue('--uhel') === '0deg');
          o().querySelector('.houpacka-dalsi').click();
          kol += 1;
        }
        v.houpacka = [kol, konec(), rovne.every(Boolean)];
        o().close();
        document.body.classList.remove('p-bezAnimaci');
        return v;
      });
      const plne = (x, kol) => x?.[0] === kol && x[1] !== undefined && new RegExp(`Hotovo – ${kol} z ${kol}`).test(String(x.find((y) => /Hotovo/.test(y)) || ''));
      ocekavej(plne(hry536.domecky, 10) && hry536.domecky[1] >= 3 && hry536.domecky[3] === 10 && plne(hry536.krmeni, 10) && hry536.krmeni[1] >= 2,
        `minihry Zvířata do domečků a Krmení zvířat dojdou do konce (${JSON.stringify([hry536.domecky, hry536.krmeni])})`);
      ocekavej(plne(hry536.vnitrozemi, 10) && hry536.vnitrozemi[1] === 2 && plne(hry536.ostrov, 10) && hry536.ostrov[1] === 2,
        `minihry Vnitrozemí, nebo moře? a Ostrov, nebo pevnina? dojdou do konce (${JSON.stringify([hry536.vnitrozemi, hry536.ostrov])})`);
      ocekavej(plne(hry536.maly, 6) && hry536.maly[1] === 3 && plne(hry536.odMalych, 5) && plne(hry536.osa, 5) && plne(hry536.zavod, 6) && plne(hry536.houpacka, 6) && hry536.houpacka[2],
        `předškolák, řazení, závod a houpačka (${JSON.stringify([hry536.maly, hry536.odMalych, hry536.osa, hry536.zavod, hry536.houpacka])})`);

      // Kterým směrem? (dávka 537): velký hráč má 8 stran a mapku až po odpovědi, předškolák 4 strany a mapku hned.
      const smer = await page.evaluate(async () => {
        document.body.classList.add('p-bezAnimaci');
        const puvodniVek = localStorage.getItem('globus-vek');
        localStorage.setItem('globus-vek', '8-10');
        const o = () => document.getElementById('minihry');
        const hraj = async () => {
          await window.globus.akce.kterymSmerem();
          const v = { stran: o().querySelectorAll('.smer-strana').length, predem: !!o().querySelector('.smer-mapka svg'), kol: 0, sipek: 0 };
          while (o().dataset.spravne && v.kol < 12) {
            o().querySelector(`.smer-strana[data-strana="${o().dataset.spravne}"]`).click();
            if (o().querySelector('.smer-mapka svg .smer-sipka') && o().querySelector('.smer-strana.ok')) v.sipek += 1;
            o().querySelector('.smer-dalsi').click();
            v.kol += 1;
          }
          v.konec = o().querySelector('.minihra-otazka')?.textContent.slice(0, 18) || '';
          return v;
        };
        const v = { velky: await hraj() };
        document.body.classList.add('predskolak');
        v.maly = await hraj();
        document.body.classList.remove('predskolak');
        if (puvodniVek === null) localStorage.removeItem('globus-vek'); else localStorage.setItem('globus-vek', puvodniVek);
        o().close();
        document.body.classList.remove('p-bezAnimaci');
        return v;
      });
      ocekavej(smer.velky.stran === 8 && !smer.velky.predem && smer.velky.kol === 8 && smer.velky.sipek === 8 && /Hotovo – 8 z\s8/.test(smer.velky.konec)
        && smer.maly.stran === 4 && smer.maly.predem && smer.maly.kol === 8 && /Hotovo – 8 z\s8/.test(smer.maly.konec), `kterým směrem? (${JSON.stringify(smer)})`);

      await objevuj('Odhadni vzdálenost');
      await page.waitForSelector('dialog#minihry[open] input[type=range]', { timeout: 30_000 });
      const odhad = await page.evaluate(() => { [...document.querySelectorAll('#minihry button')].find((b) => /Hádám/.test(b.textContent)).click(); return document.querySelector('#minihry .kviz-zprava').textContent; });
      ocekavej(/Ve skutečnosti je to/.test(odhad), `odhadni vzdálenost (${odhad.slice(0, 50)})`);
      // „Další →“ už body nepřičte znovu; režim Česko: mezi dvěma městy, posuvník do 500 km, po tipu mapka.
      const odhadCesko = await page.evaluate(async () => {
        const o = document.getElementById('minihry');
        const puvodni = localStorage.getItem('globus-odhad-vzdalenosti');
        const prvni = Number((o.querySelector('.kviz-zprava').textContent.match(/\(\+(\d)\)/) || [])[1]);
        o.querySelector('.odhad-vzdalenost-tip').click();
        const v = { hvezdy: [prvni, (o.querySelector('.dialog-hlava p')?.textContent || '').replace(/\u00a0/g, ' ')] };
        o.querySelector('.odhad-rezim [data-rezim="cesko"]').click();
        for (let i = 0; i < 100 && !/mezi městy/.test(o.querySelector('.minihra-otazka')?.textContent || ''); i += 1) await new Promise((r) => setTimeout(r, 100));
        const p = o.querySelector('input[type=range]');
        Object.assign(v, { otazka: o.querySelector('.minihra-otazka')?.textContent || '', max: p?.max, km: Number(o.dataset.km) });
        p.value = String(Math.round(v.km / 5) * 5);
        p.dispatchEvent(new Event('input'));
        o.querySelector('.odhad-vzdalenost-tip').click();
        v.zprava = o.querySelector('.kviz-zprava').textContent;
        v.mapka = !!o.querySelector('.smer-mapka svg path.smer-obrys');
        v.ulozeno = localStorage.getItem('globus-odhad-vzdalenosti');
        if (puvodni === null) localStorage.removeItem('globus-odhad-vzdalenosti'); else localStorage.setItem('globus-odhad-vzdalenosti', puvodni);
        o.close();
        return v;
      });
      ocekavej(new RegExp(`Kolo 2 z 5 · ★ ${odhadCesko.hvezdy[0]}$`).test(odhadCesko.hvezdy[1]) && /mezi městy/.test(odhadCesko.otazka) && odhadCesko.max === '500'
        && odhadCesko.km >= 40 && /\(\+3\)/.test(odhadCesko.zprava) && odhadCesko.mapka && odhadCesko.ulozeno === 'cesko', `odhadni vzdálenost i v Česku (${JSON.stringify(odhadCesko)})`);

      // Kvízy: zvuky zvířat a města podle fotky; odpočet a klávesy 1–4.
      for (const tema of ['zvuky', 'mestaFoto', 'cz_mestaFoto', 'stavbyFoto']) {
        await page.evaluate((t) => { const k = window.globus.kviz; k.nastaveni.tema = t; k.nastaveni.rezim = 'poznej'; k.nastaveni.odpocet = 'ne'; k.otevri(); }, tema);
        await klikni(page, '#kviz .tlacitko-start');
        await page.waitForSelector('#kviz .kviz-moznost', { timeout: 30_000 });
        const r = await page.evaluate((t) => {
          const k = window.globus.kviz;
          const media = t === 'zvuky' ? !!document.querySelector('#kviz audio source[src*="upload.wikimedia.org"]') : !!document.querySelector('#kviz img.kviz-foto');
          document.querySelector(`#kviz .kviz-moznost[data-klic="${CSS.escape(k.cil.klic)}"]`).click();
          const v = { media, body: k.body, pocet: k.pool.length };
          k.zavri();
          return v;
        }, tema);
        ocekavej(r.media && r.body === 1 && r.pocet >= 10, `kvíz ${tema} (${JSON.stringify(r)})`);
      }
      // Fotka se nenačte (G088): místo otázky bez zadání hláška a nápověda (hlavní město státu…).
      await page.route('**/api/rest_v1/page/summary/**', (r) => r.abort());
      await page.evaluate(async () => {
        await window.globus.smazUlozeneClanky();
        const k = window.globus.kviz;
        Object.assign(k.nastaveni, { tema: 'mestaFoto', rezim: 'poznej', odpocet: 'ne' });
        k.otevri();
      });
      await klikni(page, '#kviz .tlacitko-start');
      await page.waitForSelector('#kviz .foto-nejde', { timeout: 30_000 });
      const fotoNejde = await page.evaluate(() => { const t = document.querySelector('#kviz .foto-nejde').textContent; window.globus.kviz.zavri(); localStorage.removeItem('globus-kviz-pauza'); return t; });
      await page.unroute('**/api/rest_v1/page/summary/**');
      ocekavej(/Nápověda: hlavní město státu \S/.test(fotoNejde), `kvíz s fotkou bez fotky – nápověda (${fotoNejde})`);
      await page.evaluate(() => { const k = window.globus.kviz; k.nastaveni.tema = 'staty'; k.nastaveni.rezim = 'poznej'; k.nastaveni.odpocet = 'ano'; k.otevri(); });
      await klikni(page, '#kviz .tlacitko-start');
      await page.waitForSelector('#kviz .kviz-odpocet', { timeout: 30_000 });
      await page.keyboard.press('1');
      const klavesa = await page.evaluate(() => { const k = window.globus.kviz; const v = k.vyreseno; k.nastaveni.odpocet = 'ne'; k.zavri(); return v; });
      ocekavej(klavesa, 'odpočet na otázku a odpověď klávesou 1');
      // „Nevím – ukaž mi to“ u otázky s možnostmi: označí správnou, zapíše do chyb, bez zvuku chyby.
      // A další kvíz začne otázkami, které v minulém nebyly.
      await page.evaluate(() => { const k = window.globus.kviz; k.nastaveni.tema = 'staty'; k.nastaveni.rezim = 'poznej'; k.nastaveni.oblast = '01_Evropa'; k.otevri(); });
      await klikni(page, '#kviz .tlacitko-start');
      await page.waitForSelector('#kviz .kviz-nevim', { timeout: 30_000 });
      const nevim = await page.evaluate(async () => {
        const k = window.globus.kviz;
        const cil = k.cil.klic;
        const prvni = k.otazky.map((p) => p.klic);
        document.querySelector('#kviz .kviz-nevim').click();
        const v = {
          ok: document.querySelector('#kviz .kviz-moznost.ok')?.dataset.klic === cil,
          vypnute: [...document.querySelectorAll('#kviz .kviz-moznost')].every((b) => b.disabled),
          zprava: document.querySelector('#kviz .kviz-zprava')?.textContent.slice(0, 60),
          chyba: (k.chybyDb.staty || {})[cil] > 0,
          dalsi: !!document.querySelector('#kviz .kviz-tlacitka .tlacitko-start'),
        };
        const nedavne = JSON.parse(localStorage.getItem('globus-kviz-nedavne') || '{}').staty || [];
        k.zavri();
        k.otevri();
        await new Promise((r) => setTimeout(r, 100));
        const stare = k.otazky;
        document.querySelector('#kviz .tlacitko-start').click();
        for (let i = 0; i < 50 && k.otazky === stare; i += 1) await new Promise((r) => setTimeout(r, 100));
        v.zapamatovano = prvni.every((x) => nedavne.includes(x));
        v.opakovane = k.otazky.filter((p) => prvni.includes(p.klic)).length;
        v.pool = k.vsechny.length;
        delete k.chybyDb.staty?.[cil];
        localStorage.setItem('globus-kviz-chyby', JSON.stringify(k.chybyDb));
        localStorage.removeItem('globus-kviz-nedavne');
        k.zavri();
        return v;
      });
      ocekavej(nevim.ok && nevim.vypnute && /Správně je/.test(nevim.zprava) && nevim.chyba && nevim.dalsi && nevim.zapamatovano
        && (nevim.pool < 20 || nevim.opakovane === 0), `kvíz: Nevím a neopakování otázek (${JSON.stringify(nevim)})`);

      // Stát dne a pexeso s obrysy.
      const statDne = await page.evaluate(() => window.globus.kviz.api.info()[window.globus.statDneId()].name);
      await objevuj('Stát dne');
      await cekejNa(page, 'karta státu dne', (n) => document.querySelector('#info:not([hidden]) h2')?.textContent.includes(n), statDne);
      const pexeso = await page.evaluate(async () => {
        const hry = window.globus.hry;
        hry.n.pexeso.druh = 'obrysy';
        hry.n.pexeso.pary = 6;
        await hry.pexeso();
        const v = document.querySelectorAll('#hry-obsah .pexeso-obrys svg').length;
        hry.n.pexeso.druh = 'vlajky';
        return v;
      });
      ocekavej(pexeso === 6, `pexeso s obrysy států (${pexeso})`);
      // Pexeso: kraj + krajské město (bez Prahy jako kraje – dvě karty „Praha“ by nešly rozlišit).
      const pexesoKraje = await page.evaluate(async () => {
        const hry = window.globus.hry;
        hry.n.pexeso.druh = 'kraje';
        hry.n.pexeso.pary = 8;
        await hry.pexeso();
        const texty = [...document.querySelectorAll('#hry-obsah .pexeso-karta')].map((k) => k.textContent);
        hry.n.pexeso.druh = 'vlajky';
        return { karet: texty.length, kraje: texty.filter((t) => /kraj|Vysočina/.test(t)).length, praha: texty.filter((t) => /Praha/.test(t)).length };
      });
      ocekavej(pexesoKraje.karet === 16 && pexesoKraje.kraje === 8 && pexesoKraje.praha <= 1, `pexeso kraje + krajská města (${JSON.stringify(pexesoKraje)})`);
      // Pexeso pro mistry: 12 dvojic vlajek Evropy = 24 karet v mřížce po šesti.
      const pexeso12 = await page.evaluate(async () => {
        const hry = window.globus.hry;
        Object.assign(hry.n.pexeso, { druh: 'vlajky', oblast: 'evropa', pary: 12 });
        await hry.pexeso();
        const m = document.querySelector('#hry-obsah .pexeso-mrizka');
        // Nevykreslená mřížka (okno her zavřené) vrací zapsané „repeat(6, 1fr)“, vykreslená skutečné sloupce.
        const g = getComputedStyle(m).gridTemplateColumns;
        const v = { karet: m?.querySelectorAll('.pexeso-karta').length, sloupcu: /repeat\((\d+)/.test(g) ? Number(g.match(/repeat\((\d+)/)[1]) : g.split(' ').length };
        hry.n.pexeso.pary = 8;
        return v;
      });
      ocekavej(pexeso12.karet === 24 && pexeso12.sloupcu === 6, `pexeso 12 dvojic (${JSON.stringify(pexeso12)})`);
    }

    krok('učení 2: kartičky, děti světa, zajímavosti, jazykové rodiny, místní názvy, kraje k vybarvení, nové lekce a výpravy');
    {

      // Kartičky hlavních měst: otočit, „věděl jsem“ a posun do krabičky.
      await page.evaluate(() => localStorage.removeItem('globus-karticky'));
      await objevuj('Kartičky – hlavní města');
      await page.waitForSelector('dialog#karticky[open] .karticka', { timeout: 30_000 });
      const kart = await page.evaluate(() => {
        const okno = document.getElementById('karticky');
        [...okno.querySelectorAll('button')].find((b) => /Otočit/.test(b.textContent)).click();
        const odpoved = okno.querySelector('.karticka-odpoved')?.textContent;
        [...okno.querySelectorAll('button')].find((b) => /Věděl\(a\) jsem/.test(b.textContent)).click();
        const dalsi = okno.querySelector('.poznamka')?.textContent;
        const ulozeno = Object.values(JSON.parse(localStorage.getItem('globus-karticky') || '{}'));
        okno.close();
        return { odpoved, dalsi, ulozeno };
      });
      ocekavej(kart.odpoved && /Kartička 2 z\s10/.test(kart.dalsi) && kart.ulozeno.length === 1 && kart.ulozeno[0].k === 1, `kartičky: otočit, umím, další (${JSON.stringify(kart)})`);

      // Den dětí ve světě a „Ukaž na glóbu“.
      await objevuj('Den dětí ve světě');
      await page.waitForSelector('dialog#deti-sveta[open] .deti-karta', { timeout: 30_000 });
      const deti = await page.evaluate(() => document.querySelectorAll('#deti-sveta .deti-karta').length);
      ocekavej(deti >= 31, `den dětí ve světě (${deti} dětí)`);
      // Výběr světadílu (F061): Afrika ukáže sedm dětí z Afriky a „A co ty?“, Všechny vrátí všechny.
      const detiAfrika = await page.evaluate(() => {
        const d = document.getElementById('deti-sveta');
        const vid = () => [...d.querySelectorAll('.deti-karta')].filter((a) => !a.hidden);
        d.querySelector('.deti-filtr button[data-svetadil="afrika"]').click();
        const afrika = vid().map((a) => a.querySelector('h3').textContent);
        d.querySelector('.deti-filtr button[data-svetadil=""]').click();
        return { afrika: afrika.length, keny: afrika.some((t) => /Keni/.test(t)), cesko: afrika.some((t) => /A\sco ty/.test(t)), japonsko: afrika.some((t) => /Japonska/.test(t)), vse: vid().length };
      });
      ocekavej(detiAfrika.afrika === 8 && detiAfrika.keny && detiAfrika.cesko && !detiAfrika.japonsko && detiAfrika.vse === deti, `děti světa podle světadílu (${JSON.stringify(detiAfrika)})`);
      await page.evaluate(() => [...document.querySelectorAll('#deti-sveta .deti-karta')].find((a) => /Grónska/.test(a.textContent)).querySelector('.tlacitko-sekundarni').click());
      await cekejNa(page, 'děti světa: Grónsko na glóbu', () => /Grónsko/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''));

      // Věděl jsi, že…?
      await objevuj('Věděl jsi, že…?');
      await page.waitForSelector('dialog#zajimavosti[open] .zajimavosti-seznam li', { timeout: 30_000 });
      const zaj = await page.evaluate(() => { const n = document.querySelectorAll('#zajimavosti .zajimavosti-seznam li').length; document.getElementById('zajimavosti').close(); return n; });
      ocekavej(zaj >= 5, `zajímavosti (${zaj})`);

      // Jazykové rodiny na mapě.
      await objevuj('Jazykové rodiny');
      await cekejNa(page, 'vrstva jazykových rodin', () => window.globus.map.getLayer('jazykove-rodiny') && window.globus.map.getLayoutProperty('jazykove-rodiny', 'visibility') === 'visible');
      const rodiny = await page.evaluate(() => {
        const m = window.globus.map;
        const r = (id) => m.getFeatureState({ source: 'staty', id }).rodina;
        const v = { CZE: r('CZE'), FRA: r('FRA'), DEU: r('DEU'), HUN: r('HUN'), CHN: r('CHN') };
        // Pozdravy rodiny (F060): čtyři tlačítka v legendě, slovanské pozdravy se ukážou v liště.
        v.tlacitek = document.querySelectorAll('#legenda-mapy .rodiny-pozdravy button').length;
        [...document.querySelectorAll('#legenda-mapy .rodiny-pozdravy button')].find((b) => /slovanské/.test(b.textContent))?.click();
        v.lista = document.getElementById('stav')?.textContent || '';
        const cb = document.getElementById('vrstva-jazykoveRodiny');
        if (cb?.checked) cb.click();
        return v;
      });
      ocekavej(rodiny.tlacitek === 4 && /\(Česko\)/.test(rodiny.lista) && /\(Polsko\)/.test(rodiny.lista), `pozdravy jazykové rodiny (${rodiny.tlacitek}, ${rodiny.lista.slice(0, 120)})`);
      ocekavej(rodiny.CZE === 'slovanske' && rodiny.FRA === 'romanske' && rodiny.DEU === 'germanske' && rodiny.HUN === 'ugrofinske' && rodiny.CHN === 'cinskotibetske', `jazykové rodiny (${JSON.stringify(rodiny)})`);

      // Karta Francie: jak to řeknou místní.
      await page.evaluate(() => window.globus.ukazStat('FRA'));
      await cekejNa(page, 'karta Francie: jak to řeknou místní', () => /Paris/.test(document.querySelector('#info .mistni-nazev')?.textContent || ''));
      await page.evaluate(() => document.querySelector('#info .info-ovladani .zavrit')?.click());

      // Kraje Česka k vybarvení (tisk).
      await objevuj('Kraje Česka k vybarvení');
      await page.waitForFunction(() => window.globus.posledniTiskKraju?.contentDocument?.querySelector('svg'), null, { timeout: 30_000, polling: 'raf' });
      const kraje = await page.evaluate(() => {
        const ram = window.globus.posledniTiskKraju;
        const d = ram.contentDocument;
        const v = { cesty: d.querySelectorAll('svg path').length, nazvy: d.querySelectorAll('ol li').length, ukoly: /Vybarvi/.test(d.body.textContent) };
        // Každé číslo leží ve svém kraji (číslo Středočeského kraje dřív padalo do Prahy) a stránka je A4 na šířku.
        const cesty = [...d.querySelectorAll('svg path')];
        const bod = (t) => new DOMPoint(Number(t.getAttribute('x')), Number(t.getAttribute('y')));
        const texty = [...d.querySelectorAll('svg text')];
        v.veSvem = texty.filter((t, i) => cesty[i].isPointInFill(bod(t))).length;
        v.dvaVPraze = cesty[0].isPointInFill(bod(texty[1]));
        v.naSirku = [...d.querySelectorAll('style')].some((st) => /@page\{size:A4 landscape/.test(st.textContent));
        ram.remove();
        return v;
      });
      ocekavej(kraje.cesty === 14 && kraje.nazvy === 14 && kraje.ukoly && kraje.veSvem === 14 && !kraje.dvaVPraze && kraje.naSirku,
        `kraje Česka k vybarvení (${JSON.stringify(kraje)})`);

      // Nové lekce a výpravy.
      await page.evaluate(() => window.globus.akce.skola());
      await page.waitForSelector('#skola:not([hidden]) .vyprava-karta', { timeout: 30_000 });
      const lekce = await page.evaluate(() => {
        [...document.querySelectorAll('#skola .skola-filtr button')].find((b) => /Všechny/.test(b.textContent)).click();
        return [...document.querySelectorAll('#skola .vyprava-karta strong')].map((x) => x.textContent).join('|');
      });
      ocekavej(['Mapa a plán obce', 'Evropská unie', 'Řeky a jezera světa', 'Co se kde pěstuje'].every((n) => lekce.includes(n)), 'škola: nové lekce');
      await page.evaluate(() => document.querySelector('#skola > .zavrit')?.click());
      await page.evaluate(() => window.globus.akce.vypravy());
      await page.waitForSelector('#vyprava:not([hidden]) .vyprava-karta', { timeout: 30_000 });
      const vypravy2 = await page.$$eval('#vyprava .vyprava-karta strong', (b) => b.map((x) => x.textContent).join('|'));
      ocekavej(['Hanzelka a Zikmund Afrikou', 'Česko UNESCO', 'Kolem Česka po hranicích'].every((n) => vypravy2.includes(n)), 'výpravy: Hanzelka a Zikmund, UNESCO, hranice');
      await page.evaluate(() => document.querySelector('#vyprava .zavrit')?.click());
    }

    krok('přístupnost: kontrast, bez animací, barvy pro barvoslepé, zkratky, zvětšení vlajky, bez internetu, čtení výsledků hledání');
    {
      const prepni = async (popis) => {
        await page.evaluate(() => { if (!document.getElementById('napoveda').open) window.globus.akce.napoveda(); });
        await page.waitForSelector('dialog#napoveda[open] .napoveda-prepinac', { timeout: 30_000 });
        await page.evaluate((p) => [...document.querySelectorAll('#napoveda .napoveda-prepinac')].find((l) => l.textContent.includes(p)).querySelector('input').click(), popis);
      };
      await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); });
      // Kontrast textu (A089, C025): běžný i tlumený text na plném panelu má aspoň 4,5 : 1 – v tmavém i světlém režimu.
      const kontrasty = await page.evaluate(() => {
        const rgb = (c) => { const t = document.createElement('div'); t.style.color = c; document.body.append(t); const v = getComputedStyle(t).color.match(/\d+(\.\d+)?/g).map(Number); t.remove(); return v; };
        const lum = ([r, g, b]) => { const f = (x) => { const c = x / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
        const pomer = (a, b) => { const [x, y] = [lum(rgb(a)), lum(rgb(b))].sort((p, q) => q - p); return Math.round(((x + 0.05) / (y + 0.05)) * 10) / 10; };
        const zmer = () => { const cs = getComputedStyle(document.body); const v = (k) => cs.getPropertyValue(k).trim(); return { text: pomer(v('--text'), v('--panel-plny')), tlumeny: pomer(v('--text-tlumeny'), v('--panel-plny')) }; };
        const tmave = zmer();
        document.body.classList.add('p-svetle');
        const svetle = zmer();
        document.body.classList.remove('p-svetle');
        return { tmave, svetle };
      });
      ocekavej(Math.min(kontrasty.tmave.text, kontrasty.tmave.tlumeny, kontrasty.svetle.text, kontrasty.svetle.tlumeny) >= 4.5, `kontrast textu na panelech (${JSON.stringify(kontrasty)})`);
      // Světlý režim: texty s vlastní pevnou barvou (výklad, zprávy kvízu, výprava, seznamy, odkazy) mají na bílém aspoň 4,5 : 1.
      const vlastniBarvy = await page.evaluate(() => {
        const lum = (c) => { const [r, g, b] = c.match(/\d+(\.\d+)?/g).map(Number); const f = (x) => { const v = x / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
        const svetle = document.body.classList.contains('p-svetle');
        document.body.classList.add('p-svetle');
        const obal = document.createElement('div'); obal.className = 'hymna'; document.body.append(obal);
        const vysl = {};
        for (const [trida, tag = 'p'] of [['wiki'], ['kviz-zprava'], ['srovnani'], ['vyprava-uvod'], ['vyprava-krok-text'], ['vyprava-vedel'], ['cas-info'], ['hymna-autor'],
          ['seznam-pocet'], ['seznam-udaj', 'span'], ['odkaz-tlacitko', 'button'], ['radiohra-ok', 'span'], ['radiohra-spatne', 'span'], ['obloha-druh'], ['nadtitul']]) {
          const el = document.createElement(tag); el.className = trida; el.textContent = 'Ab'; obal.append(el);
          vysl[trida] = Math.round((1.05 / (lum(getComputedStyle(el).color) + 0.05)) * 10) / 10;
        }
        obal.remove();
        // Mapa Glóbusu je navržená na tmavém pozadí: i ve světlém režimu má světlé písmo na tmavých uzlech.
        const mg = document.createElement('dialog'); mg.className = 'mapa-globusu';
        const uzel = document.createElement('button'); uzel.className = 'mg-uzel'; uzel.textContent = 'Ab'; mg.append(uzel); document.body.append(mg);
        const pomer = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return Math.round(((x + 0.05) / (y + 0.05)) * 10) / 10; };
        vysl.mapaGlobusu = pomer(getComputedStyle(uzel).color, getComputedStyle(mg).backgroundColor);
        mg.remove();
        if (!svetle) document.body.classList.remove('p-svetle');
        return vysl;
      });
      ocekavej(Object.values(vlastniBarvy).every((v) => v >= 4.5), `světlý režim: texty s vlastní barvou jsou na bílém čitelné (${JSON.stringify(vlastniBarvy)})`);
      // Rodinné Kolo úkolů (kolo.js) má třídu kolo-obal jako Kolo štěstí, ale nesmí se stáhnout do posuvného čtverce 240 px.
      const koloUkolu = await page.evaluate(async () => {
        await window.globus.akce.koloUkolu();
        const obsah = document.querySelector('#kolo-ukolu .nastroj-obsah');
        const svg = obsah?.querySelector('.kolo-svg');
        const r = { sirka: Math.round(obsah?.getBoundingClientRect().width || 0), preteka: obsah ? obsah.scrollWidth > obsah.clientWidth + 1 : true,
          svg: Math.round(svg?.getBoundingClientRect().width || 0), vyska: obsah ? Math.round(obsah.getBoundingClientRect().height) : 0 };
        document.getElementById('kolo-ukolu')?.close();
        return r;
      });
      ocekavej(koloUkolu.sirka > 260 && koloUkolu.vyska > 260 && !koloUkolu.preteka && koloUkolu.svg > 150, `Kolo úkolů má celou šířku okna (${JSON.stringify(koloUkolu)})`);
      const VOLBY = ['Vysoký kontrast', 'Lepší čitelnost', 'Velká tlačítka', 'Světlé panely'];
      const sirkaHranic = () => page.evaluate(() => JSON.stringify(window.globus.map.getPaintProperty('hranice', 'line-width')));
      const sirkaPred = await sirkaHranic();
      for (const v of VOLBY) await prepni(v);
      const tridy = await page.evaluate(() => ['p-kontrast', 'p-citelnost', 'p-velkaTlacitka', 'p-svetle'].filter((t) => document.body.classList.contains(t)).length);
      const sirkaKontrast = await sirkaHranic();
      const haloKontrast = await page.evaluate(() => window.globus.map.getPaintProperty('staty-popisky-1', 'text-halo-width'));
      for (const v of VOLBY) await prepni(v);
      const sirkaPo = await sirkaHranic();
      ocekavej(sirkaKontrast !== sirkaPred && /3\.2/.test(sirkaKontrast) && haloKontrast === 2.6 && sirkaPo === sirkaPred,
        `vysoký kontrast i na mapě (${JSON.stringify({ sirkaPred, sirkaKontrast, haloKontrast, sirkaPo })})`);
      const po = await page.evaluate(() => [...document.body.classList].filter((t) => t.startsWith('p-')).length);
      ocekavej(tridy === 4 && po === 0, `přepínače přístupnosti (zapnuto ${tridy}, po vypnutí ${po})`);
      // Čtečka obrazovky: každé viditelné tlačítko a odkaz má jméno (text, aria-label nebo title) – v Objevuj i v nápovědě.
      const bezJmena = async () => page.evaluate(() => {
        const out = [];
        for (const el of document.querySelectorAll('button, [role="button"], a[href]')) {
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue;
          const text = (el.textContent || '').replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}×✕✓▶◀▲▼⏸⏹↺＋−+]/gu, '').trim();
          if (!(el.getAttribute('aria-label') || el.getAttribute('title') || el.getAttribute('aria-labelledby') || /[\p{L}\p{N}]/u.test(text))) out.push(el.outerHTML.slice(0, 120));
        }
        return out;
      });
      const nepojmenovana = [...await bezJmena()];
      for (const stranka of ['objevuj', 'skupina:kvizy', 'vrstvy:priroda']) {
        await page.evaluate((st) => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); window.globus.ovladani.otevri(st); }, stranka);
        await page.waitForSelector('#list:not([hidden]) .list-obsah', { timeout: 30_000 });
        nepojmenovana.push(...await bezJmena());
      }
      await page.evaluate(() => window.globus.ovladani.zavri());
      ocekavej(nepojmenovana.length === 0, `každé tlačítko má jméno pro čtečku (${nepojmenovana.slice(0, 3).join(' | ')})`);
      // Klávesnice: žádný tabindex > 0 a po zavření okna klávesou Esc se fokus vrátí na tlačítko, které ho otevřelo.
      const kladnyTabindex = await page.evaluate(() => [...document.querySelectorAll('[tabindex]')].filter((x) => x.tabIndex > 0).map((x) => x.id || x.className).slice(0, 3));
      // List se otevře na úvodní stránce Objevuj (ne tam, kde se v něm skončilo) – jedno Esc ho zavře.
      await page.evaluate(() => { const o = window.globus.ovladani; o.otevri('objevuj'); for (let i = 0; i < 20 && o.stranka !== 'objevuj'; i++) o.zpet(); o.zavri(); });
      await page.focus('#objevuj-tlacitko');
      await page.keyboard.press('Enter');
      // Po návratu z Přírody je aktivní skupina vrstev. První karta v DOM patří skryté části Poznávej.
      await page.waitForSelector('#list[data-stranka="objevuj"] #list-vrstvy .list-karta[data-stranka="vrstvy:priroda"]', { timeout: 30_000 });
      const fokusVListu = await page.evaluate(() => document.activeElement?.id);
      await page.keyboard.press('Escape');
      await cekejNa(page, 'fokus zpět na tlačítko Objevuj', () => document.getElementById('list').hidden && document.activeElement?.id === 'objevuj-tlacitko', null, 10_000);
      ocekavej(fokusVListu === 'list-nadpis', `po otevření Listu je fokus na jeho nadpisu (${fokusVListu})`);
      ocekavej(kladnyTabindex.length === 0, `žádný prvek s tabindex > 0 (${kladnyTabindex.join(', ')})`);
      // Všechno, na co jde klepnout, jde i klávesnicí (C090): viditelné prvky s kurzorem ruky mimo mapu musí být tlačítko,
      // odkaz, pole nebo mít tabindex (případně být uvnitř takového prvku). Tabulátor projde hlavní tlačítka.
      const klavesnice = await page.evaluate(() => {
        const fokus = 'button, a[href], input, select, textarea, summary, [tabindex]';
        const viditelny = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
        // Oznámení (bublina dole) se zavře klepnutím, ale samo i zmizí – klávesnici nepotřebuje.
        const jenMys = [...document.querySelectorAll('body *')].filter((el) => !el.closest('#mapa, .maplibregl-map, dialog:not([open]), [hidden], .oznameni')
          && viditelny(el) && getComputedStyle(el).cursor === 'pointer' && !el.closest(fokus) && !el.matches('label, label *'));
        return { jenMys: jenMys.slice(0, 5).map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}`), pocet: jenMys.length };
      });
      const zastavky = [];
      await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
      for (let i = 0; i < 60; i += 1) {
        await page.keyboard.press('Tab');
        zastavky.push(await page.evaluate(() => document.activeElement?.id || document.activeElement?.getAttribute('aria-label') || ''));
      }
      const hlavni = ['objevuj-tlacitko', 'hledat'].filter((id) => !zastavky.includes(id));
      ocekavej(klavesnice.pocet === 0 && hlavni.length === 0, `všechno jde klávesnicí (jen myší: ${klavesnice.jenMys.join(', ')}; Tab nedošel na: ${hlavni.join(', ')})`);
      // „Přeskočit na kvíz“ je vidět (pro klávesnici) jen při otevřeném kvízu.
      const skip = await page.evaluate(async () => {
        const a = document.querySelector('.preskocit-kviz');
        const r = { predtim: getComputedStyle(a).display };
        window.globus.kviz.otevri();
        await new Promise((ok) => setTimeout(ok, 200));
        r.pri = getComputedStyle(a).display;
        window.globus.kviz.zavri();
        return r;
      });
      ocekavej(skip.predtim === 'none' && skip.pri === 'block', `odkaz Přeskočit na kvíz (${JSON.stringify(skip)})`);
      // Rychlá předvolba „Zrak“: kontrast a velká tlačítka jedním klepnutím (a zase vypnout).
      await page.evaluate(() => { if (!document.getElementById('napoveda').open) window.globus.akce.napoveda(); });
      await page.waitForSelector('dialog#napoveda[open] .napoveda-predvolby button', { timeout: 30_000 });
      const pismoPred = await page.evaluate(() => localStorage.getItem('globus-pismo-velikost'));
      await page.evaluate(() => document.querySelector('#napoveda .napoveda-predvolby button[data-predvolba="zrak"]').click());
      const zrak = await page.evaluate(() => ['p-kontrast', 'p-velkaTlacitka'].filter((t) => document.body.classList.contains(t)).length);
      await prepni('Vysoký kontrast');
      await prepni('Velká tlačítka');
      await page.evaluate((p) => {
        if (p === null) localStorage.removeItem('globus-pismo-velikost'); else localStorage.setItem('globus-pismo-velikost', p);
        document.documentElement.style.setProperty('--pismo', p || '1');
        document.dispatchEvent(new CustomEvent('globus-pismo')); // popisky na mapě zpět
      }, pismoPred);
      ocekavej(zrak === 2 && await page.evaluate(() => !document.body.classList.contains('p-kontrast')), `předvolba Zrak (${zrak})`);

      // Bez animací: přelet je okamžitý.
      await prepni('Bez animací');
      const skok = await page.evaluate(() => { const m = window.globus.map; m.flyTo({ center: [100, 20], zoom: 3, duration: 3000 }); const c = m.getCenter(); return { lng: c.lng, lat: c.lat }; });
      await prepni('Bez animací');
      ocekavej(Math.abs(skok.lng - 100) < 0.01 && Math.abs(skok.lat - 20) < 0.01, `bez animací: přelet hned (${JSON.stringify(skok)})`);

      // Barvy pro barvoslepé (mapa světadílů).
      await prepni('Barvy pro barvoslepé');
      const barvy = await page.evaluate(() => JSON.stringify(window.globus.map.getPaintProperty('svetadily-barvy', 'fill-color')));
      await prepni('Barvy pro barvoslepé');
      const zpet = await page.evaluate(() => JSON.stringify(window.globus.map.getPaintProperty('svetadily-barvy', 'fill-color')));
      await page.evaluate(() => document.getElementById('napoveda').close());
      ocekavej(/#0072B2/.test(barvy) && !/#0072B2/.test(zpet), 'barvy pro barvoslepé na mapě světadílů');

      // Klávesové zkratky O a H, odkaz „Přeskočit na hledání“.
      await page.evaluate(() => document.activeElement?.blur());
      await page.keyboard.press('o');
      await page.waitForSelector('#list:not([hidden])[data-domov="objevuj"]', { timeout: 30_000 });
      await page.evaluate(() => window.globus.ovladani.zavri());
      await page.evaluate(() => document.activeElement?.blur());
      await page.keyboard.press('h');
      const fokus = await page.evaluate(() => document.activeElement?.id);
      await page.evaluate(() => document.activeElement?.blur());
      const preskocit = await page.evaluate(() => !!document.querySelector('a.preskocit[href="#hledat"]'));
      ocekavej(fokus === 'hledat' && preskocit, `zkratky O a H, odkaz Přeskočit na hledání (${fokus}, ${preskocit})`);
      // Zkratky Z a R (K252): zapnou a zase vypnou Zvířata světa a Rostliny světa.
      const stavZR = () => page.evaluate(() => [document.getElementById('vrstva-zvirata')?.checked, document.getElementById('vrstva-rostliny')?.checked].map(Number).join(''));
      const predZR = await stavZR();
      const poZR = [];
      for (const klavesa of ['z', 'r', 'z', 'r']) {
        await page.evaluate(() => document.activeElement?.blur());
        await page.keyboard.press(klavesa);
        await page.waitForTimeout(300);
        poZR.push(await stavZR());
      }
      ocekavej(poZR[0][0] !== predZR[0] && poZR[1][1] !== predZR[1] && poZR[2][0] === predZR[0] && poZR[3] === predZR, `zkratky Z a R pro zvířata a rostliny (${predZR} → ${poZR.join(', ')})`);

      // Zvětšení vlajky v kartě klepnutím.
      await page.evaluate(() => window.globus.ukazStat('FRA'));
      await page.waitForSelector('#info:not([hidden]) img.vlajka', { timeout: 30_000 });
      await page.evaluate(() => document.querySelector('#info img.vlajka').click());
      const lupa = await page.evaluate(() => { const d = document.getElementById('lupa'); return { open: !!d?.open, src: d?.querySelector('img')?.src || '' }; });
      ocekavej(lupa.open && /vlajky\/\w+\.png/.test(lupa.src), `zvětšení vlajky (${JSON.stringify(lupa)})`);
      await page.locator('#lupa .zavrit').click();
      ocekavej(await page.locator('#lupa').isHidden(), 'zvětšenou vlajku lze zavřít křížkem');
      await page.evaluate(() => document.querySelector('#info .info-ovladani .zavrit')?.click());

      // Bez internetu: upozornění a odznak 📴 (jen události – skutečné odpojení by shodilo i dlaždice).
      await page.evaluate(() => dispatchEvent(new Event('offline')));
      await cekejNa(page, 'upozornění bez internetu', () => /Vypadl internet/.test(document.getElementById('stav').textContent) && !document.querySelector('.offline-odznak').hidden);
      await page.evaluate(() => dispatchEvent(new Event('online')));
      await cekejNa(page, 'internet je zpátky', () => document.querySelector('.offline-odznak').hidden);

      // Čti mi nahlas: přečte i výsledky hledání (podvržený hlas jen zaznamená, co by se četlo).
      await page.evaluate(() => {
        if (window.__cteni) return;
        const zaznam = [];
        window.__cteni = zaznam;
        const puvodni = window.speechSynthesis;
        const hlas = { lang: 'cs-CZ', name: 'Test', localService: true, default: true, voiceURI: 'cs-test' };
        window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
        Object.defineProperty(window, 'speechSynthesis', {
          configurable: true,
          value: {
            getVoices: () => [hlas], speak: (u) => { zaznam.push(u.text); setTimeout(() => { u.onstart?.({}); u.onend?.({}); }, 5); },
            cancel: () => {}, get speaking() { return false; }, get pending() { return false; }, addEventListener() {},
          },
        });
        puvodni?.dispatchEvent?.(new Event('voiceschanged'));
      });
      await page.evaluate(() => { window.__cteni.length = 0; if (document.querySelector('#cteni-tlacitko').getAttribute('aria-pressed') !== 'true') document.querySelector('#cteni-tlacitko').click(); });
      await page.fill('#hledat', 'japonsko');
      await cekejNaVysledky(page, 'japonsko');
      await cekejNa(page, 'přečtení názvů výsledků hledání bez úvodu, ikon a štítků', () => {
        const nazvy = [...document.querySelectorAll('#vysledky [role="option"] .nazev')].slice(0, 3).map((el) => el.textContent.trim());
        // Zapnutí čtení má vlastní promluvu. Hledání může hlas rozdělit na několik vět.
        const od = window.__cteni.findIndex((veta) => veta.startsWith('Japonsko'));
        return od >= 0 && window.__cteni.slice(od).join(' ') === nazvy.join('. ');
      });
      await page.evaluate(() => { document.querySelector('#cteni-tlacitko').click(); const v = document.getElementById('hledat'); v.value = ''; v.dispatchEvent(new Event('input')); v.blur(); });
    }

    krok('pro rodiče 2: odměna v pasu, cíle, doporučení, vlastní otázky, pokrok a test k tisku, záloha, hodiny, jen učení, start na Česku');
    {
      const modul14 = (jmeno) => page.evaluate(async (j) => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        window.__m = await import(`/assets/${j}?v=${v}`);
        return true;
      }, jmeno);
      const otevriPas14 = async () => {
        await objevuj('Cestovatelský pas');
        await page.waitForSelector('dialog#pas[open]', { timeout: 30_000 });
      };
      const otevriRodice14 = async () => {
        await otevriPas14();
        // Tlačítko „Pro rodiče“ se v pasu může vykreslit až chvíli po otevření – klepne se, až tam je.
        await cekejNa(page, 'Pro rodiče: cíle na týden', () => {
          if (document.querySelector('#pas .cil-radek')) return true;
          const t = [...document.querySelectorAll('#pas button')].find((b) => /Pro rodiče/.test(b.textContent));
          if (t && !t.dataset.klepnuto) { t.dataset.klepnuto = '1'; t.click(); }
          return false;
        }, null, 25_000);
      };
      await modul14('rodice-zaklad.js');
      const vyberPred = await page.evaluate(() => {
        window.__m.ulozZamek({});
        localStorage.setItem('globus-odmena', JSON.stringify({ text: 'výlet do ZOO', pocet: 99, ikona: '🍦' }));
        localStorage.setItem('globus-cile', JSON.stringify({ staty: 5 }));
        localStorage.setItem('globus-kviz-chyby', JSON.stringify({ vlajky: { FRA: 2 } }));
        window.globus.kviz.chybyDb = { vlajky: { FRA: 2 } };
        // Nejoblíbenější činnost: v celém testu pas otevírají dřívější kroky, samostatná část testu to nemá.
        const a = JSON.parse(localStorage.getItem('globus-aktivita') || '{}');
        const d = new Date();
        const den = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        a[den] = { ...(a[den] || {}), 'akce:pas': ((a[den] || {})['akce:pas'] || 0) + 50 };
        localStorage.setItem('globus-aktivita', JSON.stringify(a));
        return window.globus.kviz.nastaveni.vyber;
      });

      // Pas: řádek s odměnou; Pro rodiče: cíle, doporučení a nejoblíbenější činnosti.
      await otevriPas14();
      await cekejNa(page, 'odměna v pasu', () => /výlet do ZOO/.test(document.querySelector('#pas .odmena-radek')?.textContent || ''));
      const odmena = await page.evaluate(() => ({ ikona: document.querySelector('#pas .odmena-radek')?.textContent.startsWith('🍦'), pruh: document.querySelector('#pas .odmena-radek progress')?.max }));
      ocekavej(odmena.ikona && odmena.pruh === 99, `odměna s obrázkem a ukazatelem (${JSON.stringify(odmena)})`);
      // Co dál procvičit (J064): u tématu i konkrétní položky – podle klíče chyby (FRA → Francie, zv:Lev → Lev).
      const chybyCo = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/rodice2.js?v=${v}`);
        const info = { FRA: { name: 'Francie' } };
        return [m.nazevChyby('FRA', info), m.nazevChyby('mf:FRA', info), m.nazevChyby('zv:Lev', info), m.nazevChyby('u:345rev', info)].join('|');
      });
      ocekavej(chybyCo === 'Francie|Francie|Lev|', `co dál procvičit: názvy chyb (${chybyCo})`);
      // Zámek internetových služeb jednotlivě (J006): jen Wikipedie → bez článků, rádia zůstanou; celý internet skryje i rádia.
      const sluzby = await page.evaluate(async () => {
        const z = window.__m;
        const pred = localStorage.getItem('globus-skryt');
        z.ulozSkryta({ wikipedie: true });
        const r = { wiki: z.skryto('wikipedie'), radia: z.skryto('radia'), souhrn: await window.globus.wikiSouhrn('Praha') };
        z.ulozSkryta({ internet: true });
        r.radiaPriInternetu = z.skryto('radia') && z.skryto('fotky') && z.skrytaAkce('radia');
        if (pred == null) localStorage.removeItem('globus-skryt'); else localStorage.setItem('globus-skryt', pred);
        return r;
      });
      ocekavej(sluzby.wiki && !sluzby.radia && sluzby.souhrn === null && sluzby.radiaPriInternetu, `zámek internetu jednotlivě (${JSON.stringify(sluzby)})`);
      // Připomenutí do kalendáře (J086): .ics s týdenním opakováním ve zvolené dny a čas.
      await modul14('rodice-nastroje.js');
      const ics = await page.evaluate(() => {
        const t = window.__m.icsPripominky({ dny: ['MO', 'WE'], cas: '17:30', od: new Date(2026, 11, 2, 10, 0) });
        return { rrule: /RRULE:FREQ=WEEKLY;BYDAY=MO,WE/.test(t), start: /DTSTART:20261207T173000/.test(t), konec: /DTEND:20261207T174500/.test(t), crlf: t.includes('\r\n'), sekce: !!window.__m.sekcePripominka };
      });
      ocekavej(Object.values(ics).every(Boolean), `připomenutí do kalendáře .ics (${JSON.stringify(ics)})`);
      await modul14('rodice-zaklad.js');
      await page.evaluate(() => [...document.querySelectorAll('#pas button')].find((b) => /Pro rodiče/.test(b.textContent))?.click());
      await cekejNa(page, 'Pro rodiče: cíle a doporučení', () => document.querySelector('#pas .cil-radek') && /Vlajky: 2× chyba/.test(document.querySelector('#pas').textContent), null, 15_000);
      const rodice = await page.evaluate(() => {
        const t = document.querySelector('#pas').textContent;
        return { cile: document.querySelectorAll('#pas .cil-radek').length, pokrok: !!document.querySelector('#pas .cil-pokrok'), oblibene: /Nejoblíbenější: .*Cestovatelský pas/.test(t),
          chybi: ['Odměna za odznaky', 'Vlastní otázky', 'Sdílet a tisknout', 'Kdy se dá glóbus používat', 'Po spuštění', 'Záloha do souboru'].filter((x) => !t.includes(x)) };
      });
      ocekavej(rodice.cile === 6 && rodice.pokrok && rodice.oblibene && rodice.chybi.length === 0, `pro rodiče 2: sekce (${JSON.stringify(rodice)})`);

      // Vlastní otázky: přidat a zahrát.
      const otazka = await page.evaluate(() => {
        const sekce = [...document.querySelectorAll('#pas .rodice-sekce')].find((x) => /Vlastní otázky/.test(x.textContent));
        const [q, a, sp] = sekce.querySelectorAll('.vlastni-formular input');
        q.value = 'Jak se jmenuje naše řeka?'; a.value = 'Labe'; sp.value = 'Vltava, Dunaj';
        [...sekce.querySelectorAll('button')].find((b) => /Přidat/.test(b.textContent)).click();
        const pocet = sekce.querySelectorAll('.vlastni-otazky li').length;
        [...sekce.querySelectorAll('button')].find((b) => /Hrát/.test(b.textContent)).click();
        return { pocet, otazka: document.querySelector('#vlastni-kviz h2')?.textContent, zavrit: !!document.querySelector('#vlastni-kviz .dialog-hlava .zavrit') };
      });
      await page.evaluate(() => [...document.querySelectorAll('#vlastni-kviz .kviz-moznost')].find((b) => b.textContent === 'Labe').click());
      await cekejNa(page, 'vlastní otázky: hotovo', () => /1 z\s1 správně/.test(document.querySelector('#vlastni-kviz')?.textContent || ''));
      await page.evaluate(() => document.getElementById('vlastni-kviz').close());
      ocekavej(otazka.pocet === 1 && /naše řeka/.test(otazka.otazka || '') && otazka.zavrit, `vlastní otázky, ✕ v hlavičce (${JSON.stringify(otazka)})`);
      // Otázka s fotkou (D079): fotka se zmenší a uloží v zařízení, v seznamu je 📷, v kvízu se ukáže, smazáním zmizí.
      const sFotkou = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const r2 = await import(`/assets/rodice2.js?v=${v}`);
        const sekce = [...document.querySelectorAll('#pas .rodice-sekce')].find((x) => /Vlastní otázky/.test(x.textContent));
        const c = document.createElement('canvas');
        c.width = 1600; c.height = 1200;
        const g = c.getContext('2d');
        g.fillStyle = '#3a7'; g.fillRect(0, 0, 1600, 1200);
        const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
        const [q, a, sp] = sekce.querySelectorAll('.vlastni-formular input[type=text]');
        q.value = 'Kde jsme byli na téhle fotce?'; a.value = 'U moře'; sp.value = 'V horách, V lese';
        const dt = new DataTransfer();
        dt.items.add(new File([blob], 'dovolena.png', { type: 'image/png' }));
        sekce.querySelector('.vlastni-foto-soubor').files = dt.files;
        [...sekce.querySelectorAll('button')].find((b) => /Přidat/.test(b.textContent)).click();
        for (let i = 0; i < 50 && !r2.vlastniOtazky().some((o) => o.f); i += 1) await cekej(100);
        const o = r2.vlastniOtazky().find((x) => x.f);
        const ulozena = o ? await r2.fotkaOtazky(o.f) : null;
        const r = { f: !!o, velikost: ulozena?.size || 0, typ: ulozena?.type, seznam: /📷 Kde jsme byli/.test(sekce.querySelector('.vlastni-otazky')?.textContent || '') };
        r2.hrajOtazky([o]);
        for (let i = 0; i < 30 && document.querySelector('#vlastni-kviz .vlastni-kviz-foto')?.hidden !== false; i += 1) await cekej(100);
        const img = document.querySelector('#vlastni-kviz .vlastni-kviz-foto');
        r.vKvizu = !!img && !img.hidden && /^blob:/.test(img.src);
        document.getElementById('vlastni-kviz').close();
        [...sekce.querySelectorAll('.vlastni-otazky li')].find((li) => /Kde jsme byli/.test(li.textContent))?.querySelector('button')?.click();
        await cekej(300);
        r.poSmazani = await r2.fotkaOtazky(o?.f);
        r.zbyva = r2.vlastniOtazky().length;
        return r;
      });
      ocekavej(sFotkou.f && sFotkou.velikost > 0 && sFotkou.typ === 'image/jpeg' && sFotkou.seznam && sFotkou.vKvizu && sFotkou.poSmazani === null && sFotkou.zbyva === 1,
        `vlastní otázka s fotkou (${JSON.stringify(sFotkou)})`);
      // Sada otázek souborem (J080): uložení bez fotek, načtení ze souboru přidá otázky, cizí soubor se odmítne.
      const souborem = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const r2 = await import(`/assets/rodice2.js?v=${v}`);
        const sekce = [...document.querySelectorAll('#pas .rodice-sekce')].find((x) => /Vlastní otázky/.test(x.textContent));
        const data = r2.souborOtazek([{ q: 'Otázka?', a: 'Ano', s: ['Ne'], f: 'fx' }]);
        const r = { bezFotky: !('f' in data.otazky[0]) && data.typ === 'globus-otazky',
          cizi: r2.prectiSouborOtazek({ typ: 'neco', otazky: [{ q: 'x', a: 'y', s: ['z'] }] }).length,
          oriznute: r2.prectiSouborOtazek({ typ: 'globus-otazky', otazky: [{ q: 'Q'.repeat(500), a: 'A', s: ['A', 'B', 'C', 'D', 'E'] }] })[0] };
        const pred = r2.vlastniOtazky().length;
        const soubor = new File([JSON.stringify({ typ: 'globus-otazky', verze: 1, otazky: [{ q: 'Hlavní město Itálie?', a: 'Řím', s: ['Milán', 'Neapol'] }, { q: 'Bez odpovědi', a: '', s: ['x'] }] })], 'otazky.json', { type: 'application/json' });
        const dt = new DataTransfer();
        dt.items.add(soubor);
        const vyber = sekce.querySelector('.vlastni-soubor');
        vyber.files = dt.files;
        vyber.dispatchEvent(new Event('change'));
        // Náhled před načtením (K219): otázky se přidají až po „Načíst otázky“.
        for (let i = 0; i < 30 && sekce.querySelector('.vlastni-soubor-nahled')?.hidden !== false; i += 1) await cekej(100);
        r.nahled = /Hlavní město Itálie/.test(sekce.querySelector('.vlastni-soubor-nahled')?.textContent || '') && r2.vlastniOtazky().length === pred;
        sekce.querySelector('.vlastni-soubor-nacist')?.click();
        for (let i = 0; i < 30 && r2.vlastniOtazky().length === pred; i += 1) await cekej(100);
        r.pribylo = r2.vlastniOtazky().length - pred;
        r.hlaska = sekce.querySelector('.vlastni-hromadne-blok:last-of-type .poznamka[aria-live]')?.textContent || '';
        r.seznam = /Hlavní město Itálie/.test(sekce.querySelector('.vlastni-otazky')?.textContent || '');
        // Úklid: přidanou otázku zase smazat.
        [...sekce.querySelectorAll('.vlastni-otazky li')].find((li) => /Hlavní město Itálie/.test(li.textContent))?.querySelector('button')?.click();
        return { ...r, oriznute: r.oriznute ? { q: r.oriznute.q.length, s: r.oriznute.s.length } : null };
      });
      ocekavej(souborem.bezFotky && souborem.cizi === 0 && souborem.oriznute?.q === 400 && souborem.oriznute?.s === 3 && souborem.nahled && souborem.pribylo === 1 && souborem.seznam,
        `sada otázek souborem s náhledem (${JSON.stringify(souborem)})`);
      // Kopírovat a upravit (K224), test z vlastních otázek k tisku i s fotkou (K218), hotové sady otázek do souboru
      // Zvířata světa a Krátká historie států (K220, K230) – soubor se jen zachytí, nestahuje se.
      const vlastni543 = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const r2 = await import(`/assets/rodice2.js?v=${v}`);
        const sekce = [...document.querySelectorAll('#pas .rodice-sekce')].find((x) => /Vlastní otázky/.test(x.textContent));
        const [q, a, sp] = sekce.querySelectorAll('.vlastni-formular input[type=text]');
        const c = document.createElement('canvas');
        c.width = 400; c.height = 300;
        const g = c.getContext('2d');
        g.fillStyle = '#37a'; g.fillRect(0, 0, 400, 300);
        const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
        q.value = 'Kde je tahle modrá fotka?'; a.value = 'U moře'; sp.value = 'V lese, Na poli';
        const dt = new DataTransfer();
        dt.items.add(new File([blob], 'modra.png', { type: 'image/png' }));
        sekce.querySelector('.vlastni-foto-soubor').files = dt.files;
        [...sekce.querySelectorAll('button')].find((b) => /Přidat/.test(b.textContent)).click();
        for (let i = 0; i < 50 && !r2.vlastniOtazky().some((o) => o.f && /modrá fotka/.test(o.q)); i += 1) await cekej(100);
        const li = () => [...sekce.querySelectorAll('.vlastni-otazky li')].find((x) => /modrá fotka/.test(x.textContent));
        li()?.querySelector('.vlastni-kopirovat')?.click();
        const r = { kopie: [q.value, a.value, sp.value].join('|') };
        q.value = ''; a.value = ''; sp.value = '';
        sekce.querySelector('.vlastni-tisk').click();
        for (let i = 0; i < 50 && !window.globus.posledniTestVlastni?.contentDocument?.querySelector('li img.foto'); i += 1) await cekej(100);
        const doc = window.globus.posledniTestVlastni?.contentDocument;
        r.tisk = { foto: /^data:image\//.test(doc?.querySelector('li img.foto')?.getAttribute('src') || ''), otazka: /modrá fotka/.test(doc?.body?.textContent || ''),
          klic: /Klíč správných odpovědí/.test(doc?.body?.textContent || '') };
        window.globus.posledniTestVlastni?.remove();
        li()?.querySelector('button')?.click();
        await cekej(200);
        r.smazano = !r2.vlastniOtazky().some((o) => /modrá fotka/.test(o.q));
        // Hotové sady: odkaz ke stažení se jen zachytí.
        const klik = HTMLAnchorElement.prototype.click;
        const stazene = [];
        HTMLAnchorElement.prototype.click = function () { if (this.download) stazene.push(this.download); else klik.call(this); };
        r.sady = {};
        try {
          for (const b of sekce.querySelectorAll('.vlastni-hotova-sada')) {
            window.globus.posledniSadaOtazek = null;
            b.click();
            for (let i = 0; i < 150 && !window.globus.posledniSadaOtazek; i += 1) await cekej(100);
            const s = window.globus.posledniSadaOtazek;
            const ot = s?.data?.otazky || [];
            r.sady[b.dataset.sada] = { jmeno: s?.jmeno, pocet: ot.length, platne: r2.prectiSouborOtazek(s?.data).length, ruzne: new Set(ot.map((o) => o.q)).size,
              moznosti: ot.every((o) => o.s.length >= 1 && !o.s.includes(o.a)) };
          }
        } finally {
          HTMLAnchorElement.prototype.click = klik;
        }
        r.stazene = stazene;
        return r;
      });
      const sady = vlastni543.sady;
      ocekavej(vlastni543.kopie === 'Kde je tahle modrá fotka?|U moře|V lese, Na poli' && vlastni543.tisk.foto && vlastni543.tisk.otazka && vlastni543.tisk.klic && vlastni543.smazano
        && sady['zvirata-sveta']?.pocet === 30 && sady['zvirata-sveta'].platne === 30 && sady['zvirata-sveta'].ruzne === 30 && sady['zvirata-sveta'].moznosti
        && sady['historie-statu']?.pocet >= 25 && sady['historie-statu'].platne === sady['historie-statu'].pocet && sady['historie-statu'].moznosti
        && vlastni543.stazene.includes('otazky-zvirata-sveta.json') && vlastni543.stazene.includes('otazky-historie-statu.json'),
        `vlastní otázky: kopie, tisk s fotkou a hotové sady (${JSON.stringify(vlastni543)})`);
      // Víc otázek najednou (D081): řádky se středníky i s tabulátory (z tabulky), neúplný řádek se přeskočí.
      const hromadne = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const r2 = await import(`/assets/rodice2.js?v=${v}`);
        return r2.prectiRadkyOtazek('Hlavní město Francie?; Paříž; Řím, Berlín\nNejvyšší hora Česka?\tSněžka\tPraděd\tLysá hora\nneúplný řádek; jen odpověď')
          .map((o) => `${o.q}|${o.a}|${o.s.join(',')}`);
      });
      ocekavej(hromadne.length === 2 && hromadne[0] === 'Hlavní město Francie?|Paříž|Řím,Berlín' && hromadne[1] === 'Nejvyšší hora Česka?|Sněžka|Praděd,Lysá hora',
        `vlastní otázky z textu (${JSON.stringify(hromadne)})`);

      // Doporučení: „Procvičit“ spustí kvíz s chybami.
      await otevriRodice14();
      const procvic = await page.evaluate(async (vyber) => {
        [...document.querySelectorAll('#pas button')].find((b) => /Procvičit/.test(b.textContent)).click();
        await new Promise((ok) => setTimeout(ok, 300));
        const k = window.globus.kviz;
        const v = { otevreny: k.otevreny, tema: k.nastaveni.tema, vyber: k.nastaveni.vyber, pas: document.getElementById('pas').open };
        k.nastaveni.vyber = vyber;
        k.nastaveni.tema = 'staty';
        k.zavri();
        return v;
      }, vyberPred);
      ocekavej(procvic.otevreny && procvic.tema === 'vlajky' && procvic.vyber === 'chyby' && !procvic.pas, `doporučení: procvičit chyby (${JSON.stringify(procvic)})`);
      // Rychlé kvízy, které nešly (K076): v Co dál procvičit nejhorší napřed (pod 70 %), klepnutí kvíz spustí.
      await page.evaluate(() => localStorage.setItem('globus-rychle-vysledky', JSON.stringify({ meny: [2, 10, '2026-12-01', '💰 Měny světa'],
        hory: [9, 10, '2026-12-01', '⛰️ Nejvyšší hory států'], pozdravy: [5, 10, '2026-12-02', '👋 Jak se zdraví ve světě?'] })));
      await otevriRodice14();
      ocekavej(!(await page.locator('#pas').innerText()).includes('Ještě nevyzkoušené'), 'v rodičovském přehledu se nenabízejí nevyzkoušené položky');
      const rychle = await page.evaluate(async () => {
        const b = [...document.querySelectorAll('#pas .rodice-rychly')];
        const r = { klice: b.map((x) => x.dataset.klic), text: b[0]?.textContent };
        window.globus.posledniRychlaSada = null;
        b[0]?.click();
        for (let i = 0; i < 100 && window.globus.posledniRychlaSada?.klic !== 'meny'; i += 1) await new Promise((x) => setTimeout(x, 100));
        r.spusteno = window.globus.posledniRychlaSada?.klic;
        r.pas = document.getElementById('pas').open;
        for (const d of document.querySelectorAll('dialog[open]')) d.close();
        localStorage.removeItem('globus-rychle-vysledky');
        return r;
      });
      ocekavej(rychle.klice.join() === 'meny,pozdravy' && /Měny světa \(2 z\s10\)/.test(rychle.text) && rychle.spusteno === 'meny' && !rychle.pas,
        `doporučení: rychlé kvízy, které nešly (${JSON.stringify(rychle)})`);

      // Odkaz s pokrokem (bez jména) a test k tisku s klíčem.
      await otevriRodice14();
      const sdileni = await page.evaluate(() => {
        [...document.querySelectorAll('#pas button')].find((b) => /Odkaz s\spokrokem/.test(b.textContent)).click();
        [...document.querySelectorAll('#pas button')].find((b) => /Test k\stisku/.test(b.textContent)).click();
        const ram = window.globus.posledniTest;
        const d = ram.contentDocument;
        const v = { odkaz: window.globus.posledniOdkazPokroku, otazky: d.querySelectorAll('body > ol > li').length, klic: !!d.querySelector('.klic') };
        ram.remove();
        // Varianty A a B (J081): dvě části po 12 otázkách, v každé jiné státy, klíč k oběma.
        [...document.querySelectorAll('#pas button')].find((b) => /varianty A\sa\sB/.test(b.textContent)).click();
        const ab = window.globus.posledniTest;
        const casti = [...ab.contentDocument.querySelectorAll('section.varianta')];
        const texty = casti.map((c) => [...c.querySelectorAll('ol > li > p:first-child')].map((p) => p.textContent));
        const staty = texty.map((t) => new Set(t.map((x) => x.replace(/^.*(?:státu|leží) /, '').replace(/\?$/, ''))));
        v.ab = { casti: casti.length, otazek: texty.map((t) => t.length), spolecne: [...(staty[0] || [])].filter((x) => staty[1]?.has(x)).length, klicu: ab.contentDocument.querySelectorAll('.klic ol').length };
        ab.remove();
        return v;
      });
      ocekavej(/\?prehled=/.test(sdileni.odkaz || '') && sdileni.otazky === 12 && sdileni.klic, `odkaz s pokrokem a test k tisku (${sdileni.otazky}, ${sdileni.klic})`);
      ocekavej(sdileni.ab.casti === 2 && sdileni.ab.otazek.join() === '12,12' && sdileni.ab.spolecne === 0 && sdileni.ab.klicu === 2, `test pro třídu ve variantách A a B (${JSON.stringify(sdileni.ab)})`);

      // Záloha do souboru: obsah a obnovení.
      await modul14('rodice2.js');
      const zaloha = await page.evaluate(() => {
        const m = window.__m;
        const z = m.zalohaJson();
        return { klicu: Object.keys(z.data).length, n: m.obnovZalohu(JSON.stringify(z)), aplikace: z.aplikace, cizi: Object.keys(z.data).filter((k) => !k.startsWith('globus-')).length };
      });
      ocekavej(zaloha.klicu > 5 && zaloha.n === zaloha.klicu && zaloha.aplikace === 'atlas-svet-globus' && zaloha.cizi === 0, `záloha do souboru (${JSON.stringify(zaloha)})`);

      // Hodiny: mimo povolenou dobu glóbus odpočívá, rodič odemkne (tady bez PINu).
      await page.evaluate(() => {
        const hod = new Date().getHours();
        localStorage.setItem('globus-hodiny', JSON.stringify({ od: (hod + 2) % 24, do: (hod + 3) % 24 }));
        sessionStorage.removeItem('globus-hodiny-odemceno');
        for (const d of document.querySelectorAll('dialog[open]')) d.close();
        window.globus.hlidejHodiny();
      });
      await page.waitForSelector('dialog#odpocinek[open]', { timeout: 30_000 });
      await page.keyboard.press('Shift'); // opravdová klávesa založí záznam pro Zpět
      await page.evaluate(() => history.back());
      await page.waitForTimeout(600);
      ocekavej(await page.evaluate(() => document.getElementById('odpocinek').open), 'Zpět v prohlížeči okno „Glóbus teď odpočívá“ nezavře');
      const vedleOdpocinku = await page.evaluate(() => {
        const r = document.getElementById('odpocinek').getBoundingClientRect();
        return r.left > 20 ? { x: r.left / 2, y: (r.top + r.bottom) / 2 } : r.top > 20 ? { x: innerWidth / 2, y: r.top / 2 } : null;
      });
      if (vedleOdpocinku) await page.mouse.click(vedleOdpocinku.x, vedleOdpocinku.y);
      ocekavej(vedleOdpocinku && await page.evaluate(() => document.getElementById('odpocinek').open), 'klepnutí vedle okno „Glóbus teď odpočívá“ nezavře');
      await page.evaluate(() => [...document.querySelectorAll('#odpocinek button')].find((b) => /Odemknout/.test(b.textContent)).click());
      await page.waitForSelector('dialog.pin-dialog[open]', { timeout: 30_000 });
      await page.evaluate(() => [...document.querySelectorAll('dialog.pin-dialog button')].find((b) => /Odemknout/.test(b.textContent)).click());
      await cekejNa(page, 'odemčení hodin', () => !document.getElementById('odpocinek').open && sessionStorage.getItem('globus-hodiny-odemceno') === '1');
      await page.evaluate(() => { localStorage.removeItem('globus-hodiny'); sessionStorage.removeItem('globus-hodiny-odemceno'); });

      // Jen učení: hry zmizí z Objevuj, kvíz a škola zůstanou.
      await page.evaluate(() => localStorage.setItem('globus-skryt', JSON.stringify({ hry: true })));
      const uceni = await nazvyDlazdic().then((nazvy) => ({ souboj: nazvy.some((n) => n.startsWith('Souboj o mapu')), raketa: nazvy.some((n) => n.startsWith('Přistaň s raketou')),
        pexeso: nazvy.some((n) => n.startsWith('Pexeso')), kvarteto: nazvy.some((n) => n.startsWith('Kvarteto')),
        kviz: nazvy.some((n) => n.startsWith('Kvíz')), skola: nazvy.some((n) => n.startsWith('Škola')) }));
      // Hledání: schované hry nejdou najít – a výsledek, který zůstal v rejstříku z doby před zámkem, je nespustí.
      const hledaniHer = await page.evaluate(async () => {
        const hl = window.globus.hledani;
        hl.input.value = 'pexeso';
        await hl.hledej();
        const r = { nalezeno: hl.radky.filter((x) => x.e?.druh === 'rezim').map((x) => x.e.akce) };
        hl.onVyber({ druh: 'rezim', akce: 'pexeso', name: 'Pexeso' });
        await new Promise((x) => setTimeout(x, 400));
        Object.assign(r, { hry: !!document.querySelector('#hry[open]'), hlaska: document.getElementById('stav').textContent });
        hl.input.value = '';
        hl.zavri();
        return r;
      });
      await page.evaluate(() => localStorage.removeItem('globus-skryt'));
      ocekavej(!uceni.souboj && !uceni.raketa && !uceni.pexeso && !uceni.kvarteto && uceni.kviz && uceni.skola, `jen učení: bez her (${JSON.stringify(uceni)})`);
      ocekavej(!hledaniHer.nalezeno.some((k) => ['pexeso', 'hry', 'kvarteto'].includes(k)) && !hledaniHer.hry && /rodiče/.test(hledaniHer.hlaska),
        `jen učení: hry ani z hledání (${JSON.stringify(hledaniHer)})`);

      // Start na Česku a karta s pokrokem z odkazu (nové načtení stránky).
      await page.evaluate(() => localStorage.setItem('globus-start', 'cesko'));
      await page.goto(sdileni.odkaz.replace(/^https?:\/\/[^/]+/, ADRESA), OTEVRI);
      await page.waitForFunction(() => window.globus?.map?.isStyleLoaded(), null, { timeout: 90_000 });
      await cekejNa(page, 'karta s pokrokem dítěte', () => /Pokrok dítěte/.test(document.querySelector('#info:not([hidden])')?.textContent || ''), null, 60_000);
      const start = await page.evaluate(() => { const m = window.globus.map; const c = m.getCenter(); return { lng: +c.lng.toFixed(2), lat: +c.lat.toFixed(2), zoom: +m.getZoom().toFixed(1) }; });
      await page.evaluate(() => { localStorage.removeItem('globus-start'); document.querySelector('#info .info-ovladani .zavrit')?.click(); });
      ocekavej(Math.abs(start.lat - 49.8) < 2 && Math.abs(start.lng - 15.45) < 3 && start.zoom > 5, `start na Česku (${JSON.stringify(start)})`);
    }

    krok('třetí stovka G+H: telefon na výšku, popisky tlačítek, všechny tematické mapy, kontrola obsahu, zábava 3, obnova karty po načtení');
    {
      const modul20 = (jmeno) => page.evaluate(async (j) => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        window.__m = await import(`/assets/${j}?v=${v}`);
        return true;
      }, jmeno);
      const zavriVse = () => page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click(); });
      await zavriVse();

      // Kontrola obsahu: souřadnice, otázky a odkazy na státy.
      const obsah = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const imp = (f) => import(`/assets/${f}?v=${v}`);
        const [skola, vypravy, sady2, slovnicek, zabava, zabava3, mistni] = await Promise.all(['skola.js', 'vypravy.js', 'sady2.js', 'slovnicek.js', 'zabava.js', 'zabava3.js', 'mistni-nazvy.js'].map(imp));
        const info = window.globus.kviz.api.info();
        const chyby = [];
        const bod = (b, kde) => { if (!Array.isArray(b) || !(Math.abs(b[0]) <= 180) || !(Math.abs(b[1]) <= 90)) chyby.push(`${kde}: špatná poloha ${JSON.stringify(b)}`); };
        for (const l of skola.LEKCE) {
          if (!l.zastavky.length || l.otazky.length < 3) chyby.push(`lekce ${l.id}: málo obsahu`);
          for (const z of l.zastavky) { if (!z.text || !z.nadpis) chyby.push(`lekce ${l.id}: zastávka bez textu`); if (z.pohled?.center) bod(z.pohled.center, `lekce ${l.id}`); }
          for (const o of l.otazky) if (o.length < 3 || new Set(o.slice(1)).size !== o.length - 1) chyby.push(`lekce ${l.id}: otázka ${o[0]}`);
        }
        for (const x of vypravy.VYPRAVY) {
          if ((x.kroky || []).length < 3) chyby.push(`výprava ${x.id}: málo kroků`);
          for (const k of x.kroky || []) { if (!k.text) chyby.push(`výprava ${x.id}: krok bez textu`); if (k.bod) bod(k.bod, `výprava ${x.id}`); }
        }
        for (const [k, sada] of Object.entries(sady2.SADY2)) for (const b of sada.body) { bod(b[1], `sada ${k}`); if (!b[0] || !b[3]) chyby.push(`sada ${k}: bod bez textu`); }
        for (const p of slovnicek.POJMY) if (p[4]) bod(p[4], `pojem ${p[0]}`);
        for (const [q, , stat] of [...zabava.HADANKY, ...zabava.HADANKY_LEHKE, ...zabava.HADANKY_TEZKE]) {
          if (stat && !info[stat]) chyby.push(`hádanka: neznámý stát ${stat}`);
          if (!/\?$/.test(q)) chyby.push(`hádanka bez otazníku: ${q}`);
        }
        for (const [, b] of zabava.SNIMKY) bod(b, 'satelitní snímek dne');
        if (zabava.SNIMKY.length < 30 || zabava.SNIMKY.some((x) => !x[3] || x[3].length < 20)) chyby.push(`satelitní snímky: ${zabava.SNIMKY.length}, bez popisu ${zabava.SNIMKY.filter((x) => !x[3]).length}`);
        for (const b of zabava.POKLADY) bod(b, 'poklad');
        if (zabava.POKLADY.length !== zabava.NAPOVEDY_POKLADU.length) chyby.push('poklady a nápovědy nesedí');
        for (const [id] of zabava3.OMALOVANKY) if (!info[id]?.iso2) chyby.push(`omalovánka: ${id}`);
        for (const id of Object.keys(mistni.MISTNI)) if (!info[id]) chyby.push(`místní název: ${id}`);
        return chyby;
      });
      ocekavej(obsah.length === 0, `kontrola obsahu: ${obsah.slice(0, 6).join(' ; ')}`);

      // Všechny tematické mapy se přepnou bez chyby a mají vysvětlivky.
      await page.evaluate(() => window.globus.akce.temaMapa());
      const temata = await page.evaluate(async () => {
        const sel = document.getElementById('tema-vyber');
        const bez = [];
        for (const o of [...sel.options].map((x) => x.value)) {
          const leg = document.getElementById('legenda-tema');
          const predtim = leg.firstElementChild;
          sel.value = o;
          sel.dispatchEvent(new Event('change'));
          await new Promise((ok) => setTimeout(ok, 250));
          // Mapy s daty (podnebí, jízda…) se na pomalém stroji načítají déle – počkat na novou legendu (nejvýš 6 s).
          for (let i = 0; i < 46 && o !== 'zadne' && (leg.firstElementChild === predtim || !leg.querySelectorAll('.legenda-trida').length); i += 1) {
            await new Promise((ok) => setTimeout(ok, 125));
          }
          if (o !== 'zadne' && !document.querySelectorAll('#legenda-tema .legenda-trida').length) bez.push(o);
        }
        sel.value = 'zadne';
        sel.dispatchEvent(new Event('change'));
        return { pocet: sel.options.length, bez };
      });
      ocekavej(temata.pocet >= 19 && temata.bez.length === 0, `tematické mapy (${temata.pocet}, bez vysvětlivek: ${temata.bez.join(', ')})`);
      // Lesy (I017): Česko má les asi na 38 % souše – karta státu ukáže třídu 30 až 45 %.
      // Nejdřív zavřít kartu a počkat, až mapa Česko přebarví (data se načítají), pak otevřít kartu Česka znovu.
      const lesyCesko = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click();
        const sel = document.getElementById('tema-vyber');
        sel.value = 'lesy';
        sel.dispatchEvent(new Event('change'));
        const m = window.globus.map;
        for (let i = 0; i < 150 && !m.getFeatureState({ source: 'staty', id: 'CZE' }).tema; i += 1) await cekej(100);
        window.globus.ukazStat('CZE');
        let t = '';
        for (let i = 0; i < 100 && !/🎨 Lesy/.test(t); i += 1) { await cekej(100); t = document.querySelector('#info:not([hidden])')?.textContent || ''; }
        sel.value = 'zadne';
        sel.dispatchEvent(new Event('change'));
        document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click();
        const i = t.indexOf('🎨 Lesy');
        return i < 0 ? `bez řádku: ${t.slice(0, 80)}` : t.slice(i, i + 50);
      });
      ocekavej(/30 až 45\s*%/.test(lesyCesko), `tematická mapa Lesy: Česko (${lesyCesko})`);
      // Obyvatelé v čase (I042): posuvník roku – Nigérie 1960 (45 mil., 20–50) a 2024 (233 mil., 100–300).
      const vCase = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const m = window.globus.map;
        const barva = () => m.getFeatureState({ source: 'staty', id: 'NGA' }).tema;
        const sel = document.getElementById('tema-vyber');
        sel.value = 'obyvatelCas';
        sel.dispatchEvent(new Event('change'));
        for (let i = 0; i < 100 && !document.querySelector('#legenda-tema .tema-rok'); i += 1) await cekej(100);
        const r = { posuvnik: !!document.querySelector('#legenda-tema .tema-rok'), ted: barva() };
        const p = document.querySelector('#legenda-tema .tema-rok');
        p.value = '0';
        p.dispatchEvent(new Event('input'));
        p.dispatchEvent(new Event('change'));
        // Při přebarvení se barvy nejdřív smažou – počkat na novou (jinou než předtím).
        for (let i = 0; i < 100 && (!barva() || barva() === r.ted); i += 1) await cekej(100);
        r.rok1960 = barva();
        r.popis = document.querySelector('#legenda-tema .poznamka')?.textContent.slice(0, 40) || '';
        const p2 = document.querySelector('#legenda-tema .tema-rok');
        p2.value = p2.max;
        p2.dispatchEvent(new Event('change'));
        sel.value = 'zadne';
        sel.dispatchEvent(new Event('change'));
        return r;
      });
      ocekavej(vCase.posuvnik && vCase.ted === '#1d59a8' && vCase.rok1960 === '#5aa3e6' && /1960/.test(vCase.popis), `obyvatelé v čase (${JSON.stringify(vCase)})`);

      // Sporná území a hlavní města (G070, G082): Tchaj-wan má neutrální poznámku, Palau poznámku k Ngerulmudu.
      const sporne = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
        window.globus.ukazStat('TWN');
        for (let i = 0; i < 50 && !document.querySelector('#info:not([hidden]) .poznamka-uzemi'); i++) await cekej(100);
        const tw = document.querySelector('#info .poznamka-uzemi')?.textContent || '';
        window.globus.ukazStat('PLW');
        for (let i = 0; i < 50 && !/Ngerulmud/.test(document.querySelector('#info:not([hidden])')?.textContent || ''); i++) await cekej(100);
        return { tw: /uznává/.test(tw), palau: /Ngerulmud/.test(document.querySelector('#info')?.textContent || '') };
      });
      ocekavej(sporne.tw && sporne.palau, `sporná území a poznámky k hlavním městům (${JSON.stringify(sporne)})`);
      // Popisky tlačítek: každé viditelné tlačítko má text, aria-label nebo title.
      await page.evaluate(() => window.globus.ukazStat('FRA'));
      await page.waitForSelector('#info:not([hidden]) .info-tlacitka', { timeout: 30_000 });
      const bezPopisku = await page.evaluate(() => [...document.querySelectorAll('button, [role="button"]')].filter((b) => b.offsetParent !== null
        && !(b.textContent.trim() || b.getAttribute('aria-label') || b.getAttribute('title') || b.getAttribute('aria-labelledby'))).map((b) => b.className || b.outerHTML.slice(0, 60)));
      ocekavej(bezPopisku.length === 0, `tlačítka bez popisku: ${bezPopisku.slice(0, 5).join(' | ')}`);

      // Pohlednice z karty státu.
      await page.evaluate(() => [...document.querySelectorAll('#info .info-tlacitka button')].find((b) => /Pohlednice/.test(b.textContent)).click());
      await page.waitForSelector('dialog#pohlednice[open]', { timeout: 30_000 });
      await page.evaluate(() => {
        document.querySelector('#pohlednice .pohlednice-motivy [data-motiv="hory"]').click();
        [...document.querySelectorAll('#pohlednice button')].find((b) => /Vytisknout/.test(b.textContent)).click();
      });
      const pohl = await page.evaluate(() => { const r = window.globus.poslednaPohlednice; const t = r?.contentDocument?.body?.textContent || ''; r?.remove(); return t; });
      ocekavej(/Pozdrav z\sPaříž/.test(pohl) && /⛰️/.test(pohl) && /známka/.test(pohl), `pohlednice s motivem a známkou (${pohl.slice(0, 60)})`);
      await zavriVse();

      // Otočení iPadu (B039): karta odrolovaná do půlky zůstane po změně šířky okna zhruba v půlce. Karta je od dávky 552
      // krátká (řádky sbalené) – na výšku by se vešla celá, proto se tu rozbalí všechny řádky (z programu, nezapamatuje se).
      await page.evaluate(() => window.globus.ukazStat('FRA'));
      await page.waitForSelector('#info:not([hidden]) .info-ovladani .zavrit', { timeout: 30_000 });
      await page.evaluate(() => { for (const d of document.querySelectorAll('#info details.karta-oddil')) d.open = true; });
      await page.waitForTimeout(1500);
      const pomerPred = await page.evaluate(() => { const k = document.getElementById('info'); k.scrollTop = (k.scrollHeight - k.clientHeight) / 2; k.dispatchEvent(new Event('scroll')); return k.scrollTop / (k.scrollHeight - k.clientHeight); });
      await page.setViewportSize({ width: 1024, height: 1366 });
      await page.waitForTimeout(500);
      const pomerPo = await page.evaluate(() => { const k = document.getElementById('info'); return k.scrollTop / Math.max(1, k.scrollHeight - k.clientHeight); });
      await page.setViewportSize({ width: 1280, height: 800 });
      await zavriVse();
      ocekavej(Math.abs(pomerPo - pomerPred) < 0.12, `otočení iPadu: karta zůstane na stejném místě (${pomerPred.toFixed(2)} → ${pomerPo.toFixed(2)})`);

      // Telefon na výšku: nic nepřetéká, karta i Objevuj se vejdou.
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(400);
      // Dok otevře Objevuj tam, kde dítě skončilo – pro kontrolu rozměrů zpátky na domov (karty skupin).
      await page.evaluate(() => { const o = window.globus.ovladani; o.zavri(); document.getElementById('objevuj-tlacitko').click(); for (let i = 0; i < 20 && o.stranka !== 'objevuj'; i++) o.zpet(); });
      await page.waitForSelector('#list[data-stranka="objevuj"] .list-karta:visible', { timeout: 30_000 });
      const telefon = await page.evaluate(() => {
        const o = document.getElementById('list').getBoundingClientRect();
        const dok = document.querySelector('.dok').getBoundingClientRect();
        const hlavicka = document.querySelector('.hlavicka').getBoundingClientRect();
        const v = { preteka: document.documentElement.scrollWidth > innerWidth + 1, objevuj: o.left >= -1 && o.right <= innerWidth + 1 && o.bottom <= dok.top + 1 && o.top >= hlavicka.bottom - 1,
          hledat: document.getElementById('hledat').getBoundingClientRect().right <= innerWidth + 1 };
        window.globus.ovladani.zavri();
        window.globus.ukazStat('JPN');
        return v;
      });
      await page.waitForSelector('#info:not([hidden]) .info-ovladani .zavrit', { timeout: 30_000 });
      const kartaTel = await page.evaluate(() => { const z = document.querySelector('#info .info-ovladani .zavrit').getBoundingClientRect(); return z.right <= innerWidth + 1 && z.top >= -1; });
      await zavriVse();
      await page.setViewportSize({ width: 1280, height: 800 });
      ocekavej(!telefon.preteka && telefon.objevuj && telefon.hledat && kartaTel, `telefon na výšku (${JSON.stringify({ ...telefon, kartaTel })})`);
      // Telefon na šířku (B072): karta vpravo přes skoro celou výšku, nepřetéká; levá část glóbu zůstane volná.
      await page.setViewportSize({ width: 844, height: 390 });
      await page.waitForTimeout(400);
      await page.evaluate(() => window.globus.ukazStat('ITA'));
      await page.waitForSelector('#info:not([hidden]) .info-ovladani .zavrit', { timeout: 30_000 });
      const sirka = await page.evaluate(() => {
        const r = document.getElementById('info').getBoundingClientRect();
        const hledaniVolne = document.querySelector('.hlavicka').getBoundingClientRect().right <= r.left;
        return { hledaniVolne, vlevo: Math.round(r.left), vpravo: Math.round(r.right), vyska: Math.round(r.height), sirka: innerWidth, preteka: document.documentElement.scrollWidth > innerWidth + 1 };
      });
      await zavriVse();
      await page.setViewportSize({ width: 1280, height: 800 });
      ocekavej(sirka.hledaniVolne && sirka.vlevo > sirka.sirka / 2 && sirka.vpravo <= sirka.sirka && sirka.vyska > 300 && !sirka.preteka, `telefon na šířku: hledání vlevo, karta vpravo (${JSON.stringify(sirka)})`);

      // Zábava 3.
      await page.evaluate(() => window.globus.akce.vtipDne());
      await cekejNa(page, 'vtip dne', () => (document.querySelector('dialog#vtip-dne[open] .hadanka-otazka')?.textContent || '').length > 10);
      ocekavej(await page.evaluate(() => document.querySelectorAll('#vtip-dne .vtip-archiv li').length === 6 && !!document.querySelector('#vtip-dne .vtip-precist')), 'vtip dne: 🔊 a vtipy z minulých dní');
      await page.evaluate(() => window.globus.akce.samolepky());
      await cekejNa(page, 'samolepky ze Školy', () => document.querySelectorAll('dialog#samolepky[open] .album-vlajka').length >= 30);
      await page.evaluate(() => window.globus.akce.zvireDne());
      await cekejNa(page, 'zvíře dne do sbírky', () => JSON.parse(localStorage.getItem('globus-zvirata-videl') || '[]').length >= 1);
      await cekejNa(page, 'zvíře dne: kde žije, co jí, kolik váží', () => /Zvíře dne: .+ – (žije|jí|váží)/.test(document.getElementById('stav').textContent));
      await page.evaluate(() => window.globus.akce.sbirkaZvirat());
      await cekejNa(page, 'sbírka zvířat', () => document.querySelectorAll('dialog#sbirka-zvirat[open] .sbirka-zvire').length >= 1);
      const sbirka = await page.evaluate(() => {
        const d = document.getElementById('sbirka-zvirat');
        const v = { stitku: d.querySelectorAll('.sbirka-filtr .stitek').length, vse: d.querySelectorAll('.album > *').length, popis: d.querySelector('.dialog-hlava p')?.textContent || '' };
        d.querySelector('.sbirka-filtr .stitek[data-biom="more"]').click();
        const polozky = [...document.querySelectorAll('#sbirka-zvirat .album > *')];
        v.more = [polozky.length, polozky.every((x) => x.dataset.biom === 'more'), document.querySelector('#sbirka-zvirat .sbirka-filtr .stitek[data-biom="more"]').getAttribute('aria-pressed')];
        return v;
      });
      ocekavej(sbirka.stitku >= 8 && sbirka.vse >= 70 && sbirka.vse <= 100 && /z\s\d+ zvířat/.test(sbirka.popis) && sbirka.more[0] >= 5 && sbirka.more[1] && sbirka.more[2] === 'true', `sbírka zvířat po prostředích (${JSON.stringify(sbirka)})`);
      await zavriVse();
      await page.evaluate(() => window.globus.akce.omalovanka());
      await page.waitForSelector('dialog#omalovanka[open] :is(.omalovanka-pruh, .omalovanka-dil)', { timeout: 30_000 });
      const omal = await page.evaluate(() => {
        const o = window.globus.zabava3.omalovanka({ info: window.globus.kviz.api.info(), stat: 'FRA' });
        const pruhy = document.querySelectorAll('#omalovanka .omalovanka-pruh');
        o.barvy.forEach((b, i) => { document.querySelector(`#omalovanka .omalovanka-barva[data-barva="${b}"]`).click(); pruhy[i].click(); });
        [...document.querySelectorAll('#omalovanka button')].find((b) => /Hotovo/.test(b.textContent)).click();
        return window.globus.omalovankaOk;
      });
      ocekavej(omal === true, 'omalovánka vlajek (Francie)');
      // Vlajky s tvary (E031): česká vlajka s klínem – díly se obarví a zkontrolují; každá barva tvarů je v paletě.
      const omalCz = await page.evaluate(() => {
        const m = window.globus.zabava3;
        const o = m.omalovanka({ info: window.globus.kviz.api.info(), stat: 'CZE' });
        const dily = document.querySelectorAll('#omalovanka .omalovanka-dil');
        [...document.querySelectorAll('#omalovanka button')].find((b) => /Hotovo/.test(b.textContent)).click();
        const bile = window.globus.omalovankaOk;
        o.barvy.forEach((b, i) => { document.querySelector(`#omalovanka .omalovanka-barva[data-barva="${b}"]`).click(); dily[i].dispatchEvent(new MouseEvent('click', { bubbles: true })); });
        [...document.querySelectorAll('#omalovanka button')].find((b) => /Hotovo/.test(b.textContent)).click();
        const chybi = m.OMALOVANKY_TVARY.flatMap(([id, , d]) => d.filter(([, b]) => !document.querySelector(`#omalovanka .omalovanka-barva[data-barva="${b}"]`)).map(([, b]) => `${id} ${b}`));
        return { bile, ok: window.globus.omalovankaOk, dilu: dily.length, klin: dily[2]?.getAttribute('fill'), chybi };
      });
      ocekavej(omalCz.bile === false && omalCz.ok === true && omalCz.dilu === 3 && omalCz.klin === '#21468b' && !omalCz.chybi.length,
        `omalovánka: česká vlajka s klínem (${JSON.stringify(omalCz)})`);
      // Omalovánka na papír: 6 prázdných vlajek s názvem státu; barvy si dítě musí pamatovat – jsou jen vzhůru nohama dole.
      await page.evaluate(() => document.querySelector('#omalovanka .omalovanka-tisk').click());
      await cekejNa(page, 'omalovánka k tisku', () => window.globus.poslednaOmalovankaTisk?.contentDocument?.querySelectorAll('.vlajka').length === 6);
      const papir = await page.evaluate(() => {
        const d = window.globus.poslednaOmalovankaTisk.contentDocument;
        const v = { jmena: [...d.querySelectorAll('.jmeno')].map((x) => x.textContent), barvy: d.querySelector('.reseni')?.textContent, podVlajkou: !!d.querySelector('.kus .barvy') };
        window.globus.poslednaOmalovankaTisk.remove();
        return v;
      });
      ocekavej(papir.jmena.length === 6 && papir.jmena.every((j) => j && !/^[A-Z]{3}$/.test(j)) && /(bílá|černá|červená|oranžová|žlutá|zelená|modrá)/.test(papir.barvy || '') && !papir.podVlajkou,
        `omalovánka k tisku (${JSON.stringify(papir)})`);
      await page.evaluate(() => window.globus.akce.koloStesti());
      await page.waitForSelector('dialog#kolo-stesti[open] .kolo-dil', { timeout: 30_000 });
      await page.evaluate(() => [...document.querySelectorAll('#kolo-stesti button')].find((b) => /Zatočit/.test(b.textContent)).click());
      await cekejNa(page, 'kolo štěstí: přelet do státu', () => window.globus.koloCil && /\S/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''));
      await zavriVse();
      // Kolo štěstí „Co budeme hrát?“: pole jsou činnosti a kolo vybranou spustí.
      await page.evaluate(() => window.globus.akce.koloStesti());
      await page.waitForSelector('dialog#kolo-stesti[open] .kolo-druh', { timeout: 30_000 });
      const koloHry = await page.evaluate(() => {
        [...document.querySelectorAll('#kolo-stesti .kolo-druh button')].find((b) => /Co budeme hrát/.test(b.textContent)).click();
        const k = window.globus.posledniKolo;
        const v = { druh: k.druh, ikon: document.querySelectorAll('#kolo-stesti .kolo-ikona').length, cil: k.vyber[k.vysledek] };
        [...document.querySelectorAll('#kolo-stesti button')].find((b) => /Zatočit/.test(b.textContent)).click();
        return v;
      });
      await cekejNa(page, 'kolo štěstí: vybraná hra', (cil) => window.globus.koloAkce === cil && !document.getElementById('kolo-stesti').open, koloHry.cil);
      ocekavej(koloHry.druh === 'akce' && koloHry.ikon === 8, `kolo štěstí: co budeme hrát (${JSON.stringify(koloHry)})`);
      await page.waitForTimeout(800);
      // Vybraná hra může být panel (kvíz, výprava, hry) – zavřít i ten.
      await page.evaluate(() => { const g = window.globus; if (g.kviz?.otevreny) g.kviz.zavri(); if (g.vypravy?.otevrena) g.vypravy.zavri(); g.hry?.zavri?.(); });
      await zavriVse();
      await page.evaluate(() => window.globus.akce.diplomRoku());
      await cekejNa(page, 'diplom Cestovatel roku', () => /Cestovatel roku/.test(window.globus.poslednaDiplomRoku?.contentDocument?.body?.textContent || ''));
      await page.evaluate(() => window.globus.poslednaDiplomRoku.remove());
      await page.evaluate(() => { localStorage.removeItem('globus-poklad'); window.globus.akce.poklad(); });
      await cekejNa(page, 'poklad s nápovědou', () => /Hledej/.test(document.getElementById('stav').textContent));
      await page.keyboard.press('Escape');
      await page.evaluate(() => window.globus.akce.snimekGlobu());
      await cekejNa(page, 'snímek glóbu', () => /Obrázek glóbu je uložený|nepodařilo uložit/.test(document.getElementById('stav').textContent));
      // Obrázek mých států: plochá mapa se zelenými státy, pak zase glóbus.
      await page.evaluate(() => window.globus.akce.obrazekObjevenych());
      await cekejNa(page, 'obrázek mých států', () => /Obrázek mých států je uložený|nepodařilo uložit/.test(document.getElementById('stav').textContent)
        && window.globus.map.getProjection()?.type === 'globe', null, 40_000);

      // Kontrola služeb (jen místní adresa – test nezávisí na internetu) a plynulost v technických údajích.
      await modul20('rodice3.js');
      const sluzby = await page.evaluate(() => window.__m.zkontrolujSluzby([['místní', `${location.origin}/index.html`]]));
      await modul20('rodice-nastroje.js');
      const tech = await page.evaluate(() => window.__m.technickeUdaje());
      ocekavej(sluzby[0]?.ok && /Plynulost: \d+ snímků/.test(tech), `kontrola služeb a plynulost (${JSON.stringify(sluzby)})`);

      // Po novém načtení stránky (třeba když iPad kartu zavře kvůli paměti) se otevře poslední stát; data smazaných profilů se uklidí.
      await page.evaluate(() => {
        sessionStorage.setItem('globus-posledni-karta', JSON.stringify({ id: 'JPN', t: Date.now() }));
        localStorage.setItem('globus-profil:neexistuje', '{}');
      });
      await page.reload(OTEVRI); // goto na stejnou adresu s jiným #pohled= by stránku nenačetl znovu
      await page.waitForFunction(() => window.globus?.map?.isStyleLoaded(), null, { timeout: 90_000 });
      await cekejNa(page, 'obnovená karta Japonska', () => /Japonsko/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''), null, 60_000);
      await cekejNa(page, 'úklid dat smazaného profilu', () => localStorage.getItem('globus-profil:neexistuje') === null, null, 40_000);
      await zavriVse();
    }

    krok('třetí stovka E+F: přístupnost 3, slabiky, písmo, čtecí režim, povely 2, oblíbené, plán, vzkaz, výsledky žáků, statistiky, kalendář, cíl a diplom');
    {
      const modul19 = (jmeno) => page.evaluate(async (j) => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        window.__m = await import(`/assets/${j}?v=${v}`);
        return true;
      }, jmeno);
      const prepni19 = async (popis) => {
        await page.evaluate(() => { if (!document.getElementById('napoveda').open) window.globus.akce.napoveda(); });
        await page.waitForSelector('dialog#napoveda[open] .napoveda-prepinac', { timeout: 30_000 });
        await page.evaluate((p) => [...document.querySelectorAll('#napoveda .napoveda-prepinac')].find((l) => l.textContent.includes(p)).querySelector('input').click(), popis);
      };
      await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click(); });

      // Slabiky (čistá funkce).
      await modul19('pristupnost.js');
      const slab = await page.evaluate(() => ['Praha', 'Brno', 'hlavní', 'Austrálie', 'Vltava', 'Česko', 'kaňon'].map((w) => window.__m.slabiky(w).join('-')).join(' '));
      ocekavej(slab === 'Pra-ha Br-no hlav-ní Aus-trá-li-e Vl-ta-va Čes-ko ka-ňon', `slabiky (${slab})`);

      // Volby přístupnosti 3.
      const VOLBY3 = ['Písmo pro snazší čtení', 'Výrazný rámeček', 'Klidný režim', 'Tlačítka pro posun glóbu', 'Bez náhodného otáčení'];
      for (const v of VOLBY3) await prepni19(v);
      const p3 = await page.evaluate(async () => {
        const m = window.globus.map;
        const pred = m.getCenter().lng;
        document.querySelector('#posun-sipky [aria-label="Posunout doprava"]').click();
        await new Promise((ok) => setTimeout(ok, 500));
        const tridy = ['p-dyslexie', 'p-ramecek', 'p-klid', 'p-sipky', 'p-bezGest'].filter((t) => document.body.classList.contains(t)).length;
        return { tridy, posun: Math.abs(m.getCenter().lng - pred) > 0.1, dvojklik: m.doubleClickZoom.isEnabled(), otaceni: m.dragRotate.isEnabled() };
      });
      for (const v of VOLBY3) await prepni19(v);
      const p3po = await page.evaluate(() => ({ sipky: !!document.getElementById('posun-sipky'), dvojklik: window.globus.map.doubleClickZoom.isEnabled() }));
      ocekavej(p3.tridy === 5 && p3.posun && !p3.dvojklik && !p3.otaceni && !p3po.sipky && p3po.dvojklik, `přístupnost 3 (${JSON.stringify({ ...p3, po: p3po })})`);

      // Velká tlačítka i v oknech: možnost kvízu je s volbou vyšší než 50 px.
      const velka = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/kvizy3.js?v=${v}`);
        for (const d of document.querySelectorAll('dialog[open]')) d.close();
        const pred = document.body.classList.contains('p-velkaTlacitka');
        document.body.classList.add('p-velkaTlacitka');
        m.hrajSadu('Test tlačítek', [{ q: 'Test?', a: 'Ano', moznosti: ['Ano', 'Ne'] }]);
        const vyska = document.querySelector('#kvizy3 .kviz-moznost')?.getBoundingClientRect().height || 0;
        if (!pred) document.body.classList.remove('p-velkaTlacitka');
        document.getElementById('kvizy3')?.close();
        return Math.round(vyska);
      });
      ocekavej(velka >= 50, `velká tlačítka i v kvízu (${velka} px)`);
      // Po slabikách i v rychlém kvízu (otázka se rozdělí, tlačítka možností ne).
      await prepni19('po slabikách');
      await page.evaluate(async () => {
        for (const d of document.querySelectorAll('dialog[open]')) d.close();
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/kvizy3.js?v=${v}`);
        m.hrajSadu('Test slabik', [{ q: 'Jak se jmenuje hlavní město?', a: 'Praha', moznosti: ['Praha', 'Brno'] }]);
      });
      await cekejNa(page, 'otázka kvízu po slabikách', () => /·/.test(document.querySelector('#kvizy3 .kvizy3-otazka')?.textContent || ''), null, 10_000).catch(() => null);
      const slabikyKviz = await page.evaluate(() => {
        const r = { otazka: document.querySelector('#kvizy3 .kvizy3-otazka')?.textContent || '', moznost: document.querySelector('#kvizy3 .kviz-moznost')?.textContent || '' };
        document.getElementById('kvizy3')?.close();
        return r;
      });
      await prepni19('po slabikách');
      ocekavej(/jme·nu·je/.test(slabikyKviz.otazka) && !/·/.test(slabikyKviz.moznost), `po slabikách i v kvízu (${JSON.stringify(slabikyKviz)})`);
      // Tisk podle přístupnosti: s VELKÝMI PÍSMENY dostane vytištěný list styl s velkými písmeny.
      const tiskVelka = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/tisk-kraje.js?v=${v}`);
        const pred = document.body.classList.contains('velka-pismena');
        document.body.classList.add('velka-pismena');
        const ram = m.tiskniHtml('<!doctype html><html><head><title>t</title></head><body><p>test</p></body></html>');
        await new Promise((ok) => setTimeout(ok, 100));
        const css = ram.contentDocument?.querySelector('style.tisk-pristupnost')?.textContent || '';
        if (!pred) document.body.classList.remove('velka-pismena');
        ram.remove();
        return css;
      });
      ocekavej(/uppercase/.test(tiskVelka), `tisk s velkými písmeny (${tiskVelka.slice(0, 60)})`);
      // Hledání: čtečka oznámí počet výsledků (až po chvilce bez psaní).
      await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); });
      await page.focus('#hledat');
      await page.keyboard.type('francie', { delay: 30 });
      await cekejNa(page, 'oznámení počtu výsledků hledání', () => /Nalezen/.test(window.globus.posledniOhlasHledani || ''), null, 15_000);
      await page.evaluate(() => { const i = document.getElementById('hledat'); i.value = ''; i.dispatchEvent(new Event('input')); i.blur(); });
      await page.evaluate(() => { if (!document.getElementById('napoveda').open) window.globus.akce.napoveda(); });
      await page.waitForSelector('dialog#napoveda[open] .napoveda-hlasitost input', { timeout: 30_000 });
      // Hlasitost zvuků zvlášť od čtení: posuvník uloží hodnotu (a pak se vrátí).
      const hlasitost = await page.evaluate(() => {
        const r = [...document.querySelectorAll('#napoveda .napoveda-hlasitost input')].find((x) => /zvukových/.test(x.getAttribute('aria-label')));
        const pred = localStorage.getItem('globus-hlasitost-efektu');
        r.value = '0.3';
        r.dispatchEvent(new Event('change'));
        const ulozeno = localStorage.getItem('globus-hlasitost-efektu');
        if (pred === null) localStorage.removeItem('globus-hlasitost-efektu'); else localStorage.setItem('globus-hlasitost-efektu', pred);
        return { ulozeno, posuvniku: document.querySelectorAll('#napoveda .napoveda-hlasitost input').length };
      });
      ocekavej(hlasitost.ulozeno === '0.3' && hlasitost.posuvniku >= 1, `hlasitost zvuků (${JSON.stringify(hlasitost)})`);
      // Posuvník velikosti písma – zvětší i popisky na mapě (čísla i výrazy s přiblížením), pak zase zpět.
      const pismo = await page.evaluate(() => {
        const r = document.querySelector('#napoveda .napoveda-posuvnik input[type=range]');
        r.value = '1.4';
        r.dispatchEvent(new Event('input'));
        return getComputedStyle(document.documentElement).getPropertyValue('--pismo').trim();
      });
      await cekejNa(page, 'větší popisky na mapě', () => window.globus.map.getLayoutProperty('cz-mesta-popisky', 'text-size') === 17.5, null, 15_000);
      const popiskyMapy = await page.evaluate(() => ({
        staty: JSON.stringify(window.globus.map.getLayoutProperty('staty-popisky-1', 'text-size')),
        mesta: JSON.stringify(window.globus.map.getLayoutProperty('mesta-popisky', 'text-size')),
      }));
      await page.evaluate(() => {
        const r = document.querySelector('#napoveda .napoveda-posuvnik input[type=range]');
        r.value = '1';
        r.dispatchEvent(new Event('input'));
        localStorage.removeItem('globus-pismo-velikost');
        document.documentElement.style.removeProperty('--pismo');
        document.getElementById('napoveda').close();
      });
      await cekejNa(page, 'popisky na mapě zpět', () => window.globus.map.getLayoutProperty('cz-mesta-popisky', 'text-size') === 12.5, null, 15_000);
      ocekavej(pismo === '1.4' && popiskyMapy.staty.includes('["*",["case"') && popiskyMapy.mesta === '["interpolate",["linear"],["zoom"],4,14.7,9,18.9]',
        `posuvník velikosti písma i popisky na mapě (${pismo} ${JSON.stringify(popiskyMapy)})`);

      // Karta Francie: po slabikách, čtecí režim, oblíbené.
      await prepni19('po slabikách');
      await page.evaluate(() => { document.getElementById('napoveda').close(); localStorage.removeItem('globus-oblibene'); window.globus.ukazStat('FRA'); });
      await cekejNa(page, 'karta po slabikách', () => [...document.querySelectorAll('#info p, #info dd')].some((p) => p.textContent.includes('·')));
      await prepni19('po slabikách');
      await page.evaluate(() => document.getElementById('napoveda').close());
      await page.evaluate(() => document.querySelector('#info .karta-cteni').click());
      const cteni = await page.evaluate(() => { const d = document.getElementById('cteci-rezim'); const v = { open: d.open, francie: /Francie/.test(d.textContent), tlacitek: d.querySelectorAll('.cteci-text button').length }; d.close(); return v; });
      ocekavej(cteni.open && cteni.francie && cteni.tlacitek === 0, `čtecí režim karty (${JSON.stringify(cteni)})`);
      await page.evaluate(() => document.querySelector('#info .oblibeny-tlacitko').click());
      await page.evaluate(() => window.globus.akce.oblibeneStaty());
      await cekejNa(page, 'oblíbené státy', () => /Francie/.test(document.querySelector('#oblibene-staty')?.textContent || '') && JSON.parse(localStorage.getItem('globus-oblibene') || '[]').includes('FRA'));
      await page.evaluate(() => { document.getElementById('oblibene-staty').close(); localStorage.removeItem('globus-oblibene'); document.querySelector('#info .info-ovladani .zavrit')?.click(); });

      // Hlasové povely 2.
      await page.evaluate(() => window.globus.povel('kvíz vlajky'));
      await cekejNa(page, 'povel „kvíz vlajky“', () => window.globus.kviz.otevreny && window.globus.kviz.nastaveni.tema === 'vlajky');
      await page.evaluate(() => { window.globus.kviz.zavri(); window.globus.kviz.nastaveni.tema = 'staty'; window.globus.povel('kolik je hodin v Japonsku'); });
      await cekejNa(page, 'povel „kolik je hodin v Japonsku“', () => window.globus.posledniCas?.id === 'JPN' && /Japonsko: teď je tam/.test(document.getElementById('stav').textContent));
      await page.evaluate(() => window.globus.povel('ukaž Afriku'));
      await page.waitForTimeout(400);
      await cekejNaKlid(page);
      const afrika = await page.evaluate(() => { const c = window.globus.map.getCenter(); return [Math.round(c.lng), Math.round(c.lat)]; });
      ocekavej(Math.abs(afrika[0] - 20) < 6 && Math.abs(afrika[1] - 2) < 6, `povel „ukaž Afriku“ (${afrika})`);

      // Pro rodiče 3.
      await modul19('rodice-zaklad.js');
      await page.evaluate(() => {
        window.__m.ulozZamek({});
        localStorage.setItem('globus-cile', JSON.stringify({ staty: 1 }));
        localStorage.removeItem('globus-cile-splneno');
        window.__m.zapisAktivitu('staty', 2);
        window.__m.zapisAktivitu('minuty', 15);
      });
      await objevuj('Cestovatelský pas');
      await page.waitForSelector('dialog#pas[open]', { timeout: 30_000 });
      await page.evaluate(() => [...document.querySelectorAll('#pas button')].find((b) => /Pro rodiče/.test(b.textContent))?.click());
      await cekejNa(page, 'Pro rodiče 3: sekce', () => document.querySelector('#pas .plan-tydne') && document.querySelector('#pas .kalendar-aktivity'), null, 15_000);
      const r3 = await page.evaluate(() => {
        const t = document.getElementById('pas').textContent;
        return ['Plán na týden', 'Vzkaz pro dítě', 'Kvízy podle témat', 'Aktivita za posledních', 'Výsledky žáků', 'Týdenní cíl je splněný'].filter((x) => !t.includes(x));
      });
      ocekavej(r3.length === 0, `Pro rodiče 3 – chybí: ${r3.join(', ')}`);
      // Plán na dnešek → Dnešní plán spustí kvíz vlajek.
      await page.evaluate(() => {
        const sel = document.querySelector(`#pas .plan-tydne select[data-den="${new Date().getDay()}"]`);
        sel.value = 'vlajky';
        sel.dispatchEvent(new Event('change'));
      });
      // Vzkaz.
      await page.evaluate(() => {
        const sekce = [...document.querySelectorAll('#pas .rodice-sekce')].find((x) => /Vzkaz pro dítě/.test(x.textContent));
        sekce.querySelector('input').value = 'Testovací vzkaz 🌍';
        [...sekce.querySelectorAll('button')].find((b) => /Uložit/.test(b.textContent)).click();
      });
      // Výsledky žáků z odkazů.
      await modul19('rodice-nastroje.js');
      const zaci = await page.evaluate(() => {
        const odkazy = [window.__m.odkazVysledku({ nazev: 'Evropa', body: 8, z: 10, chyby: ['Lotyšsko'], jmeno: 'Ema' }), window.__m.odkazVysledku({ nazev: 'Evropa', body: 10, z: 10, chyby: [], jmeno: 'Jan' })];
        const sekce = [...document.querySelectorAll('#pas .rodice-sekce')].find((x) => /Výsledky žáků/.test(x.textContent));
        sekce.querySelector('textarea').value = `${odkazy[0]}\n${odkazy[1]}\nnesmysl`;
        [...sekce.querySelectorAll('button')].find((b) => /Ukázat tabulku/.test(b.textContent)).click();
        return { pocet: window.globus.vysledkyZaku, prvni: sekce.querySelector('tbody tr td')?.textContent, souhrn: sekce.querySelector('.vysledky-souhrn')?.textContent || '',
          csv: !!sekce.querySelector('.vysledky-csv') };
      });
      ocekavej(zaci.pocet === 2 && zaci.prvni === 'Jan' && /Průměr třídy: 90\s%/.test(zaci.souhrn) && /Lotyšsko \(1×\)/.test(zaci.souhrn) && zaci.csv, `výsledky žáků (${JSON.stringify(zaci)})`);
      // Tabulka třídy (K216, K217): filtr podle úkolu, řazení podle jména, tisk na A4 na šířku.
      const trida = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const n = window.__m;
        const odkazy = [n.odkazVysledku({ nazev: 'Evropa', body: 8, z: 10, chyby: ['Lotyšsko'], jmeno: 'Ema' }), n.odkazVysledku({ nazev: 'Evropa', body: 10, z: 10, chyby: [], jmeno: 'Jan' }),
          n.odkazVysledku({ nazev: 'Asie', body: 5, z: 10, chyby: ['Laos'], jmeno: 'Bára' })];
        const sekce = [...document.querySelectorAll('#pas .rodice-sekce')].find((x) => /Výsledky žáků/.test(x.textContent));
        sekce.querySelector('textarea').value = odkazy.join('\n');
        [...sekce.querySelectorAll('button')].find((b) => /Ukázat tabulku/.test(b.textContent)).click();
        const jmena = () => [...sekce.querySelectorAll('tbody tr')].map((tr) => tr.querySelector('td').textContent);
        const zmen = (sel, hodnota) => { const s = sekce.querySelector(sel); s.value = hodnota; s.dispatchEvent(new Event('change')); };
        const r = { vse: jmena(), ukoly: [...sekce.querySelectorAll('.vysledky-ukol option')].map((o) => o.value), ovladani: sekce.querySelector('.vysledky-ovladani')?.hidden === false };
        zmen('.vysledky-ukol', 'Evropa');
        r.evropa = jmena();
        r.souhrn = sekce.querySelector('.vysledky-souhrn')?.textContent;
        zmen('.vysledky-ukol', '');
        zmen('.vysledky-razeni', 'jmeno');
        r.podleJmena = jmena();
        r.popisky = [...sekce.querySelectorAll('tbody tr:first-child td')].map((td) => td.dataset.popis).join(',');
        sekce.querySelector('.vysledky-tisk').click();
        for (let i = 0; i < 50 && !window.globus.posledniTiskTridy?.contentDocument?.querySelector('tbody tr'); i += 1) await cekej(100);
        const doc = window.globus.posledniTiskTridy?.contentDocument;
        r.tisk = { radku: doc?.querySelectorAll('tbody tr').length, nasirku: /size:A4 landscape/.test(doc?.querySelector('style')?.textContent || ''), prvni: doc?.querySelector('tbody td')?.textContent };
        window.globus.posledniTiskTridy?.remove();
        return r;
      });
      ocekavej(trida.vse.join() === 'Jan,Ema,Bára' && trida.ukoly.join() === ',Asie,Evropa' && trida.ovladani && trida.evropa.join() === 'Jan,Ema' && /Průměr třídy: 90\s%/.test(trida.souhrn || '')
        && trida.podleJmena.join() === 'Bára,Ema,Jan' && trida.popisky === 'Žák,Úkol,Body,Chyby,Den' && trida.tisk.radku === 3 && trida.tisk.nasirku && trida.tisk.prvni === 'Bára',
        `tabulka třídy: filtr, řazení a tisk (${JSON.stringify(trida)})`);
      // Na telefonu karty místo tabulky (K251).
      const velikostOkna = page.viewportSize();
      await page.setViewportSize({ width: 390, height: 800 });
      const naTelefonu = await page.evaluate(() => {
        const sekce = [...document.querySelectorAll('#pas .rodice-sekce')].find((x) => /Výsledky žáků/.test(x.textContent));
        const td = sekce.querySelector('tbody tr td');
        return { radek: getComputedStyle(sekce.querySelector('tbody tr')).display, hlava: getComputedStyle(sekce.querySelector('thead')).display, popis: getComputedStyle(td, '::before').content };
      });
      await page.setViewportSize(velikostOkna);
      ocekavej(naTelefonu.radek === 'block' && naTelefonu.hlava === 'none' && /Žák/.test(naTelefonu.popis), `tabulka třídy na telefonu jako karty (${JSON.stringify(naTelefonu)})`);
      // Tabulka třídy do CSV (J018): hlavička, středníky, úspěšnost v procentech, text se středníkem v uvozovkách.
      const csvTridy = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const r3 = await import(`/assets/rodice3.js?v=${v}`);
        return r3.csvVysledku([{ j: 'Ema', n: 'Evropa; hlavní města', b: 8, z: 10, c: ['Lotyšsko'], d: '2026-12-01' }]).split('\n');
      });
      ocekavej(/^\ufeffžák;úkol;body/.test(csvTridy[0]) && csvTridy[1] === 'Ema;"Evropa; hlavní města";8;10;80 %;Lotyšsko;2026-12-01', `tabulka třídy do CSV (${JSON.stringify(csvTridy)})`);
      // Diplom za splněný cíl.
      await page.evaluate(() => [...document.querySelectorAll('#pas button')].find((b) => /Vytisknout diplom/.test(b.textContent)).click());
      await cekejNa(page, 'diplom za cíl', () => window.globus.posledniDiplom?.contentDocument?.body?.textContent.includes('Diplom'));
      await page.evaluate(() => { window.globus.posledniDiplom.remove(); document.getElementById('pas').close(); });
      await page.evaluate(() => window.globus.akce.planDne());
      await cekejNa(page, 'Dnešní plán: kvíz vlajek', () => window.globus.kviz.otevreny && window.globus.kviz.nastaveni.tema === 'vlajky');
      await page.evaluate(() => { window.globus.kviz.zavri(); window.globus.kviz.nastaveni.tema = 'staty'; });
      await modul19('rodice3.js');
      const r3m = await page.evaluate(() => ({ vzkaz: window.__m.vzkazKZobrazeni(), znovu: window.__m.vzkazKZobrazeni(), csv: window.__m.csvAktivity().slice(0, 20) }));
      ocekavej(r3m.vzkaz === 'Testovací vzkaz 🌍' && r3m.znovu === null && r3m.csv === '﻿datum;minuty;otazky', `vzkaz jednou a CSV (${JSON.stringify(r3m)})`);
      // Vzkaz hlasem (J017): nahrávka v zařízení → oznámení s přehráním (textový vzkaz se zvlášť neukáže), po přehrání přečteno;
      // v sekci rodičů přehrávač a Smazat nahrávku.
      const hlasVz = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const m = window.__m;
        await m.ulozHlas(new Blob([new Uint8Array(64)], { type: 'audio/webm' }));
        localStorage.setItem('globus-vzkaz', JSON.stringify({ text: 'Ahoj z práce', hlas: true, precteno: false }));
        const r = { textovy: m.vzkazKZobrazeni() };
        const hv = await m.hlasovyVzkaz();
        r.text = hv?.text;
        r.prehraj = typeof hv?.prehraj;
        hv?.prehraj();
        r.precteno = JSON.parse(localStorage.getItem('globus-vzkaz')).precteno;
        r.znovu = await m.hlasovyVzkaz();
        const sekce = m.sekceVzkaz();
        document.body.append(sekce);
        for (let i = 0; i < 20 && sekce.querySelector('audio.vzkaz-prehravac').hidden; i += 1) await cekej(100);
        r.prehravac = !sekce.querySelector('audio.vzkaz-prehravac').hidden;
        r.nahrat = sekce.querySelector('.vzkaz-nahrat')?.textContent;
        sekce.querySelector('.vzkaz-smazat').click();
        await cekej(300);
        r.poSmazani = await m.nactiHlas();
        r.stav = JSON.parse(localStorage.getItem('globus-vzkaz') || '{}');
        sekce.remove();
        localStorage.removeItem('globus-vzkaz');
        return r;
      });
      // Odpověď dítěte hlasem (K222): okno vzkazu s 🎙️, při nahrávání ukazatel hlasitosti (K247), odpověď se uloží
      // a rodiče ji v sekci vzkazu uvidí a smažou. Mikrofon i nahrávání jsou podvržené (nic se nenahrává ani nehraje).
      const odpovedDitete = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const m = window.__m;
        const ac = new AudioContext();
        const osc = ac.createOscillator();
        const cil = ac.createMediaStreamDestination();
        osc.connect(cil);
        osc.start();
        const Puvodni = window.MediaRecorder;
        window.MediaRecorder = class {
          constructor() { this.state = 'inactive'; this.mimeType = 'audio/webm'; }
          static isTypeSupported(t) { return t === 'audio/webm'; }
          start() { this.state = 'recording'; }
          stop() { this.state = 'inactive'; this.ondataavailable?.({ data: new Blob([new Uint8Array(48)], { type: 'audio/webm' }) }); this.onstop?.(); }
        };
        navigator.mediaDevices.getUserMedia = async () => cil.stream;
        const r = {};
        try {
          const d = m.oknoVzkazu({ text: 'Ahoj z práce' });
          r.text = d.querySelector('.vzkaz-text')?.textContent;
          const tl = d.querySelector('.vzkaz-odpovedet');
          tl.click();
          for (let i = 0; i < 30 && d.querySelector('.nahravani-hlasitost')?.hidden !== false; i += 1) await cekej(100);
          r.ukazatel = d.querySelector('.nahravani-hlasitost')?.hidden === false && d.querySelector('.nahravani-hlasitost')?.getAttribute('role') === 'meter';
          r.behem = tl.textContent;
          await cekej(300);
          tl.click();
          for (let i = 0; i < 50 && !JSON.parse(localStorage.getItem('globus-vzkaz') || '{}').odpoved; i += 1) await cekej(100);
          r.ulozeno = !!(await m.nactiOdpoved());
          r.poNahrani = d.querySelector('.nahravani-hlasitost')?.hidden === true;
          r.stav = d.querySelector('.vzkaz-odpoved-stav')?.textContent;
          d.close();
          const sekce = m.sekceVzkaz();
          document.body.append(sekce);
          for (let i = 0; i < 30 && sekce.querySelector('.vzkaz-odpoved')?.hidden !== false; i += 1) await cekej(100);
          r.rodice = sekce.querySelector('.vzkaz-odpoved')?.hidden === false && /nová odpověď/.test(sekce.querySelector('h3')?.textContent || '');
          sekce.querySelector('.vzkaz-odpoved-smazat').click();
          await cekej(300);
          r.smazano = (await m.nactiOdpoved()) === null && !JSON.parse(localStorage.getItem('globus-vzkaz') || '{}').odpoved;
          sekce.remove();
        } finally {
          window.MediaRecorder = Puvodni;
          delete navigator.mediaDevices.getUserMedia;
          osc.stop();
          ac.close();
          localStorage.removeItem('globus-vzkaz');
        }
        return r;
      });
      ocekavej(/^Ahoj z\spráce$/.test(odpovedDitete.text || '') && odpovedDitete.ukazatel && /Hotovo/.test(odpovedDitete.behem || '') && odpovedDitete.ulozeno && odpovedDitete.poNahrani
        && /uložená/.test(odpovedDitete.stav || '') && odpovedDitete.rodice && odpovedDitete.smazano, `odpověď dítěte hlasem (${JSON.stringify(odpovedDitete)})`);
      ocekavej(hlasVz.textovy === null && hlasVz.text === 'Ahoj z práce' && hlasVz.prehraj === 'function' && hlasVz.precteno === true && hlasVz.znovu === null
        && hlasVz.prehravac && /Nahrát znovu/.test(hlasVz.nahrat) && hlasVz.poSmazani === null && !hlasVz.stav.hlas && hlasVz.stav.text === 'Ahoj z práce', `vzkaz hlasem (${JSON.stringify(hlasVz)})`);
      await page.evaluate(() => window.globus.kontrolaCilu());
      await cekejNa(page, 'oslava splněného cíle', () => /Splnil\(a\) jsi týdenní cíl/.test(document.getElementById('oznameni').textContent));
      await page.evaluate(() => window.globus.akce.mujPrehled());
      await cekejNa(page, 'můj přehled', () => document.querySelector('dialog#prehled-cteni[open] .kalendar-aktivity'));
      await page.evaluate(() => window.globus.akce.navodRodice());
      await cekejNa(page, 'návod pro rodiče s tipy', () => document.querySelectorAll('dialog#navod-rodice[open] .deti-karta:not(.navod-tip)').length === 11
        && document.querySelectorAll('dialog#navod-rodice .navod-tip').length === 10);
      await page.evaluate(() => window.globus.akce.zdroje());
      await cekejNa(page, 'zdroje a licence', () => document.querySelectorAll('dialog#zdroje-licence[open] dt').length >= 8
        && /Děkujeme všem/.test(document.querySelector('dialog#zdroje-licence .zdroje-dik')?.textContent || ''));
      await page.evaluate(() => {
        for (const d of document.querySelectorAll('dialog[open]')) d.close();
        for (const k of ['globus-cile', 'globus-plan', 'globus-vzkaz', 'globus-cile-splneno']) localStorage.removeItem(k);
      });
    }

    krok('přístupnost: každé tlačítko a pole má název pro čtečku obrazovky');
    {
      // Jako kontrola přístupnosti (A083), jen bez cizích služeb: viditelná tlačítka, odkazy a pole musí mít název
      // (text bez částí schovaných před čtečkou, aria-label, popisek pole, title nebo obrázek s alt).
      const bezNazvu = (koren) => page.evaluate((sel) => {
        const maNazev = (el) => {
          if (el.getAttribute('aria-label')?.trim() || el.title?.trim()) return true;
          const lb = el.getAttribute('aria-labelledby');
          if (lb && lb.split(/\s+/).some((id) => document.getElementById(id)?.textContent.trim())) return true;
          if (el.labels && [...el.labels].some((l) => l.textContent.trim())) return true;
          if (['submit', 'button', 'reset'].includes(el.type) && el.tagName === 'INPUT' && el.value?.trim()) return true;
          const kopie = el.cloneNode(true);
          for (const x of kopie.querySelectorAll('[aria-hidden="true"]')) x.remove();
          return !!kopie.textContent.trim() || !!kopie.querySelector('img[alt]:not([alt=""]), svg[aria-label]');
        };
        const prvky = document.querySelectorAll(['button', '[role="button"]', 'a[href]', 'input:not([type="hidden"])', 'select', 'textarea'].map((t) => `${sel} ${t}`).join(','));
        return [...prvky].filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[aria-hidden="true"], [hidden], .maplibregl-ctrl-attrib'))
          .filter((el) => !maNazev(el)).map((el) => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${[...el.classList].map((c) => `.${c}`).join('')}`).slice(0, 12);
      }, koren);
      const cekej = (ms) => page.waitForTimeout(ms);
      const chybi = {};
      chybi.hlavni = await bezNazvu('body');
      await page.evaluate(() => window.globus.akce.objevuj());
      await cekejNa(page, 'Objevuj', () => document.querySelectorAll('#list:not([hidden]) button').length > 10);
      chybi.objevuj = await bezNazvu('#list');
      await page.evaluate(() => window.globus.ovladani.otevri('skupina:kvizy'));
      chybi.kvizy = await bezNazvu('#list');
      await page.evaluate(() => window.globus.ovladani.zavri());
      await page.evaluate(() => window.globus.akce.napoveda());
      await cekejNa(page, 'nápověda', () => document.querySelectorAll('dialog#napoveda[open] .napoveda-polozka').length > 10);
      chybi.napoveda = await bezNazvu('dialog#napoveda');
      await page.evaluate(() => document.getElementById('napoveda').close());
      await page.evaluate(() => window.globus.ukazStat('CZE'));
      await cekejNa(page, 'karta Česka', () => /Česko/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''));
      await cekej(800);
      chybi.karta = await bezNazvu('#info');
      await page.evaluate(() => document.querySelector('#info .info-ovladani .zavrit, #info .zavrit')?.click());
      await page.evaluate(() => window.globus.akce.vrstvy());
      await cekej(400);
      chybi.vrstvy = await bezNazvu('#vrstvy, #panel-vrstvy, .panel-vrstvy');
      await page.evaluate(() => window.globus.kviz.otevri());
      await cekejNa(page, 'nastavení kvízu', () => document.querySelectorAll('#kviz .kviz-volba').length > 10);
      chybi.kviz = await bezNazvu('#kviz');
      await page.evaluate(() => window.globus.kviz.zavri());
      const vse = Object.entries(chybi).filter(([, v]) => v.length);
      ocekavej(!vse.length, `tlačítka a pole bez názvu pro čtečku: ${JSON.stringify(Object.fromEntries(vse))}`);
      await cekejNaKlid(page);
      // Sevření prsty (B006): klepnutí hned po dotyku dvěma prsty kartu neotevře, o chvíli později už ano.
      const sevreni = await page.evaluate(async () => {
        const m = window.globus.map;
        const c = m.getCanvasContainer();
        document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click();
        m.jumpTo({ center: [2.3, 46.6], zoom: 4 });
        await new Promise((ok) => m.once('idle', ok));
        const t = (id, x) => new Touch({ identifier: id, target: c, clientX: x, clientY: 300 });
        c.dispatchEvent(new TouchEvent('touchstart', { touches: [t(1, 300), t(2, 400)], targetTouches: [t(1, 300), t(2, 400)], changedTouches: [t(1, 300), t(2, 400)], bubbles: true }));
        // Gesto hned ukončit (prsty zvednuté) – jinak by mapa čekala na jeho konec a nereagovala třeba na šipky.
        c.dispatchEvent(new TouchEvent('touchend', { touches: [], targetTouches: [], changedTouches: [t(1, 300), t(2, 400)], bubbles: true }));
        const p = m.project([2.3, 46.6]);
        m.fire('click', { point: p, lngLat: m.unproject(p), originalEvent: {} });
        await new Promise((ok) => setTimeout(ok, 300));
        const hned = !document.querySelector('#info:not([hidden])');
        await new Promise((ok) => setTimeout(ok, 400));
        m.fire('click', { point: p, lngLat: m.unproject(p), originalEvent: {} });
        for (let i = 0; i < 30 && !document.querySelector('#info:not([hidden])'); i += 1) await new Promise((ok) => setTimeout(ok, 100));
        const pozdeji = !!document.querySelector('#info:not([hidden])');
        document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click();
        return { hned, pozdeji };
      });
      ocekavej(sevreni.hned && sevreni.pozdeji, `sevření prsty neotevře kartu (${JSON.stringify(sevreni)})`);
      // Klávesnice (B032): na glóbu šipka posune a = (+) přiblíží; při psaní do hledání se glóbus nehne.
      const pohled = () => page.evaluate(() => { const g = window.globus.map; return { lng: +g.getCenter().lng.toFixed(4), z: +g.getZoom().toFixed(3) }; });
      await page.evaluate(() => window.globus.map.getCanvas().focus());
      const k0 = await pohled();
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(800);
      const k1 = await pohled();
      await page.keyboard.press('Equal');
      await page.waitForTimeout(800);
      const k2 = await pohled();
      await page.focus('#hledat');
      await page.keyboard.type('=');
      await page.keyboard.press('ArrowLeft');
      await page.waitForTimeout(600);
      const k3 = await pohled();
      await page.fill('#hledat', '');
      await page.evaluate(() => document.getElementById('hledat').blur());
      ocekavej(k1.lng !== k0.lng && k2.z > k1.z + 0.3 && k3.z === k2.z && k3.lng === k2.lng, `klávesnice na glóbu (${JSON.stringify([k0, k1, k2, k3])})`);
      // Partnerská města (G028): karta Plzně ukáže partnery z Wikidat, Řezno má kartu se státem a „← Zpět“ vrátí Plzeň.
      await page.evaluate(() => window.globus.ukazMisto({ name: 'Plzeň', typ: 'cz_kraj_mesto', wiki: 'Plzeň' }, [13.378, 49.747]));
      await cekejNa(page, 'partnerská města Plzně', () => document.querySelectorAll('#info .partneri .stitek').length >= 5);
      const partneri = await page.evaluate(() => {
        const r = { pocet: document.querySelectorAll('#info .partneri .stitek').length, text: document.querySelector('#info .partneri .poznamka')?.textContent || '' };
        [...document.querySelectorAll('#info .partneri .stitek')].find((b) => b.textContent.trim() === 'Řezno')?.click();
        return r;
      });
      await cekejNa(page, 'karta Řezna', () => /Řezno/.test(document.querySelector('#info h2')?.textContent || ''));
      const rezno = await page.evaluate(() => ({ druh: document.querySelector('#info .nadtitul')?.textContent.replace(/\u00a0/g, ' '), stat: /Německo/.test(document.getElementById('info').textContent) }));
      await page.evaluate(() => document.querySelector('#info .karta-zpet')?.click());
      await cekejNa(page, 'zpět na Plzeň', () => /Plzeň/.test(document.querySelector('#info h2')?.textContent || ''));
      ocekavej(partneri.pocet >= 5 && /^Plzeň má \d+ partnerských měst v\s\d+ zemích/.test(partneri.text) && rezno.druh === 'Partnerské město' && rezno.stat,
        `partnerská města (${JSON.stringify({ ...partneri, ...rezno })})`);
      await page.evaluate(() => document.querySelector('#info .info-ovladani .zavrit')?.click());
      // Národní parky (H020): karta Šumavy řekne, kdo tam žije (rys, tetřev).
      await page.evaluate(() => window.globus.ukazMisto({ name: 'Národní park Šumava', typ: 'np', wiki: 'Národní park Šumava' }, [13.6, 48.95]));
      await cekejNa(page, 'karta NP Šumava', () => /Šumava/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''));
      const npZvirata = await page.evaluate(() => { const t = document.querySelector('#info .np-zvirata')?.textContent || ''; document.querySelector('#info .info-ovladani .zavrit')?.click(); return t; });
      ocekavej(/rys ostrovid/.test(npZvirata) && /tetřev/.test(npZvirata), `národní park: kdo tu žije (${npZvirata})`);
      // Hrady podle fotky (D043): podle věku 40 / 80 / 150 nejznámějších hradů a zámků.
      const hradyPodleVeku = await page.evaluate(async () => {
        const k = window.globus.kviz;
        const pred = localStorage.getItem('globus-vek');
        const r = {};
        for (const v of ['5-7', '8-10', '11+']) {
          localStorage.setItem('globus-vek', v);
          r[v] = (await k.polozkyTematu('cz_hrady')).length;
        }
        if (pred == null) localStorage.removeItem('globus-vek'); else localStorage.setItem('globus-vek', pred);
        return r;
      });
      ocekavej(hradyPodleVeku['5-7'] === 40 && hradyPodleVeku['8-10'] === 80 && hradyPodleVeku['11+'] === 150, `hrady podle fotky podle věku (${JSON.stringify(hradyPodleVeku)})`);
      // Fotka hledaného místa po odpovědi (D089): kvíz hlavních měst – náhled z Wikipedie (tady podvržený) pod vysvětlením.
      await page.route('**/api/rest_v1/page/summary/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({ title: 'Test', extract: 'Test.', thumbnail: { source: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2230%22/%3E' } }) }));
      const fotoOdpovedi = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const k = window.globus.kviz;
        const puvodni = { ...k.nastaveni };
        const ulozene = localStorage.getItem('globus-kviz');
        window.globus.zapomenSouhrny();
        Object.assign(k.nastaveni, { tema: 'mesta', rezim: 'poznej', oblast: '01_Evropa', pocet: 'normal', hraci: '1', vyber: 'vse', odpocet: 'ne' });
        k.otevri();
        await k.start();
        await cekej(50);
        const wiki = k.cil.wiki;
        document.querySelector(`#kviz .kviz-moznost[data-klic="${CSS.escape(k.cil.klic)}"]`).click();
        for (let i = 0; i < 40 && !document.querySelector('#kviz .kviz-foto-odpovedi img'); i += 1) await cekej(100);
        const r = { foto: !!document.querySelector('#kviz .kviz-foto-odpovedi img'), popisek: document.querySelector('#kviz .kviz-foto-odpovedi figcaption')?.textContent || '', cil: k.cil.name,
          zdroj: /wikipedia\.org\/wiki\//.test(document.querySelector('#kviz .kviz-foto-odpovedi figcaption a')?.href || '') };
        k.zavri();
        localStorage.removeItem('globus-kviz-pauza');
        Object.assign(k.nastaveni, puvodni);
        if (ulozene == null) localStorage.removeItem('globus-kviz'); else localStorage.setItem('globus-kviz', ulozene);
        // Podvržený souhrn z mezipaměti pryč (paměť stránky i IndexedDB), ať nepřekáží dalším krokům.
        window.globus.zapomenSouhrny();
        await new Promise((ok) => {
          const q = indexedDB.open('globus-wiki', 1);
          q.onsuccess = () => { try { const t = q.result.transaction('souhrny', 'readwrite'); t.objectStore('souhrny').delete(wiki); t.oncomplete = () => { q.result.close(); ok(); }; t.onerror = () => ok(); } catch { ok(); } };
          q.onerror = () => ok();
        });
        return r;
      });
      await page.unroute('**/api/rest_v1/page/summary/**');
      ocekavej(fotoOdpovedi.foto && fotoOdpovedi.popisek.includes(fotoOdpovedi.cil) && fotoOdpovedi.zdroj, `fotka místa po odpovědi i s odkazem na Wikipedii (${JSON.stringify(fotoOdpovedi)})`);
      // Tisk (A024): z každého listu PDF jako z tiskárny – jednostránkové listy (osvědčení, diplomy, scénáře hodin, plakát,
      // časová osa, glóbus k vystřižení…) na jednu A4, výpravy, pracovní listy, referát a města Evropy nejvýš na dvě, bingo na čtyři.
      const listy = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const imp = (m) => import(`/assets/${m}.js?v=${v}`);
        const info = window.globus.kviz.api.info();
        const out = [];
        const pridej = async (nazev, nejvic, fn) => { try { out.push([nazev, nejvic, await fn()]); } catch (e) { out.push([nazev, nejvic, `CHYBA ${e.message}`]); } };
        const vyp = await imp('vypravy');
        for (const x of vyp.VYPRAVY) await pridej(`výprava ${x.id}`, 2, () => vyp.htmlListuVypravy(x, '', 'Jméno', '2. 12. 2026'));
        const sk = await imp('skola');
        for (const l of sk.LEKCE) await pridej(`pracovní list ${l.id}`, 2, () => sk.htmlPracovnihoListu(l, '', 'Jméno', '2. 12. 2026'));
        for (const l of sk.LEKCE) await pridej(`scénář ${l.id}`, 1, () => sk.htmlScenareHodiny(l));
        await pridej('osvědčení', 1, () => sk.htmlOsvedceni(sk.LEKCE[0], 3, 'Jméno'));
        const kv = await imp('kviz');
        await pridej('diplom turnaje', 1, () => kv.htmlDiplomuTurnaje({ tyden: '2026-W49', hraci: [{ jmeno: 'A', body: 10 }, { jmeno: 'B', body: 8 }] }));
        const rn = await imp('rodice-nastroje');
        await pridej('diplom za měsíc', 1, () => rn.htmlDiplomuMesice(undefined, 'Jméno'));
        const tk = await imp('tisk-kraje');
        await pridej('města Evropy', 2, () => tk.htmlMestEvropy(info));
        await pridej('referát Francie', 2, () => tk.htmlReferatu(info.FRA, info));
        await pridej('kostky světadílů', 1, () => tk.htmlKostkySvetadilu());
        await pridej('plakát Sluneční soustavy', 1, () => tk.htmlPlakatuSoustavy());
        await pridej('časová osa Česka', 1, () => tk.htmlCasoveOsyCeska());
        await pridej('deník k tisku', 1, () => tk.htmlDeniku());
        await pridej('mapa pokladu', 1, () => tk.htmlMapyPokladu());
        await pridej('procházka', 1, () => tk.htmlProchazky());
        const k3 = await imp('kvizy3');
        await pridej('bingo', 4, () => k3.htmlBinga(info, 6));
        await pridej('domino', 1, () => k3.htmlDomina(info, 14));
        const ka = await imp('karticky');
        await pridej('kartičky', 1, () => ka.htmlTiskuKarticek(info, 'mesta', 12));
        const tg = await imp('tisk-glob');
        await pridej('glóbus k vystřižení', 1, () => tg.htmlVystrihovanky());
        // Listy k tisku (dávka 540, K278): úkoly s klíčem nejvýš na dvě stránky, plakáty, kartičky a sbírka na jednu.
        for (const [klic, nejvic] of Object.entries({ tiskZvirataProstredi: 2, tiskCoJi: 2, tiskKarticekZvirat: 1, tiskPlakatuZvirat: 1, tiskSbirkyZvirat: 1,
          tiskRostlinCeska: 1, tiskGejziru: 1, tiskOkresu: 1, tiskKarticekSpz: 1, tiskTrojmezi: 1, tiskSportu: 1, tiskMoreStatu: 2, tiskHodin: 2,
          // Vlajky kontinentů k vybarvení: 6 na stránku a jedna stránka klíče.
          tiskVlajekEvropa: 9, tiskVlajekAsie: 9, tiskVlajekAfrika: 10, tiskVlajekSevAmerika: 5, tiskVlajekJizAmerika: 3, tiskVlajekOceanie: 4,
          // Testy s klíčem (K208, K233) a Můj okres (K161) – s domovem v Benešově i bez domova.
          tiskTestHistorie: 3, tiskTestZvirat: 3, tiskTestRostlin: 3, tiskMehoOkresu: 1 })) {
          await pridej(klic, nejvic, () => window.globus.htmlListu(klic));
        }
        const denik = window.globus.denik;
        denik.mista.push({ id: 'test-domov', druh: 'domov', nazev: 'Benešov', bod: [14.687, 49.7817] });
        await pridej('tiskMehoOkresuDomov', 2, () => window.globus.htmlListu('tiskMehoOkresu'));
        denik.mista.splice(denik.mista.findIndex((m) => m.id === 'test-domov'), 1);
        return out;
      });
      const mocStran = {};
      for (const [nazev, nejvic, html] of listy) {
        if (typeof html !== 'string' || html.startsWith('CHYBA')) { mocStran[nazev] = String(html); continue; }
        const p = await page.context().newPage();
        await p.setContent(html.replace('<head>', `<head><base href="${ADRESA}/">`), { waitUntil: 'load' });
        // Vlajky k vybarvení: všechny obrysy i barevné vlajky v klíči se načetly.
        const rozbite = nazev.startsWith('tiskVlajek') ? await p.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src.split('/').pop())) : [];
        const pdf = await p.pdf({ preferCSSPageSize: true, printBackground: true });
        await p.close();
        const stran = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
        if (stran < 1 || stran > nejvic || rozbite.length) mocStran[nazev] = rozbite.length ? { stran, rozbite } : stran;
      }
      ocekavej(listy.length > 100 && !Object.keys(mocStran).length, `tisk: listy na víc stránek, než mají (${JSON.stringify(mocStran)}, listů ${listy.length})`);
      // Listy k tisku (dávka 540): co na listu má být – 8 zvířat a 8 prostředí, 12 zvířat k zaškrtnutí, 12 kartiček, 77 okresů,
      // 12 kartiček SPZ, 4 trojmezí, 12 sportů a her, 18 států, 6 ciferníků + 6 v klíči, 30 rostlin a 12 gejzírů. A okno se všemi listy.
      const list540 = (n) => String(listy.find(([x]) => x === n)?.[2] || '');
      const kolik540 = (n, re) => (list540(n).match(re) || []).length;
      const obsah540 = { prostredi: kolik540('tiskZvirataProstredi', /class="pole"/g), coJi: kolik540('tiskCoJi', /<td class="jm">/g),
        karticky: kolik540('tiskKarticekZvirat', /class="karta"/g), plakat: kolik540('tiskPlakatuZvirat', /<section/g), sbirka: kolik540('tiskSbirkyZvirat', /<li>/g),
        okresy: kolik540('tiskOkresu', /<li><b>/g), spz: kolik540('tiskKarticekSpz', /class="k"/g), trojmezi: kolik540('tiskTrojmezi', /<li><b>/g),
        sporty: kolik540('tiskSportu', /<li><span class="ik">/g), more: kolik540('tiskMoreStatu', /<td class="jm">/g), hodiny: kolik540('tiskHodin', /<svg/g),
        rostliny: kolik540('tiskRostlinCeska', /<td class="jm">/g), kvete: kolik540('tiskRostlinCeska', /class="kvete"/g), gejziry: kolik540('tiskGejziru', /class="g"/g),
        // Vlajky k vybarvení: obrys každého státu kontinentu, v klíči tytéž vlajky barevně, a nikde žádné jméno barvy.
        vlajky: ['Evropa', 'Asie', 'Afrika', 'SevAmerika', 'JizAmerika', 'Oceanie'].map((k) => kolik540(`tiskVlajek${k}`, /data\/vlajky-obrys\/[a-z]{2}\.png/g)),
        klicVlajek: ['Evropa', 'Asie', 'Afrika', 'SevAmerika', 'JizAmerika', 'Oceanie'].map((k) => kolik540(`tiskVlajek${k}`, /data\/vlajky\/[a-z]{2}\.png/g)),
        barvyVlajek: ['Evropa', 'Asie', 'Afrika', 'SevAmerika', 'JizAmerika', 'Oceanie'].filter((k) => /červen|modr|zelen|žlut|oranžov/.test(list540(`tiskVlajek${k}`).replace(/<section class="klic">[\s\S]*$/, ''))),
        // Testy s klíčem: aspoň 10 otázek a klíč pro učitele; Můj okres: Benešov se sousedy, okresní město a domov, bez domova rámeček.
        testy: ['tiskTestHistorie', 'tiskTestZvirat', 'tiskTestRostlin'].map((k) => [kolik540(k, /<li><p>/g), /Klíč pro učitele/.test(list540(k))]),
        mujOkres: [/Můj okres: Benešov/.test(list540('tiskMehoOkresuDomov')), kolik540('tiskMehoOkresuDomov', /<path /g), /okresní město Benešov/.test(list540('tiskMehoOkresuDomov')),
          /class="ramec"/.test(list540('tiskMehoOkresu'))] };
      obsah540.okno = await page.evaluate(async () => {
        await window.globus.akce.listyKTisku();
        const d = document.getElementById('listy-k-tisku');
        const akce = [...d.querySelectorAll('[data-akce]')].map((b) => b.dataset.akce);
        const r = { otevreno: d.open, listu: akce.length, bezAkce: akce.filter((a) => typeof window.globus.akce[a] !== 'function') };
        const tema = d.querySelector('select');
        tema.value = [...tema.options].find((o) => o.textContent === 'Svět').value;
        tema.dispatchEvent(new Event('change'));
        r.svet = [...d.querySelectorAll('.listy-tisk:not([hidden]) [data-akce]')].map((b) => b.dataset.akce);
        d.close();
        return r;
      });
      ocekavej(obsah540.prostredi === 16 && obsah540.coJi === 12 && obsah540.karticky === 12 && obsah540.plakat >= 8 && obsah540.sbirka >= 70 && obsah540.okresy === 77
        && obsah540.spz === 12 && obsah540.trojmezi === 4 && obsah540.sporty === 12 && obsah540.more === 18 && obsah540.hodiny === 12 && obsah540.rostliny === 30
        && obsah540.kvete >= 60 && obsah540.gejziry === 12 && obsah540.okno.otevreno && obsah540.okno.listu === 23 && !obsah540.okno.bezAkce.length
        && obsah540.okno.svet.length === 3 && obsah540.okno.svet.includes('tiskHodin')
        && obsah540.testy.every(([n, k]) => n >= 10 && n <= 12 && k) && obsah540.mujOkres[0] && obsah540.mujOkres[1] >= 6 && obsah540.mujOkres[2] && obsah540.mujOkres[3]
        && obsah540.vlajky.join() === '45,48,54,23,12,14' && obsah540.klicVlajek.join() === obsah540.vlajky.join() && !obsah540.barvyVlajek.length,
      `listy k tisku: obsah a okno (${JSON.stringify(obsah540)})`);
    }

    krok('třetí stovka C+D: vrstvy s kartou – meteority, kosmodromy, hvězdárny, jeskyně, ledovce, majáky, trojmezí…');
    {
      // Nové vrstvy s kartou.
      for (const [dlazdice, sada, nadtitul, legenda, pocet] of [['Meteority a krátery', 'meteority', 'Meteorit', 'Meteority', 9], ['Kosmodromy', 'kosmodromy', 'Kosmodrom', 'Kosmodromy', 9],
        ['Hvězdárny a observatoře', 'observatore', 'Observatoř', 'Hvězdárny', 9], ['Jeskyně světa', 'jeskyne', 'Jeskyně', 'Jeskyně světa', 15],
        ['Kaňony a soutěsky', 'kanony', 'Kaňon', 'Kaňony', 12], ['Ledovce světa', 'ledovce', 'Ledovec', 'Ledovce', 12],
        ['Největší ostrovy světa', 'velkeOstrovy', 'Ostrov', 'Největší ostrovy', 20], ['Moře a oceány', 'moreOceany', 'Moře a oceány', 'Moře a oceány', 12],
        ['Přehrady a rybníky Česka', 'prehradyCesko', 'Přehrada nebo rybník', 'Přehrady a rybníky', 10], ['Zvířata Česka', 'zvirataCesko', 'Zvíře Česka', 'Zvířata Česka', 15],
        ['Slavné stavby světa', 'slavneStavby', 'Slavná stavba', 'Slavné stavby', 20], ['Muzea a vědecká centra pro děti', 'muzeaDeti', 'Muzeum pro děti', 'Muzea pro děti', 20],
        ['Panovníci Česka', 'panovnici', 'Dějiny Česka', 'Panovníci Česka', 14], ['Co se kde v Česku pěstuje', 'zemedelstvi', 'Zemědělství Česka', 'Co se kde pěstuje', 10],
        ['Dobroty z Česka', 'dobroty', 'Dobrota z Česka', 'Dobroty z Česka', 9], ['Odkud je moje snídaně?', 'snidane', 'Odkud je snídaně', 'Odkud je moje snídaně', 10], ['Rostliny světa', 'rostliny', 'Rostlina světa', 'Rostliny světa', 33], ['Vzácné rostliny Česka', 'rostlinyCesko', 'Vzácná rostlina Česka', 'Vzácné rostliny Česka', 18], ['Lesy a pralesy', 'lesy', 'Les a prales', 'Lesy a pralesy', 12], ['Letiště', 'letiste', 'Letiště', 'Letiště', 62], ['Rozhledny Česka', 'rozhledny', 'Rozhledna', 'Rozhledny Česka', 100],
        ['Lázně Česka', 'lazne', 'Lázně', 'Lázně Česka', 20], ['Technické památky Česka', 'technika', 'Technická památka', 'Technické památky Česka', 16],
        ['Co se vyrábí v Česku', 'vyroba', 'Vyrábí se v Česku', 'Co se vyrábí v Česku', 14], ['Stromy roku', 'stromy', 'Strom roku', 'Stromy roku', 26],
        ['Památky velkých měst', 'velkamesta', 'Památka města', 'Památky velkých měst', 19],
        ['Divy přírody', 'divyPrirody', 'Div přírody', 'Divy přírody', 7], ['Gejzíry a horké prameny', 'gejziry', 'Gejzír a horký pramen', 'Gejzíry a horké prameny', 12],
        ['Solná jezera a pláně', 'solnaJezera', 'Solné jezero nebo pláň', 'Solná jezera a pláně', 11], ['Majáky světa', 'majaky', 'Maják', 'Majáky světa', 14],
        ['Orloje a slavné hodiny', 'orloje', 'Slavné hodiny', 'Orloje a slavné hodiny', 13], ['Trojmezí', 'trojmezi', 'Trojmezí', 'Trojmezí', 11]]) {
        await objevuj(dlazdice, sada);
        await cekejNaData(page, `body-${sada}`, pocet);
        await cekejNaKlid(page);
        // Ikonky se na vytíženém stroji kreslí s prodlevou – zkoušet je najít každou půlsekundu až 20 s.
        const klik = await page.waitForFunction((sd) => {
          const m = window.globus.map;
          const f = m.queryRenderedFeatures({ layers: [`body-${sd}`] }).find((x) => { const p = m.project(x.geometry.coordinates); return p.x > 420 && p.x < 1240 && p.y > 140 && p.y < 760; });
          if (!f) return false;
          const p = m.project(f.geometry.coordinates);
          m.fire('click', { point: p, lngLat: m.unproject(p), originalEvent: {} });
          return 'ok';
        }, sada, { timeout: 20_000, polling: 500 }).then((x) => x.jsonValue(), () => 'žádná ikonka na obrazovce');
        if (klik === 'ok') await page.waitForFunction((t) => document.querySelector('#info:not([hidden]) .nadtitul')?.textContent.replace(/\u00a0/g, ' ') === t, nadtitul, { timeout: 30_000 }).catch(() => {});
        const karta = await page.evaluate(() => document.querySelector('#info:not([hidden]) .nadtitul')?.textContent.replace(/\u00a0/g, ' '));
        ocekavej(klik === 'ok' && karta === nadtitul, `vrstva ${dlazdice}: karta (${klik}, ${karta})`);
        await page.evaluate((t) => document.querySelector(`#legenda-mapy .legenda-mapy-vypnout[aria-label*="${t}"]`)?.click(), legenda);
      }
    }

    krok('třetí stovka C+D 2: železnice, okresy, historické země, cyklostezky, karta státu, vesmírná okna, lekce, výpravy, kartičky vlajek, pracovní list');
    {
      // Železnice Česka (H040): hlavní tratě a nádraží; klepnutí na nádraží otevře jeho kartu.
      await page.evaluate(() => window.globus.akce.zeleznice());
      await cekejNaData(page, 'zeleznice', 300, 30_000);
      await cekejNaKlid(page);
      const vlak = await page.waitForFunction(() => {
        const m = window.globus.map;
        const f = m.queryRenderedFeatures({ layers: ['zeleznice-nadrazi'] }).find((x) => { const p = m.project(x.geometry.coordinates); return p.x > 420 && p.x < 1240 && p.y > 140 && p.y < 760; });
        if (!f) return false;
        const p = m.project(f.geometry.coordinates);
        m.fire('click', { point: p, lngLat: m.unproject(p), originalEvent: {} });
        return 'ok';
      }, null, { timeout: 20_000, polling: 500 }).then((x) => x.jsonValue(), () => 'žádné nádraží na obrazovce');
      if (vlak === 'ok') await page.waitForFunction(() => document.querySelector('#info:not([hidden]) .nadtitul')?.textContent.replace(/\u00a0/g, ' ') === 'Nádraží', null, { timeout: 30_000 }).catch(() => {});
      const nadrazi = await page.evaluate(() => ({ nadtitul: document.querySelector('#info:not([hidden]) .nadtitul')?.textContent.replace(/\u00a0/g, ' '), nazev: document.querySelector('#info:not([hidden]) h2')?.textContent || '' }));
      ocekavej(vlak === 'ok' && nadrazi.nadtitul === 'Nádraží' && /🚉/.test(nadrazi.nazev), `železnice: karta nádraží (${vlak}, ${JSON.stringify(nadrazi)})`);
      await page.evaluate(() => { document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click(); document.querySelector('#legenda-mapy .legenda-mapy-vypnout[aria-label*="Železnice"]')?.click(); });
      // Okresy Česka (H005): 76 okresů a Praha se starou SPZ; klepnutí na název okresu otevře jeho kartu.
      await page.evaluate(() => window.globus.akce.okresy());
      await cekejNaData(page, 'okresy', 150, 30_000);
      await cekejNaKlid(page);
      const okresKlik = await page.waitForFunction(() => {
        const m = window.globus.map;
        const f = m.queryRenderedFeatures({ layers: ['okresy-popisky'] }).find((x) => { const p = m.project(x.geometry.coordinates); return p.x > 420 && p.x < 1240 && p.y > 140 && p.y < 760; });
        if (!f) return false;
        const p = m.project(f.geometry.coordinates);
        m.fire('click', { point: p, lngLat: m.unproject(p), originalEvent: {} });
        return 'ok';
      }, null, { timeout: 20_000, polling: 500 }).then((x) => x.jsonValue(), () => 'žádný okres na obrazovce');
      if (okresKlik === 'ok') await page.waitForFunction(() => /^(Okres|Hlavní město)$/.test(document.querySelector('#info:not([hidden]) .nadtitul')?.textContent || '')
        && /Stará SPZ/.test(document.querySelector('#info:not([hidden]) .fakta')?.textContent || ''), null, { timeout: 30_000 }).catch(() => {});
      const okres = await page.evaluate(() => ({ nadtitul: document.querySelector('#info:not([hidden]) .nadtitul')?.textContent.replace(/\u00a0/g, ' '), text: document.querySelector('#info:not([hidden]) .fakta')?.textContent || '' }));
      ocekavej(okresKlik === 'ok' && /^(Okres|Hlavní město)$/.test(okres.nadtitul || '') && /Stará SPZ/.test(okres.text) && /Dnešní SPZ/.test(okres.text),
        `okresy: karta okresu se SPZ (${okresKlik}, ${JSON.stringify(okres)})`);
      await page.evaluate(() => { document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click(); document.querySelector('#legenda-mapy .legenda-mapy-vypnout[aria-label*="Okresy"]')?.click(); });
      // Historické země (H083): klepnutí na název země otevře její kartu se znakem.
      await page.evaluate(() => window.globus.akce.zeme());
      await cekejNaData(page, 'zeme', 6, 30_000);
      await cekejNaKlid(page);
      const zemeKlik = await page.waitForFunction(() => {
        const m = window.globus.map;
        const f = m.queryRenderedFeatures({ layers: ['zeme-popisky'] }).find((x) => { const p = m.project(x.geometry.coordinates); return p.x > 420 && p.x < 1240 && p.y > 140 && p.y < 760; });
        if (!f) return false;
        const p = m.project(f.geometry.coordinates);
        m.fire('click', { point: p, lngLat: m.unproject(p), originalEvent: {} });
        return f.properties.n;
      }, null, { timeout: 20_000, polling: 500 }).then((x) => x.jsonValue(), () => 'žádná země na obrazovce');
      await page.waitForFunction(() => document.querySelector('#info:not([hidden]) .nadtitul')?.textContent.replace(/\u00a0/g, ' ') === 'Historická země', null, { timeout: 30_000 }).catch(() => {});
      const zeme = await page.evaluate(() => ({ nazev: document.querySelector('#info:not([hidden]) h2')?.textContent || '', fakta: document.querySelector('#info:not([hidden]) .fakta')?.textContent || '' }));
      ocekavej(/^(Čechy|Morava|Slezsko)$/.test(zemeKlik) && zeme.nazev.includes(zemeKlik) && /Znak/.test(zeme.fakta) && /% Česka/.test(zeme.fakta),
        `historické země: karta země (${zemeKlik}, ${JSON.stringify(zeme)})`);
      // Legenda vrstvy (B023) je na širší obrazovce vedle karty, ne přes ni.
      const prekryv = await page.evaluate(() => {
        const l = document.getElementById('legenda-mapy');
        if (!l || l.hidden || getComputedStyle(l).display === 'none') return 'bez legendy';
        const a = l.getBoundingClientRect();
        const b = document.getElementById('info').getBoundingClientRect();
        return a.left >= b.right - 1 || a.top >= b.bottom - 1 || a.bottom <= b.top + 1 ? 'ne' : `ano (${Math.round(a.left)} < ${Math.round(b.right)})`;
      });
      ocekavej(prekryv === 'ne', `legenda nepřekrývá kartu (${prekryv})`);
      await page.evaluate(() => { document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click(); document.querySelector('#legenda-mapy .legenda-mapy-vypnout[aria-label*="Morava"]')?.click(); });
      // Cyklostezky (H038): sedm dálkových tras; klepnutí na čáru otevře kartu trasy s cyklomapou.
      await page.evaluate(() => window.globus.akce.cyklostezky());
      await cekejNaData(page, 'cyklostezky', 7, 30_000);
      await cekejNaKlid(page);
      const cyklo = await page.waitForFunction(() => {
        const m = window.globus.map;
        const platno = m.getCanvas();
        const r = platno.getBoundingClientRect();
        for (const f of m.queryRenderedFeatures({ layers: ['cyklo-cary'] })) {
          const body = f.geometry.type === 'MultiLineString' ? f.geometry.coordinates.flat() : f.geometry.coordinates;
          for (const bod of body) {
            const p = m.project(bod).round();
            const x = r.left + p.x, y = r.top + p.y;
            if (document.elementFromPoint(x, y) !== platno) continue;
            // Mimo křižovatky a značky lze jednoznačně ověřit, kterou trasu dítě trefilo.
            const pobliz = m.queryRenderedFeatures([[p.x - 8, p.y - 8], [p.x + 8, p.y + 8]]);
            if (pobliz.some((g) => g.layer.id === 'cyklo-cary' && g.properties.ref === f.properties.ref)
              && !pobliz.some((g) => g.layer.id.startsWith('cyklo-') ? g.properties.ref !== f.properties.ref : ['symbol', 'circle'].includes(g.layer.type))) {
              return { x, y, ref: f.properties.ref };
            }
          }
        }
        return false;
      }, null, { timeout: 20_000, polling: 500 }).then((h) => h.jsonValue(), () => null);
      ocekavej(cyklo, 'cyklostezky: na odkryté části mapy je vykreslená trasa');
      await page.mouse.click(cyklo.x, cyklo.y);
      await cekejNa(page, 'cyklostezky: klepnutí otevře kartu trasy', () => document.querySelector('#info:not([hidden]) .nadtitul')?.textContent.replace(/\u00a0/g, ' ') === 'Cyklostezka');
      const trasa = await page.evaluate(() => ({
        znaceni: [...document.querySelectorAll('#info .fakta dt')].find((dt) => dt.textContent === 'Značení')?.nextElementSibling?.textContent,
        mapy: document.querySelector('#info .odkaz-vylet')?.href || '',
      }));
      ocekavej(trasa.znaceni === cyklo.ref && /mapy\.cz\/cyklo/.test(trasa.mapy), `cyklostezky: karta trasy ${cyklo.ref} (${JSON.stringify(trasa)})`);
      await page.evaluate(() => { document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click(); document.querySelector('#legenda-mapy .legenda-mapy-vypnout[aria-label*="Cyklostezky"]')?.click(); });
      // Slavná stavba v kartě státu (G004): Francie → Eiffelova věž, klepnutím se otevře karta stavby.
      await page.evaluate(() => window.globus.ukazStat('FRA'));
      await cekejNa(page, 'karta Francie: slavná stavba', () => /Eiffelova věž/.test(document.querySelector('#info:not([hidden]) .karta-stavba')?.textContent || ''), null, 30_000);
      const unescoFra = await page.evaluate(async () => {
        const d = document.querySelector('#info .karta-unesco');
        d.open = true;
        for (let i = 0; i < 100 && !/\(\d+\)/.test(d.querySelector('summary').textContent); i += 1) await new Promise((r) => setTimeout(r, 100));
        return { summary: d.querySelector('summary').textContent, tlacitek: d.querySelectorAll('.stitek').length };
      });
      ocekavej(/Památky UNESCO \((\d+)\)/.test(unescoFra.summary) && unescoFra.tlacitek >= 40, `karta Francie: památky UNESCO (${JSON.stringify(unescoFra)})`);
      // Hudební nástroj v kartě státu (G005): Francie žádný nemá, Indie sitár.
      const nastrojIndie = await page.evaluate(async () => {
        window.globus.ukazStat('IND');
        for (let i = 0; i < 60 && !/Sitár/.test(document.querySelector('#info:not([hidden]) .karta-nastroj')?.textContent || ''); i += 1) await new Promise((ok) => setTimeout(ok, 100));
        const t = document.querySelector('#info:not([hidden]) .karta-nastroj')?.textContent || '';
        window.globus.ukazStat('FRA');
        return t;
      });
      ocekavej(/Sitár/.test(nastrojIndie), `karta Indie: hudební nástroj (${nastrojIndie})`);
      await cekejNa(page, 'karta Francie znovu', () => /Eiffelova věž/.test(document.querySelector('#info:not([hidden]) .karta-stavba')?.textContent || ''), null, 30_000);
      await page.evaluate(() => document.querySelector('#info .karta-stavba button').click());
      await cekejNa(page, 'karta Eiffelovy věže', () => document.querySelector('#info:not([hidden]) .nadtitul')?.textContent.replace(/\u00a0/g, ' ') === 'Slavná stavba'
        && /Eiffelova/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''), null, 30_000);
      await page.evaluate(() => document.querySelector('#legenda-mapy .legenda-mapy-vypnout[aria-label*="Slavné stavby"]')?.click());

      // Vesmírná okna.
      for (const [dlazdice, sel, min] of [['Planeta dne', '#planeta-dne .planeta-dne-nazev', 1], ['Měsíce planet', '#mesice-planet .vesmir3-karta', 11], ['Hvězdy proti Slunci', '#hvezdy-velikost li', 10],
        ['Vesmírné sondy', '#sondy .vesmir3-karta', 12], ['Den a rok na planetách', '#den-rok tbody tr', 8], ['Jak se žije na ISS', '#iss-zivot .vesmir3-karta', 6],
        ['Souhvězdí podle ročního období', '#souhvezdi-obdobi .deti-karta', 4], ['Báje o souhvězdích', '#souhvezdi-baje .vesmir3-karta', 8], ['Jak velké jsou rakety', '#rakety-velikost .rakety-radek', 9], ['Co žije v hlubinách moře', '#hlubiny-more .hlubiny-zona', 5], ['Proč fouká vítr', '#vetry .vetry-karta', 6], ['Proč je kde teplo', '#teplo .vetry-karta', 4], ['Vesmírná abeceda', '#vesmirna-abeceda .abeceda-pismeno', 27]]) {
        await objevuj(dlazdice);
        await cekejNa(page, `vesmír: ${dlazdice}`, ([s, n]) => document.querySelectorAll(s).length >= n, [sel, min]);
      }
      // Příští starty raket (I083): odpověď Launch Library podvržená (bez sítě) – dva starty s odpočtem a „Ukázat na glóbu“.
      await page.route('https://ll.thespacedevs.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({ results: [
          { name: 'Falcon 9 Block 5 | Test', net: new Date(Date.now() + 2 * 86_400_000).toISOString(), status: { abbrev: 'Go' }, mission: { name: 'Test', type: 'Earth Science' },
            rocket: { configuration: { name: 'Falcon 9' } }, pad: { latitude: '28.56', longitude: '-80.58', location: { name: 'Cape Canaveral SFS, FL, USA' } } },
          { name: 'Sojuz | Test 2', net: new Date(Date.now() + 3 * 3_600_000).toISOString(), status: { abbrev: 'TBC' }, mission: null,
            rocket: { configuration: { name: 'Sojuz-2.1b' } }, pad: { latitude: '45.96', longitude: '63.31', location: { name: 'Baikonur Cosmodrome, Kazakhstan' } } },
          // Start, který už byl před dvěma hodinami – v příštích startech se neukáže.
          { name: 'Kuaizhou | Starý', net: new Date(Date.now() - 2 * 3_600_000).toISOString(), status: { abbrev: 'Success' }, mission: null,
            rocket: { configuration: { name: 'Kuaizhou 11' } }, pad: { latitude: '40.96', longitude: '100.29', location: { name: 'Jiuquan, China' } } },
        ] }) }));
      const starty = await page.evaluate(async () => {
        localStorage.removeItem('globus-starty');
        await window.globus.akce.startyRaket();
        for (let i = 0; i < 50 && document.querySelectorAll('#starty-raket .starty-karta').length < 2; i += 1) await new Promise((ok) => setTimeout(ok, 100));
        const karty = [...document.querySelectorAll('#starty-raket .starty-karta')];
        const r = { pocet: karty.length, prvni: karty[0]?.textContent || '', druha: karty[1]?.textContent || '', tlacitek: document.querySelectorAll('#starty-raket .starty-karta button').length };
        document.querySelector('#starty-raket .starty-karta button')?.click();
        r.zavreno = !document.getElementById('starty-raket').open;
        localStorage.removeItem('globus-starty');
        return r;
      });
      await page.unroute('https://ll.thespacedevs.com/**');
      ocekavej(starty.pocet === 2 && /Falcon 9 – Test/.test(starty.prvni) && /za 2 dny/.test(starty.prvni) && /zkoumání Země/.test(starty.prvni)
        && /za [23] h/.test(starty.druha) && starty.tlacitek === 2 && starty.zavreno, `příští starty raket (${JSON.stringify(starty).slice(0, 400)})`);
      // Proč je kde teplo (G075): posuvník na 50° – mírný pás a Praha mezi městy, 0° – tropický pás; graf má tečku za každé město.
      const teplo = await page.evaluate(async () => {
        await window.globus.akce.teplo();
        const r = document.querySelector('#teplo input[type=range]');
        const nastav = (v) => { r.value = String(v); r.dispatchEvent(new Event('input')); return document.querySelector('#teplo .teplo-vystup')?.textContent || ''; };
        const v = { padesat: nastav(50), nula: nastav(0), pol: nastav(90), bodu: document.querySelectorAll('#teplo .teplo-graf circle').length };
        document.getElementById('teplo').close();
        return v;
      });
      ocekavej(/mírný pás/.test(teplo.padesat) && /Praha – průměrně \d/.test(teplo.padesat) && /tropický pás/.test(teplo.nula) && /polární pás/.test(teplo.pol) && teplo.bodu > 150,
        `proč je kde teplo (${JSON.stringify(teplo).slice(0, 400)})`);
      const kolo = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/kolo.js?v=${v}`);
        const d = m.otevriKolo();
        const i = d.zatoc(2);
        const r = { i, dilu: d.querySelectorAll('.kolo-svg path').length, ukol: d.querySelector('.kolo-ukol')?.textContent || '' };
        d.close();
        return r;
      });
      ocekavej(kolo.i === 2 && kolo.dilu === 12 && /sousedy Česka/.test(kolo.ukol), `kolo úkolů pro rodinu (${JSON.stringify(kolo)})`);
      const advent = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/advent.js?v=${v}`);
        const puvodni = localStorage.getItem('globus-advent');
        localStorage.removeItem('globus-advent');
        const d = m.otevriAdvent({}, { datum: new Date(2026, 11, 5) });
        const r = { okenek: d.querySelectorAll('.advent-okenko').length, smi: d.querySelectorAll('.advent-okenko:not([aria-disabled])').length };
        d.querySelector('.advent-okenko[data-den="3"]').click();
        r.polsko = /Polsko/.test(d.querySelector('.advent-detail h3')?.textContent || '');
        d.querySelector('.advent-okenko[data-den="10"]').click();
        r.zamceno = /se otevře 10\. prosince/.test(d.querySelector('.advent-detail')?.textContent || '');
        r.ulozeno = localStorage.getItem('globus-advent');
        r.leden = m.smiOtevrit(24, new Date(2027, 0, 3)) && !m.smiOtevrit(1, new Date(2027, 1, 1)) && m.ADVENT.length === 24;
        d.close();
        if (puvodni === null) localStorage.removeItem('globus-advent'); else localStorage.setItem('globus-advent', puvodni);
        return r;
      });
      ocekavej(advent.okenek === 24 && advent.smi === 5 && advent.polsko && advent.zamceno && advent.ulozeno === '[3]' && advent.leden, `adventní kalendář (${JSON.stringify(advent)})`);
      const mesiceKviz = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/vesmir3.js?v=${v}`);
        const o = m.otazkyMesiceSondy();
        return { n: o.length, ok: o.every((x) => x.moznosti.includes(x.a) && new Set(x.moznosti).size === x.moznosti.length) };
      });
      ocekavej(mesiceKviz.n === 10 && mesiceKviz.ok, `kvíz měsíce a sondy (${JSON.stringify(mesiceKviz)})`);
      await objevuj('Kvíz: měsíce a sondy');
      await page.waitForSelector('dialog#kvizy3[open] .kviz-moznost', { timeout: 30_000 });
      await page.evaluate(() => document.getElementById('kvizy3').close());

      // Škola: nové lekce, opakování chyb.
      await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); localStorage.removeItem('globus-lekce-chyby'); });
      await page.evaluate(() => window.globus.akce.skola());
      await page.waitForSelector('#skola:not([hidden]) .vyprava-karta', { timeout: 30_000 });
      const lekce3 = await page.evaluate(() => {
        [...document.querySelectorAll('#skola .skola-filtr button')].find((b) => /Všechny/.test(b.textContent)).click();
        return [...document.querySelectorAll('#skola .vyprava-karta strong')].map((x) => x.textContent).join('|');
      });
      ocekavej(['Světadíly pro nejmenší', 'Země a vesmír', 'Mapa a buzola', 'Podnebné pásy a počasí', 'Obyvatelé Česka', 'Jak vznikají hory a sopky'].every((n) => lekce3.includes(n)), 'škola: lekce třetí stovky');
      ocekavej(lekce3.includes('Doprava a průmysl') && !await page.locator('#skola .vyprava-karta small').count(), 'škola: volby lekcí obsahují jen svůj název');
      // Chybu zapíšeme přímo odpovědí v lekci „Mapa a buzola“.
      const chyba = await page.evaluate(async () => {
        const sk = window.globus.skola;
        [...document.querySelectorAll('#skola .vyprava-karta')].find((b) => /Mapa a\sbuzola/.test(b.textContent))?.click();
        await new Promise((ok) => setTimeout(ok, 100));
        sk.otazky();
        const [text, spravna] = sk.sada[0];
        const spatne = [...document.querySelectorAll('#skola .kviz-moznost')].find((b) => b.textContent !== spravna);
        spatne.click();
        const ulozeno = JSON.parse(localStorage.getItem('globus-lekce-chyby') || '[]');
        sk.seznam();
        const tl = [...document.querySelectorAll('#skola button')].find((b) => /Zopakovat chyby z\slekcí \(1\)/.test(b.textContent));
        tl?.click();
        const otazka = document.querySelector('#skola h2')?.textContent || '';
        const dobre = [...document.querySelectorAll('#skola .kviz-moznost')].find((b) => b.textContent === spravna);
        dobre?.click();
        return { ulozeno: ulozeno.length, tlacitko: !!tl, stejna: otazka.startsWith(text), po: JSON.parse(localStorage.getItem('globus-lekce-chyby') || '[]').length };
      });
      ocekavej(chyba.ulozeno === 1 && chyba.tlacitko && chyba.stejna && chyba.po === 0, `škola: zopakovat chyby (${JSON.stringify(chyba)})`);
      // Známka jako ve škole (F026): zapnout v seznamu lekcí, 3 ze 4 správně = 2 (chvalitebně); hranice známek; vypnout.
      const znamky = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/skola.js?v=${v}`);
        const sk = window.globus.skola;
        sk.seznam();
        const volba = document.querySelector('#skola .skola-znamky-volba input');
        const bez = !volba.checked;
        volba.click();
        [...document.querySelectorAll('#skola .skola-filtr button')].find((b) => /Všechny/.test(b.textContent))?.click();
        [...document.querySelectorAll('#skola .vyprava-karta')].find((b) => /Mapa a\sbuzola/.test(b.textContent))?.click();
        await new Promise((ok) => setTimeout(ok, 100));
        sk.sada = sk.lekce.otazky.slice(0, 4);
        sk.spravne = 3;
        sk.konec();
        const text = document.querySelector('#skola .skola-znamka')?.textContent || '';
        sk.seznam();
        document.querySelector('#skola .skola-znamky-volba input').click();
        const hranice = [[5, 5], [4, 5], [3, 5], [2, 5], [1, 5], [0, 4]].map(([a, b]) => m.znamka(a, b)).join('');
        return { bez, text, hranice, vypnuto: localStorage.getItem('globus-skola-znamky') };
      });
      // Lekce s vrstvou (K189): zastávka sama zapne svou vrstvu (Vzácné rostliny Česka) a návrat na seznam lekcí ji zase vypne.
      const lekceVrstvy = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
        const sk = window.globus.skola;
        const zapnuta = () => !!document.getElementById('vrstva-rostlinyCesko')?.checked;
        const pred = zapnuta();
        sk.startId('rostliny-chranene');
        for (let t = 0; t < 50 && !zapnuta(); t += 1) await cekej(100);
        const r = { pred, zapnuta: zapnuta(), nadpis: document.querySelector('#skola h2')?.textContent || '' };
        // Seznam lekcí (ne zavření Školy) – další testy klepají na karty lekcí a počítají s otevřenou Školou.
        sk.seznam();
        for (let t = 0; t < 30 && zapnuta() !== pred; t += 1) await cekej(100);
        r.vracena = zapnuta() === pred;
        return r;
      });
      ocekavej(lekceVrstvy.zapnuta && lekceVrstvy.vracena, `lekce zapne a vrátí svou vrstvu (${JSON.stringify(lekceVrstvy)})`);
      // Mapa učiva (F001): každá lekce (kromě opakování) je aspoň v jednom okruhu, žádné neznámé id; klepnutí lekci spustí.
      const mapaUciva = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/skola.js?v=${v}`);
        const ids = new Set(m.LEKCE.map((l) => l.id));
        const vMape = new Set(m.MAPA_UCIVA.flatMap(([, okruhy]) => okruhy.flatMap(([, x]) => x.split(' '))));
        const chybi = [...ids].filter((id) => id !== 'opakovani' && !vMape.has(id));
        const nezname = [...vMape].filter((id) => !ids.has(id));
        const sk = window.globus.skola;
        sk.seznam();
        document.querySelector('#skola .skola-mapa-uciva-tlacitko').click();
        const okruhu = document.querySelectorAll('#skola .skola-mapa-okruh').length;
        // Pokrok v okruzích (F084): u každého okruhu „hotovo X z Y“ a ukazatel.
        const pokrokOk = [...document.querySelectorAll('#skola .skola-mapa-okruh')].every((o) => /hotovo \d+ z\s\d+/.test(o.textContent) && o.querySelector('progress'));
        document.querySelector('#skola .stitek[data-lekce="doprava-prumysl"]')?.click();
        const nadpis = document.querySelector('#skola h2')?.textContent || '';
        sk.seznam();
        return { chybi, nezname, okruhu, nadpis, pokrokOk };
      });
      // Tematický plán k tisku (F089): 3. třída – aspoň 10 týdnů, mezi nimi Světové strany; tlačítko vytiskne plán.
      const plan = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/skola.js?v=${v}`);
        const r = { tretaci: m.lekceProTridu(3).map((l) => l.nazev), prvaci: m.lekceProTridu(1).length };
        // Scénář hodiny (J025): pět kroků po 45 minutách celkem, zastávky a otázky lekce, odkaz na lekci.
        const scenar = new DOMParser().parseFromString(m.htmlScenareHodiny(m.LEKCE.find((l) => l.id === 'strany')), 'text/html');
        r.scenar = { kroku: scenar.querySelectorAll('tr').length, minut: [...scenar.querySelectorAll('td.min')].reduce((s, x) => s + parseInt(x.textContent, 10), 0),
          polozek: scenar.querySelectorAll('li').length, odkaz: /\?lekce=strany/.test(scenar.body.textContent) };
        const sk = window.globus.skola;
        sk.seznam();
        document.querySelector('#skola .skola-plan-tlacitko')?.click();
        window.globus.posledniTiskPlanu = null;
        document.querySelector('#skola .skola-plan-trida[data-trida="3"]')?.click();
        for (let i = 0; i < 50 && !window.globus.posledniTiskPlanu?.contentDocument?.querySelector('table'); i += 1) await cekej(100);
        const d = window.globus.posledniTiskPlanu?.contentDocument;
        r.nadpis = d?.querySelector('h1')?.textContent || '';
        r.radku = d ? d.querySelectorAll('tr').length - 1 : 0;
        window.globus.posledniTiskPlanu?.remove();
        sk.seznam();
        return r;
      });
      ocekavej(plan.scenar.kroku === 5 && plan.scenar.minut === 45 && plan.scenar.polozek >= 8 && plan.scenar.odkaz, `škola: scénář hodiny (${JSON.stringify(plan.scenar)})`);
      ocekavej(plan.tretaci.length >= 10 && plan.tretaci.includes('Světové strany a mapa') && plan.prvaci >= 3 && /3\. třída/.test(plan.nadpis) && plan.radku === plan.tretaci.length,
        `škola: tematický plán k tisku (${JSON.stringify(plan)})`);
      ocekavej(!mapaUciva.chybi.length && !mapaUciva.nezname.length && mapaUciva.okruhu === 13 && mapaUciva.pokrokOk && /Lodě s\skontejnery|Doprava a\sprůmysl/.test(mapaUciva.nadpis),
        `škola: mapa učiva podle RVP (${JSON.stringify(mapaUciva)})`);
      ocekavej(znamky.bez && /^2 chvalitebně/.test(znamky.text) && znamky.hranice === '123455' && znamky.vypnuto === null, `škola: známka jako ve škole (${JSON.stringify(znamky)})`);
      // Lekce o skutečných velikostech (F096): třetí zastávka ukáže obrys Grónska přesunutý do Afriky, seznam ho uklidí.
      const velikosti = await page.evaluate(async () => {
        const sk = window.globus.skola;
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const obrys = async () => (await window.globus.map.getSource('porovnani')?.getData())?.features?.find((f) => f.geometry.type === 'MultiPolygon');
        sk.seznam();
        [...document.querySelectorAll('#skola .skola-filtr button')].find((b) => /Všechny/.test(b.textContent))?.click();
        [...document.querySelectorAll('#skola .vyprava-karta')].find((b) => /Jak velké jsou státy doopravdy/.test(b.textContent))?.click();
        await cekej(300);
        const prvni = !!(await obrys());
        for (let i = 0; i < 2; i += 1) {
          [...document.querySelectorAll('#skola button')].find((b) => /Další ▶/.test(b.textContent))?.click();
          await cekej(300);
        }
        let g = null;
        for (let i = 0; i < 40 && !g; i += 1) { g = await obrys(); if (!g) await cekej(150); }
        const body = g ? g.geometry.coordinates.flat(2) : [];
        const stredX = body.length ? body.reduce((a, p) => a + p[0], 0) / body.length : null;
        sk.seznam();
        await cekej(100);
        return { prvni, gronsko: !!g, stredX, po: !!(await obrys()) };
      });
      ocekavej(!velikosti.prvni && velikosti.gronsko && Math.abs(velikosti.stredX - 20) < 30 && !velikosti.po, `škola: lekce o skutečných velikostech (${JSON.stringify(velikosti)})`);
      // Lekce Pravěk a dinosauři (F023): zastávky přepínají pravěkou Zemi (250 → 200 mil. let), seznam lekcí ji zase zavře.
      const pravekLekce = await page.evaluate(async () => {
        const sk = window.globus.skola;
        const pr = window.globus.pravek;
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        sk.seznam();
        [...document.querySelectorAll('#skola .skola-filtr button')].find((b) => /Všechny/.test(b.textContent))?.click();
        [...document.querySelectorAll('#skola .vyprava-karta')].find((b) => /Pravěk a\sdinosauři/.test(b.textContent))?.click();
        for (let i = 0; i < 30 && !pr.otevreno; i += 1) await cekej(100);
        const prvni = [pr.otevreno, pr.era?.ma];
        [...document.querySelectorAll('#skola button')].find((b) => /Další ▶/.test(b.textContent))?.click();
        await cekej(300);
        const druha = pr.era?.ma;
        sk.zavri();
        await cekej(200);
        return { prvni, druha, po: pr.otevreno };
      });
      ocekavej(pravekLekce.prvni[0] === true && pravekLekce.prvni[1] === 250 && pravekLekce.druha === 200 && pravekLekce.po === false, `škola: lekce Pravěk a dinosauři (${JSON.stringify(pravekLekce)})`);
      // Lekce Měřítko mapy (F003): čtvrtá zastávka zapne pravítko, Praha–Brno vyjde asi 185 km, seznam lekcí pravítko vypne.
      const meritko = await page.evaluate(async () => {
        const sk = window.globus.skola;
        const m = window.globus.map;
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        sk.otevri();
        [...document.querySelectorAll('#skola .skola-filtr button')].find((b) => /Všechny/.test(b.textContent))?.click();
        [...document.querySelectorAll('#skola .vyprava-karta')].find((b) => /Měřítko mapy/.test(b.textContent))?.click();
        for (let i = 0; i < 3; i += 1) {
          await cekej(200);
          [...document.querySelectorAll('#skola button')].find((b) => /Další ▶/.test(b.textContent))?.click();
        }
        await cekej(300);
        const zapnuto = window.globus.mereniZapnute();
        for (const bod of [[14.42, 50.08], [16.608, 49.195]]) m.fire('click', { lngLat: { lng: bod[0], lat: bod[1] }, point: m.project(bod), originalEvent: {} });
        await cekej(200);
        const popisky = ((await m.getSource('mereni')?.getData())?.features || []).map((f) => f.properties?.text).filter(Boolean);
        sk.seznam();
        await cekej(100);
        const po = window.globus.mereniZapnute();
        sk.zavri();
        return { zapnuto, popisky, po };
      });
      ocekavej(meritko.zapnuto === true && meritko.popisky.some((t) => /^18\d\skm$/.test(t)) && meritko.po === false, `škola: lekce Měřítko mapy (${JSON.stringify(meritko)})`);
      // Lekce o podnebí (F005): u tropického pásu podnebný diagram Singapuru.
      const grafLekce = await page.evaluate(async () => {
        const sk = window.globus.skola;
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        sk.otevri();
        [...document.querySelectorAll('#skola .skola-filtr button')].find((b) => /Všechny/.test(b.textContent))?.click();
        [...document.querySelectorAll('#skola .vyprava-karta')].find((b) => /Podnebné pásy a\spočasí/.test(b.textContent))?.click();
        await cekej(200);
        [...document.querySelectorAll('#skola button')].find((b) => /Další ▶/.test(b.textContent))?.click();
        for (let i = 0; i < 40 && !document.querySelector('#skola .skola-graf svg'); i += 1) await cekej(100);
        const r = { popisek: document.querySelector('#skola .skola-graf figcaption')?.textContent, svg: !!document.querySelector('#skola .skola-graf svg') };
        sk.zavri();
        return r;
      });
      ocekavej(/Singapur/.test(grafLekce.popisek || '') && grafLekce.svg, `škola: graf podnebí v lekci (${JSON.stringify(grafLekce)})`);
      await page.evaluate(() => document.querySelector('#skola > .zavrit')?.click());

      // Výpravy, kartičky vlajek, pracovní list.
      await page.evaluate(() => window.globus.akce.vypravy());
      await page.waitForSelector('#vyprava:not([hidden]) .vyprava-karta', { timeout: 30_000 });
      const vyp3 = await page.$$eval('#vyprava .vyprava-karta strong', (b) => b.map((x) => x.textContent).join('|'));
      ocekavej(['Po stopách Karla IV.', 'Za českými rekordy', 'Za českými vynálezci a vědci'].every((n) => vyp3.includes(n)), 'výpravy třetí stovky');
      await page.evaluate(() => document.querySelector('#vyprava .zavrit')?.click());
      await page.evaluate(() => localStorage.removeItem('globus-karticky-vlajky'));
      await objevuj('Kartičky – vlajky');
      await page.waitForSelector('dialog#karticky[open] .karticka img', { timeout: 30_000 });
      const kv = await page.evaluate(() => {
        const okno = document.getElementById('karticky');
        const otazka = okno.querySelector('.karticka-otazka').textContent;
        [...okno.querySelectorAll('button')].find((b) => /Otočit/.test(b.textContent)).click();
        const odpoved = okno.querySelector('.karticka-odpoved')?.textContent;
        [...okno.querySelectorAll('button')].find((b) => /Nevěděl/.test(b.textContent)).click();
        const ulozeno = Object.keys(JSON.parse(localStorage.getItem('globus-karticky-vlajky') || '{}')).length;
        okno.close();
        return { otazka, odpoved, ulozeno };
      });
      ocekavej(/Čí je tahle vlajka/.test(kv.otazka) && kv.odpoved && kv.ulozeno === 1, `kartičky vlajek (${JSON.stringify(kv)})`);
      await objevuj('Hlavní města Evropy');
      await page.waitForFunction(() => window.globus.posledniTiskMest?.contentDocument?.querySelector('ol li'), null, { timeout: 30_000, polling: 'raf' });
      const list = await page.evaluate(() => {
        const ram = window.globus.posledniTiskMest;
        const d = ram.contentDocument;
        const v = { radky: d.querySelectorAll('body > ol > li').length, klic: d.querySelectorAll('.klic li').length, vlajky: d.querySelectorAll('body > ol img').length };
        ram.remove();
        return v;
      });
      ocekavej(list.radky >= 40 && list.klic === list.radky && list.vlajky >= 40, `pracovní list hlavní města Evropy (${JSON.stringify(list)})`);
    }

    krok('třetí stovka A+B: tematické mapy (měny, zásuvky, moře, hory, hranice…), rychlé kvízy, Město–jméno–zvíře, bingo, cesta po sousedech, výzva, tabulka');
    {
      // Tematické mapy: barva státu podle vybraného údaje.
      const tema = (klic) => page.evaluate(async (k) => {
        const sel = document.getElementById('tema-vyber');
        const leg = document.getElementById('legenda-tema');
        const predtim = leg?.firstElementChild;
        sel.value = k;
        sel.dispatchEvent(new Event('change'));
        await new Promise((ok) => setTimeout(ok, 400));
        // Mapy s daty (sporty, podnebí…) se na vytíženém stroji načítají déle – počkat na novou legendu (nejvýš 6 s),
        // jinak se přečtou barvy předchozí mapy.
        for (let i = 0; i < 48 && leg && (leg.firstElementChild === predtim || !leg.querySelectorAll('.legenda-trida').length); i += 1) await new Promise((ok) => setTimeout(ok, 125));
        await new Promise((ok) => setTimeout(ok, 150));
        const m = window.globus.map;
        const barva = (id) => m.getFeatureState({ source: 'staty', id }).tema;
        return { CZE: barva('CZE'), DEU: barva('DEU'), FRA: barva('FRA'), USA: barva('USA'), GBR: barva('GBR'), RUS: barva('RUS'), NPL: barva('NPL'), JPN: barva('JPN'),
          AUS: barva('AUS'), tridy: document.querySelectorAll('#legenda-tema .legenda-trida').length };
      }, klic);
      await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click(); });
      await page.evaluate(() => window.globus.akce.temaMapa());
      await page.waitForSelector('#tema-vyber', { timeout: 30_000 });
      const meny = await tema('meny');
      ocekavej(meny.CZE === '#1098ad' && meny.USA === '#2f9e44' && meny.FRA === '#2b6fd6' && meny.tridy >= 6, `mapa měn (${JSON.stringify(meny)})`);
      const fotbal = await tema('fotbal');
      ocekavej(fotbal.FRA === '#fcc419' && fotbal.GBR === '#ffec99' && fotbal.USA === '#74c0fc' && fotbal.DEU === '#f76707' && !fotbal.CZE && fotbal.tridy === 6, `mapa mistrů světa ve fotbale (${JSON.stringify(fotbal)})`);
      const letni = await tema('letniCas');
      ocekavej(letni.CZE === '#f08c00' && letni.USA === '#f08c00' && letni.JPN === '#e2dccf' && letni.RUS === '#e2dccf', `mapa letního času (${JSON.stringify(letni)})`);
      const sporty = await tema('sport');
      ocekavej(sporty.CZE === '#1c7ed6' && sporty.USA === '#f76707' && sporty.GBR === '#2f9e44' && sporty.AUS === '#ae3ec9' && sporty.JPN === '#e03131' && !sporty.RUS,
        `mapa slavných sportů (${JSON.stringify(sporty)})`);
      const zas = await tema('zasuvky');
      ocekavej(zas.CZE === '#1c7ed6' && zas.GBR === '#e03131' && zas.USA === '#2f9e44' && zas.AUS === '#f59f00', `mapa zásuvek (${JSON.stringify(zas)})`);
      const more = await tema('more');
      ocekavej(more.CZE === '#e8a33d' && more.FRA === '#4dabf7', `moře a vnitrozemí (${JSON.stringify(more)})`);
      const hory = await tema('hory');
      ocekavej(hory.NPL === '#ffffff' && hory.CZE === '#b5d98f', `nejvyšší hory (${JSON.stringify(hory)})`);
      const vetsi = await tema('vetsiNezCesko');
      ocekavej(vetsi.RUS === '#4c2a85' && vetsi.CZE === '#b197fc', `kolikrát větší než Česko (${JSON.stringify(vetsi)})`);
      const hranice = await tema('hraniceOdCeska');
      ocekavej(hranice.CZE === '#d6336c' && hranice.DEU === '#f76707' && hranice.FRA === '#fab005' && hranice.GBR === '#dee2e6', `kolik hranic od Česka (${JSON.stringify(hranice)})`);
      const sous = await tema('sousede');
      ocekavej(sous.CZE === '#fab005' && sous.JPN === '#a5d8ff', `počet sousedů (${JSON.stringify(sous)})`);
      const obd = await tema('obdobi');
      ocekavej(obd.CZE && obd.AUS && obd.CZE !== obd.AUS, `roční období (sever a jih opačně) (${JSON.stringify(obd)})`);
      const den = await tema('delkaDne');
      const hod = await tema('hodiny');
      const pasma = await tema('pasma');
      // Kde už je zítra: barva Česka podle data v Praze proti datu v tomhle počítači (CI běží v UTC).
      const zitra = await tema('zitra');
      const zitraCesko = await page.evaluate(() => { const den = (o = {}) => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', ...o }).format(new Date());
        const tam = den({ timeZone: 'Europe/Prague' }); const tady = den(); return tam > tady ? '#f59f00' : tam < tady ? '#7048e8' : '#4dabf7'; });
      ocekavej(zitra.CZE === zitraCesko, `mapa Kde už je zítra (${JSON.stringify({ CZE: zitra.CZE, ocekavano: zitraCesko, KIR: zitra.KIR, USA: zitra.USA })})`);
      const slavi = await tema('slavi');
      ocekavej(den.CZE && hod.CZE && pasma.RUS === '#7048e8' && slavi.CZE, `délka dne, hodiny, pásma, svátky (${JSON.stringify([den.CZE, hod.CZE, pasma.RUS, slavi.CZE])})`);
      await page.evaluate(() => { window.globus.kviz.chybyDb = { ...window.globus.kviz.chybyDb, staty: { ...(window.globus.kviz.chybyDb.staty || {}), FRA: 5 } }; });
      const chyby = await tema('chyby');
      ocekavej(chyby.FRA === '#e03131', `mapa mých chyb (${JSON.stringify(chyby)})`);
      // Tematické mapy pro barvoslepé (C026): hustota zalidnění stupnicí viridis (nejhustší tmavě fialová), po vypnutí zpět.
      const hustota = await tema('hustota');
      const cbTema = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const m = window.globus.map;
        const r = {};
        document.dispatchEvent(new CustomEvent('globus-pristupnost', { detail: { barvoslepost: true } }));
        await cekej(400);
        r.BGD = m.getFeatureState({ source: 'staty', id: 'BGD' }).tema;
        r.legenda = document.querySelector('#legenda-tema .krajina-barva')?.getAttribute('style') || '';
        document.dispatchEvent(new CustomEvent('globus-pristupnost', { detail: { barvoslepost: false } }));
        await cekej(400);
        r.zpet = m.getFeatureState({ source: 'staty', id: 'BGD' }).tema;
        return r;
      });
      ocekavej(hustota.CZE && cbTema.BGD === '#440154' && /#fde725|253, 231, 37/.test(cbTema.legenda) && cbTema.zpet === '#8f1d2c', `tematická mapa pro barvoslepé (${JSON.stringify(cbTema)})`);
      await tema('zadne');

      // Rychlé kvízy: každý generátor dá smysluplné otázky (správná odpověď je mezi možnostmi, možnosti se neopakují).
      const gen = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/kvizy3.js?v=${v}`);
        const info = window.globus.kviz.api.info();
        const jizda = await (await fetch(`data/jizda.json?v=${v}`)).json();
        const sady = { meny: m.otazkyMeny(info), hory: m.otazkyHory(info), hodiny: m.otazkyHodiny(info), jizda: m.otazkyJizda(info, jizda), pravdaLez: m.otazkyPravdaLez(info),
          svetadily: m.otazkySvetadily(info), sousede: m.otazkySousede(info), vicNezCesko: m.otazkyVicNezCesko(info),
          more: m.otazkyMore(info, new Set(['CZE', 'CHE', 'AUT', 'SVK', 'HUN', 'MNG', 'BOL', 'NPL']), new Set(['KAZ'])),
        pravopis: m.otazkyPravopis(), pridavna: m.otazkyPridavna(), anglicky: m.otazkyAnglicky(),
        sousedeCeska: m.otazkySousedeCeska(info), spz: m.otazkySpz(), horyPohori: m.otazkyHoryPohori(), podobneVlajky: m.otazkyPodobneVlajky(info),
        teplo: m.otazkyTeplo(info, (await (await fetch(`data/podnebi.json?v=${v}`)).json()).mesta),
        denNoc: m.otazkyDenNoc(info, await (await fetch(`data/mesta.json?v=${v}`)).json()), vanoce: m.otazkyVanoce(info), pohadky: m.otazkyPohadky(info),
        slavniCesi: m.otazkySlavniCesi(await (await fetch(`data/osobnosti.json?v=${v}`)).json()), jmena: m.otazkyStaraJmena(info), vyznam: m.otazkyVyznamJmen(info), ceskaMista: m.otazkyCeskaMista(), dalnice: m.otazkyDalnice(), tradice: m.otazkyTradice(), lodniCesta: m.otazkyLodniCesta(), mladeStaty: m.otazkyMladeStaty(info), obyvatele: m.otazkyObyvatele(info), cteni: m.otazkyCteni(info, 3), matika: m.otazkyMatika(info), proc: m.otazkyProc(), pouste: m.otazkyPouste(info), objevitele: m.otazkyObjevitele(), zajimavosti: m.otazkyZajimavosti(), rekyStaty: m.otazkyRekyStaty(info), pisma: m.otazkyPisma(info),
          symboly: [...Array(6)].flatMap(() => m.otazkySymboly(info)), sport: [...Array(4)].flatMap(() => m.otazkySport(info)),
          drive: [...Array(3)].flatMap(() => m.otazkyDrive()),
          najdiVlajku: m.otazkyNajdiVlajku(info),
          zasuvky: [...Array(3)].flatMap(() => m.otazkyZasuvky(info, () => document.createElementNS('http://www.w3.org/2000/svg', 'svg'))),
          dinosauri: [...Array(3)].flatMap(() => m.otazkyDinosauri()),
          rise: m.otazkyRise(info, await (await fetch(`data/dejiny_staty.json?v=${v}`)).json()),
          polokoule: m.otazkyPolokoule(info, await (await fetch(`data/mesta.json?v=${v}`)).json()),
          povrchy: m.otazkyPovrchPlanet(),
          pozdravy: [...Array(3)].flatMap(() => m.otazkyPozdravy()),
          letadlo: [...m.otazkyLetadlo(info, await (await fetch(`data/mesta.json?v=${v}`)).json()),
            ...m.otazkyLetadlo(info, await (await fetch(`data/mesta.json?v=${v}`)).json(), { n: 'Brno', bod: [16.6083, 49.1953] })],
          okoli: m.otazkyOkoli(await (await fetch(`data/cesko_obce.json?v=${v}`)).json(), { n: 'Brno', bod: [16.6083, 49.1953] }) };
        const spatne = [];
        // Poznáš planetu? – každý obrázek povrchu se dá načíst.
        for (const o of m.otazkyPovrchPlanet(9)) {
          const url = o.obrazek.style.backgroundImage.replace(/^url\(["']?|["']?\)$/g, '');
          if (!(await fetch(url)).ok) spatne.push(`povrchy: chybí obrázek ${url}`);
        }
        for (const [k, o] of Object.entries(sady)) {
          if (o.length < 6) spatne.push(`${k}: jen ${o.length} otázek`);
          for (const x of o) if (!x.q || !x.moznosti.includes(x.a) || new Set(x.moznosti).size !== x.moznosti.length) spatne.push(`${k}: ${x.q} → ${x.a} / ${x.moznosti.join('|')}`);
        }
        return spatne;
      });
      ocekavej(gen.length === 0, `rychlé kvízy – špatné otázky: ${gen.slice(0, 4).join(' ; ')}`);
      // Poznáš zásuvku? (D057): v otázce je obrázek zásuvky; k naší zásuvce nejsou návnadou státy, které ji mají taky.
      const zasuvkyKviz = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/kvizy3.js?v=${v}`);
        const info = window.globus.kviz.api.info();
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const svg = () => document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        const jmeno = (id) => info[id].name;
        const majiINasi = ['ITA', 'DNK', 'CHE', 'ISR', 'BRA', 'IND', 'ZAF', 'CHN', 'ARG'].map(jmeno);
        const britska = ['GBR', 'IRL', 'MLT', 'CYP', 'SGP', 'MYS'].map(jmeno);
        const spatne = [];
        let pocet = 0;
        for (let k = 0; k < 15; k += 1) for (const o of m.otazkyZasuvky(info, svg)) {
          if (!o.obrazek) spatne.push(`bez obrázku: ${o.q}`);
          if (o.moznosti.length !== 4) continue;
          pocet += 1;
          const navnady = o.moznosti.filter((x) => x !== o.a);
          if (o.typ.startsWith('C/E/F') && navnady.some((x) => majiINasi.includes(x))) spatne.push(`naše: ${o.moznosti.join('|')}`);
          if (o.typ.startsWith('G') && !britska.includes(o.a)) spatne.push(`britská: ${o.a}`);
          if (o.typ.startsWith('A/B') && navnady.includes(jmeno('CHN'))) spatne.push(`americká: ${o.moznosti.join('|')}`);
          if (o.typ.startsWith('N') && navnady.includes(jmeno('ZAF'))) spatne.push(`brazilská: ${o.moznosti.join('|')}`);
          if (/^(J|N|D\/M) /.test(o.typ) && navnady.some((x) => ['CHE', 'BRA', 'IND', 'ZAF'].map(jmeno).includes(x))) spatne.push(`podobné trojúhelníky: ${o.moznosti.join('|')}`);
          if (/^(I|H) /.test(o.typ) && navnady.some((x) => ['AUS', 'NZL', 'CHN', 'ARG', 'ISR'].map(jmeno).includes(x))) spatne.push(`podobné štěrbiny: ${o.moznosti.join('|')}`);
          if (!o.vysvetleni.includes(o.a)) spatne.push(`vysvětlení bez odpovědi: ${o.vysvetleni}`);
        }
        window.globus.rychlyKviz('zasuvky');
        for (let i = 0; i < 100 && !document.querySelector('dialog[open] .kvizy3-obrazek svg.zasuvka-obrazek'); i += 1) await cekej(100);
        const ui = { obrazek: !!document.querySelector('dialog[open] .kvizy3-obrazek [role=img] svg.zasuvka-obrazek'), otazka: document.querySelector('dialog[open] .kvizy3-otazka')?.textContent };
        for (const d of document.querySelectorAll('dialog[open]')) d.close();
        return { pocet, spatne, ui };
      });
      // iPad na šířku a MacBook Air (A087, A088): otázka i všechny možnosti rychlých kvízů se vejdou bez rolování.
      const rozlozeni = [];
      for (const [w, v] of [[1024, 768], [1440, 720]]) {
        await page.setViewportSize({ width: w, height: v });
        rozlozeni.push(...await page.evaluate(async (vel) => {
          const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
          const out = [];
          for (const k of ['meny', 'zasuvky', 'najdiVlajku', 'cteni']) {
            for (const d of document.querySelectorAll('dialog[open]')) d.close();
            window.globus.rychlyKviz(k);
            for (let i = 0; i < 100 && !document.querySelector('dialog[open] .kviz-moznost'); i += 1) await cekej(100);
            await cekej(300);
            const ms = [...document.querySelectorAll('dialog[open] .kviz-moznost')];
            const otazka = document.querySelector('dialog[open] .kvizy3-otazka');
            const mimo = [...ms, otazka].filter((e) => { const r = e?.getBoundingClientRect(); return !r || r.bottom > innerHeight + 1 || r.top < -1; });
            if (!ms.length || mimo.length) out.push(`${vel} ${k}: ${ms.length} možností, ${mimo.length} mimo obrazovku`);
          }
          for (const d of document.querySelectorAll('dialog[open]')) d.close();
          return out;
        }, `${w}×${v}`));
      }
      await page.setViewportSize({ width: 1280, height: 800 });
      ocekavej(!rozlozeni.length, `rychlé kvízy na iPadu a MacBooku bez rolování (${rozlozeni.join('; ')})`);
      // Seřaď události (D046): čtyři události seřadit klepáním; správné pořadí = 4 body a jde se na další kolo.
      const osaHra = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        window.globus.posledniSerazeni = null;
        window.globus.akce.seradUdalosti();
        for (let i = 0; i < 100 && !window.globus.posledniSerazeni; i += 1) await cekej(100);
        const u = window.globus.posledniSerazeni?.udalosti || [];
        const roky = u.map((x) => x.rok);
        const rozestup = Math.min(...roky.flatMap((a, i) => roky.slice(i + 1).map((b) => Math.abs(a - b))));
        for (const x of [...u].sort((a, b) => a.rok - b.rok)) [...document.querySelectorAll('#kvizy3 .serad-karta')].find((b) => b.dataset.udalost === x.text)?.click();
        const v = { karet: u.length, rozestup, zprava: document.querySelector('#kvizy3 .kviz-zprava')?.textContent };
        [...document.querySelectorAll('#kvizy3 button')].find((b) => /Další kolo/.test(b.textContent))?.click();
        v.kolo = document.querySelector('#kvizy3 .nadtitul')?.textContent;
        document.getElementById('kvizy3')?.close();
        return v;
      });
      ocekavej(osaHra.karet === 4 && osaHra.rozestup >= 40 && /Přesně tak/.test(osaHra.zprava || '') && /Kolo 2 z\s5 · ★ 4/.test(osaHra.kolo || ''), `seřaď události (${JSON.stringify(osaHra)})`);
      // Známka i v rychlém kvízu (J020): se zapnutým známkováním ukáže výsledek „1 výborně“, bez něj nic.
      const znamkaKviz = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/kvizy3.js?v=${v}`);
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const hraj = async () => {
          m.hrajSadu('Test známky', [{ q: 'Kolik je 1 + 1?', a: '2', moznosti: ['2', '3'] }]);
          document.querySelector('#kvizy3 .kviz-moznost[data-moznost="2"]').click();
          for (let i = 0; i < 40 && !document.querySelector('#kvizy3 .kvizy3-vysledek'); i += 1) await cekej(100);
          await cekej(400);
          const z = document.querySelector('#kvizy3 .skola-znamka');
          return z && !z.hidden ? z.textContent : '';
        };
        localStorage.setItem('globus-skola-znamky', '1');
        const se = await hraj();
        localStorage.removeItem('globus-skola-znamky');
        const bez = await hraj();
        document.getElementById('kvizy3')?.close();
        return { se, bez };
      });
      ocekavej(/^1 výborně/.test(znamkaKviz.se) && znamkaKviz.bez === '', `známka v rychlém kvízu (${JSON.stringify(znamkaKviz)})`);
      // Deník počasí (F065): zápis dneška (sluníčko, 12 °C, fouká) a přehled posledních sedmi dní.
      const denikPocasi = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const pred = localStorage.getItem('globus-pocasi-denik');
        window.globus.akce.pocasiDenik();
        for (let i = 0; i < 60 && !document.querySelector('dialog#pocasi-denik[open]'); i += 1) await cekej(100);
        const d = document.getElementById('pocasi-denik');
        d.querySelector('.pocasi-volba[data-hodnota="slunce"]').click();
        for (let i = 0; i < 2; i += 1) d.querySelector('.pocasi-plus').click();
        d.querySelector('.pocasi-volba[data-hodnota="vitr"]').click();
        const v = { stupne: d.querySelector('.pocasi-stupne')?.textContent, zvoleno: d.querySelector('.pocasi-volba[data-hodnota="slunce"]')?.getAttribute('aria-checked'),
          dnu: d.querySelectorAll('.pocasi-tyden li').length, shrnuti: d.querySelector('.pocasi-shrnuti')?.textContent };
        d.close();
        if (pred === null) localStorage.removeItem('globus-pocasi-denik'); else localStorage.setItem('globus-pocasi-denik', pred);
        return v;
      });
      ocekavej(denikPocasi.stupne === '12 °C' && denikPocasi.zvoleno === 'true' && denikPocasi.dnu === 7 && /☀️ slunečno 1×/.test(denikPocasi.shrnuti || ''),
        `deník počasí (${JSON.stringify(denikPocasi)})`);
      // Změř stín (F064): tyč 100 cm a stín 100 cm = Slunce 45°; výpočet výšky Slunce sedí na slunovrat i rovnodennost.
      const stinTest = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/stin.js?v=${v}`);
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const P = [14.42, 50.087];
        const leto = m.vyskaSlunceStupne(P, new Date('2026-06-21T11:07:00Z'));
        const zima = m.vyskaSlunceStupne(P, new Date('2026-12-21T11:00:00Z'));
        window.globus.akce.zmerStin();
        for (let i = 0; i < 60 && !document.querySelector('dialog#mereni-stinu[open]'); i += 1) await cekej(100);
        const d = document.getElementById('mereni-stinu');
        const [vyska, stin] = d.querySelectorAll('.stin-vstup');
        vyska.value = '100';
        stin.value = '100';
        d.querySelector('.stin-spocitej').click();
        const text = d.querySelector('.stin-vysledek')?.textContent || '';
        d.close();
        return { leto: Math.round(leto * 10) / 10, zima: Math.round(zima * 10) / 10, text: text.slice(0, 160) };
      });
      ocekavej(Math.abs(stinTest.leto - 63.3) < 0.6 && Math.abs(stinTest.zima - 16.5) < 0.6 && /Slunce 45° nad obzorem/.test(stinTest.text) && /Podle výpočtu/.test(stinTest.text),
        `změř stín (${JSON.stringify(stinTest)})`);
      // Cesta snů (F067): Praha → Paříž → Řím z karty státu (tlačítko) i z modulu; součet kilometrů a čára na glóbu.
      const cestaSnu = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/cesta-snu.js?v=${v}`);
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const pred = localStorage.getItem('globus-cesta-snu');
        localStorage.setItem('globus-cesta-snu', '[]');
        m.pridejMisto({ nazev: 'Česko', bod: [14.42, 50.087], ikona: '🇨🇿' });
        window.globus.ukazStat('FRA');
        for (let i = 0; i < 60 && !document.querySelector('#info:not([hidden]) .karta-cesta-snu'); i += 1) await cekej(100);
        document.querySelector('#info .karta-cesta-snu').click();
        for (let i = 0; i < 40 && m.nactiCestu().length < 2; i += 1) await cekej(100);
        const dvakrat = m.pridejMisto({ nazev: 'Francie', bod: [2.35, 48.86] });
        m.pridejMisto({ nazev: 'Itálie', bod: [12.5, 41.9], ikona: '🇮🇹' });
        window.globus.akce.cestaSnu();
        for (let i = 0; i < 60 && !document.querySelector('dialog#cesta-snu[open]'); i += 1) await cekej(100);
        const d = document.getElementById('cesta-snu');
        const vysledek = { nazvy: m.nactiCestu().map((x) => x.nazev).join('>'), dvakrat, radku: d.querySelectorAll('.cesta-snu-seznam li').length,
          km: Math.round(m.celkemKm() / 100) * 100, souhrn: d.querySelector('.cesta-snu-souhrn')?.textContent || '' };
        d.querySelector('.cesta-snu-ukazat').click();
        await cekej(300);
        const data = await window.globus.map.getSource('cesta-snu')?.getData();
        vysledek.car = (data?.features || []).filter((f) => f.geometry.type === 'LineString').length;
        vysledek.zastavek = (data?.features || []).filter((f) => f.geometry.type === 'Point').length;
        document.querySelector('#info .info-ovladani .zavrit')?.click();
        if (pred === null) localStorage.removeItem('globus-cesta-snu'); else localStorage.setItem('globus-cesta-snu', pred);
        window.globus.map.getSource('cesta-snu')?.setData({ type: 'FeatureCollection', features: [] });
        return vysledek;
      });
      ocekavej(cestaSnu.nazvy === 'Česko>Francie>Itálie' && cestaSnu.dvakrat === 0 && cestaSnu.radku === 3 && cestaSnu.km >= 1800 && cestaSnu.km <= 2300
        && /Celkem/.test(cestaSnu.souhrn) && cestaSnu.car === 2 && cestaSnu.zastavek === 3, `cesta snů (${JSON.stringify(cestaSnu)})`);
      ocekavej(zasuvkyKviz.pocet >= 60 && zasuvkyKviz.spatne.length === 0 && zasuvkyKviz.ui.obrazek && /zásuvk/.test(zasuvkyKviz.ui.otazka || ''),
        `kvíz Poznáš zásuvku? (${JSON.stringify({ ...zasuvkyKviz, spatne: zasuvkyKviz.spatne.slice(0, 4) })})`);
      // Každý rychlý kvíz spuštěný jako z Objevuj (D086): právě jedna správná odpověď, možnosti se neopakují ani po
      // zjednodušení (velikost písmen, mezery, emoji), nikde „undefined“. Státy na dvou světadílech bez druhého světadílu.
      const vsechnyKvizy = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/kvizy3.js?v=${v}`);
        const { DRUHY_SVETADIL } = await import(`/assets/jmena-statu.js?v=${v}`);
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        // U pravopisu (presne) rozhoduje velikost písmen – tam se možnosti liší jen jí.
        const norm = (x, presne) => (presne ? String(x) : String(x).toLowerCase()).replace(/[^\p{L}\p{N}]+/gu, '');
        const spatne = [];
        let pocet = 0;
        // Nové rychlé kvízy z vrstev a dat zvířat (K273): aspoň 10 otázek (Sedm divů přírody jich má 7) a buď dvě možnosti
        // (které je větší, pravda/lež), nebo aspoň čtyři různé.
        const NOVE = ['historieStatu', 'vznikStatu', 'prostrediZvirat', 'zvireStatu', 'potravaZvirat', 'velikostZvirat', 'rychlostZvirat', 'ohrozeniZvirat',
          'rostlinyCeska', 'kdyKvete', 'pravdaLezZvirata', 'nepatriZvirata', 'rostlinySveta', 'okresyKraje', 'povestiKraj', 'vynalezyStat', 'ohrozenaStat',
          'nastrojeStat', 'lazneCeska', 'vyrobaCeska', 'technikaCeska', 'prehradyCeska', 'pamatkyMest', 'zvirataCeska', 'divyPrirody', 'gejziry', 'solnaJezera',
          'majaky', 'orloje', 'trojmezi', 'sporty', 'hracky', 'starovek', 'nejstarsiMesta', 'mestaNaVode', 'lode', 'rekordniZvirata', 'barevnaMista', 'pravekLide',
          'ostrovyZvirat', 'knihy', 'rozhlednyVyssi', 'panovniciDriv', 'cyklostezky'];
        for (const k of NOVE) if (!m.RYCHLE_KVIZY[k]) spatne.push(`${k}: nový rychlý kvíz chybí`);
        for (const k of Object.keys(m.RYCHLE_KVIZY).filter((x) => x !== 'okoli')) {
          window.globus.posledniRychlaSada = null;
          window.globus.rychlyKviz(k);
          for (let i = 0; i < 100 && window.globus.posledniRychlaSada?.klic !== k; i += 1) await cekej(100);
          const sada = window.globus.posledniRychlaSada?.otazky;
          if (!sada?.length) { spatne.push(`${k}: žádné otázky`); continue; }
          if (NOVE.includes(k)) {
            const pocty = sada.map((o) => (o.moznosti || []).length);
            if (sada.length < (k === 'divyPrirody' ? 7 : 10)) spatne.push(`${k}: jen ${sada.length} otázek`);
            if (!pocty.every((x) => x === 2) && Math.min(...pocty) < 4) spatne.push(`${k}: otázka s ${Math.min(...pocty)} možnostmi`);
            // Předškolák (K256): i nové kvízy nabídnou jen dvě možnosti a správná je mezi nimi.
            const malyPred = document.body.classList.contains('predskolak');
            document.body.classList.add('predskolak');
            if (!sada.every((o) => { const n = m.moznostiProVek(o); return n.length === 2 && n.includes(o.a); })) spatne.push(`${k}: předškolák nemá dvě možnosti`);
            if (!malyPred) document.body.classList.remove('predskolak');
          }
          for (const o of sada) {
            pocet += 1;
            const moz = o.moznosti || [];
            const text = [o.q, o.a, ...moz, o.vysvetleni || ''].join(' ');
            if (!o.q || moz.length < 2) spatne.push(`${k}: málo možností – ${o.q}`);
            if (moz.filter((x) => x === o.a).length !== 1) spatne.push(`${k}: správná odpověď ${moz.filter((x) => x === o.a).length}× – ${o.q} → ${o.a}`);
            if (new Set(moz.map((x) => norm(x, o.presne))).size !== moz.length) spatne.push(`${k}: podobné možnosti – ${o.q}: ${moz.join(' | ')}`);
            if (/\b(undefined|null|NaN)\b|\[object /.test(text)) spatne.push(`${k}: prázdná hodnota – ${text.slice(0, 80)}`);
          }
          for (const d of document.querySelectorAll('dialog[open]')) d.close();
        }
        // Státy na dvou světadílech: druhý světadíl nesmí být mezi možnostmi a tvrzení o něm nesmí být „lež“.
        const info = window.globus.kviz.api.info();
        const jen = Object.fromEntries(Object.keys(DRUHY_SVETADIL).filter((id) => info[id]).map((id) => [id, info[id]]));
        const nazvy = { evropa: 'Evropa', asie: 'Asie', afrika: 'Afrika', oceanie: 'Austrálie a Oceánie' };
        for (const o of m.otazkySvetadily(jen, 20)) {
          const druhy = nazvy[DRUHY_SVETADIL[o.stat.id]];
          if (o.moznosti.some((x) => x.endsWith(druhy))) spatne.push(`světadíly: ${o.q} nabízí i ${druhy}`);
        }
        for (const o of m.otazkyPravdaLez({ ...jen, FRA: info.FRA, BRA: info.BRA }, 60)) {
          const t = o.q.match(/^(.+) leží ve světadílu (.+)\.$/);
          const s = t && Object.values(jen).find((x) => x.name === t[1]);
          const id = s && Object.keys(jen).find((x) => jen[x] === s);
          if (id && o.a === '❌ Lež' && (t[2] === nazvy[DRUHY_SVETADIL[id]] || t[2] === nazvy[s.kont])) spatne.push(`pravda/lež: „${o.q}“ není lež`);
        }
        return { pocet, spatne };
      });
      ocekavej(vsechnyKvizy.pocet > 300 && vsechnyKvizy.spatne.length === 0, `všechny rychlé kvízy – ${vsechnyKvizy.pocet} otázek, chyby: ${vsechnyKvizy.spatne.slice(0, 4).join(' ; ')}`);
      // Hlasem „ukaž gejzíry“ / „schovej gejzíry“ (K240) a „kvíz historie“ (K241); předškolák má větší ikonky vrstev i zvířat (K261).
      const hlasVrstvy = await page.evaluate(async () => {
        const g = window.globus;
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const cb = (id) => !!document.getElementById(`vrstva-${id}`)?.checked;
        const r = {};
        g.povel('ukaž gejzíry');
        for (let i = 0; i < 50 && !g.map.getLayer('body-gejziry'); i += 1) await cekej(100);
        r.zapnuto = cb('gejziry');
        const velikost = () => g.map.getLayoutProperty('body-gejziry', 'icon-size')?.[4];
        r.bezne = velikost();
        const maly = document.body.classList.contains('predskolak');
        document.body.classList.add('predskolak');
        document.dispatchEvent(new CustomEvent('globus-rezim', { detail: { predskolak: true } }));
        r.velke = velikost();
        g.povel('ukaž zvířata');
        r.zvirata = g.map.getLayoutProperty('zvirata-ikony', 'icon-size')?.[4];
        if (!maly) document.body.classList.remove('predskolak');
        document.dispatchEvent(new CustomEvent('globus-rezim', { detail: { predskolak: maly } }));
        r.zpet = velikost();
        g.povel('schovej zvířata');
        g.povel('schovej gejzíry');
        r.vypnuto = !cb('gejziry') && !cb('zvirata');
        g.posledniRychlaSada = null;
        g.povel('kvíz historie');
        for (let i = 0; i < 100 && g.posledniRychlaSada?.klic !== 'historieStatu'; i += 1) await cekej(100);
        r.kviz = g.posledniRychlaSada?.klic;
        for (const d of document.querySelectorAll('dialog[open]')) d.close();
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const { RYCHLE_KVIZY } = await import(`/assets/kvizy3.js?v=${v}`);
        r.chybiKvizy = Object.entries(g.kvizyHlasem).filter(([, k]) => !RYCHLE_KVIZY[k]).map(([slovo]) => slovo);
        return r;
      });
      ocekavej(hlasVrstvy.zapnuto && hlasVrstvy.bezne === 0.55 && Math.abs(hlasVrstvy.velke - 0.55 * 1.35) < 1e-9 && Math.abs(hlasVrstvy.zvirata - 0.5 * 1.35) < 1e-9
        && hlasVrstvy.zpet === 0.55 && hlasVrstvy.vypnuto && hlasVrstvy.kviz === 'historieStatu' && !hlasVrstvy.chybiKvizy.length,
        `hlasem vrstvy a kvízy, větší ikonky pro předškoláky (${JSON.stringify(hlasVrstvy)})`);
      // Filtr Zvířat světa (K035, K234): prostředí a světadíl v legendě; světadíly bodů (tygr v Přímoří je Asie, medvěd lední
      // na Špicberkách Evropa, keporkak u Havaje moře); znaky prostředí pro barvoslepé (K254); hledání „savana“ (K262).
      const filtrZv = await page.evaluate(async () => {
        const g = window.globus;
        const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
        const filtr = () => JSON.stringify(g.map.getFilter('zvirata-ikony') || null);
        const leg = () => document.querySelector('#legenda-mapy');
        g.povel('ukaž zvířata');
        for (let i = 0; i < 100 && !leg()?.querySelector('.legenda-filtr[data-filtr="savana"]'); i += 1) await cekej(100);
        const r = { radku: leg()?.querySelectorAll('.legenda-filtr').length || 0, svetadilu: leg()?.querySelectorAll('.filtr-zvirat-kont .stitek').length || 0 };
        leg().querySelector('.legenda-filtr[data-filtr="savana"]').click();
        for (let i = 0; i < 50 && !/savana/.test(filtr()); i += 1) await cekej(100);
        r.savana = filtr();
        r.aktivni = leg().querySelector('.legenda-filtr.aktivni')?.dataset.filtr;
        leg().querySelector('.filtr-zvirat-kont [data-kont="afrika"]').click();
        for (let i = 0; i < 100 && !/afrika/.test(filtr()); i += 1) await cekej(100);
        r.afrika = filtr();
        for (let i = 0; i < 30 && !/Afriky/.test(document.querySelector('#stav')?.textContent || ''); i += 1) await cekej(100);
        r.stav = document.querySelector('#stav')?.textContent || '';
        const z = await g.kontinentyZvirat();
        const kont = (jmeno, x) => z.features.find((f) => f.properties.name === jmeno && Math.round(f.geometry.coordinates[0]) === x)?.properties.kont;
        r.kont = [kont('Tygr', 134), kont('Medvěd lední', 16), kont('Keporkak', -157), kont('Lev', 35), kont('Klokan rudý', 134), kont('Tučňák císařský', -57)];
        r.bezKont = z.features.filter((f) => !f.properties.kont).length;
        leg().querySelector('.filtr-zvirat-kont [data-kont=""]').click();
        leg().querySelector('.legenda-filtr[data-filtr="savana"]').click();
        for (let i = 0; i < 50 && filtr() !== 'null'; i += 1) await cekej(100);
        r.vse = filtr();
        // Barvy pro barvoslepé: znak prostředí v legendě.
        const pred = localStorage.getItem('globus-pristupnost');
        localStorage.setItem('globus-pristupnost', JSON.stringify({ ...JSON.parse(pred || '{}'), barvoslepost: true }));
        document.dispatchEvent(new CustomEvent('globus-pristupnost', { detail: { barvoslepost: true } }));
        for (let i = 0; i < 30 && !leg()?.querySelector('.legenda-filtr[data-filtr="les"] .legenda-mapy-barva')?.textContent; i += 1) await cekej(100);
        r.znaky = [...leg().querySelectorAll('.legenda-filtr .legenda-mapy-barva')].map((x) => x.textContent).join('');
        if (pred === null) localStorage.removeItem('globus-pristupnost'); else localStorage.setItem('globus-pristupnost', pred);
        document.dispatchEvent(new CustomEvent('globus-pristupnost', { detail: { barvoslepost: false } }));
        g.povel('schovej zvířata');
        // Hledání „savana“ → zvířata savany (vrstva zapnutá s filtrem) a rostliny savany.
        const index = await g.hledani.pripravit();
        r.hledani = index.filter((e) => e.druh === 'prostredi').length;
        const e = index.find((x) => x.druh === 'prostredi' && x.co === 'zvirata' && x.k === 'savana');
        g.hledani.onVyber(e);
        for (let i = 0; i < 80 && !/savana/.test(filtr()); i += 1) await cekej(100);
        r.zHledani = [filtr(), !!document.getElementById('vrstva-zvirata')?.checked];
        g.povel('schovej zvířata');
        await cekej(300);
        r.poVypnuti = filtr();
        return r;
      });
      ocekavej(filtrZv.radku === 9 && filtrZv.svetadilu === 9 && /"biom"\],"savana"/.test(filtrZv.savana) && filtrZv.aktivni === 'savana'
        && /"kont"\],"afrika"/.test(filtrZv.afrika) && /"biom"\],"savana"/.test(filtrZv.afrika) && /Jen zvířata Afriky – savany/.test(filtrZv.stav)
        && filtrZv.kont.join() === 'asie,evropa,more,afrika,oceanie,antarktida' && !filtrZv.bezKont && filtrZv.vse === 'null'
        && filtrZv.znaky === '▲■●★♣◆✱≈▼' && filtrZv.hledani === 18 && /savana/.test(filtrZv.zHledani[0]) && filtrZv.zHledani[1] && filtrZv.poVypnuti === 'null',
      `filtr Zvířat světa, znaky prostředí a hledání podle prostředí (${JSON.stringify(filtrZv)})`);
      // Diktát (F074): hodnocení napsaného slova (velká písmena, háčky) a jedno kolo v okně.
      const diktatHra = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/diktat.js?v=${v}`);
        const hod = [m.hodnoceni('Německo', ' Německo ')[0], m.hodnoceni('Německo', 'německo')[1], m.hodnoceni('Německo', 'Nemecko')[1],
          m.hodnoceni('Ústí nad Labem', 'Ústí Nad Labem')[1], m.hodnoceni('Řecko', 'Rakousko')[1]];
        const chyby = [...m.chybnaPismena('Řecko', 'Recko')].join(',');
        window.globus.akce.diktat();
        for (let i = 0; i < 60 && !document.querySelector('dialog#diktat[open] .diktat-vstup'); i += 1) await new Promise((ok) => setTimeout(ok, 100));
        const slovo = window.globus.diktat?.slovo();
        const vstup = document.querySelector('#diktat .diktat-vstup');
        // Písmeno z řádku s háčky se vloží na místo kurzoru.
        vstup.value = 'x';
        vstup.setSelectionRange(1, 1);
        [...document.querySelectorAll('#diktat .diktat-pismeno')].find((b) => b.textContent === 'ř')?.click();
        const vlozene = vstup.value;
        vstup.value = slovo;
        vstup.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        const zprava = document.querySelector('#diktat .kviz-zprava')?.textContent;
        const dalsi = !!document.querySelector('#diktat .kviz-tlacitka .tlacitko-start:not([disabled])');
        document.getElementById('diktat').close();
        return { hod, chyby, slovo, vlozene, zprava, dalsi };
      });
      ocekavej(diktatHra.hod[0] === true && /velkým/.test(diktatHra.hod[1]) && /háček/.test(diktatHra.hod[2]) && /velká a\smalá/.test(diktatHra.hod[3]) && /Řecko/.test(diktatHra.hod[4])
        && diktatHra.chyby === '0' && diktatHra.slovo && diktatHra.vlozene === 'xř' && diktatHra.zprava === '✅ Správně!' && diktatHra.dalsi, `diktát (${JSON.stringify(diktatHra)})`);
      // Čtení dlouhého textu (C047): po ⏹ uprostřed pokračuje další 🔊 rozečtenou větou, po dočtení začne znovu.
      const pokracovani = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/hlas.js?v=${v}`);
        const puvodniPopis = Object.getOwnPropertyDescriptor(window, 'speechSynthesis');
        const puvodniObjekt = window.speechSynthesis;
        const fronta = [];
        const precteno = [];
        const hlas = { lang: 'cs-CZ', name: 'Test', localService: true, default: true, voiceURI: 'cs-test' };
        const puvodniU = window.SpeechSynthesisUtterance;
        window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
        Object.defineProperty(window, 'speechSynthesis', {
          configurable: true,
          value: {
            getVoices: () => [hlas], addEventListener() {}, get speaking() { return fronta.length > 0; }, get pending() { return fronta.length > 1; },
            speak: (u) => { fronta.push(u); precteno.push(u.text); if (fronta.length === 1) u.onstart?.({}); },
            cancel: () => { for (const u of fronta.splice(0)) u.onerror?.({ error: 'interrupted' }); },
          },
        });
        puvodniObjekt?.dispatchEvent?.(new Event('voiceschanged'));
        const dalsi = () => { const u = fronta.shift(); u?.onend?.({}); fronta[0]?.onstart?.({}); };
        const el = document.createElement('p');
        el.textContent = 'Toto je první věta o glóbu. Toto je druhá věta o mapě. Toto je třetí věta o řekách. Toto je čtvrtá věta o horách.';
        document.body.append(el);
        m.ctiPrvek(el);
        const zacatek = precteno[0];
        dalsi();
        m.ztlum();
        const od = m.rozectenoOd(el);
        precteno.length = 0;
        m.ctiPrvek(el);
        const pokracuje = precteno[0];
        while (fronta.length) dalsi();
        precteno.length = 0;
        m.ctiPrvek(el);
        const znovu = precteno[0];
        m.ztlum();
        el.remove();
        if (puvodniPopis) Object.defineProperty(window, 'speechSynthesis', puvodniPopis); else delete window.speechSynthesis;
        window.SpeechSynthesisUtterance = puvodniU;
        puvodniObjekt?.dispatchEvent?.(new Event('voiceschanged'));
        return { zacatek, od, pokracuje, znovu };
      });
      ocekavej(/první/.test(pokracovani.zacatek) && pokracovani.od === 1 && /druhá/.test(pokracovani.pokracuje) && /první/.test(pokracovani.znovu),
        `čtení pokračuje od rozečtené věty (${JSON.stringify(pokracovani)})`);
      // Zamknutí iPadu uprostřed čtení (A079): schovaná stránka čtení ukončí a tlačítko 🔊 se vrátí do klidu.
      const zamknuti = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/hlas.js?v=${v}`);
        const puvodniPopis = Object.getOwnPropertyDescriptor(window, 'speechSynthesis');
        const puvodniObjekt = window.speechSynthesis;
        const puvodniU = window.SpeechSynthesisUtterance;
        const fronta = [];
        const hlas = { lang: 'cs-CZ', name: 'Test', localService: true, default: true, voiceURI: 'cs-test' };
        window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
        Object.defineProperty(window, 'speechSynthesis', {
          configurable: true,
          value: {
            getVoices: () => [hlas], addEventListener() {}, get speaking() { return fronta.length > 0; }, get pending() { return fronta.length > 1; }, paused: false,
            speak: (u) => { fronta.push(u); if (fronta.length === 1) u.onstart?.({}); },
            cancel: () => { for (const u of fronta.splice(0)) u.onerror?.({ error: 'interrupted' }); },
          },
        });
        puvodniObjekt?.dispatchEvent?.(new Event('voiceschanged'));
        const el = document.createElement('p');
        el.textContent = 'Toto je první věta. Toto je druhá věta.';
        const tlacitko = m.tlacitkoCti(() => el, 'Přečíst');
        el.append(tlacitko);
        document.body.append(el);
        tlacitko.click();
        const predtim = { fronta: fronta.length, mluvi: tlacitko.classList.contains('mluvi') };
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        document.dispatchEvent(new Event('visibilitychange'));
        const po = { fronta: fronta.length, mluvi: tlacitko.classList.contains('mluvi') };
        delete document.hidden;
        el.remove();
        if (puvodniPopis) Object.defineProperty(window, 'speechSynthesis', puvodniPopis); else delete window.speechSynthesis;
        window.SpeechSynthesisUtterance = puvodniU;
        puvodniObjekt?.dispatchEvent?.(new Event('voiceschanged'));
        return { predtim, po };
      });
      ocekavej(zamknuti.predtim.fronta > 0 && zamknuti.predtim.mluvi && zamknuti.po.fronta === 0 && !zamknuti.po.mluvi, `zamknutí iPadu ukončí čtení (${JSON.stringify(zamknuti)})`);
      // Fronta předčítání (A078): oznámení počká, až se dočte karta; nové čtení přes rozečtenou větu začne až na hranici slova.
      const fronta78 = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/hlas.js?v=${v}`);
        const puvodniPopis = Object.getOwnPropertyDescriptor(window, 'speechSynthesis');
        const puvodniObjekt = window.speechSynthesis;
        const puvodniU = window.SpeechSynthesisUtterance;
        const fronta = [];
        const precteno = [];
        const zruseno = []; // kdo čtení přerušil (při chybě testu ukáže, co se do fronty vmísilo)
        const hlas = { lang: 'cs-CZ', name: 'Test', localService: true, default: true, voiceURI: 'cs-test' };
        window.SpeechSynthesisUtterance = class {
          constructor(t) { this.text = t; this.l = []; }
          addEventListener(n, f) { if (n === 'boundary') this.l.push(f); }
        };
        Object.defineProperty(window, 'speechSynthesis', {
          configurable: true,
          value: {
            getVoices: () => [hlas], addEventListener() {}, get speaking() { return fronta.length > 0; }, get pending() { return fronta.length > 1; },
            speak: (u) => { fronta.push(u); precteno.push(u.text); if (fronta.length === 1) u.onstart?.({}); },
            cancel: () => { zruseno.push(new Error().stack.split('\n').slice(2, 5).map((x) => x.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\/assets\//, '').replace(/\?v=\w+/, '')).join(' < ')); for (const u of fronta.splice(0)) u.onerror?.({ error: 'interrupted' }); },
          },
        });
        puvodniObjekt?.dispatchEvent?.(new Event('voiceschanged'));
        const dalsi = () => { const u = fronta.shift(); u?.onend?.({}); fronta[0]?.onstart?.({}); };
        const hranice = () => fronta[0]?.l.forEach((f) => f({ name: 'word', charIndex: 3 }));
        const cteni = localStorage.getItem('globus-cti-nahlas');
        localStorage.setItem('globus-cti-nahlas', '1');
        const r = {};
        // 1) Oznámení během karty: nepřečte se hned, ale po dočtení karty.
        // Glóbus mezitím může ukázat (a přečíst) vlastní oznámení z dřívějších kroků – to by čekající oznámení
        // testu nahradilo. Proto se nejdřív počká, až fronta oznámení doběhne, a zkouší se až třikrát.
        for (let t = 0; t < 40 && !document.getElementById('oznameni')?.hidden; t += 1) await cekej(250);
        for (let pokus = 1; pokus <= 3; pokus += 1) {
          precteno.length = 0;
          zruseno.length = 0;
          m.mluv('Karta o Francii. Druhá věta karty.');
          m.ctiSam('Nové razítko v pasu', { zpozdeni: 0, neprerusovat: true, docasne: true });
          await cekej(50);
          r.behem = precteno.includes('Nové razítko v pasu');
          while (fronta.length) dalsi();
          // Oznámení přijde po krátké pauze – na vytíženém stroji později, proto se zkouší až 3 s.
          for (let t = 0; t < 30 && !precteno.includes('Nové razítko v pasu'); t += 1) { await cekej(100); while (fronta.length) dalsi(); }
          r.po = precteno.includes('Nové razítko v pasu');
          while (fronta.length) dalsi();
          if (r.po || r.behem) break;
          Object.assign(r, { pokus, precteno: [...precteno], zruseno: [...zruseno] });
          await cekej(1500);
        }
        // 3) Dvě stejná oznámení během karty se přečtou jednou, různá obě a popořadě (K245); ⏹ zahodí i čekající (K246).
        for (let pokus = 1; pokus <= 3; pokus += 1) {
          precteno.length = 0;
          m.mluv('Karta o Itálii. Druhá věta karty.');
          for (const t of ['Zkušební oznámení sova', 'Zkušební oznámení sova', 'Zkušební oznámení liška']) {
            m.ctiSam(t, { zpozdeni: 0, neprerusovat: true, docasne: true });
            await cekej(30);
          }
          while (fronta.length) dalsi();
          for (let t = 0; t < 40 && !precteno.includes('Zkušební oznámení liška'); t += 1) { await cekej(100); while (fronta.length) dalsi(); }
          r.oznameni = precteno.filter((x) => /Zkušební/.test(x));
          if (r.oznameni.join() === 'Zkušební oznámení sova,Zkušební oznámení liška') break;
          await cekej(1500);
        }
        precteno.length = 0;
        m.mluv('Karta o Španělsku.');
        m.ctiSam('Zkušební oznámení ježek', { zpozdeni: 0, neprerusovat: true, docasne: true });
        await cekej(50);
        m.ztlum();
        for (let t = 0; t < 8; t += 1) { await cekej(100); while (fronta.length) dalsi(); }
        r.poZastaveni = precteno.filter((x) => /ježek/.test(x)).length;
        // 2) Hlas hlásí hranice slov: nové čtení čeká na konec slova, pak přeruší.
        precteno.length = 0;
        m.mluv('První dlouhá věta o horách.');
        hranice();
        m.mluv('Nová otázka.');
        r.hnedNova = precteno.includes('Nová otázka.');
        hranice();
        r.poHraniciNova = precteno.includes('Nová otázka.');
        m.ztlum();
        m.nastavHraniceSlov(false);
        if (cteni == null) localStorage.removeItem('globus-cti-nahlas'); else localStorage.setItem('globus-cti-nahlas', cteni);
        if (puvodniPopis) Object.defineProperty(window, 'speechSynthesis', puvodniPopis); else delete window.speechSynthesis;
        window.SpeechSynthesisUtterance = puvodniU;
        puvodniObjekt?.dispatchEvent?.(new Event('voiceschanged'));
        return r;
      });
      ocekavej(!fronta78.behem && fronta78.po && !fronta78.hnedNova && fronta78.poHraniciNova
        && fronta78.oznameni?.join() === 'Zkušební oznámení sova,Zkušební oznámení liška' && fronta78.poZastaveni === 0, `fronta předčítání (${JSON.stringify(fronta78)})`);
      // Titulky v rychlém kvízu (C015): při vypnutém automatickém čtení začne až tlačítkem a jde zastavit.
      const titulky = await page.evaluate(async () => {
        const puvodniPopis = Object.getOwnPropertyDescriptor(window, 'speechSynthesis');
        const puvodniObjekt = window.speechSynthesis;
        const puvodniU = window.SpeechSynthesisUtterance;
        const fronta = [];
        const hlas = { lang: 'cs-CZ', name: 'Test', localService: true, default: true, voiceURI: 'cs-test' };
        window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
        Object.defineProperty(window, 'speechSynthesis', {
          configurable: true,
          value: {
            getVoices: () => [hlas], addEventListener() {}, get speaking() { return fronta.length > 0; }, get pending() { return false; },
            speak: (u) => { fronta.push(u); if (fronta.length === 1) { u.onstart?.({}); u.onboundary?.({ name: 'word', charIndex: 0 }); } },
            cancel: () => { for (const u of fronta.splice(0)) u.onerror?.({ error: 'interrupted' }); },
          },
        });
        puvodniObjekt?.dispatchEvent?.(new Event('voiceschanged'));
        // Zvýraznění se zaznamená, i kdyby ho hned zrušilo další čtení (časovač „Čti mi nahlas“ z dřívějška).
        let videno = 0;
        const pozorovatel = new MutationObserver(() => { videno = Math.max(videno, document.querySelectorAll('#kvizy3 .kvizy3-otazka .cte-se-slovo').length); });
        pozorovatel.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
        const puvodniCteni = localStorage.getItem('globus-cti-nahlas');
        localStorage.setItem('globus-cti-nahlas', '0');
        await window.globus.rychlyKviz('pravdaLez');
        const tl = document.querySelector('#kvizy3[open] .kvizy3-otazka .tlacitko-hlas');
        const ticho = fronta.length === 0;
        tl.click();
        await new Promise((ok) => setTimeout(ok, 50));
        pozorovatel.disconnect();
        const slova = document.querySelectorAll('#kvizy3 .kvizy3-otazka .slovo').length;
        const zvyraznene = Math.max(videno, document.querySelectorAll('#kvizy3 .kvizy3-otazka .cte-se-slovo').length);
        const jdeZastavit = tl.getAttribute('aria-pressed') === 'true';
        tl.click();
        const zastaveno = tl.getAttribute('aria-pressed') === 'false' && fronta.length === 0;
        if (puvodniCteni == null) localStorage.removeItem('globus-cti-nahlas'); else localStorage.setItem('globus-cti-nahlas', puvodniCteni);
        document.getElementById('kvizy3')?.close();
        window.speechSynthesis.cancel();
        if (puvodniPopis) Object.defineProperty(window, 'speechSynthesis', puvodniPopis); else delete window.speechSynthesis;
        window.SpeechSynthesisUtterance = puvodniU;
        puvodniObjekt?.dispatchEvent?.(new Event('voiceschanged'));
        return { slova, zvyraznene, ticho, jdeZastavit, zastaveno };
      });
      ocekavej(titulky.slova >= 3 && titulky.zvyraznene === 1 && titulky.ticho && titulky.jdeZastavit && titulky.zastaveno, `titulky v rychlém kvízu (${JSON.stringify(titulky)})`);
      // Režim pro předškoláky (G092): karta státu ukáže krátký text pro malé místo Wikipedie.
      const proMale = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const r = await import(`/assets/rezimy.js?v=${v}`);
        const hl = await import(`/assets/hlas.js?v=${v}`);
        const bylo = r.predskolak();
        const cteni = hl.ctiNahlas();
        const klicVeku = localStorage.getItem('globus-vek');
        r.nastavPredskolak(true);
        window.globus.ukazStat('FRA');
        for (let i = 0; i < 80 && !document.querySelector('#info:not([hidden]) .pro-male'); i += 1) await new Promise((ok) => setTimeout(ok, 100));
        const text = document.querySelector('#info:not([hidden]) .pro-male')?.textContent || '';
        r.nastavPredskolak(!!bylo);
        // Režim pro předškoláky zapne i čtení nahlas a věk 5–7 – vrátit, ať to neovlivní další kroky.
        hl.nastavCteni(cteni);
        if (klicVeku === null) localStorage.removeItem('globus-vek'); else localStorage.setItem('globus-vek', klicVeku);
        document.querySelector('#info .info-ovladani .zavrit')?.click();
        return text;
      });
      ocekavej(/Eiffelova věž/.test(proMale), `karta státu pro předškoláky (${proMale})`);
      // Stavitel mostů (E028): vytvořené hádanky sedí a postavené řešení (klepáním na ostrovy) vyhraje.
      const mostyTest = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        await window.globus.akce.stavitelMostu();
        const okno = document.getElementById('minihry');
        const m = window.globus.minihry;
        const chyby = [];
        for (let i = 0; i < 30; i += 1) {
          const { ostrovy, mosty } = m.vytvorMosty(7, 10);
          if (ostrovy.reduce((s, o) => s + o.n, 0) !== 2 * mosty.reduce((s, x) => s + x.k, 0) || ostrovy.some((o) => o.n < 1)) chyby.push('součet');
          if (ostrovy.some((o, a) => ostrovy.some((q, b) => a !== b && Math.abs(o.x - q.x) + Math.abs(o.y - q.y) < 2))) chyby.push('těsně vedle sebe');
        }
        const hadanka = okno.hadankaMostu;
        const klik = (i) => okno.querySelector(`.mosty-plocha [data-i="${i}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true }));
        for (const x of hadanka.mosty) for (let k = 0; k < x.k; k += 1) { klik(x.a); klik(x.b); }
        await cekej(50);
        const hotovo = /Hotovo/.test(okno.querySelector('.kviz-zprava')?.textContent || '');
        okno.close();
        return { chyby: chyby.slice(0, 3), ostrovu: hadanka.ostrovy.length, hotovo };
      });
      ocekavej(!mostyTest.chyby.length && mostyTest.ostrovu >= 5 && mostyTest.hotovo, `stavitel mostů (${JSON.stringify(mostyTest)})`);
      // Hlavní dotykové cíle mají aspoň 40 px. Rohový poslech má vlastní dosažitelný cíl a název pro čtečku.
      const cdpDotyk = await kontext.newCDPSession(page);
      await cdpDotyk.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      let cile;
      try {
        cile = await page.evaluate(async () => {
          const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
          const mensi = [];
          const zmer = (sel, popis) => {
            for (const el of document.querySelectorAll(sel)) {
              const r = el.getBoundingClientRect();
              if (!r.width || !r.height) continue;
              const poslech = el.classList.contains('tlacitko-hlas');
              if (Math.min(r.width, r.height) < (poslech ? 24 : 40) || (poslech && (el.tabIndex < 0 || !el.getAttribute('aria-label')))) {
                mensi.push(`${popis} ${Math.round(r.width)}×${Math.round(r.height)}`);
              }
            }
          };
          for (const d of document.querySelectorAll('dialog[open]')) d.close();
          const o = window.globus.ovladani;
          o.otevri('skupina:kvizy');
          await cekej(300);
          zmer('#list .list-hvezda', 'hvězdička v Listu');
          zmer('#list-zpet, #list-mapa, #list-zavrit', 'zpět, mapa a zavřít List');
          zmer('#list .list-stitek', 'štítek v Listu');
          zmer('.dok-tlacitko, .dok-volba .tlacitko-hlas', 'dok');
          zmer('#list .list-hlas-akce', 'poslech v Listu');
          o.zavri();
          // Mapa Glóbusu (dávka 561): hlavička, čipy druhů, přiblížení a tlačítka kartičky.
          const mapaG = await o.mapa();
          for (let i = 0; i < 100 && !document.querySelector('#mapa-globusu[open] .mg-mesto'); i += 1) await cekej(100);
          zmer('#mapa-globusu .mg-hlava button', 'hlavička mapy');
          zmer('#mapa-globusu .mg-zoom > button', 'přiblížení mapy');
          mapaG.ukazKartu('pexeso');
          zmer('#mapa-globusu .mg-karta button', 'kartička na mapě');
          // Nabídka stezek (dávka 562) – tlačítko 🧭 v hlavičce měří už řádek s hlavičkou výš.
          mapaG.ukazStezky();
          await cekej(100);
          zmer('#mapa-globusu .mg-stezky button', 'nabídka stezek');
          // Kartička zastávky během stezky má navíc ⏭ Další zastávka (výška nesmí záviset na emoji písmu systému).
          mapaG.zacniStezku('mali');
          await cekej(100);
          mapaG.ukazKartu('pexeso');
          for (let i = 0; i < 30 && !document.querySelector('#mapa-globusu .mg-dalsi'); i += 1) await cekej(100);
          if (!document.querySelector('#mapa-globusu .mg-dalsi')) mensi.push('kartička stezky bez ⏭ Další zastávka');
          zmer('#mapa-globusu .mg-karta button', 'kartička stezky');
          document.getElementById('mapa-globusu').close();
          window.globus.ukazStat('CZE');
          for (let i = 0; i < 60 && !document.querySelector('#info:not([hidden]) .karta-sbalit'); i += 1) await cekej(100);
          zmer('#info:not([hidden]) .info-ovladani > button', 'ovládání karty');
          document.querySelector('#info .info-ovladani .zavrit')?.click();
          // Legenda zapnuté vrstvy: schovat a vypnout.
          window.globus.akce.jeskyne();
          for (let i = 0; i < 40 && !document.querySelector('#legenda-mapy:not([hidden]) .legenda-mapy-vypnout'); i += 1) await cekej(100);
          zmer('#legenda-mapy .legenda-mapy-sbalit, #legenda-mapy .legenda-mapy-vypnout', 'legenda');
          document.querySelector('#legenda-mapy .legenda-mapy-vypnout')?.click();
          return { coarse: matchMedia('(pointer: coarse)').matches, mensi: mensi.slice(0, 6) };
        });
      } finally {
        await cdpDotyk.send('Emulation.setTouchEmulationEnabled', { enabled: false });
        await cdpDotyk.detach().catch(() => {});
      }
      ocekavej(cile.coarse && cile.mensi.length === 0, `dotykové cíle akcí a jejich poslechu (${JSON.stringify(cile)})`);
      // 🎤 v Souboji (D084): tlačítko pro odpověď hlasem najde zvolenou možnost (rozpoznávání podvržené).
      const hlasSouboj = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/rozpoznani.js?v=${v}`);
        const puvodni = window.SpeechRecognition;
        // Tlačítko si třídu rozpoznávání vezme při vytvoření – přepis se proto bere z proměnné.
        window.__prepis = 'myslím že je to Francie';
        window.SpeechRecognition = class { start() { setTimeout(() => { this.onresult?.({ results: [[{ transcript: window.__prepis }]] }); this.onend?.(); }, 10); } };
        const kliknuto = [];
        const zprava = document.createElement('p');
        const tl = m.tlacitkoRekniOdpoved({ moznosti: ['Německo', 'Francie', 'Itálie'], zprava, klikni: (x) => kliknuto.push(x) });
        tl.click();
        await new Promise((ok) => setTimeout(ok, 100));
        window.__prepis = 'banán';
        tl.click();
        await new Promise((ok) => setTimeout(ok, 100));
        if (puvodni) window.SpeechRecognition = puvodni; else delete window.SpeechRecognition;
        delete window.__prepis;
        return { kliknuto, zprava: zprava.textContent, text: tl.textContent };
      });
      ocekavej(hlasSouboj.kliknuto.join() === 'Francie' && /banán/.test(hlasSouboj.zprava) && hlasSouboj.text === '🎤 Řeknu to', `odpověď hlasem (${JSON.stringify(hlasSouboj)})`);
      // Bez dívání (D083): hlas přečte otázku s možnostmi A, B, C, mikrofon poslouchá sám – odpověď slovem i písmenem
      // („bé“), po odpovědi hlas řekne výsledek a pokračuje (hlas i rozpoznávání podvržené).
      const poslech = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/kvizy3.js?v=${v}`);
        const recene = [];
        const mluv = (t, { onEnd } = {}) => { recene.push(t); setTimeout(() => onEnd?.(), 5); return true; };
        let otazka = 0;
        class Rozpoznani {
          start() {
            const tl = [...document.querySelectorAll('#kvizy3 .kviz-moznost')];
            // 1. otázka slovem, 2. písmenem správné možnosti.
            const k = tl.findIndex((b) => b.dataset.moznost === (otazka === 0 ? 'Paříž' : 'Řím'));
            const prepis = otazka === 0 ? 'Paříž' : ['á', 'bé', 'cé', 'dé'][k];
            otazka += 1;
            setTimeout(() => { this.onresult?.({ results: [[{ transcript: prepis }]] }); this.onend?.(); }, 5);
          }
        }
        m.hrajSadu('Test bez dívání', [
          { q: 'Hlavní město Francie?', a: 'Paříž', moznosti: ['Paříž', 'Řím', 'Berlín'] },
          { q: 'Hlavní město Itálie?', a: 'Řím', moznosti: ['Paříž', 'Řím', 'Berlín'] },
        ], { poslech: true, mluv, Rozpoznani });
        for (let i = 0; i < 60 && !/z\s2 správně/.test(document.querySelector('#kvizy3')?.textContent || ''); i += 1) await new Promise((ok) => setTimeout(ok, 50));
        const vysledek = document.querySelector('#kvizy3')?.textContent || '';
        document.getElementById('kvizy3')?.close();
        return { cteni: recene[0] || '', vysledek: /2 z\s2 správně/.test(vysledek), zpetna: recene.some((t) => /^Správně/.test(t)), pismeno: m.pismenoZPrepisu(['odpověď bé']) };
      });
      ocekavej(/A: .+\. B: .+\. C: .+\./.test(poslech.cteni) && poslech.vysledek && poslech.zpetna && poslech.pismeno === 1, `kvíz bez dívání (${JSON.stringify(poslech)})`);
      // Město, jméno, zvíře hlasem (E046) a anglické možnosti s lang="en" (C092).
      const mjzHlas = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const puvodni = window.SpeechRecognition;
        window.SpeechRecognition = class { start() { setTimeout(() => { this.onresult?.({ results: [[{ transcript: 'francie.' }]] }); this.onend?.(); }, 10); } };
        window.globus.akce.mjz();
        for (let i = 0; i < 50 && !document.querySelector('#kvizy3[open] .diktuj-hlasem'); i += 1) await cekej(100);
        document.querySelector('#kvizy3 .diktuj-hlasem')?.click();
        await cekej(100);
        const hodnota = document.querySelector('#kvizy3 .mjz-radek input')?.value;
        document.getElementById('kvizy3')?.close();
        if (puvodni) window.SpeechRecognition = puvodni; else delete window.SpeechRecognition;
        window.globus.rychlyKviz('anglicky');
        for (let i = 0; i < 50 && window.globus.posledniRychlaSada?.klic !== 'anglicky'; i += 1) await cekej(100);
        await cekej(100);
        const moznosti = [...document.querySelectorAll('#kvizy3 .kviz-moznost')];
        const lang = moznosti.length && moznosti.every((b) => b.lang === 'en');
        document.getElementById('kvizy3')?.close();
        return { hodnota, lang, pocet: moznosti.length };
      });
      ocekavej(mjzHlas.hodnota === 'Francie' && mjzHlas.lang, `Město, jméno, zvíře hlasem a lang u angličtiny (${JSON.stringify(mjzHlas)})`);
      // Hry dětí ve světě (G069): seznam her se státy, 🌍 přeletí na stát a okno zavře.
      const hrySveta = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/hrysveta.js?v=${v}`);
        const info = window.globus.kviz.api.info();
        const neznamy = m.HRY_SVETA.filter(([id]) => !info[id]).map(([id]) => id);
        window.globus.akce.hrySveta();
        for (let i = 0; i < 40 && !document.querySelector('dialog#hry-sveta[open] .hry-sveta-hra'); i += 1) await new Promise((ok) => setTimeout(ok, 100));
        const pocet = document.querySelectorAll('#hry-sveta .hry-sveta-hra').length;
        [...document.querySelectorAll('#hry-sveta .hry-sveta-hra')].find((x) => x.dataset.stat === 'JPN')?.querySelector('.tlacitko-sekundarni')?.click();
        const zavreno = !document.getElementById('hry-sveta').open;
        document.querySelector('#info .info-ovladani .zavrit')?.click();
        return { pocet, neznamy, zavreno };
      });
      ocekavej(hrySveta.pocet >= 25 && !hrySveta.neznamy.length && hrySveta.zavreno, `hry dětí ve světě (${JSON.stringify(hrySveta)})`);
      // Narozeniny ve světě (E066): stejné okno karet, všechny státy známé, 🌍 přeletí na stát a okno zavře.
      const narozeniny = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/hrysveta.js?v=${v}`);
        const info = window.globus.kviz.api.info();
        const neznamy = m.NAROZENINY_SVETA.filter(([id]) => !info[id]).map(([id]) => id);
        window.globus.akce.narozeninySveta();
        for (let i = 0; i < 40 && !document.querySelector('dialog#narozeniny-sveta[open] .hry-sveta-hra'); i += 1) await new Promise((ok) => setTimeout(ok, 100));
        const pocet = document.querySelectorAll('#narozeniny-sveta .hry-sveta-hra').length;
        const nadpis = document.getElementById('narozeniny-sveta-nadpis')?.textContent;
        [...document.querySelectorAll('#narozeniny-sveta .hry-sveta-hra')].find((x) => x.dataset.stat === 'MEX')?.querySelector('.tlacitko-sekundarni')?.click();
        const zavreno = !document.getElementById('narozeniny-sveta').open;
        document.querySelector('#info .info-ovladani .zavrit')?.click();
        return { pocet, neznamy, zavreno, nadpis };
      });
      ocekavej(narozeniny.pocet >= 20 && !narozeniny.neznamy.length && narozeniny.zavreno && /Narozeniny ve světě/.test(narozeniny.nadpis || ''), `narozeniny ve světě (${JSON.stringify(narozeniny)})`);
      // Tance světa a Tradiční oblečení (G067, G068): okno karet – všechny státy známé, 🌍 přeletí na stát a okno zavře.
      for (const [akce, okno, data, aspon] of [['tanceSveta', 'tance-sveta', 'TANCE_SVETA', 20], ['obleceniSveta', 'obleceni-sveta', 'OBLECENI_SVETA', 20],
        ['bydleniSveta', 'bydleni-sveta', 'BYDLENI_SVETA', 19]]) {
        const karty = await page.evaluate(async ([a, o, d]) => {
          const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
          const m = await import(`/assets/hrysveta.js?v=${v}`);
          const info = window.globus.kviz.api.info();
          const neznamy = m[d].filter(([id]) => !info[id]).map(([id]) => id);
          window.globus.akce[a]();
          for (let i = 0; i < 40 && !document.querySelector(`dialog#${o}[open] .hry-sveta-hra`); i += 1) await new Promise((ok) => setTimeout(ok, 100));
          const pocet = document.querySelectorAll(`#${o} .hry-sveta-hra`).length;
          document.querySelector(`#${o} .hry-sveta-hra[data-stat="CZE"] .tlacitko-sekundarni`)?.click();
          const zavreno = !document.getElementById(o).open;
          document.querySelector('#info .info-ovladani .zavrit')?.click();
          return { pocet, neznamy, zavreno };
        }, [akce, okno, data]);
        ocekavej(karty.pocet >= aspon && !karty.neznamy.length && karty.zavreno, `${okno} (${JSON.stringify(karty)})`);
      }
      // Prostředí zvířat (I015): každé zvíře z mapy má prostředí; legenda vrstvy vysvětlí barvy kroužků.
      const prostredi = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const z = await fetch('/data/zvirata.json').then((r) => r.json());
        const bez = [...new Set(z.features.filter((f) => !['savana', 'step', 'poust', 'prales', 'les', 'hory', 'polar', 'more', 'reky'].includes(f.properties.biom)).map((f) => f.properties.name))];
        window.globus.akce.zvirata();
        for (let i = 0; i < 50 && !/deštné pralesy/.test(document.getElementById('legenda-mapy')?.textContent || ''); i += 1) await cekej(100);
        const legenda = document.getElementById('legenda-mapy')?.textContent || '';
        document.querySelector('#legenda-mapy .legenda-mapy-vypnout[aria-label*="Zvířata světa"]')?.click();
        return { bez, legenda: /savany a\ssuché křoviny/.test(legenda) && /polární kraje/.test(legenda) && /Barva kroužku/.test(legenda) };
      });
      ocekavej(!prostredi.bez.length && prostredi.legenda, `prostředí zvířat (${JSON.stringify(prostredi)})`);
      // Jak velké je zvíře (G046): každé zvíře z mapy zvířat má velikost; žirafa = 5 dětí na sobě, kivi je menší než polovina dítěte.
      const velikosti = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/velikosti-zvirat.js?v=${v}`);
        const z = await fetch('/data/zvirata.json').then((r) => r.json());
        const bez = [...new Set(z.features.map((f) => f.properties.name))].filter((n) => !m.VELIKOSTI[n]);
        return { bez, bezPotravy: [...new Set(z.features.map((f) => f.properties.name))].filter((n) => !m.POTRAVA[n]), zirafa: m.radekVelikosti('Žirafa', '🦒')?.textContent || '', kivi: m.srovnaniSDitetem('výška', 0.4), tucnak: m.srovnaniSDitetem('výška', 1.2),
          bezDruhu: [...new Set(z.features.map((f) => f.properties.name))].filter((n) => !m.DRUH_POTRAVY[n]), kiviKarta: m.radekVelikosti('Kivi', '🥝')?.textContent || '', pojmyLemura: m.pojmyZvirete('Lemur kata'),
          // Váha, věk, rychlost a ohrožení (K016–K019, K274): každé zvíře má váhu, skoro každé věk a stav IUCN.
          bezVahy: [...new Set(z.features.map((f) => f.properties.name))].filter((n) => !m.HMOTNOST[n] && n !== 'Klaun očkatý'),
          bezIucn: [...new Set(z.features.map((f) => f.properties.name))].filter((n) => !m.STAV_IUCN[m.IUCN[n]]),
          lev: m.radekVelikosti('Lev', '🦁')?.textContent || '', ledacek: m.textHmotnosti(0.04), keporkak: m.textHmotnosti(30000), chobotnice: m.textZivota(1.5),
          lenochod: m.textRychlosti(m.RYCHLOST['Lenochod tříprstý']), barva: getComputedStyle(document.body).color && !!m.radekVelikosti('Gorila', '🦍')?.querySelector('.iucn-stav[style*="background"]') };
      });
      ocekavej(!velikosti.bez.length && !velikosti.bezPotravy.length && /Co jí: listí z\svysokých akácií/.test(velikosti.zirafa) && /Výška: asi 5,5\sm\. Je to jako 5 dětí na sobě\./.test(velikosti.zirafa) && /🧒🧒🧒🧒🧒$/.test(velikosti.zirafa.split('Dítě na obrázku')[0])
        && /menší než polovina/.test(velikosti.kivi) && /asi jako ty/.test(velikosti.tucnak)
        // Býložravec/masožravec… a endemit (K184).
        && !velikosti.bezDruhu.length && /Je to býložravec\./.test(velikosti.zirafa) && /Je to hmyzožravec\./.test(velikosti.kiviKarta)
        && /Endemit: žije jen na Novém Zélandu/.test(velikosti.kiviKarta) && velikosti.pojmyLemura === 'býložravec endemit'
        && !velikosti.bezVahy.length && !velikosti.bezIucn.length && /Váha: asi 190\skg – váží jako 8 dětí\./.test(velikosti.lev) && /Dožívá se: asi 14\slet/.test(velikosti.lev)
        && /Rychlost: běží až 80\skm\/h – rychleji než auto ve městě/.test(velikosti.lev) && /Ohrožení: zranitelný druh/.test(velikosti.lev)
        && velikosti.ledacek === 'asi 40 g – je asi 625× lehčí než ty' && velikosti.keporkak === 'asi 30 tun – váží jako 1\u00a0200 dětí' && velikosti.chobotnice === 'asi 1,5 roku'
        && /leze až 0,24\skm\/h – mnohem pomaleji, než chodíš pěšky/.test(velikosti.lenochod) && velikosti.barva, `jak velké je zvíře (${JSON.stringify(velikosti)})`);
      // Kdo koho jí? (F080): špatná karta poradí, správné pořadí dá hvězdu a ukáže řetězec se šipkami.
      const retezce = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        window.globus.akce.potravniRetezce();
        for (let i = 0; i < 40 && !document.querySelector('dialog#retezce[open] .retezce-karta'); i += 1) await cekej(100);
        const karty = () => [...document.querySelectorAll('#retezce .retezce-karta')];
        const r = { karet: karty().length };
        karty().find((b) => b.dataset.poradi !== '0')?.click();
        r.rada = document.querySelector('#retezce .kviz-zprava')?.textContent || '';
        // Opravit a dokončit: od pořadí 0 dál.
        for (let i = 0; i < karty().length; i += 1) karty().find((b) => b.dataset.poradi === String(i))?.click();
        r.hotovo = document.querySelector('#retezce .kviz-zprava')?.textContent || '';
        r.sipek = document.querySelectorAll('#retezce .retezce-sipka').length;
        document.querySelector('#retezce .retezce-dalsi')?.click();
        r.dalsi = document.querySelector('#retezce .nadtitul')?.textContent || '';
        document.getElementById('retezce')?.close();
        return r;
      });
      ocekavej(retezce.karet >= 3 && /Začni od začátku/.test(retezce.rada) && /Hotovo!.*→.*každý jí toho/.test(retezce.hotovo) && retezce.sipek === retezce.karet - 1 && /^Řetězec 2 z\s5/.test(retezce.dalsi),
        `kdo koho jí (${JSON.stringify(retezce)})`);
      // Mezipaměť Wikipedie (A040): souhrn se uloží do IndexedDB – podruhé přijde i bez internetu a bez paměti stránky.
      await page.route('**/api/rest_v1/page/summary/Testovac*A040', (r) => r.fulfill({ status: 200, contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ title: 'Testovací článek A040', extract: 'Uloženo v zařízení.' }) }));
      const wikiPrvni = await page.evaluate(() => window.globus.wikiSouhrn('Testovací článek A040').then((s) => s?.extract));
      await page.unroute('**/api/rest_v1/page/summary/Testovac*A040');
      await page.route('**/api/rest_v1/page/summary/**', (r) => r.abort());
      const wikiDruhy = await page.evaluate(async () => {
        await new Promise((ok) => setTimeout(ok, 400));
        window.globus.zapomenSouhrny();
        return window.globus.wikiSouhrn('Testovací článek A040').then((s) => s?.extract);
      });
      await page.unroute('**/api/rest_v1/page/summary/**');
      ocekavej(wikiPrvni === 'Uloženo v zařízení.' && wikiDruhy === 'Uloženo v zařízení.', `souhrn z Wikipedie i bez internetu (${wikiPrvni} / ${wikiDruhy})`);
      // Úsporný režim podle plynulosti (A014): pod 18 FPS nabídka (jednou za týden), plynulý glóbus nic.
      const fps = await page.evaluate(() => {
        localStorage.removeItem('globus-uspora-nabidka');
        const r = { plynule: window.globus.nabidniUsporuPodleFps(40), trhane: window.globus.nabidniUsporuPodleFps(10), znovu: window.globus.nabidniUsporuPodleFps(10) };
        r.oznam = /běží trhaně/.test(document.getElementById('oznameni')?.textContent || '');
        window.globus.dalsiOznameni();
        localStorage.removeItem('globus-uspora-nabidka');
        return r;
      });
      ocekavej(fps.plynule === false && fps.trhane === true && fps.znovu === false && fps.oznam, `úsporný režim podle FPS (${JSON.stringify(fps)})`);
      // Politická mapa pro barvoslepé (C089): paleta Okabe–Ito po zapnutí, původní po vypnutí.
      const politicka = await page.evaluate(() => {
        const m = window.globus.map;
        const barva1 = () => { const v = m.getPaintProperty('politicka-staty', 'fill-color'); return Array.isArray(v) ? v[v.indexOf(1) + 1] : v; };
        const r = { pred: barva1() };
        document.dispatchEvent(new CustomEvent('globus-pristupnost', { detail: { barvoslepost: true } }));
        r.zapnuto = barva1();
        document.dispatchEvent(new CustomEvent('globus-pristupnost', { detail: { barvoslepost: false } }));
        r.vypnuto = barva1();
        return r;
      });
      ocekavej(politicka.zapnuto === '#f2cf7f' && politicka.vypnuto === politicka.pred && politicka.pred !== politicka.zapnuto, `politická mapa pro barvoslepé (${JSON.stringify(politicka)})`);
      // Počítání do deseti (F072): 12 jazyků po deseti číslech, vlajky jazyků se načtou, přepnutí na japonštinu.
      const cisla = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/cisla.js?v=${v}`);
        window.globus.akce.cislaSveta();
        for (let i = 0; i < 40 && !document.querySelector('dialog#cisla-sveta[open] .cisla-karta'); i += 1) await cekej(100);
        const r = { jazyku: m.CISLA.length, spatne: m.CISLA.filter(([, , , c]) => c.length !== 10).map(([j]) => j), karet: document.querySelectorAll('#cisla-sveta .cisla-karta').length };
        [...document.querySelectorAll('#cisla-sveta .cisla-jazyk')].find((b) => /japonština/.test(b.textContent))?.click();
        r.japonsky = document.querySelector('#cisla-sveta .cisla-karta')?.textContent || '';
        for (let i = 0; i < 40 && [...document.querySelectorAll('#cisla-sveta .cisla-jazyk img')].some((x) => !x.complete); i += 1) await cekej(100);
        r.bezVlajky = [...document.querySelectorAll('#cisla-sveta .cisla-jazyk img')].filter((x) => !x.naturalWidth).map((x) => x.getAttribute('src'));
        document.getElementById('cisla-sveta').close();
        return r;
      });
      ocekavej(cisla.jazyku === 12 && !cisla.spatne.length && cisla.karet === 10 && /^1一čti: iči$/.test(cisla.japonsky) && !cisla.bezVlajky.length, `počítání do deseti (${JSON.stringify(cisla)})`);
      // Každý noční pohled umí vrátit předchozí podklad. Při dalším nočním pohledu nabídne výběr podkladu.
      const nocniDlazdice = '**/VIIRS_Black_Marble/**';
      await page.route(nocniDlazdice, (r) => r.fulfill({ path: path.join(ROOT, 'assets', 'ikona-192.png'), contentType: 'image/png', headers: { 'Access-Control-Allow-Origin': '*' } }));
      const puvodniPodklad = await page.locator('input[name="podklad"]:checked').inputValue();
      await page.evaluate(() => document.querySelector('input[name="podklad"][value="politicka"]').click());
      for (const [klic, misto] of [['ceskoVNoci', 'Praha'], ['svetVNoci', 'nejvíc lidí']]) {
        await page.evaluate((k) => window.globus.akce[k](), klic);
        ocekavej(await page.locator('input[name="podklad"]:checked').inputValue() === 'noc' &&
          (await page.locator('#stav').innerText()).includes(misto), `Noční pohled ${klic}`);
        await page.getByRole('button', { name: 'Vrátit původní podklad' }).click();
        ocekavej(await page.locator('input[name="podklad"]:checked').inputValue() === 'politicka', 'Návrat k předchozímu podkladu');
      }
      await page.evaluate(() => { window.globus.akce.ceskoVNoci(); window.globus.akce.svetVNoci(); });
      await page.getByRole('button', { name: 'Vybrat podklad' }).click();
      ocekavej(await page.locator('#list').getAttribute('data-stranka') === 'vrstvy:vzhled', 'Volba podkladu z již noční mapy');
      await page.locator(`#list label:has(input[name="podklad"][value="${puvodniPodklad}"])`).click();
      await page.locator('#list-zavrit').click();
      // Výpadek dlaždic vrátí dostupnou politickou mapu a aspoň po návratu z nočního pohledu nechá volbu po ruce.
      await page.evaluate(() => {
        window.globus.akce.ceskoVNoci();
        for (let i = 0; i < 8; i++) window.globus.map.fire('error', { sourceId: 'podklad-noc', error: new Error('Dlaždice není dostupná') });
      });
      ocekavej(await page.locator('input[name="podklad"]:checked').inputValue() === 'politicka', 'Nedostupný noční snímek nahradí politická mapa');
      await page.getByRole('button', { name: 'Vybrat podklad' }).click();
      await page.locator(`#list label:has(input[name="podklad"][value="${puvodniPodklad}"])`).click();
      await page.locator('#list-zavrit').click();
      await page.unroute(nocniDlazdice);
      // Hledání najde místo z tematické vrstvy (H093): „Son Doong“ → zapne Jeskyně světa a otevře kartu.
      await page.fill('#hledat', 'Son Doong');
      await cekejNaVysledky(page, 'Son Doong');
      // Výsledek se vybírá stiskem (mousedown), ne klepnutím – pole hledání tak neztratí fokus.
      await page.evaluate(() => [...document.querySelectorAll('#vysledky [role="option"]')].find((li) => /Son Doong/.test(li.textContent))?.click());
      await page.waitForFunction(() => document.querySelector('#info:not([hidden]) .nadtitul')?.textContent.replace(/\u00a0/g, ' ') === 'Jeskyně', null, { timeout: 30_000 }).catch(() => {});
      const hledaniBodu = await page.evaluate(() => ({
        nadtitul: document.querySelector('#info:not([hidden]) .nadtitul')?.textContent.replace(/\u00a0/g, ' '), vrstva: !!document.getElementById('vrstva-jeskyne')?.checked,
      }));
      ocekavej(hledaniBodu.nadtitul === 'Jeskyně' && hledaniBodu.vrstva, `hledání místa z vrstvy (${JSON.stringify(hledaniBodu)})`);
      // Z karty číst jen to hlavní (C048): zkrácený text karty má nejvýš tři údaje.
      const kratce = await page.evaluate(async () => {
        window.globus.ukazStat('FRA');
        // Počká i na řádek Krátká historie (načítá se zvlášť) – ve zkráceném čtení je navíc ke třem údajům (K259).
        // Řádek je v kartě hned (skrytý) – čeká se, až se historie načte a dostane své 🔊.
        const radekHistorie = () => [...document.querySelectorAll('#info:not([hidden]) .fakta > div')].find((d) => /Krátká historie/.test(d.querySelector('dt')?.textContent || ''));
        for (let i = 0; i < 100 && !radekHistorie()?.querySelector('dd .tlacitko-hlas'); i += 1) await new Promise((ok) => setTimeout(ok, 100));
        const delka = (o) => window.globus.textKarty(o).filter((c) => typeof c === 'string' && /: $/.test(c) && !/Krátká historie/.test(c)).length;
        const r = { vse: delka({}), kratce: delka({ kratce: true }),
          historie: window.globus.textKarty({ kratce: true }).some((c) => typeof c === 'string' && /Krátká historie: $/.test(c)),
          // 🔊 přímo u krátké historie (K244).
          tlacitko: !!radekHistorie()?.querySelector('dd .tlacitko-hlas') };
        document.querySelector('#info .info-ovladani .zavrit')?.click();
        return r;
      });
      ocekavej(kratce.kratce <= 3 && kratce.vse > kratce.kratce && kratce.historie && kratce.tlacitko, `kratší čtení karty i s krátkou historií a jejím 🔊 (${JSON.stringify(kratce)})`);
      await page.evaluate(() => { document.querySelector('#info .info-ovladani .zavrit')?.click(); const v = document.getElementById('hledat'); v.value = ''; v.dispatchEvent(new Event('input')); v.blur(); });
      // Pomalá akce (B065): po chvíli „⏳ Načítám…“, po dokončení hláška zmizí.
      const nacitam = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const stav = () => (document.getElementById('stav').hidden ? '' : document.getElementById('stav').textContent);
        window.globus.sNacitanim(new Promise((ok) => setTimeout(ok, 900)), 200);
        const hned = stav();
        await cekej(500);
        const behem = stav();
        await cekej(700);
        return { hned, behem, po: stav() };
      });
      ocekavej(nacitam.hned !== '⏳ Načítám…' && nacitam.behem === '⏳ Načítám…' && nacitam.po === '', `hláška Načítám u pomalé akce (${JSON.stringify(nacitam)})`);
      // Když se glóbus nespustí (A064): app.js se nestáhne → po 25 s hláška s tlačítkem „Zkusit znovu“, ne bílá obrazovka.
      {
        const k2 = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 800, height: 600 } });
        await ticho(k2);
        const p2 = await k2.newPage();
        await p2.route('**/assets/app.js*', (r) => r.abort());
        await p2.clock.install();
        await p2.goto(`${ADRESA}/`, { waitUntil: 'domcontentloaded' });
        await p2.clock.fastForward(26_000);
        const nespusteno = await p2.evaluate(() => ({ hlaska: /nespustil/.test(document.getElementById('nespusteno')?.textContent || ''), tlacitko: !!document.querySelector('#nespusteno button') }));
        await k2.close();
        ocekavej(nespusteno.hlaska && nespusteno.tlacitko, `hláška, když se glóbus nespustí (${JSON.stringify(nespusteno)})`);
      }
      // Každý rychlý kvíz má akci rychly_* (jinak by nešel spustit z Objevuj ani z novinek).
      const bezAkce = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/kvizy3.js?v=${v}`);
        return Object.keys(m.RYCHLE_KVIZY).filter((k) => typeof window.globus.akce[`rychly_${k}`] !== 'function');
      });
      ocekavej(bezAkce.length === 0, `rychlé kvízy bez akce: ${bezAkce.join(', ')}`);
      // Kvíz z karty vrstvy (K077) a „🌍 Ukázat na mapě“ po odpovědi (K075): kvíz se zavře a otevře se karta místa.
      const kvizZVrstvy = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
        const M = await window.globus.modulVrstvy('mestaNaVode');
        M.karta(0);
        const v = { tlacitko: !!document.querySelector('#info .vrstva-kviz') };
        document.querySelector('#info .vrstva-kviz')?.click();
        for (let t = 0; t < 100 && !document.querySelector('#kvizy3[open] .kviz-moznost'); t += 1) await cekej(100);
        v.nazev = document.querySelector('#kvizy3-nadpis')?.textContent || '';
        const o = window.globus.posledniRychlaSada?.otazky?.[0];
        [...document.querySelectorAll('#kvizy3 .kviz-moznost')].find((b) => b.dataset.moznost === String(o?.a))?.click();
        const mapa = document.querySelector('#kvizy3 .kvizy3-mapa');
        v.mapa = !!mapa;
        const puvodniHlava = document.querySelector('#info .info-hlava');
        mapa?.click();
        for (let t = 0; t < 50 && document.querySelector('#kvizy3[open]'); t += 1) await cekej(100);
        v.zavreno = !document.querySelector('#kvizy3[open]');
        const text = (o?.vysvetleni || '@@').slice(0, 40);
        const novaKarta = () => {
          const el = document.querySelector('#info:not([hidden])');
          return !!el && el.querySelector('.info-hlava') !== puvodniHlava && el.textContent.replace(/\u00a0/g, ' ').includes(text);
        };
        // Kvíz může vylosovat stejné město jako původní karta pod dialogem.
        for (let t = 0; t < 80 && !novaKarta(); t += 1) await cekej(100);
        v.karta = novaKarta();
        document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click();
        [...document.querySelectorAll('#legenda-mapy .legenda-mapy-vypnout')].find((b) => b.getAttribute('aria-label').includes('Města na vodě'))?.click();
        return v;
      });
      ocekavej(kvizZVrstvy.tlacitko && /Města na vodě/.test(kvizZVrstvy.nazev) && kvizZVrstvy.mapa && kvizZVrstvy.zavreno && kvizZVrstvy.karta,
        `kvíz z karty vrstvy a „Ukázat na mapě“ (${JSON.stringify(kvizZVrstvy)})`);
      // Zvířata tady (K014): karta Austrálie ukáže klokana a koalu, klepnutí otevře kartu zvířete; Česko má mezi zvířaty rysa.
      const zvirataTady = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
        const stitky = async () => {
          // Poprvé se načítají hranice států (750 kB) a zvířata – na vytíženém počítači (GitHub) to trvá i přes 25 s.
          for (let t = 0; t < 600 && !document.querySelector('#info:not([hidden]) .karta-zvirata:not([hidden]) .stitek'); t += 1) await cekej(100);
          return [...document.querySelectorAll('#info:not([hidden]) .karta-zvirata .stitek')].map((b) => b.textContent);
        };
        window.globus.ukazStat('AUS');
        const aus = await stitky();
        [...document.querySelectorAll('#info .karta-zvirata .stitek')].find((b) => /Klokan/.test(b.textContent))?.click();
        for (let t = 0; t < 50 && !/Klokan rudý/.test(document.querySelector('#info:not([hidden]) .info-hlava')?.textContent || ''); t += 1) await cekej(100);
        const karta = /Klokan rudý/.test(document.querySelector('#info:not([hidden]) .info-hlava')?.textContent || '');
        window.globus.ukazStat('CZE');
        const cze = await stitky();
        document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click();
        return { aus, karta, cze };
      });
      ocekavej(zvirataTady.aus.some((x) => /Klokan/.test(x)) && zvirataTady.aus.some((x) => /Koala/.test(x)) && zvirataTady.karta
        && zvirataTady.cze.some((x) => /Rys/.test(x)) && !zvirataTady.cze.some((x) => /Klokan/.test(x)), `zvířata tady v kartě státu (${JSON.stringify(zvirataTady)})`);
      // Trojmezí v kartě státu (K032, K298): Česko má čtyři trojmezí, klepnutí přiletí na místo. Zopakuj si kartu (K074):
      // po zavření karty státu hláška dole nabídne tři otázky (v testu bez čekání 20 s) a ▶ Hrát je spustí.
      const trojmezi = await page.evaluate(async () => {
        const g = window.globus;
        const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
        g.ukazStat('CZE');
        for (let t = 0; t < 150 && !document.querySelector('#info:not([hidden]) .trojmezi-statu:not([hidden]) .stitek'); t += 1) await cekej(100);
        const stitky = [...document.querySelectorAll('#info:not([hidden]) .trojmezi-statu .stitek')];
        const v = { trojmezi: stitky.map((b) => b.textContent).sort() };
        stitky.find((b) => /Německo/.test(b.textContent) && /Polsko/.test(b.textContent))?.click();
        for (let t = 0; t < 100 && (g.map.isMoving() || Math.abs(g.map.getZoom() - 9) > 0.1); t += 1) await cekej(100);
        const bod = g.map.project([14.81, 50.858]);
        const platno = g.map.getCanvas().getBoundingClientRect();
        const x = platno.left + bod.x, y = platno.top + bod.y;
        const levyOkraj = Math.max(...['#info', '.hlavicka', '.akce', '#legenda-mapy'].map((selektor) =>
          document.querySelector(selektor).getBoundingClientRect().right));
        v.poloha = [(x - levyOkraj) / (platno.right - levyOkraj), bod.y / platno.height];
        v.zoom = g.map.getZoom();
        v.naMape = !!document.elementFromPoint(x, y)?.closest('.maplibregl-canvas-container');
        g.zopakujPo = 0;
        document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click();
        for (let t = 0; t < 30 && !document.querySelector('#stav:not([hidden]) .zopakuj-hrat'); t += 1) await cekej(100);
        delete g.zopakujPo;
        v.nabidka = document.querySelector('#stav')?.textContent || '';
        const ver = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const { otazkyOStatu } = await import(`/assets/kvizy3.js?v=${ver}`);
        v.otazky = otazkyOStatu(g.kviz.api.info(), 'CZE').map((o) => [o.a, o.moznosti.length, o.moznosti.includes(o.a)]);
        document.querySelector('#stav .zopakuj-hrat')?.click();
        for (let t = 0; t < 50 && !document.querySelector('dialog[open] .kviz-moznost'); t += 1) await cekej(100);
        v.hra = document.querySelectorAll('dialog[open] .kviz-moznost').length;
        for (const d of document.querySelectorAll('dialog[open]')) d.close();
        return v;
      });
      ocekavej(trojmezi.trojmezi.join() === '📍 Německo + Polsko,📍 Polsko + Slovensko,📍 Rakousko + Německo,📍 Rakousko + Slovensko'
        && trojmezi.naMape && Math.abs(trojmezi.zoom - 9) < 0.1 && trojmezi.poloha.every((osa) => Math.abs(osa - 0.5) < 0.12)
        && /Zopakuj si: Česko/.test(trojmezi.nabidka) && trojmezi.otazky.length === 3 && trojmezi.otazky[0][0] === 'Praha'
        && trojmezi.otazky.every(([, n, ok]) => n === 4 && ok) && trojmezi.hra >= 3, `trojmezí v kartě státu a Zopakuj si kartu (${JSON.stringify(trojmezi)})`);
      // Nové řádky v kartách (dávka 533): rostliny a ostrovy ve státě, okresy a historická země kraje, okresní město,
      // okres, stará SPZ a země obce, památky ve městě, kdo žije v moři a v poušti, délka cyklostezky, kraje země.
      const radkyKaret = await page.evaluate(async () => {
        const g = window.globus;
        const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
        const text = () => document.querySelector('#info:not([hidden])')?.textContent || '';
        const pockej = async (re, n = 250) => { for (let t = 0; t < n && !re.test(text()); t += 1) await cekej(100); return re.test(text()); };
        const v = {};
        g.ukazStat('USA');
        v.rostlinyUsa = await pockej(/Rostliny tady \(\d+\)[\s\S]*Saguaro/);
        g.ukazStat('JPN');
        v.ostrovyJpn = await pockej(/Ostrovní stát[\s\S]*14\s000 ostrovů[\s\S]*Honšú/);
        g.ukazStat('CZE');
        v.rostlinyCze = await pockej(/Rostliny tady \(\d+\)[\s\S]*Koniklec velkokvětý/);
        v.bezOstrovuCze = !/🏝️ Ostrov/.test([...document.querySelectorAll('#info:not([hidden]) .fakta')].map((d) => d.textContent).join(' '));
        g.ukazKraj('CZ-80');
        v.krajOkresy = await pockej(/Okresy v\skraji \(6\)[\s\S]*Frýdek-Místek/);
        v.krajZeme = /Historická země\s*Slezsko a\sMorava[\s\S]*Ostravicí/.test(text());
        [...document.querySelectorAll('#info:not([hidden]) .karta-okresy .stitek')].find((b) => b.textContent === 'Opava')?.click();
        v.okres = await pockej(/Okres Opava[\s\S]*Okresní město\s*Opava[\s\S]*Kraj\s*Moravskoslezský kraj/);
        g.ukazMistoKarta({ name: 'Opava', typ: 'cz_obec', okres: 'Opava', kraj: 'Moravskoslezský kraj', pop: 55000 }, [17.9047, 49.9387]);
        v.obec = await pockej(/Okres\s*Opava[\s\S]*Stará SPZ\s*OP[\s\S]*Historická země\s*Slezsko/);
        g.ukazMistoKarta({ name: 'Brno', typ: 'cz_kraj_mesto', pop: 400000 }, [16.608, 49.195]);
        v.pamatky = await pockej(/Památky ve městě \(4\)[\s\S]*Špilberk/);
        g.ukazMistoKarta({ name: 'Středozemní moře', vrstva: 'more' }, [18, 35]);
        v.more = await pockej(/Kdo tu žije[\s\S]*Kareta obecná/);
        g.ukazMistoKarta({ name: 'Namibská poušť', vrstva: 'poust' }, [15.53, -25.7]);
        v.poust = await pockej(/Kdo v\spoušti žije[\s\S]*Surikata[\s\S]*Co tu roste[\s\S]*Welwitschie/);
        const cyklo = await fetch('data/cyklostezky.json').then((r) => r.json());
        const km = cyklo.features.map((f) => f.properties.km);
        g.ukazCyklotrasu(cyklo.features.find((f) => f.properties.ref === 'EV7').properties, [14.4, 50.1]);
        v.cyklo = await pockej(/Délka v\sČesku\s*asi \d[\d\s]*km[\s\S]*Na kole/);
        v.kvizCyklo = !!document.querySelector('#info:not([hidden]) .karta-kviz-cyklo');
        // Výškový profil cyklostezky (K160): EuroVelo 7 vede od Hřenska (nejnižší místo Česka, asi 115 m) přes Prahu k Rakousku (přes 500 m).
        document.querySelector('#info:not([hidden]) .karta-profil-cyklo')?.click();
        for (let t = 0; t < 300 && !document.querySelector('#info:not([hidden]) .profil-cyklo .profil[data-max]'); t += 1) await cekej(100);
        const prof = document.querySelector('#info:not([hidden]) .profil-cyklo .profil');
        v.profilCyklo = prof ? [Number(prof.dataset.min), Number(prof.dataset.max), !!prof.querySelector('svg')] : null;
        g.ukazZemi('slezsko');
        v.zeme = await pockej(/Velká města[\s\S]*Opava[\s\S]*Kraje[\s\S]*Moravskoslezský kraj \(část\)/);
        const zemeTlacitka = document.querySelectorAll('#info:not([hidden]) .fakta button').length;
        // Tabulka Kdo žije v moři a v poušti: každé moře je na mapě a každé zvíře a rostlina je ve své vrstvě.
        const verze = new URL(document.querySelector('script[type=module]').src).search;
        const [{ ZIVOT_MIST }, { SADY2 }, zv, pp] = await Promise.all([import(`./assets/kvizy-vrstvy.js${verze}`), import(`./assets/sady2.js${verze}`),
          fetch('data/zvirata.json').then((r) => r.json()), fetch('data/priroda_popisky.json').then((r) => r.json())]);
        const zvirata = new Set(zv.features.map((f) => f.properties.name));
        const rostliny = new Set(SADY2.rostliny.body.map((b) => b[0]));
        const mista = new Set(pp.features.filter((f) => ['more', 'ocean', 'poust'].includes(f.properties.vrstva)).map((f) => f.properties.name));
        const zivotChyby = Object.entries(ZIVOT_MIST).flatMap(([m, [z = [], r = []]]) => [...(mista.has(m) ? [] : [m]), ...z.filter((n) => !zvirata.has(n)), ...r.filter((n) => !rostliny.has(n))]);
        document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click();
        return { ...v, km, zemeTlacitka, zivotChyby };
      });
      {
        const { km, zemeTlacitka, zivotChyby, profilCyklo: pc, ...ano } = radkyKaret;
        ocekavej(Object.values(ano).every((x) => x === true) && km.length === 7 && km.every((n) => n >= 100 && n <= 1500) && zemeTlacitka >= 8 && !zivotChyby.length,
          `nové řádky v kartách (${JSON.stringify(radkyKaret)})`);
        ocekavej(pc && pc[0] >= 90 && pc[0] < 250 && pc[1] > 400 && pc[1] < 1300 && pc[2], `výškový profil EuroVelo 7: nejníž u Hřenska, nejvýš na jihu (${JSON.stringify(pc)})`);
      }
      // Rostliny (dávka 535): prostředí u Rostlin světa, kdy kvetou vzácné rostliny Česka, filtry pod přepínači vrstev,
      // kvíz Kdy kvete? a počítání prohlédnutých rostlin pro odznak Botanik.
      const rostliny = await page.evaluate(async () => {
        const g = window.globus;
        const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
        const verze = new URL(document.querySelector('script[type=module]').src).search;
        const { SADY2 } = await import(`./assets/sady2.js${verze}`);
        const { otazkyKdyKvete } = await import(`./assets/kvizy-vrstvy.js${verze}`);
        const text = () => document.querySelector('#info:not([hidden])')?.textContent || '';
        const pockej = async (re, n = 100) => { for (let t = 0; t < n && !re.test(text()); t += 1) await cekej(100); return re.test(text()); };
        const svet = SADY2.rostliny;
        const cz = SADY2.rostlinyCesko;
        const v = {
          pocetSvet: svet.body.length, pocetCz: cz.body.length,
          bezProstredi: svet.body.map((b) => b[0]).filter((n) => !svet.prostredi[n]),
          navicProstredi: Object.keys(svet.prostredi).filter((n) => !svet.body.some((b) => b[0] === n)),
          bezKvetu: cz.body.map((b) => b[0]).filter((n) => !(n in cz.kvete)),
          spatneMesice: Object.entries(cz.kvete).filter(([, k]) => k && !(k[0] >= 1 && k[1] <= 12 && k[0] <= k[1])).map(([n]) => n),
          kviz: otazkyKdyKvete(cz, 40).length,
        };
        const ms = await g.modulVrstvy('rostliny');
        ms.karta(svet.body.findIndex((b) => b[0] === 'Baobab'));
        v.baobab = await pockej(/Prostředí\s*savany a\ssuché křoviny/);
        const mc = await g.modulVrstvy('rostlinyCesko');
        mc.karta(cz.body.findIndex((b) => b[0] === 'Koniklec velkokvětý'));
        v.koniklec = await pockej(/Kdy kvete\s*březen–duben/);
        v.botanik = !!JSON.parse(localStorage.getItem('globus-pas') || '{}').objev?.rostlinaCZ?.['Koniklec velkokvětý'];
        document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click();
        // Vzácné rostliny Česka kvetoucí v březnu, Rostliny světa v pouštích (vrstvu zapne „načisto“, i kdyby už byla zapnutá).
        const zapni = (id) => { const cb = document.getElementById(id); if (cb.checked) cb.click(); cb.click(); };
        zapni('vrstva-rostlinyCesko');
        for (let t = 0; t < 100 && !document.querySelector('#filtr-rostlinyCesko option[value="3"]'); t += 1) await cekej(100);
        const vyberCz = document.querySelector('#filtr-rostlinyCesko select');
        vyberCz.value = '3';
        vyberCz.dispatchEvent(new Event('change'));
        for (let t = 0; t < 50 && !g.map.getFilter('body-rostlinyCesko'); t += 1) await cekej(100);
        const brezen = cz.body.map((b, i) => [b, i]).filter(([b]) => cz.kvete[b[0]] && cz.kvete[b[0]][0] <= 3 && cz.kvete[b[0]][1] >= 3).map(([, i]) => i);
        v.filtrCz = JSON.stringify(g.map.getFilter('body-rostlinyCesko')?.[2]?.[1]) === JSON.stringify(brezen) && brezen.length >= 3
          && document.querySelector('#filtr-rostlinyCesko small').textContent === `${brezen.length} z 30 rostlin`;
        document.getElementById('vrstva-rostlinyCesko').click();
        v.filtrCzPryc = !document.getElementById('filtr-rostlinyCesko');
        zapni('vrstva-rostliny');
        for (let t = 0; t < 100 && !document.querySelector('#filtr-rostliny option[value="poust"]'); t += 1) await cekej(100);
        const vyber = document.querySelector('#filtr-rostliny select');
        vyber.value = 'poust';
        vyber.dispatchEvent(new Event('change'));
        for (let t = 0; t < 50 && !g.map.getFilter('body-rostliny'); t += 1) await cekej(100);
        const ix = g.map.getFilter('body-rostliny')?.[2]?.[1] || [];
        v.filtrSvet = ix.includes(svet.body.findIndex((b) => b[0] === 'Saguaro')) && !ix.includes(svet.body.findIndex((b) => b[0] === 'Baobab'));
        document.getElementById('vrstva-rostliny').click();
        return v;
      });
      ocekavej(rostliny.pocetSvet >= 45 && rostliny.pocetCz === 30 && !rostliny.bezProstredi.length && !rostliny.navicProstredi.length && !rostliny.bezKvetu.length
        && !rostliny.spatneMesice.length && rostliny.kviz >= 20 && rostliny.baobab && rostliny.koniklec && rostliny.botanik && rostliny.filtrCz && rostliny.filtrCzPryc
        && rostliny.filtrSvet, `rostliny: prostředí, kdy kvetou, filtry a odznak (${JSON.stringify(rostliny)})`);
      // Dávka 539: Zvířata Česka – prostředí, velikost, váha a potrava v kartě a výběr podle prostředí (K146, K147); rozhledny –
      // pořadí podle výšky (K150); přehrady – rozloha ve fotbalových hřištích (K151); rekord Česka zapne vrstvu (K152); Česko v číslech (K153).
      const cesko539 = await page.evaluate(async () => {
        const g = window.globus;
        const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
        const verze = new URL(document.querySelector('script[type=module]').src).search;
        const { SADY2 } = await import(`./assets/sady2.js${verze}`);
        const text = () => document.querySelector('#info:not([hidden])')?.textContent || '';
        const pockej = async (re, n = 100) => { for (let t = 0; t < n && !re.test(text()); t += 1) await cekej(100); return re.test(text()); };
        const z = SADY2.zvirataCesko;
        const v = { bezProstredi: z.body.map((b) => b[0]).filter((n) => !z.prostredi?.[n]) };
        const mz = await g.modulVrstvy('zvirataCesko');
        mz.karta(z.body.findIndex((b) => b[0] === 'Vydra říční'));
        v.vydra = await pockej(/Prostředí\s*řeky, rybníky a\smokřady/) && await pockej(/Co jí: ryby/) && await pockej(/Váha: asi 8\skg/);
        // Karta zvířete se přečte i s potravou a velikostí (K243) – celá i zkráceně.
        const cteni = (o) => g.textKarty(o).map((c) => (typeof c === 'string' ? c : c.text)).join('');
        v.cteniVydry = /Co jí: ryby/.test(cteni({})) && /Váha: asi 8\skg/.test(cteni({})) && /Co jí: ryby/.test(cteni({ kratce: true }))
          && /(Délka|Výška|Rozpětí)[^:]*: asi/.test(cteni({ kratce: true }));
        mz.karta(z.body.findIndex((b) => b[0] === 'Vlk'));
        v.vlk = await pockej(/Váha: asi 40\skg/);
        const r = SADY2.rozhledny.body;
        const vyska = (b) => parseFloat(((/(\d+(?:,\d+)?)\s*m$/.exec(b[5] || '') || [])[1] || '0').replace(',', '.'));
        const serazene = r.filter((b) => vyska(b) > 0).sort((a, b) => vyska(b) - vyska(a));
        const mr = await g.modulVrstvy('rozhledny');
        mr.karta(r.indexOf(serazene[2]));
        v.treti = await pockej(/3\. nejvyšší rozhledna na mapě – nejvyšší je/);
        mr.karta(r.indexOf(serazene[0]));
        v.nejvyssi = await pockej(/nejvyšší rozhledna na mapě!/);
        const mp = await g.modulVrstvy('prehradyCesko');
        mp.karta(SADY2.prehradyCesko.body.findIndex((b) => b[0] === 'Lipno'));
        v.lipno = await pockej(/asi 49\skm² – jako 6\s800 fotbalových hřišť/);
        v.bezPlochy = Object.keys(SADY2.prehradyCesko.plocha).filter((n) => !SADY2.prehradyCesko.body.some((b) => b[0] === n));
        await g.ukazRekord('lipno');
        v.rekordTlacitko = await pockej(/Přehrady a\srybníky Česka – zapnout vrstvu/);
        const cb = document.getElementById('vrstva-prehradyCesko');
        if (cb?.checked) cb.click();
        document.querySelector('#info:not([hidden]) .rekord-vrstva')?.click();
        for (let t = 0; t < 50 && !document.getElementById('vrstva-prehradyCesko')?.checked; t += 1) await cekej(100);
        v.rekordVrstva = !!document.getElementById('vrstva-prehradyCesko')?.checked;
        if (v.rekordVrstva) document.getElementById('vrstva-prehradyCesko').click();
        document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click();
        // Výběr podle prostředí pod přepínačem Zvířat Česka.
        const zapni = (id) => { const x = document.getElementById(id); if (x.checked) x.click(); x.click(); };
        zapni('vrstva-zvirataCesko');
        for (let t = 0; t < 100 && !document.querySelector('#filtr-zvirataCesko option[value="reky"]'); t += 1) await cekej(100);
        const vyber = document.querySelector('#filtr-zvirataCesko select');
        if (vyber) { vyber.value = 'reky'; vyber.dispatchEvent(new Event('change')); }
        for (let t = 0; t < 50 && !g.map.getFilter('body-zvirataCesko'); t += 1) await cekej(100);
        const ix = g.map.getFilter('body-zvirataCesko')?.[2]?.[1] || [];
        v.filtr = ix.includes(z.body.findIndex((b) => b[0] === 'Bobr evropský')) && !ix.includes(z.body.findIndex((b) => b[0] === 'Rys ostrovid'))
          && / z\s20 zvířat$/.test(document.querySelector('#filtr-zvirataCesko small')?.textContent || '');
        document.getElementById('vrstva-zvirataCesko').click();
        // Česko v číslech.
        await g.akce.ceskoVCislech();
        for (let t = 0; t < 50 && !document.querySelector('dialog#cesko-v-cislech[open] .cesko-cisla > *'); t += 1) await cekej(100);
        const d = document.getElementById('cesko-v-cislech');
        const t = d?.textContent || '';
        v.cisla = { karet: d?.querySelectorAll('.cesko-cisla > *').length || 0, obci: /6\s258 obcí/.test(t), okresu: /76 okresů a\sPraha/.test(t), kraju: /14 krajů/.test(t),
          lidi: /asi 10,9 milionu/.test(t), snezka: /Sněžka/.test(t), nejmensi: /Nejmenší obec\s*Vysoká Lhota/.test(t) };
        d?.querySelector('[data-cil="snezka"]')?.click();
        v.cisla.zavreno = !d?.open;
        return v;
      });
      ocekavej(!cesko539.bezProstredi.length && cesko539.vydra && cesko539.cteniVydry && cesko539.vlk && cesko539.treti && cesko539.nejvyssi && cesko539.lipno && !cesko539.bezPlochy.length
        && cesko539.rekordTlacitko && cesko539.rekordVrstva && cesko539.filtr && cesko539.cisla.karet >= 12 && Object.values(cesko539.cisla).every(Boolean),
        `zvířata Česka, rozhledny, přehrady, rekord a Česko v číslech (${JSON.stringify(cesko539)})`);
      // Výprava po vrstvě (dávka 530): zapne svou vrstvu, začne nejblíž Praze (Benátky) a po zavření vrstvu zase vypne.
      const vypravaVrstvy = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((r) => setTimeout(r, ms));
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const { VYPRAVY } = await import(`/assets/vypravy.js?v=${v}`);
        const vp = window.globus.vypravy;
        const vrstva = () => [...document.querySelectorAll('#legenda-mapy .legenda-mapy-vypnout')].some((b) => (b.getAttribute('aria-label') || '').includes('Města na vodě'));
        vp.start(VYPRAVY.find((x) => x.id === 'mesta-na-vode'));
        for (let t = 0; t < 50 && !vrstva(); t += 1) await cekej(100);
        const r = { zapnuta: vrstva(), text: document.querySelector('#vyprava .vyprava-krok-text')?.textContent || '' };
        vp.zavri();
        for (let t = 0; t < 30 && vrstva(); t += 1) await cekej(100);
        r.vypnuta = !vrstva();
        return r;
      });
      ocekavej(vypravaVrstvy.zapnuta && /Benátk/.test(vypravaVrstvy.text) && vypravaVrstvy.vypnuta, `výprava po vrstvě (${JSON.stringify(vypravaVrstvy)})`);
      // Rychlé kvízy podle věku (D067): 8–10 let čtyři možnosti, 5–7 let tři, předškoláci dvě – správná vždy zůstane.
      const proVek = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/kvizy3.js?v=${v}`);
        const o = { q: 'Test', a: 'B', moznosti: ['A', 'B', 'C', 'D'] };
        const puvodni = localStorage.getItem('globus-vek');
        const r = {};
        localStorage.setItem('globus-vek', '8-10');
        r.stredni = m.moznostiProVek(o).join('');
        localStorage.setItem('globus-vek', '5-7');
        r.mladsi = m.moznostiProVek(o).join('');
        document.body.classList.add('predskolak');
        r.predskolak = m.moznostiProVek(o).join('');
        r.posledni = m.moznostiProVek({ q: 'Test', a: 'D', moznosti: ['A', 'B', 'C', 'D'] }).join('');
        document.body.classList.remove('predskolak');
        if (puvodni === null) localStorage.removeItem('globus-vek'); else localStorage.setItem('globus-vek', puvodni);
        return r;
      });
      ocekavej(proVek.stredni === 'ABCD' && proVek.mladsi === 'ABC' && proVek.predskolak === 'AB' && proVek.posledni === 'AD', `rychlé kvízy podle věku (${JSON.stringify(proVek)})`);
      // Kvíz týdne (D072, D071): od pondělí do neděle stejný kvíz i otázky, v pondělí nový; platí nejlepší pokus
      // a tabulka týdne seřadí profily rodiny.
      const tyden = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/kvizy3.js?v=${v}`);
        const po = m.kvizTydne(new Date(2026, 10, 30, 8));
        const ne = m.kvizTydne(new Date(2026, 11, 6, 22));
        const dalsi = m.kvizTydne(new Date(2026, 11, 7, 8));
        const r = { po: `${po.tyden} ${po.klic} ${po.rozsah}`, stejny: po.tyden === ne.tyden && po.klic === ne.klic, novy: dalsi.tyden === '2026-12-07' && dalsi.klic !== po.klic };
        const puvodni = localStorage.getItem('globus-kviz-tydne');
        localStorage.removeItem('globus-kviz-tydne');
        const prvniOtazka = async () => {
          for (const d of document.querySelectorAll('dialog[open]')) d.close();
          window.globus.akce.kvizTydne();
          for (let i = 0; i < 100 && !document.querySelector('#kvizy3[open] .kviz-tydne-hraj'); i += 1) await cekej(100);
          r.uvod = document.querySelector('#kvizy3 .nastroj-obsah')?.textContent || '';
          document.querySelector('#kvizy3 .kviz-tydne-hraj')?.click();
          for (let i = 0; i < 100 && !document.querySelector('#kvizy3[open] .kviz-moznost'); i += 1) await cekej(100);
          return `${document.getElementById('kvizy3-nadpis')?.textContent} | ${document.querySelector('#kvizy3 .kvizy3-otazka')?.textContent} | ${[...document.querySelectorAll('#kvizy3 .kviz-moznost')].map((b) => b.dataset.moznost).join(',')}`;
        };
        r.a = await prvniOtazka();
        r.b = await prvniOtazka();
        const t = m.kvizTydne();
        r.zapis = [m.zapisKvizTydne(t, 6, 10), m.zapisKvizTydne(t, 8, 10), m.zapisKvizTydne(t, 7, 10)].map((x) => `${x.rekord}/${x.body}/${x.pokusy}`).join(',');
        const balik = { 'globus-kviz-tydne': JSON.stringify({ tyden: t.tyden, klic: t.klic, body: 9, z: 10, pokusy: 1 }) };
        r.tabulka = m.tabulkaTydne(t, { profily: [{ id: 'p1', jmeno: 'Dítě 1' }, { id: 'p2', jmeno: 'Dítě 2' }, { id: 'p3', jmeno: 'Dítě 3' }], aktivni: 'p1', ctiBalik: (id) => (id === 'p2' ? balik : null) })
          .map((x) => `${x.p.id}:${x.body}`).join(',');
        // Společný cíl rodiny (J083): dvě děti → cíl 100; počítají se správné odpovědi z tohoto týdne u obou profilů.
        const puvodniAktivita = localStorage.getItem('globus-aktivita');
        const d = new Date();
        const dnes = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        localStorage.setItem('globus-aktivita', JSON.stringify({ [dnes]: { spravne: 20 }, '2020-01-06': { spravne: 999 } }));
        const c = m.cilRodiny(t, { profily: [{ id: 'p1' }, { id: 'p2' }], aktivni: 'p1', ctiBalik: () => ({ 'globus-aktivita': JSON.stringify({ [dnes]: { spravne: 30 } }) }) });
        r.cil = `${c.spravne}/${c.cil}/${c.hotovo}`;
        if (puvodniAktivita === null) localStorage.removeItem('globus-aktivita'); else localStorage.setItem('globus-aktivita', puvodniAktivita);
        if (puvodni === null) localStorage.removeItem('globus-kviz-tydne'); else localStorage.setItem('globus-kviz-tydne', puvodni);
        for (const d of document.querySelectorAll('dialog[open]')) d.close();
        return r;
      });
      ocekavej(/^2026-11-30 \w+ 30\. 11\. – 6\. 12\.$/.test(tyden.po) && tyden.stejny && tyden.novy && /pondělí/.test(tyden.uvod)
        && /^📅 Kvíz týdne: .+ \| .+ \| .+,.+/.test(tyden.a) && tyden.a === tyden.b
        && tyden.zapis === 'true/6/1,true/8/2,false/8/3' && tyden.tabulka === 'p2:9,p1:8,p3:null' && tyden.cil === '50/100/false' && /Cíl týdne|Společný cíl/.test(tyden.uvod), `kvíz týdne (${JSON.stringify(tyden)})`);
      // Otázka na tabuli (J095, J023, J094): téma → velká otázka s možnostmi A, B, C…; odpověď až na klepnutí nebo po odpočtu,
      // mezerník = další krok; po poslední otázce nové otázky (a okno zase běžné velikosti).
      const tabule = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        for (const d of document.querySelectorAll('dialog[open]')) d.close();
        window.globus.akce.otazkaNaTabuli();
        for (let i = 0; i < 100 && !document.querySelector('#kvizy3[open] .tabule-tema'); i += 1) await cekej(100);
        const r = { temat: document.querySelectorAll('#kvizy3 .tabule-tema').length };
        document.querySelector('#kvizy3 .tabule-odpocet[data-sekund="0"]')?.click();
        document.querySelector('#kvizy3 .tabule-tema[data-klic="svetadily"]')?.click();
        for (let i = 0; i < 100 && !document.querySelector('#kvizy3.tabule .tabule-otazka'); i += 1) await cekej(100);
        r.otazka = document.querySelector('#kvizy3 .tabule-otazka')?.textContent || '';
        r.pismena = [...document.querySelectorAll('#kvizy3 .tabule-pismeno')].map((x) => x.textContent).join('');
        r.cas0 = document.querySelector('#kvizy3 .tabule-cas')?.textContent;
        r.predem = document.querySelectorAll('#kvizy3 .tabule-moznosti li.ok').length;
        document.querySelector('#kvizy3 .tabule-dal')?.click();
        r.odhaleno = document.querySelectorAll('#kvizy3 .tabule-moznosti li.ok').length;
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
        r.dalsi = document.querySelector('#kvizy3 .nadtitul')?.textContent || '';
        // Odpočet: s jednou sekundou se odpověď ukáže sama.
        window.globus.kvizy3.hrajTabuli('svetadily', [{ q: 'Na kterém světadílu leží Keňa?', a: 'Afrika', moznosti: ['Asie', 'Afrika', 'Evropa'] }], 1, {});
        r.cas = document.querySelector('#kvizy3 .tabule-cas')?.textContent || '';
        await cekej(1700);
        r.sama = document.querySelector('#kvizy3 .tabule-moznosti li.ok')?.dataset.moznost || '';
        document.querySelector('#kvizy3 .tabule-dal')?.click();
        r.konec = !!document.querySelector('#kvizy3 .tabule-znovu') && !document.getElementById('kvizy3').classList.contains('tabule');
        // Soutěž týmů (J024): dva týmy, po odhalení +1 Modrým → na konci vyhrávají Modří.
        window.globus.kvizy3.hrajTabuli('svetadily', [{ q: 'Na kterém světadílu leží Peru?', a: 'Jižní Amerika', moznosti: ['Afrika', 'Jižní Amerika', 'Asie'] }], 0, { tymy: 2 });
        r.skore = document.querySelector('#kvizy3 .tabule-skore')?.textContent || '';
        document.querySelector('#kvizy3 .tabule-dal')?.click();
        document.querySelector('#kvizy3 .tabule-bod[data-tym="1"]')?.click();
        document.querySelector('#kvizy3 .tabule-dal')?.click();
        r.vitez = document.querySelector('#kvizy3 .tabule-vitez')?.textContent || '';
        document.getElementById('kvizy3')?.close();
        return r;
      });
      ocekavej(tabule.temat >= 15 && tabule.otazka.length > 5 && /^ABCD/.test(tabule.pismena) && tabule.cas0 === '' && tabule.predem === 0 && tabule.odhaleno === 1
        && /^Otázka 2 z/.test(tabule.dalsi) && tabule.cas === '⏱️ 1' && tabule.sama === 'Afrika' && tabule.konec
        && /Červení: 0.*Modří: 0/.test(tabule.skore) && /Vyhrávají 🔵 Modří – 1 bod/.test(tabule.vitez), `otázka na tabuli (${JSON.stringify(tabule)})`);
      // Kdo žije v jaké krajině (F079): názvy krajin sedí s daty biomů, v kvízu nikdy špatná možnost, kde to žije taky,
      // a karta krajiny (Tundra) ukáže zvířata a rostliny.
      const krajiny = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const k = await import(`/assets/krajiny.js?v=${v}`);
        const m = await import(`/assets/kvizy3.js?v=${v}`);
        const biomy = await fetch('/data/biomy.json').then((x) => x.json());
        const r = { nesedi: biomy.features.filter((f) => k.ZIVOT_KRAJIN[f.properties.bid]?.nazev !== f.properties.nazev).map((f) => f.properties.nazev) };
        const otazky = m.otazkyKrajiny(60);
        const krajina = (nazev) => Object.values(k.ZIVOT_KRAJIN).find((x) => x.nazev === nazev);
        r.otazek = otazky.length;
        r.spatne = otazky.filter((o) => o.moznosti.length !== 4 || !o.moznosti.includes(o.a) || new Set(o.moznosti).size !== 4
          || o.moznosti.some((x) => x !== o.a && [...krajina(x).zvirata, ...krajina(x).rostliny].some(([, y]) => o.q.endsWith(` ${k.jmenoBezPopisu(y)}`)))).map((o) => o.q);
        window.globus.akce.krajiny();
        const tundra = () => [...document.querySelectorAll('#legenda-krajin .legenda-polozka')].find((b) => /Tundra/.test(b.textContent));
        for (let i = 0; i < 100 && !tundra(); i += 1) await cekej(100);
        tundra()?.click();
        for (let i = 0; i < 100 && !document.querySelector('#info .krajina-seznam .stitek'); i += 1) await cekej(100);
        r.karta = [...document.querySelectorAll('#info .krajina-seznam')].map((x) => `${x.querySelector('h3')?.textContent}:${x.querySelectorAll('.stitek').length}`).join(' | ');
        r.sob = /sob/.test(document.querySelector('#info .krajina-zivot')?.textContent || '');
        document.querySelector('#info .info-ovladani .zavrit')?.click();
        const cb = document.getElementById('vrstva-biomy');
        if (cb?.checked) cb.click();
        return r;
      });
      ocekavej(!krajiny.nesedi.length && krajiny.otazek === 60 && !krajiny.spatne.length && krajiny.karta === '🐾 Kdo tu žije:5 | 🌿 Co tu roste:4' && krajiny.sob,
        `kdo žije v jaké krajině (${JSON.stringify(krajiny)})`);
      // Odkud je to? (D025): otázky z oken karet – 4 různé možnosti se správnou, špatná možnost se nesmí objevit v popisu.
      const zvyky = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/kvizy3.js?v=${v}`);
        const bez = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        const otazky = m.otazkyZvykySveta(window.globus.kviz.api.info(), 80);
        return {
          otazek: otazky.length,
          spatne: otazky.filter((o) => o.moznosti.length !== 4 || new Set(o.moznosti).size !== 4 || !o.moznosti.includes(o.a)
            || o.moznosti.some((x) => x !== o.a && bez(o.vysvetleni).includes(bez(x).slice(0, 5)))).map((o) => o.q),
        };
      });
      ocekavej(zvyky.otazek >= 75 && !zvyky.spatne.length, `kvíz Odkud je to? (${JSON.stringify(zvyky)})`);
      // Slova z textu (C079, C080): pojmy ze slovníčku v pořadí textu i ve skloňovaných tvarech, ne uvnitř jiných slov
      // (opouští, osnova); po klepnutí vysvětlení.
      const pojmy = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/slovnicek.js?v=${v}`);
        const text = 'Nil opouští Súdán a teče pouští do moře, kde vytváří deltu. Kolem řeky jsou oázy, osnova země je zemědělská. Egypt je členem OSN a Sinajský poloostrov odděluje Suezský průplav.';
        const r = { pojmy: m.pojmyVTextu(text).map((p) => p[0]).join(','), nic: m.radekPojmu('Praha je hlavní město Česka.') === null };
        let pozadano = '';
        const el = m.radekPojmu(text, { otevri: (n) => { pozadano = n; } });
        document.body.append(el);
        el.querySelector('.pojem-tlacitko').click();
        r.vysvetleni = el.querySelector('.pojmy-vysvetleni')?.textContent || '';
        [...el.querySelectorAll('.pojmy-vysvetleni button')].find((b) => /slovníčku/.test(b.textContent))?.click();
        r.pozadano = pozadano;
        el.querySelector('.pojem-tlacitko').click();
        r.zavreno = el.querySelector('.pojmy-vysvetleni').textContent === '';
        el.remove();
        return r;
      });
      ocekavej(pojmy.pojmy === 'Poušť,Delta,Oáza,OSN,Poloostrov,Průplav' && pojmy.nic && /Poušť: Krajina, kde skoro neprší/.test(pojmy.vysvetleni) && pojmy.pozadano === 'Poušť' && pojmy.zavreno,
        `slova z textu (${JSON.stringify(pojmy)})`);
      // Nové pojmy (K183, K198): skloňované tvary, „kolonie tučňáků“ není kolonie státu; karta gejzíru z vrstvy odkáže na pojem (K184).
      const pojmy2 = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/slovnicek.js?v=${v}`);
        const t = (x) => m.pojmyVTextu(x).map((p) => p[0]).join(',');
        const r = {
          a: t('Lemur je endemit Madagaskaru a býložravec. Na ostrově je kolonie tučňáků. Indie bývala britskou kolonií. V okrese Cheb jsou lázně a vede tam cyklostezka.'),
          b: t('Na Šumavě v Národním parku jsou rašeliniště a u Hrčavy je trojmezí. Moravský kras má propast Macocha a v Praze je orloj.'),
          pocet: m.POJMY.length,
        };
        const M = await window.globus.modulVrstvy('gejziry');
        M.karta(0);
        for (let i = 0; i < 50 && !document.querySelector('#info:not([hidden]) .pojmy-z-textu'); i += 1) await new Promise((ok) => setTimeout(ok, 100));
        r.karta = document.querySelector('#info:not([hidden]) .pojmy-z-textu')?.textContent || '';
        document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click();
        return r;
      });
      ocekavej(pojmy2.a === 'Endemit,Býložravec,Kolonie,Okres,Lázně,Cyklostezka' && pojmy2.b === 'Národní park,Rašeliniště,Trojmezí,Kras,Propast,Orloj' && pojmy2.pocet >= 110
        && /Gejzír/.test(pojmy2.karta), `nové pojmy v textu a v kartě místa (${JSON.stringify(pojmy2)})`);
      // Hledání hlasem: z dětské věty zbude jen hledané slovo.
      const diktat = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const { ocistitDiktat: o } = await import(`/assets/hledani.js?v=${v}`);
        return [o('ehm, kde je Francie?'), o('najdi mi Nil, prosím'), o('Ukaž mi Brazílii'), o('Francie'), o('no tak kde leží Sněžka')];
      });
      ocekavej(diktat.join('|') === 'Francie|Nil|Brazílii|Francie|Sněžka', `hledání hlasem – očištění věty (${diktat.join('|')})`);
      // Doporučení dalšího kvízu: nejdřív nehraný, jinak ten, který dítě nehrálo nejdéle.
      const doporuceni = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/kvizy3.js?v=${v}`);
        const puvodni = localStorage.getItem('globus-rychle-kvizy');
        const klice = Object.keys(m.RYCHLE_KVIZY);
        localStorage.setItem('globus-rychle-kvizy', JSON.stringify(Object.fromEntries(klice.filter((k) => k !== 'pisma').map((k) => [k, '2026-11-20']))));
        const nehrany = m.doporucKviz('meny');
        localStorage.setItem('globus-rychle-kvizy', JSON.stringify(Object.fromEntries(klice.map((k) => [k, k === 'sport' ? '2026-01-02' : '2026-11-20']))));
        const nejstarsi = m.doporucKviz('meny');
        if (puvodni === null) localStorage.removeItem('globus-rychle-kvizy'); else localStorage.setItem('globus-rychle-kvizy', puvodni);
        return [nehrany, nejstarsi];
      });
      ocekavej(doporuceni[0] === 'pisma' && doporuceni[1] === 'sport', `doporučení dalšího kvízu (${doporuceni.join(', ')})`);
      // Otázka dne o Česku (od 5. 12.): čím je známé město a kam vede dálnice – vždy jedna správná a čtyři možnosti.
      const denCesko = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const { OtazkaDne } = await import(`/assets/denni.js?v=${v}`);
        const d = new OtazkaDne({ info: () => window.globus.kviz.api.info(), data: async () => ({ features: [] }) });
        let rng = 1;
        const nahoda = () => { rng = (rng * 16807) % 2147483647; return rng / 2147483647; };
        const out = [];
        for (const druh of ['ceskoMesto', 'dalnice']) {
          const o = await d.sestav(druh, nahoda, []);
          out.push([druh, o.moznosti.length, new Set(o.moznosti).size, o.spravne >= 0, o.text]);
        }
        return out;
      });
      ocekavej(denCesko.every(([, n, u, ok]) => n === 4 && u === 4 && ok), `otázka dne o Česku (${JSON.stringify(denCesko)})`);
      // Záloha s kontrolním součtem: upravená záloha se odmítne a nic nezmění.
      const zaloha = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const r2 = await import(`/assets/rodice2.js?v=${v}`);
        const z = r2.zalohaJson();
        const upravena = JSON.parse(JSON.stringify(z));
        upravena.data['globus-test-podvrh'] = 'x';
        let chyba = '';
        try { r2.obnovZalohu(JSON.stringify(upravena)); } catch (e) { chyba = e.message; }
        let rozbita = '';
        try { r2.obnovZalohu('{nejde'); } catch (e) { rozbita = e.message; }
        return { verze: z.verze, kontrola: /^[0-9a-f]{8}$/.test(z.kontrola), chyba, podvrh: localStorage.getItem('globus-test-podvrh'), rozbita };
      });
      const nahledZ = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const r2 = await import(`/assets/rodice2.js?v=${v}`);
        const z = { aplikace: 'atlas-svet-globus', verze: 2, datum: '2026-11-30T10:00:00Z', data: { 'globus-pas': JSON.stringify({ staty: { CZE: 1, FRA: 1 } }), 'globus-denik': JSON.stringify([{ n: 'Praha' }]) } };
        return [r2.nahledZalohy(JSON.stringify(z)), r2.nahledZalohy('nesmysl')];
      });
      ocekavej(/2 razítka v\spasu, 1 místo v\sdeníku/.test(nahledZ[0] || '') && nahledZ[1] === null, `náhled zálohy (${JSON.stringify(nahledZ)})`);
      // Záloha i s fotkami vlastních otázek a hlasovými vzkazy (K225): do souboru jako data URL, obnovení je vrátí.
      const zalohaSoubory = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const r2 = await import(`/assets/rodice2.js?v=${v}`);
        const db = (jmeno, sklad) => new Promise((ok) => { const q = indexedDB.open(jmeno, 1); q.onupgradeneeded = () => q.result.createObjectStore(sklad); q.onsuccess = () => ok(q.result); });
        const zapis = async (jmeno, sklad, klic, hodnota) => { const d = await db(jmeno, sklad); await new Promise((ok) => { const t = d.transaction(sklad, 'readwrite'); if (hodnota) t.objectStore(sklad).put(hodnota, klic); else t.objectStore(sklad).delete(klic); t.oncomplete = ok; }); d.close(); };
        await zapis('globus-otazky-fotky', 'fotky', 'ftest543', new Blob([new Uint8Array([137, 80, 78, 71, 1, 2, 3])], { type: 'image/png' }));
        await zapis('globus-vzkaz-hlas', 'hlas', 'test543', new Blob([new Uint8Array(20)], { type: 'audio/webm' }));
        const s = await r2.souboryZalohy();
        const r = { fotka: /^data:image\/png;base64,/.test(s['globus-otazky-fotky']?.ftest543 || ''), hlas: /^data:audio\/webm;base64,/.test(s['globus-vzkaz-hlas']?.test543 || '') };
        await zapis('globus-otazky-fotky', 'fotky', 'ftest543', null);
        r.obnoveno = await r2.obnovSouboryZalohy({ soubory: { 'globus-otazky-fotky': { ftest543: s['globus-otazky-fotky'].ftest543 }, 'globus-vzkaz-hlas': { spatny: 'javascript:alert(1)' } } });
        const f = await r2.fotkaOtazky('ftest543');
        r.velikost = f?.size;
        r.typ = f?.type;
        r.nahled = r2.nahledZalohy({ aplikace: 'atlas-svet-globus', data: {}, soubory: s });
        await zapis('globus-otazky-fotky', 'fotky', 'ftest543', null);
        await zapis('globus-vzkaz-hlas', 'hlas', 'test543', null);
        return r;
      });
      ocekavej(zalohaSoubory.fotka && zalohaSoubory.hlas && zalohaSoubory.obnoveno === 1 && zalohaSoubory.velikost === 7 && zalohaSoubory.typ === 'image/png'
        && /fotky nebo nahrávky|fotek a\snahrávek/.test(zalohaSoubory.nahled || ''), `záloha i s fotkami a nahrávkami (${JSON.stringify(zalohaSoubory)})`);
      // Co dítě nově objevilo (K221) a cíle „Objev 5 zvířat“ a „Historie 10 států“ (K231, K232): objev se zapíše jen
      // jednou, cíle týdne ho počítají, předvolba nastaví cíl; krátká historie z karty státu se zapíše sama.
      const objevy543 = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const z = await import(`/assets/rodice-zaklad.js?v=${v}`);
        const r2 = await import(`/assets/rodice2.js?v=${v}`);
        const den = z.dnesKlic();
        const dnes = () => JSON.parse(localStorage.getItem('globus-aktivita') || '{}')[den] || {};
        const pred = r2.pokrokTydne();
        const r = { prvni: z.zapisObjevDne('zvirata', 'Testovací zvíře 543'), znovu: z.zapisObjevDne('zvirata', 'Testovací zvíře 543'), cizi: z.zapisObjevDne('neco', 'x') };
        z.zapisObjevDne('historie', 'Testovací stát 543');
        const po = r2.pokrokTydne();
        r.zvirata = po.zvirata - (pred.zvirata || 0);
        r.historie = po.historie - (pred.historie || 0);
        r.seznam = dnes().noveZvirata?.includes('Testovací zvíře 543');
        const cile = localStorage.getItem('globus-cile');
        const sekce = r2.sekceCile();
        r.radky = [...sekce.querySelectorAll('.cil-radek')].map((x) => x.textContent.replace(/\s+/g, ' ').trim()).filter((t) => /zvířat|histori/.test(t));
        [...sekce.querySelectorAll('.cile-predvolby button')].find((b) => /Objev 5 zvířat/.test(b.textContent))?.click();
        r.cilZvirat = JSON.parse(localStorage.getItem('globus-cile') || '{}');
        if (cile) localStorage.setItem('globus-cile', cile); else localStorage.removeItem('globus-cile');
        // Krátká historie z karty státu (Bhútán) – zapíše se jen poprvé.
        const jmeno = window.globus.kviz.api.info().BTN?.name;
        if (window.globus.pas?.d?.objev?.historie) delete window.globus.pas.d.objev.historie.BTN;
        const aBtn = JSON.parse(localStorage.getItem('globus-aktivita') || '{}');
        if (aBtn[den]?.noveHistorie) { aBtn[den].noveHistorie = aBtn[den].noveHistorie.filter((x) => x !== jmeno); localStorage.setItem('globus-aktivita', JSON.stringify(aBtn)); }
        window.globus.ukazStat('BTN');
        for (let i = 0; i < 80 && !(dnes().noveHistorie || []).includes(jmeno); i += 1) await cekej(100);
        r.zKarty = (dnes().noveHistorie || []).includes(jmeno);
        document.querySelector('#info .info-ovladani .zavrit')?.click();
        // Úklid: testovací jména z dnešní aktivity pryč.
        const a = JSON.parse(localStorage.getItem('globus-aktivita') || '{}');
        if (a[den]) {
          a[den].noveZvirata = (a[den].noveZvirata || []).filter((x) => x !== 'Testovací zvíře 543');
          a[den].noveHistorie = (a[den].noveHistorie || []).filter((x) => x !== 'Testovací stát 543');
          a[den].zvirata = Math.max(0, (a[den].zvirata || 0) - 1);
          a[den].historie = Math.max(0, (a[den].historie || 0) - 1);
          localStorage.setItem('globus-aktivita', JSON.stringify(a));
        }
        return r;
      });
      ocekavej(objevy543.prvni === true && objevy543.znovu === false && objevy543.cizi === false && objevy543.zvirata === 1 && objevy543.historie === 1 && objevy543.seznam
        && objevy543.radky.length === 2 && objevy543.cilZvirat?.zvirata === 5 && objevy543.zKarty, `co dítě objevilo a cíle týdne (${JSON.stringify(objevy543)})`);
      ocekavej(zaloha.verze === 2 && zaloha.kontrola && /poškozená/.test(zaloha.chyba) && zaloha.podvrh === null && /nejde přečíst/.test(zaloha.rozbita), `záloha s kontrolním součtem (${JSON.stringify(zaloha)})`);
      // Nahlášení špatné otázky: uloží se do seznamu pro rodiče.
      const nahlaseni = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/kvizy3.js?v=${v}`);
        const r2 = await import(`/assets/rodice2.js?v=${v}`);
        const puvodni = localStorage.getItem('globus-nahlasene');
        localStorage.removeItem('globus-nahlasene');
        const bez = r2.sekceNahlasene();
        m.nahlasOtazku('Test', { q: 'Je Praha v Česku?', a: 'ano' });
        const s = r2.sekceNahlasene();
        const r = { bez: bez === null, polozek: s?.querySelectorAll('li').length, text: s?.textContent.includes('Je Praha v Česku?') };
        if (puvodni === null) localStorage.removeItem('globus-nahlasene'); else localStorage.setItem('globus-nahlasene', puvodni);
        return r;
      });
      ocekavej(nahlaseni.bez && nahlaseni.polozek === 1 && nahlaseni.text, `nahlášení špatné otázky (${JSON.stringify(nahlaseni)})`);
      // Výsledek kvízu jako obrázek: 900 × 500 se zlatým rámečkem.
      const obrVysl = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/kvizy3.js?v=${v}`);
        const c = m.obrazekVysledku('🏅 Sportovní kvíz', 3, 10, 10);
        return [c.width, c.height, [...c.getContext('2d').getImageData(18, 250, 1, 1).data].slice(0, 3).join(',')];
      });
      ocekavej(obrVysl[0] === 900 && obrVysl[1] === 500 && obrVysl[2] === '255,207,90', `výsledek kvízu jako obrázek (${JSON.stringify(obrVysl)})`);
      // Odpověď hlasem: celé jméno (delší má přednost), klíčové slovo, překlep, rok; nesmysl nic nevybere.
      const hlasem = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const { najdiMoznost: n } = await import(`/assets/kvizy3.js?v=${v}`);
        const staty = ['Francie', 'Itálie', 'Španělsko', 'Německo'];
        return [n(['jizni sudan'], ['Súdán', 'Jižní Súdán', 'Keňa', 'Egypt']), n(['je to Francie'], staty), n(['fracie'], staty), n(['1930'], ['1918', '1930', '1945', '1993']),
          n(['panda'], ['🐼 panda velká', '🦘 klokan a pštros emu', '🐓 galský kohout', '🥝 kivi']), n(['pes'], staty)];
      });
      ocekavej(JSON.stringify(hlasem) === JSON.stringify(['Jižní Súdán', 'Francie', 'Francie', '1930', '🐼 panda velká', null]), `odpověď hlasem v rychlých kvízech (${JSON.stringify(hlasem)})`);
      // Denní cíl: po 10. otázce dne pochvala, po 9. ne (aktivita se pak vrátí).
      const cil = await page.evaluate(() => {
        const klic = 'globus-aktivita';
        const puvodni = localStorage.getItem(klic);
        const d = new Date();
        const dnes = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const nastav = (n) => { const a = JSON.parse(localStorage.getItem(klic) || '{}'); a[dnes] = { ...(a[dnes] || {}), otazky: n }; localStorage.setItem(klic, JSON.stringify(a)); return window.globus.denniCil(true); };
        const pochvala = () => /Dnešní cíl splněn/.test(document.getElementById('oznameni')?.textContent || '');
        const r = { devet: nastav(9) };
        r.pochvalaPoDevate = pochvala();
        r.deset = nastav(10);
        if (puvodni === null) localStorage.removeItem(klic); else localStorage.setItem(klic, puvodni);
        return r;
      });
      ocekavej(cil.devet === 9 && !cil.pochvalaPoDevate && cil.deset === 10, `denní cíl: počet otázek dne (${JSON.stringify(cil)})`);
      await cekejNa(page, 'pochvala za denní cíl', () => /Dnešní cíl splněn/.test(document.getElementById('oznameni')?.textContent || ''), null, 30_000);
      await page.evaluate(() => document.getElementById('oznameni')?.click());
      // Graf týdne v nastavení kvízu: 7 sloupců z aktivity (dnes 4 otázky, 3 správně).
      const graf = await page.evaluate(async () => {
        const klic = 'globus-aktivita';
        const puvodni = localStorage.getItem(klic);
        const d = new Date();
        const dnes = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        localStorage.setItem(klic, JSON.stringify({ [dnes]: { otazky: 4, spravne: 3 } }));
        window.globus.kviz.otevri();
        await new Promise((ok) => setTimeout(ok, 300));
        const g = document.querySelector('#kviz .kviz-tyden');
        const r = { sloupcu: g?.querySelectorAll('.kviz-tyden-den').length, text: g?.textContent || '' };
        window.globus.kviz.zavri();
        if (puvodni === null) localStorage.removeItem(klic); else localStorage.setItem(klic, puvodni);
        window.globus.denniCil();
        return r;
      });
      ocekavej(graf.sloupcu === 7 && /4 otázky, 75\s% správně/.test(graf.text), `graf týdne v kvízu (${JSON.stringify(graf)})`);
      // Pracovní list k výpravě: všechny zastávky první výpravy v HTML k tisku.
      const listVypravy = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/vypravy.js?v=${v}`);
        const vyp = m.VYPRAVY[0];
        const html = m.htmlListuVypravy(vyp);
        const d = await import(`/assets/denik.js?v=${v}`);
        const sQr = m.htmlListuVypravy(vyp, await d.qrOdkazu(`?vyprava=${vyp.id}`), 'Toník', '2. 12. 2026');
        return vyp.kroky.every((k) => html.includes(k.nadpis.replace(/&/g, '&amp;'))) && html.includes('Nakresli') && !html.includes('class="qr"') && /class="qr"><svg/.test(sQr) && /Jméno: Toník.*Datum: 2\. 12\. 2026/.test(sQr);
      });
      ocekavej(listVypravy, 'pracovní list k výpravě');
      // Nápověda a novinky (A028): každý klíč u položky vede na existující akci (jinak by chybělo „Vyzkoušet“).
      const napovedaBezAkce = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/napoveda.js?v=${v}`);
        return [...new Set(m.klicePolozek().filter((k) => typeof window.globus.akce[k] !== 'function'))];
      });
      ocekavej(!napovedaBezAkce.length, `nápověda: akce u položek existují (chybí: ${napovedaBezAkce.join(', ')})`);
      // Osvědčení o lekci: název lekce, hvězdy a jméno (výchozí „Dítě 1“ se nevypíše).
      const osvedceni = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/skola.js?v=${v}`);
        const l = m.LEKCE[0];
        const html = m.htmlOsvedceni(l, 2, 'Test <Tester>');
        return { nazev: html.includes(l.nazev), hvezdy: html.includes('★★☆'), jmeno: html.includes('Test &lt;Tester&gt;') };
      });
      ocekavej(Object.values(osvedceni).every(Boolean), `osvědčení o lekci (${JSON.stringify(osvedceni)})`);
      // Kraje s krajskými městy k doplnění: 13 měst (Středočeský kraj má úřad v Praze) – tečky s písmeny A–M a 13 řádků.
      const krajeMesta = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/tisk-kraje.js?v=${v}`);
        const [kraje, mesta] = await Promise.all(['cesko_kraje', 'cesko_mesta'].map((s) => fetch(`data/${s}.json?v=${v}`).then((r) => r.json())));
        const d = new DOMParser().parseFromString(m.htmlKraju(kraje.features, { mesta: mesta.features.filter((f) => ['kraj', 'hl'].includes(f.properties.typ)) }), 'text/html');
        return { tecky: d.querySelectorAll('svg circle').length, radky: d.querySelectorAll('.doplnit li').length, nadpis: d.querySelector('h1').textContent };
      });
      ocekavej(krajeMesta.tecky === 13 && krajeMesta.radky === 13 && /krajská města/.test(krajeMesta.nadpis), `kraje s krajskými městy k tisku (${JSON.stringify(krajeMesta)})`);
      // Co je nového: nahoře nejvýš 12 novinek, starší sbalené v <details>.
      const novinky = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/napoveda.js?v=${v}`);
        const el = document.createElement('div');
        m.vykresliNovinky(el, { zavri() {}, akce: window.globus.akce });
        const prvni = el.querySelector('.napoveda-telo > section');
        return { nahore: prvni?.querySelectorAll('li').length ?? prvni?.children.length, starsi: !!el.querySelector('details.novinky-starsi') };
      });
      ocekavej(novinky.nahore <= 13 && novinky.starsi, `Co je nového: jen nejnovější nahoře (${JSON.stringify(novinky)})`);
      // Kartičky nejvyšších hor: otázka na horu, po otočení jméno hory s výškou.
      const kartickyHor = await page.evaluate(async () => {
        const klic = 'globus-karticky-hory';
        const puvodni = localStorage.getItem(klic);
        await window.globus.akce.kartickyHory();
        const d = document.getElementById('karticky');
        const r = { nadpis: d.querySelector('h2').textContent, otazka: d.querySelector('.karticka-otazka')?.textContent || '' };
        [...d.querySelectorAll('button')].find((b) => /Otočit/.test(b.textContent))?.click();
        r.odpoved = d.querySelector('.karticka-odpoved')?.textContent || '';
        d.close();
        if (puvodni === null) localStorage.removeItem(klic); else localStorage.setItem(klic, puvodni);
        return r;
      });
      ocekavej(/nejvyšší hory/.test(kartickyHor.nadpis) && /Nejvyšší hora státu/.test(kartickyHor.otazka) && /\d\sm\)/.test(kartickyHor.odpoved), `kartičky hor (${JSON.stringify(kartickyHor)})`);
      // Kartičky z dat vrstev (K185–K187, K200): otázka, po otočení odpověď; i k vystřižení (s ikonou místo vlajky).
      const noveKarticky = await page.evaluate(async () => {
        const r = {};
        for (const [akce, klic] of [['kartickyZvirata', 'globus-karticky-zvirata'], ['kartickyVznik', 'globus-karticky-vznik'], ['kartickySpz', 'globus-karticky-spz'], ['kartickyMista', 'globus-karticky-mista']]) {
          const puvodni = localStorage.getItem(klic);
          await window.globus.akce[akce]();
          const d = document.getElementById('karticky');
          const x = { nadpis: d.querySelector('h2').textContent, otazka: d.querySelector('.karticka-otazka')?.textContent || '', kolik: d.querySelector('.nastroj-obsah .poznamka')?.textContent || '' };
          [...d.querySelectorAll('button')].find((b) => /Otočit/.test(b.textContent))?.click();
          x.odpoved = d.querySelector('.karticka-odpoved')?.textContent || '';
          d.close();
          if (puvodni === null) localStorage.removeItem(klic); else localStorage.setItem(klic, puvodni);
          r[akce] = x;
        }
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/karticky.js?v=${v}`);
        const tisk = m.htmlTiskuKarticek({}, 'spz', 12, [{ id: 'Benešov', ikona: '🚗', otazka: 'Ze kterého okresu bylo auto se starou SPZ BN?', odpoved: 'okres Benešov' }]);
        r.tisk = /<span class="i">🚗<\/span>/.test(tisk) && /okres Benešov/.test(tisk);
        return r;
      });
      ocekavej(/Kde žije/.test(noveKarticky.kartickyZvirata.otazka) && noveKarticky.kartickyZvirata.odpoved.length > 3
        && /samostatný stát/.test(noveKarticky.kartickyVznik.otazka) && /^\d{4}$/.test(noveKarticky.kartickyVznik.odpoved)
        && /starou SPZ [A-Z]{2}/.test(noveKarticky.kartickySpz.otazka) && /^okres /.test(noveKarticky.kartickySpz.odpoved)
        && /kde to je\?/.test(noveKarticky.kartickyMista.otazka) && noveKarticky.kartickyMista.odpoved.length > 2
        && Object.values(noveKarticky).filter((x) => x.kolik).every((x) => /Kartička 1 z\s10/.test(x.kolik)) && noveKarticky.tisk, `kartičky z vrstev (${JSON.stringify(noveKarticky)})`);
      // Kartičky k vystřižení: 12 kartiček s otázkou a odpovědí, u vlajek obrázek vlajky.
      const tiskKarticek = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/karticky.js?v=${v}`);
        const info = window.globus.kviz.api.info();
        const mesta = m.htmlTiskuKarticek(info, 'mesta');
        const vlajky = m.htmlTiskuKarticek(info, 'vlajky');
        return { mesta: (mesta.match(/<div class="k">/g) || []).length, otazka: /Hlavní město státu/.test(mesta), vlajky: /<img src="data\/vlajky\//.test(vlajky) && /Čí je tahle vlajka/.test(vlajky) };
      });
      ocekavej(tiskKarticek.mesta === 12 && tiskKarticek.otazka && tiskKarticek.vlajky, `kartičky k vystřižení (${JSON.stringify(tiskKarticek)})`);
      // Odpočet: seřazený od nejbližšího, Štědrý den je v něm a nikdy v minulosti.
      const odpocet = await page.evaluate(async () => {
        await window.globus.akce.odpocet();
        const u = window.globus.posledniOdpocet || [];
        const r = { pocet: u.length, serazeno: u.every((x, i) => i === 0 || u[i - 1].dni <= x.dni), vanoce: u.some((x) => x.nazev === 'Štědrý den' && x.dni >= 0 && x.dni <= 365),
          okno: !!document.querySelector('dialog#odpocet[open] .odpocet-seznam li') };
        document.getElementById('odpocet')?.close();
        return r;
      });
      ocekavej(odpocet.pocet >= 9 && odpocet.serazeno && odpocet.vanoce && odpocet.okno, `odpočet do svátků (${JSON.stringify(odpocet)})`);
      // Pověst v kartě hradu (Trosky – Panna a Baba).
      await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const d = await (await fetch(`data/hrady.json?v=${v}`)).json();
        const f = d.features.find((x) => x.properties.n === 'Trosky');
        window.globus.ukazHrad(f.properties, f.geometry.coordinates);
      });
      await cekejNa(page, 'pověst v kartě hradu', () => /Panna a\snižší Baba/.test(document.querySelector('#info:not([hidden]) .hrad-povest')?.textContent || ''), null, 15_000);
      await page.evaluate(() => document.querySelector('#info .info-ovladani .zavrit')?.click());
      // Bingo k tisku: 6 karet po 16 vlajkách a list pro vyvolávače.
      const bingoTisk = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/kvizy3.js?v=${v}`);
        const d = new DOMParser().parseFromString(m.htmlBinga(window.globus.kviz.api.info()), 'text/html');
        return { karty: d.querySelectorAll('.karta').length, pole: d.querySelectorAll('.karta .pole img').length, seznam: d.querySelectorAll('.vyvolavac li').length };
      });
      ocekavej(bingoTisk.karty === 6 && bingoTisk.pole === 96 && bingoTisk.seznam === 30, `bingo k tisku (${JSON.stringify(bingoTisk)})`);
      // Bingo pro třídu (J047): 24 karet s hlavními městy jen z Evropy; list pro vyvolávače se státem a jeho městem.
      const bingoTrida = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/kvizy3.js?v=${v}`);
        const info = window.globus.kviz.api.info();
        const d = new DOMParser().parseFromString(m.htmlBinga(info, 24, { druh: 'mesta', oblast: 'evropa' }), 'text/html');
        const evropska = new Set(Object.values(info).filter((s) => s.stat && s.kont === 'evropa').flatMap((s) => s.mesta || []));
        const mesta = [...d.querySelectorAll('.karta .pole.text')].map((x) => x.textContent);
        return { karty: d.querySelectorAll('.karta').length, pole: mesta.length, mimo: mesta.filter((x) => !evropska.has(x)).slice(0, 3),
          seznam: d.querySelectorAll('.vyvolavac li').length, praha: /Česko – Praha/.test(d.querySelector('.vyvolavac')?.textContent.replace(/\s+/g, ' ') || '') || !mesta.includes('Praha'),
          nadpis: d.querySelector('h1')?.textContent };
      });
      ocekavej(bingoTrida.karty === 24 && bingoTrida.pole === 384 && !bingoTrida.mimo.length && bingoTrida.seznam === 30 && bingoTrida.praha && /hlavních měst/.test(bingoTrida.nadpis || ''),
        `bingo pro třídu (${JSON.stringify(bingoTrida)})`);
      // Náhled první karty binga (K248): vytiskne se přesně karta z náhledu.
      const bingoNahled = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/kvizy3.js?v=${v}`);
        const info = window.globus.kviz.api.info();
        const sada = m.pripravBingo(info, 12, { druh: 'mesta', oblast: 'evropa' });
        const d = new DOMParser().parseFromString(m.htmlBinga(info, 12, {}, sada), 'text/html');
        const prvni = [...d.querySelectorAll('.karta')][0];
        return { karet: sada.karty.length, poli: sada.karty[0].length, stejne: [...prvni.querySelectorAll('.pole')].map((x) => x.textContent).join('|') === sada.karty[0].map((id) => info[id].mesta[0]).join('|'),
          karty: d.querySelectorAll('.karta').length };
      });
      ocekavej(bingoNahled.karet === 12 && bingoNahled.poli === 16 && bingoNahled.stejne && bingoNahled.karty === 12, `bingo: náhled karty a tisk stejné sady (${JSON.stringify(bingoNahled)})`);
      // Řeky Česka k popisu: 12 řek s čísly, 12 řádků, banka slov i řešení.
      const rekyTisk = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/tisk-kraje.js?v=${v}`);
        const [kraje, reky] = await Promise.all(['cesko_kraje', 'cesko_reky'].map(async (f) => (await fetch(`data/${f}.json?v=${v}`)).json()));
        const d = new DOMParser().parseFromString(m.htmlRek(kraje.features, reky.features), 'text/html');
        return { reky: d.querySelectorAll('svg path[stroke="#1c7ed6"]').length, cisla: d.querySelectorAll('svg circle').length, radky: d.querySelectorAll('ol li').length,
          banka: /Vltava/.test(d.querySelector('.banka')?.textContent || ''), reseni: /1\. Labe/.test(d.querySelector('.reseni')?.textContent || '') };
      });
      ocekavej(rekyTisk.reky === 12 && rekyTisk.cisla === 12 && rekyTisk.radky === 12 && rekyTisk.banka && rekyTisk.reseni, `řeky Česka k popisu (${JSON.stringify(rekyTisk)})`);
      const pohoriTisk = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/tisk-kraje.js?v=${v}`);
        const [kraje, pohori] = await Promise.all(['cesko_kraje', 'cesko_pohori'].map(async (f) => (await fetch(`data/${f}.json?v=${v}`)).json()));
        const d = new DOMParser().parseFromString(m.htmlPohori(kraje.features, pohori.features), 'text/html');
        return { hrbety: d.querySelectorAll('svg path[stroke="#a0522d"]').length, cisla: d.querySelectorAll('svg circle').length, reseni: /1\. Krkonoše/.test(d.querySelector('.reseni')?.textContent || '') };
      });
      ocekavej(pohoriTisk.hrbety === 12 && pohoriTisk.cisla >= 12 && pohoriTisk.reseni, `pohoří Česka k popisu (${JSON.stringify(pohoriTisk)})`);
      // Mapa pokladu: síť 10 × 12 se souřadnicemi a kompasová růžice.
      const poklad = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/tisk-kraje.js?v=${v}`);
        const d = new DOMParser().parseFromString(m.htmlMapyPokladu(), 'text/html');
        return { policka: d.querySelectorAll('.sit td').length, ruzice: !!d.querySelector('svg.ruzice'), akce: typeof window.globus.akce.tiskMapyPokladu };
      });
      ocekavej(poklad.policka === 120 && poklad.ruzice && poklad.akce === 'function', `mapa pokladu (${JSON.stringify(poklad)})`);
      // Kostka se světadíly (J044): šest stěn, sedm chlopní, řezat jen po obvodu (7 plných hran), ohyby čárkovaně.
      const kostka = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/tisk-kraje.js?v=${v}`);
        const d = new DOMParser().parseFromString(m.htmlKostkySvetadilu(), 'text/html');
        const text = d.querySelector('svg')?.textContent || '';
        return { steny: d.querySelectorAll('.stena').length, chlopne: d.querySelectorAll('.chlopen').length, rez: d.querySelectorAll('line.rez').length,
          ohyb: d.querySelectorAll('line.ohyb').length, nazvy: ['Evropa', 'Asie', 'Afrika', 'Severní', 'Jižní Amerika', 'Austrálie'].every((n) => text.includes(n)),
          akce: typeof window.globus.akce.tiskKostky };
      });
      // Závod po Evropě (J045): 24 měst na okruhu z Prahy a zpět, zvláštní políčka, pravidla a řešení se státy.
      const zavod = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/tisk-kraje.js?v=${v}`);
        const [st, me, info] = await Promise.all(['staty_hruby.json', 'mesta.json', 'staty_info.json'].map((f) => fetch(`data/${f}?v=${v}`).then((r) => r.json())));
        const d = new DOMParser().parseFromString(m.htmlZavoduEvropou(st, me, info), 'text/html');
        return { pole: d.querySelectorAll('.pole').length, zvlastni: d.querySelectorAll('.pole.zvlastni').length, okruh: !!d.querySelector('polyline.okruh'),
          praha: /Praha/.test(d.querySelector('.pole .mesto')?.textContent || ''), reseni: /Vídeň – Rakousko/.test(d.querySelector('.reseni')?.textContent || ''),
          zeme: (d.querySelector('path.zeme')?.getAttribute('d') || '').length > 5000, akce: typeof window.globus.akce.tiskZavodu };
      });
      ocekavej(zavod.pole === 24 && zavod.zvlastni === 8 && zavod.okruh && zavod.praha && zavod.reseni && zavod.zeme && zavod.akce === 'function', `závod po Evropě k tisku (${JSON.stringify(zavod)})`);
      // Plakát Sluneční soustava (J039): osm planet v pořadí od Slunce, Saturn s prstencem, fakt u každé planety.
      const plakat = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/tisk-kraje.js?v=${v}`);
        const d = new DOMParser().parseFromString(m.htmlPlakatuSoustavy(), 'text/html');
        return { planety: [...d.querySelectorAll('.planeta .nazev')].map((x) => x.textContent).join(','), prstenec: d.querySelectorAll('.planeta ellipse').length,
          fakta: d.querySelectorAll('li').length, akce: typeof window.globus.akce.tiskPlakatuSoustavy };
      });
      // Časová osa dějin Česka (J040): události po sobě (roky rostou), tři období, 1918 i 1993.
      const osaCeska = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/tisk-kraje.js?v=${v}`);
        const d = new DOMParser().parseFromString(m.htmlCasoveOsyCeska(), 'text/html');
        const roky = [...d.querySelectorAll('li .rok')].map((x) => Number(x.textContent.replace('asi ', '')));
        return { pocet: roky.length, rostou: roky.every((r, i) => !i || r > roky[i - 1]), obdobi: new Set([...d.querySelectorAll('li')].map((x) => x.className)).size,
          klicove: [1918, 1993, 2004].every((r) => roky.includes(r)), akce: typeof window.globus.akce.tiskOsyCeska };
      });
      ocekavej(osaCeska.pocet >= 25 && osaCeska.rostou && osaCeska.obdobi === 3 && osaCeska.klicove && osaCeska.akce === 'function', `časová osa dějin Česka (${JSON.stringify(osaCeska)})`);
      ocekavej(plakat.planety === 'Merkur,Venuše,Země,Mars,Jupiter,Saturn,Uran,Neptun' && plakat.prstenec === 1 && plakat.fakta === 8 && plakat.akce === 'function',
        `plakát Sluneční soustava (${JSON.stringify(plakat)})`);
      ocekavej(kostka.steny === 6 && kostka.chlopne === 7 && kostka.rez === 7 && kostka.ohyb === 12 && kostka.nazvy && kostka.akce === 'function',
        `kostka se světadíly (${JSON.stringify(kostka)})`);
      // Zeměpisná procházka: deset úkolů se čtverečkem na odškrtnutí.
      const prochazka = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/tisk-kraje.js?v=${v}`);
        const d = new DOMParser().parseFromString(m.htmlProchazky(), 'text/html');
        return { ukoly: d.querySelectorAll('.ukol .ctverec').length, sever: /Najdi sever podle Slunce/.test(d.body.textContent), akce: typeof window.globus.akce.tiskProchazky };
      });
      ocekavej(prochazka.ukoly === 10 && prochazka.sever && prochazka.akce === 'function', `zeměpisná procházka (${JSON.stringify(prochazka)})`);
      // Domino vlajek: 14 kostek, každá vlajka patří ke jménu na jiné kostce (uzavřený kruh).
      const domino = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/kvizy3.js?v=${v}`);
        const d = new DOMParser().parseFromString(m.htmlDomina(window.globus.kviz.api.info()), 'text/html');
        const kostky = [...d.querySelectorAll('.d')].map((k) => [k.querySelector('.n').dataset.a, k.querySelector('.v').dataset.b]);
        const jmena = new Set(kostky.map(([a]) => a));
        return { pocet: kostky.length, kruh: kostky.every(([a, b]) => a !== b && jmena.has(b)) && new Set(kostky.map(([, b]) => b)).size === kostky.length, obrazky: d.querySelectorAll('.v img').length };
      });
      ocekavej(domino.pocet === 14 && domino.kruh && domino.obrazky === 14, `domino vlajek (${JSON.stringify(domino)})`);
      // Dřívější jméno v kartě státu (Srí Lanka – Cejlon).
      await page.evaluate(() => window.globus.ukazStat('LKA'));
      await cekejNa(page, 'dřívější jméno v kartě', () => /Dřívější jméno\s*Cejlon/.test([...document.querySelectorAll('#info:not([hidden]) .fakta')].map((d) => d.textContent).join(' ')), null, 15_000);
      await cekejNa(page, 'oznámení pro čtečku', () => /Otevřena karta: Srí Lanka/.test(document.getElementById('ohlas')?.textContent || ''), null, 10_000);
      ocekavej(await page.evaluate(() => /\d\u00a0km²/.test(document.querySelector('#info .fakta')?.textContent || '')), 'rozloha: číslo a km² s pevnou mezerou');
      // Jazyk (C043): stránka je česky a cizí pozdrav v kartě má svůj jazyk (Francie – francouzsky), anglický název lang="en".
      await page.evaluate(() => window.globus.ukazStat('FRA'));
      await cekejNa(page, 'pozdrav s jazykem v kartě', () => !!document.querySelector('#info:not([hidden]) .pozdrav-text[lang^="fr"]'), null, 15_000);
      ocekavej(await page.evaluate(() => document.documentElement.lang === 'cs' && [...document.querySelectorAll('#info .pozdrav-text')].every((x) => x.lang)), 'jazyk stránky a cizích slov');
      // Zásuvka v kartě: ve Francii jako u nás, ve Spojeném království britská s redukcí.
      const odstavce = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const hl = await import(`/assets/hlas.js?v=${v}`);
        const p = document.querySelector('#info .srovnani');
        return { vlajka: !!document.querySelector('#info .vlajka-zajimavost .tlacitko-hlas'), srovnani: !!p?.querySelector('.tlacitko-hlas'),
          text: p ? hl.textPrvku(p) : '' };
      });
      ocekavej(odstavce.srovnani && !/🔊/.test(odstavce.text) && odstavce.text.length > 10, `🔊 u odstavců karty (${JSON.stringify(odstavce)})`);
      ocekavej(await page.evaluate(() => /Zásuvka.*jako u\snás/.test([...document.querySelectorAll('#info .fakta')].map((d) => d.textContent).join(' '))
        && document.querySelectorAll('#info .zasuvka-obrazek circle.zasuvka-dira').length === 2), 'zásuvka v kartě Francie (s obrázkem)');
      await page.evaluate(() => window.globus.ukazStat('GBR'));
      await cekejNa(page, 'zásuvka britská s obrázkem', () => /britská/.test([...document.querySelectorAll('#info:not([hidden]) .fakta')].map((d) => d.textContent).join(' '))
        && document.querySelectorAll('#info:not([hidden]) .zasuvka-obrazek rect.zasuvka-dira').length === 3, null, 15_000);
      // Zvláštní hlavní města (A069): pod hlavním městem krátká vysvětlivka.
      for (const [id, vzor] of [['NLD', 'Haag'], ['AUS', 'Sydney'], ['NRU', 'úředně hlavní město nemá']]) {
        await page.evaluate((x) => window.globus.ukazStat(x), id);
        await cekejNa(page, `poznámka k hlavnímu městu ${id}`, (v) => (document.querySelector('#info:not([hidden]) .hlavni-poznamka')?.textContent || '').includes(v), vzor, 15_000);
      }
      // Hymna v kartě: jméno a autoři (Česko – Kde domov můj, Škroup a Tyl).
      await page.evaluate(() => window.globus.ukazStat('CZE'));
      await cekejNa(page, 'autoři hymny v kartě', () => /Škroup/.test(document.querySelector('#info:not([hidden]) .hymna-autor')?.textContent || '')
        && /Kde domov můj/.test(document.querySelector('#info .hymna')?.textContent || ''), null, 15_000);
      await page.evaluate(() => window.globus.ukazStat('LKA'));
      await cekejNa(page, 'karta Srí Lanky znovu', () => /Srí Lanka/.test(document.querySelector('#info:not([hidden]) .info-hlava')?.textContent || ''), null, 15_000);
      // Nejvyšší hora v kartě je odkaz na glóbus (Srí Lanka – Pidurutalagala).
      await cekejNa(page, 'nejvyšší hora jako odkaz', () => !!document.querySelector('#info .fakta .hora-na-mape'), null, 15_000);
      // Při rolování karty se nahoře ukáže název státu s vlajkou.
      // (Posun při každém pokusu – karta se ještě může dokreslovat; pozorovatel na pomalé grafice v CI hlásí se zpožděním.)
      await cekejNa(page, 'název v pruhu karty při rolování', () => {
        const i = document.getElementById('info');
        if (i.scrollTop < i.scrollHeight - i.clientHeight - 2) i.scrollTop = i.scrollHeight;
        const p = document.querySelector('#info .karta-pruh-nazev');
        return p?.classList.contains('ukaz') && /Srí Lanka/.test(p.textContent) && !!p.querySelector('img');
      }, null, 25_000);
      // ▾ schová kartu na nadpis (údaje zmizí), klepnutí na nadpis ji zase ukáže.
      const sbaleni = await page.evaluate(() => {
        const i = document.getElementById('info');
        const pred = i.getBoundingClientRect().height;
        i.querySelector('.karta-sbalit').click();
        const r = { sbaleno: i.classList.contains('sbaleny'), skryto: i.querySelector('.fakta')?.offsetParent === null, mensi: i.getBoundingClientRect().height < pred - 50 };
        i.querySelector('.info-hlava .nadtitul').click();
        r.rozbaleno = !i.classList.contains('sbaleny') && i.querySelector('.fakta')?.offsetParent !== null;
        return r;
      });
      ocekavej(Object.values(sbaleni).every(Boolean), `schování karty na nadpis (${JSON.stringify(sbaleni)})`);
      // Odkud jsou údaje (G085): sbalený blok se zdroji – Wikidata s odkazem na položku státu, Natural Earth.
      const zdroje = await page.evaluate(() => {
        const d = document.querySelector('#info .zdroje-karty');
        return { sbaleno: d && !d.open, wikidata: /^https:\/\/www\.wikidata\.org\/wiki\/Q\d+$/.test(d?.querySelector('a[href*="wikidata"]')?.href || ''), ne: !!d?.querySelector('a[href*="naturalearthdata"]') };
      });
      ocekavej(Object.values(zdroje).every(Boolean), `karta státu: odkud jsou údaje (${JSON.stringify(zdroje)})`);
      // Táhnutí karty (B003): prstem dolů po nadpisu se karta sbalí, nahoru se zase rozbalí; vodorovný tah nic nedělá.
      const tah = await page.evaluate(() => {
        const i = document.getElementById('info');
        i.scrollTop = 0;
        const el = i.querySelector('.info-hlava');
        const r = el.getBoundingClientRect();
        const tahni = (x0, y0, x1, y1) => {
          const t0 = new Touch({ identifier: 7, target: el, clientX: x0, clientY: y0 });
          const t1 = new Touch({ identifier: 7, target: el, clientX: x1, clientY: y1 });
          el.dispatchEvent(new TouchEvent('touchstart', { touches: [t0], targetTouches: [t0], changedTouches: [t0], bubbles: true }));
          el.dispatchEvent(new TouchEvent('touchmove', { touches: [t1], targetTouches: [t1], changedTouches: [t1], bubbles: true }));
          el.dispatchEvent(new TouchEvent('touchend', { touches: [], targetTouches: [], changedTouches: [t1], bubbles: true }));
        };
        const x = r.left + 40;
        tahni(x, r.top + 10, x + 140, r.top + 80);
        const vodorovne = !i.classList.contains('sbaleny');
        tahni(x, r.top + 10, x + 4, r.top + 110);
        const dolu = i.classList.contains('sbaleny');
        tahni(x, r.top + 110, x - 4, r.top + 10);
        return { vodorovne, dolu, nahoru: !i.classList.contains('sbaleny') };
      });
      ocekavej(Object.values(tah).every(Boolean), `táhnutí karty prstem (${JSON.stringify(tah)})`);
      // Zavření okna tahem dolů (B030): Objevuj se tahem za hlavičku zavře, okno, které zakazuje Esc, zůstane.
      const tahOkna = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const tahni = (el, dy) => {
          const r = el.getBoundingClientRect();
          const [x, y] = [r.left + 30, r.top + 10];
          const t0 = new Touch({ identifier: 9, target: el, clientX: x, clientY: y });
          const t1 = new Touch({ identifier: 9, target: el, clientX: x + 5, clientY: y + dy });
          el.dispatchEvent(new TouchEvent('touchstart', { touches: [t0], targetTouches: [t0], changedTouches: [t0], bubbles: true }));
          el.dispatchEvent(new TouchEvent('touchend', { touches: [], targetTouches: [], changedTouches: [t1], bubbles: true }));
        };
        for (const d of document.querySelectorAll('dialog[open]')) d.close();
        window.globus.akce.napoveda();
        for (let i = 0; i < 40 && !document.querySelector('dialog#napoveda[open] .dialog-hlava'); i += 1) await cekej(100);
        const hlava = document.querySelector('dialog#napoveda[open] .dialog-hlava');
        tahni(hlava, 40);
        const kratkyNechal = document.getElementById('napoveda').open;
        tahni(hlava, 160);
        const zavreno = !document.getElementById('napoveda').open;
        const zakaz = document.createElement('dialog');
        zakaz.className = 'dialog';
        zakaz.innerHTML = '<div class="dialog-hlava"><h2>Test</h2></div>';
        zakaz.addEventListener('cancel', (e) => e.preventDefault());
        document.body.append(zakaz);
        zakaz.showModal();
        tahni(zakaz.querySelector('.dialog-hlava'), 160);
        const zakazOtevreny = zakaz.open;
        zakaz.close();
        zakaz.remove();
        return { kratkyNechal, zavreno, zakazOtevreny };
      });
      ocekavej(Object.values(tahOkna).every(Boolean), `zavření okna tahem dolů (${JSON.stringify(tahOkna)})`);
      await page.evaluate(() => window.globus.ukazStat('ISL'));
      await cekejNa(page, 'co znamená jméno v kartě', () => /Co znamená jméno\s*🔤 ledová země/.test([...document.querySelectorAll('#info:not([hidden]) .fakta')].map((d) => d.textContent).join(' '))
        && !/Dřívější jméno/.test([...document.querySelectorAll('#info .fakta')].map((d) => d.textContent).join(' ')), null, 15_000);
      await cekejNa(page, 'slavná osobnost v kartě Islandu se neukáže', () => ![...document.querySelectorAll('#info .fakta')].map((d) => d.textContent).join(' ').includes('Slavná osobnost'), null, 10_000);
      await cekejNa(page, 'kurz islandské koruny v kartě', () => /islandská koruna: 100 ≈ [\d,]+ Kč/.test([...document.querySelectorAll('#info:not([hidden]) .fakta')].map((d) => d.textContent).join(' ')), null, 15_000);
      // Razítko „buch“: otiskne se s vlajkou a jménem a samo zmizí.
      const buch = await page.evaluate(async () => {
        const el = window.globus.razitkoBuch('JPN');
        const r = { je: !!document.querySelector('.razitko-buch img'), jmeno: el?.textContent || '' };
        await new Promise((ok) => setTimeout(ok, 2200));
        r.pryc = !document.querySelector('.razitko-buch');
        return r;
      });
      ocekavej(buch.je && /Japonsko/.test(buch.jmeno) && buch.pryc, `razítko buch (${JSON.stringify(buch)})`);
      // Karta světové řeky: přes které státy teče (Dunaj – 10 států).
      await page.evaluate(() => window.globus.ukazMistoKarta({ name: 'Dunaj', vrstva: 'reka', wiki: 'Dunaj' }, [19, 47.5]));
      await cekejNa(page, 'státy na Dunaji v kartě řeky', () => /Dunaj teče přes 10 států: Německo/.test(document.querySelector('#info:not([hidden]) .reka-staty')?.textContent || ''), null, 15_000);
      // Slavná osobnost v kartě Rakouska.
      await page.evaluate(() => window.globus.ukazStat('AUT'));
      await cekejNa(page, 'slavná osobnost v kartě', () => /Slavná osobnost\s*⭐ Wolfgang Amadeus Mozart/.test([...document.querySelectorAll('#info:not([hidden]) .fakta')].map((d) => d.textContent).join(' ')), null, 15_000);
      await cekejNa(page, 'symbol v kartě', () => /Symbol\s*🦅 orel ve státním znaku/.test([...document.querySelectorAll('#info:not([hidden]) .fakta')].map((d) => d.textContent).join(' ')), null, 15_000);
      await cekejNa(page, 'sport v kartě', () => /Ve sportu\s*⛷️ sjezdové lyžování/.test([...document.querySelectorAll('#info:not([hidden]) .fakta')].map((d) => d.textContent).join(' ')), null, 15_000);
      await cekejNa(page, 'Věděl jsi? v kartě', () => /Věděl jsi\?\s*💡 Ve Vídni je nejstarší zoo/.test([...document.querySelectorAll('#info:not([hidden]) .fakta')].map((d) => d.textContent).join(' ')), null, 15_000);
      // Krátká historie (G023): v kartě Rakouska řádek o Habsburcích; každý stát světa má aspoň tři věty.
      await cekejNa(page, 'krátká historie v kartě', () => /Krátká historie\s*Rakousku přes 600\slet vládl rod Habsburků/.test([...document.querySelectorAll('#info:not([hidden]) .fakta')].map((d) => d.textContent).join(' ')), null, 15_000);
      const historieStatu = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const { HISTORIE_STATU } = await import(`/assets/historie-statu.js?v=${v}`);
        const info = await fetch(`data/staty_info.json?v=${v}`).then((r) => r.json());
        const staty = Object.entries(info).filter(([, s]) => s.stat).map(([k]) => k);
        return { staty: staty.length, bez: staty.filter((k) => !HISTORIE_STATU[k]), kratke: Object.keys(HISTORIE_STATU).filter((k) => (HISTORIE_STATU[k].match(/[.!?](\s|$)/g) || []).length < 3) };
      });
      ocekavej(historieStatu.staty >= 190 && !historieStatu.bez.length && !historieStatu.kratke.length, `krátká historie států (${JSON.stringify(historieStatu)})`);
      await page.evaluate(() => document.querySelector('#info .info-ovladani .zavrit')?.click());
      // Výška Slunce: v poledne UTC na rovníku v nultém poledníku v březnu skoro 90°, o půlnoci pod obzorem.
      const slunce = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/kvizy3.js?v=${v}`);
        return [m.vyskaSlunce([0, 0], new Date(Date.UTC(2026, 2, 21, 12))), m.vyskaSlunce([0, 0], new Date(Date.UTC(2026, 2, 21, 0)))];
      });
      ocekavej(slunce[0] > 85 && slunce[1] < -85, `výška Slunce (${slunce.map((x) => Math.round(x)).join(', ')})`);
      // Čtení času nahlas: „15:30“ jako hodiny a minuty; poměr měřítka a skóre zůstanou.
      const casy = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/hlas.js?v=${v}`);
        return ['V Tokiu je 15:30.', 'Slunce vyjde v 6:02.', 'Je 1:00.', 'Měřítko 1:50 000', 'Skóre 3:2'].map((x) => m.proRec(x))
          .concat(m.proRec('Víno z Bordeaux, letěli jsme do New Yorku a pak do Chile; rwandská gorila, Mount Everest, Mountain, Nicea, K25.'))
          .concat(m.vyslovCizi('Gejzír Strokkur, Willendorfská venuše, Weddellovo moře, píchoš Woodův, jeskyně Son Doong, vesnice Ganvié, Moraine Lake, Thwaitesův ledovec, Vlhké tropy Queenslandu.'));
      });
      // Referát o státě: vlajka a údaje (hlavní město, sousedé) + místa na poznámky.
      await page.evaluate(() => window.globus.ukazStat?.('FRA'));
      await page.waitForSelector('#info:not([hidden]) .karta-referat', { state: 'attached', timeout: 30_000 });
      await page.evaluate(() => document.querySelector('#info .karta-referat').click());
      await cekejNa(page, 'referát o státě k tisku', () => {
        const d = window.globus.posledniTiskReferatu?.contentDocument;
        return /Francie/.test(d?.querySelector('h1')?.textContent || '') && /Paříž/.test(d?.querySelector('table')?.textContent || '') && d.querySelectorAll('.pole').length === 3;
      }, null, 15_000);
      await page.evaluate(() => { window.globus.posledniTiskReferatu.remove(); document.querySelector('#info .info-ovladani .zavrit')?.click(); });
      // Glóbus k vystřižení (J043): 12 dílků s obrysem, státy uvnitř, žádné rozbité souřadnice, stránka pod 3 MB.
      const glob = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/tisk-glob.js?v=${v}`);
        const html = await m.htmlVystrihovanky();
        const d = new DOMParser().parseFromString(html, 'text/html');
        // Žádný stát po přípravě větší než polokoule (jinak by přebarvil celý dílek) – Antarktida je malá.
        const svet = m.pripravSvet(await fetch('/data/staty_hruby.json').then((r) => r.json()), window.d3);
        const dily = [...d.querySelectorAll('g.staty')];
        return {
          dilku: d.querySelectorAll('clipPath').length, obrysu: d.querySelectorAll('path.obrys').length, statu: d.querySelectorAll('g.staty path').length,
          rozbite: /NaN|Infinity/.test(html), kB: Math.round(html.length / 1024),
          velke: svet.features.filter((f) => window.d3.geoArea(f) > 2 * Math.PI).map((f) => f.properties.id),
          afrika: ['NGA', 'COD', 'EGY'].every((id) => dily[6]?.querySelector(`path[data-id="${id}"]`)), cesko: !!dily[6]?.querySelector('path[data-id="CZE"]'),
        };
      });
      ocekavej(glob.dilku === 12 && glob.obrysu === 12 && glob.statu > 250 && !glob.rozbite && glob.kB < 3000 && !glob.velke.length && glob.afrika && glob.cesko,
        `glóbus k vystřižení (${JSON.stringify(glob)})`);
      // Předškoláci (C082): v Objevuj jen dlaždice pro nejmenší (všechny existují), tlačítkem „Ukázat všechno“ celá nabídka.
      const malym = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const { PRO_PREDSKOLAKY, OBJEVUJ } = await import(`/assets/objevuj.js?v=${v}`);
        const klice = new Set(OBJEVUJ.flatMap((s) => s.polozky.map((p) => p[3])));
        const r = { neexistuje: [...PRO_PREDSKOLAKY].filter((k) => !klice.has(k)) };
        for (const d of document.querySelectorAll('dialog[open]')) d.close();
        document.body.classList.add('predskolak');
        const o = window.globus.ovladani;
        const vsechny = () => {
          const k = new Set();
          for (const domov of ['objevuj', 'hraj', 'moje']) {
            o.otevri(domov, { fokus: false });
            for (let i = 0; i < 20 && o.stranka !== domov; i++) o.zpet();
            for (const s of [...document.querySelectorAll('#list-telo .list-karta[data-stranka^="skupina:"]')].map((b) => b.dataset.stranka)) {
              document.querySelector(`#list-telo .list-karta[data-stranka="${s}"]`).click();
              for (let i = 0, t; i < 20 && (t = document.querySelector('#list-telo .list-vsechny')); i++) t.click(); // sbalená témata Kvízů
              for (const b of document.querySelectorAll('#list-telo .list-dlazdice[data-klic]')) k.add(b.dataset.klic);
              o.zpet();
            }
          }
          return k;
        };
        const male = [...vsechny()];
        r.malych = male.length;
        r.mimo = male.filter((k) => !PRO_PREDSKOLAKY.has(k));
        r.velke = !!document.querySelector('#list-telo .list-dlazdice') && getComputedStyle(document.querySelector('#list-telo .list-dlazdice')).minHeight;
        document.querySelector('#list-telo .objevuj-vse')?.click();
        r.vse = vsechny().size;
        document.querySelector('#list-telo .objevuj-vse')?.click();
        r.zpet = vsechny().size;
        document.body.classList.remove('predskolak');
        o.zavri();
        return r;
      });
      ocekavej(!malym.neexistuje.length && malym.malych >= 25 && !malym.mimo.length && malym.vse > 250 && malym.zpet === malym.malych, `Objevuj pro předškoláky (${JSON.stringify(malym)})`);
      // Losování státu pro referát (J096): jen z vybraného světadílu a bez opakování; z výsledku referát k tisku
      // s kontrolou „v referátu mám“ a hvězdičkovým hodnocením (J098).
      const los = await page.evaluate(async () => {
        const cekej = (ms) => new Promise((ok) => setTimeout(ok, ms));
        window.globus.akce.losovaniReferat();
        for (let i = 0; i < 100 && !document.querySelector('#losovani[open] .losovani-losuj'); i += 1) await cekej(100);
        document.querySelector('#losovani .losovani-svetadil[data-kont="afrika"]')?.click();
        const vylosovano = [];
        for (let k = 0; k < 4; k += 1) {
          document.querySelector('#losovani .losovani-losuj').click();
          for (let i = 0; i < 60 && !document.querySelector('#losovani .losovani-vysledek[data-id]'); i += 1) await cekej(50);
          const v = document.querySelector('#losovani .losovani-vysledek');
          vylosovano.push(`${v?.dataset.id}:${v?.dataset.kont}`);
        }
        const r = { vylosovano, historie: document.querySelector('#losovani .losovani-historie')?.textContent || '' };
        window.globus.posledniTiskReferatu = null;
        document.querySelector('#losovani .losovani-referat')?.click();
        for (let i = 0; i < 100 && !window.globus.posledniTiskReferatu?.contentDocument?.querySelector('.hodnoceni'); i += 1) await cekej(100);
        const d = window.globus.posledniTiskReferatu?.contentDocument;
        r.nadpis = d?.querySelector('h1')?.textContent || '';
        r.kontrola = d?.querySelectorAll('.hodnoceni li').length || 0;
        r.hvezdy = d?.querySelectorAll('.hodnoceni td.hvezdy').length || 0;
        window.globus.posledniTiskReferatu?.remove();
        document.getElementById('losovani')?.close();
        return r;
      });
      ocekavej(new Set(los.vylosovano).size === 4 && los.vylosovano.every((x) => /^[A-Z0-9-]+:afrika$/.test(x)) && /^Už vylosováno: .+/.test(los.historie)
        && /Můj referát/.test(los.nadpis) && los.kontrola === 5 && los.hvezdy === 6, `losování státu pro referát (${JSON.stringify(los)})`);
      // Omalovánka státu (E092): obrys Francie bez zámořských území, tečka Paříže, prázdná vlajka.
      await page.evaluate(() => window.globus.ukazStat?.('FRA'));
      await page.waitForSelector('#info:not([hidden]) .karta-omalovanka', { state: 'attached', timeout: 30_000 });
      await page.evaluate(() => document.querySelector('#info .karta-omalovanka').click());
      await cekejNa(page, 'omalovánka státu k tisku', () => {
        const d = window.globus.posledniTiskOmalovanky?.contentDocument;
        const svg = d?.querySelector('svg.obrys');
        const r = (svg?.dataset.rozsah || '').split(' ').map(Number);
        return /Francie/.test(d?.querySelector('h1')?.textContent || '') && (svg?.querySelector('path')?.getAttribute('d') || '').length > 2000
          && /Paříž/.test(svg?.querySelector('text')?.textContent || '') && r.length === 4 && r[2] - r[0] < 20 && !!d.querySelector('.vlajka-pole');
      }, null, 15_000);
      // Hmatová mapa (C096): stejný obrys bez výplně, čára 12, tečka města r=22 a v mapě žádný text.
      await page.evaluate(() => { window.globus.posledniTiskOmalovanky.remove(); document.querySelector('#info .karta-hmatova').click(); });
      await cekejNa(page, 'hmatová mapa k tisku', () => {
        const svg = window.globus.posledniTiskHmatove?.contentDocument?.querySelector('svg.obrys');
        const p = svg?.querySelector('path');
        return p?.getAttribute('fill') === 'none' && p.getAttribute('stroke-width') === '12' && svg.querySelector('circle')?.getAttribute('r') === '22' && !svg.querySelector('text');
      }, null, 15_000);
      await page.evaluate(() => { window.globus.posledniTiskHmatove.remove(); document.querySelector('#info .info-ovladani .zavrit')?.click(); });
      // Obrysy přes 180. poledník a ostrovní státy: Rusko celé, Fidži pohromadě, Indonésie i s Papuou.
      const obrysy = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/tisk-kraje.js?v=${v}`);
        const st = await (await fetch(`data/staty.json?v=${v}`)).json();
        const rozsah = (id) => {
          const svg = m.svgObrysuStatu(st.features.find((x) => x.properties.id === id).geometry);
          const r = (svg.match(/data-rozsah="([^"]+)"/)?.[1] || '').split(' ').map(Number);
          return { sirka: Math.round(r[2] - r[0]), nan: /NaN|Infinity/.test(svg) };
        };
        return { RUS: rozsah('RUS'), FJI: rozsah('FJI'), IDN: rozsah('IDN'), USA: rozsah('USA'), MCO: rozsah('MCO') };
      });
      ocekavej(obrysy.RUS.sirka > 150 && obrysy.FJI.sirka < 10 && obrysy.IDN.sirka > 35 && !Object.values(obrysy).some((x) => x.nan),
        `obrysy států k vybarvení (${JSON.stringify(obrysy)})`);
      // Album vlajek: vlajka s příběhem (⭐) po klepnutí ukáže příběh.
      await page.evaluate(() => { const p = window.globus.pas; p.d.staty.NPL ||= 1; window.globus.akce.albumVlajek(); });
      await page.waitForSelector('dialog#album-vlajek[open] .album-pribehova', { timeout: 30_000 });
      const pribeh = await page.evaluate(() => {
        [...document.querySelectorAll('#album-vlajek .album-pribehova')].find((b) => /Nepál/.test(b.textContent))?.click();
        const t = document.querySelector('#album-vlajek .album-pribeh')?.textContent || '';
        document.getElementById('album-vlajek').close();
        return t;
      });
      ocekavej(/Nepál: .*trojúhelník/.test(pribeh), `album vlajek: příběh vlajky (${pribeh.slice(0, 80)})`);
      // Rodinný turnaj: diplom pro toho, kdo tento týden vede (a tabulka všech hráčů).
      const diplomTurnaje = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/kviz.js?v=${v}`);
        const html = m.htmlDiplomuTurnaje({ tyden: m.tydenTed(), hraci: { Babička: { body: 12, vyhry: 2, her: 3 }, Táta: { body: 7, vyhry: 1, her: 3 } } });
        const d = new DOMParser().parseFromString(html, 'text/html');
        return { jmeno: d.querySelector('.jmeno')?.textContent, radky: d.querySelectorAll('tr').length, bez: m.htmlDiplomuTurnaje({ tyden: m.tydenTed(), hraci: {} }) };
      });
      ocekavej(diplomTurnaje.jmeno === 'Babička' && diplomTurnaje.radky === 2 && diplomTurnaje.bez === null, `diplom rodinného turnaje (${JSON.stringify(diplomTurnaje)})`);
      // Offline dlaždice mají symbol připojení a samostatný přístupný popis.
      const offlineDlazdice = await page.evaluate(async () => {
        Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true });
        const o = window.globus.ovladani;
        const r = { ztlumene: 0, oznacene: 0 };
        for (const s of ['skupina:svet', 'skupina:dnes', 'skupina:kvizy', 'skupina:hry']) { // rádia, fotka a snímek dne, fotokvízy měst, hra s rádii
          o.otevri(s, { fokus: false });
          await new Promise((ok) => setTimeout(ok, 50));
          const offline = [...document.querySelectorAll('#list-telo .list-dlazdice.bez-internetu')];
          r.ztlumene += offline.length;
          r.oznacene += offline.filter((tl) => tl.getAttribute('aria-description') === 'Potřebuje internet.'
            && getComputedStyle(tl.querySelector('strong'), '::after').content.includes('📶')).length;
        }
        delete navigator.onLine;
        o.zavri();
        return r;
      });
      ocekavej(offlineDlazdice.ztlumene >= 3 && offlineDlazdice.oznacene === offlineDlazdice.ztlumene, `dlaždice bez internetu (${JSON.stringify(offlineDlazdice)})`);
      // List (dřív dialog Objevuj): z domova ho zavře Esc i křížek ✕.
      for (const jak of ['Esc', 'křížek']) {
        await page.evaluate(() => {
          for (const d of document.querySelectorAll('dialog[open]')) d.close();
          const o = window.globus.ovladani;
          window.globus.akce.objevuj();
          for (let i = 0; i < 20 && o.stranka !== 'objevuj'; i++) o.zpet();
        });
        await cekejNa(page, 'List Objevuj se otevře', () => !document.getElementById('list').hidden && window.globus.ovladani.stranka === 'objevuj', null, 15_000);
        if (jak === 'Esc') await page.keyboard.press('Escape');
        else await page.click('#list-zavrit');
        await cekejNa(page, `List zavře ${jak}`, () => document.getElementById('list').hidden && !window.globus.ovladani.otevreny, null, 5_000);
      }
      // Dialogy (A018): každý jde zavřít klávesou Esc i křížkem ×.
      for (const [akce, id] of [['pas', 'pas'], ['napoveda', 'napoveda'], ['karticky', 'karticky'], ['turnaj', 'turnaj'],
        ['albumVlajek', 'album-vlajek'], ['seznamStatu', 'seznam-statu']]) {
        const otevri = () => page.evaluate((a) => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); window.globus.akce[a](); }, akce);
        await otevri();
        await cekejNa(page, `dialog ${id} se otevře`, (i) => document.getElementById(i)?.open, id, 15_000);
        await page.keyboard.press('Escape');
        await cekejNa(page, `dialog ${id} zavře Esc`, (i) => !document.getElementById(i)?.open, id, 5_000);
        await otevri();
        await cekejNa(page, `dialog ${id} se otevře znovu`, (i) => document.getElementById(i)?.open, id, 15_000);
        await page.evaluate((i) => document.querySelector(`#${i} .zavrit`).click(), id);
        await cekejNa(page, `dialog ${id} zavře křížek`, (i) => !document.getElementById(i)?.open, id, 5_000);
      }
      // Pravítko pro čtení: po zapnutí jde pruh za ukazatelem, po vypnutí zmizí.
      const pravitko = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/pristupnost.js?v=${v}`);
        m.nastav('pravitko', true);
        document.dispatchEvent(new PointerEvent('pointermove', { clientX: 100, clientY: 300, bubbles: true }));
        const pruh = document.querySelector('.pravitko-cteni');
        const r = { je: !!pruh, posun: pruh?.style.transform };
        m.nastav('pravitko', false);
        r.pryc = !document.querySelector('.pravitko-cteni');
        return r;
      });
      ocekavej(pravitko.je && pravitko.posun === 'translateY(278px)' && pravitko.pryc, `pravítko pro čtení (${JSON.stringify(pravitko)})`);
      // Přístupné názvy (C042): každé tlačítko a odkaz má název (text, aria-label nebo title) – v Objevuj, pasu, nápovědě i kartě.
      {
        const bezNazvu = () => page.evaluate(() => {
          const nazev = (b) => (b.getAttribute('aria-label') || b.getAttribute('title') || b.textContent || '').replace(/\s+/g, ' ').trim()
            || (b.getAttribute('aria-labelledby') && document.getElementById(b.getAttribute('aria-labelledby'))?.textContent) || b.querySelector('img[alt]')?.alt || '';
          return [...document.querySelectorAll('button, [role="button"], a[href]')].filter((b) => b.offsetParent !== null || b.closest('dialog[open]'))
            .filter((b) => !nazev(b)).map((b) => `${b.tagName}.${b.className}`.slice(0, 60));
        });
        const chybi = [];
        // List (dřív dialog Objevuj): tři domovy, skupina dlaždic a stránka Na glóbu.
        for (const s of ['objevuj', 'hraj', 'moje', 'skupina:hry', 'vrstvy:priroda']) {
          await page.evaluate((x) => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); window.globus.ovladani.otevri(x, { fokus: false }); }, s);
          chybi.push(...(await bezNazvu()).map((x) => `List ${s}: ${x}`));
        }
        await page.evaluate(() => window.globus.ovladani.zavri());
        for (const a of ['pas', 'napoveda']) {
          await page.evaluate((x) => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); window.globus.akce[x](); }, a);
          await cekejNa(page, `dialog ${a}`, (x) => !!document.querySelector('dialog[open]'), a, 15_000);
          chybi.push(...(await bezNazvu()).map((x) => `${a}: ${x}`));
        }
        await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); window.globus.ukazStat('FRA'); });
        await cekejNa(page, 'karta Francie', () => /Francie/.test(document.querySelector('#info:not([hidden]) .info-hlava')?.textContent || ''), null, 15_000);
        chybi.push(...(await bezNazvu()).map((x) => `karta: ${x}`));
        await page.evaluate(() => document.querySelector('#info .info-ovladani .zavrit')?.click());
        ocekavej(!chybi.length, `tlačítka bez názvu (${chybi.slice(0, 5).join(', ')})`);
      }
      // Škola: lekce dokončená před víc než týdnem se nabídne k zopakování.
      const zopakovat = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/skola.js?v=${v}`);
        const puvodni = localStorage.getItem('globus-lekce-kdy');
        const [a, b] = m.LEKCE;
        localStorage.setItem('globus-lekce-kdy', JSON.stringify({ [a.id]: '2026-01-05', [b.id]: '2099-01-01' }));
        const nabidka = m.lekceKZopakovani(m.LEKCE).map((l) => l.id);
        if (puvodni === null) localStorage.removeItem('globus-lekce-kdy'); else localStorage.setItem('globus-lekce-kdy', puvodni);
        return [nabidka.join(), a.id];
      });
      ocekavej(zopakovat[0] === zopakovat[1], `lekce k zopakování po týdnu (${JSON.stringify(zopakovat)})`);
      // Seznam států: Evropa, řazení podle velikosti (Rusko první), hledání „praha“ najde Česko; klepnutí otevře kartu.
      await page.evaluate(() => window.globus.akce.seznamStatu());
      await page.waitForSelector('dialog#seznam-statu[open] .seznam-stat', { timeout: 30_000 });
      const seznamStatu = await page.evaluate(async () => {
        const d = document.getElementById('seznam-statu');
        const klik = (t) => [...d.querySelectorAll('.stitky .stitek')].find((b) => b.textContent.includes(t)).click();
        const vse = d.querySelectorAll('.seznam-stat').length;
        klik('Evropa');
        klik('Podle velikosti');
        const prvni = d.querySelector('.seznam-stat .seznam-jmeno strong').textContent;
        const evropa = d.querySelectorAll('.seznam-stat').length;
        klik('Všechny');
        const hledat = d.querySelector('.seznam-hledat');
        hledat.value = 'praha';
        hledat.dispatchEvent(new Event('input'));
        const nalez = [...d.querySelectorAll('.seznam-stat .seznam-jmeno strong')].map((x) => x.textContent.replace(' ✓', ''));
        d.querySelector('.seznam-stat').click();
        await new Promise((ok) => setTimeout(ok, 600));
        return { vse, evropa, prvni: prvni.replace(' ✓', ''), nalez, zavreno: !d.open, karta: document.querySelector('#info:not([hidden]) .info-hlava h2')?.textContent || '' };
      });
      ocekavej(seznamStatu.vse > 180 && seznamStatu.evropa >= 40 && seznamStatu.evropa < 50 && seznamStatu.prvni === 'Rusko' && seznamStatu.nalez.join() === 'Česko'
        && seznamStatu.zavreno && /Česko/.test(seznamStatu.karta), `seznam států (${JSON.stringify(seznamStatu)})`);
      await page.evaluate(() => document.querySelector('#info .info-ovladani .zavrit')?.click());
      // Album podle barev: „modrá“ nechá jen vlajky s modrou (Nepál ano, Japonsko ne), „Všechny“ vrátí vše.
      await page.evaluate(() => window.globus.akce.albumVlajek());
      await page.waitForSelector('dialog#album-vlajek[open] .album-barvy button[data-barva="modra"]', { timeout: 30_000 });
      const albumBarvy = await page.evaluate(() => {
        const d = document.getElementById('album-vlajek');
        const vid = () => [...d.querySelectorAll('.album > *')].filter((x) => !x.hidden).map((x) => x.dataset.iso2);
        d.querySelector('.album-barvy button[data-barva="modra"]').click();
        const modre = vid();
        const souhrn = d.querySelector('.album-souhrn-barvy').textContent;
        d.querySelector('.album-barvy button[data-barva=""]').click();
        const vse = vid().length;
        d.close();
        return { modre: modre.length, np: modre.includes('np'), jp: modre.includes('jp'), vse, souhrn };
      });
      ocekavej(albumBarvy.np && !albumBarvy.jp && albumBarvy.modre > 50 && albumBarvy.vse > albumBarvy.modre && /s\smodrou: máš \d+ z\s\d+/.test(albumBarvy.souhrn), `album vlajek podle barev (${JSON.stringify(albumBarvy)})`);
      // Víc odznaků najednou: jedno oznámení „Nové odznaky: …“. Nejdřív dojede fronta starších oznámení
      // (razítka z dřívějších karet) – jinak by na řadu přišlo až po čekání testu.
      await cekejNa(page, 'fronta oznámení dojede', () => document.getElementById('oznameni')?.hidden, null, 40_000);
      await page.evaluate(() => { const api = window.globus.pas.api; api.onOdznak({ id: 'test-a', ikona: '🅰️', nazev: 'Testovací A' }); api.onOdznak({ id: 'test-b', ikona: '🅱️', nazev: 'Testovací B' }); });
      await cekejNa(page, 'víc odznaků v jednom oznámení', () => (window.globus.posledniOdznaky || []).join() === 'test-a,test-b'
        && /Nové odznaky: Testovací A, Testovací B/.test(document.getElementById('oznameni')?.textContent || ''), null, 10_000);
      // Šipky u fotek: fotky kolem místa, kde listování začalo, od nejbližší dál – na směru nezáleží, ‹ vede zpátky.
      const rada = await page.evaluate(() => {
        const f = window.globus.fotky;
        const puvodni = f.vysledky.commons;
        const bod = (id, lat, lng) => ({ druh: 'commons', pageid: id, lat, lng, nazev: `Fotka ${id}` });
        const start = bod(1, 50, 14);
        // sever 1,1 km, západ 2,1 km, východ 3,6 km, jih 11 km
        f.vysledky.commons = [bod(2, 50, 14.05), bod(3, 50.01, 14), bod(4, 50, 13.97), bod(5, 49.9, 14), start];
        f.rada = null;
        const cesta = [start];
        for (let i = 0; i < 4; i++) cesta.push(f.soused(cesta.at(-1), 1));
        const r = { tam: cesta.map((x) => x?.pageid).join(), zpet: f.soused(cesta[2], -1)?.pageid ?? null, prvni: f.soused(start, -1) };
        f.vysledky.commons = puvodni;
        f.rada = null;
        return r;
      });
      ocekavej(rada.tam === '1,3,4,2,5' && rada.zpet === 3 && rada.prvni === null, `šipky u fotek: nejbližší fotky kolem místa (${JSON.stringify(rada)})`);
      // Malý stát v kartě proti Praze (Vatikán) a síla zemětřesení po dětsku.
      await page.evaluate(() => window.globus.ukazStat('VAT'));
      await cekejNa(page, 'Vatikán proti Praze', () => /menší než Praha/.test(document.querySelector('#info:not([hidden]) .fakta')?.textContent || ''), null, 20_000);
      await page.evaluate(() => document.querySelector('#info .info-ovladani .zavrit')?.click());
      // Tajné odznaky: dokud nejsou, ukazují se jako ❓; „ahoj“ do hledání jeden udělí.
      const tajne = await page.evaluate(async () => {
        const p = window.globus.pas;
        const pred = !!p.d.odznaky['tajny-ahoj'];
        const pole = document.getElementById('hledat');
        pole.value = 'ahoj';
        pole.dispatchEvent(new Event('input', { bubbles: true }));
        await new Promise((r) => setTimeout(r, 500));
        const v = { pred, po: !!p.d.odznaky['tajny-ahoj'] };
        pole.value = '';
        pole.dispatchEvent(new Event('input', { bubbles: true }));
        return v;
      });
      ocekavej(!tajne.pred && tajne.po, `tajný odznak za „ahoj“ (${JSON.stringify(tajne)})`);
      // Deník cestovatele k tisku: políčka k vyplnění a rámečky na kreslení.
      await page.evaluate(() => window.globus.akce.tiskDeniku());
      await cekejNa(page, 'deník cestovatele k tisku', () => (window.globus.posledniTiskDeniku?.contentDocument?.querySelectorAll('.pole').length || 0) >= 6
        && window.globus.posledniTiskDeniku.contentDocument.querySelectorAll('.ram').length === 3, null, 15_000);
      await page.evaluate(() => window.globus.posledniTiskDeniku.remove());
      // Kraje Česka: co v kraji najdeš, nejvyšší hora, kvízy Kraj podle tvaru a Ve kterém kraji to je?
      const kraje = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const m = await import(`/assets/cesko-kraje.js?v=${v}`);
        const nacti = (f) => fetch(`/data/${f}`).then((r) => r.json());
        const [kr, reky, vody, pohori, chranene, hrady, obsah] = await Promise.all(['cesko_kraje.json', 'cesko_reky.json', 'cesko_vody.json', 'cesko_pohori.json', 'cesko_chranene.json', 'hrady.json', 'cesko_kraje_obsah.json'].map(nacti));
        const cz = { kraje: kr, reky, vody, pohori, chranene };
        const jmena = (o) => Object.fromEntries(Object.entries(o).map(([k, fs]) => [k, fs.map((f) => f.properties.name)]));
        const tvar = m.otazkyKrajTvar(cz);
        const kde = m.otazkyKdeVKraji(cz, obsah, hrady);
        const mesta = await nacti('cesko_mesta.json');
        const hory = m.otazkyHoryCeska(cz);
        const rekyMest = m.otazkyRekyMest({ ...cz, mesta });
        const praha = m.otazkyRekyMest({ ...cz, mesta: { features: mesta.features.filter((f) => f.properties.name === 'Praha') } })[0];
        const spatne = [...tvar, ...kde, ...hory, ...rekyMest].filter((x) => !x.q || !x.moznosti.includes(x.a) || new Set(x.moznosti).size !== x.moznosti.length).map((x) => x.q);
        return { jc: jmena(m.obsahKraje(cz, obsah, 'CZ-31')), praha: jmena(m.obsahKraje(cz, obsah, 'CZ-10')), tvar: tvar.length, svg: tvar.every((x) => x.obrazek?.tagName === 'svg'),
          kde: kde.length, spatne, hory: Object.keys(m.NEJVYSSI).length, snezka: m.NEJVYSSI['CZ-52']?.n,
          horyCeska: hory.length, rekyMest: rekyMest.length, prahaReka: praha?.a, krkonose: hory.find((x) => /Krkonoše/.test(x.q))?.a ?? 'Sněžka' };
      });
      ocekavej(kraje.jc.pohori.includes('Šumava') && kraje.jc.vody.includes('Lipno') && kraje.jc.reky.includes('Vltava') && kraje.praha.reky.includes('Vltava')
        && kraje.tvar === 8 && kraje.svg && kraje.kde === 10 && !kraje.spatne.length && kraje.hory === 14 && kraje.snezka === 'Sněžka'
        && kraje.horyCeska === 8 && kraje.rekyMest === 10 && kraje.prahaReka === 'Vltava' && kraje.krkonose === 'Sněžka', `kraje Česka: obsah, hory a kvízy (${JSON.stringify(kraje)})`);
      await page.evaluate(() => window.globus.ukazKraj('CZ-31'));
      await cekejNa(page, 'karta kraje: nejvyšší hora a co v kraji najdeš', () => /Plechý/.test(document.querySelector('#info:not([hidden]) .kraj-hora')?.textContent || '')
        && [...document.querySelectorAll('#info .kraj-obsah .stitek')].some((b) => b.textContent === 'Lipno'), null, 30_000);
      const znak = await page.evaluate(() => document.querySelector('#info .kraj-znak')?.getAttribute('src') || '');
      ocekavej(/commons\.wikimedia\.org\/wiki\/Special:FilePath\/South%20Bohemian%20Region%20CoA%20CZ\.svg\?width=120$/.test(znak), `karta kraje se znakem (${znak})`);
      // Slepá mapa kraje k tisku (J056): obrys kraje a tečka krajského města.
      await page.evaluate(() => { window.globus.posledniTiskSlepehoKraje = null; document.querySelector('#info .karta-slepa-kraj')?.click(); });
      await cekejNa(page, 'slepá mapa kraje k tisku', () => {
        const d = window.globus.posledniTiskSlepehoKraje?.contentDocument;
        return /Slepá mapa: Jihočeský kraj/.test(d?.querySelector('h1')?.textContent || '') && (d.querySelector('svg.obrys path')?.getAttribute('d') || '').length > 500
          && /České Budějovice/.test(d.querySelector('svg.obrys text')?.textContent || '');
      }, null, 15_000);
      await page.evaluate(() => window.globus.posledniTiskSlepehoKraje?.remove());
      await page.evaluate(() => [...document.querySelectorAll('#info .kraj-obsah .stitek')].find((b) => b.textContent === 'Lipno').click());
      await cekejNa(page, 'štítek Lipno otevře kartu nádrže', () => /Lipno/.test(document.querySelector('#info:not([hidden]) h2')?.textContent || ''), null, 30_000);
      await page.keyboard.press('Escape');
      // Karta české řeky: kraje, města a přítoky (Vltava – Praha, Jihočeský kraj, Otava…).
      await page.evaluate(() => window.globus.ukazMisto({ name: 'Vltava', vrstva: 'reka', ceska: true, rid: 1, delka: 430, usti: 'Labe', wiki: 'Vltava' }, [14.4, 50.1]));
      await cekejNa(page, 'karta Vltavy: kraje, města a přítoky', () => {
        const t = document.querySelector('#info:not([hidden]) .reka-cesko')?.textContent || '';
        return /Jihočeský kraj/.test(t) && /Praha/.test(t) && /Otava/.test(t) && /Berounka/.test(t) && /Severního moře/.test(t);
      }, null, 30_000);
      // Kudy teče řeka (G030): tečka projede Vltavu od pramene na Šumavě (jih) k ústí do Labe u Mělníka (sever).
      await page.evaluate(() => document.querySelector('#info .reka-tok').click());
      await cekejNa(page, 'tok Vltavy od pramene k ústí', () => {
        const d = window.globus.tokReky;
        return d?.hotovo === 'ústí' && d.pramen[1] < 49.2 && d.usti[1] > 50.2 && d.body > 30;
      }, null, 30_000);
      await page.keyboard.press('Escape');
      ocekavej(await page.evaluate(() => window.globus.tokReky?.smazano === true), 'tok řeky zmizí se zavřením karty');
      // Úmoří: řeky podle moře (Labe → Severní, Odra → Baltské, Morava → Černé) a Klepáč.
      await page.evaluate(() => window.globus.akce.umori());
      await cekejNaData(page, 'cz-reky', 50);
      const umori = await page.evaluate(async () => {
        const m = window.globus.map;
        const d = await m.getSource('cz-reky').getData();
        const more = (n) => d.features.find((f) => f.properties.name === n)?.properties.more;
        return { labe: more('Labe'), odra: more('Odra'), morava: more('Morava'), otava: more('Otava'), bez: d.features.filter((f) => !f.properties.more).length,
          vrstva: m.getLayoutProperty('cz-reky-umori', 'visibility'), klepac: m.getLayoutProperty('cz-klepac-bod', 'visibility') };
      });
      ocekavej(umori.labe === 'S' && umori.odra === 'B' && umori.morava === 'C' && umori.otava === 'S' && umori.bez === 0 && umori.vrstva === 'visible' && umori.klepac === 'visible',
        `úmoří Česka (${JSON.stringify(umori)})`);
      await page.evaluate(() => { if (document.getElementById('vrstva-umori').checked) document.getElementById('vrstva-umori').click(); });
      await page.evaluate(() => window.globus.rychlyKviz('krajTvar'));
      await page.waitForSelector('dialog#kvizy3[open] .kvizy3-obrazek svg', { timeout: 30_000 });
      ocekavej(await page.evaluate(() => document.querySelectorAll('#kvizy3 .kviz-moznost').length === 4), 'kvíz Kraj podle tvaru: obrys a 4 možnosti');
      await page.evaluate(() => document.getElementById('kvizy3').close());
      ocekavej(casy[0] === 'V Tokiu je 15 hodin 30 minut.' && casy[1] === 'Slunce vyjde v 6 hodin 2 minuty.' && casy[2] === 'Je 1 hodina.'
        && casy[3].includes('1:50000') && casy[4] === 'Skóre 3:2', `čtení času nahlas (${JSON.stringify(casy)})`);
      // Výslovnost cizích názvů (Bordeaux → bordó) i s českou koncovkou, ale ne uprostřed jiných slov.
      ocekavej(casy[5] === 'Víno z bordó, letěli jsme do ňújorku a pak do čile; ruandská gorila, maunt Everest, Mountain, Nicea, K25.',
        `výslovnost cizích názvů (${casy[5]})`);
      // Výslovnost jmen z nových vrstev (K242, K260).
      ocekavej(casy[6] === 'Gejzír strokur, vilendorfská venuše, vedelovo moře, píchoš vudův, jeskyně son dong, vesnice ganvje, morejn lejk, tvejtsův ledovec, Vlhké tropy kvínslendu.',
        `výslovnost jmen z nových vrstev (${casy[6]})`);
      await page.evaluate(() => window.globus.rychlyKviz('pravdaLez'));
      await page.waitForSelector('dialog#kvizy3[open] .kviz-moznost', { timeout: 30_000 });
      const hra = await page.evaluate(() => {
        const m = window.globus.kvizy3;
        m.hrajSadu('Test', [{ q: 'Je Praha hlavní město Česka?', a: '✅ Pravda', moznosti: ['✅ Pravda', '❌ Lež'] }]);
        [...document.querySelectorAll('#kvizy3 .kviz-moznost')].find((b) => b.textContent === '✅ Pravda').click();
        return document.querySelector('#kvizy3 .kviz-zprava').textContent;
      });
      await cekejNa(page, 'rychlý kvíz: výsledek', () => /1 z\s1 správně/.test(document.querySelector('#kvizy3')?.textContent || ''));
      ocekavej(/Správně/.test(hra), `rychlý kvíz: odpověď (${hra})`);
      // S vysvětlením kvíz počká na „Výsledek ▶“ (nepřeskočí sám).
      const hraV = await page.evaluate(async () => {
        const m = window.globus.kvizy3;
        m.hrajSadu('Test 2', [{ q: 'Je Praha hlavní město Česka?', a: '✅ Pravda', moznosti: ['✅ Pravda', '❌ Lež'], vysvetleni: 'Praha je hlavní město od roku 1993.' }]);
        [...document.querySelectorAll('#kvizy3 .kviz-moznost')].find((b) => b.textContent === '✅ Pravda').click();
        await new Promise((ok) => setTimeout(ok, 3000));
        const v = { ceka: !!document.querySelector('#kvizy3 .kvizy3-dalsi') && !/1 z\s1 správně/.test(document.querySelector('#kvizy3').textContent) };
        document.querySelector('#kvizy3 .kvizy3-dalsi').click();
        v.vysledek = /1 z\s1 správně/.test(document.querySelector('#kvizy3').textContent);
        return v;
      });
      ocekavej(hraV.ceka && hraV.vysledek, `rychlý kvíz s vysvětlením čeká na Další (${JSON.stringify(hraV)})`);

      // Město, jméno, zvíře: správné odpovědi na vylosované písmeno = 30 bodů.
      await page.evaluate(() => window.globus.akce.mjz());
      await page.waitForSelector('dialog#kvizy3[open] .mjz-pismeno', { timeout: 30_000 });
      const mjz = await page.evaluate(async () => {
        const p = document.querySelector('#kvizy3 .mjz-pismeno').textContent;
        const bez = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
        const info = window.globus.kviz.api.info();
        const stat = Object.values(info).find((s) => s.stat && bez(s.name).startsWith(bez(p)))?.name;
        const mesto = Object.values(info).filter((s) => s.stat).flatMap((s) => s.mesta || []).find((x) => bez(x).startsWith(bez(p)));
        const z = await (await fetch('data/zvirata.json')).json();
        const zvire = z.features.map((f) => f.properties.name).find((x) => bez(x).startsWith(bez(p)))
          || ['bobr', 'čáp', 'delfín', 'emu', 'gorila', 'hroch', 'ježek', 'kočka', 'lev', 'medvěd', 'nosorožec', 'orel', 'panda', 'rys', 'slon', 'tygr', 'užovka', 'vlk', 'zebra', 'ještěrka', 'chobotnice', 'ovce']
            .find((x) => bez(x).startsWith(bez(p)));
        const [a, b, c] = document.querySelectorAll('#kvizy3 .vlastni-formular input');
        a.value = stat; b.value = mesto; c.value = zvire;
        [...document.querySelectorAll('#kvizy3 button')].find((x) => /Hotovo/.test(x.textContent)).click();
        return { p, stat, mesto, zvire, body: window.globus.posledniMJZ };
      });
      ocekavej(mjz.body === 30, `Město, jméno, zvíře (${JSON.stringify(mjz)})`);

      // Bingo vlajek: klikat na vyvolané vlajky, dokud není BINGO.
      await page.evaluate(() => window.globus.akce.bingo());
      await page.waitForSelector('dialog#kvizy3[open] .bingo-policko', { timeout: 30_000 });
      const bingo = await page.evaluate(() => {
        const b = window.globus.posledniBingo;
        for (let i = 0; i < 40 && !window.globus.bingoVyhra; i += 1) {
          const nazev = document.querySelector('#kvizy3 .bingo-vola').textContent.replace('📣 ', '');
          const pol = [...document.querySelectorAll('#kvizy3 .bingo-policko')].find((p) => p.getAttribute('aria-label') === nazev);
          if (pol) pol.click(); else [...document.querySelectorAll('#kvizy3 button')].find((x) => /Nemám ji/.test(x.textContent)).click();
        }
        return { vyhra: window.globus.bingoVyhra, karta: b.karta.length };
      });
      ocekavej(bingo.vyhra > 0 && bingo.karta === 16, `bingo vlajek (${JSON.stringify(bingo)})`);

      // Cesta po sousedech z Česka do Francie (nejkratší: Česko → Německo → Francie).
      const cesta = await page.evaluate(() => {
        const m = window.globus.kvizy3;
        const c = m.cestaPoSousedech({ info: window.globus.kviz.api.info(), start: 'CZE', cil: 'FRA' });
        document.querySelector('#kvizy3 .stitek[data-id="DEU"]').click();
        document.querySelector('#kvizy3 .stitek[data-id="FRA"]').click();
        return { nejkratsi: c.nejkratsi.join('>'), kroku: window.globus.cestaHotovo };
      });
      ocekavej(cesta.nejkratsi === 'CZE>DEU>FRA' && cesta.kroku === 2, `cesta po sousedech (${JSON.stringify(cesta)})`);

      // Denní výzva a rodinná tabulka.
      await page.evaluate(() => window.globus.akce.denniVyzva());
      await cekejNa(page, 'denní výzva: tři úkoly', () => document.querySelectorAll('#kvizy3 .vyzva-ukoly li').length === 3);
      await page.evaluate(() => window.globus.akce.rodinnaTabulka());
      await cekejNa(page, 'rodinná tabulka', () => document.querySelectorAll('#kvizy3 .rodinna-tabulka li').length >= 1);
      await page.evaluate(() => document.getElementById('kvizy3').close());
    }

    krok('pro radost: hádanka, zvíře a fotka dne, satelitní snímek, poklad, Kuba, album vlajek, počasí doma, cestovatel, razítko s konfetami, medaile');
    {
      const radost = objevuj;
      const zabava = () => page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        window.__z = await import(`/assets/zabava.js?v=${v}`);
        return true;
      });

      // Hádanka dne.
      await radost('Hádanka dne');
      await page.waitForSelector('dialog#hadanka[open] .hadanka-otazka', { timeout: 30_000 });
      const hadanka = await page.evaluate(() => {
        [...document.querySelectorAll('#hadanka button')].find((b) => /Ukaž odpověď/.test(b.textContent)).click();
        return { otazka: document.querySelector('#hadanka .hadanka-otazka').textContent, odpoved: document.querySelector('#hadanka .hadanka-odpoved:not([hidden])')?.textContent };
      });
      ocekavej(/\?$/.test(hadanka.otazka) && /👉/.test(hadanka.odpoved || ''), `hádanka dne (${JSON.stringify(hadanka)})`);
      // Hádanka podle obtížnosti (E058): přepnutí na „Pro malé“ ukáže lehkou hádanku z jiné sady.
      const lehka = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const z = await import(`/assets/zabava.js?v=${v}`);
        document.querySelector('#hadanka .hadanka-obtiznost [data-obtiznost="lehke"]')?.click();
        const q = document.querySelector('#hadanka .hadanka-otazka')?.textContent.replace(/\u00a0/g, ' ');
        return { q, lehka: z.HADANKY_LEHKE.some(([x]) => x === q), vybrano: document.querySelector('#hadanka [data-obtiznost="lehke"]')?.getAttribute('aria-checked') };
      });
      ocekavej(lehka.lehka && lehka.vybrano === 'true', `hádanka pro malé (${JSON.stringify(lehka)})`);
      const archiv = await page.evaluate(() => {
        const li = [...document.querySelectorAll('#hadanka .hadanka-archiv li')];
        li[0]?.querySelector('button')?.click();
        return { pocet: li.length, odpoved: li[0]?.querySelector('.hadanka-odpoved:not([hidden])')?.textContent };
      });
      ocekavej(archiv.pocet === 6 && /👉/.test(archiv.odpoved || ''), `hádanky z minulých dní (${JSON.stringify(archiv)})`);

      // Zvíře dne.
      await radost('Zvíře dne');
      await cekejNa(page, 'zvíře dne: karta', () => /Zvíře/.test(document.querySelector('#info:not([hidden])')?.textContent || '') && /Zvíře dne/.test(document.getElementById('stav').textContent));

      // Fotka dne (náhradní data – test nezávisí na cizím serveru).
      await page.route('https://api.wikimedia.org/feed/**', (route) => route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({ image: { thumbnail: { source: `${ADRESA}/assets/ikona-192.png` }, description: { text: 'Testovací <b>fotka</b> dne' }, file_page: 'https://commons.wikimedia.org/wiki/File:Test.jpg' } }) }));
      await radost('Fotka dne');
      await cekejNa(page, 'fotka dne', () => /Testovací fotka dne/.test(document.querySelector('#fotka-dne')?.textContent || '') && document.querySelector('#fotka-dne img.fotka-dne'));
      await page.unroute('https://api.wikimedia.org/feed/**');

      // Satelitní snímek dne.
      await radost('Satelitní snímek dne');
      await cekejNa(page, 'satelitní snímek dne', () => /Satelitní snímek dne/.test(document.getElementById('stav').textContent));

      // Tajný poklad týdne: vedle → nápověda, pak trefa.
      await zabava();
      await page.evaluate(() => localStorage.removeItem('globus-poklad'));
      await radost('Tajný poklad týdne');
      await cekejNa(page, 'poklad: zadání', () => /schovaný poklad/.test(document.getElementById('stav').textContent));
      const poklad = await page.evaluate(() => window.__z.pokladTydne());
      await klikNaMapu(page, poklad[0] > 0 ? poklad[0] - 150 : poklad[0] + 150, -poklad[1] * 0.5);
      await cekejNa(page, 'poklad: nápověda', () => /pokus 1 z\s12/.test(document.getElementById('stav').textContent));
      await klikNaMapu(page, poklad[0] + 0.3, poklad[1] + 0.2);
      await cekejNa(page, 'poklad nalezen', () => /Našel jsi tajný poklad/.test(document.getElementById('stav').textContent) && localStorage.getItem('globus-poklad'));
      await page.evaluate(() => localStorage.removeItem('globus-poklad'));

      // Papoušek Kuba a album vlajek.
      await radost('Papoušek Kuba radí');
      await page.waitForSelector('dialog#kuba[open] .kuba-tip', { timeout: 30_000 });
      // Kuba radí, co dítě ještě nezkusilo (E063): tip s tlačítkem Zkusit spustí tu akci.
      const kuba = await page.evaluate(async () => {
        const zkus = document.querySelector('#kuba .kuba-zkus');
        const akce = zkus?.dataset.akce;
        const tip = document.querySelector('#kuba .kuba-tip').textContent;
        if (!zkus || zkus.hidden || !akce) return { tip, akce, zkusit: false };
        // Akci podvrhneme – skutečná by přepnula glóbus (vesmír, pravěk…) a ovlivnila další kroky testu.
        const puvodni = window.globus.akce[akce];
        let zavolano = false;
        window.globus.akce[akce] = () => { zavolano = true; };
        zkus.click();
        await new Promise((ok) => setTimeout(ok, 100));
        window.globus.akce[akce] = puvodni;
        return { tip, akce, zkusit: true, zavreno: !document.getElementById('kuba').open, existuje: typeof puvodni === 'function' && zavolano };
      });
      ocekavej(kuba.tip.length > 10 && (!kuba.zkusit || (kuba.zavreno && kuba.existuje)), `Kuba radí podle nevyzkoušeného (${JSON.stringify(kuba)})`);
      await page.evaluate(() => window.globus.pas.stat('FRA'));
      await radost('Album vlajek');
      await page.waitForSelector('dialog#album-vlajek[open] .album-vlajka', { timeout: 30_000 });
      const album = await page.evaluate(() => ({ vse: document.querySelectorAll('#album-vlajek .album-vlajka').length, mam: document.querySelectorAll('#album-vlajek .album-vlajka:not(.chybi)').length }));
      ocekavej(album.vse > 150 && album.mam > 0 && album.mam < album.vse, `album vlajek (${JSON.stringify(album)})`);

      // Počasí doma (náhradní předpověď, domov v deníku).
      await page.route('https://api.open-meteo.com/**', (route) => route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({ current: { temperature_2m: 7.4, weather_code: 3 },
          daily: { time: ['2026-12-02', '2026-12-03', '2026-12-04'], weather_code: [3, 0, 61], temperature_2m_max: [8, 5.6, 3.2], temperature_2m_min: [1, -2, 0] } }) }));
      const pridanyDomov = await page.evaluate(() => {
        const d = window.globus.denik;
        if (d.mista.some((m) => m.druh === 'domov')) return null;
        d.pridej({ n: 'Testov', bod: [14.42, 50.09], druh: 'domov' });
        return d.mista.find((m) => m.n === 'Testov').id;
      });
      await radost('Počasí doma');
      await cekejNa(page, 'počasí doma', () => /je teď 7\s°C a\s☁️ zataženo\. Zítra \S+ 6\s°C, pozítří \S+ 3\s°C\. Slunce vyjde v\s\d/.test(document.getElementById('stav').textContent)).catch(async (e) => {
        throw new Error(`${e.message} – v liště: ${await page.evaluate(() => document.getElementById('stav').textContent)}`);
      });
      await page.evaluate((id) => { if (id) window.globus.denik.smaz(id); }, pridanyDomov);
      await page.unroute('https://api.open-meteo.com/**');

      // Můj cestovatel: vybrat lišku, zapnout, přeletí do Japonska.
      await radost('Můj cestovatel na glóbu');
      await page.waitForSelector('dialog#avatar-vyber[open] .avatar-ikona', { timeout: 30_000 });
      // Odměny za objevené státy: odemčené jsou ty, na které má dítě razítek, ostatní mají zámek.
      const odmeny = await page.evaluate(() => {
        const pocet = Object.keys(window.globus.pas.d.staty || {}).length;
        const prahy = [10, 25, 50, 75, 100, 150];
        return {
          pocet, odemcene: document.querySelectorAll('#avatar-vyber .avatar-odmeny button.avatar-ikona').length,
          zamcene: document.querySelectorAll('#avatar-vyber .avatar-odmeny .avatar-ikona.zamcena').length, cekam: prahy.filter((p) => pocet >= p).length,
        };
      });
      ocekavej(odmeny.odemcene === odmeny.cekam && odmeny.odemcene + odmeny.zamcene === 6, `cestovatel: odměny za objevené státy (${JSON.stringify(odmeny)})`);
      await page.evaluate(() => {
        if ([...document.querySelectorAll('#avatar-vyber .avatar-ikona')].find((b) => b.textContent === '🦊')?.getAttribute('aria-label') !== 'liška') throw new Error('postavička bez jména pro čtečku');
        [...document.querySelectorAll('#avatar-vyber .avatar-ikona')].find((b) => b.textContent === '🦊').click();
        document.querySelector('#avatar-vyber input[type=checkbox]').click();
      });
      await cekejNa(page, 'cestovatel na glóbu', () => document.querySelector('.avatar-na-globu')?.textContent === '🦊');
      await page.evaluate(() => { document.getElementById('avatar-vyber').close(); window.globus.ukazStat('JPN'); });
      await cekejNa(page, 'cestovatel přeletěl do Tokia', async () => { const a = await window.globus.nactiAvatar(); return a.bod && Math.abs(a.bod[0] - 139.7) < 1 && Math.abs(a.bod[1] - 35.7) < 1; });
      // Zastávka výpravy (E052): postavička přeletí i na libovolný bod – tady Paříž.
      await page.evaluate(async () => (await window.globus.nactiAvatar()).presunNa([2.35, 48.85]));
      await cekejNa(page, 'cestovatel přeletěl na zastávku', async () => { const a = await window.globus.nactiAvatar(); return a.bod && Math.abs(a.bod[0] - 2.35) < 0.1 && Math.abs(a.bod[1] - 48.85) < 0.1; });
      await page.evaluate(async () => { (await window.globus.nactiAvatar()).nastav(false); localStorage.removeItem('globus-avatar'); document.querySelector('#info .info-ovladani .zavrit')?.click(); });
      ocekavej(await page.evaluate(() => !document.querySelector('.avatar-na-globu')), 'cestovatel jde vypnout');

      // Nové razítko: oznámení (a konfety), medaile Na všech světadílech v pasu.
      const novy = await page.evaluate(() => {
        const info = window.globus.kviz.api.info();
        const objevene = window.globus.pas.d.staty;
        const id = Object.keys(info).find((k) => info[k].stat && !objevene[k] && info[k].iso2);
        window.globus.ukazStat(id);
        return info[id].name;
      });
      await cekejNa(page, 'oznámení o novém razítku', (n) => document.getElementById('oznameni').textContent.includes(`Nové razítko v pasu: ${n}`), novy);
      await page.evaluate(() => document.querySelector('#info .info-ovladani .zavrit')?.click());
      await radost('Cestovatelský pas');
      await page.waitForSelector('dialog#pas[open] .pas-odznak', { timeout: 30_000 });
      ocekavej(await page.evaluate(() => /Na všech světadílech/.test(document.getElementById('pas').textContent)), 'medaile Na všech světadílech je v pasu');
      await page.evaluate(() => document.getElementById('pas').close());
    }

    krok('technika: každá dlaždice Objevuj má akci a něco udělá, poslední pohled, rozehrané pexeso, obnova po ztrátě grafiky');
    {
      // Každá dlaždice v Objevuj má svou akci (jinak by se tiše schovala).
      const pokryti = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const { OBJEVUJ } = await import(`/assets/objevuj.js?v=${v}`);
        const klice = OBJEVUJ.flatMap((sekce) => sekce.polozky.map((p) => p[3]));
        return { celkem: klice.length, bez: klice.filter((k) => typeof window.globus.akce[k] !== 'function') };
      });
      ocekavej(pokryti.celkem > 100 && pokryti.bez.length === 0, `dlaždice Objevuj bez akce: ${pokryti.bez.join(', ')} (z ${pokryti.celkem})`);

      // Proklikání dlaždic: každá musí něco udělat (okno, karta, hláška, pohyb mapy nebo vrstva). Režimy (vesmír, kvíz,
      // škola, výpravy…), živá data z internetu a tisk se tu přeskočí – mají vlastní testy výše.
      const PRESKOCIT = new Set(['vypravy', 'vypravaHanzelka', 'vypravaUnesco', 'vypravaHranice', 'cesta', 'kdeJsem', 'dejiny', 'pravek', 'noc', 'vesmir', 'hvezdy',
        'obloha', 'vecer', 'cestaSvetlem', 'velikosti', 'vesmirKviz', 'lideVesmir', 'slunce', 'mesic', 'mars', 'planety', 'iss', 'vesmirnyKalendar', 'astronauti', 'letadla',
        'zemetreseni', 'pocasi', 'vitr', 'radar', 'snih', 'migrace', 'udalosti', 'kapka', 'radia', 'skola', 'kviz', 'souboj', 'rychlePrsty', 'kvizZvuky', 'kvizMestaFoto', 'kvizCzMestaFoto', 'hledacka',
        'radiohra', 'kvizZvirata', 'kvizObrysy', 'cestovatel', 'duel', 'dvaIpady', 'turnaj', 'kvizSouhvezdi', 'mereni', 'mereniPlochy', 'kreslit', 'tisk', 'tiskKraju', 'raketa', 'statDne',
        'vypravaKarel4', 'vypravaRekordy', 'vypravaVynalezci', 'vypravaKraje', 'vypravaLabe', 'vypravaPrvniLide',
        // Dinosauří expedice, Hledačka zvířat a Najdi trojmezí jsou Hledačka (herní režim, vlastní test) a polární záře
        // stahuje živá data z NOAA.
        'dinoExpedice', 'hledackaZvirat', 'najdiTrojmezi', 'zare', 'tiskEvropy',
        // Prohlídka za minutu jen ukáže bublinu nad glóbem (nic neotevře) – má vlastní test.
        'prohlidka']);
      const dlazdice = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const { OBJEVUJ } = await import(`/assets/objevuj.js?v=${v}`);
        return OBJEVUJ.flatMap((sekce) => sekce.polozky.map((p) => [p[3], p[1], sekce.id]));
      });
      // Katalog nabídky (dávka 549): žádná dlaždice dvakrát, přepínače Na glóbu jsou opravdové vrstvy, pro malé jen co v nabídce je.
      const katalog = await page.evaluate(async () => {
        const v = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /app\.js/.test(x))?.split('v=')[1];
        const { OBJEVUJ, NA_GLOBU, PRO_PREDSKOLAKY, DOMOVY } = await import(`/assets/objevuj.js?v=${v}`);
        const klice = OBJEVUJ.flatMap((s) => s.polozky.map((p) => p[3]));
        const vrstvy = NA_GLOBU.flatMap((g) => g.vrstvy);
        return {
          dvakrat: klice.filter((k, i) => klice.indexOf(k) !== i),
          vrstvyDvakrat: vrstvy.filter((k, i) => vrstvy.indexOf(k) !== i),
          bezVrstvy: vrstvy.filter((id) => !document.getElementById(`vrstva-${id}`)),
          maliMimo: [...PRO_PREDSKOLAKY].filter((k) => !klice.includes(k)),
          domovy: DOMOVY.map((d) => d.id).join(),
          bezDomova: OBJEVUJ.filter((s) => !DOMOVY.some((d) => d.id === s.domov)).map((s) => s.id),
        };
      });
      ocekavej(!katalog.dvakrat.length && !katalog.vrstvyDvakrat.length && !katalog.bezVrstvy.length && !katalog.maliMimo.length && katalog.domovy === 'objevuj,hraj,moje' && !katalog.bezDomova.length,
        `katalog nabídky v pořádku (${JSON.stringify(katalog)})`);
      // Výprava otevře vlastní panel, který by tu zůstal otevřený a blokoval další dlaždice – každá patří do PRESKOCIT
      // (výpravy mají vlastní testy). Proklikání se dělí po indexu, takže nová dlaždice jinde výpravu přesune do jiné čtvrtiny.
      const vypravyNavic = dlazdice.filter(([k]) => k.startsWith('vyprava') && !PRESKOCIT.has(k)).map(([k]) => k);
      ocekavej(!vypravyNavic.length, `dlaždice výprav chybí v PRESKOCIT: ${vypravyNavic.join(', ')}`);
      const nic = [];
      let proklikano = 0;
      const nastaveniPred = await page.evaluate(() => localStorage.getItem('globus-nastaveni'));
      // Vrstvy zapnuté před proklikáním – co dlaždice zapne navíc, se po ní zase vypne (mapa zůstane lehká i na pomalém CI).
      await page.evaluate(() => { window.__zapnutePred = [...document.querySelectorAll('#vrstvy input[type=checkbox]:checked')].map((x) => x.id); });
      // Na GitHubu se proklikání dělí mezi souběžné části testu (DLAZDICE=1/4 … 4/4 – každá svou čtvrtinu dlaždic).
      const [dilDlazdic, dilu] = String(process.env.DLAZDICE || '1/1').split('/').map(Number);
      // Každá druhá dlaždice se proklikne na telefonu na výšku (A017) – nejdřív ty na počítači, pak jedno přepnutí.
      // U všech se hlídá, že otevřené okno ani karta nepřetékají z obrazovky.
      const moje = dlazdice.map((d, i) => [...d, i % 2 === 1]).filter((_, i) => i % dilu === dilDlazdic - 1).sort((a, b) => a[3] - b[3]);
      const pretece = [];
      let naTelefonu = false;
      for (const [klic, , skupina, telefon] of moje) {
        if (PRESKOCIT.has(klic)) continue;
        if (telefon && !naTelefonu) {
          naTelefonu = true;
          await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click(); });
          await page.setViewportSize({ width: 390, height: 844 });
          await page.waitForTimeout(500);
        }
        const uklid = await page.evaluate(() => {
          let n = 0;
          for (const cb of document.querySelectorAll('#vrstvy input[type=checkbox]:checked')) if (cb.id.startsWith('vrstva-') && !window.__zapnutePred.includes(cb.id)) { cb.click(); n += 1; }
          const tema = document.getElementById('tema-vyber');
          if (tema && tema.value !== 'zadne') { tema.value = 'zadne'; tema.dispatchEvent(new Event('change')); n += 1; }
          return n;
        });
        if (uklid) await page.waitForTimeout(600);
        await page.evaluate(() => {
          for (const d of document.querySelectorAll('dialog[open]')) d.close();
          document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click();
          for (const r of document.querySelectorAll('iframe.tisk-ramec')) r.remove();
          const st = document.getElementById('stav');
          st.hidden = true;
          st.textContent = '';
          const m = window.globus.map;
          window.__pred = { stred: m.getCenter().toArray().join(), zoom: m.getZoom(), vrstvy: m.getStyle().layers.filter((l) => l.layout?.visibility !== 'none').length,
            zaskrtnute: document.querySelectorAll('#vrstvy input[type=checkbox]:checked').length, legenda: document.getElementById('legenda-mapy')?.textContent || '' };
        });
        // Jako dítě: List na stránce skupiny, klepnutí na dlaždici (List se zavře a dlaždice se spustí).
        await page.evaluate((s) => { const o = window.globus.ovladani; o.zavri(); o.otevri(`skupina:${s}`, { fokus: false }); }, skupina);
        await page.waitForSelector('#list:not([hidden]) .list-dlazdice', { timeout: 30_000 });
        const nasel = await page.evaluate((k) => {
          const najdi = () => document.querySelector(`#list-telo .list-dlazdice[data-klic="${k}"]`);
          // Dlouhá témata (Kvízy) ukazují jen prvních osm dlaždic – dítě klepne na „Ukázat všech“.
          for (let i = 0, t; i < 20 && !najdi() && (t = document.querySelector('#list-telo .list-vsechny')); i++) t.click();
          const b = najdi();
          if (b?.classList.contains('zapnuto')) return 'zapnuto'; // režim už je zapnutý (✓) – klepnutí nic dalšího nedělá
          window.__pred.stranka = window.globus.ovladani.stranka;
          b?.click();
          return !!b;
        }, klic);
        if (nasel === 'zapnuto') { await page.evaluate(() => window.globus.ovladani.zavri()); continue; }
        if (!nasel) { nic.push(`${klic} (dlaždice chybí)`); continue; }
        const odezvaDlazdice = (timeout) => page.waitForFunction(() => {
          const m = window.globus.map;
          const p = window.__pred;
          const st = document.getElementById('stav');
          const o = window.globus.ovladani;
          // Klepnutí, které se neprojevilo (List pořád na stejné stránce), není odezva. Jiná stránka Listu (Bez internetu,
          // Moje na mapě) ano.
          if (o.otevreny && o.stranka === p.stranka) return false;
          return !!document.querySelector('dialog[open]') || !document.getElementById('info').hidden || window.globus.kviz.otevreny || o.otevreny
            || (!st.hidden && st.textContent.trim()) || !!document.querySelector('iframe.tisk-ramec') || m.isMoving()
            || m.getCenter().toArray().join() !== p.stred || Math.abs(m.getZoom() - p.zoom) > 0.01
            || m.getStyle().layers.filter((l) => l.layout?.visibility !== 'none').length !== p.vrstvy
            // Vrstva se na pomalém stroji kreslí dlouho – stačí, že se zaškrtla nebo objevila v legendě.
            || document.querySelectorAll('#vrstvy input[type=checkbox]:checked').length !== p.zaskrtnute
            || (document.getElementById('legenda-mapy')?.textContent || '') !== p.legenda;
        }, null, { timeout, polling: 100 }).then(() => true).catch(() => false);
        // Vrstvy z modulů (sopky, koruna, jezera…) se na vytíženém GitHubu načítají i přes 20 s – dát jim ještě chvíli.
        let odezva = await odezvaDlazdice(20_000);
        if (!odezva) {
          console.log(`  (dlaždice ${klic} dlouho bez odezvy – čekám déle)`);
          odezva = await odezvaDlazdice(30_000);
        }
        if (!odezva) nic.push(klic);
        proklikano += 1;
        if (odezva) {
          // Nic nepřetéká: stránka ani otevřené okno (karta) do stran – obsah okna se vejde na šířku.
          await page.waitForTimeout(250);
          const mimo = await page.evaluate(() => {
            const out = [];
            if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`stránka ${document.documentElement.scrollWidth} px`);
            for (const el of [...document.querySelectorAll('dialog[open]'), document.querySelector('#info:not([hidden])'), document.querySelector('#list:not([hidden])')].filter(Boolean)) {
              const r = el.getBoundingClientRect();
              const jmeno = el.id || el.className;
              if (r.left < -1 || r.right > innerWidth + 1) out.push(`${jmeno} mimo obrazovku (${Math.round(r.left)}–${Math.round(r.right)})`);
              if (el.scrollWidth > el.clientWidth + 2) out.push(`${jmeno} obsah širší o ${el.scrollWidth - el.clientWidth} px`);
            }
            return out;
          });
          if (mimo.length) pretece.push(`${klic}${telefon ? ' (telefon)' : ''}: ${mimo.join(', ')}`);
        }
        await page.evaluate(() => { if (window.globus.kviz.otevreny) window.globus.kviz.zavri(); window.globus.ovladani.zavri(); });
      }
      if (naTelefonu) await page.setViewportSize({ width: 1280, height: 800 });
      await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); document.querySelector('#info:not([hidden]) .info-ovladani .zavrit')?.click(); });
      // Režimy otevřené poslední dlaždicí (Dřív a dnes, stroj času…) zavřít – jinak glóbus po obnově grafiky nemá popisky.
      await page.evaluate(() => { for (const b of document.querySelectorAll('.cas-panel:not([hidden]) .cas-hlava .zavrit')) b.click(); });
      // Vrstvy zapnuté dlaždicemi se po načtení stránky (níže) vrátí, jak byly.
      await page.evaluate((n) => { if (n) localStorage.setItem('globus-nastaveni', n); }, nastaveniPred);
      ocekavej(proklikano > 45 / dilu && nic.length === 0, `dlaždice Objevuj, které nic neudělaly: ${nic.join(', ')} (proklikáno ${proklikano})`);
      ocekavej(!pretece.length, `dlaždice Objevuj, po kterých něco přetéká z obrazovky: ${pretece.join('; ')}`);

      // Rozehrané pexeso: po první dvojici se uloží a jde dohrát.
      const pexeso = await page.evaluate(async () => {
        localStorage.removeItem('globus-pexeso');
        const hry = window.globus.hry;
        const puvodni = { ...hry.n.pexeso };
        Object.assign(hry.n.pexeso, { druh: 'vlajky', oblast: 'evropa', pary: 6, hraci: 2 });
        await hry.pexeso();
        const karty = window.globus.pexesoKarty;
        const i = 0;
        const j = karty.findIndex((k, x) => x !== i && k.par === karty[i].par);
        const prvky = document.querySelectorAll('#hry-obsah .pexeso-karta');
        prvky[i].click();
        prvky[j].click();
        const ulozeno = JSON.parse(localStorage.getItem('globus-pexeso') || 'null');
        hry.nastaveniPexesa();
        const tl = [...document.querySelectorAll('#hry-obsah button')].find((b) => /Dohrát rozehranou hru/.test(b.textContent));
        const text = tl?.textContent;
        tl?.click();
        await new Promise((ok) => setTimeout(ok, 100));
        const v = { nalezene: ulozeno?.nalezene.length, text, naDesce: document.querySelectorAll('#hry-obsah .pexeso-karta.nalezena:disabled').length,
          body: document.querySelector('#hry-obsah .kviz-hrac.na-rade')?.textContent };
        Object.assign(hry.n.pexeso, puvodni);
        localStorage.removeItem('globus-pexeso');
        return v;
      });
      ocekavej(pexeso.nalezene === 2 && /1 z\s6 dvojic/.test(pexeso.text || '') && pexeso.naDesce === 2 && /Hráč 1: ★ 1/.test(pexeso.body || ''), `rozehrané pexeso (${JSON.stringify(pexeso)})`);

      // Obnova po ztrátě grafiky (WebGL): glóbus to řekne a sám se obnoví. Pohled na Evropu – poslední dlaždice mohla
      // skončit nad oceánem, kde žádný popisek státu není (a čekání na glóbus by ho nedočkalo).
      await page.evaluate(() => void window.globus.map.jumpTo({ center: [15, 48], zoom: 2.5, pitch: 0, bearing: 0 }));
      await page.evaluate(() => { window.__ztrata = window.globus.map.painter.context.gl.getExtension('WEBGL_lose_context'); window.__ztrata.loseContext(); });
      await cekejNa(page, 'hláška po ztrátě grafiky', () => /odpočinul/.test(document.getElementById('stav').textContent));
      await page.evaluate(() => window.__ztrata.restoreContext());
      await cekejNa(page, 'glóbus je zpátky po obnově grafiky', () => /Glóbus je zpátky/.test(document.getElementById('stav').textContent), null, 30_000);
      await cekejNaGlobus(page);

      // Poslední pohled: bez #pohled= v adrese se glóbus otevře tam, kde se minule skončilo (Tokio).
      await page.evaluate(() => localStorage.setItem('globus-pohled', JSON.stringify({ c: [139.7, 35.7], z: 5, b: 0, p: 0, t: Date.now() })));
      await page.goto(`${ADRESA}/`, OTEVRI);
      await page.waitForFunction(() => window.globus?.map?.isStyleLoaded(), null, { timeout: 90_000 });
      const pohled = await page.evaluate(() => { const m = window.globus.map; const c = m.getCenter(); return { lng: +c.lng.toFixed(1), lat: +c.lat.toFixed(1), zoom: +m.getZoom().toFixed(1) }; });
      await page.evaluate(() => localStorage.removeItem('globus-pohled'));
      ocekavej(Math.abs(pohled.lng - 139.7) < 1 && Math.abs(pohled.lat - 35.7) < 1 && Math.abs(pohled.zoom - 5) < 0.5, `poslední pohled (${JSON.stringify(pohled)})`);
    }

    krok('odkaz s výzvou pro kamaráda');
    if (!vyzva) {
      // Část testu bez kvízů (souběžné části na GitHubu): výzvu si vyrobit z jednoho kvízu.
      await spust('kviz');
      await page.waitForSelector('#kviz:not([hidden]) .tlacitko-start', { timeout: 30_000 });
      await klikni(page, '#kviz .tlacitko-start');
      await page.waitForSelector('#kviz .kviz-hlava', { timeout: 30_000 });
      vyzva = await page.evaluate(() => {
        const k = window.globus.kviz;
        return { t: k.nastaveni.tema, r: k.rezim, k: k.otazky.map((p) => p.klic), b: 7, z: k.otazky.length };
      });
      await klikni(page, '#kviz > .zavrit');
    }
    vyzva = { ...vyzva, s: 75 }; // čas kamaráda (D070): 1:15
    const token = Buffer.from(JSON.stringify(vyzva)).toString('base64url');
    await page.goto(`${ADRESA}/?vyzva=${token}#pohled=2.5/48/15`, OTEVRI);
    await page.waitForSelector('#kviz:not([hidden]) .tlacitko-start:has-text("Přijmout výzvu")', { timeout: 90_000 });
    ocekavej(/za 1:15/.test(await page.textContent('#kviz')), 'výzva ukáže i čas kamaráda');
    await klikni(page, '#kviz .tlacitko-start');
    await page.waitForSelector('#kviz .kviz-hlava', { timeout: 30_000 });
    const stejne = await page.evaluate((k) => JSON.stringify(window.globus.kviz.otazky.map((p) => p.klic)) === JSON.stringify(k), vyzva.k);
    ocekavej(stejne, 'výzva má stejné otázky jako kamarád');
    await klikni(page, '#kviz > .zavrit');

    krok('odkaz na stát a na výpravu');
    // Zkratky aplikace (manifest) a odkazy na hru: ?akce=kviz otevře kvíz, neznámá akce jen ohlásí.
    await page.goto(`${ADRESA}/?akce=kviz#pohled=2.5/48/15`, OTEVRI);
    await page.waitForSelector('#kviz:not([hidden]) .tlacitko-start', { timeout: 90_000 });
    await klikni(page, '#kviz > .zavrit');
    await page.goto(`${ADRESA}/?lekce=symboly#pohled=2.5/48/15`, OTEVRI);
    await page.waitForFunction(() => /Státní symboly/.test(document.querySelector('#skola:not([hidden])')?.textContent || ''), null, { timeout: 90_000 });
    await page.goto(`${ADRESA}/?akce=nesmysl#pohled=2.5/48/15`, OTEVRI);
    await page.waitForFunction(() => /z\sodkazu tu nemám/.test(document.getElementById('oznameni')?.textContent || ''), null, { timeout: 90_000 });
    // Zastávky tras na garon.cz: s &hned=1 začne kvíz rovnou první otázkou a Souboj Rychlou hrou, bez nastavování.
    await page.goto(`${ADRESA}/?akce=kvizZvuky&hned=1#pohled=2.5/48/15`, OTEVRI);
    await page.waitForSelector('#kviz:not([hidden]) .kviz-hlava', { timeout: 90_000 });
    ocekavej(await page.evaluate(() => window.globus.kviz.nastaveni.tema === 'zvuky' && !!document.querySelector('#kviz audio') && !document.querySelector('#kviz .kviz-hned')),
      'odkaz s &hned=1 otevře rovnou první otázku kvízu');
    await klikni(page, '#kviz > .zavrit');
    await page.evaluate(() => { for (const k of ['globus-souboj-hra', 'globus-souboj-navod']) localStorage.removeItem(k); });
    await page.goto(`${ADRESA}/?akce=souboj&hned=1#pohled=2.5/48/15`, OTEVRI);
    await page.waitForSelector('#souboj:not([hidden]) .souboj-navod-hrat', { timeout: 90_000 });
    await klikni(page, '#souboj .souboj-navod-hrat');
    await page.waitForFunction(() => window.globus.souboj?.hra?.mapa === 'cesko' && window.globus.souboj.hra.hraci.length === 2, null, { timeout: 60_000 });
    ocekavej(await page.evaluate(() => !document.querySelector('#souboj .souboj-rychla')), 'odkaz s &hned=1 rozehraje Souboj o mapu na krajích Česka');
    await page.evaluate(() => window.globus.souboj.zavri({ ulozit: false }));
    // List k tisku se z odkazu nejdřív ukáže celý na šířku okna, do tisku jde až tlačítkem.
    await page.goto(`${ADRESA}/?akce=tiskMapyPokladu#pohled=2.5/48/15`, OTEVRI);
    await page.waitForFunction(() => document.querySelector('dialog.tisk-list[open] iframe')?.style.transform, null, { timeout: 90_000 });
    const list = await page.evaluate(() => {
      const d = document.querySelector('dialog.tisk-list');
      const [papir, ram] = ['.tisk-papir', 'iframe'].map((v) => d.querySelector(v).getBoundingClientRect());
      return { nadpis: d.querySelector('iframe').contentDocument.querySelector('h1').textContent, tiskne: !!document.querySelector('iframe.tisk-ramec'),
        vejdeSe: ram.left >= papir.left && ram.right <= papir.right + 1 && ram.bottom <= papir.bottom + 1 && papir.height - ram.height < 90 };
    });
    ocekavej(/Mapa pokladu/.test(list.nadpis) && !list.tiskne && list.vejdeSe, `list k tisku z odkazu se nejdřív ukáže (${JSON.stringify(list)})`);
    await klikni(page, 'dialog.tisk-list .tlacitko-start');
    await page.waitForSelector('iframe.tisk-ramec', { state: 'attached', timeout: 10_000 });
    await klikni(page, 'dialog.tisk-list .zavrit');
    await page.waitForFunction(() => !document.querySelector('dialog.tisk-list') && !window.globus.nahledTisku, null, { timeout: 10_000 });
    await page.goto(`${ADRESA}/?stat=FRA#pohled=2.5/48/15`, OTEVRI);
    await page.waitForFunction(() => document.querySelector('#info:not([hidden]) h2')?.textContent.includes('Francie'), null, { timeout: 90_000 });
    krok('odkaz s pasem z jiného zařízení');
    if (!odkazPasu) {
      // Část testu bez přenosu pasu: odkaz vyrobit teď (v pasu je aspoň Francie z odkazu na stát).
      await spust('pas');
      await page.waitForSelector('dialog#pas[open] .pas-denik', { timeout: 30_000 });
      await klikni(page, '#pas .pas-prenos button');
      await page.waitForSelector('#pas .prenos-qr svg', { timeout: 30_000 });
      odkazPasu = await page.inputValue('#pas .kviz-odkaz');
      await page.keyboard.press('Escape');
    }
    await page.goto(`${odkazPasu.split('#')[0]}#pohled=2.5/48/15`, OTEVRI);
    await page.waitForSelector('dialog#pas[open] .tlacitko-start', { timeout: 90_000 });
    await klikni(page, '#pas .tlacitko-start');
    await page.waitForSelector('dialog#pas[open] .pas-denik', { timeout: 30_000 });
    await page.keyboard.press('Escape');

    await page.goto(`${ADRESA}/?vyprava=vltava#pohled=2.5/48/15`, OTEVRI);
    await page.waitForSelector('#vyprava:not([hidden]) .vyprava-krok-text', { timeout: 90_000 });
    // V Praze se Vltava zvýrazní podrobnou českou řekou (ne hrubou světovou čarou).
    await page.evaluate(() => { const v = window.globus.vypravy; v.krok = 5; v.ukazKrok(); });
    await page.waitForFunction(() => window.globus.vypravy.zvyraznene.some(([z]) => z === 'cz-reky'), null, { timeout: 60_000, polling: 500 });

    ocekavej(chyby.length === 0, `bez chyb v konzoli:\n${chyby.join('\n')}`);
    console.log('Vše v pořádku ✔');
  } catch (e) {
    console.error(e.message);
    // Řádek testu, na kterém to spadlo (v části z test_casti.cjs je to řádek sestaveného souboru .test_cast_N.cjs).
    console.error((e.stack || '').split('\n').filter((l) => /test_(web|cast)/.test(l)).slice(0, 3).join('\n'));
    if (posledniEvaluate) console.error(`poslední page.evaluate: ${posledniEvaluate}`);
    if (chyby.length) console.error(chyby.join('\n'));
    // Co bylo na stránce otevřené – pomůže najít příčinu, když test spadne jen na GitHubu.
    const stavStranky = await page.evaluate(() => ({
      body: document.body.className,
      panely: [...document.querySelectorAll('aside.panel, section.panel, dialog[open]')].filter((el) => !el.hidden).map((el) => el.id || el.className),
      vrstvy: [...document.querySelectorAll('input[id^="vrstva-"]:checked')].map((el) => el.id),
      pravek: window.globus?.pravek?.otevreno, kviz: window.globus?.kviz?.otevreny, info: document.querySelector('#info:not([hidden]) h2')?.textContent,
    })).catch((err) => err.message);
    console.error('stav stránky:', JSON.stringify(stavStranky));
    await page.screenshot({ path: path.join(require('os').tmpdir(), 'globus-test.png') }).catch(() => {});
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
})();
