// Proč máme roční období? Animace: Země obíhá kolem Slunce a její osa je pořád nakloněná stejným směrem.
// V červnu je k Slunci natočená severní polokoule (u nás léto), v prosinci jižní (u nás zima). Posuvník měsíců,
// tlačítko ▶ a pod tím, jak dlouhý je v ten den den v Praze a jak vysoko vystoupá Slunce v poledne.
import { h } from './dom.js?v=b87334e5';
import { ctiSam, tlacitkoCti } from './hlas.js?v=b87334e5';

const MESICE = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
const SKLON = 23.44;
const PRAHA = 50.08;
const RAD = Math.PI / 180;

// Deklinace Slunce v den roku (1–365) a délka dne v Praze.
export function deklinace(den) { return SKLON * Math.sin((2 * Math.PI * (den - 81)) / 365); }
// Den trvá od chvíle, kdy horní okraj Slunce vykoukne nad obzor (−0,833° kvůli lomu světla v ovzduší).
export function delkaDne(den, sirka = PRAHA) {
  const d = deklinace(den) * RAD;
  const f = sirka * RAD;
  const x = (Math.sin(-0.833 * RAD) - Math.sin(f) * Math.sin(d)) / (Math.cos(f) * Math.cos(d));
  return x <= -1 ? 24 : x >= 1 ? 0 : (24 / Math.PI) * Math.acos(x);
}
const vyskaSlunce = (den, sirka = PRAHA) => 90 - sirka + deklinace(den);

function popisMesice(m) {
  if (m >= 5 && m <= 7) return 'Severní polokoule je natočená ke Slunci. Slunce u nás svítí vysoko a dlouho – je léto. V Austrálii je teď zima!';
  if (m === 11 || m <= 1) return 'Severní polokoule je od Slunce odkloněná. Slunce u nás svítí nízko a krátce – je zima. V Austrálii se teď koupou v moři!';
  if (m >= 2 && m <= 4) return 'Země se otáčí ke Slunci severní polokoulí čím dál víc – dny se prodlužují, přichází jaro. Kolem 20. března je den stejně dlouhý jako noc.';
  return 'Severní polokoule se od Slunce odklání – dny se zkracují, přichází podzim. Kolem 23. září je den stejně dlouhý jako noc.';
}

