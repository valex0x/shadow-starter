// Optional numeric controls. A scene chooses the design, channel names and timing.
'use strict';
globalThis.Expression = (() => {
  // Each blink is [start, closed, release, open]. Return the eyelid aperture.
  function lids(t,events) {
    let aperture=1;
    for(const [a,b,c,d] of events) {
      if(!(a<b && b<=c && c<d))throw Error('Invalid blink timing');
      if(t<a || t>=d)continue;
      const close=Motion.ease((t-a)/(b-a)), open=Motion.ease((t-c)/(d-c));
      aperture=Math.min(aperture,1-close+open);
    }
    return aperture;
  }
  // Convert an eye-local offset to a normalised point inside an ellipse.
  function gaze([x,y],[rx,ry]) {
    if(!(rx>0 && ry>0))throw Error('Invalid gaze range');
    const u=x/rx, v=y/ry, scale=Math.max(1,Math.hypot(u,v));
    return [u/scale,v/scale];
  }
  // Independent time tracks for brows, jaw, tilt, focus, blend shapes, etc.
  function channels(table) {
    const tracks=Object.entries(table).map(([name,keys])=>[name,Motion.track(keys)]);
    return t=>Object.fromEntries(tracks.map(([name,read])=>{
      const values=read(t);
      return [name,values.length===1?values[0]:values];
    }));
  }
  return Object.freeze({lids,gaze,channels});
})();
