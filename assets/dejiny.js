// Mapy minulosti: jak vypadal svět (a naše země) v různých dobách.
// Hranice: Cliopatria © Seshat Global History Databank (CC BY 4.0), data/dejiny/<rok>.json vyrábí tools/build_dejiny.py.
import { posunNaMape } from './vyrez-mapy.js?v=85f2a9bf';
import { h, hlavaSbalovaci, nastavSbaleni, tlacitkoSbalit } from './dom.js?v=85f2a9bf';
import { ctiSam, tlacitkoCti } from './hlas.js?v=85f2a9bf';

export const ERY = [
  {
    rok: 1, titul: 'Začátek letopočtu',
    text: 'Od tohohle roku počítáme roky dodnes. V Římě vládl císař Augustus a v Číně dynastie Chan. Na našem území dřív žili Keltové – podle kmene Bójů se Čechám latinsky říká Bohemia – a teď sem přicházeli Germáni.',
  },
  {
    rok: 117, titul: 'Římská říše',
    text: 'Za císaře Trajána byla Římská říše největší ve svých dějinách – od Británie až po Mezopotámii. Na našem území tehdy žili germánští Markomani a Kvádové.',
  },
  {
    rok: 800, titul: 'Karel Veliký',
    text: 'O Vánocích roku 800 byl franský král Karel Veliký korunován císařem. Jeho říše zabírala velkou část západní a střední Evropy. U nás žili Slované. Na Blízkém východě vládl mocný Abbásovský chalífát.',
  },
  {
    rok: 880, titul: 'Velká Morava',
    text: 'Za knížete Svatopluka byla Velkomoravská říše nejmocnějším slovanským státem. Od roku 863 tu působili Konstantin (Cyril) a Metoděj, kteří přinesli slovanské písmo – hlaholici.',
  },
  {
    rok: 1000, titul: 'Kolem roku 1000',
    text: 'Čechám vládli Přemyslovci a Praha byla důležitým městem obchodu. Vikingové tehdy doplouvali až do Ameriky – Leif Eriksson ji objevil skoro 500 let před Kolumbem.',
  },
  {
    rok: 1212, titul: 'Zlatá bula sicilská',
    text: 'Roku 1212 potvrdil Fridrich II. Zlatou bulou sicilskou, že čeští panovníci budou dědičně králi. Českým králem byl Přemysl Otakar I.',
  },
  {
    rok: 1270, titul: 'Král železný a zlatý',
    text: 'Přemysl Otakar II. vládl kromě Čech a Moravy i Rakousku, Štýrsku, Korutanům a Kraňsku – jeho země sahaly až k Jadranu. Mongolové tehdy ovládali obrovské území od Číny až po východní Evropu.',
  },
  {
    rok: 1378, titul: 'Karel IV.',
    text: 'Karel IV. byl českým králem a římským císařem a Praha byla jeho sídelním městem. Založil tu univerzitu (1348) a Nové Město a začal stavět Karlův most. Zemřel v roce 1378.',
  },
  {
    rok: 1453, titul: 'Knihtisk a pád Cařihradu',
    text: 'Johannes Gutenberg v Mohuči jako první v Evropě tiskl knihy pohyblivými písmeny. Roku 1453 dobyli Turci Konstantinopol (Cařihrad) a skončila Byzantská říše. Za mladého krále Ladislava Pohrobka spravoval Čechy Jiří z Poděbrad.',
  },
  {
    rok: 1500, titul: 'Objevné plavby',
    text: 'Kryštof Kolumbus doplul roku 1492 do Ameriky a Vasco da Gama roku 1498 do Indie. V Americe ještě vládly říše Inků a Aztéků. V Čechách vládl král Vladislav II. Jagellonský.',
  },
  {
    rok: 1600, titul: 'Rudolf II.',
    text: 'Císař Rudolf II. si vybral za sídlo Prahu. Na jeho dvoře pracovali astronomové Tycho Brahe a Johannes Kepler a vznikly tu sbírky vzácných obrazů a kuriozit.',
  },
  {
    rok: 1648, titul: 'Po třicetileté válce',
    text: 'Vestfálský mír ukončil třicetiletou válku (1618–1648), která začala v Praze. České země patřily habsburské monarchii. Evropské státy zakládaly kolonie v Americe, Africe i Asii.',
  },
  {
    rok: 1750, titul: 'Marie Terezie',
    text: 'Habsburským zemím vládla Marie Terezie, jediná žena na habsburském trůnu. Zavedla povinnou školní docházku (1774) – děti od 6 do 12 let musely chodit do školy. Prusko tehdy ovládlo skoro celé Slezsko.',
  },
  {
    rok: 1812, titul: 'Napoleon',
    text: 'Francouzský císař Napoleon ovládl většinu Evropy a roku 1812 táhl na Rusko. Roku 1805 vyhrál bitvu tří císařů u Slavkova u Brna. České země byly součástí Rakouského císařství.',
  },
  {
    rok: 1848, titul: 'Jaro národů',
    text: 'V Evropě vypukly revoluce – lidé chtěli víc svobody. V Rakouském císařství byla roku 1848 zrušena robota: sedláci už nemuseli zadarmo pracovat na panských polích.',
  },
  {
    rok: 1900, titul: 'Kolem roku 1900',
    text: 'Ulicemi Prahy jezdily elektrické tramvaje a objevovala se první auta. Naše země patřily do Rakouska-Uherska. Velkou část Afriky a Asie si rozdělily evropské koloniální říše.',
  },
  {
    rok: 1914, titul: 'Před první světovou válkou',
    text: 'Velkou část světa ovládaly koloniální říše – Britské impérium bylo největší říší světa. Naše země patřily do Rakouska-Uherska. V létě 1914 začala první světová válka.',
  },
  {
    rok: 1925, titul: 'Československo',
    text: '28. října 1918 vzniklo Československo a jeho prvním prezidentem byl Tomáš Garrigue Masaryk. Po válce vznikly v Evropě i další nové státy, například Polsko a Jugoslávie.',
  },
  {
    rok: 1960, titul: 'Studená válka',
    text: 'Evropu rozdělovala železná opona: na západě demokratické státy, na východě státy ovládané Sovětským svazem – i Československo. Roku 1960, „roku Afriky“, získalo nezávislost 17 afrických zemí.',
  },
  {
    rok: 1993, titul: 'Česko a Slovensko',
    text: 'Sovětský svaz se na konci roku 1991 rozpadl na 15 států. 1. ledna 1993 se Československo pokojně rozdělilo na Česko a Slovensko.',
  },
];

