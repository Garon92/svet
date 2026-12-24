import { generator, meze, vBudove, klicBunky, klicMista } from './prostor.js?v=91dc935f';

// Přívoz zachovává orientaci a střídá směr stejně jako obousměrná
// převozní loď. Plachetnice na volné vodě objíždí celý ověřený oblouk.
export function naTrase(o,t) {
  const {x,z,dx,dz,r,bok,rychlost}=o.draha;
  const a=o.faze+t*rychlost/r;
  const s=Math.sin(a),c=Math.cos(a);
  const u=r*s,v=bok*c;
  o.x=x+dx*u-dz*v;
  o.z=z+dz*u+dx*v;
  if(bok) {
    const d=Math.hypot(r*c,bok*s);
    o.dx=(r*c*dx+bok*s*dz)/d;
    o.dz=(r*c*dz-bok*s*dx)/d;
  }
}

// Z dlouhé linky v mapě použijeme jen souvislý a přibližně přímý
// úsek. Není cílem odhadnout jízdní řád ani skutečné zastávky.
export function vodniLinky(linky,data,zkus,lode,zapis,hustaSit) {
  const osy=[];
  for(const {p} of linky) {
    for(let i=1;i<p.length;i++) {
      const [x,z]=p[i-1];
      let l=Math.hypot(p[i][0]-x,p[i][1]-z);
      if(l<.05) continue;
      const dx=(p[i][0]-x)/l,dz=(p[i][1]-z)/l;
      while(i+1<p.length) {
        const a=p[i+1][0]-x,b=p[i+1][1]-z;
        const d=dx*a+dz*b;
        if(d<=l || Math.abs(dz*a-dx*b)>1.15) break;
        i++;l=d;
      }
      if(l>121) osy.push({x,z,dx,dz,l});
    }
  }
  osy.sort((a,b)=>b.l-a.l);
  let kontrol=0;
  for(const {x,z,dx,dz,l} of osy.slice(0,120)) {
    if(lode.length>=5 || kontrol>1900) break;
    const rng=generator(['linka',klicMista(data,x,z)]);
    const mala=hustaSit ? rng()<.78 : l<440 && rng()<.58;
    const typ=mala?'linkova':'trajekt',meritko=(mala?.92:.72)+rng()*(mala?.14:.23);
    let od=-1,delka=0,stred;
    for(let i=0,n=Math.ceil(l/7);i<=n;i++) {
      const d=l*i/n;
      kontrol++;
      if(!zkus(typ,x+dx*d,z+dz*d,dx,dz,meritko,rng,true)) { od=-1;continue; }
      if(od<0) od=d;
      if(d-od>delka) { delka=d-od;stred=(d+od)*.5; }
    }
    if(delka<94) continue;
    const a=x+dx*stred,b=z+dz*stred;
    if(lode.some(o=>Math.hypot(o.x-a,o.z-b)<330)) continue;
    if(!zkus(typ,a,b,dx,dz,meritko,rng)) continue;
    const o=lode.at(-1),r=delka*.5-5;
    o.draha={x:a,z:b,dx,dz,r,bok:0,rychlost:4.7+1.23*rng()};
    zapis({x:a-dx*(r+o.l),z:b-dz*(r+o.l),dx,dz,l:2*(r+o.l),r:o.w+1.8},a+dx*(r+o.l),b+dz*(r+o.l),35);
  }
}

// Hledání přístupného místa poblíž mapové značky. Na některých
// pobřežích je místo přístaviště pouze bod na souši bez obrysu mola.
export function blizkoVody(x,z,dosah,rng,vyzkousej) {
  const uhel=rng()*Math.PI*2;
  for(let r=0;r<=dosah;r+=r<22?4:8) for(let j=0;j<(r?16:1);j++) {
    const t=uhel+j*Math.PI/8,dx=Math.sin(t),dz=Math.cos(t);
    if(vyzkousej(x+r*dx,z+r*dz,dx,dz)) return true;
  }
  return false;
}

