// Posluchač se otáčí s hráčem. Kontext otevírá ovládání výpravy.
import { generator, omez } from './prostor.js?v=fd36928f';
import { delkaKroku } from './kroky.js?v=fd36928f';
import { pokryv, povrchCesty } from './meritko.js?v=fd36928f';
import { banka, pripravBanku } from './zvuk-vlny.js?v=fd36928f';
import { chvili } from './po-kouscich.js?v=fd36928f';
import { amazonie } from './zivot-zvirata.js?v=fd36928f';
import { poslouchej, prostredi, smerZvuku, strana } from './zvuk-prostor.js?v=fd36928f';

const cil = (param,v,t,d=.082) => param.setTargetAtTime(v,t,d);
const sat = k => omez(k,0,1);
const zvire = new Set(['racek','volavka','hroch','zebra','liska','tapir','kapybara','ara','holub','pevec','kachna','pes']);

function prostor(ctx, hlavni) {
  // Dva časné odrazy od protilehlých fasád, bez zpětné vazby.
  const vstup = ctx.createGain(), ozvena=ctx.createGain();
  ozvena.gain.value=0;
  vstup.connect(hlavni);
  vstup.connect(ozvena);
  for (const s of [-1,1]) {
    const zpozdeni=ctx.createDelay(.13), odraz=ctx.createStereoPanner(), filtr=ctx.createBiquadFilter();
    zpozdeni.delayTime.value=s<0 ? .036 : .061;
    odraz.pan.value=.76*s;
    filtr.frequency.value=s<0 ? 2420 : 1850;
    ozvena.connect(zpozdeni).connect(filtr).connect(odraz).connect(hlavni);
  }
  return { vstup, ozvena };
}

