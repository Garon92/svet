// Vodopády z atlasu (data/vodopady.json). Hrany, soutěsky a řeky jsou podle
// OpenStreetMap, výšky pádu podle atlasu. Body jsou v metrech od místa bod,
// x na východ, z na jih. Voda padá vpravo od směru, kterým je hrana zapsaná.
//
// stupne: hrana (nebo střed a směr pádu ve stupních), v = výška, dosah = kam až
//   mapa výšek útes rozmazala, sila = kolik vody teče, nahore a dole = m n. m.
// kanon: obrys soutěsky se svislými stěnami, koryto: osa a hloubka užší rokle.
// pohled: odkud se hráč dívá, bez něj vyhlídku najde hra sama.
const bod = (x, z, smer, sirka) => {
  const a = smer*Math.PI/180, c = -Math.cos(a)*sirka/2, s = Math.sin(a)*sirka/2;
  return [[x-c, z+s], [x+c, z-s]];
};

const podkova = [[-162,64],[-167,109],[-163,127],[-152,155],[-147,195],[-136,245],[-134,290],[-140,335],[-158,368],[-180,388],[-206,398],[-244,396],[-286,378],[-318,366],[-352,344],[-400,308],[-430,270],[-450,218]];
const americky = [[299,-570],[282,-557],[256,-541],[258,-520],[256,-497],[251,-468],[238,-440],[214,-411],[190,-398],[172,-382],[164,-362]];
const nevestin = [[147,-336],[129,-329]];

const vrch = [[-1000,-286],[-966,-291],[-914,-291],[-883,-303],[-845,-296],[-805,-262],[-777,-245],[-740,-253],[-706,-263],[-666,-261],[-626,-250],[-594,-221],[-567,-209],[-547,-175],[-504,-158],[-415,-148],[-373,-131],[-326,-114],[-292,-117],[-267,-133],[-217,-146],[-194,-167],[-163,-157],[-118,-141],[-73,-120],[-32,-107],[20,-99],[55,-86],[95,-83],[146,-73],[190,-65],[229,-54],[286,-52],[357,-52],[430,-32],[496,-14],[568,16],[610,38],[645,66]];

const jicen = [[246,-374],[239,-302],[235,-243],[226,-208],[233,-170],[250,-136],[281,-95],[297,-66],[304,-35],[303,8],[322,29],[346,37],[367,56],[391,92],[372,118],[361,133],[366,158],[362,187],[346,188],[332,172],[313,158],[292,163],[264,159],[240,157],[214,168],[210,145],[226,125],[215,103],[194,87],[180,66],[161,38],[152,3],[141,-39],[126,-59],[107,-62],[96,-88],[72,-70],[46,-64],[85,-97],[95,-128],[94,-146],[72,-174],[56,-178],[25,-184]];
const martin = [[-298,-619],[-335,-624],[-386,-629],[-443,-651],[-467,-664],[-501,-694],[-543,-732],[-577,-775],[-598,-796],[-616,-819],[-635,-849],[-651,-886],[-659,-904],[-665,-924],[-664,-948],[-670,-973],[-669,-992]];
const skryty = [[-158,-465],[-202,-477],[-233,-504],[-250,-532],[-274,-577]];

