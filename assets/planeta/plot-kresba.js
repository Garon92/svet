// Kresba zdí, plotů, živých plotů a vrat kolem domů. Síť je úsporná: plot je jediná plocha
// a prkna, tvárnice, vlny plechu nebo mříž do ní kreslí shader v metrech. Souřadnice nesou
// výšku nad zemí (-87,9 + 0,4 × metry) a metry podél plotu, vedlejší údaje druh, výšku a náhodné číslo.
import { smichej } from './barvy-mapy.js?v=ee586d93';
import { cihlyKraje } from './kraje.js?v=ee586d93';
import { barvyHliny, stavebniBarva } from './domy.js?v=ee586d93';

const kody = { omitka:0, tvarnice:1, cihla:2, hlina:3, kamen:4, dilce:5, plech:6, vlnity:7, prkna:8, lamely:9, planky:10,
  mriz:11, pletivo:12, panely:13, rakos:14, vrataPlech:15, vrataMriz:16, vrataDrevo:17, zivy:18, zaluzie:19, sloupek:20 };
const ROZTEC = { plech:2.6, vlnity:2.2, prkna:2.4, lamely:1.83, planky:2.4, rakos:2.2, mriz:2.4, panely:2.5, pletivo:2.6, zaluzie:2 };

const seda = [0x9b9994, 0x8f8d87, 0xa7a49c, 0x99938a], dreva = [0xa67c55, 0x8f887d, 0x7f6248, 0x99856c, 0x857a6c];
const kovy = [0x2c2e2f, 0x2f4a3a, 0x3a3c3e, 0x4c3a2e, 0x23282b, 0xd6d6d1], zelen = [0x43553a, 0x4d6041, 0x3b4c35, 0x586846];
const plechy = { vychod:[0x6a2a2e, 0x2c5344, 0x574039, 0x2e5c8e, 0x5c6166, 0x6a2a2e, 0xd7c8a2, 0x574039, 0xd9dad6, 0x2c5344],
  australie:[0xcabf9f, 0x55564e, 0x74736f, 0xdccba6, 0x3c3d3d, 0xa3947d, 0x868d74, 0xdcdacd], jinde:[0xa9abaa, 0x9fa3a3, 0x4e7690, 0x5a7c5e, 0xb4b2ab, 0x8b5a47] };
const natery = [0x3d6a8f, 0x47715a, 0x654d3e, 0x35383a, 0x4a8a86, 0x733a35, 0x83888b, 0xd2d0c8, 0x35383a, 0x654d3e];
const vychodni = new Set('RUS UKR BLR KAZ KGZ MDA UZB TJK TKM GEO ARM AZE ROU BGR SRB'.split(' '));
const cihlove = new Set('GBR IRL NLD BEL DNK IMN JEY GGY'.split(' '));
const vyber = (pole, k) => pole[Math.min(pole.length - 1, Math.floor(k * pole.length))];

// Čím se plot natírá nebo z čeho je postavený. Zeď zahrady mívá omítku jako dům.
export function barvyPlotu(profil) {
  const stat = profil.stat || profil.odhadJizdy, cihly = profil.cihly ?? cihlyKraje(stat, profil.region), kameny = profil.obklad?.kameny ?? [0xb9ac94, 0xaca08a, 0xc6baa0];
  const plech = ['AUS', 'NZL'].includes(stat) ? plechy.australie : vychodni.has(stat) ? plechy.vychod : plechy.jinde;
  const drevo = profil.obklad?.prkna ? [...dreva, ...profil.obklad.prkna.slice(0, 3)] : dreva, hlina = barvyHliny[stat] || barvyHliny.MLI;
  const suche = ['sucho', 'savana'].includes(profil.pas);
  return (druh, { styl, dum, los }) => {
    const b = (los * 7.31 + styl * 3.17) % 1;
    switch (druh) {
      case 'omitka': return smichej(stavebniBarva(dum?.omitka ?? vyber(profil.fasady, dum?.odstin ?? styl)), b < .3 ? 0xe4dfd3 : 0xb5aa99, .3 + .3 * b);
      case 'tvarnice': return vyber(seda, b);
      case 'cihla': return smichej(stavebniBarva(vyber(cihly, dum?.odstin ?? styl)), 0x8c7c70, .28);
      case 'hlina': return vyber(hlina, b);
      case 'kamen': return vyber(kameny, b);
      case 'dilce': return vyber([0xc3beb2, 0xb4b0a7, 0xd0c8b6, 0xbdb5a4], b);
      case 'plech': return vyber(plech, b);
      case 'vlnity': return vyber([0x9d9d9a, 0x90908d, 0xa8a7a2, 0x877c72], b);
      case 'prkna': return vyber(drevo, b);
      case 'lamely': return vyber([0xa5764a, 0x8b6a4c, 0x92897d, 0x7a5a41, 0xa08262], b);
      case 'zaluzie': return vyber([0x54463e, 0x6d6f71, 0xb7b5af, 0x3f3b39], b);
      case 'planky': return vyber([...drevo, 0xe2e0d8, 0x6d8266, 0x7a4f38], b);
      case 'rakos': return vyber([0xb79f70, 0xa58c60, 0xc3ad80], b);
      case 'mriz': return vyber(kovy, b);
      case 'panely': return b < .55 ? 0x35564a : 0x4a5054;
      case 'pletivo': return b < .55 ? 0x55705d : 0x9ba09f;
      case 'zivy': return smichej(vyber(zelen, b), 0x767a48, suche ? .45 : 0);
      default: return vyber(natery, b);
    }
  };
}

