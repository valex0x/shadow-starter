// Shadow • book stock, graphite, erasure and shavings.
// V2 uses the supplied opening sketch as separate texture regions for house and rubber.
// Window, graphite structure, crayon door and eraser share the same 1920x1080 coordinates.
// All geometric dimensions here refer to 1920×1080. Seeded, random-access playback.
(() => {
  'use strict';
  const clamp=x=>Math.max(0,Math.min(1,x)), smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const rng = initial => {let s=initial;return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)};
  const el=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a.getContext('2d')};
  const W=2040,H=1080;
  let stock, extension, clean, transition, town, city, distress, eraser, house, bleach, jambTrail;
  const load=src=>{const a=new Image();a.src=src;return a.decode().then(()=>a)};
  const paint=(c,...col)=>{for(let i=0;i<col.length;i++)c.addColorStop(i/(col.length-1),col[i]);return c};
  function glow(ctx,x,y,w,h,...col){
    ctx.save();ctx.translate(x,y);ctx.scale(w,h);
    ctx.fillStyle=paint(ctx.createRadialGradient(0,0,0,0,0,1),...col);
    ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  function chunk(image,path,startX,startY,w,h,fx='none'){
    const q=el(w,h);
    q.translate(-startX,-startY);q.clip(new Path2D(path));
    q.filter=fx;q.drawImage(image,0,0);
    return q.canvas;
  }
  function point(c,x,y,w,h,dir,col){
    c.beginPath();c.ellipse(x,y,w,h,dir,0,2*Math.PI);c.fillStyle=col;c.fill();
  }
  // Tapered, granular graphite strokes. Extra strands skip on the paper.
  function scrawl(c,r,x1,y1,x2,y2,w,n,alpha){
    c.save();
    c.translate(x1,y1);c.rotate(Math.atan2(y2-y1,x2-x1));
    const d=Math.hypot(x2-x1,y2-y1);
    for(let i=0;i<n;i++){
      const dx=i?r()*.66:0,length=i?Math.min(1-dx,r()*.8+.025):1,off=(r()-.45)*w;
      const a=dx*d,b=(dx+length)*d;
      const t=(.5+Math.pow(r(),4)*1.8)*Math.min(1,w*.3);
      c.beginPath();c.moveTo(a,off);c.quadraticCurveTo((a+b)*.5,off+(r()-.45)*4-t,b,off*.22);c.quadraticCurveTo((a+b)*.5,off+t*2,a,off);
      c.globalAlpha=alpha*(.3+.7*r());c.fillStyle=r()<.14?'#f0b66d':r()<.7?'#321f1a':'#704433';c.fill();
      for(let j=0;j<3;j++){
        const t=r(),x=a+(b-a)*t;
        point(c,x,off*(1-x/d)+(r()-.5)*2,1+3*r(),.25+r()*.6,r()*.1,'#291913');
      }
    }
    c.restore();
  }
  function makeStock(A,D){
    const c=el(W,H),r=rng(808);
    // A single undisturbed piece of handmade paper; staggered soft overlaps hide joins.
    const tile=el(614,760);
    tile.filter='saturate(78%) brightness(1.067)';tile.drawImage(D,1039,20,614,760,0,0,614,760);tile.filter='none';
    tile.globalCompositeOperation='destination-in';
    for(let axis=0;axis<2;axis++){
      const g=tile.createLinearGradient(0,0,axis?0:614,axis?760:0);
      for(const [k,m] of [[0,0],[.18,1],[.82,1],[1,0]]) g.addColorStop(k,'rgba(0,0,0,'+m+')');
      tile.fillStyle=g;tile.fillRect(0,0,614,760);
    }
    c.fillStyle='#ffdea9';c.fillRect(0,0,W,H);
    for(let y=-580;y<H;y+=464){
      for(let x=-486+r()*120;x<W;x+=370){
        c.save();c.translate(x+307,y+380);if(r()<.5)c.rotate(Math.PI);
        c.drawImage(tile.canvas,-307,-380);c.restore();
      }
    }
    glow(c,1140,483,1500,846,'#fff8dd64','#fff5d831','#c15f1209');
    glow(c,200,620,483,744,'#ae785322','#ecaf6e1c','#eaac6a00');
    glow(c,2030,1020,890,431,'#d27b3823','#e3812700');
    // Sparse laid fibres, darker knots and paper glints.
    for(let i=0;i<26900;i++){
      const x=r()*W,y=r()*H,lit=r()>.51;
      c.globalAlpha=.03+r()*.27;
      point(c,x,y,.3+Math.pow(r(),3)*3.4,.2+r()*.43,r()*1.4-.95,lit?'#fffef4':'#c28c50');
    }
    c.globalAlpha=1;
    clean=el(W,H);clean.drawImage(c.canvas,0,0);
    c.globalCompositeOperation='multiply';
    c.filter='grayscale(1) brightness(1.52) contrast(1.48)';
    c.drawImage(D,0,0,421,390,16,0,540,500);c.filter='none';c.globalCompositeOperation='source-over';
    for(let i=0;i<9;i++) scrawl(c,r,0,-94+r()*171,460+r()*370,180+r()*138,6+r()*18,16,.46);
    for(let i=0;i<9;i++) scrawl(c,r,0,576+r()*114,202+r()*112,747+r()*47,3+r()*16,18,.29);
    for(let i=0;i<11;i++)scrawl(c,r,-30,r()*36+852,640+r()*1100,871+(r()-.5)*12,4+r()*13,29,.38);
    for(let i=0;i<7;i++)scrawl(c,r,50+r()*650,870+(r()-.5)*4,1680+460*r(),871+(r()-.5)*5,2+r()*3,21,.36);
    for(let i=0;i<9;i++)scrawl(c,r,0,r()*125+888,150+r()*734,870+(r()-.5)*10,8+r()*36,29,.33);
    for(let i=0;i<10;i++)scrawl(c,r,70+r()*644,1100,858+r()*782,870+(r()-.5)*9,8+r()*39,33,.21);
    for(let i=0;i<10;i++)scrawl(c,r,0,720+r()*80,214+r()*470,855+r()*35,5+r()*23,24,.32);
    for(let i=0;i<2742;i++){
      const x=W*Math.pow(r(),2),y=868+(r()-.4)*Math.pow(r(),3)*249;
      c.globalAlpha=r()*.48;
      point(c,x,y,.34+Math.pow(r(),3)*2.1,.26+Math.pow(r(),3)*.98,r()*.8-.4,r()>.7?'#fffbe8':'#533122');
    }
    c.globalAlpha=1;return c.canvas;
  }
  function makeExtension(c){
    // Additional sheet at camera left. Translate it, the baseline and the feet
    // together by 650 px so the original V1 texture lands on exactly the same texels.
    const q=el(2570,H),r=rng(447);
    q.drawImage(clean.canvas,530,0);q.drawImage(c,0,854,2040,226,530,854,2040,226);
    q.drawImage(clean.canvas,1114,0,530,H,0,0,530,H);
    const seam=el(182,H);seam.drawImage(clean.canvas,1400,0,182,H,0,0,182,H);
    seam.globalCompositeOperation='destination-in';
    seam.fillStyle=paint(seam.createLinearGradient(0,0,182,0),'#fff0','#fff','#fff','#fff','#fff0');
    seam.fillRect(0,0,182,H);q.drawImage(seam.canvas,436,0);
    for(let i=0;i<14;i++)scrawl(q,r,-36,864+r()*15,284+r()*371,870+(r()-.5)*8,3+r()*8,18,.46);
    for(let i=0;i<8;i++)scrawl(q,r,-20,881+r()*81,132+r()*503,867+r()*19,3+r()*23,23,.39);
    for(let i=0;i<10;i++)scrawl(q,r,-20,-11+r()*105,103+r()*208,-11,2+r()*6,24,.5);
    return q.canvas;
  }
  function makeTown(A,D){
    // Only the strokes from the skyline. The leftmost distant roofs survive the swipe.
    let c=el(624,870);
    c.filter='grayscale(1) brightness(1.43) contrast(1.28)';
    c.drawImage(D,0,394,228,237,17,441,212,235);
    town=c.canvas;
    c=el(624,870); const r=rng(301);
    const spire=chunk(A,'M0 444L16 444 16 430 26 423 29 379 39 377 42 318 56 335 60 378 65 379 66 422 83 430 102 447 100 423 124 419 124 426 161 414 168 517 192 530 195 483 251 494 282 546 336 552 336 679 0 650Z',0,300,346,381,'grayscale(1) brightness(1.375) contrast(1.36)');
    c.drawImage(spire,116,323,322,421);
    // Antennas and rooftop ledge independent of the adjacent paper stains.
    scrawl(c,r,241,483,240,417,2.4,20,.96);
    scrawl(c,r,259,473,259,430,2,22,.91);
    scrawl(c,r,251,472,253,439,2.7,17,.9);
    scrawl(c,r,213,470,279,453,3,22,.82);
    for(let i=0;i<14;i++)scrawl(c,r,16,644+r()*52,250+r()*170,725+r()*39,4+r()*14,25,.42);
    c.globalCompositeOperation='destination-in';
    c.fillStyle=paint(c.createLinearGradient(106,0,151,0),'#fff0','#fff');c.fillRect(0,0,624,870);
    c.fillStyle=paint(c.createLinearGradient(212,0,326,0),'#fff','#ffffff6f','#fff0');c.fillRect(0,0,624,870);
    c.fillStyle=paint(c.createLinearGradient(0,561,0,710),'#fff','#ffffffaf','#fff0');c.fillRect(0,0,624,870);
    city=c.canvas;
    const d=el(624,870);
    // A rubbed patch threaded with the last traces of ink.
    d.translate(145,384);d.rotate(-.102);
    glow(d,0,0,173,615,'#fff9e6a0','#fff7d574','#fff3cd00');
    for(let i=0;i<340;i++){
      const x=(r()-.54)*316,y=-357+r()*636,w=.3+r()*2,length=30+211*r();
      d.globalAlpha=r()*.105;
      point(d,x,y,w,length,(r()-.42)*.13,r()<.84?'#fffaeb':'#a48e72');
    }
    d.resetTransform();d.globalAlpha=1;d.globalCompositeOperation='destination-in';
    d.fillStyle=paint(d.createLinearGradient(47,0,170,0),'#fff0','#fff');d.fillRect(0,0,624,870);
    d.fillStyle=paint(d.createLinearGradient(0,0,0,870),'#fff0','#fff','#fff','#fff0');d.fillRect(0,0,624,870);
    distress=d.canvas;
  }

  // The same chipped graphite corner, blue sleeve and red rubber turn as one solid.
  // Local frame is centred at (279,146) on the sketch, unbanked by 26.6 degrees.
  const straight=.46365;
  const outer=[[69,197],[72,180],[81,158],[95,139],[112,124],[165,97],[170,93],[225,64],
    [230,64],[290,33],[328,12],[335,12],[360,0],[388,-9],[402,-7],[418,0],[431,11],
    [462,40],[476,56],[484,70],[488,88],[486,108],[478,127],[465,145],[450,155],[421,172],
    [417,178],[380,196],[375,196],[317,227],[257,265],[251,265],[213,287],[191,297],
    [173,300],[165,301],[142,296],[131,288],[114,275],[97,257],[82,238],[74,220]];
  function makeEraser(B){
    const m=el(882,664),r=rng(7891);
    m.scale(2,2);m.translate(-60,18);
    m.beginPath();outer.forEach(([x,y])=>m.lineTo(x,y));m.closePath();m.clip();
    m.fillStyle='#fd9c8d';m.fillRect(60,-18,441,332);
    m.filter='saturate(1.18) contrast(1.075)';
    m.save();m.scale(1,-1);m.drawImage(B,60,0,440,15,60,0,440,15);m.restore();
    m.drawImage(B,60,0,440,309,60,0,440,309);m.filter='none';
    // Pink rubber granules pick up gouges and dark graphite at the leading corner.
    for(let i=0;i<9000;i++){
      let x=r()*421+68,y=r()*322-12;
      m.globalAlpha=r()*.28;
      point(m,x,y,r()*.9+.24,r()*.33+.1,-.7,r()<.68?'#fff8dc':'#452e28');
    }
    for(let i=0;i<260;i++){
      m.globalAlpha=r()*.78;
      let u=r(),x=109+125*u;
      point(m,x,294-Math.abs(x-170)*.5+(r()-.5)*33,.4+r()*2,.4+r()*.9,r()*3,'#402318');
    }
    m.globalAlpha=1;m.beginPath();m.moveTo(334,15);m.quadraticCurveTo(385,-17,410,0);m.lineWidth=2.2;m.strokeStyle='#ffd7afca';m.stroke();
    return m.canvas;
  }
  function makeHouse(B){
    const q=el(767,900);
    // Architectural lines and graphite hatching are on their own plate.
    const g=chunk(B,'M54 464 L128 404 123 403 122 332 166 332 166 383 184 371 256 320 421 460 398 478 392 474 393 558 401 539 405 577 408 561 409 613 350 616 350 447 233 447 233 616 54 616 63 593 57 579 66 550 70 547 73 526 80 545 81 472 68 478Z',
      50,318,375,301,'grayscale(1) brightness(1.39) contrast(1.38)');
    q.drawImage(g,149,393,550,482);
    const r=rng(1347);
    for(let i=0;i<42;i++){
      let x=412+39*r(),y=615+r()*249;
      scrawl(q,r,x-30,y,x+6,y-37,2,5,.18);
    }
    // Physical centre of the round copper handle stays at x590, y738.
    const door=chunk(B,'M237 450 L346 449 348 613 236 615Z',235,448,115,169,'saturate(115%) contrast(1.07) brightness(1.02)');
    q.drawImage(door,590-(323-235)*1.53,738-(534-448)*1.65,115*1.53,169*1.65);
    glow(q,585,745,24,27,'#3c1807c9','#29150d00');
    const gk=paint(q.createRadialGradient(596,732,0,590,738,15),'#fff0a8','#f27020','#a22710','#54170a');
    point(q,590,738,17.8,17.8,0,'#371815');
    point(q,590,738,14.8,14.8,0,gk);point(q,596,731,4.3,2.8,-.22,'#ffedae');
    for(let i=0;i<22;i++)point(q,581+18*r(),730+18*r(),r(),.48,.31,r()>.5?'#ffeac571':'#6b250d5a');
    return q.canvas;
  }
  function makeTrail(w,h,small){
    const q=el(w,h),r=rng(673);
    const g=paint(q.createLinearGradient(0,0,w,0),'#fff5cf00','#fffbe9a4','#fff4ddac','#fffce7b7','#fff8d500');
    q.fillStyle=g;q.fillRect(0,0,w,h);
    for(let i=0;i<w*2.25;i++){
      const x=r()*w,y=r()*h;
      q.globalAlpha=r()*(small?.091:.081);
      point(q,x,y,.25+r()*(small?1.1:3),15+r()*h*.36,(r()-.5)*.041,r()<.84?'#fffdf2':'#84745d');
    }
    q.globalAlpha=1;q.globalCompositeOperation='destination-in';
    const v=q.createLinearGradient(0,0,0,h);v.addColorStop(0,'#fff0');v.addColorStop(.17,'#fff');v.addColorStop(.89,'#fff');v.addColorStop(1,'#fff0');
    q.fillStyle=v;q.fillRect(0,0,w,h);
    q.fillStyle=paint(q.createLinearGradient(0,0,w,0),'#fff0','#fff','#fff','#fff','#fff0');q.fillRect(0,0,w,h);
    return q.canvas;
  }
  window.paperReady=Promise.all([load('refs/00-Opening.png'),load('refs/03-Shadow.png'),load('Opening-and-ending.png')]).then(([a,d,b])=>{
    stock=makeStock(a,d);extension=makeExtension(stock);
    transition=el(2040,H);transition.drawImage(stock,0,0);transition.globalCompositeOperation='destination-in';
    transition.fillStyle=paint(transition.createLinearGradient(0,0,118,0),'#fff0','#fff');transition.fillRect(0,0,2040,H);
    clean=null;makeTown(a,d);
    eraser=makeEraser(b);house=makeHouse(b);bleach=makeTrail(654,567,false);jambTrail=makeTrail(97,718,true);
  });
  // Preserve the distant V1 skyline and its paper stains after the short follow.
  function oldTown(c){
    c.save();c.globalCompositeOperation='multiply';c.drawImage(town,0,0);c.restore();
    const shape=new Path2D('M70 -30 L310.42017921322 -30 310.42017921322,427.699689436457 Q331.0034455467566,586.1584193711109 300.4479876361087,619.9044766796042 L234.41865697089125,726.3825312033186 155.8474794863682,813.1581071394444 -55.60409779540695,755.2494731524773 78 339 Z');
    c.save();c.clip(shape);c.drawImage(distress,0,0);
    c.globalCompositeOperation='multiply';c.globalAlpha*=.032;c.drawImage(city,0,0);c.restore();
    c.save();shape.rect(0,0,624,870);c.clip(shape,'evenodd');c.globalAlpha*=.9;c.globalCompositeOperation='multiply';c.drawImage(city,0,0);c.restore();
  }
  function pose(x,y,a,sx,sy,anchor=[279,146]){
    const matrix=new DOMMatrix().translate(x,y).rotate(a*180/Math.PI).scale(sx,sy).rotate(straight*180/Math.PI).translate(-anchor[0],-anchor[1]);
    return {x,y,a,sx,sy,matrix,transform:([u,v])=>[matrix.a*u+matrix.c*v+matrix.e,matrix.b*u+matrix.d*v+matrix.f]};
  }
  const fall=f=>clamp((f-12)/15), lerp=(a,b,t)=>a+(b-a)*t;
  function eraserPose(f){
    if(f<12){
      const t=smooth((f-8)/4);
      return pose(381-5*t,208+54*t,-.147+.138*t,1.437,1.425-.118*t);
    }
    if(f<=27){
      const u=fall(f),p=.69*u+.31*u*u;
      return pose(376+5*Math.sin(u*Math.PI*2),292+505*p,-.009-.043*Math.sin(Math.PI*u),1.44,1.306-.059*Math.sin(Math.PI*u));
    }
    // Flight after the first rub, hesitation, then a dart at the escaping heel.
    const keys=[[27,376,797,-.009],[29,315,584,-.14],[32,109,392,-.26],[35,32,375,-.21],
      [37,71,411,-.04],[38,174,476,.061],[39,292,640,.218],[40,529,679,.346],[41,564,677,.352],
      [43,472,513,.36],[46,122,122,.14],[49,-278,-146,.01]];
    let i=0;while(i<keys.length-2&&keys[i+1][0]<f)i++;
    const a=keys[i],b=keys[i+1],u=clamp((f-a[0])/(b[0]-a[0]));
    const [x,y,rot]=a.slice(1).map((v,j)=>lerp(v,b[j+1],u));
    return pose(x,y,rot,1.44,1.305+.116*smooth((f-27)/3));
  }
  // Envelope of the actual downward-facing edge. Parts behind the contact are
  // removed cumulatively, even when a rounded corner lifts away from the sheet.
  const width=760;
  const swept=[];
  for(let f=12;f<=27;f++){
    const edge=new Float32Array(swept[f-1]||width),polygon=outer.map(eraserPose(f).transform);
    polygon.forEach(([x1,y1],i)=>{
      let [x2,y2]=polygon[(i+1)%polygon.length];
      for(let x=Math.ceil(Math.min(x1,x2));x<=Math.max(x1,x2);x++){
        if(x<0||x>=width||Math.abs(x1-x2)<.0001)continue;
        edge[x]=Math.max(edge[x],lerp(y1,y2,(x-x1)/(x2-x1)));
      }
    });swept[f]=edge;
  }
  function broadRub(c,f,fade){
    const cut=swept[Math.min(27,f)],mask=new Path2D();
    if(cut){
      mask.moveTo(0,0);for(let x=0;x<width;x++)mask.lineTo(x,Math.max(0,cut[x]-2));
      mask.lineTo(width,0);mask.closePath();
      c.save();c.clip(mask);c.globalAlpha=.51*fade;c.drawImage(bleach,82,316);c.restore();
    }
    if(f<=27){
      c.save();mask.rect(0,0,765,900);c.clip(mask,'evenodd');
      c.globalCompositeOperation='multiply';c.drawImage(house,0,0);c.restore();
    }
  }
  function rubber(c,p,pressure){
    const m=p.matrix,k=c.getTransform().a;
    c.save();c.transform(m.a,m.b,m.c,m.d,m.e,m.f);
    c.shadowColor='rgba(63,30,14,'+(.36+.19*pressure)+')';c.shadowBlur=k*(38-29*pressure);
    c.shadowOffsetX=k*(-22+17*pressure);c.shadowOffsetY=k*(36-27*pressure);
    c.drawImage(eraser,60,-18,441,332);c.restore();
  }
  function crumb(c,x,y,s,a,red=false){
    c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
    const g=paint(c.createLinearGradient(-.6,.9,.7,-.65),...(red?['#671509','#cd3616','#ff8e4a']:['#321e18','#786150','#cfac84']));
    c.beginPath();c.moveTo(-.86,.45);c.quadraticCurveTo(-1.3,-.58,-.51,-.72);c.lineTo(-.12,-.63);c.lineTo(.74,-.88);
    c.lineTo(1.23,.11);c.lineTo(.66,.76);c.lineTo(-.37,.67);c.closePath();c.fillStyle=g;c.fill();
    c.strokeStyle=red?'#841908':'#4a3324';c.lineWidth=.127;c.stroke();
    point(c,.27,-.49,.24,.122,.03,'#ffdca683');point(c,-.42,.12,.19,.147,.6,'#341c1b84');c.restore();
  }
  function crumbs(c,f,fade){
    if(f<12)return;
    const r=rng(831);
    for(let i=0;i<305;i++){
      const birth=i===0?24:12+r()*15,x0=i===0?590:135+r()*480,size=i===0?9:1+Math.pow(r(),4)*5.1;
      const dx=(r()-.52)*17,dy=3+r()*24,twist=r()*5,hold=r(),dt=f-birth;
      if(dt<0)continue;
      const start=swept[Math.floor(birth)][Math.floor(x0)],duration=5+hold*13;
      let t=Math.min(dt,duration),x=x0+dx*t,y=start+dy*t+1.34*t*t;
      if(y>=870){
        const hit=(-dy+Math.sqrt(dy*dy+5.36*Math.max(0,870-start)))/2.68;
        const after=Math.min(dt-hit,8);
        y=870-size-(after<6?after*(6-after)*1.68:0);x=x0+dx*(hit+after*.34);
      }
      if(i&&dt>=duration&&hold<.87)continue;
      c.globalAlpha=fade*(i===0?1:(hold<.87?1-t*t/(duration*duration):.85));
      if(size>3.1)crumb(c,x,y,size,twist+t*.35,i===0);
      else point(c,x,y,size,size*.53,twist+t*.3,'#473027');
    }
    c.globalAlpha=1;
  }

  // Contact with the broken jamb is parameterised by length removed from its top.
  window.erasedFraction=f=>{
    if(f<190)return 0;const t=clamp((f-190)/12);
    return .017+.983*(.67*t+.33*smooth(t));
  };
  function brokenEdge(f){
    const t=1-window.erasedFraction(f);
    if(typeof inkPoint==='function')return inkPoint(0,t);
    const a=t*Math.PI;
    return [1160+(Math.sin(6*a)*1.45+Math.sin(21*a)*.45+Math.sin(2*a)*2.1)*Math.sin(a),185+685*(1-t)];
  }
  window.paintRubOut=(c,f)=>{
    if(f<190||f>=221)return;
    c.save();
    let [x,y]=brokenEdge(f);
    if(f<=206){
      let a=-.732;
      if(f>202){
        const path=[[1080,764,-1.08],[987,614,-1.31],[944,386,-1.35],[916,102,-1.34]];
        [x,y,a]=path[f-203];
      }
      rubber(c,pose(x,y,a,1.435,1.391,[171,300]),f<=202?1:0);
    }
    const r=rng(77);
    for(let i=0;i<202;i++){
      let start=190+12*r(),t=f-start,d=4+9*r(),dx=(r()-.55)*22,dy=3+27*r(),s=.6+Math.pow(r(),4)*4.8;
      if(t<0||t>d)continue;
      const [bx,by]=brokenEdge(start);c.globalAlpha=.95*(1-t/d);
      crumb(c,bx+dx*t,by+dy*t+1.7*t*t,s,t*.46,i%13===1);
    }
    if(f>=194){
      const t=Math.min(f-194,23),u=Math.min(t/13,1),bounce=t-13;
      const bx=1155-5*Math.sin(9*Math.PI*u)-Math.max(0,bounce)*8;
      const by=219+641*u*u-(bounce>0&&bounce<7?3*bounce*(7-bounce):0);
      c.globalAlpha=1-smooth((f-214)/6);
      crumb(c,bx,by,10,.53*t,true);
    }
    c.restore();
  };
  window.paintPaper=(c,f,travel)=>{
    if(!stock)throw new Error('Await window.paperReady before rendering.');
    c.save();
    c.fillStyle='#ffdea9';c.fillRect(0,0,1920,1080);if(travel<1)c.drawImage(extension,-650*travel,0);
    if(travel>0){
      c.save();c.globalAlpha=smooth(travel);c.drawImage(travel<1?transition.canvas:stock,530-650*travel,0);c.restore();
    }
    if(travel>0){
      c.save();c.globalAlpha=travel;c.translate(-30*travel,0);oldTown(c);c.restore();
    }
    if(f<59){
      const fade=1-smooth((f-50)/9);
      c.save();c.translate(-650*travel,0);
      broadRub(c,f,fade);
      if(f<49)rubber(c,eraserPose(f),(f>=12&&f<=27)||(f===40||f===41)?.99:0);
      crumbs(c,f,fade);c.restore();
    }
    if(f>=190&&f<=239){
      c.save();c.beginPath();c.rect(1070,145,180,brokenEdge(f)[1]-145);c.clip();
      c.drawImage(jambTrail,1110,160);c.restore();
    }
    c.save();c.translate(-300*travel,0);
    if(travel>.9){c.save();c.globalAlpha=smooth((travel-.9)*10);glow(c,136,1025,239,48,'#4827169f','#542f1e00');c.restore()}
    const r=rng(667);
    for(let i=0;i<75;i++){
      const x=r()*996,y=924+r()*157,w=.6+Math.pow(r(),5)*5;
      c.globalAlpha=.2+r()*.47;
      point(c,x-1,y+3,w*1.86,w*.49,-.08,'#573327');
      const angle=r()*4,bright=r()>.4;
      point(c,x,y,w,w*.71,angle,bright?'#734639':'#fff6da');
      point(c,x+w*.31,y-.25*w,w*.64,w*.39,angle+.8,bright?'#b67d51':'#fffce5');
    }
    c.restore();c.restore();
  };
})();