export const VODOPADY = [
  { nazev:'Angelův vodopád', bod:[-62.5361,5.9688], stupne:[{ p:bod(-150,45,66,16), v:807, dosah:330, sila:.62 }], odtok:420 },
  { nazev:'Tugela', bod:[28.8946,-28.7523], stupne:[{ p:bod(16,0,82,13), v:411, dosah:400, nahore:2958, dole:2555, sila:.58 }], odtok:420 },
  { nazev:'Gocta', bod:[-77.887,-6.0231], stupne:[{ p:bod(100,-300,172,12), v:231, dosah:170, sila:.6 }, { p:bod(0,-6,170,14), v:540, dosah:240, sila:.62 }], odtok:320 },
  { nazev:'Yosemitský vodopád', bod:[-119.5973,37.755], stupne:[{ p:bod(44,-222,186,18), v:436, dosah:190, sila:.75 }, { p:bod(17,400,158,16), v:98, dosah:80, sila:.75 }], odtok:420 },
  { nazev:'Sutherland Falls', bod:[167.7295,-44.8007], stupne:[{ p:bod(0,0,45,14), v:229, dosah:120, sila:.7 }, { p:bod(142,-167,45,14), v:248, dosah:70, sila:.7 }, { p:bod(198,-223,34,14), v:103, dosah:90, sila:.7 }], odtok:260,
    pohled:{ x:538, z:-564, vyska:610, k:[141,-168,665], hodina:9 } },
  { nazev:'Vodopád Gavarnie', bod:[-.0045,42.6933], stupne:[{ p:bod(0,0,312,12), v:281, dosah:200, sila:.6 }], odtok:420 },
  { nazev:'Krimmelské vodopády', bod:[12.1719,47.199], stupne:[{ p:bod(0,0,350,17), v:140, dosah:120, sila:.95 }, { p:bod(90,-668,318,17), v:100, dosah:90, sila:.95 }, { p:bod(-53,-957,338,17), v:140, dosah:130, sila:.95 }], odtok:420 },
  { nazev:'Wallamanův vodopád', bod:[145.8016,-18.5921], stupne:[{ p:bod(22,-26,40,15), v:268, dosah:120, nahore:520, dole:322, sila:.7 }],
    koryto:{ sklon:1.7, osa:[[70,-70,322,34],[104,-120,320,30],[95,-190,317,24],[52,-265,315,20],[25,-335,312,18]] } },
  { nazev:'Džók', bod:[74.8123,14.2293], stupne:[{ p:bod(-28,-6,262,120), v:253, dosah:210, sila:.8 }] },
  { nazev:'Kaieteur', bod:[-59.4807,5.1749], stupne:[{ p:[[72,-22],[53,-12],[28,-11],[5,-5],[-21,-3],[-58,-16],[-75,-23],[-88,-38]], v:226, dosah:150, nahore:415, dole:189, sila:1 }],
    koryto:{ sklon:1.35, osa:[[-5,-70,189,62],[60,-125,188,44],[110,-180,187,34],[136,-250,185,32],[138,-330,183,32],[130,-400,181,32],[130,-520,178,32]] },
    pohled:{ x:105, z:-330, vyska:412, k:[-8,-10,312], hodina:9.5 } },
  { nazev:'Multnomah Falls', bod:[-122.1152,45.576], stupne:[{ p:bod(6,27,340,8), v:165, dosah:64, nahore:200, dole:39, sila:.75 }, { p:bod(-74,-84,318,9), v:21, dosah:34, sila:.8 }], odtok:140 },
  { nazev:'Vøringsfossen', bod:[7.2509,60.4271], stupne:[{ p:bod(-2,-8,316,20), v:145, dosah:105, nahore:603, dole:470, sila:.9 }], odtok:160 },
  { nazev:'Mramorový vodopád', bod:[12.7152,42.5512], stupne:[{ p:bod(0,0,346,22), v:83, dosah:80, sila:.95 }, { p:bod(-52,-178,350,20), v:50, dosah:60, sila:.95 }], odtok:120 },
  { nazev:'Pančavský vodopád', bod:[15.5452,50.7611], stupne:[{ p:bod(0,0,80,7), v:148, dosah:170, sila:.5 }], odtok:260 },
  { nazev:'Viktoriiny vodopády', bod:[25.857,-17.9255], stupne:[{ p:vrch, v:102, nahore:886, dole:784, sila:.94 }],
    kanon:{ dole:784, nahore:886, sut:20, zatop:true, okraj:80,
      p:[[-1045,-275],...vrch,[677,90],[712,106],[713,122],[694,124],[665,112],[631,114],[579,119],[529,113],[491,104],[459,92],[401,65],[281,55],[247,57],[206,81],[183,104],[183,136],[192,158],[214,180],[205,205],[70,205],[85,172],[87,167],[75,132],[68,66],[72,41],[49,53],[26,48],[-35,32],[-66,25],[-163,-10],[-226,-21],[-327,-50],[-409,-66],[-453,-68],[-598,-110],[-712,-147],[-805,-173],[-901,-183],[-984,-192],[-1032,-229]] },
    pohled:{ x:330, z:300, vyska:985, k:[-120,-120,850], hodina:14.6 } },
  { nazev:'Kegon', bod:[139.502,36.738], stupne:[{ p:bod(2,0,100,10), v:97, dosah:90, nahore:1267, dole:1172, sila:.85 }],
    koryto:{ sklon:1.7, osa:[[24,6,1173,22],[80,18,1172,18],[140,42,1170,16],[205,55,1158,15],[250,30,1140,15]] } },
  { nazev:'Iguaçu', bod:[-54.4395,-25.6945], stupne:[{ p:jicen, v:78, nahore:178, dole:100, sila:1 }, { p:skryty, v:78, nahore:178, dole:100, sila:.8 }, { p:martin, v:78, nahore:178, dole:100, sila:.92 }],
    kanon:{ dole:100, nahore:178, sut:34, okraj:60,
      p:[...jicen,[28,-200],[4,-262],[-30,-330],[-85,-410],...skryty,...martin,[-653,-989],[-632,-995],[-609,-999],[-585,-981],[-550,-990],[-517,-1004],[-497,-987],[-463,-1009],[-423,-1022],[-366,-1019],[-329,-1034],[-296,-1056],[-250,-1067],[-226,-1097],[-223,-1160],[-262,-1290],[-296,-1420],[-315,-1570],[-330,-1720],[-400,-1960],[-470,-2140],[-363,-2115],[-311,-1944],[-270,-1803],[-256,-1660],[-250,-1490],[-222,-1391],[-199,-1301],[-161,-1161],[-128,-1009],[-121,-926],[-50,-751],[43,-589],[85,-506],[120,-458],[168,-420]] },
    pohled:{ x:-10, z:-560, vyska:212, k:[230,-20,140], hodina:10.4 } },
  { nazev:'Chuang-kuo-šu', bod:[105.6662,25.9924], stupne:[{ p:[[24,-44],[20,-27],[12,-15],[0,-2],[-6,18],[-10,38],[-16,46]], v:74, dosah:90, nahore:982, dole:908, sila:.95 }],
    koryto:{ sklon:1.6, osa:[[-45,2,908,34],[-92,16,908,28],[-128,42,908,24],[-152,88,907,22],[-165,134,907,22],[-168,196,906,22],[-190,250,906,20],[-190,326,905,20]] } },
  { nazev:'Skógafoss', bod:[-19.5113,63.5321], stupne:[{ p:bod(-1,1,212,26), v:60, dosah:96, sila:.95 }] },
  { nazev:'Seljalandsfoss', bod:[-19.9882,63.6155], stupne:[{ p:bod(2,0,290,14), v:60, dosah:62, sila:.72 }] },
  { nazev:'Niagarské vodopády', bod:[-79.0725,43.0805], stupne:[{ p:podkova, v:52, nahore:152, dole:100, sila:1 }, { p:nevestin, v:50, nahore:153, dole:103, sila:.8 }, { p:americky, v:49, nahore:154, dole:105, sila:.95 }],
    kanon:{ dole:100, nahore:152, sut:58, vsude:true,
      p:[...podkova,[-452,154],[-457,130],[-462,101],[-464,80],[-463,40],[-466,7],[-469,-28],[-462,-51],[-452,-71],[-445,-98],[-437,-135],[-426,-180],[-417,-205],[-407,-230],[-396,-285],[-385,-330],[-369,-369],[-349,-410],[-338,-456],[-315,-496],[-292,-531],[-280,-560],[-268,-597],[-234,-647],[-215,-700],[-201,-756],[-171,-808],[-131,-855],[-95,-903],[-49,-931],[17,-944],[69,-999],[108,-1070],[206,-1167],[329,-1266],[380,-1342],[455,-1535],[501,-1788],[577,-1971],[732,-2176],[835,-2489],[1000,-2489],[1090,-2132],[983,-2024],[947,-1928],[965,-1815],[908,-1700],[857,-1621],[849,-1553],[802,-1478],[794,-1380],[767,-1289],[707,-1196],[656,-1124],[612,-1020],[574,-976],[504,-940],[432,-872],[389,-812],[350,-746],[336,-699],[317,-666],[306,-641],[312,-621],[301,-590],...americky,...nevestin,[112,-314],[85,-288],[68,-264],[65,-243],[47,-202],[20,-171],[-2,-144],[-36,-94],[-67,-54],[-81,-33],[-92,-14],[-107,-3],[-139,10],[-168,20],[-172,33]] },
    pohled:{ x:-262, z:-70, vyska:190, k:[-285,330,128], hodina:15.2 } },
  { nazev:'Dettifoss', bod:[-16.3845,65.8144], stupne:[{ p:[[31,-82],[24,-62],[17,-36],[8,-12],[0,5],[-12,28],[-26,38],[-40,44]], v:45, dosah:46, nahore:297, dole:251, sila:1 }],
    koryto:{ sklon:2.1, osa:[[-36,-14,251,17],[-32,-60,250,24],[-28,-110,249,25],[-22,-180,247,22],[-16,-260,245,20],[-18,-340,244,21]] } },
  { nazev:'Murchisonovy vodopády', bod:[31.6859,2.2785], stupne:[{ p:bod(-30,16,240,16), v:43, dosah:150, nahore:662, dole:624, sila:1 }, { p:bod(-300,-60,215,22), v:40, dosah:120, sila:.8 }],
    koryto:{ sklon:1.5, osa:[[-66,40,624,14],[-110,66,623,18],[-165,98,622,24],[-240,130,620,30]] },
    pohled:{ x:-150, z:100, vyska:682, k:[-30,16,648], hodina:15.5 } },
  { nazev:'Tisissat', bod:[37.5877,11.4908], stupne:[{ p:[[4,150],[-9,125],[-16,99],[-8,75],[12,63],[28,48],[18,32],[1,8],[-2,-16],[-6,-46],[-4,-70],[4,-120]], v:38, dosah:70, nahore:1634, dole:1602, sila:.88 }],
    pohled:{ x:215, z:-120, vyska:1648, k:[10,26,1620], hodina:9 } },
  { nazev:'Gullfoss', bod:[-20.1217,64.3266], stupne:[{ p:[[36,-112],[62,-79],[114,-84],[147,-84],[168,-104],[206,-110]], v:11, dosah:36, nahore:183, dole:172, sila:1 }, { p:[[6,-34],[1,-12],[-4,9],[-5,28],[-6,46]], v:22, dosah:24, nahore:171, dole:149, sila:1 }],
    koryto:{ sklon:3.2, osa:[[-14,-26,149,6],[-20,10,149,7],[-27,46,149,8],[-42,100,148,9],[-62,170,148,10],[-88,260,147,11],[-140,360,146,12],[-250,520,145,13]] } },
  { nazev:'Ban Gioc', bod:[106.7232,22.8559], stupne:[{ p:[[-40,40],[-32,14],[-26,1],[2,-18],[18,-36],[33,-39],[48,-26],[62,-54]], v:14, dosah:26, nahore:382, dole:368, sila:.95 }, { p:[[-14,62],[-13,46],[-6,21],[17,7],[54,-8],[71,-20],[88,-26]], v:13, dosah:52, nahore:368, dole:357, sila:.95 }],
    pohled:{ x:150, z:165, vyska:388, k:[22,4,368], hodina:9.5 } },
  { nazev:'Rýnské vodopády', bod:[8.6162,47.6774], stupne:[{ p:[[4,-112],[8,-84],[6,-68],[16,-52],[8,-38],[-2,-22],[-6,3],[-8,32],[-26,58]], v:20, dosah:40, nahore:387, dole:371, sila:1 }] },
  { nazev:'Mumlavský vodopád', bod:[15.4532,50.7706], stupne:[{ p:bod(0,0,276,11), v:10, dosah:46, sila:.9 }], odtok:60 },
  { nazev:'Rešovské vodopády', bod:[17.2092,49.8818], stupne:[{ p:bod(0,2,135,6), v:8, dosah:40, sila:.8 }], odtok:90 },
  { nazev:'Vodopády Bílé Opavy', bod:[17.2587,50.0781], stupne:[{ p:bod(0,0,62,5), v:8, dosah:36, sila:.8 }], odtok:120 },
];

