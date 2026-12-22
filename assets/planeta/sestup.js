// Sestup z glóbu. První snímek hry míří kolmo dolů a má stejný střed, natočení
// i šířku záběru jako mapa ve chvíli přistání. Kamera pak klesá a sklápí se do
// běžného pohledu. Dráhu spočítáme předem tak, aby neprošla domem ani svahem.
import { omez } from './prostor.js?v=1d45c3c0';

export const DOBA = 4;
const KROKU = 32, HLAVA = 1.25;
const hladce = (a,b,x) => { const k=omez((x-a)/(b-a),0,1); return k*k*(3-2*k); };
const kratsi = u => Math.atan2(Math.sin(u),Math.cos(u));

// Výška kamery nad zemí, ze které je vidět stejně široký kus krajiny jako na
// mapě: metru = metrů na bod obrazovky, h = výška okna, fov = zorný úhel.
export const vyskaZaberu = (metru,h,fov) => omez(metru*h/(2*Math.tan(fov*Math.PI/360)),60,600);
export const metruNaBod = (vyska,h,fov) => 2*vyska*Math.tan(fov*Math.PI/360)/h;

// Střed prvního záběru. Mapa posouvá místo přistání mimo otevřené panely,
// posun je vzdálenost toho místa od středu okna v bodech obrazovky.
export function stredZaberu([x,z],[px,py],metru,smer) {
  const s=Math.sin(smer), c=Math.cos(smer);
  return [x-metru*(px*c-py*s), z-metru*(px*s+py*c)];
}

// Místo kamery a její sklon na dráze: e = 1 nahoře nad mapou, 0 u hráče.
// Rameno se krátí poměrem, takže se země blíží rovnoměrně jako při zoomu.
export function naDraze(e,s,{ cil, sklon, rameno, smer, nahore, vyska, odSeveru }) {
  const delka = rameno*(vyska/rameno)**e, uhel = sklon+(-Math.PI/2-sklon)*s;
  const natoceni = smer+kratsi(odSeveru-smer)*hladce(.3,1,e), k = hladce(.3,1,e);
  const vodorovne = Math.cos(uhel)*delka;
  return { delka, uhel, natoceni,
    x:cil[0]+(nahore[0]-cil[0])*k-Math.sin(natoceni)*vodorovne,
    y:cil[1]-Math.sin(uhel)*delka,
    z:cil[2]+(nahore[1]-cil[2])*k+Math.cos(natoceni)*vodorovne };
}

// Jak strmě musí kamera v každém bodě dráhy hledět, aby mezi ní a hráčem
// nestála zeď. V úzké ulici tak klesá skoro kolmo a sklopí se až dole.
export function strmost(zaber,zem) {
  const {cil} = zaber, sirsi = [], strme = [];
  for(let i=0;i<=KROKU;i++) {
    const e=i/KROKU;
    let s=e**1.5;
    for(;s<1;s=Math.min(1,s+.05)) {
      const k=naDraze(e,s,zaber), od=k.delka>40 ? .45 : 2.2/k.delka;
      let volno=true;
      for(let j=0;j<=12 && volno;j++) {
        const t=od+(1-od)*j/12, x=cil[0]+(k.x-cil[0])*t, y=cil[1]+(k.y-cil[1])*t, z=cil[2]+(k.z-cil[2])*t;
        volno = t<od || y>zem(x,z,y,.3)+.35+.02*k.delka && !zem.naraz?.(x,z,y,.3);
      }
      if(volno) break;
    }
    strme.push(s);
  }
  for(let i=0;i<=KROKU;i++) sirsi.push(Math.max(...strme.slice(Math.max(0,i-2),i+3)));
  return sirsi.map((_,i)=>{ const okno=sirsi.slice(Math.max(0,i-2),i+3); return okno.reduce((a,b)=>a+b)/okno.length; });
}

export function sestup({ metru, posun=[0,0] },bod,odSeveru) {
  let e=1, draha, zaber;
  return {
    // Kolikrát se obraz glóbu zvětší, než ho hra vystřídá. Z velké výšky
    // glóbus ukazuje i desítky kilometrů, hra začíná nejvýš v šesti stech metrech.
    zvetseni:(h,fov) => metru/metruNaBod(vyskaZaberu(metru,h,fov),h,fov),
    vyska:() => zaber ? Math.max(0,zaber.y||0) : 0,
    konec:() => !e,
    // Kamera už má běžný pohled na hráče, od něj se odvodí celá dráha.
    krok(kamera,p,zem,dt,zbyva,h,videt) {
      const u=zbyva/DOBA;
      // Po zásahu do ovládání kamera zbytek cesty doletí za třetinu vteřiny.
      e = zbyva ? u*u*(3-2*u) : Math.max(0,e-dt*3.2);
      if(!e) return videt;
      const k=kamera.position, sklon=kamera.rotation.x, cil=[p.x,p.y+HLAVA,p.z];
      const vyska=vyskaZaberu(metru,h,kamera.fov), smer=p.smer+(p.rozhled||0);
      const rameno=Math.max(2.2,Math.hypot(k.x-cil[0],k.y-cil[1],k.z-cil[2]));
      zaber={ cil, sklon, rameno, smer, vyska, odSeveru, nahore:stredZaberu(bod,posun,metruNaBod(vyska,h,kamera.fov),odSeveru) };
      draha??=strmost(zaber,zem);
      const i=Math.min(KROKU-1,Math.floor(e*KROKU)), t=e*KROKU-i, n=naDraze(e,draha[i]*(1-t)+draha[i+1]*t,zaber);
      // Posledních pár metrů přejde přesně do běžného pohledu.
      const w=hladce(0,.12,e);
      k.set(k.x+(n.x-k.x)*w,k.y+(n.y-k.y)*w,k.z+(n.z-k.z)*w);
      kamera.rotation.set(sklon+(n.uhel-sklon)*w,-(smer+kratsi(n.natoceni-smer)*w),0,'YXZ');
      zaber.y=k.y-p.y;
      return w>.5 ? n.delka>2.6 : videt;
    },
  };
}
