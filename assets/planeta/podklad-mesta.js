// Mezi vysokými budovami může mít i družicový model holé země tvar střech.
// Hledáme lokální zlomy, nikoli velký sklon. Šikmá rovina má druhou
// diferenci nulovou. Vodu, měřený DMR 5G a místní offline reliéf neměníme.

// Největší síla značky, snížená o vzdálenost v krocích sítě.
function rozsir(m,n) {
  for (let i=0;i<m.length;i++) {
    if (i%n) m[i]=Math.max(m[i],m[i-1]-1);
    if (i>=n) m[i]=Math.max(m[i],m[i-n]-1);
  }
  for (let i=m.length-1;i>=0;i--) {
    if (i%n<n-1) m[i]=Math.max(m[i],m[i+1]-1);
    if (i<m.length-n) m[i]=Math.max(m[i],m[i+n]-1);
  }
  return m;
}

function maskaMesta({size:n,heights,roads,step,cover,buildings}) {
  const m=new Uint8Array(heights.length), c=(n-1)/2;
  for (let i=0;i<m.length;i++) if (cover[i]===50 || cover[i]===102) m[i]=12;
  const vloz=(x,z)=>{
    const a=c+Math.round(x/step), b=c+Math.round(z/step);
    if (a>=0 && a<n && b>=0 && b<n) m[a+b*n]=12;
  };
  for (const b of buildings) if (b.p) for (const [x,z] of b.p) vloz(x,z);
  // Samotná silnice není důkaz zastavěného území. U průsmyku by
  // odstraňování střech o poloměru 176 m uřízlo hřeben nad zatáčkou.
  const domy=rozsir(m.slice(),n);
  for (const cesta of roads || []) {
    if (cesta.w<3 || cesta.most || cesta.tunel || cesta.koleje) continue;
    const p=cesta.p;
    for (let i=1;i<p.length;i++) {
      const [x,z]=p[i-1], [u,v]=p[i], pocet=Math.ceil(Math.hypot(u-x,v-z)/step);
      if (!pocet) continue;
      for (let j=0;j<=pocet;j++) vloz(x+(u-x)*j/pocet,z+(v-z)*j/pocet);
    }
  }
  return {m:rozsir(m,n),domy};
}

// Morfologické otevření. Nejprve nejnižší povrch v okolí, pak nejvyšší
// z těchto minim. Vyvýšeniny užší než okno zmizí, souvislé svahy zůstanou.
// Fronta indexů drží dobu zpracování stejnou i pro největší okno.
function otevri(src,n,r,b,d) {
  function pruchod(a,c,smer,vetsi) {
    const s=new Int32Array(n);
    for (let i=0;i<n;i++) {
      let zac=0,konec=0,j=0;
      const o=smer===1 ? i*n : i;
      for (let x=0;x<n;x++) {
        while (j<n && j<=x+r) {
          const v=a[o+j*smer];
          if (v>0) {
            while (konec>zac) {
              const u=a[o+s[konec-1]*smer];
              if (vetsi ? u>v : u<v) break;
              konec--;
            }
            s[konec++]=j;
          }
          j++;
        }
        while (zac<konec && s[zac]<x-r) zac++;
        c[o+x*smer]=zac<konec ? a[o+s[zac]*smer] : 0;
      }
    }
  }
  pruchod(src,b,1,false);
  pruchod(b,d,n,false);
  pruchod(d,b,1,true);
  pruchod(b,d,n,true);
}

