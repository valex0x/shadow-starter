// Bloom | 6 seconds | 9:16. A single drop wakes the garden.
(() => {
  "use strict";
  const pi=Math.PI, tau=2*pi;
  const petal=["#ffebbc","#ffa464","#f94b43","#a32354"];
  const leaf=["#8cd39a","#138773","#0d4e59"];
  function gradient(g,colors){
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v)); return g;
  }
  function oval(c,x,y,a,b,col,rot=0){
    c.fillStyle=col; c.beginPath(); c.ellipse(x,y,a,b,rot,0,tau); c.fill();
  }
  function trail(c,pts,col,width){
    c.strokeStyle=col;c.lineWidth=width;c.lineCap="round";c.beginPath();
    c.moveTo(pts[0],pts[1]); c.bezierCurveTo(...pts.slice(2)); c.stroke();
  }
  function halo(c,x,y,r,col) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+"00");
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  // A midrib, two curved edges and veins. Local +y points toward the flower base.
  function blade(c,x,y,angle,L,W,palette,bend,veins) {
    if(L<1||W<1)return;
    c.save();c.translate(x,y);c.rotate(angle);
    c.beginPath();c.moveTo(0,0);
    c.bezierCurveTo(-W*.73,-L*.34,bend-W,-L*.82,bend,-L);
    c.bezierCurveTo(bend+W,-L*.84,W*.73,-L*.32,0,0);
    c.fillStyle=gradient(c.createLinearGradient(-W,-L,0,0),palette);c.fill();
    c.clip();
    c.lineWidth=1.4;c.strokeStyle="#ffe69f64";c.stroke();
    c.fillStyle="#43254a26";c.beginPath();c.moveTo(0,0);
    c.bezierCurveTo(-W*.2,-L*.37,bend+W*.12,-L*.62,bend,-L);
    c.lineTo(W*2+Math.abs(bend),-L);c.lineTo(W*2+Math.abs(bend),0);c.fill();
    for(let i=-veins;i<=veins;i++){
      const d=i/veins;
      trail(c,[0,1,d*W*.35,-L*.3,bend+d*W*.79,-L*.63,bend+d*W*.55,-L*.95],
        i===0?"#fff7b787":"#fff1c12a",i===0?1.6:.9);
    }
    c.restore();
  }
  function moth(c,x,y,t,n){
    c.save();c.translate(x,y);c.rotate(-.24+.05*Math.sin(t*2));
    for(let j of [-1,1]){
      c.save();c.scale(j*(.55+.40*Math.cos(n*.75)),1);
      blade(c,0,4,1.08,93,42,["#fffce2","#ffcc65","#df6451"],-12,7);
      blade(c,0,8,1.86,63,33,["#fffacc","#ffc05e","#e7573a"],-2,5);
      oval(c,55,-25,7,10,"#5b3349",.55);oval(c,57,-26,3,5,"#ffecc4",.55);
      c.restore();
      trail(c,[0,-12,j*4,-30,j*19,-22,j*19,-36],"#192d43",1.8);
    }
    oval(c,0,4,5,20,"#432440");oval(c,0,-12,7,7,"#311f3b");c.restore();
  }
  function garden(s) {
    const {ctx:c,n,random:r,layer}=s;
    const wind=Math.sin(n*.078),sun=s.ease(29,101);
    layer(0,()=>{
      c.fillStyle=gradient(c.createLinearGradient(0,0,0,1280),["#10274a","#486385","#c97683","#fac57e"]);
      c.fillRect(0,0,720,1280);
      c.globalAlpha=sun;
      c.fillStyle=gradient(c.createLinearGradient(0,0,0,1160),["#345c80","#f58978","#ffdb93","#6e8083"]);
      c.fillRect(0,0,720,1280);
      c.globalAlpha=1;
      const sy=835-500*sun;
      halo(c,350,sy,520,"#ffcf6abc");oval(c,350,sy,179,179,"#fff2bfbd");
      for(let i=0;i<29;i++){
        const y=190+r(i*5)*680;
        oval(c,(r(i)*1100+n*.36)%1100-100,y,20+r(i+89)*240,1+r(i*7)*3,"#ffe6c332");
      }
    });
    for(let j=0;j<4;j++)layer(.24+j*.18,()=>{
      c.fillStyle=["#84537b63","#635274","#2b4a63","#143d50"][j];
      c.beginPath();c.moveTo(-120,1500);
      for(let i=-36;i<=264;i++){
        const x=i*4;
        const y=714+j*86+68*Math.sin(i*.031+j*2)+29*Math.sin(i*.075+j);
        c.lineTo(x,y-(j===0?0:19*r(i+93*j)));
      }
      c.lineTo(1340,1500);c.fill();
    });
    for(let j=0;j<2;j++)layer(.65+.18*j,()=>{
      for(let i=0;i<47;i++){
        const x=r(199*i+j+4)*1030-160,L=90+r(64+i*7+j)*480;
        blade(c,x,1240,-.47+r(i+5)*.94+.045*wind,L,L*.17,j?["#399782","#12475a"]:["#79ac8c","#14445c"],44*wind,2);
      }
    });
    layer(1,()=>{
      c.fillStyle="#0d303e"; c.beginPath();c.moveTo(-100,1110);c.quadraticCurveTo(380,982,820,1100);c.lineTo(820,1480);c.lineTo(-100,1480);c.fill();
      const grow=s.ease(32,90),open=s.ease(76,114);
      const X=360+(18*wind-16)*grow,Y=1019-485*grow;
      // A parabolic fall. Splash starts on contact at frame 30.
      if(n<30){
        const u=n/30,y=115+904*u*u;
        halo(c,360,y,81,"#acfaff8b");
        blade(c,360,y+25,0,59+u*22,32,["#c6fff9","#4fd4f9","#efffff"],0,3);
        oval(c,354,y-5,5,9,"#ffffff",.25);
        for(let k=1;k<5;k++)oval(c,360,y-44-k*29,3,8,"#b7feff83");
      }
      if(n>=30&&n<=55){
        const p=(n-30)/25;
        for(let i=0;i<26;i++){
          const [x,y]=s.arc([360,1023],[360+(i%2?-1:1)*(60+r(i)*194),1060],55+r(i+24)*120,p);
          oval(c,x,y,4*(1-p),9*(1-p),"#97fcff",p*5);
        }
      }
      const lower=1038-255*grow,upper=Y+166*grow;
      trail(c,[360,1050,360-100*grow,lower,360+87*grow,upper,X,Y],"#143a42",22);
      trail(c,[358,1050,358-100*grow,lower,358+87*grow,upper,X,Y],"#66b87a",14);
      for(let j=0;j<4;j++){
        const a=s.ease(42+j*6,76+j*6),sign=j%2?-1:1;
        const t=.29+.155*j;
        const px=360*(1-t)**3+3*(360-100*grow)*t*(1-t)**2+3*(360+87*grow)*t*t*(1-t)+X*t**3;
        const py=1050*(1-t)**3+3*lower*t*(1-t)**2+3*upper*t*t*(1-t)+Y*t**3;
        blade(c,px,py,sign*(1.1-j*.1)+wind*.08,(263-j*19)*a,87*a,leaf,sign*41,8);
      }
      const bud=s.ease(30,72);
      halo(c,X,Y,310*open+.01,"#ffa94464");
      c.save();c.translate(X,Y);c.rotate(wind*.052);
      for(let j=0;j<3;j++){
        const count=[16,13,10][j],bloom=s.ease(68+j*6,103+j*6);
        for(let i=0;i<count;i++){
          const theta=tau*(i/count-.5)+j*.23;
          const len=bud*(47+bloom*(206-j*52+13*Math.sin(28*i)));
          blade(c,0,0,theta*(.03+bloom*.97),len,bud*(24+bloom*(38-6*j)),petal,14*wind+12*Math.sin(i*7),6);
        }
      }
      if(open>0){
        oval(c,0,0,59*open,59*open,"#a33642");
        for(let j=0;j<155;j++){
          const a=2.4*j,R=Math.sqrt(j)*4.36*open;
          oval(c,R*Math.cos(a),R*Math.sin(a),5.3*open,5.3*open,["#ffe986","#ffc238","#f68932"][j%3]);
        }
      }
      c.restore();
      const u=s.ease(95,134);
      const [ax,ay]=s.arc([855,404],[X+21,Y-21],159,u);
      if(n>=95)moth(c,ax,ay,n/24,n);
    });
    layer(1.45,()=>{
      for(let i=0;i<36;i++){
        const x=r(i*9+3)*1160-230;
        blade(c,x,1400,(x<360?1:-1)*.44+.04*wind,215+r(10+i)*217,119,["#1b5b58","#08283b"],19,4);
      }
    });
    for(let i=0;i<104;i++){
      const x=(r(i+32)*904+Math.sin(n*.06+i)*18)%904-92,y=(r(i*7)*1500+1500-n*(.7+r(i)*1.6))%1500-80;
      const size=.4+r(i*15)*2.9;
      halo(c,x,y,size*4,"#ffdc6c66");
      oval(c,x,y,size,size,"#fff3b7a8");
    }
  }
  window.FILM={
    title:"Bloom",width:720,height:1280,fps:24,test:[23,72],
    sounds:[
      {at:0,length:144,kind:"wind",gain:.062},
      {at:0,length:31,kind:"tone",hz:1050,endHz:310,gain:.08},
      {at:30,length:9,kind:"noise",gain:.15},
      {at:30,length:14,kind:"pluck",hz:290,endHz:670,gain:.47},
      ...[261.63,392,493.88,587.33,659.26,783.99,987.77,1174.66].map((hz,i)=>({
        at:39+i*10,length:39,kind:"chime",hz,gain:.16,pan:Math.sin(i*1.4)*.56})),
      {at:95,length:36,kind:"whoosh",gain:.13,pan:.46}
    ],
    shots:[{name:"A drop of rain",frames:144,camera:[[0,-2,-34,1.06,0],[31,0,16,1.04,0],[92,0,-28,1,0],[143,-3,-12,1.05,0]],draw:garden}]
  };
})();
