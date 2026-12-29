// Lantern Run • a seekable WebGL study. Positions are computed from absolute time.
import * as T from "./three/three.module.js";

const {width,height,fps,frames,title}=window.PROJECT;
const path=z=>new T.Vector3(3.4*Math.sin(z*.084),1.8+1.16*Math.cos(z*.102),-z);
const accent=0xffac51;

function webgl(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(width,height,false);
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(54,width/height,.06,150);
  scene.background=new T.Color(0xffdec0);
  scene.fog=new T.FogExp2(0xfba782,.033);
  scene.add(new T.HemisphereLight(0xffead7,0x785173,1.95));
  const sun=new T.DirectionalLight(0xffdca6,3.2);
  sun.position.set(-7,8,-4);scene.add(sun);
  function mesh(geometry,color,parent=scene,lit=true){
    const mat=lit?new T.MeshStandardMaterial({color,flatShading:true,side:T.DoubleSide}):
      new T.MeshBasicMaterial({color,side:T.DoubleSide});
    const m=new T.Mesh(geometry,mat);parent.add(m);return m;
  }
  const sea=mesh(new T.PlaneGeometry(200,220),0x346677);
  sea.rotation.x=-Math.PI/2;sea.position.set(0,-3,-40);
  const rock=new T.CylinderGeometry(.34,1,1,6);
  for(let i=0;i<148;i++){
    const r=j=>Studio.random(i*9+j);
    const m=mesh(rock,[0x283956,0x343553,0x635370,0x8e5864][i%4]);
    const h=3+r(1)*13;
    m.scale.set(1+r(2)*4,h,2+r(3)*5);
    m.position.set((i%2?1:-1)*(10+16*r(4)),h*.5-3.3,10-i*.72);
    m.rotation.y=r(5)*Math.PI;
  }
  const rings=[];
  for(const z of [10,24,38,52,66]){
    const ring=mesh(new T.TorusGeometry(3.25,.095,8,64),accent,scene,false);
    ring.position.copy(path(z));ring.lookAt(path(z+1));rings.push(ring);
    const outer=mesh(new T.TorusGeometry(3.46,.035,6,64),0xfff2c9,ring,false);
    outer.rotation.z=.5;
  }
  const hero=new T.Group();scene.add(hero);
  const nose=[0,.03,-1.48], keel=[0,-.35,.72];
  for(const side of [-1,1]){
    const ridge=[side*.2,.16,.69], tip=[side*1.35,.24,.97];
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute([...nose,...ridge,...tip,...nose,...keel,...ridge],3));
    geo.computeVertexNormals();
    mesh(geo,side>0?0xfff7e6:0xffe0b1,hero);
    const line=new T.BufferGeometry().setFromPoints([nose,ridge,keel].map(p=>new T.Vector3(...p)));
    hero.add(new T.Line(line,new T.LineBasicMaterial({color:0xc56b2e})));
  }
  return {scene,camera,renderer,hero,rings};
}

function draw({world,t,motion,params}){
  const {camera,renderer,hero,scene,rings}=world;
  const z=72*t;
  hero.position.copy(path(z));
  hero.lookAt(path(z-1));
  hero.rotateZ(.44*Math.sin(z*.084)+.12*motion.recoil);
  const trailing=Math.max(5.8,4.8/camera.aspect);
  camera.position.copy(path(z-trailing));camera.position.y+=2.15;
  camera.lookAt(path(z+2.2));camera.rotateZ(.085*Math.sin(z*.084));
  rings.forEach(r=>r.material.color.set(params.ringColor??accent));
  renderer.render(scene,camera);
  const at=hero.position.clone().project(camera);
  return {points:{glider:hero.position.toArray()},metrics:{
    inView:Math.abs(at.x)<.88&&Math.abs(at.y)<.88&&Math.abs(at.z)<1,
    clearance:hero.position.y+3
  }};
}

window.FILM={title,width,height,fps,webgl,
  shots:[{name:"Lantern Run",frames,draw,checks:{inView:{equals:true},clearance:{min:2}}}],
  sounds:[10,24,38,52,66].map(z=>({kind:"whoosh",at:Math.round(z*(frames-1)/72),length:fps*.24,gain:.12}))
};
