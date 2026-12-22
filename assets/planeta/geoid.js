// Podrobný výškopis severu (ArcticDEM) měří od elipsoidu, ne od hladiny moře.
// Moře v něm leží o výšku geoidu jinde, v Helsinkách o 18 a na Islandu o 66 metrů
// výš, takže by celé pobřeží stálo na útesu. Zdroj výšek v dlaždici prohlížeč
// nezjistí. Prozradí ho až moře, břeh nebo přehledová mapa z jiného podkladu.

// EGM96, řádky od 84 do 52° severní šířky po 1°, sloupce od -180° po 2°.
// Znak je násobek 1,4 metru, zpětné lomítko je vynechané.
const POLE = [
  'OPPPPPPPQQQQQQQQQQQQQQQQQQQQRRRRRSSSTTTTTUUUUVVVVWWXXYYYZZZZ[[]]]^^^^^^^^________________``____^^^^^^]]]][[[ZZYYYXXXWWVVVUUUTTTSSSSRRRRRRRRRRRRRRRRRRRQQPPPPPOOOPQQQPPPPOOONNOOOOOOO',
  'OOOONNOOOOOOOOOOOOOOONNOOOOOOPPPPPPQQQQRRSSTUVVVWWXXXXYYYYYYYYZZZZ[]]^_``aaaaaa`````_``aaa`````_____^^^]][[ZZYYXXXWVVVVVVVUTTSSSRRQQPPPPPPPPPPPPPPPPPPPOOOOOONNNOPPPONNNNNNNNNNNNNNN',
  'NNNNNNNNNNNNNNNMMMMMMMMMMMNNNNNNNNNNOOPQRSSSTTUUVWXYZZZYYXWWVWWXXYZ[^`abbcccba`___abcbbaaabbbbbcbba`__^][[[ZZYYYZYXXWWWWVVTSSSSRRQQQQPPQQPONNNNNNNNNNNNNMMMMMMMMNONMMMMMMMMMMMMMMNNN',
  'NNNMMMMMMMLLLLLLLLLLLLLLLLKKKKKLLMNNOOOOOPQRSSSTVWWWWYYWUSSUWXZ[]^_`abdeeeeeedcbbbbbbcdcbbccccccbbbba```_^^][ZYYXXWWVVUUTTSRQQPPPPOONNNNNOOOONNMLKKLLLLLLMLLLKLLMMMLLLLLLLLLLLMMMMMN',
  'NNNMMMMMLLKKKKKKKKJJJJJJIIIIIJKLMNNNMMLLMNOQSSQQQSUVUSQPQRTVXZ]^_`abcddeffgfedccccbbccdedddeeeeeedcbaa`_^]][ZYXWWVUUTSSSRQPPONNNNMMLLLLLLLMMMMMLKKJJJKKKKKKJJJKKKLMMMMMLLLKKKKLLLLMN',
  'MNNMMMMMMMLKJJIJJIIIHHHHHHHHHIJKKKJJJJKLKLLMOPONPQSSQPPRTVXZ[^_``abccdeeffffdca``abbbcegfeffgghgfeedb`_^][ZYXWVVUUTSRQQPPONMMMLLLLKKKKJJJJJJJKKLLKJIIIIIIIJJJJJKLMMMMMMMMNMLLLKKLLMM',
  'MMMMMMNNMMLKKJIIIHHGGGGGGGHIIIIIIIIHHHHHHIJJJJKNPQRRQRTVXZ[^_`aabbbcddeefghhgecaabbbefghhgghiihhgdcbaa_][ZYXWVUTTSRQPPOONMMLKKJJJJIIHHHHHHHGGIIJJJJJJIIIJJJKLLMMLLLLLMMMMMMMMNNMMMLM',
  'MLLLKLMMMLKKJJIIIHHGGFFFGGIIHGGGFFEEFFFFFGIIIJLNPPQRRRSUWY[]]^_`abbcdefghijkjifbcdcehijjiijjjiihgfdba`_^]ZYWVUUSSRQPOONMMLLLKJIIIHHHGGGGGFFFFGHHHHIJIJKKKKKLLLKKLLLLLLMMMMMMNMNNMMMM',
  'LLKKKLLLKJJJJIIIHHGGFFEFGGGFFFEEEEDDDDDEFGGHIJJJLMNQSUUVWWXYZ[^`abccdeghijkmmkhggghjjllkjjkkjjjihigcb`_^]ZYXVUTSRQPONNMLLLKJIIHGGFFGFFFFFFFEEFFGHHIIIIIJJJKKKKKKLKLLLMMMMMMMMMMMMMLL',
  'LLLMMMLKKJJIHHHHHHHFFEEEFHHEDCCCCCBBAAABCEEFGHJLNPOPTVWXYXXWYZ]_accdefggijklmlnmlllmmmmmllkkkkjiiiheba_][ZYXVUSRQPONMLLMKJIHHHGGGFFFFFFFFEEDDEDEFGGGGHHIIIIJJJJKKKKLLLLLLLLLLLMMLLLL',
  'LLLLLMMLKKIGGGGGGHGFEEDDEGGEDDCBA@@????@ABCDDDEEGHJMQTUVWXZYXZ]_bcdefgghjlmnnnnnoppoonnnnnmlllljihgeb`^[ZYXWVTSRQPONMLLKJIHHHGGFFEEEDDDDDDDCCCDCDDEEFFGGHHHIIIJJJJKKKLLMMLLLLLLLLLLL',
  'LLKKKKKKKKKJHGFEEFFEEEEEEFEDDEDBA?>===<>?@ACCCCCEGILNRTUUVY]YZ[_bdffgijkmnoonpopqrqppppppooonmlkjigdb`][YXWVUTRQPONMLLLJIHHGGFFFEEDDDCCCCCBBCBBBCDDDEEEFFFGGHIIIJJKKKKLLMLLLLLLLLLLL',
  'MLKKKKKKKKKKJIHFEEEEEFFFGGDDDDCB@?=<;;;;=>>???ABCEFHKLPRSUWZ^^^`cefghikmnopqpsrrssrsrrrrqqponmkjiigeb_][YXWVUTRQPPNMMLJIIHGGFFEEEDCCCBBBAAABBAACDDDDDEEFFFFGGHIIIJJKKKLLLLMLMMMMLMMM',
  'MLLLLLLKKKJJJJIHHIIGFGHIHFDBBA@@??>:9999:;<=<<=>?ABEHKMMPSVY]_```ceghjlnoqrsrsrtutuuuttrrqpomlkjihgda`^[ZXWVUTRQQPNMLLKJHGFFEEDDDDCBBAAAA@AABBBCDEDDDDEFFFEFGHHIJJJKLLLLLLMMNMMMMMMM',
  'MLLKLLLKKKJKKKKJJJJJIHHGFEDCBA@>>><977677789999:<<>@CHKMNPUX[^``_aegikmoqstutuuuwvvvutsqqponmlkjihfda`^^[YXVUTSRQPNMLKJJIGFFEDDDCCBAAAABBBAA@@ACDDCCCDEEDDEGGHIJKJKKLMMMMMMNNNNNNNMM',
  'NMLLKLLLLMNMMMMMNPPOMJHGGFEEEDB@><<8654544557778::;<?CFJKNTWZ^_]]`dgikmprsuvxwvvwwwwvusqpoonmljihgecba_^[ZXWUTTRQPONMKJIHGGFEDCCBBAA@@A@@@A@??@@ABBBCCDCAAFGGHIKKKLLMNMMNNNOOPOONOON',
  'ONMLLKKLLNNNPQPRRQQPNMKIIHGFEDB?>:86543222335656889:<?CGKMRUY]^^`cfikmnqttuvvwvwxyxwvtsqpponmkiiifabb`^[ZXXXWVTSRRPNMKKJIGFGFCAAAA@@@@?>??????@??@@ABCCB@AFGHHILLLLMNNNNOOOOPPQPOPOO',
  'ONMLMMLMMNOOPQQRQPPPPNNKJHGFDB@?=;975421111345456788:<?DIOPSXZ^_adhkmnortuuvwwxyzyyxvutrqponljjigcbba_[ZXXWWXVUTSQPOMLKJHFGGECA@@@????>=======>>>?@AABBBACGGHIJKMMOMNOOOOPPPQQQQPOPO',
  'ONNMNNNNOOPPPQRRRRQQQPOLJGFEB@?>><:854210/01123345678;>AEKPQWZ]`bdhknnooruuwwxz{{{{yxvtrqqpnlkjhgdcb`]ZXXXWXWVUTSQPOMLKIGGHECA@???>>>=<;;;;;;;<=>?@@@@AA@CGHHJKLNNOQPNPPPQQRRRRQPOOO',
  'NNNNNNNPPPQQRRRSSTTSSRQPOLIDCA?=<;975310.../001133468:>AEGLOWX[``cimonlosttvwz{{||{zywusrqpnlkiigdba^ZXXWXWWWVTSQPPPNKKIJHECBA?>===<=;:;:999:9;;<=>?>>???AFHIKLMNOPRRPQQQRRRSSRQPPON',
  'NNNNOOOOPQRRRSTUVUTTSRQONMKGDB?=;:86431.,,,-../0123469=BEIJPUWZ^`cimpnmqrstvxz{{|{zyywurqqpmkkjifcb`]YWXXXVVVUUSRQQONLKIJGDCB@?=<<<;;:99:87767889;<=<=>?@ACDGKMOPPQRSRRRSTTSSSRQQPNN',
  'NNNOOPPPQSSSSTVVWWWTSRPOMLKIEB@=:876420.,+++++,-.01357:@CGJPSUX[`cinpmopqsuwyz{zyyxxxwvtqponllkjgdb^YXXXXWVUUTTSSQROMLKIIECCA?=<;;:::9888766566679:;;=>@ABCDFGINQQRSSSSTTUTSSSRRQPOO',
  'NNOOOPQQRSSTTVSSXWXWTSQONLKIFB@=:765320-,+))))+,-/1479:<?DJORTX[^bglompprtvxz{zzyxwwwvvtqopnmlmjfda]ZXXXXXWVUTSSRQQOLKJIIECB?=<;:987788766655566689:;=<ACDFHJKMPRSTTTUUUUTTTSSRSROMO',
  'NNOPPQRSSTUUUUSQUWXVWSQONLJIEB@<:764320.,+)(()*+,.0258:;=AIMQSVZ^adgmnoprtwyzzzyxwwvvvutqponlmlieca]ZXYWVWVVTTSSRRPOMLIHIEC@>=;:88666655654334566888:=?BDFHJLMORSTUUUVVWVTUUSSSRQMKK',
  'KNOPQRRSTUVUVURUUTSSSSQOMKIHDB@>;865420.-+*(()**,--0479:=BHLNRUY]`chknopsuxzzyyxwwwwutttrpnmlllifb_[XYYWVVVWUSSSSQPONLJIHDB@><:976544433452233456777;=?CEHIKNOPRTTUUUWWWVUUUTSQQJJJK',
  'KNPPQRSTUVVVVUSSTQPPPPOOLKIGCA?==:753320.,*(()))*+,/2578<@FJOPTX]`dgkmoqsvyzyyxwwwvvttttrpnmllkieb`]YXYXWVVWVUTTRQPONLJIHDA?=;976543322123221244577;=>@CFIKMOQRSUTTUVWWWWVWWUROPLKKK',
  'LLNPRSSTUVVVVTSUROPOMMNLMKIGEB@><:8654310-,*))())*,.1367;@DFMPSW[_cgjloqtwyyyxxxxwwwttutronmkjigeca^ZYYYXVVVUUTSRQPOMKIHHC@><:976432121001///13346:<?@BEHLNPRRSUUTUVVWWWWXXWTRPPMLLL',
  'LMMOSSTUUVUVTUVSPQPOMKLLLJHGEBA?=;9766431/-+*)())*,-/257:?CEJOSVZ_cfjmoruxxxxxxxxwwwttvtrpnmkjiggdb_[[ZZXXVVTUTRQQPNKIGGFB?=;97653321100//../12238:<?BDEHLOQSSUVUUVWXXWWYZYXSRQOMLLL',
  'LMMMNRTUVVWUTUPPQQPNLKHKIIFFDB@?=<:8665421/-+*)))*,-/2579?BDGOQUY^bfjlorvxxwxwxyxxxusuvtspmlkjihfec`^][ZYXWWVUSQQPOMKHFFEB><;975432211000//..023479;>CEFJLORTUUVUVWXXYXXZ]ZUPRQOMLKK',
  'KMNOPRTUWWWUSRSSQPNMKJGHHFEDCB@?><:9876542/.-+*)+++,/258;?@BEJQVX^bfilosvwwwxxwwwxvutuutspmkjiiigeca_^^]ZYWWVUSQPONLKHEDDA><:864321110200000./23469<?BDGJMORUUUVVVVWXYYYZ^[UJQQNMKLN',
  'OLNOPRTXWQQQRSSSQOMKIHGEEDDCBAA@>=;:9986521/.-+*++,-/258;=>ADJOUX]aeiloruwwwwxwwxwvuvvutrqmjjhhhhfdaa`_^[YWWUSRQPOMKJGDDB?=:876420////01//11//2345:<?BEGJNPRTVWWXVWVXXYZ[^ZNNMLNMMML',
  'OLMNQTUNKNQSSSRPOMLJHFECDCBCBAAA?=;;;:976321/.,++++-/358:=?AFKPTX[`dhknqtvwwwxwwwwvxwvutspmljjiiigdbba`^[YXWUSQPONLJIGCCA>;:87531//...//.//01002369<?BEHKNPSUXWXXXWVXXYZ]]WIQQLKNNLL',
  'NNPPOLIMQSSSRQPONLJHFECBAAABBA@@B>==<;;:64431/--,,,-/257;>?BEJNTW[_cfjnpsuwxxxxxxuuxwvtsromlkkllkihecb``][ZXUSRPOLJHFDAB?<9986520/.-,-./.-./10//369<?CFKNPRTVXXYYXXWXYY[]]LMQQOLGLOO',
];

