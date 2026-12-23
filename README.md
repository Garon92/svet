# Glóbus – atlas světa česky

Interaktivní 3D atlas s českými názvy. Na glóbu můžeš hledat místa, zapínat mapové vrstvy, hrát zeměpisné kvízy a stáhnout si mapy k tisku.

**[Otevřít atlas](https://garon92.github.io/svet/)** · [Katalog funkcí](docs/funkce.md) · [Mapy ke stažení](https://garon92.github.io/svet/?akce=stahovani) · [Mapy k tisku na jedné stránce](https://garon92.github.io/svet/mapy/)

**[Živá planeta](https://garon92.github.io/svet/?akce=zivaPlaneta)** přidává výpravy s jetpackem. Vydej se na sedm fotografických výprav od pláže v Riu po vrchol Everestu. Přibliž mapu, namiř značku na místo a stiskni **Přistát tady**. Při dalším přiblížení přistaneš automaticky. Při letu se postupně načítá další krajina. [Ovládání a vývoj hry](docs/planeta.md) · [Původ dat](docs/planeta-zdroje.md)

## Práce s projektem

Glóbus běží jako statický web na GitHub Pages. K používání atlasu nepotřebuješ účet ani API klíč. Pro místní spuštění stačí Python.

| Chci… | Kde začít |
| --- | --- |
| Spustit atlas na počítači | [Lokální spuštění](docs/vyvoj.md#lokální-spuštění) |
| Ověřit svou změnu | [Testy a kontrola dokumentace](docs/vyvoj.md#testy) |
| Upravit nabídku, mapovou vrstvu nebo údaj o místě | [Kde co upravit](docs/vyvoj.md#kde-co-upravit) |
| Připravit znovu mapová data | [Zdroje dat a generátory](docs/data.md) |
| Vybrat mapu pro tisk nebo přidat novou | [Druhy map, formáty a postup](docs/mapy.md) |
| Najít kód konkrétní části atlasu | [Hlavní moduly](docs/vyvoj.md#hlavní-moduly) |

## Zdroje a licence

<details>
<summary>Úplný seznam zdrojů, autorů a licencí</summary>

- Geografická data: [Natural Earth](https://www.naturalearthdata.com/) (public domain).
- Polohy a výšky hor v `data/priroda_popisky.json`: © přispěvatelé [OpenStreetMap](https://www.openstreetmap.org/copyright)
  (ODbL), porovnané s Wikidaty (CC0) – `tools/priroda_opravy.json`.
- Tektonické desky: P. Bird (2003), *An updated digital model of plate boundaries* (PB2002), data
  [fraxen/tectonicplates](https://github.com/fraxen/tectonicplates) pod licencí
  [Open Data Commons Attribution 1.0](https://opendatacommons.org/licenses/by/1-0/) – `data/desky.json`.
- Česko: © [přispěvatelé OpenStreetMap](https://www.openstreetmap.org/copyright) – soubory `data/cesko_*.json` jsou
  z OpenStreetMap odvozené, a proto jsou pod licencí [ODbL](https://opendatacommons.org/licenses/odbl/).
- České názvy, rozloha, jazyky, měny, hymny, památky UNESCO: [Wikidata](https://www.wikidata.org/) (CC0).
- Počet obyvatel států (karty, kvízy, tematické mapy): [Světová banka](https://data.worldbank.org/indicator/SP.POP.TOTL)
  (CC BY 4.0), nejnovější rok – `tools/build_data.py`; Vatikán a Tchaj-wan z Wikidat.
- Počet obyvatel velkoměst (karta města, minihra „Které město má víc obyvatel?“): UN DESA, Population Division (2025),
  [World Urbanization Prospects 2025](https://population.un.org/wup/) (CC BY 3.0 IGO), odhad na rok 2025 –
  `tools/build_mesta_osn.py`; města bez jistého páru mají čísla z Natural Earth.
- Lesnatost států (tematická mapa Lesy): [Světová banka](https://data.worldbank.org/indicator/AG.LND.FRST.ZS) podle FAO
  (CC BY 4.0) – `data/lesnatost.json` z `tools/build_lesnatost.py`; rozhledny Česka: Wikidata (CC0) – `tools/build_rozhledny.py`.
- Rok stavby, stavivo a účel domů v Živé planetě: úřední evidence osmi zemí a měst (RÚIAN © ČÚZK, BD TOPO © IGN, BAG © Kadaster,
  GWR © BFS, Stadt Wien, NYC PLUTO, DataSF, City of Melbourne) a World Settlement Footprint Evolution © DLR 2024 (CC BY 4.0) –
  [přehled a licence](docs/planeta-pruceli.md).
- Průchody domy a městské hradby v Živé planetě: © přispěvatelé [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL) –
  `data/planeta/zdi/` z `tools/build_planeta_zdi.py`, [postup](docs/planeta-zdi.md).
- Podnebí pro Živou planetu: University of Delaware V5.01, data provided by the NOAA PSL, Boulder, Colorado, USA,
  from their website at [psl.noaa.gov](https://psl.noaa.gov) – `data/klima.json`
- Známé stavby světa pro Živou planetu (rok, sloh, účel): © přispěvatelé OpenStreetMap (ODbL 1.0) a Wikidata (CC0), složka
  `data/planeta/stavby/` z `tools/build_planeta_stavby.py`, [postup](docs/planeta-stavby.md).
- Okresy Česka: RÚIAN © [ČÚZK](https://cuzk.gov.cz/) (CC BY 4.0) – `data/cesko_okresy.json` z `tools/build_okresy.py`;
  kódy starých SPZ z Wikidat (CC0).
- Čechy, Morava a Slezsko: hranice obcí z RÚIAN © ČÚZK (CC BY 4.0) a jejich historická země z Wikidat (CC0) –
  `data/cesko_zeme.json` z `tools/build_zeme.py` (hranice přibližná, po obcích).
- Cyklostezky: © přispěvatelé [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL) – `data/cyklostezky.json`
  z `tools/build_cyklo.py` (české úseky tras EuroVelo, Greenways a Panevropské, zjednodušené).
- Železnice Česka: © přispěvatelé [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL) – `data/zeleznice.json`
  z `tools/build_zeleznice.py` (hlavní tratě zjednodušené, velká nádraží).
- Hymny: nahrávky z [Wikimedia Commons](https://commons.wikimedia.org/) (u každé je odkaz na stránku souboru s licencí).
- Satelitní snímky: Esri World Imagery (© Esri, Maxar, Earthstar Geographics) – podle podmínek Esri.
- Blue Marble, Black Marble a denní snímek VIIRS: [NASA GIBS](https://earthdata.nasa.gov/gibs) (volné užití).
- Podrobná mapa: [OpenFreeMap](https://openfreemap.org/), © [OpenMapTiles](https://www.openmaptiles.org/),
  © přispěvatelé [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL).
- Zemětřesení: [USGS](https://earthquake.usgs.gov/) (public domain), poloha ISS: [wheretheiss.at](https://wheretheiss.at/).
- Hudební nástroje: nahrávky z [Wikimedia Commons](https://commons.wikimedia.org/) (volné licence, odkaz na soubor je v kartě).
  Starty raket: [Launch Library 2](https://thespacedevs.com/llapi) (The Space Devs). Pověsti, vynálezy, ohrožená zvířata
  a výlety: vlastní texty, fotky z Wikipedie.
- Hra na dvou zařízeních: zprávy přes veřejné MQTT servery [EMQX](https://www.emqx.com/en/mqtt/public-mqtt5-broker),
  [HiveMQ](https://www.hivemq.com/mqtt/public-mqtt-broker/) a [Mosquitto](https://test.mosquitto.org/) (zdarma, bez účtu).
- Srážkový radar: [RainViewer](https://www.rainviewer.com/) (zdarma s uvedením zdroje). Vítr: [Open-Meteo](https://open-meteo.com/)
  (CC BY 4.0). Dřív a dnes: denní snímky NASA MODIS Terra z [NASA GIBS](https://earthdata.nasa.gov/gibs) (volné dílo).
  Trasy letadel, stěhování zvířat a toku řek jsou zjednodušené ručně podle map (letadla jsou ukázka, ne živá data).
- Časová pásma: tzdata (public domain) a Natural Earth.
- Noční obloha: [Aladin Lite](https://aladin.cds.unistra.fr/) (CDS, Université de Strasbourg/CNRS, LGPL-3.0, licence
  v `assets/vendor/aladin-lite/`; jediná úprava: vypnuté odesílání statistiky použití na server CDS – funkce `yg.log`); snímky oblohy přes HiPS z CDS – Mellinger Milky Way Panorama (© Axel Mellinger)
  a Digitized Sky Survey 2 (STScI/AURA, Caltech, Palomar, UK Schmidt). Čáry a české názvy souhvězdí:
  [d3-celestial](https://github.com/ofrohn/d3-celestial) (© Olaf Frohn, BSD 3-Clause). Polohy objektů: CDS Sesame/SIMBAD.
- Země z vesmíru: NASA Blue Marble (volné dílo). Povrch Slunce je kresba (podle snímků sondy SDO), Mléčná dráha zeshora taky
  (podle známé stavby Galaxie); vzdálenosti hvězd a galaxií podle Hipparcosu, Gaie a NASA.
- Výpočty oblohy: [astronomy-engine](https://github.com/cosinekitty/astronomy) (© Don Cross, MIT) a
  [satellite.js](https://github.com/shashwatak/satellite-js) (MIT) v `assets/vendor/`; dráha ISS (TLE) z wheretheiss.at.
- Rádia: seznam stanic z komunitní databáze [Radio Browser](https://www.radio-browser.info/); vysílání patří jednotlivým
  rádiím a přehrává se přímo z jejich serverů. Teď hraje: názvy písní posílají rádia ve vysílání, obaly desek a ověření písní
  z katalogu iTunes (Apple); tlačítka Spotify a YouTube jen otevřou jejich hledání.
- Letadla (živě, se službou Glóbu): komunitní síť přijímačů ADS-B [adsb.fi](https://adsb.fi/) (nekomerční použití; záloha
  [adsb.lol](https://adsb.lol/), ODbL), trasy letů [adsbdb.com](https://www.adsbdb.com/), fotky letadel
  [Planespotters.net](https://www.planespotters.net/) (vždy s autorem a odkazem). Webkamery: [windy.com](https://www.windy.com/)
  a volné webkamery v `data/kamery.json` (snímek přímo ze serveru provozovatele, v kartě vždy kdo ho dává a s jakou licencí):
  ČHMÚ (CC BY 4.0), Fintraffic / Digitraffic (CC BY 4.0), Statens vegvesen (NLOD 2.0), Vegagerðin, AEMET, Nordic Optical
  Telescope, OVPF-IPGP, SAAO, MLIT Japonsko (PDL 1.0), hvězdárny Gunma, Lulin a Hanle (IIA), USGS, NPS a NOAA (volné dílo),
  DriveBC (Open Government Licence – BC), APEX, Astronomický ústav AV ČR / ESO, IG-EPN, GeoNet (CC BY 3.0 NZ), USAP / NSF
  a Antarctica New Zealand. Funkčnost obrázků ověří `python3 tools/kontrola_kamer.py`. Webkamery z otevřených dat
  (`data/kamery_svet.json`, seznamy staženy 3. 12. 2026): DGT – Dirección General de Tráfico (CC BY), Fintraffic /
  digitraffic.fi (CC BY 4.0), Vegagerðin – Icelandic Road and Coastal Administration, silniční kamery (CC BY 4.0),
  Transport for London (Powered by TfL Open Data), DriveBC (Open Government Licence – British Columbia), Transport
  Department Hongkong (DATA.GOV.HK), NZ Transport Agency Waka Kotahi (CC BY 4.0) a ALERTCalifornia | UC San Diego
  (nekomerční použití s uvedením zdroje).
- Siluety dinosaurů: [PhyloPic](https://www.phylopic.org/) – 35 pod CC0 (Danny Anduza, Marie Aimée Allard, Richard
  Rich, David Maas, T. Michael Keesey, Rhiannon Dixon, thetruespinofanboi, François-Louis Pelissier, Amy Beauvois,
  Jagged Fang Designs, JFstudios, Jack Mayer Wood, Craig Dylke, dannj, Scott Hartman), pod
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) Tarbosaurus a Tyrannosaurus (Aiden Gauthier), Prenocephale
  a Titanosauria (Cy Marchant), Stegosaurus (T. Michael Keesey), Edmontosaurus (Ivan Iofrida), Deinonychus (Caleb M.
  Gordon), Baryonyx (Alessio Ciaffi), Kentrosaurus (Matthew Dempsey), Dicraeosauridae a Europasaurus (Will Toosey),
  Abelisauridae a Carcharodontosaurus (Rhiannon Dixon) a pod [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
  Mamenchisaurus (Scott Hartman), Therizinosaurus (yoshi50). Siluety jsou přebarvené a zmenšené; autor je uvedený i v
  kartě dinosaura.
- Počasí teď: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0). Podnebné průměry 2001–2025:
  [NASA POWER](https://power.larc.nasa.gov/) (reanalýza MERRA-2).
- Mapy minulosti: [Cliopatria](https://github.com/Seshat-Global-History-Databank/cliopatria) © Seshat Global History
  Databank (CC BY 4.0), zjednodušené hranice; české názvy z Wikidat.
- Měsíc: NASA, Lunar Reconnaissance Orbiter (LROC, [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720)) – volné dílo.
  Mars: NASA a USGS, barevná mozaika ze sond Viking (MDIM 2.1) – volné dílo. Podrobné snímky po přiblížení:
  [NASA Trek](https://trek.nasa.gov/) (LRO WAC, Viking MDIM 2.1, MESSENGER MDIS) – volné dílo, přepočtené v prohlížeči
  do zobrazení glóbu. Merkur (MESSENGER), Venuše (Magellan)
  a Jupiter (Cassini): mapy NASA z [Wikimedia Commons](https://commons.wikimedia.org/) – volné dílo.
- Pravěká Země: [GPlates Web Service](https://gws.gplates.org/) (EarthByte), deskové modely Müller a kol. 2019
  a pro kambrium, devon a karbon Merdith a kol. 2021 (CC BY 4.0).
- Hrady a zámky: [Wikidata](https://www.wikidata.org/) (CC0), fotky z Wikimedia Commons (u fotky odkaz na autora a licenci).
- Jídla světa: popisy a fotky se načítají živě z české Wikipedie (CC BY-SA).
- Kurzy měn v kartě státu: denní kurzovní lístek ČNB (`tools/build_kurzy.py` → `data/kurzy.json`, statický kurz s datem).
- Anglické názvy států: Natural Earth (public domain), zkratky rozepsané a pár běžnějších názvů opravených ručně.
- Hlasy zvířat: nahrávky z [Wikimedia Commons](https://commons.wikimedia.org/) (u každé je odkaz na soubor s licencí).
- Přírodní krajiny: [Ecoregions 2017 © RESOLVE](https://ecoregions.appspot.com/) (CC BY 4.0), sloučené do školních kategorií.
- České názvy památek UNESCO: seznamy světového dědictví na [české Wikipedii](https://cs.wikipedia.org/) (CC BY-SA).
- Výškový model pro 3D terén, reliéf, mapu Česka s výškami, výškový profil a „Kde jsem?“:
  [Mapzen Terrain Tiles na AWS](https://registry.opendata.aws/terrain-tiles/). Východ a západ Slunce: rovnice NOAA.
- Tvar terénu v Živé planetě: [Mapterhorn](https://mapterhorn.com/) skládá volné národní výškopisy a Copernicus GLO-30
  ([seznam zdrojů a licencí](https://mapterhorn.com/attribution)), podrobně v [popisu výšek](docs/planeta-vyskopis.md).
- Auta a lidé v Živé planetě: upravené modely ze Sketchfabu pod [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
  Auta vytvořili ANDREO12, Antonis_zks, Hyap, itsvipergfx, Karol Miklas, Max, PAndras, RADMATTER12, razor24,
  SimonStrikesBack, tnnv, vershinin.nvkz, ziedarchi a ziomek.jakub, postavy Egunoff. Pohyby lidí:
  [ACCAD Open Motion Project](https://accad.osu.edu/), The Ohio State University (CC BY 3.0) a
  [100STYLE](https://zenodo.org/records/8127870), Mason, Starke a Komura 2022 (CC BY 4.0). Odkazy na jednotlivé
  modely jsou v [popisu života ve hře](docs/planeta-zivot.md#autoři-modelů-a-pohybů).
- Fotky a texty se načítají živě z Wikimedia Commons, Wikipedie a iNaturalist; u každé fotky je uveden autor a licence.
- Vlajky: [flagcdn.com](https://flagcdn.com/) (public domain).
- Knihovny: [MapLibre GL JS](https://maplibre.org/) 6.18.0 (BSD-3), [d3-geo](https://d3js.org/d3-geo) 3.1.1 (ISC),
  [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 1.4.4 (MIT),
  písmo Noto Sans (SIL OFL).
- Koláže v mapách 03 byly vytvořeny generátorem obrázků (AI), ostatní mapy jsou vykreslené ze skutečných dat.

</details>
