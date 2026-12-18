// Dry-brush and graphite passes. The mark texture is attached to the sheet.
// All random numbers have per-layer seeds. Drawing an arbitrary frame is stateless.
const rng=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const tau=Math.PI*2;
function buffer(w,h){let t=document.createElement('canvas');t.width=w;t.height=h;return t.getContext('2d')}
function oval(c,p,w,h,color,a=0){
  c.beginPath();c.ellipse(...p,w,h,a,0,tau);c.fillStyle=color;c.fill();
}
function poly(c,pts,col){
  c.beginPath();pts.forEach(p=>c.lineTo(...p));c.closePath();c.fillStyle=col;c.fill();
}
function line(c,pts,col,w=1){
  c.beginPath();pts.forEach(p=>c.lineTo(...p));c.strokeStyle=col;c.lineWidth=w;c.lineCap=c.lineJoin='round';c.stroke();
}
function gradient(g,...colors){colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g}
function linear(c,x0,y0,x1,y1,...cols){return gradient(c.createLinearGradient(x0,y0,x1,y1),...cols)}
const graphite=buffer(1920,1080);
function material(shadow){
  let c=buffer(320,320),r=rng(327),d=shadow?1:0;
  c.fillStyle=d?'#756961':'#130d0a';c.fillRect(0,0,320,320);
  for(let i=0;i<31000;i++){
    let x=r()*320,y=r()*320,s=1+15*r()**3,angle=-.93+.77*(r()-.5);
    let col=d?(r()>.44?'#291b15ac':'#ffe7c4a1'):(r()>.19?'#050202':'#c08050a8');
    c.globalAlpha=(d?.62:.33)*(.1+r()*.9);
    let dx=Math.cos(angle)*s,dy=Math.sin(angle)*s;
    for(let u of x+dx>320?[x,x-320]:[x])for(let v of y+dy<0?[y,y+320]:[y]){
      line(c,[[u,v],[u+dx,v+dy]],col,r()**2*1.8+.35);
    }
  }
  return c.createPattern(c.canvas,'repeat');
}
const shade=material(true),black=material(false);
function bez(a,b,m,t){
  return [a[0]*(1-t)**2+2*m[0]*t*(1-t)+b[0]*t*t,a[1]*(1-t)**2+2*m[1]*t*(1-t)+b[1]*t*t];
}
function brush(c,a,b,w0,w1,mat,bow=0,light=0){
  let r=rng(1219+Math.round(w0*20)),v=sub(b,a),u=mul([-v[1],v[0]],1/Math.max(1,len(v)));
  let m=add(lerp(a,b,.5),mul(u,bow));
  function sample(t,z){
    let w=.5*mix(w0,w1,t)*(1+.12*Math.sin(t*Math.PI));
    return add(bez(a,b,m,t),mul(u,w*z));
  }
  let corners=[];
  for(let side of [1,-1])for(let i=0;i<=24;i++)corners.push(sample(side===1?i/24:1-i/24,side*(.95+.1*r())));
  poly(c,corners,mat);
  oval(c,a,w0*.5,w0*.5,mat);oval(c,b,w1*.5,w1*.5,mat);
  let sh=mat===shade;
  c.save();
  for(let j=0;j<(sh?33:22);j++){
    let side=j%2?1:-1,z=side*(.78+r()*.44),l=r()*.89,t=Math.min(1,l+.08+r()*.46);
    c.globalAlpha=(sh?.46:.71)*r()+.13;
    let color=sh?(j%5?'#5b4940':'#ccb49b'):(j%7?'#211109':'#915124');
    if(!sh&&side*u[0]>.2 && light>0&&j%3){color='#ff992d';c.globalAlpha*=light}
    line(c,[sample(l,z),sample((l+t)*.5,z+r()*.08),sample(t,z-.06)],color,.48+r()*1.47);
  }
  c.restore();
}
function skull(c,p,R,mat,glow){
  let sh=mat===shade,r=rng(27);
  c.save();c.translate(...p);
  oval(c,[0,0],R,R,mat);
  for(let i=0;i<380;i++){
    let rad=R*(.58+.45*Math.pow(r(),.36)),a=tau*r();
    c.beginPath();c.arc((r()-.5)*3,(r()-.5)*3,rad,a,a+.04+r()*.64);
    c.globalAlpha=r()*(sh?.55:.48);
    c.lineWidth=r()*2+.26;c.strokeStyle=sh?(i%4?'#3c2e26':'#e7c9a4'):(i%6?'#060301':'#b37538');c.stroke();
  }
  if(!sh){
    c.globalAlpha=1;
    let edge=c.createRadialGradient(-.22*R,R*.07,R*.75,0,0,R*1.02);
    edge.addColorStop(0,'#ad330000');edge.addColorStop(.50,'#d449000a');edge.addColorStop(.90,'#ff77008a');edge.addColorStop(1,'#ffe68a');
    c.globalAlpha=.24+.76*glow;oval(c,[0,0],R,R,edge);
    for(let i=0;i<91;i++){
      let a=(r()-.56)*2.4;
      c.beginPath();c.arc(0,0,R*(.89+.12*r()),a,a+r()*.34);c.lineWidth=r()*1.9;
      c.globalAlpha=(.09+glow*.82)*r();c.strokeStyle=i%3?'#ff9a27':'#fffdb2';c.stroke();
    }
  }
  c.restore();
}
function shoe(c,p,a,s,mat,dir=1){
  c.save();c.translate(...p);c.rotate(a*DEG);c.scale(dir*s,s);
  let r=rng(274);
  poly(c,[[-18,13],[-15,-4],[-9,-19],[8,-18],[41,-8],[69,0],[93,12],[88,16],[-17,16]],mat);
  oval(c,[5,-1],20,17,mat);
  for(let i=0;i<39;i++){
    let x=-18+r()*66,y=14+r()*4;
    if(i%2)y-=r()*(27-x*.21);
    line(c,[[x,y],[x+(92-x)*r(),mix(y,15,.44)]],mat===shade?'#5441367d':i%7?'#140804bf':'#60381488',.5+r()*1.5);
  }
  c.restore();
}
function palm(c,p,a,s,mat,spread=0,plant=0){
  c.save();c.translate(...p);c.rotate(a*DEG);c.scale(s,s);
  oval(c,[1,0],20-4*spread,21-9*spread,mat);
  for(let i=0;i<4;i++){
    let h=i-1.5,k=[38,51,49,40][i];
    let start=[8,h*8],mid=[mix(18,k*.66,spread),h*(9+7*spread)],tip=[mix(14,k,spread),h*(9+14*spread)];
    mid=lerp(mid,[28-6*i,3+i*2],plant);
    tip=lerp(tip,[66-15*i,18],plant);
    line(c,[start,mid,tip],mat,11-spread*2);
    line(c,[add(start,[1,-3]),add(mid,[0,-3]),add(tip,[0,-3])],mat===shade?'#d1ad8445':'#d984463c',1.5);
  }
  line(c,[[2,8],[5-7*spread,19],[15-27*spread-17*plant,17+13*spread-12*plant]],mat,11);
  c.restore();
}
const angle=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])/DEG;
function figure(c,p,sh,f,light){
  const {N,H,B,KE,A,KF,F,E,P,U,W,ta,tf,s}=p,mat=sh?shade:black;
  const width=sh?s*1.13:s*1.04;
  const draw=(a,b,w,q,bow=0)=>brush(c,a,b,w*width,q*width,mat,bow*s,light);
  let frozenFrame=sh?Math.min(f,164):f;
  let opening=ease(frozenFrame,169,176);
  const left=f<42||(f>=246&&!sh&&f<270),farFoot=f>=270?-1:left?-1:1;
  draw(B,KE,34,25,7);draw(KE,A,26,20,4);shoe(c,A,ta,s,mat,f>=270&&!sh?1:farFoot);
  draw(N,U,22,18,2);draw(U,W,19,15,-2);
  let ready=ease(frozenFrame,131,143),plant=ease(frozenFrame,156,164)*(1-ease(frozenFrame,165,171));
  if(sh)plant*=1-ease(f,200,205);
  let wa=mix(angle(U,W),0,plant);
  if(f<42){
    let spread=(1-ease(f,29,33))*(1-.41*ease(f,13,19)*(1-ease(f,25,31)));
    palm(c,W,158+19*ease(f,19,33),s*1.22,mat,spread);
  }else if(sh&&f>=205&&f<=240)oval(c,W,s*23,s*25,mat);
  else if(f>=241){
    if(f<255)palm(c,W,sh?mix(-31,-9,ease(f,242,253)):169,s*1.24,mat,ease(f,240,243)*(1-ease(f,252,256)*.63));
  }else palm(c,W,wa,s,mat,Math.max(ready*.56,plant,ease(frozenFrame,166,174)),plant);
  draw(B,KF,37,29,-12);draw(KF,F,28,20,4);shoe(c,F,tf,s,mat,f>=270?(sh?1:-1):left?-1:1);
  draw(B,N,45,32,(f<41||f>=246&&!sh&&f<270)?19:f>=270?2:-27);
  draw(N,lerp(N,H,.55),29,25);
  draw(N,E,24,21,5);draw(E,P,21,17,-3);
  if(sh&&f>=209&&f<=260)oval(c,P,s*25,s*24,mat);
  else if(f>=196){
    let spread=sh?ease(f,198,204)*(1-ease(f,206,209))*.73+ease(f,260,263)*(1-ease(f,266,278))*.88:.39*(1-ease(f,266,277));
    palm(c,P,angle(E,P),s,mat,spread);
  }else palm(c,P,opening?mix(145,170,opening):angle(E,P),s,mat,opening);
  skull(c,H,89*s,mat,light);
}

