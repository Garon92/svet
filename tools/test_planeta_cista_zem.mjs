// Čistá zem: směr slunce na fotce, zesvětlení stínů, místa pod nakloněnými střechami a doplnění
// barvy. Fotka i město jsou umělé, správný výsledek tedy známe v každém bodě.
import test from 'node:test';
import assert from './tvrzeni.mjs';
import { cistaZem, dopln, lesniPuda, naklonDomu, podKorunami, polohaSlunce, rozsir, slunceFotky, stropStinu } from '../assets/planeta/cista-zem.js';
import { okrajVyrezu, okno, dlazdice, sladOdstin, zpetOdstin, linearni, obrazovkove } from '../assets/planeta/letecky-mapa.js';
import { vyskovaMapa } from '../assets/planeta/vyskova-mapa.js';
import { generator, uvnitr } from '../assets/planeta/prostor.js';

const n=1024, krok=1.5, size=321, step=8, RAD=Math.PI/180;
const rovina={size,step,heights:new Float32Array(size*size).fill(100)};
const obdelnik=(x,z,a,b,uhel=0)=>[[-a,-b],[a,-b],[a,b],[-a,b]].map(([u,v])=>[x+u*Math.cos(uhel)-v*Math.sin(uhel),z+u*Math.sin(uhel)+v*Math.cos(uhel)]);
const dum=(p,vyska,dalsi={})=>({p,vyska,y:100+vyska,x0:Math.min(...p.map(q=>q[0])),x1:Math.max(...p.map(q=>q[0])),z0:Math.min(...p.map(q=>q[1])),z1:Math.max(...p.map(q=>q[1])),...dalsi});
const poradi=(x,z)=>Math.floor(x/krok+n/2)+n*Math.floor(z/krok+n/2);
const stredy=k=>[(k%n+.5-n/2)*krok,(Math.floor(k/n)+.5-n/2)*krok];
// Projde body snímku, jejichž střed leží v mnohoúhelníku posunutém o (u,v).
function body(p,u,v,f){
  const q=p.map(([x,z])=>[x+u,z+v]), x0=Math.min(...q.map(a=>a[0])), x1=Math.max(...q.map(a=>a[0])), z0=Math.min(...q.map(a=>a[1])), z1=Math.max(...q.map(a=>a[1]));
  for(let j=Math.max(0,Math.floor(z0/krok+n/2)-1);j<=Math.min(n-1,z1/krok+n/2+1);j++) for(let i=Math.max(0,Math.floor(x0/krok+n/2)-1);i<=Math.min(n-1,x1/krok+n/2+1);i++)
    if(uvnitr(q,(i+.5-n/2)*krok,(j+.5-n/2)*krok)) f(i+j*n);
}
// Město: domy v mřížce, slunce ve výšce „el“ a směru „az“, střechy ujeté o „naklon“ na metr výšky.
function mesto({az=150,el=40,naklon=[0,0],podil=.3,seme='mesto',pocet=11,vyska=[7,18],jenNaFotce=[],bezStinu=false}={}){
  const g=generator([seme]), domy=[], zem=new Uint8Array(3*n*n), rgba=new Uint8ClampedArray(4*n*n), stin=new Uint8Array(n*n), strecha=new Uint8Array(n*n);
  for(let j=0;j<pocet;j++) for(let i=0;i<pocet;i++) domy.push(dum(obdelnik((i-(pocet-1)/2)*62+g()*14,(j-(pocet-1)/2)*62+g()*14,9+g()*8,7+g()*7,g()*1.5),vyska[0]+g()*(vyska[1]-vyska[0]),{naklon}));
  // Trávník, asfalt a hlína po větších plochách, v každé drobná kresba.
  for(let k=0;k<n*n;k++){ const [x,z]=stredy(k), druh=((Math.floor(x/90)+3*Math.floor(z/70))%3+3)%3, sum=.94+.12*((k*7919)%101)/101; for(let c=0;c<3;c++) zem[3*k+c]=[[112,113,116],[92,112,66],[150,128,104]][druh][c]*sum; }
  const [dx,dz]=[-Math.sin(az*RAD),Math.cos(az*RAD)];
  for(const d of [...domy,...jenNaFotce]) if(!bezStinu) for(let s=0,delka=d.vyska/Math.tan(el*RAD);s<=delka;s+=.7) body(d.p,dx*s,dz*s,k=>{stin[k]=1;});
  for(const d of [...domy,...jenNaFotce]) for(let s=0;s<=1;s+=.04) body(d.p,naklon[0]*d.vyska*s,naklon[1]*d.vyska*s,k=>{strecha[k]=1;});
  for(let k=0;k<n*n;k++){ rgba[4*k+3]=255; for(let c=0;c<3;c++) rgba[4*k+c]=strecha[k] ? [196,84,62][c] : stin[k] ? obrazovkove(linearni[zem[3*k+c]]*podil*[.86,.98,1.3][c]) : zem[3*k+c]; }
  const pudorys=new Uint8Array(n*n); for(const d of domy) body(d.p,0,0,k=>{pudorys[k]=1;});
  return {domy,zem,rgba,stin,strecha,pudorys,obraz:{rgba,n,krok,dx:0,dz:0},mapa:vyskovaMapa(domy,rovina)};
}
const jas=(d,o)=>.2126*linearni[d[o]|0]+.7152*linearni[d[o+1]|0]+.0722*linearni[d[o+2]|0];
const bunka=(x,z)=>Math.floor(x/3+256)+512*Math.floor(z/3+256);
const rozdilUhlu=(a,b)=>Math.abs((a-b+540)%360-180);

