// Absolute-time actor rig. Never remap the shot, camera or sound clock.
'use strict';
globalThis.Dynamics=(()=>{
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  // Hermite interpolation through the measured catch. Zero speed at the ends.
  function track(rows){
    const slope=rows.map((p,i)=>{
      if(!i||i===rows.length-1)return 0;
      const a=rows[i-1], b=rows[i+1];
      const u=(p[1]-a[1])/(p[0]-a[0]), v=(b[1]-p[1])/(b[0]-p[0]);
      return u*v>0?2*u*v/(u+v):0;
    });
    return t=>{
      if(t<=0)return [0];
      if(t>=1)return [1];
      const i=Math.min(rows.length-2,Math.floor(t*(rows.length-1)));
      const a=rows[i], b=rows[i+1], dt=b[0]-a[0], u=(t-a[0])/dt;
      return [a[1]+(b[1]-a[1])*ease(u)+u*(1-u)*dt*((1-u)*slope[i]-u*slope[i+1])];
    };
  }
  const Y=[623.828076923077,660,681.61315616252,699.13991141459,711,719.185185185,725.4814814815,728];
  // Chef V3, first catch, frames 17..24 at 30 fps. Normalize displacement.
  const settle=track(Y.map((y,i)=>[i/7,(y-Y[0])/(Y[7]-Y[0])]));
  const pulse=(d,a,b,c)=>ease((d-a)/(b-a))-ease((d-b)/(c-b));
  const channels=['anticipation','impact','recoil','followThrough','reaction','secondaryMotion'];
  function ballistic(from,to,height,u) {
    if(!Array.isArray(from)||from.length<2||from.length!==to.length||
       ![...from,...to,height,u].every(Number.isFinite))throw Error('Expected endpoints, signed height and progress');
    u=Math.max(0,Math.min(1,u));
    return from.map((v,k)=>(1-u)*v+u*to[k]-(k===1?4*height*u*(1-u):0));
  }
  function create({fps,frames,motionProfile='off',motionEvents=[]}){
    if(!['chef-v3','calm','off'].includes(motionProfile))throw Error('Unknown motionProfile');
    const calm=motionProfile==='calm',gain=motionProfile==='off'?0:calm ? .32 : 1;
    const ids=new Set();
    for(const {id,frame,strength=1,tempo=1} of motionEvents){
      if(typeof id!=='string'||!id.trim()||ids.has(id)||!Number.isInteger(frame)||frame<0||frame>=frames||
        !Number.isFinite(strength)||strength<0||!Number.isFinite(tempo)||tempo<=0)throw Error('Bad motion event '+id);
      ids.add(id);
    }
    function atFrame(frame){
      const waves=motionEvents.map(({id,frame:at,tempo=1,strength=1})=>{
        // Durations are in reference ticks. The peak of the strike stays at contact.
        const d=(frame-at)*30/fps*tempo*(calm ? .65 : 1);
        const values=[
          pulse(d,-11,-4,0),
          pulse(d,-4,0,2.5),
          settle(d/7)[0]*(1-ease((d-7)/7)),
          pulse(d,6,12,19)-.22*pulse(d,16,20,25),
          pulse(d,1,5,13),
          pulse(d,2,8,14)-.42*pulse(d,12,16,22)+.12*pulse(d,20,23,27)
        ];
        return {id,values:values.map(x=>x*strength*gain)};
      });
      const used=new Set();
      function weight(name,id){
        const k=channels.indexOf(name);
        if(k<0||id!==undefined&&!ids.has(id))throw Error('Unknown motion channel or event '+name+' / '+id);
        let sum=0;
        for(const w of waves)if(id===undefined||w.id===id){
          if(w.values[k])used.add(w.id);
          sum+=w.values[k];
        }
        return sum; // Overlapping events add. Select an id to isolate a joint.
      }
      function pose(base,offsets,id){
        const out=base.slice();
        for(const [name,delta] of Object.entries(offsets)){
          if(delta.length!==base.length||!delta.every(Number.isFinite))throw Error('Invalid offsets for '+name);
          const scale=weight(name,id);
          delta.forEach((v,i)=>out[i]+=v*scale);
        }
        return out;
      }
      const sample={frame,active:gain>0,pose,weight,used:()=>[...used]};
      for(const name of channels)Object.defineProperty(sample,name,{get:()=>weight(name)});
      return sample;
    }
    return Object.freeze({atFrame,at:t=>atFrame(t*fps),ballistic});
  }
  return Object.freeze({create,ballistic});
})();
