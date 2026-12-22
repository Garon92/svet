// Letecký snímek není všude kolmý. Střecha je na něm proti půdorysu posunutá
// tím víc, čím je dům vyšší. Směr mají domy v okolí společný, protože leží
// na téže fotografii. Hledáme proto jeden posun na metr výšky pro celou
// čtvrť, při kterém obrysy střech nejlépe sednou na hrany ve snímku.
const BUNKA = 512, DOMU = 64, NEJVIC = .36;

function hrany({rgba,n}) {
  const jas = new Float32Array(n*n), gx = new Float32Array(n*n), gz = new Float32Array(n*n);
  for(let i=0;i<jas.length;i++) jas[i] = .3*rgba[i*4]+.59*rgba[i*4+1]+.11*rgba[i*4+2];
  for(let j=1;j<n-1;j++) for(let i=1;i<n-1;i++) {
    const k = i+j*n;
    gx[k] = jas[k+1]-jas[k-1]; gz[k] = jas[k+n]-jas[k-n];
  }
  return {gx,gz};
}

function obrys(d,cil,krok) {
  const h = d.vyska;
  for(let i=0;i<d.p.length;i++) {
    const [x,z] = d.p[i], [a,b] = d.p[(i+1)%d.p.length], l = Math.hypot(a-x,b-z);
    if(l<2) continue;
    const nx = (b-z)/l, nz = (x-a)/l, m = Math.max(1,Math.floor(l/krok));
    for(let k=0;k<m;k++) { const t = (k+.5)/m; cil.push(x+(a-x)*t,z+(b-z)*t,nx,nz,h); }
  }
}

// Vrátí posun [východ, jih] na metr výšky, nebo nic, když snímek nerozhodne.
export function spolecnyNaklon(domy,snimek,gradient=hrany(snimek)) {
  if(domy.length<8) return;
  const {n,krok,dx,dz} = snimek, {gx,gz} = gradient, body = [];
  for(const d of domy) obrys(d,body,krok*1.5);
  const shoda = (a,b) => {
    let s = 0;
    for(let i=0;i<body.length;i+=5) {
      const h = body[i+4];
      const u = Math.round(n/2-.5+(body[i]+a*h+dx)/krok), v = Math.round(n/2-.5+(body[i+1]+b*h+dz)/krok);
      if(u<1 || v<1 || u>n-2 || v>n-2) continue;
      const k = u+v*n;
      s += Math.min(60,Math.abs(gx[k]*body[i+2]+gz[k]*body[i+3]));
    }
    return s;
  };
  let nej = -1, la = 0, lb = 0, soucet = 0, pocet = 0;
  for(let a=-NEJVIC;a<=NEJVIC+.001;a+=.06) for(let b=-NEJVIC;b<=NEJVIC+.001;b+=.06) {
    const s = shoda(a,b);
    soucet += s; pocet++;
    if(s>nej) { nej = s; la = a; lb = b; }
  }
  // Bez zřetelného vrcholu nemá posun oporu. U otočených půdorysů, které
  // na snímek nesednou, vychází poměr do 1,06, u dvou desítek domů do 1,11.
  if(!(nej>soucet/pocet*(1.07+.3/Math.sqrt(domy.length))) || nej<body.length/5*2) return;
  const [ha,hb] = [la,lb];
  let va = 0, vb = 0, vaha = 0;
  for(let a=ha-.06;a<=ha+.061;a+=.02) for(let b=hb-.06;b<=hb+.061;b+=.02) {
    // Těžiště ostrého vrcholu je stálejší než jediná nejlepší hodnota.
    const w = Math.max(0,shoda(a,b)/nej-.97)**2;
    va += a*w; vb += b*w; vaha += w;
  }
  return vaha>0 ? [va/vaha,vb/vaha] : [la,lb];
}

// Doplní domům posun střechy v metrech. Vrací počet čtvrtí s vlastním měřením.
export function nakloneneStrechy(domy,snimek) {
  const gradient = hrany(snimek), bunky = new Map(), pul = snimek.n*snimek.krok/2;
  const vhodne = domy.filter(d=>d.vyska>2.5 && !d.kamen && !d.podchod && !d.clanek && d.x1-d.x0>5 && d.z1-d.z0>5 &&
    d.x0>-pul && d.x1<pul && d.z0>-pul && d.z1<pul);
  const klic = d => [(d.x0+d.x1)/2,(d.z0+d.z1)/2].map(v=>Math.max(-1,Math.min(1,Math.round(v/BUNKA))));
  for(const d of vhodne) {
    const k = klic(d).join();
    if(!bunky.has(k)) bunky.set(k,[]);
    bunky.get(k).push(d);
  }
  const vyber = (d,m) => d.length<=m ? d : Array.from({length:m},(_,i)=>d[Math.floor(i*d.length/m)]);
  const obecny = spolecnyNaklon(vyber(vhodne,DOMU*1.5),snimek,gradient);
  const pole = new Map();
  for(const [k,d] of bunky) {
    const v = spolecnyNaklon(vyber(d,DOMU),snimek,gradient);
    if(v) pole.set(k,v);
  }
  const v = (i,j) => pole.get(i+','+j) || obecny || [0,0];
  for(const d of domy) {
    // Plynule mezi středy čtvrtí, aby sousední domy neskočily.
    const x = Math.max(-1,Math.min(1,(d.x0+d.x1)/2/BUNKA)), z = Math.max(-1,Math.min(1,(d.z0+d.z1)/2/BUNKA));
    const i = Math.min(0,Math.floor(x)), j = Math.min(0,Math.floor(z)), a = x-i, b = z-j;
    d.naklon = [0,1].map(o => (1-b)*((1-a)*v(i,j)[o]+a*v(i+1,j)[o])+b*((1-a)*v(i,j+1)[o]+a*v(i+1,j+1)[o]));
  }
  return {ctvrti:pole.size, obecny};
}
