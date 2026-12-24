// Skleníky a fóliovníky. Mapa o nich říká jen to, že jsou to stavby, a hra je dřív kreslila jako
// domy s okny. Stěny jsou z fólie nebo z tabulí skla, střecha je řada nízkých hřebenů a žlabů.
// Rozteč lodí, výška a to, kde se pěstuje pod sklem a kde pod fólií, jsou odhady.
import { ShapeUtils, Vector2 } from '../vendor/three-187/three.core.js';

const SKLO = new Set('NLD BEL LUX GBR IRL DEU DNK SWE NOR FIN ISL AUT CHE CZE CAN EST LVA LTU'.split(' '));
export const podSklem = stat => SKLO.has(stat);
// Kódy stěny a krytiny v materiálu (fasada.js, krytina.js).
export const FOLIE = 62, TABULE = 63, krytinaFolie = -38000, krytinaTabuli = -43000;

const omez = (v,a,b) => Math.max(a,Math.min(b,v));
// Celková výška i s hřebenem. Zahradní skleník je po hlavu, velký s tabulemi přes pět metrů.
export function vyskaSkleniku(m2,sklo,nahoda) {
  if(m2<60) return 2.2+.5*nahoda;
  return sklo ? (m2<600 ? 3.3+.9*nahoda : 5.2+1.6*nahoda) : m2<200 ? 2.8+.6*nahoda : 4+1.3*nahoda;
}

// Hřebeny jdou podél nejdelší stěny, napříč jen když to ukázal letecký snímek (haly.js).
export function lode(p,sklo,napric,styl) {
  let nej = 0, sx = 1, sz = 0;
  for(let i=0,j=p.length-1;i<p.length;j=i++) {
    const dx = p[i][0]-p[j][0], dz = p[i][1]-p[j][1], l = Math.hypot(dx,dz);
    if(l>nej) { nej = l; sx = dx/l; sz = dz/l; }
  }
  if(napric) [sx,sz] = [-sz,sx];
  const V = p.map(([x,z]) => x*-sz+z*sx), v0 = Math.min(...V), sirka = Math.max(...V)-v0;
  const n = omez(Math.round(sirka/(sklo ? 4 : 8)),1,60), roztec = sirka/n;
  // Fóliovník bývá zaklenutý obloukem, skleník s tabulemi má dva rovné svahy.
  const oblouk = !sklo && styl>.45, zdvih = Math.min(oblouk ? 1.9 : sklo ? 1.2 : 1.3,roztec*(sklo ? .22 : oblouk ? .23 : .14));
  return {sx,sz,v0,n,roztec,zdvih,oblouk,meze:oblouk ? [0,.22,.5,.78,1] : [0,.5,1]};
}
const profil = (l,t) => l.zdvih*(l.oblouk ? Math.sqrt(Math.max(0,1-(2*t-1)**2))*.75+.25*(1-Math.abs(2*t-1)) : 1-Math.abs(2*t-1));

// Část mnohoúhelníku, kde je napříč lodí aspoň (strana 1) nebo nejvýš (−1) mez.
function orez(p,mez,strana) {
  const ven = [];
  for(let i=0,j=p.length-1;i<p.length;j=i++) {
    const a = p[j], b = p[i], u = strana*(a[2]-mez), w = strana*(b[2]-mez);
    if(u<0 && w>0 || u>0 && w<0) { const t = u/(u-w); ven.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,mez]); }
    if(w>=0) ven.push(b);
  }
  return ven;
}

