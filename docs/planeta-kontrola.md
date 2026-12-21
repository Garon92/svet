# Kontrola Živé planety na různých místech světa

**Hlavní vizuální kontrola porovnává výhled s fotografií.** [Postup pro tentýž bod a směr](planeta-fototest.md) zachová také hůře vycházející záběry. Vizuální shoda sama neodhalí například průchozí kolizi, ticho v autě ani vymazání jednotlivého snímku po změně velikosti. Tyto chyby mají vlastní zkoušky.

[Test přistání](../tools/test_planeta_globus.cjs) vybere 24 míst mimo Česko, otevře je postupně v Chromiu a uloží i neúspěchy. [Vyhodnocení](../tools/kontrola_planety.cjs) pracuje se stejnou geometrií, jakou dostala hra od svého workeru.

**Výsledek měří dostupnost podkladů a vlastnosti herního modelu ve vzorku.** Podíl zapsaných výšek nevypovídá o jejich přesnosti. Ke zjištění přesnosti by bylo třeba porovnat konkrétní stavby, trasy a výšky s nezávislým podkladem. Ani výřez bez varování nemusí být věrný.

## Spuštění

Z kořenové složky repozitáře lze bez připojení ověřit výběr bodů a diagnostiku. Pro opakování na stejných místech zachovejte seed a verzi atlasu.

```sh
node --test tools/test_planeta_kontrola.mjs
PLANETA_PLAN=1 PLANETA_SEED=kontrola-20261220 node tools/test_planeta_globus.cjs
```

Síťový běh vyžaduje Node.js s dostupným balíčkem Playwright a jeho Chromium. Pokud je balíček instalovaný mimo projekt, nastavte `NODE_PATH` na příslušnou složku `node_modules`. Pro místní běh spusťte v druhém terminálu `python3 -m http.server 8000 --bind 127.0.0.1`.

```sh
vystup=$(mktemp -d)
PLANETA_SEED=kontrola-20261220 PLANETA_FOTO="$vystup" PLANETA_RAW=1 \
  PLANETA_URL=http://127.0.0.1:8000/ node tools/test_planeta_globus.cjs
```

Pro kontrolu veřejné verze na nové sadě stačí změnit adresu a seed. Bez `PLANETA_FOTO` se vytvoří nová dočasná složka a její cesta se vypíše na chybový výstup.

```sh
PLANETA_URL=https://garon92.github.io/svet/ PLANETA_SEED=dalsi-vzorek \
  node tools/test_planeta_globus.cjs
```

- `PLANETA_OD=2 PLANETA_DO=3` spustí jen bod s indexem 2. Číslování začíná nulou, horní mez se nezapočítává. Po opravě je vhodné zopakovat dotčený bod a původní běh ponechat vedle něj.
- `PLANETA_RAW=1` uloží lokální výběr geometrie pro další rozbor do `*.json.gz`. Bez dalšího stahování jej přeměří `PLANETA_OPAKOVAT="$vystup" node tools/test_planeta_globus.cjs`. Výstupy mají názvy `premereno.jsonl`, `souhrn-premereno.json` a `souhrn-premereno.html`.
- Běh stahuje veřejné podklady stejně jako hra. Neplánujte hromadné běhy. Ukládejte výsledky mimo web, při dalším použití respektujte [zdroje a licence](planeta-zdroje.md).
- Běžné testy bez sítě spouštějí pouze [kontrolu výběru a výpočtů](../tools/test_planeta_kontrola.mjs).

## Jak číst výsledky

Nejrychlejší přehled poskytne místní galerie `souhrn.html`. Kliknutím zvětšíte snímek přistání. Souřadnice jsou vždy v pořadí **zeměpisná délka, šířka**. Snímek ukazuje počáteční pohled. Varování se mohou týkat místa až kilometr od středu v každém směru.

| Soubor nebo pole | Význam |
| --- | --- |
| `plan.json` | Plný plán včetně pořadí, seedu, souřadnic a natočení mapy před prvním síťovým požadavkem. Po přistání volí směr pohledu sama hra. |
| `mereni.jsonl` | Jeden řádek za každý pokus, také na standardním výstupu. Obsahuje čas, adresu webu, verzi Chromia, snímek a případné chyby. |
| `souhrn.json` | Počty za celý vzorek, za typy výřezů a za kontinenty atlasu. Jmenovatelem podílů výšek je počet modelovaných částí staveb. Husté čtvrti tak mají větší váhu. |
| `hra.vrstvy` | Využití podkladů hlášené hrou v celém načteném okolí včetně okraje. Nula může znamenat nepoužitelnost vrstvy v daném místě, nepřítomnost objektů i výpadek. |
| `mereni.podklady` | Výškopis, náhradní reliéf, skutečně načtené a plánované vektorové dlaždice, omezení modelu, případně počet upravených vzorků terénu. Příznak `omezene` může vzniknout i při načtení všech dlaždic. |
| `sit` | HTTP chyby a nedokončené přenosy podle serveru během přistávání. Může jít i o zrušený požadavek či nepovinnou vrstvu. Samy nedokládají výpadek celé mapy. |
| `mereni.varovani`, `mereni.priklady` | Počty a nejvýše tři konkrétní příklady na typ, s hodnotou a pokud možno indexem prvku v geometrii. |
| `chyby` | Chyba aplikace, načítání scény, měření nebo snímku. Takový běh vrací nenulový kód. Varování k ruční kontrole sama běh neshodí. |