function odstranStrechy(h,n,domy,b,d,usgs) {
  const porucha=new Uint8Array(h.length), smery=[3,3*n,2+2*n,2*n-2];
  let zlom=false;
  for (let z=3;z<n-3;z++) for (let x=3;x<n-3;x++) {
    const i=x+n*z;
    if (domy[i]<9 || h[i]<=0) continue;
    for (const k of smery) {
      const a=h[i-k],c=h[i+k];
      if (a>0 && c>0 && Math.abs(2*h[i]-a-c)>(usgs ? 16 : 12)) {
        porucha[i]=29;
        zlom=true;
        break;
      }
    }
  }
  if (!zlom) return;
  // Zbytky vysokých domů někdy tvoří celé bloky se spoustou ostrých
  // zlomů. Počítáme jen v blízkém okolí a bez přiblížení k hraně.
  const blok=new Float32Array(h.length);
  for(let i=8*n;i<h.length-8*n;i++)if(i%n>=8 && i%n<n-8 && domy[i]>=4) {
    let obsazeno=0,zlomy=0;
    for(let j=i-8*n;j<=i+8*n;j+=2*n)for(let k=j-8;k<=j+8;k+=2) {
      if(domy[k]>=11)obsazeno++;
      if(porucha[k])zlomy++;
    }
    blok[i]=Math.min(1,Math.max(0,(obsazeno-47)/25))*Math.min(1,Math.max(0,(zlomy-2)/6));
  }
  rozsir(porucha,n);
  // Poloměry 48, 104 a 176 m v síti po 8 m. Čím širší návrší,
  // tím větší převýšení musí mít, než uznáme chybu zdroje.
  for (const r of [6,13,22]) {
    otevri(h,n,r,b,d);
    b.set(h);
    const mez=1.5+r*.54;
    for (let i=0;i<h.length;i++) {
      if (!porucha[i] || !domy[i] || h[i]<=0 || d[i]<=0) continue;
      const navic=h[i]-d[i];
      if(navic<=mez) continue;
      // Rozsáhlé okolí velké střechy má převážně nízký okraj. Na
      // hřebeni zpravidla pokračuje vyvýšená zem oběma směry.
      const x=i%n,z=Math.floor(i/n),k=r+2;
      const okraj=Math.min(x,z,n-1-x,n-1-z)-k;
      if(okraj<=0 && !blok[i]) continue;
      let prevyseni=Infinity,velkySvah=0;
      if(okraj>0)for(const s of [k,n*k,k*(n-1),k*(n+1)]) {
        const l=b[i-s],p=b[i+s];
        if(l<=0 || p<=0) continue;
        prevyseni=Math.min(prevyseni,h[i]-.5*(l+p));
        if(Math.abs(l-p)>Math.max(navic*.9,4*k)) velkySvah++;
      }
      const stit=!Number.isFinite(prevyseni) || velkySvah>=2 ? 0 : Math.min(okraj/6,Math.max(0,prevyseni/navic-.35)*2);
      const sila=Math.min(1,porucha[i]/16,domy[i]/8,Math.max(blok[i],stit));
      h[i]-=sila*Math.min(navic,1.5*(navic-mez));
    }
  }
}

// Klouzavý průměr jen přes souš. Dva průchody vyhladí ostrou hranu
// opravené části, aniž bychom ji ještě jednou snižovali o hloubku vody.
function vyhlad(src,n,r,b,d) {
  function pruchod(a,c,s) {
    for (let i=0;i<n;i++) {
      let j=0,pocet=0,suma=0;
      const o=s===1 ? i*n : i;
      for (let x=0;x<n;x++) {
        while (j<n && j<=x+r) {
          const v=a[o+j*s];
          if (v>0) { pocet++; suma+=v; }
          j++;
        }
        if (x>r) {
          const v=a[o+(x-r-1)*s];
          if (v>0) { pocet--; suma-=v; }
        }
        c[o+x*s]=a[o+x*s]>0 && pocet ? suma/pocet : 0;
      }
    }
  }
  pruchod(src,b,1);
  pruchod(b,d,n);
}

// Dvojí průměrování zbytečně zakulatí i souvislý nástup do kopce.
// Sledujeme dvě sousední poloviny 48m profilu po hlavním směru spádu.
// Pokud mají stejné znaménko a odpovídají jemnějšímu výškopisu,
// zachováme část prvního průchodu. Odlehlý vrchol tuto podmínku nesplní.
function plynulySvah(a,b,i,n,step) {
  const x=b[i+3]-b[i-3], z=b[i+3*n]-b[i-3*n];
  const k=Math.abs(x)>Math.abs(z)?3:3*n;
  if(!(b[i-k]>0 && b[i+k]>0 && a[i-k]>0 && a[i+k]>0)) return 0;
  const d=b[i+k]-b[i-k];
  if(Math.abs(d)<step*.18) return 0;
  const podil=(a[i]-a[i-k])/d;
  const pomer=(a[i+k]-a[i])/d;
  if(pomer<=.72 || pomer>=1.45 || podil<.09 || podil>pomer-.09) return 0;
  return Math.min(1,Math.abs(d)/(step*.6),4*podil,4*(pomer-podil));
}

