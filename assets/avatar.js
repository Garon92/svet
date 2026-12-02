// Můj cestovatel na glóbu: postavička (emoji), která stojí v hlavním městě státu, který dítě naposledy otevřelo,
// a při otevření dalšího státu k němu „přeletí“. Vybírá se v Objevuj → Můj cestovatel; pamatuje si ji prohlížeč.
import { mluv, ctiNahlas } from './hlas.js?v=493825b4';
import { h } from './dom.js?v=493825b4';

const KLIC = 'globus-avatar';
export const IKONY = ['🧒', '👧', '👦', '🧑‍🚀', '🦊', '🐻', '🐼', '🦁', '🐸', '🦄', '🐧', '🚀'];
// Jména postaviček (E097) – pro čtečku a pro předškoláky, kterým se jméno po výběru přečte.
const JMENA = { '🧒': 'dítě', '👧': 'holka', '👦': 'kluk', '🧑‍🚀': 'kosmonaut', '🦊': 'liška', '🐻': 'medvěd', '🐼': 'panda', '🦁': 'lev', '🐸': 'žába',
  '🦄': 'jednorožec', '🐧': 'tučňák', '🚀': 'raketa', '🤠': 'kovboj', '🧙': 'kouzelník', '🦸': 'superhrdina', '🧑‍✈️': 'pilot', '🐲': 'drak', '👑': 'král cestovatelů' };
const vyberIkonu = (avatar, ik) => {
  avatar.zmenIkonu(ik);
  if (ctiNahlas() || document.body.classList.contains('predskolak')) mluv(`Tvůj cestovatel je ${JMENA[ik] || 'postavička'}.`, { docasne: true });
};
// Odměny za objevené státy (razítka v pasu): další postavičky se odemknou po 10, 25, 50… státech.
export const ODMENY = [[10, '🤠', 'Kovboj'], [25, '🧙', 'Kouzelník'], [50, '🦸', 'Superhrdina'], [75, '🧑‍✈️', 'Pilot'], [100, '🐲', 'Drak'], [150, '👑', 'Král cestovatelů']];
export const nastaveni = () => { try { return { ikona: '🧒', zap: false, ...JSON.parse(localStorage.getItem(KLIC) || '{}') }; } catch { return { ikona: '🧒', zap: false }; } };
const uloz = (n) => { try { localStorage.setItem(KLIC, JSON.stringify(n)); } catch { /* soukromé okno */ } };

/** api: { maplibregl, map, data(soubor), bezAnimaci() } */
export function vytvorAvatar(api) {
  let marker = null;
  let bod = null;
  let let_ = 0;
  const prvek = () => h('div', { class: 'avatar-na-globu', 'aria-hidden': 'true' }, h('span', {}, nastaveni().ikona));
  const zobraz = (b) => {
    bod = b;
    if (!marker) marker = new api.maplibregl.Marker({ element: prvek(), anchor: 'bottom' }).setLngLat(b).addTo(api.map);
    else marker.setLngLat(b);
  };
  const hlavniMesto = async (id) => {
    const m = await api.data('mesta.json');
    const f = m.features.find((x) => x.properties.id === id && x.properties.typ === 'hl') || m.features.find((x) => x.properties.id === id);
    return f?.geometry.coordinates || null;
  };
  return {
    get bod() { return bod; },
    /** Zapne/vypne postavičku; začne na `start` (bod) nebo v Praze. */
    nastav(zap, start = null) {
      const n = nastaveni();
      uloz({ ...n, zap });
      if (!zap) { let_ += 1; marker?.remove(); marker = null; return; }
      zobraz(start || bod || [14.42, 50.09]);
    },
    /** Zaskáče radostí (nové razítko). */
    oslav() {
      const el = marker?.getElement();
      if (!el) return;
      el.classList.add('slavi');
      setTimeout(() => el.classList.remove('slavi'), 2200);
    },
    zmenIkonu(ikona) {
      uloz({ ...nastaveni(), ikona });
      if (marker) marker.getElement().firstChild.textContent = ikona;
    },
    /** Přeletí do hlavního města státu `id`. */
    async presun(id) {
      if (!nastaveni().zap) return;
      const cil = await hlavniMesto(id);
      if (cil) this.presunNa(cil);
    },
    /** Přeletí na bod [délka, šířka] – třeba na zastávku výpravy (E052). Stačí přímka v souřadnicích, je to krátká animace. */
    presunNa(cil) {
      if (!nastaveni().zap || !cil) return;
      if (!marker || !bod || api.bezAnimaci()) { zobraz(cil); return; }
      const [a, b] = [bod, cil];
      const dl = ((b[0] - a[0] + 540) % 360) - 180; // kratší cesta přes 180. poledník
      const muj = ++let_;
      const start = performance.now();
      const krok = (t) => {
        if (muj !== let_ || !marker) return;
        const k = Math.min(1, (t - start) / 1400);
        const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
        marker.setLngLat([a[0] + dl * e, a[1] + (b[1] - a[1]) * e]);
        marker.getElement().classList.toggle('leti', k < 1);
        if (k < 1) requestAnimationFrame(krok);
        else bod = cil;
      };
      requestAnimationFrame(krok);
    },
  };
}

