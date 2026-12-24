// Skutečné vodopády. Mapa výšek útes rozmaže do svahu a řeka by po něm jen
// sklouzla. Podle hrany z mapy proto vrátíme skále svislou stěnu, soutěsce
// dno a před stěnu postavíme padající vodu. Kreslí ji vodopady-kresba.js.
import { omez, povrch, uvnitr, meze, zMapy } from './prostor.js?v=8977c18a';
import { sezona, smerSlunce } from './obdobi.js?v=8977c18a';
import { VODOPADY, POPISY } from './vodopady-data.js?v=8977c18a';

const G = 9.81, TOK = 3, NEJVIC = 30;
// Výš než tři sta metrů nad zem hráč nevyletí.
const STROP = 285;
const hladce = (a,b,x) => { const k = omez((x-a)/(b-a),0,1); return k*k*(3-2*k); };
const stredni = a => [...a].sort((x,y)=>x-y)[a.length>>1];
const jeVoda = t => t>=80 && t<=83;

// Rovnoměrně rozdělená hrana. Normála n míří po proudu, tečna t podél hrany.
export function hrana(p) {
  const useky = p.slice(1).map((q,i)=>Math.hypot(q[0]-p[i][0],q[1]-p[i][1]));
  const delka = useky.reduce((a,b)=>a+b,0), n = Math.max(4,Math.round(delka/(delka<60 ? 2 : 3.6)));
  const body = [];
  for (let j=0,i=0,od=0; j<=n; j++) {
    const u = delka*j/n;
    while (i<useky.length-1 && u>od+useky[i]) od += useky[i++];
    const f = omez((u-od)/(useky[i]||1),0,1), [a,b] = p[i], [c,d] = p[i+1];
    body.push({ x:a+(c-a)*f, z:b+(d-b)*f, u });
  }
  const okno = Math.max(1,Math.round(9*n/delka));
  body.forEach((b,j) => {
    const q = body[Math.max(0,j-okno)], r = body[Math.min(n,j+okno)], l = Math.hypot(r.x-q.x,r.z-q.z)||1;
    b.tx = (r.x-q.x)/l; b.tz = (r.z-q.z)/l;
    b.nx = -b.tz; b.nz = b.tx;
  });
  return { body, delka };
}

// Kde bod leží vůči hraně: t po proudu, bok za jejím koncem, d nejkratší cesta.
export function vuciHrane({body},x,z) {
  let nej = Infinity, b, k = 0;
  const zkus = (od,po,krok) => {
    for (let i=Math.max(0,od);i<=Math.min(po,body.length-1);i+=krok) {
      const q = body[i], d = (q.x-x)**2+(q.z-z)**2;
      if (d<nej) { nej = d; b = q; k = i; }
    }
  };
  zkus(0,body.length-1,body.length>60 ? 5 : 1);
  if (body.length>60) zkus(k-4,k+4,1);
  const dx = x-b.x, dz = z-b.z, podel = dx*b.tx+dz*b.tz;
  const bok = k===0 ? Math.max(0,-podel) : k===body.length-1 ? Math.max(0,podel) : 0;
  return { b, t:dx*b.nx+dz*b.nz, bok, d:Math.sqrt(nej) };
}

function odLomene(p,x,z,uzavrena) {
  let nej = Infinity, i0 = 0, f0 = 0;
  for (let i=uzavrena?0:1, j=uzavrena?p.length-1:0; i<p.length; j=i++) {
    const dx = p[i][0]-p[j][0], dz = p[i][1]-p[j][1];
    const f = omez(((x-p[j][0])*dx+(z-p[j][1])*dz)/(dx*dx+dz*dz||1),0,1);
    const d = Math.hypot(x-p[j][0]-dx*f,z-p[j][1]-dz*f);
    if (d<nej) { nej = d; i0 = j; f0 = f; }
  }
  return { d:nej, i:i0, f:f0 };
}

function uzly({size:n,step},{x0,x1,z0,z1},r,fn) {
  const c = (n-1)/2, meze_ = (a,b) => [Math.max(0,Math.ceil((a-r)/step)+c),Math.min(n-1,Math.floor((b+r)/step)+c)];
  const [i0,i1] = meze_(x0,x1), [j0,j1] = meze_(z0,z1);
  for (let j=j0;j<=j1;j++) for (let i=i0;i<=i1;i++) fn((i-c)*step,(j-c)*step,i+j*n);
}