test('Strop stínu odpovídá paprsku ke slunci ze všech stran',()=>{
  const m=128, V=new Float32Array(m*m), domy=[[40,50,12,9,20],[80,70,7,14,33],[66,24,10,6,9],[24,96,8,8,14]];
  for(const [x,z,a,b,h] of domy) for(let j=z-b;j<=z+b;j++) for(let i=x-a;i<=x+a;i++) V[i+j*m]=h;
  let bodu=0, spatne=0, stinu=0;
  for(const uhel of [8,37,45,71,90,128,180,214,270,301,359]) for(const el of [25,48]){
    const sx=Math.sin(uhel*RAD), sz=-Math.cos(uhel*RAD), sklon=Math.tan(el*RAD), S=stropStinu(V,m,1.5,sx,sz,sklon);
    for(let j=3;j<m-3;j+=3) for(let i=3;i<m-3;i+=3){
      if(V[i+j*m]) continue;
      let vidi=true, blizko=false;
      for(let s=.5;s<60;s+=.25){ const x=i+sx*s, z=j+sz*s, y=s*1.5*sklon; for(const [cx,cz,a,b,h] of domy){ const u=Math.max(Math.abs(x-cx)-a-.5,Math.abs(z-cz)-b-.5), v=h-y; if(u<0 && v>0) vidi=false; if(Math.abs(u)<1.1 && v>-1.6 || u<1.1 && Math.abs(v)<1.6) blizko=true; } }
      // U hrany stínu rozhoduje zaokrouhlení, stejně tak těsně vedle zdi.
      if(blizko && (S[i+j*m]>.3)!==!vidi) continue;
      bodu++; if(!vidi) stinu++;
      if((S[i+j*m]>.3)===vidi) spatne++;
    }
  }
  assert(bodu>25000 && stinu>2500,`Málo bodů: ${bodu}, ve stínu ${stinu}.`);
  assert.equal(spatne,0,`${spatne} z ${bodu} bodů má stín jinde než paprsek.`);
});

test('Slunce se hledá jen tam, kde v dané šířce může stát',()=>{
  const st=([a,v])=>[(a/RAD+360)%360,v/RAD];
  let [a,v]=st(polohaSlunce(50,23.4,0)); assert(rozdilUhlu(a,180)<.1 && Math.abs(v-63.4)<.1);
  [a,v]=st(polohaSlunce(-34,-23.4,0)); assert(rozdilUhlu(a,0)<.1 && Math.abs(v-79.4)<.1);
  [a,v]=st(polohaSlunce(0,0,-45)); assert(rozdilUhlu(a,90)<.1 && Math.abs(v-45)<.1);
  [a,v]=st(polohaSlunce(50,0,-30)); assert(a>110 && a<160 && v>30 && v<37,'Dopoledne stojí slunce na jihovýchodě.');
});

