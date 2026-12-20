// Veškerý zvuk vzniká místně. Kontext otevře až gesto hráče.
import { generator, omez } from './prostor.js?v=472201b5';

export function ozvuceni() {
  let ctx, hlavni, sumy, dalsiPtak = 0, dalsiKrok = 0, pauza = false;
  const nahoda = generator('zp-ozvena');
  function zapni() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    try {
      ctx = new Audio();
      hlavni = ctx.createGain();
      hlavni.gain.value = .36;
      hlavni.connect(ctx.destination);
      const n = ctx.sampleRate * 4, buffer = ctx.createBuffer(1, n, ctx.sampleRate);
      const pole = buffer.getChannelData(0);
      for (let i = 0; i < n; i++) pole[i] = nahoda() * 2 - 1;
      sumy = [[300, 0], [1250, -.5], [6200, .28], [165, 0]].map(([hz, strana]) => {
        const zdroj = ctx.createBufferSource(), filtr = ctx.createBiquadFilter(), sila = ctx.createGain();
        zdroj.buffer = buffer;
        zdroj.loop = true;
        filtr.type = 'bandpass';
        filtr.frequency.value = hz;
        filtr.Q.value = .62;
        sila.gain.value = 0;
        zdroj.connect(filtr).connect(sila);
        const smer = ctx.createStereoPanner();
        smer.pan.value = strana;
        sila.connect(smer).connect(hlavni);
        zdroj.start(0, nahoda() * 3);
        return { sila, filtr, smer };
      });
      ctx.resume().catch(() => {});
      pauza = false;
      return true;
    } catch { zrus(); return false; }
  }
  function ton(t, od, do_, delka, hlas, pan) {
    const zdroj = ctx.createOscillator(), sila = ctx.createGain(), smer = ctx.createStereoPanner();
    smer.pan.value = pan;
    zdroj.frequency.setValueAtTime(od, t);
    zdroj.frequency.exponentialRampToValueAtTime(do_, t + delka);
    sila.gain.setValueAtTime(.0001, t);
    sila.gain.exponentialRampToValueAtTime(hlas, t + .012);
    sila.gain.exponentialRampToValueAtTime(.0001, t + delka);
    zdroj.connect(sila).connect(smer).connect(hlavni);
    zdroj.start(t); zdroj.stop(t + delka);
  }
  function krok(p, stav, data, ticho) {
    if (!ctx) return;
    if (ticho !== pauza) {
      pauza = ticho;
      if (ticho) ctx.suspend().catch(() => {});
      else ctx.resume().catch(() => {});
    }
    if (ticho) return;
    const t = ctx.currentTime;
    if (t < (sumy.dale || 0)) return;
    sumy.dale = t + .085;
    const hladina = data.waterLevel;
    let more = 0, strana = 0;
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 + p.smer;
      for (const r of [12, 42, 105]) {
        const j = Math.round((p.x + Math.sin(a) * r) / data.step) + data.size *
          Math.round((p.z - Math.cos(a) * r) / data.step) + (data.size ** 2 - 1) / 2;
        if (data.heights[j] <= 0) {
          const k = 1 / (1 + r / 30);
          more += k;
          strana += k * Math.sin(a - p.smer);
          break;
        }
      }
    }
    sumy[1].smer.pan.setTargetAtTime(omez(strana / Math.max(1, more), -.8, .8), t, .2);
    const hlas = [.055 + .08 * stav.vitr + p.rychlost * .006,
      Math.min(1, more * .5) * (.13 + .071 * Math.sin(1.37 * t)) / (1 + p.y / 35),
      stav.voda * (stav.snih ? .015 : .125), p.leti ? .31 + .005 * Math.abs(p.vy) : 0];
    sumy.forEach((s, i) => s.sila.gain.setTargetAtTime(hlas[i], t, .085));
    sumy[3].filtr.frequency.setTargetAtTime(168 + p.rychlost * 2.9 + Math.max(0, p.vy) * 7, t, .08);
    if (p.rychlost > 1 && p.stoji && t >= dalsiKrok) {
      ton(t, 154, 43, .092, .082, 0);
      dalsiKrok = t + (p.rychlost > 4 ? .25 : .43);
    }
    if (t > dalsiPtak && p.vyska < 42 && p.y + hladina < 3900 && Math.abs(data.origin[1]) < 67 &&
      stav.den > .67 && stav.voda < .2 && data.heights.some((h) => h > 1)) {
      const strana = nahoda() * 1.6 - .8, hz = 1700 + 960 * nahoda();
      ton(t, hz, hz * 1.37, .16, .035, strana);
      ton(t + .2, hz * 1.12, hz * .87, .21, .023, strana);
      dalsiPtak = t + 5.2 + nahoda() * 7.6;
    }
  }
  function zrus() {
    if (ctx) ctx.close().catch(() => {});
    ctx = hlavni = sumy = null;
    dalsiPtak = dalsiKrok = 0;
  }
  return { zapni, zrus, krok, zapnuto: () => !!ctx };
}
