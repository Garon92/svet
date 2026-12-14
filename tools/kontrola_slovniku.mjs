#!/usr/bin/env node
// Kontrola anglického slovníku (dávka 592): každý anglický text patří jen k jednomu českému. Vypnutí anglického režimu
// vrací češtinu podle obráceného slovníku – dva české texty se stejným překladem by se po vypnutí zaměnily
// (třeba „Ukaž“ a „Ukaž mi to“ na „Show me“). Jen čte soubor, nic nestahuje.
// Spuštění z kořene repozitáře: node tools/kontrola_slovniku.mjs   (chyby → návratový kód 1)
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOREN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const soubor = process.argv[2] ? path.resolve(process.argv[2]) : path.join(KOREN, 'assets', 'anglicky-rezim.js');
const { SLOVNIK } = await import(pathToFileURL(soubor).href);

const podleAnglictiny = new Map();
for (const [cesky, anglicky] of Object.entries(SLOVNIK)) {
  podleAnglictiny.set(anglicky, [...(podleAnglictiny.get(anglicky) || []), cesky]);
}
const chyby = [...podleAnglictiny].filter(([, ceske]) => ceske.length > 1)
  .map(([anglicky, ceske]) => `„${anglicky}“ je překladem ${ceske.map((c) => `„${c}“`).join(' i ')}`);

if (chyby.length) {
  console.error(`Anglický slovník: ${chyby.length}× stejný překlad pro různé české texty (po vypnutí režimu by se zaměnily):`);
  for (const c of chyby) console.error(`  ${c}`);
  process.exit(1);
}
console.log(`Anglický slovník: ${Object.keys(SLOVNIK).length} textů, každý anglický překlad patří jen k jednomu českému.`);