/** Okno s výběrem postavičky a vypínačem. */
export function otevriVyber({ avatar, onZap, objeveno = 0 }) {
  let d = document.getElementById('avatar-vyber');
  if (!d) {
    d = h('dialog', { id: 'avatar-vyber', class: 'dialog dialog-nastroj', 'aria-labelledby': 'avatar-nadpis' });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    document.body.append(d);
  }
  const vykresli = () => {
    const n = nastaveni();
    d.replaceChildren(
      h('div', { class: 'dialog-hlava' },
        h('div', {}, h('h2', { id: 'avatar-nadpis' }, '🧳 Můj cestovatel na glóbu'), h('p', {}, 'Vyber si postavičku. Stojí tam, kde jsi byl naposledy, a přeletí s tebou do každého státu, který otevřeš.')),
        h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
      h('div', { class: 'nastroj-obsah' },
        h('div', { class: 'avatar-ikony', role: 'radiogroup', 'aria-label': 'Postavička' }, ...IKONY.map((ik) => h('button', {
          type: 'button', role: 'radio', class: `avatar-ikona${n.ikona === ik ? ' vybrana' : ''}`, 'aria-checked': String(n.ikona === ik),
          'aria-label': JMENA[ik] || ik, title: JMENA[ik] || '',
          onclick: () => { vyberIkonu(avatar, ik); vykresli(); },
        }, ik))),
        h('h3', { class: 'avatar-odmeny-nadpis' }, `🏅 Za objevené státy (máš ${objeveno})`),
        h('div', { class: 'avatar-ikony avatar-odmeny' }, ...ODMENY.map(([pocet, ik, nazev]) => (objeveno >= pocet
          ? h('button', {
            type: 'button', role: 'radio', class: `avatar-ikona${n.ikona === ik ? ' vybrana' : ''}`, 'aria-checked': String(n.ikona === ik), title: nazev, 'aria-label': nazev,
            onclick: () => { vyberIkonu(avatar, ik); vykresli(); },
          }, ik)
          : h('span', { class: 'avatar-ikona zamcena', title: `${nazev} – odemkne se za ${pocet} objevených států` }, h('span', { 'aria-hidden': 'true' }, '🔒'), h('small', {}, String(pocet)))))),
        h('label', { class: 'napoveda-prepinac' },
          h('input', { type: 'checkbox', checked: n.zap, onchange: (e) => { onZap(e.target.checked); vykresli(); } }),
          h('span', {}, 'Ukazovat cestovatele na glóbu'))));
  };
  vykresli();
  if (!d.open) d.showModal();
}
