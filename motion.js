// Side view • design units = pixels on the 1920×1080 sheet.
const WIDTH=1920, HEIGHT=1080, G=870, LEN=268, DEG=Math.PI/180;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t;
const ramp=(f,a,b)=>clamp((f-a)/(b-a)), smooth=t=>t*t*(3-2*t), ease=(f,a,b)=>smooth(ramp(f,a,b));
const V=(x,y)=>[x,y], add=(a,b)=>[a[0]+b[0],a[1]+b[1]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1]], mul=(p,k)=>[p[0]*k,p[1]*k], lerp=(a,b,t)=>add(a,mul(sub(b,a),t)), len=p=>Math.hypot(...p);
const polar=(r,d)=>V(r*Math.cos(d*DEG),r*Math.sin(d*DEG)), at=(o,d,r)=>add(o,polar(r,d));
const travel=f=>ease(f,38,59);
function track(f,K){
  // Cubic Hermite with slope limiting at extrema. Outside keys, keep the exact end pose.
  let i=0; while(i<K.length-2 && f>K[i+1][0])i++;
  let a=K[i],b=K[i+1],h=b[0]-a[0],t=ramp(f,a[0],b[0]);
  const tan=(j,k)=>{
    if(j<1||j>=K.length-1)return 0;
    let p=K[j-1],q=K[j],r=K[j+1],v=(q[k]-p[k])/(q[0]-p[0]),w=(r[k]-q[k])/(r[0]-q[0]);
    return v*w>0?2*v*w/(v+w):0;
  };
  return a.slice(1).map((x,k)=>mix(x,b[k+1],smooth(t))+h*t*(1-t)*((1-t)*tan(i,k+1)-t*tan(i+1,k+1)));
}
function joint(a,b,l,bend=1){
  let [dx,dy]=sub(b,a),d=Math.max(1,Math.hypot(dx,dy)), side=Math.sqrt(Math.max(0,l*l-d*d/4))*bend;
  return add(lerp(a,b,.5),[-dy/d*side,dx/d*side]);
}
function limbs(N,H,B,KE,A,KF,F,E,P,U,W,ta=0,tf=0,s=1){
  return {N,H,B,KE,A,KF,F,E,P,U,W,ta,tf,s};
}
function transform(p,scale,x,y){
  let q={...p,s:p.s*scale};
  for(let k in p)if(Array.isArray(p[k]))q[k]=add([x,y],mul(p[k],scale));
  return q;
}
function blend(p,q,t){
  return Object.fromEntries(Object.keys(p).map(k=>[k,Array.isArray(p[k])?lerp(p[k],q[k],t):mix(p[k],q[k],t)]));
}
const shadowOf=p=>transform(p,.84,-326,G*.16);
function pencil(origin,a,hold=0){
  let base=at(origin,a,-hold);
  return {base,a,tip:at(base,a,LEN),middle:at(base,a,LEN/2)};
}
const grip=(pen,k=70)=>at(pen.base,pen.a,k);
// Red leads follow the uneven construction line exactly, including the two common corners.
function inkPoint(side,t){
  let i=t*Math.PI,v=(Math.sin(6*i)*1.45+Math.sin(21*i)*.45+Math.sin(2*i)*2.1)*Math.sin(i);
  return [[1160+v,870-685*t],[1160+470*t,185+v],[1630-v,185+685*t],[1630-470*t,870-v]][side];
}
function writing(f){
  let i=f<=78?0:f<=91?1:f<=109?2:3;
  let t=ramp(f,[60,78,91,109][i],[78,91,109,119][i]);
  t=.46*t+.54*smooth(t);
  return {i,t,point:inkPoint(i,t)};
}
// Foot placements after braking. Each plant is stationary in sheet coordinates.
function stance(f){
  const step=(a,b,x,y,h,ang)=>{
    let u=ramp(f,a,b),q=Math.sin(u*Math.PI);
    return [[mix(x,y,smooth(u)),854-h*q],q*ang];
  };
  let rear=f<73?step(41,51,751,593,62,25):f<101?step(81,89,593,1060,77,15):f<119?step(102,109,1060,801,53,-10):step(119,129,801,626,48,19);
  let fore=f<85?step(73,81,969,1137,72,-10):f<109?step(89,98,1137,1410,48,-12):f<135?step(109,119,1410,917,73,8):step(135,147,917,758,50,18);
  let diff=120*(1-travel(f)); rear[0][0]+=diff;fore[0][0]+=diff;
  return [rear,fore];
}
function drafting(f){
  // hips, shoulder, head offset and counterbalancing free hand
  let [x,y,nx,ny,hx,hy,wx,wy]=track(f,[
    [39,895,571,1052,403,42,-80,856,490],[42,900,605,986,399,19,-92,810,536],
    [47,815,617,855,383,-2,-92,691,501],[51,756,662,868,457,43,-87,636,538],
    [56,730,712,901,550,75,-58,671,561],[60,713,740,891,599,75,-56,659,601],
    [66,701,709,838,526,58,-73,603,562],[72,714,652,805,437,20,-92,582,535],
    [78,796,640,862,394,7,-94,646,491],[84,973,618,1067,377,12,-92,861,507],
    [91,1168,618,1281,415,26,-91,1038,474],[97,1203,620,1276,403,12,-93,1094,543],
    [103,1195,655,1262,438,41,-83,1052,559],[109,1141,723,1331,578,69,-60,1110,595],
    [114,953,702,1118,549,65,-65,893,524],[119,776,735,905,569,57,-75,666,594],
    [124,742,679,853,483,50,-83,667,597],[131,725,633,808,413,31,-92,951,570],
    [140,684,592,768,373,32,-87,984,431],[147,654,615,778,415,51,-77,1010,432],
    [154,665,626,812,436,62,-72,963,563],[157,674,659,844,492,66,-71,964,657],[160,681,697,881,567,66,-69,992,763],
    [164,690,722,912,612,53,-80,1020,847]]);
  let N=[nx,ny],H=add(N,[hx,hy]),B=[x,y],W=[wx,wy];
  let [[A,ta],[F,tf]]=stance(f);
  let KE=joint(B,A,176,-1),KF=joint(B,F,184,-1);
  KE=track(f,[[40,844,727],[45,773,742],[51,697,787],[60,781,793],[69,726,798],[78,685,765],[81,741,759],[85,929,722],[89,1170,752],[98,1181,765],[105,1084,794],[109,983,780],[114,969,791],[119,874,776],[125,770,783],[137,704,749],[144,681,763],[153,686,764],[164,772,790]]);
  // Keep the swinging heel clear of the page on angled steps.
  A[1]=Math.min(A[1],854-Math.max(0,Math.sin(ta*DEG)*93));
  F[1]=Math.min(F[1],854-Math.max(0,Math.sin(tf*DEG)*93));
  // Deep rear fold is foreshortened, the near leg keeps a broad triangular silhouette.
  KE=lerp(KE,[772,790],ease(f,151,164));
  KF=lerp(KF,[889,681],ease(f,152,164));
  let [a]=track(f,[[38,64],[42,34],[49,9],[55,31],[60,54],[66,27],[72,-16],[78,-48],[84,-57],[91,-44],[99,-8],[105,25],[109,53],[115,64],[119,51],[123,72],[130,126],[141,136],[152,117],[156,109],[160,125],[164,145]]);
  let P;
  if(f>=60&&f<=119)P=at(writing(f).point,a,70-LEN);
  else if(f<60)P=track(f,[[38,1180,572],[42,1190,502],[48,1071,490],[54,1097,579],[58,1062,684],[59,1049,699],[60,1043.62,709.81]]);
  else P=track(f,[[119,1035.4,716.13],[123,1030,617],[127,880,598],[132,689,568],[141,600,574],[149,585,569],[154,634,528],[160,684,560],[164,702,646]]);
  let E=joint(N,P,144,1);
  E=lerp(E,add(N,[-146,15]),ease(f,128,136)*(1-ease(f,152,164)));
  E=lerp(E,[786,548],ease(f,154,164));
  let U=joint(N,W,139,1-2*ease(f,114,126)+2*ease(f,126,139));
  U=lerp(U,[963,729],ease(f,155,164));
  return {pose:limbs(N,H,B,KE,A,KF,F,E,P,U,W,ta,tf),a};
}

