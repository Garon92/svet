# Data atlasu

[Přehled projektu](../README.md) · [Zdroje a licence](../README.md#zdroje-a-licence)

## Jak data vznikla (a jak je vytvořit znovu)

Potřeba je Python 3.11+ a balíčky z `tools/requirements.txt`:

```bash
python3 -m venv .venv && .venv/bin/pip install -r tools/requirements.txt
.venv/bin/python tools/build_data.py --vlajky <složka s PNG vlajkami>   # vrstvy glóbu do data/
.venv/bin/python tools/build_cesko.py                                   # podrobné Česko do data/cesko_*.json
python3 tools/build_kraje_obsah.py                                       # co v kraji najdeš (spustí i build_cesko.py)
.venv/bin/python tools/render_slepe_mapy.py                             # slepé a obrysové mapy do mapy/
.venv/bin/python tools/build_katalog.py                                 # náhledy a katalog map
```

- `tools/build_data.py` stáhne Natural Earth (do `tools/zdroje/`, není v gitu), doplní české názvy, jazyky, měny,
  hymny a nejvyšší hory z Wikidat (uložené v `tools/wikidata_*.json`, takže další build funguje i bez sítě),
  spočítá sousedy a časová pásma, zjednoduší geometrii a zapíše `data/*.json` včetně památek UNESCO a zvířat.
- Ruční opravy jsou v `tools/nazvy_opravy.json` (názvy, např. Böhmerwald → Šumava, údaje v kartě státu a české názvy
  památek UNESCO). Zvířata se upravují v `tools/zvirata.json`, rekordy Země a Česka v `tools/rekordy.json`.
- Popisky přírody z Natural Earth mají vlastní opravy v `tools/priroda_opravy.json`. Natural Earth kreslí mapu světa,
  ne vrcholy: z 369 hor jich přes 300 leželo víc než 100 metrů vedle, některé i kilometry, a pár celků vedlo na
  stejnojmenné místo jinde (Olymp na horu v USA, Flores na Azorách na ostrov v Indonésii). Opravy jsou ověřené proti
  OpenStreetMap, Wikidatům a výškopisu. Přidávají i nejvyšší hory států, které na mapě chyběly, a výšky na kartách
  států. `build_data.py` je použije sám, do hotových dat je promítne `python3 tools/priroda_opravy.py`. Test
  `tools/test_planeta_vrcholy.mjs` hlídá, aby karta státu a mapa měly u stejné hory stejnou výšku.
- České názvy památek UNESCO se berou ze seznamů na české Wikipedii (uložené v `tools/unesco_cs_wiki.json`).
- Přírodní krajiny vznikají z Ecoregions 2017 (`Ecoregions2017.zip` rozbalený do `tools/zdroje/biomy/`), sloučené
  do 15 školních krajin a zjednodušené, aby se glóbus i na tabletu vykreslil rychle.
- Ikony aplikace (PWA) kreslí `tools/ikony.py`.
- Podnebí hlavních a krajských měst: `tools/build_podnebi.py` (NASA POWER, uložené v `tools/podnebi_cache.json`).
- Mapy minulosti: `tools/build_dejiny.py` z datasetu Cliopatria (`cliopatria.geojson` do `tools/zdroje/cliopatria/`),
  české názvy z Wikidat (`tools/dejiny_wikidata.json`) a ruční doplňky v `tools/dejiny_nazvy.json`.
- Povrch Měsíce, Marsu, Merkuru, Venuše a Jupiteru: `tools/planety.py` (zdrojové mapy do `tools/zdroje/planety/`),
  pásy Saturnu, Uranu a Neptunu kreslí stejný skript podle barev ze snímků sond. Výstup je ve WebP (o třetinu menší než JPEG).
- Pravěká Země: `tools/build_pravek.py` (pobřeží a polohy nalezišť z GPlates Web Service, stažené odpovědi
  v `tools/zdroje/pravek/`). Poloha Česka v pravěku (bod Praha, stejný model) je přímo v `assets/pravek.js`.
- Tvary rekordů pro kvíz (Nil, Amazonka, Vltava, Rusko, Sahara, Andy, Tichý oceán…): `tools/build_rekordy_tvary.py`
  → `data/rekordy_tvary.json` (z řek, jezer, států, pohoří a krajin, které glóbus už má).
- Propojení dneška s mapami minulosti: `tools/build_dejiny_staty.py` → `data/dejiny_staty.json` (komu patřilo území
  každého dnešního státu a které dnešní státy leží na území státu z minulosti) a `data/dejiny_kviz.json` (vybrané
  známé říše pro kvíz Mapy minulosti).
- Hrady a zámky: `tools/build_hrady.py` (Wikidata, uložené v `tools/hrady_wikidata.json`; kraj se doplní podle polohy).
- Jídla světa: `tools/build_jidla.py` (tabulka jídel v kódu, názvy článků se ověří na české Wikipedii).
  Svátky jsou přímo v `assets/kultura.js` – svátky podle měsíčního kalendáře (čínský Nový rok, Hólí, Íd al-fitr,
  Díválí, Chanuka) mají tabulku dat do roku 2029–2030, kterou je potřeba jednou za čas prodloužit.
- Strana jízdy: `tools/build_jizda.py` (Wikidata), hlasy zvířat: `tools/build_zvuky.py` (Wikidata → Wikimedia Commons).
- Rádia světa: `tools/build_radia.py` → `data/radia.json` z [Radio Browser](https://www.radio-browser.info/) (seznam stanic
  a ověřené https adresy streamů se pamatují v `tools/zdroje/radia/`, `--znovu` stáhne nový). Z každého státu bere
  nejoblíbenější stanice, které hrají přes https ve formátu MP3/AAC; stanice bez polohy dá do krajského nebo hlavního města.
- Siluety dinosaurů: `tools/build_dino_ikony.py` → `data/dino/<číslo>.png` a `data/dino/ikony.json` (autor a licence)
  z [PhyloPic](https://www.phylopic.org/) – bere obrázky s licencí CC0 / Public Domain, jinak CC BY; když PhyloPic rod
  nemá, vezme příbuzný (Burianosaurus → Rhabdodon). Výběr se pamatuje v `tools/phylopic.json`.
- Partnerská města 200 největších obcí: `tools/build_partneri_obci.py` → `data/partneri_obci.json` (Wikidata P190, CC0;
  bez partnerství, která skončila; u partnera české jméno, stát, poloha a článek na Wikipedii).
- Obce pro hledání: `tools/build_obce.py` → `data/cesko_obce.json` (všechny obce Česka s okresem, počtem obyvatel a článkem
  na Wikipedii; kraj podle polohy) a `data/cesko_casti.json` (části obcí a městské části) z Wikidat (CC0), mezipaměť
  `tools/wikidata_obce.json.gz`.
- Noční obloha: `tools/build_obloha.py` → `data/obloha.json` (čáry a české názvy souhvězdí z d3-celestial, polohy hvězd
  z Hipparcosu a galaxií a mlhovin z CDS Sesame; povídání je v kódu skriptu). Povrch Slunce kreslí `tools/slunce.py`
  (buňkový šum = zrnění, skvrny ve dvou pásech). Země pro pohled z vesmíru: NASA Blue Marble (`Land_ocean_ice_2048.jpg`
  z Wikimedia Commons) převedená do `assets/planety/zeme.webp`. Knihovna Aladin Lite 3.9.4 je v `assets/vendor/aladin-lite/`.
  Mléčnou dráhu zeshora kreslí `tools/galaxie.py` → `assets/planety/galaxie.webp` (příčka, dvě hlavní a dvě slabší ramena
  a Orionovo rameno se Sluncem 26 000 světelných let od středu); hvězdy a galaxie pro cestu vesmírem jsou v `assets/vesmir-dal.js`.
- Mapy pro Souboj o mapu: `tools/build_souboj.py` → `data/souboj.json` (území, sousedé podle společné hranice, přes moře
  do 250 km jen tam, kde spojnice nevede přes jinou pevninu, a spojení odříznutých ostrovů s nejbližším územím).
- `tools/build_cesko.py` stáhne přes Overpass API data o Česku z OpenStreetMap (kraje, řeky, nádrže, pohoří,
  národní parky, vrcholy, města) a doplní je z Wikidat.
- Krym je stejně jako na tištěných mapách součástí Ukrajiny.
- `tools/render_slepe_mapy.py` kreslí mapy ve dvojnásobném rozlišení a zmenšuje je (vyhlazené čáry);
  zobrazení a výřezy jsou v `tools/cartography_config.json`, Česko má vlastní nastavení v kódu.

## Bodové vrstvy a velikost dat

Bodové vrstvy (sopky, gejzíry, majáky, zvířata Česka, rozhledny, přehrady…) jsou ručně vybraná místa
v `assets/body-vrstvy.js` a `assets/sady2.js`. Každé místo má název, souřadnice, ikonu, krátký text karty pro děti,
název článku na české Wikipedii (z něj se za běhu načte fotka a „Čti víc“) a podtitulek, obvykle „stát · údaj“.
Údaje (výšky, rozlohy, roky, kdy kvete) pocházejí z české Wikipedie a Wikidat; některé vrstvy mají navíc vlastní
tabulky – prostředí zvířat, rozlohy přehrad v km², měsíce kvetení. Při nasazení je kontroluje `tools/kontrola_vrstev.mjs`,
odkazy na Wikipedii `tools/kontrola_wiki.py`. Seznam níž doplňuje automaticky `tools/prehled.mjs`.

<!-- přehled vrstvy: začátek (doplňuje tools/prehled.mjs) -->
Bodových vrstev je 55 a mají dohromady 1 088 míst (`assets/body-vrstvy.js` a `assets/sady2.js`).

| Vrstva | Míst | | Vrstva | Míst |
| --- | ---: | --- | --- | ---: |
| 🌈 Barevná místa Země | 15 | | 🏞️ Národní parky světa | 15 |
| 🌾 Co se kde v Česku pěstuje a chová | 10 | | 🏺 Nejstarší města světa | 16 |
| 🏭 Co se vyrábí v Česku | 14 | | 🏝️ Největší ostrovy světa | 27 |
| 🌋 Činné sopky světa | 18 | | 🏙️ Nejvyšší stavby světa | 13 |
| 🏛️ Dávné civilizace | 17 | | 🥣 Odkud je moje snídaně? | 10 |
| ✨ Divy přírody | 7 | | 🧸 Odkud jsou hry a hračky | 16 |
| 🥨 Dobroty z Česka – krajové speciality | 9 | | 🏅 Odkud jsou sporty | 16 |
| ⛲ Gejzíry a horké prameny | 12 | | 🐼 Ohrožená zvířata | 20 |
| 🎵 Hudební nástroje světa | 16 | | 🕰️ Orloje a slavné hodiny | 13 |
| 🔭 Hvězdárny a observatoře | 9 | | 🏝️ Ostrovy zvláštních zvířat | 16 |
| 🔦 Jeskyně a rozhledny Česka | 23 | | 🏙️ Památky velkých měst | 19 |
| 🦇 Jeskyně světa | 17 | | 🤴 Panovníci Česka – kde žili a co po nich zůstalo | 14 |
| 💧 Jezera světa – největší, nejhlubší i nejpodivnější | 32 | | 🏜️ Pouště světa | 11 |
| 🏜️ Kaňony a soutěsky | 14 | | 🐉 Pověsti a báje | 36 |
| 👑 Koruna Země – nejvyšší hory světadílů | 10 | | 🏞️ Přehrady a rybníky Česka | 12 |
| 🚀 Kosmodromy – odkud startují rakety | 9 | | 🏆 Rekordní zvířata | 16 |
| ♨️ Lázně Česka | 20 | | 🌱 Rostliny světa | 49 |
| 🧊 Ledovce světa | 15 | | 🗼 Rozhledny Česka | 100 |
| 🌳 Lesy a pralesy | 12 | | 🚢 Slavné lodě a vraky | 16 |
| ✈️ Letiště | 62 | | 🏛️ Slavné stavby světa | 27 |
| ⚓ Majáky světa | 14 | | 🧂 Solná jezera a pláně | 11 |
| 🛶 Města na vodě | 18 | | 🌳 Stromy roku | 26 |
| ☄️ Meteority a krátery | 9 | | ⚙️ Technické památky Česka | 16 |
| 📚 Místa ze slavných knih | 24 | | 🔺 Trojmezí | 11 |
| 🌊 Moře a oceány | 15 | | 💡 Vynálezy | 36 |
| 🌉 Mosty a tunely světa | 17 | | 🌷 Vzácné rostliny Česka | 30 |
| 🔬 Muzea a vědecká centra pro děti | 20 | | 🦊 Zvířata Česka | 20 |
| 🦴 Naleziště pravěkých lidí | 18 | |  |  |
<!-- přehled vrstvy: konec -->

Velikost dat (i ta jde do zařízení po klepnutí na „Uložit do zařízení“):

<!-- přehled data: začátek (doplňuje tools/prehled.mjs) -->
Složka `data/` má 44,8 MB v 69 souborech a složkách. Největší:

| Soubor | Velikost |
| --- | ---: |
| `data/planeta/` (13 souborů) | 19,1 MB |
| `data/dejiny/` (20 souborů) | 5,1 MB |
| `data/staty.json` | 3,2 MB |
| `data/reky_vse.json` | 2,5 MB |
| `data/pravek/` (9 souborů) | 1,8 MB |
| `data/jezera_vse.json` | 1,7 MB |
| `data/vlajky/` (239 souborů) | 1,4 MB |
| `data/reky.json` | 0,8 MB |
| `data/vlajky-obrys/` (196 souborů) | 0,8 MB |
| `data/staty_hruby.json` | 0,7 MB |
| `data/jezera.json` | 0,7 MB |
| `data/radia.json` | 0,7 MB |
| `data/biomy.json` | 0,5 MB |
| `data/hrady.json` | 0,5 MB |
| `data/kamery_svet.json` | 0,4 MB |
<!-- přehled data: konec -->