// Podezdívka a pilíře pod mříží nebo plaňkami.
function podezdivka(stat, los) {
  if (cihlove.has(stat)) return 'cihla';
  return los < .62 ? 'omitka' : los < .8 ? 'kamen' : los < .92 ? 'cihla' : 'tvarnice';
}
const vrataK = { mriz:'vrataMriz', zidkaMriz:'vrataMriz', panely:'vrataMriz', pletivo:'vrataMriz', planky:'vrataDrevo', zidkaPlanky:'vrataDrevo',
  prkna:'vrataDrevo', lamely:'vrataDrevo', rakos:'vrataDrevo', zivy:'vrataDrevo', zidka:'vrataMriz', zaluzie:'vrataMriz' };
const druhVrat = q => vrataK[q.sloh] || (q.barva.los < .74 ? 'vrataPlech' : 'vrataMriz');
const deravy = new Set(['planky', 'mriz', 'pletivo', 'panely', 'zaluzie', 'zidkaMriz', 'zidkaPlanky']);
// Skrz mříž, pletivo a plaňky prosvítá slunce i do stínu.
const prosvita = q => q.druh === 'vrata' || q.druh === 'branka' ? druhVrat(q) === 'vrataMriz' : deravy.has(q.druh);

// V dálce stačí dlouhé kusy, dokud se koruna plotu neodchýlí od rovné čáry o víc než pár centimetrů.
// Čára se umí do dílu vrátit z jiné strany, spojit se proto smí jen kusy, které na sebe opravdu sahají.
const sahaji = (p, q) => Math.hypot(p.b[0] - q.a[0], p.b[1] - q.a[1]) < .05;
export function sluc(kusy) {
  const ven = [];
  let p, body;
  for (const q of kusy) {
    const d = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]);
    if (p && q.linie && q.navazuje && p.linie === q.linie && p.druh === q.druh && sahaji(p, q)) {
      const t = body.at(-1)[0] + d;
      if (body.every(([s, y]) => Math.abs(p.y0 + (q.y1 - p.y0) * s / t - y) < .13)) {
        Object.assign(p, { b:q.b, y1:q.y1, dalsi:q.dalsi, sloupek1:q.sloupek1 });
        body.push([t, q.y1]);
        continue;
      }
    }
    ven.push(p = { ...q });
    body = [[d, q.y1]];
  }
  return ven;
}

