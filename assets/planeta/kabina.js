import { stavebnice } from './zivot-modely.js?v=12371438';
import { model } from './dily.js?v=12371438';

// Lokální počátek je uprostřed vozu ve výšce očí. Volant se přesune
// před řidiče podle směru provozu. Jedna textura nese obě stupnice.
export function stupnice(vuz,p,v) {
  const motor=p.motor??vuz.motor;
  const max=motor==='elektro'?12000:motor==='nafta'?5000:7000;
  return {max,rychlost:Math.round(Math.abs(v)*3.6),stupen:p.stupen??(v<0?'R':v>0?'D':'P'),
    otacky:Math.max(0,Math.round((p.otacky||0)/25)*25)};
}

function pristroje(T,vuz,stary) {
  const panel=document.createElement('canvas');
  panel.width=768;panel.height=224;
  const g=panel.getContext('2d');
  const svetla=stary?'#fce5b5':'#eaf4fb', lem=stary?'#ffbf6b':vuz.motor==='elektro'?'#65e7bd':'#76cefa';
  const kresli=(x,v,max,pocet,barva)=>{
    const u=q=>Math.PI*(.783+1.434*q);
    g.strokeStyle='#243338';g.lineWidth=9;
    g.beginPath();g.arc(x,119,102,u(0),u(1));g.stroke();
    if(stary && max>180) {
      g.strokeStyle='#ef6d4a';
      g.beginPath();g.arc(x,119,102,u(.84),u(1));g.stroke();
    } else {
      g.strokeStyle=barva;
      g.beginPath();g.arc(x,119,102,u(0),u(Math.min(1,v/max)));g.stroke();
    }
    g.strokeStyle=svetla;g.fillStyle=svetla;
    g.font='bold 19px system-ui';
    for(let i=0;i<=pocet*4;i++) {
      const t=u(i/(pocet*4)),r=i%4?91:82;
      g.lineWidth=i%4?2:4;
      g.beginPath();g.moveTo(x+r*Math.cos(t),119+r*Math.sin(t));
      g.lineTo(x+98*Math.cos(t),119+98*Math.sin(t));g.stroke();
      if(!(i%4)) g.fillText(String(max*i/(4*pocet)/(max>180?1000:1)),x+66*Math.cos(t),125+66*Math.sin(t));
    }
    const a=u(Math.min(1,v/max));
    g.strokeStyle='#ff8055';g.lineWidth=5;
    g.beginPath();g.moveTo(x-14*Math.cos(a),119-14*Math.sin(a));g.lineTo(x+93*Math.cos(a),119+93*Math.sin(a));g.stroke();
    g.fillStyle='#8899a6';g.beginPath();g.arc(x,119,11,0,Math.PI*2);g.fill();
    g.fillStyle=barva;g.font='600 19px system-ui';
    g.fillText(max>180?'× 1000':'km/h',x,197);
  };
  const mapa=new T.CanvasTexture(panel);
  mapa.colorSpace=T.SRGBColorSpace;
  mapa.minFilter=T.LinearFilter;
  mapa.generateMipmaps=false;
  const m=new T.Mesh(new T.PlaneGeometry(.359,.109),new T.MeshBasicMaterial({map:mapa,toneMapped:false}));
  let posledni;
  function nastav(p,v) {
    const {max,rychlost,otacky,stupen}=stupnice(vuz,p,v);
    const k=rychlost+' '+stupen+' '+otacky;
    if(k===posledni)return;
    posledni=k;
    g.fillStyle=stary?'#151310':'#08111a';g.fillRect(0,0,768,224);
    g.textAlign='center';
    kresli(139,rychlost,160,8,lem);
    kresli(629,otacky,max,max===12000?6:max/1000,stary?lem:'#ffc079');
    g.fillStyle=svetla;g.font='bold 97px system-ui';
    g.fillText(String(rychlost),384,109);
    g.fillStyle=lem;g.font='bold 30px system-ui';
    g.fillText('km/h',384,149);
    g.fillStyle=stupen==='R'?'#f38056':lem;
    g.fillRect(336,162,96,55);g.fillStyle='#0e151a';
    g.font='bold 45px system-ui';
    g.fillText(String(stupen),384,206);
    mapa.needsUpdate=true;
  }
  return {m,nastav,mapa};
}

// Rukavice cestovatele obepínají věnec. Po velkém rejdu řidič
// přehmátne, takže se paže při parkování nikdy nepřekříží.
function ruce(T) {
  const m=stavebnice(T), navy=0x172b43, hadice=0x1d526c, lem=0x8cabb1;
  for(const s of [-1,1]) {
    const x=s*.181;
    m.oval(navy,x+s*.012,.003,.017,.041,.067,.039,-.24);
    m.oval(hadice,x+s*.026,.002,.038,.03,.046,.026,-.197);
    for(let i=0;i<4;i++) {
      const y=.035-.02*i;
      m.oval(navy,x+s*.019,y,-.008,.025,.013,.024);
      m.oval(0x263954,x-.004*s,y,-.021,.028,.012,.014);
    }
    m.oval(0x223650,x-s*.018,.021,.028,.021,.048,.02,.23,-s*.44);
    const a=[x+s*.031,-.052,.063],b=[x+s*.114,-.283,.266];
    m.tyc(0xdacfbf,a,b,.059);
    m.tyc(navy,[x+s*.014,-.028,.037],[x+s*.042,-.092,.094],.053);
    m.tyc(lem,[x+s*.034,-.077,.082],[x+s*.039,-.086,.092],.055);
    m.tyc(hadice,[x+s*.037,-.087,.092],[x+s*.045,-.108,.109],.062);
  }
  return m.spoj();
}