// Soutěska s obrysem z mapy: uvnitř dno se sutí pod stěnami, venku horní řeka.
function vytesejKanon(data,v,puvodni) {
  const { heights:h, cover, size:n, utes } = data, W = data.waterLevel;
  const { p, sut, okraj=70, vsude, zatop } = v.kanon, D = v.kanon.dole-W, N = v.kanon.nahore-W;
  const hrany = v.stupne.filter(s=>s.body.length), dno = [];
  const box = vsude ? {x0:-1e4,x1:1e4,z0:-1e4,z1:1e4} : meze(p);
  uzly(data,box,okraj,(x,z,k) => {
    const { d } = odLomene(p,x,z,true), voda = jeVoda(cover[k]);
    let q = Infinity, s;
    for (const e of hrany) { const m = vuciHrane(e,x,z); if (m.d<q) { q = m.d; s = e; } }
    if (uvnitr(p,x,z)) {
      utes[k] = 255;
      // Pod hranou vodopádu je hladina, jinde se pod skálou hromadí suť.
      const podVodou = q<d+9;
      const svah = podVodou ? (s.sut||0)*Math.max(0,1-q/46) : d<sut ? .52*(1-d/sut)**1.6 : 0;
      const cil = D+(N-D)*svah;
      if (voda ? svah<.1 : svah<.04 && puvodni[k]>N-22) { h[k] = D; cover[k] = 80; dno.push(k); }
      else { h[k] = Math.max(cil,D+1.1,puvodni[k]<N-22 ? puvodni[k] : 0); if (voda) cover[k] = 60; }
    } else if (vsude || d<okraj) {
      const proti = vsude ? Math.min(17,.011*Math.max(0,q-90)) : 0;
      const cil = N+(voda ? proti : 1.4+proti*.6), vaha = vsude ? 1 : 1-hladce(okraj*.55,okraj,d);
      if (d<okraj) utes[k] = 255;
      if (h[k]<cil) h[k] += (cil-h[k])*vaha;
    }
  });
  if (!zatop) return;
  // Další kaňony po proudu mapa výšek zasypala, hladina v nich ale nemůže stoupat.
  for (let j=0;j<dno.length;j++) for (const o of [1,-1,n,-n]) {
    const k = dno[j]+o;
    if (k<0 || k>=h.length || Math.abs(k%n-dno[j]%n)>1 || utes[k] || !jeVoda(cover[k]) || puvodni[k]>N-10) continue;
    utes[k] = 255; h[k] = Math.min(h[k],D); dno.push(k);
  }
}

// Rokle podle osy řeky: rovné dno a stěny, které se zvedají až k terénu.
function vytesejKoryto(data,v) {
  const { heights:h, cover, utes } = data, W = data.waterLevel, { osa, sklon } = v.koryto;
  uzly(data,meze(osa),170,(x,z,k) => {
    const { d, i, f } = odLomene(osa,x,z), a = osa[i], b = osa[Math.min(osa.length-1,i+1)];
    const dno = a[2]+(b[2]-a[2])*f-W, sirka = a[3]+(b[3]-a[3])*f;
    const cil = dno+Math.max(0,d-sirka)*sklon;
    if (h[k]<=cil) return;
    // Náhorní plošina nad vodopádem zůstane celá.
    if (v.stupne.some(s=>s.body.length && (({t,bok})=>t<=0 && -t>bok*.5)(vuciHrane(s,x,z)))) return;
    h[k] = cil; utes[k] = 255;
    if (d<sirka) cover[k] = 80; else if (jeVoda(cover[k])) cover[k] = 60;
  });
}

// Jeden stupeň: nad hranou skalní stůl, pod ní svislá stěna a krátká suť.
// Mapa výšek hranu zaoblila. Skutečnou výšku má až tam, kde svah skončí
// nebo kde spád dosáhne známé výšky vodopádu.
function nadHranou(vyska,pata,v) {
  let od = 10;
  while (od<66 && vyska(-od)-pata<v && vyska(-od-8)-vyska(-od)>1.5) od += 4;
  return od;
}

function vytesejStupen(data,s,puvodni,spad) {
  const { heights:h, cover, utes, step, size } = data, W = data.waterLevel;
  const zeme = povrch({size,step,heights:puvodni}), vyska = (t,vyber=stredni) => vyber(s.body.map(b=>zeme(b.x+b.nx*t,b.z+b.nz*t)));
  const T = s.dosah;
  const pata = Math.min(vyska(T),vyska(T*.8));
  const od = nadHranou(vyska,pata,s.v);
  s.N = s.nahore!=null ? s.nahore-W : (vyska(-od)+vyska(-od-8))/2;
  s.D = Math.max(s.dole!=null ? s.dole-W : pata,s.N-s.v*1.04);
  s.vyska = s.N-s.D;
  if (s.vyska<1.8) return false;
  const reka = s.sila>.93 || s.delka>40, sut = s.sut ?? (reka ? 0 : .17);
  const okoli = s.okoli ?? omez(s.vyska*.5,26,150), okraj = reka ? 5 : 9, zpet = Math.max(Math.min(44,T*.6),s.nahore!=null ? 0 : (od+8)*1.5);
  const box = meze(s.body.map(b=>[b.x,b.z]));
  uzly(data,box,Math.max(T,okoli+okraj),(x,z,k) => {
    const { t, bok } = vuciHrane(s,x,z);
    if (t>T || t<-zpet) return;
    if (!spad && jeVoda(cover[k])) return;
    const w = 1-hladce(okraj,okraj+okoli,bok);
    if (w<.01) return;
    if (t>0) {
      const cil = s.D+s.vyska*sut*Math.max(0,1-t/(.75*T))**2, vaha = w*(1-hladce(.62*T,T,t));
      if (h[k]>cil) h[k] += (cil-h[k])*vaha;
    } else {
      const vaha = w*(1-hladce(zpet*.35,zpet,-t));
      if (h[k]<s.N) h[k] += (s.N-h[k])*vaha;
    }
    if (!spad) h[k] = Math.max(.4,h[k]);
    // Do okolí skála přejde plynule.
    if (w>.1) utes[k] = Math.max(utes[k],Math.round(255*w));
  });
  return true;
}

