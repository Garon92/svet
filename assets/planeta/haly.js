// Velké nízké stavby, u kterých mapa neříká, co v nich je. Byt potřebuje okno zhruba do devíti metrů,
// hlubší přízemní stavba proto není obytný dům: je to hala, prodejna nebo skleník. Slepený blok
// domků pozná hra podle pestré střechy na leteckém snímku a nechá ho být. Prahy vycházejí z 1 200
// velkých staveb se známým účelem ve 153 místech světa. Zařazení je odhad.
import { meze, uvnitr, generator } from './prostor.js?v=27da7ac0';
import { plocha } from './zastavba.js?v=27da7ac0';
import { typZony } from './provoz.js?v=27da7ac0';
import { svepomoc } from './slepa-pole.js?v=27da7ac0';
import { podSklem } from './sklenik.js?v=27da7ac0';

const HLOUBKA = 9.5, HRANY = 12;
const PRUMYSL = typZony('industrial'), PRODEJ = new Set([typZony('retail'),typZony('commercial')]);

// Nejdelší cesta z místa v domě k nejbližší stěně.
export function hloubka(p) {
  const {x0,x1,z0,z1} = meze(p), krok = Math.max(2,Math.max(x1-x0,z1-z0)/14);
  let nej = 0;
  for(let x=x0+krok/2;x<x1;x+=krok) for(let z=z0+krok/2;z<z1;z+=krok) {
    if(!uvnitr(p,x,z)) continue;
    let m = Infinity;
    for(let i=0,j=p.length-1;i<p.length && m>nej;j=i++) {
      const [ax,az] = p[j], ux = p[i][0]-ax, uz = p[i][1]-az;
      const t = Math.max(0,Math.min(1,((x-ax)*ux+(z-az)*uz)/(ux*ux+uz*uz || 1)));
      m = Math.min(m,Math.hypot(x-ax-t*ux,z-az-t*uz));
    }
    nej = Math.max(nej,m);
  }
  return nej;
}

const stred = a => a.sort((x,y)=>x-y)[a.length>>1];
// Střecha na snímku: medián jasu a sytosti, jemná kresba (rozdíl sousedních bodů) a skvrny
// (rozdíl sousedních devítimetrových polí). Skleník má jemnou kresbu, ale skoro žádné skvrny.
// Hřebeny lodí jdou napříč, když se jas mění hlavně podél nejdelší stěny.
export function vzhledStrechy({rgba,n,krok,dx,dz},p) {
  const {x0,x1,z0,z1} = meze(p), s = Math.max(krok,Math.sqrt((x1-x0)*(z1-z0)/1300)), POLE = 9, w = Math.ceil((x1-x0)/POLE);
  const jasy = [], sytosti = [], hrany = [], pole = new Map();
  const jas = o => .3*rgba[o]+.59*rgba[o+1]+.11*rgba[o+2];
  let sx = 1, sz = 0, nej = 0, podel = 0, pricne = 0;
  for(let i=0,j=p.length-1;i<p.length;j=i++) {
    const a = p[i][0]-p[j][0], b = p[i][1]-p[j][1], l = Math.hypot(a,b);
    if(l>nej) { nej = l; sx = a/l; sz = b/l; }
  }
  const misto = (x,z) => {
    const a = Math.floor(n/2+(x+dx)/krok), b = Math.floor(n/2+(z+dz)/krok), o = 4*(b*n+a);
    return a<0 || b<0 || a>=n-1 || b>=n-1 || rgba[o+3]<200 ? -1 : o;
  };
  for(let x=x0+1;x<x1;x+=s) for(let z=z0+1;z<z1;z+=s) {
    const o = misto(x,z);
    if(o<0 || !uvnitr(p,x,z)) continue;
    const l = jas(o), k = Math.floor((x-x0)/POLE)+w*Math.floor((z-z0)/POLE), q = pole.get(k);
    jasy.push(l);
    sytosti.push(Math.max(rgba[o],rgba[o+1],rgba[o+2])-Math.min(rgba[o],rgba[o+1],rgba[o+2]));
    hrany.push(Math.abs(l-jas(o+4))+Math.abs(l-jas(o+4*n)));
    if(q) { q[0] += l; q[1]++; } else pole.set(k,[l,1]);
    const a = misto(x+1.6*sx,z+1.6*sz), b = misto(x-1.6*sz,z+1.6*sx);
    if(a>=0 && b>=0) { podel += Math.abs(l-jas(a)); pricne += Math.abs(l-jas(b)); }
  }
  if(jasy.length<40) return null;
  const rozdily = [], dost = .5*POLE*POLE/s/s;
  for(const [k,[a,m]] of pole) for(const j of [(k+1)%w ? k+1 : -1,k+w]) {
    const q = pole.get(j);
    if(q && m>=dost && q[1]>=dost) rozdily.push(Math.abs(a/m-q[0]/q[1]));
  }
  return {jas:stred(jasy),sytost:stred(sytosti),hrany:stred(hrany),skvrny:rozdily.length>3 ? stred(rozdily) : 99,napric:podel>1.12*pricne};
}

const neznama = b => (!b.typ || ['building','yes'].includes(b.typ)) && (!b.subtype || b.subtype==='other') && !b.kamen &&
  !b.spodek && !b.min_height && !b.rodic && !b.rodicTyp && !b.hrad && !b.pruceli?.presne && !b.obchody?.length && !b.obkres && !b.diry?.length &&
  b.p.length>2 && b.p.length<130 && Math.max(b.levels || 0,b.rozsahPater?.[0] || 0)<=2 && (!b.tvar || ['flat','skillion','gabled','round'].includes(b.tvar));

