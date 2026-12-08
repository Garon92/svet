// Rychlé kvízy z vrstev a nových dat (K036–K083): společný generátor otázek. Každý kvíz je funkce, která z dat
// (body vrstev, zvířata, krátké historie států…) udělá 10 otázek { q, a, moznosti, vysvetleni }. Rušivé možnosti
// jsou vždycky jiné odpovědi z téže sady – takže k sobě patří (lázně k lázním, státy ke státům).
const zamichej = (pole) => {
  const a = [...pole];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const bez = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const misto = (b) => String(b?.[5] || '').split(' · ')[0].trim();
const druhaCast = (b) => String(b?.[5] || '').split(' · ').slice(1).join(' · ').trim();
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Prostředí zvířat – stejné názvy jako PROSTREDI_ZVIRAT v app.js (legenda vrstvy Zvířata světa).
export const PROSTREDI = {
  savana: 'savany a suché křoviny', step: 'stepi a prérie', poust: 'pouště', prales: 'deštné pralesy', les: 'lesy',
  hory: 'hory', polar: 'polární kraje', more: 'moře a oceány', reky: 'řeky, jezera a mokřady',
};

/** Otázky se 4 možnostmi: rušivé jsou jiné odpovědi ze sady (bez té správné a bez stejně znějících). Otázka, ke které
 *  se nenajdou aspoň tři rušivé možnosti (K295), se vynechá – kvíz nikdy nenabídne jen dvě nebo tři. */
export function sMoznostmi(polozky, vsechnyOdpovedi, n = 10, pocet = 4) {
  const odpovedi = [...new Set(vsechnyOdpovedi.filter(Boolean))];
  if (odpovedi.length < pocet) return [];
  return zamichej(polozky.filter((p) => p.q && p.a)).map((p) => {
    // nenabizet: odpovědi, které by u této otázky byly taky správně (Bělehrad leží i na Sávě).
    const jine = zamichej(odpovedi.filter((x) => bez(x) !== bez(p.a) && !p.nenabizet?.some((y) => bez(y) === bez(x))));
    const moznosti = [p.a];
    for (const x of jine) {
      if (moznosti.length >= pocet) break;
      if (!moznosti.some((y) => bez(y) === bez(x))) moznosti.push(x);
    }
    return { ...p, moznosti: zamichej(moznosti) };
  }).filter((o) => o.moznosti.length >= pocet).slice(0, n);
}

/** Text s „vyškrtnutým“ názvem: slova názvu (od 4 písmen) a jejich tvary se nahradí třemi tečkami. */
export function zamaskuj(text, nazev) {
  let t = String(text ?? '');
  const slova = String(nazev ?? '').split(/[\s,–\-()]+/).filter((w) => w.length >= 4);
  for (const slovo of slova) {
    const kmen = slovo.slice(0, Math.max(4, slovo.length - 2));
    t = t.replace(new RegExp(`${escRe(kmen)}[\\p{L}]*`, 'giu'), '…');
  }
  return t;
}

// Bod v polygonu (paprsek) – stát nebo kraj podle polohy bodu vrstvy.
function vPolygonu(g, [x, y]) {
  const polygony = g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : [];
  for (const poly of polygony) {
    let uvnitr = false;
    for (const ring of poly) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) uvnitr = !uvnitr;
      }
    }
    if (uvnitr) return true;
  }
  return false;
}
export const uzemiBodu = (bod, fc) => (fc?.features || []).find((f) => vPolygonu(f.geometry, bod)) || null;

// ------------------------------------------------------------------ státy: krátká historie a rok vzniku
/** Rok samostatnosti z krátké historie – z věty se slovem „samostatný“ nebo „nezávislost“ (poslední rok v ní). */
export function rokSamostatnosti(text) {
  const vety = String(text ?? '').split(/(?<=[.!?])\s+/).filter((v) => /samostatn|nezávislost/i.test(v));
  const roky = vety.flatMap((v) => [...v.matchAll(/\b(1[0-9]{3}|20[0-2][0-9])\b/g)].map((m) => Number(m[1])));
  return roky.length ? roky[roky.length - 1] : null;
}
export function otazkyHistorieStatu(info, historie, n = 10) {
  const ids = Object.keys(historie || {}).filter((id) => info[id]?.stat);
  const polozky = ids.map((id) => ({
    q: `📜 O kterém státě je řeč? „${zamaskuj(historie[id], info[id].name)}“`, a: info[id].name, vysvetleni: historie[id], id, kont: info[id].kont,
  }));
  // Rušivé státy ze stejného světadílu – ať se nedá hádat podle Afriky nebo Evropy.
  return zamichej(polozky).slice(0, n).map((p) => sMoznostmi([p], ids.filter((id) => info[id].kont === p.kont).map((id) => info[id].name), 1)[0]).filter(Boolean);
}
export function otazkyVznikStatu(info, historie, n = 10) {
  const roky = Object.entries(historie || {}).filter(([id]) => info[id]?.stat).map(([id, t]) => [id, rokSamostatnosti(t)]).filter(([, r]) => r);
  const polozky = roky.map(([id, r]) => ({ q: `📅 Od kterého roku je ${info[id].name} samostatný stát?`, a: String(r), vysvetleni: historie[id] }));
  return sMoznostmi(polozky, roky.map(([, r]) => String(r)), n);
}

