// A minimal two-shot blocking exercise. Replace both draw functions for a new story.
(() => {
  const title = "Catch";
  const fps = 24, seconds = 6, width = 1920, height = 1080;
  const motionProfile = "chef-v3";
  const total = Math.round(seconds * fps);
  const first = Math.floor(total * .40);
  const caught = Math.round((total - first - 1) * .55);
  const coral = "#ff6a4b";
  function ball(c,x,y,r) {
    c.fillStyle = "#f8c848";
    c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
    c.strokeStyle = "#372124"; c.lineWidth = 3; c.stroke();
    c.beginPath(); c.arc(x,y,r*.7,3.65,4.8); c.strokeStyle="#fff"; c.stroke();
  }
  function stage(s) {
    // A small, centered working area keeps the blocking visible in all three formats.
    const c=s.ctx, size=Math.min(s.w,s.h)/500;
    c.translate(s.w/2,s.h/2); c.scale(size,size);
    c.fillStyle="#ddd6b9"; c.fillRect(-s.w,152,s.w*2,s.h);
    c.strokeStyle="#242638";c.lineWidth=2;
    c.beginPath();c.moveTo(-s.w,152);c.lineTo(s.w,152);c.stroke();
  }
  window.FILM = {title, width, height, fps, motionProfile:window.PROJECT?.motionProfile??motionProfile,
    test:[Math.max(0,first-Math.floor(fps/2)), Math.min(fps*2,total-first)],
    background:"#fff4d6",
    sounds:[
      {at:0,kind:"whoosh",length:first,gain:.22},
      {at:first+caught,kind:"impact",length:fps*.25,gain:.4},
      {at:first+caught+1,kind:"chime",hz:640,length:fps*.55,gain:.24}
    ],
    shots:[
      {name:"Incoming",frames:first,motionProfile:"off",draw(s){
        stage(s);
        const [x,y]=s.arc([-280,100],[246,-32],160);
        ball(s.ctx,x,y,46);
      }},
      {name:"Catch",checks:{gripGap:{max:.01}},frames:total-first,motionUnit:500,
       events:[{id:"catch",frame:caught,response:"wrist"}],draw(s){
        stage(s);
        const u=s.ramp(0,caught);
        const weight=14*Math.sin(Math.PI*s.ramp(caught,caught+fps*.32));
        const m=s.motion;
        // Follow the incoming ball, meet it at the fixed catch and then lift it.
        const lead=m.active?1-s.ease(0,caught):0;
        const show=m.active?s.ease(caught+fps*.32,total-first-1):0;
        const grip=m.pose([12+23*lead+13*show,weight+32*lead-27*show],{
          anticipation:[-10,-15],recoil:[22,23],followThrough:[-5,-8]
        });
        const [x,y]=s.f<caught?s.arc([-288,-42],[-6,0],86,u):[grip[0]-18,grip[1]];
        ball(s.ctx,x,y,19);
        const hip=m.pose([92+5*lead,59+weight+6*lead],{anticipation:[-3,5],reaction:[9,15],followThrough:[-2,-3]});
        const neck=m.pose([78+17*lead+5*show,-13+weight+15*lead-7*show],{anticipation:[-10,-6],recoil:[14,15],followThrough:[-3,-6]});
        const head=m.pose([neck[0]-3,neck[1]-28],{secondaryMotion:[6,6],reaction:[-3,2]});
        const feet=[[53,145],[119,145]];
        const actual=s.actor({hip,neck,head,arm:47,expression:{look:[-1,0],lid:Expression.lids(s.f,[[caught+2,caught+4,caught+5,caught+8]])},hands:[[145+10*m.secondaryMotion,18+weight],grip],
          feet,face:-1,accent:s.params.accent??coral});
        return {points:{wrist:actual.hands[1],head},planted:{left:actual.feet[0],right:actual.feet[1]},
          metrics:{gripGap:s.f<caught?0:Math.hypot(x+18-actual.hands[1][0],y-actual.hands[1][1])},
          airborne:s.f<=caught?{ball:[x,y]}:{}};
      }}
    ]
  };
})();
