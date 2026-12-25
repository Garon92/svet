// Skutečný letecký snímek jako povrch země. Kde ho úřady dovolují zobrazit
// (seznam je v ortofota.js), má tři úrovně: celý výřez, okolí hráče a po
// přistání i ostrý detail. Dlaždice leží v mozaice, kterou při cestě
// přepisujeme po řadách, takže přechod mezi výřezy nic znovu nestahuje ani
// nepřepíná. Všude na světě se přidá dvojice družicových snímků pro krajinu
// za výřezem, bez leteckého snímku i pod ním.
import * as T from '../vendor/three-187/three.module.js';
import { doMapy } from './prostor.js?v=ee586d93';
import { dlazdice, umisteni, naDlazdicich, okno, poradi, ctverecDruzice, umisteniObrazu, expozice, dolniSnih, jasPovrchu, porovnej, ladeniMista, kotvaUlic } from './letecky-mapa.js?v=ee586d93';
import { suchoKraje } from './mapa-travy.js?v=ee586d93';
import { ORTOFOTA, zdrojeMista, stredDlazdice, nejvic } from './ortofota.js?v=ee586d93';

// Výřez kryje blok 5 × 5 dlaždic, mozaika 8 × 8 pojme i sousední blok.
const VYREZ = 5, SIRE = 8, PRECHOD = .65, POSUN = .8;
// Bloky kolem hráče se oba posouvají po 393 m, aby služba nepoznala přesné
// místo. Okolí tak sahá aspoň 390 m daleko, detail 98 až 490 m.
const BLOKY = { okoli:{z:17,n:6,hrana:2}, detail:{z:18,n:6,hrana:4} };

// Družice: vnitřní snímek 12 m na bod, vnější 80 m. Nový se žádá, až se hráč
// od středu vzdálí o „posun“ metrů, ve výřezu ho tak vždy obklopuje rezerva.
const DRUZICE = { vnitrni:{strana:12300,posun:2600}, vnejsi:{strana:82000,posun:14000} };

function mozaika(nazev,z,N) {
  const strana = N*256;
  const textura = new T.DataTexture(null,strana,strana);
  textura.source.dataReady = false;
  textura.colorSpace = T.SRGBColorSpace;
  textura.wrapS = textura.wrapT = T.RepeatWrapping;
  textura.magFilter = T.LinearFilter;
  textura.minFilter = T.LinearMipmapLinearFilter;
  textura.anisotropy = 8;
  textura.generateMipmaps = textura.needsUpdate = true;
  // Síla každé dlaždice a kolikrát je zvětšená z hrubší úrovně. Lineární odběr
  // mezi sousedy dává hladký přechod i kolem dlaždice, která nedorazila.
  const sila = new Uint8Array(N*N*2), platnost = new T.DataTexture(sila,N,N,T.RGFormat);
  platnost.wrapS = platnost.wrapT = T.RepeatWrapping;
  platnost.magFilter = platnost.minFilter = T.LinearFilter;
  platnost.needsUpdate = true;
  const m = { nazev, z, n:N, textura, platnost, sila, pole:Array(N*N).fill(null), okno:null, cil:null, posun:0 };
  m.misto = (x,y) => ((x%N)+N)%N+N*(((y%N)+N)%N);
  m.vymaz = i => { m.pole[i]=null; if(sila[i*2]) { sila[i*2]=0; platnost.needsUpdate=true; } };
  m.vycisti = () => { m.pole.fill(null); sila.fill(0); platnost.needsUpdate=true; m.okno=m.cil=null; m.posun=0; };
  return m;
}

