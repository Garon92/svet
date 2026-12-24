import { omez } from './prostor.js?v=d3991962';

// Druhý zdroj družicových snímků. Mozaika EOxCloudless z roku 2016 je měkčí,
// zato letní a bez děr. Zastoupí hlavní snímek při výpadku jeho služby, mimo
// zimu doplní místa, na kterých zachytil sníh, a celý rok prázdná místa ve
// velehorách. © EOX, CC BY 4.0.
const EOX = 'https://tiles.maps.eox.at/map?service=WMS&request=GetMap&version=1.3.0&styles=&format=image/jpeg';
export const MERCATOR = EOX+'&layers=s2cloudless_3857&crs=EPSG:3857';
export const STUPNE = EOX+'&layers=s2cloudless&crs=EPSG:4326';

// Výsledek, nebo nic, když nedorazí včas.
export const doCasu = (slib,ms) => new Promise(ano => {
  const cas = setTimeout(ano,ms);
  slib.then(ano,()=>ano()).finally(()=>clearTimeout(cas));
});
// Výsledek hlavní služby. Když selže nebo se do dané doby neozve, zkusí se
// i záložní. Hlavní snímek je ostřejší, proto má přednost až do konce lhůty.
export async function sZalohou(hlavni,zaloha,cekani,lhuta) {
  const vcas = await doCasu(hlavni,cekani);
  if(vcas) return vcas;
  const druhy = zaloha();
  druhy.catch(()=>{});
  return await doCasu(hlavni,lhuta-cekani) || Promise.any([hlavni,druhy]);
}

// V temných místech má modrý závoj. Násobek a posun složek vyšly z 36 míst po
// celém světě, bílá zůstane bílá.
const ZAVOJ = [[.912,12.6],[.921,6.5],[1.089,-12.3]];
export function slad(rgba,uprava=ZAVOJ,jenZem=false) {
  for(let i=0;i<rgba.length;i+=4) if(rgba[i+3]) {
    let barevna = 1-omez((Math.min(rgba[i],rgba[i+1],rgba[i+2])-170)/65,0,1);
    // Voda má zpravidla přes dvakrát víc modré než červené, zem v oparu a stínu méně.
    if(jenZem) barevna *= 1-omez((rgba[i+2]/Math.max(1,rgba[i])-1.4)/.35,0,1);
    for(let c=0;c<3;c++) { const v = rgba[i+c]; rgba[i+c] = v+(uprava[c][0]*v+uprava[c][1]-v)*barevna; }
  }
}

// Sníh je bílý a ve stínu modravý. Letní snímek má modravou i holou zem pod
// oparem, stín ledovce je na něm světlejší a ledovec na slunci krémový.
// Souš je bílá, nebo nemá modrý nádech.
const jasny = (r,g,b) => Math.min(r,g,b)>150 && b>r-20;
const snih = (r,g,b,stin=190) => jasny(r,g,b) || r+g+b>stin && g>r && b>g*1.04 && b>r*1.18;
const ledovec = (r,g,b) => Math.min(r,g,b)>200 || snih(r,g,b,300);
const sous = (r,g,b) => Math.min(r,g,b)>140 || b<r*1.1;

// Průměrné barvy čtverečků 4 × 4 body, čtvrtá složka je podíl platných bodů.
function zmensi(rgba,strana) {
  const n = strana/4, a = new Float32Array(n*n*4);
  for(let j=0,i=0;j<strana;j++) for(let x=0;x<strana;x++,i+=4) if(rgba[i+3]>=192) {
    const k = 4*((j>>2)*n+(x>>2));
    a[k]+=rgba[i]; a[k+1]+=rgba[i+1]; a[k+2]+=rgba[i+2]; a[k+3]++;
  }
  for(let k=0;k<a.length;k+=4) { const p = a[k+3]||1; a[k]/=p; a[k+1]/=p; a[k+2]/=p; a[k+3]/=16; }
  return a;
}

// Kolik políček snímku je pod sněhem. Podle toho se pozná, jestli má smysl
// stahovat i druhý zdroj.
export function podilSnehu(rgba,strana) {
  const a = zmensi(rgba,strana);
  let n = 0;
  for(let k=0;k<a.length;k+=4) if(a[k+3]>=.5 && snih(a[k],a[k+1],a[k+2])) n++;
  return n/(a.length/4);
}

