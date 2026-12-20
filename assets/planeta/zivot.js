// Mapa určuje cesty a břehy. Veškerý život ve scéně je herní odhad.
// Pohyb počítáme z místního času výpravy a ujeté dráhy, nezávisle na FPS.
import { generator, indexBudov, omez, povrch } from './prostor.js?v=6898a4cb';
import { namesti, ruch } from './zivot-okoli.js?v=6898a4cb';
import { parkovani } from './zivot-parkovani.js?v=6898a4cb';
import { modelZivota } from './zivot-modely.js?v=6898a4cb';

const popisy = {
  cesta: ['chodec', 'Pěšky s batohem', 'Kam asi míří? Sleduj chodník a zjisti, kam až vede.'],
  beh: ['chodec', 'Běžec na tréninku', 'Ráno a k večeru potkáš na cestách víc běžců. Při běhu se paže pohybují proti nohám.'],
  rozhovor: ['chodec', 'Setkání na náměstí', 'Všimni si, jak lidé při vyprávění zapojují i ruce. Kde se s kamarády potkáváš ty?'],
  nakup: ['chodec', 'Cesta z nákupu', 'V plátěné tašce je místo i na zeleninu. Takovou tašku lze používat znovu a znovu.'],
  foto: ['chodec', 'Fotografování krajiny', 'Zkus najít stejné místo pro fotku. Co se vejde do záběru z výšky očí?'],
  kolo: ['chodec', 'Jízda na kole', 'Při šlapání opisují chodidla kružnici. Sleduj, kolikrát se otočí zadní kolo na jedno otočení pedálů.'],
  ceka: ['chodec', 'Na zastávce', 'Někdo tu čeká na spoj. Zkus najít označník zastávky.'],
  stani: ['auto', 'Zaparkované auto', 'Kolik aut by se vešlo za sebe do délky autobusu? Tohle auto měří přibližně čtyři metry.'],
  auto: ['auto', 'Osobní auto', 'Zkus sledovat dvě auta, která se míjejí.'],
  riksa: ['auto', 'Motorová rikša', 'Vepředu má jedno kolo a vzadu dvě. Krátká rikša se vejde i do úzkých ulic.'],
  terenni: ['auto', 'Terénní vůz', 'Mezi podvozkem a zemí má víc místa. Lépe tak překoná nerovnosti.'],
  racek: ['zvire', 'Racek jižní', 'Na tmavých křídlech vyniká bílá hlava. Na pláži hledá potravu i mezi tím, co přinesly vlny.'],
  volavka: ['zvire', 'Volavka stříbřitá', 'Má tmavé nohy a žluté prsty. V mělké vodě vyhlíží drobné ryby.'],
  hroch: ['zvire', 'Hroch obojživelný', 'Oči, uši i nozdry má vysoko na hlavě. Pod hladinou se tak může schovat skoro celý.'],
  zebra: ['zvire', 'Zebra stepní', 'Každá zebra má trochu jiné pruhy. Všimni si, jak se na nohách stáčejí napříč.'],
};

function popis(typ, vlevo) {
  const parkuje = typ === 'zaliv' || typ === 'stani';
  const [id, nazev, text] = popisy[parkuje ? 'stani' : typ];
  const popis = id === 'auto' ? text + (vlevo ? ' Tady se jezdí vlevo.' : ' Tady se jezdí vpravo.') : text;
  const puvod = parkuje ? 'Z mapy známe průběh ulice a okolní domy. Hra odhadla, kde by se dalo stát i kolik aut tam je.' :
    typ === 'rozhovor' ? 'Pěší plochu známe z mapy. Skupinku a její rozhovor vymyslela hra.' :
    typ === 'ceka' ? 'Poloha zastávky pochází z mapy. Cestující a čas čekání vytvořila hra.' :
    id === 'zvire' ? 'Druh žije v této oblasti. Konkrétní zvíře i jeho pohyb vytvořila hra.' :
    id === 'auto' ? 'Trasu a stranu jízdy známe z map. Auta i hustotu provozu odhaduje hra.' :
      'Postavu, její cestu a denní program vymyslela hra.';
  return { id, nazev, popis, puvod };
}

// Trasa se stejnou parametrizací v obou směrech. Nezáleží na hustotě bodů v mapě.
function cesta(p, w, plaz = false) {
  const s = [0];
  for (let i = 1; i < p.length; i++) {
    s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  }
  return { p, w, plaz, s, delka: s[s.length - 1] };
}

