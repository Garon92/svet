// Jak se stavba jmenuje na kartě a co k ní říct. Účel zná mapa, nebo ho hra odhadla.
import { FOLIE } from './sklenik.js?v=ca992a1f';

const druhy = {
  sklenik: ['Skleník', 'Sklem projde slunce dovnitř a teplo zůstane uvnitř. Zelenina a květiny tu rostou i v zimě.'],
  foliovnik: ['Fóliovník', 'Místo skla drží teplo průhledná fólie. Je lehká a levná, proto fóliovníky někde pokrývají celou krajinu.'],
  hala: ['Hala', 'Uvnitř bývá jedna velká místnost bez pater. Vraty sem vjede i nákladní auto.'],
  dilna: ['Dílna nebo sklad', 'Za vraty se něco vyrábí, opravuje nebo skladuje.'],
  hangar: ['Hangár', 'V hangáru stojí letadla, když je mechanici opravují.'],
  terminal: ['Odbavovací hala', 'Lidé tu ukážou letenku, odevzdají kufr a čekají, až je pustí do letadla.'],
  ridiciVez: ['Řídicí věž', 'Dispečeři odtud vidí celé letiště. Vysílačkou říkají pilotům, kdo smí vzlétnout a kdo přistát.'],
  obchod: ['Obchod', 'Velké prodejny mívají jen přízemí. S nákupním vozíkem se po schodech nejezdí.'],
  obchodniDum: ['Obchodní dům', 'Pod jednou střechou je tu spousta obchodů.'],
  trznice: ['Tržnice', 'Prodavači tu mají stánky vedle sebe, často s ovocem, zeleninou a jídlem.'],
  skola: ['Škola', 'Školu poznáš podle dlouhých řad velkých oken. Do tříd má jít hodně světla.'],
  skolka: ['Mateřská škola', 'Do školky chodí děti, než nastoupí do školy.'],
  univerzita: ['Univerzita', 'Studují tu lidé, kteří už dokončili střední školu.'],
  nemocnice: ['Nemocnice', 'Lékaři a sestry tu pracují ve dne i v noci.'],
  hotel: ['Hotel', 'Přespávají tu lidé na cestách.'],
  kancelare: ['Kancelářská budova', 'Ve dne je tu plno lidí, v noci bývá skoro prázdná.'],
  bytovy: ['Bytový dům', 'Nad sebou i vedle sebe tu bydlí mnoho rodin.'],
  dvojdum: ['Dvojdům', 'Dva domy tu sdílejí jednu společnou stěnu.'],
  radovy: ['Řadový dům', 'Řadové domy stojí těsně vedle sebe a mají společné boční stěny.'],
  garaz: ['Garáž', 'Parkuje v ní auto. Často se tam vejdou i kola a nářadí.'],
  parkoviste: ['Parkovací dům', 'Auta tu stojí v několika patrech nad sebou.'],
  kulna: ['Kůlna', 'Schovává se v ní nářadí nebo dřevo.'],
  statek: ['Hospodářská budova', 'Na statku se v ní skladuje seno, obilí nebo stroje. Někde tu bydlí zvířata.'],
  nadrazi: ['Nádražní budova', 'Cestující tu čekají na vlak.'],
  hasici: ['Hasičská stanice', 'Za velkými vraty stojí hasičské auto připravené vyjet.'],
  policie: ['Policejní stanice', 'Sem můžeš přijít, když potřebuješ pomoc policie.'],
  posta: ['Pošta', 'Odtud putují dopisy a balíky do celého světa.'],
  banka: ['Banka', 'Banka lidem hlídá a půjčuje peníze.'],
  kostel: ['Kostel', 'Kostely mívají věž se zvony. Zvony svolávaly lidi z celého okolí.'],
  kaple: ['Kaple', 'Kaple je malý kostelík, často jen s jednou místností.'],
  katedrala: ['Katedrála', 'Katedrála je hlavní kostel, ve kterém má své sídlo biskup.'],
  mesita: ['Mešita', 'V mešitě se modlí muslimové. Před vstupem si zouvají boty.'],
  synagoga: ['Synagoga', 'V synagoze se scházejí židé k modlitbě a ke čtení Tóry.'],
  chram: ['Chrám', 'Do chrámu chodí lidé přemýšlet a modlit se.'],
  knihovna: ['Knihovna', 'Knížky si odtud můžeš půjčit domů.'],
  muzeum: ['Muzeum', 'V muzeu jsou vystavené staré a vzácné věci.'],
  divadlo: ['Divadlo', 'Nad jevištěm bývá vysoký prostor, do kterého se vytahují kulisy.'],
  kino: ['Kino', 'V sále musí být tma, proto kino skoro nemá okna.'],
  radnice: ['Radnice', 'Pracuje tu starosta a úřad města.'],
  urad: ['Úřad nebo veřejná budova', 'Lidé si tu vyřizují doklady a povolení.'],
  soud: ['Soud', 'Soudci tu rozhodují spory podle zákona.'],
  vez: ['Věž', 'Zkus vyletět až na vršek a rozhlédnout se.'],
  staveniste: ['Rozestavěný dům', 'Podle mapy se tu ještě staví.'],
};
const podleMapy = {
  warehouse:'hala', industrial:'hala', factory:'hala', manufacture:'hala', storage:'hala', hangar:'hangar', terminal:'terminal', airport_terminal:'terminal', control_tower:'ridiciVez',
  retail:'obchod', supermarket:'obchod', shop:'obchod', mall:'obchodniDum', department_store:'obchodniDum', marketplace:'trznice',
  school:'skola', kindergarten:'skolka', university:'univerzita', college:'univerzita', hospital:'nemocnice', hotel:'hotel',
  office:'kancelare', apartments:'bytovy', flats:'bytovy', dormitory:'bytovy', semidetached_house:'dvojdum', terrace:'radovy',
  garage:'garaz', garages:'garaz', parking:'parkoviste', shed:'kulna', hut:'kulna', barn:'statek', farm_auxiliary:'statek', stable:'statek', cowshed:'statek', sty:'statek',
  train_station:'nadrazi', fire_station:'hasici', police:'policie', post_office:'posta', bank:'banka',
  church:'kostel', chapel:'kaple', cathedral:'katedrala', mosque:'mesita', synagogue:'synagoga', temple:'chram',
  library:'knihovna', museum:'muzeum', theatre:'divadlo', cinema:'kino', townhall:'radnice', courthouse:'soud',
  government:'urad', public:'urad', civic:'urad', administrative:'urad', government_office:'urad', tower:'vez', construction:'staveniste',
};
const obytne = new Set(['bytovy', 'dvojdum', 'radovy']);

