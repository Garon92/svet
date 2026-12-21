# Porovnání herního výhledu s fotografií

[Seznam záběrů](../tools/planeta-vyhledy.json) uchovává 43 veřejných fotografií
z [federovaného katalogu Panoramax](https://docs.panoramax.fr/federated-catalog/)
pomocí identifikátorů, popisných údajů, autora a licence. Metadata jsou
pod ODbL 1.0, jednotlivé snímky mají vlastní licence. Fotografie ani model
pro vyhodnocení se nestahují s hrou. Galerie je lokální výstup testu.

## Co srovnáváme

- Z první série 34 vybraných záběrů byly dva uvnitř budovy a jeden ukazoval
  detail plánku. Ty jsme před vyhodnocením vyřadili. Zůstalo 20 vývojových
  a 11 kontrolních venkovních záběrů. Dalších 12 kontrolních stanovišť
  rozšířilo vzorek o mosty, lesy a pobřeží. Kontrolní série slouží
  k posouzení změn na jiných souřadnicích. Záběry ze stejného města nemusí
  být statisticky nezávislé.
- [Příprava vzorku](../tools/planeta_fototest.mjs) ověřuje licenci a autora,
  načte velikost SD nebo náhled a pro panoramata vytvoří čtyři
  [perspektivní výřezy](../tools/planeta_vyhledy.cjs) po 90°. Dalších 57 směrů
  má vlastní souhrn, aby panorama nemělo čtyřnásobnou váhu.
- [Prohlížeč](../tools/test_planeta_fotky.cjs) zachová zeměpisnou polohu,
  poměr stran, azimut a vodorovný úhel záběru. Při chybějícím sklonu
  nebo natočení předpokládá nulu. Použije výšku 1,65 m u běžné fotografie
  a 2,25 m u panoramatu. Vychází z místního povrchu včetně mostu.
  Při kolizi s vysokým objektem ponechá kameru u země a zapíše varování.
  Kamery neposouváme ručně do ulice.
- Obě hry používají stejnou odhadovanou hodinu, sezónu a slunečné počasí.
  Světlo, skutečné počasí, provoz a rok map se mohou lišit. Při testu
  se v obou verzích odfiltrují celé referenční série z fotografických vstupů
  hry. Mapa je síťová, jednotlivé poskytované vrstvy mohou mezi běhy vypadnout.
  Test ukládá dostupné vrstvy. Při neúplné sadě hlavních mapových dlaždic
  nebo náhradním terénu po výpadku měření daného místa selže. Při dalším
  spuštění se zopakuje na stejném stanovišti bez výběru podle vzhledu.
- [Vyhodnocení](../tools/planeta_shoda.py) porovnává podíly devíti tříd
  ve 4 × 4 oblastech. Pro každou oblast sčítá menší z obou podílů jednotlivých
  tříd a průměr převádí na body 0 až 100. Dále porovnává histogramy
  velikosti a směru gradientu jasu v osmi orientacích. Součet průniků dělí
  průměrným množstvím hran v obou obrazech. Z každého obrazu jsou vynechány
  okraje kvůli ovládacím prvkům a popiskům.
- Model [SegFormer B0 pro ADE20K](https://huggingface.co/Xenova/segformer-b0-finetuned-ade-512-512)
  může např. zaměnit plochu hřiště s ulicí nebo stěnu s obrazem.
  Proto procházíme i fotografie a oba herní snímky vedle sebe. Body nejsou
  procenta věrnosti celé planety. Dostupná místa se soustředí hlavně v Evropě.
  Přesnost polohy v metrech je údaj poskytovatele, chybí-li, galerie to uvede.

## První srovnání z 21. prosince 2026

Výchozí hrou je revize `d9264d20` s verzí prostředků `52053080`.
Hlavní výhledy vznikly při ověřování grafiky `4efb680e`. V průběhu zkoušky
jsme doplnili časovou rezervu pro rozběhnuté stahování mapy a kontrolu
úplnosti dlaždic. Vydání `84622dea` má shodné vykreslování. V Bruselu chyběly
při prvním pokusu všechny čtyři dlaždice hlavní mapy. Stejný záběr se
po úpravě stahování zopakoval. Ve výsledných dvojicích byly dostupné všechny
hlavní mapové dlaždice. Vedlejší směry mají samostatný běh a jiné načasování.

| Vzorek | Počet | Plochy dřív | Plochy nyní | Hrany dřív | Hrany nyní |
| --- | ---: | ---: | ---: | ---: | ---: |
| Kontrolní místa | 23 | 52,92 | 53,07 | 48,48 | 49,05 |
| Vývojová místa | 20 | 62,91 | 64,95 | 46,20 | 48,03 |
| Všechna místa, jeden směr | 43 | 57,57 | 58,60 | 47,42 | 48,57 |
| Další směry panoramat | 57 | 62,56 | 61,86 | 49,94 | 48,00 |

Na kontrolních místech se shoda ploch zvýšila v 10 případech a snížila
ve 13. U hran byl poměr opačný. Malý průměrný rozdíl a pokles ve vedlejších
směrech nedokládají plošné zlepšení věrnosti. Vedlejší pohledy na stejném
místě jsou navzájem závislé. Provoz, zástavba a blízké koruny stromů
mohou podstatně změnit podíl viditelné oblohy a budov.

- Pravidla hry jsou společná pro všechna místa. Například
  v Lyonu pravidla pro náměstí odstranila nesprávné parkoviště a v Benátkách
  se objevilo podloubí. V části Tchaj-wanu zakryl nový strom pohled na obchod.
  Ve výhledu na les nad Rouenem jsou spodní větve příliš husté.
- Čtyři hlavní místa měla v obou verzích překážku v poloze kamery.
  Ponecháváme je ve výsledcích. Rozdíl několika metrů nebo nepřesný
  kompas někdy schová celou ulici. U záběru z Karlova mostu odpovídá
  udávaný azimut téměř severu, zatímco fotograf mířil k mostecké věži.
- Jiné pouliční fotografie se při hlavním běhu uplatnily v okolí 18 míst
  před úpravou a 27 po ní. U dalších směrů byly zdroje k dispozici
  pro 18 záběrů před úpravou a jen 3 po ní. Změnu výsledků nelze
  připsat pouze algoritmům hry.

## Opakování

Z kořene repozitáře spusťte dvě verze hry na různých lokálních adresách,
včetně datových souborů. Příklad předpokládá původní verzi na portu 8763,
novou na portu 8762 a Node.js s Playwrightem a Chromiem podle
[návodu k vývoji](vyvoj.md). Pracovní adresář ponechte mimo veřejný web.

```sh
export PLANETA_FOTO=$(mktemp -d)
node tools/planeta_fototest.mjs
python3 -m venv "$PLANETA_FOTO/env"
"$PLANETA_FOTO/env/bin/python" -m pip install numpy pillow onnxruntime
mkdir -p "$PLANETA_FOTO/model/onnx"
curl -fL 'https://huggingface.co/Xenova/segformer-b0-finetuned-ade-512-512/resolve/main/onnx/model.onnx' \
  -o "$PLANETA_FOTO/model/onnx/model.onnx"
```

Otisk použitého souboru ONNX pro reprodukci je
`3e5c18a4be395f16646438d54c42377ddc202edfa33d5eced0c9506de75c44c2` (SHA-256).
Váhy nejsou potřeba pro samotné pořízení snímků.

```sh
for verze in drive nyni; do
  if [ "$verze" = drive ]; then port=8763; else port=8762; fi
  export PLANETA_URL="http://127.0.0.1:$port/"
  node tools/test_planeta_fotky.cjs "$verze"
  BOKY=1 node tools/test_planeta_fotky.cjs "$verze"
  KONTROLA=1 node tools/test_planeta_fotky.cjs "$verze"
  KONTROLA=1 BOKY=1 node tools/test_planeta_fotky.cjs "$verze"
done
"$PLANETA_FOTO/env/bin/python" tools/planeta_shoda.py drive nyni
BOKY=1 "$PLANETA_FOTO/env/bin/python" tools/planeta_shoda.py drive nyni
# Volitelně nehodnocený rozhled pro běžné snímky v nové verzi.
ROZHLED=1 node tools/test_planeta_fotky.cjs rozhled
KONTROLA=1 ROZHLED=1 node tools/test_planeta_fotky.cjs rozhled
node tools/planeta_galerie.mjs
```

U běžných fotografií se může lišit zadaný směr kompasu a skutečný směr
objektivu. Volba „Rozhlédnout se ve hře ze stejného místa“ ponechá zdrojový
snímek beze změny. Vedle něj se dá přepínat osm herních pohledů po 45°
v novém běhu, který může mít jiné obsazení ulic i dostupnost mapových vrstev.
Žádný jejich výběr ani nejlepší úhel se nezapočítává do bodů.

Otevřete `$PLANETA_FOTO/srovnani/Globus.html`. Relativní složka `snimky`
patří k souboru HTML. Galerii lze procházet šipkami, posouvat předěl
mezi fotografií a simulací a filtrovat místa se zlepšením nebo poklesem shody ploch.
Při výpadku zkontrolujte hlášení a počty uložených záběrů. Hotové záznamy
se při opakování přeskočí, pokud nezadáte `ZNOVU=1`. Zmizí-li fotografie
z katalogu nebo se změní licence, chybějící záznam nenahrazujte hezčím záběrem.

Pro další místa použijte prázdnou pracovní složku a připravte v ní před
výběrem soubor `centra.json` ve tvaru `{"misto":["Popis",14.4,50.1]}`.
Pak znovu spusťte přípravu. Z nejvýše 24 návrhů na střed vybíráme vhodnou
denní fotografii na šířku podle vzdálenosti a udané přesnosti. Každý třetí
záznam je kontrolní. Soubor `vzorek.json` sdílejí oba běhy. Pokud se na snímku
nedá srovnat venkovní scéna, lze důvod před spuštěním hry zaznamenat do
`vyjimky.json` například jako `{"misto":"Interiér"}`.
