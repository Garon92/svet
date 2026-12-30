// Ovládání v nativním dialogu, oddělené od klávesových zkratek a dotyků glóbu.
import { stavPodkladu, zdrojVysek } from './podklady.js?v=fd36928f';
import { ORTOFOTA } from './ortofota.js?v=fd36928f';
import { evidence } from './evidence.js?v=fd36928f';
import { rozplyn } from './rozplyn.js?v=fd36928f';
const JEMNOST = 3; // bodů minimapy na jedno políčko terénu (8 m)
const cesty = {
  zpet: 'M20 12H4m7-7-7 7 7 7',
  den: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M20 4l-1.5 1.5m-13 13L4 20',
  poznej: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6M7 10h6m-3-3v6',
  misto: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  sipka: 'm6 9 6 6 6-6',
  oci: 'M2 12Q12-4 22 12 12 28 2 12ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  dalekohled: 'M2 15 6 5q2-3 4 0v11M14 16V5q2-3 4 0l4 10M10 10h4M10 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0M22 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  fotka: 'M4 7h3l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 16v-5h-1m1-4v.5',
  auto: 'M3 10l2-5h14l2 5m-18 0h18v8H3ZM4 18v2h2v-2m12 0v2h2v-2M6 14h2m8 0h2',
  rychle: 'm4 6 6 6-6 6m9-12 6 6-6 6',
  brzda: 'M8 7v10M16 7v10M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
  hlas: 'M3 9h4l5-4v14l-5-4H3ZM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
  ticho: 'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m-6 0 6-6',
  pomoc: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v.6m0 3v.2',
  raketa: 'M9 15 6 12Q12 2 22 2q0 10-10 16Zm-3-3H2l3-5 5-1m2 12v4l5-3 1-5M6 17l-3 4 4-2M17 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  nahoru: 'M12 20V4m-7 7 7-7 7 7',
  dolu: 'M12 4v16m-7-7 7 7 7-7',
  pristat: 'M12 2v14m-7-7 7 7 7-7M3 21h18',
  konec: 'm6 6 12 12M6 18 18 6',
  vyska: 'm3 17 9-6 9 6M3 10l9-6 9 6',
};
const ikona = (j) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${cesty[j]}"/></svg>`;
const tl = (j, popis, text = '', znak = j) => `<button type="button" class="zp-${j}" data-zp="${j}" aria-label="${popis}" title="${popis}">${ikona(znak)}${text ? '<span>' + text + '</span>' : ''}</button>`;
export function panel(d, akce, misto, hrat, signal) {
  d.innerHTML = `<canvas class="zp-svet" tabindex="0" aria-label="Živá planeta, pohled do krajiny"></canvas>
    <div class="zp-horni">
      ${tl('zpet', 'Zpět na glóbus, ukáže, kde jsi (Esc)', 'Glóbus')}
      <button type="button" data-zp="mista" class="zp-misto" title="Vybrat místo">
        ${ikona('misto')}<span><small>Živá planeta</small><strong></strong></span>${ikona('sipka')}
      </button>
      <button type="button" class="zp-podklady" data-zp="info" title="Co o místě víme?">${ikona('info')}<span></span></button>
      ${tl('den', 'Čas, počasí a zvuk (T)', '14:30')}
      <div class="zp-mereni"><div>${ikona('vyska')}<b>0 m</b></div><small>nad povrchem</small></div>
      ${tl('hlas', 'Zapnout zvuk (Z)', '', 'ticho')}
      ${tl('pomoc', 'Ovládání (H)', 'Ovládání')}
    </div>
    <button class="zp-cil" type="button" data-zp="zrusCil" title="Ukončit navádění" hidden>${ikona('nahoru')}<span></span>${ikona('konec')}</button>
    <div class="zp-dolni">
      <div class="zp-mapa"><canvas width="240" height="240"></canvas><i>S</i><b></b></div>
      <div class="zp-palec"><i></i></div>
      <div class="zp-nastroje">
        ${tl('oci', 'Změnit pohled (V)', 'Pohled')}
        ${tl('dalekohled', 'Dalekohled (B)', 'Přiblížit')}
        ${tl('fotka', 'Vyfotit do deníku (F)', 'Vyfotit')}
        ${tl('poznej', 'Prozkoumat krajinu (P)', 'Poznat')}
        ${tl('info', 'Co víme z mapy?', 'Data')}
      </div>
      <div class="zp-pohyb">
       <div class="zp-jizda">
        ${tl('rychle', 'Zrychlit (Shift)', 'Shift')}
        ${tl('auto', 'Nastoupit do auta (E)', 'Auto')}
       </div>
       <div class="zp-let">
        ${tl('dolu', 'Klesat (Q)')}
        ${tl('nahoru', 'Skočit (mezerník)', 'Skok')}
        ${tl('raketa', 'Vzlétnout (J)', 'Vzlétnout')}
       </div>
      </div>
    </div>
    <button class="zp-vrat-ovladani" data-zp="cisty" type="button" aria-label="Vrátit ovládání (C)">${ikona('oci')}</button>
    <button class="zp-zdroje" data-zp="info" type="button"></button>
    <button class="zp-legenda" data-zp="puvod" type="button" aria-label="Vypnout zvýraznění původu dat" hidden>
      <span class="zp-zapis">Z mapy</span><span class="zp-odvozeno">Patra či snímky</span><span class="zp-odhad">Odhad</span>${ikona('konec')}
    </button>
    <output class="zp-zprava" aria-live="polite" hidden></output>
    <aside class="zp-okno" hidden><section><header><h2></h2>${tl('konec', 'Zavřít')}</header><div class="zp-obsah"></div></section></aside>
    <div class="zp-start"><i>${ikona('raketa')}</i><small>Živá planeta</small><strong></strong><p role="status">Připravujeme krajinu…</p>
      <button type="button" data-zp="mista" hidden>Vybrat jiné místo</button>${tl('zpet', 'Zpět na glóbus', 'Glóbus')}</div>`;
  const $ = (v) => d.querySelector('.zp-' + v);
  const ovladac = $('palec'), platno = $('svet'), okno = $('okno'), zprava = $('zprava');
  const klavesy = new Set(), smer = { x: 0, z: 0 };
  let rychle=false;
  let timer, palec, tazeni, mys, rezim, posledni;
  function rekni(text, ms = 3200) {
    clearTimeout(timer);
    zprava.textContent = text;
    zprava.hidden = false;
    timer = setTimeout(() => { zprava.hidden = true; }, ms);
  }
  function uvolni() {
    palec = tazeni = null;
    klavesy.clear();
    smer.x = smer.z = 0;
    ovladac.firstChild.style.transform = '';
  }
  function zavri() {
    okno.hidden = true;
    for (const el of d.children) if (el !== okno) el.inert = false;
    $('obsah').replaceChildren();
    platno.focus({ preventScroll: true });
  }
  function otevri(nadpis, obsah) {
    uvolni();
    okno.hidden = false;
    for (const el of d.children) if (el !== okno) el.inert = true;
    $('okno h2').textContent = nadpis;
    okno.setAttribute('aria-label', nadpis);
    $('obsah').replaceChildren(obsah);
    $('okno section').scrollTop = 0;
    $('konec').focus({ preventScroll: true });
  }
  function zacni(m) {
    zavri();
    $('start').hidden = false;
    $('start strong').textContent = $('misto strong').textContent = m.nazev;
    $('start p').textContent = 'Připravujeme krajinu…';
    $('start [data-zp=mista]').hidden = true;
    $('zdroje').textContent = (m.id === 'online' ? 'OpenFreeMap © OpenMapTiles · ' : '') + '© OpenStreetMap contributors · ODbL' + (m.id === 'online' ? '' : ' · Mapzen · ESA');
    rychle=false;
    rezim = posledni = undefined;
    zprava.hidden = true;
  }
  zacni(misto);
  d.addEventListener('click', (e) => {
    const j = e.target.closest('[data-zp]')?.dataset.zp;
    if (j === 'konec' || e.target === okno) return zavri();
    if(j==='rychle') {
      rychle=!rychle;
      platno.focus({ preventScroll:true });
      return;
    }
    if (j) akce(j);
  });
  d.addEventListener('cancel', (e) => { if (!okno.hidden) { e.preventDefault(); zavri(); } });
  const zkratky = { KeyZ:'hlas', KeyN:'okoli', KeyE:'auto', KeyU:'ulice', KeyC:'cisty', KeyM: 'puvod', KeyT: 'den', KeyP: 'poznej', KeyV: 'oci', KeyB: 'dalekohled', KeyJ: 'raketa', KeyF: 'fotka', KeyH: 'pomoc', KeyI: 'info', Space: 'nahoru' };
  const pohyb = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'KeyQ', 'KeyE', 'Space'];
  d.addEventListener('keydown', (e) => {
    // Chrome u opakovaného Esc událost cancel někdy vynechá a zavřel by místo karty celou hru.
    if (e.key === 'Escape' && !okno.hidden) { e.preventDefault(); e.stopPropagation(); zavri(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey || !hrat()) return;
    if (!okno.hidden) {
      if(e.code==='KeyH' && !e.repeat && okno.querySelector('.zp-navod')) {
        e.preventDefault(); e.stopPropagation(); zavri();
      }
      return;
    }
    if (e.code === 'Space' && e.target.tagName === 'BUTTON' && e.target.matches(':focus-visible')) return;
    if (!zkratky[e.code] && !pohyb.includes(e.code)) return;
    e.preventDefault();
    e.stopPropagation();
    klavesy.add(e.code);
    if (!e.repeat && zkratky[e.code]) akce(zkratky[e.code]);
  });
  d.addEventListener('keyup', (e) => klavesy.delete(e.code));
  window.addEventListener('blur', uvolni, { signal });
  document.addEventListener('visibilitychange', uvolni, { signal });
  signal.addEventListener('abort', () => clearTimeout(timer));
  for (const [j, kl] of [['nahoru', 'Space'], ['dolu', 'KeyQ']]) {
    const b = $(j);
    b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); klavesy.add(kl); };
    b.onlostpointercapture = () => klavesy.delete(kl);
  }
  let dotyk;
  platno.onpointerdown = (e) => {
    if (tazeni != null) return;
    platno.setPointerCapture(e.pointerId);
    tazeni = e.pointerId; dotyk = mys = e;
  };
  platno.onpointermove = (e) => {
    if (tazeni !== e.pointerId) return;
    if (dotyk && Math.hypot(e.clientX - dotyk.clientX, e.clientY - dotyk.clientY) <= 5) return;
    dotyk = null;
    akce('rozhled', e.clientX - mys.clientX, e.clientY - mys.clientY);
    mys = e;
  };
  platno.onpointerup = (e) => {
    if (e.pointerId === tazeni && dotyk && e.button === 0 && hrat()) akce('poznej', e.clientX, e.clientY);
  };
  platno.onlostpointercapture = () => { tazeni = null; };
  platno.oncontextmenu = (e) => e.preventDefault();
  ovladac.onpointerdown = (e) => {
    if (palec != null) return;
    ovladac.setPointerCapture(e.pointerId);
    palec = e.pointerId;
    ovladac.onpointermove(e);
  };
  ovladac.onpointermove = (e) => {
    if (palec !== e.pointerId) return;
    const r = ovladac.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2, z = r.top + r.height / 2 - e.clientY;
    const delka = Math.max(r.width * .32, Math.hypot(x, z));
    smer.x = x / delka; smer.z = z / delka;
    ovladac.firstChild.style.transform = `translate(${smer.x * 32}%, ${-smer.z * 32}%)`;
  };
  ovladac.onlostpointercapture = () => {
    smer.x = smer.z = 0;
    palec = null;
    ovladac.firstChild.style.transform = '';
  };
  const drzi = (...k) => +k.some((j) => klavesy.has(j));
  const mapka = $('mapa canvas').getContext('2d');
  let podklad, zdrojeMapy = '';
  return {
    platno, rekni, otevri, zavri, zacni, uvolni,
    reproduktor(hraje){
      const b=$('hlas');
      b.innerHTML=ikona(hraje?'hlas':'ticho');
      b.title=(hraje?'Vypnout':'Zapnout')+' zvuk (Z)';
      b.setAttribute('aria-label',b.title);
      b.setAttribute('aria-pressed',hraje);
    },
    legenda(zapnout) {
      // Skrytím aktivního tlačítka by se klávesnice vrátila na stránku pod hrou.
      const legenda = $('legenda');
      if (!zapnout && legenda.contains(document.activeElement)) platno.focus({ preventScroll: true });
      legenda.hidden = !zapnout;
      $('info').setAttribute('aria-pressed', zapnout);
      zprava.hidden = true;
    },
    pauza: () => !okno.hidden || document.hidden || (document.activeElement?.closest('dialog') && !d.contains(document.activeElement)),
    // Na slabém internetu se město stahuje i patnáct vteřin.
    cekame() { $('start p').textContent = 'Ještě chvilku. Stahujeme domy, stromy a cesty…'; },
    chyba(text, dalsi = false) {
      $('start').hidden = false;
      $('start p').textContent = text;
      $('start [data-zp=mista]').hidden = !dalsi;
    },
    globus(obraz, zdroje) {
      obraz.className = 'zp-globus';
      platno.after(obraz);
      d.classList.add('zp-nad-globem');
      if (zdroje) $('zdroje').textContent = zdroje;
    },
    // Uvedení zdroje u snímků, které jsou právě v krajině vidět.
    snimky(ortofota, druzice, leto, pocasi) {
      const text = zdrojeMapy + ortofota.filter((z) => !zdrojeMapy.includes(z.kredit)).map((z) => ' · ' + z.kredit).join('') +
        (druzice && !/ESA/.test(zdrojeMapy) ? ' · ESA' : '') + (leto && !/EOx/.test(zdrojeMapy) ? ' · EOxCloudless' : '') + (pocasi ? ' · Open-Meteo' : '');
      if ($('zdroje').textContent !== text) $('zdroje').textContent = text;
    },
    // První snímek hry je hotový. Obraz glóbu se podle potřeby přiblíží na
    // stejné měřítko a rozplyne se. Vrací, kolik vteřin má sestup počkat.
    odkryj(zvetseni, [x, y] = [0, 0], plynule) {
      const obraz = $('globus');
      d.classList.remove('zp-nad-globem');
      if (!obraz) return 0;
      if (!plynule) { obraz.remove(); return 0; }
      const doba = zvetseni > 1.04 ? Math.min(1, .3 + .22 * Math.log2(zvetseni)) : 0;
      obraz.style.transformOrigin = `calc(50% + ${x}px) calc(50% + ${y}px)`;
      obraz.style.transition = `transform ${doba}s cubic-bezier(.45,0,.7,1), opacity .36s linear ${Math.max(0, doba - .16)}s`;
      obraz.addEventListener('transitionend', (e) => { if (e.propertyName === 'opacity') obraz.remove(); });
      setTimeout(() => obraz.remove(), 1000 * doba + 1500);
      // Přechod začne až po prvním zobrazení hry pod obrazem.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (doba) obraz.style.transform = `scale(${zvetseni})`;
        obraz.style.opacity = 0;
      }));
      return doba;
    },
    prolinani() {
      const vrstva = document.createElement('canvas');
      vrstva.className = 'zp-prolnout';
      vrstva.width = platno.width;
      vrstva.height = platno.height;
      vrstva.getContext('2d').drawImage(platno, 0, 0);
      platno.after(vrstva);
      rozplyn(vrstva, 380);
    },
    hotovo(zaklad, m) {
      $('misto strong').textContent = m.nazev;
      $('podklady span').textContent = stavPodkladu(zaklad.data).text;
      $('zdroje').textContent = zaklad.data.meta?.zaloha ? 'Přehled · NOAA ETOPO · Natural Earth · © RESOLVE 2017' :
        (m.id === 'online' ? 'OpenFreeMap © OpenMapTiles · ' : '') + '© OpenStreetMap contributors · ODbL · ' + zdrojVysek(zaklad.data.meta) + (m.id === 'online' ? '' : ' · ESA');
      const { meta, oblast } = zaklad.data;
      if (meta?.vida) $('zdroje').textContent += ' · © VIDA';
      if (meta?.osmBudovy) $('zdroje').textContent += ' · Esri';
      if (meta?.rso) $('zdroje').textContent += ' · © ČSÚ';
      if (meta?.dmr5g || meta?.dmp || meta?.evidence?.zdroj === 'ruian') $('zdroje').textContent += ' · © ČÚZK';
      else if (meta?.evidence) $('zdroje').textContent += ' · ' + evidence.find(z => z.id === meta.evidence.zdroj).kredit;
      if (meta?.zastaveno) $('zdroje').textContent += ' · © DLR';
      const zeVzduchu = ORTOFOTA[meta?.zdrojOrtofota]?.kredit;
      if (zeVzduchu && !$('zdroje').textContent.includes(zeVzduchu)) $('zdroje').textContent += ' · ' + zeVzduchu;
      if (meta?.obkresEsri && !$('zdroje').textContent.includes(ORTOFOTA.esri.kredit)) $('zdroje').textContent += ' · ' + ORTOFOTA.esri.kredit;
      if (meta?.openBuildings) $('zdroje').textContent += ' · Google Open Buildings';
      if (oblast.snimky.chm) $('zdroje').textContent += ' · Meta/WRI';
      if (meta?.gem15) $('zdroje').textContent += ' · Google GEM-15';
      if (meta?.overture) $('zdroje').textContent += ' · Overture';
      if (m.id === 'online' && (meta?.worldcover || oblast.snimky.druzice && !oblast.snimky.letni)) $('zdroje').textContent += ' · ESA';
      if (oblast.snimky.letni) $('zdroje').textContent += ' · EOxCloudless';
      if (oblast.snimky.porost) $('zdroje').textContent += ' · GLAD';
      if (oblast.snimky.odhady || oblast.snimky.populace || meta?.obkres) $('zdroje').textContent += ' · GHSL';
      if (oblast.snimky.prameny) $('zdroje').textContent += ' · Panoramax';
      zdrojeMapy = $('zdroje').textContent;
      $('start').hidden = true;
      platno.focus({ preventScroll: true });
      const { size, domy } = zaklad.data;
      const zem = document.createElement('canvas');
      zem.width = zem.height = size;
      zem.getContext('2d').putImageData(new ImageData(zaklad.mapa, size, size), 0, 0);
      podklad = document.createElement('canvas');
      podklad.width = podklad.height = size * JEMNOST;
      const g = podklad.getContext('2d');
      g.drawImage(zem, -JEMNOST / 2, -JEMNOST / 2, size * JEMNOST, size * JEMNOST);
      g.setTransform(JEMNOST / 8, 0, 0, JEMNOST / 8, 160 * JEMNOST, 160 * JEMNOST);
      g.fillStyle = '#fff3d1';
      // Skutečný půdorys i s dvory. Obdélník by u paláce zakryl celé nádvoří.
      for (const b of domy) {
        g.beginPath();
        for (const p of b.diry ? [b.p, ...b.diry] : [b.p]) p.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z));
        g.fill('evenodd');
      }
    },
    vstup(ridi) {
      return [smer.x + drzi('KeyD', 'ArrowRight') - drzi('KeyA', 'ArrowLeft'),
        smer.z + drzi('KeyW', 'ArrowUp') - drzi('KeyS', 'ArrowDown'),
        ridi ? drzi('Space') : drzi('Space', 'KeyE') - drzi('KeyQ'), rychle || drzi('ShiftLeft', 'ShiftRight')];
    },
    ukaz(p, prvni, dalekohled, cas, cil) {
      const znacka=$('cil');
      znacka.hidden=!cil;
      if(cil){
        const x=cil.x-p.x,z=cil.z-p.z, vzd=Math.hypot(x,z);
        const smer=Math.atan2(x,-z)-p.smer-(p.rozhled||0);
        const uCile=vzd<(cil.typ==='pruchod'?2.4:5);
        znacka.firstElementChild.style.transform='rotate('+smer+'rad)';
        znacka.firstElementChild.style.visibility=uCile?'hidden':'';
        const text=cil.nazev+' · '+(uCile?'jsi na místě':Math.round(vzd)+' m')+(cil.odhad?' · odhad':'');
        if(text!==znacka.children[1].textContent){
          znacka.children[1].textContent=text;
          znacka.setAttribute('aria-label',text+'. Ukončit navádění');
        }
      }
      if ($('den span').textContent !== cas) $('den span').textContent = cas;
      const boost=!!(rychle||drzi('ShiftLeft','ShiftRight'));
      const stav = [p.leti, p.pristava, prvni, dalekohled, p.ridi, p.autoPobliz, boost].join();
      if (rezim !== stav) {
        rezim = stav;
        d.classList.toggle('zp-zoom', dalekohled);
        $('oci').setAttribute('aria-pressed', prvni);
        $('dalekohled').setAttribute('aria-pressed', dalekohled);
        $('rychle').setAttribute('aria-pressed',boost);
        $('auto').hidden=p.leti;
        $('auto').classList.toggle('zp-blizko',!!p.autoPobliz);
        $('auto span').textContent=p.ridi?'Vystoupit':p.autoPobliz?'Nastoupit':'Auto';
        $('auto').title=p.ridi?'Vystoupit (E)':'Nastoupit do auta (E)';
        $('auto').setAttribute('aria-label',$('auto').title);
        $('mereni small').textContent=p.ridi?'rychlost':'nad povrchem';
        $('mereni svg').style.display=p.ridi?'none':'';
        $('raketa').hidden=!!p.ridi;
        const nazev = p.pristava ? 'Zastavit' : p.leti ? 'Přistát' : 'Vzlétnout';
        $('raketa').innerHTML = ikona(p.leti && !p.pristava ? 'pristat' : 'raketa') + '<span>' + nazev + '</span>';
        $('raketa').title = nazev + ' (J)';
        $('raketa').setAttribute('aria-label', $('raketa').title);
        $('dolu').hidden = !p.leti;
        $('nahoru').innerHTML=ikona(p.ridi?'brzda':'nahoru')+'<span>'+(p.ridi?'Brzda':p.leti?'Výš':'Skok')+'</span>';
        $('nahoru').title = p.ridi ? 'Brzdit (mezerník)' : p.leti ? 'Stoupat (E)' : 'Skočit (mezerník)';
        $('nahoru').setAttribute('aria-label', $('nahoru').title);
      }
      const m = p.ridi ? (p.couva?'R ':'')+Math.round(p.rychlost*3.6)+' km/h' : Math.round(p.vyska)+' m';
      if (m !== posledni) { $('mereni b').textContent = m; posledni = m; }
      if ($('mapa').offsetWidth) {
        mapka.fillStyle = '#40657b';
        mapka.fillRect(0, 0, 240, 240);
        mapka.drawImage(podklad, ((p.x + 1280) / 8 - 37) * JEMNOST, ((p.z + 1280) / 8 - 37) * JEMNOST, 74 * JEMNOST, 74 * JEMNOST, 0, 0, 240, 240);
        if(cil){
          const x=cil.x-p.x,z=cil.z-p.z, m=Math.min(240/592,105/(Math.hypot(x,z)||1));
          mapka.beginPath();mapka.arc(120+m*x,120+m*z,9,0,Math.PI*2);
          mapka.fillStyle='#ffcb53';mapka.strokeStyle='#122537';mapka.lineWidth=4;
          mapka.fill();mapka.stroke();
        }
        $('mapa b').style.transform = 'rotate(' + p.smer + 'rad)';
      }
    },
  };
}
