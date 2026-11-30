// Vyhledávání států, měst a přírodních míst (bez ohledu na diakritiku).
import { dataUrl } from './styl.js?v=879a59c1';

export const bezDiakritiky = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

const DRUH = {
  stat: ['stát', 0], hl: ['hlavní město', 1], hl2: ['hlavní město', 2], reg: ['město', 3], mesto: ['velkoměsto', 3],
  ocean: ['oceán', 1], more: ['moře / záliv', 4], pohori: ['pohoří', 4], vrchol: ['hora', 5], jezero: ['jezero', 5],
  reka: ['řeka', 5], poust: ['poušť', 5], krajina: ['krajina', 6], ostrov: ['ostrov', 6], poloostrov: ['poloostrov', 6],
  mys: ['mys', 7], vodopad: ['vodopád', 5], pol: ['pól', 6], proluka: ['proláklina', 7], svetadil: ['světadíl', 0],
  kraj: ['kraj', 1], cz_mesto: ['město v Česku', 2], cz_kraj_mesto: ['krajské město', 1], np: ['národní park', 3], chko: ['CHKO', 4],
  nadrz: ['nádrž / jezero', 5], nizina: ['nížina / pánev', 5], unesco: ['památka UNESCO', 4], zvire: ['zvíře', 3], hrad: ['hrad / zámek', 3],
  jidlo: ['typické jídlo', 3], svatek: ['svátek', 3], vyprava: ['výprava s průvodcem', 4], lekce: ['lekce ve Škole', 4],
  planeta: ['planeta', 2], 'planeta-misto': ['místo na planetě', 5], era: ['mapa minulosti', 4], pravek: ['pravěká Země', 4],
  dinosaurus: ['dinosaurus', 3], rezim: ['přepne glóbus', 4], alias: ['stát', 0], anglicky: ['anglicky', 1],
};

// Jak se státům běžně říká (a jak je děti často hledají) – ukáže se stát, kterému to patří.
export const ALIASY = {
  GBR: ['Anglie', 'Británie', 'Velká Británie', 'Skotsko', 'Wales', 'Severní Irsko'], USA: ['Amerika', 'USA', 'Spojené státy'],
  NLD: ['Holandsko'], CZE: ['Česká republika', 'ČR', 'Čechy', 'Morava'], SVK: ['Slovenská republika'], DEU: ['SRN'],
  RUS: ['Ruská federace'], MDA: ['Moldávie'], MKD: ['Makedonie'], SWZ: ['Svazijsko'], MMR: ['Barma'], LKA: ['Cejlon'],
  IRN: ['Persie'], ARE: ['Emiráty', 'SAE'], KOR: ['Korea'], COD: ['Zair'], CIV: ["Côte d'Ivoire"], BIH: ['Bosna', 'Hercegovina'],
  TWN: ['Taiwan', 'Formosa'], CPV: ['Kapverdské ostrovy'], TLS: ['Timor'], CHE: ['Helvetie'], CHN: ['Čínská lidová republika'],
  PNG: ['Papua'], ZAF: ['JAR'], SAU: ['Arábie'], NZL: ['Zéland'], VAT: ['Svatý stolec'], TUR: ['Turkiye'],
};

// Překlepy: Damerauova–Levenštejnova vzdálenost (prohozená písmena počítá jako jednu chybu), nejvýš `max`.
function vzdalenost(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let nejmensi = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      nejmensi = Math.min(nejmensi, d[i][j]);
    }
    if (nejmensi > max) return max + 1;
  }
  return d[a.length][b.length];
}