// Ulice ve svahu vede obvykle po mírnějším příčném profilu než okolní
// parcely. Každý vrchol v dosahu přiblížíme k výšce kolmého průmětu na osu.
// V křižovatkách rozhodne vážený průměr, nezáleží na pořadí kreslení.
function pricnySklon({size:n,step,roads,heights:h,cover},a,b) {
  if (!roads?.length) return;
  const c=(n-1)/2;
  a.fill(0);
  b.fill(0);
  for (const cesta of roads) {
    if (cesta.w<4 || cesta.most || cesta.tunel || cesta.koleje) continue;
    const dosah=Math.min(cesta.w/2,10)+step*1.38;
    const p=cesta.p;
    for (let i=1;i<p.length;i++) {
      const [x,z]=p[i-1], [u,v]=p[i], dx=u-x, dz=v-z, delka2=dx*dx+dz*dz;
      if (delka2<1) continue;
      const i0=Math.max(0,c+Math.ceil((Math.min(x,u)-dosah)/step));
      const i1=Math.min(n-1,c+Math.floor((Math.max(x,u)+dosah)/step));
      const j0=Math.max(0,c+Math.ceil((Math.min(z,v)-dosah)/step));
      const j1=Math.min(n-1,c+Math.floor((Math.max(z,v)+dosah)/step));
      for (let j=j0;j<=j1;j++) for (let k=i0;k<=i1;k++) {
        const index=k+n*j;
        const rx=(k-c)*step-x, rz=(j-c)*step-z;
        const t=(dx*rx+dz*rz)/delka2;
        if (t<0 || t>1 || h[index]<=0 || cover[index]===80) continue;
        const qx=dx*t-rx, qz=dz*t-rz, d2=qx*qx+qz*qz;
        if (d2>=dosah*dosah) continue;
        const l=k+qx/step, m=j+qz/step, X=Math.floor(l), Z=Math.floor(m);
        if (X<0 || Z<0 || X>=n-1 || Z>=n-1) continue;
        const S=X+Z*n, A=h[S], B=h[S+1], C=h[S+n], D=h[S+n+1];
        if (Math.min(A,B,C,D)<=0 || cover[S]===80 || cover[S+1]===80 ||
            cover[S+n]===80 || cover[S+n+1]===80) continue;
        const f=l-X, g=m-Z, vys=(A+(B-A)*f)*(1-g)+(C+(D-C)*f)*g;
        const zelen=cover[index]===10 || cover[index]===20 || cover[index]===30;
        const w=Math.min(1,1.3*(1-d2/(dosah*dosah)))*(zelen && d2>(cesta.w*.5+step*.5)**2?.56:1);
        a[index]+=w*Math.max(-2.2,Math.min(2.2,vys-h[index]));
        b[index]+=w;
      }
    }
  }
  for (let i=0;i<h.length;i++) if (b[i]) a[i]/=Math.max(1,b[i]);
  for (let i=n+1;i<h.length-n-1;i++) {
    if (!b[i] || i%n===0 || i%n===n-1) continue;
    const oprava=a[i]*.48+.115*(a[i-1]+a[i+1]+a[i-n]+a[i+n]);
    // Při snížení okraje vozovky se držíme nad hladinou jako v online.js.
    h[i]=Math.max(Math.min(.32,h[i]),h[i]+oprava);
  }
}

export function terenMesta(data) {
  const {size:n,heights:h,cover,meta,buildings}=data;
  if (!meta || meta.dmr5g || meta.laser || meta.zaloha || !buildings.length || !cover) return;
  const {m,domy}=maskaMesta(data),src=new Float32Array(h);
  // Štít dotažený k výšce z mapy (vrcholy.js) není zbytek střechy.
  if(data.stit) for(let i=0;i<m.length;i++) if(data.stit[i]) m[i]=domy[i]=0;
  const b=new Float32Array(h.length), d=new Float32Array(h.length);
  if(meta.spad) for(let i=0;i<h.length;i++) if(cover[i]===80) src[i]=0;
  odstranStrechy(src,n,domy,b,d,meta.usgs3dep);
  const r=meta.usgs3dep ? 2 : 3;
  vyhlad(src,n,r,b,d);
  vyhlad(d,n,r,b,src);
  for (let i=0;i<h.length;i++) {
    if (!m[i] || h[i]<=0 || src[i]<=0) continue;
    let cil=src[i];
    if(i>3*n && i<h.length-3*n && i%n>=3 && i%n<n-3) {
      const podil=plynulySvah(d,src,i,n,data.step)*(meta.usgs3dep?.82:.55);
      cil+=podil*Math.max(-.72,Math.min(.72,d[i]-cil));
    }
    // Při kvalitním měření necháme probíhat drobnější zvlnění i na
    // úbočí města. Podíl jemného profilu závisí na zástavbě a zdroji.
    const zelen=cover[i]===10 || cover[i]===20 || cover[i]===30;
    const jemnost=(meta.usgs3dep?.44:meta.gem15?.28:.12)+(zelen && meta.gem15?.23:0);
    const okoli=Math.min(1,domy[i]/8);
    const odkryto=Math.min(1,(1-okoli)*.5+jemnost);
    const detail=Math.max(-1.6,Math.min(1.6,h[i]-cil));
    cil+=odkryto*detail*Math.min(1,Math.max(0,2.25-Math.abs(h[i]-cil)*.45));
    // V otevřené krajině nevyhlazujeme vrchol silničního sedla jako
    // městskou čtvrť. Zde stačí odstranit jen drobné nerovnosti,
    // vlastní příčný profil následuje podle osy konkrétní komunikace.
    const uprava=cil-h[i];
    h[i]+=(okoli*uprava+(1-okoli)*Math.max(-2.2,Math.min(2.2,uprava)))*Math.min(1,m[i]/8);
  }
  pricnySklon(data,b,d);
}
