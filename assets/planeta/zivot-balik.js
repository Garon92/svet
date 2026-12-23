// Malý binární balík se sítěmi aut a lidí. Protějškem je tools/planeta_sit.py,
// pořadí a tvar proudů musí být na obou místech stejné.
// Značka ZPB1, délka hlavičky, JSON a za ním jediný blok bajtů.

export function otevriBalik(buffer) {
  const d=new DataView(buffer);
  if(buffer.byteLength<8 || d.getUint32(0)!==0x5a504231) throw new Error('Balík modelů má neznámý formát');
  const n=d.getUint32(4,true);
  if(8+n>buffer.byteLength) throw new Error('Balík modelů není celý');
  const hlava=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,8,n)));
  const data=new Uint8Array(buffer,8+n);
  // Kus dat se popisuje posunem a délkou. Zkrácené stažení se tak pozná hned.
  function kus([od,delka]) {
    if(!(od>=0 && delka>=0 && od+delka<=data.length)) throw new Error('Balík modelů není celý');
    return data.subarray(od,od+delka);
  }
  return {hlava,kus};
}

// Rozdíly sousedních vrcholů po sloupcích: nejdřív dolní, potom horní bajty.
// Znaménko nese nejnižší bit.
export function rozdily(b,n,sloupcu,ven=new Float32Array(n*sloupcu),krok=1) {
  if(b.length!==2*n*sloupcu) throw new Error('Proud vrcholů má jinou délku');
  for(let s=0;s<sloupcu;s++) {
    const dolni=2*n*s, horni=dolni+n;
    let v=0;
    for(let i=0;i<n;i++) {
      const z=b[dolni+i] | b[horni+i]<<8;
      v+=z&1 ? -(z+1)/2 : z/2;
      ven[i*sloupcu+s]=v*krok;
    }
  }
  return ven;
}

// Totéž pro jednobajtové hodnoty, rozdíl se počítá v kruhu 256.
export function rozdily8(b,n,sloupcu,ven=new Uint8Array(n*sloupcu)) {
  if(b.length!==n*sloupcu) throw new Error('Proud bajtů má jinou délku');
  for(let s=0;s<sloupcu;s++) {
    let v=0;
    for(let i=0;i<n;i++) ven[i*sloupcu+s]=v=(v+b[n*s+i])&255;
  }
  return ven;
}

// Trojúhelníky: vzdálenost od nejvyššího dosud použitého vrcholu, nový vrchol je nula.
export function indexy(b,vrcholu) {
  const n=b.length/2, ven=vrcholu>65535 ? new Uint32Array(n) : new Uint16Array(n);
  let vrch=0;
  for(let i=0;i<n;i++) {
    const k=vrch-(b[i] | b[n+i]<<8);
    if(k<0 || k>=vrcholu) throw new Error('Trojúhelník míří mimo síť');
    ven[i]=k;
    if(k===vrch) vrch++;
  }
  return ven;
}

// Normála ze dvou bajtů, průmět na osmistěn.
export function normaly(oct,n,ven=new Float32Array(3*n)) {
  for(let i=0;i<n;i++) {
    let x=(oct[2*i]<<24>>24)/127, y=(oct[2*i+1]<<24>>24)/127;
    const z=1-Math.abs(x)-Math.abs(y);
    if(z<0) {
      const a=x;
      x=(1-Math.abs(y))*(a<0?-1:1);
      y=(1-Math.abs(a))*(y<0?-1:1);
    }
    const d=Math.hypot(x,y,z)||1;
    ven[3*i]=x/d; ven[3*i+1]=y/d; ven[3*i+2]=z/d;
  }
  return ven;
}

// Soubor se stahuje až po přistání a jen jednou za návštěvu. Neúspěch
// nic nerozbije: volající si nechá dosavadní kreslené tvary.
export async function stahniBalik(jmeno,{signal}={}) {
  const url=new URL('../../data/planeta/'+jmeno,import.meta.url);
  url.search=new URL(import.meta.url).search;
  const r=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',priority:'low'});
  if(!r.ok) throw new Error('Balík modelů se nestáhl: '+r.status);
  return otevriBalik(await r.arrayBuffer());
}