// Ikonka u výsledku – ať se v seznamu dá rychle poznat, co je stát, město, řeka…
const IKONA = {
  hl: '🏛️', hl2: '🏛️', reg: '🏙️', mesto: '🏙️', cz_mesto: '🏘️', cz_kraj_mesto: '🏙️', kraj: '🗺️', ocean: '🌊', more: '🌊',
  pohori: '⛰️', vrchol: '🏔️', jezero: '💧', nadrz: '💧', reka: '〰️', poust: '🏜️', krajina: '🌄', ostrov: '🏝️', poloostrov: '🏝️',
  mys: '📍', vodopad: '💦', pol: '🧊', proluka: '⬇️', svetadil: '🌍', np: '🌲', chko: '🌳', nizina: '🌾', unesco: '🏛️', hrad: '🏰',
  anglicky: '🔤', nahoda: '🎲', vyprava: '🧭', lekce: '🏫', planeta: '🪐', 'planeta-misto': '🚀', era: '📜', pravek: '🦕', dinosaurus: '🦖', rezim: '✨',
};

// Naposledy hledané (jen název a druh – položka se při výběru najde znovu v rejstříku).
const NEDAVNE = 'globus-hledano';
function nactiNedavne() {
  try {
    const x = JSON.parse(localStorage.getItem(NEDAVNE) || '[]');
    return Array.isArray(x) ? x.filter((n) => n && typeof n.name === 'string') : [];
  } catch {
    return [];
  }
}
const NAHODA = { name: 'Náhodný stát', druh: 'nahoda', popis: 'Překvap mě!' };