export function geoid(lon, lat) {
  const y = 84-lat, x = (lon+180)/2;
  if(!(y>=0 && y<=32)) return 0;
  const j = Math.min(31,Math.floor(y)), i = Math.floor(x), u = x-i, v = y-j;
  const bod = (r,s) => { const c = POLE[r].charCodeAt(s%180); return (c>92 ? c-41 : c-40)*1.4-49; };
  return (1-v)*((1-u)*bod(j,i)+u*bod(j,i+1))+v*((1-u)*bod(j+1,i)+u*bod(j+1,i+1));
}

const voda = t => t>=80 && t<=83;
const q = (a,r) => a[Math.floor((a.length-1)*r)];
const serad = a => a.sort((x,y) => x-y);

// Projde místa, kde se výřez překrývá s podrobnější přehledovou mapou.
function prekryv({ heights:h, size:n, step, predhuri }, f) {
  if(predhuri?.krok!==64) return;
  const stred = (predhuri.n-1)/2;
  for(let j=-19;j<=19;j++) for(let i=-19;i<=19;i++) f((h.length-1)/2+(i+j*n)*64/step,predhuri.pole[i+stred+(j+stred)*predhuri.n]);
}

// Hladina je i ve výškopisu rovná. Nejužší okno s třetinou hodnot ji najde
// i vedle mořského dna z jiného podkladu.
function hladinaMore(pole) {
  if(pole.length<40) return;
  const a = Float32Array.from(pole).sort(), k = Math.floor(a.length*.3);
  let i = 0;
  for(let j=1;j+k<a.length;j++) if(a[j+k]-a[j]<a[i+k]-a[i]) i = j;
  if(a[i+k]-a[i]<1.6) return a[i+(k>>1)];
}