// Vodopád, který zná jen mapa: směr mu dá nejprudší svah pod ním, šířku řeka
// nad ním. Výšková mapa bývá proti skutečnosti kousek posunutá, proto se
// u vodopádu se známou výškou podíváme i vedle.
function zMapyOSM(data,{x,z,nazev,vyska,sirka},zeme) {
  const spad = (x,z,smer) => {
    const s = Math.sin(smer), c = -Math.cos(smer);
    return zeme(x-14*s,z-14*c)-(zeme(x+22*s,z+22*c)+zeme(x+38*s,z+38*c))/2;
  };
  const smery = Array.from({length:24},(_,i)=>i*Math.PI/12);
  const svah = (x,z) => {
    let nej = 0, smer = 0;
    for (const a of smery) { const s = spad(x,z,a); if (s>nej) { nej = s; smer = a; } }
    return [nej,smer,x,z];
  };
  const okolo = fn => { for (let r=16;r<=96;r+=16) for (let a=0;a<360;a+=30) fn(x+r*Math.sin(a*Math.PI/180),z-r*Math.cos(a*Math.PI/180),1-r/190); };
  const dost = Math.max(2.2,(vyska||0)*.16);
  let kde = svah(x,z), nejlepsi = kde[0];
  if (vyska && kde[0]<dost) okolo((a,b,blizko) => {
    const jinde = svah(a,b), cena = jinde[0]*blizko;
    if (cena>nejlepsi) { nejlepsi = cena; kde = jinde; }
  });
  if (kde[0]<dost) return;
  const v = omez(vyska||kde[0]*1.25,2.5,400), dosah = omez(v*1.1,24,130);
  if (vyska) {
    // Na rozmazaném svahu posuneme hranu níž, aby pod ní zbyla celá výška.
    const podHranou = ([,smer,x0,z0]) => {
      const nx = Math.sin(smer), nz = -Math.cos(smer), skoky = [0,8,16,24,32,40,48].map(o => {
        const y = d => zeme(x0+nx*(o+d),z0+nz*(o+d)), pata = Math.min(y(dosah),y(dosah*.8));
        return Math.min(v,y(-nadHranou(y,pata,v))-pata);
      }), nejvic = Math.max(...skoky);
      return [nejvic,8*skoky.findIndex(s=>s>=nejvic*.95)];
    };
    let [skok,o] = podHranou(kde);
    if (skok<v*.5) {
      // Nejprudší svah míří do vedlejší rokle, ne tam, kam padá řeka.
      const n = data.size, c = (n-1)/2, mokro = (a,b) => jeVoda(data.cover[Math.round(a/data.step)+c+n*(Math.round(b/data.step)+c)]);
      let nej = skok;
      const zkus = (a,b,blizko) => {
        for (const smer of smery) {
          const s = spad(a,b,smer);
          if (s<dost) continue;
          const [jiny,posun] = podHranou([s,smer,a,b]), reka = mokro(a-14*Math.sin(smer),b+14*Math.cos(smer)) || mokro(a-26*Math.sin(smer),b+26*Math.cos(smer));
          const cena = jiny*blizko*(reka ? 1 : .7);
          if (cena>nej) { nej = cena; kde = [s,smer,a,b]; o = posun; }
        }
      };
      zkus(x,z,1); okolo(zkus);
    }
    kde[2] += Math.sin(kde[1])*o; kde[3] -= Math.cos(kde[1])*o;
  }
  const [nej,smer,x0,z0] = kde, nx = Math.sin(smer), nz = -Math.cos(smer), tx = -nz, tz = nx;
  let w = omez(sirka||2.4+Math.sqrt(v)*.75,2,60), stred = 0, reka = false;
  if (!sirka) for (const t of [8,16,24,34,46]) {
    // Hrana sahá od břehu k břehu, ale jen tam, kde se pod ní svah láme.
    // Jezírko vedle řeky má jinou výšku a k hraně nepatří.
    const n = data.size, c = (n-1)/2;
    let hladina;
    const plati = u => {
      const a = x0-nx*t+tx*u, b = z0-nz*t+tz*u, i = Math.round(a/data.step)+c, j = Math.round(b/data.step)+c;
      return i>=0 && j>=0 && i<n && j<n && jeVoda(data.cover[i+n*j]) && zeme(a,b)-zeme(a+nx*(t+38),b+nz*(t+38))>nej*.45 &&
        Math.abs(zeme(a,b)-(hladina??=zeme(a,b)))<1.5+nej*.12;
    };
    const a = [0,-8,8,-16,16,-24,24].find(plati);
    if (a==null) continue;
    let l = a, r = a;
    while (l>-160 && plati(l-4)) l -= 4;
    while (r<160 && plati(r+4)) r += 4;
    // Mřížka po osmi metrech řeku o kus rozšíří.
    const s = Math.min(vyska || nazev ? 150 : 40,(r-l)*.8-4);
    if (s>w) { w = s; stred = (l+r)/2; reka = w>14; }
  }
  const cx = x0+tx*stred, cz = z0+tz*stred, p = [[cx-tx*w/2,cz-tz*w/2],[cx+tx*w/2,cz+tz*w/2]];
  return { nazev, x, z, zMapy:true, odtok:reka ? 0 : 70,
    stupne:[{ v, tady:true, dosah, okoli:omez(v*.3,18,70), sila:reka ? .94 : .74, ...hrana(orientuj(p,nx,nz)) }] };
}
// Hranu otočíme tak, aby voda padala vpravo od jejího směru.
function orientuj([a,b],nx,nz) {
  return -(b[1]-a[1])*nx+(b[0]-a[0])*nz>0 ? [a,b] : [b,a];
}