// Věty z atlasu. Shodu s data/vodopady.json hlídá test.
export const POPISY = {
  'Angelův vodopád': 'Nejvyšší vodopád na světě – voda padá skoro kilometr, takže se cestou rozpráší na mlhu.',
  'Tugela': 'Druhý nejvyšší vodopád světa – padá v pěti stupních z Dračích hor.',
  'Gocta': 'Padá ve dvou stupních v peruánském pralese. Místní ho znali odedávna, svět se o něm dozvěděl až v roce 2006.',
  'Yosemitský vodopád': 'Jeden z nejvyšších vodopádů Severní Ameriky, padá ze žulových skal v Yosemitském národním parku.',
  'Sutherland Falls': 'Jeden z nejvyšších vodopádů Nového Zélandu, padá ve třech stupních v horách u Milford Sound.',
  'Vodopád Gavarnie': 'Nejvyšší vodopád evropské části Francie, padá ve skalním kotli v Pyrenejích.',
  'Krimmelské vodopády': 'Nejvyšší vodopády Rakouska, padají ve třech stupních v Alpách.',
  'Wallamanův vodopád': 'Nejvyšší vodopád Austrálie, který padá v jednom kuse.',
  'Džók': 'Jeden z nejvyšších vodopádů Indie – nejmohutnější je v době monzunových dešťů.',
  'Kaieteur': 'Jeden z nejmohutnějších vodopádů světa – velká řeka tu padá z jednoho stupně uprostřed pralesa.',
  'Multnomah Falls': 'Padá ve dvou stupních a mezi nimi vede kamenný most.',
  'Vøringsfossen': 'Nejznámější vodopád Norska – padá do hlubokého kaňonu.',
  'Mramorový vodopád': 'Umělý vodopád, který postavili už staří Římané. Vodu dnes pouštějí jen v určitých hodinách.',
  'Pančavský vodopád': 'Nejvyšší vodopád Česka – v Krkonoších padá do Labského dolu.',
  'Viktoriiny vodopády': 'Místní mu říkají „Kouř, který hřmí“ – oblak vodní tříště je vidět na desítky kilometrů.',
  'Kegon': 'Jeden ze tří nejkrásnějších vodopádů Japonska.',
  'Iguaçu': 'Soustava asi 275 vodopádů na hranici Argentiny a Brazílie.',
  'Chuang-kuo-šu': 'Jeden z největších vodopádů Číny – za vodní stěnou vede jeskyně Vodní opona.',
  'Skógafoss': 'Za slunečných dní je ve vodní tříšti vidět duha.',
  'Seljalandsfoss': 'Za vodopádem vede stezka – dá se projít až za padající vodu.',
  'Niagarské vodopády': 'Tři vodopády na hranici Kanady a USA, kam se jezdí dívat lidé z celého světa.',
  'Dettifoss': 'Nejmohutnější vodopád Evropy – burácí uprostřed islandských skal.',
  'Murchisonovy vodopády': 'Řeka Nil se tu prodírá skalní průrvou širokou jen asi 7 metrů.',
  'Tisissat': 'Vodopád na Modrém Nilu – v místní řeči se jmenuje „Kouřící voda“.',
  'Gullfoss': 'Zlatý vodopád padá ve dvou stupních do úzké soutěsky.',
  'Ban Gioc': 'Široký vodopád na hranici Vietnamu a Číny.',
  'Rýnské vodopády': 'Největší vodopád střední Evropy – Rýn tu padá přes skalní stupeň v celé své šíři.',
  'Mumlavský vodopád': 'Vodopád v Krkonoších u Harrachova – voda tu v žulovém korytě vymlela obří hrnce.',
  'Rešovské vodopády': 'Kaskády na říčce Huntavě v Nízkém Jeseníku.',
  'Vodopády Bílé Opavy': 'Kaskády v Jeseníkách pod Pradědem – kolem nich vede stezka po lávkách a schodech.',
};