// O kolik je souš výřezu posunutá, nula znamená správný výškopis.
function posunSouse(data, geo) {
  const { origin:[lon,lat], size:n, heights:h, cover } = data;
  const velky = Math.abs(geo), more = [], breh = [];
  for(let k=0;k<h.length;k++) {
    if(cover[k]===81) more.push(h[k]);
    else if(!voda(cover[k]) && (k%n<n-1 && cover[k+1]===81 || k%n && cover[k-1]===81 || cover[k+n]===81 || cover[k-n]===81)) breh.push(h[k]);
  }
  const hladina = hladinaMore(more);
  if(Math.abs(hladina-geo)<Math.min(Math.max(4,.35*velky),.5*velky)) return hladina;
  if(velky<8) return 0;
  // Moře bývá doplněné mořským dnem odjinud. Nízký břeh pak leží u geoidu.
  const uGeoidu = serad(breh.filter(v => v>geo-3.5 && v<geo+5)), uNuly = breh.filter(v => v>-3 && v<5).length;
  let posun = breh.length>=40 && uGeoidu.length>.22*breh.length && uGeoidu.length>uNuly;
  // Přehledová mapa pochází z podkladů měřených od moře.
  if(!posun) {
    const rozdily = [];
    prekryv(data,(k,v) => { if(!voda(cover[k]) && (geo<0 || h[k]>geo-3)) rozdily.push(h[k]-v); });
    serad(rozdily);
    posun = rozdily.length>=60 && Math.abs(q(rozdily,.5)-geo)<.35*velky && q(rozdily,.75)-q(rozdily,.25)<.9*velky;
    // Ve vnitrozemí bez schodu stačí snížit celou krajinu, nejníž k hladině moře.
    if(posun && geo>0 && !breh.length && !schod(h,n,geo)) return Math.min(geo,q(Float32Array.from(h).sort(),.01)-.5);
  }
  // Pro Grónsko, Špicberky a sibiřské ostrovy jiný podrobný výškopis není.
  posun ||= breh.length && (lat>72 && lon>0 || lon>(lat>76 ? -73 : -58) && lon<-11 && !(lon>-26 && lat<67.6));
  return !posun ? 0 : uGeoidu.length<40 ? geo : q(uGeoidu,.15)-.8;
}