function bod({ p, s }, d, cil) {
  let a = 0, b = p.length - 1;
  while (b > a + 1) {
    const m = (a + b) >> 1;
    if (s[m] < d) a = m;
    else b = m;
  }
  const u = omez((d - s[a]) / (s[b] - s[a] || 1), 0, 1);
  cil.x = p[a][0] * (1 - u) + p[b][0] * u;
  cil.z = p[a][1] * (1 - u) + p[b][1] * u;
}

// Na konci obousměrného úseku auto opíše půlkruh a vrací se druhým pruhem.
// Kolmice doprava v osách východ–jih je (-dz, dx).
const pred = {}, za = {};
function poloha(o, cas, vlevo) {
  const { trasa, auto, rychlost, start } = o;
  const { w, delka, plaz } = trasa;
  const jednosmerka = auto && trasa.jednosmerka;
  const r = auto && !jednosmerka ? (o.typ === 'kolo' ? Math.max(.32,w/2-.53) : Math.min(2.5, (trasa.prujezd || w)*.235)) : 0;
  const odsazeni = auto ? (vlevo ? -r : r) : plaz ? 0 :
    o.strana * (w >= 5 || trasa.jednosmerka ? w / 2 + .75 : w * .21);
  const okraj = auto ? r + 2.4 : 0;
  const primka = delka - okraj * 2;
  // Do obratu vjíždějí vozy pomaleji než po rovince. Délka brzdění
  // a rozjezdu je shodná v obou směrech, poloha závisí jen na čase.
  const pomer = r ? Math.min(1,2.4/rychlost) : 1;
  const obrat = auto ? Math.PI * r / pomer : rychlost * .74;
  const brzda = r ? Math.min(12,primka*.3) : 0;
  const navic = brzda*(1-pomer);
  const rovne = primka + navic, pul = rovne + obrat;
  const draha = (start * 2 * pul + rychlost * cas) % (2 * pul);
  const tam = jednosmerka || (draha < pul ? 1 : -1);
  const u = draha % pul, postup = Math.min(rovne, u);
  const v = Math.min(postup, rovne-postup);
  const posun = v >= brzda ? v-navic*.5 : v*(pomer+(1-pomer)*v/(2*brzda));
  const t = postup <= rovne/2 ? posun : primka-posun;
  const d = okraj + (tam === 1 ? t : primka - t);
  o.ujeto = t + (u-postup)*pomer + (draha < pul ? 0 : primka+Math.PI*r);
  const rozpeti = auto ? 1.86 : .43;
  bod(trasa, d, o);
  bod(trasa, d - rozpeti, pred);
  bod(trasa, d + rozpeti, za);
  const l = Math.hypot(za.x - pred.x, za.z - pred.z);
  if (l < .001) return false;
  const dx = (za.x - pred.x) / l, dz = (za.z - pred.z) / l;
  const a = obrat ? Math.PI * (u - postup) / obrat : 0, c = Math.cos(a), s = Math.sin(a);
  o.krok = auto || !rychlost ? 0 : Math.min(1, rychlost, Math.min(t, primka - t) / (rychlost * .26));
  const bok = auto ? tam * c * odsazeni + (trasa.posun || 0) : odsazeni;
  o.x += dx * tam * r * s - dz * bok;
  o.z += dz * tam * r * s + dx * bok;
  const otoceni = vlevo ? -1 : 1;
  o.dx = tam * (dx * c + dz * s * otoceni);
  o.dz = tam * (dz * c - dx * s * otoceni);
  return true;
}

