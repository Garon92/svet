// Jediný materiál pro všechny zdi, doplňky i povrchy ulic. Obě složky UV jsou
// v oknech souřadnice modulu patra, na střeše vzdálenost podél a napříč spádem.
// Na cestě je U normalizovaná šířka kolem -3/-4 a V délka od začátku trasy.
// -1 doplněk, -5 čára, -6 kámen, -7 dveře, -8 zábradlí, -9 markýza, -10 lucerna.
export const fasada = `
if (patro.x >= 0. && dal < 630.) {
  vec2 klic = floor(patro), uvOkna = fract(patro);
  float nahoda = hash2(klic);
  float sloupec = hash2(vec2(klic.x,11.));
  float dx = abs(uvOkna.x - .5), y = uvOkna.y;
  bool parter = klic.y == 0.;
  bool vyloha = parter && sloupec > .62;
  bool rolety = okenice && !vyloha && sloupec > .21;
  float pul = vyloha ? .364 : (evropa ? .183 : .209);
  float spodek = vyloha ? .133 : .236;
  float vrsek = evropa ? .821 : .79;
  vec3 zed = diffuseColor.rgb;
  float blizko = 1. - smoothstep(45.,160.,dal);

  // Omítka, stín u římsy, masivní sokl a v přízemí oddělené pásy kamene.
  vec2 zdivo = vec2(patro.x,misto.y*.31);
  zed *= .93 + .14*noise2(zdivo*2.7) + blizko*.12*(noise2(zdivo*100.)-.5);
  zed *= .66 + .34*smoothstep(.016,.095,y);
  if (y > .951) zed *= y < .966 ? .54 : 1.13;
  if (patro.y < .13) zed *= .51 + .19*smoothstep(.035,.07,patro.y);
  else if (parter && !okenice) {
    float spoj = smoothstep(.916,.99,fract(y*8.));
    zed = mix(zed,vec3(.39,.35,.29),.3) * (.93-.31*spoj*blizko);
  }

  if (patro.y > 0.) {
    // Vržený stín překladu a parapetu. Okno má ostění, vlastní rám a příčky.
    if (dx < pul+.08 && y < spodek && y > spodek-.087) {
      zed *= y < spodek-.056 ? .58 : 1.23;
    }
    if (dx < pul+.052 && y > vrsek+.034 && y < vrsek+.067) zed *= 1.18;
    if (dx < pul+.038 && y > spodek-.034 && y < vrsek+.034) {
      zed = mix(zed,vec3(.91,.855,.735),.81);
      if (dx < pul+.023 && y > spodek-.015 && y < vrsek+.017) {
        vec3 ram = vyloha ? vec3(.09,.104,.104) : (okenice ? vec3(.18,.091,.052) : vec3(.59,.53,.42));
        zed = ram * .62;
        if (dx < pul && y > spodek && y < vrsek) {
          float h = (y-spodek)/(vrsek-spodek);
          // Nadhled odráží ulici, při pohledu vzhůru se ve skle objeví světlá obloha.
          vec3 pohled = normalize(vViewPosition) * mat3(viewMatrix);
          float nebe = smoothstep(-.05,.38,-pohled.y + .16*h - .13*sloupec);
          vec3 sklo = mix(vec3(.024,.045,.062), vec3(.32,.54,.73), nebe*(.4+.46*nahoda));
          sklo += vec3(.083,.11,.14) * (h*.62 + nahoda*.22);
          float jas = 1.;
          if (vyloha && dal < 100.) {
            // Stupňovité police uvnitř výlohy, v důsledku paralaxy za sklem.
            vec2 vnitrek = vec2(uvOkna.x+.18*(pohled.x+pohled.z),h+.22*pohled.y);
            vec2 police = vnitrek * vec2(15.,4.);
            float zbozi = hash2(klic+floor(police));
            if (vnitrek.y < .73 && fract(police.y) < .16+.57*zbozi && fract(police.x) < .78) {
              sklo = mix(sklo,mix(vec3(.081,.24,.25),vec3(.71,.34,.11),zbozi),.45*blizko);
              jas = .32;
            }
            if (vnitrek.y < .75 && fract(police.y) < .068) { sklo *= .32; jas = .09; }
          } else if (!vyloha && nahoda < .41 && h > .51 + nahoda) {
            sklo = vec3(.45,.414,.352) * (.91+.09*sin(y*140.));
            jas = .32;
          } else if (nahoda > .73 && dx > pul * (.38 + sloupec * .53)) {
            sklo = mix(sklo,vec3(.49,.416,.35),.51+.12*sin(dx*183.));
            jas = .72;
          }
          float osteni = min(min(pul-dx,y-spodek),vrsek-y);
          sklo *= .46+.54*smoothstep(.0,.043,osteni);
          sklo *= .57+.43*smoothstep(.0,.11,vrsek-y);
          float pric = min(dx,abs(h-.72)*.66);
          if (vyloha) pric = min(abs(dx-.128),abs(h-.82)*.66);
          float deleni = (1.-smoothstep(.006,.013,pric)) * (1.-smoothstep(70.,180.,dal));
          zed = mix(sklo,ram,deleni);
          float sviti = noc * smoothstep(.51,.68,nahoda) * (1.-smoothstep(300.,570.,dal));
          totalEmissiveRadiance += mix(vec3(.91,.45,.144),vec3(.85,.68,.39),sloupec)
            * sviti * jas * (1.-deleni) * (.62+.41*h);
        }
      }
    } else if (rolety && dx < pul+.21 && dx > pul+.046 && y > spodek && y < vrsek) {
      float lamely = .8+.19*smoothstep(0.,.39,fract(y*30.));
      zed = mix(vec3(.025,.153,.108),vec3(.054,.114,.163),sloupec) * lamely;
      if (dx < pul+.06 || dx > pul+.197 || y < spodek+.02 || y > vrsek-.02) zed *= .58;
    }
  }
  diffuseColor.rgb = mix(zed,diffuseColor.rgb,smoothstep(320.,630.,dal));
} else if (patro.x < -100.) {
  // Na šikmých rovinách hřbety tašek a stín horní řady, na plochých pásy
  // izolace. Jemná kresba se utlumí dříve, než se opakování slije do moaré.
  bool tasky = patro.x > -5500.;
  vec2 m = vec2(patro.x + (tasky ? 3000. : 8000.),patro.y);
  float skvrny = noise2(m*.39) + .47*noise2(m*1.22);
  float kryt = .77 + .26*skvrny;
  if (dal < 230.) {
    vec2 radky = m * (tasky ? vec2(4.32,2.77) : vec2(.93,.22));
    vec2 d = fract(radky);
    float ostrost = (1.-smoothstep(.28,1.08,max(fwidth(radky.x),fwidth(radky.y)))) * (1.-smoothstep(100.,230.,dal));
    float okraj = tasky ? .115*cos(6.283*d.x) + .135*d.y - .33*smoothstep(.8,1.,d.y) :
      -.18*smoothstep(.95,.99,max(d.x,d.y));
    kryt += ostrost * (okraj + .225 * (hash2(floor(radky))-.5));
  }
  diffuseColor.rgb *= kryt;
} else if (patro.x < -15.5) {
  // Orientační tabulka jízdního řádu bez fiktivních názvů nebo časů.
  float x = abs(patro.x+16.)*4., y = patro.y;
  if (x>.918 || y<.03 || y>.97) diffuseColor.rgb = vec3(.08,.091,.102);
  else if (y>.81) diffuseColor.rgb = vec3(.013,.109,.338);
  else if (x<.81 && y>.1 && fract(y*16.) < .29) diffuseColor.rgb *= .32;
} else if (patro.x < -14.5) {
  // Piktogram autobusu.
  float x = abs(patro.x+15.)*4., y = patro.y;
  if (x>.92 || y<.04 || y>.96 || (x<.78 && y>.11 && y<.89)) diffuseColor.rgb = vec3(.86,.87,.82);
  if (x<.48 && y>.23 && y<.79) {
    diffuseColor.rgb = vec3(.016,.038,.061);
    if (x<.4 && y>.45 && y<.67) diffuseColor.rgb = vec3(.84);
    if (abs(x-.31)<.067 && y>.301 && y<.36) diffuseColor.rgb = vec3(.94,.88,.64);
  }
  if (abs(x-.31)<.075 && y>.17 && y<.24) diffuseColor.rgb = vec3(.018);
} else if (patro.x < -9.5) {
  totalEmissiveRadiance += vec3(1.34,.83,.31) * noc;
} else if (patro.x < -8.5) {
  if (fract(patro.y * 3.) < .36) diffuseColor.rgb = vec3(.87,.774,.62);
} else if (patro.x < -7.5) {
  if (fract(patro.y * 7.) > .18) discard;
} else if (patro.x < -6.5) {
  diffuseColor.rgb *= .79 + .29*noise2(vec2(patro.y*79.,misto.y*3.1));
  if (fract(patro.y * 4.2) < .045) diffuseColor.rgb *= .55;
} else if (patro.x < -5.5) {
  if (dal < 130.) {
    vec2 kvadr = vec2((misto.x + misto.z) * .64, misto.y * 1.8);
    kvadr.x += .5 * mod(floor(kvadr.y), 2.);
    vec2 hrana = abs(fract(kvadr)-.5);
    float jas = .17 * (hash2(floor(kvadr)) - .5) + .09 * (noise2(kvadr*9.) - .5);
    jas -= .24 * smoothstep(.44,.49,max(hrana.x,hrana.y));
    diffuseColor.rgb *= 1. + jas * (1.-smoothstep(45.,130.,dal));
  }
} else if (patro.x < -4.5) {
  if (fract(patro.y / 5.) > .56) discard;
  diffuseColor.rgb *= .81 + .19*noise2(misto.xz*43.);
} else if (dal < 140. && patro.x < -2.5) {
  float zmena = 0.;
  float zrno = (noise2(misto.xz * 35.) - .5) * (1.-smoothstep(8.,34.,dal));
  if (patro.x < -3.5) {
    vec2 m = vec2((patro.x+4.)*12.,patro.y*2.2);
    m.x += .5 * mod(floor(m.y), 2.);
    vec2 okraj = abs(fract(m)-.5);
    zmena = hash2(floor(m))*.18 - .09 - .26 * smoothstep(.425,.49,max(okraj.x,okraj.y)) + .29*zrno;
  } else {
    float bok = abs(patro.x+3.)*4.;
    float kola = smoothstep(.0,.11,min(abs(bok-.28),abs(bok-.71)));
    zmena = zrno*.51 + .23*(noise2(misto.xz*.78)-.5) + .085*kola - .06;
    zmena -= .27*smoothstep(.84,1.,bok);
    zmena += .093*smoothstep(.91,.95,bok);
  }
  diffuseColor.rgb *= 1. + zmena * (1. - smoothstep(52.,140.,dal));
}`;
