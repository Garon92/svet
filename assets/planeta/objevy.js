import { oSvatyni, puvodSvatyne } from './svatyne-popisy.js?v=32f0e40e';
import { popisDomu } from './podklady.js?v=32f0e40e';
import { popisStavby, popisVozu } from './stavby-popisy.js?v=32f0e40e';
import * as T from '../vendor/three-187/three.module.js';
import { vBudove, zMapy } from './prostor.js?v=32f0e40e';

export const vypravy = [
  { id: 'rio', nazev: 'Praia Vermelha', stat: 'BRA', vlajka: '🇧🇷', popis: 'Rio de Janeiro · Brazílie', origin: [-43.16425, -22.955], smer: 60,
    ukol: 'Vzleť aspoň 80 m nad pláž a vyfoť pobřeží.' },
  { id: 'kochi', nazev: 'Fort Kochi', stat: 'IND', vlajka: '🇮🇳', popis: 'Kérala · Indie', origin: [76.242, 9.9655], smer: 30,
    ukol: 'Najdi na vodě barevný člun a vyfoť ho.', cil: 'lod' },
  { id: 'naivasha', nazev: 'Jezero Naivasha', stat: 'KEN', vlajka: '🇰🇪', popis: 'Velká příkopová propadlina · Keňa', origin: [36.4185, -.772], smer: 235,
    ukol: 'Vyfoť zvíře u jezera. Počítají se i ptáci.', cil: 'zvire' },
  { id: 'online', klic: 'pariz', nazev: 'Eiffelova věž', stat: 'FRA', vlajka: '🇫🇷', popis: 'Paříž · Francie', origin: [2.29755, 48.8565], smer: 312, sklon: .35,
    ukol: 'Zachyť na fotce železnou věž nad Paříží.', cil: 'eiffel' },
  { id: 'online', klic: 'giza', nazev: 'Pyramidy v Gíze', stat: 'EGY', vlajka: '🇪🇬', popis: 'Gíza · Egypt', origin: [31.1347, 29.9742], smer: 299, sklon: -.14, vzlet: 90,
    ukol: 'Vyfoť alespoň jednu ze tří velkých pyramid.', cil: 'pyramida' },
  { id: 'online', klic: 'siva', nazev: 'Oáza Síwa', stat: 'EGY', vlajka: '🇪🇬', popis: 'Západní poušť · Egypt', origin: [25.5122, 29.21548], smer: 262, sklon: -.28, vzlet: 42, hodina: 16.8,
    ukol: 'Vyfoť oázu z výšky alespoň 50 metrů.' },
  { id: 'online', klic: 'everest', nazev: 'Mount Everest', vlajka: '🏔️', popis: 'Himálaj · hranice Nepálu a Číny', origin: [86.92846, 27.99057], smer: 237, sklon: -.095, vzlet: 288, hodina: 17.55,
    ukol: 'Vyfoť horský hřeben při západu. Klepni na sluníčko a vyber Západ.' },
];

export const objev = {
  lod: { id: 'lod', nazev: 'Člun', popis: 'Všimni si, jak hluboko sahá trup do vody. S těžším nákladem se ponoří víc.', puvod: 'Tvar, barvu a místo člunu vybrala hra.' },
  ptaci: { id: 'zvire', nazev: 'Hejno nad jezerem', popis: 'Sleduj ptáky. Chvíli mávají křídly a pak plachtí nad hladinou.', puvod: 'Hejno a dráhu letu vytvořila hra.' },
  site: { id: 'site', nazev: 'Rybářské sítě', popis: 'Dlouhá ramena pomáhají zvednout síť z vody. Na opačné straně je vyvažuje závaží.', puvod: 'Sítě jsou pro Fort Kochi typické. Jejich podobu a přesné umístění přibližuje hra.' },
  tramvaj:{id:'tramvaj',nazev:'Tramvaj',popis:'Kola vede dvojice kolejnic. Sběrač na střeše bere elektřinu z troleje.',puvod:'Koleje jsou v mapě. Typ vozu, směr, rychlost, trolej a časy zastavení volí hra.'},
  staniceTram:{id:'staniceTram',nazev:'Tramvajová zastávka',popis:'Podle označníku lidé poznají, kde čekat na tramvaj.',puvod:'Zastávka je zakreslená v mapě. Polohu označníku na okraji trati a jeho podobu určila hra.'},
  lanovkaMapa:{id:'lanovka',nazev:'Visutá lanovka',popis:'Kabina nebo sedačka visí na laně. Všimni si, jak se lano mezi podpěrami prohýbá.',puvod:'Trasa pochází z mapy. Počet a výšku podpěr, průvěs, vzhled i pohyb odhadujeme.'},
  lanovka: { id: 'lanovka', nazev: 'Lanovka na Cukrovou homoli', popis: 'Od pláže vede cesta nejprve na Morro da Urca. Pak kabina překoná sedlo k dalšímu vrcholu.', puvod: 'Trasa pochází z mapy. Výšku lana, podobu kabin i rychlost odhadla hra.' },
  plaz: { id: 'plaz', nazev: 'Slunečník na pláži', popis: 'V poledne bývá stín krátký. Zkus změnit čas a podívej se, kam se posune.', puvod: 'Obrys pláže pochází z mapy. Vybavení na písku přidala hra.' },
};