test('Z tmavých míst vedle domů se pozná, odkud ten den svítilo slunce',()=>{
  for(const [sirka,dekl,hod,naklon] of [[50,10,-20,[0,0]],[50,-12,8,[.12,.05]],[-34,-15,-28,[-.1,.08]],[14,-20,-15,[0,.15]],[60,20,-38,[.05,-.1]]]){
    const [a,v]=polohaSlunce(sirka,dekl,hod), az=(a/RAD+360)%360, el=v/RAD, m=mesto({az,el,naklon,seme:'slunce'+sirka+dekl}), r=cistaZem(m.domy,m.obraz,m.mapa,sirka);
    assert(r.zprava.shoda>.25,`${sirka}°: shoda jen ${r.zprava.shoda}.`);
    assert(rozdilUhlu(r.zprava.azimut,az)<6 && Math.abs(r.zprava.vyska-el)<8,`${sirka}°: slunce ${r.zprava.azimut}/${r.zprava.vyska} místo ${az.toFixed(0)}/${el.toFixed(0)}.`);
    assert(Math.abs(r.zprava.stin-.3)<.15,`Stín má ${r.zprava.stin} světla.`);
  }
});

test('Stín zmizí, kresba zůstane a na zemi není ani kus střechy',()=>{
  const [a,v]=polohaSlunce(50,10,-20), m=mesto({az:a/RAD,el:v/RAD,naklon:[.1,-.06],vyska:[16,30]}), r=cistaZem(m.domy,m.obraz,m.mapa,50), {body:c}=r;
  assert.deepEqual([r.n,r.krok,c.length],[512,3,8*512*512]);
  let stinu=0, tmavych=0, cervenych=0, volnych=0, kryti=0, krytiStinu=0, strech=0, bezKryti=0, chyba=0;
  const barva=[0,0,0], vzor=[0,0,0];
  for(let j=2;j<510;j++) for(let i=2;i<510;i++){
    const o=4*(i+j*512), ctyri=[0,1,n,n+1].map(q=>2*i+2*j*n+q), okolo=[-2,-1,0,1,2,3].flatMap(y=>[-2,-1,0,1,2,3].map(x=>2*i+x+(2*j+y)*n));
    if(ctyri.every(k=>m.pudorys[k])) continue;
    const cervena=c[o]-c[o+1]>45;
    if(ctyri.every(k=>m.strecha[k])){ strech++; if(c[o+3]>0) bezKryti++; if(cervena) cervenych++; continue; }
    if(okolo.some(k=>m.strecha[k])) continue;
    const prava=[0,1,2].map(q=>ctyri.reduce((s,k)=>s+m.zem[3*k+q],0)/4), pomer=jas(c,o)/jas(prava,0);
    if(cervena) cervenych++;
    if(okolo.every(k=>m.stin[k])){ stinu++; if(pomer<.6) tmavych++; chyba+=Math.abs(Math.log(pomer)); if(Math.abs(c[o+3]/247-.31)>.12) krytiStinu++; for(let q=0;q<3;q++){ barva[q]+=c[o+q]; vzor[q]+=prava[q]; } }
    else if(okolo.every(k=>!m.stin[k])){ volnych++; if(c[o+3]<235 || Math.abs(pomer-1)>.03) kryti++; }
  }
  assert(stinu>2000 && volnych>90000 && strech>900,`Scéna je moc malá: ${stinu}, ${volnych}, ${strech}.`);
  assert(tmavych/stinu<.02,`Tmavá zůstala ${(tmavych/stinu*100).toFixed(1)} % zastíněné země.`);
  assert(chyba/stinu<.17,`Zesvětlený stín se od pravé barvy liší v průměru o ${(chyba/stinu*100).toFixed(0)} %.`);
  assert(kryti/volnych<.01 && krytiStinu/stinu<.1,`Krytí nesedí na ${kryti} osvětlených a ${krytiStinu} zastíněných místech.`);
  // Stín od oblohy modrá, na slunci by tam ta modrá nebyla.
  for(const q of [0,2]) assert(Math.abs(barva[q]/barva[1]/(vzor[q]/vzor[1])-1)<.033,`Zesvětlený stín má jiný odstín: ${barva.map(b=>Math.round(b/stinu))} místo ${vzor.map(b=>Math.round(b/stinu))}.`);
  assert(cervenych/strech<.01 && bezKryti/strech<.02,`Barvu střechy má ${cervenych} míst, bez krytí je ${bezKryti} z ${strech}.`);
});

