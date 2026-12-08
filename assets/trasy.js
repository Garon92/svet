// Cesty po glóbu: kudy teče kapka vody řekou až do moře a kudy se stěhují zvířata. Trasa se nakreslí na glóbus,
// po ní jede značka a kamera ji sleduje; u důležitých míst se ukáže popisek (v režimu „Čti mi nahlas“ se přečte).
// Trasy jsou zjednodušené (body podle měst a míst, kudy řeka teče nebo kudy zvířata táhnou).
import { Marker } from './vendor/maplibre-gl/maplibre-gl.mjs';
import { h } from './dom.js?v=f2a3ccba';
import { ctiSam } from './hlas.js?v=f2a3ccba';

export const KAPKY = [
  {
    id: 'vltava', nazev: 'Z Vltavy do Severního moře', ikona: '💧', zoom: 6.4, barva: '#4fb3ff', body: [
      [13.82, 48.97, 'Pramen Vltavy na Šumavě – kapka začíná cestu.'], [13.96, 48.82], [14.03, 48.73, 'Lipno – rozlohou největší přehrada v Česku.'],
      [14.315, 48.81, 'Český Krumlov – Vltava se vine kolem zámku.'], [14.474, 48.975, 'České Budějovice.'], [14.36, 49.17],
      [14.22, 49.38, 'Orlík – přehrada pod zámkem.'], [14.37, 49.75], [14.42, 50.08, 'Praha – Vltava teče pod Karlovým mostem.'], [14.37, 50.25],
      [14.47, 50.355, 'Mělník – Vltava se vlévá do Labe. Dál kapka pluje Labem.'], [14.32, 50.51], [14.03, 50.66, 'Ústí nad Labem.'],
      [14.2, 50.78, 'Děčín – Labe opouští Česko.'], [13.74, 51.05, 'Drážďany v Německu.'], [12.7, 51.6], [11.63, 52.13, 'Magdeburk.'],
      [11.0, 52.9], [10.4, 53.35], [9.99, 53.55, 'Hamburk – velký přístav, kam připlouvají lodě z celého světa.'], [9.2, 53.82],
      [8.7, 53.87, 'Cuxhaven – Labe je tu široké jako moře.'], [8.2, 54.05, 'Severní moře – kapka doplula do moře! Urazila asi 1 200 km.'],
    ],
  },
  {
    id: 'dunaj', nazev: 'Dunajem do Černého moře', ikona: '💧', zoom: 5.6, barva: '#4fb3ff', body: [
      [8.5, 47.95, 'Donaueschingen – Dunaj začíná v Černém lese v Německu.'], [9.99, 48.4, 'Ulm.'], [11.4, 48.75], [12.1, 49.02, 'Řezno.'],
      [13.46, 48.57, 'Pasov – Dunaj vtéká do Rakouska.'], [14.29, 48.31, 'Linec.'], [15.2, 48.2], [16.37, 48.21, 'Vídeň.'],
      [17.11, 48.14, 'Bratislava – Dunaj teče kolem hradu.'], [17.9, 47.75], [18.9, 47.8, 'Ostřihom – Dunajský ohyb.'],
      [19.05, 47.5, 'Budapešť – Dunaj dělí Budín a Pešť.'], [18.9, 46.5], [19.0, 45.6], [20.45, 44.82, 'Bělehrad – Dunaj se spojuje se Sávou.'],
      [21.5, 44.75], [22.5, 44.65, 'Železná vrata – Dunaj se prodírá horami.'], [23.0, 43.95], [24.5, 43.7],
      [25.95, 43.85, 'Ruse – Dunaj je hranicí Bulharska a Rumunska.'], [27.6, 44.1], [27.95, 44.6], [27.97, 45.27], [28.05, 45.43, 'Galați – velký přístav na Dunaji v Rumunsku.'], [28.8, 45.18],
      [29.6, 45.2, 'Delta Dunaje – ráj pelikánů a dalších ptáků.'], [29.75, 45.15, 'Černé moře – po 2 850 km je kapka v moři! Protekla deseti státy.'],
    ],
  },
  {
    id: 'nil', nazev: 'Nilem do Středozemního moře', ikona: '💧', zoom: 4.6, barva: '#4fb3ff', body: [
      [33.2, 0.42, 'Viktoriino jezero – rozlohou největší jezero Afriky, odtud teče Bílý Nil.'], [32.6, 2.3], [31.6, 4.85, 'Džuba v Jižním Súdánu.'],
      [31.0, 7.5, 'Súdd – obří bažiny plné papyru.'], [32.5, 9.5], [32.53, 15.6, 'Chartúm – Bílý Nil se tu spojuje s Modrým Nilem.'],
      [33.6, 17.6], [31.5, 18.5], [32.6, 20.5], [32.9, 24.09, 'Asuán – obří přehrada a Násirovo jezero.'],
      [32.64, 25.69, 'Luxor – chrámy a hrobky faraonů.'], [31.3, 27.5], [31.24, 30.04, 'Káhira – kousek odsud stojí pyramidy v Gíze.'],
      [30.9, 30.8], [30.6, 31.45, 'Delta Nilu – úrodná zem, kde žije většina Egypťanů.'], [30.5, 31.6, 'Středozemní moře – od Viktoriina jezera urazila kapka asi 5 600 km! Celý Nil je jedna z nejdelších řek světa.'],
    ],
  },
];