// Pěšina by se po nové svislé stěně kreslila jako čára. Ve skutečnosti ji
// obchází nebo vede po schodech, které v datech nejsou, proto ji přerušíme.
function bezStezek({ roads, utes, size:n, step, heights }) {
  const zem = povrch({size:n,step,heights}), c = (n-1)/2;
  const strmo = (x,z) => {
    const i = Math.round(x/step)+c, j = Math.round(z/step)+c;
    return i>=0 && j>=0 && i<n && j<n && utes[i+j*n] && Math.hypot(zem(x+4,z)-zem(x-4,z),zem(x,z+4)-zem(x,z-4))>9;
  };
  return roads.flatMap(t => {
    if (t.most || t.tunel || t.koleje) return t;
    const casti = [[]];
    let rez = false, posledni;
    t.p.forEach((b,i) => {
      const a = t.p[i-1], k = a ? Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/5) : 1;
      for (let j=1;j<=k;j++) {
        const f = j/k, bod = a ? [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f] : b, cast = casti.at(-1);
        if (strmo(...bod)) {
          rez = true;
          if (!cast.length) continue;
          if (posledni!==cast.at(-1)) cast.push(posledni);
          casti.push([]);
        } else {
          if (j===k || !cast.length) cast.push(bod);
          posledni = bod;
        }
      }
    });
    return rez ? casti.filter(p=>p.length>1).map(p=>({...t,p})) : t;
  });
}

export function pripravVodopady(data) {
  const { meta, origin, heights, size, step } = data;
  if (!meta || meta.zaloha || !data.cover || Math.abs(origin[1])>85) return;
  const nalezene = [], puvodni = Float32Array.from(heights), mez = (size-1)/2*step-24;
  for (const v of VODOPADY) {
    const [x,z] = zMapy(origin,v.bod);
    if (Math.hypot(x,z)>5200) continue;
    const posun = p => p.map(([a,b,...d])=>[a+x,b+z,...d]);
    const stupne = v.stupne.map(s=>({...s,...hrana(posun(s.p))}));
    for (const s of stupne) s.tady = s.body.some(b=>Math.max(Math.abs(b.x),Math.abs(b.z))<mez);
    const kanon = v.kanon && {...v.kanon,p:posun(v.kanon.p)}, koryto = v.koryto && {...v.koryto,osa:posun(v.koryto.osa)};
    if (!stupne.some(s=>s.tady)) continue;
    nalezene.push({...v,x,z,stupne,kanon,koryto});
  }
  const zeme = povrch({size,step,heights:puvodni});
  // Přednost má pojmenovaný nebo změřený vodopád a ten blíž k místu přistání.
  const poradi = m => Math.hypot(m.x,m.z)-(m.nazev ? 150 : 0)-(m.vyska ? 150 : 0);
  for (const m of [...data.vodopadyMapy||[]].sort((a,b)=>poradi(a)-poradi(b))) {
    if (Math.max(Math.abs(m.x),Math.abs(m.z))>mez-60) continue;
    if (nalezene.some(v=>v.zMapy && m.nazev && v.nazev===m.nazev && Math.hypot(v.x-m.x,v.z-m.z)<90 ||
      v.stupne.some(s=>s.body.some(b=>Math.hypot(b.x-m.x,b.z-m.z)<(v.zMapy ? 24 : 420))))) continue;
    const v = zMapyOSM(data,m,zeme);
    if (v && nalezene.length<14) nalezene.push(v);
  }
  if (!nalezene.length) return;
  data.utes = new Uint8Array(heights.length);
  for (const v of nalezene) {
    if (v.kanon) vytesejKanon(data,v,puvodni);
    if (v.koryto) vytesejKoryto(data,v);
    v.stupne = v.stupne.filter(s=>{
      if (!v.kanon) return s.tady && vytesejStupen(data,s,puvodni,meta.spad);
      s.N = s.nahore-data.waterLevel; s.D = s.dole-data.waterLevel; s.vyska = s.N-s.D;
      return s.tady;
    });
  }
  data.vodopady = nalezene.filter(v=>v.stupne.length);
  if (data.roads) data.roads = bezStezek(data);
  // Ve vodě ani na hraně nerostou stromy.
  for (const v of data.vodopady) for (const s of v.stupne) {
    const po = Math.max(1,Math.floor(s.body.length/24)), r = s.body.filter((_,i)=>i%po===0 || i===s.body.length-1);
    const dal = Math.min(34,8+s.vyska*.22);
    (data.bezStromu ||= []).push([...r.map(b=>[b.x-b.nx*7,b.z-b.nz*7]),...r.reverse().map(b=>[b.x+b.nx*dal,b.z+b.nz*dal])]);
  }
}

