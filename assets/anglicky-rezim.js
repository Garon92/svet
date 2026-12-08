// Anglický režim na procvičení: ovládání aplikace (tlačítka, nabídky, nadpisy, popisky údajů v kartách)
// se přepne do angličtiny. Delší texty (články, příběhy) zůstanou česky – jde o to učit se slovíčka,
// která dítě zná z češtiny. Překládají se jen přesné shody krátkých textů ze slovníku níže.
const KLIC = 'globus-anglicky';
export const anglickyRezim = () => { try { return localStorage.getItem(KLIC) === '1'; } catch { return false; } };

export const SLOVNIK = {
  '▾ Sbalit legendu': '▾ Collapse legend', 'Vypnout': 'Turn off',
  'Kde máš domov?': 'Where is your home?', 'Najít město nebo obec': 'Find a town or village',
  'Změřit vzdálenost': 'Measure distance', 'Změřit plochu': 'Measure area', 'Ukončit měření': 'Finish measuring',
  'Vyber na mapě dvě místa.': 'Choose two places on the map.', 'Označ na mapě rohy oblasti.': 'Mark the corners of an area on the map.',
  'Zrušit přidání': 'Cancel adding a place', 'Konec hledání': 'End the hunt',
  'Vybrat si kvíz': 'Choose a quiz', 'Pro rodiče: nastavit plán': 'Parents: set the schedule',
  'Dnes nemáš naplánovaný žádný kvíz.': 'You have no quiz planned for today.',
  'Vrátit původní podklad': 'Restore the original base map', 'Vybrat podklad': 'Choose a base map',
  // Horní lišta a tlačítka
  'Glóbus': 'Globe', 'Atlas světa česky': 'World atlas in Czech', 'Výpravy': 'Trips', 'Škola': 'School', 'Cesta': 'Journey', 'Pas': 'Passport', 'Měřit': 'Measure',
  'Tisk': 'Print', 'Objevuj': 'Explore', 'Kvíz': 'Quiz', 'Hry': 'Games', 'Vrstvy': 'Layers', 'Otázka dne': 'Question of the day',
  // Nabídka (dávka 549): dok, domovy a skupiny
  'Hraj': 'Play', 'Moje': 'My stuff', 'Vrstvy mapy': 'Map layers', '🗺️ Vrstvy mapy': '🗺️ Map layers', '🔭 Poznávej': '🔭 Learn', 'Vzhled mapy': 'Map style',
  'Vesmír': 'Space', 'Minulost a čas': 'Past and time', 'Svět a lidé': 'World and people', 'Příroda a počasí': 'Nature and weather', 'Nástroje': 'Tools',
  'Tisk a stažení': 'Print and download', 'Dnes': 'Today', 'Kvízy': 'Quizzes', 'Spolu': 'Together', 'Pas a sbírky': 'Passport and collections',
  'Můj deník': 'My diary', 'Můj plán': 'My plan', 'Nastavení a pomoc': 'Settings and help', 'Živě': 'Live', 'Příroda': 'Nature',
  'Zvířata a rostliny': 'Animals and plants', 'Lidé a stavby': 'People and buildings', 'Barvy na mapě': 'Colours on the map',
  'Fotky z okolí': 'Photos nearby', 'Moje na mapě': 'My things on the map', 'Bez internetu': 'Offline', '⭐ Moje oblíbené': '⭐ My favourites',
  '👋 Začni třeba tady': '👋 Start here', 'Kvíz na mapě': 'Map quiz', 'Pexeso': 'Memory game',
  'Místo, mapa, hra…': 'Place, map, game…', 'Hledat na glóbu': 'Search the globe', 'Zavřít': 'Close', 'Zpět': 'Back', '← Zpět': '← Back', '🌍 Zpět': '🌍 Back',
  'Další': 'Next', 'Další otázka →': 'Next question →', 'Ukázat výsledek': 'Show result', 'Hrát znovu': 'Play again', '↺ Hrát znovu': '↺ Play again', 'Začít kvíz': 'Start quiz',
  'Změnit nastavení': 'Change settings', 'Nevím – ukaž mi to': "I don't know – show me", 'Přeskočit': 'Skip', 'Hotovo': 'Done', '✓ Hotovo': '✓ Done',
  // Objevuj – skupiny
  'Planety a hvězdy': 'Planets and stars', 'Dějiny a dinosauři': 'History and dinosaurs', 'Státy a zvyky': 'Countries and customs',
  'Počasí a krajina': 'Weather and landscapes', 'Změř nebo kresli': 'Measure or draw', 'Mapy a listy': 'Maps and worksheets',
  'Denní výzvy': 'Daily challenges', 'Otázky a odpovědi': 'Questions and answers', 'Pexeso a hádanky': 'Matching and guessing games',
  'Pro více hráčů': 'Play with others', 'Cesty s průvodcem': 'Trips with a guide', 'Lekce a kartičky': 'Lessons and flashcards',
  'Razítka a odznaky': 'Stamps and badges', 'Zapsaná místa': 'Saved places', 'Úkoly na dnešek': 'Today’s tasks', 'Ovládání a pomoc': 'Controls and help',
  'Téma': 'Topic', 'Všechna témata': 'All topics', 'Karty a vlajky': 'Cards and flags', 'Se zvířaty': 'Animal games',
  'Hledání na mapě': 'Map hunts', 'Slova a hádanky': 'Word games and puzzles', 'Odhady a řazení': 'Guessing and sorting', 'Cesty a dobrodružství': 'Travel and adventures',
  'Planety a měsíce': 'Planets and moons', 'Hvězdy a noční obloha': 'Stars and the night sky', 'Rakety a astronauti': 'Rockets and astronauts', 'Velikosti a pokusy': 'Sizes and experiments',
  'Zápisy z cest': 'Travel journal', '📍 Zápisy z cest': '📍 Travel journal',
  'Letadla': 'Aircraft', 'Rádia': 'Radio stations', 'Sopky': 'Volcanoes', 'Rostliny': 'Plants', 'Památky': 'Heritage sites', 'Mosty': 'Bridges',
  'Kraje': 'Regions', 'Hrady': 'Castles', 'Světadíly': 'Continents', 'Výška': 'Height', 'Místa': 'Places', 'Deník': 'Diary', 'Objevené státy': 'Discovered countries', 'Podklad a názvy': 'Base map and labels',
  'Na glóbu a náhodně': 'Map and surprise quizzes', 'Státy, vlajky a města': 'Countries, flags and cities',
  'Zvířata a příroda': 'Animals and nature', 'Lidé a dějiny': 'People and history', 'Čtení, slova a počítání': 'Reading, words and numbers',
  '🧭 Cestuj a poznávej': '🧭 Travel and discover', '⏳ Cestuj časem': '⏳ Travel in time', '🪐 Vesmír': '🪐 Space',
  '🌋 Živá Země a příroda': '🌋 Living Earth and nature', '🎓 Uč se a hraj': '🎓 Learn and play', '🛂 Moje': '🛂 My stuff',
  'Všechno, co tu jde dělat. Klepni a jde se na to.': 'Everything you can do here. Tap to start.',
  // Objevuj – dlaždice
  'Výpravy s průvodcem': 'Guided trips', 'Letíme do…': "Let's fly to…", 'Kde jsem?': 'Where am I?', 'Náhodný stát': 'Random country',
  'Města ve 3D': 'Cities in 3D', 'Letový provoz': 'Air traffic', 'Kompas': 'Compass', 'Mapy minulosti': 'Maps of the past', 'Pravěká Země': 'Prehistoric Earth',
  'Den a noc': 'Day and night', 'Časová osa Země': 'Timeline of the Earth', 'Dřív a dnes': 'Then and now', 'Do vesmíru': 'Into space',
  'Hvězdy a galaxie': 'Stars and galaxies', 'Noční obloha dalekohledem': 'Night sky through a telescope', 'Dnes večer na obloze': 'Tonight in the sky',
  'Cesta světlem': 'Journey of light', 'Jak velké to je?': 'How big is it?', 'Vesmírný kvíz': 'Space quiz', 'Lidé ve vesmíru': 'People in space',
  'Slunce zblízka': 'The Sun up close', 'Měsíc': 'The Moon', 'Mars': 'Mars', 'Sluneční soustava': 'The Solar System', 'Vesmírná stanice ISS': 'The ISS space station',
  'Vesmírný kalendář': 'Space calendar', 'Zemětřesení': 'Earthquakes', 'Počasí teď': 'Weather now', 'Vítr teď': 'Wind now', 'Srážkový radar': 'Rain radar',
  'Stěhování zvířat': 'Animal migration', 'Pusť kapku': 'Release a drop', 'Rádia světa': 'World radio stations', 'Přírodní krajiny': 'Natural landscapes',
  'Zvířata světa': 'Animals of the world', 'Ohrožená zvířata': 'Endangered animals', 'Hudební nástroje světa': 'Musical instruments of the world',
  'Památky UNESCO': 'UNESCO sites', 'Hrady a zámky': 'Castles and chateaux', 'Jídla světa': 'Food of the world', 'Pověsti a báje': 'Legends and myths',
  'Vynálezy': 'Inventions', 'Jeskyně a rozhledny Česka': 'Caves and lookout towers of Czechia', 'Slovníček': 'Glossary', 'Proč máme roční období?': 'Why do we have seasons?',
  'Rychlé prsty': 'Quick fingers', 'Hledačka': 'Treasure hunt', 'Odkud hraje tohle rádio?': 'Where is this radio from?', 'Kde žije zvíře?': 'Where does it live?',
  'Obrysy řek, ostrovů, hor a poloostrovů': 'Shapes of rivers, islands, mountains and peninsulas', 'Hra na cestovatele': 'Traveller game', 'Přistaň s raketou': 'Land the rocket',
  'Souboj dvou hráčů': 'Two-player duel', 'Souboj na dvou zařízeních': 'Duel on two devices', 'Rodinný turnaj': 'Family tournament', 'Kvíz týdne': 'Quiz of the week', 'Vylosuj stát na referát': 'Draw a country for a report', 'Otázka na tabuli': 'Question on the board',
  'Souboj o mapu': 'Map battle', 'Cestovatelský pas': 'Travel passport', 'Tisk a mapy': 'Print and maps', 'Měření': 'Measuring',
  'Kde jsme byli': 'Where we have been', 'Kreslení po glóbu': 'Drawing on the globe', 'Nápověda a nastavení': 'Help and settings',
  'Mořské dno a hory v řezu': 'Sea floor and mountains in cross-section', 'Slavné sopky a zemětřesení': 'Famous volcanoes and earthquakes',
  // Karta státu – oddíly (dávka 552) a popisky údajů
  'O státě': 'About the country', 'Lidé a jazyk': 'People and language', 'Jídlo, svátky a sport': 'Food, holidays and sport',
  'Historie a symboly': 'History and symbols', 'Sousedé a cestování': 'Neighbours and travel', 'Zahraj si': "Let's play",
  'Vytvoř': 'Make something', 'Moje návštěva': 'My visit', 'Odkud jsou údaje': 'Where the facts come from',
  '🧠 Zopakuj si – 3 otázky': '🧠 Revise – 3 questions',
  'Stát': 'Country', 'Hlavní město': 'Capital city', 'Hlavní města': 'Capital cities', 'Obyvatelé': 'Population', 'Rozloha': 'Area', 'Jazyky': 'Languages',
  'Jazyk': 'Language', 'Měna': 'Currency', 'Nejvyšší hora': 'Highest mountain', 'Místní čas': 'Local time', 'Světadíl': 'Continent', 'Moře': 'Sea',
  'Hustota zalidnění': 'Population density', 'Od Prahy': 'From Prague', 'Teď je tu': 'Season now', 'Anglicky': 'In English', 'Typické jídlo': 'Typical food',
  'Svátek': 'Holiday', '📏 Porovnat velikost': '📏 Compare size', '⚖️ Porovnat s…': '⚖️ Compare with…', '🖨️ Vytisknout kartu': '🖨️ Print card',
  '✈️ Letíme sem': "✈️ Let's fly here", '🔍 Přiblížit': '🔍 Zoom in',
  // Kvíz
  'Kvíz · slepá mapa': 'Quiz · blank map', 'Co si procvičíme?': 'What shall we practise?', 'Svět': 'World', 'Česko': 'Czechia', 'Jak': 'How',
  'Oblast': 'Region', 'Obtížnost': 'Difficulty', 'Otázky': 'Questions', 'Kolik vás hraje?': 'How many players?', 'Jen já': 'Just me',
  'Najdi na mapě': 'Find on the map', 'Poznej': 'Recognise', 'Kde to je?': 'Where is it?', 'Státy': 'Countries',
  'Vlajky': 'Flags', 'Řeky': 'Rivers', 'Pohoří': 'Mountain ranges', 'Moře a oceány': 'Seas and oceans', 'Názvy moří a oceánů': 'Names of seas and oceans', 'Názvy krajin a pouští': 'Names of regions and deserts', 'Na mapě': 'On the map', 'Zajímavá místa': 'Interesting places', 'Správně!': 'Correct!', 'Výborně!': 'Excellent!',
  'Paráda!': 'Great!', 'Přesně tak!': 'Exactly!', 'Skvělé!': 'Brilliant!', 'Bezva!': 'Cool!',
  // Uvítání, prohlídka, Mapa Glóbusu a stezky (dávky 560–563)
  'Vítej v Glóbusu!': 'Welcome to Globe!', '👋 Ukaž mi to': '👋 Show me', 'Přeskočit vše': 'Skip all', 'Dál ›': 'Next ›',
  'Ukončit prohlídku': 'End the tour', 'Troje dveře': 'Three doors', '🗺️ Otevřít mapu': '🗺️ Open the map', 'Mapa Glóbusu': 'Globe map',
  '👆 Klepni na kategorii – ukáže, co v ní je': '👆 Tap a category to see what’s inside',
  '🎉 Hotovo! Klepni na kategorii – ukáže, co v ní je.': '🎉 Done! Tap a category to see what’s inside.',
  'Celá mapa': 'Whole map', 'Stezky': 'Trails', 'Stezky – kudy začít': 'Trails – where to start', 'Konec stezky': 'End of the trail',
  'Stezka je hotová!': 'Trail complete!', 'Zavřít stezky': 'Close trails', 'Zavřít kartičku': 'Close the card', 'Otevřít v nabídce': 'Open in the menu',
  'Vrstva na glóbu': 'Layer on the globe', 'Oddálit': 'Zoom out', 'Přiblížit': 'Zoom in', 'Pro malé': 'For little ones', 'Oblíbené': 'Favourites',
  'Kolem světa': 'Around the world', 'Dinosauři a dávné časy': 'Dinosaurs and ancient times', 'Zvířata': 'Animals', 'Přečíst': 'Read aloud',
  '⚙️ Nastavení': '⚙️ Settings', '❓ Všechno, co tu jde dělat': '❓ Everything you can do here', '🔠 Velikost písma': '🔠 Text size', 'Velikost písma': 'Text size', 'Rychlá velikost písma': 'Quick text size', 'Běžné písmo': 'Normal text', 'Větší písmo': 'Bigger text', 'Největší písmo': 'Biggest text', 'Schovat': 'Hide', 'Ukázat': 'Show', 'tlampače': 'speakers', 'Schovat tlampače': 'Hide speakers', 'Ukázat tlampače': 'Show speakers', 'Hledat po kvízu 😉': 'Search after the quiz 😉', 'Hledat po hře 😉': 'Search after the game 😉', 'Moje mapy': 'My maps', 'Čistý glóbus': 'Clean globe', 'Výchozí': 'Default', '↺ Výchozí vrstvy': '↺ Default layers', '🧹 Vypnout vše': '🧹 Turn all off',
  // Vrstvy a nastavení
  // Hlavní obrazovka a panely z index.html (dávka 566)
  'Přeskočit na hledání': 'Skip to search', 'Přeskočit na kvíz': 'Skip to quiz', 'Otáčet Zemí': 'Spin the Earth', '📥 Uložit do zařízení': '📥 Save to device',
  '☀️ Stroj času': '☀️ Time machine', '🌍 Zpět do dneška': '🌍 Back to today', 'Čas u nás': 'Time at home', '▶ Přehrát den': '▶ Play the day', 'Teď': 'Now',
  '✕ Zrušit': '✕ Cancel', 'Mapy ke stažení a tisku': 'Maps to download and print', 'Ukázat na glóbu': 'Show on the globe',
  '🖨 Vlastní výřez k tisku…': '🖨 Print your own map area…', 'Vytisknout tento výřez': 'Print this area',
  '⤓ Slepé a další hotové mapy ke stažení': '⤓ Blank and other ready-made maps to download', 'Stáhnout PNG': 'Download PNG', 'Stáhnout PDF na A4': 'Download A4 PDF',
  '3D glóbus Země': '3D globe of the Earth', 'Sluneční soustava – klepni na Slunce, planetu nebo Měsíc': 'Solar System – tap the Sun, a planet or the Moon',
  'Noční obloha': 'Night sky', 'Smazat hledání': 'Clear search', 'Hledat hlasem – řekni, co mám najít': 'Search by voice – tell me what to find',
  'Čti mi nahlas': 'Read aloud to me', 'Přečti to znovu': 'Read it again', 'Výsledky hledání': 'Search results',
  'Mapa Glóbusu – všechno, co glóbus umí': 'Globe map – everything the globe can do', 'Podkladová mapa': 'Background map',
  'Vypne, co sis zapnul/a, a vrátí satelitní mapu': 'Turns off what you switched on and brings back the satellite map',
  'Vypne úplně všechny vrstvy včetně názvů a hranic – zůstane čistý glóbus': 'Turns off all layers, even names and borders – only a clean globe stays',
  'Výprava s průvodcem': 'Guided trip', 'Skládačka': 'Jigsaw', 'Měsíc a Mars': 'Moon and Mars', 'Stroj času – den a noc': 'Time machine – day and night',
  'Vypnout den a noc a vrátit se do dneška': 'Turn off day and night and go back to today', 'Posunout čas o den nebo o hodinu': 'Move time by a day or an hour',
  'O den dřív': 'A day earlier', 'O hodinu dřív': 'An hour earlier', 'O hodinu později': 'An hour later', 'O den později': 'A day later', 'Nabídka': 'Menu',
  'Celá Země': 'Whole Earth', 'Ukázat celou Zemi': 'Show the whole Earth', 'Narovnat mapu – pohled shora a sever nahoře': 'Straighten the map – view from above, north up',
  'Rádio': 'Radio', 'Legenda zapnutých vrstev': 'Legend of the layers that are on', 'Náhled mapy k tisku': 'Print preview of the map', 'Nápověda': 'Help',
  // Pole k vyplnění (dávka 566)
  'Hledat pojem…': 'Find a word…', 'Najdi stát nebo hlavní město…': 'Find a country or capital…', 'Napiš stát, kam poletíš…': 'Type the country you will fly to…',
  'Tvoje jméno (nepovinné)': 'Your name (optional)', 'Jméno (nepovinné)': 'Name (optional)', 'Podpis (tvoje jméno)': 'Signature (your name)', 'Správná odpověď': 'Right answer',
  'Špatné odpovědi oddělené čárkou': 'Wrong answers separated by commas', '🔍 Hledej v nápovědě… třeba rádio, tisk, PIN': '🔍 Search the help… e.g. radio, print, PIN',
  'třeba 100': 'e.g. 100', 'třeba 1348': 'e.g. 1348', 'třeba 150': 'e.g. 150',
  // Nastavení (dávka 566)
  '🔒 Nastavení je zamčené rodičovským PINem.': '🔒 Settings are locked with a parent PIN.', 'Odemknout': 'Unlock',
  '🔊 Zvuky v kvízu a ve hrách': '🔊 Sounds in quizzes and games', '🔔 Zvuk při správné a špatné odpovědi': '🔔 Sound for right and wrong answers',
  '🗒️ Z karty číst jen to hlavní – kratší čtení bez dlouhého výčtu čísel': '🗒️ Read only the main points of a card – shorter, without long lists of numbers',
  'Rychlost čtení': 'Reading speed', 'Rychlost čtení:': 'Reading speed:', '🔉 Hlasitost čtení': '🔉 Reading volume', 'Hlasitost čtení': 'Reading volume',
  '🎵 Hlasitost zvuků': '🎵 Sound volume', 'Hlasitost zvukových efektů': 'Sound effects volume', 'Věk hráče': "Player's age", '🎂 Věk hráče:': "🎂 Player's age:",
  'Mladší děti dostanou v kvízech a hrách méně možností a jen známé státy.': 'Younger children get fewer choices and only well-known countries in quizzes and games.',
  'Hlas': 'Voice', '🗣️ Hlas:': '🗣️ Voice:', 'Kvalitnější (vylepšený) hlas': 'Better (enhanced) voice',
  '🧸 Režim pro předškoláky – víc obrázků, méně textu, všechno se čte samo': '🧸 Preschool mode – more pictures, less text, everything is read aloud',
  '🔤 VELKÁ TISKACÍ PÍSMENA (pro začínající čtenáře)': '🔤 CAPITAL LETTERS (for beginning readers)',
  '💬 Titulky ke zvukům (hymny, zvířata, rádia)': '💬 Captions for sounds (anthems, animals, radio)',
  '❄️ Sezónní výzdoba (v zimě při spuštění chvilku sněží)': '❄️ Seasonal decorations (in winter it snows for a moment at the start)',
  '🇬🇧 Anglicky – ovládání v angličtině na procvičení': '🇬🇧 English (Anglicky) – the controls in English for practice',
  '🗣️ Čti mi nahlas – karty, otázky, vysvětlení a výpravy se přečtou samy (taky tlačítko 🗣️ nahoře)': '🗣️ Read aloud to me – cards, questions, explanations and trips are read automatically (also the 🗣️ button at the top)',
  '🐢 Pomalu': '🐢 Slowly', 'Normálně': 'Normal', '🐇 Rychleji': '🐇 Faster', '5–7 let': '5–7 years', '8–10 let': '8–10 years', '11 a víc': '11 and over',
  '∞ do první chyby': '∞ until the first mistake',
  'Podklad': 'Base map', 'Satelit': 'Satellite', 'Politická': 'Political', 'Podrobná': 'Detailed', 'Nastavení': 'Settings', 'Přehled změn': "What's new",
  '📖 Čtení': '📖 Reading', '✋ Ovládání': '✋ Controls',
  '◐ Vysoký kontrast (černobílé panely, výrazné okraje)': '◐ High contrast (black and white panels, bold edges)',
  '🔡 Lepší čitelnost (větší mezery mezi písmeny a řádky)': '🔡 Easier reading (more space between letters and lines)',
  '⏸️ Bez animací (glóbus se netočí, přelety jsou okamžité)': '⏸️ No animations (the globe does not spin, jumps are instant)',
  '👆 Velká tlačítka na mapě (pro malé prsty)': '👆 Big buttons on the map (for small fingers)', '☀️ Světlé panely': '☀️ Light panels',
  '🎨 Barvy pro barvoslepé (politická a tematické mapy, mapa světadílů, Souboj o mapu)': '🎨 Colours for colour-blind people (political and themed maps, continent map, Map battle)',
  '🔤 Písmo pro snazší čtení (dyslexie)': '🔤 Easy-to-read font (dyslexia)',
  '🟨 Výrazný rámeček u ovládání klávesnicí': '🟨 Clear outline when using the keyboard',
  '🤫 Klidný režim (bez zvuků, vibrací a konfet)': '🤫 Quiet mode (no sounds, vibration or confetti)',
  '🌓 Světlé panely podle nastavení zařízení': '🌓 Light panels to match the device',
  '⬆️ Tlačítka pro posun glóbu (bez tahání prstem)': '⬆️ Buttons to move the globe (no dragging)',
  '✋ Bez náhodného otáčení a přibližování dvojím ťuknutím': '✋ No accidental turning or double-tap zoom',
  '✂️ Text v kartách po slabikách (pro začínající čtenáře)': '✂️ Card text split into syllables (for beginning readers)',
  '📏 Pravítko pro čtení (světlý pruh jde za prstem a drží řádek)': '📏 Reading ruler (a light strip follows your finger and keeps your place)',
  '🌓 Výrazné panely (bez průhlednosti – lépe se čtou)': '🌓 Solid panels (not see-through – easier to read)',
  '🔋 Úsporný režim – pro starší zařízení: méně animací, glóbus se sám neotáčí, menší rozlišení': '🔋 Power saving – for older devices: fewer animations, the globe does not turn by itself, lower resolution',
  '↺ Vrátit mapu a vrstvy na začátek': '↺ Reset the map and layers', '🔒 Soukromí – co glóbus ukládá': '🔒 Privacy – what the globe saves',
  '🐞 Nahlásit chybu': '🐞 Report a bug',
  'Přečíst nadpis': 'Read the heading aloud', 'Zastavit čtení': 'Stop reading', 'Rychlé předvolby přístupnosti': 'Quick accessibility presets',
  '⚡ Rychle zapnout:': '⚡ Quick settings:', '👓 Zrak': '👓 Eyesight', '⌨️ Na klávesnici:': '⌨️ On the keyboard:', 'hledání ·': 'search ·',
  'nápověda ·': 'help ·', 'zavře okno ·': 'closes the window ·', 'kroky výpravy ·': 'trip steps ·', 'zvířata ·': 'animals ·', 'rostliny': 'plants',
  // Dlaždice Objevuj (dávka 566)
  'Měsíce planet': 'Moons of the planets', 'Den a rok na planetách': 'Days and years on other planets', 'Příliv a odliv': 'High and low tide',
  'Souhvězdí podle ročního období': 'Constellations through the seasons', 'Báje o souhvězdích': 'Stories behind the constellations',
  'Jak se žije na ISS': 'Life on the ISS', 'Voyager právě teď': 'Voyager right now', 'Vesmírné sondy': 'Space probes',
  'Příští starty raket': 'Next rocket launches', 'Jak velké jsou rakety': 'How big are rockets', 'Kdyby Slunce bylo míč': 'If the Sun were a ball',
  'Hvězdy proti Slunci': 'Stars compared with the Sun', 'Sluneční hodiny': 'Sundials', 'Vesmírná abeceda': 'Space alphabet',
  'Vesmírné rekordy': 'Space records', 'Seznam států': 'List of countries', 'Věděl jsi, že…?': 'Did you know…?',
  'Den dětí ve světě': 'A child\'s day around the world', 'Hry dětí ve světě': 'Children\'s games around the world',
  'Narozeniny ve světě': 'Birthdays around the world', 'Tance světa': 'Dances of the world', 'Tradiční oblečení': 'Traditional clothes',
  'Jak se bydlí ve světě': 'Homes around the world', 'Počítání do deseti': 'Counting to ten', 'Kalendář svátků': 'Holiday calendar',
  'Pusť náhodné rádio': 'Play a random radio station', 'Kde žije nejvíc lidí': 'Where most people live', 'Česko v noci': 'Czechia at night',
  'Česko v číslech': 'Czechia in numbers', 'Kam o víkendu': 'Where to go this weekend', 'Cesta snů': 'Dream trip',
  'Papoušek Kuba radí': 'Tips from Kuba the parrot', 'Co žije v hlubinách moře': 'What lives deep in the sea',
  'Proč fouká vítr': 'Why the wind blows', 'Proč je kde teplo': 'Why some places are hot', 'Můj domov': 'My home',
  'Let přes časová pásma': 'Fly across time zones', 'Změř stín': 'Measure a shadow', 'Snímek glóbu': 'Globe snapshot',
  'Slepé a další mapy ke stažení': 'Download blank maps and more',
  'Listy k tisku: vlajky, zvířata, příroda a Česko': 'Print: flags, animals, nature, Czechia',
  'Mapa Evropy s názvy k tisku': 'Print a labelled map of Europe', 'Hlavní města Evropy – pracovní list': 'European capitals – worksheet',
  'Kraje Česka k vybarvení': 'Colour Czechia\'s regions', 'Krajská města k doplnění': 'Fill in the regional capitals',
  'Řeky Česka k popisu': 'Label Czechia\'s rivers', 'Pohoří Česka k popisu': 'Label Czechia\'s mountain ranges',
  'Glóbus k vystřižení': 'Cut out your own globe', 'Plakát Sluneční soustava': 'Solar System poster',
  'Časová osa dějin Česka': 'Czech history timeline', 'Deník cestovatele na papír': 'Paper travel diary', 'Zeměpisná procházka': 'Geography walk',
  'Domino vlajek k vystřižení': 'Cut-out flag dominoes', 'Kostka se světadíly k vystřižení': 'Cut-out continent dice',
  'Závod po Evropě – desková hra': 'Race around Europe – board game', 'Denní výzva': 'Daily challenge',
  'Tajný poklad týdne': 'This week\'s secret treasure', 'Stát dne': 'Country of the day', 'Zvíře dne': 'Animal of the day',
  'Planeta dne': 'Planet of the day', 'Hádanka dne': 'Riddle of the day', 'Fotka dne': 'Photo of the day',
  'Satelitní snímek dne': 'Satellite picture of the day', 'Zeměpisný vtip dne': 'Geography joke of the day', 'Adventní kalendář': 'Advent calendar',
  'Překvap mě kvízem': 'Surprise me with a quiz', 'Hlavní města podle fotky': 'Guess the capital from a photo',
  'Slavné stavby podle fotky': 'Famous buildings in photos', 'Světadíly pro malé': 'Continents for little ones',
  'Najdi vlajku (pro nečtenáře)': 'Find the flag (no reading needed)', 'Kvíz: rozlišuj podobné vlajky': 'Quiz: tell similar flags apart',
  'Kvíz: kolik má sousedů?': 'Quiz: how many neighbours?', 'Kvíz: u moře, nebo bez moře?': 'Quiz: by the sea, or landlocked?',
  'Kvíz: ostrovní státy': 'Quiz: island countries', 'Kvíz: měny světa': 'Quiz: world currencies',
  'Kvíz: jak se dřív jmenovaly?': 'Quiz: what were their old names?', 'Kvíz: co znamená jméno státu?': 'Quiz: what do country names mean?',
  'Kvíz: nejmladší státy': 'Quiz: the youngest countries', 'Kvíz: zvířata a symboly států': 'Quiz: national animals and symbols',
  'Kvíz: krátká historie – který stát?': 'Quiz: a short history – which country?',
  'Kvíz: od kdy je stát samostatný?': 'Quiz: when did it become independent?',
  'Kvíz: které město je severněji?': 'Quiz: which city is further north?', 'Kvíz: polokoule a rovník': 'Quiz: hemispheres and the equator',
  'Kvíz: kolik je tam hodin?': 'Quiz: what time is it there?', 'Kvíz: vlevo, nebo vpravo?': 'Quiz: left, or right?',
  'Kvíz: poznáš zásuvku?': 'Quiz: which socket is it?', 'Kvíz: poznáš písmo?': 'Quiz: guess the writing system',
  'Kvíz: doplul bys tam lodí?': 'Quiz: could you sail there?', 'Kvíz: kam letí letadlo?': 'Quiz: where is the plane going?',
  'Kvíz: řeky hlavních měst': 'Quiz: rivers of capital cities', 'Kvíz: kterou řekou vede hranice?': 'Quiz: which river forms the border?',
  'Kvíz: kudy teče řeka?': 'Quiz: where does the river flow?', 'Kvíz: sousedé Česka pro nejmenší': 'Quiz: Czechia\'s neighbours for beginners',
  'Kvíz: kraj podle tvaru': 'Quiz: guess the region by its shape', 'Kvíz: ve kterém kraji to je?': 'Quiz: which region is it in?',
  'Česká města podle fotky': 'Czech cities in photos', 'Kvíz: hory Česka': 'Quiz: mountains of Czechia',
  'Kvíz: která řeka teče městem?': 'Quiz: which river flows through town?', 'Kvíz: obce kolem domova': 'Quiz: towns and villages near home',
  'Kvíz: Čechy, Morava, nebo Slezsko?': 'Quiz: Bohemia, Moravia, or Silesia?', 'Kvíz: okresy a kraje': 'Quiz: districts and regions',
  'Kvíz: značky aut v krajích': 'Quiz: car number plates by region', 'Kvíz: staré značky okresů': 'Quiz: old district number plates',
  'Kvíz: kam vede dálnice?': 'Quiz: where does the motorway go?', 'Kvíz: kudy vede cyklostezka?': 'Quiz: where does the cycle path go?',
  'Kvíz: čím je známé české město?': 'Quiz: what is this Czech town known for?',
  'Kvíz: ve kterém městě je památka?': 'Quiz: which town is the landmark in?', 'Kvíz: slavní Češi': 'Quiz: famous Czechs',
  'Kvíz: kdo vládl dřív?': 'Quiz: who ruled first?', 'Kvíz: české tradice': 'Quiz: Czech traditions',
  'Kvíz: ve kterém kraji je pověst?': 'Quiz: which region is the legend from?',
  'Kvíz: kde u nás roste vzácná rostlina?': 'Quiz: where do rare Czech plants grow?',
  'Kvíz: kde u nás žije zvíře?': 'Quiz: where do Czech animals live?', 'Kvíz: které lázně to jsou?': 'Quiz: which spa town is it?',
  'Kvíz: co se kde v Česku vyrábí?': 'Quiz: what is made where in Czechia?', 'Kvíz: technické památky': 'Quiz: engineering landmarks',
  'Kvíz: která rozhledna je vyšší?': 'Quiz: which lookout tower is taller?', 'Kvíz: přehrady a rybníky': 'Quiz: reservoirs and ponds',
  'Zvuky zvířat': 'Animal sounds', 'Kvíz: které zvíře žije v tomhle státě?': 'Quiz: which animal lives here?',
  'Kvíz: kde zvíře žije?': 'Quiz: where does the animal live?', 'Kvíz: co jí zvíře?': 'Quiz: what does the animal eat?',
  'Kvíz: které zvíře je větší?': 'Quiz: which animal is bigger?', 'Kvíz: které zvíře je rychlejší?': 'Quiz: which animal is faster?',
  'Kvíz: ohrožené, nebo ne?': 'Quiz: endangered, or not?', 'Kvíz: kde žije ohrožené zvíře?': 'Quiz: where do endangered animals live?',
  'Kvíz: pravda, nebo lež o zvířatech?': 'Quiz: true, or false about animals?',
  'Kvíz: které zvíře sem nepatří?': 'Quiz: which animal is the odd one out?', 'Kvíz: rekordní zvířata': 'Quiz: animal record breakers',
  'Kvíz: ostrovy zvířat': 'Quiz: islands with unusual animals', 'Kvíz: dinosauři': 'Quiz: dinosaurs', 'Kdo koho jí?': 'Who eats whom?',
  'Kvíz: kdo žije v jaké krajině?': 'Quiz: who lives in which landscape?', 'Kvíz: kdy kvete?': 'Quiz: when does it flower?',
  'Kvíz: kde roste ve světě?': 'Quiz: where in the world does it grow?', 'Kvíz: nejvyšší hory': 'Quiz: the highest mountains',
  'Kvíz: ve kterém pohoří je…?': 'Quiz: which mountain range is… in?', 'Kvíz: která hora je vyšší?': 'Quiz: which mountain is higher?',
  'Kvíz: pouště a pralesy': 'Quiz: deserts and rainforests', 'Kvíz: kde je tepleji?': 'Quiz: where is it warmer?',
  'Kvíz: den, nebo noc – právě teď?': 'Quiz: day, or night – right now?', 'Kvíz: divy přírody': 'Quiz: natural wonders',
  'Kvíz: gejzíry a horké prameny': 'Quiz: geysers and hot springs', 'Kvíz: solná jezera': 'Quiz: salt lakes',
  'Kvíz: poznáš planetu?': 'Quiz: can you name the planet?', 'Kvíz: měsíce a sondy': 'Quiz: moons and probes', 'Kvíz souhvězdí': 'Constellation quiz',
  'Kvíz: jak se zdraví ve světě?': 'Quiz: how do people say hello?', 'Kvíz: odkud je to?': 'Quiz: where is it from?',
  'Kvíz: Vánoce ve světě': 'Quiz: Christmas around the world', 'Kvíz: odkud je pohádka?': 'Quiz: where is the fairy tale from?',
  'Sportovní kvíz': 'Sports quiz', 'Kvíz: odkud je sport?': 'Quiz: where did the sport start?',
  'Kvíz: odkud jsou hračky?': 'Quiz: where were the toys invented?', 'Kvíz: co bylo dřív?': 'Quiz: which came first?',
  'Kvíz: komu patřilo území?': 'Quiz: who did the land belong to?', 'Kvíz: objevitelé': 'Quiz: explorers',
  'Kvíz: kde vznikl vynález?': 'Quiz: where was it invented?', 'Kvíz: odkud je hudební nástroj?': 'Quiz: where is the instrument from?',
  'Kvíz: dávné civilizace': 'Quiz: ancient civilisations', 'Kvíz: nejstarší města': 'Quiz: the oldest cities',
  'Kvíz: pravěcí lidé': 'Quiz: prehistoric people', 'Kvíz: města na vodě': 'Quiz: cities on water', 'Kvíz: slavné lodě': 'Quiz: famous ships',
  'Kvíz: majáky světa': 'Quiz: lighthouses of the world', 'Kvíz: orloje a slavné hodiny': 'Quiz: famous and astronomical clocks',
  'Kvíz: trojmezí': 'Quiz: tripoints', 'Kvíz: barevná místa': 'Quiz: colourful places',
  'Kvíz: místa ze slavných knih': 'Quiz: places from famous books', 'Čtení s porozuměním': 'Read and understand',
  'Pravda, nebo lež?': 'True, or false?', 'Kvíz: pravda, nebo lež? Zajímavosti': 'Quiz: true, or false? Fun facts', 'Kvíz: Proč?': 'Quiz: Why?',
  'Kvíz: velká písmena v názvech': 'Quiz: capital letters in place names', 'Kvíz: francouzský, nebo italský?': 'Quiz: French, or Italian?',
  'Kvíz: barvy a zvířata anglicky': 'Quiz: colours and animals in English', 'Počítání se zeměpisem': 'Geography maths',
  'Kvarteto států': 'Country trump cards', 'Bingo vlajek': 'Flag bingo', 'Balónky s vlajkami': 'Flag balloons', 'Omalovánka vlajek': 'Flag colouring',
  'Hledačka zvířat': 'Animal hunt', 'Zvířata do domečků': 'Match animals to their homes', 'Krmení zvířat': 'Feed the animals',
  'Od nejmenšího po největší': 'From smallest to biggest', 'Rychlejší vyhrává': 'The fastest wins',
  'Váha zvířat – houpačka': 'Animal weights – seesaw', 'Dinosauří expedice': 'Dinosaur expedition', 'Kterým směrem?': 'Which direction?',
  'Cesta po sousedech': 'Travel through neighbouring countries', 'Co je dál na sever?': 'What is further north?',
  'Najdi trojmezí': 'Find a tripoint', 'Hádej stát (balónky)': 'Guess the country (balloons)', 'Kdo jsem?': 'Who am I?',
  'Osmisměrka': 'Word search', 'Město, jméno, zvíře': 'Country, capital, animal', 'Kdo sem nepatří?': 'Which is the odd one out?',
  'Slovní fotbal': 'Word chain', 'Stavitel mostů': 'Bridge builder', 'Výš nebo níž?': 'Higher or lower?', 'Seřaď podle velikosti': 'Sort by size',
  'Kolik lidí tam žije?': 'How many people live there?', 'Odhadni vzdálenost': 'Guess the distance',
  'Vnitrozemí, nebo moře?': 'Landlocked, or by the sea?', 'Ostrov, nebo pevnina?': 'Island, or mainland?', 'Seřaď události': 'Put events in order',
  'Časová osa států': 'Country timeline', 'Seřaď planety': 'Put the planets in order', 'Dobrodružství kolem světa': 'Adventure around the world',
  'Kolo štěstí': 'Wheel of fortune', 'Rodinná tabulka': 'Family leaderboard', 'Kolo úkolů pro rodinu': 'Family challenge wheel',
  'Cesta po krajích Česka': 'Tour Czechia\'s regions', 'Po Labi od pramene k moři': 'Down the Elbe from source to sea',
  'Kolem Česka po hranicích': 'Around Czechia\'s borders', 'Česko UNESCO': 'UNESCO sites in Czechia',
  'Po stopách Karla IV.': 'In the footsteps of Charles IV', 'Za českými rekordy': 'Discover Czech record breakers',
  'Za českými vynálezci': 'Meet Czech inventors', 'Hanzelka a Zikmund': 'Hanzelka and Zikmund', 'Cesta prvních lidí': 'Journey of the first humans',
  'Kartičky – hlavní města': 'Flashcards – capital cities', 'Kartičky – vlajky': 'Flashcards – flags',
  'Kartičky – nejvyšší hory': 'Flashcards – highest mountains', 'Kartičky – měny': 'Flashcards – currencies',
  'Kartičky – kde žijí zvířata': 'Flashcards – where animals live', 'Kartičky – rok vzniku států': 'Flashcards – independence years',
  'Kartičky – staré SPZ okresů': 'Flashcards – old district number plates',
  'Kartičky – gejzíry, majáky a orloje': 'Flashcards – geysers, lighthouses, clocks', 'Diktát': 'Dictation', 'Album vlajek': 'Flag album',
  'Moje sbírka zvířat': 'My animal collection', 'Samolepky ze Školy': 'School stickers', 'Můj cestovatel na glóbu': 'My traveller on the globe',
  'Diplom Cestovatel roku': 'Traveller of the year certificate', 'Můj přehled': 'My progress', 'Moje oblíbené státy': 'My favourite countries',
  'Moje chyby v kvízech': 'My quiz mistakes', 'Počasí doma': 'Weather at home', 'Deník počasí': 'Weather diary',
  'Můj deník pozorování': 'My stargazing diary', 'Dnešní plán': 'Today\'s plan', 'Kolik dní zbývá?': 'How many days to go?',
  'Prohlídka za minutu': 'One-minute tour', 'Jak na to': 'How it works', 'Pro rodiče': 'For parents', 'Návod pro rodiče': 'Parents\' guide',
  'Zdroje a licence': 'Sources and licences', 'Barevná místa Země': 'Colourful places on Earth', 'Cyklostezky': 'Cycle paths',
  'Tektonické desky': 'Tectonic plates', 'Divy přírody': 'Wonders of nature', 'Dobroty z Česka': 'Tasty treats from Czechia',
  'Gejzíry a horké prameny': 'Geysers and hot springs', 'Odkud jsou hry a hračky': 'Where games and toys come from',
  'Jazykové rodiny': 'Language families', 'Jeskyně světa': 'Caves of the world', 'Jezera světa': 'Lakes of the world',
  'Kaňony a soutěsky': 'Canyons and gorges', 'Místa ze slavných knih': 'Places from famous books', 'Koruna Země': 'Highest peaks of the continents',
  'Kosmodromy': 'Spaceports', 'Lázně Česka': 'Spa towns of Czechia', 'Ledovce světa': 'Glaciers of the world',
  'Lesy a pralesy': 'Forests and ancient forests', 'Letiště': 'Airports', 'Slavné lodě a vraky': 'Famous ships and wrecks',
  'Majáky světa': 'Lighthouses of the world', 'Města Česka': 'Towns and cities of Czechia', 'Města na vodě': 'Cities on water',
  'Meteority a krátery': 'Meteorites and craters', 'Mosty a tunely': 'Bridges and tunnels',
  'Muzea a vědecká centra pro děti': 'Museums and science centres for children', 'Nejstarší města světa': 'The world\'s oldest cities',
  'Hvězdárny a observatoře': 'Observatories', 'Okresy a staré SPZ': 'Districts and old number plates', 'Olympijské hry': 'Olympic Games',
  'Orloje a slavné hodiny': 'Famous and astronomical clocks', 'Slavní Češi': 'Famous Czechs',
  'Ostrovy zvláštních zvířat': 'Islands with unusual animals', 'Panovníci Česka': 'Rulers of Czechia', 'Národní parky': 'National parks',
  'Pouště světa': 'Deserts of the world', 'Naleziště pravěkých lidí': 'Where early humans were found',
  'Přehrady a rybníky Česka': 'Reservoirs and ponds of Czechia', 'Mořské proudy': 'Ocean currents', 'Rekordní zvířata': 'Animal record breakers',
  'Rostliny světa': 'Plants of the world', 'Vzácné rostliny Česka': 'Rare plants of Czechia', 'Rozhledny Česka': 'Lookout towers of Czechia',
  'Slavné stavby světa': 'Famous buildings of the world', 'Odkud je moje snídaně?': 'Where is my breakfast from?',
  'Kde leží sníh': 'Where there is snow', 'Solná jezera a pláně': 'Salt lakes and salt flats', 'Činné sopky': 'Active volcanoes',
  'Odkud jsou sporty': 'Where sports come from', 'Polární stanice': 'Polar research stations', 'Dávné civilizace': 'Ancient civilisations',
  'Nejvyšší stavby světa': 'The world\'s tallest structures', 'Stromy roku': 'Trees of the year',
  'Technické památky Česka': 'Engineering landmarks of Czechia', 'Trojmezí – kde se potkávají tři státy': 'Tripoints – where three countries meet',
  'Úmoří Česka': 'Where Czechia\'s rivers reach the sea', 'Památky velkých měst': 'Landmarks of major cities',
  'Největší ostrovy světa': 'The world\'s biggest islands', 'Vodopády světa': 'Waterfalls of the world',
  'Co se vyrábí v Česku': 'What is made in Czechia', 'Výšková mapa': 'Height map', 'Polární záře teď': 'Aurora now',
  'Železnice Česka': 'Railways of Czechia', 'Čechy, Morava a Slezsko': 'Bohemia, Moravia and Silesia',
  'Co se kde v Česku pěstuje': 'Farming across Czechia', 'Co už umím': 'What I have learnt', 'ZOO v Česku': 'Zoos in Czechia',
  'Zvířata Česka': 'Animals of Czechia', 'Mapa mistrů světa ve fotbale': 'Football World Cup winners map',
  'Mapa: kolik je tam teď hodin': 'Map: what time is it there now', 'Mapa: kolik hranic od Česka': 'Map: borders to cross from Czechia',
  'Kde se mění čas': 'Where the clocks change', 'Všechny tematické mapy': 'All themed maps', 'Mapa: měny světa': 'Map: currencies of the world',
  'Mapa: roční období teď': 'Map: seasons right now', 'Mapa písem': 'Map of writing systems', 'Mapa slavných sportů': 'Map of popular sports',
  'Mapa: zásuvky ve světě': 'Map: sockets around the world', 'Kde už je zítra?': 'Where is it tomorrow already?',
  // Ovládání kvízů, her, vesmíru, deníku a mapy Glóbusu (dávka 568 – podle průchodu všemi dlaždicemi v angličtině)
  'Natočit na sever': 'Point north', '🎧 Bez dívání': '🎧 Just listen',
  'Hlas přečte otázku i možnosti a poslouchá odpověď': 'The voice reads the question and the options and listens for your answer',
  '🎤 Řeknu to': "🎤 I'll say it", 'Odpovědět hlasem': 'Answer by voice', 'Čtecí režim': 'Reading mode',
  'Schovat panel a dívat se na mapu': 'Hide the panel and look at the map', 'Ukončit kvíz': 'End the quiz', '▶ Hrát hned': '▶ Play now',
  'Fotokvíz': 'Photo quiz', 'Rekordy Země': 'Earth records', 'Obrysy států': 'Country shapes', 'Jídla světa 🍽️': 'World food 🍽️',
  'Svátky světa 🎉': 'World holidays 🎉', 'Sousedé 🤝': 'Neighbours 🤝', 'Satelitní hádanka 🛰️': 'Satellite riddle 🛰️', 'Souřadnice': 'Coordinates',
  'Dinosauři 🦖': 'Dinosaurs 🦖', 'Kde žije zvíře? 🦁': 'Where does the animal live? 🦁',
  'Obrysy řek, ostrovů, hor a poloostrovů 🏝️': 'Shapes of rivers, islands, mountains and peninsulas 🏝️', 'Souhvězdí ✨': 'Constellations ✨',
  'Zvuky zvířat 🔊': 'Animal sounds 🔊', 'Hlavní města podle fotky 📸': 'Capitals from photos 📸', 'Stopovačka 🦜': 'Clue trail 🦜',
  'Slavné stavby podle fotky 📸': 'Famous landmarks from photos 📸', 'Krajská města': 'Regional capitals', 'Rekordy Česka': 'Czech records',
  'Česká města podle fotky 📸': 'Czech towns from photos 📸', 'Ukážu místo, ty vybereš název.': 'I show a place, you pick the name.',
  'Ukážu název, ty klikneš na mapu.': 'I show a name, you click on the map.',
  'Ukážu fotku nebo otázku, ty klikneš na mapu.': 'I show a photo or a question, you click on the map.', 'Na čas': 'Timed', 'Bez času': 'No timer',
  'Kolik otázek': 'How many questions', '🔄 Otočit': '🔄 Flip', '🖨️ Kartičky k vystřižení': '🖨️ Cut-out cards', '🌍 Zpět na Zemi': '🌍 Back to Earth',
  '🌍 Ukaž na glóbu': '🌍 Show me on the globe', 'Hledej planetu, místo nebo dnešní Zemi…': "Search for a planet, a place or today's Earth…",
  '🚀 Vesmír': '🚀 Space', 'Zavřít a vrátit se na Zemi': 'Close and return to Earth',
  '📏 Jak velká je Sluneční soustava?': '📏 How big is the Solar System?', '🌙 Dnes večer na obloze': '🌙 Tonight in the sky',
  '📏 Jak velké to je?': '📏 How big is it?', '🎯 Vesmírný kvíz': '🎯 Space quiz', '🧑‍🚀 Lidé ve vesmíru': '🧑‍🚀 People in space', 'Všechny': 'All',
  'Ukončit hledačku': 'End the search game', 'Zavřít vesmír a vrátit se na Zemi': 'Close space and return to Earth',
  'Země a Měsíc': 'Earth and Moon', 'Nejbližší hvězdy': 'Nearest stars', 'Hvězdy noční oblohy': 'Stars of the night sky',
  'Mléčná dráha – naše Galaxie': 'The Milky Way – our Galaxy', 'Sousední galaxie': 'Neighbouring galaxies', 'Daleké galaxie': 'Distant galaxies',
  'Blízké hvězdy': 'Nearby stars', 'Hvězdy': 'Stars', '💡 Cesta světlem': '💡 Journey with light', '🚀 Jak dlouho letět?': '🚀 How long to fly?',
  '▶ Obíhat': '▶ Orbit', 'Zavřít hry': 'Close games', '👪 Pro rodiče': '👪 For parents', '◀ Dřív': '◀ Earlier', 'Později ▶': 'Later ▶',
  'Přiblížit na mapě': 'Zoom in on the map', '🗣️ Řekni to anglicky': '🗣️ Say it in English',
  'Řekni název anglicky – poznám, jestli to sedí': "Say the name in English – I'll tell you if it's right", '🏛️ Památky UNESCO': '🏛️ UNESCO sites',
  '🕰️ V minulosti – komu tu patřila země': '🕰️ In the past – who ruled this land', 'Ukázat trojmezí na glóbu': 'Show the tripoint on the globe',
  '📝 Referát k tisku': '📝 Printable report', '🖍️ Omalovánka': '🖍️ Colouring page', '⤓ Celý svět': '⤓ Whole world', 'Celý svět': 'Whole world',
  '✋ Hmatová mapa (reliéfní papír)': '✋ Tactile map (swell paper)',
  'Poznámka (nepovinné): s kým, kdy, co se líbilo…': 'Note (optional): who with, when, what you liked…', 'Poznámka do deníku': 'Diary note',
  '⭐ Chci se tam podívat': '⭐ I want to go there', '🏠 Tady bydlím': '🏠 I live here', '👵 Tady bydlí rodina': '👵 Family lives here',
  '❤️ Oblíbené místo': '❤️ Favourite place', '☆ Do oblíbených': '☆ Add to favourites', '✈️ Do cesty snů': '✈️ Add to my dream trip',
  '🔗 Sdílet': '🔗 Share', 'Bez malých států': 'Without small countries', 'Všechny státy': 'All countries',
  '⏱ Rychlé prsty – kolik najdeš za minutu': '⏱ Quick fingers – how many can you find in a minute', 'Česky': 'In Czech',
  '🇨🇿 + 🇬🇧 Česky i anglicky': '🇨🇿 + 🇬🇧 Czech and English', '🎓 Slavní Češi': '🎓 Famous Czechs',
  '🌍 Světadíly pro malé': '🌍 Continents for little ones', '🦅 Severní Amerika': '🦅 North America', '🦜 Jižní Amerika': '🦜 South America',
  '🤝 Kolik má sousedů?': '🤝 How many neighbours?', '👨‍👩‍👧 Víc lidí než Česko?': '👨‍👩‍👧 More people than Czechia?',
  '🌊 U moře, nebo bez moře?': '🌊 By the sea or landlocked?', '💰 Měny světa': '💰 World currencies',
  '🧑‍🤝‍🧑 Jak se jmenují obyvatelé?': '🧑‍🤝‍🧑 What are the people called?', '🦁 Zvířata a symboly států': '🦁 National animals and symbols',
  '🧭 Polokoule a rovník': '🧭 Hemispheres and the equator', '🌊 Kudy teče řeka?': '🌊 Where does the river flow?',
  '⛰️ Hory Česka': '⛰️ Mountains of Czechia', '🌊 Která řeka teče městem?': '🌊 Which river flows through the town?',
  '🌳 Kdo žije v jaké krajině?': '🌳 Who lives in which landscape?', '⛰️ Nejvyšší hory států': "⛰️ Countries' highest mountains",
  '🏜️ Pouště a pralesy': '🏜️ Deserts and rainforests', '👋 Jak se zdraví ve světě?': '👋 How do people say hello?',
  '🌍 Odkud je to? Oblečení, domy, tance': '🌍 Where is it from? Clothes, houses, dances', '⏳ Co bylo dřív?': '⏳ What came first?',
  '🧭 Objevitelé': '🧭 Explorers', '🤔 Pravda, nebo lež?': '🤔 True or false?', '🖨️ Vytisknout na papír': '🖨️ Print on paper', '🌍 Státy': '🌍 Countries',
  '🦁 Zvířata světa': '🦁 World animals', '🐾 Zvířata': '🐾 Animals', '🇨🇿 Česko': '🇨🇿 Czechia', 'Největší státy světa': "The world's largest countries",
  '✔ Hotovo': '✔ Done', '↩ Vrátit poslední': '↩ Undo last', 'Ukončit souboj': 'End the battle',
  '📍 Přidat místo kliknutím do mapy': '📍 Add a place by clicking the map', 'Glóbus – celá mapa': 'Globe – whole map',
  'věci na glóbu a ve vesmíru': 'things on the globe and in space', 'kvízy a hry': 'quizzes and games',
  'tvoje sbírky a nastavení': 'your collections and settings', 'Objevuj – věci na glóbu a ve vesmíru': 'Explore – things on the globe and in space',
  'Hraj – kvízy a hry': 'Play – quizzes and games', 'Moje – tvoje sbírky a nastavení': 'My stuff – your collections and settings',
  '📰 Přehled změn': "📰 What's new", 'Vyzkoušet': 'Try it', '← Zpět na glóbus': '← Back to the globe',
  'Ukončit cestu světlem': 'End the journey with light',
  'Zavřít mapy minulosti a vrátit se do dneška': 'Close the maps of the past and return to today',
  'Hledej dinosaura nebo dnešní Zemi…': "Search for a dinosaur or today's Earth…",
  'Zavřít pravěkou Zemi a vrátit se do dneška': 'Close prehistoric Earth and return to today', '🎲 Další náhodný stát': '🎲 Another random country',
  '📅 Přidat svátky do kalendáře': '📅 Add holidays to your calendar', '🦜 Další tip': '🦜 Another tip', '↩ Zpět': '↩ Back',
  '🗑 Smazat vše': '🗑 Delete all', '📸 Uložit obrázek': '📸 Save picture', '👀 Ukaž odpověď': '👀 Show the answer', 'Ukaž': 'Show me',
  '🏳️ Najdi vlajku (pro nečtenáře)': '🏳️ Find the flag (for non-readers)', 'Hraju sám': 'I play alone', 'Začít novou hru': 'Start a new game',
  '↺ Nová karta': '↺ New card', '🖨️ Vytisknout k vybarvení': '🖨️ Print for colouring', 'Začít skládat': 'Start the puzzle',
  'Najdi rovník': 'Find the equator', '🌍 Ukaž, kde jsem': '🌍 Show where I am', '💡 Další nápověda': '💡 Another hint',
  '🖨️ Vytisknout (i s řešením)': '🖨️ Print (with answers)', 'Ukončit hru': 'End the game', 'Hraje člověk': 'Human player',
  'Hraje počítač': 'Computer player', '⚙️ Další možnosti': '⚙️ More options', '⚔️ Začít souboj': '⚔️ Start the battle',
  '▶ Začít souboj': '▶ Start the battle', 'Zavřít školu': 'Close school', '✔ Zkontrolovat': '✔ Check', 'Další strana pasu': 'Next passport page',
  'Začít nový pas (smazat razítka)': 'Start a new passport (delete stamps)', '🖨️ Vytisknout sbírku': '🖨️ Print the collection',
  'Další změny': 'More changes', '⬇️ Stáhnout jako tabulku (CSV)': '⬇️ Download as a table (CSV)', '💾 Uložit': '💾 Save', '🩺 Zkontrolovat': '🩺 Check',
  '➕ Přidat': '➕ Add', '💾 Uložit do souboru': '💾 Save to a file', '📤 Sdílet a tisknout': '📤 Share and print', '➕ Přidat dítě': '➕ Add a child',
  '📅 Stáhnout připomenutí (.ics)': '📅 Download reminder (.ics)', '🙈 Skrýt témata': '🙈 Hide topics', '⬇️ Stáhnout zálohu': '⬇️ Download backup',
  '← Zpět do pasu': '← Back to the passport',
  '🗂️ Sdílet sadu otázek souborem (třeba s kolegy ve škole)': '🗂️ Share a question set as a file (e.g. with colleagues at school)',
  // Hra o území (nastavení Souboje o mapu): rychlé hry, mapy, hráči, druhy otázek a další možnosti.
  'Hra o území': 'Territory game', 'Rychlá hra': 'Quick game', 'Kraje Česka, ty a počítač': 'Czech regions, you and the computer',
  'Ve dvou': 'Two players', 'Evropa, dva hráči a počítač': 'Europe, two players and the computer', 'Velký souboj': 'Big battle',
  'Celý svět, ty a dva počítače': 'Whole world, you and two computers', 'nebo si nastav vlastní hru': 'or set up your own game',
  'Kraje Česka': 'Czech regions', 'Evropa': 'Europe', 'Afrika': 'Africa', 'Asie': 'Asia', 'Amerika': 'America', 'Austrálie a Oceánie': 'Australia and Oceania',
  'Kdo hraje': 'Who is playing', '➕ Hráč': '➕ Player', '➕ Počítač': '➕ Computer', 'Počítač': 'Computer', 'Člověk': 'Human', 'Odebrat ze hry': 'Remove from the game',
  'Hlavní a krajská města': 'Capital cities and regional capitals', 'Sousedé': 'Neighbours', 'Kde žije víc lidí': 'Where more people live', 'Měny': 'Currencies',
  'Hory': 'Mountains', 'Počet obyvatel': 'Number of people', 'Jídla': 'Food', 'Pozdravy': 'Greetings', 'Porovnávání': 'Comparing',
  'Srovnání s Českem': 'Compared with Czechia', 'Značky aut': 'Number plates', 'Města v kraji': 'Towns in the region',
  'Klepnutím zapni nebo vypni druh otázek. Aspoň jeden musí zůstat.': 'Tap to turn a type of question on or off. At least one must stay.',
  '✓ Všechny': '✓ All', '🏳️ Jen vlajky': '🏳️ Only flags', '🏛️ Jen hlavní města': '🏛️ Only capitals', '🏛️ Jen krajská města': '🏛️ Only regional capitals',
  '🗺️ Zeměpis': '🗺️ Geography', '🎭 Lidé a kultura': '🎭 People and culture', '🏰 Města a hrady': '🏰 Towns and castles',
  'Délka hry': 'Game length', 'Do rozdělení mapy': 'Until the whole map is taken', 'Počítač hraje': 'The computer plays',
  'Začátečník': 'Beginner', 'Lehký': 'Easy', 'Střední': 'Medium', 'Chytrý': 'Clever', 'Vyrovnaný – jako ty': 'Same level as you',
  'Tahy počítače': "Computer's turns", 'Normální': 'Normal speed', 'Rychlá': 'Fast', 'Čeká na „Dál“': 'Waits for “Next”',
  'Vybereme si sami': 'We choose our own', 'Rozdělí je glóbus': 'The globe hands them out',
  '🐣 Lehčí otázky': '🐣 Easier questions', 'Tři možnosti místo čtyř, bez nejtěžších otázek a s žolíkem navíc.': 'Three options instead of four, without the hardest questions and with an extra joker.',
  '🔊 Předčítat otázky nahlas': '🔊 Read the questions aloud',
  '🎲 Náhodné události – občas štěstí (hvězda navíc), nebo bouře (tah se vynechá)': '🎲 Random events – sometimes luck (an extra star), sometimes a storm (a turn is skipped)',
  '👆 Před útokem ukázat, co získám (a zeptat se) – proti omylům na malých státech': '👆 Before an attack, show what I would win (and ask) – stops mistakes on small countries',
  '❓ Jak se hraje': '❓ How to play', '▶ Pokračovat ve hře': '▶ Continue the game', 'Smazat': 'Delete', 'Ano, nová hra': 'Yes, a new game', 'Ne, zpátky': 'No, go back',
  // Barvy na mapě (výběr v legendě)
  'Žádná – běžná mapa': 'None – ordinary map', 'Teplota v lednu': 'Temperature in January', 'Teplota v červenci': 'Temperature in July',
  'Srážky za rok': 'Rain and snow in a year', 'Lesy': 'Forests', 'Obyvatelé v čase (1960–2024)': 'Population over time (1960–2024)',
  'Písma světa': 'Writing systems of the world', 'Mistrovství světa ve fotbale': 'Football World Cup', 'Kde se platí eurem': 'Where people pay in euros',
  'Kde se jezdí vlevo': 'Where people drive on the left', 'Měny světa': 'Currencies of the world', 'Zásuvky ve světě': 'Plug sockets around the world',
  'Moře, nebo vnitrozemí': 'Sea or landlocked', 'Nejvyšší hora státu': "The country's highest mountain", 'Kolikrát větší než Česko': 'How many times bigger than Czechia',
  'Kolik hranic od Česka': 'How many borders from Czechia', 'Počet sousedů': 'Number of neighbours', 'Kde se dnes slaví': 'Where people celebrate today',
  'Roční období právě teď': 'The season right now', 'Jak dlouhý je dnes den': 'How long the day is today', 'Kolik je tam teď hodin': 'What time it is there now',
  'Víc časových pásem': 'More than one time zone', 'Ve kterém sportu jsou slavní': 'Which sport they are famous for', 'Kde se mění čas (letní čas)': 'Where clocks change (summer time)',
  // Výpravy a lekce: tlačítka mezi zastávkami
  'Další ▶': 'Next ▶', '◀ Zpět': '◀ Back', 'Otázky ▶': 'Questions ▶', '← Jiná lekce': '← Another lesson', '🔭 Rozhlédni se kolem': '🔭 Look around',
  '← Jiná výprava': '← Another trip', 'Dokončit ✓': 'Finish ✓', 'Přečíst zastávku': 'Read this stop aloud', '⏸ Pozastavit': '⏸ Pause', '▶ Přehrávat': '▶ Play',
  'Číst nahlas a pokračovat samo': 'Read aloud and go on by itself',
  // Moje na mapě, Bez internetu, nápověda
  'Můj deník cestovatele': "My traveller's diary", 'Moje objevené státy (z pasu)': 'My discovered countries (from the passport)',
  'Kde jsme byli (podle deníku)': 'Where we have been (from the diary)', 'Co už umím (z kvízů)': 'What I already know (from quizzes)',
  'Co uložit': 'What to save', 'Pravěk a dinosauři': 'Prehistory and dinosaurs', 'Planety a vesmír': 'Planets and space', 'Vlajky v kartách': 'Flags in the cards',
  'Co bez internetu funguje?': 'What works without the internet?', '✓ Funguje': '✓ Works', '✗ Potřebuje internet': '✗ Needs the internet',
  'Co tu můžu dělat?': 'What can I do here?', 'Přístupnost': 'Accessibility', 'Světadíly a oceány': 'Continents and oceans',
  // Prostředí zvířat a rostlin (legenda a karta), údaje o planetách, názvy planet
  'savany a suché křoviny': 'savannas and dry scrubland', 'stepi a prérie': 'steppes and prairies', 'pouště': 'deserts', 'deštné pralesy': 'rainforests',
  'lesy': 'forests', 'hory': 'mountains', 'polární kraje': 'polar regions', 'moře a oceány': 'seas and oceans', 'řeky, jezera a mokřady': 'rivers, lakes and wetlands',
  'pouště a suché kraje': 'deserts and dry lands', 'tundra a polární kraje': 'tundra and polar regions', 'moře a mořská pobřeží': 'seas and coasts',
  'pole, sady a zahrady – pěstují je lidé': 'fields, orchards and gardens – grown by people',
  'Průměr': 'Diameter', 'Rok': 'Year', 'Teplota': 'Temperature', 'Den': 'Day', 'Otočení kolem osy': 'One spin on its axis', 'Gravitace': 'Gravity',
  'Z čeho je': 'What it is made of', 'Vzduch': 'Air', 'Stáří': 'Age', 'Povrch': 'Surface', 'Den a rok': 'Day and year', 'Od Slunce': 'From the Sun',
  'Vzdálenost od Země': 'Distance from Earth', 'Severní polární čepička': 'North polar cap',
  'Slunce': 'Sun', 'Merkur': 'Mercury', 'Venuše': 'Venus', 'Země': 'Earth', 'Uran': 'Uranus', 'Neptun': 'Neptune',
  // Témata kvízu (s ikonou na konci) a pas
  'Dinosauři': 'Dinosaurs', 'Hymny': 'Anthems', 'Planety': 'Planets', 'Satelitní hádanka': 'Satellite puzzle', 'Souhvězdí': 'Constellations',
  'Stopovačka': 'Clue trail', 'Svátky světa': 'Holidays of the world',
  'Můj cestovatelský pas': 'My travel passport', 'Moje státy na glóbu': 'My countries on the globe', 'Obrázek mých států': 'A picture of my countries',
  'Nálepky za hvězdy': 'Stickers for stars', 'Razítka z vesmíru a z minulosti': 'Stamps from space and the past',
  'Přenést pas a deník na jiné zařízení': 'Move the passport and diary to another device',
  // Karty států, měst a míst – popisky údajů (fakt/faktSiroky v app.js a dalších modulech).
  'Auta jezdí': 'Driving side', 'Co to znamená': 'What it means', 'Co znamená jméno': 'What the name means', Druh: 'Type',
  Délka: 'Length', 'Délka v Česku': 'Length in Czechia', 'Dřívější jméno': 'Former name', 'Historická země': 'Historical land',
  Hloubka: 'Depth', 'Jak na tom je': 'How it is doing', 'Jí se i jinde': 'Also eaten in', Kde: 'Where', 'Kde (anglicky)': 'Where (in English)',
  'Kde se slaví': 'Where it is celebrated', 'Kde to je': 'Where it is', 'Kde žije': 'Where it lives', Kdy: 'When',
  'Když je u nás poledne': 'When it is noon in Czechia', Kolik: 'How much', Kraj: 'Czech region', 'Krajské město': 'Regional capital',
  Latinsky: 'In Latin', Letadlo: 'Plane', 'Letí na': 'Direction of flight', 'Moje místo': 'My place', 'Městská část': 'City district',
  'Na stanici je': 'At the station it is', 'Nadmořská výška': 'Height above sea level', 'Naleziště dnes': 'Fossil site today',
  'Nejbližší obec': 'Nearest town or village', 'Nejbližší větší město': 'Nearest bigger town', 'Nejvyšší vrchol': 'Highest peak', Obcí: 'Municipalities',
  Obyvatel: 'Inhabitants', 'Obyvatel (i s okolím)': 'Inhabitants (with suburbs)', 'Od domova': 'From home', 'Od tebe': 'From you',
  'Odkud je': 'Where it comes from', Okres: 'District', 'Okresní město': 'District town', 'Patří k': 'Belongs to',
  'Pod hladinou moře': 'Below sea level', Potrava: 'Diet', Poznámka: 'Note', Prostředí: 'Habitat', 'Proti Praze': 'Compared with Prague',
  'Právě letí nad': 'Now flying over', 'Píše se': 'Written in', 'Přesnost polohy': 'Location accuracy', Registrace: 'Registration',
  'Roční období teď': 'Season right now', Rychlost: 'Speed', 'Samostatný stát od': 'Independent since', 'Slavná osobnost': 'Famous person',
  'Slavná stavba': 'Famous landmark', 'Slunce dnes': 'Sun today', Symbol: 'Symbol', 'Tady je stát': 'Country here', 'Ve sportu': 'In sports',
  'Velká města': 'Big cities', 'Vlévá se do': 'Flows into', Vzdálenost: 'Distance', Zapsáno: 'Saved on', Znak: 'Coat of arms',
  Značení: 'Route number', Zásuvka: 'Plug socket', Údaje: 'Facts', 'Část obce': 'Part of', 'Letní hry': 'Summer Games',
  Letadlem: 'By plane', 'Zimní hry': 'Winter Games', 'Podobně velký stát': 'Country of similar size', 'Kdy kvete': 'When it blooms',
  'Hudební nástroj': 'Musical instrument', Ostrovy: 'Islands', Pozdrav: 'Greeting', Pořadí: 'Rank', Plocha: 'Surface area',
  'Krátká historie': 'Short history', Obvod: 'Perimeter', 'Časový posun': 'Time difference', Autem: 'By car', 'Stará SPZ': 'Old number plate',
  'Dnešní SPZ': 'Number plate today', 'Na kole': 'By bike', Pěšky: 'On foot', 'Po silnici': 'By road', 'První výstup': 'First ascent',
  'Věděl jsi?': 'Did you know?', 'Jiný náhodný stát': 'A different random country',
  'Číst dál na Wikipedii': 'Read more on Wikipedia', 'Nahrávka z Wikimedia Commons': 'Recording from Wikimedia Commons',
  'Kolik tu stojí zmrzlina?': 'How much is an ice cream here?', 'Světová banka': 'World Bank', 'česká Wikipedie': 'Czech Wikipedia',
  'Česká národní banka': 'Czech National Bank', 'Ukázat všechny na mapě': 'Show all on the map', 'Slepá mapa kraje': 'Blank map of the region',
  'Největší města a obce': 'Biggest towns and villages', 'Výškový profil napříč': 'Elevation profile across',
};
const OBRACENE = Object.fromEntries(Object.entries(SLOVNIK).map(([cs, en]) => [en, cs]));
const ATRIBUTY = ['aria-label', 'title', 'placeholder'];
const SLEDOVAT = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATRIBUTY };
let pozorovatel = null;