const lastCommon=drafting(164).pose, frozen=shadowOf(lastCommon);
function leap(f){
  let t=Math.min(f,189);
  let [nx,ny,x,y,hx,hy]=track(t,[
    [164,912,612,690,722,53,-80],[165,914,606,693,715,53,-80],
    [168,934,542,727,656,59,-72],[172,1000,455,806,591,51,-79],
    [176,1073,392,902,549,43,-84],[180,1169,371,990,530,48,-82],
    [183,1306,394,1131,546,54,-79],[186,1520,438,1343,587,60,-74],
    [189,1955,516,1771,651,66,-67]]);
  let N=[nx,ny],H=add(N,[hx,hy]),B=[x,y];
  // Leg drive and toe-off then alternating folds in flight.
  let [kx,ky,ax,ay,ta,ix,iy,fx,fy,tf]=track(t,[
    [164,772,790,626,854,0,889,681,758,854,0],
    [167,748,774,626,854,0,893,654,758,854,0],
    [170,669,743,626,854,0,925,589,803,798,-18],
    [173,684,695,633,778,42,969,519,934,734,-35],
    [176,766,662,605,671,105,1090,471,1114,650,-48],
    [180,853,634,765,595,130,1183,499,1307,605,-52],
    [183,973,624,867,558,146,1307,528,1422,662,-32],
    [186,1189,647,1072,531,155,1520,593,1615,735,-13],
    [189,1601,716,1470,602,152,1940,678,2009,826,15]]);
  let [ex,ey,px,py,ux,uy,wx,wy,a]=track(t,[
    [164,786,548,702,646,963,729,1020,847,145],
    [166,789,537,701,633,974,696,1040,819,143],
    [170,850,465,757,540,1054,593,1181,635,138],
    [172,909,427,838,457,1127,521,1253,515,141],
    [174,918,389,815,414,1177,442,1304,394,147],
    [176,939,356,830,364,1209,388,1340,340,149],
    [180,1023,328,888,364,1302,355,1431,306,151],
    [183,1161,346,1026,358,1438,364,1573,306,151],
    [186,1376,398,1243,382,1653,431,1789,384,151],
    [189,1810,479,1675,457,2087,506,2217,478,151]]);
  if(t===171||t===172){[ax,ay]=sub([714,870],add(polar(88,ta),polar(16,90+ta)))}
  let p=limbs(N,H,B,[kx,ky],[ax,ay],[ix,iy],[fx,fy],[ex,ey],[px,py],[ux,uy],[wx,wy],ta,tf);
  let s=1-.42*ease(t,181,190);
  return {pose:transform(p,s,nx*(1-s),ny*(1-s)),a};
}
const release=pencil(leap(174).pose.P,147,70);
// Pencil vertical support function from the red tip, lacquer edge and two butt corners.
function penBottom(a){
  let s=Math.sin(a*DEG),c=Math.abs(Math.cos(a*DEG));
  return Math.max(134*s, 76*s+15*c,-134*s+15*c);
}
function loosePen(f){
  let a,x,y;
  if(f<=189){
    let t=(f-174)/15; a=mix(release.a,166,t); x=mix(release.middle[0],735,t);
    y=release.middle[1]-26*t+(G-penBottom(166)-release.middle[1]+26)*t*t;
  }else if(f<=199){
    let t=(f-189)/10; a=mix(166,184,t);x=mix(735,721,t);
    y=mix(G-penBottom(166),G-penBottom(184),t)-4*44*t*(1-t);
  }else{
    let t=ramp(f,199,224); x=721-20*(1-(1-t)**2);
    a=180+4*Math.cos(t*Math.PI*5)*(1-t)**3;y=G-penBottom(a);
  }
  return pencil([x,y],a,LEN/2);
}