export function otevriRocniObdobi() {
  let d = document.getElementById('rocni-obdobi');
  if (!d) {
    d = h('dialog', { id: 'rocni-obdobi', class: 'dialog dialog-nastroj', 'aria-labelledby': 'rocni-obdobi-nadpis' });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    d.addEventListener('close', () => cancelAnimationFrame(d.smycka));
    document.body.append(d);
  }
  const dnes = new Date();
  let den = Math.floor((dnes - new Date(dnes.getFullYear(), 0, 0)) / 86400000);
  const platno = h('canvas', { class: 'rocni-platno', role: 'img', 'aria-label': 'Země obíhá kolem Slunce s nakloněnou osou' });
  const posuvnik = h('input', { type: 'range', min: 1, max: 365, value: den, 'aria-label': 'Den v roce' });
  const mesic = h('strong', { class: 'rocni-mesic' });
  const popis = h('p', { class: 'rocni-popis' });
  const fakta = h('p', { class: 'rocni-fakta' });
  const prehrat = h('button', { type: 'button', class: 'tlacitko-sekundarni' }, '▶ Rok za 15 sekund');
  let hraje = false;
  const kresli = () => {
    const w = platno.clientWidth || 600;
    const hh = platno.clientHeight || 300;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (platno.width !== Math.round(w * dpr)) {
      platno.width = Math.round(w * dpr);
      platno.height = Math.round(hh * dpr);
    }
    const g = platno.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#05091a';
    g.fillRect(0, 0, w, hh);
    g.fillStyle = 'rgba(255,255,255,0.6)';
    for (let i = 0; i < 50; i += 1) g.fillRect((i * 131) % w, (i * 71) % hh, 1.2, 1.2);
    const cx = w / 2;
    const cy = hh / 2;
    const rx = w * 0.38;
    const ry = hh * 0.3;
    g.strokeStyle = 'rgba(255,255,255,0.25)';
    g.setLineDash([4, 5]);
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
    // Slunce.
    const slunce = g.createRadialGradient(cx, cy, 2, cx, cy, 34);
    slunce.addColorStop(0, '#fff7c2');
    slunce.addColorStop(0.5, '#ffd54a');
    slunce.addColorStop(1, 'rgba(255,160,40,0)');
    g.fillStyle = slunce;
    g.beginPath();
    g.arc(cx, cy, 34, 0, Math.PI * 2);
    g.fill();
    // Země: 21. června (den 172) je vlevo – severní pól míří ke Slunci (osa nakloněná doprava).
    const uhel = Math.PI + ((den - 172) / 365) * 2 * Math.PI;
    const ex = cx + Math.cos(uhel) * rx;
    const ey = cy + Math.sin(uhel) * ry;
    const r = Math.max(16, Math.min(28, w * 0.04));
    g.fillStyle = '#2e6fb5';
    g.beginPath();
    g.arc(ex, ey, r, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#5ba84a';
    g.beginPath();
    g.ellipse(ex - r * 0.2, ey - r * 0.3, r * 0.45, r * 0.28, 0.4, 0, Math.PI * 2);
    g.fill();
    // Noc: polovina odvrácená od Slunce.
    const kSlunci = Math.atan2(cy - ey, cx - ex);
    g.fillStyle = 'rgba(0,0,15,0.62)';
    g.beginPath();
    g.arc(ex, ey, r, kSlunci + Math.PI / 2, kSlunci + (3 * Math.PI) / 2);
    g.closePath();
    g.fill();
    // Osa (pořád stejný směr – míří k Polárce).
    const osa = SKLON * RAD;
    g.strokeStyle = '#ffffff';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(ex - Math.sin(osa) * r * 1.6, ey + Math.cos(osa) * r * 1.6);
    g.lineTo(ex + Math.sin(osa) * r * 1.6, ey - Math.cos(osa) * r * 1.6);
    g.stroke();
    g.fillStyle = '#fff';
    g.font = '11px sans-serif';
    g.fillText('S', ex + Math.sin(osa) * r * 1.75 - 3, ey - Math.cos(osa) * r * 1.75);
    // Česko (50° s. š.) – žlutá tečka.
    const cz = 50 * RAD;
    g.fillStyle = '#ffd54a';
    g.beginPath();
    g.arc(ex + Math.sin(osa) * r * Math.sin(cz) * 0.9 - Math.cos(osa) * r * 0.25, ey - Math.cos(osa) * r * Math.sin(cz) * 0.9 - Math.sin(osa) * r * 0.25, 3, 0, Math.PI * 2);
    g.fill();
    const m = Math.min(11, Math.floor(((den - 1) / 365) * 12));
    mesic.textContent = MESICE[m];
    popis.textContent = popisMesice(m);
    const dl = delkaDne(den);
    fakta.textContent = `☀️ V Praze trvá den ${Math.floor(dl)} h ${Math.round((dl % 1) * 60)} min a Slunce v poledne vystoupá do výšky ${Math.round(vyskaSlunce(den))}°.`;
  };
  posuvnik.addEventListener('input', () => {
    den = Number(posuvnik.value);
    kresli();
  });
  prehrat.addEventListener('click', () => {
    hraje = !hraje;
    prehrat.textContent = hraje ? '⏸ Zastavit' : '▶ Rok za 15 sekund';
    let posledni = performance.now();
    const krok = (t) => {
      if (!hraje || !d.open) return;
      den = (den + ((t - posledni) / 15000) * 365) % 365 || 1;
      posledni = t;
      posuvnik.value = Math.round(den);
      kresli();
      d.smycka = requestAnimationFrame(krok);
    };
    if (hraje) d.smycka = requestAnimationFrame(krok);
  });
  const uvod = h('p', { class: 'dejiny-text' }, 'Roční období nejsou kvůli tomu, že by byla Země někdy blíž Slunci. Je to tím, že je zemská osa nakloněná o 23,4° – a míří pořád stejným směrem. Část roku je ke Slunci natočená severní polokoule, část roku jižní.', ' ',
    tlacitkoCti(() => uvod, 'Přečíst'));
  d.replaceChildren(
    h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', { id: 'rocni-obdobi-nadpis' }, '🌍 Proč máme roční období?'), h('p', {}, 'Posuň měsíce nebo pusť celý rok.')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah' }, uvod, platno,
      h('div', { class: 'rocni-ovladani' }, h('span', {}, 'leden'), posuvnik, h('span', {}, 'prosinec')),
      h('p', {}, mesic, ' – ', popis), fakta, prehrat));
  if (!d.open) d.showModal();
  kresli();
  requestAnimationFrame(kresli);
  ctiSam(null, { prvek: uvod, uvod: 'Proč máme roční období', zpozdeni: 400 });
}