export function kresliPloty(kusy, detail, { bod, barva, udaj, predmety, pozice, nater, stat }) {
  let q, d, ux, uz, zacatek, posledni;
  const plocha = (body, c, jas = 1) => {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [t, v, r, w = v, s = zacatek + t] = body[i];
      bod(q.a[0] + ux * t + uz * r, q.y0 + (q.y1 - q.y0) * t / d + v, q.a[1] + uz * t - ux * r, c, -87.9 + .4 * w, s, jas);
    }
  };
  const nastav = (druh, h, los, mira = 0) => udaj(kody[druh] * 1000 + Math.round(100 * Math.min(h, 9.9)), Math.floor(los * 31.99) * 1000 + Math.round(100 * Math.min(mira, 9.99)));
  // Zeď s tloušťkou, konce jen tam, kde nenavazuje další kus.
  function zed(t0, t1, v0, v1, r, c, konce) {
    plocha([[t0, v0, -r], [t1, v0, -r], [t1, v1, -r], [t0, v1, -r]], c);
    plocha([[t1, v0, r], [t0, v0, r], [t0, v1, r], [t1, v1, r]], c);
    plocha([[t0, v1, -r], [t1, v1, -r], [t1, v1, r], [t0, v1, r]], c);
    if (konce & 1) plocha([[t0, v0, r], [t0, v0, -r], [t0, v1, -r], [t0, v1, r]], c);
    if (konce & 2) plocha([[t1, v0, -r], [t1, v0, r], [t1, v1, r], [t1, v1, -r]], c);
  }
  const list = (v0, v1, r, c) => plocha([[0, v0, r], [d, v0, r], [d, v1, r], [0, v1, r]], c);
  function sloupky(roztec, v, r, c, strana = 0) {
    const n = Math.max(1, Math.round(d / roztec));
    nastav('sloupek', v, q.barva.los);
    for (let i = q.navazuje ? 1 : 0; i <= n; i++) {
      const t = d * i / n;
      if (r > .045) zed(t - r, t + r, -.2, v, r, c, 3);
      else for (const s of [-1, 1]) plocha([[t - r, -.2, strana - s * r], [t + r, -.2, strana + s * r], [t + r, v, strana + s * r], [t - r, v, strana - s * r]], c);
    }
  }
  function zivyPlot(h, c, los) {
    const w = .3 + .12 * los, tvar = [[-.78 * w, -.1], [-w, .5 * h], [-.93 * w, .86 * h], [-.62 * w, h], [.62 * w, h], [.93 * w, .86 * h], [w, .5 * h], [.78 * w, -.1]];
    const obal = (o, c) => {
      const p = detail ? tvar : [tvar[0], tvar[3], tvar[4], tvar[7]];
      let mira = 0;
      for (let i = 1; i < p.length; i++) {
        const [r0, v0] = p[i - 1], [r1, v1] = p[i], k = 1 + o, a = mira, b = mira + Math.hypot(r1 - r0, v1 - v0);
        plocha([[0, v0 + o * .16, r0 * k, a], [d, v0 + o * .16, r0 * k, a], [d, v1 + o * .16, r1 * k, b], [0, v1 + o * .16, r1 * k, b]], c, i > p.length / 3 && i < p.length * 2 / 3 ? 1.12 : 1);
        mira = b;
      }
      for (const [t, zavrit] of [[0, !q.navazuje], [d, !q.dalsi]]) if (zavrit) for (let i = 1; i < p.length / 2; i++) {
        const A = p[i - 1], B = p[i], C = p[p.length - 1 - i], D = p[p.length - i], k = 1 + o, x = t ? d + .3 * o : -.3 * o;
        plocha([A, D, C, B].map(([r, v]) => [x, v, r * k, v, zacatek + t + r]), c);
      }
    };
    nastav('zivy', h, los);
    obal(0, c);
    // Druhá, děravá vrstva listí vpředu rozbije hladký obrys.
    if (detail) { nastav('zivy', h, los, 1); obal(.17, c); }
  }
  function vrata() {
    const { sloh, w } = q, los = q.barva.los, druh = druhVrat(q);
    if (!detail && druh === 'vrataMriz') return;
    const h = sloh === 'zidka' ? .95 : Math.min(q.h, q.druh === 'vrata' ? 2.25 : 2.1), c = barva(nater(druh === 'vrataDrevo' ? sloh === 'zivy' ? 'planky' : sloh.replace('zidkaPlanky', 'planky') : ['mriz', 'panely', 'pletivo'].includes(sloh) ? sloh : druh, q.barva));
    nastav(druh, h, los, w);
    if (!q.otevrena || !detail || !q.dovnitr) { plocha([[0, 0, 0, 0, 0], [d, 0, 0, 0, w], [d, h, 0, h, w], [0, h, 0, h, 0]], c); return; }
    // Otevřené křídlo se otáčí do dvora kolem svého sloupku.
    const strana = Math.sign(uz * q.dovnitr[0] - ux * q.dovnitr[1]) || 1, uhel = 1.25 + .4 * los, dve = w > 1.9, l = dve ? w / 2 : w;
    for (const [t, smer, s] of dve ? [[0, 1, 0], [d, -1, w]] : [[0, 1, 0]]) {
      const u = t + smer * l * Math.cos(uhel), r = strana * l * Math.sin(uhel);
      plocha([[t, 0, 0, 0, s], [u, 0, r, 0, s + smer * l], [u, h, r, h, s + smer * l], [t, h, 0, h, s]], c);
    }
  }
  function kresli() {
    const { druh, h } = q, los = q.barva.los, od = pozice(), konce = (q.navazuje ? 0 : 1) | (q.dalsi ? 0 : 2);
    d = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]); if (!(d > .01)) return; ux = (q.b[0] - q.a[0]) / d; uz = (q.b[1] - q.a[1]) / d; zacatek = q.prubeh || 0;
    const uvnitr = q.uvnitr || 1;
    if (druh === 'vrata' || druh === 'branka') vrata();
    else if (druh === 'zivy') zivyPlot(h, barva(nater('zivy', q.barva)), los);
    else {
      const zidka = druh.startsWith('zidka'), vypln = druh === 'zidkaMriz' ? 'mriz' : druh === 'zidkaPlanky' ? 'planky' : zidka ? null : druh;
      const zaklad = zidka ? podezdivka(stat, los) : null, hz = druh === 'zidka' ? h : .36 + .34 * los;
      if (zaklad) {
        const c = barva(nater(zaklad, q.barva)), r = zaklad === 'kamen' ? .17 : .1;
        nastav(zaklad, hz, los);
        if (detail) zed(0, d, -.25, hz, r, c, konce); else list(-.25, hz, 0, c);
        if (detail && vypln) sloupky(2.9, h + .05, zaklad === 'kamen' ? .19 : .15, c);
      }
      if (vypln && ['omitka', 'tvarnice', 'cihla', 'kamen', 'dilce', 'hlina'].includes(vypln)) {
        const c = barva(nater(vypln, q.barva)), r = vypln === 'dilce' ? .035 : vypln === 'kamen' ? .18 : vypln === 'cihla' ? .11 : .09;
        nastav(vypln, h, los);
        if (!detail) list(-.25, h, 0, c);
        else if (vypln === 'hlina') {
          // Ručně hnětená koruna není rovná ani hranatá.
          const vlna = t => h + .07 * Math.sin(1.3 * t + 9 * los) + .04 * Math.sin(3.1 * t), n = Math.ceil(d / 1.6), tvar = [[-.19, -.25], [-.17, -.14], [-.08, 0], [.08, 0], [.17, -.14], [.19, -.25]];
          for (let i = 0; i < n; i++) {
            const t0 = d * i / n, t1 = d * (i + 1) / n, v = (k, t) => k === 0 || k === 5 ? -.25 : vlna(zacatek + t) + tvar[k][1];
            for (let k = 1; k < 6; k++) plocha([[t0, v(k - 1, t0), tvar[k - 1][0]], [t1, v(k - 1, t1), tvar[k - 1][0]], [t1, v(k, t1), tvar[k][0]], [t0, v(k, t0), tvar[k][0]]], c);
          }
          for (const [t, zavrit] of [[0, konce & 1], [d, konce & 2]]) if (zavrit) plocha([[t, -.25, -.19], [t, -.25, .19], [t, vlna(zacatek + t) - .06, .15], [t, vlna(zacatek + t) - .06, -.15]], c);
        } else zed(0, d, -.25, h, r, c, konce);
        if (detail && vypln === 'cihla' && los > .55) sloupky(3.2, h + .1, .17, c);
      } else if (vypln && (detail || !['mriz', 'panely', 'pletivo'].includes(vypln))) {
        const c = barva(nater(vypln, q.barva)), od = zaklad ? hz + .05 : 0;
        nastav(vypln, h, los, od);
        list(vypln === 'planky' || vypln === 'mriz' || vypln === 'panely' ? od + .04 : -.12, h, 0, c);
        if (detail && !zaklad) {
          const kov = ['plech', 'vlnity', 'mriz', 'panely', 'pletivo', 'zaluzie'].includes(vypln), silny = vypln === 'lamely';
          sloupky(ROZTEC[vypln], h + (silny ? .03 : ['mriz', 'panely', 'pletivo'].includes(vypln) ? .05 : -.04), silny ? .05 : kov ? .028 : .042,
            silny && los > .4 ? barva(0xa7a39a) : kov && vypln !== 'plech' ? c : kov ? barva(0x6f7274) : c, silny || kov && !['plech', 'vlnity'].includes(vypln) ? 0 : .05 * uvnitr);
        }
      }
    }
    // Pilíře po stranách vjezdu a branky.
    for (const [t, je] of [[0, q.sloupek0], [d, q.sloupek1]]) if (je && detail && druh !== 'zivy') {
      const silny = ['omitka', 'tvarnice', 'cihla', 'kamen', 'zidka', 'zidkaMriz', 'zidkaPlanky'].includes(druh), z = druh.startsWith('zidka') ? podezdivka(stat, los) : druh;
      const r = silny ? .17 : .05, v = silny ? Math.max(h, 1.1) + .12 : h + .06;
      nastav(silny ? z : 'sloupek', v, los);
      const c = barva(nater(silny ? z : druh === 'plech' || druh === 'vlnity' ? 'mriz' : druh, q.barva)), s = t ? d - r * .6 : r * .6;
      zed(s - r, s + r, -.25, v, r, c, 3);
    }
    if (pozice() > od) {
      if (posledni?.linie === q.linie && q.linie && posledni.do === od) posledni.do = pozice();
      else predmety.push(posledni = { druh:'plot', typ:q.druh, sloh:q.sloh, h, odhad:!q.zMapy, linie:q.linie, od, do:pozice() });
    }
  }
  // Prosvítající ploty přijdou až na konec sítě, složitější stín se pak počítá jen u nich.
  const vse = detail ? kusy : sluc(kusy);
  for (q of vse) if (!prosvita(q)) kresli();
  const hranice = pozice();
  for (q of vse) if (prosvita(q)) kresli();
  udaj();
  for (const p of predmety) delete p.linie;
  return hranice;
}

