// Od kterého roku je místo zastavěné: World Settlement Footprint Evolution,
// Deutsches Zentrum für Luft- und Raumfahrt (DLR), CC BY 4.0, síť 30 m, 1985–2015.
// Čtvrti vyrostlé po roce 1987 dostanou novější průčelí po celém světě.
// Rok 1985 znamená „tehdy už zastavěné“, o skutečném stáří domu nic neříká.
import { nacti } from './snimky.js?v=569592e4';
import { metry } from './prostor.js?v=569592e4';

const SLUZBA='https://geoservice.dlr.de/eoc/land/wms', N=96, R=1296;
// Barvy legendy služby, první je rok 1985 a poslední 2015.
const barvy=[0xd50000,0xdd2200,0xe54500,0xee6700,0xf68a00,0xffad00,0xecbd00,0xd9cd00,0xc6de00,0xb3ee00,0xa1ff00,0x80f200,0x60e500,
  0x40d800,0x20cb00,0x00be00,0x00b923,0x00b546,0x00b069,0x00ac8c,0x00a8af,0x008ab8,0x006cc1,0x004eca,0x0030d3,0x0012dd,0x190ecd,
  0x3232bd,0x4b07ad,0x64039d,0x7e008e];
export function rokBarvy(r,g,b) {
  let nej=300, rok=0;
  for (let i=0;i<barvy.length;i++) {
    const c=barvy[i], d=(r-(c>>16))**2+(g-(c>>8&255))**2+(b-(c&255))**2;
    if (d<nej) { nej=d; rok=1985+i; }
  }
  return rok;
}

async function body(blob) {
  const o=await createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none'});
  if (o.width!==N || o.height!==N) return;
  const c=new OffscreenCanvas(N,N).getContext('2d',{willReadFrequently:true});
  c.drawImage(o,0,0);
  o.close();
  return c.getImageData(0,0,N,N).data;
}

export async function stariMesta(origin,signal,cti=body) {
  const [lon,lat]=origin;
  if (lat<-59.9 || lat>77.9) return;
  const x=Math.round(lon*250)/250, y=Math.round(lat*250)/250, w=metry(y), a=R/w, b=R/111320;
  const blob=await nacti(SLUZBA+'?'+new URLSearchParams({service:'WMS',version:'1.3.0',request:'GetMap',layers:'WSF_Evolution',
    styles:'wsfevolution',crs:'EPSG:4326',bbox:[y-b,x-a,y+b,x+a].map(v=>v.toFixed(5)).join(','),width:N,height:N,format:'image/png'}),
    signal,90000,'image/png');
  const rgba=await cti(blob);
  if (!rgba) return;
  const roky=new Uint16Array(N*N);
  for (let i=0;i<roky.length;i++) roky[i]=rokBarvy(rgba[4*i],rgba[4*i+1],rgba[4*i+2]);
  const dx=(lon-x)*w, dz=(y-lat)*111320;
  // Dům na rozhraní dvou bodů patří ke staršímu z nich, vyhladí se tím i šum družice.
  const bod=(i,j)=>i<0 || j<0 || i>=N || j>=N ? 0 : roky[j*N+i];
  return { bajty:blob.size, zastaveno(u,v) {
    const i=(u+dx+R)*N/(2*R)-.5, j=(v+dz+R)*N/(2*R)-.5, p=Math.floor(i), q=Math.floor(j);
    const r=[bod(p,q),bod(p+1,q),bod(p,q+1),bod(p+1,q+1)].filter(Boolean);
    return r.length>1 ? Math.min(...r) : 0;
  } };
}
