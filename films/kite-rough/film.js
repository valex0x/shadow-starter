// Optional six-second practice scene, drawn on the kit's Canvas player.
(() => {
 const tug = 72; // Try 78 for a longer stretch before the cloud follows.
 const {sin,cos,PI}=Math;
 function draw(s) {
  const c=s.ctx,f=s.f;
  function gradient(a,b,...colors) {
    const g=c.createLinearGradient(0,a,0,b);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  function shape(path,color,line,px=2) {
    const p=new Path2D(path);if(color){c.fillStyle=color;c.fill(p)}
    if(line){c.strokeStyle=line;c.lineWidth=px;c.stroke(p)}
  }
  function oval(x,y,a,b,col){c.beginPath();c.ellipse(x,y,a,b,0,0,2*PI);c.fillStyle=col;c.fill()}
  c.lineJoin='round';c.lineCap='round';
  c.fillStyle=gradient(0,770,'#172456','#425799','#e89999','#ffdd9f');c.fillRect(0,0,1280,720);
  // Stars at fixed positions. More distant layers drift more slowly.
  for(let i=0;i<115;i++) {
    const x=s.random(i+7)*1350-f*.09,y=s.random(i+400)*490,r=.9+1.55*s.random(i+723);
    c.save();c.translate(x,y);c.globalAlpha=.45+.28*cos(i+f*.098);
    if(i%8)oval(0,0,r,r,'#fffcde');else {c.scale(r,r);shape('M-3.1 0 Q0 0 0 -4.6 Q0 0 3.1 0 Q0 0 0 4.6 Q0 0 -3.1 0','#fff2ca')}
    c.restore();
  }
  c.save();c.translate(1060-f*.1,128);
  const glow=c.createRadialGradient(0,0,30,0,0,160);
  glow.addColorStop(0,'#ffda9944');glow.addColorStop(1,'#ffda9900');
  oval(0,0,160,160,glow);shape('M-9 -57 C-76 -24 -42 76 38 42 C-12 37 -36 -19 -9 -57','#ffebbb');c.restore();
  for(let j=0;j<3;j++){
    const colors=['#fff0b490','#f7c9b6','#8e79a6'];
    const y=585+j*88;
    for(let i=-1;i<12;i++){
      const x=148*i-f*(j+1)*.62;
      const dy=65*cos(i*.95+j*5);
      oval(x,y+dy,141,62+s.random(i+45*j)*56,colors[j]);
      if(j>0){c.fillStyle=colors[j];c.fillRect(x-90,y+dy,180,155)}
    }
  }
  // The tip peeks for twelve frames. The tug starts when the tail goes taut.
  const [x,y,angle]=s.track([[0,393,336,.1],[12,406,344,.16],[36,584,272,.34],[47,584,272,.34],[55,558,304,.2],[69,796,186,.58],[73,840,179,.5],[80,817,204,.37],[101,924,292,.19],[117,878,309,-.13],[132,867,285,.04],[143,872,289,.04]]);
  const [cx,cy]=s.track([[0,430,354],[tug-1,430,354],[tug+1,436,351],[tug+19,699,379],[tug+35,825,411],[tug+50,806,388],[143,814,392]]);
  const dx=x-120*sin(angle),dy=y+120*cos(angle);
  const tight=s.ease(51,tug-1)-s.ease(tug+4,111);
  const endX=s.mix(x-275,cx+141,tight), endY=s.mix(y+248+8*sin(f*.19),cy-8,tight);
  const ink='#492344';
  function kite(){
    c.save();c.translate(x,y);c.rotate(angle);
    shape('M0 -113 L102 -22 L0 120 L-102 -22 Z','#fe5c3d',ink,6);
    shape('M0 -108 L96 -23 L0 -23 Z','#ffe1a4');
    shape('M-96 -20 L0 -20 L0 112 Z','#ffbd4b');
    shape('M0 -22 L96 -20 L0 112 Z','#dc3646');
    shape('M0 -109 L0 116 M-98 -22 Q0 -34 98 -22',null,'#72365399',3);
    shape('M-81 -27 L-6 -94 M12 -93 L81 -30',null,'#fff4bc',3);
    const shut=f>118 || f===43 || f===44;
    for(const ex of [19,55]) {
      if(shut)shape('M'+(ex-10)+' -6 q10 14 20 0',null,ink,5);
      else{oval(ex,-5,7,13,ink);oval(ex+2,-10,2.6,4,'#fff7d4')}
    }
    oval(9,13,9,4,'#ff9272');oval(62,10,8,4,'#ff9272');
    if(f>99)shape('M24 12 q8 10 16 0',null,ink,3.6);
    c.restore();
  }
  function tail(){
    function pt(u){
      let wave=sin(u*7-f*.14)*sin(PI*u)*(1-tight);
      return [s.mix(dx,endX,u)+wave*47,s.mix(dy,endY,u)+wave*28+sin(PI*u)*36*(1-tight)];
    }
    c.beginPath();for(let i=0;i<=48;i++)c.lineTo(...pt(i/48));c.strokeStyle=ink;c.lineWidth=5;c.stroke();c.strokeStyle='#ffd99a';c.lineWidth=2;c.stroke();
    for(let i=0;i<2;i++){
      const u=.44+i*.38,[a,b]=pt(u),[r,t]=pt(u+.03);
      c.save();c.translate(a,b);c.rotate(Math.atan2(t-b,r-a)+.18*sin(f*.21+i));
      shape('M0 0 Q-23 -15 -17 -29 L16 -25 Q19 -13 0 0 Q22 15 13 29 L-17 24 Q-21 13 0 0',i?'#ffad3d':'#f85d47',ink,3);
      oval(0,0,6,6,'#fff1ad');c.restore()
    }
  }
  function cloud(){
    c.save();c.translate(cx,cy);const stretch=sin(PI*s.ease(tug-1,tug+13))*.13;
    c.scale(1+stretch,1-stretch);
    const outline='M-157 87 C-261 88 -281 -24 -191 -40 C-194 -116 -116 -141 -65 -105 C-14 -207 125 -153 122 -73 C184 -97 213 -49 209 -18 C304 -1 251 95 176 82 Q144 121 69 100 Q-3 148 -67 103 Q-134 131 -157 87 Z';
    shape(outline,gradient(-137,118,'#fff7cf','#ffede4','#ffc2b3','#d892b1'),'#794974',4);
    shape('M-232 29 Q-218 81 -167 70 Q-106 107 -64 77 Q8 110 69 79 Q128 106 167 65 Q208 74 238 36 Q210 53 169 38 Q144 79 69 53 Q23 85 -64 51 Q-114 79 -159 43 Q-202 63 -232 29','#efadb7');
    shape('M-187 -31 Q-173 -119 -62 -91 Q-4 -193 99 -101 M126 -57 Q165 -70 190 -38',null,'#fffbe4',9);
    shape('M-5 -14 Q45 -56 94 -28 M-119 29 Q-99 5 -66 14',null,'#fff9e7',6);
    c.restore()
  }
  tail();kite();cloud();
 }
 window.FILM={title:'The cloud blanket',width:1280,height:720,fps:24,test:[48,72],
  sounds:[{at:tug,kind:'pluck',length:21,hz:659,gain:.33,pan:.14}],
  shots:[{name:'The cloud blanket',frames:144,draw}]};
})();