// Proměnné shaderů bez jediného snímku. Doplní je skutečná místa a obrazy,
// samy o sobě stačí náhledu materiálu a krajině bez internetu.
export function prazdneSnimky(prazdna = new T.DataTexture(new Uint8Array(4),1,1)) {
  const vektor = () => ({value:new T.Vector4()}), textura = () => ({value:prazdna});
  prazdna.needsUpdate = true;
  return {
    silaSnimku:{value:0}, jasMista:{value:1}, ladeniSnimku:{value:new T.Vector3(1,1,1)}, kotvaSnimku:{value:new T.Vector3(1,1,1)}, silaDruzice:{value:new T.Vector2()},
    snimekVyrezu:textura(), platnostVyrezu:textura(), snimekOkoli:textura(), platnostOkoli:textura(),
    snimekDetailu:textura(), platnostDetailu:textura(), snimekVnitrni:textura(), snimekVnejsi:textura(),
    mistoVyrezu:vektor(), mistoOkoli:vektor(), mistoDetailu:vektor(), mistoVnitrni:vektor(), mistoVnejsi:vektor(),
    oknoVyrezu:vektor(), oknoOkoli:vektor(), oknoDetailu:vektor(), cistaZem:textura(), mistoCiste:vektor(), hotoveDily:{value:Array.from({length:25},()=>new T.Vector4(0,0,0,0))},
    mezeSnehu:{value:new T.Vector3()}, snihZimy:{value:0}, podSnehem:vektor(), jasPovrchu:{value:.3}, suchaZem:{value:0}, slunceSnimku:{value:new T.Vector3(0,1,0)},
  };
}

// Směr ke slunci ve chvíli focení. Úřady i družice snímají v teplé půli roku
// před polednem, slunce stojí na jihovýchodě, na jižní polokouli na severovýchodě.
export function slunceFoceni(sirka) {
  const v = Math.min(80,105-Math.abs(sirka))*Math.PI/180, a = 25*Math.PI/180;
  return [Math.cos(v)*Math.sin(a),Math.sin(Math.max(v,.5)),Math.cos(v)*Math.cos(a)*(sirka<0 ? -1 : 1)];
}

