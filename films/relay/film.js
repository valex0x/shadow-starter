// Relay • original 2D short. Coordinates are in 1280 × 720 design pixels.
// Change the two uniforms, the course or the four performances independently.
(() => {
  'use strict';
  const ink = '#10143d', cream = '#fff8d4', amber = '#ffbc2c';
  const fox = {base:'#171947', light:'#404093', shade:'#090f31', ribbon:'#ff392e',
    trim:'#ff9429', lens:cream, eye:ink, shoe:'#fc4730'};
  const tern = {base:'#fff9d7', light:'#ffffff', shade:'#bcb9d4', ribbon:'#10beb9',
    trim:'#71ffe0', lens:ink, eye:cream, shoe:'#18cfbc'};
  const {PI,cos,sin,sqrt}=Math, tau=2*PI;
  const clamp=(t)=>Math.max(0,Math.min(1,t));
  const mix=(a,b,t)=>a+(b-a)*t;
  const lerp=([x,y],[a,b],t)=>[mix(x,a,t),mix(y,b,t)];
  const add=([x,y],[u,v])=>[x+u,y+v];
  const ease=(t)=>clamp(t)**2*(3-2*clamp(t));
  const wrap=(x,m)=>(x%m+m)%m;

  // Cued poses. Use an eased in-between for held accents and a linear one
  // when maintaining a constant ground speed through a contact.
  function key(f,list,smooth=true){
    let j=1;
    while(j<list.length-1 && f>list[j][0])j++;
    const [lo,...start]=list[j-1], [hi,...end]=list[j];
    const u=clamp((f-lo)/(hi-lo));
    return start.map((a,k)=>mix(a,end[k],smooth?ease(u):u));
  }
  function line(c,a,b,color,w){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();
  }
  function poly(c,points,color){
    c.fillStyle=color;c.beginPath();c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
    c.closePath();c.fill();
  }
  function oval(c,x,y,w,h,color,theta=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,theta,0,tau);c.fill();
  }
  function gradient(c,y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a));return g;
  }
  function flare(c,x,y,size,col){
    const grad=c.createRadialGradient(x,y,0,x,y,size);
    grad.addColorStop(0,col+'b9');grad.addColorStop(.45,col+'43');grad.addColorStop(1,col+'00');
    c.fillStyle=grad;c.fillRect(x-size,y-size,size*2,size*2);
  }
  function star(c,x,y,r,col,rot=0){
    let pts=[];
    for(let k=0;k<8;k++){
      let a=k*PI/4+rot,q=(k%2?.16:1)*r;
      pts.push([x+cos(a)*q,y+sin(a)*q]);
    }
    poly(c,pts,col);
  }
  // Sky plate and the bayside district. Buildings recycle off screen,
  // keyed to travelled distance, so scrubbing never shuffles the skyline.
  function city(s,c,distance,horizon,finish=false){
    const rnd=s.random;
    c.fillStyle=gradient(c,-12,horizon+35,'#182967','#3e54b5','#bc82bb','#ff897d','#ffc273');
    c.fillRect(-120,-100,1520,900);
    const sx=(finish?640:886)-distance*.016, sy=finish?355:309;
    const sun=finish?283:194;
    flare(c,sx,sy,sun*1.85,'#ffc843');
    oval(c,sx,sy,sun,sun,gradient(c,sy-sun,2*sun,'#fffee1','#fff59a','#ffae4c'));
    for(let i=0;i<18;i++){
      const x=wrap(rnd(i+91)*1910-distance*.038,1910)-280,y=48+rnd(i+78)*310;
      const n=62+rnd(i+308)*300;
      poly(c,[[x-n,y+7],[x+n*.13,y-3],[x+n*.45,y-4],[x+n*.9,y-10],[x+n*.72,y-4],[x+n,y-5],[x+n*.43,y+1]],i%3?'#ffe9b953':'#ffd4978a');
    }
    // Small sliced lines near the horizon make the bright disk read as sunset.
    for(let j=0;j<6;j++){
      const dy=sun*(.22+j*.098);
      const dx=sqrt(sun**2-dy**2);
      line(c,[sx-dx,sy+dy],[sx+dx,sy+dy],'#fa7d6966',1.2+j*.68);
    }
    for(let i=0;i<22;i++){
      const x=wrap(rnd(i+457)*1480-distance*.04,1480)-100,y=rnd(i+328)*180;
      star(c,x,y,2+rnd(i+81)*4,cream);
    }
    for(let j=0;j<3;j++){
      const step=63+j*26;
      for(let i=-1;i<Math.ceil(1400/step)+1;i++){
        const advance=distance*(.07+[0,.09,.29][j]);
        const ix=Math.floor(advance/step)+i, v=ix+900+j*172;
        const x=ix*step-advance, width=step-4+rnd(v+473)*16;
        const y=horizon-205+j*89-145*rnd(v);
        const color=['#875682','#494376','#292955'][j];
        c.fillStyle=color;c.fillRect(x,y,width,900-y);
        c.fillRect(x+width*.15,y-10,width*.5,11);
        const side=x>sx?x:x+width-6;
        c.fillStyle=['#fc9b78','#a96479','#514972'][j];c.fillRect(side,y,7,900-y);
        if(rnd(v+38)>.6){
          const top=y-38-rnd(v+21)*61;
          line(c,[x+width*.4,y],[x+width*.4,top],color,3);
          oval(c,x+width*.4,top,2.8,2.8,cream);
          line(c,[x+width*.15,top+23],[x+width*.62,top+23],color,3);
        }
        for(let a=0;a<6;a++)for(let b=0;b<4;b++){
          if(rnd(v*71+a*4+b)<.61)continue;
          c.fillStyle=rnd(a+b+v*2)>.35?'#ffc06d':'#ffe49b';
          c.fillRect(x+12+b*(width-23)/4,y+13+a*16,width*.1,j===2?8:4);
        }
      }
    }
    // A suspension bridge and three gulls in the distance.
    const X=wrap(273-distance*.06+400,1520)-400;
    c.lineWidth=4;c.strokeStyle='#332552';
    for(let i=0;i<2;i++){
      const x=X+i*572, y=horizon-302;
      poly(c,[[x-18,730],[x-6,y],[x+6,y],[x+18,730]],'#302750');
      oval(c,x,y-1,4,4,'#ffcf79');
      for(let side of [-1,1])for(let j=1;j<=6;j++){
        line(c,[x,y+15+j*16],[x+side*(270-j*38),horizon-88],'#322956c9',1.75);
      }
    }
    line(c,[-100,horizon-88],[1380,horizon-88],'#322952',10);
    for(let i=0;i<3;i++){
      const x=sx+33+i*46-s.n*.55,y=sy-sun*.66+(i%2)*22+i*6;
      const beat=sin(s.n*.18+i)*8;
      poly(c,[[x-16,y+beat],[x-6,y-4],[x,y+1],[x+6,y-4],[x+16,y+beat],[x,y+5]],'#29214f');
    }
  }

  function track(c,left,right,y,distance){
    const w=right-left;
    c.save();c.beginPath();c.rect(left,y,w,850-y);c.clip();
    c.fillStyle=gradient(c,y,95,'#ffb44e','#ff5b36','#e33238');c.fillRect(left,y,w,95);
    c.fillStyle=ink;c.fillRect(left,y+95,w,700);
    for(let v of [0,13,77,92])line(c,[left,y+v],[right,y+v],cream,v===0?9:3);
    for(let i=-2;i<13;i++){
      const x=i*150-wrap(distance,150);
      poly(c,[[x,y+92],[x+26,y+92],[x+97,y+16],[x+76,y+16]],'#fff3ad44');
      line(c,[x,y+108],[x+112,y+108],'#a92f4c',5);
      line(c,[x+48,y+148],[x+79,y+119],'#3f315c',23);
      line(c,[x+92,y+148],[x+123,y+119],'#3f315c',23);
      for(let k=0;k<3;k++){
        const py=y+24+20*k;
        line(c,[x+9*k,py],[x+9*k+22,py],cream,3);
      }
    }
    c.restore();
    for(const x of [left,right])line(c,[x,y],[x,y+96],ink,7);
  }
  function streaks(s,c,t,amount){
    c.save();c.globalAlpha=amount;
    for(let j=0;j<22;j++){
      const x=wrap(s.random(3281+j)*1730-t*(36+24*s.random(700+j)),1730)-110;
      const y=21+s.random(186+j)*642;
      poly(c,[[x,y],[x-220-s.random(33+j)*120,y+4],[x-45,y-1.5]],'#fff6ca7d');
    }
    c.restore();
  }
  function burst(c,x,y,age,col,span=1){
    if(age<0 || age>15)return;
    const r=age/15;
    for(let j=0;j<11;j++){
      const a=tau*j/11+age*.011;
      const len=(32+j%3*21)*span;
      const h=q=>[x+q*cos(a),y+q*sin(a)];
      line(c,h(len*r+10),h(len*(r+.58*(1-r))+10),col,6*(1-r)+.2);
    }
  }
  // A wrist is the pivot. Offsets -12 and 72 become -62 and 22 as the
  // second runner takes the far end, so the prop has one position at contact.
  function baton(c,hand,angle,holder){
    const [a,b]=holder==='lead'?[-12,72]:[-62,22];
    c.save();c.translate(...hand);c.rotate(angle);
    flare(c,(a+b)/2,0,76,'#ffbf09');
    const A=[a,0],B=[b,0];
    line(c,A,B,'#983628',20);line(c,A,B,amber,15);
    line(c,[a,-2],[b,-2],'#fffcd4',7);
    star(c,b,0,15,'#fffddd',.3);c.restore();
  }

  // Minimal puppet. Shoulder, hands and ankles are relative to the pelvis.
  // The runner looks to the right, or mirror the entire pose with face = -1.
  function drawRunner(s,c,p,palette){
    const {x,y,scale,face=1,neck,front,back,feet,look=1,kick=1}=p;
    const P=palette;
    c.save();c.translate(x,y);c.scale(scale*face,scale);
    c.lineCap='round';c.lineJoin='round';
    const skull=add(neck,[neck[0]*.34,-38]);
    function limb(from,to,span,bend,width,far){
      const end=to.slice(0,2);
      // During a turn, the upper arm briefly points toward the viewer.
      const knee=lerp(lerp(from,end,.5),s.ik(from,end,span,span,bend),Math.abs(bend));
      for(const [thick,color] of [[width+5,ink],[width,far?P.shade:P.base]]){
        line(c,from,knee,color,thick);
        line(c,knee,end,color,thick-2);
      }
      if(!far){
        const a=lerp(from,knee,.21),b=lerp(from,knee,.82);
        line(c,[a[0],a[1]-width*.34],[b[0],b[1]-width*.34],P.light,1.9);
      }
    }
    function shoe([x,y,r],far){
      c.save();c.translate(x,y);c.rotate(r);
      poly(c,[[-12,-10],[1,-11],[8,-6],[23,-3],[28,3],[24,10],[-14,10]],ink);
      poly(c,[[-10,-7],[0,-8],[7,-3],[21,-1],[24,4],[-10,4]],far?P.shade:P.shoe);
      line(c,[-11,6],[23,6],cream,3.1);
      line(c,[1,-.8],[9,-.8],cream,2);
      c.restore();
    }
    // Two streaming tails, each anchored at the headband.
    for(const j of [1,0]){
      const top=[],bottom=[];
      for(let i=0;i<=30;i++){
        const u=i/30, amp=u*(16+j*2);
        const X=skull[0]-24-u*(80+54*kick-j*31);
        const Y=skull[1]-6+amp*sin(7*u-.38*s.n+3*j)+u*(j*30-14+(1-kick)*20);
        const W=(7-4*j)*(1-.75*u);
        top.push([X,Y-W]);bottom.push([X,Y+W]);
      }
      poly(c,top.concat(bottom.reverse()),j?P.trim:P.ribbon);
    }
    limb(neck,back,57,p.backBend||1,14,true);
    oval(c,...back,11,10,ink);oval(c,...back,8,7,P.shade);
    limb([0,0],feet[1],66,-1,19,true);shoe(feet[1],true);
    limb([0,0],feet[0],66,-1,20,false);shoe(feet[0],false);
    line(c,[0,0],neck,ink,32);
    line(c,[0,0],neck,P.base,26);
    c.save();c.rotate(Math.atan2(neck[1],neck[0])+PI/2);
    c.fillStyle=P.ribbon;c.fillRect(-13,-23,26,11);
    c.fillStyle=P.trim;c.fillRect(-13,-22,18,2);
    c.restore();
    line(c,neck,skull,ink,21);line(c,neck,skull,P.base,16);
    // The eye sweeps across the face when the receiver looks back.
    c.save();c.translate(...skull);
    oval(c,0,0,36,36,ink);oval(c,0,-1,32.5,32.5,P.base);
    c.save();c.beginPath();c.arc(0,0,33,0,tau);c.clip();
    poly(c,[[-36,-4],[-30,-25],[35,-15],[35,0]],P.ribbon);
    line(c,[-35,-23],[35,-13],P.trim,3);
    c.save();c.translate(look*18,0);c.rotate(.11*look);
    oval(c,0,6,23,10,P.lens);
    oval(c,look*6,6,3,7,P.eye);
    if(p.blink)line(c,[-15,6],[16,6],P.lens,16);
    c.restore();c.restore();c.restore();
    if(p.holder)baton(c,front,p.angle,p.holder);
    limb(neck,front,57,p.bend??1,16,false);
    oval(c,...front,12,12,ink);oval(c,...front,9,9,P.base);
    line(c,[front[0]-4,front[1]-5],[front[0]+4,front[1]-5],P.light,2.5);
    c.restore();
  }
  function stride(phase){
    const u=wrap(phase,18);
    // Each foot plants for five frames at 11 design pixels per frame.
    return key(u,[[0,27.5,0,0],[4,-16.5,0,0],[5,-27.5,3,.14],
      [6,-53,15,.47],[8,-97,61,.78],[10,-106,94,1.04],
      [11,-90,98,1.03],[12,-68,79,.85],[14,8,53,.46],
      [15,53,44,.03],[16,74,25,-.14],[17,55,12,-.16],[18,27.5,0,0]],false);
  }
  function sprint(x,floor,phase,scale=1,holder=null){
    const sw=cos((phase+.6)*PI/9), height=113-14*cos((phase-2)*PI/4.5);
    const neck=[52+sw*4,-67];
    const feet=[0,9].map(d=>{
      const [x,lift,r]=stride(phase+d);
      return [x,height-10-lift,r];
    });
    return {x,y:floor-scale*height,scale,neck,feet,holder,
      angle:(holder==='lead'?-.96:2.18)-.32*sw,
      front:add(neck,[holder ? 72-28*sw : 51-49*sw,18+44*sw]),
      back:add(neck,[-9+86*sw,37-39*sw])};
  }
  function morph(a,b,t){
    const out={...a,...b};
    for(const k of ['x','y','angle','kick','look'])
      out[k]=mix(a[k]??1,b[k]??1,t);
    for(const k of ['neck','front','back'])out[k]=lerp(a[k],b[k],t);
    out.feet=a.feet.map((v,i)=>v.map((q,j)=>mix(q,b.feet[i][j],t)));
    return out;
  }
  function shadow(c,x,y,scale,h=0){
    const size=scale*(1-clamp(h/330));
    oval(c,x-15*scale,y,95*size,7*size,'#61214f51');
    oval(c,x-15*scale,y,67*size,3*size,'#46214f68');
  }
  function opening(s){
    s.layer(1,c=>{
      const k=2.06,f=s.f,x=434+f*2.35,d=(11*k-2.35)*f;
      city(s,c,d,577);
      streaks(s,c,f,.8);
      track(c,-100,1400,541,d);
      const p=sprint(x,583,f+4,k,'lead');
      shadow(c,x,585,k);drawRunner(s,c,p,fox);
      for(const phase of [5,14,23,32,41,50,59]){
        const t=f-phase;
        if(t>=0 && t<9)burst(c,x+(27-t*11)*k,581,t*1.5,cream,1.4);
      }
    });
  }

  // Shot two. The amber baton changes hands at local frame 63.
  const floor=536, catchAngle=.56;
  function first(f){
    let x=12+11*f;
    if(f<30){
      const p=sprint(x,floor,f-26,1,'lead');
      if(f<22)return p;
      const dip=sin(PI*clamp((f-22)/8));
      p.y+=dip*14;
      for(const a of p.feet)a[1]-=dip*14;
      p.neck[0]+=dip*10;p.neck[1]+=dip*10;
      return p;
    }
    if(f<=72){
      const t=(f-30)/42,y=floor-115-188*4*t*(1-t);
      const [nx,ny,hx,hy,angle]=key(f,[
        [30,54,-64,89,-12,-.9],[38,47,-71,143,-118,-.56],
        [49,62,-59,163,-93,-.24],[60,69,-49,158,-29,.26],
        [63,67,-53,142,-4,catchAngle],[67,60,-58,120,26,catchAngle],
        [72,53,-67,86,26,catchAngle]]);
      const a=key(f,[[30,-17,105,.18],[36,-86,62,.74],[48,-122,20,.94],
        [57,-109,40,1.04],[67,-98,32,.93],[72,-90,49,.91]]);
      const b=key(f,[[30,-38,54,.66],[36,21,44,.38],[44,108,23,-.19],
        [53,119,46,-.26],[62,84,68,.02],[72,54,105,0]]);
      return {x,y,neck:[nx,ny],scale:1,angle,holder:f<=63?'lead':null,
        feet:[a,b],front:[hx,hy],back:key(f,[[30,142,-72],[40,-55,-54],[58,-36,-83],[72,-49,-45]])};
    }
    // Absorb the impact over the planted lead foot, then push after the partner.
    const [dx,h,nx,ny]=key(f,[[72,0,115,53,-67],[76,30,62,76,-25],[80,57,98,59,-59],[85,108,114,50,-67]],false);
    const p={x:804+dx,y:floor-h,scale:1,neck:[nx,ny],
      feet:[key(f,[[72,-90,49,.91],[76,-101,41,.8],[81,-45,79,.3],[85,22,98,0]]),[54-dx,h-10,0]],
      front:key(f,[[72,86,26],[76,108,48],[81,119,-3]]),
      back:key(f,[[72,-49,-45],[76,-32,-61],[81,3,-23]])};
    return morph(p,sprint(871+(f-81)*11,floor,f-84),ease((f-79)/6));
  }
  function second(f){
    const pose=sprint(1118+(f-82)*11,floor,f-80,1,'anchor');
    if(f>=82)return pose;
    const [x,h,nx,ny,look]=key(f,[
      [0,1010,104,-18,-82,-1],[28,1001,94,-25,-79,-1],[46,991,80,-42,-72,-1],
      [62,992,101,-43,-73,-1],[65,1000,106,-40,-75,-1],
      [72,1037,96,13,-84,.8],[81,1107,109,50,-67,1]]);
    const p=first(63);
    const cx=p.x+p.front[0]+50*cos(catchAngle);
    const cy=p.y+p.front[1]+50*sin(catchAngle);
    const [hx,hy,angle]=key(f,[
      [0,900,387,0],[26,899,364,0],[45,875,356,0],[58,cx+8,cy-6,catchAngle],
      [63,cx,cy,catchAngle],[66,cx+8,cy+15,.74],[70,956,368,1.66],
      [74,1048,404,2.27],[77,1145,351,2.36]]);
    const q={x,y:floor-h,neck:[nx,ny],look,scale:1,front:[hx-x,hy-floor+h],
      back:key(f,[[0,73,-29],[45,42,-11],[63,51,-57],[72,97,-55],[80,23,-12]]),
      feet:[[936-x,h-10,0],[1072-x,h-10,0]],
      holder:f>63?'anchor':null,angle,bend:2*ease((f-66)/8)-1,
      kick:clamp((f-63)/19)*.72+.28};
    q.feet[0]=key(f,[[0,...q.feet[0]],[69,...q.feet[0]],[74,-92,45,.81],[78,-20,45,.38],[82,6,90,0]]);
    return f<74?q:morph(q,pose,ease((f-74)/8));
  }
  function crossing(s){
    const f=s.f;
    s.layer(1,c=>{
      city(s,c,0,520);
      track(c,-170,344,495,0);track(c,739,1460,495,55);
      const a=first(f),b=second(f);
      if(a.x<344 || a.x>739)shadow(c,a.x,floor,1,floor-a.y-115);
      shadow(c,b.x,floor,1);
      drawRunner(s,c,a,fox);drawRunner(s,c,b,tern);
      burst(c,329,floor,f-30,cream);
      burst(c,885,318,f-63,'#fffbac',.94);
      burst(c,858,floor,f-72,cream);
      if(f>=63 && f<74)star(c,883,317,(74-f)*1.95,'#fffdd6',.27);
    });
  }

  function checks(c,x,y,a,size){
    c.save();c.translate(x,y);c.rotate(a);
    c.fillStyle=cream;c.fillRect(0,0,size*16,size*2);c.fillStyle=ink;
    for(let k=0;k<16;k++)c.fillRect(size*k,(k%2)*size,size,size);
    c.restore();
  }
  function scraps(s,c,elapsed,origin,speed){
    if(elapsed<0)return;
    const rnd=s.random;
    for(let j=0;j<86;j++){
      const t=elapsed-rnd(j*6)*7;
      if(t<0)continue;
      const angle=rnd(622+j)*PI;
      const v=4+rnd(j+88)*23;
      const x=origin[0]+(v*cos(angle)+speed)*t;
      const y=origin[1]-v*sin(angle)*t+.28*t*t;
      const r=t*(.08+rnd(j*3)*.3)+angle;
      if(x>0&&x<1280 && y>0&&y<720){
        const col=[cream,'#ff4731',amber,'#24edd1'][j%4];
        line(c,[x,y],[x+cos(r)*14,y+sin(r)*14],col,3+rnd(42+j)*7);
      }
    }
  }
  function finish(s){
    s.layer(1,c=>{
      const f=s.f,k=1.57,speed=5.5;
      const d=f*(11*k-speed), pole=710+(48-f)*(11*k-speed),y=592;
      const a=sprint(56+speed*f,y,f+1,k);
      const b=sprint(437+speed*f,y,f+9,k,'anchor');
      city(s,c,d+300,607);
      streaks(s,c,f,.5);
      track(c,-180,1450,542,d);
      // A checkered gantry behind the athletes.
      line(c,[pole+144,105],[pole+144,567],ink,18);
      line(c,[pole+144,105],[pole+144,567],cream,7);
      checks(c,pole-196,16,.073,26);
      for(let j=0;j<5;j++){
        const x=pole+141-j*84;
        poly(c,[[x-69,95],[x,100],[x-38,150]],j%2?amber:'#ff392e');
      }
      line(c,[pole+122,545],[pole-36,634],cream,24);
      shadow(c,a.x,y,k);shadow(c,b.x,y,k);
      drawRunner(s,c,a,fox);drawRunner(s,c,b,tern);
      // Thin finish tape catches the chest, splits, then falls in two arcs.
      const u=Math.max(0,f-48), flex=s.ease(44,48);
      const knot=[pole+22+52*flex,359-15*flex];
      for(const side of [-1,1]){
        const p=[pole+side*150,359-side*33],pts=[];
        for(let n=0;n<=18;n++){
          const t=n/18;
          const [x,y]=lerp(p,knot,t);
          pts.push([x+t*u*(14-1.7*side),y+14*sin(PI*t)+t*(.54*u*u-19*u*side+22*sin(t*12+u)*s.ease(48,53))]);
        }
        for(const [w,col] of [[19,ink],[14,'#ffe66d'],[3,'#ef372a']]){
          c.beginPath();c.moveTo(...pts[0]);pts.slice(1).forEach(pt=>c.lineTo(...pt));
          c.lineWidth=w;c.strokeStyle=col;c.stroke();
        }
      }
      line(c,[pole-150,382],[pole-150,628],ink,13);
      line(c,[pole-150,382],[pole-150,628],cream,5);
      oval(c,pole-150,383,12,12,amber);
      burst(c,784,344,f-48,cream,2);
      scraps(s,c,f-48,[784,344],-3);
    });
  }
  function celebrate(s){
    s.layer(1,c=>{
      const f=s.f, k=1.7,y=590;
      city(s,c,0,642,true);
      track(c,-170,1450,548,40);
      // Close the last stretch in the air. The sneakers stay planted in
      // the anticipation and recovery poses on each side of the jump.
      const dx=258-70*s.ease(19,34);
      const height=113-32*s.ease(4,14)+36*s.ease(14,19)
        +49*Math.max(0,1-((f-29)/10)**2)
        -30*s.ease(39,44)+27*s.ease(44,56);
      const air=Math.max(0,height-117);
      const hand=key(f,[[0,62,-20],[12,61,-10],[20,102,-64],
        [27,dx/k,-130],[34,dx/k,-141],[37,dx/k,-141],[44,94,-35],[56,84,-110],[74,86,-114]]);
      for(const side of [1,-1]){
        const x=640-dx*side;
        const [nx,ny]=key(f,[[0,14,-85],[14,32,-79],[25,20,-84],[37,20,-84],
          [44,29,-75],[56,6,-85]]);
        const p={x,y:y-height*k,face:side,scale:k,neck:[nx,ny],
          front:key(f,[[0,-47,-40],[14,-55,-48],[25,-72,-117],
            [39,-70,-91],[44,-54,-42],[56,-63,-155],[74,-66,-152]]),
          back:hand,backBend:1,bend:-1,kick:.48+.1*sin(f*.2),
          feet:[[-49-air*.68,height-10-air*1.6,.012*air],[42+air*.47,height-10-air*1.36,-.004*air]],
          holder:side===-1?'anchor':null, angle:key(f,[[0,1.2],[15,1],[27,.54],[44,1.06],[56,1.28]])[0],
          blink:f>=42&&f<45};
        shadow(c,x,y,k,k*(air+4));
        drawRunner(s,c,p,side===1?fox:tern);
      }
      burst(c,640,y-(height-hand[1])*k,f-27,cream,1.8);
      for(let j=0;j<61;j++){
        const v=3+s.random(j*6)*4, x=wrap(s.random(73+j)*1450+f*(s.random(37+j)-.45)*4,1450)-85;
        const h=wrap(s.random(16+j)*990+f*v,990)-210;
        if(x>360&&x<925&&h>70)continue;
        const a=j+f*.2;
        line(c,[x,h],[x+14*cos(a),h+14*sin(a)],[cream,'#ff6042',amber,'#3de3b9'][j%4],7);
      }
    });
  }

  // All audio cues use the global frame index. The foot clocks continue through cuts.
  const sounds=[
    {at:0,kind:'wind',length:269,gain:.13},
    {at:85,kind:'whoosh',length:31,gain:.32,pan:-.3},
    {at:90,kind:'impact',length:9,gain:.25,pan:-.43},
    {at:123,kind:'click',length:5,gain:.23,pan:.38},
    {at:123,kind:'chime',length:24,hz:990,gain:.19,pan:.38},
    {at:132,kind:'impact',length:10,gain:.38,pan:.29},
    {at:193,kind:'whoosh',length:12,gain:.29},
    {at:198,kind:'noise',length:5,gain:.25},
    {at:198,kind:'click',length:8,hz:876,gain:.4},
    {at:243,kind:'impact',length:8,gain:.22},
    {at:252,kind:'click',length:6,gain:.37,hz:696},
    {at:252,kind:'chime',length:31,gain:.23,hz:1318.51},
    {at:264,kind:'impact',length:12,gain:.32}
  ];
  for(const [first,end] of [[5,59],[68,86],[140,149],[150,221]]){
    for(let at=first;at<=end;at+=9)sounds.push({at,kind:'impact',length:5,gain:.21,hz:142});
  }
  for(const [i,at] of [198,204,210,216,252,258,264,273,279].entries()){
    sounds.push({at,kind:'pluck',gain:.13,hz:[330,440,554,659,440,554,659,880,1108][i],length:21});
  }
  window.FILM={
    title:'Relay',width:1280,height:720,fps:30,test:[60,90],sounds,
    shots:[
      {name:'The sprint',frames:60,camera:[[0,0,0,1,0],[59,24,-13,1.05,-1]],draw:opening},
      {name:'The exchange',frames:90,camera:[[0,-44,-21,1,0],[50,4,-16,1.05,-1],[71,73,2,1.1,0],[89,89,14,1.06,0]],draw:crossing},
      {name:'The finish line',frames:75,camera:[[0,-12,0,1,1],[48,60,-14,1.07,-1],[74,94,5,1.02,0]],draw:finish},
      {name:'Teamwork',frames:75,camera:[[0,0,0,1,0],[74,0,-19,1.09,0]],draw:celebrate}
    ]
  };
})();