// ------------------------------------------------------------------ zvířata: prostředí, potrava, velikost
const zvirataZDat = (fc) => {
  const m = new Map();
  for (const f of fc?.features || []) if (!m.has(f.properties.zid)) m.set(f.properties.zid, f.properties);
  return [...m.values()];
};
// Prostředí, která se překrývají (panda žije v horských lesích, deštný prales je taky les) – nenabízejí se spolu.
const PODOBNE_PROSTREDI = { hory: ['les'], les: ['hory', 'prales'], prales: ['les'], savana: ['step'], step: ['savana'] };
export function otazkyProstrediZvirat(zvirataFc, n = 10) {
  const z = zvirataZDat(zvirataFc).filter((p) => PROSTREDI[p.biom]);
  return sMoznostmi(z.map((p) => ({ q: `Kde žije ${p.ikona} ${p.name}?`, a: PROSTREDI[p.biom], vysvetleni: `${p.name}: ${p.zije}.`,
    nenabizet: (PODOBNE_PROSTREDI[p.biom] || []).map((b) => PROSTREDI[b]) })), Object.values(PROSTREDI), n);
}
export function otazkyPotravaZvirat(zvirataFc, potrava, n = 10) {
  const kratce = (t) => String(t).split(' – ')[0].trim();
  const z = zvirataZDat(zvirataFc).filter((p) => potrava?.[p.name]);
  // Špatná odpověď nesmí obsahovat nic z toho, co zvíře opravdu jí („ovoce“ u gorily, která jí listí, stonky a ovoce).
  const slova = (t) => new Set(String(t).toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length >= 4 && !['hlavně', 'také', 'občas', 'někdy', 'nebo'].includes(w)).map((w) => w.slice(0, 4)));
  const vse = Object.values(potrava || {}).map(kratce);
  return sMoznostmi(z.map((p) => {
    const a = kratce(potrava[p.name]);
    const s = slova(a);
    return { q: `Co jí ${p.ikona} ${p.name}?`, a, vysvetleni: `${p.name} jí ${potrava[p.name]}.`, nenabizet: vse.filter((x) => [...slova(x)].some((w) => s.has(w))) };
  }), vse, n);
}
export function otazkyVelikostZvirat(zvirataFc, velikosti, n = 10) {
  const druh = (jak) => (/rozpětí/.test(jak) ? 'rozpětí křídel' : /délka/.test(jak) ? 'délka' : 'výška');
  const z = zvirataZDat(zvirataFc).filter((p) => velikosti?.[p.name]).map((p) => ({ ...p, jak: druh(velikosti[p.name][0]), m: velikosti[p.name][1] }));
  const otazky = [];
  for (const a of zamichej(z)) {
    if (otazky.length >= n) break;
    const b = zamichej(z).find((x) => x.name !== a.name && x.jak === a.jak && Math.max(x.m, a.m) / Math.min(x.m, a.m) >= 1.3
      && !otazky.some((o) => o.moznosti.includes(`${x.ikona} ${x.name}`) && o.moznosti.includes(`${a.ikona} ${a.name}`)));
    if (!b) continue;
    const vetsi = a.m > b.m ? a : b;
    const slovo = a.jak === 'výška' ? 'vyšší' : a.jak === 'délka' ? 'delší' : 'má větší rozpětí křídel';
    const m = (x) => `${String(x.m).replace('.', ',')} m`;
    otazky.push({ q: `Které zvíře je ${slovo}?`, a: `${vetsi.ikona} ${vetsi.name}`, moznosti: zamichej([`${a.ikona} ${a.name}`, `${b.ikona} ${b.name}`]),
      vysvetleni: `${a.name}: ${a.jak} asi ${m(a)} · ${b.name}: ${b.jak} asi ${m(b)}.` });
  }
  return otazky;
}

// Které zvíře žije v tomhle státě? (K085) – podle míst výskytu z vrstvy Zvířata světa. Rušivá zvířata žijí jen na jiném
// světadíle (obě Ameriky jako jeden, Rusko na dvou) a jen tam – liška, vlk, mýval, velbloud nebo pštros mezi ně nepatří,
// protože žijí (nebo zdivočeli) i jinde.
const ZVIRATA_JEDNOHO_SVETADILU = new Set([
  'Gorila', 'Hroch obojživelný', 'Hyena skvrnitá', 'Krokodýl nilský', 'Lemur kata', 'Mandril', 'Nosorožec tuponosý', 'Okapi', 'Pakůň žíhaný',
  'Slon africký', 'Surikata', 'Zebra', 'Žirafa', 'Šimpanz učenlivý',
  'Aligátor severoamerický', 'Anakonda velká', 'Ara arakanga', 'Bizon americký', 'Jaguár americký', 'Kapybara', 'Kondor andský',
  'Lenochod tříprstý', 'Orel bělohlavý', 'Pásovec devítipásý', 'Puma americká', 'Tapír jihoamerický', 'Tukan obrovský', 'Želva sloní',
  'Panda velká', 'Panda červená', 'Kobra královská', 'Orangutan', 'Varan komodský', 'Jak divoký', 'Irbis horský', 'Slon indický',
  'Klokan rudý', 'Koala medvídkovitý', 'Kivi', 'Ptakopysk podivný', 'Ďábel medvědovitý', 'Zubr evropský', 'Svišť horský',
]);
const oblastiStatu = (id, info) => (id === 'RUS' ? ['evropa', 'asie'] : [/amerika/.test(info[id]?.kont) ? 'amerika' : info[id]?.kont]);
export function otazkyZvireStatu(zvirataFc, info, statyFc, n = 10) {
  const zvirata = new Map(); // jméno → { p, body: [[stát, bod]], oblasti }
  for (const f of zvirataFc?.features || []) {
    const id = uzemiBodu(f.geometry.coordinates, statyFc)?.properties?.id;
    if (!info[id]?.stat) continue;
    const z = zvirata.get(f.properties.name) || { p: f.properties, body: [], oblasti: new Set() };
    z.body.push([id, f.geometry.coordinates]);
    for (const o of oblastiStatu(id, info)) z.oblasti.add(o);
    zvirata.set(f.properties.name, z);
  }
  const vse = [...zvirata.values()];
  const jmeno = (z) => `${z.p.ikona} ${z.p.name}`;
  const otazky = [];
  const staty = new Set();
  for (const z of zamichej(vse)) {
    if (otazky.length >= n) break;
    const [id, bod] = zamichej(z.body).find(([s]) => !staty.has(s)) || [];
    if (!id) continue;
    const ob = oblastiStatu(id, info);
    const rusive = zamichej(vse.filter((x) => ZVIRATA_JEDNOHO_SVETADILU.has(x.p.name) && !ob.some((o) => x.oblasti.has(o)))).slice(0, 3);
    if (rusive.length < 3) continue;
    staty.add(id);
    otazky.push({ q: `🐾 Které z těchto zvířat žije v zemi ${info[id].name}?`, a: jmeno(z), moznosti: zamichej([jmeno(z), ...rusive.map(jmeno)]),
      vysvetleni: z.p.zije ? `${z.p.name}: ${z.p.zije}.` : `${z.p.name} žije i v zemi ${info[id].name}.`, bod });
  }
  return otazky;
}

