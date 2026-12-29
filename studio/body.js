// Pure functions, no renderer or episode dependencies. Angles in radians.
'use strict';
globalThis.Motion = (() => {
  const clamp = (x,lo,hi) => Math.min(hi, Math.max(lo,x));
  const ease = x => (x=clamp(x,0,1), x*x*(3-2*x));

  // Adapted from paint.js. Key rows are [time, channel1, ...].
  // Prepare once, sample in any order. Tangents vanish at reversals and holds.
  function track(rows) {
    const n=rows.length, size=rows[0]?.length;
    if (!n || size<2 || !rows.every((r,i)=>r.length===size && r.every(Number.isFinite)
        && (!i || r[0]>rows[i-1][0]))) throw Error('Expected finite, ordered keys');
    const keys=rows.map(r=>r.slice());
    const tangent=keys.map((r,i)=>r.map((v,k)=>{
      if(!i || i===n-1 || !k)return 0;
      const a=keys[i-1], b=keys[i+1];
      const p=(v-a[k])/(r[0]-a[0]), q=(b[k]-v)/(b[0]-r[0]);
      return p*q<=0 ? 0 : 2*p*q/(p+q);
    }));
    return t=>{
      if(t<=keys[0][0])return keys[0].slice(1);
      if(t>=keys[n-1][0])return keys[n-1].slice(1);
      let i=0, j=n-1;
      while(j-i>1){
        const mid=(i+j)>>1;
        if(keys[mid][0]<=t)i=mid;else j=mid;
      }
      const a=keys[i], b=keys[j], dt=b[0]-a[0], u=(t-a[0])/dt;
      return a.slice(1).map((x,k)=>{
        const slope=(1-u)*tangent[i][k+1]-u*tangent[j][k+1];
        return x+(b[k+1]-x)*ease(u)+u*(1-u)*dt*slope;
      });
    };
  }

  // Signed arc length. Pass the distance along the path, not the screen delta.
  function roll(distance,radius,initial=0) {
    if (!(radius>0) || ![radius,distance,initial].every(Number.isFinite))
      throw Error('Expected a positive wheel radius and finite motion');
    return initial+distance/radius;
  }

  // Two fixed-length links in a plane. Report the attainable endpoint too.
  function joint2d([x,y],[tx,ty],a,b,side=1) {
    if (!(a>0 && b>0) || ![x,y,tx,ty,a,b].every(Number.isFinite))
      throw Error('Invalid joint dimensions');
    const d=Math.hypot(tx-x,ty-y), r=clamp(d,Math.abs(a-b),a+b);
    const u=d?(tx-x)/d:1, v=d?(ty-y)/d:0;
    const k=r?(r*r+a*a-b*b)/(2*r):0;
    const h=Math.sqrt(Math.max(0,a*a-k*k))*(side<0?-1:1);
    return {joint:[x+k*u+h*v,y+k*v-h*u],end:[x+r*u,y+r*v],miss:Math.abs(d-r)};
  }

  // Distance-based gait from the earlier 2D studies. Offsets use a downwards Y axis.
  function gait(distance,stride,phase,stance,lift) {
    if(!(stride>0 && stance>0 && stance<1)) throw Error('Invalid stride or stance');
    const cycles=distance/stride+phase, p=cycles-Math.floor(cycles);
    if(p<=stance) return [stride*(stance*.5-p),0,0,true];
    const u=(p-stance)/(1-stance), h=Math.sin(Math.PI*u);
    return [stride*(ease(u)-stance*.5-u*(1-stance)),
            -lift*h*h,.26*Math.sin(2*Math.PI*u)*h,false];
  }

  // Pin a contact made at time hit. target(t) can follow a moving bed or a vehicle.
  function planted(t,hit,release,free,target) {
    const locked=t>=hit && t<release;
    return {xy:locked ? target(t,hit) : free(t),locked};
  }
  // Track full spans, including mid-span drift that cancels by the end.
  // compare checks a pair of actual endpoints (e.g. fingers and a nose).
  function measureContacts(frameCount,fps,sample) {
    const anchors=new Map(), last=new Map();
    let compared=0, spans=0, maxSlip=0, touches=0, maxGap=0, worstSlip=null, worstGap=null;
    const point = p => {
      if (!Array.isArray(p) || (p.length!==2 && p.length!==3) || !p.every(Number.isFinite))
        throw Error('Supply a 2D or 3D point');
    };
    const dist = (a,b) => {
      if (a.length !== b.length) throw Error('Mismatched contact dimensions');
      return Math.hypot(...a.map((x,i)=>x-b[i]));
    };
    for(let i=0;i<frameCount;i++){
      function plant(name,on,xy){
        if(!on){anchors.delete(name);return}
        point(xy);
        if(!anchors.has(name)||last.get(name)!==i-1){anchors.set(name,xy.slice());spans++}
        else{
          compared++;
          const error=dist(anchors.get(name),xy);
          if(error>maxSlip){maxSlip=error;worstSlip=[name,i]}
        }
        last.set(name,i)
      }
      function compare(name,on,a,b){
        if(!on)return;
        point(a);point(b);touches++;
        const gap=dist(a,b);
        if(gap>maxGap){maxGap=gap;worstGap=[name,i]}
      }
      sample(i/fps,plant,compare,i)
    }
    return {compared,spans,maxSlip,touches,maxGap,worstSlip,worstGap}
  }
  return Object.freeze({track, ease, roll, joint2d, gait, planted, measureContacts});
})();
