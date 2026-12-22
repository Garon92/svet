import { stavebnice } from './zivot-modely.js?v=ea4e5840';

// Lokální souřadnice větve. Osa −Z od kmene, rovná část pro úchop
// prstů měří 1,62 m. Větev zůstává na místě i po vzletu ptáka.
export function vetve(T,scena,limit) {
  const {tyc,list,spoj}=stavebnice(T);
  const drevo=0x59402a;
  tyc(drevo,[0,-.496,0],[.04,-.141,-.72],.137);
  tyc(0x533b27,[.04,-.141,-.72],[0,-.079,-1.23],.101);
  tyc(drevo,[0,-.079,-1.16],[0,-.077,-2.81],.079);
  tyc(0x674529,[0,-.077,-2.76],[-.217,.035,-3.464],.063,true);
  for(const s of [-1,1]) {
    const z=s===1 ? -2.732:-1.07;
    const c=s===1 ? 0x417337:0x48782d;
    tyc(0x584528,[0,-.096,z],[.64*s,.104,z-.61],.043,true);
    for(let i=0;i<5;i++) {
      const t=i*.21,a=s*(.38+.27*t),b=.024+.129*t,d=z-.31-.276*t;
      const r=s*Math.cos(i*2.39),u=Math.sin(i*2.39),l=.27+.088*t;
      list(c,0x354d23,[[a,b,d],[a+.15*r-.075*u,b+.044,d+.15*u+.075*r],[a+l*r,b-.117,d+l*u],
        [a+.15*r+.075*u,b+.044,d+.15*u-.075*r]]);
    }
  }
  const geo=spoj(),mat=new T.MeshLambertMaterial({vertexColors:true});
  const sit=new T.InstancedMesh(geo,mat,limit),m=new T.Object3D();
  sit.name='Větve pod korunami';
  sit.raycast=()=>{};
  sit.castShadow=true;
  sit.count=0;
  sit.visible=false;
  sit.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scena.add(sit);
  const hotove=new Set();
  return {
    zacni(){sit.count=0;hotove.clear();},
    pridej(v) {
      if(!v || hotove.has(v) || sit.count>=limit) return;
      hotove.add(v);
      m.position.set(v.x,v.y,v.z);
      m.rotation.y=Math.atan2(-v.dx,-v.dz);
      m.updateMatrix();
      sit.setMatrixAt(sit.count++,m.matrix);
    },
    hotovo(){
      sit.visible=sit.count>0;
      if(!sit.visible) return;
      sit.instanceMatrix.needsUpdate=true;
      sit.computeBoundingSphere();
    },
    zrus(){sit.removeFromParent();sit.dispose();geo.dispose();mat.dispose();},
  };
}
