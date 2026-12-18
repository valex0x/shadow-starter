// The Shadow • pivoting paper leaf, cut-out view and light falling on the sheet.
// Coordinate units: 1 full-size pixel. The view into the valley uses only the
// scenic interior of the supplied cover, as a fixed piece of background art.
(() => {
  'use strict';
  const L=1160, R=1630, T=185, B=870, W=R-L, H=B-T;
  const landscape = new Image();
  landscape.src=new URL("refs/01-Cover.png", document.currentScript.src).href;
  const panorama = new Image();
  panorama.src="Opening-and-ending.png";
  window.doorReady=Promise.all([landscape.decode(),panorama.decode()]).then(()=>makeBackcloth());
  const pi=Math.PI, clamp=t=>Math.min(1,Math.max(0,t)), mix=(a,b,t)=>a+(b-a)*t;
  function random(seed) {
    return ()=>((seed = Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  }
  function stops(g,...list) {for (const [t,col] of list) g.addColorStop(t,col);return g;}
  function poly(c,pts,col) {
    c.beginPath(); for (const p of pts)c.lineTo(...p);c.closePath();c.fillStyle=col;c.fill();
  }
  function glow(c,x,y,w,h,col,falloff) {
    c.save(); c.translate(x,y);c.scale(w,h);
    c.fillStyle=stops(c.createRadialGradient(0,0,0,0,0,1),[0,col],[.47,falloff],[1,'#ffad2b00']);
    c.fillRect(-1,-1,2,2); c.restore();
  }
  function stroke(c,a,b,color,width) {
    c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function oval(c,x,y,rx,ry,col) {
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*pi);c.fillStyle=col;c.fill();
  }

  // A perspective projection about the right jamb. u is measured outwards
  // from the hinge, v down, z across the thickness of the leaf.
  function hinge(f) {
    let p=clamp(f<240?(f-120)/19:(f-240)/8);
    const degrees=(f<190||f>=240?7+88*p*p*(3-2*p):[89,72,48,26,11][f-190]);
    const a=degrees*pi/180, co=Math.cos(a), si=Math.sin(a);
    const project=(u,v,z=0)=>{
      let scl=2360/(2360-u*si-z*co);
      return [920+(R-920-u*co+z*si)*scl,500+(T+v-500)*scl];
    };
    const x=project(W,0)[0], edge=Math.min(R,x),
          aperture=clamp((edge-L)/W), light=Math.pow(aperture,.53);
    return {project,edge,aperture,light,side:x>R?-1:1,degrees};
  }
  window.doorLight=f=>f>=120&&f<190||f>=240&&f<270?hinge(f).light:0;

  function spill(c,{edge,light,project}) {
    c.save();
    c.globalAlpha*=light;
    const r=random(3198), xfar=project(W,H), spread=edge-L;
    // Soft penumbra over the deckle. The beam from the sill widens at floor level.
    glow(c,L+54,545,830,680,'#fffe9bbd','#ffca4c57');
    glow(c,L+27,539,254,501,'#ffffd2bb','#fff46a52');
    glow(c,L+spread*.54,B-4,690,197,'#ffffd4f2','#ffbd35a0');
    const apex=L-505, far=edge-505+spread*1.12;
    const wash=stops(c.createLinearGradient(0,B-10,0,1100),
      [0,'#fff99df2'],[.17,'#ffc738d9'],[.66,'#ff9c2d75'],[1,'#ff90292a']);
    poly(c,[[L,B-8],[edge,B-8],[far,1080],[apex,1080]],wash);
    // Fine strokes all converge on the same vanishing point.
    for(let i=0;i<780;i++) {
      const t=r()*1.3-.15, tx=L+t*spread, dx=apex+(far-apex)*t-tx, off=r()**2;
      const length=.03+.91*r()**2, w=r()**4*19+1;
      const u=tx+dx*off, v=B+off*210;
      poly(c,[[u,v],[u+w,v+r()*2],[u+dx*length,v+210*length]],
        i%4===0?'#a5301015':i%3?'#fff3a41f':'#fffec139');
    }
    // The paper leaf casts a low, warm wedge and a darker contact along its foot.
    const p=[R,B],q=xfar;
    const shade=stops(c.createLinearGradient(0,855,0,1130),
      [0,'#a63f2a89'],[.66,'#a543272e'],[1,'#99442805']);
    poly(c,[p,q,[q[0]+65,1100],[1626,1100]],shade);
    for(let i=0;i<110;i++){
      const t=r(),x=mix(R,q[0],t),y=mix(B,q[1],t);
      stroke(c,[x,y],[x+r()*45-9,y+r()**2*164],'#84251315',r()*3.5+.3);
    }
    glow(c,L+spread*.49,B,spread*.87+8,44,'#ffffdcfa','#ffec728a');
    c.restore();
  }

  function reflections(c,f) {
    // Reflections on the river are staggered in time. The sun stays put.
    const r=random(9501);
    for(let i=0;i<80;i++){
      let t=r(),x=1547-142*t+Math.sin(9*t)*23+(r()-.5)*(9+t*47),y=710+80*t;
      let a=.25+.25*Math.sin(.34*f+r()*2*pi);
      oval(c,x,y,1+6*r(),.25+.86*r(),'rgba(255,251,174,'+a+')');
    }
  }
  function view(c,f,{edge,light}) {
    const x0=L+2,y0=T+3,r=random(9289);
    c.save();c.beginPath();c.rect(x0,y0,Math.max(0,edge-x0),H-6);c.clip();
    c.drawImage(landscape,1360,116,345,485,x0,y0,W-4,H-6);
    if(f!=null)reflections(c,f);
    glow(c,1466,554,193,138,'#fff5a04b','#ffc13d1a');
    const leftLight=stops(c.createLinearGradient(L,0,L+36,0),
      [0,'#fffadd'],[.21,'#ffc321d7'],[1,'#ffbf2f00']);
    c.fillStyle=leftLight;c.fillRect(L,T,38,H);
    const sill=stops(c.createLinearGradient(0,B-38,0,B),
      [0,'#ffda4500'],[.59,'#ffdc4687'],[1,'#ffffc3']);
    c.fillStyle=sill;c.fillRect(L,B-38,W,38);
    for(let i=0;i<170;i++){
      const y=T+r()*H,x=L+r()*W,length=r()**2*267;
      const shift=r()**1.5*14+2;
      const tone=i%2?'#ffde4eba':'#fffbb677';
      if(i%3===0)stroke(c,[L+shift,y],[L+shift+r()*2,y+length],tone,1+r());
      else {
        const row=i%3===1?T+shift:B-shift;
        stroke(c,[x,row],[x+length,row+r()*2],tone,1+r());
      }
    }
    // Contain the brightest glint within the slit in the sheet.
    glow(c,L,532,153,292,'#fffed3a7','#fffc6630');
    if(edge<R)glow(c,edge,536,Math.min(edge-L+26,90),610,'#fffee8ea','#ffda3056');
    c.restore();
    c.save(); c.globalAlpha*=light;
    const halo=random(23248);
    for(let i=0;i<28;i++) {
      const s=halo(),y0=T+s*H-23, x=L-3-3*halo(), y=T+H*halo();
      stroke(c,[x,y0],[x-1+2*halo(),Math.min(y0+150*halo(),B)],i%2?'#a40f0991':'#f5380ca9',1+halo());
      const tx=L-10+halo()*(edge-L), ty=T-2-halo()*4;
      stroke(c,[tx,ty],[Math.min(edge+5,tx+144*halo()),ty-1+2*halo()],i%3?'#ba1707b2':'#ee3f1483',.55+halo()*2);
    }
    for(let i=0;i<45;i++){
      const x=L-4+7*halo(),y=T+halo()*(H-37), len=halo()**2*134;
      stroke(c,[x,y],[x+halo()*3,Math.min(y+len,B)],i%2?'#fff87a7a':'#ffb52685',1+halo());
      const fx=L+halo()*(edge-L),fy=B-5+halo()*12;
      stroke(c,[fx,fy],[Math.min(edge,fx+len),fy-2+halo()*4],i%3?'#ffef8bad':'#fffdd18a',1+halo()*3);
    }
    c.restore();
  }

  function leaf(c,state) {
    const {project:p,side,light,degrees}=state;
    const d=side*8, face=(u,v)=>p(u,v,d), r=random(55611);
    const quad=(x,y,w,h)=>[face(x,y),face(x+w,y),face(x+w,y+h),face(x,y+h)];
    const draw=(x,y,u,v,col,w)=>stroke(c,face(x,y),face(u,v),col,w);
    function pencil(x,y,u,v,width,alpha,base='#cf150a') {
      // Each bundle consists of broken, independently tapering lines.
      const a=face(x,y), b=face(u,v);
      const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
      let nx=(b[1]-a[1])/(length||1), ny=(a[0]-b[0])/(length||1);
      if(length<.1)return;
      c.save();c.globalAlpha*=alpha;
      c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineWidth=width*.47;c.strokeStyle=base;c.stroke();
      for(let i=0;i<width*1.65;i++) {
        let y0=width*(r()-.5)*1.37, y1=y0+width*(r()-.5)*.6;
        let offset= i%3===0?-12*r():length*.66*r(), span=.5+.54*r();
        let t0=offset/length,t1=Math.min(1+10*r()/length,t0+span);
        c.beginPath(); c.strokeStyle=i%4===1?'#ff481cab':i%6===0?'#a5100795':base+'a0';
        c.lineWidth=.45+r()*1.9;
        let m=Math.max(4,Math.ceil(Math.hypot(u-x,v-y)*span/19));
        for(let j=0;j<=m;j++){
          const t=mix(t0,t1,j/m), yy=mix(y0,y1,j/m)+(r()-.5)*1.8;
          c.lineTo(mix(a[0],b[0],t)+nx*yy,mix(a[1],b[1],t)+ny*yy);
        } c.stroke();
      } c.restore();
    }
    function frame(x,y,w,h,s,opacity) {
      pencil(x,y,x+w,y,s,opacity);
      pencil(x+w,y,x+w,y+h,s,opacity);
      pencil(x+w,y+h,x,y+h,s*.9,opacity);
      pencil(x,y+h,x,y,s*.8,opacity);
    }
    function knob(sign) {
      const [x,y]=p(373,347,sign*36), [u,v]=p(373,347,sign*9);
      stroke(c,[u,v],[x,y],'#921303',18);
      stroke(c,[u,v-4],[x,y-4],'#ff5728',5);
      const g=stops(c.createRadialGradient(x-9,y-10,0,x,y,24),
        [0,'#fff4a0'],[.11,'#ffaf53'],[.45,'#f92f04'],[.93,'#ae1206'],[1,'#7c0e06']);
      oval(c,x,y,19.5,23,g);
      oval(c,x-8,y-12,3.3,6.4,'#ffffbea3');
      for(let i=0;i<54;i++){
        const dx=37*r()-18.5, dy=21*Math.sqrt(1-dx*dx/362);
        const a=dy*(2*r()-1), b=Math.min(a+r()*dy,dy);
        stroke(c,[x+dx,y+a],[x+dx-2,y+b],i%3?'#6c06073b':'#ffd65d81',r()*1.7+.3);
      }
      for(let i=0;i<20;i++){
        const a0=3.3+r()*3, size=r()*4;
        c.beginPath();c.ellipse(x,y,17+size,20+size,0,a0,a0+r()*3.7);
        c.lineWidth=.4+r()*1.7;c.strokeStyle=i%4?'#be13059b':'#ff420daa';c.stroke();
      }
    }
    c.save(); c.lineCap='round';
    // A sliver of paper becomes opaque first, then its red crosshatching appears.
    c.globalAlpha*=.07+.93*clamp((degrees-7)/13);
    // When the front is still only a wash, its reverse handle must not
    // show through. Always consume the same material RNG sequence.
    c.save(); if(degrees<20)c.globalAlpha=0; knob(-side); c.restore();
    const g=stops(c.createLinearGradient(...face(0,0),...face(W,0)),
      [0,'#ffae55'],[.15,'#ffdb8d'],[.51,'#ffc483'],[.89,'#ff9968'],[1,'#f46342']);
    poly(c,quad(0,0,W,H),g);
    // The exposed thin edge is deeper in colour than the broad side.
    poly(c,[p(W,0,-8),p(W,H,-8),p(W,H,8),p(W,0,8)],'#ae1006');
    for(let i=0;i<72;i++){
      let z=r()*16-8, y=r()*H;
      stroke(c,p(W,y,z),p(W,Math.min(H,y+r()*345),z+r()*.8),i%3?'#ff4a21b0':'#79070877',r()*2+.6);
    }
    c.save(); c.beginPath();quad(0,0,W,H).forEach(v=>c.lineTo(...v));c.clip();
    for(let i=0;i<1100;i++){
      let x=r()*W, y=r()*(H+250)-250, h=20+r()**2*430;
      draw(x,y,x+(r()-.67)*38,y+h,i%4?'#c4200d21':'#fff1b661',r()*2.5+.3);
    }
    for(let i=0;i<5200;i++) {
      let x=r()*W, y=r()*H;
      draw(x,y,x+r()*7-3,y+1+r()**2*15,i%3?'#95100728':'#fffbc859',r()*1.7+.3);
    }
    for(const [y,h] of [[50,245],[399,238]]) {
      poly(c,quad(57,y,328,h),'#ffe9a575');
      poly(c,[face(57,y),face(385,y),face(366,y+15),face(76,y+15)],'#e3370a4e');
      poly(c,[face(385,y),face(385,y+h),face(365,y+h-15),face(365,y+15)],'#ffedaf9f');
      for(let i=0;i<150;i++){
        let x=60+r()*320,yy=y+r()*h;
        draw(x,yy,x+(r()-.5)*13,Math.min(yy+r()**2*190,y+h),i%2?'#cc19091b':'#ffefd563',.5+r()*2.3);
      }
      frame(57,y,328,h,5,.78); frame(74,y+15,294,h-30,3,.76);
      for(const [a,b] of [[1,1],[-1,1],[1,-1],[-1,-1]]){
        const x=a===1?57:385,v=b===1?y:y+h;
        pencil(x,v,x+a*17,v+b*15,3,.67);
      }
    }
    for(let i=0;i<245;i++){
      const x=r()*W,y=r()*40;
      const line=i%2===0?y:H-y;
      draw(x,line,x+25+r()*40,line-10,'#b7090b42',.6+r()*1.6);
    }
    c.restore();
    frame(0,0,W,H,9,.97);frame(13,10,W-30,H-20,4,.72);
    pencil(W-5,0,W-5,H,8,.71);
    pencil(3,0,3,H,8,.94);
    knob(side);
    c.restore();
  }

  let openLayer;
  function stillOpen(c,f,state) {
    // Reuse only the fixed portion, rendered at the master resolution.
    if(!openLayer) {
      openLayer=document.createElement('canvas');openLayer.width=1920;openLayer.height=1080;
      const oc=openLayer.getContext('2d');oc.imageSmoothingQuality='high';
      spill(oc,state);view(oc,null,state);leaf(oc,state);
    }
    c.drawImage(openLayer,0,0);
    reflections(c,f);
  }
  window.paintDoor=(c,f)=>{
    if(f<120||f>=195&&f<240||f>=270)return;
    const s=hinge(f);
    c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    if(f>=190&&f<=194) {
      // The broken jamb has no light even though the leaf is still swinging.
      leaf(c,s);c.restore();return;
    }
    if(f>=139&&f<=189||f>=248)stillOpen(c,f,s);
    else {spill(c,s);view(c,f,s);leaf(c,s);}
    const slit=clamp((78-(s.edge-L))/65);
    if(slit>0) {
      c.save(); c.globalAlpha*=slit;
      const x=L+(s.edge-L)*.48;
      glow(c,x,545,48,550,'#fffc89da','#ffca284c');
      glow(c,x,547,130,160,'#ffffcda4','#ffde301a');
      stroke(c,[x,T+7],[x,B-4],'#fffee6',4.7);
      c.restore();
    }
    c.restore();
  };
  // Build a figure-free valley from selected scenery in the supplied art.
  // The plate stays fixed. Character poses, contact, wind and grass are live.
  function layer(w,h) {
    const el=document.createElement('canvas'); el.width=w;el.height=h;
    return el.getContext('2d');
  }
  let backcloth;
  function makeBackcloth() {
    const q=layer(1182,1330),m=layer(1182,1330);
    q.drawImage(panorama,0,672,1182,658,0,672,1182,658);
    function patch(path,feather,rect,out,img=panorama) {
      m.clearRect(0,0,1182,1330); m.save();
      m.filter='blur('+feather+'px)';m.fill(new Path2D(path)); m.filter='none';
      m.globalCompositeOperation='source-in';
      const [x,y,w,h]=out;
      m.translate(x,y);m.scale(Math.sign(w),1);
      m.drawImage(img,...rect,0,0,Math.abs(w),h);m.restore();
      q.drawImage(m.canvas,0,0);
    }
    // Glow and clouds • distant pink summits • nearer wooded slopes.
    patch('M308 900 Q392 837 511 815 L542 865 L556 938 Q468 966 353 945Z',8,
          [482,701,150,143],[252,769,337,225]);
    patch('M629 805 Q662 766 702 773 Q725 742 781 788 Q844 784 881 764 Q948 719 1097 753 L1126 842 L1027 886 L896 919 L771 944 L607 908Z',7,
          [1466,203,241,142],[579,688,592,275],landscape);
    patch('M625 732 Q675 688 763 737 L900 701 L774 817 L634 843Z',12,
          [561,680,236,104],[552,652,410,254]);
    patch('M312 951 L469 920 L527 946 L516 1065 L385 1113 L343 1049Z',10,
          [159,892,220,255],[256,880,316,280]);
    patch('M672 917 L786 912 L841 1021 L810 1112 L666 1093 L639 972Z',7,
          [806,900,167,213],[596,892,279,237]);
    patch('M378 959 Q552 887 775 923 L761 1025 L650 1060 L504 1049 L429 1028Z',10,
          [1427,315,278,142],[332,873,451,215],landscape);
    patch('M307 1032 L486 1011 L522 1101 L494 1200 L461 1221 L335 1214 L343 1099Z',8,
          [126,968,243,236],[261,960,289,290]);
    patch('M694 991 L777 1015 L866 1066 L902 1154 L830 1216 L653 1207 L671 1136Z',11,
          [815,969,320,227],[602,951,333,305]);
    patch('M350 1184 L446 1184 L454 1262 L352 1262Z',6,
          [499,1183,119,128],[318,1155,168,145]);
    patch('M450 1180 L500 1181 L509 1217 L547 1244 L538 1276 L432 1267Z',6,
          [501,1180,118,139],[416,1154,146,156]);
    patch('M646 1188 L734 1186 L734 1264 L605 1270 L592 1221Z',6,
          [496,1194,132,125],[756,1155,-187,165]);
    patch('M737 1185 L825 1176 L844 1260 L685 1266Z',6,
          [506,1190,117,137],[868,1158,-202,157]);
    glow(q,581,958,252,133,'#fffabcb5','#ffce5644');
    const base=layer(1920,1080);
    base.imageSmoothingQuality='high';
    base.drawImage(q.canvas,0,681,1164,649,0,0,1920,1080);
    // Dry sides of the pastel on the ochre sky and aerial haze.
    const grain=random(51235);
    base.lineCap='round';
    for(let i=0;i<43000;i++) {
      const x=grain()*1920,y=grain()*900,w=grain()**2*13+1;
      const v=y<390?-.51:y<472?-.09:x<960?.25:-.29;
      stroke(base,[x,y],[x+w,y+w*(v+(grain()-.5)*.61)],i%3===0?'#89311f0e':i%2?'#fff4a218':'#fff5dc0d',.3+grain()**2*3);
    }
    glow(base,959,496,285,219,'#fffcc731','#ffda5119');
    const skyShade=stops(base.createRadialGradient(949,502,502,955,498,1130),[0,'#99401800'],[1,'#5d172b29']);
    base.fillStyle=skyShade;base.fillRect(0,0,1920,1080);
    backcloth=base.canvas;
  }
  function grass(c,f,front) {
    c.save();
    const r=random(front?7715:97346), time=(f-270)*.104;
    const wind=(x,depth)=>depth*(6*Math.sin(time-x*.010)+2*Math.sin(2.7*time-x*.023));
    // Sweep from distant edge to near grass. Give each clump a shared
    // bending moment, with fine variations in the individual blades.
    const hues=front?['#4b501dd6','#a46215d6','#e48429b4','#473b15cd','#f8b133ac','#fbd85fc9','#fffaadab']:
      ['#70812191','#eb9a2397','#b1760fbb','#dc9321c0','#ffe16eab','#fff16dbd','#fffdb6c2'];
    const n=front?398:266;
    for(let i=0;i<n;i++) {
      const x=r()*2010-45,y=(front?948:892)+i/n*(front?192:100)+12*r();
      const height=(front?20:22)+r()**2*(front?55:39), reach=.16+.47*r(), phase=wind(x,height/37);
      for(let j=0;j<6;j++) {
        const tx=x+44*(r()-.5),ty=y+7*r(),h=height*(.45+r()*.64);
        const dx=h*(reach+.8*(r()-.5))+phase*1.55;
        const w=h*(.027+.066*r()),ink=hues[Math.floor(r()*hues.length)];
        c.beginPath(); c.moveTo(tx,ty);
        c.quadraticCurveTo(tx+dx*.16-w,ty-h*.57,tx+dx,ty-h);
        c.quadraticCurveTo(tx+dx*.27+w,ty-h*.58,tx+w*.9,ty);
        c.fillStyle=ink;c.fill();
        if(j===3&&i%2){
          const a=tx+dx,b=ty-h;
          stroke(c,[a,b],[a+4,b-3],'#fff9c995',.6+1.6*r());
        }
      }
    }
    c.restore();
  }
  function flowers(c,f) {
    c.save();
    const r=random(991),t=(f-270)*.11;
    for(const [x,y,h,red] of [[87,1038,85],[162,1076,66],[264,1076,118,1],[351,1064,98,1],[443,1075,83],[507,1081,53],[702,1088,49,1],[893,1090,34],[1315,1094,54],[1437,1034,95,1],[1555,1018,104,1],[1608,1076,71],[1724,1101,85],[1800,1080,123,1],[1878,1052,63]]) {
      const dx=h*.34+h*.13*Math.sin(x*.012-t);
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+dx*.15,y-h*.55,x+dx,y-h);
      c.lineWidth=2.4;c.strokeStyle='#5c6317cc';c.stroke();
      for(let j=0;j<(red?14:1);j++) {
        const v=1-j*.031,hx=x+dx*v*v+(red?9*(r()-.5):0),hy=y-h*v;
        let w=(red?1.9+4*(1-v):5.2+2*r());
        const a=r();
        for(let k=0;k<7;k++) {
          let angle=a+k*2*pi/7;
          c.beginPath(); c.ellipse(hx+1.44*w*Math.cos(angle),hy+w*Math.sin(angle),w*(1.1+.27*r()),w*.48,angle,0,2*pi);
          c.fillStyle=red?['#df341dce','#ff962eeb','#f14b2dde','#ffac47b9'][Math.floor(r()*4)]:['#fff6aaec','#ffce64ec','#ffe685eb'][Math.floor(r()*3)];c.fill();
        }
        oval(c,hx,hy,w*.84,w*.52,red?'#ffdc6c':'#df711df8');
      }
    }
    c.restore();
  }
  window.paintValley=(c,f)=>{c.drawImage(backcloth,0,0);grass(c,f,false);};
  window.paintGrass=(c,f)=>{grass(c,f,true);flowers(c,f);};
})();
