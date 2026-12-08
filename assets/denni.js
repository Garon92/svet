// Otázka dne: každý den jedna nová otázka (vybírá se podle data, takže je pro všechny stejná)
// a série dní v řadě. Pamatuje si to prohlížeč.
import { h, vlna } from './dom.js?v=040ce876';
import { castiPrvku, ctiNahlas, ctiSam, mluv, sHlasem, tlacitkoHlas } from './hlas.js?v=040ce876';
import { zvuk } from './efekty.js?v=040ce876';
import { SVATKY } from './kultura.js?v=040ce876';
import { JAZYKY } from './kvizdata.js?v=040ce876';

const KLIC = 'globus-den';
const MESICE = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
const SVETADILY = {
  evropa: 'Evropa', asie: 'Asie', afrika: 'Afrika', severni_amerika: 'Severní Amerika', jizni_amerika: 'Jižní Amerika', oceanie: 'Austrálie a Oceánie',
};
// Světadíl nálezu dinosaura (pole stat v dinosauri.json) a zmínky světadílů v popisu zvířete.
const KONT_NALEZU = {
  USA: 'sev_am', Kanada: 'sev_am', Mongolsko: 'as', Čína: 'as', Indie: 'as', Argentina: 'jiz_am', Německo: 'eu', 'Velká Británie': 'eu', Česko: 'eu', Belgie: 'eu',
  Tanzanie: 'af', Egypt: 'af', Maroko: 'af', Austrálie: 'oc', Antarktida: 'an',
};
const ZMINKY_SVETADILU = {
  evropa: /Evrop|Arktid|dalekém severu/, asie: /Asi[eií]|Arktid|dalekém severu/, afrika: /Afri[kc]/, severni_amerika: /Severní Ameri|Arktid|dalekém severu/,
  jizni_amerika: /Jižní Ameri/, oceanie: /Austráli|Oceáni|Zéland/,
};
const cislo = new Intl.NumberFormat('cs-CZ');
const naKm2 = (v) => (v < 10 ? Math.round(v * 10) / 10 : Math.round(v)); // malé státy s desetinou (Vatikán 0,4 km²)
const dni = (n) => (n === 1 ? '1 den' : n >= 2 && n <= 4 ? `${n} dny` : `${n} dní`);

const datum = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function vcera() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return datum(d);
}
// Náhoda podle data: z textu číslo (FNV-1a), z čísla posloupnost (mulberry32).
function nahodaPro(text) {
  let s = 2166136261;
  for (const z of text) s = Math.imul(s ^ z.charCodeAt(0), 16777619) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const vyber = (rng, pole) => pole[Math.floor(rng() * pole.length)];
function zamichej(rng, pole) {
  const a = [...pole];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function vPolygonu(g, [x, y]) {
  let uvnitr = false;
  for (const polygon of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) {
    for (const ring of polygon) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) uvnitr = !uvnitr;
      }
    }
  }
  return uvnitr;
}

function nacti() {
  try { return JSON.parse(localStorage.getItem(KLIC) || '{}'); } catch { return {}; }
}

