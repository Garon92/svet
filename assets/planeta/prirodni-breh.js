import { meze, uvnitr, omez } from './prostor.js?v=9bdad19e';

// Přibližná vzdálenost od nejbližšího mořského uzlu. Dva průchody
// stačí pro celý výřez. U břehu použijeme přesnější vzdálenost od
// obrysu vektorové mapy, jen když jde skutečně o břeh moře.
function vzdalenost({size:n,heights:h,cover,step,breh}){
  const d=new Float32Array(h.length).fill(2000),s=step*Math.SQRT2;
  for(let i=0;i<h.length;i++){
    if(h[i]<=0 && cover[i]===80){d[i]=0;continue;}
    const x=i%n;
    if(x)d[i]=Math.min(d[i],d[i-1]+step);
    if(i>=n)d[i]=Math.min(d[i],d[i-n]+step,x ? d[i-n-1]+s:2000,x<n-1 ? d[i-n+1]+s:2000);
  }
  for(let i=h.length-1;i>=0;i--){
    const x=i%n;
    if(x<n-1)d[i]=Math.min(d[i],d[i+1]+step);
    if(i<h.length-n)d[i]=Math.min(d[i],d[i+n]+step,x ? d[i+n-1]+s:2000,x<n-1 ? d[i+n+1]+s:2000);
  }
  for(let i=0;i<h.length;i++) if(d[i]>0) {
    d[i]=d[i]<2*step && breh?.[i]<=step*1.6 ? Math.max(.25,breh[i]) : d[i]-step*.5;
  }
  return d;
}

function obrysy({size:n,step,areas}) {
  const druh=new Uint8Array(n*n),c=(n-1)/2;
  for(const {kind,p,diry} of areas||[]){
    if(kind!=='beach' && kind!=='rock' && kind!=='sand')continue;
    const {x0,x1,z0,z1}=meze(p);
    const kod=kind==='beach'?1:kind==='sand'?2:3;
    for(let j=Math.max(-c,Math.ceil(z0/step));j<=Math.min(c,z1/step);j++) {
      for(let i=Math.max(-c,Math.ceil(x0/step));i<=Math.min(c,x1/step);i++) {
        const k=(j+c)*n+i+c;
        if(!druh[k] || druh[k]>kod) {
          if(uvnitr(p,i*step,j*step) && !diry?.some(q=>uvnitr(q,i*step,j*step)))druh[k]=kod;
        }
      }
    }
  }
  return druh;
}

function svetlaPuda(rgb) {
  const r=rgb>>16,g=rgb>>8&255,b=rgb&255;
  return r>143 && g>122 && r>g*.98 && g>b*1.07 && b<207 && r-b>21;
}

// Neznámý úzký pás mezi zástavbou a vodou může být jen důsledek
// různého rozlišení vrstev. U nízkého rovného pobřeží zjišťujeme,
// jestli vodní hranu obklopuje souvislá městská dlažba.
function dlazba(k,n,h,cover,mapa) {
  const x=k%n,z=Math.floor(k/n);
  let domy=0,povrch=0,min=Infinity,max=0;
  for(let i=Math.max(0,z-3);i<=Math.min(n-1,z+3);i++)
    for(let j=Math.max(0,x-3);j<=Math.min(n-1,x+3);j++){
      const m=i*n+j;
      if(h[m]<=0 || cover[m]===80)continue;
      if(mapa[m] || cover[m]===101)return false;
      if(cover[m]===50 || cover[m]===102)domy++;
      min=Math.min(min,h[m]);max=Math.max(max,h[m]);
      povrch++;
    }
  return domy>=6 && domy>=.42*povrch && max<10 && max-min<4.8;
}

