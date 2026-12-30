// Grafická karta si každý shader nejdřív přeloží. U domů a země to trvá čtvrt vteřiny, na
// vytíženém počítači i několik vteřin, a hra se na tu dobu zastaví. Další svět proto dostane
// hotové překlady od toho dnešního a zbytek se přeloží na pozadí, než do něj hráč vletí.
import * as T from '../vendor/three-187/three.module.js';
import { stejneShadery } from './opar.js?v=fd36928f';

// Tolik různých shaderů hra za celou výpravu nepotká, je to jen pojistka.
const NEJVYS = 200;

// Na chvíli ukáže i to, co je schované, prázdné nebo mimo záběr. Vrátí, jak to dát zpátky.
function ukazVse(koren) {
  const zpet = [];
  koren.traverse(o => {
    if (o.isLight || o.isScene) return;
    const { visible, frustumCulled, geometry } = o;
    const pocet = o.isInstancedMesh ? o.count : 1, dilu = geometry?.instanceCount;
    zpet.push(() => {
      Object.assign(o, { visible, frustumCulled });
      if (!pocet) o.count = 0;
      if (dilu === 0) geometry.instanceCount = 0;
    });
    Object.assign(o, { visible: true, frustumCulled: false });
    if (!pocet && o.instanceMatrix.count) o.count = 1;
    if (dilu === 0) geometry.instanceCount = 1;
  });
  return () => { for (const f of zpet) f(); };
}

// Pohled shora na celý svět do jediného bodu. Není perspektivní, hladina proto nekreslí odraz.
const shora = new T.OrthographicCamera(-9000, 9000, 9000, -9000, -20000, 20000), body = new WeakMap();
function doBodu(grafika, scena, stiny) {
  if (!body.has(grafika)) body.set(grafika, stejneShadery(new T.WebGLRenderTarget(1, 1), grafika));
  const { autoUpdate } = grafika.shadowMap, { autoReset } = grafika.info, cil = grafika.getRenderTarget();
  grafika.shadowMap.autoUpdate = stiny && autoUpdate;
  grafika.info.autoReset = false;
  grafika.setRenderTarget(body.get(grafika));
  try { grafika.render(scena, shora); }
  finally {
    grafika.setRenderTarget(cil);
    grafika.shadowMap.autoUpdate = autoUpdate;
    grafika.info.autoReset = autoReset;
  }
}

// Pošle do karty tvary, textury a překlady jedné části světa, která ještě není vidět. Three.js je
// nahrává, až když se poprvé kreslí, a po výměně by to v jediném snímku byly desítky megabajtů.
export function nahrajStranou(grafika, cast, scena) {
  const skryte = cast.parent?.children.filter(c => c !== cast && !c.isLight && c.visible);
  if (!skryte) return;
  for (const c of skryte) c.visible = false;
  const zpet = ukazVse(cast);
  try { doBodu(grafika, scena, false); }
  finally {
    zpet();
    for (const c of skryte) c.visible = true;
  }
}

export function shadery(grafika, kamera) {
  const drzene = new WeakSet(), nic = new T.Group();
  let pocet = 0;
  return {
    // Three.js zahodí program s posledním materiálem, který ho používá. Tady ho podržíme, i když
    // dnešní svět zrovna nemá domy nebo tramvaj. Vlastní ShaderMaterial pozná three.js podle čísla,
    // které se po uvolnění mění, u něj by to nepomohlo.
    podrz() {
      for (const p of grafika.info.programs) {
        if (pocet >= NEJVYS || drzene.has(p) || /ShaderMaterial$/.test(p.type)) continue;
        drzene.add(p);
        p.usedTimes++;
        pocet++;
      }
    },
    // Stíny se kreslí dřív, než three.js sečte světla scény. Bez téhle přípravy by je první snímek
    // nového světa překládal pro žádné světlo a druhý hned znovu pro slunce.
    svetla(scena) { grafika.compile(nic, kamera, scena); },
    // Zadá překlad a nečeká na něj.
    chystej(cast, scena) { grafika.compile(cast, kamera, scena); },
    hotovo: () => grafika.info.programs.every(p => p.isReady()),
    nahraj(cast, scena) { nahrajStranou(grafika, cast, scena); },
    // Pod úvodním obrázkem nakreslí jednou úplně všechno i se stíny, a k tomu vzorky věcí, které
    // hráč potká až jinde. Karta každý shader dopřeloží, až když s ním poprvé kreslí. Za letu by
    // na první dům, auto nebo člověka obraz čekal, někdy i přes vteřinu.
    zahrej(scena, vzory = []) {
      const skupina = new T.Group();
      if (vzory.length) scena.add(skupina.add(...vzory));
      const zpet = ukazVse(scena);
      try {
        // Zadané najednou se překládají na všech jádrech, při kreslení by šly jeden po druhém.
        grafika.compile(scena, kamera);
        doBodu(grafika, scena, true);
      } finally {
        skupina.removeFromParent();
        skupina.clear();
        zpet();
      }
    },
  };
}
