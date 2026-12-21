import { model } from './dily.js?v=52053080';

// Lokální počátek je uprostřed vozu ve výšce očí. Volant se přesune
// před řidiče podle směru provozu. Jedna textura nese obě stupnice.
function pristroje(T) {
  const panel=document.createElement('canvas');
  panel.width=512;panel.height=136;
  const g=panel.getContext('2d');
  const kresli=(x,v,max,barva)=>{
    const u=q=>Math.PI*(.86+1.28*q);
    g.strokeStyle='#253843';g.lineWidth=7;
    g.beginPath();g.arc(x,78,59,u(0),u(1));g.stroke();
    g.strokeStyle=barva;
    g.beginPath();g.arc(x,78,59,u(0),u(Math.min(1,v/max)));g.stroke();
    g.strokeStyle='#d5efff'; g.lineWidth=2;
    for(let i=0;i<=24;i++) {
      const t=u(i/24),r=i%3?50:43;
      g.beginPath();g.moveTo(x+r*Math.cos(t),78+r*Math.sin(t));
      g.lineTo(x+54*Math.cos(t),78+54*Math.sin(t));g.stroke();
    }
    const a=u(Math.min(1,v/max));
    g.strokeStyle='#ff8055';g.lineWidth=4;
    g.beginPath();g.moveTo(x,78);g.lineTo(x+50*Math.cos(a),78+50*Math.sin(a));g.stroke();
    g.fillStyle='#8899a6';g.beginPath();g.arc(x,78,7,0,Math.PI*2);g.fill();
  };
  const mapa=new T.CanvasTexture(panel);
  mapa.colorSpace=T.SRGBColorSpace;
  mapa.minFilter=T.LinearFilter;
  mapa.generateMipmaps=false;
  const m=new T.Mesh(new T.PlaneGeometry(.391,.104),new T.MeshBasicMaterial({map:mapa}));
  let posledni;
  function nastav(v) {
    const rychlost=Math.round(v*3.6);
    if(rychlost===posledni)return;
    posledni=rychlost;
    g.fillStyle='#08111a';g.fillRect(0,0,512,136);
    kresli(93,Math.abs(rychlost),140,'#60d6c6');
    kresli(419,.9+Math.abs(v)*.16,7,'#ffc079');
    g.fillStyle='#ffffff';g.font='bold 64px system-ui';g.textAlign='center';
    g.fillText(String(Math.abs(rychlost)),256,76);
    g.fillStyle='#b8e3fc';g.font='bold 22px system-ui';
    g.fillText((rychlost<0?'R':rychlost>0?'D':'P')+'    km/h',256,111);
    mapa.needsUpdate=true;
  }
  return {m,nastav,mapa};
}

export function interier(T,vuz,vlevo) {
  const skupina=new T.Group();
  const misto=(vlevo?1:-1)*vuz.sirka*.19,w=vuz.sirka*.5,tmava=0x171b21,ram=0x30363c;
  const g=model(T,k=>{
    k(ram,0,-.483,-.786,2*w,.286,.48);
    k(0x46525c,0,-.459,-.533,2*w,.11,.07);
    k(tmava,0,-.294,-.995,2*w,.049,.35);
    k(tmava,misto,-.277,-.754,.48,.175,.101);
    k(0x090d11,misto,-.193,-.713,.48,.024,.169,-.078);
    k(0x13181c,0,-.387,-.534,.23,.253,.057);
    for(const s of [-1,1]){
      const x=s*(w-.065);
      k(ram,x,-.51,0,.13,.5,1.52);
      k(0x69757a,x,-.266,0,.14,.026,1.52);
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
    for(const s of [-1,1]){
      k(tmava,.105*s,0,0,.134,.033,.031);
      k(0xa3a5a9,.116*s,-.012,.011,.084,.007,.008);
    }
    k(tmava,0,-.11,0,.034,.113,.035);
  }),mat);
  otoc.position.set(misto,-.333,-.53);
  otoc.rotation.x=-.316;
  volant.add(kruh,ramena);otoc.add(volant);
  const budiky=pristroje(T);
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
      volant.rotation.z=-rejdy*3.65;
      budiky.nastav(v);
    },
    zrus(){
      skupina.removeFromParent();
      skupina.traverse(o=>o.geometry?.dispose());
      mat.dispose();kruh.material.dispose();budiky.m.material.dispose();budiky.mapa.dispose();
    },
  };
}
