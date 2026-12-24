import { vyskaStrechy } from './strechy.js?v=27da7ac0';
// Pravotočivá soustava v metrech. +X je východ, +Z jih, Y výška nad hladinou.
export const DIL = 256;
export const MEZ = 1000;
export const omez = (x, a, b) => Math.min(b, Math.max(a, x));
export const klic = (x, z) => x + ',' + z;
export const metry = (lat) => 111320 * Math.cos(lat * Math.PI / 180);
const RAD = Math.PI / 180;
const delka = (lon) => ((lon % 360 + 540) % 360) - 180;
// Mapové dlaždice používají místní metry. Na polárních čepičkách měříme
// vzdálenost přímo od pólu, aby i přelet přes 90° měl spojitý průběh.
export function doMapy([lon, lat], x, z) {
  if (Math.abs(lat) <= 85) return [delka(lon + x / metry(lat)), lat - z / 111320];
  const s = Math.sign(lat), r = (90 - Math.abs(lat)) * 111320 + z * s;
  return [delka(lon + Math.atan2(x, r) / RAD), s * (90 - Math.hypot(x, r) / 111320)];
}
export function zMapy([lon, lat], [a, b]) {
  const d = delka(a - lon);
  if (Math.abs(lat) <= 85) return [d * metry(lat), (lat - b) * 111320];
  const s = Math.sign(lat), r = (90 - s * b) * 111320;
  return [r * Math.sin(d * RAD), s * (r * Math.cos(d * RAD) - (90 - Math.abs(lat)) * 111320)];
}

// Vrací výšku na přesně stejném trojúhelníku jako vykreslená síť (úhlopříčka SV–JZ).
export function povrch({ size, step, heights, nabrezi }) {
  const stred = (size - 1) / 2;
  return (x, z) => {
    const a = omez(stred + x / step, 0, size - 1);
    const b = omez(stred + z / step, 0, size - 1);
    const i = Math.min(size - 2, Math.floor(a)), j = Math.min(size - 2, Math.floor(b));
    const k = i + j * size, u = a - i, v = b - j;
    const a0=u+v<=1;
    const p=a0?k:k+size+1,r=a0?1-u-v:u+v-1,s=a0?u:1-v,t=a0?v:1-u;
    const h=heights[p]*r+heights[k+1]*s+heights[k+size]*t;
    if(h<=0 || !nabrezi) return h;
    return h+nabrezi[p]*r+nabrezi[k+1]*s+nabrezi[k+size]*t;
  };
}

// Při přípravě velkoměsta se volá mnohomilionkrát. Čtení přes indexy a jediné
// porovnání na vrchol ji proti přehlednějšímu zápisu třikrát zrychlí.
export function uvnitr(p, x, z) {
  let ano = false, q = p[p.length - 1], nad = q?.[1] > z;
  for (let i = 0; i < p.length; i++) {
    const r = p[i], tu = r[1] > z;
    if (tu !== nad && x < (q[0] - r[0]) * (z - r[1]) / (q[1] - r[1]) + r[0]) ano = !ano;
    q = r; nad = tu;
  }
  return ano;
}

// Totéž pro seznam ploch. Vzdálené vyřadí hned podle krajních bodů.
export const vPlose = (plochy, x, z) => !!plochy?.mimo?.(x, z) || !!plochy?.some(p => {
  const m = p.meze ??= meze(p);
  return x >= m.x0 && x <= m.x1 && z >= m.z0 && z <= m.z1 && uvnitr(p, x, z);
});

export function meze(p) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < p.length; i++) {
    const x = p[i][0], z = p[i][1];
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  return { x0, x1, z0, z1 };
}

export function vBudove(b, x, z) {
  return uvnitr(b.p, x, z) && !b.diry?.some(p => uvnitr(p, x, z));
}