export function velkeHaly(data,stat) {
  const {zony,size:n,step,populace} = data, obraz = data.orto?.obraz, stavby = [], pocty = {haly:0,prodejny:0,dilny:0,skleniky:0};
  const sklo = podSklem(stat);
  const zonaMista = (x,z) => {
    const i = Math.round(x/step)+(n-1)/2, j = Math.round(z/step)+(n-1)/2;
    return zony && i>=0 && j>=0 && i<n && j<n ? zony[i+n*j] : 0;
  };
  const lidi = (x,z) => {
    const i = Math.round(x/100+15.5), j = Math.round(z/100+15.5);
    return populace && i>=0 && j>=0 && i<32 && j<32 ? populace[i+32*j] : -1;
  };
  // V chudých krajích jsou v průmyslové zóně i domky, dílna je až větší stavba.
  const dilna = 60+180*svepomoc(stat);
  for(const b of data.buildings) {
    if(!b.greenhouse && !neznama(b)) continue;
    const m2 = plocha(b.p);
    if(m2<60 || m2>125000) continue;
    const {x0,x1,z0,z1} = meze(b.p), x = (x0+x1)/2, z = (z0+z1)/2, zona = zonaMista(x,z), rastr = data.vyskyDomu?.(x,z) || 0, h = b.h || 5;
    const vidim = obraz && Math.max(Math.abs(x),Math.abs(z))<700;
    if(b.greenhouse) {
      stavby.push({b,m2,x,z,jisty:true,vzhled:vidim && m2>400 ? vzhledStrechy(obraz,b.p) : null});
      continue;
    }
    if(zona===PRUMYSL && m2>dilna && m2<450 && !(b.levels>1) && h<11.5) {
      b.typ = 'industrial'; b.odhadHaly = true; pocty.dilny++;
      continue;
    }
    const lide = lidi(x,z), pole = !zona && m2>=300 && h<11 && lide>=0 && lide<(sklo ? 2500 : 1500) && rastr<(sklo ? 14 : 11);
    // V bloku činžáků je hluboký půdorys jen slepený z domů, které mapa nerozlišuje.
    const hluboka = m2>=360 && h<=(m2>2500 ? 16 : 11.5) && rastr<=(zona===PRUMYSL ? 16 : 10) && hloubka(b.p)>=HLOUBKA;
    if(!pole && !hluboka) continue;
    const vzhled = vidim ? vzhledStrechy(obraz,b.p) : null;
    // Fólie je na snímku jednolitá a bílá, tabule šedé s jemnou pravidelnou kresbou.
    const folie = vzhled && vzhled.jas>150 && vzhled.sytost<24 && vzhled.hrany<=14;
    const tabule = sklo && vzhled && m2>1200 && vzhled.sytost<=13 && vzhled.hrany>=15 && vzhled.skvrny<=(m2>8000 ? 17 : 12);
    stavby.push({b,m2,x,z,zona,pole,hluboka,vzhled,jisty:pole && hluboka && m2>500 && (folie || tabule)});
  }
  // Skleník nebývá sám. Kolem čtyř jistých jsou skleníky i další jednolité stavby v polích.
  const jiste = stavby.filter(s=>s.jisty), blizko = (s,r) => jiste.reduce((k,q)=>k+(Math.hypot(q.x-s.x,q.z-s.z)<r+.5*Math.sqrt(q.m2+s.m2)),0);
  const videne = stavby.filter(s=>s.vzhled && s.pole && s.hluboka), vetsina = jiste.length>=4 && videne.filter(s=>s.jisty).length>=.5*videne.length;
  // V kraji, kde jsou skleníky většina velkých staveb, stačí i podobná střecha a pár sousedů.
  const jednolita = (v,k) => v.hrany<=(sklo ? 34 : 16)*k && v.sytost<24*k && v.jas>(sklo ? 90 : 125)/k;
  const sklenik = s => s.b.greenhouse || s.pole && (s.vzhled ?
    s.jisty && (vetsina || blizko(s,240)>=4) || jednolita(s.vzhled,vetsina ? 1.22 : 1) && blizko(s,240)>=(vetsina ? 3 : 5) :
    s.hluboka && (s.m2>900 && vetsina || blizko(s,240)>=5));
  for(const s of stavby.filter(sklenik)) {
    s.sklenik = true;
    if(!s.b.greenhouse) { s.b.typ = 'greenhouse'; s.b.greenhouse = s.b.odhadHaly = true; pocty.skleniky++; }
    if(s.vzhled?.napric) s.b.napric = true;
  }
  for(const {b,m2,zona,hluboka,vzhled,sklenik} of stavby) {
    if(sklenik || !hluboka || (vzhled ? vzhled.hrany>HRANY*(zona===PRUMYSL ? 1.7 : 1) : zona!==PRUMYSL && !PRODEJ.has(zona))) continue;
    b.odhadHaly = true;
    if(PRODEJ.has(zona) ? m2<9000 : zona!==PRUMYSL && m2<2600 && generator(['hala',b.id])()<.3) {
      b.typ = 'retail'; pocty.prodejny++;
      if(m2>=380 && (b.h || 5)<=12.5 && !['gabled','round'].includes(b.tvar)) b.obchodniDum = 'prodejna';
    }
    else { b.typ = 'warehouse'; pocty.haly++; }
  }
  return pocty;
}
