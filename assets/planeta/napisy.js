// Nápisy nad obchody v jazyce a písmu země. Jsou to jen obecná slova jako LÉKÁRNA,
// PEKÁRNA nebo KNIHY. Skutečné názvy obchodů hra nezná a nevymýšlí si je.
import { DataTexture, RedFormat, UnsignedByteType, LinearFilter, LinearMipmapLinearFilter, Vector4 } from '../vendor/three-187/three.module.js';

// Pořadí slov je ve všech jazycích stejné, aby cedule patřila k tomu, co je ve výloze:
//   0–5 jídlo: restaurace, kavárna, pekárna, čajovna, místní pochoutka, cukrárna
//   6–13 obchody: lékárna, potraviny, kadeřník, oděvy, obuv, telefony, ovoce, květiny nebo železářství
//   14–15 knihy a hračky nebo papírnictví
const slova = {
  cs: 'RESTAURACE|KAVÁRNA|PEKAŘSTVÍ|ČAJOVNA|BISTRO|CUKRÁRNA|LÉKÁRNA|POTRAVINY|KADEŘNICTVÍ|ODĚVY|OBUV|ELEKTRO|OVOCE ZELENINA|KVĚTINY|KNIHY|PAPÍRNICTVÍ',
  sk: 'REŠTAURÁCIA|KAVIAREŇ|PEKÁREŇ|ČAJOVŇA|BISTRO|CUKRÁREŇ|LEKÁREŇ|POTRAVINY|KADERNÍCTVO|ODEVY|OBUV|ELEKTRO|OVOCIE ZELENINA|KVETY|KNIHY|PAPIERNICTVO',
  pl: 'RESTAURACJA|KAWIARNIA|PIEKARNIA|HERBACIARNIA|PIEROGI|LODY|APTEKA|SPOŻYWCZY|FRYZJER|ODZIEŻ|OBUWIE|ELEKTRO|WARZYWA OWOCE|KWIATY|KSIĘGARNIA|PAPIERNICZY',
  de: 'RESTAURANT|CAFÉ|BÄCKEREI|TEEHAUS|IMBISS|EISCAFÉ|APOTHEKE|LEBENSMITTEL|FRISEUR|MODE|SCHUHE|ELEKTRO|OBST GEMÜSE|BLUMEN|BUCHHANDLUNG|SCHREIBWAREN',
  en: 'RESTAURANT|CAFÉ|BAKERY|TEA ROOM|FISH & CHIPS|SWEETS|PHARMACY|FOOD STORE|HAIRDRESSER|CLOTHING|SHOES|PHONE REPAIR|GREENGROCER|FLORIST|BOOKSHOP|TOYS',
  us: 'DINER|COFFEE|BAKERY|JUICE BAR|PIZZA|ICE CREAM|PHARMACY|GROCERY|BARBER SHOP|CLOTHING|SHOES|ELECTRONICS|DELI|HARDWARE|BOOKS|TOYS',
  enAfrika: 'RESTAURANT|COFFEE HOUSE|BAKERY|JUICE CORNER|CHICKEN & CHIPS|ICE CREAM|CHEMIST|MINI MARKET|SALON|BOUTIQUE|SHOES|PHONE REPAIR|BUTCHERY|HARDWARE|BOOKSHOP|STATIONERY',
  enIndie: 'HOTEL|COFFEE|BAKERY|TEA STALL|BIRYANI|SWEETS|MEDICALS|GENERAL STORE|SALON|TEXTILES|FOOTWEAR|MOBILES|FRUITS|HARDWARE|BOOKS|STATIONERY',
  enFilipiny: 'CARINDERIA|COFFEE|BAKERY|MILK TEA|LECHON MANOK|HALO-HALO|BOTIKA|SARI-SARI STORE|BARBER SHOP|UKAY-UKAY|SHOES|CELLPHONE REPAIR|PRUTAS|HARDWARE|BOOKSTORE|SCHOOL SUPPLIES',
  enZaliv: 'RESTAURANT|COFFEE|BAKERY|JUICE|GRILL|SWEETS|PHARMACY|MINI MARKET|GENTS SALON|TAILORS|SHOES|MOBILES|FRUITS|OPTICS|BOOKSHOP|GIFTS',
  sw: 'HOTELI|CHAI NA KAHAWA|MKATE|JUISI|NYAMA CHOMA|KEKI|DUKA LA DAWA|DUKA|SALON|NGUO|VIATU|SIMU|BUCHA|HARDWARE|VITABU|STATIONERY',
  fr: 'RESTAURANT|CAFÉ|BOULANGERIE|SALON DE THÉ|CRÊPERIE|GLACIER|PHARMACIE|ALIMENTATION|COIFFURE|VÊTEMENTS|CHAUSSURES|ÉLECTRO|PRIMEUR|FLEURS|LIBRAIRIE|PAPETERIE',
  frAfrika: 'RESTAURANT|CAFÉTÉRIA|BOULANGERIE|JUS DE FRUITS|GRILLADES|PÂTISSERIE|PHARMACIE|ALIMENTATION|COIFFURE|COUTURE|CHAUSSURES|TÉLÉPHONES|BOUCHERIE|QUINCAILLERIE|LIBRAIRIE|PAPETERIE',
  es: 'RESTAURANTE|CAFETERÍA|PANADERÍA|CHURRERÍA|TAPAS|HELADERÍA|FARMACIA|ALIMENTACIÓN|PELUQUERÍA|MODA|ZAPATERÍA|MÓVILES|FRUTERÍA|FLORISTERÍA|LIBRERÍA|PAPELERÍA',
  esStredni: 'COMEDOR|CAFÉ|PANADERÍA|JUGOS|TACOS|PALETERÍA|FARMACIA|ABARROTES|ESTÉTICA|ROPA|ZAPATERÍA|CELULARES|CARNICERÍA|FERRETERÍA|LIBRERÍA|PAPELERÍA',
  esAndy: 'RESTAURANTE|CAFÉ|PANADERÍA|JUGOS|POLLO A LA BRASA|HELADERÍA|BOTICA|BODEGA|PELUQUERÍA|ROPA|CALZADO|CELULARES|CARNICERÍA|FERRETERÍA|LIBRERÍA|JUGUETERÍA',
  esJih: 'PARRILLA|CAFÉ|PANADERÍA|JUGOS|EMPANADAS|HELADERÍA|FARMACIA|ALMACÉN|PELUQUERÍA|ROPA|CALZADO|CELULARES|VERDULERÍA|FERRETERÍA|LIBRERÍA|JUGUETERÍA',
  pt: 'RESTAURANTE|CAFÉ|PADARIA|PASTELARIA|PETISCOS|GELADOS|FARMÁCIA|MERCEARIA|CABELEIREIRO|PRONTO A VESTIR|SAPATARIA|TELEMÓVEIS|TALHO|FLORISTA|LIVRARIA|PAPELARIA',
  ptBrazilie: 'RESTAURANTE|LANCHONETE|PADARIA|SUCOS|PASTEL|SORVETERIA|DROGARIA|MERCADINHO|CABELEIREIRO|MODAS|CALÇADOS|CELULARES|AÇOUGUE|FERRAGENS|LIVRARIA|PAPELARIA',
  it: 'TRATTORIA|CAFFÈ|PANIFICIO|PASTICCERIA|PIZZERIA|GELATERIA|FARMACIA|ALIMENTARI|PARRUCCHIERE|ABBIGLIAMENTO|CALZATURE|ELETTRONICA|FRUTTA E VERDURA|FIORI|LIBRERIA|CARTOLERIA',
  nl: 'RESTAURANT|KOFFIE|BAKKERIJ|THEEHUIS|FRIETEN|IJSSALON|APOTHEEK|LEVENSMIDDELEN|KAPPER|KLEDING|SCHOENEN|TELEFOONS|GROENTEN FRUIT|BLOEMEN|BOEKEN|SPEELGOED',
  da: 'RESTAURANT|KAFFEBAR|BAGERI|TEHUS|SMØRREBRØD|IS|APOTEK|KØBMAND|FRISØR|TØJ|SKO|ELEKTRONIK|FRUGT & GRØNT|BLOMSTER|BOGHANDEL|LEGETØJ',
  sv: 'RESTAURANG|KAFÉ|BAGERI|TEHUS|GATUKÖK|GLASS|APOTEK|LIVSMEDEL|FRISÖR|KLÄDER|SKOR|ELEKTRONIK|FRUKT & GRÖNT|BLOMMOR|BOKHANDEL|LEKSAKER',
  no: 'RESTAURANT|KAFÉ|BAKERI|TEHUS|GATEKJØKKEN|IS|APOTEK|DAGLIGVARER|FRISØR|KLÆR|SKO|ELEKTRO|FRUKT & GRØNT|BLOMSTER|BOKHANDEL|LEKER',
  fi: 'RAVINTOLA|KAHVILA|LEIPOMO|TEEHUONE|GRILLI|JÄÄTELÖ|APTEEKKI|RUOKAKAUPPA|KAMPAAMO|VAATTEET|KENGÄT|PUHELIMET|HEDELMÄT|KUKKIA|KIRJAKAUPPA|LELUT',
  is: 'VEITINGAHÚS|KAFFIHÚS|BAKARÍ|TEHÚS|PYLSUR|ÍS|APÓTEK|MATVÖRUR|HÁRGREIÐSLA|FÖT|SKÓR|RAFTÆKI|ÁVEXTIR|BLÓM|BÓKABÚÐ|LEIKFÖNG',
  et: 'RESTORAN|KOHVIK|PAGARIÄRI|TEEMAJA|GRILL|JÄÄTIS|APTEEK|TOIDUPOOD|JUUKSUR|RIIDED|KINGAD|ELEKTROONIKA|PUUVILJAD|LILLED|RAAMATUD|MÄNGUASJAD',
  lv: 'RESTORĀNS|KAFEJNĪCA|MAIZNĪCA|TĒJA|PICĒRIJA|SALDĒJUMS|APTIEKA|PĀRTIKA|FRIZĒTAVA|APĢĒRBI|APAVI|ELEKTRONIKA|AUGĻI DĀRZEŅI|ZIEDI|GRĀMATAS|ROTAĻLIETAS',
  lt: 'RESTORANAS|KAVINĖ|KEPYKLA|ARBATA|PICERIJA|LEDAI|VAISTINĖ|MAISTO PREKĖS|KIRPYKLA|DRABUŽIAI|AVALYNĖ|ELEKTRONIKA|VAISIAI DARŽOVĖS|GĖLĖS|KNYGYNAS|ŽAISLAI',
  hu: 'ÉTTEREM|KÁVÉZÓ|PÉKSÉG|TEAHÁZ|LÁNGOS|CUKRÁSZDA|GYÓGYSZERTÁR|ÉLELMISZER|FODRÁSZAT|RUHÁZAT|CIPŐ|ELEKTRONIKA|ZÖLDSÉG GYÜMÖLCS|VIRÁG|KÖNYVESBOLT|PAPÍR ÍRÓSZER',
  ro: 'RESTAURANT|CAFENEA|BRUTĂRIE|CEAINĂRIE|COVRIGI|COFETĂRIE|FARMACIE|ALIMENTARA|FRIZERIE|HAINE|ÎNCĂLȚĂMINTE|ELECTRONICE|LEGUME FRUCTE|FLORĂRIE|LIBRĂRIE|PAPETĂRIE',
  bg: 'РЕСТОРАНТ|КАФЕ|ХЛЯБ|ЧАЙ|БАНИЦИ|СЛАДКАРНИЦА|АПТЕКА|ХРАНИТЕЛНИ СТОКИ|ФРИЗЬОР|ДРЕХИ|ОБУВКИ|ТЕЛЕФОНИ|ПЛОД И ЗЕЛЕНЧУК|ЦВЕТЯ|КНИЖАРНИЦА|ИГРАЧКИ',
  sr: 'РЕСТОРАН|КАФЕ|ПЕКАРА|ЧАЈ|РОШТИЉ|ПОСЛАСТИЧАРНИЦА|АПОТЕКА|ПРОДАВНИЦА|ФРИЗЕР|ОДЕЋА|ОБУЋА|ТЕЛЕФОНИ|ВОЋЕ ПОВРЋЕ|ЦВЕЋАРА|КЊИЖАРА|ИГРАЧКЕ',
  hr: 'RESTORAN|KAVANA|PEKARA|ČAJ|ROŠTILJ|SLASTIČARNICA|LJEKARNA|TRGOVINA|FRIZER|ODJEĆA|OBUĆA|MOBITELI|VOĆE POVRĆE|CVJEĆARNICA|KNJIŽARA|IGRAČKE',
  sl: 'RESTAVRACIJA|KAVARNA|PEKARNA|ČAJNICA|BUREK|SLAŠČIČARNA|LEKARNA|TRGOVINA|FRIZER|OBLAČILA|OBUTEV|TELEFONI|SADJE ZELENJAVA|CVETLIČARNA|KNJIGARNA|IGRAČE',
  mk: 'РЕСТОРАН|КАФЕ|ПЕКАРА|ЧАЈ|СКАРА|СЛАТКАРНИЦА|АПТЕКА|МАРКЕТ|ФРИЗЕР|ОБЛЕКА|ЧЕВЛИ|ТЕЛЕФОНИ|ОВОШЈЕ ЗЕЛЕНЧУК|ЦВЕЌАРА|КНИЖАРНИЦА|ИГРАЧКИ',
  sq: 'RESTORANT|KAFE|FURRË BUKE|ÇAJTORE|BYREK|PASTIÇERI|FARMACI|USHQIMORE|PARUKERI|VESHJE|KËPUCË|CELULARË|FRUTA PERIME|LULE|LIBRARI|LODRA',
  el: 'ΤΑΒΕΡΝΑ|ΚΑΦΕ|ΑΡΤΟΠΟΙΕΙΟ|ΚΑΦΕΝΕΙΟ|ΣΟΥΒΛΑΚΙ|ΖΑΧΑΡΟΠΛΑΣΤΕΙΟ|ΦΑΡΜΑΚΕΙΟ|ΠΑΝΤΟΠΩΛΕΙΟ|ΚΟΜΜΩΤΗΡΙΟ|ΕΝΔΥΜΑΤΑ|ΥΠΟΔΗΜΑΤΑ|ΚΙΝΗΤΑ|ΦΡΟΥΤΑ|ΑΝΘΟΠΩΛΕΙΟ|ΒΙΒΛΙΟΠΩΛΕΙΟ|ΠΑΙΧΝΙΔΙΑ',
  tr: 'LOKANTA|KAHVE|EKMEK FIRINI|ÇAY BAHÇESİ|DÖNER KEBAP|PASTANE|ECZANE|MARKET|BERBER|GİYİM|AYAKKABI|TELEFON|MANAV|ÇİÇEKÇİ|KİTABEVİ|KIRTASİYE',
  az: 'RESTORAN|KAFE|ÇÖRƏK|ÇAY EVİ|DÖNƏR|ŞİRNİYYAT|APTEK|MARKET|BƏRBƏR|GEYİM|AYAQQABI|TELEFON|MEYVƏ TƏRƏVƏZ|GÜL|KİTAB|OYUNCAQ',
  ru: 'СТОЛОВАЯ|КОФЕЙНЯ|ХЛЕБ|ЧАЙ|БЛИНЫ|КОНДИТЕРСКАЯ|АПТЕКА|ПРОДУКТЫ|ПАРИКМАХЕРСКАЯ|ОДЕЖДА|ОБУВЬ|ТЕЛЕФОНЫ|ОВОЩИ ФРУКТЫ|ЦВЕТЫ|КНИГИ|КАНЦТОВАРЫ',
  uk: 'ЇДАЛЬНЯ|КАВ’ЯРНЯ|ПЕКАРНЯ|ЧАЙ|ВАРЕНИКИ|КОНДИТЕРСЬКА|АПТЕКА|ПРОДУКТИ|ПЕРУКАРНЯ|ОДЯГ|ВЗУТТЯ|ТЕЛЕФОНИ|ОВОЧІ ФРУКТИ|КВІТИ|КНИГАРНЯ|КАНЦТОВАРИ',
  be: 'РЭСТАРАН|КАВЯРНЯ|ХЛЕБ|ГАРБАТА|БЛІНЫ|КАНДЫТАРСКАЯ|АПТЭКА|ПРАДУКТЫ|ЦЫРУЛЬНЯ|АДЗЕННЕ|АБУТАК|ТЭЛЕФОНЫ|САДАВІНА|КВЕТКІ|КНІГІ|ЦАЦКІ',
  kk: 'МЕЙРАМХАНА|КОФЕ|НАН|ШАЙХАНА|ДОНЕР|ТОРТ|ДӘРІХАНА|АЗЫҚ-ТҮЛІК|ШАШТАРАЗ|КИІМ|АЯҚ КИІМ|ТЕЛЕФОН|ЖЕМІС-ЖИДЕК|ГҮЛДЕР|КІТАП|ОЙЫНШЫҚТАР',
  ky: 'АШКАНА|КОФЕ|НАН|ЧАЙКАНА|ЛАГМАН|ТОРТ|ДАРЫКАНА|АЗЫК-ТҮЛҮК|ЧАЧТАРАЧ|КИЙИМ|БУТ КИЙИМ|ТЕЛЕФОН|ЖАШЫЛЧА-ЖЕМИШ|ГҮЛДӨР|КИТЕП|ОЮНЧУКТАР',
  uz: 'OSHXONA|QAHVA|NON|CHOYXONA|LAVASH|SHIRINLIKLAR|DORIXONA|OZIQ-OVQAT|SARTAROSHXONA|KIYIMLAR|POYABZAL|TELEFONLAR|MEVA-SABZAVOT|GULLAR|KITOBLAR|O‘YINCHOQLAR',
  tk: 'NAHARHANA|KAFE|ÇÖREK|ÇAÝHANA|KEBAP|SÜÝJÜLIK|DERMANHANA|AZYK ÖNÜMLERI|DELLEKHANA|GEÝIM|AÝAKGAP|TELEFON|IÝMIŞLER|GÜLLER|KITAPLAR|OÝNAWAÇLAR',
  tg: 'ОШХОНА|ҚАҲВА|НОН|ЧОЙХОНА|ШАШЛИК|ШИРИНӢ|ДОРУХОНА|ХӮРОКВОРӢ|САРТАРОШХОНА|ЛИБОС|ПОЙАФЗОЛ|ТЕЛЕФОН|МЕВА|ГУЛҲО|КИТОБ|БОЗИЧА',
  mn: 'ЗООГИЙН ГАЗАР|КОФЕ ШОП|ТАЛХ|ЦАЙНЫ ГАЗАР|БУУЗ|БЯЛУУ|ЭМИЙН САН|ХҮНСНИЙ ДЭЛГҮҮР|ҮСЧИН|ХУВЦАС|ГУТАЛ|УТАС|ЖИМС НОГОО|ЦЭЦЭГ|НОМЫН ДЭЛГҮҮР|ТОГЛООМ',
  ka: 'რესტორანი|ყავა|პური|ჩაი|ხინკალი|ტორტები|აფთიაქი|მარკეტი|სილამაზის სალონი|ტანსაცმელი|ფეხსაცმელი|ტელეფონები|ხილი|ყვავილები|წიგნები|სათამაშოები',
  hy: 'ՌԵՍՏՈՐԱՆ|ՍՐՃԱՐԱՆ|ՀԱՑ|ԹԵՅ|ԽՈՐՈՎԱԾ|ՀՐՈՒՇԱԿԵՂԵՆ|ԴԵՂԱՏՈՒՆ|ՄԹԵՐՔ|ՎԱՐՍԱՎԻՐԱՆՈՑ|ՀԱԳՈՒՍՏ|ԿՈՇԻԿ|ՀԵՌԱԽՈՍՆԵՐ|ՄԻՐԳ|ԾԱՂԻԿՆԵՐ|ԳՐՔԵՐ|ԽԱՂԱԼԻՔՆԵՐ',
  ar: 'مطعم|مقهى|مخبز|عصائر|شاورما|حلويات|صيدلية|بقالة|حلاق|ملابس|أحذية|هواتف|خضار وفواكه|أدوات منزلية|مكتبة|ألعاب',
  he: 'מסעדה|בית קפה|מאפייה|מיצים|פלאפל|גלידה|בית מרקחת|מכולת|מספרה|אופנה|נעליים|סלולר|ירקות ופירות|פרחים|ספרים|צעצועים',
  fa: 'رستوران|کافه|نانوایی|چایخانه|کباب|شیرینی|داروخانه|سوپرمارکت|آرایشگاه|پوشاک|کفش|موبایل|میوه|گل فروشی|کتاب|نوشت افزار',
  ur: 'ہوٹل|چائے|بیکری|جوس|بریانی|مٹھائی|میڈیکل سٹور|کریانہ سٹور|حجام|کپڑے|جوتے|موبائل|پھل سبزی|ہارڈویئر|کتابیں|کھلونے',
  hi: 'भोजनालय|कॉफ़ी|बेकरी|चाय|ढाबा|मिठाई|मेडिकल स्टोर|किराना|सैलून|वस्त्र भंडार|जूते|मोबाइल|फल सब्ज़ी|हार्डवेयर|पुस्तक भंडार|खिलौने',
  bn: 'রেস্তোরাঁ|কফি|বেকারি|চা|বিরিয়ানি|মিষ্টি|ফার্মেসি|মুদি দোকান|সেলুন|কাপড়|জুতা|মোবাইল|ফল|হার্ডওয়্যার|বই|খেলনা',
  pa: 'ਢਾਬਾ|ਕੌਫੀ|ਬੇਕਰੀ|ਚਾਹ|ਕੁਲਚੇ|ਮਠਿਆਈ|ਮੈਡੀਕਲ|ਕਰਿਆਨਾ|ਸੈਲੂਨ|ਕੱਪੜੇ|ਜੁੱਤੀਆਂ|ਮੋਬਾਈਲ|ਫਲ|ਹਾਰਡਵੇਅਰ|ਕਿਤਾਬਾਂ|ਖਿਡੌਣੇ',
  gu: 'હોટેલ|કોફી|બેકરી|ચા|ફરસાણ|મીઠાઈ|મેડિકલ|કરિયાણા|સલૂન|કાપડ|ચંપલ|મોબાઇલ|ફળ|હાર્ડવેર|પુસ્તક|રમકડાં',
  ta: 'உணவகம்|காபி|பேக்கரி|டீ கடை|பிரியாணி|இனிப்பு|மருந்தகம்|மளிகை கடை|சலூன்|ஜவுளி|காலணி|மொபைல்ஸ்|பழங்கள்|ஹார்டுவேர்|புத்தகங்கள்|பொம்மைகள்',
  te: 'హోటల్|కాఫీ|బేకరీ|టీ స్టాల్|బిర్యానీ|స్వీట్స్|మెడికల్స్|కిరాణా|సెలూన్|వస్త్రాలు|చెప్పులు|మొబైల్స్|పండ్లు|హార్డ్‌వేర్|పుస్తకాలు|బొమ్మలు',
  kn: 'ಹೋಟೆಲ್|ಕಾಫಿ|ಬೇಕರಿ|ಟೀ|ಬಿರಿಯಾನಿ|ಸಿಹಿ ತಿಂಡಿ|ಮೆಡಿಕಲ್ಸ್|ದಿನಸಿ ಅಂಗಡಿ|ಸಲೂನ್|ಬಟ್ಟೆ|ಪಾದರಕ್ಷೆ|ಮೊಬೈಲ್ಸ್|ಹಣ್ಣುಗಳು|ಹಾರ್ಡ್‌ವೇರ್|ಪುಸ್ತಕ|ಆಟಿಕೆ',
  ml: 'ഹോട്ടൽ|കാപ്പി|ബേക്കറി|ചായ|ബിരിയാണി|മധുരം|മെഡിക്കൽസ്|പലചരക്ക്|സലൂൺ|വസ്ത്രം|ചെരുപ്പ്|മൊബൈൽസ്|പഴങ്ങൾ|ഹാർഡ്‌വെയർ|പുസ്തകം|കളിപ്പാട്ടം',
  ne: 'भोजनालय|कफी|बेकरी|चिया पसल|मःमः|मिठाई|औषधि पसल|किराना पसल|सैलुन|कपडा पसल|जुत्ता|मोबाइल|फलफूल|हार्डवेयर|पुस्तक|स्टेशनरी',
  si: 'හෝටලය|කෝපි|බේකරි|තේ|කොත්තු|රසකැවිලි|ෆාමසිය|සිල්ලර බඩු|සැලූන්|ඇඳුම්|පාවහන්|දුරකථන|පලතුරු|හාඩ්වෙයාර්|පොත්|සෙල්ලම් බඩු',
  th: 'ร้านอาหาร|กาแฟ|เบเกอรี่|ชา|ก๋วยเตี๋ยว|ไอศกรีม|ร้านขายยา|ร้านขายของชำ|ตัดผม|เสื้อผ้า|รองเท้า|มือถือ|ผลไม้|เครื่องมือช่าง|หนังสือ|เครื่องเขียน',
  lo: 'ຮ້ານອາຫານ|ກາເຟ|ເຂົ້າຈີ່|ຊາ|ເຝີ|ກະແລ້ມ|ຮ້ານຂາຍຢາ|ຮ້ານຄ້າ|ຕັດຜົມ|ເຄື່ອງນຸ່ງ|ເກີບ|ໂທລະສັບ|ໝາກໄມ້|ດອກໄມ້|ປຶ້ມ|ເຄື່ອງຂຽນ',
  km: 'ភោជនីយដ្ឋាន|កាហ្វេ|នំប៉័ង|តែ|គុយទាវ|នំ|ឱសថស្ថាន|ចាប់ហួយ|កាត់សក់|សម្លៀកបំពាក់|ស្បែកជើង|ទូរស័ព្ទ|ផ្លែឈើ|គ្រឿងសំណង់|សៀវភៅ|សម្ភារៈសិក្សា',
  my: 'စားသောက်ဆိုင်|ကော်ဖီ|မုန့်တိုက်|လက်ဖက်ရည်ဆိုင်|မုန့်ဟင်းခါး|ရေခဲမုန့်|ဆေးဆိုင်|ကုန်စုံဆိုင်|ဆံပင်ညှပ်|အဝတ်အထည်|ဖိနပ်|မိုဘိုင်းဖုန်း|သစ်သီး|ပန်းဆိုင်|စာအုပ်|စာရေးကိရိယာ',
  vi: 'CƠM|CÀ PHÊ|BÁNH MÌ|TRÀ SỮA|PHỞ|CHÈ|NHÀ THUỐC|TẠP HÓA|CẮT TÓC|THỜI TRANG|GIÀY DÉP|ĐIỆN THOẠI|TRÁI CÂY|SỬA XE|NHÀ SÁCH|VĂN PHÒNG PHẨM',
  id: 'RUMAH MAKAN|KOPI|TOKO ROTI|ES BUAH|BAKSO|MARTABAK|APOTEK|TOKO SEMBAKO|PANGKAS RAMBUT|BUSANA|SEPATU|SERVIS HP|BUAH|TOKO BANGUNAN|TOKO BUKU|ALAT TULIS',
  ms: 'RESTORAN|KOPITIAM|KEDAI ROTI|TEH TARIK|NASI LEMAK|AIS KRIM|FARMASI|KEDAI RUNCIT|KEDAI GUNTING|PAKAIAN|KASUT|TELEFON|BUAH|PERKAKASAN|KEDAI BUKU|ALAT TULIS',
  zh: '餐厅|咖啡|面包|茶馆|面馆|甜品|药店|超市|理发|服装|鞋店|手机|水果|五金|书店|文具',
  zhTrad: '餐廳|咖啡|麵包|茶餐廳|牛肉麵|甜品|藥房|雜貨|理髮|服飾|鞋店|手機|水果|五金|書店|文具',
  ja: '食堂|喫茶|パン|お茶|ラーメン|和菓子|薬局|商店|理容|洋服|靴|電器|青果|花屋|書店|玩具',
  ko: '식당|커피|빵집|찻집|분식|떡집|약국|슈퍼|미용실|옷가게|신발|휴대폰|과일|꽃집|서점|문구',
  so: 'HUDHEEL|KAFEE|ROOTI|SHAAH|HILIB|MACMACAAN|FARMASHI|DUKAAN|TIMO JARE|DHAR|KABO|TALEEFAN|KHUDAAR|HARDWARE|BUUGAAG|STATIONERY',
  am: 'ምግብ ቤት|ቡና|ዳቦ ቤት|ሻይ ቤት|ክትፎ|ኬክ|ፋርማሲ|ሱቅ|ፀጉር ቤት|ልብስ|ጫማ|ሞባይል|ፍራፍሬ|አበባ|መጽሐፍት|የጽህፈት መሳሪያ',
  mg: 'HOTELY|KAFE|MOFO|DITE|MASIKITA|MOFOMAMY|PHARMACIE|EPICERIE|COIFFURE|FRIPERIE|KIRARO|TÉLÉPHONES|HENA|QUINCAILLERIE|BOKY|PAPETERIE',
  ht: 'RESTORAN|KAFE|BOULANJRI|JI|FRITAY|KREM|FAMASI|MAKÈT|SALON KWAFI|RAD|SOULYE|TELEFÒN|VYANN|KENKAYRI|LIV|JWÈT',
};