// ------------------------------------------------------------------ rostliny a vrstvy Česka (místo z podtitulku)
// Kmen místa (Brno → brn, Olomouc → olomo): když je v názvu, otázka by odpověď prozradila („Brněnský drak“).
const prozradi = (nazev, odpoved) => bez(nazev).includes(bez(odpoved).slice(0, Math.max(3, String(odpoved).length - 2)));
export function otazkyKdeJe(body, { otazka, vynech = () => false, n = 10 } = {}) {
  const platne = (body || []).filter((x) => misto(x) && !/^Česko$/.test(misto(x)) && !vynech(x));
  const b = platne.filter((x) => !prozradi(x[0], misto(x)));
  return sMoznostmi(b.map((x) => ({ q: otazka(x), a: misto(x), vysvetleni: x[3], bod: x[1] })), platne.map(misto), n);
}
export function otazkyPodlePopisu(body, { otazka, n = 10 } = {}) {
  const b = (body || []).filter((x) => x[3] && x[0]);
  return sMoznostmi(b.map((x) => ({ q: `${otazka} „${zamaskuj(x[3], x[0])}“`, a: x[0], vysvetleni: x[3], bod: x[1] })), b.map((x) => x[0]), n);
}
export function otazkyVyroba(body, n = 10) {
  const b = (body || []).filter((x) => misto(x) && druhaCast(x));
  return sMoznostmi(b.map((x) => ({ q: `🏭 Které město je známé tím, že se tu vyrábí: ${druhaCast(x)}?`, a: misto(x), vysvetleni: `${x[0]}: ${x[3]}`, bod: x[1] })), b.map(misto), n);
}
// Dvojice „Která je vyšší / Kdo vládl dřív?“ – dvě možnosti, hodnota z podtitulku.
function dvojice(polozky, { otazka, vyhrava, vysvetleni, n = 10, rozdil = () => true }) {
  const otazky = [];
  for (const a of zamichej(polozky)) {
    if (otazky.length >= n) break;
    const b = zamichej(polozky).find((x) => x.nazev !== a.nazev && rozdil(a, x));
    if (!b) continue;
    const v = vyhrava(a, b);
    otazky.push({ q: otazka, a: v.nazev, moznosti: zamichej([a.nazev, b.nazev]), vysvetleni: vysvetleni(a, b) });
  }
  return otazky;
}
// Které zvíře je rychlejší? (K087) – jen dvojice, kde je jedno aspoň o polovinu rychlejší (rychlost je jen přibližná).
export function otazkyRychlostZvirat(zvirataFc, rychlost, n = 10) {
  const z = zvirataZDat(zvirataFc).filter((p) => rychlost?.[p.name]).map((p) => ({ nazev: `${p.ikona} ${p.name}`, name: p.name, v: rychlost[p.name][0], jak: rychlost[p.name][1] }));
  const km = (x) => `${String(x.v).replace('.', ',')} km/h`;
  return dvojice(z, { otazka: '💨 Které zvíře je rychlejší?', vyhrava: (a, b) => (a.v > b.v ? a : b), rozdil: (a, b) => Math.max(a.v, b.v) / Math.min(a.v, b.v) >= 1.5,
    vysvetleni: (a, b) => `${a.name} ${a.jak} až ${km(a)} · ${b.name} ${b.jak} až ${km(b)}.`, n });
}
// Ohrožené, nebo ne? (K088) – podle Červeného seznamu IUCN: zranitelné, ohrožené a kriticky ohrožené druhy proti málo dotčeným.
export function otazkyOhrozeniZvirat(zvirataFc, iucn, n = 10) {
  const OHROZENE = { VU: 'zranitelný', EN: 'ohrožený', CR: 'kriticky ohrožený' };
  const z = zvirataZDat(zvirataFc).filter((p) => OHROZENE[iucn?.[p.name]] || iucn?.[p.name] === 'LC');
  const ano = zamichej(z.filter((p) => OHROZENE[iucn[p.name]])).slice(0, Math.ceil(n / 2));
  const ne = zamichej(z.filter((p) => iucn[p.name] === 'LC')).slice(0, n - ano.length);
  return zamichej([...ano, ...ne]).map((p) => ({
    q: `🛡️ Je ${p.ikona} ${p.name} ohrožený druh?`, a: OHROZENE[iucn[p.name]] ? 'Ano, je ohrožený' : 'Ne, zatím ho je dost',
    moznosti: ['Ano, je ohrožený', 'Ne, zatím ho je dost'],
    vysvetleni: `${p.name}: ${OHROZENE[iucn[p.name]] || 'málo dotčený'} druh podle Červeného seznamu IUCN${OHROZENE[iucn[p.name]] ? ' – potřebuje ochranu' : ''}.`,
  }));
}
// Pravda, nebo lež o zvířatech? (K116) – o prostředí, potravě a váze. Lež bere jen „opačné“ prostředí (mořské zvíře
// v poušti, polární v pralese) a opačnou potravu (býložravec × masožravec), ať nikdy omylem nelže samo tvrzení.
// Plameňáci, pelikáni, orli bělohlaví a krokodýli žijí i u vody v poušti – u nich se lež o poušti nedělá.
const PROSTREDI_KDE = {
  savana: 'na savaně', step: 've stepi', poust: 'v poušti', prales: 'v deštném pralese', les: 'v lese', hory: 'v horách',
  polar: 'v polárních krajích', more: 'v moři', reky: 'u řek a jezer',
};
const OPACNE_PROSTREDI = {
  savana: ['more', 'polar'], step: ['more', 'prales'], poust: ['more', 'polar', 'prales'], prales: ['more', 'polar', 'poust'], les: ['more'],
  hory: ['more'], polar: ['poust', 'savana', 'prales'], more: ['poust', 'step', 'savana'], reky: ['poust'],
};
const I_U_VODY_V_POUSTI = new Set(['Plameňák', 'Pelikán bílý', 'Orel bělohlavý', 'Krokodýl nilský']);
const CO_JI = { býložravec: 'jí jen rostliny', masožravec: 'jí maso jiných zvířat', všežravec: 'jí rostliny i maso', hmyzožravec: 'jí hlavně hmyz' };
const male = (t) => String(t).charAt(0).toLocaleLowerCase('cs') + String(t).slice(1);
export function otazkyPravdaLezZvirata(zvirataFc, velikosti, n = 10) {
  const potrava = velikosti?.DRUH_POTRAVY || {};
  const vaha = velikosti?.HMOTNOST || {};
  const kolik = (kg) => (velikosti?.textHmotnosti ? velikosti.textHmotnosti(kg).split(' – ')[0] : `asi ${kg} kg`);
  const PRAVDA = '✅ Pravda';
  const LEZ = '❌ Lež';
  const z = zvirataZDat(zvirataFc);
  const out = [];
  for (const [i, p] of zamichej(z).entries()) {
    if (out.length >= n) break;
    const pravda = Math.random() < 0.5;
    const jmeno = `${p.ikona} ${p.name}`;
    if (i % 3 === 0 && PROSTREDI_KDE[p.biom]) {
      const lzive = (OPACNE_PROSTREDI[p.biom] || []).filter((b) => !(b === 'poust' && I_U_VODY_V_POUSTI.has(p.name)));
      if (!pravda && !lzive.length) continue;
      const b = pravda ? p.biom : lzive[Math.floor(Math.random() * lzive.length)];
      out.push({ q: `🤔 ${jmeno} žije ${PROSTREDI_KDE[b]}.`, a: pravda ? PRAVDA : LEZ, moznosti: [PRAVDA, LEZ], vysvetleni: `${p.name}: ${p.zije}.` });
    } else if (i % 3 === 1 && CO_JI[potrava[p.name]]) {
      const d = potrava[p.name];
      const opak = { býložravec: 'masožravec', masožravec: 'býložravec' }[d];
      if (!pravda && !opak) continue;
      const t = pravda ? d : opak;
      out.push({ q: `🤔 ${jmeno} je ${t} – ${CO_JI[t]}.`, a: pravda ? PRAVDA : LEZ, moznosti: [PRAVDA, LEZ], vysvetleni: `${p.name} je ${d} – ${CO_JI[d]}.` });
    } else if (i % 3 === 2 && vaha[p.name]) {
      const jine = zamichej(z).find((x) => x.name !== p.name && vaha[x.name] && Math.max(vaha[x.name], vaha[p.name]) / Math.min(vaha[x.name], vaha[p.name]) >= 3);
      if (!jine) continue;
      out.push({ q: `🤔 ${jmeno} je těžší než ${jine.ikona} ${male(jine.name)}.`, a: vaha[p.name] > vaha[jine.name] ? PRAVDA : LEZ, moznosti: [PRAVDA, LEZ],
        vysvetleni: `${p.name} váží ${kolik(vaha[p.name])}, ${male(jine.name)} ${kolik(vaha[jine.name])}.` });
    }
  }
  return out;
}
// Které zvíře sem nepatří? (K117) – tři zvířata ze stejného prostředí a jedno z „opačného“ (mořské mezi pouštními…).
export function otazkyNepatriZvirata(zvirataFc, n = 10) {
  const skupiny = {};
  for (const p of zvirataZDat(zvirataFc)) if (PROSTREDI_KDE[p.biom]) (skupiny[p.biom] ||= []).push(p);
  const biomy = Object.keys(skupiny).filter((b) => skupiny[b].length >= 3 && OPACNE_PROSTREDI[b].some((x) => skupiny[x]?.length));
  const jmeno = (x) => `${x.ikona} ${x.name}`;
  return zamichej([...biomy, ...biomy]).slice(0, n).map((b) => {
    const tri = zamichej(skupiny[b]).slice(0, 3);
    const jine = OPACNE_PROSTREDI[b].flatMap((x) => skupiny[x] || []);
    const vetrelec = jine[Math.floor(Math.random() * jine.length)];
    return {
      q: '🔍 Kdo sem nepatří? Tři zvířata žijí ve stejném prostředí – které ne?', a: jmeno(vetrelec), moznosti: zamichej([...tri, vetrelec].map(jmeno)),
      vysvetleni: `${tri[0].name}, ${male(tri[1].name)} a ${male(tri[2].name)} žijí ${PROSTREDI_KDE[b]}, ${male(vetrelec.name)} ${PROSTREDI_KDE[vetrelec.biom]}.`,
    };
  });
}
// Kdy kvete vzácná rostlina Česka? (K086) – podle měsíce, kdy začíná kvést; kapradina (nekvete) se vynechá.
const DOBY_KVETU = [[3, 'brzy na jaře (únor–březen)'], [5, 'na jaře (duben–květen)'], [8, 'v létě (červen–srpen)'], [12, 'na podzim (září–listopad)']];
const MESICE_OD = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
export function otazkyKdyKvete(sada, n = 10) {
  const body = (sada?.body || []).filter((b) => sada.kvete?.[b[0]]);
  return sMoznostmi(body.map((b) => {
    const [od, az] = sada.kvete[b[0]];
    return {
      q: `🌸 Kdy začíná kvést ${b[2]} ${b[0].charAt(0).toLowerCase()}${b[0].slice(1)}?`,
      a: DOBY_KVETU.find(([m]) => od <= m)[1],
      vysvetleni: `${b[0]} kvete od ${MESICE_OD[od - 1]} do ${MESICE_OD[az - 1]}.`,
      bod: b[1],
    };
  }), DOBY_KVETU.map(([, t]) => t), n);
}
// Cyklostezky – kudy vede? (K062): města Česka do 3 km od čáry dálkové cyklotrasy. Buď „Kterým městem vede trasa?“
// (rušivá města leží od trasy dál než 20 km), nebo „Která trasa vede přes město?“ (rušivé trasy jdou od města dál než 20 km).
// Body tras jsou nejvýš asi 5 km od sebe, vzdálenost k nejbližšímu bodu tedy stačí.
export function otazkyCyklostezky(cyklo, mesta, n = 10) {
  const RAD = Math.PI / 180;
  const km = (a, b) => Math.hypot((b[0] - a[0]) * Math.cos(((a[1] + b[1]) / 2) * RAD), b[1] - a[1]) * 111.2;
  const trasy = (cyklo?.features || []).map((f) => {
    const g = f.geometry;
    return { n: f.properties?.n, body: (g?.type === 'LineString' ? [g.coordinates] : g?.type === 'MultiLineString' ? g.coordinates : []).flat() };
  }).filter((t) => t.n && t.body.length);
  const seznam = (mesta?.features || []).filter((f) => f.properties?.name && f.geometry?.type === 'Point')
    .map((f) => ({ n: f.properties.name, b: f.geometry.coordinates }));
  const od = trasy.map((t) => seznam.map((m) => Math.min(...t.body.map((b) => km(b, m.b)))));
  const otazky = [];
  trasy.forEach((t, i) => seznam.forEach((m, j) => {
    if (od[i][j] >= 3) return;
    const jinaMesta = zamichej(seznam.filter((_, k) => od[i][k] > 20)).slice(0, 3).map((x) => x.n);
    if (jinaMesta.length === 3) {
      otazky.push({ q: `🚴 Kterým městem vede ${t.n}?`, a: m.n, moznosti: zamichej([m.n, ...jinaMesta]), vysvetleni: `${t.n} vede přes město ${m.n}.`, bod: m.b });
    }
    const jineTrasy = zamichej(trasy.filter((_, k) => od[k][j] > 20)).slice(0, 3).map((x) => x.n);
    if (jineTrasy.length === 3) {
      otazky.push({ q: `🚴 Která dálková cyklotrasa vede přes město ${m.n}?`, a: t.n, moznosti: zamichej([t.n, ...jineTrasy]), vysvetleni: `Přes město ${m.n} vede ${t.n}.`, bod: m.b });
    }
  }));
  // Každé město v kvízu nejvýš jednou.
  const videna = new Set();
  return zamichej(otazky).filter((o) => !videna.has(o.bod.join()) && videna.add(o.bod.join())).slice(0, n);
}
export function otazkyRozhledny(body, n = 10) {
  const p = (body || []).map((x) => ({ nazev: x[0].replace(/\s*\([^)]*\)$/, ''), v: Number(String(druhaCast(x)).replace(',', '.').match(/[\d.]+/)?.[0]), misto: misto(x) }))
    .filter((x) => Number.isFinite(x.v) && x.v > 0);
  const m = (x) => `${String(x.v).replace('.', ',')} m`;
  return dvojice(p, { otazka: '🗼 Která rozhledna je vyšší?', vyhrava: (a, b) => (a.v > b.v ? a : b), rozdil: (a, b) => Math.abs(a.v - b.v) >= 4,
    vysvetleni: (a, b) => `${a.nazev} (${a.misto}): ${m(a)} · ${b.nazev} (${b.misto}): ${m(b)}.`, n });
}
// Na které řece leží hlavní město? (K045) – [město, stát, řeka, zajímavost]. Jen města, kterými velká řeka opravdu teče.
export const REKY_HLAVNICH_MEST = [
  ['Praha', 'Česko', 'Vltava', 'Kousek za Prahou, u Mělníka, se Vltava vlévá do Labe.'],
  ['Bratislava', 'Slovensko', 'Dunaj', 'Z Bratislavy je to po Dunaji do Vídně jen asi 60 km.'],
  ['Vídeň', 'Rakousko', 'Dunaj', ''],
  ['Budapešť', 'Maďarsko', 'Dunaj', 'Dunaj dělí město na dvě části – Budín a Pešť.'],
  ['Bělehrad', 'Srbsko', 'Dunaj', 'V Bělehradu se do Dunaje vlévá řeka Sáva.', ['Sáva']],
  ['Berlín', 'Německo', 'Spréva', ''],
  ['Paříž', 'Francie', 'Seina', 'Přes Seinu vede v Paříži přes 30 mostů.'],
  ['Londýn', 'Spojené království', 'Temže', 'Přes Temži vede slavný zvedací most Tower Bridge.'],
  ['Řím', 'Itálie', 'Tibera', 'Podle pověsti po Tibeře připluli v košíku malí Romulus a Remus a našla je vlčice.'],
  ['Madrid', 'Španělsko', 'Manzanares', ''],
  ['Lisabon', 'Portugalsko', 'Tejo', 'Tejo je nejdelší řeka Pyrenejského poloostrova.'],
  ['Varšava', 'Polsko', 'Visla', 'Visla je nejdelší řeka Polska.'],
  ['Moskva', 'Rusko', 'Moskva', 'Řeka se jmenuje stejně jako město!'],
  ['Kyjev', 'Ukrajina', 'Dněpr', ''],
  ['Dublin', 'Irsko', 'Liffey', ''],
  ['Amsterdam', 'Nizozemsko', 'Amstel', 'Na řece Amstel postavili hráz (dam) – odtud jméno Amsterdam.'],
  ['Bern', 'Švýcarsko', 'Aare', ''],
  ['Lublaň', 'Slovinsko', 'Lublanica', 'Severním okrajem Lublaně teče i řeka Sáva.', ['Sáva']],
  ['Záhřeb', 'Chorvatsko', 'Sáva', ''],
  ['Riga', 'Lotyšsko', 'Daugava', ''],
  ['Vilnius', 'Litva', 'Neris', ''],
  ['Skopje', 'Severní Makedonie', 'Vardar', ''],
  ['Káhira', 'Egypt', 'Nil', 'Nil je jedna z nejdelších řek světa.'],
  ['Chartúm', 'Súdán', 'Nil', 'V Chartúmu se stékají Modrý a Bílý Nil.'],
  ['Bamako', 'Mali', 'Niger', ''],
  ['Niamey', 'Niger', 'Niger', 'Řeka se jmenuje stejně jako stát.'],
  ['Kinshasa', 'Demokratická republika Kongo', 'Kongo', 'Naproti přes řeku leží Brazzaville – kromě Říma a Vatikánu nejsou žádná dvě hlavní města blíž u sebe.'],
  ['Brazzaville', 'Kongo', 'Kongo', 'Naproti přes řeku leží Kinshasa.'],
  ['Bagdád', 'Irák', 'Tigris', ''],
  ['Bangkok', 'Thajsko', 'Čao Praja', ''],
  ['Phnompenh', 'Kambodža', 'Mekong', ''],
  ['Vientiane', 'Laos', 'Mekong', 'Na druhém břehu Mekongu už je Thajsko.'],
  ['Hanoj', 'Vietnam', 'Rudá řeka', 'Rudá je řeka od červenohnědého bahna, které nese.'],
  ['Soul', 'Jižní Korea', 'Han', ''],
  ['Washington', 'Spojené státy', 'Potomac', ''],
  ['Ottawa', 'Kanada', 'Ottawa', 'Řeka se jmenuje stejně jako město.'],
];
export function otazkyRekyHlavnichMest(n = 10) {
  const p = REKY_HLAVNICH_MEST.map(([m, s, r, z, i = []]) => ({ q: `🏞️ Na které řece leží ${m} (${s})?`, a: r, vysvetleni: `${m} – řeka ${r}.${z ? ` ${z}` : ''}`, nenabizet: i }));
  return sMoznostmi(p, REKY_HLAVNICH_MEST.map((x) => x[2]), n);
}
// Které hlavní město je severněji? (K046) – dvojice ze stejného světadílu, aspoň 2° od sebe (na mapě je to vidět).
export function otazkySeverneji(info, mesta, n = 10) {
  const p = (mesta?.features || []).filter((f) => f.properties.typ === 'hl' && info?.[f.properties.id]?.stat)
    .map((f) => ({ nazev: `${f.properties.name} (${info[f.properties.id].name})`, mesto: f.properties.name, lat: f.geometry.coordinates[1], kont: info[f.properties.id].kont }));
  const kde = (x) => (Math.abs(x.lat) < 1 ? 'skoro přesně na rovníku' : `${Math.round(Math.abs(x.lat))}° ${x.lat >= 0 ? 'severně' : 'jižně'} od rovníku`);
  return dvojice(p, { otazka: '🧭 Které hlavní město leží severněji – blíž severnímu pólu?', vyhrava: (a, b) => (a.lat > b.lat ? a : b),
    rozdil: (a, b) => a.kont === b.kont && Math.abs(a.lat - b.lat) >= 2,
    vysvetleni: (a, b) => `${a.mesto}: ${kde(a)} · ${b.mesto}: ${kde(b)}. Čím dál od rovníku na sever, tím severněji.`, n });
}
// Čechy, Morava, nebo Slezsko? (K044) – historická země města. Jen města celá v jedné zemi (Ostrava a Frýdek-Místek
// leží na hranici Moravy a Slezska, Jihlava na hranici Čech a Moravy, proto tu nejsou).
const ZEME_MEST = {
  Čechy: ['Praha', 'Plzeň', 'Liberec', 'Ústí nad Labem', 'Hradec Králové', 'Pardubice', 'České Budějovice', 'Karlovy Vary', 'Tábor', 'Kladno',
    'Mladá Boleslav', 'Teplice', 'Most', 'Děčín', 'Cheb', 'Písek', 'Kolín', 'Kutná Hora', 'Trutnov', 'Domažlice', 'Klatovy', 'Havlíčkův Brod',
    'Český Krumlov', 'Litomyšl'],
  Morava: ['Brno', 'Olomouc', 'Zlín', 'Prostějov', 'Přerov', 'Kroměříž', 'Uherské Hradiště', 'Hodonín', 'Znojmo', 'Břeclav',
    'Vyškov', 'Třebíč', 'Šumperk', 'Vsetín', 'Valašské Meziříčí', 'Nový Jičín', 'Mikulov', 'Telč', 'Blansko'],
  Slezsko: ['Opava', 'Karviná', 'Havířov', 'Třinec', 'Český Těšín', 'Bruntál', 'Krnov', 'Jeseník', 'Bohumín', 'Hlučín', 'Orlová'],
};
const V_ZEMI = { Čechy: 'v Čechách', Morava: 'na Moravě', Slezsko: 've Slezsku' };
const POZNAMKA_ZEME = {
  Praha: 'Praha je hlavní město Čech i celého Česka.', Brno: 'Brno je největší město Moravy.', Opava: 'Opava je historické hlavní město českého Slezska.',
  Olomouc: 'Olomouc bývala hlavním městem Moravy.',
  'Český Těšín': 'Řeka Olše dělí Těšín na český Český Těšín a polský Cieszyn.', Hlučín: 'Hlučínsko patřilo do roku 1920 k Prusku.',
};
export function otazkyZemeMest(n = 10) {
  const p = Object.entries(ZEME_MEST).flatMap(([zeme, mesta]) => mesta.map((m) => ({
    q: `🗺️ Leží ${m} v Čechách, na Moravě, nebo ve Slezsku?`, a: zeme, vysvetleni: `${m} leží ${V_ZEMI[zeme]}.${POZNAMKA_ZEME[m] ? ` ${POZNAMKA_ZEME[m]}` : ''}`,
  })));
  // Slezska je méně – ať přijde aspoň jedno slezské město, vezme se z každé země zvlášť.
  const slezska = p.filter((x) => x.a === 'Slezsko');
  const vyber = [...sMoznostmi(slezska, Object.keys(ZEME_MEST), 2, 3), ...sMoznostmi(p.filter((x) => x.a !== 'Slezsko'), Object.keys(ZEME_MEST), n - 2, 3)];
  return zamichej(vyber).map((x) => ({ ...x, moznosti: ['Čechy', 'Morava', 'Slezsko'] }));
}
export function otazkyPanovnici(body, n = 10) {
  const rok = (x) => {
    const t = String(x[5] || '');
    const r = t.match(/\b(\d{3,4})\b/);
    if (r) return Number(r[1]);
    const st = t.match(/(\d{1,2})\. století/);
    return st ? (Number(st[1]) - 1) * 100 + 50 : null;
  };
  const jmeno = (x) => {
    const kdo = x[0].split(' – ')[0].trim();
    const kniže = String(x[5] || '').match(/kníže ([A-ZČŘŠŽ][\p{L}]+)/u);
    return /Velká Morava/.test(kdo) && kniže ? `kníže ${kniže[1]}` : kdo;
  };
  const p = (body || []).map((x) => ({ nazev: jmeno(x), rok: rok(x), text: x[3] })).filter((x) => x.rok);
  return dvojice(p, { otazka: '👑 Kdo vládl dřív?', vyhrava: (a, b) => (a.rok < b.rok ? a : b), rozdil: (a, b) => Math.abs(a.rok - b.rok) >= 20,
    vysvetleni: (a, b) => `${a.nazev}: asi ${a.rok} · ${b.nazev}: asi ${b.rok}.`, n });
}
export function otazkySpzOkresu(spz, n = 10) {
  const okresy = Object.entries(spz || {}).filter(([nazev]) => !/^Praha/.test(nazev));
  const polozky = okresy.map(([nazev, [kody]]) => ({ q: `🚗 Ve kterém okrese měla auta starou značku ${kody[0]}?`, a: nazev,
    vysvetleni: `${nazev}: ${kody.join(', ')} – staré značky aut (do roku 2001) začínaly kódem okresu.` }));
  return sMoznostmi(polozky, okresy.map(([nazev]) => nazev), n);
}