// Dobová jména měst (I091): [jméno tehdy, jméno dnes, [délka, šířka]] – jen jména, která v tom roce opravdu platila.
const CARIHRAD = ['Cařihrad', 'Istanbul', [28.978, 41.008]];
const KONSTANTINOPOL = ['Konstantinopol', 'Istanbul', [28.978, 41.008]];
const KRALOVEC = ['Královec', 'Kaliningrad', [20.511, 54.711]];
const PRESPURK = ['Prešpurk', 'Bratislava', [17.107, 48.144]];
const KRISTIANIE = ['Kristiánie', 'Oslo', [10.752, 59.914]];
const BATAVIE = ['Batávie', 'Jakarta', [106.81, -6.135]];
const SAIGON = ['Saigon', 'Ho Či Minovo Město', [106.66, 10.762]];
const LEOPOLDVILLE = ['Léopoldville', 'Kinshasa', [15.307, -4.322]];
const SALISBURY = ['Salisbury', 'Harare', [31.053, -17.829]];
const TENOCHTITLAN = ['Tenochtitlán', 'Mexiko', [-99.133, 19.433]];
const EDO = ['Edo', 'Tokio', [139.753, 35.685]];
const CARICYN = ['Caricyn', 'Volgograd', [44.516, 48.708]];
const LENINGRAD = ['Leningrad', 'Petrohrad', [30.336, 59.934]];
export const DOBOVA_MESTA = {
  1: [['Roma', 'Řím', [12.496, 41.903]], ['Lutetia', 'Paříž', [2.349, 48.853]], ['Massilia', 'Marseille', [5.37, 43.297]], ['Athenae', 'Atény', [23.728, 37.984]],
    ['Alexandria', 'Alexandrie', [29.919, 31.2]], ['Byzantium', 'Istanbul', [28.978, 41.008]], ['Carthago', 'Kartágo u Tunisu', [10.323, 36.853]],
    ['Olisipo', 'Lisabon', [-9.139, 38.722]], ['Mogontiacum', 'Mohuč', [8.271, 49.993]]],
  117: [['Roma', 'Řím', [12.496, 41.903]], ['Londinium', 'Londýn', [-0.092, 51.514]], ['Lutetia', 'Paříž', [2.349, 48.853]], ['Vindobona', 'Vídeň', [16.372, 48.208]],
    ['Aquincum', 'Budapešť', [19.05, 47.56]], ['Colonia Agrippina', 'Kolín nad Rýnem', [6.958, 50.938]], ['Byzantium', 'Istanbul', [28.978, 41.008]],
    ['Carthago', 'Kartágo u Tunisu', [10.323, 36.853]], ['Alexandria', 'Alexandrie', [29.919, 31.2]], ['Massilia', 'Marseille', [5.37, 43.297]],
    ['Olisipo', 'Lisabon', [-9.139, 38.722]], ['Singidunum', 'Bělehrad', [20.457, 44.817]], ['Athenae', 'Atény', [23.728, 37.984]], ['Mogontiacum', 'Mohuč', [8.271, 49.993]]],
  800: [KONSTANTINOPOL],
  880: [KONSTANTINOPOL],
  1000: [KONSTANTINOPOL],
  1212: [KONSTANTINOPOL],
  1270: [KONSTANTINOPOL, KRALOVEC],
  1378: [KONSTANTINOPOL, KRALOVEC, TENOCHTITLAN],
  1453: [KRALOVEC, PRESPURK, TENOCHTITLAN],
  1500: [CARIHRAD, KRALOVEC, PRESPURK, TENOCHTITLAN],
  1600: [CARIHRAD, KRALOVEC, PRESPURK, EDO],
  1648: [CARIHRAD, KRALOVEC, PRESPURK, KRISTIANIE, BATAVIE, EDO, ['Nový Amsterdam', 'New York', [-74.012, 40.704]]],
  1750: [CARIHRAD, KRALOVEC, PRESPURK, KRISTIANIE, BATAVIE, EDO, CARICYN],
  1812: [CARIHRAD, KRALOVEC, PRESPURK, KRISTIANIE, BATAVIE, EDO, CARICYN],
  1848: [CARIHRAD, KRALOVEC, PRESPURK, KRISTIANIE, BATAVIE, EDO, CARICYN],
  1900: [CARIHRAD, KRALOVEC, PRESPURK, KRISTIANIE, BATAVIE, SAIGON, CARICYN, LEOPOLDVILLE, SALISBURY],
  1914: [CARIHRAD, KRALOVEC, PRESPURK, KRISTIANIE, BATAVIE, SAIGON, CARICYN, LEOPOLDVILLE, SALISBURY],
  1925: [CARIHRAD, KRALOVEC, LENINGRAD, BATAVIE, SAIGON, LEOPOLDVILLE, SALISBURY],
  1960: [LENINGRAD, ['Stalingrad', 'Volgograd', [44.516, 48.708]], ['Karl-Marx-Stadt', 'Saská Kamenice', [12.921, 50.833]], ['Gottwaldov', 'Zlín', [17.667, 49.227]],
    LEOPOLDVILLE, SAIGON, SALISBURY],
  1993: [['Madras', 'Čennaí', [80.271, 13.083]]],
};
const sMesty = (d, rok) => ({ ...d, features: [...d.features, ...(DOBOVA_MESTA[rok] || []).map(([mesto, dnes, bod]) => ({
  type: 'Feature', properties: { mesto, dnes }, geometry: { type: 'Point', coordinates: bod } }))] });

