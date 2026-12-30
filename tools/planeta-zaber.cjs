// Společný základ testů nad hotovou scénou Živé planety. Hra zůstává stejná,
// test ji jen zpřístupní, vykreslí vlastní kamerou a přečte měření.
const assert = require('node:assert/strict');
exports.adresa = process.env.PLANETA_URL || 'http://127.0.0.1:8000/';

exports.prohlizec = chromium => chromium.launch(process.platform === 'darwin'
  ? { channel: 'chromium', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] }
  : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

exports.zpristupni = src => {
  const s = src.replace('scena.add(postava.model);', `scena.add(postava.model);
      window.shora={data,stav,fyzika,svet,scena,grafika,kamera,pocatek,T,postava,snimek:(w,h,kam,zmena)=>{
        const {width,height}=ui.platno, {aspect,fov}=kamera, mlha=scena.fog, videt=postava.model.visible;
        const cil=kam||kamera, vody=[];
        postava.model.visible=false;
        grafika.setSize(w,h,false);
        // Shora se porovnává povrch, ne vzduch. Voda má mlhu ve vlastním shaderu.
        if(kam){
          scena.fog=null;
          scena.traverse(o=>{const u=o.userData.druh==='voda'&&o.material.uniforms.mlha;
            if(u&&!vody.some(v=>v[0]===u)){vody.push([u,u.value]);u.value=0}
            const vzduch=o.material?.uniforms?.o_vzduch?.value;
            if(vzduch&&vzduch.x){vody.push([{set value(v){vzduch.x=v}},vzduch.x]);vzduch.x=0}});
        }
        else { kamera.aspect=w/h; kamera.fov=62; kamera.updateProjectionMatrix(); }
        const vrat=zmena?.(scena,T);
        grafika.render(scena,cil);
        const url=ui.platno.toDataURL(kam||zmena?'image/png':'image/jpeg',.93);
        vrat?.();
        grafika.setSize(width,height,false);
        scena.fog=mlha; for(const [u,v] of vody)u.value=v;
        kamera.aspect=aspect; kamera.fov=fov; kamera.updateProjectionMatrix();
        postava.model.visible=videt;
        return url;
      }};`)
    .replace('svet.krok(model.position, kamera.position,', `if(window.pohledShora){
        const {x,y,z,smer,sklon}=window.pohledShora;
        kamera.rotation.set(sklon,-smer,0,'YXZ'); kamera.position.set(x,y,z);
      }
      svet.krok(model.position, kamera.position,`)
    .replace('    if (!(snimky++ % 3)) {', `    window.poSnimku?.({scena, kamera, pocatek, data, platno:ui.platno, T, merit});
    if (!(snimky++ % 3)) {`)
    // Hra výpis překladače nečte, čekala by na kartu. V testu ho potřebujeme.
    .replace('checkShaderErrors = false', 'checkShaderErrors = true');
  assert(s.includes('checkShaderErrors = true') && s.includes('window.shora=') && s.includes('window.pohledShora') && s.includes('window.poSnimku'), 'Test neodpovídá hra.js.');
  return s;
};

// Hotová krajina: všechny díly i snímky dorazily a přílet skončil.
exports.hotovo = () => { const m = document.getElementById('zp')?.mereni;
  return m && m.startMs > 0 && !m.uvod && m.hotovo > 0 && m.hotovo === m.celkem && m.letecky.stav !== 'nacita'; };

exports.stranka = async (b, { hodina = 12, priprav } = {}) => {
  const kontext = await b.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await kontext.addInitScript(h => { window.shoraHodina = h; }, hodina);
  await kontext.addInitScript(() => {
    try { speechSynthesis.speak = () => {}; } catch {}
    HTMLMediaElement.prototype.play = () => Promise.resolve();
    localStorage.setItem('planeta.ticho', 'ano');
  });
  await kontext.route('**/planeta/hra.js*', async r => { const o = await r.fetch(); await r.fulfill({ response: o, body: exports.zpristupni(await o.text()) }); });
  await priprav?.(kontext);
  const p = await kontext.newPage();
  p.setDefaultTimeout(90000);
  p.chyby = [];
  p.on('pageerror', e => p.chyby.push(String(e)));
  p.on('console', z => { if (z.type() === 'error' && /shader|WebGL|THREE|program/i.test(z.text())) p.chyby.push(z.text().slice(0, 900)); });
  await p.goto(exports.adresa + '?test=1', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.globus?.map?.loaded());
  return { kontext, p };
};

exports.pristan = async (p, [lon, lat], zoom = 17) => {
  await p.evaluate(([lon, lat, zoom]) => { window.pohledShora = null; globus.map.jumpTo({ center: [lon, lat], zoom, bearing: 0, pitch: 0 }); }, [lon, lat, zoom]);
  await p.waitForTimeout(500);
  await p.click('.pristani-start');
  await p.waitForFunction(exports.hotovo, null, { timeout: 120000 });
};
exports.opust = async p => {
  await p.click('.zp-horni .zp-zpet');
  await p.waitForSelector('#zp', { state: 'detached' });
};

// Hráč zůstane uprostřed záběru, řídí se jím stupeň detailu. Vrací výšku země.
exports.postav = p => p.evaluate(async () => {
  const { data, stav, fyzika } = window.shora;
  Object.assign(stav, { hodina: window.shoraHodina, plyne: false, volba: 'jasno', obdobi: 'leto' });
  const { povrch } = await import('./assets/planeta/prostor.js');
  const { povrchCesty } = await import('./assets/planeta/meritko.js');
  const cesty = povrchCesty(data), y = Math.max(povrch(data)(0, 0) + cesty(0, 0), cesty.most(0, 0), 0);
  Object.assign(fyzika.p, { x: 0, z: 0, y, smer: 0, leti: true, vyska: .1, rychlost: 0, vy: 0, stoji: false });
  window.pohledShora = { x: 0, y: y + 97, z: 0, smer: 0, sklon: -20 * Math.PI / 180 };
  const strop = Math.max(...data.domy.filter(d => d.x1 > -215 && d.x0 < 215 && d.z1 > -215 && d.z0 < 215).map(d => d.y + (d.hreben || 0)), y);
  return { y, strop };
});
exports.kolmo = (p, strana, vyska, bodu = 1024) => p.evaluate(([strana, vyska, bodu]) => {
  const { T, pocatek, snimek } = window.shora, r = strana / 2;
  const k = new T.OrthographicCamera(-r, r, r, -r, 1, vyska + 3500);
  k.position.set(-pocatek.x, window.shora.fyzika.p.y + vyska - pocatek.y, -pocatek.z);
  k.rotation.set(-Math.PI / 2, 0, 0); k.updateMatrixWorld();
  return snimek(bodu, bodu, k);
}, [strana, vyska, bodu]);
