/* BEACON  |  A courier carries the last light out to sea.
 * The whole short is painted from paths, including the sky. No sprites to load.
 * Scene direction is near the end of this file. Local drawing units are pixels.
 */
(() => {
  'use strict';

  const {sin, cos, PI, exp, pow, max, min, abs, atan2} = Math;
  const TAU = 2*PI;
  const mix = (a,b,t) => a+(b-a)*t;
  const clamp = x => max(0,min(1,x));
  const pulse = (x,center,spread) => exp(-(((x-center)/spread)**2));
  const random = seed => {const r=sin(seed*87.521+15.783)*19587.123; return r-Math.floor(r)};
  const ink = '#102335', brass = '#ffb451', cream = '#ffedba';
  function tint(a,b,k) {
    const x=parseInt(a,16),y=parseInt(b,16);
    return '#'+[16,8,0].map(i=>Math.round(mix((x>>i)&255,(y>>i)&255,k)).toString(16).padStart(2,'0')).join('');
  }
  function wash(c,x,y,X,Y,...colors) {
    const g=c.createLinearGradient(x,y,X,Y);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function glow(c,x,y,r,col,alpha=1) {
    c.save(); c.globalAlpha*=alpha;
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col); g.addColorStop(1,col+'00');
    c.fillStyle=g; c.fillRect(x-r,y-r,2*r,2*r); c.restore();
  }
  function path(c,d,fill,edge,width=1) {
    const p=typeof d==='string'?new Path2D(d):d;
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p)}
  }
  const line = (c,d,col,width) => path(c,d,null,col,width);
  function oval(c,x,y,rx,ry,col,edge,width=1) {
    const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,TAU);
    path(c,p,col,edge,width);
  }
  function star(c,x,y,r,color) {
    c.save(); c.translate(x,y); c.scale(r,r);
    path(c,'M0 -1 Q.065 -.08 .76 0 Q.065 .08 0 1 Q-.065 .08 -.76 0 Q-.065 -.08 0 -1Z',color);
    c.restore();
  }

  // A deep, motionless sky. A gap in the cloud deck opens up after the delivery.
  function sky(s,k,horizon) {
    s.layer(0,c=>{
      c.fillStyle=wash(c,0,-80,60,horizon+50,
        tint('071529','202e58',k),tint('13445e','af5362',k),
        tint('338899','ff9750',k),tint('a7d8c3','fff496',k));
      c.fillRect(0,0,s.w,s.h);
      glow(c,475,horizon-92,500,tint('84fce4','ffdf75',k),.52);
      if(k>0){
        c.save();c.globalAlpha=k;
        glow(c,406,horizon-68,252,'#ffda77',.78);
        oval(c,406,horizon-68,50,50,'#fff6b2');
        c.restore();
      }
    });
    // Stacked banks of cloud. Each scallop has a lit lower edge.
    for(let i=0;i<4;i++) s.layer(.12+i*.065,c=>{
      const baseline=horizon-112-85*i-66*k;
      c.translate(-s.n*(.20+i*.13),baseline);
      const p=new Path2D();
      p.moveTo(-460,-940);p.lineTo(-460,0);
      let x=-460,y=0,j=0;
      while(x<1940) {
        const a=random(++j+91*i),b=random(711+j+42*i);
        const width=78+a*214;
        const Y=29*cos((x+i*161)*.009)+47*sin(x*.005+i)-80*pulse(x,410,280)+b*36;
        p.bezierCurveTo(x+width*.2,y+27+a*32,x+width*.84,Y+25+b*41,x+width,Y);
        y=Y;x+=width;
      }
      p.lineTo(x,-940);p.closePath();
      const shade=tint(['337b92','225a77','163956','0e233e'][i],['ee8756','b04c55','593550','202a4a'][i],k);
      c.save();c.globalAlpha=.56;c.translate(-4,5);path(c,p,tint('9ef8ee','ffdb75',k));c.restore();
      path(c,p,wash(c,0,-214,0,112,shade,shade,shade+'bb'));
      for(let j=0;j<42;j++){
        const X=2000*random(i*211+j)-250,Y=135*random(j+915+i*46)-21;
        const length=180*random(j+812);
        c.save(); c.translate(X,Y); c.rotate(-.042); c.scale(length,2+7*random(7111+j));
        path(c,'M0 0 Q.42 -1.2 .61 -.5 L1 -.4 Q.37 .85 0 0',j%3?'#d2ffff18':'#09203e18');
        c.restore();
      }
    });
    // A distant fork of lightning, well behind the unlit tower.
    const bolt=pulse(s.n,19,1.3)+.58*pulse(s.n,23,1.1);
    if(bolt>.004)s.layer(.34,c=>{
      c.save();c.globalAlpha=clamp(bolt);
      glow(c,813,211,348,'#beffff',.48);
      const d='M911 -120 L792 129 L836 114 L709 276 L768 243 L644 494 M709 276 L613 317 L542 404 M792 129 L745 142 L705 188';
      line(c,d,'#bafffb22',19);line(c,d,'#adfaff55',8);line(c,d,'#dcfff6',2.5);c.restore();
    });
  }

  function headland(c,x,y,size,col) {
    c.save(); c.translate(x,y);c.scale(size,abs(size));
    path(c,'M-40 20 L1 -32 L86 -37 L120 -57 L150 -56 L230 -119 L246 -114 L355 -238 L395 -250 L450 -318 L560 -316 L671 21Z',col);
    path(c,'M106 -45 L233 -119 L246 -114 L355 -238 L373 -241 L312 -156 L275 -139 L266 -105 L185 -53Z M366 -173 L450 -318 L494 -316 L419 -233 L408 -202Z','#d6ffff1c');
    c.restore();
  }
  function sea(s,k,h) {
    s.layer(.37,c=>{
      const edge=tint('266079','aa605c',k);
      headland(c,986,h,.67,edge);headland(c,237,h,-.69,edge);
      headland(c,635,h,.22,edge);headland(c,335,h,-.28,edge);
      c.fillStyle=wash(c,0,h,0,793,tint('388899','e49661',k),tint('13506b','6e495f',k),'#082238');
      c.fillRect(-380,h,2100,850);
      // Little horizontal cuts of sun on the water.
      c.save();
      for(let i=0;i<265;i++){
        const v=random(i+60),y=h+v*v*230,x=random(i+9011)*1700-165;
        c.globalAlpha=.12+.56*pow(.5+.5*cos(.17*s.n+i*21),2);
        const warm=abs(x-415)<104+v*62;
        oval(c,x+10*cos(i+s.n*.09),y,3+random(i+9)*20*(.27+v),.8+v*1.8,
          warm?tint('b2ece1','fffaa4',k):tint('7bc6bc','ffb96b',k));
      }
      c.restore();
    });
  }
  function waves(c,f,h,amp,speed,k,dark) {
    const y=x=>h+amp*(sin(x*.013+f*speed)+.36*sin(x*.022+f*speed*1.5)+.1*sin(x*.06+f*speed*3));
    const p=new Path2D();p.moveTo(-440,1260);
    for(let x=-440;x<=1700;x+=6)p.lineTo(x,y(x));
    p.lineTo(1700,1260);
    const surface=dark?tint('114459','3b3953',k):tint('197083','965362',k);
    path(c,p,wash(c,0,h-amp,0,h+amp*3,surface,dark?'#07182c':'#102b46'),
      dark?tint('5799a0','eb7861',k):tint('77d9ce','ffb66d',k),2.3);
    for(let i=0;i<43;i++) {
      const x=(random(i+312)*2050+3700-f*speed*51)%1760-225;
      c.beginPath(); c.moveTo(x,y(x)+6);
      for(let j=1;j<9;j++)c.lineTo(x+j*6,y(x+j*6)+6+sin(j*.4)*4);
      c.lineWidth=1+random(i+23)*3;c.strokeStyle=i%3?'#fff7ce50':'#8ceced55';c.stroke();
    }
  }
  // One trawler, facing the safe channel on the left.
  function boat(c,x,y,z,f,k) {
    c.save();c.translate(x,y+6*sin(.132*f));c.scale(z,z);c.rotate((.15-.09*k)*sin(f*.111));
    path(c,'M-93 -32 Q-45 -17 84 -24 L76 3 Q-5 14 -63 3Z',ink);
    path(c,'M-88 -27 Q-28 -14 82 -21 L80 -10 Q-32 -8 -77 -16Z','#be4335');
    path(c,'M-35 -23 L-31 -64 L28 -65 L48 -23Z',wash(c,-30,-23,39,-24,tint('b9ccca','ffe79d',k),'#628595'),ink,3);
    path(c,'M-41 -63 L40 -63 L29 -72 L-37 -71Z M42 -28 L42 -57 L56 -58 L60 -26Z',ink);
    for(let i=0;i<3;i++)oval(c,-21+i*20,-49,6,8,tint('304454','fff6a6',k),ink,2);
    line(c,'M9 -66 L9 -121 M-13 -93 L22 -93',ink,4);
    line(c,'M9 -110 L-67 -26 M9 -110 L68 -22',ink,1.6);
    path(c,'M8 -120 Q-14 -123 -37 -112 L-24 -109 L-30 -102 L9 -109Z','#f0432c');
    glow(c,9,-120,23,'#ffaf45',.67+.3*sin(.23*f));
    oval(c,9,-120,2.8,2.8,cream);
    if(k>.1)glow(c,-14,-48,34,'#ffcf49',k*.7);
    for(let j=0;j<45;j++){
      let v=(j*.318+f*.035)%1;
      oval(c,-80+v*241,2-sin(v*PI)*random(j+320)*15,1+v*21,1+random(j+140)*3,'#fffeea99');
    }
    c.restore();
  }

  function rock(c,x,y,z,k) {
    c.save();c.translate(x,y);c.scale(z,z);
    path(c,'M-312 27 L-241 -10 L-216 -46 L-166 -55 L-148 -90 L-46 -122 L76 -119 L103 -98 L146 -102 L230 -51 L261 -4 L327 26Z',wash(c,-80,-123,82,32,tint('184055','5e3b50',k),'#071931'));
    path(c,'M-243 -6 L-214 -44 L-165 -54 L-147 -88 L-73 -119 L-121 -67 L-147 -54 L-159 -24Z M-93 -24 L-49 -110 L-20 -87Z M107 -67 L146 -101 L229 -50 L137 -71Z',tint('3b7c82','bd5f52',k));
    path(c,'M-85 -93 L-39 -120 L-6 -96 L-23 -78Z M28 -101 L95 -90 L41 -57Z M-181 -41 L-225 13 L-117 -32Z','#111b30');
    c.restore();
  }

  function lighthouse(c,k,f) {
    // The origin is the empty brass socket at the heart of the lamp.
    const body='M-56 88 L56 88 L85 397 L-85 397Z';
    const rim=tint('87d4cf','ffd58b',k);
    path(c,body,wash(c,-70,0,70,0,rim,tint('7e9fb1','ffd1a0',k),'#526179','#193451'),ink,3);
    c.save();c.clip(new Path2D(body));
    for(const y of [147,284]) {
      path(c,'M-90 '+y+' q100 25 180 -2 v66 q-90 28 -180 2Z',wash(c,-75,0,75,0,'#ff7040','#a5232d','#401c38'));
    }
    path(c,'M-96 85 L88 83 L72 234 L-53 125Z','#08142d77');
    for(let j=0;j<6;j++)line(c,'M-95 '+(116+j*48)+' q90 26 180 -2','#0f24432f',1);
    for(let j=0;j<3;j++){
      const y=123+j*109;
      c.save(); c.translate(-23,y);
      path(c,'M-7 19 L-7 0 C-7 -9 7 -9 7 0 L7 19Z',ink,rim,1.4);
      if(k>0){glow(c,-1,5,23,'#ff9324',k*.83); oval(c,-1,6,4,9,'#ffde74')}
      c.restore();
    }
    c.restore();
    line(c,'M-56 101 L-84 389',rim,3);
    path(c,'M-103 60 L103 60 L103 75 L71 86 L65 98 L-65 98 L-71 86 L-103 75Z',ink);
    path(c,'M-102 62 L103 62 L101 68 L-102 68Z M-71 86 L63 86 L62 89 L-68 89Z','#506171');
    path(c,'M-72 -64 L72 -64 L72 56 L-72 56Z',wash(c,-60,0,70,0,'#1e4a5b','#10233b','#3c6370'),ink,4);
    path(c,'M-72 -63 L-28 -64 L-52 52 L-72 55Z M33 -64 L47 -64 L14 56 L2 56Z','#adf6ee24');
    line(c,'M-49 -64 L-49 58 M49 -64 L49 58','#05172c',4);
    path(c,'M-93 -73 L-78 -80 Q-56 -117 -15 -124 L-9 -139 L9 -139 L15 -124 Q57 -116 78 -80 L93 -73 L92 -61 L-93 -61Z',wash(c,-78,0,60,0,'#ff6d37','#ac2638','#331835'),ink,3);
    path(c,'M-79 -80 Q-59 -118 -6 -124 Q-55 -107 -60 -81Z M-50 -81 Q-39 -116 -1 -125 Q-32 -101 -35 -81Z','#ffd59777');
    path(c,'M-93 -76 L93 -76 L94 -61 L-94 -61Z',ink);
    line(c,'M-93 -75 H93 M-72 -61 V-42 M-72 42 V58 M72 -61 V58',rim,2.8);
    line(c,'M0 -139 V-183',ink,3.5);
    oval(c,0,-168,7,7,brass,ink,2);
    c.save(); c.translate(0,-183);
    path(c,'M0 0 Q-16 '+(5*sin(.31*f))+' -36 4 L-57 17 L-24 13 L0 20Z','#ef4333');
    c.restore();

    // The little charge has the same size and markings as this receiver.
    path(c,'M-34 54 L-30 40 L-18 35 L-15 -13 L15 -13 L18 35 L30 40 L34 54Z',ink,brass,1.5);
    for(const r of [46,39,31,25]) oval(c,0,0,r,r,r===31?'#0b192c':null,r===31?brass:'#71afbd',r===31?4:1.25);
    for(let i=0;i<12;i++){
      oval(c,42*cos(i*PI/6),42*sin(i*PI/6),1.8,1.8,brass);
    }
    if(k>0){
      glow(c,0,0,143,'#ff9f18',k);
      oval(c,0,0,37,37,tint('472532','ffd953',k));
      star(c,0,0,30,'#fffde2');
    }
    for(let x=-102;x<105;x+=17)line(c,'M'+x+' 61 v-23',ink,2);
    line(c,'M-104 38 H104 M-113 58 H113',ink,4.6);
    line(c,'M-104 36 H104 M-113 56 H113',rim,1.7);
  }

  function charge(c,x,y,z) {
    c.save();c.translate(x,y);c.scale(z,z);
    glow(c,0,0,98,'#ff7e13',.46);glow(c,0,0,52,'#ffcb43',.9);
    oval(c,0,0,22,22,'#ffb21d','#ffed87',2.5);
    glow(c,-4,-4,25,'#ffffaf');
    star(c,-1,-1,19,'#fffde9');
    c.restore();
  }

  function courier(c,x,y,z,roll,f,open=0,reverse=false) {
    c.save();c.translate(x,y);c.rotate(roll);c.scale(reverse?-z:z,z);
    // A pair of iris claws. The cargo comes free at frame 112.
    path(c,'M-16 36 L-11 58 L11 58 L16 36Z',ink,brass,2);
    for(const sign of [-1,1]){
      c.save();c.translate(0,49);c.scale(sign,1);c.rotate(-open*1.22);
      path(c,'M0 0 Q-42 8 -28 53 L-18 63 L-14 57 Q-35 17 1 10Z',ink,cream,1.4);
      line(c,'M-1 4 Q-25 7 -26 24','#cf7135',3);
      oval(c,-25,24,3,3,brass);
      c.restore();
    }
    // Swashplate, counter-rotating blades, and rotor trails.
    line(c,'M-4 -33 V-61 M5 -37 V-62',ink,6);
    for(let j=0;j<2;j++){
      c.save();c.translate(0,-61-j*13);
      oval(c,0,0,116,9,'#c5fbfe36','#fff7cb9e');
      const a=f*1.17*(j?-1:1)+j*1.38;
      for(const sign of [-1,1]){
        const X=115*sign*cos(a),Y=8*sign*sin(a);
        c.beginPath();c.moveTo(0,0);c.lineTo(X,Y);c.strokeStyle=ink;c.lineWidth=4.6;c.stroke();
        c.beginPath();c.moveTo(.8*X,.8*Y);c.lineTo(X,Y);c.strokeStyle='#ffb53e';c.stroke();
      }
      oval(c,0,-1,10,5,'#c52e27',ink,2);
      c.restore();
    }
    line(c,'M0 -60 V-73',ink,5);
    // Enamel body. The same light over the sea appears in the glass.
    path(c,'M-52 -11 L-91 -23 L-105 -47 L-122 -46 L-117 -6 L-111 4 L-49 22Z',
      wash(c,-112,-41,-115,13,'#ffbf5f','#ff5731','#9a1c33'),ink,3);
    path(c,'M-105 -27 L-101 4 L-92 6 L-94 -23Z',cream);
    oval(c,-111,-46,5,3,'#ffdc60');
    path(c,'M-64 2 C-68 -34 -29 -50 -2 -48 C48 -49 79 -22 77 7 Q75 49 10 48 C-40 52 -63 29 -64 2Z',wash(c,0,-46,0,49,'#fff094','#ff6530','#e52d1a','#81243a','#2b172c'),ink,3.5);
    path(c,'M-63 -6 Q-35 -15 0 4 Q35 17 76 2 L76 15 Q35 30 -4 16 Q-40 2 -63 6Z',cream);
    path(c,'M19 -41 Q63 -38 71 -7 Q76 6 58 10 C27 14 -3 4 -2 -22 Q0 -41 19 -41Z',wash(c,18,-36,48,8,'#98f1ed','#28809a','#122c44','#0a2138'),ink,4);
    line(c,'M15 -33 Q34 -39 51 -23','#e1ffef',3.6);
    line(c,'M42 -34 Q28 -23 31 8',ink,3);
    path(c,'M-5 -46 Q-44 -42 -52 -25 Q-39 -31 -12 -35Z','#ffee958c');
    oval(c,-34,2,16,16,'#c7282b',cream,2);
    star(c,-34,2,13,cream);
    for(let i=0;i<3;i++)line(c,'M'+(-18+i*6)+' 25 l-3 8',ink,2.3);
    oval(c,69,13,7,6,cream,ink,2);
    glow(c,71,13,27,'#fff199',.57);
    oval(c,-1,47,10,5,'#ef9333',ink,2);
    if(!open)charge(c,0,84,1);
    c.restore();
  }

  function ray(c,x,y,a,power,spread) {
    if(power<=0)return;
    c.save(); c.translate(x,y); c.rotate(a);
    c.globalAlpha=clamp(power);
    c.scale(1,spread);
    for(let i=3;i>0;i--){
      const r=113+i*66;
      path(c,'M-2 -9 L1570 -'+r+' L1570 '+r+' L-2 9Z',
        wash(c,0,0,1550,0,'#ffed9dd1','#ffca6a70','#fff59f23'));
    }
    path(c,'M0 -6 L1560 -44 L1560 44 L0 6Z',wash(c,0,0,1550,0,'#fffcd591','#fff99f00'));
    c.restore();
  }
  function beacon(c,x,y,z,power,f) {
    c.save();c.translate(x,y);c.scale(z,z);lighthouse(c,power,f);c.restore();
  }
  function flare(c,x,y,z,power,f) {
    if(power<=0)return;
    c.save(); c.translate(x,y); c.scale(z,z);c.globalAlpha=power;
    glow(c,0,0,231,'#ff9235',.37);
    glow(c,0,0,112,'#ffcc38',.8);glow(c,0,0,63,'#fffad3');
    star(c,0,0,51+5*sin(f*.24),'#ffffea');
    c.scale(1,.065);glow(c,0,0,184,'#fffcbf',.7);
    c.restore();
  }
  // A faint, fixed grain keeps gradients from banding without temporal noise.
  let stock;
  function weather(s,k) {
    const {n}=s;
    s.layer(1.5,c=>{
      c.save();
      for(let j=0;j<286;j++){
        const v=random(100+j),len=(12+v*v*62)*(1-.7*k);
        const y=((random(110+j)*1e3+n*(20+18*v))%972)-116;
        const x=((13000+1820*random(j+411)-n*(12+21*v))%1820)-188;
        c.beginPath(); c.moveTo(x,y); c.lineTo(x-len*.86,y+len);
        c.strokeStyle='#dbffff';c.lineWidth=.7+2*v*v;c.globalAlpha=(.044+.16*random(30-j))*(1-k);
        c.stroke();
      }
      c.restore();
    });
    s.layer(0,c=>{
      const g=c.createRadialGradient(641,361,257,641,361,800);
      g.addColorStop(0,'#050e2400');g.addColorStop(1,'#050e247f');
      c.fillStyle=g;c.fillRect(0,0,1280,720);
      if(!stock) {
        stock=document.createElement('canvas');stock.width=stock.height=256;
        const q=stock.getContext('2d'),pixels=q.createImageData(256,256);
        for(let j=0;j<pixels.data.length;j+=4){
          const v=random(j),color=v>.5?255:0;
          pixels.data[j]=pixels.data[j+1]=pixels.data[j+2]=color;
          pixels.data[j+3]=abs(v-.5)*17;
        }
        q.putImageData(pixels,0,0);
      }
      c.fillStyle=c.createPattern(stock,'repeat');c.fillRect(0,0,1280,720);
    });
  }

  function coast(s,final) {
    const {f,n}=s,k=final ? .49+.51*s.ease(0,49) : 0;
    const X=985,Y=211,h=474;
    sky(s,k,h);sea(s,k,h);
    s.layer(.63,c=>waves(c,n,544,9,.087,k,false));
    s.layer(1,c=>{
      c.lineJoin='round';
      beacon(c,X,Y,.95,final?1:0,n);
      rock(c,X,650,1.06,k);
      if(final) {
        const angle=2.59+.29*s.ease(0,35)-.14*s.ease(36,69);
        ray(c,X,Y,angle,1,.88);
        flare(c,X,Y,1.05,1,n);
        // Pinpricks of spray picked up in the beam.
        for(let j=0;j<61;j++){
          const t=random(260+j),x=X-t*1030;
          const y=Y-t*1030*Math.tan(angle)+(random(303+j)-.5)*(355*t);
          star(c,x+9*sin(.09*n+j),y+8*cos(.14*n+j),2+3*random(j+71),'#fff9ceac');
        }
      }
    });
    s.layer(1.08,c=>waves(c,n,601,14,.084,k,false));
    s.layer(1.13,c=>{
      if(final)boat(c,540-290*s.t,588,1.06,n,k);
      else boat(c,533-78*s.t,581,.84,n,0);
    });
    s.layer(1.34,c=>waves(c,n,623,20,.093,k,true));
    s.layer(1.52,c=>waves(c,n,709,28,.116,k,true));
    s.layer(1,c=>{
      c.lineJoin='round';c.lineCap='round';
      if(final) {
        const x=743-477*s.ease(0,67),y=143+48*sin(s.t*PI)+27*sin(s.t*TAU)+7*cos(.235*f);
        const z=.83+.38*s.ease(11,69);
        courier(c,x,y,z,-.12*sin(s.t*TAU)+.046*sin(.21*f),n,1,true);
      }else{
        const x=188+462*s.t+29*sin(1.44*PI*s.t),y=243-75*s.t+45*sin(s.t*3.36*PI)+8*sin(f*.22);
        courier(c,x,y,1.31-.37*s.t,.085+.134*cos(s.t*3.36*PI)+.05*cos(f*.34),n);
      }
    });
    weather(s,k);
  }

  function transfer(s) {
    const {f,n}=s, X=927,Y=334;
    const power=s.ease(62,70),heat=s.ease(65,95),blink=pulse(f,67,4);
    sky(s,heat,621);sea(s,heat,621);
    s.layer(.51,c=>waves(c,n,698,17,.056,heat,true));
    s.layer(1,c=>{
      c.lineJoin='round';c.lineCap='round';
      beacon(c,X,Y,2.48,power,n);
      const x=239+273*s.ease(0,33)-203*s.ease(58,95);
      const y=220-27*s.ease(2,28)+6*sin(f*.24)+10*s.ease(69,93);
      const angle=.087*cos(PI*s.ramp(1,30))*(1-s.ease(24,39))+.08*s.ease(62,91);
      const z=1.82;
      const release=s.ease(36,43);
      courier(c,x,y,z,angle,n,release);
      if(release&&f<=65) {
        const t=s.ease(40,62);
        const point=u=>s.arc([x-z*84*sin(angle), y+z*84*cos(angle)],[X,Y],72,u);
        for(let i=31;i>0;i--) {
          if(t<i/67)continue;
          const [tx,ty]=point(t-i/67);
          const fuzz=i*.88;
          c.save(); c.globalAlpha=(1-i/32)*.92;
          oval(c,tx,ty,13-i*.38,12-i*.34,'#ffb73368');
          star(c,tx+fuzz*sin(i*17),ty+fuzz*cos(i*109),3+random(i)*8,'#fff395');c.restore();
        }
        const [ox,oy]=point(t);
        charge(c,ox,oy,z+.47*t);
      }
      if(f>=62){
        const u=s.ramp(62,89);
        c.save();c.globalAlpha=1-u;
        oval(c,X,Y,67+214*u,67+214*u,null,cream,7*(1-u));
        for(let j=0;j<22;j++) {
          const r=48+(72+144*random(70+j))*u,a=TAU*j/22;
          star(c,X+r*cos(a),Y+r*sin(a)+76*u*u,6+6*random(j),cream);
        }
        c.restore();
      }
      ray(c,X,Y,3.34-.63*s.ease(71,95),s.ease(68,78),1.17);
      flare(c,X,Y,2.26,power,n);
      glow(c,X,Y,534,'#fff8af',blink*.56);
    });
    weather(s,.68*heat);
  }

  window.FILM={
    title:'Beacon',fps:24,width:1280,height:720,
    test:[108,72],
    shots:[
      {name:'A light in the squall', frames:72,
       camera:[[0,-22,-2,1,-1],[24,5,14,1.046,1],[71,86,-23,1.13,-1.5]],
       draw:s=>coast(s,false)},
      {name:'The handoff', frames:96,
       camera:[[0,-49,11,1.01,.7],[42,9,-19,1.05,0],[61,70,-22,1.11,0],[95,39,-12,1.04,-.6]],
       draw:transfer},
      {name:'Homeward', frames:72,
       camera:[[0,61,-10,1.16,-1.6],[51,0,0,1.015,0],[71,-8,0,1,0]],
       draw:s=>coast(s,true)}
    ],
    sounds:[
      {at:0,kind:'wind',length:173,gain:.18,pan:-.3},
      {at:0,kind:'rain',length:169,gain:.13,pan:.2},
      {at:3,kind:'whoosh',length:49,gain:.21,hz:107,endHz:153,pan:-.6},
      {at:23,kind:'impact',length:34,gain:.35,hz:74,endHz:30,pan:.34},
      {at:57,kind:'whoosh',length:52,gain:.25,hz:91,endHz:67,pan:-.44},
      {at:109,kind:'click',length:4,gain:.34,hz:1320},
      {at:112,kind:'chime',length:22,gain:.16,hz:587},
      {at:112,kind:'whoosh',length:23,gain:.3,hz:128,endHz:812,pan:.3},
      {at:134,kind:'impact',length:27,gain:.37,hz:171,endHz:49,pan:.38},
      {at:134,kind:'chime',length:61,gain:.29,hz:880,pan:.32},
      {at:142,kind:'chime',length:43,gain:.15,hz:1175,pan:.2},
      {at:148,kind:'whoosh',length:46,gain:.32,pan:-.3},
      {at:168,kind:'wind',length:72,gain:.154},
      {at:168,kind:'pluck',length:46,gain:.23,hz:293.66},
      {at:177,kind:'chime',length:39,gain:.12,hz:440,pan:-.45},
      {at:183,kind:'pluck',length:43,gain:.22,hz:554.37,pan:-.15},
      {at:197,kind:'chime',length:43,gain:.16,hz:587.33}
    ]
  };
})();
