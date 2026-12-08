// Počítání do deseti a „děkuji“ v jazyce státu – s výslovností psanou česky. Když má zařízení hlas toho jazyka,
// jde si to i poslechnout. Ukáže se v kartě státu (podle prvního úředního jazyka).
import { h } from './dom.js?v=85f2a9bf';
import { mluvJazykem, umiJazyk } from './hlas.js?v=85f2a9bf';

// jazyk: [kód hlasu, [1–10], děkuji, [výslovnost 1–10] | null, výslovnost děkuji | null]
export const POCITANI = {
  'čeština': ['cs-CZ', ['jedna', 'dva', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět', 'deset'], 'děkuji', null, null],
  'angličtina': ['en-GB', ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], 'thank you',
    ['van', 'tú', 'srí', 'fór', 'fajv', 'siks', 'sevn', 'ejt', 'najn', 'ten'], 'senk jú'],
  'němčina': ['de-DE', ['eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'], 'danke',
    ['ajns', 'cvaj', 'draj', 'fír', 'fynf', 'zeks', 'zíbn', 'acht', 'nojn', 'cén'], 'danke'],
  'francouzština': ['fr-FR', ['un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'], 'merci',
    ['én', 'dö', 'trua', 'katr', 'sénk', 'sis', 'set', 'üit', 'nöf', 'dis'], 'mersí'],
  'španělština': ['es-ES', ['uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'], 'gracias',
    ['uno', 'dos', 'tres', 'kuatro', 'sinko', 'sejs', 'sjete', 'očo', 'nueve', 'djes'], 'grasias'],
  'italština': ['it-IT', ['uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci'], 'grazie',
    ['uno', 'due', 'tre', 'kuatro', 'činkue', 'sej', 'sette', 'otto', 'nove', 'dječi'], 'gracie'],
  'portugalština': ['pt-PT', ['um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'], 'obrigado',
    ['ũ', 'dojš', 'trejš', 'kuatru', 'sínku', 'sejš', 'sete', 'ojtu', 'nove', 'deš'], 'obrigadu'],
  'polština': ['pl-PL', ['jeden', 'dwa', 'trzy', 'cztery', 'pięć', 'sześć', 'siedem', 'osiem', 'dziewięć', 'dziesięć'], 'dziękuję',
    ['jeden', 'dva', 'tši', 'čtery', 'pjeňč', 'šešč', 'šedem', 'ošem', 'dževjeňč', 'džešeňč'], 'džeňkuje'],
  'slovenština': ['sk-SK', ['jeden', 'dva', 'tri', 'štyri', 'päť', 'šesť', 'sedem', 'osem', 'deväť', 'desať'], 'ďakujem', null, null],
  'maďarština': ['hu-HU', ['egy', 'kettő', 'három', 'négy', 'öt', 'hat', 'hét', 'nyolc', 'kilenc', 'tíz'], 'köszönöm',
    ['eď', 'kettő', 'három', 'néď', 'öt', 'hot', 'hét', 'ňolc', 'kilenc', 'tíz'], 'kösönöm'],
  'ruština': ['ru-RU', ['один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять'], 'спасибо',
    ['adin', 'dva', 'tri', 'čityre', 'pjať', 'šesť', 'sem', 'vosem', 'děvjať', 'děsjať'], 'spasiba'],
  'ukrajinština': ['uk-UA', ['один', 'два', 'три', 'чотири', 'пʼять', 'шість', 'сім', 'вісім', 'девʼять', 'десять'], 'дякую',
    ['odyn', 'dva', 'try', 'čotyry', 'pjať', 'šisť', 'sim', 'visim', 'devjať', 'desjať'], 'ďakuju'],
  'řečtina': ['el-GR', ['ένα', 'δύο', 'τρία', 'τέσσερα', 'πέντε', 'έξι', 'επτά', 'οκτώ', 'εννέα', 'δέκα'], 'ευχαριστώ',
    ['ena', 'dio', 'tria', 'tesera', 'pende', 'eksi', 'epta', 'okto', 'enea', 'deka'], 'efcharistó'],
  'turečtina': ['tr-TR', ['bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on'], 'teşekkürler',
    ['bir', 'iki', 'üč', 'dört', 'beš', 'alty', 'jedi', 'sekiz', 'dokuz', 'on'], 'tešekkürler'],
  'arabština': ['ar-SA', ['واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة'], 'شكرا',
    ['wáhid', 'isnán', 'salása', 'arbaa', 'chamsa', 'sitta', 'saba', 'samánija', 'tisa', 'ašara'], 'šukran'],
  'hebrejština': ['he-IL', ['אחת', 'שתיים', 'שלוש', 'ארבע', 'חמש', 'שש', 'שבע', 'שמונה', 'תשע', 'עשר'], 'תודה',
    ['achat', 'štajim', 'šaloš', 'arba', 'chameš', 'šeš', 'ševa', 'šmone', 'teša', 'eser'], 'toda'],
  'perština': ['fa-IR', ['یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه', 'ده'], 'مرسی',
    ['jek', 'do', 'se', 'čahár', 'pandž', 'šeš', 'haft', 'hašt', 'noh', 'dah'], 'mersi'],
  'čínština': ['zh-CN', ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'], '谢谢',
    ['i', 'er', 'san', 'sy', 'wu', 'liou', 'čchi', 'pa', 'ťiou', 'š'], 'sie sie'],
  'japonština': ['ja-JP', ['いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう', 'じゅう'], 'ありがとう',
    ['iči', 'ni', 'san', 'jon', 'go', 'roku', 'nana', 'hači', 'kjú', 'džú'], 'arigató'],
  'korejština': ['ko-KR', ['하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'], '감사합니다',
    ['hana', 'tul', 'set', 'net', 'tasot', 'josot', 'ilgop', 'jodol', 'ahop', 'jol'], 'kamsahamnida'],
  'hindština': ['hi-IN', ['एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ', 'दस'], 'धन्यवाद',
    ['ek', 'dó', 'tín', 'čár', 'pánč', 'čhe', 'sát', 'áth', 'nau', 'das'], 'dhanjavád'],
  'svahilština': ['sw-KE', ['moja', 'mbili', 'tatu', 'nne', 'tano', 'sita', 'saba', 'nane', 'tisa', 'kumi'], 'asante', null, null],
  'nizozemština': ['nl-NL', ['een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien'], 'dank je',
    ['én', 'tvé', 'drí', 'vír', 'vejf', 'zes', 'zéfen', 'acht', 'néchen', 'tín'], 'dank je'],
  'švédština': ['sv-SE', ['ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio'], 'tack',
    ['et', 'tvó', 'tré', 'fyra', 'fem', 'seks', 'šú', 'otta', 'níu', 'tíu'], 'tak'],
  'norština': ['nb-NO', ['en', 'to', 'tre', 'fire', 'fem', 'seks', 'sju', 'åtte', 'ni', 'ti'], 'takk',
    ['én', 'tú', 'tré', 'fíre', 'fem', 'seks', 'šú', 'otte', 'ní', 'tí'], 'tak'],
  'dánština': ['da-DK', ['en', 'to', 'tre', 'fire', 'fem', 'seks', 'syv', 'otte', 'ni', 'ti'], 'tak',
    ['én', 'tó', 'tré', 'fír', 'fem', 'seks', 'sýu', 'óde', 'ní', 'tí'], 'tak'],
  'finština': ['fi-FI', ['yksi', 'kaksi', 'kolme', 'neljä', 'viisi', 'kuusi', 'seitsemän', 'kahdeksan', 'yhdeksän', 'kymmenen'], 'kiitos',
    ['yksi', 'kaksi', 'kolme', 'neljä', 'vísi', 'kúsi', 'sejtsemän', 'kahdeksan', 'yhdeksän', 'kymmenen'], 'kítos'],
  'islandština': ['is-IS', ['einn', 'tveir', 'þrír', 'fjórir', 'fimm', 'sex', 'sjö', 'átta', 'níu', 'tíu'], 'takk',
    ['ejtn', 'tvejr', 'srír', 'fjórir', 'fim', 'seks', 'sjö', 'auhta', 'níjú', 'tíjú'], 'tahk'],
  'chorvatština': ['hr-HR', ['jedan', 'dva', 'tri', 'četiri', 'pet', 'šest', 'sedam', 'osam', 'devet', 'deset'], 'hvala', null, null],
  'srbština': ['sr-RS', ['један', 'два', 'три', 'четири', 'пет', 'шест', 'седам', 'осам', 'девет', 'десет'], 'хвала',
    ['jedan', 'dva', 'tri', 'četiri', 'pet', 'šest', 'sedam', 'osam', 'devet', 'deset'], 'hvala'],
  'rumunština': ['ro-RO', ['unu', 'doi', 'trei', 'patru', 'cinci', 'șase', 'șapte', 'opt', 'nouă', 'zece'], 'mulțumesc',
    ['unu', 'doj', 'trej', 'patru', 'činč', 'šase', 'šapte', 'opt', 'noua', 'zeče'], 'mulcumesk'],
  'bulharština': ['bg-BG', ['едно', 'две', 'три', 'четири', 'пет', 'шест', 'седем', 'осем', 'девет', 'десет'], 'благодаря',
    ['edno', 'dve', 'tri', 'četiri', 'pet', 'šest', 'sedem', 'osem', 'devet', 'deset'], 'blagodarja'],
  'vietnamština': ['vi-VN', ['một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín', 'mười'], 'cảm ơn',
    ['mot', 'haj', 'ba', 'bon', 'nam', 'sau', 'baj', 'tam', 'čin', 'muoj'], 'kam on'],
  'thajština': ['th-TH', ['หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า', 'สิบ'], 'ขอบคุณ',
    ['nung', 'sǒng', 'sám', 'sí', 'há', 'hok', 'džet', 'pet', 'kau', 'sip'], 'khop khun'],
  'indonéština': ['id-ID', ['satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh'], 'terima kasih',
    ['satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tudžuh', 'delapan', 'sembilan', 'sepuluh'], 'terima kasih'],
  // Malajština (Malajsie, Brunej) počítá skoro stejně jako indonéština, jen osm je „lapan“.
  'malajština': ['ms-MY', ['satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'lapan', 'sembilan', 'sepuluh'], 'terima kasih',
    ['satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tudžuh', 'lapan', 'sembilan', 'sepuluh'], 'terima kasih'],
};
const ALIASY = { Putonghua: 'čínština', 'britská angličtina': 'angličtina', 'americká angličtina': 'angličtina' };

export function jazykPocitani(stat) {
  for (const j of stat?.jazyky || []) {
    const k = ALIASY[j] || j;
    if (POCITANI[k]) return [k, POCITANI[k]];
  }
  return null;
}

/** Sekce do karty státu: „🔢 Počítání a děkuji“ (sbalená). */
export function sekcePocitani(stat) {
  const j = jazykPocitani(stat);
  if (!j || j[0] === 'čeština') return null;
  const [nazev, [kod, cisla, dekuji, prepis, prepisDekuji]] = j;
  const hlas = umiJazyk(kod.slice(0, 2));
  const poslech = (text) => (hlas ? h('button', {
    type: 'button', class: 'tlacitko-hlas viditelne', 'aria-label': `Poslechnout: ${text}`, onclick: (e) => { e.stopPropagation(); mluvJazykem(text, kod); },
  }, '🔊') : null);
  return h('details', { class: 'pocitani' },
    h('summary', {}, `🔢 Počítání a „děkuji“ – ${nazev}`),
    h('ol', { class: 'pocitani-cisla' }, ...cisla.map((c, i) => h('li', {},
      h('strong', { lang: kod }, c), prepis && prepis[i] !== c ? h('small', {}, ` (${prepis[i]})`) : null, poslech(c)))),
    h('p', { class: 'pocitani-dekuji' }, '🙏 Děkuji: ', h('strong', { lang: kod }, dekuji), prepisDekuji && prepisDekuji !== dekuji ? h('small', {}, ` (čti ${prepisDekuji})`) : null, poslech(dekuji)),
    hlas ? h('button', { type: 'button', class: 'tlacitko-hlas s-textem viditelne', onclick: () => mluvJazykem(cisla.join(', '), kod) }, '🔊 Napočítej do deseti') : h('p', { class: 'poznamka' }, 'Hlas tohoto jazyka v zařízení není – výslovnost je napsaná v závorce.'));
}