// V2. The reach and the recoil are keyed in sheet coordinates. The paper
// stays still until the heel is threatened. W is the hand that will come back.
const knob=[590,738];
function home(f){
  let pan=650*travel(f),turn=ease(f,38,46);
  let [bx,by,nx,ny,hx,hy]=track(f,[
    [0,1168,585,1004,432,948,355],[5,1114,616,949,469,893,393],
    [11,1081,646,906,504,845,433],[15,1090,636,931,477,892,392],
    [21,1104,643,953,491,908,409],[27,1092,653,925,509,864,439],
    [31,1042,686,862,569,799,497],[33,1026,702,839,594,765,535],
    [36,1030,700,841,591,765,543],[38,1047,704,860,590,790,531],
    [41,1122,645,1044,456,986,381],[44,1214,526,1278,313,1322,230],
    [46,1278,527,1424,346,1481,268],[48,1328,600,1495,438,1551,362],
    [50,1378,644,1518,472,1563,387],[53,1426,638,1539,443,1578,360],
    [56,1402,700,1554,537,1622,470],[60,1363,740,1541,599,1616,543]]);
  let N=[nx,ny],B=[bx,by],H=[hx,hy];
  let [wx,wy]=track(f,[
    [0,755,557],[6,714,622],[11,689,669],[16,747,603],[21,791,608],
    [27,744,674],[30,656,727],[33,...knob],[36,...knob],[38,653,671],[39,701,562],[40,774,508],
    [41,829,492],[44,1078,452],[48,1266,413],[53,1313,507],[60,1309,601]]);
  let [px,py,a]=track(f,[
    [0,1246,528,121],[10,1158,591,116],[17,1180,541,105],[25,1196,612,100],
    [33,1104,639,102],[38,1094,617,95],[41,1265,565,76],
    [44,1456,485,58],[48,1709,526,32],[51,1744,529,14],
    [55,1744,603,33],[58,1712,684,49],[59,1699,699,52],[60,1694,710,54]]);
  let P=[px,py],W=[wx,wy];
  let E=lerp(joint(N,P,145,-1),joint(N,P,145,1),ease(f,38,45));
  let U=lerp(joint(N,W,143,-.37),joint(N,W,139,1),ease(f,37,45));
  U=lerp(U,lerp(N,W,.52),.85*(1-ease(f,36,42)));
  let [ax,ay,fx,fy,ta,tf]=track(f,[
    [0,1326,854,992,803,0,-7],[4,1326,854,939,854,0,0],
    [38,1326,854,939,854,0,0],[41,1342,764,939,854,-16,0],
    [44,1262,708,1058,757,32,39],[46,1225,773,1292,681,27,14],
    [48,1243,854,1496,687,0,-9],[51,1243,854,1582,780,0,-15],
    [53,1243,854,1619,854,0,0]]);
  let A=[ax,ay],F=[fx,fy];
  let KE=track(f,[[0,1275,703],[11,1189,755],[21,1192,733],[33,1167,775],
    [38,1178,787],[41,1273,689],[44,1322,619],[46,1342,686],[48,1360,747],
    [53,1380,762],[60,1431,793]]);
  let KF=track(f,[[0,1001,613],[6,932,656],[11,908,672],[21,935,673],[33,881,680],
    [38,906,688],[41,990,713],[44,1141,662],[46,1408,544],[48,1508,567],
    [51,1558,652],[53,1602,670],[60,1540,688]]);
  let pose=transform(limbs(N,H,B,KE,A,KF,F,E,P,U,W,ta,tf),1,-pan,0);
  if(f>=54){
    let target=drafting(f),t=ease(f,54,59);
    target.pose.A=[1243-pan,854];target.pose.F=[1619-pan,854];
    pose=blend(pose,target.pose,t);a=mix(a,target.a,t);
  }
  let shadow=transform(pose,.84,mix(757,-326,ease(f,39,53)),G*.16);
  return {pose,a,shadow};
}
const repair=f=>{
  let u=ramp(f,221,240),t=.46*u+.54*smooth(u);
  return {i:0,t,point:inkPoint(0,t)}
};
// One prop, two owners. The first bounce stays on the V1 arc.
function pickup(f){
  if(f<=205)return loosePen(f);
  let start=loosePen(205),[x,y,a]=track(f,[
    [205,...start.base,start.a],[208,852,855,180],[209,855,854,183],
    [212,889,835,217],[215,909,771,286],[218,895,717,365],
    [220,920,737,387],[221,925.6,740.06,389]]);
  if(f>=221&&f<=240){
    let ang=track(f,[[221,389],[227,375],[233,352],[240,328]])[0];
    return pencil(repair(f).point,ang,LEN)
  }
  return pencil([x,y],a);
}
function rescuePencil(f){
  if(f<=240)return pickup(f);
  if(f>=270)return null;
  const base=grip(pickup(240),62);
  let [x,y,a]=track(Math.min(f,260),[
    [240,...base,328],[243,1055,452,372],[246,1017,588,415],
    [249,906,654,445],[252,767,649,468],[255,685,599,487],
    [258,681,543,504],[260,718,547,515]]);
  let pen=pencil([x,y],a,62);
  if(f<=260)return pen;
  let t=ramp(f,260,266),angle=mix(a,533,t),cx=pen.middle[0]+35*t;
  let cy=pen.middle[1]-25*t+(G-penBottom(533)-pen.middle[1]+25)*t*t;
  if(f>266){
    angle=mix(533,540,ease(f,266,269));cx+=5*(f-266);cy=G-penBottom(angle);
  }
  return pencil([cx,cy],angle,LEN/2);
}
function walkingFoot(f,p,x,start,end,lift=66){
  let t=ramp(f,start,end);
  return [mix(p[0],x,smooth(t)),p[1]-lift*Math.sin(Math.PI*t)];
}
function recover(f,pen){
  const p=frozen;
  let [bx,by,nx,ny,hx,hy]=track(f,[
    [195,...p.B,...p.N,...p.H],[198,271,730,444,625,482,551],
    [201,296,729,472,627,521,563],[204,340,746,524,686,592,651],
    [206,388,740,564,678,629,639],[209,436,740,617,673,665,611],
    [212,491,720,668,627,683,550],[215,578,679,747,575,748,495],
    [218,619,708,796,628,838,562],[221,649,750,829,652,891,601],
    [226,666,718,814,570,838,493],[231,665,662,800,495,802,417],
    [236,651,627,811,447,792,370],[240,646,602,831,405,814,329]]);
  let B=[bx,by],N=[nx,ny],H=[hx,hy];
  let W=f>=205?grip(pen,139):track(f,[[195,...p.W],[200,...p.W],[203,620,835],[205,...grip(loosePen(205),139)]]);
  let P=f>=209?grip(pen,62):track(f,[[195,...p.P],[200,308,675],[203,446,728],[206,635,767],[209,...grip(pickup(209),62)]]);
  let E=lerp(p.E,joint(N,P,122,1),ease(f,199,207));
  let U=lerp(p.U,joint(N,W,128,-1),ease(f,195,205));
  U=lerp(U,joint(N,W,133,1),ease(f,210,215));
  E=lerp(E,lerp(N,P,.53),.82*ease(f,210,217));
  E=lerp(E,track(f,[[217,803,657],[221,870,751],[228,869,600],[233,880,458],[240,903,348]]),ease(f,216,220));
  U=lerp(U,track(f,[[217,878,665],[221,934,756],[228,963,644],[233,955,503],[240,955,375]]),ease(f,216,220));
  let A=walkingFoot(f,p.A,430,202,211);
  let F=walkingFoot(f,p.F,775,211,220,89);
  let KE=track(f,[[195,...p.KE],[202,338,790],[207,401,802],[211,479,791],[216,527,756],[221,546,805],[231,549,766],[240,535,728]]);
  let KF=track(f,[[195,...p.KF],[201,447,714],[205,497,769],[210,560,781],[214,656,714],[220,784,689],[228,810,693],[235,809,647],[240,818,611]]);
  // Fixed-length forearms on the second pass, including both corners.
  E=lerp(E,joint(N,P,97,-1),ease(f,217,221));
  U=lerp(U,joint(N,W,136,1),ease(f,216,221));
  return limbs(N,H,B,KE,A,KF,F,E,P,U,W,17*Math.sin(Math.PI*ramp(f,202,211)),-9*Math.sin(Math.PI*ramp(f,211,220)),.84);
}