Stejný seed a atlas dávají shodný plán. Poskytovatelé mohou mezi běhy změnit dlaždice a některé zdroje mohou vypršet na časovém limitu. Při porovnávání verzí proto zkontrolujte vedle výsledků také dostupnost vrstev.

## Výběr před načtením

Každá ze šesti kontinentálních skupin států atlasu dostane čtyři body. Skupina se řídí příslušností státu v atlasu. Například i sibiřský bod v Rusku se tak může počítat do Evropy.

1. Město s alespoň 500 tisíci obyvateli z místního katalogu, náhodný posun do 1 150 m od středu.
2. Menší město z katalogu, posun do 520 m. Města mají v rámci skupiny stejnou pravděpodobnost a posun je rovnoměrný v ploše kruhu. Přístavy mohou skončit ve vodě.
3. Bod souše podle hrubých hranic atlasu, aspoň 15 km od evidovaných měst. Losuje se rovnoměrně podle plochy na kouli do 75° zeměpisné šířky. Menší nezapsaná sídla se tu mohou vyskytovat.
4. Ve třech vylosovaných skupinách bod do 180 m od vrcholu lomené čáry řeky, ve zbývajících třech bod uvnitř polygonu pohoří. Generalizovaná mapa řek neposkytuje přesnou polohu koryta.

Vyloučeny jsou Česko, body nad 75° šířky a sousední středy do 5 km. Pořadí je promíchané. **Neúspěšný bod se nenahrazuje.** Záměrně jsou zastoupena města, obtížné oblasti a souš mimo katalog měst. Vzorek neposkytuje odhad četností pro celou planetu, oceány ani polární oblasti.

## Co se kontroluje

Měření používá středových 2 × 2 km každého výřezu. Chybějící jmenovatel znamená `null`. Prahy jsou pracovní vodítka pro ruční kontrolu.

- **Stavby** se počítají podle středu obálky půdorysu. Jedna budova může v modelu tvořit více částí. [Třídění výšek ve hře](../assets/planeta/podklady.js) rozlišuje kladnou zapsanou výšku v mapě, odvození z pater, ČÚZK, Open Buildings či snímků a ostatní odhady podle mapové dlaždice, okolí nebo pravidel hry. Nerozpoznaný zdroj se v kontrole počítá samostatně. Všechny typy zůstávají ve slovníku `zdroje`. Pole `barvaStrechyPct` udává podíl částí s odstínem doplněným ze snímků.
- **Výška a hustota** upozorní na součet stěn a střechy nad 140 m, přes 70 částí v čtverci 100 × 100 m či průměr přes 3 500 částí/km². U zvýšené části se do výšky nezahrnuje volný prostor pod ní.
- **Stavba na vodě** vyžaduje alespoň 70 % bodů pod hladinou o více než 5 cm. Z rastru 5 × 5 v obálce musí alespoň tři vzorky ležet v půdorysu mimo nádvoří. Vynechávají se zvýšené části. Převýšení pod půdorysem se zvýrazní nad 8 m a současně 35 % úhlopříčky obálky.
- **Terén** se kontroluje po vodorovných a svislých hranách sítě na souši. `srazPct` počítá hrany se sklonem přes 100 %. Absolutní výšky dopočítáváme přičtením referenční výšky k výslednému modelu. Při proměnlivé hladině (`spad`) určuje ponoření na každém místě samostatná mřížka hloubek. Bez ní se takový výřez nedá vyhodnotit.
- **Silnice** se posuzují po celých 16 m trasy se vzorky po 4 m. Sledujeme převýšení konců větší než 25 % délky na souši a úsek se všemi pěti vzorky více než 10 cm pod vodou. Měří se terén pod osou vozovky. Mosty, nadjezdy s vlastní niveletou, koleje, schody a pěšiny vynecháváme.

Přírodní útes, hustá historická čtvrť nebo přístavní stavba nad hladinou mohou překročit zvolené meze oprávněně. Poloha a geometrie podkladů se mohou lišit také kvůli měřítku a datu pořízení.
