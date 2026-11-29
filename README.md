# Glóbus – atlas světa česky

Interaktivní 3D glóbus s českými názvy a mapami k tisku. Běží jako statický web na GitHub Pages – bez serveru, bez přihlašování a bez API klíčů.

**Web:** https://garon92.github.io/svet/

## Co umí

- **3D glóbus** se satelitními snímky, který jde otáčet, přibližovat a naklánět (nebo přepnout na plochou mapu).
- **Podklady:** satelit (Esri), politická mapa jako ve školním atlase (pastelové státy + stínovaný reliéf), přírodní Blue Marble (NASA), podrobná mapa OpenStreetMap a noční Země se světly měst (NASA).
- **České názvy** států, hlavních měst a velkoměst, moří a oceánů, řek, jezer, pohoří a hor (s výškou), pouští, nížin, ostrovů, poloostrovů, mysů a vodopádů.
- **Další vrstvy:** hranice států, světadíly barevně, rovník, obratníky, polární kruhy a zeměpisná síť, hory ve 3D (terén).
- **Klik na stát** ukáže vlajku, hlavní město, světadíl, počet obyvatel, rozlohu, úryvek z české Wikipedie a odkazy na mapy k tisku.
- **Fotky podle toho, kam se přiblížíš** (stačí zapnout ve vrstvách a přiblížit se na město nebo krajinu):
  - fotky z [Wikimedia Commons](https://commons.wikimedia.org/) s autorem a licencí,
  - zajímavá místa z [české Wikipedie](https://cs.wikipedia.org/),
  - zvířata a rostliny pozorované v okolí z [iNaturalist](https://www.inaturalist.org/) (česká jména, kde existují).
- **Hledání** států, měst, řek, hor, moří… bez ohledu na diakritiku („vltava“, „cesko“).
- **Kvíz „slepá mapa“** (tlačítko Kvíz): názvy zmizí a hraje se v 10 otázkách –
  *Najdi stát* (ukáže se název a vlajka, klikneš na mapu, máš 3 pokusy) nebo *Poznej stát* (stát svítí žlutě, vybereš ze 4 názvů).
  Volí se oblast (světadíl nebo celý svět) a obtížnost (bez malých států / všechny státy); rekordy si pamatuje prohlížeč.
- **Mapy ke stažení** pro všech 7 oblastí, včetně nových slepých a obrysových map.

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
.venv/bin/python tools/render_slepe_mapy.py                             # slepé a obrysové mapy do mapy/
.venv/bin/python tools/build_katalog.py                                 # náhledy a katalog map
```

- `tools/build_data.py` stáhne Natural Earth (do `tools/zdroje/`, není v gitu), doplní české názvy z Wikidat
  (uložené v `tools/wikidata_cs.json`, takže další build funguje i bez sítě), zjednoduší geometrii a zapíše `data/*.json`.
- Ruční opravy názvů jsou v `tools/nazvy_opravy.json` (např. Kongo, Eswatini, Dodoma jako hlavní město Tanzanie).
- Krym je stejně jako na tištěných mapách součástí Ukrajiny.
- `tools/render_slepe_mapy.py` kreslí mapy ve dvojnásobném rozlišení a zmenšuje je (vyhlazené čáry);
  zobrazení a výřezy jsou v `tools/cartography_config.json`.

Web nemá žádný build krok – `index.html` + `assets/` + `data/` + `mapy/` se servírují tak, jak jsou.
Po změně skriptů nebo stylů v `assets/` spusť `python3 tools/verze.py` – doplní k odkazům verzi podle obsahu,
aby prohlížeče nemíchaly novou stránku se starým skriptem z mezipaměti (GitHub Pages ji drží 10 minut).
Pro lokální vyzkoušení stačí `python3 -m http.server` v kořeni repozitáře a otevřít http://localhost:8000.

## Zdroje a licence

- Geografická data: [Natural Earth](https://www.naturalearthdata.com/) (public domain).
- České názvy, počet obyvatel a rozloha: [Wikidata](https://www.wikidata.org/) (CC0).
- Satelitní snímky: Esri World Imagery (© Esri, Maxar, Earthstar Geographics) – podle podmínek Esri.
- Blue Marble a Black Marble: [NASA GIBS](https://earthdata.nasa.gov/gibs) (volné užití).
- Podrobná mapa: © přispěvatelé [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL).
- Výškový model pro 3D terén a reliéf: [Mapzen Terrain Tiles na AWS](https://registry.opendata.aws/terrain-tiles/).
- Fotky a texty se načítají živě z Wikimedia Commons, Wikipedie a iNaturalist; u každé fotky je uveden autor a licence.
- Vlajky: [flagcdn.com](https://flagcdn.com/) (public domain).
- Knihovna mapy: [MapLibre GL JS](https://maplibre.org/) 6.18.0 (BSD-3), písmo Noto Sans (SIL OFL).
- Koláže v mapách 03 byly vytvořeny generátorem obrázků (AI), ostatní mapy jsou vykreslené ze skutečných dat.
