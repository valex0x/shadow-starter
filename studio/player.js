(() => {
  "use strict";
  const $=id=>document.getElementById(id), showingError=e=>$("note").textContent="Preview error. "+e.message;
  const canvas=$("screen");
  window.ready=(async()=>{
    await window.filmReady;
    const data=window.CUT_AUDIO?{...window.FILM,audio:window.CUT_AUDIO}:window.FILM;
    const {ready,spec,render,cuts,sample,notices,setOriginal,edits}=Studio.build(data,canvas);
    const {fps,frames}=spec, end=frames-1, duration=frames/fps;
    window.filmSpec=spec;
    const source=data.audio?null:Studio.score(data,spec);
    if(source) window.mixPCM=source.pcm;
    await ready;
    const opt=new URLSearchParams(location.search);
    let frame=0,active=-1;
    const labels=[];
    function drawFrame(n){
      frame=Math.max(0,Math.min(end,Math.round(n)));
      const cut=render(frame);
      if(opt.has("export"))return;
      if(notices.size)$("report").textContent=[...notices].join(" • ");
      $("seek").value=frame;
      $("counter").textContent=String(frame).padStart(String(end).length,"0")+" / "+end;
      if(cut.index!==active){
        active=cut.index;
        labels.forEach((button,i)=>button.setAttribute("aria-current",String(i===active)));
      }
    }
    window.drawFrame=drawFrame;
    if(opt.has("export")){
      window.frameSample=sample;
      window.reviewSpec={edits,cuts:cuts.map(({start,end,events,unit,profile})=>({start,end,events,unit,profile}))};
      return;
    }
    document.title=$("name").textContent=data.title||"New film";
    $("format").textContent=data.width+" × "+data.height+"   /   "+fps+" FPS   /   "+Number(duration.toFixed(2))+" s";
    $("seek").max=end;
    $("note").textContent="Use the arrow keys to step through frames. The test covers frames "+spec.testFirst+"–"+(spec.testFirst+spec.testFrames-1)+".";
    let playing=false,muted=false,ctx,output,timer,origin,nextSample,cycle=0;
    const live=new Set(),audio=data.audio?new Audio(data.audio):null;
    function stop(){
      ++cycle;playing=false;
      cancelAnimationFrame(timer);
      if(audio)audio.pause();
      for(const part of live)part.stop();
      live.clear();
      $("play").textContent=frame===end?"Replay":"Play";
    }
    function go(n){stop();drawFrame(n);$("play").textContent=frame===end?"Replay":"Play"}
    function schedule(){
      // A bounded look-ahead keeps long films seekable without a full in-memory mix.
      while(nextSample<source.length && nextSample/source.rate<ctx.currentTime-origin+1){
        const start=nextSample,count=Math.min(source.rate/2,source.length-start);
        const buffer=ctx.createBuffer(2,count,source.rate);
        source.mix(start,count).forEach((samples,i)=>buffer.copyToChannel(samples,i));
        const part=ctx.createBufferSource();part.buffer=buffer;part.connect(output);live.add(part);
        part.onended=()=>live.delete(part);
        const at=origin+start/source.rate,late=Math.max(0,ctx.currentTime-at);
        if(late<count/source.rate) part.start(Math.max(at,ctx.currentTime),late);
        else live.delete(part);
        nextSample+=count;
      }
    }
    function tick(){
      if(!playing)return;
      const time=audio?audio.currentTime:ctx.currentTime-origin;
      if(time>=duration||audio?.ended){go(end);return}
      if(!audio)schedule();
      const n=Math.floor(time*fps);
      if(n>=0&&n!==frame)drawFrame(n);
      timer=requestAnimationFrame(tick);
    }
    async function toggle(){
      if(playing){stop();return}
      if(frame===end)drawFrame(0);
      playing=true;
      const id=++cycle;
      $("play").textContent="Pause";
      try{
        if(audio){audio.currentTime=frame/fps;await audio.play()}
        else{
          if(!ctx){
            ctx=new AudioContext();
            output=ctx.createGain();output.connect(ctx.destination);
          }
          await ctx.resume();
          if(id!==cycle)return;
          output.gain.value=muted?0:1;
          origin=ctx.currentTime+.045-frame/fps;
          nextSample=Math.round(frame/fps*source.rate);
        }
        if(id===cycle)tick();
      }catch(e){if(id===cycle){stop();showingError(e)}}
    }
    for(const cut of cuts){
      const btn=document.createElement("button"),num=document.createElement("small");
      num.textContent=String(cut.index+1).padStart(2,"0");
      btn.append(num,cut.name);btn.onclick=()=>go(cut.start);labels.push(btn);$("cuts").append(btn);
    }
    $("seek").oninput=e=>go(+e.target.value);
    $("play").disabled=false;
    canvas.onclick=$("play").onclick=toggle;
    $("prev").onclick=()=>go(frame-1);
    $("next").onclick=()=>go(frame+1);
    $("mute").onclick=()=>{
      muted=!muted;
      if(audio)audio.muted=muted;
      if(output)output.gain.value=muted?0:1;
      $("mute").textContent=muted?"Unmute":"Mute";$("mute").setAttribute("aria-pressed",String(muted));
    };
    window.addEventListener("keydown",e=>{
      if(e.metaKey||e.altKey||e.ctrlKey)return;
      if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();go(frame+(e.key==="ArrowRight"?1:-1))}
      else if(e.code==="Space"&&e.target.tagName!=="BUTTON"){e.preventDefault();toggle()}
    });
    let pin;
    const label=n=>"Frame "+n+"   /   "+(n/fps).toFixed(3)+" s";
    $("pin").onclick=()=>{
      stop();pin=[frame,canvas.toDataURL()];$("pair").hidden=true;$("compare").disabled=false;
      $("report").textContent=label(frame)+" pinned. Step to another frame and choose Compare.";
    };
    $("compare").onclick=()=>{
      stop();const pair=$("pair");pair.hidden=false;pair.replaceChildren();
      for(const [n,url] of [pin,[frame,canvas.toDataURL()]]){
        const f=document.createElement("figure"),a=document.createElement("img"),t=document.createElement("figcaption");
        a.src=url;a.alt=t.textContent=label(n);f.append(a,t);pair.append(f)
      }
      $("report").textContent="Still comparison • "+Math.abs(frame-pin[0])+" frames apart. Compare again after moving the playhead.";
    };
    $("still").onclick=()=>{stop();const a=document.createElement("a");a.href=canvas.toDataURL();a.download="frame-"+frame+".png";a.click()};
    $("check").onclick=()=>{
      stop();const here=frame, samples=[...new Set([0,here,Math.floor(end/2),end,...cuts.map(x=>x.start)])];
      const bad=[];
      try {
        for(const k of samples){render(k);const a=canvas.toDataURL();render(k===0?end:0);render(k);if(a!==canvas.toDataURL())bad.push(k)}
        $("report").textContent=(bad.length?"Pixels changed on repeat at "+bad.join(", "):"Repeatable pixels at frames "+samples.join(", "))+". "+frames+" frames • "+fps+" fps. Watch the action and check the sound separately.";
      }catch(e){$("report").textContent="Frame check failed. "+e.message}finally{drawFrame(here)}
    };
    if(cuts.some(c=>c.profile!=="off"&&c.events.length)){
      const btn=document.createElement("button");
      let original=false;
      btn.textContent="Show original motion";
      btn.onclick=()=>{
        original=!original;
        setOriginal(original);
        btn.textContent=original?"Show directed motion":"Show original motion";
        drawFrame(frame);
        $("report").textContent=original?"Original timing · preview only":"Directed timing · export setting";
      };
      $("review").append(btn);
    }
    drawFrame(Number(opt.get("f"))||0);
  })();
  window.ready.catch(showingError);
})();