const PRAZDNE = { type: 'FeatureCollection', features: [] };
const cislo = new Intl.NumberFormat('cs-CZ');
export const rokText = (r) => (r < 0 ? `${-r} př. n. l.` : String(r));

// Napsaný rok (B094) → nejbližší starší mapa, kterou máme (rok před první mapou → první mapa).
export function eraProRok(rok) {
  let vybrana = ERY[0];
  for (const e of ERY) if (e.rok <= rok) vybrana = e;
  return vybrana;
}

export class Dejiny {
  /** @param {object} api – map, data(soubor), schovej(), obnov(), onZavri(), karta(f, rok) */
  constructor(api) {
    this.api = api;
    this.map = api.map;
    this.panel = document.getElementById('dejiny-panel');
    this.otevreno = false;
    this.era = null;
    this.dnes = false; // dnešní hranice přes mapu minulosti
  }

  otevri(rok = 1914) {
    if (!this.otevreno) {
      this.otevreno = true;
      this.panel.hidden = false;
      document.body.classList.add('dejiny-otevrene');
      this.api.schovej();
      this.api.data('cesko_obrys.json').then((d) => { if (this.otevreno) this.map.getSource('dejiny-cesko')?.setData(d); }).catch(() => {});
    }
    return this.ukaz(rok);
  }