function krajina(ctx) {
  const vzorky=banka(), nahoda=generator('zvuky vypravy');
  const hlavni=ctx.createGain(), {vstup,ozvena}=prostor(ctx,hlavni);
  hlavni.gain.value=.42;
  hlavni.connect(ctx.destination);
  let minule, podklad, kraj, dalsi=0, dalsiProstredi=0, dalsiPtak=0, dalsiHmyz=0, dalsiDetail=0;
  let posledniCas=0, faze=0, stoji=false, veVzduchu=false;
  // Jen nejbližší pohybující se zdroje potřebují prostorové filtry HRTF.
  function poloha(blizky=false) {
    if(blizky && ctx.createPanner) {
      const uzel=ctx.createPanner();
      if(uzel.positionX) {
        uzel.panningModel='HRTF';
        uzel.rolloffFactor=0; // útlum počítáme včetně překážek
        return {uzel, nastav(s,t) {
          cil(uzel.positionX,s.pan,t,.044);
          cil(uzel.positionY,s.vyska,t,.044);
          cil(uzel.positionZ,s.hloubka,t,.044);
        }};
      }
    }
    const uzel=ctx.createStereoPanner();
    return {uzel, nastav(s,t) {cil(uzel.pan,typeof s==='number'?s:s.pan,t,.054);}};
  }
  function smycka(buffer,typ,hz,q=.55,blizky=false) {
    const zdroj=ctx.createBufferSource(), filtr=ctx.createBiquadFilter(), sila=ctx.createGain();
    const smer=poloha(blizky);
    zdroj.buffer=buffer;
    zdroj.loop=true;
    sila.gain.value=0;
    filtr.type=typ;
    filtr.frequency.value=hz;
    filtr.Q.value=q;
    zdroj.connect(filtr).connect(sila).connect(smer.uzel).connect(vstup);
    zdroj.start(0,nahoda()*buffer.duration);
    return function nastav(t,hlas,pan=0,vyska=hz,rychlost=1,cas=.095) {
      cil(sila.gain,hlas,t,cas);
      if(hlas>0) {
        smer.nastav(pan,t);
        cil(filtr.frequency,omez(vyska,38,ctx.sampleRate*.46),t,cas);
        cil(zdroj.playbackRate,rychlost,t,cas);
      }
    };
  }
  const vitr=smycka(vzorky.vitr,'highpass',106), listi=smycka(vzorky.sum,'bandpass',1880,.82);
  const vlna=smycka(vzorky.vitr,'bandpass',248), pena=smycka(vzorky.sum,'bandpass',1850);
  const dest=[-1,1].map(()=>smycka(vzorky.sum,'bandpass',4250));
  let kabina, jede=false, posledniStupen;
  // Vlastní auto je uprostřed, prostorový zdroj patří projíždějícím autům.
  // U tichého elektrického pohonu s rychlostí převažují kola a vítr.
  function jizda(t,p,stav,data){
    if(!p.ridi && !jede)return;
    if(!kabina)kabina={
      benzin:smycka(vzorky.motor,'lowpass',920,0),
      nafta:smycka(vzorky.nafta,'lowpass',850,0),
      elektro:smycka(vzorky.elektromotor,'lowpass',1650,0),
      kola:smycka(vzorky.sum,'bandpass',890,.86),
      nerovnosti:smycka(vzorky.vitr,'bandpass',185,1.3),
      brzdy:smycka(vzorky.sum,'bandpass',2820,2.1)
    };
    if(jede!==!!p.ridi){
      zvuk(t,1.1,.88,.42,.49,-.32,vzorky.dvere,2300);
      if(p.ridi && p.motor!=='elektro')zvuk(t+.06,.37,.87,.49,.33,0,vzorky.motor,860);
      posledniStupen=p.stupen;
    }
    jede=!!p.ridi;
    if(!jede){for(const z of Object.values(kabina))z(t,0);return}
    const motor=p.motor||'benzin', tah=p.zaberMotoru||0, stari=p.opotrebeni||0;
    const ot=p.otacky??870, v=p.rychlost, rychlost=sat(v/22);
    if(p.stupen!==posledniStupen){
      zvuk(t,.92,.78,.23,.228,.07,vzorky.prevod,1270);
      posledniStupen=p.stupen;
    }
    const ton=omez(ot/1200,.48,5.25)*(1+.007*stari*Math.sin(t*23));
    const hlas=(.259+.165*tah+.049*stari+.057*(p.tezky||0))*(p.razeni>.045?.63:1);
    kabina.benzin(t,motor==='benzin'?hlas:0,0,640+1070*tah+170*ton,ton,.047);
    kabina.nafta(t,motor==='nafta'?hlas*.9:0,0,670+655*tah+246*stari,ton,.053);
    kabina.elektro(t,motor==='elektro'?(.15+.089*tah)*sat(v*.62):0,0,1600+700*tah,.45+ot/2650,.051);
    const povrch=podklad.sypky(p.x,p.z,p.y), typ=pokryv(data,p.x,p.z);
    const drsny=povrch??[10,20,30,40,41,60,95].includes(typ);
    const mokro=stav.snih?0:stav.voda, snih=stav.snih?stav.voda:0;
    const hluk=sat(v/13)*(.67+.33*rychlost);
    kabina.kola(t,hluk*(.13+.14*mokro+.059*drsny),0,850+990*mokro+540*rychlost-300*snih,.87+rychlost*.53);
    kabina.nerovnosti(t,hluk*(drsny?.22:.071)*(1+.19*Math.sin(t*23)),0,127+103*rychlost,.69+rychlost);
    kabina.brzdy(t,p.brzdi?.145*sat(v/6):0,0,1930+980*rychlost);
  }
  const motor=smycka(vzorky.vitr,'bandpass',178,1.14), proud=smycka(vzorky.sum,'bandpass',1730);
  const ulice=smycka(vzorky.vitr,'lowpass',431), voda=smycka(vzorky.sum,'bandpass',2730);
  const vozy=[], hlasy=[];
  let naposledy=new WeakMap(), doslap=new WeakMap(), rozlet=new WeakSet();
  let kolo, cikady, prales, dalsiZaba=0, dalsiHejno=0;

  // Krátké ruchy mají pozvolný náběh i konec. Po doznění zdroj odpojíme.
  function zvuk(t,od,do_,delka,hlas,pan,buffer,filtr=12000) {
    const zdroj=buffer ? ctx.createBufferSource() : ctx.createOscillator();
    if(buffer) zdroj.buffer=buffer;
    const rychlost=buffer ? zdroj.playbackRate : zdroj.frequency;
    const sila=ctx.createGain(), ucho=ctx.createStereoPanner(), dolni=ctx.createBiquadFilter();
    dolni.frequency.value=Math.min(filtr,ctx.sampleRate*.46);
    ucho.pan.value=pan;
    rychlost.setValueAtTime(od,t);
    rychlost.exponentialRampToValueAtTime(do_,t+delka);
    sila.gain.setValueAtTime(.00001,t);
    sila.gain.exponentialRampToValueAtTime(Math.max(.00002,hlas),t+(buffer ? .002 : .014));
    if(!buffer || buffer===vzorky.skrek || buffer===vzorky.kridla || buffer===vzorky.kvaknuti)
      sila.gain.exponentialRampToValueAtTime(Math.max(.00002,hlas*.81),t+delka*.42);
    sila.gain.exponentialRampToValueAtTime(.00001,t+delka);
    zdroj.connect(dolni).connect(sila).connect(ucho).connect(vstup);
    zdroj.onended=()=>{zdroj.disconnect(); dolni.disconnect(); sila.disconnect(); ucho.disconnect();};
    if(buffer) zdroj.start(t,buffer===vzorky.sum ? nahoda()*3 : 0);
    else zdroj.start(t);
    zdroj.stop(t+delka+.01);
  }

  function detail(t,o,s,cas) {
    if(o.typ==='holub') {
      if(o.vyskaLetu && !rozlet.has(o) && t>=dalsiHejno && s.r<12) {
        zvuk(t,.96,1.08,.75,.16*s.hlas,s.pan,vzorky.kridla,Math.min(2480,s.mez));
        zvuk(t+.19,1.07,1,.59,.11*s.hlas,s.pan*.63,vzorky.kridla,Math.min(3610,s.mez));
        dalsiHejno=t+1.6;
      }
      if(o.vyskaLetu) rozlet.add(o); else rozlet.delete(o);
    }
    if((naposledy.get(o)||0)>t || t<dalsiDetail || s.r>(o.typ==='ara' ? 77 : 19)) return;
    if(o.typ==='ara') {
      const posun=343/(343+omez(s.radialni,-22,22)), hlas=.297*s.hlas;
      zvuk(t,1.03*posun,.87*posun,.45,hlas,s.pan,vzorky.skrek,s.mez);
      zvuk(t+.326,1.18*posun,.97*posun,.36,.78*hlas,s.pan,vzorky.skrek,s.mez);
    } else if(o.typ==='holub' && !o.vyskaLetu && s.r<9) {
      zvuk(t,437,386,.243,.047*s.hlas,s.pan);
      zvuk(t+.21,368,472,.47,.063*s.hlas,s.pan);
      zvuk(t+.49,470,337,.32,.052*s.hlas,s.pan);
    } else if(o.typ==='pevec' && !o.vyskaLetu && s.r<15) {
      const f=2320+731*o.barva;
      for(let j=0;j<3;j++) {
        zvuk(t+.179*j,f*(1+j*.047),f*.84,.146,.039*s.hlas,s.pan);
        zvuk(t+.179*j+.021,f*1.84,f*2.1,.051,.011*s.hlas,s.pan);
      }
    } else if(o.typ==='kachna' && o.barva>.5) {
      zvuk(t,.96,.85,.348,.188*s.hlas,s.pan,vzorky.kachna,Math.min(s.mez,3400));
      zvuk(t+.314,1.08,.87,.27,.12*s.hlas,s.pan,vzorky.kachna,Math.min(s.mez,3400));
    } else if(o.typ==='pes' && o.krok>.64 && s.r<5.4) {
      // Krátké zacinkání kovové známky na obojku při klusu.
      for(let i=0;i<2;i++) zvuk(t+.158*i,1.83+i*.47,1.83+i*.47,.163,
        .062*s.hlas,s.pan,vzorky.zvonek,Math.min(5270,s.mez));
    } else if((o.typ==='tapir'||o.typ==='kapybara'||o.typ==='liska') && o.krok>.62) {
      zvuk(t,.82,.59,.39,.117*s.hlas,s.pan,vzorky.sum,1950);
    } else if(o.typ==='kolo' && o.jizda>1 && s.radialni<-.5) {
      zvuk(t,.96,.96,.92,.17*s.hlas,s.pan,vzorky.zvonek,s.mez);
      zvuk(t+.142,1,1,.85,.12*s.hlas,s.pan,vzorky.zvonek,s.mez);
    } else if(o.typ==='autobus' && o.dvere>.3) {
      zvuk(t,.73,.38,.68,.26*s.hlas,s.pan,vzorky.sum,Math.min(3900,s.mez));
    } else if(o.typ==='racek' && s.r<16) {
      for(let i=0;i<2;i++) {
        const f=810+i*47;
        zvuk(t+i*.29,f,f*.61,.34,.086*s.hlas,s.pan);
        zvuk(t+i*.29,f*2.03,f*1.08,.29,.037*s.hlas,s.pan);
      }
    } else if(o.typ==='hroch' || o.typ==='volavka') {
      zvuk(t,.66,.42,.55,.185*s.hlas,s.pan,vzorky.sum,1170);
    } else if(o.typ==='foto' && s.r<7 && Math.sin(.91*(cas+o.barva*13.7))>.65) {
      zvuk(t,1.9,1.53,.036,.14*s.hlas,s.pan,vzorky.krok.kamen,s.mez);
      zvuk(t+.065,1.4,1.21,.029,.11*s.hlas,s.pan,vzorky.krok.kamen,s.mez);
    } else return;
    dalsiDetail=t+(o.typ==='ara' ? 3.63 : 1.6);
    naposledy.set(o,t+7+nahoda()*15);
  }

  // Slot sleduje stejný vůz i při předjíždění. Tři nejbližší motory
  // znějí přímo, vzdálenější se slévají v tlumený ruch ulice.
  function provoz(t,p,scena,stav) {
    for(const slot of vozy) slot.aktivni=false;
    let motoru=0, lidi=0, kroky=0, cyklista=false, dalky=0, kasna, nej=42;
    for(const o of scena?.zdroje || []) {
      if(o.stoji || o.dalka>106**2) continue;
      const auto=o.auto && o.typ!=='kolo';
      if(auto && motoru>=3) { dalky+=1/(1+o.dalka*.003); continue; }
      const mluvi=o.typ==='rozhovor' || o.typ==='ceka' || o.typ==='lavicka';
      const kraci=o.fazeKroku!=null && o.krok>.29 && o.dalka<64 && kroky<3;
      if(!kraci && !auto && !mluvi && !zvire.has(o.typ) && o.typ!=='foto' && o.typ!=='kolo') continue;
      const s=smerZvuku(p,o,scena.budova);
      if(s.r>115) continue;
      detail(t,o,s,stav.cas);
      if(kraci) {
        kroky++;
        const k=Math.floor(o.fazeKroku*2);
        if(doslap.has(o) && doslap.get(o)!==k) {
          const a=.87+.26*o.barva;
          const druh=stav.snih && stav.voda>.25 ? 'snih' : o.trasa?.pisek ? (stav.lezi>.45 ? 'snih' : 'pisek') : 'kamen';
          zvuk(t,a,a*.87,.31,(.121+.025*o.rychlost)*s.hlas,s.pan,vzorky.krok[druh],s.mez);
        }
        doslap.set(o,k);
      }
      if(o.typ==='kolo' && !cyklista && o.jizda>.29 && s.r<19) {
        cyklista=true;
        kolo ||= smycka(vzorky.retez,'lowpass',3100);
        kolo(t,.221*s.hlas*sat(o.jizda/3),s,Math.min(s.mez,3000),.43+.139*o.jizda);
      }
      if(auto) {
        motoru++;
        let slot=vozy.find(a=>a.o===o);
        if(!slot) {
          slot=vozy.find(a=>!a.aktivni && !scena.zdroje.includes(a.o)) || vozy.find(a=>!a.aktivni);
          if(!slot) {
            slot={ motor:smycka(vzorky.motor,'lowpass',920,0,true), kola:smycka(vzorky.sum,'bandpass',1110) };
            vozy.push(slot);
          }
          slot.o=o;
        }
        slot.aktivni=true;
        const v=o.jizda??o.rychlost, tezky=o.typ==='autobus'||o.typ==='dodavka';
        const otacky=(tezky ? .78 : o.typ==='riksa' ? 1.53 : 1.02)+.095*v;
        const posun=343/(343+omez(s.radialni,-30,30));
        slot.motor(t,(o.motor==='elektro'?.043:tezky ? .39 : .264)*s.hlas,s,Math.min(s.mez,650+93*v),otacky*posun*(.91+.18*o.barva),.06);
        slot.kola(t,.14*sat(v/10)*s.hlas*(1+.68*stav.voda),s,Math.min(s.mez,900+80*v),.96+.015*v);
      } else if(mluvi && lidi<3 && s.r<28) {
        const i=lidi++;
        hlasy[i] ||= smycka(vzorky.hlasy,'lowpass',1800);
        hlasy[i](t,.225*s.hlas,s,Math.min(s.mez,2120),.82+.53*o.barva);
      }
    }
    if(kolo && !cyklista) kolo(t,0);
    for(const slot of vozy) if(!slot.aktivni) {
      slot.motor(t,0); slot.kola(t,0); slot.o=null;
    }
    for(let i=lidi;i<hlasy.length;i++) hlasy[i](t,0);
    for(const o of scena?.voda || []) {
      const d=Math.hypot(o.x-p.x,o.z-p.z,o.y-p.y);
      if(d<nej) { nej=d; kasna=smerZvuku(p,o,scena.budova); }
    }
    ulice(t,.043*sat(dalky/2)/(1+p.vyska/22),strana(kraj.mesto,p));
    voda(t,kasna ? .183*kasna.hlas : 0,kasna,kasna ? Math.min(3250,kasna.mez) : 3250);
  }

  function nohy(t,p,stav,data) {
    const dt=omez(stav.cas-posledniCas,0,.12);
    posledniCas=stav.cas;
    if(!p.ridi && p.stoji && (p.rychlost>.09 || veVzduchu)) {
      const krok=delkaKroku(p.rychlost);
      faze+=dt*p.rychlost/krok;
      if(faze>=1 || veVzduchu) {
        faze%=1;
        const n=veVzduchu?1.32:1;
        const strana=stoji ? -.115 : .115;
        stoji=!stoji;
        const typ=pokryv(data,p.x,p.z);
        const cesta=podklad(p.x,p.z) || Number.isFinite(podklad.most(p.x,p.z,p.y));
        const druh=stav.snih&&stav.voda>.25 || stav.lezi>.45&&!cesta&&typ!==102 ? 'snih' : cesta||typ===102||typ===50 ? 'kamen' :
          [10,20,30,40,41,95].includes(typ) ? 'trava' : 'pisek';
        const vyska=.92+.15*nahoda(), hlas=n*(.27+.055*p.rychlost);
        zvuk(t,vyska,vyska*.85,.35,hlas,strana,vzorky.krok[druh]);
        if(stav.voda>.25 && !stav.snih)
          zvuk(t+.033,1.16,.85,.24,.055*hlas*stav.voda,strana,vzorky.sum,6100);
      }
    } else faze=.83;
    veVzduchu=!p.stoji;
  }

  function krok(p,stav,data) {
    const t=ctx.currentTime;
    if(minule!==data) {
      minule=data;
      podklad=povrchCesty(data);
      naposledy=new WeakMap();
      doslap=new WeakMap();
      rozlet=new WeakSet();
      prales=amazonie(data) || data.oblast?.prales===true;
      dalsiZaba=t+.42+nahoda()*1.14;
      dalsiProstredi=dalsi=0;
      posledniCas=stav.cas;
      faze=.83;
      veVzduchu=false;
      dalsiPtak=t+1+nahoda()*3;
    }
    nohy(t,p,stav,data);
    if(t<dalsi) return;
    dalsi=t+.052;
    if(t>=dalsiProstredi) {
      kraj=prostredi(p,data);
      dalsiProstredi=t+.27;
    }
    const scen=poslouchej(data);
    const vysoko=1/(1+p.vyska/24), hladina=1/(1+Math.max(0,p.y)/26);
    const vlneni=.5+.24*Math.cos(1.194*t)+.18*Math.cos(1.359*t)+.07*Math.sin(2.11*t);
    const more=sat(kraj.voda.vaha*.135)*hladina*(1-(stav.led?.[data.meta?.more ? 'more' : 'jezera'] || 0)), slabsi=data.waterLevel>3;
    const zelen=sat(kraj.les.vaha*.174), mesto=sat(kraj.mesto.vaha*.069);
    const prsi=stav.voda*(stav.snih ? .08 : 1);
    const vitrV=.46+.23*Math.sin(.51*t)+.2*Math.sin(.724*t)+.09*Math.sin(1.93*t);
    cil(ozvena.gain,mesto*.116*vysoko,t,.39);
    const odkud=-((stav.vitrX||0)*Math.cos(p.smer)+(stav.vitrZ||0)*Math.sin(p.smer));
    vitr(t,.034+.061*stav.vitr*vitrV+.0028*p.rychlost,.39*odkud+.12*Math.sin(.42*t),84+72*vitrV);
    listi(t,.098*stav.vitr*zelen*vysoko*(.28+vitrV),strana(kraj.les,p),1220+1200*vitrV);
    vlna(t,more*(slabsi ? .031:.188)*(.44+vlneni),strana(kraj.voda,p),180+124*vlneni);
    pena(t,more*(slabsi ? .052:.161)*(.19+vlneni**2),strana(kraj.voda,p),1170+1630*vlneni);
    dest[0](t,.113*prsi,-.63,4380+690*vitrV);
    dest[1](t,.113*prsi,.63,3660+1480*vlneni,.91);
    const tah=sat(p.rychlost/42+.47*Math.abs(p.vy)/18);
    jizda(t,p,stav,data);
    motor(t,p.leti ? .27+.23*tah:0,0,145+245*tah,1+.63*tah);
    proud(t,p.leti ? .073+.1*tah:0,0,1190+1480*tah);
    provoz(t,p,scen,stav);
    const podminky=kraj.sous && stav.voda<.27 && p.vyska<36 && Math.abs(data.origin[1])<67 &&
      p.y+data.waterLevel<3600;
    const chlad=stav.zdroj?.teplota!=null ? stav.zdroj.teplota<6 : stav.rok?.zima>.52;
    // Vlhký les při zemi má vlastní denní a noční vrstvy. Směry jsou
    // odvozené od porostu a břehů. Hra tím neurčuje druh žáby či cikády.
    if(prales && kraj.sous && !chlad && zelen>.09 && p.vyska<74) {
      const uteseni=zelen*vysoko*(1-.74*prsi), rozbresk=stav.soumrak||0;
      cikady ||= smycka(vzorky.cikady,'bandpass',4510,.68);
      cikady(t,uteseni*(.058+.071*stav.den+.033*rozbresk),strana(kraj.les,p),
        4120+530*vitrV,.902+.14*stav.den,.44);
      if(stav.den<.47 && t>dalsiZaba) {
        const smer=strana(kraj.voda.vaha>2 ? kraj.voda : kraj.les,p);
        const pan=omez(smer+(nahoda()-.5),-.89,.89);
        const f=.75+.52*nahoda();
        for(let i=0;i<3;i++)
          zvuk(t+.31*i,f,f*.92,.29,.066*uteseni,pan,vzorky.kvaknuti,2720);
        dalsiZaba=t+1.03+nahoda()*2.13;
      }
    } else if(cikady) cikady(t,0);
    if(podminky && stav.den>.65 && t>dalsiPtak && (zelen>.06 || kraj.trava.vaha>.3)) {
      const pan=omez(strana(kraj.les,p)+.55*(nahoda()-.5),-.86,.86), f=1530+1010*nahoda();
      const hlas=(chlad ? .013 : .025)*vysoko*(.45+zelen);
      for(let i=0;i<3;i++) {
        const hz=f*(i===1 ? 1.32 : 1+.17*nahoda());
        zvuk(t+.172*i,hz,hz*(i ? .84 : 1.3),.195,hlas,pan);
        zvuk(t+.172*i,hz*2.03,hz*(i ? 1.62 : 2.48),.17,hlas*.22,pan);
      }
      if(prales) {
        zvuk(t+.78,1160,1740,.29,.027*vysoko,-pan);
        zvuk(t+1.09,1430,1210,.42,.033*vysoko,-pan);
      }
      dalsiPtak=t+(4+nahoda()*9)*(1-.45*stav.soumrak)*(prales ? .51 : 1);
    }
    if(podminky && !chlad && t>dalsiHmyz && stav.den<.47 && Math.abs(data.origin[1])<54 &&
        (zelen>.18 || kraj.trava.vaha>2)) {
      const pan=omez(strana(kraj.trava,p)+.85*(nahoda()-.5),-.87,.87);
      const hz=3550+680*nahoda();
      for(let j=0;j<3;j++) for(let i=0;i<4;i++) {
        zvuk(t+.25*j+.044*i,hz,hz*.97,.047,.011*vysoko,pan);
      }
      dalsiHmyz=t+.99+nahoda()*1.14;
    }
  }
  return { krok, hlasitost(v){cil(hlavni.gain,.42*sat(v),ctx.currentTime,.028);} };
}

