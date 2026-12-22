import { omez } from './prostor.js?v=5c6dfae2';
import { cteniZeme, snimekObzoru } from './letecky-kresba.js?v=5c6dfae2';
import { sOparem } from './opar.js?v=5c6dfae2';

// Stejná soustava metrů jako u hráče. Dlaždice mají vzorky ve středech
// pixelů, převod z Mercatorovy projekce už proběhl ve workeru.
export function vzorekHor({pole, n, krok}, x, z) {
  const a = (n-1)/2 + x/krok, b = (n-1)/2 + z/krok;
  if (a<0 || b<0 || a>n-1 || b>n-1) return NaN;
  const i = Math.min(n-2, Math.floor(a)), j = Math.min(n-2, Math.floor(b));
  const k = i+j*n, u = a-i, v = b-j;
  return (1-v)*((1-u)*pole[k]+u*pole[k+1]) + v*((1-u)*pole[k+n]+u*pole[k+n+1]);
}

function odstup(dosah, uspora) {
  const pasy = [0];
  const nasobek = uspora ? 1.65 : 1;
  for(let d=0; d<dosah; ) {
    const krok = omez(45+d*.046, 45, 870);
    d = Math.min(dosah, d + nasobek*krok);
    pasy.push(d);
  }
  return pasy;
}

// Připravené výpravy u moře nemají meta, poznáme je podle nulové hladiny.
const zasahujeMore = ({meta,waterLevel}) => meta ? !!meta.more : waterLevel===0;

// Přízemní opar pohlcuje sídla u paty hor. Nad ním záleží na celé
// dráze paprsku, výšce a počasí. V mlze zůstane i hřeben skrytý.
function vzdusnaPerspektiva(material, data, osvetleni, snimek, vzduch, dosah, sul) {
  const hory = !!data.pohori, uMore = zasahujeMore(data);
  material.customProgramCacheKey = () => 'obzor'+hory+uMore+!!snimek+sul;
  material.onBeforeCompile = shader => {
    // Výška místní hladiny nad mořem a jestli moře zasahuje do výřezu.
    if(snimek) Object.assign(shader.uniforms,snimek,{more:{value:[data.waterLevel,uMore ? 1 : 0]}});
    shader.uniforms.sezonaHor = osvetleni.sezona;
    shader.uniforms.skalaHor = osvetleni.zrno;
    shader.uniforms.hraniceSnehu = {value: (data.oblast?.snih ?? 4500)-data.waterLevel};
    shader.vertexShader = 'varying vec3 hora; varying float sklonHor;\n' + (snimek ? snimekObzoru.vrchol : '') +
      shader.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
        hora = position;
        sklonHor = normal.y;
        ${snimek ? snimekObzoru.zapis : ''}`);
    shader.fragmentShader = `varying vec3 hora;
      varying float sklonHor;
      uniform vec3 sezonaHor;
      uniform sampler2D skalaHor;
      uniform float hraniceSnehu;
      ${snimek ? 'varying vec3 ziskDruzice; uniform vec2 more;'+cteniZeme : ''}
      ` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float zeSnimku = 0.;
        ${snimek ? snimekObzoru.barva+'zeSnimku = krajina.a*(1.-bezSnehu);' : ''}
        vec2 masiv = hora.xz + hora.y*vec2(.31,.18);
        vec3 usek = texture2D(skalaHor,masiv/8200.).rgb-.5;
        vec3 ryhy = texture2D(skalaHor,masiv/2800.+.012*usek.rb).rgb-.5;
        float kamen = ${sul ? '1.-smoothstep(.68,.985,sklonHor)' : 'max(1.-smoothstep(.68,.985,sklonHor),smoothstep(-1320.,-650.,hora.y-hraniceSnehu))'};
        float zavete = hora.y-hraniceSnehu+sezonaHor.z*880.+(sklonHor-.89)*1350.+240.*usek.r+380.*ryhy.b;
        // Trvalý sníh ukazuje snímek sám. V létě by druhá čára ležela jinde.
        zavete -= 420.*zeSnimku*(1.-sezonaHor.z);
        float led = smoothstep(-100.,70.,zavete)*smoothstep(.47,.89,sklonHor+usek.b*.4+ryhy.r*.33);
        vec3 skala = vec3(.19,.178,.175)*(.79+.16*sklonHor);
        vec3 svah = mix(diffuseColor.rgb,skala,kamen);
        svah = mix(svah,diffuseColor.rgb,.86*zeSnimku);
        svah *= mix(1.,clamp(.86+usek.r*.62+ryhy.b*.97+ryhy.g*.34,.28,1.42),1.-.72*zeSnimku);
        vec3 zima = vec3(.84,.9,.98)*(.97+usek.b*.23+ryhy.r*.29);
        float mira = smoothstep(1280.,1900.,max(abs(hora.x),abs(hora.z)));
        ${hory ? 'diffuseColor.rgb = mix(diffuseColor.rgb,mix(svah,zima,led),mira);' : ''}
      `);
    if(snimek) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      // Světlo na svazích už je na snímku, vlastní výpočet ho jen doplní.
      normal = normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,.6*zeSnimku));`);
    if(vzduch) return sOparem(shader,vzduch,`${snimek ? snimekObzoru.voda : ''}
      // Konec dat vždy zmizí v oparu.
      zakal=max(zakal,smoothstep(${(dosah*.8).toFixed(0)}.,${(dosah*.99).toFixed(0)}.,max(abs(hora.x),abs(hora.z))));`);
    if(hory) shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', `
      #ifdef USE_FOG
        float draha = distance(hora,cameraPosition);
        float vyska = hora.y-cameraPosition.y;
        float mlha = max(0.,fogDensity-.00064);
        float nizko = exp(-pow(max(0.,vFogDepth)*fogDensity,2.));
        float hloubka = 1.-smoothstep(-240.,820.,vyska);
        float hory = exp(-.16-hloubka*.66-draha*(.000024+hloubka*.000070+mlha*.22)-mlha*1450.);
        float videt = mix(nizko,hory,smoothstep(1280.,2040.,max(abs(hora.x),abs(hora.z))));
        // Dno za koncem vodní plochy zmizí v oparu, jinak by vypadalo jako pevnina.
        ${uMore ? 'videt *= smoothstep(-1.3,-.3,hora.y+dot(hora.xz,hora.xz)/12742000.);' : ''}
        float okraj = 1.-smoothstep(33800.,40950.,max(abs(hora.x),abs(hora.z)));
        gl_FragColor.rgb = mix(fogColor,gl_FragColor.rgb,videt*okraj);
      #endif`);
  };
}

