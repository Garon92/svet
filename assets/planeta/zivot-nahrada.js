// Auta a lidé podle skutečných modelů. Start výpravy na ně nečeká: teprve po
// přistání se stáhnou balíky, po kouscích se připraví a mezi dvěma snímky
// vystřídají kreslené tvary. Když se to nepovede, hra běží beze změny dál.

// Načtené moduly a zkompilované programy sdílejí všechny výřezy jedné výpravy.
// Do sousedního výřezu tak hráč přejde rovnou mezi stejná auta a lidi.
const hotove={}, kotvy=[];
let zivych=0;
export const model=jmeno=>hotove[jmeno] || null;

// Autoři pro panel Data, jakmile jsou jejich modely v ulici. Odkaz vede na úplný seznam.
const seznam='https://github.com/Garon92/svet/blob/main/docs/planeta-zivot.md#autoři-modelů-a-pohybů';
const autori={
  auta:'Modely aut ze Sketchfabu · ANDREO12, Antonis_zks, Hyap, itsvipergfx, Karol Miklas, Max, PAndras, RADMATTER12, razor24, '+
    'SimonStrikesBack, tnnv, vershinin.nvkz, ziedarchi, ziomek.jakub · CC BY 4.0 · zjednodušeno',
  lide:'Postavy ze Sketchfabu · Egunoff · CC BY 4.0 · Pohyby · ACCAD, The Ohio State University · CC BY 3.0 · '+
    '100STYLE, Mason, Starke a Komura (2022) · CC BY 4.0 · upraveno',
};
export const zdrojeModelu=stav=>Object.keys(autori).filter(jm=>stav?.[jm]==='hotovo').map(jm=>[autori[jm],seznam]);

// Úsporný režim a šetření daty zůstávají u kreslených tvarů.
export function povoleno() {
  return !globalThis.document?.documentElement.classList.contains('uspora') && !globalThis.navigator?.connection?.saveData;
}
const volno=()=>new Promise(r=>globalThis.requestIdleCallback ? requestIdleCallback(r,{timeout:240}) : setTimeout(r,20));

// Grafiku si půjčíme při nejbližším snímku. Program se pak zkompiluje mimo něj.
async function predkresli(T,scena,sit) {
  let koren=scena;
  while(koren.parent) koren=koren.parent;
  const [grafika,,kamera]=await new Promise(hotovo=>{
    const puvodni=koren.onBeforeRender;
    koren.onBeforeRender=function(...v) {
      koren.onBeforeRender=puvodni;
      puvodni?.apply(this,v);
      hotovo(v);
    };
  });
  const skupina=new T.Group();
  skupina.add(...sit);
  await grafika.compileAsync(skupina,kamera,koren);
  skupina.remove(...sit);
  return grafika;
}

// Každá vrstva umí načíst modul, připravit v něm tvary, vytvořit vzorovou síť
// a na začátku snímku vyměnit všechny své kreslené sítě.
export function nahrada(T,scena,vrstvy) {
  const stav={}, prichod=globalThis.performance?.now() ?? 0;
  const navazuje=zivych++>0;
  let zruseno=false, od=0, fronta=Promise.resolve();
  for(const jm of Object.keys(vrstvy)) stav[jm]=navazuje && hotove[jm] ? 'pripraveno' : 'ceka';

  async function priprav(jm) {
    const {nacti,tvary,vzory,nahraj}=vrstvy[jm];
    const m=await nacti();
    if(zruseno) return;
    await tvary(m,async()=>{ await volno(); return !zruseno; });
    if(zruseno) return;
    const sit=vzory(m);
    const grafika=await predkresli(T,scena,sit);
    if(zruseno) return sit.forEach(uklid);
    kotvy.push(...sit);
    await nahraj?.(m,grafika,async()=>{ await volno(); return !zruseno; });
    if(zruseno) return;
    hotove[jm]=m;
    stav[jm]='pripraveno';
  }
  function uklid(sit) {
    sit.dispose?.();
    sit.geometry.dispose();
    sit.material.dispose();
  }
  function dosad(jm) {
    stav[jm]='hotovo';
    stav[jm+'Ms']=Math.round((globalThis.performance?.now() ?? 0)-prichod);
    vrstvy[jm].vymen(hotove[jm]);
  }
  return {
    stav,
    // Sousední svět má auta a lidi hotové, ještě než do něj hráč vletí.
    *predem() {
      for(const jm of Object.keys(vrstvy)) if(stav[jm]==='pripraveno') { yield; dosad(jm); }
    },
    // Klid nastane, když je vykreslená celá krajina kolem místa přistání.
    krok(klid) {
      const ted=globalThis.performance?.now() ?? 0;
      if(klid) od||=ted;
      if(od && ted-od>1200) for(const jm of Object.keys(vrstvy)) if(stav[jm]==='ceka') {
        if(!povoleno()) { stav[jm]='vypnuto'; continue; }
        stav[jm]='nacita';
        // Auta a potom lidé, aby se o síť i procesor nepřetahovali.
        fronta=fronta.then(()=>zruseno || priprav(jm)).catch(e=>{
          stav[jm]='kreslene';
          stav.chyba=String(e?.message || e);
        });
      }
      for(const jm of Object.keys(vrstvy)) if(stav[jm]==='pripraveno') dosad(jm);
    },
    zrus() {
      zruseno=true;
      if(--zivych) return;
      kotvy.splice(0).forEach(uklid);
      for(const m of Object.values(hotove)) m.uvolni?.();
    },
  };
}