// Co se dá o sídle říct všude na světě stejně. Podrobnosti jednotlivých hradů neznáme.
const hrady = {
  hrad: ['Hrad', 'Hrady lidé stavěli na obranu. Proto mají silné zdi a malá okna.'],
  zamek: ['Zámek', 'Zámek sloužil hlavně k pohodlnému bydlení. Bývá v něm víc velkých oken než na hradě.'],
  palac: ['Palác', 'V paláci bydlel vládce nebo bohatá rodina.'],
  vez: ['Věž hradu', 'Z věže bylo vidět daleko do kraje. Strážní si včas všimli, kdo přichází.'],
  zricenina: ['Zřícenina hradu', 'Dřevěné střechy a stropy dávno zmizely. Zbyly jen kamenné zdi a věže.'],
  hradba: ['Hradba', 'Zubům na vršku zdi se říká cimbuří. Obránci se za nimi mohli schovat.'],
};
const popisy = { 10: 'Les', 20: 'Křoviny', 30: 'Travnatá krajina', 40: 'Pole', 41: 'Ovocný sad', 50: 'Zastavěná plocha',
  60: 'Písek nebo skála', 70: 'Sníh nebo led', 80: 'Břeh', 90: 'Mokřad', 95: 'Mangrovy', 100: 'Mechy a lišejníky', 101: 'Pláž', 102: 'Pěší plocha', 103: 'Solná nebo bahnitá pláň' };

function paprsek(scena, kamera, x, y, dosah = 5800) {
  const r = new T.Raycaster();
  r.setFromCamera({ x, y }, kamera);
  r.far = dosah;
  const site = [];
  scena.traverseVisible((m) => { if (m.userData.objev || m.userData.druh) site.push(m); });
  // Kopule oblohy má poloměr jen čtyři kilometry a vzdálené hory leží až za ní.
  const zasahy = r.intersectObjects(site, false);
  return zasahy.find(z => z.object.userData.druh !== 'nebe') || zasahy[0];
}

// Hora ve směru pohledu. Klepnout na samotnou špičku je v dálce těžké, stačí
// svah pod ní nebo nebe těsně vedle. Vrchol nesmí být o moc blíž ani dál než
// místo, kam pohled dopadl.
export function horaVPohledu(kamera, posun, x, y, { vrcholy, waterLevel }, dalka) {
  const smer = new T.Vector3(x, y, .5).unproject(kamera).sub(kamera.position).normalize();
  const oko = kamera.position.clone().sub(posun);
  let nej, mez = Math.cos((dalka ? 5 : 1.6) * Math.PI / 180);
  for (const v of vrcholy || []) {
    const u = v.x - oko.x, w = v.z - oko.z, d = Math.hypot(u, w);
    if (!v.nazev || dalka && (d < .75 * dalka - 60 || d > 1.35 * dalka + (dalka > 1500 ? 700 : 40))) continue;
    const h = (v.ele ?? oko.y + waterLevel + smer.y * d) - waterLevel - d * d / 12742000 - oko.y;
    const shoda = (u * smer.x + h * smer.y + w * smer.z) / Math.hypot(d, h);
    if (shoda > mez) { mez = shoda; nej = { ...v, dalka: d, bod: new T.Vector3(v.x, h + oko.y - .06 * d, v.z).add(posun) }; }
  }
  return nej;
}
const oHore = ({ nazev, ele, sopka, dalka }, blizko) => {
  const km = dalka < 950 ? Math.round(dalka / 50) * 50 + ' m' : (dalka < 9500 ? Math.round(dalka / 100) / 10 : Math.round(dalka / 1000)).toLocaleString('cs-CZ') + ' km';
  return { id: 'hora', nazev, popis: (sopka ? 'Tahle hora je sopka. ' : '') +
    (ele ? 'Vrchol leží ve výšce ' + Math.round(ele).toLocaleString('cs-CZ') + ' metrů nad mořem' : 'Výšku vrcholu mapa neuvádí') +
    (dalka < 120 ? ' a stojíš skoro na něm.' : ele ? ' a je od tebe asi ' + km + '.' : '. Je od tebe asi ' + km + '.'),
    puvod: 'Jméno' + (ele ? ', polohu i výšku' : ' a polohu') + ' vrcholu zná mapa.' + (blizko ? ' Tvar okolních svahů mohla hra upravit, aby se s mapou shodoval.' : ' V dálce hra kreslí jen hrubý tvar hory.') };
};