// Spočte každé políčko z jeho okolí, nejdřív po řadách a pak po sloupcích.
function okolim(pole,r,spoj) {
  const n = Math.sqrt(pole.length), okno = new Float32Array(2*r+1);
  for(const [kx,ky] of [[1,0],[0,1]]) {
    const b = new Float32Array(n*n);
    for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
      for(let i=-r;i<=r;i++) okno[i+r] = pole[omez(y+i*ky,0,n-1)*n+omez(x+i*kx,0,n-1)];
      b[y*n+x] = spoj(okno);
    }
    pole = b;
  }
  return pole;
}
const rozsir = (pole,r) => okolim(pole,r,o=>Math.max(...o));
const rozmaz = pole => okolim(pole,1,o=>(o[0]+o[1]+o[2])/3);

// Políčka s vahou převezme z druhého snímku. Okraj sněhu bývá zašedlý. Plochu
// o dvě políčka rozšíříme a pak rozmažeme, takže zmizí celá i nejmenší skvrna.
function prolni(rgba,druhy,plocha,strana) {
  const n = strana/4, vaha = rozmaz(rozmaz(rozsir(plocha,2)));
  const v = (x,y) => vaha[omez(y,0,n-1)*n+omez(x,0,n-1)];
  for(let y=0,i=0;y<strana;y++) for(let x=0;x<strana;x++,i+=4) {
    const p = (x+.5)/4-.5, q = (y+.5)/4-.5, s = Math.floor(p), r = Math.floor(q), u = p-s, t = q-r;
    let w = (1-t)*((1-u)*v(s,r)+u*v(s+1,r))+t*((1-u)*v(s,r+1)+u*v(s+1,r+1));
    if(!w || druhy[i+3]<192) continue;
    if(rgba[i+3]<192) { if(w<.5) continue; w = 1; }
    for(let c=0;c<3;c++) rgba[i+c] = rgba[i+c]*(1-w)+druhy[i+c]*w;
    rgba[i+3] = 255;
  }
}

// Odstín letního snímku podle souše, kterou mají oba bez sněhu. Doplněná místa
// tak nevystupují z okolí. Vrací násobek a posun složek. Se závojem je letní
// zem o hodně modřejší než tatáž zem na původním snímku, to se stává na severu.
function podleOkoli(a,l,zima,jenZavoj) {
  const okraj = rozsir(zima,1), s = [0,1,2].map(()=>[0,0,0,0]);
  let n = 0;
  for(let k=0;k<zima.length;k++) {
    const z = a.subarray(4*k,4*k+3), t = l.subarray(4*k,4*k+3);
    if(okraj[k] || l[4*k+3]<1 || z[2]>z[0]*1.1 || ledovec(...t)) continue;
    n++;
    s.forEach((v,c)=>{ v[0]+=z[c]; v[1]+=z[c]*z[c]; v[2]+=t[c]; v[3]+=t[c]*t[c]; });
  }
  const modra = i => s[2][i]/Math.max(1,s[0][i],s[1][i]);
  if(n<zima.length*.03 || jenZavoj && modra(2)-modra(0)<.1) return;
  return s.map(([x,xx,y,yy])=>{
    const zisk = omez(Math.sqrt(Math.max(0,xx/n-(x/n)**2)/Math.max(1,yy/n-(y/n)**2)),.7,1.5);
    return [zisk,x/n-zisk*y/n];
  });
}