function provoz(data, vlevo, budova, teren) {
  const ulice = [], intenzita = ruch(data);
  const zaparkuj = parkovani(data,teren,budova,vlevo,intenzita);
  for (const usek of data.trasy || []) {
    const { p, w, id, trida, podtrida, zakaz, bezPesich } = usek;
    if (zakaz || trida === 'busway') continue;
    const trasa = cesta(p, w);
    trasa.jednosmerka = usek.jednosmerka || 0;
    const l = trasa.delka;
    if (!(l > 22)) continue;
    const nahoda = generator([data.origin, 'zivot', id, p[0]]);
    const lide = [];
    const stred = {};
    bod(trasa, l*.5, stred);
    const okoli = intenzita(stred.x,stred.z);
    const dalnice = trida === 'motorway' || trida === 'trunk';
    function skupina(auto) {
      // Nezaokrouhlujeme každou uličku nahoru na jednoho chodce.
      // Místa mezi účastníky ubývá v zastavěných ulicích a u zastávek.
      const pocet = auto ? l*(.36+1.35*okoli)*omez(w/6,.7,1.65)/74 :
        l*(.13+2.25*okoli)*(w<3 ? 1.17 : 1)/47;
      const n = Math.floor(pocet + nahoda()), faze = nahoda();
      const tempo = auto ? (dalnice ? 18 : w>=8 ? 10 : 6) + 2.5*nahoda() - okoli*1.6 : 1.22;
      for (let i = 0; i < n; i++) {
        const znak = nahoda();
        const typ = auto ? (!dalnice && data.oblast.stat === 'IND' && znak < .48 ? 'riksa' :
          data.oblast.stat === 'KEN' && znak < .6 ? 'terenni' : 'auto') :
          znak < .18 ? 'beh' : znak < .31+.21*okoli ? 'nakup' : 'cesta';
        const rychlost = auto ? tempo : typ === 'beh' ? 2.42+nahoda()*.76 : 1.08+nahoda()*.51;
        const velikost = auto ? 1 : .9+.16*nahoda();
        lide.push({ trasa, typ, auto, start: (i+faze)/n/(auto && trasa.jednosmerka ? 2 : 1),
          strana: nahoda()<.5 ? 1 : -1, rychlost, velikost, barva: nahoda(), rozvrh: nahoda() });
      }
    }
    const jenPesky = trida === 'path' || ['pedestrian','footway','steps','cycleway'].includes(podtrida);
    if (!jenPesky && w >= (trasa.jednosmerka ? 3 : 5) && l > 35 && typeof vlevo === 'boolean') skupina(true);
    if (!dalnice && !bezPesich && podtrida !== 'cycleway') skupina(false);
    const cyklostezka = podtrida === 'cycleway';
    const uliceProKola = w>=5 && w<=7 && !jenPesky && !trasa.jednosmerka;
    if (!dalnice && typeof vlevo === 'boolean' && l > 35 && (cyklostezka || uliceProKola)) {
      const n = Math.floor(nahoda() + l*(.09+okoli)/(cyklostezka ? 45 : 160));
      const faze = nahoda(), tempo = 3.65 + 1.8*nahoda();
      for (let i=0; i<n; i++) lide.push({ trasa, typ:'kolo', auto:true,
        start:(i+faze)/n/(trasa.jednosmerka ? 2 : 1), rychlost:tempo, velikost:1, barva:nahoda(), rozvrh:nahoda() });
    }
    if (!jenPesky && !dalnice) zaparkuj(usek,trasa,lide);
    if (!lide.length) continue;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const [x, z] of p) {
      x0 = Math.min(x0, x); z0 = Math.min(z0, z);
      x1 = Math.max(x1, x); z1 = Math.max(z1, z);
    }
    ulice.push({ x0, x1, z0, z1, lide });
  }
  // Lidi čekající u skutečného označníku natočíme k sobě. Neodvozujeme jízdní řád.
  for (const {x,z,druh} of data.vybaveni || []) {
    if (druh !== 'bus') continue;
    const nahoda = generator([data.origin,'zastavka',x,z]), lide = [];
    const pocet = 1 + Math.round(intenzita(x,z)*2);
    for (let i=0; i<pocet; i++) {
      const a = i*2.4 + nahoda()*.45, dx = Math.sin(a), dz = Math.cos(a);
      lide.push({ trasa:cesta([[x+dx,z+dz],[x,z]],0,true), typ:'ceka',
        rychlost:0, start:0, velikost:.91+.14*nahoda(), barva:nahoda(), rozvrh:nahoda() });
    }
    ulice.push({x0:x-1, x1:x+1, z0:z-1, z1:z+1, lide});
  }
  return ulice.concat(namesti(data,intenzita,budova,teren,cesta));
}

