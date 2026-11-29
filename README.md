# Glóbus – atlas světa česky

Interaktivní 3D glóbus s českými názvy a mapami k tisku. Běží jako statický web na GitHub Pages – bez serveru, bez přihlašování a bez API klíčů.

**Web:** https://garon92.github.io/svet/

## Co umí

- **3D glóbus** se satelitními snímky, který jde otáčet, přibližovat a naklánět (nebo přepnout na plochou mapu).
- **Podklady:** satelit (Esri), politická mapa jako ve školním atlase (pastelové státy + stínovaný reliéf),
  **podrobná mapa s českými názvy** (OpenFreeMap – Vídeň, Mnichov, Drážďany až po vesnice a ulice),
  **včerejší snímek celé Země i s mraky** (NASA), přírodní Blue Marble a noční Země se světly měst.
- **České názvy** států, hlavních měst a velkoměst, moří a oceánů, řek, jezer, pohoří a hor (s výškou), pouští, nížin,
  ostrovů, poloostrovů, mysů a vodopádů. Zbytky anglických názvů z Wikidat se převádějí na české („Cree Lake“ → „jezero Cree“).
- **Česko podrobně** (po přiblížení): 14 krajů, krajská a další města nad 20 000 obyvatel, 60 řek, vodní nádrže,
  pohoří s nejvyššími vrcholy, nížiny a pánve, 4 národní parky a 27 CHKO – vše s kartou a článkem z Wikipedie.
- **Karta státu:** vlajka, hlavní město, obyvatelé, rozloha, jazyky, měna, nejvyšší hora, **místní čas** (i rozdíl oproti nám),
  **srovnání s Českem** („Německo je 4,5× větší…“), **sousedé** (klikací), **hymna k přehrání** a úryvek z Wikipedie.
- **Živá Země:** stín noci podle toho, kde právě svítí Slunce, časová pásma s aktuálním časem, zemětřesení za posledních
  7 dní (USGS) a poloha Mezinárodní vesmírné stanice ISS i s dráhou (dá se sledovat).
- **Zajímavosti:** zvířata světa (kde žije lev, klokan, panda…) a 1 200 památek UNESCO s fotkou.
- **Fotky podle toho, kam se přiblížíš:** Wikimedia Commons, zajímavá místa z české Wikipedie a zvířata a rostliny z iNaturalist.
- **Hledání** států, měst, krajů, řek, hor, parků, památek i zvířat bez ohledu na diakritiku („vltava“, „snezka“).
- **Kvíz „slepá mapa“** (tlačítko Kvíz), 10 otázek v kole:
  - témata **státy, hlavní města, vlajky, řeky, pohoří, moře a oceány** a pro **Česko kraje, krajská města, řeky a hory**,
  - *Najdi na mapě* (ukáže se název, klikneš na mapu, 3 pokusy) nebo *Poznej* (místo svítí, vybereš ze 4 názvů),
  - oblast (světadíl nebo celý svět), obtížnost, rekordy, **„Procvič chyby“** (kvíz si pamatuje, co se plete) a předčítání otázek.
- **Předčítání česky** 🔊 – názvy v kartách i otázky kvízu přečte český hlas zařízení (iPad, Mac, Android…).
- **Vlastní mapa k tisku** (tlačítko s tiskárnou): z toho, co je vidět na glóbu, udělá A4 – slepou mapu, mapu s názvy, nebo
  **pracovní list** s čísly (PDF má i stranu k doplnění a řešení). Čísluje státy, hlavní města, řeky, nebo kraje, města,
  řeky a hory Česka.
- **Mapy ke stažení** pro všech 7 oblastí a Česko, včetně slepých a obrysových map.

## Mapy ke stažení

Složka [`mapy/`](mapy/) – pro Evropu, Afriku, Asii, Severní Ameriku, Jižní Ameriku, Austrálii a Oceánii a celý svět:

| Číslo | Mapa | Popis |
|---|---|---|
| 01 | Přírodní mapa | reliéf, řeky, jezera a hranice, bez popisků |
| 02 | Vlajková mapa | státy vyplněné vlajkami |
| 03 | Ilustrovaná koláž | příroda, zvířata, památky a lidé |
| 04 | Malovaná mapa | hory, lesy, pouště a moře jako obrázky |
| 05 | **Slepá mapa** | hranice států, řeky, jezera a tečky hlavních měst, bez názvů |
| 06 | **Obrysová mapa** | jen obrysy států a pobřeží – k vybarvení |
| 07 | **Slepá mapa s výškami** | jen Česko: barvy podle nadmořské výšky, řeky a nádrže |

Česko (`mapy/08_Cesko/`) má slepou mapu s kraji, řekami a krajskými městy, obrysovou mapu krajů k vybarvení
a slepou mapu s výškopisem (výšky z Terrarium/AWS).

Všechny mapy jsou PNG **3600 × 2400 px, 300 DPI, poměr 3 : 2** (tisk 30 × 20 cm nebo A4 na šířku).
Slepé a obrysové mapy mají navíc **PDF připravené přímo na A4 na šířku** (`…_A4.pdf`, obrázek se vkládá beze ztráty kvality).
Slepé mapy používají stejné zobrazení a výřez jako ostatní mapy téže oblasti, takže se dají přímo porovnávat.