// Texty s čísly: „Otázka 3 z 10 · ★ 2“, „Kolo 2 z 5 · 4 b. · rekord 9“, „Hráč 1“, „Ukázat všech 47 ›“ –
// přeloží se slova, čísla zůstanou. Druhý seznam vrací češtinu po vypnutí režimu.
const VZORY_EN = [
  [/^Otázka (\d+) z (\d+)/, 'Question $1 of $2'], [/^Otázka (\d+) · ∞ do první chyby/, 'Question $1 · ∞ until the first mistake'],
  [/^Kolo (\d+) z (\d+)/, 'Round $1 of $2'], [/^Krok (\d+) ze? (\d+)/, 'Step $1 of $2'], [/^Hráč (\d+)$/, 'Player $1'],
  [/^Ukázat všech (\d+) ›$/, 'Show all $1 ›'], [/ · (\d+) b\. · rekord (\d+)$/, ' · $1 pts · record $2'],
  [/^Přečíst: (.+)$/s, (_, x) => `Read aloud: ${vnitrek(x, SLOVNIK)}`],
  [/^Zpět: (.+)$/s, (_, x) => `Back: ${vnitrek(x, SLOVNIK)}`], [/^(\d+) hráči$/, '$1 players'], [/^Otevřít okénko (\d+)$/, 'Open window $1'],
  [/^(\d+) – rychlovka$/, '$1 – quick'], [/^(\d+) – normálně$/, '$1 – normal'], [/^(\d+) – dlouhý kvíz$/, '$1 – long quiz'],
  [/^⏱ (\d+) sekund na otázku$/, '⏱ $1 seconds per question'],
  // Mapa Glóbusu: „Vesmír, 12 věcí“ a „Stezky – kudy začít – Moje“.
  [/^(.+), (\d+) (?:věc|věci|věcí)$/s, (_, x, n) => `${vnitrek(x, SLOVNIK)}, ${n} ${n === '1' ? 'item' : 'items'}`],
  [/^(.+) – (Objevuj|Hraj|Moje)$/s, (_, x, d) => `${vnitrek(x, SLOVNIK)} – ${SLOVNIK[d]}`],
  // Hra o území: „39 států · umíš 80 %“, „Krátká (8 kol)“, „🌍 Celý svět · 3 hráči · asi 20 min“, lekce před hrou, druhy otázek.
  [/^(\d+) (krajů|států)( · umíš (\d+) %)?$/, (_, n, co, u, p) => `${n} ${co === 'krajů' ? 'regions' : 'countries'}${u ? ` · you know ${p} %` : ''}`],
  [/^(Krátká|Střední|Dlouhá) \((\d+) kol\)$/, (_, d, n) => `${{ Krátká: 'Short', Střední: 'Medium', Dlouhá: 'Long' }[d]} (${n} rounds)`],
  [/^(.+) · (\d+) hráči · asi (\d+) min$/s, (_, x, n, m) => `${vnitrek(x, SLOVNIK)} · ${n} players · about ${m} min`],
  [/^📖 Nejdřív si projdi lekci (.+)$/s, (_, x) => `📖 First go through the lesson: ${vnitrek(x, SLOVNIK)}`],
  [/^❓ Otázky: všechny druhy$/, '❓ Questions: all types'], [/^❓ Otázky: (\d+) z (\d+) druhů$/, '❓ Questions: $1 of $2 types'],
  // Bez internetu: „🦖 Pravěk a dinosauři (2,1 MB)“ – jen když je název ve slovníku.
  [/^(.+) \((\d+(?:,\d+)? [MG]B)\)$/s, (m, x, v) => (vnitrek(x, SLOVNIK) === x ? m : `${vnitrek(x, SLOVNIK)} (${v.replace(',', '.')})`)],
  [/^📥 Uložit do zařízení \(asi (\d+) MB\)$/, '📥 Save to this device (about $1 MB)'],
  // Karta státu: „🌡️ Počasí a podnebí – Paříž“, „🎯 Kvíz: státy – Evropa“, „🏫 Lekce: Evropa“, „🧩 Skládačka: Evropa“.
  [/^Počasí a podnebí – (.+)$/s, (_, x) => `Weather and climate – ${x}`], [/^Počítání a „děkuji“ – (.+)$/s, (_, x) => `Counting and “thank you” – ${JAZYKY_EN[x] || x}`],
  [/^Kvíz: státy – (.+)$/s, (_, x) => `Quiz: countries – ${vnitrek(x, SLOVNIK)}`], [/^Lekce: (.+)$/s, (_, x) => `Lesson: ${vnitrek(x, SLOVNIK)}`],
  [/^Skládačka: (.+)$/s, (_, x) => `Puzzle: ${vnitrek(x, SLOVNIK)}`],
  [/^· (\d+) km na (sever|severovýchod|východ|jihovýchod|jih|jihozápad|západ|severozápad)$/, (_, n, d) => `· ${n} km ${SMERY_EN[d]}`],
];
const VZORY_CS = [
  [/^Question (\d+) of (\d+)/, 'Otázka $1 z $2'], [/^Question (\d+) · ∞ until the first mistake/, 'Otázka $1 · ∞ do první chyby'],
  [/^Round (\d+) of (\d+)/, 'Kolo $1 z $2'], [/^Step (\d+) of (\d+)/, 'Krok $1 z $2'], [/^Player (\d+)$/, 'Hráč $1'],
  [/^Show all (\d+) ›$/, 'Ukázat všech $1 ›'], [/ · (\d+) pts · record (\d+)$/, ' · $1 b. · rekord $2'],
  [/^Read aloud: (.+)$/s, (_, x) => `Přečíst: ${vnitrek(x, OBRACENE)}`],
  [/^Back: (.+)$/s, (_, x) => `Zpět: ${vnitrek(x, OBRACENE)}`], [/^(\d+) players$/, '$1 hráči'], [/^Open window (\d+)$/, 'Otevřít okénko $1'],
  [/^(\d+) – quick$/, '$1 – rychlovka'], [/^(\d+) – normal$/, '$1 – normálně'], [/^(\d+) – long quiz$/, '$1 – dlouhý kvíz'],
  [/^⏱ (\d+) seconds per question$/, '⏱ $1 sekund na otázku'],
  [/^(.+), (\d+) items?$/s, (_, x, n) => `${vnitrek(x, OBRACENE)}, ${n} ${slovoVeci(Number(n))}`],
  [/^(.+) – (Explore|Play|My stuff)$/s, (_, x, d) => `${vnitrek(x, OBRACENE)} – ${OBRACENE[d]}`],
  [/^(\d+) (regions|countries)( · you know (\d+) %)?$/, (_, n, co, u, p) => `${n} ${co === 'regions' ? 'krajů' : 'států'}${u ? ` · umíš ${p} %` : ''}`],
  [/^(Short|Medium|Long) \((\d+) rounds\)$/, (_, d, n) => `${{ Short: 'Krátká', Medium: 'Střední', Long: 'Dlouhá' }[d]} (${n} kol)`],
  [/^(.+) · (\d+) players · about (\d+) min$/s, (_, x, n, m) => `${vnitrek(x, OBRACENE)} · ${n} hráči · asi ${m} min`],
  [/^📖 First go through the lesson: (.+)$/s, (_, x) => `📖 Nejdřív si projdi lekci ${vnitrek(x, OBRACENE)}`],
  [/^❓ Questions: all types$/, '❓ Otázky: všechny druhy'], [/^❓ Questions: (\d+) of (\d+) types$/, '❓ Otázky: $1 z $2 druhů'],
  [/^(.+) \((\d+(?:\.\d+)? [MG]B)\)$/s, (m, x, v) => (vnitrek(x, OBRACENE) === x ? m : `${vnitrek(x, OBRACENE)} (${v.replace('.', ',')})`)],
  [/^📥 Save to this device \(about (\d+) MB\)$/, '📥 Uložit do zařízení (asi $1 MB)'],
  [/^Weather and climate – (.+)$/s, (_, x) => `Počasí a podnebí – ${x}`], [/^Counting and “thank you” – (.+)$/s, (_, x) => `Počítání a „děkuji“ – ${Object.keys(JAZYKY_EN).find((k) => JAZYKY_EN[k] === x) || x}`],
  [/^Quiz: countries – (.+)$/s, (_, x) => `Kvíz: státy – ${vnitrek(x, OBRACENE)}`], [/^Lesson: (.+)$/s, (_, x) => `Lekce: ${vnitrek(x, OBRACENE)}`],
  [/^Puzzle: (.+)$/s, (_, x) => `Skládačka: ${vnitrek(x, OBRACENE)}`],
  [/^· (\d+) km (north|north-east|east|south-east|south|south-west|west|north-west)$/, (_, n, d) => `· ${n} km na ${Object.keys(SMERY_EN).find((k) => SMERY_EN[k] === d)}`],
];
// Názvy jazyků v nadpisu „🔢 Počítání a „děkuji“ – angličtina“ v kartě státu (pocitani.js).
const JAZYKY_EN = { 'angličtina': 'English', 'němčina': 'German', 'francouzština': 'French', 'španělština': 'Spanish', 'italština': 'Italian', 'portugalština': 'Portuguese', 'polština': 'Polish', 'slovenština': 'Slovak', 'maďarština': 'Hungarian', 'ruština': 'Russian', 'ukrajinština': 'Ukrainian', 'řečtina': 'Greek', 'turečtina': 'Turkish', 'arabština': 'Arabic', 'hebrejština': 'Hebrew', 'perština': 'Persian', 'čínština': 'Chinese', 'japonština': 'Japanese', 'korejština': 'Korean', 'hindština': 'Hindi', 'svahilština': 'Swahili', 'nizozemština': 'Dutch', 'švédština': 'Swedish', 'norština': 'Norwegian', 'dánština': 'Danish', 'finština': 'Finnish', 'islandština': 'Icelandic', 'chorvatština': 'Croatian', 'srbština': 'Serbian', 'rumunština': 'Romanian', 'bulharština': 'Bulgarian', 'vietnamština': 'Vietnamese', 'thajština': 'Thai', 'indonéština': 'Indonesian', 'malajština': 'Malay' };
// „· 5 km na jih“ u stejně pojmenovaných rádií v okolí (radia.js).
const SMERY_EN = { sever: 'north', severovýchod: 'north-east', východ: 'east', jihovýchod: 'south-east', jih: 'south', jihozápad: 'south-west', západ: 'west', severozápad: 'north-west' };
const slovoVeci = (n) => (n === 1 ? 'věc' : n >= 2 && n <= 4 ? 'věci' : 'věcí');

