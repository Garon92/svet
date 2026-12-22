import { model } from './dily.js?v=816e3846';
import { povrchCesty } from './meritko.js?v=816e3846';
import { objev } from './objevy.js?v=816e3846';
import { omez, povrch, indexBudov } from './prostor.js?v=816e3846';

// Souřadnice na lomené ose podle ujetých metrů. Každý článek dostane
// dvě samostatná místa podvozků a v oblouku se natáčí nezávisle.
export function naTrati({body},u) {
  let a=0,b=body.length-1;
  while(b-a>1){
    const j=(a+b)>>1;
    if(body[j][3]>u)b=j;else a=j;
  }
  const [x,y,z,d]=body[a],[xx,yy,zz,e]=body[b], l=e-d;
  const t=omez((u-d)/l,0,1);
  return {x:x+(xx-x)*t,y:y+(yy-y)*t,z:z+(zz-z)*t,s:(xx-x)/l,c:(z-zz)/l};
}

// Obousměrný vůz na úseku zachyceném v mapě. Rozjezd i dobrzdění
// s konečným zrychlením, stání včetně konců, bez skoku na druhý konec.
export function obeh(trat) {
  let od=12,cas=0;
  const stanice=trat.stanice.map(t=>t.u).sort((a,b)=>a-b);
  const kroky=[];
  for(const cil of [...stanice.filter(s=>s<trat.delka-27),trat.delka-12]) {
    const d=cil-od;
    if(d<14)continue;
    const a=1.16,v=Math.min(13,Math.sqrt(d*a)),t=v/a,konec=t+d/v;
    kroky.push({od,cil,cas,t,konec,a,v});
    cas+=konec+7;
    od=cil;
  }
  return sec=>{
    const f=sec%(2*cas),u=f<cas?f:2*cas-f;
    for(const k of kroky) {
      const dt=u-k.cas;
      if(dt<k.t) return k.od+.5*k.a*dt*dt;
      if(dt<k.konec-k.t)return k.od+k.v*(dt-.5*k.t);
      if(dt<k.konec)return k.cil-.5*k.a*(k.konec-dt)**2;
      if(dt<k.konec+7)return k.cil;
    }
    return od;
  };
}

function clanek(k,stred) {
  const cervena=0xbb3027,krem=0xffefcf,sklo=0x284456,ram=0x263336;
  k(ram,0,.49,0,2.1,.56,6.42);
  k(cervena,0,.89,0,2.32,.82,6.53);
  k(sklo,0,1.93,0,2.28,1.28,6.47);
  k(krem,0,2.75,0,2.32,.42,6.54);
  k(0x586165,0,3.04,.05,1.79,.25,4.52);
  k(0xdeb255,0,1.29,0,2.34,.097,6.54);
  for(const s of [-1,1]){
    for(const z of [-2.4,-1.91,1.91,2.4])k(0x191d21,s*.76,.275,z,.18,.55,.44);
    for(const z of [-3.15,-1.89,-.82,.1,1.08,1.95,3.15])k(krem,s*1.14,1.94,z,.056,1.24,.099);
    k(ram,s*1.164,.493,0,.026,.13,6.43);
    k(0xf6eace,s*1.164,.668,.01,.03,.044,6.31);
    k(ram,s*1.147,2.284,0,.032,.043,6.45);
    for(const z of [-2.56,-1.34,.036,2.79])k(ram,s*1.157,1.34,z,.047,.061,.16);
    const d=stred ? .54 : 1.55;
    k(ram,s*1.16,1.47,d,.066,2.07,1.13);
    for(const z of [d-.267,d+.267]) {
      k(0xe4a334,s*1.205,1.45,z,.036,2.04,.491);
      k(sklo,s*1.23,1.77,z,.027,1.23,.422);
    }
    if(!stred) {
      k(ram,s*.794,.88,-3.281,.418,.26,.067);
      k(0xffedb6,s*.78,.87,-3.32,.305,.132,.066);
      k(0xff8821,s*1.044,.99,-3.287,.073,.092,.057);
      k(ram,s*1.187,2.411,-3.088,.32,.046,.039);
      k(ram,s*1.317,2.29,-3.09,.104,.276,.098);
      k(ram,s*.587,1.88,-3.273,.024,.809,.021);
    }
  }
  if(stred) {
    for(const s of [-1,1]){
      k(ram,0,1.7,s*3.48,2.14,2.44,.45);
      for(let j=0;j<4;j++) k(0x606465,0,1.68,s*(3.34+j*.12),2.19,2.5,.04);
    }
    k(0x292c30,0,3.59,.05,.077,.089,2.19,-.45);
    k(0x292c30,0,4.62,.05,.068,.087,2.27,.55);
    k(0x383a3f,0,5.21,-.91,1.84,.06,.12);
  }else{
    k(0x151f26,0,2.49,-3.26,1.67,.31,.05);
    for(let i=0;i<5;i++)k(0xeeb438,-.639+i*.241,2.5,-3.295,.207,.079,.037);
    k(0x141c21,0,1.367,-3.282,2.18,.098,.067);
    k(0x14202a,0,.744,-3.296,.48,.225,.082);
    k(0xa6a7a5,0,.738,-3.345,.26,.067,.028);
    k(ram,0,1.94,-3.26,.044,1.15,.048);
    k(ram,0,.497,-3.28,1.91,.163,.15);
  }
}