// Vede výřezem dlouhá hrana mezi posunutým a správným výškopisem?
function schod(h,n,geo) {
  let kroky = 0;
  for(let k=0;k<h.length;k++) if(h[k]<geo-3) for(const s of [k%n>4 ? k-5 : -1,k%n<n-5 ? k+5 : -1,k-5*n,k+5*n]) if(h[s]-h[k]>.6*geo) kroky++;
  return kroky>300;
}

// Dlaždice někdy skládá posunutý výškopis se správným. Hranu mezi nimi prozradí
// schod vysoký jako geoid, proto krajinu rozdělíme na souvislé díly bez schodů.
function posunDily({ size:n, heights:h, cover }, posun) {
  const dolu = posun>0, skok = .3*Math.abs(posun);
  // Nad geoidem posunutá souš neleží níž než moře. Pod geoidem naopak žádná
  // správně změřená souš neklesne pod nulu.
  const mez = dolu ? posun-3 : -1.5;
  const dil = new Uint8Array(h.length), cislo = new Int32Array(h.length), fronta = new Int32Array(h.length);
  const nejmin = h.slice(), nejvic = h.slice(), a = h.slice(), b = h.slice();
  for(const krok of [1,n]) {
    for(let k=0;k<h.length;k++) for(let d=-2;d<=2;d++) {
      const s = k+d*krok;
      if(krok===1 ? s<k-k%n || s>=k-k%n+n : s<0 || s>=h.length) continue;
      if(a[s]<nejmin[k]) nejmin[k] = a[s];
      if(b[s]>nejvic[k]) nejvic[k] = b[s];
    }
    a.set(nejmin); b.set(nejvic);
  }
  const sousede = (k,d=1) => [k%n>=d ? k-d : -1,k%n<n-d ? k+d : -1,k-d*n,k+d*n<h.length ? k+d*n : -1];
  // Přes řeku díly nespojíme, její hladina bývá v obou podkladech podobná.
  const prikry = k => voda(cover[k]) || nejvic[k]-nejmin[k]>skok;
  // 1 správná výška, 2 posunutá, 3 malý díl, 4 rozhodne sousedství
  for(let i=0;i<h.length;i++) {
    if(dil[i] || prikry(i)) continue;
    let konec = 0, nizko = 0;
    fronta[konec++] = i; dil[i] = 4;
    for(let j=0;j<konec;j++) {
      if(h[fronta[j]]<mez) nizko++;
      cislo[fronta[j]] = i;
      for(const s of sousede(fronta[j])) if(s>=0 && !dil[s] && !prikry(s)) { dil[s] = 4; fronta[konec++] = s; }
    }
    const druh = konec<300 ? 3 : dolu ? (nizko>.18*konec ? 1 : 2) : nizko>.02*konec ? 2 : 4;
    for(let j=0;j<konec;j++) dil[fronta[j]] = druh;
  }
  if(!dolu) {
    const schody = new Map();
    for(let k=0;k<h.length;k++) if(dil[k]===4) {
      if(!schody.has(cislo[k])) schody.set(cislo[k],[]);
      for(const s of sousede(k,10)) if(s>=0 && (dil[s]===2 || cover[s]===81 && h[s]<mez)) schody.get(cislo[k]).push(h[k]-h[s]);
    }
    for(const v of schody.values()) serad(v);
    for(let k=0;k<h.length;k++) if(dil[k]===4) {
      const v = schody.get(cislo[k]);
      dil[k] = v.length>40 && q(v,.5)>-.6*posun ? 1 : 2;
    }
  }
  // Příkrá místa, řeky a malé díly se přidají k sousedovi, na kterého lépe navážou.
  const cil = h.slice(), pridano = [];
  let konec = 0;
  for(let k=0;k<h.length;k++) {
    if(dil[k]===3) dil[k] = 0;
    if(dil[k]) fronta[konec++] = k;
    if(dil[k]===2 || !dolu && cover[k]===81) cil[k] -= posun;
  }
  for(let j=0;j<konec;j++) for(const s of sousede(fronta[j])) {
    if(s<0 || dil[s] || cover[s]===81) continue;
    let soucet = 0, pocet = 0;
    for(const t of sousede(s)) if(t>=0 && dil[t]) { soucet += cil[t]; pocet++; }
    const okoli = soucet/pocet, blize = Math.abs(h[s]-posun-okoli)<Math.abs(h[s]-okoli);
    dil[s] = dolu ? (h[s]>=mez && blize ? 2 : 1) : h[s]<mez || blize ? 2 : 1;
    if(dil[s]===2) cil[s] = h[s]-posun;
    // Souš pod hranou posunutá není. U posunutého břehu je to jen rozmazaný okraj.
    else if(dolu && h[s]<mez) cil[s] = Math.min(h[s],okoli+1);
    fronta[konec++] = s; pridano.push(s);
  }
  for(let k=0;k<h.length;k++) if(!dil[k] && cover[k]!==81 && (!dolu || h[k]>=mez)) cil[k] = h[k]-posun;
  // Hranu mezi díly rozmazalo zmenšení dlaždice, výšky na ní neplatí.
  const hrany = pridano.filter(k => {
    let maska = 0;
    for(let z=-3;z<=3;z++) for(let x=-3;x<=3;x++) { const s = k+x+z*n; if(s>=0 && s<h.length && Math.abs(s%n-k%n)<4) maska |= dil[s]; }
    return maska===3;
  });
  for(let i=0;i<12;i++) for(const k of hrany) {
    let soucet = 0, pocet = 0;
    for(const s of sousede(k)) if(s>=0 && cover[s]!==81) { soucet += cil[s]; pocet++; }
    if(pocet) cil[k] = soucet/pocet;
  }
  h.set(cil);
}