// [otázka, správně, [špatně ×3], planeta k ukázání]
const OTAZKY_VESMIR = [
  ['Která planeta je největší ve Sluneční soustavě?', 'Jupiter', ['Saturn', 'Neptun', 'Země'], 'jupiter'],
  ['Která planeta je nejblíž Slunci?', 'Merkur', ['Venuše', 'Mars', 'Země'], 'merkur'],
  ['Která planeta je nejteplejší?', 'Venuše', ['Merkur', 'Mars', 'Jupiter'], 'venuse'],
  ['Kam se v roce 1969 poprvé dostali lidé?', 'na Měsíc', ['na Mars', 'na Venuši', 'na Merkur'], 'mesic'],
  ['Kde je největší sopka Sluneční soustavy – Olympus Mons?', 'na Marsu', ['na Měsíci', 'na Zemi', 'na Venuši'], 'mars'],
  ['Která planeta leží na boku a kutálí se kolem Slunce jako sud?', 'Uran', ['Neptun', 'Saturn', 'Mars'], 'uran'],
  ['Na které planetě fouká nejsilnější vítr?', 'Neptun', ['Jupiter', 'Země', 'Merkur'], 'neptun'],
  ['Která planeta má nejvíc měsíců?', 'Saturn', ['Jupiter', 'Mars', 'Země'], 'saturn'],
  ['Proč je Mars červený?', 'má rezavý prach', ['je na něm láva', 'je moc horký', 'svítí na něj Slunce'], 'mars'],
  ['Jak daleko je Měsíc od Země?', 'asi 384 000 km', ['asi 3 840 km', 'asi 38 milionů km', 'asi 1 000 km'], 'mesic'],
];
// [otázka, správně, [špatně ×3], rok mapy minulosti]
const OTAZKY_DEJINY = [
  ['Ve kterém roce vzniklo Československo?', 'v roce 1918', ['v roce 1648', 'v roce 1812', 'v roce 1993'], 1925],
  ['Kdo byl prvním prezidentem Československa?', 'Tomáš Garrigue Masaryk', ['Karel IV.', 'Napoleon', 'Přemysl Otakar II.'], 1925],
  ['Kdy se Československo rozdělilo na Česko a Slovensko?', '1. ledna 1993', ['28. října 1918', 'v roce 1648', 'v roce 1812'], 1993],
  ['Kdo vyhrál roku 1805 bitvu u Slavkova?', 'Napoleon', ['Karel IV.', 'Karel Veliký', 'Svatopluk'], 1812],
  ['Kdo přinesl na Velkou Moravu slovanské písmo?', 'Konstantin a Metoděj', ['Karel IV. a Eliška', 'Napoleon a Josefína', 'Masaryk a Beneš'], 880],
  ['Kde začala roku 1618 třicetiletá válka?', 'v Praze', ['ve Vídni', 'v Paříži', 'v Londýně'], 1648],
  ['Kdo doplul roku 1492 do Ameriky?', 'Kryštof Kolumbus', ['Vasco da Gama', 'Roald Amundsen', 'Fernão de Magalhães'], 1500],
  ['Kterému králi se říkalo „železný a zlatý“?', 'Přemyslu Otakarovi II.', ['Karlu IV.', 'Vladislavu Jagellonskému', 'Karlu Velikému'], 1270],
  ['Který panovník založil v Praze univerzitu?', 'Karel IV.', ['Napoleon', 'Svatopluk', 'Karel Veliký'], 1378],
];
const ERA_TEXT = {
  117: 'Římská říše byla tehdy největší ve svých dějinách.', 880: 'Velkomoravská říše byla nejmocnějším slovanským státem.',
  1270: 'Přemysl Otakar II. vládl od Krkonoš až k Jadranu.', 1378: 'Praha byla sídlem císaře Karla IV.',
  1500: 'Evropané právě objevovali Ameriku a cestu do Indie.', 1648: 'Vestfálský mír ukončil třicetiletou válku.',
  1812: 'Napoleon ovládl většinu Evropy.', 1914: 'Naše země patřily do Rakouska-Uherska.', 1925: 'Československo vzniklo 28. října 1918.',
  1960: 'Evropu rozdělovala železná opona.', 1993: '1. ledna 1993 vzniklo samostatné Česko.',
};

export class OtazkaDne {
  /** @param {object} api – info(), data(soubor), ukazStat(id), ukazBod([lon, lat], zoom), onOdpoved(serie) */
  constructor(api) {
    this.api = api;
    this.d = nacti();
  }

  uloz() {
    try { localStorage.setItem(KLIC, JSON.stringify(this.d)); } catch { /* soukromé okno */ }
  }

  // Série platí, když byla odpověď dnes nebo včera (jinak už se přerušila).
  get serie() { return this.d.posledni === datum() || this.d.posledni === vcera() ? this.d.serie || 0 : 0; }
  get nejdelsi() { return this.d.nejdelsi || 0; }
  get hotovo() { return this.d.dnes?.datum === datum(); }