export function letecky({ uspora, internet, zima=()=>false, vlakno=() => {
  const adresa = new URL('./letecky-prace.js',import.meta.url);
  adresa.search = new URL(import.meta.url).search;
  return new Worker(adresa,{type:'module'});
} }) {
  const stav = { stav:'vypnuto', dlazdic:0, bajtu:0, chyb:0, ceka:0 };
  const svety = new Set(), prijato = [];
  let vyrez, okoli, detail, prace, aktivni, over = false, sila = 0, jas = 1, ladeni = [1,1,1,1,1,1], srovnano, ulice, grafika, prvni = true;
  const mozaiky = () => [vyrez,okoli,detail].filter(Boolean);
  // Jeden snímek celého okolí: {ctverec, textura, sila, leto, diry, obdobi}. Leto je
  // podíl letní mozaiky, prázdné znamená, že na snímku zůstal zimní sníh.
  const obrazy = { vnitrni:null, vnejsi:null }, cekaObraz = { vnitrni:null, vnejsi:null };
  const vzdal = ({stred},[lon,lat]) => Math.hypot((lon-stred[0])*Math.cos(lat*Math.PI/180),lat-stred[1])*111320;

  // Blíž k rovníku než 34 stupňů je bílá laguna, písek nebo sůl, ne sníh.
  const obdobi = ([,lat]) => dolniSnih(lat)>4500 ? '' : zima(lat) ? 'zima' : 'leto';
  // Hory se po změně ročního období ve hře vymění: v létě za snímek bez
  // zimního sněhu, v zimě zpátky. Krajina, kde sníh nebyl, zůstane.
  const zmeniSe = (o,ted) => !!o?.textura && o.obdobi!==ted && (ted==='zima' ? o.leto>0 : o.leto==null);
  function pozadej(origin) {
    const seznam = [], ted = obdobi(origin);
    for(const [k,{strana,posun}] of Object.entries(DRUZICE)) {
      const drzi = cekaObraz[k] || obrazy[k];
      if(drzi && vzdal(drzi.ctverec,origin)<posun && !zmeniSe(drzi,ted)) continue;
      const ctverec = ctverecDruzice(origin,strana);
      if(!ctverec) continue;
      const klic = ctverec.box+' '+ted;
      cekaObraz[k] = {ctverec,klic,obdobi:ted};
      stav.druzice++;
      seznam.push({uroven:k,klic,box:ctverec.box,leto:ted==='leto',zima:ted==='zima',bodu:uspora ? 512 : 1024});
    }
    if(seznam.length) prace.postMessage({druzice:seznam});
  }
  function druzicova(obraz) {
    const textura = new T.Texture(obraz);
    textura.flipY = false;
    // Odstíny jsou přímo odrazivost, ne barvy obrazovky. Převod je v shaderu.
    textura.colorSpace = T.NoColorSpace;
    textura.minFilter = T.LinearMipmapLinearFilter;
    textura.anisotropy = 8;
    textura.onUpdate = () => { obraz.close(); textura.onUpdate = null; };
    textura.needsUpdate = true;
    return textura;
  }
  function hotovyObraz({uroven,klic,obraz,stred,sito,leto,diry,bajty,chyba,znovu}) {
    // Podruhé přijde tentýž čtverec s vyznačenou vodou a doplněnými dírami,
    // nebo ostřejší z hlavní služby místo záložního.
    const c = znovu ? obrazy[uroven] : cekaObraz[uroven];
    stav.bajtuDruzice += bajty;
    if(c?.klic!==klic || znovu && !c.textura) { obraz?.close(); return; }
    if(!znovu) { cekaObraz[uroven] = null; stav.druzice--; }
    if(chyba) stav.chybDruzice++;
    // Neúspěšný čtverec si pamatujeme, aby se hra neptala v každém snímku.
    if(!obraz) {
      if(!obrazy[uroven]) obrazy[uroven] = {ctverec:c.ctverec,sila:0};
      else Object.assign(obrazy[uroven],{ctverec:{...obrazy[uroven].ctverec,stred:c.ctverec.stred},obdobi:c.obdobi});
      return;
    }
    const textura = druzicova(obraz), stary = obrazy[uroven];
    obrazy[uroven] = {klic,ctverec:c.ctverec,textura,stred,sito,leto,diry,obdobi:c.obdobi,sila:stary?.textura ? stary.sila : 0};
    stav.leto = [obrazy.vnitrni,obrazy.vnejsi].map(o=>o?.leto ?? null);
    stav.diry = [obrazy.vnitrni,obrazy.vnejsi].map(o=>+(o?.diry||0).toFixed(3));
    for(const s of svety) spoj(s);
    stary?.textura?.dispose();
  }

  // Roh okna určuje, jak se dlaždice pro mapové servery spojí do čtveřic.
  function posli(m,seznam,roh) {
    const nove = [], smi = online(), sudy = (v,o) => v-((v-o)%2+2)%2;
    for(const [x,y] of seznam) {
      const i = m.misto(x,y), stary = m.pole[i];
      if(stary?.x===x && stary.y===y && !(stary.chyba && performance.now()-stary.chyba>8000)) continue;
      m.vymaz(i);
      // Hrubší snímek smí okolí hráče jen dvakrát zvětšit, do detailu nepatří.
      const {zdroje:vse,okraj} = zdrojeMista(stredDlazdice(m.z,x,y));
      const zdroje = vse.filter(id => nejvic(id)>=(m===okoli ? m.z-1 : m.z));
      if(!zdroje.length) { m.pole[i] = {x,y,od:0,prazdna:true}; continue; }
      // Bez spojení zůstane místo prázdné a hra se zeptá až po dalším posunu.
      const dotaz = {uroven:m.nazev,z:m.z,x,y,zdroje,okraj,blok:[sudy(x,roh[0]),sudy(y,roh[1])]};
      m.pole[i] = smi ? {x,y,od:0,ceka:true,dotaz} : {x,y,od:0,prazdna:true,chyba:performance.now()};
      if(smi) nove.push(dotaz);
    }
    if(!nove.length) return;
    stav.ceka += nove.length;
    stav.stav = 'nacita';
    prace.postMessage({dlazdice:nove});
  }
  // Od okraje výřezu zbývá k okraji bloku vždy aspoň třetina dlaždice.
  const ctverec = origin => {
    const [x,y] = dlazdice(origin,15).map(v=>Math.round(v-VYREZ/2));
    return [x,y,x+VYREZ,y+VYREZ];
  };
  // Dlaždice souseda nesmí přepsat výřez, na kterém hráč ještě stojí.
  function pokryj(origin) {
    const [x0,y0,x1,y1] = ctverec(origin), drzi = aktivni && ctverec(aktivni), seznam = [];
    const stred = [(x0+x1-1)/2,(y0+y1-1)/2];
    for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++) {
      const p = vyrez.pole[vyrez.misto(x,y)];
      const obsazeno = drzi && p && (p.x!==x || p.y!==y) && p.x>=drzi[0] && p.x<drzi[2] && p.y>=drzi[1] && p.y<drzi[3];
      if(!obsazeno) seznam.push([x,y]);
    }
    posli(vyrez,seznam.sort((a,b)=>Math.hypot(a[0]-stred[0],a[1]-stred[1])-Math.hypot(b[0]-stred[0],b[1]-stred[1])),[x0,y0]);
  }

  // Když úřad nestihne poslat celý výřez včas, připraví se svět podle jiné fotky, než jaká leží
  // na zemi. Čistá zem ani barva ulic z cizí fotky na tuhle nesedí.
  function overZdroj(s) {
    let nase = 0, vse = 0;
    if(s.zdroj) for(const m of mozaiky()) for(const p of m.pole)
      if(p?.zdroje?.length && vzdal({stred:stredDlazdice(m.z,p.x,p.y)},s.origin)<900) { vse++; if(p.zdroje[0]===s.zdroj) nase++; }
    s.sedi = 2*nase>=vse;
    s.uniformy.mistoCiste.value.z = s.sedi ? s.cista : 0;
  }

  // Odstín leteckého snímku podle družice a barvy zdejších ulic. Počítá se, jen když
  // přibyl některý z podkladů. Bez nich zůstane snímek, jaký ho úřad vydal. Za městem
  // v polích platí dál barva posledních ulic.
  function cilovyOdstin() {
    const znam = vyrez ? vyrez.pole.filter(d=>d?.sito) : [], o = obrazy.vnitrni, tady = aktivni?.join();
    ulice = [...svety].find(s=>s.origin.join()===tady && s.sedi)?.ulice || ulice;
    const klic = znam.map(d=>d.x+','+d.y).join()+o?.ctverec.box+ulice;
    if(srovnano?.klic!==klic || srovnano.sito!==o?.sito) {
      const v = o?.sito && znam.length>5 ? porovnej(znam,o.ctverec,o.sito) : null;
      const zeSveta = znam.filter(d=>d.zdroje.some(id=>ORTOFOTA[id].svet)).length>znam.length/2;
      const podleDruzice = v ? ladeniMista(v,zeSveta ? .25 : .75) : srovnano?.podleDruzice || [1,1,1];
      srovnano = {klic,sito:o?.sito,podleDruzice,ladeni:[...podleDruzice,...kotvaUlic(podleDruzice,ulice)]};
    }
    return srovnano.ladeni;
  }
  // Expozice místa podle leteckých snímků, na které je družice sladěná.
  function cilovyJas() {
    const znam = vyrez ? vyrez.pole.filter(d=>d?.jas>0) : [];
    if(znam.length>5) return expozice(znam.reduce((s,d)=>s+d.jas,0)/znam.length*(.2126*ladeni[0]+.7152*ladeni[1]+.0722*ladeni[2]));
    // Kde celosvětový zdroj nic nemá, rozhodne družice jako na místě bez snímků.
    const b = obrazy.vnitrni?.stred, letecke = vyrez && (stav.ceka>0 || znam.length);
    return letecke || !b ? jas : expozice(.109*b[0]+.374*b[1]+.042*b[2]);
  }

  function hotovaDlazdice({uroven,x,y,obraz,jas:svetlost,sito,bajty,chyba,zdroje,zvetseni=1}) {
    const m = uroven==='okoli' ? okoli : uroven==='detail' ? detail : vyrez;
    const i = m?.misto(x,y), p = m?.pole[i];
    stav.ceka--; stav.bajtu += bajty;
    if(!p || p.x!==x || p.y!==y) { obraz?.close(); return; }
    p.ceka = false;
    // Oprava hotové dlaždice se nepovedla, stará zůstane.
    if(!obraz && p.od) return;
    p.jas = svetlost;
    p.sito = sito;
    p.zdroje = zdroje;
    over = true;
    m.sila[i*2+1] = Math.min(255,(zvetseni-1)*85);
    if(chyba) { stav.chyb++; p.chyba = performance.now(); }
    if(obraz) prijato.push({m,i,p,obraz});
    else { p.prazdna = true; if(!chyba) stav.mimo = (stav.mimo||0)+1; }
  }
  function nahraj(limit) {
    const davka = [];
    for(let k=0;k<prijato.length && davka.length<limit;k++) {
      const v = prijato[k];
      if(v.m.pole[v.i]!==v.p) { v.obraz.close(); prijato.splice(k--,1); }
      else davka.push(...prijato.splice(k--,1));
    }
    for(const m of mozaiky()) {
      const moje = davka.filter(v=>v.m===m);
      // Paměť i se zmenšeninami se zakládá před první dlaždicí. S vypnutým
      // generateMipmaps by textura zůstala navždy bez hrubších úrovní.
      if(moje.length && !m.zalozena) { grafika.initTexture(m.textura); m.zalozena = true; }
      moje.forEach(({i,p,obraz},k) => {
        const zdroj = new T.Texture(obraz);
        zdroj.flipY = false;
        // Zmenšeniny stačí spočítat jednou za celou dávku.
        m.textura.generateMipmaps = k===moje.length-1;
        grafika.copyTextureToTexture(zdroj,m.textura,null,new T.Vector2(i%m.n*256,Math.floor(i/m.n)*256));
        zdroj.dispose();
        obraz.close();
        p.od = performance.now();
        stav.dlazdic++;
      });
      m.textura.generateMipmaps = true;
    }
  }

  function posunBloku(m,origin,p,dt) {
    const {hrana} = BLOKY[m.nazev], bod = dlazdice(doMapy(origin,p.x,p.z),m.z);
    if(!m.okno) {
      m.okno = okno(bod,m.n,hrana,null);
      return posli(m,poradi(m.okno,m.n),m.okno);
    }
    if(m.cil) {
      // Nejdřív se za hráčem ztratí řada, kterou nové dlaždice přepíšou.
      m.posun = Math.min(1,m.posun+dt/POSUN);
      if(m.posun<1) return;
      m.okno = m.cil;
      m.cil = null;
      return posli(m,poradi(m.okno,m.n),m.okno);
    }
    const nove = okno(bod,m.n,hrana,m.okno);
    if(nove[0]!==m.okno[0] || nove[1]!==m.okno[1]) { m.cil = nove; m.posun = 0; }
  }
  // Rohy viditelné části mozaiky. Při posunu zmizí jen strana za hráčem.
  function rohy(m) {
    const [x,y] = m.okno, k = m.posun*m.posun*(3-2*m.posun);
    const r = [x,y,x+m.n,y+m.n];
    if(m.cil) for(const o of [0,1]) {
      const d = m.cil[o]-m.okno[o];
      if(d>0) r[o] += Math.min(m.n,d)*k; else if(d<0) r[o+2] += Math.max(-m.n,d)*k;
    }
    return r;
  }

  function nastav(s) {
    const zapis = (cil,z,r) => cil.set(r[0]-z[0],r[1]-z[1],r[2]-z[0],r[3]-z[1]);
    s.uniformy.silaDruzice.value.set(obrazy.vnitrni?.textura ? obrazy.vnitrni.sila : 0,obrazy.vnejsi?.textura ? obrazy.vnejsi.sila : 0);
    s.uniformy.silaSnimku.value = vyrez ? sila : 0;
    s.uniformy.jasMista.value = jas;
    s.uniformy.ladeniSnimku.value.fromArray(ladeni);
    s.uniformy.kotvaSnimku.value.fromArray(ladeni,3);
    if(!vyrez) return;
    zapis(s.uniformy.oknoVyrezu.value,s.vyrez.zaklad,ctverec(s.origin));
    for(const [m,cil,k] of [[okoli,s.uniformy.oknoOkoli.value,s.okoli],[detail,s.uniformy.oknoDetailu.value,s.detail]])
      if(m?.okno) zapis(cil,k.zaklad,rohy(m)); else cil.set(0,0,0,0);
  }

  const prazdna = new T.DataTexture(new Uint8Array(4),1,1);
  const online = () => internet() && navigator.onLine!==false && !navigator.connection?.saveData;
  // Stačí, když letecký snímek kryje kousek výřezu, třeba za hranicí.
  const lze = origin => {
    if(!online()) return false;
    const [x0,y0,x1,y1] = ctverec(origin);
    for(let y=y0;y<y1;y+=2) for(let x=x0;x<x1;x+=2) if(zdrojeMista(stredDlazdice(15,x,y)).zdroje.length) return true;
    return false;
  };

  function zastav() {
    prace?.terminate(); prace = null;
    for(const {obraz} of prijato) obraz.close();
    prijato.length = 0;
    for(const m of mozaiky()) { m.textura.dispose(); m.platnost.dispose(); }
    for(const k in obrazy) { obrazy[k]?.textura?.dispose(); obrazy[k] = cekaObraz[k] = null; }
    vyrez = okoli = detail = aktivni = null;
    sila = 0;
    jas = 1;
    ladeni = [1,1,1,1,1,1];
    srovnano = ulice = null;
  }
  const spoj = s => {
    const u = s.uniformy;
    u.snimekVyrezu.value = vyrez?.textura || prazdna;
    u.platnostVyrezu.value = vyrez?.platnost || prazdna;
    u.snimekOkoli.value = okoli?.textura || prazdna;
    u.platnostOkoli.value = okoli?.platnost || prazdna;
    u.snimekDetailu.value = detail?.textura || prazdna;
    u.platnostDetailu.value = detail?.platnost || prazdna;
    for(const [k,obraz,misto] of [['vnitrni','snimekVnitrni','mistoVnitrni'],['vnejsi','snimekVnejsi','mistoVnejsi']]) {
      u[obraz].value = obrazy[k]?.textura || prazdna;
      if(obrazy[k]?.textura) u[misto].value.set(...umisteniObrazu(s.origin,obrazy[k].ctverec));
    }
    const zeme = obrazy.vnitrni?.stred || obrazy.vnejsi?.stred;
    u.podSnehem.value.set(...(zeme || [0,0,0]),zeme ? 1 : 0);
    // Na letních snímcích je bílé jen to, co bílé zůstává celý rok.
    const videt = Object.values(obrazy).filter(o => o?.textura);
    u.mezeSnehu.value.x = videt.length && videt.every(o => o.leto!=null) ? 1e5 : s.odSnehu;
    nastav(s);
  };

  function zalozMozaiky(origin,bod) {
    vyrez = mozaika('vyrez',15,SIRE);
    if(!uspora) for(const [k,{z,n}] of Object.entries(BLOKY)) { const m = mozaika(k,z,n); if(k==='okoli') okoli = m; else detail = m; }
    pokryj(origin);
    if(okoli) posunBloku(okoli,origin,{x:bod[0],z:bod[1]},0);
  }

  return {
    stav,
    aktivni:origin => !!vyrez && lze(origin),
    // Nové přistání. Dotazy začnou hned, spolu s ostatními podklady.
    pristan(origin,bod=[0,0]) {
      zastav();
      Object.assign(stav,{stav:'vypnuto',dlazdic:0,bajtu:0,chyb:0,ceka:0,mimo:0,druzice:0,bajtuDruzice:0,chybDruzice:0,leto:[],diry:[]});
      prvni = true;
      if(!online()) return;
      try { prace = vlakno(); } catch { return; }
      const moje = prace;
      prace.onmessage = ({data}) => {
        if(prace!==moje) data.obraz?.close();
        else if(data.klic) hotovyObraz(data);
        else hotovaDlazdice(data);
      };
      prace.onerror = () => { stav.chyb++; };
      if(lze(origin)) zalozMozaiky(origin,bod);
      pozadej(origin);
      for(const s of svety) spoj(s);
    },
    // Sousední výřez si řekne o své dlaždice dřív, než do něj hráč vstoupí.
    chystej(origin) {
      if(!prace || !online()) return;
      // Cestou ze země bez snímků začínají až za hranicí.
      if(lze(origin)) {
        if(vyrez) pokryj(origin);
        else { zalozMozaiky(origin,[0,0]); for(const s of svety) spoj(s); }
      }
      pozadej(origin);
    },
    // Místa, kde ve hře stojí letadlo. Dlaždice, na kterých je vyfocené, se složí znovu bez něj.
    zalep(origin,mista) {
      if(!prace || !vyrez || !mista.length) return;
      prace.postMessage({zaplaty:{origin,mista}},mista.map(z=>z.rgba.buffer));
      for(const m of mozaiky()) {
        const ramy = mista.map(({x0,z0,krok,w,h}) => naDlazdicich(origin,m.z,[x0,z0,x0+w*krok,z0+h*krok]));
        const znovu = m.pole.filter(p => p && !p.prazdna && ramy.some(([a,b,c,d]) => a<p.x+1 && c>p.x && b<p.y+1 && d>p.y));
        stav.ceka += znovu.length;
        if(znovu.length) prace.postMessage({dlazdice:znovu.map(p => p.dotaz)});
      }
    },
    svet(origin,{waterLevel=0,oblast,barvaUlic,posunMapy,meta}={},teren,cista) {
      const posun = posunMapy?.snimek || undefined;
      const s = { origin, ulice:barvaUlic, zdroj:meta?.zdrojOrtofota, cista:cista ? 1/(cista.n*cista.krok) : 0, vyrez:umisteni(origin,15,SIRE,posun), odSnehu:dolniSnih(origin[1])-waterLevel };
      for(const [k,{z,n}] of Object.entries(BLOKY)) s[k] = umisteni(origin,z,n,posun);
      const u = s.uniformy = prazdneSnimky(prazdna);
      u.mistoVyrezu.value.set(...s.vyrez.misto);
      u.mistoOkoli.value.set(...s.okoli.misto);
      u.mistoDetailu.value.set(...s.detail.misto);
      // Sníh na snímku: spodní mez, čára trvalého sněhu a moře ve výškách
      // hry. Pod sněhem je průměrná barva okolní souše.
      u.mezeSnehu.value.set(s.odSnehu,(oblast?.snih ?? 4500)-waterLevel,-waterLevel);
      u.suchaZem.value = suchoKraje(oblast?.podnebi);
      u.jasPovrchu.value = jasPovrchu(teren);
      u.slunceSnimku.value.set(...slunceFoceni(origin[1])).normalize();
      if(cista) {
        const t = u.cistaZem.value = new T.DataTexture(cista.body,cista.n,2*cista.n);
        t.colorSpace = T.SRGBColorSpace;
        t.magFilter = T.LinearFilter;
        t.minFilter = T.LinearMipmapLinearFilter;
        t.generateMipmaps = t.needsUpdate = true;
        u.mistoCiste.value.set(cista.dx,cista.dz,0,cista.krok);
      }
      overZdroj(s);
      svety.add(s);
      spoj(s);
      return {
        uniformy:u,
        // Domy v dílu krajiny právě stojí nebo zmizely.
        dil(klic,stoji) { const [x,z] = klic.split(',').map(Number), i = (x+5)*10+z+5; u.hotoveDily.value[i>>2].setComponent(i&3,stoji ? 1 : 0); },
        zrus() { svety.delete(s); if(cista) u.cistaZem.value.dispose(); }
      };
    },
    // Co je v krajině právě vidět, podle toho hra uvádí zdroje.
    vidim:co => co==='ortofoto' ? !!vyrez && sila>0 && vyrez.pole.some((d,i) => vyrez.sila[i*2]) :
      Object.values(obrazy).some(o => o?.textura && (co==='leto' ? o.leto>0 || o.diry>0 : o.leto!==1)),
    // Úřady, jejichž snímky jsou právě v mozaikách.
    ortofota:() => [...new Set(mozaiky().flatMap(m => m.pole.flatMap((d,i) => m.sila[i*2] && d?.zdroje || [])))].map(id => ORTOFOTA[id]),
    // Barva okolní souše pro vzdušný opar, dokud snímek nedorazí, nic.
    krajina:() => obrazy.vnejsi?.stred || obrazy.vnitrni?.stred || null,
    krok(g,origin,p,dt) {
      if(!prace) return;
      grafika = g;
      const zmena = aktivni!==origin;
      aktivni = origin;
      const ted = obdobi(origin);
      if((zmena || zmeniSe(obrazy.vnitrni,ted) || zmeniSe(obrazy.vnejsi,ted)) && online()) pozadej(origin);
      let kresli = false;
      if(over) { over = false; for(const s of svety) overZdroj(s); }
      const barva = cilovyOdstin(), blizi = prvni ? 1 : 1-Math.exp(-1.6*dt);
      if(barva.some((v,i) => Math.abs(v-ladeni[i])>.002)) { ladeni = ladeni.map((v,i) => v+(barva[i]-v)*blizi); kresli = true; }
      stav.ladeni = ladeni.map(v => +v.toFixed(2));
      const cil = cilovyJas();
      if(Math.abs(cil-jas)>.002) { jas += (cil-jas)*blizi; kresli = true; }
      stav.jas = +jas.toFixed(2);
      for(const o of Object.values(obrazy)) if(o?.textura && o.sila<1) { o.sila = prvni ? 1 : Math.min(1,o.sila+dt/PRECHOD); kresli = true; }
      if(!vyrez) {
        prvni = false;
        if(kresli) for(const s of svety) nastav(s);
        stav.stav = stav.druzice>0 || kresli ? 'nacita' : 'hotovo';
        return;
      }
      if(zmena) pokryj(origin);
      if(okoli) posunBloku(okoli,origin,p,dt);
      // Detail se dotáhne až po základu. V rychlém nebo vysokém letu by se
      // ztratil dřív, než by ho hráč uviděl.
      const smiDetail = !!detail && (p.rychlost||0)<45 && (p.vyska||0)<240;
      if(detail && (detail.cil || (detail.okno || !stav.ceka) && smiDetail)) posunBloku(detail,origin,p,dt);
      if(prijato.length) nahraj(prvni ? 99 : 3);
      const t = performance.now();
      let bezi = kresli || stav.druzice>0 || prijato.length>0 || !!okoli?.cil || smiDetail && !detail.okno;
      for(const m of mozaiky()) for(let i=0;i<m.pole.length;i++) {
        const d = m.pole[i];
        if(!d?.od || m.sila[i*2]===255) continue;
        // Co dorazilo před prvním snímkem, nemá z čeho prolínat.
        m.sila[i*2] = prvni ? 255 : Math.min(255,Math.round((t-d.od)/PRECHOD*.255));
        m.platnost.needsUpdate = true;
        bezi ||= m.sila[i*2]<255;
      }
      sila = prvni ? 1 : Math.min(1,sila+dt/PRECHOD);
      prvni = false;
      for(const s of svety) nastav(s);
      stav.stav = stav.ceka>0 || bezi ? 'nacita' : 'hotovo';
    },
    zrus() { zastav(); svety.clear(); prazdna.dispose(); }
  };
}