// Přehledová mapa bývá posunutá také, třeba v Grónsku a severní Kanadě. Ukáže to
// moře, nebo souš stejně vysoká jako v posunutém výškopisu.
function posunPrehledu(data, geo, posun) {
  const { heights:h, cover } = data, more = [], sous = [];
  prekryv(data,(k,v) => { if(cover[k]===81) more.push(v); else if(h[k]>posun-3) sous.push(h[k]-v); });
  const hladina = hladinaMore(more), velky = Math.abs(geo);
  if(Math.abs(hladina-geo)<Math.min(Math.max(4,.35*velky),.5*velky)) return hladina;
  serad(sous);
  return posun>8 && sous.length>=60 && Math.abs(q(sous,.5))<.3*posun && q(sous,.75)-q(sous,.25)<.6*posun ? posun : 0;
}

const mista = pole => { const n = Math.sqrt(pole.length), s = (n-1)/2; return k => [k%n-s,Math.floor(k/n)-s]; };
// Nejvyšší a nejbližší hodnota druhé mapy v místě bodu první mapy
function vDruhe(druha, x, z, krok) {
  const s = (druha.n-1)/2, a = x*krok/druha.krok+s, b = z*krok/druha.krok+s;
  let nej = -Infinity;
  for(const j of [Math.floor(b),Math.ceil(b)]) for(const i of [Math.floor(a),Math.ceil(a)]) nej = Math.max(nej,druha.pole[i+j*druha.n]);
  return [nej,druha.pole[Math.round(a)+Math.round(b)*druha.n]];
}