export function rozpoznej(scena, kamera, x, y, data, misto) {
  const zasah = paprsek(scena, kamera, x, y, 60000);
  const odhad = data.meta?.zaloha;
  const { objev: popis, druh } = zasah?.object?.userData || {};
  if (popis) return popis;
  const vedle = (!zasah || druh === 'nebe') && horaVPohledu(kamera, scena.position, x, y, data);
  if (vedle) {
    const { x: a, y: b } = vedle.bod.project(kamera), za = paprsek(scena, kamera, a, b, 60000);
    if (['obzor', 'teren'].includes(za?.object.userData.druh) && za.distance > .75 * vedle.dalka - 60) return oHore(vedle, za.object.userData.druh === 'teren');
  }
  if (!zasah || druh === 'nebe') return { id: 'nebe', nazev: 'Obloha', popis: 'Otáčení Země způsobuje střídání dne a noci. Vyber sluníčko a porovnej ráno s večerem.',
    puvod: 'Hra simuluje postup Slunce, mraky i hvězdy. Čas a počasí si volíš sám.' };
  const hora = (druh === 'obzor' || druh === 'teren') && horaVPohledu(kamera, scena.position, x, y, data, zasah.distance);
  if (hora && druh === 'obzor') return oHore(hora);
  if (druh === 'obzor') return { id: 'obzor', nazev: 'V dálce', popis: 'Přileť blíž a prohlédni si krajinu zblízka.',
    puvod: 'Za okrajem podrobné mapy se kreslí jen hrubý reliéf. Kde nám údaje chybějí, protáhneme poslední známý okraj do oparu.' };
  const bod = zasah.point.sub(scena.position);
  const vyska = Math.round(bod.y + data.waterLevel);
  const i = Math.round(bod.x / data.step) + data.size * Math.round(bod.z / data.step) + (data.size ** 2 - 1) / 2;
  const h = 'Přibližná výška tohoto bodu je ' + vyska.toLocaleString('cs-CZ') + ' m n. m.';
  const puvod = odhad ? 'Přehledová mapa ukazuje velké tvary zemského povrchu. Podrobnosti jsou odhad.' : (data.oblast?.snimky?.druzice ? 'Výška terénu je z mapy. Barvu upravujeme podle družicového snímku, nerovnosti povrchu přidala hra.' : 'Výška terénu vychází z mapy. Barvu a drobné nerovnosti přidala hra.');
  const rostlina=zasah.object.userData.fotoZelen?.[zasah.instanceId];
  if(druh==='strom' && rostlina) {
    const nazev=({strom:'Strom',ker:'Keř',plot:'Živý plot'})[rostlina.druh];
    const n=rostlina.zdroje.length,v=rostlina.vyska.toLocaleString('cs-CZ',{maximumFractionDigits:1});
    const puvod=rostlina.mereno ? 'Hra určila polohu z průsečíku směrů pohledu a výšku z úhlů k vrcholu.' :
      rostlina.chm?'Hra porovnala snímky z ulice s mapou výšek porostu.':'Hra odhadla rozměry a polohu podle obrysů zeleně na snímcích z ulice.';
    return {id:'strom',nazev,popis:'Přibližná výška je '+v+' m. Hra využila '+n+(n<5?' snímky.':' snímků.'),
      puvod:puvod+' Druh a přesný tvar hra odhadla.'};
  }
  if (druh === 'strom') return { id: 'strom', nazev: 'Strom', popis: 'Porovnej koruny blízkých stromů. ' + (data.oblast?.nazev ? 'Krajina kolem nás patří do oblasti „' + data.oblast.nazev + '“.' : 'Který z nich bude mít největší stín?'),
    puvod: (data.oblast?.snimky?.pocetKorun || data.oblast?.snimky?.chm) ? 'U některých stromů pomohl odhad výšky porostu z družice. Přesné místo kmene, druh i tvar koruny vybrala hra.' : 'Mapa ukazuje typ krajiny. Polohu tohoto stromu, tvar koruny a výšku odhadla hra.' };
  if (druh === 'voda') return { id: 'voda', nazev: misto.id === 'naivasha' ? 'Jezero Naivasha' : 'Vodní hladina',
    popis: 'Podívej se na barvu vody u břehu a dál od něj. Mělčiny tu uvidíš světlejší. ' + h,
    puvod: odhad ? puvod : data.hloubky ? 'Břehy vycházejí z mapy. Výšku vody a její spád, hloubku i barvu odhadla hra.' : 'Pobřeží vychází z mapy. Hloubku u břehu, barvu a vlny upravuje hra.' };
  if (druh === 'vodopad') {
    const v = zasah.object.userData.predmety.find(p => zasah.faceIndex >= p.od && zasah.faceIndex < p.do);
    return { id:'vodopad', nazev:v.nazev,
      popis: v.popis || 'Voda tu padá asi z ' + v.vyska + ' metrů. Čím je níž, tím padá rychleji a víc se tříští.',
      puvod: v.popis ? 'Hrana vodopádu vychází z mapy, výška z atlasu. Tvar skály, množství vody a tříšť odhadla hra.' :
        'Mapa ukazuje jen místo vodopádu. Směr, výšku i množství vody odhadla hra.' };
  }
  if (druh === 'stavba') {
    const predmet = zasah.object.userData.predmety?.find(p => zasah.faceIndex >= p.od && zasah.faceIndex < p.do);
    if(predmet?.druh==='tunel')return {id:'tunel',nazev:'Silniční tunel',popis:'Silnice vede skrz horu. Zkus se nad stejným místem proletět.',puvod:'Směr určuje mapa. Výška vozovky a vzhled tunelu jsou odhady.'};
    if(predmet?.druh==='svatyne') return { id:'svatyne', nazev:predmet.nazev, popis:oSvatyni(predmet), puvod:puvodSvatyne(predmet) };
    if(predmet?.druh==='misto'){
      const {typ,h,odhad}=predmet;
      const [nazev,popis]=({
        kolo:['Ruské kolo','Ve které kabince bys měl nejlepší výhled na okolí?'],
        kolotoc:['Kolotoč','Na obvodu ujedeš za jednu otáčku delší cestu než uprostřed.'],
        volnyPad:['Vyhlídková atrakce','Sedadla na věži projíždějí nahoru a dolů.'],
        pout:['Zábavní park','Co všechno bys chtěl na pouti vyzkoušet?'],
        majak:['Maják','Výrazné barvy pomáhají námořníkům za dne. V noci je vede světlo.'],
        benzin:['Čerpací stanice','Pod velkou střechou mohou řidiči doplnit palivo i za deště.'],
        metro:['Vstup do metra','Odtud vedou cestující schody pod zem. Hra zobrazuje jen vstup.'],
        stanek:['Stánek','Co by se tady mohlo prodávat?'],
        trh:['Tržiště','Na volném prostranství mohou v den trhu vyrůst řady stánků.'],
        stolky:['Venkovní posezení','Slunečníky poskytují u stolků stín. Kam se stín během dne přesune?'],
        zahony:['Záhon','Které barvy květů tu najdeš?'],
        odpad:['Kontejnery','Podívej se, kudy by k nim mohl přijet popelářský vůz.'],
        zavora:['Závora','Závora může chránit vjezd pro auta.'],
        zabrana:['Zábrana','Takové zábrany se používají ke zpomalení před nebezpečným místem.'],
        houpacka:['Houpačka','Jakým směrem se sedátko pohybuje?'],
        skluzavka:['Skluzavka','Na které straně se dostaneš nahoru?'],
        domecek:['Herní věž','Vidíš, odkud se dá sklouznout dolů?'],
        pisek:['Pískoviště','Co bys postavil z písku?'],
        tocidlo:['Dětský kolotoč','Kde se můžeš přidržet při otáčení?'],
        sit:['Lanová pyramida','Jak lana drží kolem hlavního sloupu?'],
        kladina:['Kladina','Kde se můžeš při balancování přidržet?'],
        trampolina:['Trampolína','Čím je pružná plocha přichycená k okraji?'],
        pruzina:['Houpadlo','Která část koníka se při pohybu ohýbá?'],
        vahadlo:['Vahadlová houpačka','Kdo se zvedne, když druhý konec klesne dolů?'],
        prolezacka:['Prolézačka','Kolik příček musíš přelézt až na vrchol?']
      })[typ]||['Vybavení místa','K čemu může sloužit?'];
      return {id:typ,nazev,popis,puvod:odhad?'Podle okolí v mapě odhadla hra druh, umístění i podobu tohoto vybavení.':
        'Místo je v mapě.'+(h?' Mapa uvádí výšku '+String(h).replace('.',',')+' m.':'')+' Vzhled a uspořádání doplnila hra.'};
    }
    if (predmet?.druh === 'letiste') return predmet.typ === 'rukav' ? { id: 'rukav', nazev: 'Větrný rukáv',
      popis: 'Piloti podle něj poznají, odkud fouká. Letadla nejradši vzlétají i přistávají proti větru.', puvod: 'Rukávy stojí na každém letišti. Přesné místo hra odhadla.' }
      : predmet.typ === 'heliport' ? { id: 'heliport', nazev: 'Přistávací plocha pro vrtulníky', popis: 'Písmeno H je z anglického slova helicopter, tedy vrtulník.',
        puvod: 'Místo je v mapě, kruh s písmenem namalovala hra.' }
      : predmet.typ === 'most' ? { id: 'nastupnimost', nazev: 'Nástupní most', popis: 'Tunel na kolech, kterým cestující přejdou z haly rovnou do letadla. Umí se natáhnout, zkrátit, zvednout i otočit.',
        puvod: predmet.odhad ? 'V mapě tu nástupní most není. Hra ho dokreslila, protože u haly stojí letadlo.' : 'Místo nástupního mostu je v mapě, jeho podobu doplnila hra.' }
      : predmet.typ === 'stozar' ? { id: 'stozar', nazev: 'Stožár s reflektory', popis: 'V noci osvítí celou plochu, aby lidé kolem letadel dobře viděli.', puvod: 'Místo stožáru hra odhadla.' }
      : predmet.typ === 'vuz' ? { id: 'technika', ...popisVozu(predmet.vuz) }
      : { id: 'cedule', nazev: 'Cedule u dráhy', popis: 'Červená cedule znamená stop. Pilot tu čeká, dokud mu věž nedovolí vjet na dráhu ' + predmet.text + '.',
        puvod: 'Označení dráhy je z mapy. Místo cedule hra odhadla podle předpisů pro letiště.' };
    if (predmet?.druh === 'plot' && predmet.malba) return {id:'oploceni',nazev:'Zeď pro pouliční umění',
      popis:'Jaké tvary a barvy bys na tuhle zeď namaloval?',
      puvod:'Mapa naznačuje, že tady vzniká pouliční umění. Barvy a obrazce vymyslela hra.'};
    if (predmet?.druh === 'plot') return { id:'oploceni',
      nazev:predmet.typ==='hedge'?'Živý plot':predmet.typ==='wall'?'Zídka':'Oplocení',
      popis:'Plot může oddělovat zahradu od ulice nebo chránit hřiště.',
      puvod:predmet.odhad?'Tenhle plot odhadla hra. Nemusí tu být a můžeš jím projít.':'Oplocení je v mapě. Výšku, barvu a mezery pro branky odhadujeme.' };
    if (predmet?.druh === 'areal') {
      const t=predmet.typ;
      if(t==='parking') return {id:'parkoviste',nazev:'Parkoviště',popis:'Kudy se jede k parkovacím místům?',
        puvod:'Plocha je z mapy. Jednotlivá stání a zaparkovaná auta doplnila hra.'};
      if(t==='molo') return {id:'molo',nazev:'Přístavní molo',popis:'U mola mohou zastavit lodě, aby cestující přešli suchou nohou na břeh.',
        puvod:'Mapa ukazuje, kudy molo vede. Jeho výšku a povrch hra odhaduje.'};
      const vlastni={tribuna:'Tribuna stadionu',playground:'Dětské hřiště',track:'Sportovní dráha',ice_rink:'Kluziště'}[t];
      const nazev=vlastni || {tennis:'Tenisový kurt',basketball:'Basketbalové hřiště',soccer:'Fotbalové hřiště',
        beachvolleyball:'Plážový volejbal',volleyball:'Volejbalové hřiště',futsal:'Futsalové hřiště'}[predmet.sport] || 'Sportoviště';
      return {id:t,nazev,popis:t==='tribuna'?'Díky stoupajícím řadám diváci vidí přes sebe na hrací plochu.':'Vzleť nad areál a podívej se, jaký má tvar.',
        puvod:t==='tribuna'?'Podle hrací plochy a obrysu stadionu hra odhadla polohu tribun, řady sedadel a podobu zastřešení.':
          'Plocha je v mapě.'+(predmet.zapsano?' Mapa uvádí i sport.':predmet.sport?' Sport hra odhadla podle rozměrů.':'')+' Vybavení, barvy a čáry doplnila hra.'};
    }
    if (predmet?.druh === 'most') {
      const tvar = predmet.zavesy ? 'Pylony a lana' : predmet.klenba ? 'Kamenné oblouky' : predmet.prihrada ? 'Ocelové příhrady' : 'Podpěry a zábradlí';
      return { id: 'most', nazev: predmet.koleje ? 'Železniční most' : predmet.lavka ? 'Lávka nebo pěší most' : 'Most',
        popis: 'Zkus se podívat ze strany, jak most překonává překážku.' +
          (predmet.zakaz || predmet.koleje ? ' Tahle trasa není určená k procházce.' : ''),
        puvod: (predmet.zObrysu ? 'Trasu jsme spojili s obrysem mostu v mapě. ' : 'Mapa ukazuje trasu mostu. ') +
          tvar + ' doplnila hra. Skutečný most může mít úplně jinou konstrukci. ' +
          (predmet.sirkaZMapy ? 'Šířka je uvedená v mapě, výšku odhadujeme.' : 'Šířku i výšku odhadujeme.') };
    }
    if (predmet) {
      const [nazev, text] = {
        bollard: ['Sloupek', 'Sloupky u chodníku pomáhají oddělit pěší zónu od aut.'],
        bus: ['Autobusová zastávka', 'Značka ukazuje, kde se čeká na autobus.'],
        waste_basket: ['Odpadkový koš', 'Zkus si všimnout, kde lidé cestou potřebují nejvíc košů.'],
        bicycle_parking: ['Stojan na kola', 'Tady můžeš kolo zaparkovat a zamknout.'],
        bench: ['Lavička', 'Rozhlédni se. Jaký je odtud výhled?'],
        drinking_water: ['Pítko', 'Tady mapa ukazuje místo, kde se lidé mohou napít.'],
        fountain: ['Kašna', 'Voda v kašně zpříjemňuje horké dny.'],
        post_box: ['Poštovní schránka', 'Do schránky lidé vhazují dopisy a pohlednice.'],
        telephone: ['Veřejný telefon', 'Kdysi se odtud volalo i bez vlastního telefonu.'],
        recycling: ['Tříděný odpad', 'Z vytříděného materiálu mohou vzniknout nové věci.'],
        bicycle_rental: ['Půjčovna kol', 'Na takovém místě můžeš začít výlet na kole.'],
        taxi: ['Stanoviště taxi', 'Tady taxíky čekají na cestující.'],
      }[predmet.druh];
      return { id: predmet.druh, nazev, popis: text, puvod: 'Mapa ukazuje polohu předmětu. Jeho podobu a natočení odhadla hra.' };
    }
    // Paprsek může skončit přesně na hraně průčelí, zkontrolujeme i body těsně za ní.
    const dum = data.domy.find((b) => bod.x >= b.x0 - .2 && bod.x <= b.x1 + .2 && bod.z >= b.z0 - .2 && bod.z <= b.z1 + .2 &&
      bod.y >= b.min-.05 && bod.y <= b.y+(b.hreben ?? 1.4)+.05 &&
      (vBudove(b, bod.x, bod.z) || vBudove(b,bod.x+.19,bod.z) || vBudove(b,bod.x-.19,bod.z) ||
       vBudove(b,bod.x,bod.z+.19) || vBudove(b,bod.x,bod.z-.19)));
    if (dum?.kamen) return { id: 'kamen', nazev: 'Kamenná stavba v Gíze',
      popis: 'U pyramid leží pohřebiště s mastabami. Tak se říká staroegyptským hrobkám s plochou střechou.',
      puvod: 'Mapa ukazuje půdorys. Účel této konkrétní stavby neznáme. Její podobu jsme odhadli.' };
    if (dum?.stadion) return {id:'stadion',nazev:'Střecha stadionu',popis:'Pod střechou sedí diváci. Uprostřed zůstává hřiště.',
      puvod:'Prstenec obklopující hřiště je v mapě. Hra odhadla, jak vysoko nad tribunami začíná střecha.'};
    let popisSteny='';
    if(dum?.fotosteny?.length && bod.y<dum.y-.02){
      let hrana=-1,vzd=.26;
      for(let i=0;i<dum.p.length;i++){
        const [x,z]=dum.p[i],[a,b]=dum.p[(i+1)%dum.p.length],dx=a-x,dz=b-z;
        const t=Math.max(0,Math.min(1,((bod.x-x)*dx+(bod.z-z)*dz)/(dx*dx+dz*dz)));
        const r=Math.hypot(bod.x-x-t*dx,bod.z-z-t*dz);
        if(r<vzd){hrana=i;vzd=r;}
      }
      const stena=dum.fotosteny.find(q=>q.hrana===hrana);
      if(stena){
        const n=stena.zdroje.length;
        let co=stena.osy.length?'polohu oken':stena.plna?'stěnu bez viditelných oken':'barvu zdi';
        if(stena.kresba)co+=' a strukturu povrchu';
        const prvky=stena.prvky?.filter(p=>p.jistota>=.51).map(p=>p.typ);
        const prvek=prvky?.includes('balkon')?'balkon':prvky?.includes('dvere')?'vchod':
          prvky?.includes('vyloha')?'výloha':prvky?.includes('prujezd')?'průjezd':'';
        popisSteny=' Hra porovnala '+n+(n<5?' snímky':' snímků')+' této stěny a odhadla '+co+'.'+
          (prvek?' Na snímcích je možná i '+prvek+'.':'')+
          (stena.jistota<.54?' Shoda mezi snímky je slabší.':'');
      }
    }
    const sidlo = dum && hrady[dum.hrad || dum.cimburi && 'hradba'];
    const stavba = dum && popisStavby(dum);
    if (dum) return { id: 'dum', nazev: sidlo ? sidlo[0] : dum.sportovniHala ? 'Sportovní hala' : dum.odvozenyTvar ? (dum.zvoniceVez ? 'Věž kostela' : 'Kostel') : dum.vrsek ? (dum.vrsek==='spice' ? 'Špička věže' : 'Kupole') : stavba[0],
      popis: sidlo ? sidlo[1] : !dum.sportovniHala && !dum.vrsek && stavba[1] || 'Obrys domu při pohledu shora se jmenuje půdorys. Zkus vyletět nad střechu a prohlédni si ho.',
      puvod: popisDomu(dum) + (dum.vchody?.some(q=>q.typ!=='cesta') ? ' V mapě je označený vchod.' :
        dum.vchody?.length ? ' Polohu dveří naznačuje pěšina.' : '') +
        (dum.obchody?.length ? ' Provozovnu ukazuje bod v mapě. Umístění výlohy odhadujeme.' : '') +
        (dum.fotoPatra ? ' Počet podlaží jsme odhadli podle rozestupů řad oken.' : '') +
        (dum.zFotky && !popisSteny ? ' Barvu průčelí jsme odhadli z fotky ulice.' : '') +
        (popisSteny || (dum.pruceli?.plne?.length && !dum.pruceli.roztec ? ' Na části stěn ve dvou záběrech nebyly patrné otvory.' :
          dum.pruceli?.okoli ? ' Rytmus oken jsme odhadli podle sousedních domů.' :
          dum.pruceli?.presne ? ' Rozestupy oken na průčelí naznačují dva záběry z ulice.' :
          dum.pruceli?.roztec && !dum.pruceli.odhad ? ' Členění průčelí jsme odhadli z jednoho záběru.' :
          dum.pruceli?.sirka ? ' Podíl oken jsme odhadli podle tmavších ploch na fotce.' : '')) +
        (dum.letecky ? ' Odstín střechy vychází z leteckého snímku.' : dum.krytina != null ? ' Odstín střechy jsme odhadli podle družicového snímku.' : '') + ' Tvar oken a další podrobnosti doplnila hra.' };
    return { id: 'cesta', nazev: 'Cesta a její okolí', popis: 'Z výšky uvidíš, jak cesty propojují domy a celé čtvrti.',
      puvod: 'Z mapy známe průběh cest. Povrch, obrubníky a chybějící údaje o šířce doplnila hra.' };
  }
  if (data.oblast?.everest) {
    const [u, v] = zMapy(data.origin, [86.9252778, 27.9880556]);
    if (Math.hypot(u - bod.x, v - bod.z) < 310) return { id: 'everest', nazev: 'Mount Everest',
      popis: 'Vrcholek nejvyšší hory světa leží ve výšce téměř 8 849 metrů nad mořem. ' + h,
      puvod: 'Poloha a výška vrcholu pocházejí z měření. Tvar přilehlých svahů hra upravila, aby se mapa s měřením shodovala.' };
  }
  if (hora) return oHore(hora, true);
  if (data.meta?.led && data.kod[i] === 70) return { id: 'led', nazev: 'Mořský led', popis: 'Pod severním pólem je oceán. Led na jeho hladině se může pohybovat.', puvod: 'Rozmístění ker je vymyšlené.' };
  const naLetisti = data.letiste?.plocha?.[i];
  if (naLetisti) {
    const [nazev, popis] = [, ['Vzletová a přistávací dráha', 'Čísla na začátku dráhy říkají, kterým směrem vede. 09 míří na východ, 27 na západ.'],
      ['Pojezdová dráha', 'Letadlo po ní jede od haly ke startu. Pilot drží příďové kolo na žluté čáře.'],
      ['Letištní plocha', 'Letadla tu stojí, nastupují do nich lidé a nakládají se kufry.'],
      ['Trávník na letišti', 'Tráva se tu pořád seká, aby v ní nehnízdili ptáci a piloti dobře viděli cedule.'],
      ['Travnatá dráha', 'Malým letadlům stačí na vzlet i přistání rovná louka.']][naLetisti];
    return { id: 'letiste', nazev, popis: popis + ' ' + h, puvod: 'Dráhy a plochy letiště jsou z mapy. Rozsah betonu a trávy hra odhadla z leteckého snímku.' };
  }
  return { id: 'teren', nazev: popisy[data.kod[i]] || 'Reliéf krajiny', popis: h + ' Zkus se podívat ze stejného místa očima cestovatele i z výšky.', puvod };
}