// ------------------------------------------------------------------ body vrstev podle polohy (stát nebo kraj)
export function otazkyStatBodu(body, info, statyFc, { otazka, n = 10 } = {}) {
  const s = (body || []).map((x) => ({ x, f: uzemiBodu(x[1], statyFc) })).filter(({ f }) => f && info[f.properties.id])
    .filter(({ x, f }) => !prozradi(x[0], info[f.properties.id].name))
    .map(({ x, f }) => ({ q: otazka(x), a: info[f.properties.id].name, vysvetleni: x[3] }));
  return sMoznostmi(s, s.map((p) => p.a), n);
}
export function otazkyKrajBodu(body, krajeFc, { otazka, n = 10 } = {}) {
  const s = (body || []).map((x) => ({ x, f: uzemiBodu(x[1], krajeFc) })).filter(({ f }) => f?.properties?.name)
    .map(({ x, f }) => ({ q: otazka(x), a: f.properties.name, vysvetleni: x[3] }));
  return sMoznostmi(s, (krajeFc?.features || []).map((f) => f.properties.name), n);
}

// Kdo žije v moři, v oceánu a v poušti (K033, K034): jméno moře / oceánu / pouště z mapy → [zvířata z vrstvy Zvířata světa
// (data/zvirata.json), rostliny z vrstvy Rostliny světa]. Jen tam, kde tam ta zvířata opravdu žijí (ne jen poblíž).
const DELFIN = 'Delfín skákavý';
const KARETA = 'Kareta obecná';
const CHOBOTNICE = 'Chobotnice pobřežní';
const ZRALOK = 'Žralok bílý';
const KEPORKAK = 'Keporkak';
const KOSATKA = 'Kosatka dravá';
const VYDRA = 'Vydra mořská';
const KLAUN = 'Klaun očkatý';
const MEDVED = 'Medvěd lední';
const MROZ = 'Mrož lední';
const NARVAL = 'Narval';
const TUCNAK = 'Tučňák císařský';
const VELBLOUD = 'Velbloud jednohrbý';
const DVOUHRBY = 'Velbloud dvouhrbý';
const KLOKAN = 'Klokan rudý';
const STREDOZEMI = [[DELFIN, KARETA, CHOBOTNICE], ['Posidonie']];
const ARKTIDA = [[MEDVED, MROZ]];
const KORALY = [[KLAUN]];
const ANTARKTIDA = [[TUCNAK, KOSATKA]];
const SAHARA = [[VELBLOUD], ['Datlovník']];
export const ZIVOT_MIST = {
  'Tichý oceán': [[KEPORKAK, KOSATKA, ZRALOK, DELFIN, KARETA, VYDRA, KLAUN]],
  'Atlantský oceán': [[KEPORKAK, KOSATKA, ZRALOK, DELFIN, KARETA, CHOBOTNICE]],
  'Indický oceán': [[KEPORKAK, KOSATKA, ZRALOK, DELFIN, KARETA, KLAUN]],
  'Severní ledový oceán': [[MEDVED, MROZ, NARVAL, KOSATKA]],
  'Jižní oceán': [[TUCNAK, KOSATKA, KEPORKAK]],
  'Středozemní moře': [[DELFIN, KARETA, CHOBOTNICE, ZRALOK], ['Posidonie']],
  'Jaderské moře': STREDOZEMI, 'Tyrhénské moře': STREDOZEMI, 'Jónské moře': STREDOZEMI, 'Egejské moře': STREDOZEMI,
  'Krétské moře': STREDOZEMI, 'Baleárské moře': STREDOZEMI,
  'Ligurské moře': [[DELFIN, CHOBOTNICE], ['Posidonie']],
  'Alboránské moře': [[DELFIN, CHOBOTNICE, KOSATKA]],
  'Gibraltarský průliv': [[KOSATKA, DELFIN, CHOBOTNICE]],
  'Lví záliv': [[DELFIN], ['Posidonie']],
  'Černé moře': [[DELFIN]],
  'Severní moře': [[DELFIN, KOSATKA]],
  'Hebridské moře': [[DELFIN, KOSATKA]],
  'Irské moře': [[DELFIN]], 'Lamanšský průliv': [[DELFIN]], 'Biskajský záliv': [[DELFIN]],
  'Norské moře': [[KOSATKA, KEPORKAK]], 'Vestfjord': [[KOSATKA, KEPORKAK]],
  'Barentsovo moře': [[MEDVED, MROZ, KOSATKA]],
  'Grónské moře': [[NARVAL, MEDVED, MROZ]], 'Baffinovo moře': [[NARVAL, MEDVED, MROZ]], 'Davisův průliv': [[NARVAL, MROZ, MEDVED]],
  'Severozápadní průjezd': [[MEDVED, NARVAL]],
  'Hudsonův záliv': ARKTIDA, 'Hudsonův průliv': ARKTIDA, 'Čukotské moře': ARKTIDA, 'Východosibiřské moře': ARKTIDA,
  'Karské moře': ARKTIDA, 'moře Laptěvů': ARKTIDA,
  'Beaufortovo moře': [[MEDVED]], 'Lincolnovo moře': [[MEDVED]],
  'Beringovo moře': [[VYDRA, MROZ, KEPORKAK, KOSATKA]],
  'Aljašský záliv': [[KEPORKAK, KOSATKA, VYDRA]],
  'Sališské moře': [[KOSATKA]],
  'Záliv Monterey': [[VYDRA, ZRALOK, KEPORKAK, KOSATKA]],
  'Kalifornský záliv': [[DELFIN, KEPORKAK]],
  'Mexický záliv': [[DELFIN, KARETA]], 'Campečský záliv': [[DELFIN, KARETA]], 'Karibské moře': [[DELFIN, KARETA]],
  'Floridský průliv': [[DELFIN, KARETA]], 'Honduraský záliv': [[DELFIN]],
  'Sargasové moře': [[KARETA, KEPORKAK]],
  'Mainský záliv': [[KEPORKAK]], 'záliv Fundy': [[KEPORKAK]], 'záliv svatého Vavřince': [[KEPORKAK]], 'Labradorské moře': [[KEPORKAK]],
  'Guinejský záliv': [[KEPORKAK]],
  'Mosambický průliv': [[KEPORKAK, KARETA]],
  'Rudé moře': [[DELFIN]],
  'Arabské moře': [[KEPORKAK]], 'Ománský záliv': [[KEPORKAK]],
  'Andamanské moře': KORALY, 'Thajský záliv': KORALY, 'Suluské moře': KORALY, 'Celebeské moře': KORALY, 'Jávské moře': KORALY,
  'Bandské moře': KORALY, 'Floreské moře': KORALY, 'Molucké moře': KORALY, 'Balijské moře': KORALY, 'Visayské moře': KORALY,
  'Boholské moře': KORALY, 'Sibuyanské moře': KORALY,
  'Jihočínské moře': [[KLAUN, DELFIN]],
  'Filipínské moře': [[KEPORKAK]],
  'Japonské moře': [[DELFIN]],
  'Ochotské moře': [[KOSATKA]],
  'Korálové moře': [[KEPORKAK, KARETA]], 'Velký bariérový útes': [[KARETA, KEPORKAK]],
  'Tasmanovo moře': [[KEPORKAK, ZRALOK, KOSATKA, DELFIN]],
  'Bassův průliv': [[ZRALOK]], 'Velký australský záliv': [[ZRALOK]],
  'Žraločí zátoka': [[KEPORKAK]],
  'záliv Hojnosti': [[DELFIN, KOSATKA]], 'Cookův průliv': [[KEPORKAK]],
  'Weddellovo moře': [[TUCNAK, KOSATKA, KEPORKAK]], 'Rossovo moře': ANTARKTIDA, 'Bellingshausenovo moře': ANTARKTIDA,
  'Amundsenovo moře': ANTARKTIDA, 'Davisovo moře': [[TUCNAK]], 'Prydzův záliv': [[TUCNAK]],
  'moře Scotia': [[KEPORKAK, KOSATKA]], 'Drakeův průliv': [[KEPORKAK, KOSATKA]], 'Bransfieldův průliv': [[KEPORKAK, KOSATKA]],
  // pouště
  'Sahara': SAHARA, 'Libyjská poušť': SAHARA, 'Západní poušť': SAHARA, 'Núbijská poušť': SAHARA,
  'Velký východní erg': SAHARA, 'Velký západní erg': SAHARA,
  'Arabská poušť': [[VELBLOUD]], 'Ténéré': [[VELBLOUD]], 'Tassili': [[VELBLOUD]], 'erg Šeš': [[VELBLOUD]], 'erg Igidi': [[VELBLOUD]],
  'el-Džuf': [[VELBLOUD]], 'Negevská poušť': [[VELBLOUD]], 'Syrská poušť': [[VELBLOUD]], 'Nafúd': [[VELBLOUD]],
  'Rub al-Chálí': [[VELBLOUD]], 'Wahiba Sands': [[VELBLOUD]], 'Dašt-e Kavír': [[VELBLOUD]], 'Lút': [[VELBLOUD]],
  'Régistán': [[VELBLOUD]], 'Karakum': [[VELBLOUD]],
  'Thárská poušť': [[VELBLOUD, 'Páv korunkatý']],
  'Kyzylkum': [[DVOUHRBY]], 'Taklamakan': [[DVOUHRBY]], 'Ordos': [[DVOUHRBY]],
  'Gobi': [[DVOUHRBY, 'Kůň Převalského']],
  'Kalahari': [['Surikata', 'Lev', 'Pakůň žíhaný', 'Pštros dvouprstý', 'Gepard štíhlý', 'Hyena skvrnitá']],
  'Namibská poušť': [['Surikata', 'Pštros dvouprstý'], ['Welwitschie', 'Živé kameny']],
  'pánev Etoša': [['Slon africký', 'Žirafa', 'Zebra', 'Lev', 'Pštros dvouprstý', 'Plameňák']],
  'Sonorská poušť': [['Puma americká'], ['Saguaro', 'Opuncie']],
  'Čivavská poušť': [['Puma americká']],
  'Atacama': [['Lama krotká', 'Kondor andský']],
  'Salar de Uyuni': [['Plameňák', 'Lama krotká']],
  'Caatinga': [['Pásovec devítipásý']],
  'Velká písečná poušť': [[KLOKAN]], 'Gibsonova poušť': [[KLOKAN]], 'Velká Viktoriina poušť': [[KLOKAN]],
  'Simpsonova poušť': [[KLOKAN]], 'Poušť Strzeleckého': [[KLOKAN]], 'poušť Tanami': [[KLOKAN]],
};
