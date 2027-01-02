'use strict';
// Orrel at the window booth, late on the evening of the last flight. He is
// off duty in a plain coat, in the seat Kade has left, with the lamp down.
const lastBooth=(()=>{
 const {acting,seats,marks}=windowBooth,{mix,smooth,swell,glance,facing,step,roles,reactions,actor}=acting,ankle=.115,table=.780;
 const cast=['rook','orrel'],lampAt=[-14.22,table,20.08];
 seats.orrel={phase:.44,belt:[-14.30,.64,19.66],chest:[-1.05,.20,-.09],head:[-.66,-.02,.20],neck:[0,0,0],
  arms:[{elbow:[-14.12,.78,19.22],wrist:[-14.47,.70,19.52],aim:-1.35,pitch:-.35,roll:.25,clavicle:[-.02,-.05]},
   {elbow:[-14.18,.80,19.95],wrist:[-14.36,.828,19.86],aim:-1.02,pitch:-.10,roll:-.10,clavicle:[.04,.05]}],
  feet:[[-14.72,ankle,19.44],[-14.70,ankle,19.78]]};
 roles.Orrel='orrel';
 marks.orrel=[-14.24,1.27,19.62];
 marks.card=[-14.365,.79,20.150];marks.coat=[-14.30,1.02,19.68];
 const {coat,recovery,terms,keep,later,replyKeep,replyLater}=Object.fromEntries(Object.entries(sphereTalk).map(([key,row])=>[key,row[1]])),always=[30,40];
 // Orrel moves once and slowly. Rook cannot settle: he glances about, shifts
 // his weight and drums on the table. Times follow the words in each take.
 const cues={
  [coat]:{look:{orrel:[[0,'rook']],rook:[[0,'window'],[.35,'orrel'],[1.05,'band'],[1.8,'orrel'],[3.35,'coat'],[4.7,'orrel']]},
   smile:{orrel:[[3.83,5.35,...always,.85]],rook:[[4.9,5.7,...always,.42]]},brow:{rook:[[3.2,3.7,...always,.35]],orrel:[[0,.6,...always,-.2]]},
   nod:{rook:[[5.1,5.4,5.6,6.1,-.04]]},shift:{rook:[[.3,1.0,...always,1]]},tap:{rook:[[1.95,2.75]]}},
  [recovery]:{look:{orrel:[[0,'rook'],[2.75,'window'],[4.75,'rook']],rook:[[0,'orrel'],[1.6,'band'],[2.7,'orrel'],[3.3,'window'],[4.35,'orrel'],[6.3,'table'],[7.0,'orrel']]},
   smile:{orrel:[[-3,-2,.1,1.7,.85]],rook:[[-3,-2,.1,.8,.42]]},brow:{orrel:[[.4,1.8,...always,-.35]],rook:[[.9,1.5,4.2,5.0,-.45],[6.3,6.9,...always,.4]]},
   nod:{rook:[[2.1,2.4,2.5,3.0,-.045],[7.2,7.5,7.6,8.1,-.04]],orrel:[[5.9,6.6,6.9,7.8,-.035]]},lean:{rook:[[4.5,5.3,...always,-.035]]},shift:{rook:[[-2,-1,3.1,3.9,1],[6.2,6.8,...always,-1]]},tap:{rook:[[3.45,4.2]]}},
  [terms]:{look:{orrel:[[0,'rook'],[4.1,'card'],[5.7,'rook']],rook:[[0,'orrel'],[1.0,'coat'],[2.3,'orrel'],[2.95,'card'],[5.9,'orrel'],[7.5,'card'],[8.5,'orrel']]},
   smile:{orrel:[[8.5,9.8,...always,.45]]},brow:{orrel:[[0,.6,...always,-.3]],rook:[[.9,1.3,2.4,3.0,.6],[4.5,5.2,7.2,8.0,-.5],[8.5,8.9,...always,.35]]},
   nod:{orrel:[[8.7,9.3,9.6,10.3,-.03]],rook:[[6.1,6.4,6.5,7.0,-.03]]},lean:{rook:[[-2,-1,.8,1.4,-.035],[1.0,1.5,2.6,3.4,.035],[3.6,4.4,...always,-.03]]},shift:{rook:[[-2,-1,.9,1.5,-1],[7.3,7.9,...always,1]]},tap:{rook:[[7.0,7.45]]}},
  [keep]:{look:{rook:[[0,'card'],[.55,'orrel'],[1.9,'band'],[2.55,'orrel'],[4.55,'card'],[6.25,'orrel']],orrel:[[0,'rook'],[5.15,'card'],[6.5,'rook']]},
   smile:{orrel:[[-3,-2,.2,1.4,.45],[6.7,8.0,...always,.55]]},brow:{rook:[[.4,1.0,4.6,5.4,-.45],[6.0,6.4,...always,.3]],orrel:[[0,1,5.6,6.6,-.3]]},
   nod:{rook:[[2.5,2.75,2.9,3.3,-.05],[3.6,3.85,4.0,4.4,-.045],[6.2,6.45,6.6,7.0,-.045]],orrel:[[4.0,4.7,5.0,5.9,-.04]]},lean:{rook:[[-2,-1,.4,1.1,-.03],[4.6,5.7,6.5,7.6,-.085]]},shift:{rook:[[-2,-1,1.3,2.0,1]]}},
  [later]:{look:{rook:[[0,'card'],[.8,'orrel'],[2.2,'bar'],[3.6,'orrel'],[4.45,'window'],[5.35,'orrel'],[6.45,'card'],[7.05,'orrel']],orrel:[[0,'rook'],[1.35,'card'],[3.1,'rook']]},
   smile:{rook:[[3.6,4.3,4.9,5.4,.3],[6.4,7.2,...always,.55]],orrel:[[-3,-2,.3,1.6,.45],[7.0,8.3,...always,.5]]},brow:{rook:[[.4,.8,1.3,2.0,-.25],[3.3,3.8,...always,.4]],orrel:[[0,1,3.4,4.4,-.25]]},
   nod:{rook:[[.7,.95,1.1,1.6,-.045],[2.2,2.5,3.0,3.5,.03],[7.0,7.3,7.4,7.9,-.045]]},lean:{rook:[[-2,-1,.3,1.0,-.03],[1.7,2.4,5.6,6.4,.03]]},shift:{rook:[[-2,-1,1.5,2.2,1],[4.3,4.9,...always,-1]]},tap:{rook:[[.85,1.25],[5.75,6.3]]}},
  [replyKeep]:{look:{orrel:[[0,'rook'],[1.35,'window'],[3.0,'rook']],rook:[[0,'orrel'],[1.7,'coat'],[2.6,'orrel'],[4.4,'band'],[5.2,'orrel']]},
   smile:{orrel:[[-3,-2,.2,1.6,.55],[4.55,5.8,...always,.75]],rook:[[4.9,5.7,...always,.5]]},brow:{orrel:[[.4,1.4,3.0,4.0,-.4]],rook:[[1.6,2.2,...always,.3]]},
   nod:{orrel:[[3.15,3.8,4.0,4.8,-.04]],rook:[[3.7,4.0,4.1,4.6,-.04],[5.5,5.8,5.9,6.4,-.04]]},shift:{rook:[[2.4,3.1,...always,-1]]}},
  [replyLater]:{look:{orrel:[[0,'rook'],[1.2,'card'],[2.7,'rook']],rook:[[0,'orrel'],[1.5,'card'],[2.5,'orrel'],[4.0,'bar'],[4.9,'orrel']]},
   smile:{orrel:[[-3,-2,.4,1.4,.5],[3.5,4.7,...always,.7]],rook:[[-3,-2,1.4,2.2,.55],[3.8,4.6,...always,.6]]},brow:{orrel:[[1.1,2.0,3.2,4.0,-.25]],rook:[[2.4,2.9,...always,.35]]},
   nod:{orrel:[[.05,.55,.8,1.5,-.045]],rook:[[2.9,3.2,3.3,3.8,-.045]]},shift:{rook:[[-2,-1,3.4,4.1,-1]]},tap:{rook:[[3.0,3.5]]}}
 };
 // The number is a brass card. Orrel takes it from inside his coat, lays it
 // down and leaves his fingers on it until he asks. Rook picks it up only if
 // the pilot keeps it. Each hand stops for a moment at every mark.
 const rest={orrel:mark(seats.orrel.arms[1]),rook:mark(seats.rook.arms[1])};
 function mark({wrist,aim,pitch,roll,elbow}){return {wrist,aim,pitch,roll,elbow}}
 const pocket={orrel:{wrist:[-14.275,.985,19.79],aim:-2.80,pitch:.10,roll:-1.20,elbow:[-14.02,.80,20.02]},
  rook:{wrist:[-14.265,.97,20.56],aim:-3.70,pitch:.10,roll:-1.20,elbow:[-14.30,.80,20.95]}};
 const grip={orrel:{wrist:[-14.280,.858,20.035],aim:-.72,pitch:-.12,roll:0,elbow:[-14.08,.86,20.00]},
  rook:{wrist:[-14.335,.868,20.278],aim:-2.80,pitch:-.12,roll:0,elbow:[-14.30,.86,20.75]}};
 const over=(hand,y,x=0,z=0)=>({...hand,wrist:V.add(hand.wrist,[x,y,z])});
 const laying=[[.55,rest.orrel],[2.0,pocket.orrel],[2.45,pocket.orrel],[3.75,over(grip.orrel,.085,.02,-.03)],[5.05,grip.orrel],[9.95,grip.orrel],[10.45,over(grip.orrel,.035,.02,-.03)],[11.65,rest.orrel]];
 const taking=[[0,rest.rook],[1.45,grip.rook],[1.75,grip.rook],[2.75,over(grip.rook,.10,.04,.12)],[3.75,pocket.rook],[4.1,pocket.rook],[5.3,rest.rook]];
 const inCoat=2.2,laid=5.05,freed=9.95,settled=11.65,lifted=1.6,stowed=3.9,away=5.3,reach=4.65,hurry=2.2;
 function handAt(rows,t){
  const i=rows.findIndex(([at])=>at>t);
  return i<0?rows.at(-1)[1]:i?mix(rows[i-1][1],rows[i][1],smooth(t,rows[i-1][0],rows[i][0])):rows[0][1];
 }
 // Seconds into each act. A line skipped early lets the hand finish first, and
 // a restored line opens with the card already where that answer left it.
 function acts(view){
  const {line,lineAge,turnAge}=view,{lay,take}=view.card,after=[keep,later,replyKeep,replyLater].includes(line);
  const wait=Math.max(0,(freed-lay)/hurry);
  return {lay:line===terms?Math.max(lay,lineAge):after?Math.min(settled,lay+hurry*turnAge):0,
   take:line===keep?Math.max(take,lineAge-Math.max(reach,wait+.2)):line===replyKeep?Math.min(away,take+1.5*Math.max(0,turnAge-wait)):0};
 }
 const flat=[[.25,0,-.968],[0,1,0],[.968,0,.25]].map(V.unit),place=[-14.365,table+.0072,20.150];
 // The card keeps its place in the fingers, so it leaves and reaches the
 // table at exactly the pose it has there.
 function carried(hand,held){
  const from=V.basis(held.aim,held.pitch,held.roll),to=V.basis(hand.aim,hand.pitch,hand.roll);
  const turn=q=>[0,1,2].map(k=>from.reduce((sum,axis,i)=>sum+V.dot(axis,q)*to[i][k],0));
  return {pos:V.add(hand.wrist,turn(V.sub(place,held.wrist))),axes:flat.map(turn)};
 }
 function cardAt(view){
  const {lay,take}=acts(view);
  if(lay<inCoat||take>stowed)return null;
  if(lay<laid)return carried(handAt(laying,lay),grip.orrel);
  return take>lifted?carried(handAt(taking,take),grip.rook):{pos:place,axes:flat};
 }
 // His left hand lies on his knee, just past the end of the table.
 const lap={wrist:[-14.47,.70,19.52],fingers:[-.86,-.42,.22],palm:[-.10,-1,.05]};
 // Two closer shots: his face as the smile arrives, and the card under his
 // hand while he asks. Everything else plays in the wide shot.
 const closer={[coat]:[3.45,'face'],[terms]:[8.0,'card']};
 function shotFor({line,lineAge}){const [from,name]=closer[line]||[];return lineAge>=from?name:'wide'}
 // The wide shot and the face zoom and pan inside the painting, from the
 // painter's own eye. The card is seen a little closer and from higher up.
 function cameraFor(view,still){
  const shot=shotFor(view);
  return Object.assign(shot==='wide'?wideShot(view,still):shot==='face'?faceShot(view,still):cardShot(view,still),{enclosedWorkroom:true,lateLamp:1,closeupDetail:true,surfacePan:.86,surfaceTilt:.42,
   workLamps:[[...upright(1590,400,-14.62),.55],[...eye,0],[...V.add(lampAt,[-.10,.40,0]),.86]]});
 }
 const aspect=()=>renderer.canvas?.clientWidth/Math.max(1,renderer.canvas?.clientHeight)||shape;
 const creep=(view,still,share)=>still?1:1-share*(1-Math.exp(-(view.lineAge-closer[view.line][0])/5));
 function faceShot(view,still){
  // A very wide window turns a little left, so its edge stays in the painting.
  const across=Math.min(.752,.98-.215*aspect()/shape);
  return lookAt(eye,V.add(eye,ray(W*across,H*.350)),2*Math.atan(k*.43*creep(view,still,.07)));
 }
 function cardShot(view,still){return lookAt([-15.55,1.36,20.12],[-14.36,.745,20.09],.36*creep(view,still,.06))}
 function wideShot(view,still){
  const wide=aspect();
  // Move in over the table as he lays the card down, and stay with it. This
  // also keeps it clear of the longer caption. A narrow view has no room to,
  // and a pilot who asks for less motion gets a cut between lines instead.
  const near=(still?+![coat,recovery].includes(view.line):smooth(acts(view).lay,2.6,6.2))*clamp((wide-1.34)/.2,0,1);
  const zoom=Math.min(.985,.985*shape/wide)*(still?1:1-.035*(1-Math.exp(-view.lineAge/9))*(1-near))*(1-.06*near);
  const aim=V.add(eye,ray(W*(.5+.5*(1-zoom*wide/shape)*(.62-.30*near)),H*(.5+.5*near*(1-zoom))));
  return lookAt(eye,aim,2*Math.atan(k*zoom));
 }
 function party(view,still=false){
  let play=reactions(view);
  const t0=view.lineAge,{look,shift,tap}=view.cue;
  // He turns his head at half anybody else's speed.
  play.orrel.head=glance(look.orrel,t0,spot=>facing('orrel',spot),.12,1.25);
  play.shift=swell(shift?.rook,t0);play.tap=swell((tap?.rook||[]).map(([a,b])=>[a,a+.12,b-.12,b,1]),t0);
  if(view.from&&view.turnAge<.6)play=mix(view.from,play,smooth(view.turnAge,0,.6));
  view.play=play;
  const people=cast.map(role=>actor(role,view,play[role]));
  people[1].hands=side=>side<0?lap:null;
  const {lay,take}=acts(view),[rook,orrel]=people;
  for(const [a,hand] of [[rook,handAt(taking,take)],[orrel,handAt(laying,lay)]]){Object.assign(a.marks.arms[1],hand);a.pad=hand.wrist}
  // Restless weight and drumming fingers. His hands and feet stay put.
  const sway=play.shift+.35*Math.sin(view.clock*.93)*Math.sin(view.clock*.37+1);
  rook.marks.chest=V.add(rook.marks.chest,[.035*sway,-.008*Math.abs(sway),.030*sway]);
  rook.marks.head=V.add(rook.marks.head,[.012*sway,0,-.045*sway]);
  rook.marks.arms[0].lift=play.tap*.011*Math.max(0,Math.sin(view.clock*13));
  // They smile with their mouths closed. A word parts the lips again.
  for(const a of people){const shut=1-smooth(a.jaw,.01,.07);a.speech={...a.speech,jaw:a.jaw,press:Math.max(a.speech?.press||0,.7*shut)}}
  return {cast:people,card:cardAt(view),shot:shotFor(view),camera:cameraFor(view,still)};
 }
 // The room is one painting, seen from the painter's eye. Its three panes are
 // cut out, so the port, the lit decks and the rain outside stay live.
 const art='art/hearth-booth-late.webp',W=1672,H=941,eye=[-16.14,1.22,20.16],fov=.52,k=Math.tan(fov/2),shape=W/H,wet='art/horizon-capital-rain.webp';
 const lens=lookAt(eye,V.add(eye,[1,-.0857,0]),fov),[right,up,ahead]=lens.basis;
 const ray=(x,y)=>V.add(ahead,V.add(V.mul(right,(2*x/W-1)*k*shape),V.mul(up,(1-2*y/H)*k)));
 const spot=q=>{const d=V.sub(q,eye),n=V.dot(d,ahead);return [.5+V.dot(d,right)/n/k/shape/2,.5-V.dot(d,up)/n/k/2]};
 // Where the painter's line of sight meets the table, or an upright plane.
 const onTable=(x,y)=>{const d=ray(x,y);return V.add(eye,V.mul(d,(table-eye[1])/d[1]))};
 const upright=(x,y,depth)=>{const d=ray(x,y);return V.add(eye,V.mul(d,(depth-eye[0])/d[0]))};
 const blank=()=>({p:[],n:[],c:[],e:[],uv:[],surfaceAtlas:art});
 function sheet(m,rows){
  for(let j=0;j+1<rows.length;j++)for(let i=0;i+1<rows[j].length;i++)for(const [a,b] of [[j,i],[j+1,i+1],[j,i+1],[j,i],[j+1,i],[j+1,i+1]]){
   const q=rows[a][b];m.p.push(...q);m.n.push(-1,0,0);m.c.push(1,1,1);m.e.push(0);m.uv.push(...spot(q));
  }
 }
 // Glass edges in the painting, from the top of the frame to the sill.
 const glass=[[[463,0],[452,45],[432,130],[410,230],[393,315],[381,371]],[[538,0],[525,45],[502,125],[477,225],[459,310],[448,374]],
  [[976,0],[966,45],[945,125],[920,225],[901,310],[887,374]],[[1029,0],[1015,45],[989,125],[962,225],[946,310],[932,377]],[[1307,0],[1298,45],[1277,125],[1254,225],[1236,310],[1222,377]]];
 const along=(line,t)=>{const y=t*line.at(-1)[1],i=Math.max(1,line.findIndex(q=>q[1]>=y)),a=line[i-1],b=line[i];return [a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]),y]};
 const far=-13.05,fill=(a,b,n)=>Array.from({length:n+1},(_,i)=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);
 // From above, the picture of the table behind the real one would show twice,
 // so the shot of the card leaves the seats behind it in the dark.
 function shell(dark){
  const m=blank(),put=rows=>sheet(m,rows.map(row=>row.map(([x,y])=>upright(x,y,far)))),steps=Array.from({length:21},(_,i)=>i/20);
  put(steps.map(t=>fill(along(glass[0],t),along(glass[1],t),3)));put(steps.map(t=>fill(along(glass[2],t),along(glass[3],t),3)));
  put(steps.map(t=>fill(along(glass[4],t),[W+60,377*t],12)));
  const sill=[...fill([-60,371],[381,371],10),...fill([381,371],[448,374],2).slice(1),...fill([448,374],[887,374],10).slice(1),...fill([887,374],[932,377],2).slice(1),...fill([932,377],[1222,377],8).slice(1),...fill([1222,377],[W+60,377],10).slice(1)];
  const from=m.uv.length;
  put(Array.from({length:19},(_,j)=>sill.map(([x,y])=>[x,y+(H+50-y)*j/18])));
  if(dark){m.uv.fill(-1,from);for(let i=from/2*3;i<m.c.length;i+=3){m.c[i]=.016;m.c[i+1]=.011;m.c[i+2]=.010}}
  return m;
 }
 // The painted table top lies at the height of the real one, so hands rest
 // on it and laps go under it. Its edge follows the painted rim.
 const rim=[[-60,787],[0,776],[60,752],[205,722],[415,690],[680,672],[940,681],[1150,705],[1306,744],[1369,779],[1380,800],[1364,826],[1254,873],[1045,920],[888,945],[500,960],[-60,960]];
 function top(){
  const m=blank(),middle=[640,800],n=26,edge=[];
  for(let i=0;i<rim.length;i++)edge.push(...fill(rim[i],rim[(i+1)%rim.length],6).slice(0,-1));
  edge.push(edge[0]);
  sheet(m,Array.from({length:n+1},(_,j)=>edge.map(q=>onTable(middle[0]+(q[0]-middle[0])*j/n,middle[1]+(q[1]-middle[1])*j/n))));
  // The moulded lip hangs below the near edge.
  const lip=rim.slice(7,15).flatMap((q,i,all)=>i+1<all.length?fill(q,all[i+1],6).slice(0,-1):[q]).map(q=>onTable(...q));
  sheet(m,[0,.5,1].map(t=>lip.map(q=>V.add(q,[0,-.045*t,0]))));
  return m;
 }
 // The painted lamp stands at its own depth, in front of both men.
 function lamp(){
  const m=blank(),x=906,rows=[[468,3],[472,10],[480,16],[492,18],[497,36],[508,58],[520,72],[534,80],[545,82],[549,80],[553,30],[566,17],[600,13],[654,13],[672,20],[684,38],[694,50],[704,55],[722,55],[732,50],[735,36]];
  sheet(m,rows.map(([y,half])=>fill([x-half,y],[x+half,y],4).map(([a,b])=>upright(a,b,lampAt[0]))));
  return m;
 }
 // The control tower: a stem, a glazed gallery and one red lamp.
 function tower(){
  const m={p:[],n:[],c:[],e:[]},ring=(y0,r0,y1,r1,tone,e)=>{for(let i=0;i<24;i++){
   const q=(j,y,r)=>[r*Math.cos(j*Math.PI/12),y,r*Math.sin(j*Math.PI/12)],a=q(i,y0,r0),b=q(i+1,y0,r0),c=q(i+1,y1,r1),d=q(i,y1,r1),n=V.unit([Math.cos((i+.5)*Math.PI/12),0,Math.sin((i+.5)*Math.PI/12)]);
   for(const p of [a,c,b,a,d,c]){m.p.push(...p);m.n.push(...n);m.c.push(...tone);m.e.push(e)}}};
  const iron=[.07,.10,.14];
  ring(0,3.4,46,2.6,iron,0);ring(46,2.6,50,7.4,iron,0);ring(50,7.4,51,7.6,[.62,.10,.06],.30);ring(51,7.2,54,7.2,[.17,.33,.52],.34);ring(54,7.6,55,7.4,iron,0);
  ring(55,5.6,57.4,5.6,[.17,.33,.52],.30);ring(57.4,5.9,59,3.0,iron,0);ring(59,.35,68,.2,iron,0);ring(68,.7,69.2,.7,[1,.10,.06],.8);
  return m;
 }
 // Two wet panes. Their haze keeps the lit decks softer than either face.
 function night(panes){
  const m={p:[],n:[],c:[],e:[]};
  for(const deep of panes)for(const [x,y] of [[-60,-20],[1330,-20],[1330,400],[-60,-20],[1330,400],[-60,400]]){m.p.push(...upright(x,y,far+deep));m.n.push(-1,0,0);m.c.push(.028,.050,.092);m.e.push(-2)}
  return m;
 }
 // Its worn face, lens and engraved corner were flattened from the painted
 // close-up and scaled to the size it has on the table.
 const number='art/hearth-number-card.webp',numberClose='art/hearth-number-card-close.webp';
 function brass(close){
  const m={p:[],n:[],c:[],e:[],uv:[],surfaceAtlas:close?numberClose:number},long=.112,deep=.063,thick=.0044,bend=.007;
  const at=(i,j)=>{const v=j/14,y=(v-.5)*deep,r=Math.max(0,Math.abs(y)-(deep/2-bend)),half=long/2-bend+Math.sqrt(bend*bend-r*r),x=(i/16-.5)*2*half;return [x,y]};
  const put=(q,n,tone,paint)=>{m.p.push(q[0],q[1],-q[2]);m.n.push(...n);m.c.push(...tone);m.e.push(0);m.uv.push(...(paint?[q[0]/long+.5,q[2]/deep+.5]:[-1,-1]))};
  for(let j=0;j<14;j++)for(let i=0;i<16;i++)for(const [k,l] of [[i,j],[i+1,j],[i+1,j+1],[i,j],[i+1,j+1],[i,j+1]]){const [x,y]=at(k,l);put([x,thick/2,y],[0,1,0],[1,1,1],true)}
  const ring=[...Array.from({length:17},(_,i)=>at(i,0)),...Array.from({length:14},(_,j)=>at(16,j+1)),...Array.from({length:16},(_,i)=>at(15-i,14)),...Array.from({length:14},(_,j)=>at(0,13-j))];
  for(let i=0;i+1<ring.length;i++){
   const p=ring[i],q=ring[i+1],n=V.unit([q[1]-p[1]||1e-6,0,q[0]-p[0]]),edge=[[1,[.96,.72,.38]],[.45,[.78,.52,.23]],[-1,[.16,.09,.04]]];
   // The lamp catches the worn upper edge. The side below it falls into shadow.
   for(let k=0;k<2;k++)for(const [r,l] of [[p,k],[q,k],[q,k+1],[p,k],[q,k+1],[p,k+1]])put([r[0],edge[l][0]*thick/2,r[1]],n,edge[l][1],false);
  }
  return m;
 }
 // The lamp stands behind the card, so its shadow falls toward the camera.
 function shade(){
  const m={p:[],n:[],c:[],e:[]};
  for(const [x,z] of [[-.054,-.030],[.057,-.030],[.057,.035],[-.054,-.030],[.057,.035],[-.054,.035]]){m.p.push(x-.002,0,-z);m.n.push(0,1,0);m.c.push(.055,.030,.018);m.e.push(0)}
  return m;
 }
 function dress(stage,view){
  const r=renderer,put=(name,make)=>r.mesh('Last booth '+name,make,[0,0,0],1,V.basis(),30);
  // The nearest raised deck runs away across the bay, with the tower behind it.
  hearthRain.draw(r,view.clock,true,false,[150.1,-3.3,78.7],1.437);
  r.mesh('Last booth port tower',tower,[318.9,-14,-29.5],1,V.basis(),17);
  // The software glass is thicker, so one pane of it is enough.
  r.mesh('Last booth night glass'+(r.gl?'':' thin'),()=>night(r.gl?[.09,.05]:[.05]),[0,0,0],1,V.basis(),25);
  put(stage.shot==='card'?'dark seats':'room',()=>shell(stage.shot==='card'));put('table',top);put('lamp',lamp);if(stage.shot!=='card')boothPainting.mug();
  if(stage.card)r.mesh('Last booth number'+(stage.shot==='card'?' close':''),()=>brass(stage.shot==='card'),stage.card.pos,1,stage.card.axes,30);
  if(stage.card?.axes===flat)r.mesh('Last booth number shadow',shade,V.add(place,[0,-.0045,0]),1,flat,30);
  for(const a of stage.cast){a.eye=stage.camera.eye;motorCast.draw(a,view.clock,r)}
 }
 // The talk is painted. The live booth below it opens the scene and stands in
 // for a painting that has not arrived.
 const near=[[.98,.5,.2],[.91,.5,.08]],back=[[.91,.5,.08],[.97,.5,.2]];
 const canvases=windowBooth.acting.paintings('last',{
  [coat]:[['orrel-easy',0,near]],[recovery]:[['orrel-grave',0,near]],[terms]:[['orrel-reaches',0,[[.92,.85,0],[.86,.9,0]]],['orrel-number',3.3,[[1,.5,0],[.96,.45,0]]]],[keep]:[['rook-terms',0,near],['rook-number',4.6,[[.95,.3,0],[.87,.3,0]]]],[later]:[['rook-tired',0,near]],
  [replyKeep]:[['orrel-respect',0,near]],[replyLater]:[['orrel-easy',0,back]]
 });
 function render(view,dt){
  step(view,dt);
  const picture=canvases.plate(view);if(picture)return canvases.render(picture,view);
  if(!ready())return renderer.storyFrame('art/hearth-last-booth.webp');
  const stage=party(view,!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches),r=renderer;
  r.fog=null;r.spaceDust=null;
  r.begin(stage.camera,wet,'#a5aeae',prefs.quality,null,{pos:[6000,10500,-4800],directional:true},1,null,view.clock);
  roomShader.around(r,'hearth',()=>dress(stage,view));r.finish(true);
 }
 function open(speaker,line,previous){
  const before=previous?.scene===lastBooth?previous:null,done=before?acts(before):{lay:settled,take:away};
  if(line===terms&&before?.line!==line)done.lay=0;
  if(line===keep&&before?.line!==line)done.take=0;
  return {scene:lastBooth,roles:cast,cue:cues[line],card:done,speaker,line,lineAge:0,turnAge:0,clock:previous?.clock??0,from:before?.play,reunion:true,company:false};
 }
 function preload(){canvases.preload();windowBooth.preload(false);storyCast.preload('orrel');for(const name of pictures)Art.cache(name)}
 const ready=()=>windowBooth.ready(false)&&storyCast.ready('orrel')&&pictures.every(name=>!!Art.image(name));
 const pictures=[art,wet,number,numberClose];
 return {open,party,render,plate:canvases.plate,pictures:canvases.art,preload,ready,cues,cast,lampAt,art,acts,shotFor,place};
})();