// „Přečíst: …“ u tlačítek 🔊 (bublinka a popisek pro čtečku): popisek se najde ve slovníku i bez ikony na začátku.
const bezIkony = (s) => s.replace(/^[^\p{L}\p{N}]+/u, '');
const BEZ_IKON = new Map();
// „⏳ Minulost a čas“: ikona a text v jednom uzlu – přeloží se text za ikonou, když je ve slovníku.
const IKONA_NA_ZACATKU = /^([^\p{L}\p{N}„“"(]+)(\p{L}.*)$/su;
// „Planety 🪐“: ikona za textem.
const IKONA_NA_KONCI = /^(\p{L}.*?)(\s+[^\p{L}\p{N}]+)$/su;
function vnitrek(x, slovnik) {
  if (slovnik[x]) return slovnik[x];
  if (!BEZ_IKON.has(slovnik)) {
    const m = new Map();
    for (const [k, v] of Object.entries(slovnik)) { const kk = bezIkony(k); if (kk && kk !== k && !m.has(kk)) m.set(kk, bezIkony(v)); }
    BEZ_IKON.set(slovnik, m);
  }
  const bez = BEZ_IKON.get(slovnik).get(x);
  if (bez != null) return bez;
  const ik = x.match(IKONA_NA_ZACATKU);
  return ik && slovnik[ik[2]] ? ik[1] + slovnik[ik[2]] : x;
}

function prelozText(t, slovnik) {
  const puvodni = t.trim();
  if (!puvodni) return null;
  // Odstavce s českou typografií mají pevné mezery („co v ní je“) – ve slovníku jsou obyčejné.
  const s = puvodni.includes('\u00a0') ? puvodni.replace(/\u00a0/g, ' ') : puvodni;
  if (slovnik[s]) return t.replace(puvodni, () => slovnik[s]);
  const ik = s.match(IKONA_NA_ZACATKU);
  if (ik && slovnik[ik[2]]) return t.replace(puvodni, () => ik[1] + slovnik[ik[2]]);
  const ik2 = s.match(IKONA_NA_KONCI);
  if (ik2 && slovnik[ik2[1]]) return t.replace(puvodni, () => slovnik[ik2[1]] + ik2[2]);
  const vzory = slovnik === SLOVNIK ? VZORY_EN : VZORY_CS;
  let v = s;
  for (const [vzor, za] of vzory) v = v.replace(vzor, za);
  // „🦁 Hráč 1“: vzor platí i pro text za ikonou.
  if (v === s && ik) {
    let w = ik[2];
    for (const [vzor, za] of vzory) w = w.replace(vzor, za);
    if (w !== ik[2]) v = ik[1] + w;
  }
  return v === s ? null : t.replace(puvodni, () => v);
}

function preloz(koren, slovnik) {
  const chodec = document.createTreeWalker(koren, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest('script, style, textarea, input, [contenteditable], .maplibregl-map canvas') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const uzly = [];
  while (chodec.nextNode()) uzly.push(chodec.currentNode);
  for (const n of uzly) {
    const novy = prelozText(n.textContent, slovnik);
    if (novy != null) n.textContent = novy;
  }
  // I samotný přidaný prvek – tlačítko ← „Zpět“ vložené do hlavičky okna querySelectorAll nevrátí.
  const sel = ATRIBUTY.map((a) => `[${a}]`).join(',');
  for (const el of [...(koren.matches?.(sel) ? [koren] : []), ...(koren.querySelectorAll?.(sel) || [])]) {
    for (const a of ATRIBUTY) {
      const v = el.getAttribute(a);
      const novy = v && prelozText(v, slovnik);
      if (novy != null) el.setAttribute(a, novy);
    }
  }
}

export function nastavAnglicky(zap) {
  try { localStorage.setItem(KLIC, zap ? '1' : '0'); } catch { /* soukromé okno */ }
  pouzij(zap);
}

/** Přepne ovládání do angličtiny (a sleduje, co se na stránce objeví nového). */
export function pouzij(zap = anglickyRezim()) {
  document.documentElement.classList.toggle('anglicky-rezim', zap);
  pozorovatel?.disconnect();
  pozorovatel = null;
  preloz(document.body, zap ? SLOVNIK : OBRACENE);
  if (!zap) return;
  pozorovatel = new MutationObserver((zmeny) => {
    pozorovatel.disconnect();
    for (const z of zmeny) {
      // Popisek nebo text změněný později (title, aria-label, Text.data) – přeložit taky.
      if (z.type === 'attributes') {
        const v = z.target.getAttribute(z.attributeName);
        const novy = v && prelozText(v, SLOVNIK);
        if (novy != null) z.target.setAttribute(z.attributeName, novy);
      } else if (z.type === 'characterData') {
        if (z.target.parentElement && !z.target.parentElement.closest('script, style, textarea, input, [contenteditable]')) {
          const novy = prelozText(z.target.textContent, SLOVNIK);
          if (novy != null) z.target.textContent = novy;
        }
      } else for (const n of z.addedNodes) if (n.nodeType === 1) preloz(n, SLOVNIK);
        else if (n.nodeType === 3 && n.parentElement) preloz(n.parentElement, SLOVNIK);
    }
    pozorovatel.observe(document.body, SLEDOVAT);
  });
  pozorovatel.observe(document.body, SLEDOVAT);
}