// Kde se na cedulích běžně střídají dva jazyky: [první, druhý, každý kolikátý nápis je druhým].
const staty = {};
const skupina = (seznam, ...udaje) => { for (const s of seznam.split(' ')) staty[s] = udaje; };
skupina('CZE', 'cs'); skupina('SVK', 'sk'); skupina('POL', 'pl'); skupina('DEU AUT CHE LIE LUX', 'de');
skupina('GBR IRL IMN JEY GGY AUS NZL MLT GIB', 'en'); skupina('USA CAN BHS BMU VIR GUM', 'us');
skupina('FRA MCO BEL', 'fr'); skupina('ESP AND', 'es'); skupina('PRT', 'pt'); skupina('ITA SMR VAT', 'it'); skupina('NLD SUR ABW CUW', 'nl');
skupina('DNK FRO GRL', 'da'); skupina('SWE ALD', 'sv'); skupina('NOR SJM', 'no'); skupina('FIN', 'fi'); skupina('ISL', 'is');
skupina('EST', 'et'); skupina('LVA', 'lv'); skupina('LTU', 'lt'); skupina('HUN', 'hu'); skupina('ROU MDA', 'ro'); skupina('BGR', 'bg');
skupina('SRB', 'sr', 'hr', 3); skupina('HRV BIH MNE', 'hr'); skupina('SVN', 'sl'); skupina('MKD', 'mk'); skupina('ALB KOS', 'sq');
skupina('GRC CYP', 'el'); skupina('TUR CYN', 'tr'); skupina('AZE', 'az'); skupina('RUS', 'ru'); skupina('UKR', 'uk'); skupina('BLR', 'be', 'ru', 2);
skupina('KAZ KAB', 'kk', 'ru', 2); skupina('KGZ', 'ky', 'ru', 2); skupina('UZB', 'uz', 'ru', 4); skupina('TKM', 'tk'); skupina('TJK', 'tg', 'ru', 4);
skupina('MNG', 'mn'); skupina('GEO', 'ka', 'us', 5); skupina('ARM', 'hy', 'ru', 5);
skupina('SYR IRQ YEM EGY LBY SDN PSX PSE', 'ar', 'enZaliv', 5); skupina('SAU ARE QAT KWT BHR OMN JOR LBN', 'ar', 'enZaliv', 2);
skupina('MAR DZA TUN MRT SAH TCD DJI COM', 'ar', 'frAfrika', 2);
skupina('ISR', 'he', 'us', 5); skupina('IRN', 'fa'); skupina('AFG', 'fa'); skupina('PAK', 'ur', 'enIndie', 2); skupina('IND', 'hi', 'enIndie', 2);
skupina('BGD', 'bn', 'enIndie', 4); skupina('NPL', 'ne', 'enIndie', 3); skupina('LKA', 'si', 'enIndie', 3); skupina('BTN MDV', 'enIndie');
skupina('THA', 'th', 'us', 5); skupina('LAO', 'lo', 'us', 5); skupina('KHM', 'km', 'us', 4); skupina('MMR', 'my', 'us', 5); skupina('VNM', 'vi');
skupina('IDN', 'id'); skupina('MYS BRN', 'ms', 'zhTrad', 4); skupina('SGP', 'us', 'zh', 3); skupina('PHL', 'enFilipiny'); skupina('TLS', 'pt', 'id', 2);
skupina('CHN', 'zh'); skupina('TWN HKG MAC', 'zhTrad'); skupina('JPN', 'ja'); skupina('KOR PRK', 'ko');
skupina('ETH ERI', 'am', 'enAfrika', 3); skupina('SOM SOL', 'so'); skupina('KEN TZA', 'sw', 'enAfrika', 2);
skupina('UGA NGA GHA SLE LBR GMB ZAF NAM BWA ZWE ZMB MWI LSO SWZ SSD MUS SYC', 'enAfrika');
skupina('SEN MLI NER BFA CIV GIN TGO BEN CMR GAB COG COD CAF RWA BDI', 'frAfrika'); skupina('MDG', 'mg', 'frAfrika', 2);
skupina('AGO MOZ GNB CPV STP', 'pt'); skupina('GNQ', 'es');
skupina('MEX GTM BLZ HND SLV NIC CRI PAN CUB DOM PRI', 'esStredni'); skupina('COL VEN ECU PER BOL', 'esAndy'); skupina('ARG URY CHL PRY', 'esJih');
skupina('BRA', 'ptBrazilie'); skupina('HTI', 'ht', 'frAfrika', 2); skupina('GUY JAM TTO BRB LCA VCT GRD ATG DMA KNA PNG FJI SLB VUT WSM TON', 'enAfrika');
skupina('NCL PYF', 'fr');

