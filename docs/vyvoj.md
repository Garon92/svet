# Vývoj Glóbu

[Přehled projektu](../README.md)

## Lokální spuštění

Z kořene repozitáře spusť následující příkaz a otevři [localhost na portu 8000](http://localhost:8000/). Python servíruje přímo soubory atlasu včetně obrázků a dat.

```sh
python3 -m http.server 8000
```

## Kde co upravit

| Co měníš | Kde začít |
| --- | --- |
| Název nebo umístění dlaždice v nabídce Objevuj, Hraj či Moje | V [katalogu nabídky](../assets/objevuj.js) vyhledej název dlaždice v `OBJEVUJ`. Poslední položka dlaždice je klíč do `AKCE` v [hlavním modulu](../assets/app.js), kde najdeš kód, který se při kliknutí spustí. |
| Přepínač vrstvy v nabídce Na glóbu | V [katalogu nabídky](../assets/objevuj.js) určuje `NA_GLOBU` skupinu a pořadí vrstvy. Pod stejným klíčem, třeba `sopky`, najdeš v [hlavním modulu](../assets/app.js) definici vrstvy a legendu. |
| Text, ikonu nebo polohu místa | Vyhledej jméno místa v [základních bodových sadách](../assets/body-vrstvy.js) nebo [dalších sadách](../assets/sady2.js). Například sopky jsou v `SADY2.sopky`. Souřadnice mají pořadí délka, šířka. Po úpravě spusť `node tools/kontrola_vrstev.mjs`. |
| Údaj vznikající ze zdrojových dat | V [návodu k přípravě dat](data.md) najdi zdroj a odpovídající skript v `tools/`. Například české názvy států oprav v [ručních opravách](../tools/nazvy_opravy.json) a znovu spusť příslušný generátor. |
| Soubor mapy k tisku | [Postup přidání mapy](mapy.md#jak-přidat-další-mapu) ukazuje, kam patří PNG nebo PDF a jak obnovit náhled a katalog. |
| Odkaz na jiný web stejného autora („Co dál?“ po výpravě a lekci, kambrium v pravěku, Nastavení a pomoc) | V [hlavním modulu](../assets/app.js) funkce `mostVen()` a `odStejnehoAutora()`. Odkaz ven ukazuje adresu webu, má `rel="noopener"` a nevykreslí se, když rodič vypnul odkazy ven, ani bez internetu. |

## Testy

Po změně kódu spusť `python3 tools/verze.py`. Přepíše verze modulů v odkazech a seznamy pro offline režim v `sw.js`. Změny dokumentace ověříš příkazem `python3 tools/kontrola_odkazu.py`.

Pro testy v prohlížeči potřebuješ Node.js, balíček Playwright a jeho Chromium. Test si spustí vlastní lokální server. Pokud Playwright ještě nemáš, můžeš ho nainstalovat do dočasné složky. Pro stejnou verzi jako v CI použij číslo ze [souboru pro nasazení](../.github/workflows/nasazeni.yml).

```sh
pw_dir="$(mktemp -d)"
npm install --prefix "$pw_dir" playwright@1.62.1
"$pw_dir/node_modules/.bin/playwright" install chromium
export NODE_PATH="$pw_dir/node_modules"
```

| Co spustit | Příkaz |
| --- | --- |
| Jednu část v Chromiu, například část 12 | `CAST=12/19 PORT=8772 node tools/test_casti.cjs` |
| Vybrané části | `bash tools/test_vse.sh 1 5 12` |
| Všech 19 částí ve vlnách | `bash tools/test_vse.sh` (souběžnost omezíš pomocí `PARALEL=2`) |
| Celý test v jediném běhu | `node tools/test_web.cjs` |

Část 1 zapisuje do logu i plynulost otáčení glóbu ve snímcích za sekundu.

## Hlavní moduly

Soubory webu najdeš v [assets/](../assets/).

- [Živá planeta](planeta.md) – samostatný herní režim v [assets/planeta/](../assets/planeta/). [Kontrola změn](planeta.md#kontrola-změn) zahrnuje geografická data, pohyb a testy v Chromiu a WebKitu.
- `app.js` – start, glóbus (MapLibre), karty států a míst, vrstvy, hledání a `AKCE` (každá dlaždice nabídky je jedna akce).
- `styl.js` – podklady a styl mapy; `body-vrstvy.js` + `sady2.js` – datové vrstvy s ikonkami (lázně, stromy roku…).
- `objevuj.js` – katalog nabídky (domovy, skupiny dlaždic, skupiny Na glóbu, oblíbené, výběr pro předškoláky);
  `ovladani.js` – dok a List (stránky, ← zpět, Esc a Zpět v prohlížeči, ⭐ 🕘 🆕, 🔊 stránky; ← a 🔊 do hlaviček oken); `napoveda.js` – nápověda, nastavení, Co je nového.
- `kviz.js` – hlavní kvíz na mapě; `kvizy3.js` – rychlé kvízy, Kvíz týdne a Otázka na tabuli; `souboj.js` – Souboj o mapu.
- `vypravy.js` – výpravy; `skola.js` – lekce; `slovnicek.js` – slovníček a Slova z textu; `hrysveta.js` – okna karet ze světa.
- `hlas.js` – předčítání a hlasy jazyků; `rozpoznani.js` – odpovědi hlasem; `efekty.js` – zvuky, konfety, úsporný režim.
- `pas.js`, `denik.js`, `avatar.js` – pas s razítky, deník míst a postavička cestovatele; `rodice*.js` – pro rodiče
  a učitele, profily dětí.
- `tisk.js`, `tisk-kraje.js`, `tisk-glob.js` – tisk map a pracovních listů; `vesmir*.js`, `planety.js` – vesmír;
  `pravek.js`, `dejiny.js` – cesty časem.
- `sw.js` (v kořeni) – offline a mezipaměť: stránka se vždy ověří na serveru, moduly jdou z mezipaměti podle verze.
- `mapy/index.html` – stránka Mapy k tisku bez JavaScriptu, vytváří ji `tools/build_mapy_stranka.py` (viz [mapy](mapy.md#stránka-mapy-k-tisku));
  `sitemap.xml` – mapa webu pro vyhledávače.

## Služba Glóbu

[Cloudflare Worker](../tools/sluzba/) na to, co prohlížeč sám nesmí: název písně z vysílání rádií
(`/pisen`), skutečná letadla v okolí (`/letadla`, adsb.fi) a webkamery (`/kamery`, Windy Webcams API – klíč uloží `tools/sluzba/klic-windy.sh`, jen jako tajemství
Workeru `WINDY_KEY`). Odpověď smí číst jen Glóbus, nic neukládá. Na garon.cz/svet se ptá přes
`garon.cz/svet/sluzba/`, data ze služby tam předává garon.cz. Nasazení `cd tools/sluzba && npx wrangler deploy`, adresa
je v `assets/sluzba.js` (`SLUZBA`; po uložení klíče Windy i `KAMERY = true`). Bez služby (prázdné `SLUZBA`) glóbus funguje
dál – letadla jako ukázka rušných tras, Teď hraje jen u rádií, která to dovolí přímo. Bezplatný Worker má limit 100 000 dotazů
denně (pak do půlnoci UTC neodpovídá, nic se neplatí) – Glóbus se proto ptá šetrně: Teď hraje po změně písničky až kousek
před jejím koncem (délka z katalogu iTunes), u rádia bez názvů písní a na skryté stránce řidčeji; letadla jednou za 20 s
(bez doteku mapy jednou za minutu, posun v už načteném okruhu se neptá); webkamery stejnou oblast čtvrt hodiny nehledají.

## Data a nástroje

`data/` – GeoJSON a JSON (státy, obce, vrstvy), vznikají skripty `tools/build_*.py` (viz [příprava dat](data.md)). `tools/test_web.cjs` – test v prohlížeči (kroky `krok('…')`), `tools/test_casti.cjs` – jeho rozdělení na
části, `tools/kontrola_wiki.py` – ověří odkazy na Wikipedii, `tools/kontrola_zdroju.py` a `tools/kontrola_ortofot.mjs` – týdenní kontrola služeb.

## Nasazení

Statický web tvoří `index.html`, `assets/`, `data/` a `mapy/`. Před zveřejněním na GitHub Pages běží souběžně tyto kroky. [Workflow nasazení](../.github/workflows/nasazeni.yml)

- **Chromium** projde [test webu](../tools/test_web.cjs) v 19 částech. Každá si otevře glóbus a provede svou skupinu kroků. Dlouhý test všech dlaždic nabídky je rozdělen na čtvrtiny (`DLAZDICE=1/4` až `4/4`). Rozdělení určuje `CASTI` v [testovacím skriptu](../tools/test_casti.cjs).
- **WebKit**, který používá i Safari na iPadu, spustí [kratší test](../tools/test_webkit.cjs). Při chybě ho jednou zopakuje.
- **Příprava balíčku** ověří dokumentaci, emoji a bodové vrstvy. Skript `tools/verze.py` přidá k odkazům verzi podle obsahu a aktualizuje soubory pro offline režim v `sw.js`. Prohlížeč tak použije soubory ze stejné verze webu.

GitHub Pages nasadí balíček po úspěchu všech kontrol. Adresa webu je garon.cz/svet: garon.cz podává stejné soubory z GitHub Pages, nová
verze je tam hned. Novější push může zrušit rozběhnutou kontrolu starší verze. Zveřejňování má vlastní frontu. V souhrnu běhu najdeš časy kroků od nejpomalejšího. Pokud část selže, přiloží snímek obrazovky.

### Co pokrývá test webu

- Glóbus a Česko, hledání včetně překlepů, karty států, porovnání, měření s výškovým profilem, výpravy a plavby, školu, plánovač cesty a „Kde jsem?“.
- Pas a jeho přenos, deník, rodičovskou stránku, výzvu, nápovědu s kalendářem svátků, tlačítko Zpět, zavírání oken a předčítání čísel i cizích slov.
- Všechny druhy kvízu včetně stopovačky, jídel, angličtiny, hradů a rodinného kvízu. Také otázku dne se svátky, pexeso, kvarteto, skládačku tažením myší a výběr otázek v Souboji o mapu.
- Mapové vrstvy včetně hradů, jídel a tematických map s vlajkami. Mapy minulosti, pravěkou Zemi se siluetami dinosaurů, stroj času, rádia (bez přehrávání zvuku), tisk a odkazy.
- Planety a cestu do vesmíru od oddálení glóbu po přistání přiblížením. Ověřuje i to, že pohled po přistání zůstane na planetě. Zkouší Slunce, hvězdy a galaxie, dalekohled a návrat z něj.
- Platnost dat v atlasu. Svátky podle měsíčního kalendáře mají mít datum na rok dopředu, lekce správné odpovědi a výpravy platné souřadnice. U jídel, jazyků, satelitních míst a vlajek ověřuje odkazy na existující státy.

## Rychlost a bez internetu

- Glóbus startuje bez velkých modulů: Souboj o mapu, vesmír s dalekohledem a mapy ke stažení se načtou až při prvním
  použití (vesmír už ve chvíli, kdy se glóbus oddaluje k hranici vesmíru, Souboj při otevření nabídky her).
- Přesné hranice států se stáhnou od přiblížení 3,6, všechny řeky a jezera až od 4,6 – do té doby stačí hrubší data.
- Pohled z vesmíru používá zmenšené mapy povrchů 1024 × 512 (`tools/planety_male.py`, čtvercové mercatorovské mapy
  převede do rovnoběžkového zobrazení, ať nejsou póly planet zkreslené); velké zůstávají pro glóbus planety.
- **Uložit do zařízení** ukáže velikost a jde vybrat, co uložit (pravěk, planety a vesmír, vlajky); `tools/verze.py`
  velikosti spočítá a zastaví nasazení, kdyby se do zařízení měl ukládat soubor větší než 6 MB. Rozbalovací seznam řekne,
  co bez internetu funguje a co ne. Service worker si navíc pamatuje až 500 dlaždic z míst, kde dítě bylo (snímky NASA,
  výšky terénu, podrobná mapa OpenFreeMap; satelit Esri ne – jeho podmínky to nedovolují).
- **🔋 Úsporný režim** (Nastavení v nápovědě) pro starší tablety: menší rozlišení, glóbus se sám neotáčí, bez animací
  a průhledných panelů. Na slabém zařízení (málo paměti nebo jader) ho web jednou nabídne.
- Test vypíše, za jak dlouho glóbus naběhne a kolik skriptů a dat stáhl.

## Údržba

- Jednou týdně GitHub Actions (`.github/workflows/zdroje.yml`) spustí `tools/kontrola_zdroju.py`: odpovídají cizí služby,
  ze kterých glóbus bere data za běhu (satelit, výšky, Wikipedie, fotky, počasí, zemětřesení, ISS, rádia, snímky oblohy)?
  Když ne, kontrola skončí chybou a přijde e-mail. Web sám výpadek ohlásí jednou stejnou hláškou a funguje dál.
  Hlídá i přesměrování služby na jiný server a podmínky užívání (věta o bezplatném nebo nekomerčním použití
  a limitu dotazů musí na stránce s podmínkami zůstat – když zmizí, je potřeba podmínky přečíst znovu).
- Při každém nasazení `tools/kontrola_odkazu.py` ověří, že odkazy a cesty v dokumentaci vedou na existující soubory,
  a `tools/kontrola_emoji.py`, že web nepoužívá emoji z Unicode 15 a novější (starší iPady by je neukázaly).
- Při každém nasazení `tools/kontrola_vrstev.mjs` projde bodové vrstvy: platné souřadnice, žádné dvě ikony na stejném
  místě, bod leží ve státě z podtitulku karty, texty karet mají nejvýš 400 znaků (ať je dítě dočte) a nemají časté
  překlepy, a každá vrstva má přepínač v Na glóbu, legendu a ikonu (test v prohlížeči hlídá, že se na stránce
  Na glóbu žádné jméno ani ikonka neopakuje).
- Při každém nasazení `tools/kontrola_slovniku.mjs` ověří, že v anglickém slovníku patří každý anglický překlad jen
  k jednomu českému textu. Vypnutí anglického režimu vrací češtinu podle obráceného slovníku a dva texty se stejným
  překladem by se zaměnily.
- `tools/verze.py` (i při nasazení) hlídá, že importy vlastních modulů mají `?v=…`, že každý modul a datový soubor,
  který kód načítá, je v seznamu pro stažení do zařízení, a že se bodové vrstvy, listy k tisku a kvízy z vrstev
  nenačítají hned při startu. Zároveň spustí `tools/prehled.mjs`, který aktualizuje [přehled vrstev a velikosti dat](data.md#bodové-vrstvy-a-velikost-dat).
- `tools/kontrola_wiki.py` (ručně) ověří, že články na české Wikipedii, na které vedou karty, existují a nejsou
  rozcestníky, a vypíše články bez hlavního obrázku (karta pak nemá fotku).
- `tools/kontrola_nazvu.py` vypíše do `tools/podezrele_nazvy.txt` názvy v datech, které vypadají anglicky,
  k ruční kontrole; opravy patří do `tools/nazvy_opravy.json`.
- Jednou měsíčně (`.github/workflows/radia.yml`) se znovu stáhne a ověří seznam rádií; když se změní, uloží se a web
  projde běžnou kontrolou a nasazením.
- Jednou ročně (`.github/workflows/obyvatele.yml`, 20. ledna) `tools/obnov_obyvatele.py` stáhne z Wikidat nejnovější
  počet obyvatel států (s rokem, který ukazuje karta státu); když se čísla změní, uloží se a web se znovu otestuje a nasadí.