  // Připomenout jednou denně (vrací true jen poprvé za den).
  pripomenout() {
    if (this.hotovo || this.d.pripomenuto === datum()) return false;
    this.d.pripomenuto = datum();
    this.uloz();
    return true;
  }

  // Dnešní otázka – pro stejné datum vždy stejná.
  async otazka(den = datum()) {
    if (this.cache?.den === den) return this.cache.otazka;
    const rng = nahodaPro(`globus-${den}`);
    const info = this.api.info();
    const staty = Object.entries(info).filter(([, s]) => s.stat && s.mesta?.length && (s.obyvatel || 0) >= 300_000)
      .map(([id, s]) => ({ id, ...s }));
    const druhy = ['mesto', 'vlajka', 'vetsi', 'lide', 'rekord', 'zvire', 'kraj'];
    // Nové druhy otázek až od data, kdy přibyly – dřívější (i dnešní) otázky se tak nezmění.
    if (den >= '2026-12-01') druhy.push('jidlo');
    if (den >= '2026-12-02') druhy.push('svatek', 'hrad', 'anglicky');
    if (den >= '2026-12-03') druhy.push('soused', 'jazyk');
    if (den >= '2026-12-04') druhy.push('planeta', 'minulost', 'dino');
    if (den >= '2026-12-05') druhy.push('ceskoMesto', 'dalnice'); // víc otázek o Česku (H091)
    let otazka = null;
    for (let pokus = 0; !otazka && pokus < 12; pokus++) {
      otazka = await this.sestav(vyber(rng, druhy), rng, staty).catch(() => null);
    }
    if (otazka) this.cache = { den, otazka }; // nepovedenou (bez internetu) zkusit příště znovu
    return otazka;
  }