// Některé země mluví v různých krajích různě. Hranice jsou jen přibližné.
const kraje = {
  CHE: ([lon, lat]) => lat < 46.47 && lon > 8.38 && lon < 9.2 ? ['it'] : lon < 7.15 || lat < 46.4 && lon < 7.5 ? ['fr'] : ['de'],
  BEL: ([lon, lat]) => lat > 50.92 || lat > 50.74 && lon < 5.7 && !(lon > 4.24 && lon < 4.5) ? ['nl'] : lon > 4.24 && lon < 4.5 && lat > 50.74 ? ['fr', 'nl', 2] : ['fr'],
  CAN: ([lon, lat]) => lon > -79.6 && lon < -57 && lat > 45 && !(lon < -74.4 && lat < 45.62) && !(lon > -67 && lat < 47.9) ? ['fr'] : ['us'],
  ITA: ([lon, lat]) => lat > 46.35 && lon > 10.4 && lon < 12.4 ? ['de', 'it', 2] : ['it'],
  CYP: ([, lat]) => lat > 35.19 ? ['tr'] : ['el'],
  CMR: ([lon, lat]) => lon < 10.4 && lat < 7 && lat > 4.1 && lon < 9.6 ? ['enAfrika'] : ['frAfrika'],
  LKA: ([, lat]) => lat > 8.9 ? ['ta', 'enIndie', 3] : ['si', 'enIndie', 3],
  PAK: () => ['ur', 'enIndie', 2],
  IND: ([lon, lat]) => {
    const kerala = lat < 12.75 && lon < (lat < 10.6 ? 77.1 : lat < 11.1 ? 76.8 : lat < 11.7 ? 76.35 : lat < 12.2 ? 75.75 : 75.25);
    const kraj = kerala ? 'ml' : lat < 13.5 && (lat < 11.75 || lon > 78.2 || lat < 12.85 && lon > 77.75) ? 'ta' :
      lat < 18.3 && lon > (lat < 16.7 ? 74.4 : 76.2) && lon < (lat < 13.9 ? 78.2 : 77.3) ? 'kn' : lat < 19.6 && lon > 77.3 && lon < 82.6 ? 'te' :
      lat < 22.3 && lon > 82 && lon < 87.4 ? 'enIndie' : lon < 74.4 && lat > 20.1 && lat < 24.6 ? 'gu' : lat > 29.6 && lat < 32.5 && lon < 76.7 ? 'pa' :
      lon > 87 && lat < 27 && lon < 90 || lon > 91 && lon < 92.3 && lat < 24.6 ? 'bn' : lon > 90 ? 'enIndie' : 'hi';
    return [kraj, 'enIndie', 2];
  },
};