// Zimní sníh a díry na souši nahradí letním snímkem. Kde je bílý i letní
// snímek, leží ledovec nebo solná pláň a zůstanou. Pod roztátým sněhem je
// země nejméně o třetinu tmavší, bílé střechy a skleníky jsou světlé pořád.
// Vrací, jakou část snímku změnil. Pro pár bílých míst ho nemění a nevrátí nic.
export function doplnLeto(rgba,leto,strana) {
  const a = zmensi(rgba,strana), l = zmensi(leto,strana), pocet = a.length/4;
  const [sneh,diry,mraky,zima] = [0,1,2,3].map(()=>new Float32Array(pocet));
  let snehu = 0, der = 0;
  for(let k=0;k<pocet;k++) {
    const z = a.subarray(4*k,4*k+4), t = l.subarray(4*k,4*k+4), dira = z[3]<.5, bily = snih(z[0],z[1],z[2]);
    zima[k] = +(bily || z[3]<1);
    if(t[3]<.5) continue;
    if(ledovec(t[0],t[1],t[2]) && !dira) { mraky[k] = 1; continue; }
    // Moře bez snímku má hra jednobarevné, čtverec z jiné mozaiky by v něm byl vidět.
    if(dira) der += diry[k] = +sous(t[0],t[1],t[2]);
    else if(bily && !(jasny(z[0],z[1],z[2]) && t[0]+t[1]+t[2]>.65*(z[0]+z[1]+z[2]))) snehu += sneh[k] = 1;
  }
  const malo = snehu<.01*pocet, vse = snehu>.1*pocet;
  if(malo && !der) return snehu ? undefined : 0;
  const okoli = podleOkoli(a,l,zima,vse);
  if(okoli) slad(leto,okoli,vse);
  if(!vse) {
    prolni(rgba,leto,malo ? diry : diry.map((d,k)=>d || sneh[k]),strana);
    return (der+(malo ? 0 : snehu))/pocet;
  }
  // Zasněžené hory převezme z letního snímku celé, stín a sníh pod stromy by
  // v nich jinak zůstaly. Bílé místo, u kterého původní snímek široko daleko
  // žádný sníh nemá, je mrak a zůstane z původního.
  const cely = new Uint8ClampedArray(leto), daleko = rozsir(zima,4);
  prolni(cely,rgba,mraky.map((m,k)=>m && !daleko[k]),strana);
  rgba.set(cely);
  return 1;
}

// Hlavní mozaika měla nejjasnější sníh za mraky a vynechala ho. Na Everestu tak
// chybí přes polovinu snímku, na Mont Blancu pětina. Políčka bez snímku, ve
// kterých mapa pokryvu uvádí souš, mají jedničku, sníh, led a holá zem dvojku.
// Moře bez snímku k nim nepatří.
function diryNaSousi(rgba,strana,{body,n}) {
  const a = zmensi(rgba,strana), w = strana/4, k = n/w, diry = new Uint8Array(w*w);
  for(let i=0;i<diry.length;i++) if(a[4*i+3]<.5) {
    const m = 4*(Math.floor((Math.floor(i/w)+.5)*k)*n+Math.floor((i%w+.5)*k)), [r,g,b] = body.subarray(m,m+3);
    const more = r<13 && Math.abs(g-100)<13 && Math.abs(b-200)<13;
    if(!more && body[m+3]>127 && r+g+b>60) diry[i] = r>165 && Math.abs(r-g)<13 && Math.abs(r-b)<13 ? 2 : 1;
  }
  return {a,diry};
}
export function podilDer(rgba,strana,mapa) {
  return diryNaSousi(rgba,strana,mapa).diry.reduce((s,d)=>s+(d>0),0)/(strana*strana/16);
}
// Prázdná místa vyplní druhým snímkem. V zimě jen ledem a holou skálou, letní
// louka by na zasněžené hoře svítila zeleně. Bílá nad lesem nebo loukou je
// zbytek mraku. Vrací, jakou část snímku doplnil.
export function doplnDiry(rgba,leto,strana,mapa,zima) {
  if(zima) for(let i=0;i<leto.length;i+=4) if(leto[i+1]>leto[i]*1.02 && leto[i+1]>leto[i+2]*1.12) leto[i+3] = 0;
  const {a,diry} = diryNaSousi(rgba,strana,mapa), l = zmensi(leto,strana);
  const plocha = new Float32Array(diry.length), mimo = new Float32Array(diry.length);
  let pocet = 0;
  for(let k=0;k<diry.length;k++) {
    mimo[k] = +(a[4*k+3]<1 || snih(a[4*k],a[4*k+1],a[4*k+2]));
    if(diry[k] && l[4*k+3]>=.5 && (diry[k]>1 || Math.min(l[4*k],l[4*k+1],l[4*k+2])<170)) pocet += plocha[k] = 1;
  }
  if(!pocet) return 0;
  const okoli = podleOkoli(a,l,mimo);
  if(okoli) slad(leto,okoli);
  prolni(rgba,leto,plocha,strana);
  return pocet/diry.length;
}