export const MIGRACE = [
  {
    id: 'cap', nazev: 'Čáp bílý', ikona: '🐦', zoom: 3.2, barva: '#ffffff',
    text: 'Čápi z Česka odlétají v srpnu přes Bospor a Izrael až do Afriky – přes 10 000 km. V březnu se vracejí ke svým hnízdům.',
    body: [[15.5, 49.8, 'Hnízdo v Česku – čápi odlétají v srpnu.'], [17.5, 48.5], [21, 45.5], [25.5, 43], [29, 41.1, 'Bospor – přes moře čápi neradi létají, tak táhnou kolem.'],
      [32.5, 38.5], [36, 36], [35, 32, 'Izrael – tudy na podzim proletí statisíce čápů.'], [33, 28.5], [32.6, 24.5], [32.5, 15.6, 'Súdán.'], [33, 8],
      [35, 0, 'Východní Afrika.'], [33, -10], [29, -20], [28, -26.2, 'Jižní Afrika – u nás je zima, tady léto. V březnu letí zpátky!']],
  },
  {
    id: 'rybak', nazev: 'Rybák dlouhoocasý', ikona: '🕊️', zoom: 2.4, barva: '#d6f0ff',
    text: 'Nejdelší stěhování ze všech zvířat: každý rok z Arktidy do Antarktidy a zpátky – přes 70 000 km. Zažije tak dvě léta za rok.',
    body: [[-40, 72, 'Grónsko – rybáci hnízdí v Arktidě.'], [-30, 60], [-20, 45], [-18, 30, 'Podél pobřeží Afriky.'], [-15, 15], [-5, 0], [0, -15], [5, -35], [10, -55],
      [0, -68, 'Antarktida – tady je teď léto. Za rok ulétnou přes 70 000 km!']],
  },
  {
    id: 'keporkak', nazev: 'Keporkak', ikona: '🐋', zoom: 3, barva: '#8fd0ff',
    text: 'Velryby keporkaci se v létě krmí krilem u Antarktidy a na zimu plavou 8 000 km k teplým břehům Ameriky, kde se rodí mláďata.',
    body: [[-62, -64, 'Antarktida – keporkaci se tu krmí drobným krilem.'], [-68, -58], [-78, -54], [-77, -40], [-78, -25], [-80, -10], [-79, 4, 'Kolumbie a Panama – teplé moře, tady se rodí mláďata.']],
  },
  {
    id: 'monarcha', nazev: 'Motýl monarcha', ikona: '🦋', zoom: 3.4, barva: '#ffb347',
    text: 'Malí motýli letí na podzim 4 000 km z Kanady do hor v Mexiku. Na jedné jedli jich spí tisíce. Zpátky to zvládnou až jejich vnoučata.',
    body: [[-79.4, 44.5, 'Kanada – motýli vyrážejí na podzim.'], [-83, 40], [-90, 35], [-97, 30], [-100, 25], [-100.2, 19.6, 'Hory v Mexiku – na jedné jedli jich spí tisíce.']],
  },
  {
    id: 'sob', nazev: 'Sob karibu', ikona: '🦌', zoom: 4.8, barva: '#c9a27e',
    text: 'Statisíce sobů táhnou tundrou Aljašky a Kanady – na jaře k moři, kde se rodí mláďata, na podzim zpátky do lesů. Za rok ujdou až 5 000 km.',
    body: [[-141, 66.5, 'Lesy Yukonu – tady sobi přezimují.'], [-142, 67.5], [-143.5, 68.6], [-145, 69.6, 'Pobřeží Severního ledového oceánu – tady se rodí mláďata.']],
  },
  {
    id: 'pakone', nazev: 'Pakoně', ikona: '🐃', zoom: 6.4, barva: '#e8c07a',
    text: 'Velká migrace v Africe: přes milion pakoní a zeber putuje dokola za deštěm a čerstvou trávou. Cestou přebrodí řeku Mara plnou krokodýlů.',
    body: [[34.8, -2.6, 'Serengeti v Tanzanii – v období dešťů.'], [34.6, -2.0], [34.9, -1.6], [35.1, -1.45, 'Masai Mara v Keni – v létě, za trávou. Přes řeku Mara!'],
      [35.3, -1.9], [35.2, -2.8], [34.8, -2.6, 'A zase zpátky – dokola celý rok.']],
  },
];

