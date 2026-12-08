// Pozdravy v jazycích světa: jak se řekne „dobrý den“ / „ahoj“ v úředním jazyce státu.
// [pozdrav v původním písmu, přepis pro děti (u latinky nic), kód jazyka pro hlas zařízení, „mluví se …“]
export const POZDRAVY = {
  angličtina: ['Hello', null, 'en-GB', 'anglicky'],
  francouzština: ['Bonjour', null, 'fr-FR', 'francouzsky'],
  španělština: ['¡Hola!', null, 'es-ES', 'španělsky'],
  portugalština: ['Olá', null, 'pt-PT', 'portugalsky'],
  němčina: ['Guten Tag', null, 'de-DE', 'německy'],
  italština: ['Ciao', null, 'it-IT', 'italsky'],
  nizozemština: ['Hallo', null, 'nl-NL', 'nizozemsky'],
  ruština: ['Здравствуйте', 'zdrastvujtě', 'ru-RU', 'rusky'],
  arabština: ['مرحبا', 'marhaban', 'ar-SA', 'arabsky'],
  čínština: ['你好', 'ni chao', 'zh-CN', 'čínsky'],
  Putonghua: ['你好', 'ni chao', 'zh-CN', 'čínsky'],
  japonština: ['こんにちは', 'konničiwa', 'ja-JP', 'japonsky'],
  korejština: ['안녕하세요', 'annjonghasejo', 'ko-KR', 'korejsky'],
  hindština: ['नमस्ते', 'namasté', 'hi-IN', 'hindsky'],
  turečtina: ['Merhaba', null, 'tr-TR', 'turecky'],
  řečtina: ['Γεια σας', 'jia sas', 'el-GR', 'řecky'],
  novořečtina: ['Γεια σας', 'jia sas', 'el-GR', 'řecky'],
  čeština: ['Dobrý den', null, 'cs-CZ', 'česky'],
  slovenština: ['Dobrý deň', null, 'sk-SK', 'slovensky'],
  polština: ['Dzień dobry', 'džeň dobry', 'pl-PL', 'polsky'],
  maďarština: ['Jó napot', 'jó napot', 'hu-HU', 'maďarsky'],
  rumunština: ['Bună ziua', 'buna ziua', 'ro-RO', 'rumunsky'],
  bulharština: ['Здравейте', 'zdravejte', 'bg-BG', 'bulharsky'],
  srbština: ['Здраво', 'zdravo', 'sr-RS', 'srbsky'],
  chorvatština: ['Dobar dan', null, 'hr-HR', 'chorvatsky'],
  slovinština: ['Dober dan', null, 'sl-SI', 'slovinsky'],
  bosenština: ['Dobar dan', null, 'bs-BA', 'bosensky'],
  makedonština: ['Здраво', 'zdravo', 'mk-MK', 'makedonsky'],
  albánština: ['Përshëndetje', 'peršendetje', 'sq-AL', 'albánsky'],
  ukrajinština: ['Добрий день', 'dobryj deň', 'uk-UA', 'ukrajinsky'],
  běloruština: ['Добры дзень', 'dobry dzeň', 'be-BY', 'bělorusky'],
  litevština: ['Labas', null, 'lt-LT', 'litevsky'],
  lotyština: ['Sveiki', 'svejki', 'lv-LV', 'lotyšsky'],
  estonština: ['Tere', null, 'et-EE', 'estonsky'],
  finština: ['Hei', 'hej', 'fi-FI', 'finsky'],
  švédština: ['Hej', null, 'sv-SE', 'švédsky'],
  norština: ['Hei', 'hej', 'nb-NO', 'norsky'],
  dánština: ['Hej', null, 'da-DK', 'dánsky'],
  islandština: ['Halló', null, 'is-IS', 'islandsky'],
  irština: ['Dia dhuit', 'dia gwit', 'ga-IE', 'irsky'],
  maltština: ['Bonġu', 'bondžu', 'mt-MT', 'maltsky'],
  lucemburština: ['Moien', 'mojen', 'lb-LU', 'lucembursky'],
  katalánština: ['Hola', null, 'ca-ES', 'katalánsky'],
  gruzínština: ['გამარჯობა', 'gamardžoba', 'ka-GE', 'gruzínsky'],
  arménština: ['Բարեւ', 'barev', 'hy-AM', 'arménsky'],
  ázerbájdžánština: ['Salam', null, 'az-AZ', 'ázerbájdžánsky'],
  kazaština: ['Сәлеметсіз бе', 'sälemetsiz be', 'kk-KZ', 'kazašsky'],
  uzbečtina: ['Salom', null, 'uz-UZ', 'uzbecky'],
  tádžičtina: ['Салом', 'salom', 'tg-TJ', 'tádžicky'],
  kyrgyzština: ['Салам', 'salam', 'ky-KG', 'kyrgyzsky'],
  mongolština: ['Сайн байна уу', 'sajn bajna uu', 'mn-MN', 'mongolsky'],
  perština: ['سلام', 'salám', 'fa-IR', 'persky'],
  hebrejština: ['שלום', 'šalom', 'he-IL', 'hebrejsky'],
  svahilština: ['Jambo', 'džambo', 'sw-KE', 'svahilsky'],
  amharština: ['ሰላም', 'selam', 'am-ET', 'amharsky'],
  tigrajština: ['ሰላም', 'selam', 'ti-ER', 'tigrajsky'],
  indonéština: ['Selamat siang', null, 'id-ID', 'indonésky'],
  malajština: ['Selamat tengah hari', null, 'ms-MY', 'malajsky'],
  vietnamština: ['Xin chào', 'sin čao', 'vi-VN', 'vietnamsky'],
  thajština: ['สวัสดี', 'sawasdí', 'th-TH', 'thajsky'],
  khmerština: ['សួស្តី', 'suostej', 'km-KH', 'khmersky'],
  laoština: ['ສະບາຍດີ', 'sabajdí', 'lo-LA', 'laosky'],
  tamilština: ['வணக்கம்', 'vanakkam', 'ta-IN', 'tamilsky'],
  nepálština: ['नमस्ते', 'namasté', 'ne-NP', 'nepálsky'],
  urdština: ['السلام علیکم', 'assalám alejkum', 'ur-PK', 'urdsky'],
  filipínština: ['Kumusta', null, 'fil-PH', 'filipínsky'],
  maorština: ['Kia ora', null, 'mi-NZ', 'maorsky'],
  afrikánština: ['Hallo', null, 'af-ZA', 'afrikánsky'],
  zuluština: ['Sawubona', null, 'zu-ZA', 'zulusky'],
  xhoština: ['Molo', null, 'xh-ZA', 'xhosky'],
  turkmenština: ['Salam', null, 'tk-TM', 'turkmensky'],
};

