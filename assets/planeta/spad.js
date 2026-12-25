import { omez, povrch } from './prostor.js?v=ee586d93';
import { upravBreh } from './brehy.js?v=ee586d93';

// Větší skok hladiny mezi sousedními uzly u vodopádu nespojujeme, v metrech.
const ZLOM = 3.4;

// Jak daleko je uzel u vody od břehu. Vektorová mapa zná skutečnou čáru, u vody z družice
// víme jen, které uzly jsou mokré. Její obrys zaoblíme podle osmi okolních uzlů.
function vzdalenostBrehu({ size:n, cover, step, breh }) {
  return k => {
    if (breh?.[k]<1.5*step) return Math.max(.3,breh[k]);
    const x=k%n, z=(k-x)/n;
    let v=0;
    for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++)
      if (cover[omez(x+i,0,n-1)+n*omez(z+j,0,n-1)]===80) v+=(2-Math.abs(i))*(2-Math.abs(j));
    return step*Math.max(.3,Math.abs(v/8-1));
  };
}

// Jedna výška pro celý výřez by v kopcích zaplavila níže položenou souš.
// Spojíme jen vodní uzly, které spolu sousedí ve vykreslené síti.
// Dvě oddělené nádrže tak mohou být i stovky metrů nad sebou.
export function pripravSpad(data) {
  const { size:n, cover, heights:h, step, breh, utes } = data;
  const hloubky = data.hloubky = new Float32Array(h.length).fill(-.55);
  const more=data.meta?.pobrezi;
  if(more) {
    // Při souběhu necháme základní hladině její původní pobřeží,
    // nábřežní zdi i odraz. Kladné vodní uzly patří samostatné síti.
    upravBreh(data,cover.map((t,i)=>t===80 && h[i]>0?0:t));
    for(let i=0;i<h.length;i++) if(h[i]<=0) hloubky[i]=-h[i];
  }
  const sousedi = [-1, 1, n, -n, n-1, 1-n];
  // Na hraně vodopádu řeka končí a dole začíná jiná hladina.
  const zlom = (k,j,rozdil) => utes && (utes[k] || utes[j]) && rozdil>ZLOM;
  function vedle(k,d) {
    if (k+d<0 || k+d>=h.length || Math.abs((k+d)%n-k%n)>1) return false;
    return cover[k+d] === 80 && h[k+d]>0 && !zlom(k,k+d,Math.abs(h[k]-h[k+d]));
  }
  const uzly = [], hladina = new Float32Array(h.length), dalsi = new Float32Array(h.length);
  for (let i=0; i<h.length; i++) {
    if (cover[i] !== 80 || h[i]<=0 || hloubky[i]>0) continue;
    const od=uzly.length, vysky=[];
    uzly.push(i);
    hloubky[i]=1;
    for (let j=od; j<uzly.length; j++) {
      const k=uzly[j];
      vysky.push(h[k]);
      for (const d of sousedi) if (vedle(k,d) && hloubky[k+d]<0) {
        hloubky[k+d]=1;
        uzly.push(k+d);
      }
    }
    vysky.sort((a,b)=>a-b);
    // Mírné rozdíly hladiny obvykle vznikají interpolací břehů.
    // Velký spád zachováme, aby řeka mohla klesat po svahu.
    const rovina=vysky[Math.floor(vysky.length*.9)]-vysky[Math.floor(vysky.length*.1)]<2.5;
    const median=vysky[Math.floor(vysky.length/2)];
    for (let j=od;j<uzly.length;j++) {
      const k=uzly[j];
      hladina[k]=rovina ? median : h[k];
    }
  }
  // Rozptyl jen ve vodě. Nikdy nedoplníme chybějící spojku přes hráz.
  for (let j=0;j<20;j++) {
    for (const k of uzly) {
      let v=hladina[k]*2, pocet=2;
      let usti=false;
      for (const d of sousedi) {
        if (vedle(k,d)) { v+=hladina[k+d]; pocet++; }
        else if(more && h[k+d]<=0 && Math.abs((k+d)%n-k%n)<=1) usti=true;
      }
      dalsi[k]=v/pocet;
      if(usti) dalsi[k]=.45;
    }
    for (const k of uzly) hladina[k]=dalsi[k];
  }
  const nejvic=k => Math.max(.15,hladina[k]-.2), odCary=vzdalenostBrehu(data);
  for (const k of uzly) {
    hloubky[k]=Math.min(omez((breh?.[k] ?? step)*.16,.22,2.4),nejvic(k));
    h[k]=hladina[k]-hloubky[k];
  }
  // Na vysokém břehu hladinu neohýbáme po skále. Na suché straně
  // protne stěnu v úrovni sousední vody a pak zůstane uvnitř země.
  const sucho = (k,j) => j>=0 && j<h.length && Math.abs(j%n-k%n)<=1 && cover[j]!==80 && !zlom(k,j,hladina[k]-h[j]);
  for (const k of uzly) for (const d of sousedi) {
    const j=k+d;
    if (!sucho(k,j)) continue;
    // Nízký vzorek na břehu by táhl hladinu v posledním trojúhelníku
    // pod úroveň vody. Dosypeme jen první suchý uzel, ne celé údolí.
    h[j]=Math.max(h[j],hladina[k]+omez(odCary(j)*.06,.02,.4));
    hloubky[j]=hladina[k]-h[j];
  }
  // Hladina má terén protnout na mapované čáře, ne v půli cesty mezi uzly, jinak má
  // rybník zuby po osmi metrech. Dno proto klesá stejně strmě, jako stoupá břeh, pod
  // skalní stěnou i desítky metrů.
  for (const k of uzly) {
    let sklon=0, vaha=0;
    for (const d of sousedi) if (sucho(k,k+d)) {
      const r=odCary(k+d);
      sklon+=(h[k+d]-hladina[k])/(r*r);
      vaha+=1/r;
    }
    if (!vaha) continue;
    hloubky[k]=Math.min(omez(odCary(k)*sklon/vaha,.02,40),nejvic(k));
    h[k]=hladina[k]-hloubky[k];
  }
  if(more) for(let k=0;k<h.length;k++) if(h[k]<=0) for(const d of sousedi) {
    const j=k+d;
    if(j>=0 && j<h.length && Math.abs(j%n-k%n)<=1 && cover[j]!==80) hloubky[j]=-h[j];
  }
  delete data.breh;
}

