#!/usr/bin/env node
// Přehledy do README (K271, K296): seznam bodových vrstev s počty bodů a velikost dat (které soubory jsou největší).
// Bloky mezi značkami <!-- … začátek/konec --> v README.md přepíše; spouští ho tools/verze.py (ručně: node tools/prehled.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { KOREN, nactiVrstvy } from './nacti_vrstvy.mjs';

const { SADY, SADY2 } = await nactiVrstvy();
const cislo = (x) => x.toLocaleString('cs-CZ').replace(/\s/g, ' ');
const mb = (b) => `${(b / 1048576).toFixed(1).replace('.', ',')} MB`;

// ---------------------------------------------------------------- vrstvy
const vrstvy = Object.entries({ ...SADY, ...SADY2 }).map(([klic, d]) => [klic, d.ikona || '', d.nazev || klic, (d.body || []).length])
  .sort((a, b) => a[2].localeCompare(b[2], 'cs'));
const bodu = vrstvy.reduce((a, v) => a + v[3], 0);
const blokVrstev = [`Bodových vrstev je ${vrstvy.length} a mají dohromady ${cislo(bodu)} míst (\`assets/body-vrstvy.js\` a \`assets/sady2.js\`).`, '',
  '| Vrstva | Míst | | Vrstva | Míst |', '| --- | ---: | --- | --- | ---: |'];
const pul = Math.ceil(vrstvy.length / 2);
for (let i = 0; i < pul; i += 1) {
  const [a, b] = [vrstvy[i], vrstvy[i + pul]];
  blokVrstev.push(`| ${a[1]} ${a[2]} | ${a[3]} | | ${b ? `${b[1]} ${b[2]}` : ''} | ${b ? b[3] : ''} |`);
}

// ---------------------------------------------------------------- velikost dat
const DATA = path.join(KOREN, 'data');
const velikost = (p) => { const s = fs.statSync(p); return s.isDirectory() ? fs.readdirSync(p).reduce((a, f) => a + velikost(path.join(p, f)), 0) : s.size; };
const polozky = fs.readdirSync(DATA).filter((f) => !f.startsWith('.')).map((f) => {
  const p = path.join(DATA, f);
  const slozka = fs.statSync(p).isDirectory();
  return [slozka ? `data/${f}/` : `data/${f}`, velikost(p), slozka ? fs.readdirSync(p).length : 0];
}).sort((a, b) => b[1] - a[1]);
const celkem = polozky.reduce((a, x) => a + x[1], 0);
const blokDat = [`Složka \`data/\` má ${mb(celkem)} v ${polozky.length} souborech a složkách. Největší:`, '', '| Soubor | Velikost |', '| --- | ---: |',
  ...polozky.slice(0, 15).map(([f, b, n]) => `| \`${f}\`${n ? ` (${n} souborů)` : ''} | ${mb(b)} |`)];

// ---------------------------------------------------------------- zápis do README
const README = path.join(KOREN, 'README.md');
let text = fs.readFileSync(README, 'utf8');
for (const [jmeno, radky] of [['vrstvy', blokVrstev], ['data', blokDat]]) {
  const zacatek = `<!-- přehled ${jmeno}: začátek (doplňuje tools/prehled.mjs) -->`;
  const konec = `<!-- přehled ${jmeno}: konec -->`;
  const i = text.indexOf(zacatek);
  const j = text.indexOf(konec);
  if (i < 0 || j < i) throw new Error(`README.md: chybí značky ${zacatek} … ${konec}`);
  text = `${text.slice(0, i + zacatek.length)}\n${radky.join('\n')}\n${text.slice(j)}`;
}
if (text !== fs.readFileSync(README, 'utf8')) fs.writeFileSync(README, text);
console.log(`Přehled v README: ${vrstvy.length} vrstev, ${cislo(bodu)} míst, data ${mb(celkem)}`);