test('Pod osamělým stromem pokračuje okolní zem, v souvislém lese leží lesní půda',()=>{
  const m=128, N=m*m, B=new Float32Array(3*N), W=new Float32Array(N).fill(1), puda=[114,95,74];
  for(let k=0;k<N;k++) B.set([92,112,66],3*k);
  // Vlevo les široký sto metrů, vpravo jediná koruna na louce. Fotka v nich ukazuje tmavé listí.
  const koruna=(x,z)=>x<-60 && Math.abs(z)<150 ? 18 : Math.hypot(x-90,z)<5 ? 9 : 0;
  for(let j=0,k=0;j<m;j++) for(let i=0;i<m;i++,k++) if(koruna((i+.5-m/2)*3,(j+.5-m/2)*3)) B.set([24,38,18],3*k);
  const r=podKorunami({n:m,krok:3,B,W},{dx:0,dz:0},koruna,puda), v=(x,z)=>[...r.slice(4*(Math.floor(x/3+m/2)+m*Math.floor(z/3+m/2)),4*(Math.floor(x/3+m/2)+m*Math.floor(z/3+m/2))+4)];
  const blizko=(a,b)=>a.every((q,c)=>Math.abs(q-b[c])<=3);
  assert(blizko(v(-140,0).slice(0,3),puda),`V lese ${v(-140,0)}.`);
  assert(blizko(v(90,0).slice(0,3),[92,112,66]),`Pod stromem ${v(90,0)}.`);
  assert.deepEqual([v(-140,0)[3],v(90,0)[3],v(30,0)[3]],[255,255,0]);
  // Bez korun se nic nemění, jen zbyde místo v textuře.
  assert(podKorunami({n:m,krok:3,B,W},{dx:0,dz:0},()=>0,puda).every(q=>q===0));
});

test('Lesní půda se liší podle kraje a stromů',()=>{
  const listi=lesniPuda({pas:'mirne',stromy:['listnac','buk']}), jehlici=lesniPuda({pas:'mirne',stromy:['smrk','borovice']}), sucho=lesniPuda({pas:'sucho'}), prales=lesniPuda({pas:'tropy',prales:true});
  const jasna=([r,g,b])=>.3*r+.6*g+.1*b;
  assert(jasna(prales)<jasna(jehlici) && jasna(jehlici)<jasna(listi) && jasna(listi)<jasna(sucho));
  // Žádná není zelená, tráva pod hustými korunami neroste.
  for(const p of [listi,jehlici,sucho,prales,lesniPuda()]) assert(p[0]>p[1] && p[1]>p[2],p.join());
});

test('Bez slunce na fotce se zem nezesvětluje',()=>{
  const m=mesto({bezStinu:true,naklon:[.15,0]}), g=generator(['skvrny']);
  // Tmavé plochy jinde než u zdí, kam by stíny padly: směr slunce z nich poznat nejde.
  for(let q=0;q<260;q++) body(obdelnik(g()*1400-700,g()*1400-700,5+g()*6,4+g()*5,g()*3),0,0,k=>{ if(!m.strecha[k]) m.rgba.set([44,44,47],4*k); });
  const r=cistaZem(m.domy,m.obraz,m.mapa,50);
  assert(r.zprava.shoda<.07,`Náhodné skvrny se tváří jako stíny, shoda ${r.zprava.shoda}.`);
  assert.equal(r.zprava.stin,null);
  const kryti=new Set(); for(let k=3;k<r.body.length/2;k+=4) kryti.add(r.body[k]);
  assert.deepEqual([...kryti].sort((a,b)=>a-b),[0,247]);
  assert.equal(cistaZem([],m.obraz,vyskovaMapa([],rovina),50).zprava,null);
});