// Jak se v jazyce řekne „děkuji“: [v původním písmu, přepis pro děti (u latinky jen když se čte jinak)].
const DEKUJI = {
  angličtina: ['Thank you', 'senk jú'], francouzština: ['Merci', 'mersí'], španělština: ['Gracias', 'grasias'], portugalština: ['Obrigado', 'obrigádu'],
  němčina: ['Danke', null], italština: ['Grazie', 'gracie'], nizozemština: ['Dank je', null], ruština: ['Спасибо', 'spasiba'], arabština: ['شكرا', 'šukran'],
  čínština: ['谢谢', 'sie sie'], Putonghua: ['谢谢', 'sie sie'], japonština: ['ありがとう', 'arigató'], korejština: ['감사합니다', 'kamsahamnida'],
  hindština: ['धन्यवाद', 'dhanjavád'], turečtina: ['Teşekkürler', 'tešekkürler'], řečtina: ['Ευχαριστώ', 'efcharistó'], novořečtina: ['Ευχαριστώ', 'efcharistó'],
  čeština: ['Děkuji', null], slovenština: ['Ďakujem', null], polština: ['Dziękuję', 'džeňkuje'], maďarština: ['Köszönöm', 'kösönöm'],
  rumunština: ['Mulțumesc', 'mulcumesk'], bulharština: ['Благодаря', 'blagodarja'], srbština: ['Хвала', 'hvala'], chorvatština: ['Hvala', null],
  slovinština: ['Hvala', null], bosenština: ['Hvala', null], makedonština: ['Благодарам', 'blagodaram'], albánština: ['Faleminderit', null],
  ukrajinština: ['Дякую', 'ďakuju'], běloruština: ['Дзякуй', 'dzjakuj'], litevština: ['Ačiū', 'ačú'], lotyština: ['Paldies', null], estonština: ['Aitäh', null],
  finština: ['Kiitos', 'kítos'], švédština: ['Tack', 'tak'], norština: ['Takk', 'tak'], dánština: ['Tak', null], islandština: ['Takk', 'tak'],
  irština: ['Go raibh maith agat', 'go rev mah agat'], maltština: ['Grazzi', 'gracci'], lucemburština: ['Merci', 'mersi'], katalánština: ['Gràcies', 'grásies'],
  gruzínština: ['მადლობა', 'madloba'], arménština: ['Շնորհակալություն', 'šnorhakalutjun'], ázerbájdžánština: ['Təşəkkür edirəm', 'tešekkür edirem'],
  kazaština: ['Рахмет', 'rachmet'], uzbečtina: ['Rahmat', 'rachmat'], tádžičtina: ['Ташаккур', 'tašakkur'], kyrgyzština: ['Рахмат', 'rachmat'],
  mongolština: ['Баярлалаа', 'bajarlala'], perština: ['ممنون', 'mamnún'], hebrejština: ['תודה', 'toda'], svahilština: ['Asante', null],
  amharština: ['አመሰግናለሁ', 'ameseginalehu'], indonéština: ['Terima kasih', null], malajština: ['Terima kasih', null], vietnamština: ['Cảm ơn', 'kam on'],
  thajština: ['ขอบคุณ', 'khop khun'], laoština: ['ຂອບໃຈ', 'khop čaj'], tamilština: ['நன்றி', 'nanri'], nepálština: ['धन्यवाद', 'dhanjabád'],
  urdština: ['شکریہ', 'šukrija'], filipínština: ['Salamat', null], maorština: ['Kia ora', null], afrikánština: ['Dankie', 'danki'],
  zuluština: ['Ngiyabonga', 'ngijabonga'], xhoština: ['Enkosi', null], turkmenština: ['Sag boluň', null],
};

// Jazyky pozdravů všech úředních jazyků státu – v Souboji se pak nenabídne pozdrav, který tam taky platí (Švýcarsko).
export function jazykyPozdravuStatu(s) {
  return new Set((s?.jazyky || []).map((j) => POZDRAVY[j]?.[2]).filter(Boolean));
}

// Pozdrav pro stát: první jeho úřední jazyk, který ve slovníku máme.
export function pozdravStatu(s) {
  for (const j of s?.jazyky || []) {
    const p = POZDRAVY[j];
    if (p) return { text: p[0], prepis: p[1], jazyk: p[2], jak: p[3], dekuji: DEKUJI[j] ? { text: DEKUJI[j][0], prepis: DEKUJI[j][1] } : null };
  }
  return null;
}