// A single physical contact drives both wrists, before and after the cut.
function handLock(f){
  return f<270?track(f,[[255,1106,534],[257,1107,550],[260,1163,517],[263,1240,471],
    [266,1331,448],[269,1400,515]]):
    track(f,[[270,960,515],[273,984,578],[275,987,557],[279,974,525],[285,968,524]]);
}
const follow=f=>f<270?440*ease(f,256,269):0;
function rescueShadow(f,pen){
  const r=recover(240,pickup(240));
  let [bx,by,nx,ny,hx,hy]=track(f,[
    [240,...r.B,...r.N,...r.H],[243,696,619,848,462,844,381],
    [246,745,624,851,457,866,378],[249,760,630,841,443,864,367],
    [252,763,646,853,465,885,392],[255,775,669,887,496,905,416],
    [258,763,683,892,515,934,445],[261,814,663,929,494,974,426],
    [264,917,587,1048,437,1085,366],[267,1067,558,1166,405,1180,326],
    [269,1179,614,1213,432,1209,351]]);
  let B=[bx,by],N=[nx,ny],H=[hx,hy];
  let W=f>=255?handLock(f):track(f,[[240,...r.W],[243,1038,334],[246,1055,440],
    [249,1058,506],[251,1030,541],[253,997,558],[254,1038,550],[255,1106,534]]);
  let P=f<=260?grip(pen,62):track(f,[[260,...grip(rescuePencil(260),62)],
    [263,809,525],[266,930,504],[269,1080,606]]);
  let E=joint(N,P,122,1);
  E=lerp(track(f,[[240,...r.E],[243,961,513],[246,921,563],[249,820,560],[252,752,519],
    [255,772,492],[260,824,448]]),E,ease(f,255,264));
  let U=lerp(r.U,joint(N,W,121,1),ease(f,240,245));
  U=lerp(U,lerp(N,W,.5),.96*ease(f,256,261)*(1-ease(f,265,270)));
  let A=walkingFoot(f,r.A,617,240,249,71),F=walkingFoot(f,r.F,894,249,255,47);
  if(f>255)A=track(f,[[255,617,856.56],[258,681,781],[261,763,765],[264,852,674],[267,931,664],[269,1018,726]]);
  if(f>261)F=track(f,[[261,894,856.56],[263,933,795],[266,1119,746],[269,1252,798]]);
  let KE=track(f,[[240,...r.KE],[244,581,738],[250,691,742],[255,695,767],[258,707,726],[261,796,750],[264,870,687],[267,994,677],[269,1113,711]]);
  let KF=track(f,[[240,...r.KF],[244,851,701],[250,881,742],[255,906,718],[259,914,695],[262,963,691],[265,1087,606],[269,1290,674]]);
  let ta=track(f,[[240,0],[245,17],[249,0],[255,0],[260,28],[265,76],[269,43]])[0];
  let tf=-14*Math.sin(Math.PI*ramp(f,249,255))-12*Math.sin(Math.PI*ramp(f,261,269));
  return limbs(N,H,B,KE,A,KF,F,E,P,U,W,ta,tf,.84);
}
function returns(f){
  let [bx,by,nx,ny,hx,hy]=track(f,[
    [246,1893,647,1940,452,1904,369],[248,1660,647,1587,466,1553,382],
    [251,1522,640,1393,452,1355,369],[255,1473,641,1341,477,1300,395],
    [257,1468,661,1334,492,1294,410],[261,1484,632,1402,442,1368,355],
    [265,1510,615,1496,394,1471,306],[269,1551,637,1584,414,1551,331]]);
  let N=[nx,ny],B=[bx,by],H=[hx,hy];
  let W=f>=255?handLock(f):track(f,[[246,1798,584],[249,1373,570],[251,1233,520],
    [253,1191,511],[254,1165,519],[255,1106,534]]);
  let U=joint(N,W,139,-1);
  U=lerp(U,lerp(N,W,.48),.27+.68*ease(f,255,261)*(1-ease(f,262,269)));
  let P=track(f,[[246,2086,566],[251,1591,515],[255,1551,570],[259,1582,591],
    [264,1603,594],[269,1671,637]]);
  let E=joint(N,P,134,-1);
  E=lerp(E,lerp(N,P,.51),ease(f,257,268));
  let A=walkingFoot(f,[1571,854],1603,259,264,51),F=walkingFoot(f,[1354,854],1478,264,269,64);
  A[0]+=191*(1-ease(f,246,251));F[0]+=406*(1-ease(f,246,252));F[1]-=60*Math.sin(Math.PI*ramp(f,246,252));
  let KE=joint(B,A,170,-.29),KF=joint(B,F,175,.7);
  return limbs(N,H,B,KE,A,KF,F,E,P,U,W,0,0,1);
}
function together(f,sh){
  let W=handLock(f),s=sh?.84:1;
  let [bx,by,nx,ny,hx,hy]=track(f,sh?
    [[270,739,614,773,432,769,351],[272,774,666,813,488,828,408],[274,772,707,833,533,858,459],
     [276,759,659,781,469,784,391],[279,746,621,748,424,744,343],[283,747,628,752,430,752,350],
     [287,747,628,755,433,763,355],[290,747,628,766,444,790,370],
     [294,747,628,757,432,771,355]]:
    [[270,1111,637,1144,414,1111,331],[273,1174,673,1133,452,1095,371],
     [276,1196,609,1161,382,1142,290],[279,1200,577,1179,346,1176,254],
     [282,1201,579,1176,356,1154,268],[285,1201,579,1172,361,1130,280],
     [289,1201,579,1176,353,1143,268]]);
  let B=[bx,by],H=[hx,hy],N=[nx,ny];
  let P=track(f,sh?[[270,640,606],[273,622,639],[276,570,601],[281,642,624],[287,659,639],[293,648,638]]:
    [[270,1270,600],[273,1351,581],[277,1332,556],[284,1311,587],[289,1320,586]]);
  let E=lerp(lerp(N,P,.48),joint(N,P,145*s,sh?1:-1),.36);
  let U=lerp(lerp(N,W,.48),joint(N,W,150*s,sh?1:-1),.45);
  let A=sh?track(f,[[270,578,726],[272,621,850],[274,626,916.56]]):[1304,914];
  let F=sh?track(f,[[270,812,798],[272,858,916.56]]):[1070,914];
  let KE=joint(B,A,181*s,sh?-.8:.6),KF=joint(B,F,181*s,sh?-1:.67);
  KE=lerp(KE,lerp(B,A,.52),ease(f,274,279)*.75);
  KF=lerp(KF,lerp(B,F,.50),ease(f,274,279)*.82);
  return limbs(N,H,B,KE,A,KF,F,E,P,U,W,sh?43*(1-ease(f,270,274)):0,0,s);
}
function frameState(n){
  let f=clamp(Math.round(n),0,299);
  let h=f<60?home(f):f<165?drafting(f):f<=189?leap(f):null;
  let hero=h?.pose??(f<246?null:f<270?returns(f):together(f,false));
  let pen=f<174?pencil(h.pose.P,h.a,70):f<=195?loosePen(f):rescuePencil(f);
  let shadow=f<60?h.shadow:f<=164?shadowOf(hero):f<=195?frozen:f<=240?recover(f,pen):
    f<270?rescueShadow(f,pen):together(f,true);
  return {f,hero,shadow,pen,travel:travel(f),ink:f>=60&&f<=119?writing(f):f>=221&&f<=240?repair(f):null};
}