// Malé příběhy poblíž nástupních bodů. Postavy se pohybují i mimo vozovky.
// Souřadnice zde měříme od nástupního bodu ve směru výhledu a doprava.
function uVody(data, lokalita) {
  if (!['rio', 'kochi', 'naivasha'].includes(lokalita)) return [];
  const smer = { rio: 60, kochi: 30, naivasha: 235 }[lokalita] * Math.PI / 180;
  const c = Math.cos(smer), s = Math.sin(smer), lidi = [];
  const misto = (u, v) => [data.spawn[0] + s * u + c * v, data.spawn[1] - c * u + s * v];
  const nahoda = generator('u vody ' + lokalita);
  function putuje(typ, a, b, rychlost, start, velikost = 1, rozvrh = 0) {
    lidi.push({ trasa: cesta([misto(...a), misto(...b)], 0, true), typ, start, rychlost, velikost, barva: nahoda(), rozvrh });
  }
  if (lokalita === 'naivasha') {
    putuje('zebra', [8, -8.5], [10, -3.2], .32, .1);
    putuje('zebra', [11.4, -5], [12, -12], .24, .24, .77);
    putuje('zebra', [9, 6], [7, 11], .41, .67, .92);
    putuje('hroch', [39, -5], [35, 10], .34, .18);
    putuje('hroch', [40, 14], [41, 5], .28, .68, .71);
    putuje('hroch', [50, -30], [49, -19], .28, .23);
    putuje('foto', [10, 3.8], [48, 1], 0, 0, .94, .36);
  } else if (lokalita === 'kochi') {
    putuje('volavka', [10, -6.4], [17, -10], .36, .12);
    putuje('volavka', [18, -10], [22, -15], .32, .66);
    putuje('volavka', [25, -13], [14, -17], .24, .1);
    putuje('foto', [14, 6], [33, -16], 0, 0, 1, .34);
    putuje('cesta', [4, 4], [57, 8], 1.24, .21, .94);
    putuje('nakup', [2, 9], [63, 13], 1.38, .79, .98, .28);
    putuje('beh', [-18, -9], [28, -5], 2.77, .31, .97, .44);
  } else {
    putuje('racek', [7.6, 3.8], [10.5, 6.5], .32, .1);
    putuje('racek', [12, 4.2], [9, 8.3], .29, .67, 1.07);
    putuje('racek', [12.4, 10], [17, 7.4], .27, .16, .86);
    putuje('racek', [18, 8], [27, -4], .39, .87);
    putuje('foto', [11, -6.7], [30, 2], 0, 0, .95, .19);
    putuje('cesta', [28, -15], [2, 18], 1.21, .35, 1);
    putuje('beh', [29, -17], [-2, 26], 2.72, .62, .99, .28);
    putuje('cesta', [1, 21], [24, -23], 1.1, .71, .87, .4);
  }
  return lidi;
}

function hustota(typ, hodina, noc) {
  const spicka = Math.max(0, 1 - Math.min(Math.abs(hodina-8), Math.abs(hodina-17))/2.5);
  if (typ === 'rozhovor') return noc ? .06 : hodina < 8 ? .22 : .91;
  if (typ === 'kolo') return noc ? .06 : .72+.28*spicka;
  if (typ === 'ceka') return noc ? .045 : .57+.43*spicka;
  if (typ === 'cesta') return noc ? .06 : .69+.31*spicka;
  if (typ === 'nakup') return hodina >= 8 && hodina < 19 ? .86 : 0;
  if (typ === 'beh') return noc ? 0 : hodina < 9 || hodina > 16 ? .93 : .32;
  if (typ === 'foto') return noc ? 0 : 1;
  return noc ? .23 : .8+.2*spicka;
}

