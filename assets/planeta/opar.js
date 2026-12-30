// Vzdušný opar pro všechno, co je vidět zdaleka: terén, domy, stromy, vodu
// i krajinu za výřezem. Barvu bere z oblohy ve směru pohledu, vzdálené kopce
// proto splynou s nebem za nimi a proti slunci je krajina světlejší.
// Podíl oparu roste zpočátku pomalu, od dvou kilometrů rovnoměrně. Výš nad
// zemí je vzduch čistší. Stejný výpočet ověřuje tools/test_planeta_ovzdusi.mjs.
import { RGBFormat } from '../vendor/three-187/three.module.js';
import { vzduchKod } from './obloha.js?v=4c448ced';

export const VRSTVA = 1500, TECNA = 2000;
export const HUSTOTA = { jasno:.000187, bezHor:.0003, zatazeno:.0004, mlha:.0067 };

export function podilOparu(d,hustota,od=0,k=0) {
  const x = d*hustota, z = TECNA*hustota, t = d<TECNA ? x*x : z*z+2*z*(x-z);
  const [a,b] = [od,k].map(v=>Math.exp(-Math.max(0,v)/VRSTVA)), h = Math.max(0,k)-Math.max(0,od);
  return 1-Math.exp(-t*(Math.abs(h)<1 ? a : (a-b)*VRSTVA/h));
}

// o_vzduch: hustota, výška země v místě přistání, konec vzdáleného terénu.
export const podilKod = `
uniform vec3 o_vzduch;
float podilOparu(vec3 od, vec3 k){
  float d=distance(od,k), x=d*o_vzduch.x, z=${TECNA}.*o_vzduch.x;
  float t=d<${TECNA}.?x*x:z*z+2.*z*(x-z);
  float a=max(0.,od.y-o_vzduch.y), b=max(0.,k.y-o_vzduch.y), h=b-a;
  float r=abs(h)<1.?exp(-a/${VRSTVA}.):(exp(-a/${VRSTVA}.)-exp(-b/${VRSTVA}.))*${VRSTVA}./h;
  return 1.-exp(-t*r);
}
`;

// Materiály země a domů mají vlastní proměnné, veličiny oblohy proto
// dostanou předponu. Hodnoty zůstávají společné s oblohou a vodou.
const jmena = ['den','teplo','mraky','mlha','vyska','opar','sun'];
const kod = `
uniform float o_den, o_teplo, o_mraky, o_mlha, o_vyska;
uniform vec3 o_opar, o_sun;
uniform vec4 o_les;
${podilKod}
${vzduchKod.replace(/\b(den|teplo|mraky|mlha|vyska|opar|sun)\b/g,'o_$1').replace('vec3 vzduch(','vec3 vzduchOparu(')}
`;

// Opar se přidá před převodem na barvy obrazovky, stejně jako u vody a nebe.
export function sOparem(shader,uniformy,okraj='') {
  shader.uniforms.o_vzduch = uniformy.o_vzduch;
  shader.uniforms.o_les = uniformy.o_les;
  for(const j of jmena) shader.uniforms['o_'+j] = uniformy[j];
  shader.fragmentShader = kod+shader.fragmentShader.replace('#include <tonemapping_fragment>',`{
    vec3 paprsek=-vViewPosition*mat3(viewMatrix);
    float zakal=podilOparu(cameraPosition,cameraPosition+paprsek);
    ${okraj}
    if(zakal>.004) {
      // Pod korunami pralesa prosvítá vzduchem listí, ne obloha.
      vec3 barva=mix(vzduchOparu(normalize(vec3(paprsek.x,max(0.,paprsek.y),paprsek.z))),o_les.rgb,o_les.a);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,barva,zakal);
    }
  }
  #include <tonemapping_fragment>`).replace('#include <fog_fragment>','');
}

// Měkký stín na zemi slábne v mlze stejně jako zem pod ním. Bez toho by
// ze stromu, který v ní zmizel, zůstala tmavá skvrna.
export const mlhaStinu = T => ({ fog:true, uniforms:T.UniformsUtils.clone(T.UniformsLib.fog) });
export const silaVMlze = `
  #ifdef FOG_EXP2
    // Zem je asi o polovinu tmavší než mlha, stín proto mizí rychleji než ona.
    float zeme=.45*exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
    gl_FragColor.a*=zeme/(zeme+1.-zeme/.45);
  #endif`;

// Hladký okraj stínu z devíti vzorků, které dohromady dají stanový filtr 5 × 5 texelů. Jádro
// bere pět vzorků natočených náhodně podle pixelu a při nízkém slunci z nich je na zdech zrní.
export const hladkyStin = `vec2 mista = shadowCoord.xy * shadowMapSize + .5, roh = floor( mista ), s = mista - roh;
				roh = ( roh - .5 ) * texelSize;
				vec3 vahaX = vec3( 4. - 3. * s.x, 7., 1. + 3. * s.x ), vahaY = vec3( 4. - 3. * s.y, 7., 1. + 3. * s.y );
				vec3 kdeX = ( vec3( 3. - 2. * s.x, 3. + s.x, s.x ) / vahaX + vec3( -2., 0., 2. ) ) * texelSize.x + roh.x;
				vec3 kdeY = ( vec3( 3. - 2. * s.y, 3. + s.y, s.y ) / vahaY + vec3( -2., 0., 2. ) ) * texelSize.y + roh.y;
				shadow = 0.;
				for ( int j = 0; j < 3; j ++ ) shadow += vahaY[ j ] * (
					vahaX.x * texture( shadowMap, vec3( kdeX.x, kdeY[ j ], shadowCoord.z ) ) +
					vahaX.y * texture( shadowMap, vec3( kdeX.y, kdeY[ j ], shadowCoord.z ) ) +
					vahaX.z * texture( shadowMap, vec3( kdeX.z, kdeY[ j ], shadowCoord.z ) ) );
				shadow /= 144.;`;