// Okolí výřezu je hrubé, nemá mapu vody a také může míchat dva výškopisy. Jistá
// je hladina moře, posunutá i správná, a u podrobné mapy střed. Odtud se krajina
// přiřazuje po nejmenších schodech, takže se obě části potkají na skutečném švu.
function posunPrehled(pole, posun, stred) {
  const n = Math.sqrt(pole.length), misto = mista(pole), dolu = posun>0, strana = new Uint8Array(pole.length);
  const kbeliky = Array.from({length:41},() => []), cil = pole.slice(), svy = [];
  const sousede = k => [k%n ? k-1 : -1,k%n<n-1 ? k+1 : -1,k-n,k+n<pole.length ? k+n : -1].filter(s => s>=0 && Number.isFinite(pole[s]));
  const prirad = (k,druh,od) => {
    strana[k] = druh;
    for(const s of sousede(k)) if(!strana[s]) kbeliky[Math.max(od,Math.min(40,Math.floor(20*Math.abs(pole[k]-pole[s])/Math.abs(posun))))].push([s,druh]);
  };
  const jiste = [];
  for(let k=0;k<pole.length;k++) if(Number.isFinite(pole[k])) {
    const v = pole[k], nerovnost = Math.max(...sousede(k).map(s => Math.abs(pole[s]-v)));
    // Pod geoidem leží u nuly i posunutá souš, správné moře je ale přesně rovné.
    const druh = stred?.(...misto(k)) || (nerovnost<1 && Math.abs(v-posun)<2.5 ? 2 : (dolu ? v<=1 : Math.abs(v)+nerovnost<.1) ? 1 : 0);
    if(druh) jiste.push([k,druh]);
  }
  // Bez posunutého moře platí posun pro celou pevninu.
  if(!jiste.some(([,druh]) => druh===2)) for(let k=0;k<pole.length;k++) if(dolu ? pole[k]>posun/2 : Number.isFinite(pole[k])) strana[k] = 2;
  for(const [k,druh] of jiste) prirad(k,druh,0);
  for(let i=0;i<41;i++) for(let j=0;j<kbeliky[i].length;j++) { const [k,druh] = kbeliky[i][j]; if(!strana[k]) prirad(k,druh,i); }
  for(let k=0;k<pole.length;k++) if(strana[k]===2) cil[k] -= posun;
  for(let k=0;k<pole.length;k++) if((!dolu || pole[k]>1) && sousede(k).some(s => strana[s]!==strana[k])) svy.push(k);
  for(let i=0;i<3;i++) for(const k of svy) { const v = sousede(k); cil[k] = v.reduce((a,s) => a+cil[s],0)/v.length; }
  pole.set(cil);
}