// Linie a plochy bez zakreslených jednotlivých stání. Volnou vodu
// hledáme nejprve uvnitř obrysu a u břehu. Plavební cestu necháváme
// volnou, střed velkého přístavního bazénu neplníme řadami lodí.
export function doplnKotviste(okoli,data,hloubka,zkus,lode) {
  for(const a of okoli) {
    const marina=a.typ==='marina';
    const [x,z]=a.p[0],rng=generator(['kotveni',klicMista(data,x,z)]);
    if(!a.plocha || a.p.length<3) {
      if(lode.some(o=>Math.hypot(o.x-x,o.z-z)<48 && !o.draha)) continue;
      blizkoVody(x,z,96,rng,(u,v,dx,dz)=>{
        const typ=marina ? (rng()<.54?'clun':'pramice'):'pracovni';
        if(!zkus(typ,u,v,-dz,dx,.86+.18*rng(),rng)) return false;
        // U pouhého bodu na pobřeží neznáme směr žádné hrany mola.
        // Menší lodě proto rozptýlíme kolem dvou řad volných úvazů.
        // Vyhneme se řadě stejně velkých jachet u břehu bez nábřeží.
        const typy=marina ? ['pramice','clun','plachetnice','pramice','clun','jachta','rybarska','pramice','plachetnice','clun'] :
          ['pramice','pracovni','rybarska','clun'];
        const n=marina ? 8+Math.floor(3*rng()) : 4;
        const od=Math.floor(rng()*typy.length);
        for(let i=0;i<n;i++) {
          const t=(i%2?1:-1)*Math.ceil((i+1)/2)*(marina ? 6.61 : 11)+1.4*(rng()-.5);
          const tvar=typy[(od+i)%typy.length];
          const d=(tvar==='pramice'||tvar==='clun'?5.2:10)+rng()*8.9;
          const smer=(rng()-.5)*.84+(rng()<.29?Math.PI:0),c=Math.cos(smer),s=Math.sin(smer);
          zkus(tvar,u+dx*d-dz*t,v+dz*d+dx*t,dx*c-dz*s,dz*c+dx*s,.844+.232*rng(),rng);
        }
        return true;
      });
      continue;
    }
    const {x0,x1,z0,z1}=meze(a.p);
    const roztec=marina?13.5:29;
    let pokusy=0,n=0;
    for(let i=Math.max(x0+3,-1160);i<x1 && i<1160 && n<92 && pokusy<3900;i+=roztec)
      for(let j=Math.max(z0+3,-1160);j<z1 && j<1160;j+=roztec) {
        if(++pokusy>3900 || n>=92) break;
        if(rng()>(marina?.81:.61)) continue;
        const u=i+(rng()-.5)*roztec*.45,v=j+(rng()-.5)*roztec*.45;
        if(!(hloubka(u,v)>.19) || !vBudove(a,u,v)) continue;
        let smer,vzd=Infinity;
        for(let k=0;k<12;k++) {
          const t=Math.PI*k/6,dx=Math.sin(t),dz=Math.cos(t);
          for(let d=5;d<=36 && d<vzd;d+=6) if(hloubka(u-dx*d,v-dz*d)<=0) {
            vzd=d;smer=t;break;
          }
        }
        if(!Number.isFinite(smer) || lode.some(o=>(o.x-u)**2+(o.z-v)**2<(marina ? 10 : 22)**2)) continue;
        const t=smer+(rng()-.5)*.24,dx=Math.sin(t),dz=Math.cos(t);
        const f=rng(),typ=marina ? f<.43?'plachetnice':f<.67?'jachta':f<.852?'clun':'pramice' : 'pracovni';
        if(zkus(typ,u,v,-dz,dx,.825+.222*rng(),rng)) n++;
      }
  }
}

