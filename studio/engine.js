/* Shadow Starter | seekable Canvas animation. No server or module loader. */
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
    const dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy);
    const r=Math.max(1e-7,Math.abs(a-b),Math.min(d,a+b));
    const x0=(a*a-b*b+r*r)/(2*r),y0=Math.sqrt(Math.max(0,a*a-x0*x0))*Math.sign(sign||1);
    const ux=d?dx/d:1,uy=d?dy/d:0;
    return [x+ux*x0-uy*y0,y+uy*x0+ux*y0];
  }
  // A contact-driven figure for blocking. Give hands and feet as world positions.
  function actor(c, pose) {
    const {hip,neck,hands,feet,size=1,ink="#182338",accent="#e95434",face=1}=pose;
    const stroke=(points,width,col)=>{
      c.strokeStyle=col;c.lineWidth=width*size;
      c.beginPath();for(const p of points)c.lineTo(...p);c.stroke();
    };
    function disk(p,r,col){c.fillStyle=col;c.beginPath();c.arc(...p,r*size,0,2*Math.PI);c.fill()}
    function limb(root,end,len,bend,width,shoe){
      const bendPoint=ik(root,end,len*size,len*size,bend);
      stroke([root,bendPoint,end],width,ink);
      if(shoe)stroke([end,[end[0]+face*14*size,end[1]]],width+2,ink);
      else disk(end,7,ink);
    }
    c.save();c.lineCap=c.lineJoin="round";
    limb(neck,hands[0],pose.arm||42,face,10,false);
    feet.forEach(p=>limb(hip,p,pose.leg||52,-face,13,true));
    stroke([hip,neck],20,ink);
    const head=pose.head||[neck[0]+3*size*face,neck[1]-28*size];
    disk(head,26,ink);
    disk([head[0]+14*size*face,head[1]-2*size],3.7,"#fff");
    stroke([[neck[0]-10*size,neck[1]],[neck[0]+10*size,neck[1]]],9,accent);
    limb(neck,hands[1],pose.arm||42,face,11,false);
    c.restore();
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
      const profile=shot.motionProfile??film.motionProfile??(shot.events?.length?"chef-v3":"off");
      const events=shot.events??[], unit=shot.motionUnit??film.motionUnit??h;
      check(Number.isFinite(unit)&&unit>0&&Array.isArray(events),"Check motionUnit and events");
      check(events.every(e=>e&&typeof e==="object"&&(!("response" in e)||typeof e.response==="string")),"Use a response point name");
      const settings={fps,frames:shot.frames,motionProfile:profile,motionEvents:events};
      const rig=profile!=="off"||events.length?Dynamics.create(settings):null;
      const neutral=rig?Dynamics.create({...settings,motionProfile:"off"}):null;
      return {index,shot,start,end:frames,keys,name:shot.name||"Shot "+(index+1),profile,events,unit,rig,neutral};
    });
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
    const ctx=canvas.getContext("2d",{alpha:false,willReadFrequently:true});
    canvas.width=w;canvas.height=h;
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
      const motion=(previewOff?cut.neutral:cut.rig)?.atFrame(f);
      const params=structuredClone(edits.find(e=>e.start<=n&&n<e.end)?.values||{});
      const s={ctx,w,h,f,n,t,fps,frames:shot.frames,assets,layer,mix,clip,random,ik,motion,params,
        ramp:(a,b)=>region(f,a,b),ease:(a,b)=>smooth(region(f,a,b)),
        track:(keys,curve)=>track(keys,f,curve),
        arc:([x,y],[X,Y],rise,u=t)=>[mix(x,X,u),mix(y,Y,u)-4*rise*u*(1-u)],
        actor:p=>actor(ctx,p),sprite:(name,x,y,options)=>sprite(ctx,assets[name],x,y,options)};
      ctx.save();ctx.beginPath();
      try {
        ctx.fillStyle=shot.background||film.background||"#121721";ctx.fillRect(0,0,w,h);
        const measured=shot.draw(s);
        last=motion ? [n,motion.used(),measured?{
          points:measured.points,planted:measured.planted,airborne:measured.airborne
        }:{}] : null;
        if(shot.fadeIn||shot.fadeOut){
          const a=shot.fadeIn?1-region(f,0,shot.fadeIn):0;
          const b=shot.fadeOut?region(f,shot.frames-1-shot.fadeOut,shot.frames-1):0;
          ctx.globalAlpha=Math.max(a,b);ctx.fillStyle=shot.fadeColor||"#000";ctx.fillRect(0,0,w,h);
        }
      } finally {ctx.restore();ctx.beginPath()}
      return cut;
    }
    return {render,ready,spec,cuts,edits,sample:()=>last,setOriginal:b=>{previewOff=b}};
  }
  window.Studio={build,track,ik,random};
})();
