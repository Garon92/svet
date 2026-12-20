# Knihovny v `assets/vendor/`

Cizí knihovny jsou uložené přímo v repozitáři (žádný balíčkovač ani CDN), aby glóbus fungoval i bez internetu
a nezávisel na cizích serverech. Každá složka má u sebe text licence.

| Složka | Knihovna | Verze | Licence | K čemu |
|---|---|---|---|---|
| `vektor/` | [Mapbox Vector Tile](https://github.com/mapbox/vector-tile-js), Point Geometry, pbf a lineclip | 3.0.0, 1.1.0, 5.2.1, 2.0.0 | [licence](vektor/LICENSE.txt) | [dekódování mapy pro online přistání](../../docs/planeta-online.md) |
| `three-187/` | [Three.js](https://github.com/mrdoob/three.js) | 0.187.0 | MIT | Živá planeta, soubory `build/three.{core,module}.js` z npm minifikované přes esbuild 0.28.2 (`--minify --legal-comments=inline`) |
| `maplibre-gl/` | [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js) | 6.18.0 | BSD-3-Clause | glóbus a mapa (vektorové i rastrové vrstvy) |
| `d3/` | [d3-array](https://github.com/d3/d3-array), [d3-geo](https://github.com/d3/d3-geo) | 3.2.4, 3.1.1 | ISC | vlastní mapy k tisku, glóbus k vystřižení (projekce) |
| `aladin-lite/` | [Aladin Lite](https://github.com/cds-astro/aladin-lite) | 3.9.4 | LGPL-3.0-or-later | noční obloha dalekohledem (snímky HiPS z CDS); vypnuté odesílání statistiky (`yg.log`) |
| `astronomy/` | [Astronomy Engine](https://github.com/cosinekitty/astronomy) | – | MIT | polohy planet, Měsíce a zatmění (Dnes večer na obloze) |
| `satellite/` | [satellite.js](https://github.com/shashwatak/satellite-js) | – | MIT | dráha ISS z prvků TLE |
| `qrcode/` | [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) | – | MIT | QR kódy na pracovních listech a pro přenos pasu |
| `mespeak-2.0.7/` | [meSpeak](https://www.masswerk.at/mespeak/) | 2.0.7 | GPL-3.0 | samostatný worker pro české čtení v zařízení bez českého hlasu |

Worker a slovník češtiny jsou beze změn z [vydání meSpeak 2.0.7](https://www.masswerk.at/mespeak/mespeak.zip?v=2.0.7) (SHA-256 `0f64d9659cff8551d16473b65fae6e02439292c249e0c2c76f602b16838e5156`).
[Zdrojový archiv](mespeak-2.0.7/source.zip) obsahuje plné zdrojové JS jádro, jeho fonetická data, slovník a zdroje, slovníky i pokyny pro sestavení původního [eSpeak / speak.js](https://github.com/kripken/speak.js/tree/9c6f642f7d78bab51d16b2e8b79cdf205643ec35). [Licence](mespeak-2.0.7/License.txt)

Jak knihovnu aktualizovat: nahradit soubory ve složce (i licenci), opravit verzi v téhle tabulce, spustit
`python3 tools/verze.py` a celý test (`node tools/test_web.cjs`). U Aladin Lite znovu vypnout odesílání statistiky.