// Na moři simulujeme také několik plaveb před obydleným pobřežím.
// Vyžadujeme označenou mořskou vodu, skutečnou souš a zároveň buď
// zástavbu, nebo přístavní činnost. Říční trasy si nedovozujeme.
export function naMori(data,hloubka,zkus,lode,zapis) {
  const {size,step,kod,domy}=data;
  if(!(data.meta?.more || data.meta?.pobrezi || data.meta?.ocean) || !kod?.includes(80)) return;
  const stred=(size-1)/2,vybrane=[],kandidati=[], body=[];
  for(const a of data.pristavy||[]) {
    if(a.typ!=='linka' && a.p?.length) body.push(a.p[0]);
  }
  if(!(domy?.length>=12 || body.length>=2)) return;
  const okoliDomu=new Set();
  for(const d of domy||[]) okoliDomu.add(Math.floor((d.x0+d.x1)/320)*65536+Math.floor((d.z0+d.z1)/320));
  function osidleni(x,z) {
    const k=Math.floor(x/160)*65536+Math.floor(z/160);
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) if(okoliDomu.has(k+i*65536+j)) return true;
    return false;
  }
  // Rozptýlené body u prvního pásu mořské vody. Přednost mají
  // přístaviště, potom pláže. Ostatní řadíme náhodně v celém výřezu.
  const more=i=>kod[i]===80 && data.heights[i]<0;
  for(let k=2*size;k<kod.length-2*size;k++) {
    if(k%size<2 || k%size>=size-2 || kod[k]===80 || !(more(k-2*size) || more(k+2*size) ||
       more(k-2) || more(k+2))) continue;
    const x=(k%size-stred)*step,z=(Math.floor(k/size)-stred)*step;
    if(Math.max(Math.abs(x),Math.abs(z))>1060) continue;
    const pristav=body.some(([u,v])=>(x-u)**2+(z-v)**2<154**2);
    const plaz=kod[k]===101 || kod[k-2]===101 || kod[k+2]===101 || kod[k-2*size]===101 || kod[k+2*size]===101;
    if(!pristav && !osidleni(x,z)) continue;
    const rng=generator(['pobrezi',klicBunky(data,x,z,step)]);
    kandidati.push({x,z,rng,pristav,plaz,cena:rng()*(pristav?.81:plaz?1:1.75)});
  }
  kandidati.sort((a,b)=>a.cena-b.cena);
  let pokusy=0;
  for(const {x,z,rng,pristav,plaz} of kandidati) {
    if(pokusy>=120 || vybrane.length>=11) break;
    let nx=0,nz=0;
    for(let i=0;i<16;i++) {
      const a=i*Math.PI/8,dx=Math.cos(a),dz=Math.sin(a);
      if(hloubka(x+dx*29,z+dz*29)>.31) {nx+=dx;nz+=dz;}
    }
    const l=Math.hypot(nx,nz);
    if(l<2.8) continue;
    const dx=nz/l,dz=-nx/l;
    const od=pristav?68+112*rng():106+128*rng(),u=x-dz*od,v=z+dx*od;
    if(vybrane.some(o=>Math.hypot(o.x-u,o.z-v)<(pristav?241:357))) continue;
    const r=(pristav?51:83)+(pristav?43:68)*rng(),bok=(pristav?13:19)+16*rng();
    const meritko=.863+.218*rng(),f=rng();
    const typ=f<(plaz?.78:pristav?.13:.32) ? 'plavba' : f<.67 ? 'rybarska':'motorak';
    let volno=true;
    pokusy++;
    const draha={x:u,z:v,dx,dz,r,bok,rychlost:(typ==='motorak'?4.12:2.31)+rng()*1.42};
    const kandidat={faze:0,draha};
    // Kontrolujeme i boky a oba konce lodi. Prostor trasy poté
    // rezervujeme v témže indexu jako mola, mosty a kotvící lodě.
    for(let j=0;j<208;j++) {
      kandidat.faze=j*Math.PI/104;
      naTrase(kandidat,0);
      if(!zkus(typ,kandidat.x,kandidat.z,kandidat.dx,kandidat.dz,meritko,rng,true)) { volno=false;break; }
      if(j%4===0) {
        // Po obou stranách musí zůstat otevřená voda. Držíme dráhu
        // v odstupu od pláže i na straně oblouku bližší plavcům.
        const mez=plaz ? 25 : 11;
        const a=kandidat.x,b=kandidat.z,c=mez*kandidat.dx,d=mez*kandidat.dz;
        if(hloubka(a-d,b+c)<.18 || hloubka(a+d,b-c)<.18) { volno=false;break; }
      }
    }
    if(!volno || !zkus(typ,u,v,dx,dz,meritko,rng)) continue;
    const o=lode.at(-1);
    o.draha=draha;
    vybrane.push(o);
    zapis({x:u-dx*(r+o.l),z:v-dz*(r+o.l),dx,dz,l:2*(r+o.l),r:bok+o.w},u+dx*(r+o.l),v+dz*(r+o.l),35);
  }
}
