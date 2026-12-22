// Výškopis má u pobřeží falešné svahy a ve fjordech i plošiny vysoké stovky
// metrů. Moře za výřezem by stoupalo do kopce a nízké ostrovy by naopak zmizely
// pod hladinou. Kde je moře, ví mapa, viz vodaOkoli v online.js.

// V Milford Sound má výškopis místo hladiny plošinu vysokou přes 200 metrů, která
// přesahuje i na břeh. Moře se později srovná, na souši by z ní ale zůstaly zdi
// a jehly. Tam, kde je plošinou většina moře, se proto břeh ve stejné výšce i její
// příkrá hrana zahodí a doplní plynule mezi hladinou a nejbližší spolehlivou zemí.
// Za hranicí stažených dlaždic výšky chybějí, tam se nic nemění ani neodvozuje.
export function bezPlosiny(h, n, krok, jeMore) {
  const more = new Uint8Array(h.length), vysky = [], okraj = Math.ceil(30/krok);
  for(let k=0;k<h.length;k++) more[k] = jeMore(k) ? 1 : 0;
  for(let z=okraj;z<n-okraj;z++) for(let x=okraj;x<n-okraj;x++) {
    const k = z*n+x;
    if(more[k] && Number.isFinite(h[k]) && more[k-okraj] && more[k+okraj] && more[k-okraj*n] && more[k+okraj*n]) vysky.push(h[k]);
  }
  const vysoke = vysky.filter(v => v>150).sort((a,b) => a-b), kvantil = q => vysoke[Math.floor(vysoke.length*q)];
  if(vysoke.length*krok*krok<20000 || vysoke.length<vysky.length*.4 || kvantil(.75)-kvantil(.25)>60) return 0;

  const plosina = kvantil(.5), stejne = k => Math.abs(h[k]-plosina)<80;
  const sousede = k => [k%n ? k-1 : -1,k%n<n-1 ? k+1 : -1,k-n,k+n<h.length ? k+n : -1].filter(s => s>=0 && Number.isFinite(h[s]));
  const vadna = new Uint8Array(h.length), odMore = new Uint8Array(h.length), vada = [];
  let kraj = [];
  for(let k=0;k<h.length;k++) if(more[k]) kraj.push(k);
  for(let d=1;d*krok<200;d++) {
    const dalsi = [];
    for(const k of kraj) for(const s of sousede(k)) if(!more[s] && !vadna[s] && (stejne(s) || h[s]>25 && d*krok<=Math.max(24,krok))) {
      vadna[s] = 1; odMore[s] = d; vada.push(s); dalsi.push(s);
    }
    kraj = dalsi;
  }
  // Hrana plošiny, dokud padá víc než 56 stupňů.
  kraj = vada.slice();
  for(let k=0;k<h.length;k++) if(more[k] && stejne(k)) kraj.push(k);
  while(kraj.length) {
    const dalsi = [];
    for(const k of kraj) for(const s of sousede(k)) if(!more[s] && !vadna[s] && h[k]-h[s]>1.5*krok && odMore[k]<250) {
      vadna[s] = 1; odMore[s] = odMore[k]+1; vada.push(s); dalsi.push(s);
    }
    kraj = dalsi;
  }
  const hotovo = Uint8Array.from(vadna,v => 1-v);
  kraj = [];
  for(const k of vada) for(const s of sousede(k)) if(!more[s] && !vadna[s]) kraj.push([k,h[s]]);
  for(const k of vada) h[k] = 0;
  for(let d=1;kraj.length;d++) {
    const dalsi = [];
    for(const [k,v] of kraj) if(!hotovo[k]) {
      hotovo[k] = 1;
      h[k] = v*odMore[k]/(odMore[k]+d);
      for(const s of sousede(k)) if(!hotovo[s]) dalsi.push([s,v]);
    }
    kraj = dalsi;
  }
  for(let i=0;i<40;i++) for(const k of vada) {
    const okoli = sousede(k);
    h[k] = okoli.reduce((a,s) => a+(more[s] ? 0 : h[s]),0)/okoli.length;
  }
  return vada.length;
}

// Vrchol skutečného ostrova leží na ostrově. Když je hned vedle v moři stejně
// vysoko, vyzvedl ho jen šum výškopisu a patří mu nízký ostrůvek.
export function usadOstruvky(h, n, krok, jeMore) {
  const hotovo = new Uint8Array(h.length);
  for(let k=0;k<h.length;k++) {
    if(hotovo[k] || jeMore(k)) continue;
    const kus = [k];
    let kraj = false, vrchol = 0, vedle = 0;
    hotovo[k] = 1;
    for(let i=0;i<kus.length;i++) {
      const s = kus[i], x = s%n;
      if(!x || x===n-1 || s<n || s>=h.length-n) kraj = true;
      vrchol = Math.max(vrchol,h[s]);
      for(const t of [x ? s-1 : -1,x<n-1 ? s+1 : -1,s-n,s+n]) {
        if(t<0 || t>=h.length || hotovo[t]) continue;
        if(jeMore(t)) vedle = Math.max(vedle,h[t]);
        else { hotovo[t] = 1; kus.push(t); }
      }
    }
    // Chybějící výška vedle ostrova podmínku nesplní.
    if(kraj || kus.length>40 || !(vedle>=20 && vedle>=.9*vrchol)) continue;
    for(const s of kus) h[s] = Math.min(h[s],4+.06*krok*Math.sqrt(kus.length));
  }
}

export function srovnejMore(data) {
  const { heights, size, step, cover, predhuri, pohori, dalka, meta } = data;
  const oprav = (pole, n, jeMore) => {
    bezPlosiny(pole,n,64,jeMore);
    usadOstruvky(pole,n,64,jeMore);
  };
  if(cover?.includes(81) && !meta?.zaloha) bezPlosiny(heights,size,step,k => cover[k]===81);
  const uprav = (pole, voda, dno, misto) => {
    for(let k=0;k<pole.length;k++) {
      const druh = voda[misto(k)];
      if(druh===1) pole[k] = Math.min(pole[k],-1.5);
      else if(!druh && pole[k]>dno) pole[k] = Math.max(pole[k],1);
    }
  };
  for(const mapa of [predhuri,pohori]) if(mapa?.voda?.includes(1)) {
    const { pole, voda, n, krok } = mapa;
    if(krok===64) oprav(pole,n,k => voda[k]===1);
    // Nízké ostrovy a poldry patří nad vodu. Hluboko pod mořem bývá ve větší
    // dálce i skutečná souš, třeba Danakilská proláklina u Rudého moře.
    uprav(pole,voda,krok===64 ? -Infinity : -12,k => k);
    // Bližší okolí má 161 bodů, předhůří ve stejném kroku 193.
    if(krok!==64 || !dalka) continue;
    const vPredhuri = k => k%161+16+(Math.floor(k/161)+16)*n;
    oprav(dalka,161,k => voda[vPredhuri(k)]===1);
    uprav(dalka,voda,-Infinity,vPredhuri);
  }
  delete predhuri?.voda;
  delete pohori?.voda;
}