  async sestav(druh, rng, staty) {
    const zKontinentu = (kont, bez) => staty.filter((s) => s.kont === kont && s.id !== bez);
    // Vesmír, minulost a pravěk – po odpovědi tlačítko přepne glóbus na planetu, do mapy té doby nebo do pravěku.
    if (druh === 'planeta') {
      const [text, spravne, jine, planeta] = vyber(rng, OTAZKY_VESMIR);
      const moznosti = zamichej(rng, [spravne, ...jine]);
      const p = this.api.planety?.[planeta];
      return {
        text, moznosti, spravne: moznosti.indexOf(spravne), vysvetleni: p ? `${p.nazev}: ${p.uvod}` : spravne,
        akce: { planeta }, akceText: `🪐 Ukázat ${p ? `– ${p.nazev}` : 'na glóbu'}`,
      };
    }
    if (druh === 'minulost') {
      // Buď „kdo tu vládl“ (z map minulosti), nebo otázka z dějin Česka.
      if (rng() < 0.5) {
        const [text, spravne, jine, rok] = vyber(rng, OTAZKY_DEJINY);
        const moznosti = zamichej(rng, [spravne, ...jine]);
        return { text, moznosti, spravne: moznosti.indexOf(spravne), vysvetleni: `${spravne}. ${ERA_TEXT[rok] || ''}`.trim(), akce: { rok, stat: 'CZE' }, akceText: `📜 Ukázat mapu roku ${rok}` };
      }
      const m = await this.api.data('dejiny_staty.json');
      const radky = m.staty.CZE || [];
      const roky = m.roky.map((rok, i) => [rok, radky[i]?.[0]]).filter(([, r]) => r);
      const [rok, [nazev, , rise]] = vyber(rng, roky);
      const jine = zamichej(rng, [...new Set(roky.map(([, r]) => r[0]).filter((n) => n !== nazev))]).slice(0, 3);
      if (jine.length < 3) return null;
      const moznosti = zamichej(rng, [nazev, ...jine]);
      return {
        text: `Komu patřilo území dnešního Česka v roce ${rok}?`, moznosti, spravne: moznosti.indexOf(nazev),
        vysvetleni: `V roce ${rok}: ${nazev}. ${ERA_TEXT[rok] || ''}`.trim(), akce: { rok, stat: 'CZE', rise }, akceText: `📜 Ukázat mapu roku ${rok}`,
      };
    }
    if (druh === 'dino') {
      const dd = await this.api.data('dinosauri.json');
      const dino = dd.features.filter((f) => !f.properties.jine && KONT_NALEZU[f.properties.stat]);
      const f = vyber(rng, dino);
      const pp = f.properties;
      // Špatné možnosti jen z jiných světadílů – tyranosaura našli v USA i v Kanadě, velociraptora v Mongolsku i v Číně.
      const jine = zamichej(rng, [...new Set(dino.map((x) => x.properties.stat).filter((s) => KONT_NALEZU[s] !== KONT_NALEZU[pp.stat]))]).slice(0, 3);
      if (jine.length < 3) return null;
      const moznosti = zamichej(rng, [pp.stat, ...jine]);
      return {
        text: `${pp.ikona || '🦕'} Kde našli zkameněliny dinosaura ${pp.n.toLowerCase()}?`, moznosti, spravne: moznosti.indexOf(pp.stat),
        vysvetleni: `${pp.n} – ${pp.misto} (${pp.stat}). Žil asi před ${pp.ma} miliony let. ${pp.fakt || ''}`.trim(),
        akce: { ma: pp.era, dino: pp.n }, akceText: '🦕 Ukázat v pravěku',
      };
    }
    if (druh === 'mesto' || druh === 'vlajka') {
      const s = vyber(rng, druh === 'vlajka' ? staty.filter((x) => x.iso2) : staty);
      const jine = zamichej(rng, zKontinentu(s.kont, s.id).filter((x) => (druh === 'vlajka' ? x.iso2 : x.mesta[0] !== s.mesta[0]))).slice(0, 3);
      if (jine.length < 3) return null;
      const moznosti = zamichej(rng, [s, ...jine]);
      return druh === 'mesto'
        ? {
          text: `Jaké je hlavní město státu ${s.name}?`, moznosti: moznosti.map((x) => x.mesta[0]), spravne: moznosti.indexOf(s),
          vysvetleni: `${s.mesta[0]} je hlavní město státu ${s.name}.`, stat: s.id,
        }
        : {
          text: 'Čí je tahle vlajka?', vlajka: s.iso2, moznosti: moznosti.map((x) => x.name), spravne: moznosti.indexOf(s),
          vysvetleni: `Je to vlajka státu ${s.name}${s.mesta?.[0] ? ` – hlavní město ${s.mesta[0]}` : ''}.`, stat: s.id,
        };
    }
    if (druh === 'vetsi' || druh === 'lide') {
      const a = vyber(rng, staty);
      const klic = druh === 'vetsi' ? 'rozloha' : 'obyvatel';
      const b = vyber(rng, zKontinentu(a.kont, a.id).filter((x) => x[klic] && a[klic] && Math.max(x[klic], a[klic]) / Math.min(x[klic], a[klic]) >= 1.3));
      if (!b) return null;
      const moznosti = zamichej(rng, [a, b]);
      const vitez = a[klic] > b[klic] ? a : b;
      const hodnota = (s) => (druh === 'vetsi' ? `${cislo.format(naKm2(s.rozloha))} km²` : `${cislo.format(Math.round(s.obyvatel / 1000) * 1000)} lidí`);
      return {
        text: druh === 'vetsi' ? 'Který stát je větší?' : 'Ve kterém státě žije víc lidí?', moznosti: moznosti.map((x) => x.name),
        spravne: moznosti.indexOf(vitez), vysvetleni: `${a.name}: ${hodnota(a)}, ${b.name}: ${hodnota(b)}.`, stat: vitez.id,
      };
    }
    if (druh === 'rekord') {
      const d = await this.api.data('rekordy.json');
      const r = vyber(rng, d.features);
      const stejne = d.features.filter((f) => f.properties.skupina === r.properties.skupina && f !== r);
      const moznosti = zamichej(rng, [r, ...zamichej(rng, stejne).slice(0, 3)]);
      const pp = r.properties;
      return {
        text: `Čím je výjimečné místo „${pp.misto}“?`, moznosti: moznosti.map((f) => f.properties.nazev), spravne: moznosti.indexOf(r),
        vysvetleni: `${pp.misto}: ${pp.nazev.toLowerCase()} – ${pp.hodnota}.`, bod: r.geometry.coordinates, zoom: 5,
      };
    }
    if (druh === 'zvire') {
      const [z, geo] = await Promise.all([this.api.data('zvirata.json'), this.api.data('staty_hruby.json')]);
      const info = this.api.info();
      const zvirata = new Map();
      for (const f of z.features) (zvirata.get(f.properties.name) || zvirata.set(f.properties.name, []).get(f.properties.name)).push(f);
      const [jmeno, body] = vyber(rng, [...zvirata.entries()]);
      // Na kterých světadílech zvíře žije (podle bodů v datech).
      const staty = body.map((f) => geo.features.find((s) => {
        const [w, so, e, n] = info[s.properties.id]?.bbox || [-180, -90, 180, 90];
        const [x, y] = f.geometry.coordinates;
        return x >= w && x <= e && y >= so && y <= n && vPolygonu(s.geometry, f.geometry.coordinates);
      })?.properties.id);
      const kontinenty = staty.map((id) => (id ? info[id]?.kont : null));
      // Jen zvířata z jednoho světadílu a mimo státy na dvou světadílech – jinak by odpověď nebyla jednoznačná
      // (medvěd hnědý žije v Evropě, Asii i Americe).
      const spravny = kontinenty.find(Boolean);
      if (!spravny || kontinenty.some((k) => k && k !== spravny) || staty.some((id) => ['RUS', 'KAZ', 'TUR', 'EGY', 'AZE', 'GEO'].includes(id))) return null;
      const f = body[kontinenty.indexOf(spravny)];
      // Světadíly, které zmiňuje popis zvířete („Lesy Evropy a Asie“), se jako špatná odpověď nenabízejí.
      const zije = body.map((b) => b.properties.zije || '').join(' ');
      const jine = zamichej(rng, Object.keys(SVETADILY).filter((k) => !kontinenty.includes(k) && !ZMINKY_SVETADILU[k].test(zije))).slice(0, 3);
      if (jine.length < 3) return null;
      const moznosti = zamichej(rng, [spravny, ...jine]);
      return {
        text: `Na kterém světadílu žije ${f.properties.ikona} ${jmeno.toLowerCase()}?`, moznosti: moznosti.map((k) => SVETADILY[k]),
        spravne: moznosti.indexOf(spravny), vysvetleni: `${jmeno}: ${f.properties.zije}.`, bod: f.geometry.coordinates, zoom: 3.5,
      };
    }
    if (druh === 'jidlo') {
      const d = await this.api.data('jidla.json');
      const j = vyber(rng, d.features).properties;
      const s = staty.find((x) => x.id === j.id) || { id: j.id, ...this.api.info()[j.id] };
      if (!s.name) return null;
      // Špatné možnosti: jiné státy se svým jídlem, nejraději ze stejného světadílu
      // (ne ty, kde se totéž jídlo běžně jí taky – arepa je z Kolumbie i Venezuely, guláš známe i u nás).
      const stejne = new Set([...d.features.filter((f) => f.properties.n === j.n).map((f) => f.properties.id), ...(j.jinde || [])]);
      const sJidlem = new Set(d.features.map((f) => f.properties.id).filter((id) => !stejne.has(id)));
      const jine = zamichej(rng, staty.filter((x) => sJidlem.has(x.id) && x.kont === s.kont));
      const doplnek = zamichej(rng, staty.filter((x) => sJidlem.has(x.id) && !jine.includes(x)));
      const moznosti = zamichej(rng, [s, ...[...jine, ...doplnek].slice(0, 3)]);
      if (moznosti.length < 4) return null;
      return {
        text: `Odkud je tohle jídlo? ${j.ikona} ${j.n}`, moznosti: moznosti.map((x) => x.name), spravne: moznosti.indexOf(s),
        vysvetleni: `${s.name}: ${j.n.toLowerCase()} – ${j.popis}.`, stat: s.id,
      };
    }
    if (druh === 'svatek') {
      // Svátky, které se slaví v jednom až třech státech (ne v Česku – to by bylo moc snadné).
      const info = this.api.info();
      const svatky = SVATKY.filter((s) => s.staty?.length && s.staty.length <= 3 && !s.staty.includes('CZE') && info[s.staty[0]]);
      const s = vyber(rng, svatky);
      const spravny = staty.find((x) => x.id === s.staty[0]) || { id: s.staty[0], ...info[s.staty[0]] };
      const blizko = zamichej(rng, staty.filter((x) => !s.staty.includes(x.id) && x.kont === spravny.kont)).slice(0, 2);
      const daleko = zamichej(rng, staty.filter((x) => !s.staty.includes(x.id) && x.kont !== spravny.kont)).slice(0, 3 - blizko.length);
      const moznosti = zamichej(rng, [spravny, ...blizko, ...daleko]);
      if (moznosti.length < 4) return null;
      const jmeno = typeof s.n === 'function' ? s.n(new Date().getFullYear()) : s.n;
      return {
        text: `Ve kterém státě se slaví ${s.ikona} ${jmeno}?`, moznosti: moznosti.map((x) => x.name), spravne: moznosti.indexOf(spravny),
        vysvetleni: [`${jmeno}${s.kde ? ` – ${s.kde}` : ''}.`, s.co].filter(Boolean).join(' '), stat: spravny.id,
      };
    }
    if (druh === 'hrad') {
      // Jen známé hrady a zámky (nejvíc odkazů na Wikipedii), ať otázka není o neznámé zřícenině.
      const d = await this.api.data('hrady.json');
      const slavne = [...d.features].sort((a, b) => b.properties.linky - a.properties.linky || a.properties.hid - b.properties.hid).slice(0, 150);
      const f = vyber(rng, slavne);
      const p = f.properties;
      const kraje = [...new Map(d.features.map((x) => [x.properties.kraj, x.properties.krajNazev])).entries()].filter(([k, n]) => k && n && k !== p.kraj);
      const moznosti = zamichej(rng, [[p.kraj, p.krajNazev], ...zamichej(rng, kraje).slice(0, 3)]);
      // „zámek Ratibořice“, „hrad Karlštejn“ – název z dat někdy druh už obsahuje („zámek Kroměříž“).
      const nazev = /^(hrad|zámek|zřícenina)\s/i.test(p.n) ? p.n.charAt(0).toLowerCase() + p.n.slice(1)
        : /\s(hrad|zámek)$/i.test(p.n) ? p.n : `${p.typ} ${p.n}`;
      return {
        text: `Ve kterém kraji je ${nazev}?`, moznosti: moznosti.map((x) => x[1]), spravne: moznosti.findIndex((x) => x[0] === p.kraj),
        vysvetleni: `${p.n} (${p.typ}) – ${p.krajNazev}.`, bod: f.geometry.coordinates, zoom: 11,
      };
    }
    if (druh === 'anglicky') {
      const s = vyber(rng, staty.filter((x) => x.en && x.en !== x.name));
      const jine = zamichej(rng, zKontinentu(s.kont, s.id).filter((x) => x.en && x.en !== s.en)).slice(0, 3);
      if (jine.length < 3) return null;
      const moznosti = zamichej(rng, [s, ...jine]);
      return {
        text: `🔤 Jak se anglicky řekne ${s.name}?`, moznosti: moznosti.map((x) => x.en), spravne: moznosti.indexOf(s),
        vysvetleni: `${s.name} se anglicky řekne ${s.en}.`, stat: s.id,
      };
    }
    if (druh === 'soused') {
      const s = vyber(rng, staty.filter((x) => (x.sousede || []).some((id) => staty.some((y) => y.id === id))));
      const sousede = staty.filter((x) => s.sousede.includes(x.id));
      const spravny = vyber(rng, sousede);
      const jine = zamichej(rng, zKontinentu(s.kont, s.id).filter((x) => !s.sousede.includes(x.id))).slice(0, 3);
      if (jine.length < 3) return null;
      const moznosti = zamichej(rng, [spravny, ...jine]);
      return {
        text: `🤝 Který stát sousedí se státem ${s.name}?`, moznosti: moznosti.map((x) => x.name), spravne: moznosti.indexOf(spravny),
        vysvetleni: `${s.name} sousedí se státy: ${sousede.map((x) => x.name).join(', ')}.`, stat: s.id,
      };
    }
    if (druh === 'jazyk') {
      const podleId = new Map(staty.map((x) => [x.id, x]));
      const [id, jazyk, taky = []] = vyber(rng, JAZYKY.filter(([kod]) => podleId.has(kod)));
      const s = podleId.get(id);
      const jine = zamichej(rng, JAZYKY.filter(([kod]) => kod !== id && !taky.includes(kod) && podleId.has(kod))).slice(0, 3).map(([kod]) => podleId.get(kod));
      const moznosti = zamichej(rng, [s, ...jine]);
      return {
        text: `🗣️ Ve kterém státě je hlavním jazykem ${jazyk}?`, moznosti: moznosti.map((x) => x.name), spravne: moznosti.indexOf(s),
        vysvetleni: `${jazyk.charAt(0).toUpperCase()}${jazyk.slice(1)} je hlavním jazykem: ${s.name}.`, stat: s.id,
      };
    }
    // Česko (H091): čím je známé české město a kam vede dálnice – data z rychlých kvízů.
    if (druh === 'ceskoMesto' || druh === 'dalnice') {
      const { CESKA_MISTA, DALNICE } = await import('./kvizy3.js?v=040ce876');
      const sada = druh === 'dalnice' ? DALNICE : CESKA_MISTA;
      const [co, kde, proc] = vyber(rng, sada);
      const spravne = druh === 'dalnice' ? kde : co;
      const moznosti = zamichej(rng, [spravne, ...zamichej(rng, sada.map((x) => (druh === 'dalnice' ? x[1] : x[0])).filter((x) => x !== spravne)).slice(0, 3)]);
      return {
        text: druh === 'dalnice' ? `🛣️ Kam vede dálnice ${co}?` : `🥨 Které české město je známé ${kde}?`,
        moznosti, spravne: moznosti.indexOf(spravne), vysvetleni: proc, stat: 'CZE',
      };
    }
    if (druh === 'kraj') {
      const [m, p] = await Promise.all([this.api.data('cesko_mesta.json'), this.api.data('cesko_popisky.json')]);
      const kraje = new Map(p.features.filter((f) => f.properties.vrstva === 'kraj').map((f) => [f.properties.id, f.properties.name]));
      const mesto = vyber(rng, m.features.filter((f) => f.properties.kraj && f.properties.kraj !== 'CZ-10'));
      const jine = zamichej(rng, [...kraje.keys()].filter((k) => k !== mesto.properties.kraj && k !== 'CZ-10')).slice(0, 3);
      const moznosti = zamichej(rng, [mesto.properties.kraj, ...jine]);
      return {
        text: `Ve kterém kraji leží ${mesto.properties.name}?`, moznosti: moznosti.map((k) => kraje.get(k)), spravne: moznosti.indexOf(mesto.properties.kraj),
        vysvetleni: `${mesto.properties.name} leží v kraji: ${kraje.get(mesto.properties.kraj)}.`, bod: mesto.geometry.coordinates, zoom: 8,
      };
    }
    return null;
  }