// Stínová mapa kryje 64 m kolem hráče. S obráceným hloubkovým bufferem by
// jádro vše za jejím dosahem bralo jako stín, pod letícím hráčem by tak ležel
// tmavý čtverec. U okraje mapy stíny plynule zeslábnou, v ulicích je vystřídá dlouhý stín.
export function okrajStinu(T) {
  const kus = T.ShaderChunk.shadowmap_pars_fragment, k = kus.indexOf('float getSunShadow(');
  T.ShaderChunk.shadowmap_pars_fragment = kus.slice(0,k)
    .replace(/vec2 radius = shadowRadius \* texelSize;[\s\S]*?\) \* 0\.2;/, hladkyStin)
    .replaceAll('inFrustum && shadowCoord.z <= 1.0','inFrustum && shadowCoord.z >= 0.0 && shadowCoord.z <= 1.0')
    .replaceAll('return mix( 1.0, shadow, shadowIntensity );',`vec2 okraj = min( shadowCoord.xy, 1.0 - shadowCoord.xy );
      float blizko = shadowIntensity * smoothstep( 0.0, .14, min( okraj.x, okraj.y ) );
      #ifdef DALEKE_SVETLO
        blizkyStin = true;
        return mix( DALEKE_SVETLO, shadow, blizko );
      #else
        return mix( 1.0, shadow, blizko );
      #endif`)+kus.slice(k);
}

// Aby plocha nestínila sama sebe, čte se stín kousek nad ní ve směru normály. Plochy
// kreslené z obou stran mají normálu často na druhou stranu a stín by je pokryl jemnými
// čarami. Rozhoduje proto strana, na kterou se hráč dívá.
export function stinLicem(T) {
  const misto = 'vec4 shadowWorldPosition;';
  T.ShaderChunk.shadowmap_vertex = T.ShaderChunk.shadowmap_vertex.replace(misto, `#if defined( HAS_NORMAL ) && defined( DOUBLE_SIDED )
		if ( dot( transformedNormal, mvPosition.xyz ) > 0. ) shadowWorldNormal = - shadowWorldNormal;
	#endif
	${misto}`);
}

// Barvy do sedmi desetin jasu zůstávají přesně podle snímku, jen světla se
// plynule stáčejí k bílé. Hotové křivky jádra by snímek ztmavily (Neutral
// ubírá od všech barev čtyři setiny) nebo odbarvily (AgX, ACES).
export function mekkaSvetla(T,grafika) {
  T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace(
    'vec3 CustomToneMapping( vec3 color ) { return color; }',`vec3 CustomToneMapping( vec3 color ) {
  // Odraz na vodě ukládá světlo ještě před úpravou. Další krok shaderu ho převede na barvy
  // obrazovky, opačná křivka tu ten převod předem zruší.
  if(toneMappingExposure<0.){
    color=clamp(color,0.,1.);
    return mix(pow((color+.055)/1.055,vec3(2.4000384)),color/12.92,lessThanEqual(color,vec3(.04045)));
  }
  color*=toneMappingExposure;
  float v=max(color.r,max(color.g,color.b));
  if(v>.7){
    float n=1.-.09/(v-.4);
    color=mix(vec3(n),color*n/v,1./(1.+.12*(v-n)));
  }
  // Šum menší než jeden odstín displeje. Hladká mlha a nebe by jinak měly pruhy.
  float zrnko=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
  return max(vec3(0.),color+zrnko*.0065*sqrt(color));
}`);
  grafika.toneMapping = T.CustomToneMapping;
}

// Obraz stranou od obrazovky, třeba odraz na vodě, potřebuje v three.js každý shader podruhé.
// Překlad domů a země trvá čtvrt vteřiny i déle a hra se na tu dobu zastaví. Takový obraz
// proto dostane stejné shadery jako obrazovka a jen místo jasu znamení, ať barvy neupravují.
// Karta si navíc každý shader překládá zvlášť pro jiný formát a počet vzorků cíle, u domů
// i přes vteřinu. Obrazovka bez průhlednosti je RGB8 a cíl musí být na chlup stejný.
export function stejneShadery(cil,grafika) {
  cil.isXRRenderTarget = true;
  cil.samples = grafika.capabilities?.samples || 0;
  cil.texture.colorSpace = grafika.outputColorSpace;
  cil.texture.format = RGBFormat;
  cil.texture.internalFormat = 'RGB8';
  cil.stencilBuffer = true;
  return cil;
}
export function bezUpravySvetel(grafika,kresli) {
  const jas = grafika.toneMappingExposure;
  grafika.toneMappingExposure = -1;
  try { kresli(); } finally { grafika.toneMappingExposure = jas; }
}
