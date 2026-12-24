// Krátké vysvětlení na kartě svatyně. Podle stavitele, u mešity podle kraje.
const mesity = {
  osman: 'Turecké mešity poznáš podle velké šedé kopule a tenkých minaretů se špičkou.',
  egypt: 'V Egyptě a na Blízkém východě se zdi mešit často zdobí pruhy světlého a tmavého kamene.',
  maghreb: 'V Maroku a okolí je minaret hranatý jako věž a zdobí ho barevné kachle.',
  zaliv: 'U Perského zálivu bývají mešity světlé, protože bílá barva odráží sluneční žár.',
  jemen: 'V Jemenu zdobí cihlové minarety bílé vzory.',
  persie: 'V Íránu a Střední Asii pokrývají portál a kopuli modré kachle.',
  mughal: 'V Indii a Pákistánu mívají mešity tři baňaté kopule vedle sebe.',
  nusantara: 'V Indonésii a Malajsii mají starší mešity místo kopule několik střech nad sebou.',
  afrika: 'Menší mešity v Africe jsou často bílé se zelenými okraji. Zelená je barva islámu.',
  sahel: 'Tahle mešita je z hlíny. Trámky trčící ze zdí slouží jako lešení při opravách po deštích.',
};
const ostatni = {
  gurudvara: 'Do chrámu sikhů smí každý. V jeho kuchyni dostane najíst zdarma, kdo přijde.',
  pagoda: 'Pagoda je věž buddhistického chrámu. Počet střech nebo pater bývá skoro vždy lichý.',
  tensu: 'Hlavní věž japonského hradu stojí na šikmé kamenné podezdívce. Bílá omítka chránila dřevo uvnitř před ohněm.',
  jagura: 'Věže jagura hlídaly japonské hrady. Z malých oken stříleli obránci z luků.',
  sinto: 'Do šintoistické svatyně se vchází bránou torii. Ta odděluje obyčejný svět od posvátného místa.',
  japonsko: 'Velká střecha japonského chrámu chrání dřevěné stěny před deštěm. Před chrámem stojí kamenné lucerny.',
  cina: 'Zahnuté rohy střechy patří k čínským chrámům. Před vchodem se v nádobě pálí vonné tyčinky.',
  korea: 'Okapy korejských chrámů bývají malované zelenou, modrou a červenou barvou.',
  vietnam: 'Vietnamské svatyně mají těžkou taškovou střechu s konci zahnutými vzhůru.',
  vat: 'Střechy chrámů v jihovýchodní Asii leží stupňovitě nad sebou a na špičkách mají zlaté rohy.',
  stupa: 'Stúpa je plná uvnitř, dovnitř se nevchází. Lidé kolem ní chodí dokola po směru hodinových ručiček.',
  nagara: 'Vysoká věž hinduistického chrámu stojí nad nejposvátnějším místem uvnitř.',
  dravida: 'Věž nad bránou jihoindického chrámu je plná barevných soch bohů, lidí a zvířat.',
  candi: 'Čandi jsou staré kamenné chrámy na ostrově Jáva. Kameny drží pohromadě bez malty.',
  bagan: 'V Baganu stojí přes dva tisíce cihlových chrámů a stúp. Většinu postavili lidé před 700 až 1 000 lety.',
  prasat: 'Khmerské věže připomínají zavřené lotosové poupě.',
  gopura: 'Gopuram je věž nad branou chrámu. Pokrývají ji řady barevných soch.',
  kerala: 'V deštivé Kérale mají chrámy strmé taškové střechy, aby voda rychle stekla.',
  nepal: 'Chrámy v Nepálu mají několik střech nad sebou. Podpírají je šikmé vyřezávané trámy.',
  tibet: 'Zdi himálajských klášterů se směrem nahoru zužují. Nahoře mají tmavě červený pás.',
  bali: 'Počet střech balijské věže meru bývá lichý: tři, pět, sedm, nejvíc jedenáct.',
  cejlon: 'Chrámy na Srí Lance mají bílé zdi a taškové střechy ve dvou patrech.',
};
export const oSvatyni = ({ stavitel, kraj, palac, brana, chodba, modlitebna }) => modlitebna ? 'V mešitě se modlí muslimové. Starší mešity v Číně mají zahnuté střechy jako tamní chrámy.' :
  stavitel === 'mesita' ? 'V mešitě se modlí muslimové. ' + (mesity[kraj] || '') :
  brana ? 'Brána odděluje areál od okolního světa. Velké chrámy a paláce jich mívají několik za sebou.' :
  chodba && stavitel !== 'jagura' ? 'Krytá chodba vede kolem nádvoří. Dá se jí projít suchou nohou i za deště.' :
  palac ? 'V paláci žil panovník se svým dvorem. Síně, chodby a nádvoří tvořily skoro celé město.' : ostatni[stavitel] || 'Tady se lidé scházejí k modlitbě.';
// Co z toho víme z mapy a co hra jen odhadla
export const puvodSvatyne = ({ clen, palac }) => (clen ? 'Polohu a půdorys známe z mapy. Že stavba patří k areálu, odhadla hra podle cest a domů kolem. ' :
  palac ? 'Polohu, půdorys a to, že jde o palác, známe z mapy. ' : 'Polohu, půdorys a víru známe z mapy. ') + 'Tvar a barvy odhadla hra podle toho, jak se podobné stavby v téhle části světa stavějí.';