// Dráha jednoho pramene v rovině kolmé na hranu. Voda padá volně, a když
// narazí na svah, teče dál po něm. Vrací body [vzdálenost, výška, čas].
export function drahaVody(S,vrch,vyska,dosah) {
  const body = [[0,vrch,0]], dt = .1;
  let d = 0, y = vrch, vx = TOK, vy = 0;
  for (let t=dt; t<90; t+=dt) {
    vy = Math.min(NEJVIC,vy+G*dt);
    d += vx*dt; y -= vy*dt;
    const h = S(d)+.28;
    if (y<=h) {
      y = h;
      const sklon = (S(d+3)-S(d-3))/6, l = Math.hypot(1,sklon), v = Math.min(15,Math.hypot(vx,vy)*.94);
      vx = Math.max(1.3,v/l); vy = Math.max(0,-sklon*v/l);
      body.push([d,y,t]);
      if (vrch-y>.4*vyska && S(d)-S(d+10)<omez(vyska*.12,.8,2.8)) break;
    } else body.push([d,y,t]);
    if (d>dosah+70 || vrch-y>vyska*1.12) break;
  }
  return body;
}

function podilDrahy(body,f) {
  const i = Math.min(body.length-2,Math.floor(f*(body.length-1))), u = f*(body.length-1)-i, a = body[i], b = body[i+1]||a;
  return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u];
}

