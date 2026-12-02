# Knihovny v `assets/vendor/`

Cizí knihovny jsou uložené přímo v repozitáři (žádný balíčkovač ani CDN), aby glóbus fungoval i bez internetu
a nezávisel na cizích serverech. Každá složka má u sebe text licence.

| Složka | Knihovna | Verze | Licence | K čemu |
|---|---|---|---|---|
| `maplibre-gl/` | [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js) | 6.18.0 | BSD-3-Clause | glóbus a mapa (vektorové i rastrové vrstvy) |
| `d3/` | [d3-array](https://github.com/d3/d3-array), [d3-geo](https://github.com/d3/d3-geo) | 3.2.4, 3.1.1 | ISC | vlastní mapy k tisku, glóbus k vystřižení (projekce) |
| `aladin-lite/` | [Aladin Lite](https://github.com/cds-astro/aladin-lite) | 3.9.4 | LGPL-3.0-or-later | noční obloha dalekohledem (snímky HiPS z CDS); vypnuté odesílání statistiky (`yg.log`) |
| `astronomy/` | [Astronomy Engine](https://github.com/cosinekitty/astronomy) | – | MIT | polohy planet, Měsíce a zatmění (Dnes večer na obloze) |
| `satellite/` | [satellite.js](https://github.com/shashwatak/satellite-js) | – | MIT | dráha ISS z prvků TLE |
| `qrcode/` | [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) | – | MIT | QR kódy na pracovních listech a pro přenos pasu |

Jak knihovnu aktualizovat: nahradit soubory ve složce (i licenci), opravit verzi v téhle tabulce, spustit
`python3 tools/verze.py` a celý test (`node tools/test_web.cjs`). U Aladin Lite znovu vypnout odesílání statistiky.