function karoserie(T,stred) {
  const geo=model(T,k=>clanek(k,stred));
  // Zaoblený přechod k čelnímu sklu, šikmá střecha a hladká spodní hrana.
  if(!stred) {
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      if(z> -2.63)continue;
      const t=omez((-z-2.63)/.6,0,1);
      const kraj=Math.abs(x)**3;
      p.setXYZ(i,x*(1-.056*t),y,z+t*(.095*kraj+.145*Math.max(0,y-1.6)+.21*Math.max(0,.785-y)));
    }
    geo.computeVertexNormals();
  }
  return geo;
}

function lakTramvaje(T,noc) {
  const m=new T.MeshPhongMaterial({vertexColors:true,shininess:25,specular:0x444952});
  m.onBeforeCompile=shader=>{
    shader.uniforms.tma=noc;
    shader.fragmentShader='uniform float tma;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 c=vColor.rgb;
      if(c.r>.93 && c.g>.77 && c.b<.54) totalEmissiveRadiance+=vec3(1.,.86,.59)*(.53+1.12*tma);
      if(c.r>.8 && c.g>.41 && c.g<.49) totalEmissiveRadiance+=vec3(.88,.47,.13)*(.53+.62*tma);
      if(c.r<.025 && c.g>.052 && c.b>.085) {
        vec3 r=reflect(-normalize(vViewPosition),normal);
        float lesk=smoothstep(-.17,.77,r.y);
        diffuseColor.rgb+=vec3(.12,.19,.28)*lesk;
        totalEmissiveRadiance+=tma*vec3(.366,.258,.141)*(.35+.56*lesk);
      }
    `);
  };
  return m;
}

function kolejnice(T,scena,trasy) {
  const body=[],odstiny=[];
  const lesk=new T.Color(0xadaeac),zlab=new T.Color(0x383937),kamen=new T.Color(0x756e63);
  const draty=[];
  for(const {body:p} of trasy) {
    let pred;
    for(let i=0;i<p.length;i++){
      const [x,y,z,u,ulice]=p[i];
      if(y<=.03) {pred=null;continue;}
      const od=p[Math.max(i-1,0)],do_=p[Math.min(i+1,p.length-1)];
      const dx=do_[0]-od[0],dz=do_[2]-od[2],d=Math.hypot(dx,dz)||1;
      const bod=[x,y,z,-dz/d,dx/d];
      if(pred){
        function pas(a,b,h,c) {
          function roh(q,r){
            body.push(q[0]+q[3]*r,q[1]+h,q[2]+q[4]*r);
            odstiny.push(c.r,c.g,c.b);
          }
          roh(pred,a);roh(pred,b);roh(bod,b);
          roh(pred,a);roh(bod,b);roh(bod,a);
        }
        if(!ulice) pas(-1.26,1.26,-.039,kamen);
        for(const s of [-.718,.718]) {
          pas(s-.104,s+.104,-.011,zlab);
          pas(s-.043,s+.043,.002,lesk);
        }
        draty.push(pred[0],pred[1]+5.22,pred[2],x,y+5.22,z);
      }
      pred=bod;
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(body,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(odstiny,3));
  geo.computeVertexNormals();
  const pasy=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  pasy.receiveShadow=true;
  pasy.userData.objev=objev.tramvaj;
  const vedeni=new T.BufferGeometry();
  vedeni.setAttribute('position',new T.Float32BufferAttribute(draty,3));
  scena.add(pasy,new T.LineSegments(vedeni,new T.LineBasicMaterial({color:0x363c3c,transparent:true,opacity:.57})));
}

export function tramvaje(T,scena,data,uspora) {
  const trasy=data.tramvaje;
  if(!trasy?.length) return ()=>{};
  kolejnice(T,scena,trasy);
  const zem=povrch(data),dum=indexBudov(data.domy),cesta=povrchCesty(data);
  const material=new T.MeshLambertMaterial({vertexColors:true});
  const zastavky=model(T,k=>{
    for(const a of trasy)for(const {x,z,u} of a.stanice) {
      const p=naTrati(a,u),pravo=(x-p.x)*p.c+(z-p.z)*p.s;
      const d=Math.abs(pravo)>1.78?pravo:Math.sign(pravo||1)*1.95;
      const v=p.x+d*p.c,w=p.z+d*p.s,h=Math.max(p.y-.05,zem(v,w));
      if(h<=0 || dum(v,w)>h) continue;
      const smer=-Math.atan2(p.s,p.c);
      k(0xbc3332,v,h+1.53,w,.085,3.06,.085);
      k(0x2868a8,v,h+2.86,w,.54,.56,.11,0,smer);
      k(0xfaf8e8,v,h+2.86,w,.43,.41,.122,0,smer);
      k(0x15344a,v,h+2.86,w,.28,.18,.134,0,smer);
      k(0xf6f3eb,v,h+1.55,w,.31,.57,.09,0,smer);
    }
  });
  const oznacniky=new T.Mesh(zastavky,material);
  oznacniky.userData.objev=objev.staniceTram;
  scena.add(oznacniky);
  const sloupy=model(T,k=>{
    for(const a of trasy)for(let u=13;u<a.delka-8;u+=43) {
      const p=naTrati(a,u),smer=-Math.atan2(p.s,p.c);
      for(const d of [4.67,-4.67,6.91,-6.91,2.21,-2.21]) {
        const x=p.x+p.c*d,z=p.z+p.s*d,h=zem(x,z);
        if(h<=0 || Math.abs(h-p.y)>1.4 || dum(x,z)>h || Math.abs(cesta(x,z)-.048)<.0001)continue;
        const vyska=p.y+5.88-h;
        k(0x4c575c,x,h+vyska*.5,z,.127,vyska,.127);
        k(0x384343,(x+p.x)*.5,p.y+5.46,(z+p.z)*.5,Math.abs(d)+.38,.064,.071,0,smer);
        k(0x384343,p.x,p.y+5.33,p.z,.06,.22,.06);
        break;
      }
    }
  });
  scena.add(new T.Mesh(sloupy,material));
  const vozy=trasy.filter(a=>a.jezdi && a.delka>94).map(a=>({
    a, poloha:obeh(a), dal:Math.min(...a.body.map(([x,,z])=>x*x+z*z))
  })).sort((a,b)=>a.dal-b.dal).slice(0,uspora?5:10);
  if(!vozy.length)return ()=>{};
  const celo=karoserie(T,false),spoj=karoserie(T,true);
  const tma={value:0},lak=lakTramvaje(T,tma);
  for(const [i,v] of vozy.entries()){
    v.posun=i*38+v.a.delka*.046;
    v.vozy=[celo,spoj,celo].map(g=>{
      const m=new T.Mesh(g,lak);
      m.userData.objev=objev.tramvaj;
      m.castShadow=true;
      scena.add(m);
      return m;
    });
  }
  return (cas,p,noc=0)=>{
    tma.value=noc;
    for(const v of vozy) {
      const u=v.poloha(cas+v.posun);
      for(const [i,m] of v.vozy.entries()) {
        const t=u+(1-i)*6.92;
        const a=naTrati(v.a,t-2.18),b=naTrati(v.a,t+2.18);
        m.visible=Math.hypot(a.x-p.x,a.z-p.z)<730;
        if(!m.visible)continue;
        m.position.set((a.x+b.x)*.5,(a.y+b.y)*.5+.03,(a.z+b.z)*.5);
        m.rotation.set(Math.atan2(b.y-a.y,4.36)*(i===2?-1:1),-Math.atan2(b.x-a.x,a.z-b.z)+(i===2?Math.PI:0),0,'YXZ');
      }
    }
  };
}
