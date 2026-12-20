# Živá planeta

[Spustit výpravu do Ria](https://garon92.github.io/svet/?akce=zivaPlaneta) · [Atlas](../README.md) · [Podklady a licence](planeta-zdroje.md) · [Online výřezy](planeta-online.md)

## První výprava

Na glóbu podrž prst nebo klikni pravým tlačítkem a vyber **Přistát tady**.
V nabídce **Objevuj → Svět a lidé → Živá planeta** se začíná na Praia Vermelha.
Klepnutím na název místa nahoře můžeš přeletět na další pobřeží.

| Místo | Co stojí za to zkusit |
| --- | --- |
| Praia Vermelha, Brazílie | Vzlétnout nad pláž v Riu, sledovat lanovku a najít Cukrovou homoli. |
| Fort Kochi, Indie | Pozorovat rybářské sítě a čluny. Otočit se od vody a proletět nad střechami města. |
| Jezero Naivasha, Keňa | Dojít k rákosí a vyfotit hejno ptáků nad vodou. |

Hráč se pohybuje po čtverci 2 × 2 km. V jeho okolí je ještě 280 m podkladů pro výhled.
V připravené oblasti se přistává přímo na zvolených souřadnicích. Jinde hra na vyžádání
připraví [online výřez](planeta-online.md) do 85° zeměpisné šířky. Závisí na podkladech,
připojení a podpoře zpracování obrázků ve workeru. Při výpadku podrobné mapy lze vidět jen reliéf.
Na cestu přes hranici výřezu je třeba vybrat další bod. Tři připravené výpravy jsou
i v balíčku „Uložit do zařízení“.

| Akce | Klávesnice a myš | Dotyk |
| --- | --- | --- |
| Chůze a běh | WASD nebo šipky, Shift zrychlí | Kolečko vlevo, na okraji běh |
| Rozhlížení | Táhni myší | Táhni po krajině |
| Skok | Mezerník | Skok |
| Jetpack a automatické přistání | J | Vzlétnout, Přistát |
| Stoupání a klesání | Drž E nebo mezerník, dolů Q | Drž šipku nahoru nebo dolů |
| První a třetí osoba, dalekohled | V, B | Pohled, Přiblížit |
| Uložit snímek do deníku | F | Vyfotit |
| Co pochází z mapy, návod | I, H | Data, otazník |
| Návrat | Esc | Glóbus |

Nad vodou tě jetpack udrží ve vzduchu. V nápovědě můžeš kdykoli obnovit výchozí pozici.
**Data** ukazují polohu, výšku, typ nejbližšího povrchu nebo půdorys pod hráčem.
Zobrazí také rozdíl mezi zapsanou výškou domu a odhadem. Přesnost limitují původní měření.
Fasády, stromy, slunečníky, rybářské sítě, lodě i ptáky dokresluje hra. Provoz lanovky je modelový.

## Architektura a životnost

- [Atlas](../assets/app.js) zůstává v MapLibre. Akce `zivaPlaneta` načítá
  [hru](../assets/planeta/hra.js), [ovládání](../assets/planeta/panel.js), CSS a lokální Three.js
  až po spuštění. Týká se jí rodičovské skrytí her. Zákaz internetu vypíná tvorbu nového výřezu.
  Tlačítka se neukážou v kartě vlastní polohy GPS. V atlasu se při návratu zachová rozdělaná práce.
- [Worker](../assets/planeta/svet.js) načte [balíček](../data/planeta/README.md)
  nebo sestaví výřez z terénu a vektorových dlaždic. Nejdřív pošle výškovou síť,
  mapku a půdorysy potřebné pro kolize. Pak přijímá požadavky na jednotlivé díly v pořadí podle
  vzdálenosti. Přenáší číselné buffery bez kopírování. Verze generátoru, souřadnice výřezu,
  ID domu nebo index dílu určují opakovatelnou variantu při stejných vstupních datech.
- [Prostor](../assets/planeta/prostor.js) používá metry na východ, nahoru a na jih.
  Počátek pro vykreslování se posouvá ve stejných krocích jako síť dílů. Fyzika dál používá
  souřadnice výřezu, stejnou diagonálu trojúhelníků jako terén a index půdorysů s buňkami 32 m.
  [Pohyb](../assets/planeta/pohyb.js) rozkládá snímek na kroky do 10 cm i při letu 48 m/s.
  Budovy a terén zůstávají pevné i během změny detailu. Stromy, zábradlí, malé dekorace a lana
  jsou průchozí. Mapa místy slučuje domy a nerozlišuje úrovně vozovek.
- [Krajina](../assets/planeta/krajina.js) používá Three.js a WebGL 2, sloučené stěny, okna
  vykreslená shaderem, instancované stromy, stínovou mapu, mlhu, pohyb listí a vodu s pěnou podle
  hloubky. [Lanovka](../assets/planeta/lanovka.js) a [pobřežní motivy](../assets/planeta/pobrezi.js)
  jsou oddělené od přípravy dat. [Postavička](../assets/planeta/cestovatel.js) je jedna síť s kostrou
  a samostatnými tryskami. Výstroj se řídí volbou v „Můj cestovatel“.
- Prototyp používá vlastní GLSL shadery. WebGPU vyžaduje převod materiálů a srovnání výkonu,
  zatím se nepoužívá. Další vývoj zahrnuje návazné výřezy, podrobnější lokální architekturu,
  modely významných míst, lidi, provoz a proměnlivé počasí.
- Nativní dialog izoluje vstup. Na pozadí nebo při čtení nápovědy je hra pozastavená.
  Při změně výpravy se ukončí worker, odstraní geometrie, instance, kostra, materiály, stíny a textury.
  Zavření navíc zruší posluchače, renderer a kontext WebGL. [Verzování](../tools/verze.py)
  zahrnuje moduly hry a podklady do služby [offline](../sw.js) mimo základní instalaci.
- [Pas](../assets/pas.js) uloží při návštěvě připravené výpravy razítko země.
  [Deník](../assets/denik.js) odděluje virtuální výpravy od skutečných návštěv. Na vyžádání
  uloží souřadnice, datum a JPEG do zařízení. Fotografie se nepřenášejí přes QR, popis místa ano.
  Při běžném hraní se neodesílá telemetrie. Poskytovatelé online mapy vidí požadované dlaždice.

## Výkonnostní rozpočty

| Oblast | Nastavení nebo cíl |
| --- | --- |
| Dostupnost | Cíl do 5–10 s od vstupu na dobrém připojení. Čas ve hře se měří od žádosti o výřez po první vykreslení. |
| Data | Jeden lokální výřez do 1,5 MB, do 256 KiB po gzip. Online do 1,2 MB reliéfu a 8 MB vektorů po rozbalení. |
| Geometrie | 321 × 321 bodů terénu, krok 8 m. Jeden díl měří 256 × 256 m. Současně nejvýše tři požadavky workeru. |
| Detail | Vyšší detail do 333 m od středu dílu, nižší do 1 160 m. Na dotykových zařízeních a při úspoře 234 a 810 m. Přepočet okruhu po 64 m. |
| Grafika | Cíl 60 FPS při 1080p na M1 Pro, 30 FPS na tabletu. Přibližně 2,25 milionu pixelů, při úspoře 1,25 milionu. Pod 26 FPS se snižuje rozlišení. Stínová mapa 1 024² jen ve vyšší kvalitě. |
| Sledování | V panelu Data jsou FPS, počet snímků nad 50 ms, volání rendereru a počet připravených dílů. Pro testy je na dialogu `mereni` také počet trojúhelníků, geometrií, textur a velikost JS haldy, pokud ji prohlížeč zpřístupňuje. |

## Kontrola změn

Použij [místní server a Playwright](vyvoj.md#testy). Server pro tento test spusť na portu 8000.
Příkaz `python3 tools/verze.py` aktualizuje i odkazy ve workeru. Obnovu geografických dat
popisuje [návod k balíčkům](../data/planeta/README.md).

```sh
python3 tools/test_planeta_data.py
node tools/test_planeta.mjs
node tools/test_planeta_web.cjs
WEBKIT=1 DOTYK=1 node tools/test_planeta_web.cjs
OPAKOVANI=7 node tools/test_planeta_web.cjs
```

Pro test veřejného webu nastav `PLANETA_URL=https://garon92.github.io/svet/`.
Prohlížeč běží v čistém dočasném profilu. Ověřuje i fotku, přepnutí pohledu,
přistání, návrat přes nabídku, výběr bodu na mapě a ukončení workeru.

## Deník vývoje

**20. 12. 2026 · První hratelná verze**

1. Audit vstupů do atlasu, zdrojů MapLibre, výšek Terrarium, pasu, deníku a chování offline.
   Po [ověření dostupnosti a licencí](planeta-zdroje.md) padla volba na Mapzen, OSM a ESA WorldCover.
   U GEDTM30 zbývá vyjasnit měřítko výšek.
2. Sestavení Ria, následně Fort Kochi a Naivashy. Výřezy z uložených podkladů jsou při opakovaném
   sestavení shodné. Na testovacím bodě v centru Prahy fungovalo i vytvoření online výřezu.
3. Testy odhalily průlet úzkou zdí, chybu při přechodu 180. poledníku a odmítnutí obrázku
   ve WebKitu v soukromém režimu. Opravy ověřují testy kolizí, souřadnic a opětovného načtení JPEG.
4. V místním Chromiu s Metal na M1 Pro při 1 920 × 1 080 vykázaly sekundové vzorky po přistání
   110–120 FPS. Při sedmi nových vstupech do Ria se po načtení výřezu JS halda pohybovala mezi
   99 a 105 MB, při stejném pohledu renderer hlásil 28 geometrií a 4 textury před přidáním kontaktního stínu.
   Emulace dotyků ve WebKitu na témže počítači ověřila ovládání. Výkon na fyzickém tabletu a
   paměť po několika hodinách ještě nejsou změřené.