// Zvlášť modelujeme pláž a obnaženou skálu. Barevný snímek může
// potvrdit světlý písek na holé zemi, nestačí k přebarvení promenády.
export function pripravPobrezi(data,profil) {
  const {size:n,step,waterLevel,cover,heights:h,meta}=data;
  if(!cover || meta?.zaloha || Math.abs(waterLevel)>.3)return;
  let morske=0,okraj=0;
  for(let k=0;k<h.length;k++) if(h[k]<=0 && cover[k]===80) {
    morske++;
    if(k<n || k>=h.length-n || !((k+1)%n) || !(k%n))okraj++;
  }
  if(morske<6 || !meta?.pobrezi && !meta?.ocean && (okraj<5 || morske<.012*h.length))return;
  const d=vzdalenost(data);
  const mapa=data.druhBrehu || obrysy(data);
  const p=new Uint8Array(h.length);
  const mesto=new Uint8Array(h.length);
  for(let k=0;k<h.length;k++) {
    if(d[k]>step*1.7 || h[k]<=0 || h[k]>8.5 || mapa[k]) continue;
    if((!cover[k] || cover[k]===50 || cover[k]===102) && dlazba(k,n,h,cover,mapa)) mesto[k]=1;
  }
  let plaze=0,utesy=0;
  for(let k=n+1;k<h.length-n-1;k++){
    if(k%n===0 || k%n===n-1 || cover[k]===80 || h[k]<=0 || d[k]>190)continue;
    if(mesto[k]) {
      if(!cover[k])cover[k]=50;
      continue;
    }
    const t=cover[k],vyznaceno=mapa[k]===1 || t===101;
    const svah=Math.hypot(h[k+1]-h[k-1],h[k+n]-h[k-n])/(2*step);
    const jasna=svetlaPuda(data.rgb?.[k]);
    const nizka=h[k]<=Math.min(11,4.7+d[k]*.22);
    const pisek=mapa[k]===2 && d[k]<110 && nizka ||
      t===60 && mapa[k]!==3 && d[k]<42 && jasna && nizka && svah<.38;
    if((vyznaceno && h[k]<=Math.max(14,.46*d[k]+3.5)) || pisek) {
      p[k]=1;
      cover[k]=101;
      plaze++;
      continue;
    }
    const skala=mapa[k]===3 || vyznaceno || d[k]<=96 && h[k]>3.5 &&
      (svah>.31 && h[k]>.34*d[k] || d[k]<23 && h[k]>9);
    if(skala && t!==102 && t!==103 && t!==95 && t!==90 && (t!==50 || mapa[k]===3) &&
      (t!==10 || svah>.69 || mapa[k]===3)) {
      p[k]=2;
      cover[k]=60;
      utesy++;
    }
  }
  data.pasBrehu={d,p,mesto};
  if(meta){meta.plaze=plaze;meta.utesy=utesy;}
  if(profil)profil.pobrezi=true;
}

// Jemný sklon směrem k moři, drobné změny podle okolních výšek.
// Oprava končí za mapovanou pláží, útes za ní nesnižujeme. Sousední
// vrcholy za vzdálenějším okrajem mohou patřit promenádě či dunám.
export function upravPlaze({size:n,step,heights:h,hloubky,pasBrehu,cover}) {
  if(!pasBrehu)return;
  const {d,p}=pasBrehu;
  const src=h.slice();
  const okraj=[];
  for(let i=0;i<h.length;i++) if(p[i]===1 && d[i]<96) {
    const x=i%n,z=Math.floor(i/n);
    let s=0,w=0;
    for(let j=Math.max(0,z-2);j<=Math.min(n-1,z+2);j++)for(let k=Math.max(0,x-2);k<=Math.min(n-1,x+2);k++){
      const m=k+n*j;
      if(p[m]!==1)continue;
      const v=1/(1+(k-x)**2+(j-z)**2);
      s+=v*omez(src[m]-.064*d[m],-.53,1.3);
      w+=v;
    }
    const breh=.09+Math.min(3.55,d[i]*.062);
    const doplnek=s/w*Math.min(.43,d[i]/40);
    const sila=omez((96-d[i])/34,0,1);
    h[i]=Math.max(.11,breh+doplnek+(src[i]-breh-doplnek)*(1-sila));
    if(hloubky && d[i]<2*step)hloubky[i]=-h[i];
    if(src[i]-h[i]>.4 && (p[i+1]!==1||p[i-1]!==1||p[i+n]!==1||p[i-n]!==1))okraj.push(i);
  }
  // Model po 15–30 m na úzkých plážích často splývá s úrovní
  // promenády. Část korekce pozvolna dohasne směrem do pevniny.
  for(const i of okraj) {
    const x=i%n,z=Math.floor(i/n);
    for(let j=Math.max(0,z-3);j<=Math.min(n-1,z+3);j++)for(let k=Math.max(0,x-3);k<=Math.min(n-1,x+3);k++){
      const m=k+n*j;
      if(p[m] || d[m]<=d[i] || src[m]<=0 || cover[m]===80 || hloubky?.[m]>0)continue;
      const vzd=Math.hypot(j-z,k-x)*step;
      if(vzd>27 || src[m]>src[i]+.41*vzd+1.5)continue;
      const pokles=Math.min(8,src[i]-h[i])*omez(1-vzd/29,0,1);
      h[m]=Math.min(h[m],Math.max(h[i]+.04*vzd,src[m]-pokles));
    }
  }
}
