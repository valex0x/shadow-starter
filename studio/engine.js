/* Shadow Starter | seekable Canvas and WebGL scenes. */
(() => {
  "use strict";
  const clip = v => Math.min(1, Math.max(0, v));
  const mix = (a,b,u) => a+(b-a)*u;
  const smooth = t => t*t*(3-2*t);
  const region = (f,a,b) => a===b ? +(f>=b) : clip((f-a)/(b-a));
  const rad = Math.PI/180;
  function check(ok,message) {
    if (!ok) throw new Error(message);
  }
  // One seed indexes one value. It never depends on the previous frame.
  function random(seed) {
    let x=(Math.floor(seed)+0x9e3779b9)|0;
    x=Math.imul(x^(x>>>16),0x21f0aaad);
    x=Math.imul(x^(x>>>15),0x735a2d97);
    return ((x^(x>>>15))>>>0)/4294967296;
  }
  // Common tracks: [frame, x, y], [frame, scale], or any numeric channels.
  function track(keys, f, curve="smooth") {
    const last=keys.length-1;
    if(f<=keys[0][0]) return keys[0].slice(1);
    if(f>=keys[last][0]) return keys[last].slice(1);
    let i=0;
    while(keys[i+1][0]<f) ++i;
    const [a,...from]=keys[i], [b,...to]=keys[i+1];
    const t=region(f,a,b);
    const u=curve==="linear"?t:curve==="hold"?+(t===1):smooth(t);
    return from.map((v,j)=>mix(v,to[j],u));
  }
  // Solve a two-bone chain, bending toward the left normal when sign > 0.
  function ik([x,y],[tx,ty],a,b,sign=1) {
    return Motion.joint2d([x,y],[tx,ty],a,b,-sign).joint;
  }
  // Fail a declared physical constraint at the exact frame that breaks it.
  function enforce(checks,values,n){
    for(const [name,bounds] of Object.entries(checks||{})){
      const v=values?.[name], keys=Object.keys(bounds||{});
      const ok=keys.length && Object.hasOwn(values||{},name) && keys.every(k=>{
        const b=bounds[k];
        if(k==="equals")return v===b;
        return Number.isFinite(b)&&Number.isFinite(v)&&(k==="min"?v>=b:k==="max"&&v<=b);
      });
      check(ok,"Frame "+n+" • "+name+" = "+v+" • expected "+JSON.stringify(bounds));
    }
  }
  // A contact-driven figure for blocking. Give hands and feet as world positions.
  function actor(c, pose) {
    const {hip,neck,hands,feet,size=1,ink="#182338",accent="#e95434",face=1}=pose;
    const stroke=(points,width,col)=>{
      c.strokeStyle=col;c.lineWidth=width*size;
      c.beginPath();for(const p of points)c.lineTo(...p);c.stroke();
    };
    function disk(p,r,col){c.fillStyle=col;c.beginPath();c.arc(...p,r*size,0,2*Math.PI);c.fill()}
    const reach=[];
    function limb(root,end,len,bend,width,shoe){
      const {joint,end:reachable,miss}=Motion.joint2d(root,end,len*size,len*size,-bend);
      if(!pose.stretch)end=reachable;
      reach.push({end,miss:pose.stretch?0:miss});
      stroke([root,joint,end],width,ink);
      if(shoe)stroke([end,[end[0]+face*14*size,end[1]]],width+2,ink);
      else disk(end,7,ink);
    }
    c.save();c.lineCap=c.lineJoin="round";
    limb(neck,hands[0],pose.arm||42,face,10,false);
    feet.forEach(p=>limb(hip,p,pose.leg||52,-face,13,true));
    stroke([hip,neck],20,ink);
    const head=pose.head||[neck[0]+3*size*face,neck[1]-28*size];
    disk(head,26,ink);
    const {look=[0,0],lid=1,brow=0,jaw=0}=pose.expression||{};
    const [gx,gy]=Expression.gaze(look,[1,1]), ex=head[0]+14*size*face,ey=head[1]-2*size;
    if(lid>=.99)disk([ex+4*gx*size,ey+3*gy*size],3.7,"#fff");
    else stroke([[ex-3*size,ey],[ex+3*size,ey]],1+5*clip(lid),"#fff");
    if(brow)stroke([[ex-5*size,ey-(8+brow)*size],[ex+5*size,ey-(8-brow)*size]],2,"#fff");
    if(jaw>0)disk([ex,ey+11*size],4*clip(jaw),"#fff");
    stroke([[neck[0]-10*size,neck[1]],[neck[0]+10*size,neck[1]]],9,accent);
    limb(neck,hands[1],pose.arm||42,face,11,false);
    c.restore();
    return {hands:[reach[0].end,reach[3].end],feet:[reach[1].end,reach[2].end],
            miss:Math.max(...reach.map(r=>r.miss))};
  }
  function sprite(c,img,x,y,opt={}) {
    const {width=img.naturalWidth,height=width*img.naturalHeight/img.naturalWidth,
      pivot=[.5,.5],angle=0,flip=false,alpha=1}=opt;
    c.save();c.translate(x,y);c.rotate(angle*rad);
    c.scale(flip?-1:1,1);c.globalAlpha*=clip(alpha);
    c.drawImage(img,-width*pivot[0],-height*pivot[1],width,height);
    c.restore();
  }
  function local(path){
    check(typeof path==="string" && !/[?#:\\%]/.test(path) && path.split("/").every(p=>p&&p!=="."&&p!==".."),
      "Use a local project-relative file path: "+path);
    return path;
  }
  function build(film,canvas) {
    check(film && Array.isArray(film.shots) && film.shots.length,"Define window.FILM with at least one shot in film.js.");
    const {width:w,height:h,fps,shots,audio}=film;
    const project=window.PROJECT||{}, direction=window.DIRECTION;
    if(direction)check(fps===direction.fps,"Direction fps differs from film.js");
    check([w,h].every(n=>Number.isInteger(n)&&n>0&&n%2===0),"Use even, positive canvas dimensions.");
    check(Number.isInteger(fps)&&fps>0,"FPS must be a positive integer.");
    // Edits use absolute, half-open ranges. Other motion is local to a shot.
    const edits=structuredClone(window.FRAME_EDITS||[]);
    let frames=0;
    const cuts=shots.map((shot,index)=>{
      const start=frames;
      check(Number.isInteger(shot.frames)&&shot.frames>0&&typeof shot.draw==="function","Bad length or draw function on shot "+(index+1));
      frames+=shot.frames;
      const camera=shot.camera||[[0,0,0,1,0]];
      const keys=camera.map(([f,x=0,y=0,z=1,a=0])=>[f,x,y,z,a]);
      check(keys.length&&keys.every((k,i)=>k.every(Number.isFinite)&&k[3]>0&&(!i||k[0]>keys[i-1][0])),
        "Use increasing camera keys [frame,x,y,zoom,roll] and positive zoom in shot "+(index+1));
      const beats=(direction?.events||[]).filter(e=>start<=e.frame&&e.frame<frames)
        .map(e=>({...e,frame:e.frame-start}));
      const events=[...(shot.events||[]),...beats], unit=shot.motionUnit??film.motionUnit??h;
      const profile=shot.motionProfile??film.motionProfile??project.motionProfile??(events.length?"chef-v3":"off");
      check(Number.isFinite(unit)&&unit>0&&Array.isArray(events),"Check motionUnit and events");
      check(events.every(e=>e&&typeof e==="object"&&(!("response" in e)||typeof e.response==="string")),"Use a response point name");
      const settings={fps,frames:shot.frames,motionProfile:profile,motionEvents:events};
      const rig=Dynamics.create(settings);
      const neutral=Dynamics.create({...settings,motionProfile:"off"});
      return {index,shot,start,end:frames,keys,name:shot.name||"Shot "+(index+1),profile,events,unit,rig,neutral};
    });
    if(direction)check(frames===direction.frames,"Update the direction sheet after changing duration");
    check(Array.isArray(edits)&&edits.every((r,i)=>Number.isInteger(r.start)&&Number.isInteger(r.end)&&
      r.start>=(i?edits[i-1].end:0)&&r.start<r.end&&r.end<=frames&&
      r.values&&typeof r.values==="object"&&!Array.isArray(r.values)),"Check the ranges in edits.js");
    const [testFirst,testFrames]=film.test||[0,Math.min(3*fps,frames)];
    check(Number.isInteger(testFirst)&&Number.isInteger(testFrames)&&testFirst>=0&&testFrames>0&&testFirst+testFrames<=frames,"Test range must fit the film.");
    if(audio)check(local(audio)==="mix.wav","For recorded audio, use mix.wav in your own project.");
    const assets={};
    const ready=Promise.all(Object.entries(film.images||{}).map(async ([key,path])=>{
      const image=new Image();
      image.src=local(path);
      try {await image.decode()} catch {throw new Error("Could not decode "+path)}
      assets[key]=image;
    }).concat(document.fonts.ready));
    const spec={fps,frames,testFirst,testFrames};
    canvas.width=w;canvas.height=h;
    const ctx=film.webgl?null:canvas.getContext("2d",{alpha:false,willReadFrequently:true});
    const world=film.webgl?.(canvas,{w,h,fps,frames});
    const notices=new Set();
    function notice(text){
      if(!notices.has(text)){notices.add(text);console.warn(text)}
    }
    let previewOff=false, last=null;
    function render(n) {
      const cut=cuts.find(item=>n<item.end);
      const {shot,start,keys}=cut;
      const f=n-start,t=f/Math.max(1,shot.frames-1);
      const [dx,dy,z,angle]=track(keys,f,shot.cameraCurve);
      function layer(depth,fn){
        const scale=1+(z-1)*depth;
        check(scale>0,"Zoom would flip a layer. Reduce layer depth or increase zoom.");
        ctx.save();
        ctx.translate(w/2,h/2);ctx.rotate(angle*rad*depth);ctx.scale(scale,scale);
        ctx.translate(-w/2-dx*depth,-h/2-dy*depth);
        ctx.beginPath();
        try{fn(ctx)}finally{ctx.restore();ctx.beginPath()}
      }
      const motion=(previewOff?cut.neutral:cut.rig).atFrame(f);
      const params=structuredClone(edits.find(e=>e.start<=n&&n<e.end)?.values||{});
      let maxMiss=0, actors=0;
      const s={ctx,world,body:Motion,expression:Expression,w,h,f,n,t,fps,frames:shot.frames,assets,layer,mix,clip,random,ik,motion,params,
        ramp:(a,b)=>region(f,a,b),ease:(a,b)=>smooth(region(f,a,b)),
        track:(keys,curve)=>track(keys,f,curve),
        arc:([x,y],[X,Y],rise,u=t)=>[mix(x,X,u),mix(y,Y,u)-4*rise*u*(1-u)],
        actor:p=>{
          const pose=actor(ctx,p);
          actors++;maxMiss=Math.max(maxMiss,pose.miss);
          if(cut.profile!=="off"&&!cut.events.length)
            notice(cut.name+" • no motion events. Bind a contact or choose off for a hold.");
          return pose;
        },sprite:(name,x,y,options)=>sprite(ctx,assets[name],x,y,options)};
      if(ctx){ctx.save();ctx.beginPath()}
      try {
        if(ctx){ctx.fillStyle=shot.background||film.background||"#121721";ctx.fillRect(0,0,w,h)}
        const measured=shot.draw(s);
        const metrics={...measured?.metrics,...shot.audit?.(s,measured),maxMiss};
        if(!previewOff)enforce({...film.checks,...shot.checks},metrics,n);
        last=[n,motion.used(),{points:measured?.points,planted:measured?.planted,
          airborne:measured?.airborne,metrics,actors}];
        if(ctx&&(shot.fadeIn||shot.fadeOut)){
          const a=shot.fadeIn?1-region(f,0,shot.fadeIn):0;
          const b=shot.fadeOut?region(f,shot.frames-1-shot.fadeOut,shot.frames-1):0;
          ctx.globalAlpha=Math.max(a,b);ctx.fillStyle=shot.fadeColor||"#000";ctx.fillRect(0,0,w,h);
        }
      } finally {if(ctx){ctx.restore();ctx.beginPath()}}
      return cut;
    }
    return {render,ready,spec,cuts,edits,notices,sample:()=>last,setOriginal:b=>{previewOff=b}};
  }
  window.Studio={build,track,ik,random,enforce};
})();