export function zivot(T, scena, data, lokalita, uspora) {
  const teren = povrch(data), budova = indexBudov(data.domy || []);
  const vlevo = data.oblast?.vlevo;
  const ulice = provoz(data, vlevo, budova, teren), pobrezi = uVody(data, lokalita);
  const cas = { value: 0 }, noc = { value: 0 }, matice = new T.Object3D();
  const dosah = uspora ? 125 : 188, limit = uspora ? 9 : 25;
  const site = new Map(), pobliz = [], viditelni = [];
  const typy = new Set(pobrezi.map((o) => o.typ));
  for (const { lide } of ulice) for (const o of lide) typy.add(o.typ);
  for (const typ of typy) {
    const sit = modelZivota(T, typ, limit, cas, noc);
    sit.userData.objev = popis(typ, vlevo);
    sit.name = typ;
    site.set(typ, sit);
    scena.add(sit);
  }
  let x0 = Infinity, z0 = Infinity;
  function krok(t, p, hodina = 14.5) {
    cas.value = t;
    const tma = hodina < 5.5 || hodina >= 20;
    noc.value = tma ? 1 : 0;
    for (const sit of site.values()) sit.count = 0;
    if (Math.abs(x0 - p.x) > 40 || Math.abs(z0 - p.z) > 40) {
      x0 = p.x; z0 = p.z;
      pobliz.length = 0;
      pobliz.push(...pobrezi);
      for (const u of ulice) {
        const r = dosah + 54;
        if (u.x0 <= x0 + r && u.z0 <= z0 + r && u.x1 >= x0 - r && u.z1 >= z0 - r) pobliz.push(...u.lide);
      }
    }
    viditelni.length = 0;
    for (const o of pobliz) {
      const sit = site.get(o.typ);
      const zvire = sit.userData.objev.id === 'zvire';
      if (!o.stoji) {
        if (!zvire && o.rozvrh >= hustota(o.typ, hodina, tma)) continue;
        if (!poloha(o, t, vlevo)) continue;
      }
      o.dalka = (o.x-p.x)**2 + (o.z-p.z)**2;
      if (o.dalka <= dosah**2) viditelni.push(o);
    }
    // Na přeplněné ulici mají přednost blízké postavy bez ohledu na pořadí stažení mapy.
    viditelni.sort((a,b) => a.dalka-b.dalka);
    for (const o of viditelni) {
      const sit = site.get(o.typ);
      if (sit.count >= limit) continue;
      const zvire = sit.userData.objev.id === 'zvire';
      let y = teren(o.x, o.z);
      const hroch = o.typ === 'hroch';
      if ((!hroch && y < .02) || budova(o.x, o.z, y, o.auto ? 2.1 : 1.85) > y || p.y - y > dosah * 1.4) continue;
      const delka = o.auto ? 1.25 : hroch || o.typ === 'zebra' ? .61 : .17;
      const vpredu = teren(o.x + delka * o.dx, o.z + delka * o.dz);
      const vzadu = teren(o.x - delka * o.dx, o.z - delka * o.dz);
      if (o.auto && (Math.min(vpredu, vzadu) <= 0 || Math.abs(vpredu - vzadu) > .84)) continue;
      if (o.typ === 'zaliv') y += .055;
      else if (!o.trasa.plaz || o.typ === 'ceka') y += !o.auto && (o.trasa.w >= 5 || o.typ === 'ceka') ? .17 : .048;
      const sklon = hroch || o.auto || o.typ === 'zebra' ? Math.atan2(vpredu - vzadu, 2 * delka) : 0;
      const polomer = o.typ === 'kolo' ? .34 : o.typ === 'riksa' ? .255 : o.typ === 'terenni' ? .399 : .319;
      const faze = (o.auto ? o.ujeto/polomer : o.rychlost*t/(zvire ? .18 : o.typ === 'beh' ? .33 : .218)/o.velikost) + o.barva*6.28;
      if (!zvire && !o.auto) y -= .047 * (o.krok * Math.sin(faze))**2;
      if (o.typ === 'beh') y += .035 * o.krok * Math.cos(faze)**2;
      if (hroch) y = Math.max(-1.11 * o.velikost, y);
      matice.position.set(o.x, y + .009, o.z);
      matice.rotation.set(sklon, Math.atan2(-o.dx, -o.dz), o.pricny || 0, 'YXZ');
      if (o.stoji) matice.scale.set(1,.93+.1*((o.barva*7)%1),.967+.125*((o.barva*13)%1));
      else matice.scale.setScalar(o.velikost);
      matice.updateMatrix();
      sit.setMatrixAt(sit.count, matice.matrix);
      sit.geometry.attributes.zivot.setXYZ(sit.count, faze, o.krok, o.barva);
      sit.count++;
    }
    for (const sit of site.values()) {
      sit.visible = sit.count > 0;
      if (!sit.visible) continue;
      sit.instanceMatrix.needsUpdate = true;
      sit.geometry.attributes.zivot.needsUpdate = true;
      sit.computeBoundingSphere(); // stejný aktuální objem pro kameru i paprsek encyklopedie
    }
  }
  function zrus() {
    for (const sit of site.values()) {
      sit.removeFromParent();
      sit.dispose();
      sit.geometry.dispose();
      sit.material.dispose();
      sit.customDepthMaterial.dispose();
    }
    site.clear();
  }
  return { krok, zrus };
}
