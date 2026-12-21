// Každé panorama navíc zkontrolujeme vpravo, vzadu a vlevo. Tyto pohledy
// vyhodnocujeme zvlášť, aby tolikrát nezvýšily váhu jediného místa.
function boky(k){
  if(!k.pano)return [];
  return [90,180,270].map(u=>({...k,key:k.key+'-'+u,heading:(k.heading+u)%360,tilt:0,roll:0,
    vyrez:{u,sklon:k.tilt,otoceni:k.roll}}));
}

// Samostatná funkce přenášená Playwrightem. Vstupem je směr relativně
// ke středu panoramatu. Vzorkujeme přímo originál v equirektangulární projekci.
function panorama({k,img,ctx,w,h}){
  const a=img.width,b=img.height,rad=Math.PI/180;
  const c=new OffscreenCanvas(a,b).getContext('2d');
  c.drawImage(img,0,0);
  const src=c.getImageData(0,0,a,b).data, out=ctx.createImageData(w,h);
  const {u=0,sklon=0,otoceni=0}=k.vyrez||{};
  const co=Math.cos(u*rad),si=Math.sin(u*rad);
  const cp=Math.cos(sklon*rad),sp=Math.sin(sklon*rad);
  const cr=Math.cos(otoceni*rad),sr=Math.sin(otoceni*rad);
  const f=w*.5/Math.tan(k.fov*rad/2);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const dx=x+.5-w*.5,dy=h*.5-y-.5;
    const r=co*dx+si*f,t=co*f-si*dx,m=cp*dy-sp*t;
    const X=cr*r+sr*m,Y=cr*m-sr*r,Z=cp*t+sp*dy;
    const i=(a*(1.5+Math.atan2(X,Z)/(2*Math.PI))-.5)%a;
    const j=b*(.5-Math.atan2(Y,Math.hypot(X,Z))/Math.PI)-.5;
    const n=4*(Math.floor(j)*a+Math.floor(i)), soused=Math.floor(i)===a-1?-4*(a-1):4;
    const kx=i%1, ky=j%1;
    for(let l=0;l<4;l++){
      const p=n+l,q=p+4*a;
      out.data[(y*w+x)*4+l]=(1-ky)*((1-kx)*src[p]+kx*src[p+soused])+ky*((1-kx)*src[q]+kx*src[q+soused]);
    }
  }
  ctx.putImageData(out,0,0);
}
// U běžné fotografie kompas občas zachycuje jiný směr než objektiv.
// Doplňkové směry hry slouží pouze k prohlídce, nevstupují do hodnocení.
function rozhled(k){
  if(k.pano)return [];
  return Array.from({length:8},(_,i)=>({...k,key:k.key+'-smer-'+i*45,heading:(k.heading+i*45)%360}));
}
module.exports={boky,panorama,rozhled};