// Zapíše do modelu domu druh stavby a to, co si hra jen domyslela.
export function oznacUcel(d, b, m2) {
  let druh = b.greenhouse ? (d.zed === FOLIE ? 'foliovnik' : 'sklenik') : Object.hasOwn(podleMapy, b.typ) ? podleMapy[b.typ] : null;
  if (druh === 'hala' && b.typ === 'industrial' && m2 < 450) druh = 'dilna';
  if (druh) d.ucel = druh;
  const odhad = b.letiste && b.odhadUcelu ? 'letiste' : b.drik ? 'drik' : b.kridlo ? 'kridlo' : b.odhadHaly ? 'hala' : b.odhadZony ? 'zona' : null;
  if (odhad) d.odhadUcelu = odhad;
  if (b.obkres || b.vida) d.obrys = b.obkres ? 'snimek' : 'pocitac';
}

// Bytový dům s krámem v přízemí je pro kartu hlavně dům s obchodem.
export function popisStavby(d) {
  const obchod = d.obchody?.length > 0;
  if (!Object.hasOwn(druhy, d.ucel) || obchod && obytne.has(d.ucel)) return obchod ? ['Dům s obchodem nebo službou'] : ['Dům'];
  return druhy[d.ucel];
}

export const puvodUcelu = d => ({
  drik: ' Spodek věže v mapě chybí, doplnila ho hra.',
  kridlo: ' Účel stavby hra odhadla podle sousední budovy.',
  letiste: ' Účel stavby hra odhadla podle toho, kde na letišti stojí.',
  zona: ' Účel stavby hra odhadla podle plochy v mapě, na které stojí.',
  hala: ' Účel stavby v mapě chybí. Hra ho odhadla podle rozměrů, okolí a leteckého snímku.',
})[d.odhadUcelu] || '';

// Co jezdí kolem letadel na stojánce.
const vozy = {
  tahac: ['Tahač vozíků', 'Táhne za sebou vláček vozíků s kufry od haly k letadlu a zase zpátky.'],
  vozik: ['Vozík na kufry', 'Kufry cestujících tu jedou pod stříškou, aby na ně nepršelo.'],
  kontejner: ['Kontejner do letadla', 'Velká letadla vozí kufry v kontejnerech. Jedna hrana je šikmá, aby se kontejner vešel do kulatého břicha.'],
  pas: ['Nakládací pás', 'Kufry po něm jedou rovnou do břicha letadla.'],
  nakladac: ['Nakladač', 'Plošina zvedne celý kontejner s kufry až k nákladovým dveřím.'],
  catering: ['Vůz s jídlem', 'Celá skříň se zvedne ke dveřím a posádka si převezme jídlo a pití na cestu.'],
  cisterna: ['Cisterna s palivem', 'Palivo se vozí hlavně v křídlech. Do běžného letadla se ho vejde asi 24 tisíc litrů, to je skoro 500 plných nádrží auta.'],
  zdroj: ['Zdroj proudu', 'Dává letadlu elektřinu, když neběží motory. Uvnitř se díky němu svítí.'],
  schody: ['Schody k letadlu', 'Přijedou až ke dveřím letadla, které stojí daleko od nástupního mostu.'],
  vytlacovac: ['Tahač letadel', 'Letadlo běžně necouvá. Od haly ho odtlačí tenhle nízký a těžký tahač.'],
  autobus: ['Letištní autobus', 'Vozí cestující k letadlům, která stojí daleko od haly.'],
  kuzel: ['Oranžový kužel', 'Hlídá konec křídla nebo motor, aby do nich nikdo nenarazil.'],
  klin: ['Klín pod kolo', 'Drží kolo na místě, aby se letadlo samo nerozjelo.'],
};
export function popisVozu(druh) {
  const [nazev, popis] = vozy[druh] || ['Letištní technika', 'Pomáhá připravit letadlo na další let.'];
  return { nazev, popis, puvod: 'Tuhle techniku sem postavila hra. Skutečná se po letišti pořád přesouvá.' };
}
