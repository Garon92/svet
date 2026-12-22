// node --test tools/test_planeta_shora.mjs
// Zkouška měřidla tools/planeta_shora.py na umělých obrazech, bez sítě a hry.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const python = (...a) => spawnSync('python3', a, { encoding: 'utf8', env: { ...process.env, PLANETA_FOTO: slozka } });
let slozka = '';
const chybi = python('-c', 'import numpy, PIL').status !== 0 && 'Chybí numpy nebo Pillow.';

// Každá varianta je „hra“ nad stejnou předlohou: náhodné záhony, cesty a dům.
const PRIPRAVA = `
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
S = os.environ["PLANETA_FOTO"]
n = 1024
g = np.random.default_rng(7)
def obraz(posun=(0, 0), strana=400, jas=1., prohod=False, dum=None):
    k = n / strana
    o = Image.new("RGB", (n, n), (104, 118, 72))
    d = ImageDraw.Draw(o)
    gen = np.random.default_rng(3)
    for _ in range(150):
        x, y, w, h = gen.uniform(-30, n, 2).tolist() + gen.uniform(20, 120, 2).tolist()
        b = tuple(int(v) for v in gen.integers(60, 190, 3))
        d.rectangle((x + posun[0] * k, y + posun[1] * k, x + w + posun[0] * k, y + h + posun[1] * k), fill=b)
    if dum:
        d.rectangle((n / 2 - 30 * k, n / 2 - 30 * k, n / 2 + 30 * k, n / 2 + 30 * k), fill=dum)
    a = np.asarray(o, np.float32) * jas
    if prohod: a = a[..., [2, 0, 1]]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
def uloz(cesta, o):
    os.makedirs(os.path.dirname(cesta), exist_ok=True); o.save(cesta)
STRECHA = (150, 80, 60)
predloha = {400: obraz(dum=STRECHA), 4000: obraz(strana=4000)}
if len(sys.argv) > 1: predloha[400] = obraz((float(sys.argv[1]), 0), dum=STRECHA)
for s, o in predloha.items(): uloz(f"{S}/predlohy/telc-shora{s}.png", o)
domy = [{"p": [[-30, -30], [30, -30], [30, 30], [-30, 30]], "vyska": 8}]
popis = {"voda400": "0" * 200 ** 2, "voda4000": "0" * 250 ** 2, "domy": domy}
for jmeno, o in {
    "stejna": obraz(dum=STRECHA), "posunuta": obraz((8, 0), dum=STRECHA), "sever": obraz((0, -5), dum=STRECHA),
    "prohozena": obraz(prohod=True, dum=STRECHA), "tmavsi": obraz(jas=.8, dum=STRECHA), "fialovy-dum": obraz(dum=(200, 0, 220)),
}.items():
    uloz(f"{S}/{jmeno}/telc-shora400.png", o)
    uloz(f"{S}/{jmeno}/telc-shora4000.png", predloha[4000])
    json.dump(popis, open(f"{S}/{jmeno}/telc.json", "w"))
`;
const VARIANTY = ['stejna', 'posunuta', 'sever', 'prohozena', 'tmavsi', 'fialovy-dum'];

function zmer(...posunPredlohy) {
  slozka = mkdtempSync(join(tmpdir(), 'planeta-shora-'));
  try {
    for (const beh of [python('-c', PRIPRAVA, ...posunPredlohy), python(new URL('./planeta_shora.py', import.meta.url).pathname, ...VARIANTY)]) {
      assert.equal(beh.status, 0, beh.stderr);
    }
    const v = JSON.parse(readFileSync(join(slozka, 'shora.json'), 'utf8'));
    return Object.fromEntries(VARIANTY.map(k => [k, v[k].telc]));
  } finally { rmSync(slozka, { recursive: true, force: true }); }
}

test('Měřidlo pozná shodu, posun na metr i špatné barvy', { skip: chybi }, () => {
  const v = zmer();
  assert.ok(Math.hypot(...v.stejna.posun) < .4 && v.stejna.zem < 1 && v.stejna.vyrez < 1);
  assert.ok(Math.abs(v.posunuta.posun[0] - 8) < .4 && Math.abs(v.posunuta.posun[1]) < .4, 'naměřeno ' + v.posunuta.posun);
  assert.ok(Math.abs(v.sever.posun[1] + 5) < .4, 'naměřeno ' + v.sever.posun);
  assert.ok(v.prohozena.zem > 20, 'prohozené barvy: ' + v.prohozena.zem);
  // Rovnoměrně tmavší snímek je jen jiná expozice, tvar barev se nemění.
  assert.ok(v.tmavsi.zem < 6, 'tmavší snímek: ' + v.tmavsi.zem);
  // Střecha se do země nepočítá, měří se zvlášť.
  assert.ok(v['fialovy-dum'].zem < 1, 'dům se započítal do země: ' + v['fialovy-dum'].zem);
  assert.ok(v['fialovy-dum'].strechy.median > 40 && v.stejna.strechy.median < 1);
});

test('Posunutá předloha se ve výsledku projeví a nejde přehlédnout', { skip: chybi }, () => {
  const v = zmer('8');
  assert.ok(Math.abs(v.stejna.posun[0] + 8) < .4, 'naměřeno ' + v.stejna.posun);
  assert.ok(v.stejna.zem > 5);
});