test('Stín domu, který v mapě chybí, zesvětlí, tmavou korunu nechá',()=>{
  const [a,v]=polohaSlunce(50,5,-10), mapa=mesto().domy, vedle=(d,x,z)=>[(d.x0+d.x1)/2+x,(d.z0+d.z1)/2+z];
  // Domy na fotce stojí asi deset metrů od domů, které zná i mapa.
  const chybi=[[mapa[38],-32,4],[mapa[60],31,-3],[mapa[84],3,33],[mapa[27],30,6],[mapa[92],-27,-14]].map(([d,x,z],i)=>dum(obdelnik(...vedle(d,x,z),8,6,i),12)), m=mesto({az:a/RAD,el:v/RAD,jenNaFotce:chybi});
  // Koruna stromu: stejně tmavá jako stín, ale zelená.
  const koruna=obdelnik(-31,-31,5,5); body(koruna,0,0,k=>{ m.rgba.set([26,48,20],4*k); });
  const r=cistaZem(m.domy,m.obraz,m.mapa,50), d=[-Math.sin(a),Math.cos(a)];
  let bodu=0, svetlych=0;
  for(const c of chybi){
    const s=[(c.x0+c.x1)/2+d[0]*12.5,(c.z0+c.z1)/2+d[1]*12.5], k=poradi(...s);
    assert(m.stin[k] && !m.strecha[k],'Bod není ve stínu.');
    // Tmavá zeleň může být koruna stromu, stín na trávníku proto zůstává.
    if(m.zem[3*k+1]>m.zem[3*k]+8) continue;
    bodu++;
    if(jas(r.body,4*bunka(...s))>.6*jas(m.zem,3*k)) svetlych++;
  }
  // Vedle světlejší plochy stačí stínu o něco víc světla a do meze se nevejde.
  assert(bodu>3 && svetlych>=bodu-1,`Zesvětlily se ${svetlych} stíny z ${bodu}.`);
  const o=4*bunka(-31,-31); assert(r.body[o+1]<62 && r.body[o+3]>235,`Koruna se zesvětlila na ${r.body.slice(o,o+4)}.`);
});

test('Místo bez snímku i voda zůstanou poznat a do barvy země nemluví',()=>{
  const m=mesto({naklon:[.1,.1]});
  for(let k=0;k<n*n;k++){ const [x,z]=stredy(k); if(x>600) m.rgba.fill(0,4*k,4*k+4); else if(z<-590) m.rgba.set([12,40,190],4*k); }
  // Dům těsně u vody: jeho okolí se smí dobarvit jen ze břehu.
  m.domy.push(dum(obdelnik(0,-582,12,6),9,{naklon:[0,.3]}));
  const r=cistaZem(m.domy,m.obraz,vyskovaMapa(m.domy,rovina),50,(x,z)=>z<-588 ? 2 : -1), kryti=(x,z)=>r.body[4*bunka(x,z)+3];
  assert.deepEqual([kryti(700,0),kryti(700,-700),kryti(612,300)],[255,255,255]);
  assert(kryti(590,0)<255,'Snímek tu ještě je.');
  assert.equal(kryti(0,-582),0);
  for(let x=-10;x<=10;x+=4){ const o=4*bunka(x,-582); assert(r.body[o+2]<r.body[o]+40,`Pod dům se dostala barva vody ${r.body.slice(o,o+3)}.`); }
});