// Na moři je tenhle výškopis plný šumu, někdy vysokého stovky metrů. Drobný kus
// země nebo útesy kolem dokola, o kterých druhá mapa neví, jsou proto voda.
// Osamělý bod, úzký proužek podél švu a jehla, kterou druhá mapa nezná, se sníží
// na úroveň okolí.
function ocistiMore(pole, druha) {
  const n = Math.sqrt(pole.length), misto = mista(pole), videl = new Uint8Array(pole.length);
  const okoli = (k,f) => {
    for(let z=-1;z<=1;z++) for(let x=-1;x<=1;x++) {
      const s = k+x+z*n;
      if((x || z) && s>=0 && s<pole.length && Math.abs(s%n-k%n)<2) f(s);
    }
  };
  const more = k => !druha || vDruhe(druha,...misto(k),64)[0]<=1;
  for(let i=0;i<pole.length;i++) if(pole[i]>2 && !videl[i]) {
    const kus = [i], breh = [];
    let mimo = 0;
    videl[i] = 1;
    for(let j=0;j<kus.length;j++) {
      let kraj = false;
      if(more(kus[j])) mimo++;
      okoli(kus[j],s => { if(pole[s]<=2) kraj = true; else if(!videl[s] && pole[s]>2) { videl[s] = 1; kus.push(s); } });
      if(kraj) breh.push(pole[kus[j]]);
    }
    if(mimo>.6*kus.length && (kus.length<=30 || q(serad(breh),.5)>60)) for(const k of kus) pole[k] = 0;
  }
  const opravy = [], okno = new Float32Array(49);
  for(let k=0;k<pole.length;k++) if(pole[k]>2) {
    const v = [];
    okoli(k,s => v.push(pole[s]));
    if(serad(v).length<8) continue;
    if(v[pole[k]>10 ? 4 : 5]<1) opravy.push([k,Math.max(0,q(v,.8))]);
    else if(druha && pole[k]>80 && k>3*n+3 && k<pole.length-3*n-3 && pole[k]-vDruhe(druha,...misto(k),64)[0]>80) {
      for(let i=0;i<49;i++) okno[i] = pole[k+i%7-3+(Math.floor(i/7)-3)*n];
      const median = okno.sort()[24];
      if(median<pole[k]/2) opravy.push([k,median]);
    }
  }
  for(const [k,v] of opravy) pole[k] = Math.min(pole[k],v);
}