// Střed skutečného objektu musí být v záběru. Před uznáním snímku zkontrolujeme
// i bližší překážky. U dutých modelů může paprsek projít otvorem v konstrukci.
export function vZaberu(scena, kamera, cil) {
  if (cil === 'pyramida' || cil === 'eiffel') {
    for (const x of [0, -.62, .62]) if (paprsek(scena, kamera, x, .14)?.object.userData.objev?.id === cil) return true;
  }
  const matice = new T.Matrix4(), stred = new T.Vector3(), projekce = new T.Vector3();
  const cile = [];
  scena.traverseVisible((m) => { if (m.userData.objev?.id === cil && m.geometry) cile.push(m); });
  for (const m of cile) {
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    // Eiffelova věž je jediný objekt z několika tisíc jednotlivých nosníků.
    const skupina = m.isInstancedMesh && cil !== 'eiffel';
    const koule = m.isInstancedMesh && !skupina ? m.boundingSphere : m.geometry.boundingSphere;
    for (let i = 0; i < (skupina ? m.count : 1); i++) {
      if (skupina) {
        m.getMatrixAt(i, matice);
        matice.premultiply(m.matrixWorld);
      } else matice.copy(m.matrixWorld);
      stred.copy(koule.center).applyMatrix4(matice);
      const r = koule.radius * matice.getMaxScaleOnAxis();
      projekce.copy(stred).project(kamera);
      if (projekce.z < (kamera.reversedDepth ? 0 : -1) || projekce.z > 1 || Math.max(Math.abs(projekce.x), Math.abs(projekce.y)) > .99) continue;
      const delka = stred.distanceTo(kamera.position);
      if (delka > 190 * r / Math.tan(kamera.fov * Math.PI / 360)) continue;
      const zasah = paprsek(scena, kamera, projekce.x, projekce.y, Math.max(0, delka - r));
      if (!zasah || zasah.object.userData.objev?.id === cil) return true;
    }
  }
  return false;
}
export function vypravaNaBodu(bod) {
  return vypravy.find((v) => {
    const [x, z] = zMapy(v.origin, bod);
    return Math.hypot(x, z) < (v.id === 'online' ? 1100 : 1250);
  });
}
export function splneno(v, p, stav, scena, kamera) {
  if (!v) return false;
  if (v.cil) return vZaberu(scena, kamera, v.cil);
  const hory = v.klic === 'everest';
  if (hory && (stav.hodina < 17.4 || stav.hodina > 18.5)) return false;
  if (!hory && p.vyska < (v.id === 'rio' ? 80 : 50)) return false;
  for (const [x, y] of [[0, 0], [-.46, -.37], [.46, -.37], [0, -.75]]) {
    const druh = paprsek(scena, kamera, x, y)?.object.userData.druh;
    if (druh === 'teren' || (!hory && ['stavba', 'strom'].includes(druh))) return true;
  }
  return false;
}