test('Náklon střechy zakryje celou cestu od půdorysu, dvůr zůstane volný',()=>{
  const g=generator(['naklon']), obraz={n:512,krok:1.5,dx:12.3,dz:-7.7};
  const domy=[dum(obdelnik(-60,20,20,12,.4),18,{naklon:[.3,-.2]}),dum(obdelnik(90,-80,8,6,1.1),120,{naklon:[-.25,.4]}),dum(obdelnik(60,110,34,28,.2),11,{naklon:[.1,.1],diry:[obdelnik(60,110,18,14,.2)]}),dum(obdelnik(-150,-140,9,9),10),dum(obdelnik(2,-190,9,9),10,{podchod:true}),dum(obdelnik(380,370,30,30),20,{naklon:[.2,.2]})];
  const M=naklonDomu(domy,obraz); let spatne=0, uvnitrek=0;
  for(let q=0;q<30000;q++){
    // Zkoušíme jen v okolí domů, jinde je všude prázdno.
    const d=domy[q%6], i=Math.floor((d.x0+g()*(d.x1-d.x0+20)-10+(d.naklon?.[0]||0)*d.vyska*g()+12.3)/1.5+256), j=Math.floor((d.z0+g()*(d.z1-d.z0+20)-10+(d.naklon?.[1]||0)*d.vyska*g()-7.7)/1.5+256);
    if(Math.min(i,j)<0 || Math.max(i,j)>511) continue;
    const x=(i+.5-256)*1.5-12.3, z=(j+.5-256)*1.5+7.7;
    const kryje=f=>domy.some(d=>!d.podchod && Array.from({length:81},(_,s)=>s/80).some(s=>f(d,x-s*(d.naklon?.[0]||0)*d.vyska,z-s*(d.naklon?.[1]||0)*d.vyska)));
    const je=kryje((d,a,b)=>uvnitr(d.p,a,b) && !d.diry?.some(p=>uvnitr(p,a,b)));
    if(je) uvnitrek++;
    // Mezi dvěma posunutými půdorysy smí chybět nebo přebývat nanejvýš půl bodu.
    if(je!==!!M[i+j*512] && (je ? [[-.8,0],[.8,0],[0,-.8],[0,.8]].every(([a,b])=>domy.some(d=>!d.podchod && uvnitr(d.p,x+a,z+b))) : !kryje((d,a,b)=>[[-.9,-.9],[.9,-.9],[.9,.9],[-.9,.9],[0,0]].some(([u,v])=>uvnitr(d.p,a+u,b+v) && !d.diry?.some(p=>uvnitr(p,a+u,b+v)))))) spatne++;
  }
  assert(uvnitrek>7000 && !spatne,`${spatne} bodů z ${uvnitrek} je jinak.`);
  const vBode=(x,z)=>M[Math.floor((x+12.3)/1.5+256)+512*Math.floor((z-7.7)/1.5+256)];
  assert.deepEqual([vBode(60,110),vBode(2,-190),vBode(-60,20),vBode(90-15,-80+24)],[0,0,1,1]);
});

test('Rozšíření masky sahá stejně daleko do všech stran',()=>{
  const g=generator(['maska']), m=90, M=new Uint8Array(m*m); for(let k=0;k<40;k++) M[Math.floor(g()*m*m)]=1; M[0]=M[m-1]=M[m*m-1]=1;
  for(const r of [1,2,7]){ const R=rozsir(M,m,r); for(let j=0;j<m;j++) for(let i=0;i<m;i++){ let je=0; for(let b=Math.max(0,j-r);b<=Math.min(m-1,j+r);b++) for(let a=Math.max(0,i-r);a<=Math.min(m-1,i+r);a++) je|=M[a+b*m]; if(je!==R[i+j*m]) assert(false,`r ${r}: bod ${i},${j} má ${R[i+j*m]}.`); } }
});

test('Doplněná barva vychází z nejbližšího okolí a známá místa nemění',()=>{
  const m=128, B=new Float32Array(3*m*m), W=new Float32Array(m*m);
  for(let j=0;j<m;j++) for(let i=0;i<m;i++){ const k=i+j*m; if(Math.hypot(i-64,j-64)<18) continue; W[k]=1; B.set(i<64 ? [200,40,20] : [20,60,180],3*k); }
  const D=dopln(B,W,m), v=(i,j)=>[...D.slice(3*(i+j*m),3*(i+j*m)+3)];
  assert.deepEqual([v(5,5),v(120,90)],[[200,40,20],[20,60,180]]);
  assert(v(50,64)[0]>150 && v(78,64)[2]>140,`Okraje díry: ${v(50,64)} a ${v(78,64)}.`);
  for(let k=0;k<m*m;k++) if(!(D[3*k]>=19.9 && D[3*k]<=200.1)) assert(false,`Bod ${k} má ${D[3*k]}.`);
  // Hladký průměr okolí nezná jednotlivé body.
  const S=new Float32Array(3*m*m), J=new Float32Array(m*m).fill(1); for(let k=0;k<m*m;k++) S.fill((k+(k/m|0))%2 ? 90 : 110,3*k,3*k+3);
  const H=dopln(S,J,m,3); for(let k=0;k<m*m;k++) if(Math.abs(H[3*k]-100)>.01) assert(false,`Průměr v ${k} je ${H[3*k]}.`);
  assert(Math.abs(dopln(B,new Float32Array(m*m),m)[5])<1e-9,'Bez jediného známého místa zůstane nula.');
});