// Šestnáct nápisů pro dané místo. Neznámá země dostane anglické.
export function napisyMista(stat, bod) {
  const [prvni, druhy, kazdy] = (bod && kraje[stat]?.(bod)) || staty[stat] || ['en'];
  const a = slova[prvni].split('|'), b = druhy && slova[druhy].split('|');
  return a.map((s, i) => b && i % kazdy === kazdy - 1 ? b[i] : s);
}
export const jazyky = Object.keys(slova);

// Čínské, japonské a korejské znaky se na svislé cedule píšou pod sebe, ostatní písma se otočí.
export const podSebe = s => /^[぀-ヿ㐀-鿿가-힯]+$/.test(s);

const M = 1024, R = 64;
// Atlas o jednom kanálu: nahoře 16 vodorovných nápisů ve dvou sloupcích, dole 16 svislých.
// Délky jsou v násobcích výšky písma, aby se text na ceduli neroztáhl.
export function atlasNapisu(stat, bod, platno = globalThis.document?.createElement?.('canvas')) {
  const delky = new Float32Array(32).fill(1), g = platno?.getContext?.('2d', { willReadFrequently: true });
  let body = new Uint8Array(M * M);
  if (g?.getImageData && g.measureText) {
    platno.width = platno.height = M;
    g.fillStyle = '#000'; g.fillRect(0, 0, M, M);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const pismo = velikost => { g.font = `700 ${velikost}px "Helvetica Neue", Arial, "Noto Sans", system-ui, sans-serif`; };
    // Indická a thajská písma mají znaménka nad i pod řádkem, proto menší výška.
    const zaklad = s => /[ऀ-෿฀-࿿က-႟ក-៿]/.test(s) ? 36 : /[؀-ۿ]/.test(s) ? 44 : /[⺀-鿿가-힯]/.test(s) ? 50 : 48;
    const slovo = (s, x, y, mez) => {
      let v = zaklad(s); pismo(v);
      let w = g.measureText(s).width;
      if (w > mez) { v *= mez / w; pismo(v); w = mez; }
      g.fillText(s, x, y + v * .05);
      return w;
    };
    napisyMista(stat, bod).forEach((s, i) => {
      delky[i] = (slovo(s, 256 + 512 * (i % 2), R * (i >> 1) + R / 2, 496) + 6) / R;
      const x = R * i + R / 2, y = 768;
      if (podSebe(s)) {
        const znaky = [...s], krok = Math.min(56, 496 / znaky.length);
        pismo(Math.min(50, krok * .92));
        znaky.forEach((znak, k) => {
          const Y = y + (k - (znaky.length - 1) / 2) * krok;
          // Dlouhá samohláska se ve svislém psaní kreslí svisle.
          if (znak === 'ー') { g.save(); g.translate(x, Y); g.rotate(Math.PI / 2); g.scale(1, -1); g.fillText(znak, 0, 0); g.restore(); }
          else g.fillText(znak, x, Y);
        });
        delky[16 + i] = (krok * znaky.length + 4) / R;
      } else {
        g.save(); g.translate(x, y); g.rotate(Math.PI / 2);
        delky[16 + i] = (slovo(s, 0, 0, 496) + 6) / R;
        g.restore();
      }
    });
    const data = g.getImageData(0, 0, M, M).data;
    for (let i = 0; i < body.length; i++) body[i] = data[4 * i];
    platno.width = platno.height = 1;
  }
  return { body, delky };
}