const RAD = Math.PI / 180;
const km = (a, b) => 6371 * 2 * Math.asin(Math.sqrt(Math.sin(((b[1] - a[1]) * RAD) / 2) ** 2
  + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin(((b[0] - a[0]) * RAD) / 2) ** 2));

// Bod na trase ve vzdálenosti d (km od začátku).
function naTrase(body, delky, d) {
  let i = delky.findIndex((x) => x >= d);
  if (i < 0) return [...body.at(-1), body.length - 1]; // za koncem trasy (zaokrouhlení)
  if (i === 0) i = 1;
  const a = body[i - 1];
  const b = body[i];
  const t = (d - delky[i - 1]) / Math.max(1e-6, delky[i] - delky[i - 1]);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, i];
}

class Trasy {
  constructor({ map, zobrazStav }) {
    this.map = map;
    this.zobrazStav = zobrazStav;
    this.znacky = [];
    this.zapnuto = false;
  }

  // ------------------------------------------------------------------ vrstva stěhování zvířat
  pridejVrstvy() {
    if (this.map.getSource('migrace')) return;
    this.map.addSource('migrace', {
      type: 'geojson', data: {
        type: 'FeatureCollection',
        features: MIGRACE.map((m) => ({ type: 'Feature', properties: { id: m.id, barva: m.barva }, geometry: { type: 'LineString', coordinates: m.body.map((b) => [b[0], b[1]]) } })),
      },
    });
    this.map.addLayer({
      id: 'migrace', type: 'line', source: 'migrace', layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ['get', 'barva'], 'line-width': 2.4, 'line-opacity': 0.75, 'line-dasharray': [2, 2] },
    });
  }

  nastav(zap, { onKlik } = {}) {
    this.zapnuto = zap;
    cancelAnimationFrame(this.smycka);
    for (const z of this.znacky) z.remove();
    this.znacky = [];
    if (!zap) {
      if (this.map.getLayer('migrace')) this.map.setLayoutProperty('migrace', 'visibility', 'none');
      return;
    }
    this.pridejVrstvy();
    this.map.setLayoutProperty('migrace', 'visibility', 'visible');
    // Zvířata jedou po svých trasách dokola.
    const pohyb = MIGRACE.map((m) => {
      const body = m.body.map((b) => [b[0], b[1]]);
      const delky = [0];
      for (let i = 1; i < body.length; i += 1) delky.push(delky[i - 1] + km(body[i - 1], body[i]));
      const el = h('button', { type: 'button', class: 'trasa-znacka', title: m.nazev, 'aria-label': m.nazev, onclick: (e) => { e.stopPropagation(); onKlik?.(m); } }, m.ikona);
      const znacka = new Marker({ element: el }).setLngLat(body[0]).addTo(this.map);
      this.znacky.push(znacka);
      return { m, body, delky, znacka };
    });
    const start = performance.now();
    const krok = (cas) => {
      if (!this.zapnuto) return;
      for (const p of pohyb) {
        const t = (((cas - start) / 24_000) + p.delky.at(-1) % 1) % 1;
        const [x, y] = naTrase(p.body, p.delky, t * p.delky.at(-1));
        p.znacka.setLngLat([x, y]);
      }
      this.smycka = requestAnimationFrame(krok);
    };
    this.smycka = requestAnimationFrame(krok);
    this.zobrazStav?.('🐾 Stěhování zvířat: klepni na zvíře a poleť s ním.', 6000);
  }

  // ------------------------------------------------------------------ prohlídka trasy (kapka i zvířata)
  prohlidka(trasa, { onKonec } = {}) {
    this.ukonciProhlidku();
    const body = trasa.body.map((b) => [b[0], b[1]]);
    const delky = [0];
    for (let i = 1; i < body.length; i += 1) delky.push(delky[i - 1] + km(body[i - 1], body[i]));
    const celkem = delky.at(-1);
    const trvani = Math.min(48_000, Math.max(26_000, celkem * 8)); // ms
    const zdroj = 'trasa-stopa';
    if (!this.map.getSource(zdroj)) {
      this.map.addSource(zdroj, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      this.map.addLayer({ id: zdroj, type: 'line', source: zdroj, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'barva'], 'line-width': 4, 'line-opacity': 0.9 } });
    }
    this.map.setLayoutProperty(zdroj, 'visibility', 'visible');
    const el = h('div', { class: 'trasa-znacka velka', 'aria-hidden': 'true' }, trasa.ikona);
    const znacka = new Marker({ element: el }).setLngLat(body[0]).addTo(this.map);
    const popisek = h('p', { class: 'trasa-popisek' }, trasa.text || '');
    const pauza = h('button', { type: 'button', class: 'tlacitko-sekundarni' }, '⏸ Pauza');
    const panel = h('div', { class: 'panel trasa-panel', role: 'dialog', 'aria-label': trasa.nazev },
      h('div', { class: 'cesta-svetlem-hlava' }, h('strong', {}, `${trasa.ikona} ${trasa.nazev}`), h('span', {}),
        h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Ukončit', onclick: () => this.ukonciProhlidku() }, '×')),
      popisek, h('div', { class: 'info-tlacitka' }, pauza));
    document.body.append(panel);
    let stoji = false;
    let ubehlo = 0;
    let posledni = performance.now();
    pauza.addEventListener('click', () => {
      stoji = !stoji;
      pauza.textContent = stoji ? '▶ Pokračovat' : '⏸ Pauza';
    });
    let ukazanyBod = -1;
    this.map.jumpTo({ center: body[0], zoom: trasa.zoom, pitch: 0, bearing: 0 });
    const krok = (cas) => {
      if (!this.prohlidkaBezi) return;
      // Na pomalém zařízení (dlouhé snímky) se pohyb zpomalí, místo aby kapka přeskakovala zastávky.
      const dt = Math.min(100, cas - posledni);
      posledni = cas;
      if (!stoji) ubehlo += dt;
      const t = Math.min(1, ubehlo / trvani);
      const [x, y, i] = naTrase(body, delky, t * celkem);
      znacka.setLngLat([x, y]);
      if (!stoji) this.map.jumpTo({ center: [x, y] });
      this.map.getSource(zdroj)?.setData({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: { barva: trasa.barva }, geometry: { type: 'LineString', coordinates: [...body.slice(0, i), [x, y]] } }] });
      // Popisek u důležitého místa, kolem kterého se právě projelo.
      for (let j = Math.min(i, trasa.body.length - 1); j >= 0; j -= 1) {
        if (trasa.body[j][2] && delky[j] <= t * celkem + 1) {
          if (j !== ukazanyBod) {
            ukazanyBod = j;
            popisek.textContent = trasa.body[j][2];
            ctiSam(trasa.body[j][2], { zpozdeni: 150 });
          }
          break;
        }
      }
      if (t >= 1) {
        this.prohlidkaBezi = false;
        pauza.textContent = '↻ Znovu';
        pauza.onclick = () => this.prohlidka(trasa, { onKonec });
        onKonec?.();
        return;
      }
      this.smyckaProhlidky = requestAnimationFrame(krok);
    };
    this.prohlidkaBezi = true;
    this.prohlidkaPrvky = { znacka, panel };
    this.smyckaProhlidky = requestAnimationFrame(krok);
  }

  ukonciProhlidku() {
    this.prohlidkaBezi = false;
    cancelAnimationFrame(this.smyckaProhlidky);
    this.prohlidkaPrvky?.znacka.remove();
    this.prohlidkaPrvky?.panel.remove();
    this.prohlidkaPrvky = null;
    if (this.map.getLayer('trasa-stopa')) this.map.setLayoutProperty('trasa-stopa', 'visibility', 'none');
  }
}

export function vytvor(api) {
  return new Trasy(api);
}
