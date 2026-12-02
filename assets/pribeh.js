// Dobrodružství kolem světa (E073): krátký příběh s rozhodnutími – dítě vybírá, kam poletí dál, glóbus přeletí
// na místo a karta ukáže, co tam uvidí (s fotkou z Wikipedie). Cesta začíná i končí v Praze.
// Uzel: { nadpis, bod: [délka, šířka], zoom, ikona, text, wiki, volby: [[text, id], …] } – bez voleb je konec.
export const PRIBEH = {
  start: {
    nadpis: 'Praha – začátek cesty', bod: [14.42, 50.087], zoom: 6, ikona: '🎒', wiki: 'Letiště Václava Havla Praha',
    text: 'Jsi cestovatel a dnes vyrážíš z Prahy na cestu kolem světa! Batoh je sbalený, letadlo čeká. Kam poletíš nejdřív?',
    volby: [['☀️ Na jih k pyramidám do Egypta', 'kahira'], ['❄️ Na sever za polární září do Norska', 'tromso']],
  },
  kahira: {
    nadpis: 'Pyramidy v Gíze', bod: [31.134, 29.979], zoom: 9, ikona: '🐪', wiki: 'Gízská nekropole',
    text: 'Stojíš u pyramid, které jsou staré přes 4 500 let. Je horko, velbloud vedle tebe funí a v poušti se třpytí písek. Kam dál?',
    volby: [['🦁 Na safari do Keni', 'kena'], ['🕌 Letadlem do Indie', 'agra']],
  },
  tromso: {
    nadpis: 'Tromsø – polární záře', bod: [18.956, 69.649], zoom: 7, ikona: '🌌', wiki: 'Polární záře',
    text: 'Je noc a mráz štípe do tváří. Na nebi tančí zelená polární záře – světlo, které vzniká, když do vzduchu narážejí částice ze Slunce. Kam dál?',
    volby: [['♨️ Na Island ke gejzírům', 'island'], ['🐻‍❄️ Do Kanady za ledními medvědy', 'churchill']],
  },
  kena: {
    nadpis: 'Safari v Keni', bod: [35.14, -1.49], zoom: 7, ikona: '🦒', wiki: 'Masai Mara',
    text: 'Z džípu vidíš žirafy, slony i lvici, která odpočívá ve stínu stromu. Po savaně táhnou obrovská stáda pakoňů. Kam dál?',
    volby: [['🐒 Na Madagaskar za lemury', 'madagaskar'], ['🕌 Do Indie k Tádž Mahalu', 'agra']],
  },
  agra: {
    nadpis: 'Tádž Mahal v Indii', bod: [78.042, 27.175], zoom: 11, ikona: '🕌', wiki: 'Tádž Mahal',
    text: 'Bílá mramorová stavba se zrcadlí ve vodě. Postavil ji císař Šáhdžahán na památku své manželky. Kam dál?',
    volby: [['🧱 Do Číny k Velké čínské zdi', 'zed'], ['🌋 Do Indonésie k sopkám', 'bromo']],
  },
  island: {
    nadpis: 'Gejzíry na Islandu', bod: [-20.302, 64.31], zoom: 8, ikona: '♨️', wiki: 'Strokkur',
    text: 'Čekáš u díry v zemi… a najednou – fššš! Gejzír Strokkur vystřelí horkou vodu vysoko do vzduchu. Opakuje to každých pár minut. Kam dál?',
    volby: [['🗽 Do New Yorku', 'newyork'], ['🐻‍❄️ Do Kanady za ledními medvědy', 'churchill']],
  },
  churchill: {
    nadpis: 'Churchill – město ledních medvědů', bod: [-94.165, 58.769], zoom: 7, ikona: '🐻‍❄️', wiki: 'Churchill (Manitoba)',
    text: 'Na podzim sem k Hudsonovu zálivu přicházejí lední medvědi a čekají, až moře zamrzne a půjdou lovit tuleně. Díváš se na ně z bezpečí terénního autobusu. Kam dál?',
    volby: [['🗽 Na jih do New Yorku', 'newyork'], ['🗻 Přes Tichý oceán do Japonska', 'tokio']],
  },
  madagaskar: {
    nadpis: 'Lemuři na Madagaskaru', bod: [47.52, -18.91], zoom: 6, ikona: '🐒', wiki: 'Lemur kata',
    text: 'Na stromech skáčou lemuři s pruhovanými ocasy. Žijí jen tady na Madagaskaru – nikde jinde na světě je v přírodě neuvidíš. Kam dál?',
    volby: [['🦘 Do Austrálie ke klokanům', 'uluru'], ['🌋 Do Indonésie k sopkám', 'bromo']],
  },
  zed: {
    nadpis: 'Velká čínská zeď', bod: [116.57, 40.43], zoom: 10, ikona: '🧱', wiki: 'Velká čínská zeď',
    text: 'Šplháš po schodech hradby, která se táhne přes hory tisíce kilometrů. Kdysi měla chránit Čínu před nájezdníky. Kam dál?',
    volby: [['🗻 Do Japonska', 'tokio'], ['🦘 Do Austrálie', 'uluru']],
  },
  bromo: {
    nadpis: 'Sopka Bromo v Indonésii', bod: [112.953, -7.942], zoom: 10, ikona: '🌋', wiki: 'Bromo',
    text: 'Za svítání stojíš na okraji kráteru, ze kterého stoupá kouř. Indonésie má přes sto činných sopek – víc než skoro každý jiný stát. Kam dál?',
    volby: [['🦘 Do Austrálie', 'uluru'], ['🗻 Do Japonska', 'tokio']],
  },
  tokio: {
    nadpis: 'Tokio a hora Fudži', bod: [139.69, 35.69], zoom: 8, ikona: '🗻', wiki: 'Fudži',
    text: 'Tokio je obrovské město plné světel a rychlovlaků. Z okna vidíš zasněženou horu Fudži – nejvyšší horu Japonska. Kam dál?',
    volby: [['🌉 Přes oceán do San Francisca', 'sanfrancisco'], ['🏠 Domů do Prahy', 'domu']],
  },
  uluru: {
    nadpis: 'Uluru v Austrálii', bod: [131.036, -25.345], zoom: 9, ikona: '🦘', wiki: 'Uluru',
    text: 'Uprostřed pouště se zvedá obří červená skála Uluru – je posvátná pro původní obyvatele Austrálie. Kolem skáčou klokani. Kam dál?',
    volby: [['🦙 Do Peru k Machu Picchu', 'machu'], ['🏠 Domů do Prahy', 'domu']],
  },
  newyork: {
    nadpis: 'Socha Svobody v New Yorku', bod: [-74.0445, 40.6892], zoom: 11, ikona: '🗽', wiki: 'Socha Svobody',
    text: 'Lodí připlouváš k Soše Svobody – dostali ji Američané darem od Francie. Za ní se tyčí mrakodrapy Manhattanu. Kam dál?',
    volby: [['🎭 Do Brazílie na karneval', 'rio'], ['🏠 Domů do Prahy', 'domu']],
  },
  sanfrancisco: {
    nadpis: 'Most Golden Gate', bod: [-122.4783, 37.8199], zoom: 11, ikona: '🌉', wiki: 'Golden Gate Bridge',
    text: 'Jedeš na kole přes slavný červený most Golden Gate. Pod tebou se valí mlha a pluje velká loď. Kam dál?',
    volby: [['🦙 Do Peru k Machu Picchu', 'machu'], ['🏠 Domů do Prahy', 'domu']],
  },
  machu: {
    nadpis: 'Machu Picchu v Peru', bod: [-72.545, -13.163], zoom: 11, ikona: '🦙', wiki: 'Machu Picchu',
    text: 'Vysoko v horách stojí kamenné město Inků. Mezi zdmi se pasou lamy a kolem plují mraky. Kam dál?',
    volby: [['🎭 Do Ria na karneval', 'rio'], ['🏠 Domů do Prahy', 'domu']],
  },
  rio: {
    nadpis: 'Karneval v Riu de Janeiro', bod: [-43.2105, -22.9519], zoom: 10, ikona: '🎭', wiki: 'Socha Krista Spasitele (Rio de Janeiro)',
    text: 'Ulicemi tančí průvod v barevných kostýmech a hraje samba. Nad městem rozpíná ruce obří socha Krista Spasitele. Už je čas vrátit se domů!',
    volby: [['🏠 Domů do Prahy', 'domu']],
  },
  domu: {
    nadpis: 'Zpátky v Praze', bod: [14.42, 50.087], zoom: 6, ikona: '🏠', wiki: 'Praha',
    text: 'Přistáváš doma v Praze. Obletěl jsi kus světa a viděl jsi místa, o kterých ostatní jen čtou. Příště můžeš vybrat jinou cestu!',
    volby: [],
  },
};

export function kontrolaPribehu() {
  const chyby = [];
  for (const [id, u] of Object.entries(PRIBEH)) for (const [, kam] of u.volby) if (!PRIBEH[kam]) chyby.push(`${id} → ${kam}`);
  return chyby;
}