// Síť padající vody. tok = [metry podél hrany, čas od hrany, okraj, hustota],
// druh 0 = padající voda, 1 = pěna na hladině pod ní, 2 = potok po svahu.
export function postavVodopady(data,teren,voda) {
  if (!data.vodopady?.length) return;
  const body = [], tok = [], druh = [], pole = [], mlha = [], predmety = [], { size:n, step, cover } = data, c = (n-1)/2;
  const plocha = (x,z) => teren(x,z)+Math.max(0,voda?.(x,z)||0);
  const mokro = (x,z) => { const i = Math.round(x/step)+c, j = Math.round(z/step)+c; return i>=0 && j>=0 && i<n && j<n && jeVoda(cover[i+j*n]); };
  function sit(radky,typ) {
    const od = body.length/3, m = radky[0].length;
    for (const r of radky) for (const [x,y,z,...t] of r) { body.push(x,y,z); tok.push(...t); druh.push(typ); }
    for (let i=1;i<radky.length;i++) for (let j=1;j<m;j++) {
      const a = od+(i-1)*m+j-1, d = od+i*m+j-1;
      if (Math.max(tok[a*4+3],tok[a*4+7],tok[d*4+3],tok[d*4+7])<.02) continue;
      pole.push(a,d,a+1,a+1,d,d+1);
    }
  }
  // Pramen po zemi: přítok nad hranou, kaskády a odtok pod vodopádem.
  function potok(cesta,sirka,hustota,u0,t0,vytrat) {
    if (cesta.length<3) return;
    // V proudu neroste tráva ani strom.
    const pul = sirka/2+.5, bok = (i,s) => {
      const [a,b] = cesta[Math.max(0,i-1)], [e,f] = cesta[Math.min(cesta.length-1,i+1)], l = Math.hypot(e-a,f-b)||1;
      return [cesta[i][0]+(f-b)/l*pul*s,cesta[i][1]-(e-a)/l*pul*s];
    };
    for (let i=0;i<cesta.length-1;i+=8) {
      const cast = cesta.slice(i,i+9).map((_,j)=>i+j);
      (data.bezStromu ||= []).push([...cast.map(j=>bok(j,-1)),...cast.reverse().map(j=>bok(j,1))]);
    }
    let t = t0;
    sit(cesta.map(([x,z],i) => {
      const [a,b] = cesta[Math.max(0,i-1)], [e,f] = cesta[Math.min(cesta.length-1,i+1)], l = Math.hypot(e-a,f-b)||1;
      const spad = Math.max(0,plocha(a,b)-plocha(e,f))/l;
      if (i) t += Math.hypot(x-cesta[i-1][0],z-cesta[i-1][1])/omez(2+9*Math.sqrt(spad),2,13);
      const s = i/(cesta.length-1), k = hustota*(vytrat>0 ? 1-hladce(.7,1,s) : vytrat<0 ? hladce(0,.6,s) : 1)*omez(.34+spad*1.1,.34,.9);
      return [-1,-.4,.4,1].map(q => {
        const px = x+(f-b)/l*q*sirka/2, pz = z-(e-a)/l*q*sirka/2;
        return [px,plocha(px,pz)+.24,pz,u0+q*sirka/2,t,1-Math.abs(q),k];
      });
    }),2);
  }
  function poSvahu(x,z,sx,sz,delka,cil) {
    const cesta = [[x,z]], krok = 4;
    for (let s=0;s<delka;s+=krok) {
      let nej = Infinity, vyber;
      for (let a=-1.4;a<=1.4;a+=.2) {
        const dx = sx*Math.cos(a)-sz*Math.sin(a), dz = sx*Math.sin(a)+sz*Math.cos(a);
        const h = teren(x+dx*krok*1.6,z+dz*krok*1.6)+Math.abs(a)*.5-(cil ? 1.6*(dx*(cil.x-x)+dz*(cil.z-z))/(Math.hypot(cil.x-x,cil.z-z)||1) : 0);
        if (h<nej) { nej = h; vyber = [dx,dz]; }
      }
      const nx = x+vyber[0]*krok, nz = z+vyber[1]*krok;
      if (Math.max(Math.abs(nx),Math.abs(nz))>1260 || teren(nx,nz)>teren(x,z)+1.2) break;
      [sx,sz] = vyber; x = nx; z = nz;
      cesta.push([x,z]);
      if (mokro(x,z) || cil && Math.hypot(cil.x-x,cil.z-z)<6) break;
    }
    return cesta;
  }

  let cislo = 0;
  for (const v of data.vodopady) {
    const zacatek = pole.length;
    v.stupne.forEach((s,poradi) => {
      const { body:b, delka, vyska } = s, m = b.length, sirka = delka, uzky = delka<32, u0 = 137*cislo++;
      const nadHranou = b.map(q => mokro(q.x-q.nx*11,q.z-q.nz*11) || mokro(q.x-q.nx*19,q.z-q.nz*19) ? 1 : 0);
      const reka = !uzky && nadHranou.reduce((a,q)=>a+q,0)>m*.3;
      const S = b.map(q => d => plocha(q.x+q.nx*d,q.z+q.nz*d));
      // Horní hladina je vodorovná i tam, kde ji mřížka schodovitě ukončí.
      const horni = S.map(f=>Math.max(f(-11),f(-7)));
      const vrch = horni.map((_,i)=>stredni(horni.slice(Math.max(0,i-5),i+6)));
      const drahy = b.map((q,i)=>drahaVody(S[i],vrch[i],vyska,s.dosah||40));
      const radku = omez(Math.round(vyska/3.2),7,30);
      let d = drahy.map(t=>Array.from({length:radku+1},(_,j)=>podilDrahy(t,(j/radku)**(uzky ? 1 : .92))));
      for (let k=0;k<2;k++) d = d.map((r,i)=>r.map((t,j)=>{
        const a = d[Math.max(0,i-1)][j], e = d[Math.min(m-1,i+1)][j];
        return [0,1,2].map(o=>(a[o]+2*t[o]+e[o])/4);
      }));
      const kolik = nadHranou.map((_,i) => {
        if (!reka) return 1;
        let a = 0, w = 0;
        for (let j=Math.max(0,i-3);j<=Math.min(m-1,i+3);j++) { const q = 4-Math.abs(i-j); a += nadHranou[j]*q; w += q; }
        return hladce(.25,.9,a/w);
      });
      const okraj = i => omez(Math.min(b[i].u,delka-b[i].u)/Math.min(7,sirka*.36),0,1), radky = [];
      // Voda se k hraně přivalí po hladině a teprve za ní se láme dolů.
      for (const [zpet,sila] of [[-13,0],[-8,.55],[-3,.95]]) radky.push(b.map((q,i) =>
        [q.x+q.nx*zpet,vrch[i]+.09,q.z+q.nz*zpet,u0+q.u,zpet/TOK,okraj(i),kolik[i]*s.sila*sila]));
      const stred = b[m>>1];
      for (let j=0;j<=radku;j++) radky.push(b.map((q,i) => {
        const [x,y,t] = d[i][j], pad = vrch[i]-y;
        // Úzký proud se cestou rozpráší do závoje.
        const rozptyl = uzky ? 1+Math.min(1.5,pad/(sirka*13)) : 1, bok = (q.u-delka/2)*(rozptyl-1);
        const px = q.x+q.nx*x+stred.tx*bok, pz = q.z+q.nz*x+stred.tz*bok, zem = plocha(px,pz)+.22;
        // Kde proud zajede do skály, zmizí. Jinak by po ní šplhal vzhůru.
        const videt = 1-hladce(1.4,4,zem-y);
        return [px,omez(zem,y,y+1.4),pz,u0+q.u,t,okraj(i),videt*kolik[i]*s.sila*(uzky ? 1-.32*pad/Math.max(vyska,1) : 1)];
      }));
      sit(radky,0);
      const pata = radky[radky.length-1], dopad = pata[m>>1], doVody = mokro(dopad[0]+stred.nx*5,dopad[2]+stred.nz*5);
      // Pěna na hladině pod vodopádem, na skále jen krátký rozstřik.
      const dal = doVody ? omez(vyska*.42,7,34) : omez(vyska*.12,2.5,9);
      sit([-.12,.3,.65,1].map((f,j) => b.map((q,i) => {
        const x = pata[i][0]+q.nx*f*dal, z = pata[i][2]+q.nz*f*dal, y = plocha(x,z)+.2, nad = y-pata[i][1];
        return [x,Math.min(y,pata[i][1]+1),z,u0+q.u,f*dal,okraj(i),(1-hladce(.7,2,nad))*pata[i][6]*[.7,1,.6,0][j]];
      })),1);
      const cil = v.stupne[poradi+1]?.body, smer = cil && cil[cil.length>>1];
      const odtok = smer ? Math.hypot(smer.x-dopad[0],smer.z-dopad[2])*1.5 : v.odtok||0;
      const sirkaPotoka = omez(sirka*.62,2.2,11);
      if (odtok && !doVody) potok(poSvahu(dopad[0],dopad[2],stred.nx,stred.nz,odtok,smer),sirkaPotoka,s.sila*.95,u0,0,smer ? 0 : 1);
      if (!reka && !nadHranou.some(Boolean) && !(poradi && v.stupne[poradi-1])) {
        potok(Array.from({length:9},(_,i)=>[stred.x-stred.nx*(36-i*4),stred.z-stred.nz*(36-i*4)]),sirkaPotoka*.8,s.sila,u0,-14,-1);
      }
      // Vodní tříšť stoupá podél celé paty.
      const mocnost = s.sila*hladce(3,48,vyska), roztec = Math.max(omez(vyska*.3,5,30),sirka/15), kusu = omez(Math.round(sirka/roztec),1,24);
      for (let i=0;i<kusu;i++) {
        const j = Math.min(m-1,Math.round((i+.5)/kusu*(m-1))), k = kolik[j]*mocnost;
        if (k<.06) continue;
        // Dole hustá sprška, nad ní čím dál řidší oblak.
        for (let o=0;o<(kusu<5 ? 9 : 3);o++) {
          const vrstva = o%3, r = omez(Math.max(vyska*(.12+.09*vrstva),kusu<5 ? 0 : roztec*(.4+.2*vrstva)),1.4,72);
          // Tenký pramen se rozpráší do stran a oblak leží na svahu pod ním.
          const stranou = ((o*.618+i*.37)%1-.5)*Math.max(sirka/kusu,uzky ? r*1.3 : 0), ven = r*(uzky ? .2 : .4);
          const mx = pata[j][0]+b[j].nx*ven+b[j].tx*stranou, mz = pata[j][2]+b[j].nz*ven+b[j].tz*stranou;
          mlha.push(mx,Math.min(pata[j][1],plocha(mx,mz)),mz,r,
            vyska*(v.kanon ? 1.9 : .5)*[.24,.62,1.3][vrstva]+1.5,4.5+r*.2+vrstva*2.4,((i*7+o*3)*.618+cislo*.37)%1,k*[.95,.6,v.kanon ? .4 : .2][vrstva]);
        }
      }
      s.ukazka = [];
      for (const f of [.15,.5,.85]) {
        const i = Math.round(f*(m-1));
        if (kolik[i]>.3 || f===.5) for (const j of [0,radku>>1,radku]) { const r = radky[3+j][i]; s.ukazka.push([r[0],r[1],r[2],vyska*Math.sqrt(sirka)]); }
      }
      Object.assign(s,{ vrch:stredni(vrch), pata:stredni(pata.map(q=>q[1])), reka, dopad });
    });
    predmety.push({ od:zacatek/3, do:pole.length/3, nazev:v.nazev||'Vodopád', popis:POPISY[v.nazev], vyska:Math.round(v.stupne[0].vyska) });
  }
  return { body:new Float32Array(body), tok:new Float32Array(tok), druh:new Float32Array(druh), pole:new Uint32Array(pole), mlha:new Float32Array(mlha), predmety };
}