export function obzor(T, data, teren, uspora, osvetleni, snimek, vzduch) {
  const {size, step, dalka, waterLevel, predhuri, pohori} = data;
  const n = size-1, r = n*step/2, delka = 4*n;
  const blizko = dalka && {pole:dalka, n:161, krok:64};
  const posledni = pohori || predhuri, uMore = zasahujeMore(data);
  const dosah = posledni ? (posledni.n-1)*posledni.krok/2 : r+3300;
  const pasy = odstup(dosah-r, uspora);
  // První řada kopíruje úplně každý vrchol místního terénu. Další
  // potřebují jen každý druhý až čtvrtý směr, i na švu bez děr.
  const pomer = n%4 ? 1 : uspora ? 4 : 2;
  const sirka = delka/pomer, pocet = delka+sirka*(pasy.length-1);
  const body = new Float32Array(pocet*3), barvy = new Float32Array(body.length);
  const Index = pocet>65535 ? Uint32Array : Uint16Array;
  const index = new Index((delka+sirka*(2*pasy.length-3))*3);
  // Bílá solná pláň nekončí na hraně výřezu, jinak by za ní bylo zdánlivé moře.
  const okraj = [0,1,2].map(c => {
    let s = 0;
    for(let i=0; i<n; i++) for(const k of [i,n+i*size,n*size+n-i,(n-i)*size]) s += teren.barvy[k*3+c];
    return s/(4*n);
  });
  const sul = Math.min(...okraj)>.5 && data.oblast?.pas!=='led';
  const barva = sul ? okraj : data.oblast?.region==='suche' ? [.56,.34,.18] :
    { led:[.76,.83,.9], tundra:[.17,.15,.115] }[data.oblast?.pas] || [.065,.155,.095];
  let poradi = 0;
  for(let i=0; i<delka; i++) {
    const s = Math.floor(i/n), t = i%n;
    const k = [t,n+t*size,n*size+n-t,(n-t)*size][s];
    const x = teren.body[k*3], z = teren.body[k*3+2], h = teren.body[k*3+1];
    body.set([x,h,z],i*3);
    for(let c=0;c<3;c++) barvy[i*3+c] = teren.barvy[k*3+c];
    if(i%pomer) continue;
    let dal = h;
    for(let j=1; j<pasy.length; j++) {
      const krok = pasy[j], d = r+krok;
      const xx = x*d/r, zz = z*d/r;
      const od = delka+(j-1)*sirka, a = od+i/pomer, b = od+(i/pomer+1)%sirka;
      const mistni = blizko ? vzorekHor(blizko,xx,zz) : NaN;
      const stred = predhuri ? vzorekHor(predhuri,xx,zz) : NaN;
      const daleko = pohori ? vzorekHor(pohori,xx,zz) : NaN;
      if(Number.isFinite(daleko)) dal = daleko-waterLevel;
      if(Number.isFinite(stred)) dal += (stred-waterLevel-dal)*(pohori ? omez((6080-d)/1580,0,1) : 1);
      if(Number.isFinite(mistni)) dal += (mistni-waterLevel-dal)*(posledni ? omez((3700-d)/1650,0,1) : 1);
      // Moře za okrajem vodní plochy pokračuje hladinou, ne propadlým dnem.
      if(snimek && uMore) dal = Math.max(dal,-1.2);
      const f = omez(krok/(predhuri ? 260 : 530),0,1);
      const zakriveni = (xx*xx+zz*zz)/12742000;
      body.set([xx,h+f*(dal-h-zakriveni),zz],a*3);
      for(let c=0;c<3;c++) barvy[a*3+c] = teren.barvy[k*3+c]*(1-f)+barva[c]*f;
      if(j===1) {
        for(let l=i; l<i+pomer; l++) {
          index.set([l,(l+1)%delka,a],poradi); poradi+=3;
        }
        index.set([(i+pomer)%delka,b,a],poradi); poradi+=3;
      } else {
        index.set([a-sirka,b-sirka,a,b-sirka,b,a],poradi); poradi+=6;
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(body,3));
  geo.setAttribute('color',new T.BufferAttribute(barvy,3));
  geo.setIndex(new T.BufferAttribute(index,1));
  geo.computeVertexNormals();
  const material = new T.MeshLambertMaterial({vertexColors:true});
  if((pohori || snimek) && osvetleni) vzdusnaPerspektiva(material,data,osvetleni,snimek,vzduch,dosah,sul);
  const sit = new T.Mesh(geo,material);
  sit.userData.druh = 'obzor';
  return sit;
}