  zavri() {
    if (!this.otevreno) return;
    this.otevreno = false;
    this.panel.hidden = true;
    nastavSbaleni(this.panel, false);
    document.body.classList.remove('dejiny-otevrene');
    this.map.getSource('dejiny')?.setData(PRAZDNE);
    this.map.getSource('dejiny-cesko')?.setData(PRAZDNE);
    this.oznac(null);
    this.api.obnov();
  }

  // Zvýrazní stát z minulosti (žlutý obrys) – třeba z karty dnešního státu „V minulosti“.
  oznac(id) {
    if (this.map.getLayer('dejiny-vyber')) this.map.setFilter('dejiny-vyber', ['==', ['get', 'id'], id ?? -1]);
  }

  // Najde stát z minulosti v načtené mapě, zvýrazní ho a ukáže jeho kartu.
  ukazRisi(id) {
    const f = this.data?.features.find((x) => x.properties.id === id && !x.properties.popisek && !x.properties.risse);
    if (!f) return;
    this.oznac(id);
    this.api.karta(f.properties, this.era.rok);
  }

  prepniDnes() {
    this.dnes = !this.dnes;
    this.api.dnesniHranice?.(this.dnes);
    this.vykresli();
  }

  async ukaz(rok) {
    const era = ERY.find((e) => e.rok === rok) || ERY[0];
    if (this.era !== era) this.oznac(null);
    this.era = era;
    this.api.onEra?.(era.rok);
    this.vykresli();
    try {
      const d = await this.api.data(`dejiny/${era.rok}.json`);
      if (this.era !== era || !this.otevreno) return;
      this.data = d;
      this.map.getSource('dejiny')?.setData(sMesty(d, era.rok));
    } catch {
      this.zprava.textContent = 'Mapu se nepodařilo načíst – zkontroluj připojení k internetu.';
    }
  }

