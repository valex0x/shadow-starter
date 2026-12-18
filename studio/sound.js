/* Numeric cues -> stereo samples. Browser and exporter use the same oscillator clock. */
(() => {
  "use strict";
  const rate=48000, tau=2*Math.PI;
  const tones={wind:82,rain:5000,chime:760,tone:330,impact:125,whoosh:180,noise:800,pluck:450,click:1200};
  function score(film,spec) {
    const tick=f=>Math.round(f*rate/spec.fps);
    const length=tick(spec.frames);
    const cues=(film.sounds||[]).map((q,index)=>{
      const {kind,at,length:duration,gain=.2,pan=0,hz=tones[kind],endHz=kind==="impact"?hz*.27:hz}=q;
      if(!Object.hasOwn(tones,kind)||![gain,pan,hz,endHz,at,duration].every(Number.isFinite)||
        at<0||at>=spec.frames||duration<=0||gain<0||hz<=0||endHz<=0||Math.abs(pan)>1)
        throw Error("Invalid sound cue "+(index+1)+". Check at, length, kind, gain, pan and frequency.");
      const start=tick(at),end=Math.min(length,tick(at+duration));
      const l=gain*Math.sqrt(1-pan),r=gain*Math.sqrt(1+pan);
      return {kind,start,end,l,r,hz,endHz,seed:7919*(index+1)};
    });
    function mix(offset,count){
      const left=new Float32Array(count),right=new Float32Array(count);
      const rnd=window.Studio.random;
      for(const q of cues){
        const a=Math.max(q.start,offset),b=Math.min(q.end,offset+count);
        const {kind,start,l,r,hz,endHz,seed}=q,d=q.end-start;
        for(let i=a;i<b;i++){
          const j=i-start,u=j/d,t=j/rate;
          const phase=tau*t*(hz+(endHz-hz)*.5*u);
          const edge=Math.min(1,j/96,(d-1-j)/360);
          const noise=2*rnd(j+seed)-1;
          let v;
          switch(kind){
            case "tone":v=Math.sin(phase)*Math.sin(Math.PI*u);break;
            case "chime":v=(Math.sin(phase)+.33*Math.sin(phase*2.016)+.13*Math.sin(phase*3.92))*Math.exp(-4*u);break;
            case "pluck":v=(Math.sin(phase)+.35*Math.sin(phase*2)+.14*noise*Math.exp(-60*u))*Math.exp(-5*u);break;
            case "click":v=(.48*noise+Math.sin(phase))*Math.exp(-160*t);break;
            case "wind":
            case "whoosh":{
              const p=j/(kind==="wind"?104:28),k=Math.floor(p),z=p-k;
              const low=2*((1-z)*rnd(seed+k)+z*rnd(seed+k+1))-1;
              v=(low+.07*noise)*(kind==="wind"?.65+.2*Math.sin(t*2.9)+.15*Math.sin(t*4.3):Math.sin(Math.PI*u)**2);
              break;
            }
            case "impact":v=(Math.sin(phase)+noise*.48*Math.exp(-20*u))*Math.exp(-5.5*u);break;
            case "rain":v=noise*(.46+.18*Math.sin(t*2.13)+.22*rnd(seed+Math.floor(j/440)));break;
            default:v=noise*Math.sin(Math.PI*u);
          }
          const x=v*edge;
          left[i-offset]+=x*l;right[i-offset]+=x*r;
        }
      }
      for(let i=0;i<count;i++){left[i]=Math.tanh(left[i]);right[i]=Math.tanh(right[i])}
      return [left,right];
    }
    function pcm(start,count){
      const [l,r]=mix(start,count),buffer=new Uint8Array(count*4),v=new DataView(buffer.buffer);
      for(let i=0;i<count;i++){
        v.setInt16(i*4,Math.round(l[i]*32767),true);
        v.setInt16(i*4+2,Math.round(r[i]*32767),true);
      }
      let out="";
      for(let j=0;j<buffer.length;j+=8192)out+=String.fromCharCode(...buffer.subarray(j,j+8192));
      return btoa(out);
    }
    return {rate,length,mix,pcm};
  }
  window.Studio.score=score;
})();
