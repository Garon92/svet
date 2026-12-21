// Střední a spodní patro tropického lesa. Místo několika shodných
// kuželů jsou velké listy ohnuté podél střední žilky, s vlastními okraji.
// Rozměry jsou v metrech, liány a náběhy přebírají měřítko svého kmene.
export function tropickeRostliny(typ,bod,rng) {
  function list(x,y,z,a,r,h,sirka,ohyb,c,k=1,n=7) {
    const dx=Math.cos(a),dz=Math.sin(a);
    function uzel(t,s) {
      const w=s*sirka*(.02+Math.sin(Math.PI*t)**.76)*(.85+.3*t);
      const d=r*t*(.83+.17*t);
      const pozice=[x+d*dx-w*dz,y+h*t+ohyb*4*t*(1-t)-Math.abs(w)*(.32+.14*Math.sin(16*t+a)),z+d*dz+w*dx];
      bod(pozice,c,(.45+.73*t+.07*Math.sin(a)-.08*s)*k,t,s);
    }
    for(let i=0;i<n;i++) for(const s of [-1,1]){
      const t=i/n,u=(i+1)/n;
      uzel(t,0);uzel(t,s);uzel(u,0);
      uzel(u,0);uzel(t,s);uzel(u,s);
    }
  }
  function liana(krivka,n,r,c,listecky) {
    let od=krivka(0);
    for(let i=1;i<=n;i++){
      const doBodu=krivka(i/n);
      for(const u of [0,1.57]){
        const okraj=(p,s)=>bod([p[0]+Math.cos(u)*s*r,p[1],p[2]+Math.sin(u)*s*r],c,.7+s*.22);
        okraj(od,1);okraj(od,-1);okraj(doBodu,1);
        okraj(doBodu,1);okraj(od,-1);okraj(doBodu,-1);
      }
      if(listecky && i%3!==0) list(...doBodu,i*2.39,.23+rng()*.16,-.19,.114,.11,i%2?0x4e8627:0x79a838,.95,3);
      od=doBodu;
    }
  }
  if(typ===15){
    // Patro širokých listů ve stínu menších stromů. Čepele vyrůstají
    // z konce nakloněného řapíku a stáčejí se dolů k okolnímu opadu.
    for(let i=0;i<8;i++){
      const a=i*2.39,b=.2+rng()*.49,h=.49+.94*rng();
      const stonek=t=>[b*t*Math.cos(a),t*h+.31*t*(1-t)-.034,b*t*Math.sin(a)];
      liana(stonek,3,.014,0x345b2b,false);
      list(...stonek(1),a,.62+rng()*.54,-.22-.33*b,.169+.14*rng(),.19+.13*rng(),
        [0x205d31,0x326b28,0x527f38,0x39752b][i%4],.88+.23*rng(),5);
    }
  }else if(typ===8){
    // Široké listy s květenstvím nad trsem.
    for(let i=0;i<10;i++){
      const a=i*2.399, t=i/10, r=.83+.43*rng()-.55*t;
      list(0,-.06,0,a,r,.51+t*1.41,.137+.11*rng(),.37+.28*rng(),
        [0x21602f,0x498c31,0x66942e,0x286635][i%4]);
    }
    const stonek=t=>[.15*t,1.39*t,-.1*t];
    liana(stonek,3,.011,0x598531,false);
    for(let i=0;i<5;i++) list(...stonek(.8+i*.046),i*3.14,.122-i*.014,.077,.039,.024,i%2?0xff9013:0xd43b13,1.25,3);
  }else if(typ===9){
    // Mladá palma, jednotlivé úkrojky se sklápějí od osy ke špičce.
    for(let i=0;i<7;i++){
      const a=i*2.39,r=1.48-.101*i,h=.23+i*.197;
      const stonek=t=>[Math.cos(a)*t*r,h*t+2.9*t*(1-t)-.04,Math.sin(a)*t*r];
      liana(stonek,6,.008,0x738a32,false);
      for(let j=2;j<=9;j++) for(const s of [-1,1]){
        const k=Math.sin(j*.29),t=j/10;
        list(...stonek(t),a+s*(.82+.31*k),.13+.45*k,.22-.61*t,.062*k,.104,
          i%2?0x4a8626:0x276f35,.89+.35*t,3);
      }
    }
  }else if(typ===10 || typ===11){
    // Deskovité kořeny. Zužují se do terénu po obou stranách.
    for(let i=0;i<5;i++){
      const a=i*2.39,r=1.16+rng()*.76,dx=Math.cos(a),dz=Math.sin(a);
      const k=.74+.87*rng();
      for(const s of [-1,1]){
        const q=(d,v,w,jas)=>bod([dx*d-dz*w*s,v,dz*d+dx*w*s],0x72583d,jas);
        q(.31,2.1*k,.025,.79); q(.34,-.16,.22,.33); q(.93,.51*k,.042,.65);
        q(.93,.51*k,.042,.65); q(.34,-.16,.22,.33); q(r,-.19,.075,.39);
      }
    }
    for(let i=0;i<3;i++){
      const t=2.39*i+.46,y=.83+i*1.39+rng();
      const pole=t=>[(.57+.12*Math.sin(19*t))*Math.cos(t*9+i*2.1)+.24*t,
        t*6,(.57+.13*Math.cos(23*t))*Math.sin(t*9+i*2.1)];
      if(i===1 || typ===10) liana(pole,22,.031,0x4e592b,i===1);
      for(let j=0;j<12;j++)list(.52*Math.cos(t)+.1,y,.52*Math.sin(t),t+(j-6)*.27,
        .31+rng()*.5,j*.072-.45,.079,.26, j%2 ? 0x77a031 : 0x3e872e,.99,4);
    }
  }else{
    // Opad, drobné semenáčky a výhony srdčitých listů.
    for(let i=0;i<19;i++){
      const x=rng()*1.8-.9,z=rng()*1.8-.9;
      list(x,-.004,z,i*2.39,.16+rng()*.19,.01,.067,.028,
        [0x90622d,0xbc8e48,0x64482c,0x796f26][i%4],1,3);
    }
    for(let i=0;i<9;i++) list(0,-.03,0,i*2.4,.4+rng()*.33,.064+rng()*.27,.15,.13,i%2?0x548624:0x346738,.86,4);
  }
}
