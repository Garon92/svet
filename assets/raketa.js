// Mini-hra „Přistaň s raketou“: raketa padá k povrchu Měsíce, Pluta, Marsu, Titanu, Venuše nebo Země a hráč motorem
// brzdí a stranou míří na přistávací plochu. Každé těleso má skutečnou gravitaci (Pluto 0,6 m/s², Měsíc 1,6, Titan 1,4,
// Mars 3,7, Venuše 8,9, Země 9,8), na Marsu a Titanu fouká vítr a na Titanu, Venuši a Zemi brzdí vzduch. Ovládání: velká tlačítka (◀ 🔥 ▶), na klávesnici šipky a mezerník.
import { h } from './dom.js?v=8dbf15f4';
import { mluv } from './hlas.js?v=8dbf15f4';
import { oslava, zvuk } from './efekty.js?v=8dbf15f4';

export const TELESA_RAKETY = {
  pluto: {
    nazev: 'Pluto', ikona: '🤍', g: 0.62, vitr: 0, vzduch: 0, palivo: 90, obloha: ['#000006', '#05050c'], povrch: '#d9c8ac', tmavy: '#a8957a', obtiznost: 'Nejlehčí',
    fakt: 'Pluto je tak malé, že je tu gravitace šestnáctkrát slabší než na Zemi – raketa skoro plachtí. Sonda New Horizons kolem něj v roce 2015 jen proletěla.',
  },
  mesic: {
    nazev: 'Měsíc', ikona: '🌕', obtiznost: 'Lehké', g: 1.62, vitr: 0, vzduch: 0, palivo: 100, obloha: ['#000008', '#050510'], povrch: '#9a9a9a', tmavy: '#6f6f6f',
    fakt: 'Na Měsíci je gravitace šestkrát slabší než na Zemi – raketa padá pomalu. Vzduch tu není, takže nic nebrzdí.',
  },
  titan: {
    nazev: 'Titan', ikona: '🟠', g: 1.35, vitr: 0.6, vzduch: 0.05, palivo: 100, obloha: ['#a8682a', '#e0a95a'], povrch: '#7a5a32', tmavy: '#5a4224', obtiznost: 'Lehké',
    fakt: 'Saturnův měsíc Titan má hustší vzduch než Země a slabou gravitaci. Sonda Huygens tu v roce 2005 přistála na padáku – jako jediná tak daleko od Slunce.',
  },
  mars: {
    nazev: 'Mars', ikona: '🔴', obtiznost: 'Střední', g: 3.71, vitr: 1.2, vzduch: 0.004, palivo: 110, obloha: ['#c9a27e', '#e8c49a'], povrch: '#b5502f', tmavy: '#8a3a22',
    fakt: 'Na Marsu je gravitace jen asi třetinová oproti Zemi a vzduch je tak řídký, že samotný padák nestačí – musí pomoct motory. Vozítka Curiosity a Perseverance tu přistála na „nebeském jeřábu“.',
  },
  venuse: {
    nazev: 'Venuše', ikona: '🟡', g: 8.87, vitr: 0.4, vzduch: 0.07, palivo: 130, obloha: ['#c9862f', '#f0c46a'], povrch: '#a8723a', tmavy: '#7a5028', obtiznost: 'Těžké',
    fakt: 'Na Venuši je vzduch asi padesátkrát hustší než u nás, tlačí devadesátkrát silněji a teplota je přes 450 °C. Sovětské sondy Veněra tu přistály, ale vydržely jen hodinu či dvě.',
  },
  zeme: {
    nazev: 'Země', ikona: '🌍', obtiznost: 'Těžké', g: 9.81, vitr: 2, vzduch: 0.02, palivo: 140, obloha: ['#4fa3e8', '#a8d5f2'], povrch: '#4f8f3a', tmavy: '#3a6f2a',
    fakt: 'Země má nejsilnější gravitaci ze všech těles v této hře – raketa tu padá rychle. Pomáhá ale hustý vzduch, který pád brzdí. Rakety SpaceX takhle přistávají zpátky na plošinu!',
  },
};
const VYSKA = 600; // m nad povrchem na začátku
const SIRKA = 800; // m – šířka „světa“ hry
const TAH = 2.6; // násobek g – tah motoru (tolik, kolik je potřeba pro jemné brzdění)
const BOK = 4.5; // m/s² – boční motorky
const MEKCE = 4; // m/s – nejvyšší rychlost dopadu, kterou raketa vydrží
const KLIC = 'globus-raketa';