// Bližší okolí má stejný zdroj jako výřez. Zbytečné je, když na opravený terén
// navazuje i přehledová mapa, a špatné, když místo moře obsahuje samý šum.
function bezBlizka(data, posun) {
  const { heights:h, cover, dalka, predhuri } = data;
  if(predhuri?.krok!==64) return false;
  const m = predhuri.n, stred = (m-1)/2, druha = predhuri.pole, rozdily = [];
  let more = 0, skoky = 0;
  for(let j=-79;j<=79;j++) for(let i=-79;i<=79;i++) {
    const d = 80+i+(80+j)*161, p = i+stred+(j+stred)*m;
    if(!Number.isFinite(dalka[d]) || !(Math.max(druha[p],druha[p-1],druha[p+1],druha[p-m],druha[p+m])<=1)) continue;
    const okoli = [-162,-161,-160,-1,0,1,160,161,162].map(s => dalka[d+s]);
    more++;
    if(Math.max(...okoli)-Math.min(...okoli)>120) skoky++;
  }
  if(more>300 && skoky>.1*more) return true;
  if(Math.abs(posun)<1) return false;
  prekryv(data,(k,v) => { if(!voda(cover[k])) rozdily.push(Math.abs(v-h[k])); });
  return rozdily.length>=60 && q(serad(rozdily),.5)<Math.max(3,.3*Math.abs(posun));
}

// Bližší okolí může být ze správného zdroje, i když přehled zastoupila záloha.
export function usadMore(data, blizke = true) {
  const { origin:[lon,lat], size, step, heights:h, cover, dalka, predhuri, pohori, meta } = data, geo = geoid(lon,lat);
  if(!cover || meta.zaloha || Math.abs(geo)<2.5 || !(lat>59.4 || lon<-129 || lon>155)) return;
  const posun = blizke ? posunSouse(data,geo) : 0, prehled = posunPrehledu(data,geo,posun);
  if(prehled) {
    posunPrehled(predhuri.pole,prehled);
    ocistiMore(predhuri.pole,pohori);
  }
  if(!blizke) return;
  const puvodni = h.slice();
  if(Math.abs(posun)>=1) {
    if(cover.includes(81) || posun>0) posunDily(data,posun);
    else for(let k=0;k<h.length;k++) h[k] -= posun;
    meta.posunMore = Math.round(posun*10)/10;
  }
  if(!dalka) return;
  if(bezBlizka(data,posun)) delete data.dalka;
  else if(meta.posunMore) {
    const druha = predhuri?.krok===64 ? predhuri : pohori;
    posunPrehled(dalka,posun,(x,z) => {
      if(Math.max(Math.abs(x),Math.abs(z))>19) return 0;
      const k = (h.length-1)/2+(x+z*size)*64/step, o = puvodni[k]-h[k];
      return voda(cover[k]) ? 0 : Math.abs(o-posun)<.5 ? 2 : Math.abs(o)<.5 ? 1 : 0;
    });
    ocistiMore(dalka,druha);
  }
}
