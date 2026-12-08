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
  'Glóbus': 'Globe', 'Atlas světa česky': 'World atlas', 'Výpravy': 'Trips', 'Škola': 'School', 'Cesta': 'Journey', 'Pas': 'Passport', 'Měřit': 'Measure',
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
  'Kraje': 'Regions', 'Hrady': 'Castles', 'Světadíly': 'Continents', 'Výška': 'Elevation', 'Místa': 'Places', 'Deník': 'Diary', 'Objevené státy': 'Discovered countries', 'Podklad a názvy': 'Base map and labels',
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
  'Stěhování zvířat': 'Animal migration', 'Pusť kapku': 'Drop of water', 'Rádia světa': 'World radios', 'Přírodní krajiny': 'Natural landscapes',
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
  'Vlajky': 'Flags', 'Řeky': 'Rivers', 'Pohoří': 'Mountain ranges', 'Moře a oceány': 'Seas and oceans', 'Názvy moří a oceánů': 'Names of seas and oceans', 'Názvy krajin a pouští': 'Names of landscapes and deserts', 'Na mapě': 'On the map', 'Zajímavá místa': 'Interesting places', 'Správně!': 'Correct!', 'Výborně!': 'Excellent!',
  'Paráda!': 'Great!', 'Přesně tak!': 'Exactly!', 'Skvělé!': 'Brilliant!', 'Bezva!': 'Cool!',
  // Uvítání, prohlídka, Mapa Glóbusu a stezky (dávky 560–563)
  'Vítej v Glóbusu!': 'Welcome to Globe!', '👋 Ukaž mi to': '👋 Show me', 'Přeskočit vše': 'Skip all', 'Dál ›': 'Next ›',
  'Ukončit prohlídku': 'End the tour', 'Troje dveře': 'Three doors', '🗺️ Otevřít mapu': '🗺️ Open the map', 'Mapa Glóbusu': 'Globe map',
  'Celá mapa': 'Whole map', 'Stezky': 'Trails', 'Stezky – kudy začít': 'Trails – where to start', 'Konec stezky': 'End of the trail',
  'Stezka je hotová!': 'Trail complete!', 'Zavřít stezky': 'Close trails', 'Zavřít kartičku': 'Close the card', 'Otevřít v nabídce': 'Open in the menu',
  'Vrstva na glóbu': 'Layer on the globe', 'Oddálit': 'Zoom out', 'Přiblížit': 'Zoom in', 'Pro malé': 'For little ones', 'Oblíbené': 'Favourites',
  'Kolem světa': 'Around the world', 'Dinosauři a dávné časy': 'Dinosaurs and ancient times', 'Zvířata': 'Animals', 'Přečíst': 'Read aloud',
  '⚙️ Nastavení': '⚙️ Settings', '❓ Všechno, co tu jde dělat': '❓ Everything you can do here', '🔠 Velikost písma': '🔠 Text size', 'Velikost písma': 'Text size', 'Rychlá velikost písma': 'Quick text size', 'Běžné písmo': 'Normal text', 'Větší písmo': 'Bigger text', 'Největší písmo': 'Biggest text', 'Schovat': 'Hide', 'Ukázat': 'Show', 'tlampače': 'speakers', 'Schovat tlampače': 'Hide speakers', 'Ukázat tlampače': 'Show speakers', 'Hledat po kvízu 😉': 'Search after the quiz 😉', 'Hledat po hře 😉': 'Search after the game 😉', 'Moje mapy': 'My maps', 'Čistý glóbus': 'Clean globe', 'Výchozí': 'Default', '↺ Výchozí vrstvy': '↺ Default layers', '🧹 Vypnout vše': '🧹 Turn everything off',
  // Vrstvy a nastavení
  'Podklad': 'Base map', 'Satelit': 'Satellite', 'Politická': 'Political', 'Podrobná': 'Detailed', 'Nastavení': 'Settings', 'Přehled změn': "What's new",
};
const OBRACENE = Object.fromEntries(Object.entries(SLOVNIK).map(([cs, en]) => [en, cs]));
const ATRIBUTY = ['aria-label', 'title', 'placeholder'];
let pozorovatel = null;

function prelozText(t, slovnik) {
  const s = t.trim();
  if (!s || !slovnik[s]) return null;
  return t.replace(s, slovnik[s]);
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
  for (const el of koren.querySelectorAll?.(ATRIBUTY.map((a) => `[${a}]`).join(',')) || []) {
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
    for (const z of zmeny) for (const n of z.addedNodes) if (n.nodeType === 1) preloz(n, SLOVNIK);
      else if (n.nodeType === 3 && n.parentElement) preloz(n.parentElement, SLOVNIK);
    pozorovatel.observe(document.body, { childList: true, subtree: true });
  });
  pozorovatel.observe(document.body, { childList: true, subtree: true });
}
