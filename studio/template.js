// A minimal two-shot blocking exercise. Replace both draw functions for a new story.
(() => {
  const title = "Catch";
  const fps = 24, seconds = 6, width = 1280, height = 720;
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
  window.FILM = {title, width, height, fps, test:[Math.max(0,first-Math.floor(fps/2)), Math.min(fps*2,total-first)],
    background:"#fff4d6",
    sounds:[
      {at:0,kind:"whoosh",length:first,gain:.22},
      {at:first+caught,kind:"impact",length:fps*.25,gain:.4},
      {at:first+caught+1,kind:"chime",hz:640,length:fps*.55,gain:.24}
    ],
    shots:[
      {name:"Incoming",frames:first,draw(s){
        stage(s);
        const [x,y]=s.arc([-280,100],[246,-32],160);
        ball(s.ctx,x,y,46);
      }},
      {name:"Catch",frames:total-first,draw(s){
        stage(s);
        const u=s.ramp(0,caught);
        const weight=14*Math.sin(Math.PI*s.ramp(caught,caught+fps*.32));
        const grip=[12,weight];
        const [x,y]=s.arc([-288,-42],[grip[0]-18,grip[1]],86,u);
        ball(s.ctx,x,y,19);
        s.actor({hip:[92,59+weight],neck:[78,-13+weight],
          hands:[[145,18+weight],grip],feet:[[53,145],[119,145]],face:-1,accent:coral});
      }}
    ]
  };
})();