function scarf(c,p,f,light,pass=0){
  const blue = window.look.scarf === 'blue';
  let {N,s}=p;
  let [reach,rise,wave]=track(f,[
    [0,632,172,40],[18,595,196,38],[37,641,216,46],[43,532,201,62],[49,303,148,33],
    [55,209,98,44],[63,322,74,36],[77,323,21,32],[90,403,66,49],[104,383,33,40],
    [114,262,78,33],[122,219,146,31],[130,281,70,32],[139,377,122,39],
    [151,438,131,42],[164,629,205,44],[172,630,164,39],[180,662,155,41],
    [184,575,143,51],[187,532,72,28],[189,428,39,27]]);
  let turn=0;
  if(f<55){
    [reach,rise,wave,turn]=track(f,[[0,565,140,40,1],[12,507,104,36,1],[23,460,127,38,1],
      [34,471,140,41,1],[40,412,195,37,1],[43,381,162,38,.90],[46,399,118,39,.1],
      [49,457,143,44,0],[55,209,98,44,0]]);
  }else if(f>=246){
    [reach,rise,wave,turn]=track(f,[[246,409,134,33,0],[249,348,160,35,0],
       [252,367,111,27,.55],[255,402,179,48,.93],[258,444,157,40,1],[265,411,138,36,1],
       [270,431,142,45,1],[277,568,102,48,1],[287,575,114,46,1],[299,582,94,45,1]]);
  }
  c.save();c.translate(...N);c.scale(s,s);
  let r=rng(278);
  function tail(j){
    const k=reach*clamp(window.look.scarfLength,0.7,1.1)*(j?.86:1),phase=f*.203+1.07*j;
    let arch=track(f,[[0,29],[25,44],[43,27],[67,36],[99,38],[121,44],[139,35],[160,70],[166,67],[174,68],[182,44],[189,16]])[0];
    function point(t,d){
      let h=Math.sin(t*8.6-phase),swell=Math.sin(t*Math.PI);
      
      let v=-rise*(1-(1-t)**1.45)-wave*(Math.sin(t*8.2-phase)*.74+Math.sin(4.2*t-phase*.67)*.54)*swell
            -t*(j?64:-31)-swell*arch-Math.sin(Math.PI*Math.min(1,t*1.97))*47*ease(f,147,164)*(1-ease(f,181,186))+6*Math.sin(16*t-phase)*swell;
      let w=(13+20*Math.sin(t*5.4+1.23)**2+11*swell)*(j?.68:1)*Math.pow(clamp((1-t)*4),.9);
      if(t<.22)w*=.48+2.36*t;
      let lift=4*turn*(1-turn);
      // During each turn both ends sweep an arc behind the head.
      if(lift>0){
        let theta=Math.PI*(turn-1)+(j-.55)*.48*lift;
        let along=t*mix(k,j?202:261,lift);
        let drift=35*swell*Math.sin(6*t-phase+j);
        let across=mix((turn>.5?1:-1)*v,drift,lift)+d*w;
        return [along*Math.cos(theta)-across*Math.sin(theta),along*Math.sin(theta)+across*Math.cos(theta)];
      }
      return [t*k*(turn*2-1)+d*6*swell,v+d*w];
    }
    let pts=[];
    for(let a=0;a<=75;a++)pts.push(point(a/75,-1));
    for(let a=75;a>=0;a--)pts.push(point(a/75,1));
    poly(c,pts,linear(c,0,0,-k,0,(blue ? '#033288' : '#9e0605'),(blue ? '#1066fa' : '#f1170c'),(blue ? '#062276' : '#8d0203'),(blue ? '#1c8dff' : '#fd1d0d'),(blue ? '#0439b2' : '#c50804')));
    for(let i=0;i<189;i++){
      let start=r()*.94,z=r()*2.19-1.095,end=Math.min(1,start+.05+r()*.32),path=[];
      for(let j=0;j<=15;j++)path.push(point(mix(start,end,j/15),z+.13*Math.sin(j*.35+i)+r()*.11));
      line(c,path,z<-.52?(i%4?(blue ? '#4dabff6c' : '#ff563c6c'):(blue ? '#c0f8ff7d' : '#ffccb47d')):i%4?(blue ? '#0114565d' : '#6500015d'):(blue ? '#2fa9ff88' : '#ff3b1888'),.42+r()*2.1);
    }
  }
  if(pass!==2){tail(1);tail(0)}
  if(pass===1){c.restore();return}
  c.rotate(.42-.85*turn);
  oval(c,[0,0],56,21,(blue ? '#082985' : '#8b0603'));
  for(let i=0;i<43;i++){
    let y=r()*31-18;
    line(c,[[-48+r()*19,y-6],[-6,y+4],[29,y+2],[43+r()*9,y-6]],i%3?(blue ? '#176effac' : '#e71507ac'):(blue ? '#062577b6' : '#7c0204b6'),2+r()*4);
  }
  line(c,[[-37,-21],[-3,-10],[30,-15],[42,-21]],light>.3?(blue ? '#4fe9ff' : '#ff9140'):(blue ? '#407fff' : '#ff3930'),3);
  c.restore();
}
function lacquer(c,pen,f){
  c.save();c.translate(...pen.base);c.rotate(pen.a*DEG);
  let r=rng(12),rock=f>199&&f<205?Math.sin((f-199)*1.2)*(205-f)/6:0;
  poly(c,[[0,-15],[212,-15],[268,0],[212,15],[0,15]],'#791611');
  poly(c,[[195,-14],[211,-15],[268,0],[211,15],[195,14]],linear(c,0,-15,0,15,'#bf6a30','#ffe7ad','#e49545','#854016'));
  for(let i=0;i<32;i++){
    let y=r()*28-14;
    line(c,[[205,y],[252+r()*14,y*.2]],i%3?'#ac4e2061':'#ffedb381',r()*1.3);
  }
  poly(c,[[244,-6.7],[268,0],[244,6.7],[246,2]],'#ad0002');
  line(c,[[245,-5],[265,-.2]],'#ed2010',2.3);
  let d=rock*3;
  poly(c,[[0,-15],[209,-15],[216,-7+d],[208,5+d],[213,15],[0,15]],linear(c,0,-15,0,15,'#a50708','#fb2615','#d10004','#850305','#580607'));
  poly(c,[[0,-6+d],[216,-7+d],[208,5+d],[0,6+d]],'#e20808');
  line(c,[[1,-11+d],[19,-11+d],[41,-10+d],[137,-11+d],[208,-11+d]],'#ffb48c',1.8);
  line(c,[[3,6+d],[206,5+d]],'#7e0204',1.2);
  for(let i=0;i<97;i++){
    let x=3+r()*173,y=r()*28-14;
    line(c,[[x,y],[x+r()*31,y+.28]],i%4?'#ffbd8336':'#70060686',r()*.93);
  }
  oval(c,[0,0],3.4,15,'#910606');oval(c,[-.7,-.8],2,13,'#d01a0c');
  line(c,[[1,-13],[1,12]],'#ff9378',1.3);
  c.restore();
}
function fingers(c,pos,a,sh,s=1,flip=false){
  c.save();c.translate(...pos);c.rotate((sh?a-180:a)*DEG);c.scale(s,flip?-s:s);
  let mat=sh?shade:black;
  oval(c,[-7,-14],22,10,mat);
  for(let i=0;i<4;i++){
    let x=-17+i*11,y=i==3?10:i===0?15:18;
    let path=[[x-6,-14],[x-1,-8],[x+3,y-5],[x+1,y]];
    line(c,path,sh?'#48392c':'#0d0503',13);
    line(c,path,mat,10);
    line(c,path.map(([u,v])=>[u-3,v-2]),sh?'#e3c08b91':'#b55f2969',1.6);
  }
  c.restore();
}
function marks(c,f){
  if(f<60||f>=270)return;
  let j=writing(Math.min(f,119));
  c.save();
  for(let side=0;side<=j.i;side++){
    let end=side===j.i?j.t:1,r=rng(112+side),pts=[],n=128;
    if(side===0&&f>=190){end=f<221?1-erasedFraction(f):repair(f).t;if(f<221&&end<=0)continue}
    for(let a=0;a<n*end;a++)pts.push(inkPoint(side,a/n));
    pts.push(inkPoint(side,end));
    oval(c,pts[0],6,6,'#c30908');
    line(c,pts,'#ce0a07',11.5);
    for(let k=0;k<44;k++){
      let z=r()*21-10,dx=side%2?0:z,dy=side%2?z:0;
      let b=Math.floor(r()*115),e=b+Math.floor(6+r()*85);
      let sample=pts.slice(b,e).map(([x,y],i)=>[x+dx+Math.sin(i*.33+k)*.7,y+dy+Math.cos(i*.27+k)*.9]);
      if(sample.length>1)line(c,sample,k%5?'#b20004ac':'#ff90598a',.36+r()*1.97);
    }
  }
  c.restore();
}
function contact(c,pt,w,a){
  if(a<=0)return;
  c.save();c.globalAlpha=clamp(a);
  c.translate(pt[0],G);c.scale(w,7);
  oval(c,[0,0],1,1,gradient(c.createRadialGradient(0,0,0,0,0,1),'#311705b0','#48241265','#45271400'));
  c.restore();
}
// The palm which closed around nothing in the first shot takes the graphite hand.
function clasp(c,p,f){
  c.save();c.translate(...p);c.rotate(-.12+.26*ease(f,260,274));
  let curl=ease(f,254,257),s=1+.14*curl;
  c.scale(s,s);
  oval(c,[-9,1],23,20,shade,-.1);oval(c,[12,0],21,20,black,-.1);
  for(let k=0;k<4;k++){
    let x=-13+k*8.8,y=2+Math.sin(.78*k)*4;
    let a=[[x-3,11],[x+2,18+y],[x+7,11+y]];
    line(c,a,'#36271d',10);line(c,a,shade,7);
    let b=[[x+6,-11],[x-5,-6],[x-8,-4+curl*10]];
    line(c,b,'#0b0704',10);line(c,b.map(q=>add(q,[-2,-1])),'#824621',1.3);
  }
  line(c,[[-22,-7],[-10,-19],[4,-14],[13,-6]],'#37271b',12);
  line(c,[[-22,-7],[-10,-19],[4,-14],[13,-6]],shade,9);
  line(c,[[-21,-10],[-10,-22],[3,-17]],'#f8b755',1.7);
  line(c,[[18,-9],[2,3],[-4,12]],black,11);
  c.restore();
}
function render(c,{f,hero,shadow,pen,travel}){
  c.save();let dx=follow(f),inside=f>=270;
  if(inside)paintValley(c,f);
  else{
    c.save();c.translate(-dx,0);
    if(dx){
      c.save();c.translate(3840,0);c.scale(-1,1);paintPaper(c,f,travel);c.restore()
    }
    paintPaper(c,f,travel);marks(c,f);paintDoor(c,f);c.restore();
  }
  let gl=inside?1:doorLight(f);
  c.save();c.translate(-dx,inside?60:0);
  for(let p of [hero,shadow])if(p&&f!==189&&!(p===hero&&f>=246&&f<250)){
    for(let q of [p.A,p.F])contact(c,add(q,[f<42?-27:27,0]),111*p.s,1-(G+(inside?60:0)-q[1]-16)/120);
  }
  c.restore();
  const sc=c.canvas.width/1920;
  if(graphite.canvas.width!==c.canvas.width){graphite.canvas.width=c.canvas.width;graphite.canvas.height=c.canvas.height}
  graphite.setTransform(sc,0,0,sc,0,0);graphite.clearRect(0,0,1920,1080);
  graphite.save();graphite.translate(-dx,0);figure(graphite,shadow,true,f,0);graphite.restore();
  c.save();
  if(f<269){c.globalCompositeOperation='multiply';c.globalAlpha=.89;c.drawImage(graphite.canvas,0,0,1920,1080)}
  if(f>258){
    c.globalCompositeOperation='source-over';c.globalAlpha=ease(f,258,269);
    c.shadowBlur=4*sc;c.shadowColor='#ffd86f';c.shadowOffsetX=2*sc;c.shadowOffsetY=-2*sc;
    c.drawImage(graphite.canvas,0,0,1920,1080);
    c.shadowBlur=c.shadowOffsetX=c.shadowOffsetY=0;
    c.globalCompositeOperation='multiply';c.globalAlpha=.26*ease(f,258,269);
    c.drawImage(graphite.canvas,0,0,1920,1080)
  }
  c.restore();
  c.save();c.translate(-dx,0);
  if(hero){
    c.save();
    if((f>180&&f<=189)||(f>=246&&f<253)){c.beginPath();c.rect(0,135,1622,752);c.clip()}
    let behind=f<55||f>=246;
    if(behind)scarf(c,hero,f,gl,1);
    figure(c,hero,false,f,gl);
    scarf(c,hero,f,gl,behind?2:0);
    c.restore();
  }
  if(pen){
    let drop=G-pen.middle[1]-penBottom(pen.a);
    contact(c,pen.middle,171,1-drop/140);
    lacquer(c,pen,f);
    if(f<=173)fingers(c,hero.P,pen.a,false);
    if(f>=205&&f<=240)fingers(c,shadow.W,pen.a,true,.95,true);
    if(f>=209&&f<=260)fingers(c,shadow.P,pen.a,true,.95);
  }
  if(f>=255)clasp(c,hero.W,f);
  c.restore();
  if(inside)paintGrass(c,f);else paintRubOut(c,f);
  c.restore();
}