// Výška nad dnem může být záporná u břehů. Nulová průsečnice
// trojúhelníků vody a pevniny platí i pro pohyb hráče.
export function hloubkaVody(data) {
  if (data.hloubky) return povrch({ size:data.size, step:data.step, heights:data.hloubky });
}

// Koruna na snímku často přesahuje nad hladinu, kmen ale roste na břehu. Vrátí nejbližší suché
// místo, uprostřed řeky nic.
export function naBreh(voda, x, z, nejdal = 4) {
  if (!(voda?.(x, z) > .15)) return [x, z];
  for (let r = 1; r <= nejdal; r++) for (let k = 0; k < 8; k++) {
    const u = x + r * Math.cos(k * Math.PI / 4), v = z + r * Math.sin(k * Math.PI / 4);
    if (!(voda(u, v) > .05)) return [u, v];
  }
}

// Síť je pevně spojená s krajinou. Vytvoříme jen mokré trojúhelníky
// a ty, které protíná břeh. Zbytek zakryje povrch terénu.
export function sitToku({ size:n, step, heights:h, hloubky, utes }) {
  const body=[], pole=[], index=new Int32Array(h.length).fill(-1), c=(n-1)/2;
  function vrchol(k) {
    if (index[k]<0) {
      index[k]=body.length/3;
      body.push((k%n-c)*step,h[k]+hloubky[k],(Math.floor(k/n)-c)*step);
    }
    return index[k];
  }
  function plocha(a,b,d) {
    // Svislou stěnu mezi dvěma hladinami zakryje padající voda, ne šikmá řeka.
    if (utes && (utes[a] || utes[b] || utes[d])) {
      const [x,y,z]=[a,b,d].map(k=>h[k]+hloubky[k]);
      if (Math.max(x,y,z)-Math.min(x,y,z)>ZLOM) return;
    }
    if (hloubky[a]>0 && h[a]>0 || hloubky[b]>0 && h[b]>0 || hloubky[d]>0 && h[d]>0)
      pole.push(vrchol(a),vrchol(b),vrchol(d));
  }
  for (let z=0;z<n-1;z++) for (let x=0;x<n-1;x++) {
    const k=x+z*n;
    plocha(k,k+n,k+1);
    plocha(k+1,k+n,k+n+1);
  }
  return { body:new Float32Array(body), pole:new Uint32Array(pole) };
}
