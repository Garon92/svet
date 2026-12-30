// Grafická karta si každý shader nejdřív přeloží. U domů a země to trvá čtvrt vteřiny, na
// vytíženém počítači i několik vteřin, a hra se na tu dobu zastaví. Další svět proto dostane
// hotové překlady od toho dnešního a zbytek se přeloží na pozadí, než do něj hráč vletí.
import * as T from '../vendor/three-187/three.module.js';
import { stejneShadery } from './opar.js?v=d7b2d24b';

// Tolik různých shaderů hra za celou výpravu nepotká, je to jen pojistka.
const NEJVYS = 200;

export function shadery(grafika, kamera) {
  const drzene = new WeakSet(), nic = new T.Group();
  // Pohled shora na celý svět do jediného bodu. Není perspektivní, hladina proto nekreslí odraz.
  const shora = new T.OrthographicCamera(-9000, 9000, 9000, -9000, -20000, 20000), bod = stejneShadery(new T.WebGLRenderTarget(1, 1), grafika);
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
    // Pošle do karty tvary a textury jedné části světa, který ještě není vidět. Three.js je nahrává,
    // až když se poprvé kreslí, a po výměně by to v jediném snímku byly desítky megabajtů.
    nahraj(cast, scena) {
      const skryte = cast.parent?.children.filter(c => c !== cast && !c.isLight && c.visible);
      if (!skryte) return;
      const { autoUpdate } = grafika.shadowMap, { autoReset } = grafika.info, cil = grafika.getRenderTarget();
      for (const c of skryte) c.visible = false;
      grafika.shadowMap.autoUpdate = grafika.info.autoReset = false;
      grafika.setRenderTarget(bod);
      try { grafika.render(scena, shora); }
      finally {
        grafika.setRenderTarget(cil);
        grafika.shadowMap.autoUpdate = autoUpdate;
        grafika.info.autoReset = autoReset;
        for (const c of skryte) c.visible = true;
      }
    },
  };
}