// Hřeben spojuje středy kratších stěn. Shodné trojúhelníky pro podklad,
// průzkum původu a kolize. První čtyři body jsou rohy, poslední dva hřeben.
export const svahySedla = [[0,4,1],[1,4,5],[2,5,3],[3,5,4]];
export function bodySedla(b) {
  const p = Array.from({length:4}, (_,i) => b.p[(i+b.sedlo)%4]);
  const pul = (a,c) => [(a[0]+c[0])/2,(a[1]+c[1])/2];
  return [...p,pul(p[0],p[3]),pul(p[1],p[2])];
}

export function vyskaStitu(b, x, z) {
  if (b.modelStrechy) return vyskaStrechy(b,x,z);
  if (b.sedlo != null) {
    const p = bodySedla(b);
    for (const [i,j,k] of svahySedla) {
      const [a,c] = p[i], [u,v] = p[j], [r,s] = p[k];
      const d = (v-s)*(a-r) + (r-u)*(c-s);
      if (!d) continue;
      const t = ((v-s)*(x-r)+(r-u)*(z-s))/d;
      const l = ((s-c)*(x-r)+(a-r)*(z-s))/d;
      if (t>=-1e-8 && l>=-1e-8 && t+l<=1+1e-8) return b.hreben*(k>=4 ? 1-t : l);
    }
    return 0;
  }
  // Na každé stěně valbové střechy výška roste lineárně od okapu k vrcholu.
  const dx = (b.x0 + b.x1) / 2 - x, dz = (b.z0 + b.z1) / 2 - z;
  for (let i = 0; i < b.p.length; i++) {
    const [u, v] = b.p[i], [a, c] = b.p[(i + 1) % b.p.length];
    const t = (a - x) * (v - z) - (c - z) * (u - x);
    const r = (u - x) * dz - (v - z) * dx;
    const l = dx * (c - z) - dz * (a - x);
    const soucet = t + r + l;
    if (soucet && t / soucet >= 0 && r / soucet >= 0 && l / soucet >= 0) return (b.hreben ?? 1.4) * t / soucet;
  }
  return 0;
}

// Při pohybu pod obloukem je světlá výška uprostřed největší.
// Mimo patu oblouku zůstane plný pilíř.
function vRozsahu(o,x,z){
  if(o.s0==null)return true;
  const s=(z-o.z)*o.nx-(x-o.x)*o.nz;
  return s>=o.s0 && s<=o.s1;
}
export function podhled(b,x,z){
  const a=b.podloubi;
  if(a){
    const l=(x-a.x)*a.ux+(z-a.z)*a.uz-a.od;
    const k=(x-a.x)*a.nx+(z-a.z)*a.nz;
    if(l<0 || l>a.doK-a.od || k<0 || k>a.hloubka)return b.min;
    if(k>.84)return a.y;
    const f=Math.abs(l%a.krok-a.krok*.5)/(a.krok*.5-a.pilir);
    return f>=1?b.min:a.y-a.oblouk*(1-Math.sqrt(1-f*f));
  }
  const u=b.pruchod;
  if(!u) return b.min;
  if(u.dalsi)for(const a of u.dalsi)if(Math.abs((x-a.x)*a.nx+(z-a.z)*a.nz)<a.r && vRozsahu(a,x,z))return b.min;
  if(!vRozsahu(u,x,z))return u.pata;
  const t=((x-u.x)*u.nx+(z-u.z)*u.nz)/u.r;
  return Math.abs(t)>=1 ? u.pata : b.min-u.oblouk*(1-Math.sqrt(1-t*t));
}