  vykresli() {
    const era = this.era;
    const i = ERY.indexOf(era);
    this.zprava = h('p', { class: 'dejiny-text' }, era.text, ' ', tlacitkoCti(() => this.zprava, 'Přečíst'));
    ctiSam(null, { prvek: () => this.zprava, uvod: era.titul || era.nazev, zpozdeni: 700 });
    this.panel.replaceChildren(...[
      hlavaSbalovaci(this.panel,
        h('strong', {}, '📜 Mapy minulosti'), h('span', {}, `rok ${rokText(era.rok)} · ${era.titul}`),
        h('button', { type: 'button', class: 'tlacitko-sipka jen-sbaleny', 'aria-label': 'Dřív', title: 'Dřív', disabled: i === 0, onclick: () => this.ukaz(ERY[i - 1].rok) }, '◀'),
        h('button', { type: 'button', class: 'tlacitko-sipka jen-sbaleny', 'aria-label': 'Později', title: 'Později', disabled: i === ERY.length - 1, onclick: () => this.ukaz(ERY[i + 1].rok) }, '▶'),
        tlacitkoSbalit(this.panel),
        h('button', { type: 'button', class: 'zavrit rezim-zpet', 'aria-label': 'Zavřít mapy minulosti a vrátit se do dneška', onclick: () => this.api.onZavri() }, '🌍 Zpět do dneška')),
      h('div', { class: 'dejiny-ery', role: 'radiogroup', 'aria-label': 'Období' }, ...ERY.map((e) => h('button', {
        type: 'button', role: 'radio', 'aria-checked': String(e === era), class: 'dejiny-era', onclick: () => this.ukaz(e.rok),
      }, rokText(e.rok)))),
      h('form', {
        class: 'dejiny-rok', onsubmit: (e) => {
          e.preventDefault();
          const r = parseInt(new FormData(e.currentTarget).get('rok'), 10);
          if (Number.isFinite(r)) this.ukaz(eraProRok(r).rok);
        },
      }, h('label', {}, 'Napiš rok: ', h('input', {
        name: 'rok', type: 'number', inputmode: 'numeric', min: '-3000', max: String(new Date().getFullYear()), step: '1', placeholder: 'třeba 1348', class: 'dejiny-rok-vstup',
      })), h('button', { type: 'submit', class: 'tlacitko-sekundarni' }, 'Ukázat mapu')),
      this.zprava,
      h('div', { class: 'dejiny-ovladani' },
        h('button', { type: 'button', class: 'tlacitko-sekundarni', disabled: i === 0, onclick: () => this.ukaz(ERY[i - 1].rok) }, '◀ Dřív'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.map.flyTo({ center: [15.5, 49.8], offset: posunNaMape(this.map), zoom: 4.6, pitch: 0, duration: 1600 }) }, '📍 Kde je Česko?'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', disabled: i === ERY.length - 1, onclick: () => this.ukaz(ERY[i + 1].rok) }, 'Později ▶')),
      h('label', { class: 'napoveda-prepinac dejiny-dnes' },
        h('input', { type: 'checkbox', checked: this.dnes, onchange: () => this.prepniDnes() }), h('span', {}, '🗺️ Ukázat přes mapu dnešní hranice států')),
      h('p', { class: 'poznamka dejiny-cesko-vysvetlivka' }, h('span', { class: 'dejiny-cesko-cara', 'aria-hidden': 'true' }), ' Oranžová čárkovaná čára = dnešní hranice Česka.'),
      h('p', { class: 'poznamka dejiny-prazdna' }, 'Místa bez barvy = tehdy tam žádný stát nebyl (jen kmeny a národy bez státu) nebo o něm nevíme.'),
      h('p', { class: 'dejiny-zdroj' }, 'Hranice: Cliopatria (Seshat Global History Databank, CC BY 4.0) – kde se historici neshodnou, jsou jen přibližné.')].filter(Boolean));
  }

  // Kliknutí do mapy: karta státu z té doby.
  klik(e) {
    const vrstvy = ['dejiny-popisky', 'dejiny-risse', 'dejiny-plochy'].filter((l) => this.map.getLayer(l));
    const b = 5;
    const f = this.map.queryRenderedFeatures([[e.point.x - b, e.point.y - b], [e.point.x + b, e.point.y + b]], { layers: vrstvy })
      .sort((a, c) => vrstvy.indexOf(a.layer.id) - vrstvy.indexOf(c.layer.id))[0];
    if (!f) {
      this.api.prazdne?.([e.lngLat.lng, e.lngLat.lat]);  // pevnina bez státu: krátké vysvětlení (na moři nic)
      return;
    }
    let p = f.properties;
    if (p.popisek) {
      const plocha = this.map.querySourceFeatures('dejiny').find((x) => x.properties.id === p.id && !x.properties.popisek && !x.properties.risse);
      if (plocha) p = plocha.properties;
    }
    this.api.karta(p, this.era.rok);
  }
}

// Fakta do karty státu z minulosti.
export function faktaDejin(p, rok) {
  const od = rokText(p.od);
  const doRoku = p.do >= 2024 ? 'dodnes' : rokText(p.do);
  return [
    ['V mapě je', p.risse ? 'říše složená z více zemí (čárkovaný obrys)' : 'samostatný stát nebo území'],
    ['Období v těchto mapách', p.od === p.do ? od : `${od} – ${doRoku}`],
    p.km2 ? [`Rozloha v roce ${rokText(rok)}`, `asi ${cislo.format(Math.round(p.km2 / 1000) * 1000)} km²`] : null,
  ].filter(Boolean);
}