export class Hledani {
  /** `doplnky` – volitelná funkce vracející Promise s dalšími položkami (Česko, památky…) */
  constructor({ input, seznam, info, onVyber, doplnky, onNahoda }) {
    this.input = input;
    this.onNahoda = onNahoda;
    this.rezimNabidky = false;
    this.seznam = seznam;
    this.info = info;
    this.onVyber = onVyber;
    this.doplnky = doplnky;
    this.index = null;
    this.vysledky = [];
    this.aktivni = -1;
    // Prázdné pole po klepnutí nabídne náhodný stát a naposledy hledané.
    // Po výběru zůstane v poli název – klepnutí ho označí (psaní ho přepíše) a taky nabídne naposledy hledané.
    input.addEventListener('focus', () => {
      this.pripravit();
      if (input.value) setTimeout(() => { if (document.activeElement === input) input.select(); }, 0);
      this.nabidka(true);
    });
    input.addEventListener('input', () => this.hledej());
    input.addEventListener('keydown', (e) => this.klavesy(e));
    // Zavřít až po kliknutí do nabídky – a ne, když se mezitím do pole znovu kliklo (nové hledání).
    input.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== input) this.zavri(); }, 150));
  }

  async pripravit() {
    if (this.index) return this.index;
    this.index = (async () => {
      const [labels, mesta, priroda, reky] = await Promise.all(
        ['staty_popisky.json', 'mesta.json', 'priroda_popisky.json', 'reky_rejstrik.json'].map((f) => fetch(dataUrl(f)).then((r) => r.json())),
      );
      const out = [];
      const add = (name, druh, lng, lat, extra = {}) => {
        if (!name) return;
        const [popis, priorita] = DRUH[druh] || [druh, 8];
        out.push({ name, norm: bezDiakritiky(name), druh, popis, priorita, lng, lat, ...extra });
      };
      for (const f of labels.features) {
        const [lng, lat] = f.geometry.coordinates;
        add(f.properties.name, 'stat', lng, lat, { id: f.properties.id, vaha: -f.properties.rank });
      }
      for (const f of mesta.features) {
        const [lng, lat] = f.geometry.coordinates;
        const st = this.info[f.properties.id];
        add(f.properties.name, f.properties.typ, lng, lat, { vaha: Math.log10(f.properties.pop + 10), stat: st?.name, idStatu: f.properties.id, pop: f.properties.pop, wiki: f.properties.wiki });
      }
      for (const f of priroda.features) {
        const [lng, lat] = f.geometry.coordinates;
        add(f.properties.name, f.properties.vrstva, lng, lat, { vaha: -(f.properties.sr ?? 9), wiki: f.properties.wiki, vyska: f.properties.vyska });
      }
      for (const r of reky) add(r.name, 'reka', r.bod[0], r.bod[1], { vaha: -r.sr, wiki: r.wiki, bbox: r.bbox });
      if (this.doplnky) {
        try {
          for (const e of await this.doplnky()) add(e.name, e.druh, e.lng, e.lat, e);
        } catch (err) {
          console.warn('hledání – doplňky', err);
        }
      }
      return out;
    })();
    return this.index;
  }

  async hledej() {
    const q = bezDiakritiky(this.input.value);
    if (q.length < 2) return this.nabidka();
    this.rezimNabidky = false;
    this.dotaz = q;
    const index = await this.pripravit();
    const skore = (e) => {
      if (e.norm === q) return 0;
      if (e.norm.startsWith(q)) return 1;
      if (e.norm.split(/[\s-]+/).some((w) => w.startsWith(q))) return 2;
      if (e.norm.includes(q)) return 3;
      return -1;
    };
    const videne = new Set();
    this.vysledky = index
      .map((e) => ({ e, s: skore(e) }))
      .filter((x) => x.s >= 0)
      .sort((a, b) => a.s - b.s || a.e.priorita - b.e.priorita || (b.e.vaha ?? 0) - (a.e.vaha ?? 0))
      .map((x) => x.e)
      .filter((e) => {
        // Stejné místo z obou datových sad (např. Vltava ze světa i z Česka) jen jednou.
        const k = `${e.norm}|${e.druh === 'reka' ? 'reka' : e.popis}`;
        if (videne.has(k)) return false;
        videne.add(k);
        return true;
      })
      .slice(0, 8);
    // Málo výsledků? Zkusit překlepy („francje“, „itlie“, „londin“) – u kratších slov 1 chyba, u delších 2.
    if (this.vysledky.length < 4 && q.length >= 4) {
      const max = q.length >= 7 ? 2 : 1;
      const uz = new Set(this.vysledky);
      const opravy = index.filter((e) => !uz.has(e) && e.priorita <= 5).map((e) => {
        const slova = e.norm.split(/[\s-]+/);
        const d = Math.min(vzdalenost(q, e.norm, max), ...(slova.length > 1 ? slova.map((w) => vzdalenost(q, w, max)) : [max + 1]));
        return { e, d };
      }).filter((x) => x.d <= max)
        .sort((a, b) => a.d - b.d || a.e.priorita - b.e.priorita || (b.e.vaha ?? 0) - (a.e.vaha ?? 0))
        .map((x) => x.e)
        .filter((e) => {
          const k = `${e.norm}|${e.druh === 'reka' ? 'reka' : e.popis}`;
          if (videne.has(k)) return false;
          videne.add(k);
          return true;
        });
      this.vysledky = [...this.vysledky, ...opravy].slice(0, 8);
    }
    this.aktivni = this.vysledky.length ? 0 : -1;
    this.vykresli();
  }

  // Nabídka pro prázdné pole: 🎲 náhodný stát a až pět naposledy hledaných míst.
  async nabidka(vynutit = false) {
    const puvodni = this.input.value;
    if (!vynutit && bezDiakritiky(puvodni).length >= 2) return;
    let index = [];
    try { index = await this.pripravit(); } catch { /* rejstřík se nenačetl – nabídne aspoň náhodný stát */ }
    if (document.activeElement !== this.input) return;
    // Mezitím se začalo psát → patří tam výsledky hledání.
    if (bezDiakritiky(this.input.value).length >= 2 && (!vynutit || this.input.value !== puvodni)) return;
    const nedavne = nactiNedavne().map((n) => index.find((e) => e.name === n.name && e.druh === n.druh)).filter(Boolean).slice(0, 5);
    this.vysledky = [...(this.onNahoda ? [NAHODA] : []), ...nedavne];
    this.rezimNabidky = true;
    this.aktivni = -1;
    if (!this.vysledky.length) return this.zavri();
    this.vykresli();
  }

  zapamatuj(e) {
    const seznam = [{ name: e.name, druh: e.druh }, ...nactiNedavne().filter((n) => !(n.name === e.name && n.druh === e.druh))].slice(0, 8);
    try { localStorage.setItem(NEDAVNE, JSON.stringify(seznam)); } catch { /* soukromé okno */ }
  }

  vykresli() {
    this.seznam.innerHTML = '';
    if (!this.vysledky.length) {
      const li = document.createElement('li');
      li.className = 'prazdne';
      li.textContent = 'Nic jsem nenašel – zkus jiný název.';
      this.seznam.append(li);
    }
    this.vysledky.forEach((e, i) => {
      if (this.rezimNabidky && e.druh !== 'nahoda' && (i === 0 || this.vysledky[i - 1].druh === 'nahoda')) {
        const nadpis = document.createElement('li');
        nadpis.className = 'nadpis';
        nadpis.setAttribute('role', 'presentation');
        nadpis.textContent = 'Naposledy hledáno';
        this.seznam.append(nadpis);
      }
      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.id = `vysledek-${i}`;
      li.setAttribute('aria-selected', i === this.aktivni ? 'true' : 'false');
      const ikona = document.createElement('span');
      ikona.className = 'ikona';
      ikona.setAttribute('aria-hidden', 'true');
      const iso2 = (e.druh === 'stat' || e.druh === 'alias') && this.info[e.id]?.iso2;
      if (iso2) {
        const img = document.createElement('img');
        img.src = `data/vlajky/${iso2}.png`;
        img.alt = '';
        img.onerror = () => img.remove();
        ikona.append(img);
      } else ikona.textContent = e.p?.ikona || e.x?.s?.ikona || IKONA[e.druh] || '📍';
      const n = document.createElement('span');
      n.className = 'nazev';
      // Část názvu, která sedí s hledaným slovem, je zvýrazněná (bez ohledu na háčky a čárky).
      const od = this.rezimNabidky || !this.dotaz ? -1 : (e.norm || '').indexOf(this.dotaz);
      if (od >= 0 && e.name.length === e.norm.length) {
        const zvyrazneni = document.createElement('mark');
        zvyrazneni.textContent = e.name.slice(od, od + this.dotaz.length);
        n.append(e.name.slice(0, od), zvyrazneni, e.name.slice(od + this.dotaz.length));
      } else n.textContent = e.name;
      if (e.druh === 'anglicky') n.lang = 'en';
      const d = document.createElement('span');
      d.className = 'druh';
      d.textContent = e.stat && e.druh !== 'stat' ? `${e.popis} · ${e.stat}` : e.popis;
      li.append(ikona, n, d);
      li.addEventListener('mousedown', (ev) => {
        ev.preventDefault();
        this.vyber(i);
      });
      this.seznam.append(li);
    });
    this.seznam.hidden = false;
    this.input.setAttribute('aria-expanded', 'true');
    if (this.aktivni >= 0) this.input.setAttribute('aria-activedescendant', `vysledek-${this.aktivni}`);
  }

  klavesy(e) {
    if (this.seznam.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const n = this.vysledky.length;
      if (!n) return;
      this.aktivni = (this.aktivni + (e.key === 'ArrowDown' ? 1 : n - 1)) % n;
      this.vykresli();
    } else if (e.key === 'Enter' && this.vysledky.length && (this.aktivni >= 0 || !this.rezimNabidky)) {
      e.preventDefault();
      this.vyber(Math.max(0, this.aktivni)); // bez výběru šipkami vezme první výsledek
    } else if (e.key === 'Escape') {
      this.zavri();
    }
  }

  vyber(i) {
    const e = this.vysledky[i];
    if (!e) return;
    if (e.druh === 'nahoda') {
      this.input.value = '';
      this.zavri();
      this.input.blur();
      this.onNahoda?.();
      return;
    }
    this.zapamatuj(e);
    this.input.value = e.name;
    this.zavri();
    this.input.blur();
    this.onVyber(e);
  }

  zavri() {
    this.seznam.hidden = true;
    this.input.setAttribute('aria-expanded', 'false');
    this.input.removeAttribute('aria-activedescendant');
  }
}