// Pohyb, okolní život i lanovka používají neměnnou sadu stejných půdorysů.
const indexy = new WeakMap();
export function indexBudov(budovy) {
  if (indexy.has(budovy)) return indexy.get(budovy);
  const bunky = new Map(), bunka = (x) => Math.floor(x / 32);
  const id = (x,z) => x*65536 + z;
  for (const b of budovy) {
    for (let x = bunka(b.x0); x <= bunka(b.x1); x++) for (let z = bunka(b.z0); z <= bunka(b.z1); z++) {
      const i = id(x, z);
      if (!bunky.has(i)) bunky.set(i, []);
      bunky.get(i).push(b);
    }
  }
  const blizko = (x,z) => bunky.get(id(bunka(x),bunka(z)));
  const obsahuje = (b,x,z) => x>=b.x0 && x<=b.x1 && z>=b.z0 && z<=b.z1 && vBudove(b,x,z);
  const strecha = (x, z, y = Infinity, vyska = 1.8) => {
    let vrch = -Infinity;
    const blizke = blizko(x,z);
    if (blizke) for (const b of blizke) {
      if ((b.podchod || b.podloubi) && y + vyska <= podhled(b,x,z) + 1e-5) continue;
      if ((b.dosah ?? b.y + (b.hreben ?? 1.4)) > vrch && obsahuje(b,x,z)) {
        vrch = Math.max(vrch, b.y + (b.stit ? vyskaStitu(b, x, z) : 0));
        if(b.nastavby && b.dosah>vrch)for(const o of b.nastavby){
          const a=x-o.x,c=z-o.z;
          if(o.vrch>vrch && Math.abs(a*o.dx+c*o.dz)<=o.r && Math.abs(c*o.dx-a*o.dz)<=o.s)vrch=o.vrch;
        }
      }
    }
    return vrch;
  };
  strecha.strop = (x,z,y) => {
    let strop = Infinity;
    const blizke = blizko(x,z);
    if (blizke) for (const b of blizke) {
      if ((b.podchod && b.min > y || b.podloubi) && obsahuje(b,x,z)){
        const v=podhled(b,x,z);
        if(v>y && v<strop) strop=v;
      }
    }
    return strop;
  };
  indexy.set(budovy,strecha);
  return strecha;
}

// Klíč místa na Zemi, stejný ve všech výřezech, ve kterých leží. Náhoda podle něj vybere
// i po přeletu do sousedního světa tytéž dráty, auto na parkovišti nebo lidi u výlohy.
export function klicMista({ origin = [0, 0] }, x, z, metru = 1) {
  const [lon, lat] = doMapy(origin, x, z), k = 111320 / metru;
  return Math.round(lon * k * Math.cos(Math.round(lat) * RAD)) + ',' + Math.round(lat * k);
}
// Totéž pro místo v pravidelné síti světa. Sousední světy mají síť společnou, jen o celé
// buňky posunutou, proto stačí střed prvního světa a pořadí buňky od něj.
export function klicBunky({ origin = [0, 0], prvniStred = origin, posunSveta = [0, 0] }, x, z, krok) {
  return [...prvniStred, Math.round((x + posunSveta[0]) / krok), Math.round((z + posunSveta[1]) / krok)].join();
}
// Vzdálenost bodu od začátku lomené čáry a její celá délka. Čára useknutá okrajem
// výřezu tak ví, kde by pokračovala, a lampy i čáry na silnici se v dalším světě neposunou.
export function kdeNaCare(cara, [x, z]) {
  let delka = 0, nej = Infinity, kde = 0;
  for (let i = 1; i < cara.length; i++) {
    const [a, b] = cara[i - 1], dx = cara[i][0] - a, dz = cara[i][1] - b, l = Math.hypot(dx, dz);
    const t = l && omez(((x - a) * dx + (z - b) * dz) / l, 0, l), d = l && (a + dx * t / l - x) ** 2 + (b + dz * t / l - z) ** 2;
    if (l && d < nej - 1e-6) { nej = d; kde = delka + t; }
    delka += l;
  }
  return [kde, delka];
}
// Číslo od nuly do jedné pro bod celočíselné sítě.
export function losBodu(i, j, k = 0) {
  let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(k, 1274126177);
  h = Math.imul(h ^ h >>> 13, 1274126177);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
}

export function generator(s) {
  let stav = 2166136261;
  for (const znak of '1/' + s) stav = Math.imul(stav ^ znak.charCodeAt(0), 16777619);
  return () => {
    stav = (Math.imul(stav, 1664525) + 1013904223) >>> 0;
    return stav / 4294967296;
  };
}