function nactiRekordy() {
  try { return JSON.parse(localStorage.getItem(KLIC) || '{}'); } catch { return {}; }
}

class Raketa {
  constructor(api) {
    this.api = api;
    this.dialog = null;
    this.platno = null;
    this.smycka = null;
    this.klavesy = new Set();
    this.rekordy = nactiRekordy();
  }

  otevri(teleso = null) {
    if (!this.dialog) {
      this.dialog = h('dialog', { id: 'raketa', class: 'dialog dialog-nastroj raketa', 'aria-labelledby': 'raketa-nadpis' });
      this.dialog.addEventListener('close', () => this.zastav());
      this.dialog.addEventListener('keydown', (e) => {
        if (e.key === ' ' && e.target.closest('button:not(.raketa-tlacitko)')) return;
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', ' '].includes(e.key)) {
          e.preventDefault();
          this.klavesy.add(e.key);
        }
      });
      this.dialog.addEventListener('keyup', (e) => this.klavesy.delete(e.key));
      document.body.append(this.dialog);
    }
    if (teleso && TELESA_RAKETY[teleso]) this.start(teleso);
    else this.nabidka();
    if (!this.dialog.open) this.dialog.showModal();
  }

  obrazovka(nadpis, popis, ...obsah) {
    const hlava = h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', { id: 'raketa-nadpis' }, nadpis), popis ? h('p', {}, popis) : null),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×')));
    this.dialog.replaceChildren(hlava, h('div', { class: 'nastroj-obsah' }, ...obsah));
  }

  nabidka() {
    this.zastav();
    this.obrazovka('🚀 Přistaň s raketou', 'Brzdi motorem 🔥 a šipkami ◀ ▶ doleť nad zelenou plochu. Dopadni pomalu – jinak raketa nevydrží!',
      h('div', { class: 'raketa-volby' }, ...Object.entries(TELESA_RAKETY).map(([id, t]) => h('button', {
        type: 'button', class: 'objevuj-dlazdice', onclick: () => this.start(id),
      }, h('span', { class: 'objevuj-ikona', 'aria-hidden': 'true' }, t.ikona),
      h('span', { class: 'objevuj-text' }, h('strong', {}, t.nazev), h('small', {},
        `${t.obtiznost} · gravitace ${String(t.g).replace('.', ',')} m/s²${this.rekordy[id] != null ? ` · 🏆 zbylo ${this.rekordy[id]} % paliva` : ''}`))))));
  }

  start(teleso) {
    this.zastav();
    const t = TELESA_RAKETY[teleso];
    this.teleso = teleso;
    const plocha = 120 + Math.random() * (SIRKA - 240);
    this.s = {
      x: SIRKA / 2 + (Math.random() < 0.5 ? -1 : 1) * (120 + Math.random() * 120), y: VYSKA, vx: (Math.random() - 0.5) * 6, vy: -4,
      palivo: t.palivo, plocha, sirkaPlochy: 70, motor: false, bok: 0, konec: null, cas: 0,
      teren: Array.from({ length: 41 }, (_, i) => {
        const x = (i / 40) * SIRKA;
        return Math.abs(x - plocha) < 45 ? 0 : 12 + Math.abs(Math.sin(i * 1.7 + teleso.length)) * 40 + (i % 3) * 8;
      }),
    };
    this.platno = h('canvas', { class: 'raketa-platno', role: 'img', 'aria-label': `Raketa nad povrchem: ${t.nazev}` });
    this.stavEl = h('p', { class: 'raketa-stav', 'aria-live': 'polite' });
    const drz = (klic) => ({
      onpointerdown: (e) => { e.preventDefault(); this.klavesy.add(klic); e.currentTarget.setPointerCapture?.(e.pointerId); },
      onpointerup: () => this.klavesy.delete(klic), onpointercancel: () => this.klavesy.delete(klic), onpointerleave: () => this.klavesy.delete(klic),
      oncontextmenu: (e) => e.preventDefault(),
    });
    this.obrazovka(`🚀 Přistání: ${t.ikona} ${t.nazev}`, null,
      h('div', { class: 'raketa-hra' }, this.platno, this.stavEl),
      h('div', { class: 'raketa-ovladani' },
        h('button', { type: 'button', class: 'raketa-tlacitko', 'aria-label': 'Doleva', ...drz('ArrowLeft') }, '◀'),
        h('button', { type: 'button', class: 'raketa-tlacitko raketa-motor', 'aria-label': 'Motor – brzdit', ...drz(' ') }, '🔥'),
        h('button', { type: 'button', class: 'raketa-tlacitko', 'aria-label': 'Doprava', ...drz('ArrowRight') }, '▶')),
      h('p', { class: 'poznamka' }, 'Na klávesnici: mezerník nebo šipka nahoru = motor, šipky = doleva a doprava.'));
    this.dialog.focus();
    let posledni = performance.now();
    const krok = (ted) => {
      const dt = Math.min(0.05, (ted - posledni) / 1000);
      posledni = ted;
      this.fyzika(dt);
      this.kresli();
      if (!this.s.konec) this.smycka = requestAnimationFrame(krok);
    };
    this.smycka = requestAnimationFrame(krok);
  }

  // Výška terénu pod raketou.
  teren(x) {
    const i = Math.max(0, Math.min(39.999, (x / SIRKA) * 40));
    const a = Math.floor(i);
    return this.s.teren[a] + (this.s.teren[a + 1] - this.s.teren[a]) * (i - a);
  }

  fyzika(dt) {
    const s = this.s;
    const t = TELESA_RAKETY[this.teleso];
    if (s.konec) return;
    s.cas += dt;
    s.motor = (this.klavesy.has(' ') || this.klavesy.has('ArrowUp')) && s.palivo > 0;
    s.bok = s.palivo > 0 ? (this.klavesy.has('ArrowRight') ? 1 : 0) - (this.klavesy.has('ArrowLeft') ? 1 : 0) : 0;
    let ay = -t.g;
    let ax = 0;
    if (s.motor) {
      ay += TAH * t.g + 2.5;
      s.palivo = Math.max(0, s.palivo - 9 * dt);
    }
    if (s.bok) {
      ax += s.bok * BOK;
      s.palivo = Math.max(0, s.palivo - 2.5 * dt);
    }
    // Vítr (Mars, Země) a odpor vzduchu.
    ax += t.vitr * Math.sin(s.cas * 0.6);
    ay -= Math.sign(s.vy) * t.vzduch * s.vy * s.vy;
    ax -= Math.sign(s.vx) * t.vzduch * s.vx * s.vx;
    s.vx += ax * dt;
    s.vy += ay * dt;
    s.x = Math.max(10, Math.min(SIRKA - 10, s.x + s.vx * dt * 6));
    s.y += s.vy * dt * 6;
    const zem = this.teren(s.x);
    if (s.y <= zem) {
      s.y = zem;
      const naPlose = Math.abs(s.x - s.plocha) < s.sirkaPlochy / 2;
      const mekce = Math.abs(s.vy) <= MEKCE && Math.abs(s.vx) <= 3;
      s.konec = naPlose && mekce ? 'ok' : mekce ? 'vedle' : 'naraz';
      this.vysledek();
    }
  }

  kresli() {
    const c = this.platno;
    if (!c?.isConnected) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = c.clientWidth;
    const hh = c.clientHeight;
    if (c.width !== Math.round(w * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(hh * dpr);
    }
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const t = TELESA_RAKETY[this.teleso];
    const s = this.s;
    const mx = w / SIRKA;
    const my = (hh - 20) / (VYSKA + 60);
    const X = (x) => x * mx;
    const Y = (y) => hh - 10 - y * my;
    const obloha = g.createLinearGradient(0, 0, 0, hh);
    obloha.addColorStop(0, t.obloha[0]);
    obloha.addColorStop(1, t.obloha[1]);
    g.fillStyle = obloha;
    g.fillRect(0, 0, w, hh);
    if (this.teleso === 'mesic') {
      // Hvězdy a Země na obloze.
      g.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 60; i += 1) g.fillRect((i * 97) % w, (i * 53) % (hh * 0.6), 1.5, 1.5);
      g.font = `${Math.round(hh * 0.09)}px serif`;
      g.fillText('🌍', w * 0.78, hh * 0.18);
    }
    // Terén a přistávací plocha.
    g.fillStyle = t.povrch;
    g.beginPath();
    g.moveTo(0, hh);
    s.teren.forEach((v, i) => g.lineTo(X((i / 40) * SIRKA), Y(v)));
    g.lineTo(w, hh);
    g.closePath();
    g.fill();
    g.fillStyle = t.tmavy;
    for (let i = 0; i < 12; i += 1) {
      const x = ((i * 137) % SIRKA);
      if (Math.abs(x - s.plocha) < 50) continue;
      g.beginPath();
      g.ellipse(X(x), Y(this.teren(x) * 0.5), 10 + (i % 3) * 6, 4, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#5be37d';
    g.fillRect(X(s.plocha - s.sirkaPlochy / 2), Y(0) - 3, X(s.sirkaPlochy), 6);
    g.fillStyle = '#ffd54a';
    for (const k of [-1, 1]) g.fillRect(X(s.plocha + (k * s.sirkaPlochy) / 2) - 2, Y(0) - 14, 4, 12);
    // Raketa.
    const rx = X(s.x);
    const ry = Y(s.y);
    g.save();
    g.translate(rx, ry);
    g.rotate(s.bok * 0.18);
    if (s.motor) {
      g.fillStyle = '#ffb347';
      g.beginPath();
      g.moveTo(-7, -2);
      g.lineTo(0, 16 + Math.random() * 10);
      g.lineTo(7, -2);
      g.fill();
    }
    g.fillStyle = '#f2f2f2';
    g.strokeStyle = '#333';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(0, -38);
    g.quadraticCurveTo(9, -28, 8, -6);
    g.lineTo(-8, -6);
    g.quadraticCurveTo(-9, -28, 0, -38);
    g.fill();
    g.stroke();
    g.fillStyle = '#ff5d5d';
    g.beginPath();
    g.moveTo(-8, -14); g.lineTo(-15, -2); g.lineTo(-8, -6); g.closePath();
    g.moveTo(8, -14); g.lineTo(15, -2); g.lineTo(8, -6); g.closePath();
    g.fill();
    g.fillStyle = '#4fb3ff';
    g.beginPath();
    g.arc(0, -24, 3.5, 0, Math.PI * 2);
    g.fill();
    // Nohy.
    g.strokeStyle = '#ddd';
    g.beginPath();
    g.moveTo(-6, -6); g.lineTo(-11, 0);
    g.moveTo(6, -6); g.lineTo(11, 0);
    g.stroke();
    g.restore();
    if (s.konec === 'naraz') {
      g.font = `${Math.round(hh * 0.12)}px serif`;
      g.textAlign = 'center';
      g.fillText('💥', rx, ry - 10);
    }
    // Ukazatele.
    const rychlost = Math.abs(s.vy);
    const bezpecne = rychlost <= MEKCE;
    this.stavEl.replaceChildren(
      h('span', { class: bezpecne ? 'raketa-ok' : 'raketa-pozor' }, `⬇ ${rychlost.toFixed(1).replace('.', ',')} m/s`),
      h('span', {}, `📏 ${Math.max(0, Math.round(s.y - this.teren(s.x)))} m`),
      h('span', { class: 'raketa-palivo' }, '⛽ ', h('span', { class: 'raketa-palivo-pruh' }, h('span', { style: `width:${(s.palivo / t.palivo) * 100}%` }))));
  }

  vysledek() {
    const s = this.s;
    const t = TELESA_RAKETY[this.teleso];
    const zbylo = Math.round((s.palivo / t.palivo) * 100);
    let text;
    if (s.konec === 'ok') {
      text = `Přistání se povedlo! 🎉 Zbylo ti ${zbylo} % paliva.`;
      if (this.rekordy[this.teleso] == null || zbylo > this.rekordy[this.teleso]) {
        this.rekordy[this.teleso] = zbylo;
        try { localStorage.setItem(KLIC, JSON.stringify(this.rekordy)); } catch { /* soukromé okno */ }
      }
      zvuk('ok');
      oslava();
      this.api?.onPristani?.(this.teleso);
    } else if (s.konec === 'vedle') {
      text = 'Raketa přistála celá, ale vedle plochy. Zkus doletět nad zelenou plochu.';
      zvuk('chyba');
    } else {
      text = `Bum! Raketa dopadla moc rychle (${Math.abs(s.vy).toFixed(1).replace('.', ',')} m/s). Brzdi motorem dřív a víc.`;
      zvuk('chyba');
    }
    mluv(text);
    this.dialog.querySelector('.raketa-ovladani')?.replaceChildren(
      h('div', { class: 'raketa-konec' },
        h('p', { class: 'raketa-zprava' }, text),
        h('p', { class: 'poznamka' }, t.fakt),
        h('div', { class: 'kviz-tlacitka' },
          h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start(this.teleso) }, '↺ Hrát znovu'),
          h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.nabidka() }, 'Jiné těleso'))));
  }

  zastav() {
    cancelAnimationFrame(this.smycka);
    this.klavesy.clear();
  }
}

let instance = null;
/** api: { onPristani(teleso) } */
export function otevriRaketu(api, teleso = null) {
  instance ||= new Raketa(api);
  instance.api = api;
  instance.otevri(teleso);
  return instance;
}