test('Barva se vrátí v odstínu, jaký má snímek od vydavatele',()=>{
  const m=mesto({naklon:[.1,0]}), puvodni=m.rgba.slice(), odstiny=sladOdstin(m.rgba,[1.15,.92,1.04],[1.1,.9,1.2]), zpet=zpetOdstin(odstiny);
  for(let i=6;i<215;i++) for(let c=0;c<3;c++) assert(Math.abs(zpet[c][odstiny[c][i]]-i)<=1,`${i} se vrátí jako ${zpet[c][odstiny[c][i]]}.`);
  const r=cistaZem(m.domy,{...m.obraz,odstiny},m.mapa,50); let nej=0, bodu=0;
  for(let q=0;q<4000;q++){ const i=20+(q*37)%470, j=20+(q*61)%470, k=2*i+2*j*n; if(r.body[4*(i+j*512)+3]<240 || [0,1,n,n+1].some(d=>m.strecha[k+d] || m.stin[k+d])) continue; bodu++;
    for(let c=0;c<3;c++) nej=Math.max(nej,Math.abs(r.body[4*(i+j*512)+c]-[0,1,n,n+1].reduce((s,d)=>s+puvodni[4*(k+d)+c],0)/4)); }
  assert(bodu>2500 && nej<3,`Odstín se liší až o ${nej.toFixed(1)}.`);
});

test('Hrubší dlaždice doplní výřez až do rohů i daleko od rovníku',()=>{
  const pul=768, prah=2*Math.PI*6378137; let doplnenych=0;
  for(const sirka of [0,14,30,41,50,56,60.4,61,68,-34,-54.8]) for(const [z,m] of [[17,6],[16,4]]) for(let q=0;q<9;q++){
    const stred=[14.4+q*.00061,sirka+q*.00037], bod=[stred[0]+(q%3-1)*.004,stred[1]+(Math.floor(q/3)-1)*.002], roh=okno(dlazdice(bod,z),m,2,null), kraj=okrajVyrezu(stred,z,roh,m,pul), metru=prah*Math.cos(stred[1]*RAD);
    const [cx,cy]=dlazdice(stred,z), pr=pul/(metru/2**z);
    for(let j=0;j<=24;j++) for(let i=0;i<=24;i++){ const x=cx+(i/12-1)*pr*.955, y=cy+(j/12-1)*pr*.955, vBloku=x>=roh[0] && y>=roh[1] && x<roh[0]+m && y<roh[1]+m;
      if(!vBloku && !kraj.some(([a,b,u])=>{ const k=2**(z-u); return x>=a*k && x<(a+1)*k && y>=b*k && y<(b+1)*k; })) assert(false,`${sirka}° úroveň ${z}: chybí ${i},${j}.`); }
    for(const [a,b,u] of kraj){ const k=2**(z-u); assert(u<z && metru/2**u>=240 && (u===z-1 || metru/2**(u+1)<240),`Dlaždice úrovně ${u} je moc malá nebo moc hrubá.`); assert(a*k<roh[0] || b*k<roh[1] || (a+1)*k>roh[0]+m || (b+1)*k>roh[1]+m,'Dlaždice leží celá pod jemnými.'); }
    assert(new Set(kraj.map(String)).size===kraj.length && kraj.length<46,`${sirka}°: ${kraj.length} dlaždic.`);
    doplnenych+=kraj.length;
  }
  assert(doplnenych>400);
  assert.deepEqual(okrajVyrezu([.0014,.0014],17,okno(dlazdice([.0014,.0014],17),6,2,null),6,768),[],'Uprostřed bloku u rovníku nic nechybí.');
});