// Sytost a stáří se mění po metrech, drobná kresba mizí dřív, než se dostane pod bod obrazovky.
export const kresbaPlotu = `
  float kodPlotu=floor(posunFoto.x*100.+.5), druh=floor(kodPlotu*.001), vrch=mod(kodPlotu,1000.)*.01;
  float druhyUdaj=floor(posunFoto.y*100.+.5), los=floor(druhyUdaj*.001)/32.+.013, mira=mod(druhyUdaj,1000.)*.01;
  float x=patro.y, y=(patro.x+87.9)*2.5, vidim=1.-smoothstep(16.,64.,dal);
  vec2 m=max(fwidth(vec2(x,y)),vec2(.0001));
  float raster=mod(floor(gl_FragCoord.x)+2.*floor(gl_FragCoord.y),5.);
  rozptylene*=.66+.34*smoothstep(-.05,.45,y);
  if(druh<5.5 || druh>19.5){
    // Zdivo: stékance od koruny, ušpiněná pata a skvrny.
    float velke=noise2(vec2(x*.42+los*71.,y*.9)), jemne=noise2(vec2(x*6.3,y*6.3+los*31.));
    float stek=noise2(vec2(x*4.3+los*53.,y*.31))*smoothstep(.35,.75,noise2(vec2(x*.9+los*17.,3.7)))*smoothstep(vrch-1.2,vrch,y);
    float pata=1.-smoothstep(.03,.5,y+.24*(jemne-.5)+.28*(velke-.5));
    float koruna=nad(vrch-.06,y,m.y);
    diffuseColor.rgb*=(.92+.16*velke+.05*(jemne-.5))*(1.-.42*stek*(.45+los))*mix(vec3(1.),vec3(.72,.65,.56),.6*pata);
    skenPlotu=4.;
    if(druh<.5){
      diffuseColor.rgb*=1.+.07*koruna-.17*pas(vrch-.1,vrch-.06,y,m.y);
      // Opadaná omítka odkryje tvárnice.
      float opad=smoothstep(0.,.03,noise2(vec2(x*.9+los*97.,y*1.3))+.22*noise2(vec2(x,y)*5.)-(1.05-.27*los));
      if(opad>.004){
        vec2 q=vec2(x/.41,y/.2); q.x+=.5*mod(floor(q.y),2.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.272,.24)*(.85+.3*hash2(floor(q)))*(1.-.4*spara((.5-abs(fract(q)-.5))*vec2(.41,.2),m,.014)),opad*.9);
      }
    }else if(druh<1.5){
      vec2 q=vec2(x/.41,y/.2); q.x+=.5*mod(floor(q.y),2.);
      float malta=spara((.5-abs(fract(q)-.5))*vec2(.41,.2),m,.017)*vidim;
      float beton=max(1.-smoothstep(.11,.11+m.x,abs(mod(x+1.55,3.1)-1.55)),nad(vrch-.13,y,m.y)*step(.35,los));
      diffuseColor.rgb*=1.+mix((hash2(floor(q)+los*97.)-.5)*.2*vidim-.3*malta,.08,beton);
      reliefStrechy-=.006*malta*(1.-beton);
    }else if(druh<2.5){
      skenPlotu=5.;
      diffuseColor.rgb*=1.-.2*pas(vrch-.1,vrch-.06,y,m.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.44,.39),.7*koruna*step(.3,los));
    }else if(druh<3.5){
      float ryha=noise2(vec2(x*5.1+los*37.,y*.6)), hrudky=noise2(vec2(x*3.1,y*3.4+los*11.));
      diffuseColor.rgb*=.95+.1*hrudky-.2*ryha*smoothstep(vrch-1.1,vrch,y)+.2*vidim*smoothstep(.74,.9,noise2(vec2(x*39.,y*12.+los*7.)));
      reliefStrechy+=(.02*hrudky+.012*ryha)*vidim;
    }else if(druh<4.5){
      float r=y*4.7+.55*noise2(vec2(x*1.9,y*1.3+los*9.)), i=floor(r), s=x*(2.1+1.5*hash2(vec2(i,los*31.)))+7.*hash2(vec2(i,3.));
      vec2 f=abs(fract(vec2(s,r))-.5);
      float ton=hash2(vec2(floor(s),i+los*13.)), mezera=smoothstep(.38,.49,max(f.x+.05*(jemne-.5),f.y))*vidim;
      diffuseColor.rgb*=mix(vec3(1.),(.72+.56*ton)*mix(vec3(1.08,1.,.88),vec3(.9,.97,1.07),hash2(vec2(i,floor(s)+5.))),.35+.65*vidim)*(1.-.52*mezera);
      reliefStrechy+=.03*(1.-mezera)*vidim;
      skenPlotu=3.;
    }else if(druh<5.5){
      float a=abs(mod(x+1.,2.)-1.), sloup=1.-smoothstep(.055,.055+m.x,a), v=y/.41;
      float s=spara(vec2(9.,(.5-abs(fract(v)-.5))*.41),m,.02)*(1.-sloup)*vidim;
      diffuseColor.rgb*=1.+.09*(hash2(vec2(floor(v),floor((x+1.)*.5)+los*41.))-.5)-.38*s+.07*sloup;
      primeSvetlo*=1.-.4*vidim*pas(.055,.1,a,m.x);
    }
  }else if(druh<6.5){
    // Trapézový plech. Tabule se liší o odstín, u země je od bláta.
    float P=.137, f=fract(x/P), o=ostre(m.x/P), t=smoothstep(.06,.2,f)-smoothstep(.56,.7,f);
    float bok=(1.-smoothstep(.0,.1,abs(f-.13)))-(1.-smoothstep(.0,.1,abs(f-.63)));
    reliefStrechy+=.018*t*o;
    diffuseColor.rgb*=(1.+o*(.09*(t-.5)-.11*abs(bok)))*(.96+.08*hash2(vec2(floor(x/1.15),los*51.)));
    diffuseColor.rgb*=1.-.3*spara(vec2((.5-abs(fract(x/1.15)-.5))*1.15,9.),m,.006)*vidim;
    diffuseColor.rgb*=1.+.12*nad(vrch-.04,y,m.y)-.16*pas(vrch-.055,vrch-.04,y,m.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.16,.115),.45*(1.-smoothstep(.02,.4,y+.3*(noise2(vec2(x*2.3,y*3.+los*9.))-.5))));
    mapaLesku=.09;
  }else if(druh<7.5){
    // Vlnitý plech rezaví po tabulích a hlavně od země.
    float P=.078, o=ostre(m.x/P), w=cos(6.2832*x/P), h=hash2(vec2(floor(x/.76),los*57.));
    float z=noise2(vec2(x*8.3,y*2.9+los*7.));
    float rez=smoothstep(.44,.78,.6*noise2(vec2(x*1.7+los*91.,y*1.1))+.3*z+.34*h-.06+.24*(1.-smoothstep(0.,.55,y)));
    reliefStrechy+=.008*w*o;
    diffuseColor.rgb*=(.8+.34*h)*(1.+.13*w*o)*(1.-.4*spara(vec2((.5-abs(fract(x/.76)-.5))*.76,9.),m,.008)*vidim);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.113,.052)*(.65+.75*z)*(1.+.1*w*o),.84*rez);
    mapaLesku=.05*(1.-rez);
  }else if(druh<8.5){
    float P=.104+.04*step(.5,los), u=x/P, i=floor(u), f=fract(u), r=hash2(vec2(i,los*61.)), o=ostre(m.x/P);
    // Prkna nekončí stejně vysoko, širší mají sražené rohy.
    if(dal<60. && (y>vrch-.03*r || los>.5 && y>vrch-.03*r-.03+.09*(.5-abs(f-.5)))) discard;
    float s=spara(vec2((.5-abs(f-.5))*P,9.),m,.008), leta=noise2(vec2(x*46.,y*1.9+i*5.3)), suk=smoothstep(.86,.93,noise2(vec2(x*13.,y*3.7+i*9.1)));
    diffuseColor.rgb*=mix(.96,(.76+.42*r)*(.85+.3*leta-.25*suk),o)*(1.-.75*s);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.74,.73,.66),.6*(1.-smoothstep(.03,.42,y+.3*(r-.5))));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.5,.2)))*1.07,.5*noise2(vec2(x*.6+los*43.,y*.9)));
    reliefStrechy-=.007*s*o;
  }else if(druh<9.5){
    // Dílce z vodorovných prken mezi sloupky.
    float a=abs(mod(x+.915,1.83)-.915), pole=floor((x+.915)/1.83), v=y/.108, f=fract(v), r=hash2(vec2(floor(v),pole+los*47.)), o=ostre(m.y/.108);
    float lista=1.-smoothstep(.022,.022+m.x,abs(a-.46)), ram=max(nad(vrch-.04,y,m.y),nad(.83,a,m.x));
    float prkno=(.8+.34*r)*(1.-.46*o*smoothstep(.76,.98,f))*(.9+.2*noise2(vec2(x*3.1+r*9.,y*61.)));
    diffuseColor.rgb*=mix(prkno,.93+.15*noise2(vec2(x*31.,y*3.)),max(lista,ram)*vidim)*(.92+.16*hash2(vec2(pole,los*29.)));
    primeSvetlo*=1.-.4*vidim*pas(.055,.085,a,m.x);
    if(los>.4) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.38,.36,.325)*(.9+.2*noise2(vec2(x,y)*9.)),1.-nad(.19,y,m.y));
  }else if(druh<10.5){
    // Plaňky. V dálce jich je méně a jsou širší, jinak by z nich zbylo zrnění.
    float n=exp2(clamp(ceil(log2(m.x*26.)),0.,5.)), P=.122*n, u=x/P, a=abs(fract(u)-.5)*P, i=floor(u), h=vrch-mira;
    bool svlak=min(abs(y-mira-.22*h),abs(y-mira-.78*h))<.036;
    float r=hash2(vec2(i,los*67.));
    if(a>.039*n || y>vrch-(n<1.5 ? 1.05*a : 0.)-.012*r){ if(!svlak) discard; diffuseColor.rgb*=.66; }
    else diffuseColor.rgb*=(.84+.28*r)*(.9+.2*noise2(vec2(x*41.,y*2.3+i*3.1)))*(1.-.18*smoothstep(.6,1.,a/(.039*n)));
    diffuseColor.rgb*=1.-.25*(1.-smoothstep(mira,mira+.3,y));
  }else if(druh<11.5){
    float n=m.x>.017 ? 2. : 1., P=.112*n, a=abs(fract(x/P)-.5)*P, dole=mira+.05;
    bool kolej=min(abs(y-dole-.03),abs(y-vrch+.14))<max(.017,.55*m.y), tyc=m.x<.032 ? a<max(.0085*n,.5*m.x) && y>dole && y<vrch-1.6*a : raster<1.;
    if(!kolej && !tyc) discard;
    diffuseColor.rgb*=1.05-.3*min(1.,a/(.0085*n));
  }else if(druh<12.5){
    float n=m.x>.0065 ? 2. : 1.;
    vec2 q=abs(fract(vec2(x+y,x-y)*11.8/n)-.5)*.0848*n;
    bool drat=m.x<.017 ? min(q.x,q.y)<max(.0022,.36*max(m.x,m.y)) : raster<.5 && dal<75.;
    if(!drat && y<vrch-.012-.6*m.y) discard;
  }else if(druh<13.5){
    float n=m.x>.008 ? 2. : 1., k=m.y>.03 ? 2. : 1.;
    float a=abs(fract(x*20./n)-.5)*.05*n, b=abs(fract(y*5./k)-.5)*.2*k;
    bool drat=m.x<.02 ? a<max(.0026,.42*m.x) || b<max(.0052,.45*m.y) : raster<1. && dal<95.;
    if(!drat && abs(y-vrch+.01)>max(.006,.5*m.y)) discard;
    // Panel je po délce prolomený, na lomu se leskne.
    diffuseColor.rgb*=1.+.5*(1.-smoothstep(.02,.07,abs(mod(y,.62)-.31)));
  }else if(druh<14.5){
    float P=.021, i=floor(x/P), r=hash2(vec2(i,los*41.)), o=ostre(m.x/P);
    if(y>vrch-.17*r*r) discard;
    diffuseColor.rgb*=mix(.9,(.68+.5*r)*(1.-.3*abs(2.*fract(x/P)-1.)),o)*(.9+.2*noise2(vec2(x*.8+los*19.,y*2.1)));
    diffuseColor.rgb*=1.-.4*pas(.28,.31,mod(y,.52),m.y);
  }else if(druh<17.5){
    // Vrata a branky. U dvou křídel je mezi nimi spára, plech i dřevo nesahají až na zem.
    bool dve=mira>1.9;
    float kraj=min(min(x,mira-x),dve ? abs(x-.5*mira) : 9.), svisle=min(kraj,min(y-.06,vrch-y));
    float ram=1.-smoothstep(.045,.045+m.x,svisle), pricle=1.-smoothstep(.024,.024+m.y,abs(y-.46*vrch));
    if(y<.06 || dve && abs(x-.5*mira)<.006 && dal<16.) discard;
    float zamek=step(abs(abs(x-(dve ? .5*mira : mira-.12))-.07),.03)*step(abs(y-.5*vrch-.05),.07)*vidim;
    if(druh<15.5){
      float P=los>.5 ? .1 : .31, o=ostre(m.x/P), f=fract(x/P), t=smoothstep(.04,.14,f)-smoothstep(.48,.58,f);
      reliefStrechy+=(.012*t*o+.012*max(ram,pricle))*vidim;
      float rez=smoothstep(.55,.85,.65*noise2(vec2(x*2.1+los*77.,y*1.6))+.3*noise2(vec2(x*9.,y*7.))+.42*(1.-smoothstep(.05,.5,y)));
      diffuseColor.rgb*=(1.+.07*(t-.5)*o)*(.93+.12*noise2(vec2(x*1.1+los*7.,y*.8)))*(1.+.12*max(ram,pricle));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.105,.055),.5*rez*los);
      mapaLesku=.08;
    }else if(druh<16.5){
      float n=m.x>.017 ? 2. : 1., P=.11*n, a=abs(fract(x/P)-.5)*P;
      bool plna=los<.4 && y<.44*vrch;
      if(ram<.5 && pricle<.5 && !plna && !(m.x<.032 ? a<max(.0085*n,.5*m.x) : raster<1.)) discard;
      diffuseColor.rgb*=plna ? .92 : 1.05-.25*min(1.,a/(.0085*n));
    }else{
      float P=.112, i=floor(x/P), f=fract(x/P), r=hash2(vec2(i,los*61.)), o=ostre(m.x/P);
      diffuseColor.rgb*=mix(.96,(.78+.4*r)*(.86+.28*noise2(vec2(x*46.,y*1.9+i*5.3))),o)*(1.-.7*spara(vec2((.5-abs(f-.5))*P,9.),m,.009));
      diffuseColor.rgb*=1.-.35*(1.-smoothstep(.0,.03,abs(kraj-.004)));
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06),zamek);
  }else if(druh<18.5){
    // Stříhané listí: velké trsy, drobné listy a tma mezi nimi.
    vec2 q=vec2(x+los*53.,y);
    float o=1.-smoothstep(22.,80.,dal), velke=noise2(q*1.1), trs=noise2(q*5.7), list=.5*noise2(q*19.+3.*trs)+.5*noise2(q*47.);
    float l=mix(.5,list,o);
    if(mira>.5 && (l<.5 || o<.2)) discard;
    diffuseColor.rgb*=(.72+.32*velke+.26*trs)*(.42+1.14*l);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.32,1.16,.66),.6*smoothstep(.55,.8,l)*o);
    rozptylene*=mix(1.,.5+.8*smoothstep(.3,.66,list),o);
    reliefStrechy+=(.05*trs+.03*list)*o;
  }else{
    // Vodorovné lamely s mezerami.
    float P=.1*exp2(clamp(ceil(log2(m.y*34.)),0.,4.)), f=fract(y/P), a=abs(mod(x+1.,2.)-1.);
    if(f>.83 && a>.028) discard;
    diffuseColor.rgb*=(1.04-.22*f)*(.95+.1*hash2(vec2(floor(y/P),los*37.)));
    mapaLesku=.07;
  }`;

// Stín plotu: mezi plaňkami, mříží ani pletivem slunce nezůstane stát.
export const stinPlotu = `
  float kodPlotu=floor(posunFoto.x*100.+.5), druhPlotu=floor(kodPlotu*.001), vyskaPlotu=mod(kodPlotu,1000.)*.01, vPlotu=(patro.x+87.9)*2.5;
  if(patro.x> -89. && patro.x< -85.6){
    if(druhPlotu==10. && abs(fract(patro.y/.122)-.5)>.32 && abs(vPlotu-.5*vyskaPlotu)>.05) discard;
    if((druhPlotu==11. || druhPlotu==16.) && mod(floor(gl_FragCoord.x)+2.*floor(gl_FragCoord.y),5.)>.5 && abs(vPlotu-vyskaPlotu+.14)>.03) discard;
    if(druhPlotu==12. || druhPlotu==13.) if(mod(floor(gl_FragCoord.x)+2.*floor(gl_FragCoord.y),7.)>.5) discard;
    if(druhPlotu==19. && fract(vPlotu*10.)>.83) discard;
  }`;
