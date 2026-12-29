// Two contacts, one lead hand. Scrub to frames 52 and 88 to inspect the grip.
(() => {
  const hits=[52,88],fps=30,frames=135;
  const events=hits.map((frame,i)=>({id:"block"+i,frame,response:"palm",tempo:i?1.35:1}));
  const timing=Expression.channels({
    brow:[[0,0],[36,3],[52,-2],[78,2],[88,-3],[124,0]],
    jaw:[[0,0],[48,0],[55,.9],[68,0],[87,.1],[92,.7],[106,0]]
  });
  const move=Motion.track([[0,0],[22,74],[42,144],[134,144]]);
  const circle=(c,x,y,r,color)=>{
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
  };
  window.FILM={title:"Double parry",width:1920,height:1080,fps,motionProfile:"chef-v3",
    background:"#152437",test:[35,77],
    sounds:hits.flatMap(at=>[{at:at-10,kind:"whoosh",length:12,gain:.17},
                            {at,kind:"impact",length:9,gain:.4}]),
    shots:[{name:"Plant • redirect • recover",frames,events,motionUnit:500,
      checks:{maxMiss:{max:.01},contact:{max:.01}},
      draw(s){
        const {ctx:c,f,motion:m}=s;
        const [travel]=move(f);
        const x=travel-216;
        const shake=m.impact*3;
        c.translate(960,540+shake);c.scale(2.16,2.16);
        circle(c,-38,-32,177,"#22405a");
        circle(c,-38,-32,151,"#1b3047");
        c.fillStyle="#101829";c.fillRect(-460,143,920,130);
        c.fillStyle="#f7bc64";c.fillRect(-460,143,920,2);
        const planted={}, feet=[0,.5].map((phase,i)=>{
          const [dx,dy,,on]=Motion.gait(travel,72,phase,.62,21);
          const foot=[x+dx+(i?14:-14),139+dy];
          if(on)planted["foot"+i]=foot;
          return foot;
        });
        const dip=8*m.anticipation+9*m.reaction;
        const hip=[x-3*m.recoil,61+dip];
        const neck=[x+5-9*m.recoil,1+dip];
        const high=s.ease(19,47)-s.ease(64,82);
        const wrist=m.pose([x+64,-41*high+26*(1-high)],
          {anticipation:[-24,9],impact:[11,0],recoil:[-15,9],followThrough:[6,-4]});
        const actual=s.actor({hip,neck,feet,arm:48,leg:45,hands:[[x-18,31],wrist],
          head:m.pose([neck[0]+4,neck[1]-30],{secondaryMotion:[-5,3]}),
          ink:"#f9f5df",accent:"#ff7049",expression:{...timing(f),look:[1,-high],
            lid:Expression.lids(f,[[54,55,56,58],[90,91,92,94]])}});
        const palm=actual.hands[1];
        circle(c,...palm,9,"#ff7049");
        let contact=0;
        hits.forEach((at,i)=>{
          const dt=f-at;
          if(dt< -25||dt>24)return;
          const tx=-72+64+(m.active?11:0)+21,ty=i?26:-41;
          const px=tx+Math.abs(dt)*20;
          const py=ty+(dt>0?dt*(i?3:-6):0);
          if(!dt)contact=Math.abs(Math.hypot(px-palm[0],py-palm[1])-21);
          c.fillStyle="#ffbf6250";c.fillRect(px,py-3,dt>0?-40:40,6);
          circle(c,px,py,12,"#ffc864");
          if(dt>=0&&dt<8){
            for(let j=0;j<10;j++){
              const a=j*Math.PI/5,r=9+dt*(3+5*s.random(j));
              circle(c,tx-12+Math.cos(a)*r,ty+Math.sin(a)*r,3-dt*.36,"#fff0b5");
            }
          }
        });
        return {points:{palm},planted,metrics:{contact}};
      }
    }]
  };
})();