### Jak přidat další mapu

1. Ulož PNG do složky oblasti a pojmenuj ho podle vzoru `01_Evropa_07_nazev_mapy_v1.png` (oblast, číslo, název, verze).
   Volitelně přidej PDF se stejným jménem a koncovkou `_A4.pdf`.
2. Spusť `python3 tools/build_katalog.py` – vytvoří náhledy a aktualizuje `mapy/katalog.json`.
3. Pro nový druh mapy doplň český název a popis do slovníku `DRUHY` v `tools/build_katalog.py`.
4. Commit + push – GitHub Pages web za chvíli aktualizuje.

## Jak data vznikla (a jak je vytvořit znovu)

Potřeba je Python 3.11+ a balíčky z `tools/requirements.txt`:

```bash
python3 -m venv .venv && .venv/bin/pip install -r tools/requirements.txt
.venv/bin/python tools/build_data.py --vlajky <složka s PNG vlajkami>   # vrstvy glóbu do data/
.venv/bin/python tools/build_cesko.py                                   # podrobné Česko do data/cesko_*.json
.venv/bin/python tools/render_slepe_mapy.py                             # slepé a obrysové mapy do mapy/
.venv/bin/python tools/build_katalog.py                                 # náhledy a katalog map
```

- `tools/build_data.py` stáhne Natural Earth (do `tools/zdroje/`, není v gitu), doplní české názvy, jazyky, měny,
  hymny a nejvyšší hory z Wikidat (uložené v `tools/wikidata_*.json`, takže další build funguje i bez sítě),
  spočítá sousedy a časová pásma, zjednoduší geometrii a zapíše `data/*.json` včetně památek UNESCO a zvířat.
- Ruční opravy jsou v `tools/nazvy_opravy.json` (názvy, např. Böhmerwald → Šumava, a údaje v kartě státu).
  Zvířata se upravují v `tools/zvirata.json`.
- `tools/build_cesko.py` stáhne přes Overpass API data o Česku z OpenStreetMap (kraje, řeky, nádrže, pohoří,
  národní parky, vrcholy, města) a doplní je z Wikidat.
- Krym je stejně jako na tištěných mapách součástí Ukrajiny.
- `tools/render_slepe_mapy.py` kreslí mapy ve dvojnásobném rozlišení a zmenšuje je (vyhlazené čáry);
  zobrazení a výřezy jsou v `tools/cartography_config.json`, Česko má vlastní nastavení v kódu.

Web nemá žádný build krok – `index.html` + `assets/` + `data/` + `mapy/` se servírují tak, jak jsou.
**Nasazení** dělá GitHub Actions (`.github/workflows/nasazeni.yml`): doplní k odkazům verzi podle obsahu (`tools/verze.py`,
aby prohlížeče nemíchaly novou stránku se starým skriptem z mezipaměti), otevře web v prohlížeči bez okna
(`tools/test_web.cjs` – glóbus, Česko, hledání, kvíz, tisk) a teprve když vše projde, zveřejní ho na GitHub Pages.
Pro lokální vyzkoušení stačí `python3 -m http.server` v kořeni repozitáře a otevřít http://localhost:8000.

## Zdroje a licence

- Geografická data: [Natural Earth](https://www.naturalearthdata.com/) (public domain).
- Česko: © [přispěvatelé OpenStreetMap](https://www.openstreetmap.org/copyright) – soubory `data/cesko_*.json` jsou
  z OpenStreetMap odvozené, a proto jsou pod licencí [ODbL](https://opendatacommons.org/licenses/odbl/).
- České názvy, počet obyvatel, rozloha, jazyky, měny, hymny, památky UNESCO: [Wikidata](https://www.wikidata.org/) (CC0).
- Hymny: nahrávky z [Wikimedia Commons](https://commons.wikimedia.org/) (u každé je odkaz na stránku souboru s licencí).
- Satelitní snímky: Esri World Imagery (© Esri, Maxar, Earthstar Geographics) – podle podmínek Esri.
- Blue Marble, Black Marble a denní snímek VIIRS: [NASA GIBS](https://earthdata.nasa.gov/gibs) (volné užití).
- Podrobná mapa: [OpenFreeMap](https://openfreemap.org/), © [OpenMapTiles](https://www.openmaptiles.org/),
  © přispěvatelé [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL).
- Zemětřesení: [USGS](https://earthquake.usgs.gov/) (public domain), poloha ISS: [wheretheiss.at](https://wheretheiss.at/).
- Časová pásma: tzdata (public domain) a Natural Earth.
- Výškový model pro 3D terén, reliéf a mapu Česka s výškami: [Mapzen Terrain Tiles na AWS](https://registry.opendata.aws/terrain-tiles/).
- Fotky a texty se načítají živě z Wikimedia Commons, Wikipedie a iNaturalist; u každé fotky je uveden autor a licence.
- Vlajky: [flagcdn.com](https://flagcdn.com/) (public domain).
- Knihovny: [MapLibre GL JS](https://maplibre.org/) 6.18.0 (BSD-3), [d3-geo](https://d3js.org/d3-geo) 3.1.1 (ISC),
  písmo Noto Sans (SIL OFL).
- Koláže v mapách 03 byly vytvořeny generátorem obrázků (AI), ostatní mapy jsou vykreslené ze skutečných dat.
