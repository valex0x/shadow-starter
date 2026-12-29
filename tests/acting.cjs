// Pure pose checks. No browser, media files or video encoder.
const assert=require("node:assert/strict");
globalThis.window=globalThis;
globalThis.document={fonts:{ready:Promise.resolve()}};
for(const name of ["body","expression","dynamics","engine"])require("../studio/"+name+".js");
const ctx=new Proxy({},{get:(a,b)=>a[b]||(()=>{})});
const canvas={getContext:()=>ctx};
const result=Motion.joint2d([0,0],[120,0],40,40);
assert.deepEqual(result.end,[80,0]);
assert.equal(result.miss,40);
assert.equal(Expression.lids(3,[[1,2,4,6]]),0);
assert.deepEqual(Expression.gaze([5,0],[1,1]),[1,0]);
const contacts=Motion.measureContacts(3,30,(_,pin,pair,i)=>{
  pin("foot",true,[i===1?2:0,0]);
  pair("wrist",true,[0,0,0],[0,0,i]);
});
assert.equal(contacts.maxSlip,2);
assert.equal(contacts.maxGap,2);
for(const profile of ["chef-v3","calm","off"]){
  window.PROJECT={motionProfile:profile};
  const film={width:1280,height:720,fps:24,shots:[{frames:24,draw(s){
    const pose=s.actor({neck:[0,0],hip:[0,10],hands:[[20,30],[120,0]],feet:[[3,80],[10,80]],arm:40});
    assert.deepEqual(pose.hands[1],[80,0]);
  }}]};
  const job=Studio.build(film,canvas);
  job.render(0);
  assert.equal(job.cuts[0].profile,profile);
  assert.equal(job.notices.size,profile==="off"?0:1);
  assert.equal(job.sample()[2].metrics.maxMiss,40);
}
delete window.PROJECT;
assert.throws(()=>Studio.enforce({gap:{max:1}},{gap:2},18),/Frame 18/);
assert.throws(()=>Studio.enforce({visible:{equals:true}},{},0),/visible/);
window.DIRECTION={fps:24,frames:20,events:[{frame:10,id:"hit"}]};
const segment={frames:10,draw(s){void s.motion.impact}};
const directed=Studio.build({width:1920,height:1080,fps:24,shots:[segment,segment]},canvas);
assert.deepEqual(directed.cuts.map(c=>c.events.length),[0,1]);
assert.equal(directed.cuts[1].events[0].frame,0);
directed.render(10);
assert.deepEqual(directed.sample()[1],["hit"]);
delete window.DIRECTION;
for(const path of ["../studio/template.js","../films/parry/film.js"]){
  require(path);
  const film=Studio.build(window.FILM,canvas);
  for(const original of [false,true]){
    film.setOriginal(original);
    for(let f=0;f<film.spec.frames;f++){
      film.render(f);
      const [,,data]=film.sample();
      assert.ok(data.metrics.maxMiss<.01,path+" unreachable at "+f);
      assert.ok((data.metrics.contact??0)<.01,path+" missed contact at "+f);
      assert.ok((data.metrics.gripGap??0)<.01,path+" missed grip at "+f);
    }
  }
}
console.log("Acting, checks, direction, Catch and Double Parry OK");