  odpovez(i, o) {
    if (this.hotovo) return;
    const ok = i === o.spravne;
    const dnes = datum();
    const serie = this.d.posledni === vcera() ? (this.d.serie || 0) + 1 : 1;
    Object.assign(this.d, {
      posledni: dnes, serie, nejdelsi: Math.max(this.nejdelsi, serie), celkem: (this.d.celkem || 0) + 1,
      spravne: (this.d.spravne || 0) + (ok ? 1 : 0), dnes: { datum: dnes, volba: i, ok },
    });
    this.uloz();
    this.api.onOdpoved?.(serie, ok);
  }

  // Obsah dialogu s otázkou dne.
  async vykresli(el, { onZavri, navic }) {
    const ted = new Date();
    const hlava = (...navic) => h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', {}, `☀️ Otázka dne · ${ted.getDate()}. ${MESICE[ted.getMonth()]}`), ...navic),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít', onclick: onZavri }, '×')));
    el.replaceChildren(hlava(h('p', {}, 'Chystám otázku…')));
    const o = await this.otazka();
    if (!o) {
      el.replaceChildren(hlava(h('p', {}, navigator.onLine ? 'Otázku se nepodařilo připravit.' : '📴 Bez internetu se dnešní otázka nepřipravila – potřebuje data, která v zařízení zatím nejsou.')),
        h('div', { class: 'den-telo' },
          h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.vykresli(el, { onZavri, navic }) }, '↻ Zkusit znovu')),
          navic?.()));
      return;
    }
    const serieText = () => (this.serie ? `🔥 Série: ${dni(this.serie)} v řadě` : 'Odpovídej každý den a sbírej sérii dní v řadě 🔥');
    const stav = h('p', { class: 'den-serie-text' }, serieText());
    const zprava = h('p', { class: 'den-zprava', 'aria-live': 'polite' });
    const ukaz = h('button', {
      type: 'button', class: 'tlacitko-sekundarni', hidden: true,
      onclick: () => { onZavri(); if (o.akce) this.api.ukazAkci?.(o.akce); else if (o.stat) this.api.ukazStat(o.stat); else if (o.bod) this.api.ukazBod(o.bod, o.zoom); },
    }, o.akceText || '🌍 Ukázat na mapě');
    const tlacitka = o.moznosti.map((text, i) => h('button', { type: 'button', class: 'kviz-moznost', onclick: () => vyhodnot(i) }, text));
    const vyhodnot = (i, uzDrive = false) => {
      if (!uzDrive) this.odpovez(i, o);
      const ok = i === o.spravne;
      tlacitka.forEach((b, j) => {
        b.disabled = true;
        if (j === o.spravne) b.classList.add('ok');
        else if (j === i) b.classList.add('spatne');
      });
      zprava.replaceChildren(h('strong', { class: ok ? 'kviz-ok' : '' }, ok ? 'Správně! ' : 'Kdepak. '), vlna(o.vysvetleni), ' ',
        tlacitkoHlas(h, () => castiPrvku(zprava), 'Přečíst vysvětlení'));
      stav.textContent = `${serieText()}. Zítra přijde nová otázka.`;
      ukaz.hidden = false;
      if (!uzDrive) zvuk(ok ? 'ok' : 'chyba');
      if (!uzDrive && (ok || ctiNahlas())) mluv(`${ok ? 'Správně!' : 'Kdepak.'} ${o.vysvetleni}`);
    };
    el.replaceChildren(
      hlava(stav),
      h('div', { class: 'den-telo' },
        o.vlajka ? h('img', { class: 'vlajka vlajka-velka den-vlajka', src: `data/vlajky/${o.vlajka}.png`, alt: 'Vlajka' }) : null,
        h('h3', { class: 'den-otazka' }, o.text, tlacitkoHlas(h, o.text)),
        h('div', { class: `kviz-moznosti${o.moznosti.length === 2 ? ' dve' : ''}` }, ...tlacitka.map((b, i) => sHlasem(b, String(o.moznosti[i])))),
        zprava,
        h('div', { class: 'kviz-tlacitka' }, ukaz),
        navic?.()));
    if (this.hotovo) vyhodnot(this.d.dnes.volba, true);
    else ctiSam(`Otázka dne. ${o.text} ${o.moznosti.map((m, i) => `${i + 1}: ${m}`).join('. ')}.`, { zpozdeni: 500 });
  }
}