export function interier(T,vuz,vlevo) {
  const skupina=new T.Group();
  const misto=(vlevo?1:-1)*vuz.sirka*.19,w=vuz.sirka*.5,tmava=0x171b21,ram=0x30363c;
  const stary=vuz.stari>=20 || vuz.druh==='klasik';
  const dekor=stary?0x88573a:vuz.motor==='elektro'?0x3c878b:0x69757a;
  const g=model(T,k=>{
    k(ram,0,-.483,-.786,2*w,.286,.48);
    k(0x46525c,0,-.459,-.533,2*w,.11,.07);
    k(dekor,0,-.364,-.532,2*w,.036,.047);
    k(0xb7bdbe,0,-.385,-.522,2*w,.005,.033);
    k(tmava,0,-.276,-.494,.052,.025,.022);
    k(0xc62823,0,-.276,-.48,.018,.009,.005);
    k(tmava,0,-.294,-.995,2*w,.049,.35);
    k(tmava,misto,-.277,-.754,.48,.175,.101);
    k(0x090d11,misto,-.193,-.713,.48,.024,.169,-.078);
    k(0x13181c,0,-.387,-.534,.23,.253,.057);
    for(const s of [-1,1]){
      const x=s*(w-.065);
      k(ram,x,-.51,0,.13,.5,1.52);
      k(dekor,x,-.266,0,.14,.026,1.52);
      k(tmava,x-s*.071,-.326,-.132,.021,.033,.22);
      k(0x9dacab,x-s*.086,-.325,-.132,.025,.016,.146);
      k(0x393e41,x,.036,-.704,.104,1.011,.092,.68);
      k(tmava,x-s*.061,.034,-.704,.021,1.017,.12,.68);
      k(tmava,x,.015,.44,.121,.81,.149);
      for(let i=0;i<5;i++) k(tmava,s*(w-.23),-.32-i*.017,-.542,.15,.011,.036);
      k(0x172125,s*.059,-.336,-.494,.09,.13,.03);
      for(let i=0;i<4;i++) k(0x536064,s*.059,-.296-i*.025,-.472,.075,.006,.02);
      k(0x3f454b,misto+s*.249,-.253,-.73,.041,.092,.075);
    }
    k(0x3f4041,0,.378,0,w*2,.08,1.96);
    k(0x1b242c,0,-.18,.911,2*w,.27,.11);
  });
  const mat=new T.MeshPhongMaterial({vertexColors:true,shininess:17,emissive:0x10131a});
  const palubka=new T.Mesh(g,mat);
  const otoc=new T.Group(),volant=new T.Group();
  const kruh=new T.Mesh(new T.TorusGeometry(.181,.019,10,52),new T.MeshPhongMaterial({color:0x23282c,shininess:32,emissive:0x0b0c0e}));
  const ramena=new T.Mesh(model(T,k=>{
    k(ram,0,-.017,0,.143,.093,.069);
    k(0xa6a7a5,0,.012,.034,.051,.016,.005);
    k(0x385265,0,.012,.037,.039,.008,.003);
    for(const s of [-1,1]){
      k(tmava,.105*s,0,0,.134,.042,.031);
      if(!stary) for(let j=0;j<3;j++) k(0x7d8e94,s*(.092+.015*j),.009,.019,.009,.008,.006);
      k(0xa3a5a9,.116*s,-.012,.011,.084,.007,.008);
    }
    k(tmava,0,-.11,0,.034,.113,.035);
  }),mat);
  otoc.position.set(misto,-.302,-.53);
  otoc.rotation.x=-.316;
  const rukavice=new T.Mesh(ruce(T),mat);
  volant.add(kruh,ramena);otoc.add(volant,rukavice);
  const budiky=pristroje(T,vuz,stary);
  budiky.m.position.set(misto,-.263,-.695);budiky.m.rotation.x=-.18;
  skupina.add(palubka,otoc,budiky.m);
  const oko=new T.Vector3();
  return {
    skupina,
    krok(p,kamera,rejdy,v,videt) {
      skupina.visible=videt;
      if(!videt)return;
      skupina.rotation.set(p.svahVozu||0,-p.smer,p.naklonVozu||0,'YXZ');
      skupina.position.set(p.x,p.y+p.sedadlo,p.z);
      oko.set(misto,0,0).applyQuaternion(skupina.quaternion);
      kamera.position.copy(skupina.position).add(oko);
      volant.rotation.z=-.909*Math.tanh(rejdy*3.8);
      rukavice.rotation.z=-.42*Math.tanh(rejdy*5.61);
      budiky.nastav(p,v);
    },
    zrus(){
      skupina.removeFromParent();
      skupina.traverse(o=>o.geometry?.dispose());
      mat.dispose();kruh.material.dispose();budiky.m.material.dispose();budiky.mapa.dispose();
    },
  };
}