export function postavSklenik(d,sklo,detail,bod,barva,okoli) {
  const {p,y,styl} = d, l = lode(p,sklo,d.napric,styl), okap = y-l.zdvih, zem = y-d.vyska;
  const c = barva(sklo ? 0xbcc8c5 : [0xd6d7cf,0xcfd2cb,0xdcd9cd,0xc9cdc4][Math.floor(styl*4)]);
  const krytina = barva(sklo ? 0xb9c4c4 : [0xdddfda,0xd3d7d3,0xe2e0d6,0xd0d4cd][Math.floor(styl*4)]), kod = sklo ? TABULE : FOLIE, druh = sklo ? krytinaTabuli : krytinaFolie;
  const napric = ([x,z]) => x*-l.sz+z*l.sx, obrysy = [p,...d.diry || []];
  // Zblízka stoupá štít s každou lodí, zdálky stačí rovná střecha ve střední výšce.
  const stred = okap+.55*l.zdvih;
  okoli?.dum?.(d,l.sx,l.sz);
  obrysy.forEach((q,poradi) => {
    const smer = ShapeUtils.isClockWise(q.map(([x,z]) => new Vector2(x,z)))!==!!poradi ? -1 : 1;
    for(let i=0;i<q.length;i++) {
      let A = q[i], B = q[(i+1)%q.length];
      const L = Math.hypot(B[0]-A[0],B[1]-A[1]);
      if(L<.05) continue;
      if(smer<0) [A,B] = [B,A];
      const n = omez(Math.round(L/(sklo ? 4 : 2.4)),1,120), a = napric(A), b = napric(B), body = [0];
      if(detail) for(let k=0;k<=l.n;k++) for(const m of l.meze.slice(0,-1)) {
        const t = (l.v0+(k+m)*l.roztec-a)/(b-a);
        if(t>.0005 && t<.9995) body.push(t);
      }
      body.sort((a,b) => a-b); body.push(1);
      // Vodorovně jde pole po poli, svisle metry nad zemí. Pod úrovní terénu zůstává podezdívka.
      const vrch = t => { if(!detail) return stred; const v = (a+(b-a)*t-l.v0)/l.roztec; return okap+profil(l,omez(v-Math.floor(omez(v,0,l.n-1e-6)),0,1)); };
      const klad = (t,h,v) => bod(A[0]+(B[0]-A[0])*t,h,A[1]+(B[1]-A[1])*t,c,-kod-.4+.8*t,8*n+.5+.5*omez(v,0,14),1);
      const pas = (t,w,dole,h0,h1) => {
        klad(t,dole,dole-zem); klad(w,dole,dole-zem); klad(w,h1,h1-zem);
        klad(t,dole,dole-zem); klad(w,h1,h1-zem); klad(t,h0,h0-zem);
      };
      if(d.min<zem) pas(0,1,d.min,zem,zem);
      if(detail) pas(0,1,Math.max(zem,d.min),okap,okap);
      for(let k=1;k<body.length;k++) {
        const h0 = vrch(body[k-1]), h1 = vrch(body[k]), dole = detail ? okap : Math.max(zem,d.min);
        if(Math.max(h0,h1)-dole>.01) pas(body[k-1],body[k],dole,h0,h1);
      }
    }
  });
  const vrchol = (x,z,v,h) => bod(x,h,z,krytina,druh+x*l.sx+z*l.sz-(d.x0*l.sx+d.z0*l.sz),v);
  const plocha = (b,vyska,kresba) => {
    const vse = b.flat(), ring = b.map(q => q.map(([x,z]) => new Vector2(x,z)));
    if(vse.length<3) return;
    for(const t of ShapeUtils.triangulateShape(ring[0],ring.slice(1))) {
      const [i,j,k] = t.map(i => vse[i]), s = (j[0]-i[0])*(k[1]-i[1])-(k[0]-i[0])*(j[1]-i[1]);
      if(Math.abs(s)<1e-6) continue;
      for(const q of s>0 ? [i,k,j] : [i,j,k]) vrchol(q[0],q[1],kresba(q),vyska(q));
    }
  };
  if(!detail || d.diry?.length) {
    // Dvakrát rozteč lodí na jednu periodu kresby, stejně jako u sestavené střechy.
    plocha(obrysy,() => detail ? y : stred,q => 2*(napric(q)-l.v0)/l.roztec);
    return;
  }
  const s = p.map(q => [q[0],q[1],napric(q)]);
  for(let k=0;k<l.n;k++) for(let m=1;m<l.meze.length;m++) {
    const od = l.v0+(k+l.meze[m-1])*l.roztec, po = l.v0+(k+l.meze[m])*l.roztec;
    const cast = orez(orez(s,od,1),po,-1);
    if(cast.length>2) plocha([cast],q => okap+profil(l,omez((q[2]-l.v0)/l.roztec-k,0,1)),q => 2*(k+omez((q[2]-l.v0)/l.roztec-k,0,1)));
  }
}