// Hodina, kdy má vodopád slunce zepředu a v tříšti může vzniknout duha.
export function hodinaVodopadu([,lat],nx,nz,mesic=new Date().getUTCMonth(),pas) {
  const stav = { rok:sezona(lat,'ted',mesic,pas) };
  let nej = -Infinity, hodina = 12;
  for (let h=8;h<=17;h+=.25) {
    stav.uhel = (h-6)*Math.PI/12;
    smerSlunce(stav,lat);
    if (stav.slunceY<.16) continue;
    const skore = stav.slunceX*nx+stav.slunceZ*nz-Math.abs(stav.slunceY-.55)*.55;
    if (skore>nej) { nej = skore; hodina = h; }
  }
  return hodina;
}

// Vyhlídka: místo na zemi, odkud je vidět co nejvíc vodopádu. Kde takové
// není, začne hráč ve vzduchu naproti němu.
export function vyhlidkaVodopadu(data,teren,{ stavba, voda },odkud=[0,0]) {
  // Vodopád z atlasu poznáme podle bodu na glóbu. U ostatních musí hráč
  // mířit skoro přesně na ně, jinak by se místo přistání nečekaně posunulo.
  const dal = v => Math.min(...v.stupne.flatMap(s=>s.body).map(b=>Math.hypot(b.x-odkud[0],b.z-odkud[1])));
  const v = data.vodopady?.find(v => v.zMapy ? v.stupne[0].vyska>8 && dal(v)<130 : dal(v)<430);
  if (!v) return;
  const pas = data.oblast?.pas;
  // Úzký vodopád posuneme vedle hráče, který stojí uprostřed obrazu.
  const vedle = (pul,d) => { const u = Math.atan2(pul,d); return u<.3 ? u+.07 : 0; };
  if (v.pohled) {
    const { x, z, vyska, k, hodina } = v.pohled, px = x+v.x, pz = z+v.z, y = vyska-data.waterLevel;
    if (Math.max(Math.abs(px),Math.abs(pz))<1000) {
      const dx = k[0]-x, dz = k[1]-z, d = Math.hypot(dx,dz);
      return { x:px, z:pz, smer:Math.atan2(dx,-dz), sklon:omez(Math.atan2(k[2]-vyska,d),-.62,.5), hodina, nazev:v.nazev,
        vzlet:Math.max(3,y-teren(px,pz)), vedle:vedle(Math.max(...v.stupne.map(s=>s.delka))/2,d) };
    }
  }
  // Díváme se na hlavní stupeň a na ty, které leží hned u něj.
  const stred = s => s.body[s.body.length>>1];
  const hlavni = [...v.stupne].sort((a,b)=>b.vyska*Math.sqrt(b.delka)-a.vyska*Math.sqrt(a.delka))[0], q = stred(hlavni);
  const okoli = Math.max(90,hlavni.vyska*1.6,hlavni.delka);
  const body = v.stupne.filter(s=>Math.hypot(stred(s).x-q.x,stred(s).z-q.z)<okoli).flatMap(s=>s.ukazka);
  const vaha = body.reduce((a,b)=>a+b[3],0), [sx,sy,sz] = [0,1,2].map(i=>body.reduce((a,b)=>a+b[i]*b[3],0)/vaha);
  const horni = Math.max(...body.map(b=>b[1])), dolni = Math.min(...body.map(b=>b[1])), vyska = horni-dolni;
  const velikost = omez(Math.max(vyska*1.05,hlavni.delka*.8),16,620), n = data.size, c = (n-1)/2;
  // Zábradlí lávky by zakrylo celý výhled.
  const lavky = (data.roads||[]).filter(t=>t.most && t.p.length>1).map(t=>t.p), naLavce = (x,z) => lavky.some(p=>odLomene(p,x,z).d<7);
  const les = (x,z) => data.cover[Math.round(x/data.step)+c+n*(Math.round(z/data.step)+c)]===10;
  let nej = -Infinity, start;
  for (const a of [0,-14,14,-28,28,-44,44,-60,60]) for (const m of [.8,1.05,1.35,1.7,2.15,2.7]) {
    const u = a*Math.PI/180, ux = q.nx*Math.cos(u)-q.nz*Math.sin(u), uz = q.nx*Math.sin(u)+q.nz*Math.cos(u), d = velikost*m;
    const x = sx+ux*d, z = sz+uz*d;
    if (Math.max(Math.abs(x),Math.abs(z))>1000) continue;
    const zem = teren(x,z);
    for (const vzlet of [0,...[.3,.45,.62].map(f=>Math.min(STROP,dolni+vyska*f-zem))]) {
      if (vzlet ? vzlet<(les(x,z) ? 30 : 4) : voda(x,z) || stavba(x,z) || naLavce(x,z) || Math.hypot(teren(x+3,z)-teren(x-3,z),teren(x,z+3)-teren(x,z-3))>3.4) continue;
      const oko = zem+vzlet+1.7, y = r => oko+(sy-oko)*r/d;
      if (!vzlet && horni-oko>d*.85) continue;
      // Dům hned před hráčem by zakryl celý obraz.
      let zed = false, stromu = 0;
      for (const w of [-.16,0,.16]) for (let r=1.5;r<26 && !zed;r+=1.5) zed = !!stavba(x-(ux-uz*w)*r,z-(uz+ux*w)*r,y(r)-1.5);
      if (zed) continue;
      for (let i=1;i<=12;i++) {
        const r = d*i/14, px = x-ux*r, pz = z-uz*r;
        if (les(px,pz) && y(r)<teren(px,pz)+17) stromu += Math.min(1,d/250)/12;
      }
      let videt = 0;
      for (const [cx,cy,cz,w] of body) {
        let volno = true;
        for (let i=1;i<26 && volno;i++) {
          const f = i/26, px = x+(cx-x)*f, pz = z+(cz-z)*f;
          if (Math.hypot(cx-px,cz-pz)<9) break;
          volno = teren(px,pz)<oko+(cy-oko)*f+.6 && (f>.4 || !stavba(px,pz,oko+(cy-oko)*f));
        }
        if (volno) videt += w;
      }
      // Z velké dálky je široký vodopád nízký proužek, to je lepší začít ve vzduchu.
      const skore = videt/vaha*1.6-Math.log(m/1.25)*(m>1.25 ? .5 : -.22)-Math.abs(a)/90*.22-(vzlet ? .34 : 0)-.42*stromu;
      if (skore>nej) { nej = skore; start = { x, z, vzlet, oko, videt:videt/vaha }; }
    }
  }
  if (!start || nej<.2) return;
  const dx = sx-start.x, dz = sz-start.z, d = Math.hypot(dx,dz);
  // Vodopád má být v záběru celý, od hrany až k patě.
  const [a,b] = [horni,dolni].map(y=>Math.atan2(y-start.oko,d));
  // Vykácíme výhled od hráče až k vodě.
  if (!start.vzlet) {
    const s = dx/d, c = dz/d, konec = Math.min(26,hlavni.delka/2+9);
    data.bezStromu.push([[start.x-s*9-c*9,start.z-c*9+s*9],[start.x+dx-c*konec,start.z+dz+s*konec],[start.x+dx+c*konec,start.z+dz-s*konec],[start.x-s*9+c*9,start.z-c*9-s*9]]);
  }
  return { x:start.x, z:start.z, smer:Math.atan2(dx,-dz), sklon:omez(Math.max((a+b)/2,a-.42),-.6,.5), vzlet:start.vzlet, videt:start.videt, vedle:vedle(hlavni.delka/2+vyska*.06,d),
    hodina:hodinaVodopadu(data.origin,-dx/d,-dz/d,undefined,pas), nazev:v.nazev };
}