export function ozvuceni() {
  let ctx, scena, pauza=false, hlas=1, pripraveno=!window.AudioBuffer;
  // Kousek přípravy vzorků mezi dvěma snímky.
  function priprav(ms) {
    if(!pripraveno) pripraveno=chvili(pripravBanku(),ms);
  }
  function zapni() {
    if(ctx) return true;
    const Audio=window.AudioContext || window.webkitAudioContext;
    if(!Audio) return false;
    try {
      ctx=new Audio();
      scena=krajina(ctx);
      scena.hlasitost(hlas);
      pauza=false;
      ctx.resume().catch(()=>{});
      return true;
    } catch { zrus(); return false; }
  }
  function krok(p,stav,data,ticho) {
    if(!ctx) return;
    if(ticho!==pauza) {
      pauza=ticho;
      if(ticho) ctx.suspend().catch(()=>{});
      else ctx.resume().catch(()=>{});
    }
    if(!ticho) scena.krok(p,stav,data);
  }
  function zrus() {
    if(ctx) ctx.close().catch(()=>{});
    ctx=scena=null;
  }
  function hlasitost(v){
    if(Number.isFinite(v)){hlas=sat(v);scena?.hlasitost(hlas)}
    return hlas;
  }
  return { priprav, zapni, zrus, krok, hlasitost, zapnuto:()=>!!ctx };
}