export function texturaNapisu(stat, bod) {
  const { body, delky } = atlasNapisu(stat, bod);
  const t = new DataTexture(body, M, M, RedFormat, UnsignedByteType);
  t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter;
  t.generateMipmaps = t.needsUpdate = true;
  return { textura: t, delky: Array.from({ length: 8 }, (_, i) => new Vector4(...delky.subarray(4 * i, 4 * i + 4))) };
}

// Bod q je od středu nápisu v násobcích výšky písma, x doprava a y nahoru.
export const kresbaNapisu = `
uniform sampler2D napisy;
uniform vec4 delkyNapisu[8];
float textVodorovny(int i, vec2 q, float uroven){
  if(abs(q.x)>delkyNapisu[i/4][i%4]*.5 || abs(q.y)>.5) return 0.;
  vec2 b=vec2(i%2==0 ? 256. : 768.,32.+64.*float(i/2))+vec2(q.x,-q.y)*64.;
  return textureLod(napisy,b/1024.,uroven).r;
}
float textSvisly(int i, vec2 q, float uroven){
  if(abs(q.y)>delkyNapisu[4+i/4][i%4]*.5 || abs(q.x)>.5) return 0.;
  vec2 b=vec2(32.+64.*float(i),768.)+vec2(q.x,-q.y)*64.;
  return textureLod(napisy,b/1024.,uroven).r;
}
`;
