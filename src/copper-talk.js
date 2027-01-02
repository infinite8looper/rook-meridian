'use strict';
// Conversations at the window table in the Copper Reach canteen. Rook and Kade
// keep the seats they were solved for in the Hearth booth, since both rooms
// share its coordinates. The broadcast plays on the wall to Kade's left.
const copperTalk=(()=>{
 const {smooth,swell,glance,mix,speech,step,model,paintings}=windowBooth.acting,{seats}=windowBooth;
 const names={'Elias Rook':'rook',Kade:'kade'},ankle=.115,contact=.9785,{top}=canteenTable;
 const marks={rook:[-14.12,1.235,20.64],kade:[-14.10,1.23,19.82],tv:canteenScreen.at,map:[-14.62,.79,20.12],receiver:[-14.43,.80,20.21],mug:[-14.66,.86,21.02],
  case:[-14.66,.90,19.49],room:[-17.8,1.45,20.9],away:[-17.2,1.0,22.6],door:[-18.4,1.5,17.6],table:[-14.50,.79,20.45]};
 const cues={},[docket,authority,building,wire,silas,write,willard]=ClassicStory[2].scenes.map(scene=>scene.line);
 // Some of these are stored with their speaker.
 const [silence,saved,answer,landed,tally,protect,kept,sign,manifest,decline,reoffer]=[witnessReport.silence,witnessReport.saved,witnessReport.answer,
  willowVoices.landed,willowVoices.tally,willowVoices.protect,willowVoices.kept,canteenTalk.sign,canteenTalk.manifest,canteenTalk.decline,canteenTalk.reoffer].map(row=>Array.isArray(row)?row[1]:row);
 // A glance is [second, place]. The other rows rise and fall over four times
 // and end with their strength, on the words of each recording.
 Object.assign(cues,{
  [docket]:{shot:[['pair',0],['kade',4.5]],look:{kade:[[0,'map'],[.35,'rook'],[2.3,'case'],[3.0,'rook'],[5.5,'case'],[6.3,'rook'],[9.2,'door'],[10.0,'rook']],rook:[[0,'kade'],[5.9,'case'],[6.8,'kade']]},
   nod:{kade:[[.1,.4,.6,1.0,-.045],[2.1,2.4,2.6,3.0,-.05],[5.2,5.5,5.7,6.2,-.05],[6.9,7.2,7.5,8.0,-.055],[9.1,9.4,9.6,10.1,.045]],rook:[[3.0,3.3,3.5,4.0,-.045]]},
   brow:{kade:[[2.0,2.4,3.0,3.8,.4],[6.6,7.1,9.6,10.6,-.6]],rook:[[4.8,5.3,6.6,7.4,.5],[7.0,7.6,10,12,-.4]]},lean:{kade:[[6.5,7.2,10,11.5,-.040]]},hand:{kade:[[4.7,5.0,5.4,5.9,.030],[8.6,8.9,9.3,9.9,.034]]}},
  [authority]:{shot:'rook',look:{rook:[[0,'kade']],kade:[[0,'rook']]},nod:{rook:[[.8,1.1,1.3,1.8,-.05]]},brow:{rook:[[.3,.7,1.8,2.8,-.55]],kade:[[1.2,1.8,3,4,-.3]]},lean:{rook:[[.1,.7,2.6,3.6,-.035]]}},
  [building]:{shot:'kade',look:{kade:[[0,'table'],[.25,'rook'],[.95,'door'],[1.55,'rook'],[4.9,'case'],[5.6,'rook']],rook:[[0,'kade'],[1.2,'door'],[2.0,'kade']]},
   nod:{kade:[[.5,.8,1.0,1.4,-.05],[1.8,2.1,2.4,2.8,-.045],[3.7,4.0,4.3,4.8,-.05],[5.9,6.2,6.5,7.1,-.055]],rook:[[6.2,6.5,6.7,7.2,-.045]]},brow:{kade:[[.1,.5,1.4,2.0,-.6],[3.2,3.7,4.7,5.4,.45]],rook:[[.6,1.0,2.4,3.4,.55]]},
   smile:{kade:[[5.9,6.5,7.6,9,.35]]},hand:{kade:[[2.2,2.5,2.8,3.3,.032],[4.3,4.6,5.0,5.5,.026]]}},
  [wire]:{shot:[['wire',0],['screen',3.75],['rook',8.62]],look:{rook:[[0,'tv']],kade:[[0,'tv'],[9.0,'rook']]},
   nod:{rook:[[8.9,9.2,9.5,10.0,.055]],kade:[[2.5,2.8,3.0,3.5,.03]]},brow:{rook:[[2.2,2.7,8.4,8.6,-.4],[8.7,8.95,11,13,.95]],kade:[[1.0,1.6,9,11,-.6]]},lean:{rook:[[8.7,9.2,12,14,-.06]]}},
  [silas]:{shot:[['rook',0],['pair',4.05]],look:{rook:[[0,'tv'],[1.45,'kade'],[2.75,'away'],[3.6,'kade'],[4.7,'table'],[5.5,'tv'],[6.3,'kade']],kade:[[0,'tv'],[.8,'rook'],[5.9,'tv'],[6.8,'rook']]},
   nod:{rook:[[.2,.45,.65,1.1,.055],[1.7,1.95,2.2,2.6,-.05],[4.3,4.6,4.9,5.3,-.05],[5.8,6.1,6.3,6.8,-.045]],kade:[[3.0,3.3,3.5,4.0,-.04]]},brow:{rook:[[-.5,-.2,1.2,1.8,.95],[2.4,2.9,5.2,5.7,.35],[5.6,5.9,7,8.4,-.75]],kade:[[1.4,1.9,4,5,.6],[4.6,5.1,7,8.4,-.5]]},lean:{rook:[[1.3,1.9,4.0,4.8,-.05]]}},
  [write]:{shot:'kade',look:{kade:[[0,'rook'],[.85,'receiver'],[1.5,'rook'],[3.3,'tv'],[4.05,'rook'],[5.1,'map'],[5.7,'rook']],rook:[[0,'kade'],[1.1,'receiver'],[1.9,'kade'],[3.7,'tv'],[4.5,'kade']]},
   nod:{kade:[[.05,.3,.5,.9,.05],[.8,1.1,1.3,1.7,-.055],[1.6,1.9,2.2,2.7,-.045],[3.6,3.9,4.1,4.6,-.05],[4.8,5.1,5.4,5.9,-.05]],rook:[[2.6,2.9,3.1,3.6,-.05]]},brow:{kade:[[0,.2,.7,1.1,.8],[3.0,3.4,4.6,5.6,-.6]],rook:[[3.4,3.9,5.6,7,-.4]]},
   lean:{kade:[[.7,1.2,5.4,6.6,-.045]]},hand:{kade:[[.9,1.2,2.4,2.9,.034],[4.9,5.2,5.5,6.0,.024]]}},
  [willard]:{shot:[['kade',0],['pair',4.05]],look:{kade:[[0,'rook'],[1.95,'case'],[2.9,'rook']],rook:[[0,'kade'],[2.3,'case'],[3.2,'kade']]},
   nod:{kade:[[.9,1.2,1.4,1.8,-.045],[2.9,3.15,3.4,3.9,-.06],[5.6,5.9,6.1,6.6,-.05]],rook:[[5.9,6.25,6.5,7.1,-.055]]},brow:{kade:[[2.8,3.2,3.8,4.4,.6],[4.3,4.7,6.2,7.4,.35]],rook:[[4.4,4.9,6.4,7.6,.3]]},smile:{kade:[[4.1,4.8,6.6,8.2,.32]]},hand:{kade:[[1.7,2.0,2.5,3.0,.036]]}},
  [silence]:{shot:'rook',look:{rook:[[0,'receiver'],[.25,'kade'],[2.45,'away'],[4.05,'kade'],[7.6,'receiver'],[8.4,'kade']],kade:[[0,'rook'],[7.75,'receiver'],[8.75,'rook']]},
   nod:{rook:[[.2,.5,.7,1.1,-.045],[2.95,3.25,3.45,3.95,-.045],[4.15,4.4,4.65,5.15,.05],[5.85,6.15,6.35,6.85,-.045],[7.95,8.25,8.45,8.95,-.05]],kade:[[8.85,9.15,9.35,9.85,-.045]]},brow:{rook:[[.1,.7,3.4,3.9,-.35],[3.95,4.35,5.5,6.5,-.8]],kade:[[4.1,4.6,6.9,8.5,-.6]]},lean:{rook:[[7.4,8.0,9.2,10.2,-.045]]}},
  [saved]:{shot:[['rook',0],['pair',4.95]],look:{rook:[[0,'receiver'],[.45,'kade'],[3.5,'map'],[4.4,'kade'],[6.5,'door'],[7.2,'kade']],kade:[[0,'rook'],[6.9,'door'],[7.7,'rook']]},
   nod:{rook:[[.8,1.1,1.3,1.8,-.045],[2.0,2.3,2.5,3.0,-.045],[4.0,4.3,4.5,5.0,-.05],[5.4,5.7,5.9,6.4,-.045],[7.0,7.3,7.6,8.1,-.055]],kade:[[4.4,4.7,4.9,5.4,-.045]]},brow:{rook:[[1.6,2.0,2.8,3.4,.4],[4.9,5.4,7.8,9,-.6]],kade:[[2.0,2.5,3.6,4.4,.55],[6.4,6.9,8.4,10,-.45]]},lean:{rook:[[4.9,5.5,8.2,9.6,-.05]]}},
  [landed]:{shot:'rook',look:{rook:[[0,'kade'],[2.6,'mug'],[3.7,'kade'],[4.8,'map'],[5.6,'kade']],kade:[[0,'rook']]},
   nod:{rook:[[.8,1.1,1.4,1.9,-.05],[2.9,3.2,3.4,3.9,-.04],[5.9,6.2,6.4,6.9,-.05],[7.3,7.55,7.8,8.3,.045]],kade:[[1.6,1.9,2.1,2.6,-.05]]},smile:{rook:[[.8,1.5,3.6,4.8,.5]],kade:[[1.4,2.1,3.8,5,.45]]},brow:{rook:[[.8,1.2,2.0,2.8,.5],[5.9,6.3,7.2,7.6,-.3],[7.2,7.5,8.4,10,.7]],kade:[[1.3,1.7,2.6,3.6,.55]]}},
  [tally]:{shot:'rook',look:{rook:[[0,'mug'],[.45,'kade'],[4.2,'away'],[4.9,'kade']],kade:[[0,'rook']]},nod:{rook:[[.8,1.1,1.3,1.8,-.045],[2.1,2.4,2.7,3.2,-.05],[3.6,3.9,4.1,4.6,-.05],[5.5,5.8,6.1,6.6,-.045]],kade:[[2.9,3.2,3.4,3.9,-.05]]},
   brow:{rook:[[1.9,2.3,3.4,4.2,.7]],kade:[[2.4,2.9,4.6,6,.65]]},smile:{rook:[[3.5,4.1,5.2,6.4,.3]]}},
  [protect]:{shot:'kade',look:{kade:[[0,'rook'],[.5,'table'],[1.4,'rook'],[1.95,'receiver'],[2.7,'rook']],rook:[[0,'kade'],[2.3,'receiver'],[3.3,'kade']]},nod:{kade:[[.2,.5,.7,1.1,-.045],[1.5,1.8,2.1,2.6,-.055],[3.1,3.4,3.7,4.3,-.05]],rook:[[4.0,4.3,4.5,5.0,-.05]]},
   brow:{kade:[[0,.3,1.2,1.8,-.45],[2.6,3.0,4.4,5.6,.35]]},hand:{kade:[[1.6,1.9,2.3,2.8,.034]]},lean:{kade:[[1.4,2.0,4.4,5.6,-.040]]}},
  [kept]:{shot:'kade',look:{kade:[[0,'receiver'],[.35,'rook'],[4.4,'map'],[5.1,'rook']],rook:[[0,'kade'],[1.0,'mug'],[2.0,'kade']]},nod:{kade:[[.2,.5,.7,1.1,-.045],[1.4,1.7,1.9,2.3,-.06],[3.6,3.9,4.1,4.6,-.05]],rook:[[4.6,4.9,5.1,5.7,-.05]]},
   brow:{kade:[[.1,.5,1.3,1.8,.35]],rook:[[.6,1.0,2.0,3.0,.4]]},smile:{kade:[[1.3,1.9,3.2,4.4,.3]]},hand:{kade:[[3.6,3.9,4.2,4.8,.026]]}},
  [answer]:{shot:'kade',look:{kade:[[0,'receiver'],[.9,'rook']],rook:[[0,'receiver'],[1.5,'kade']]},nod:{kade:[[4.0,4.3,4.6,5.1,.05]]},brow:{kade:[[3.8,4.3,5.6,7,-.45]]}},
  [sign]:{shot:'rook',look:{rook:[[0,'kade'],[1.7,'map'],[2.9,'kade'],[4.5,'away'],[5.0,'kade']],kade:[[0,'rook'],[1.9,'map'],[3.1,'rook']]},nod:{rook:[[.4,.65,.9,1.3,-.06],[1.5,1.8,2.1,2.6,-.045],[3.3,3.6,3.9,4.4,-.045],[4.7,5.0,5.2,5.8,-.05]],kade:[[.9,1.2,1.4,1.9,-.05]]},
   brow:{rook:[[3.0,3.4,4.6,5.8,-.4]],kade:[[.6,1.0,2.0,3,.4]]},smile:{kade:[[.9,1.5,3.0,4.4,.42]],rook:[[0,.3,1.0,1.8,.2]]}},
  [manifest]:{shot:[['kade',0],['pair',6.35]],look:{kade:[[0,'map'],[.3,'rook'],[1.9,'map'],[2.6,'rook'],[6.5,'tv'],[7.45,'door'],[8.0,'tv']],rook:[[0,'kade'],[1.0,'map'],[2.9,'kade'],[7.1,'tv']]},
   nod:{kade:[[.4,.7,.9,1.3,-.045],[2.2,2.5,2.7,3.1,-.045],[4.3,4.6,4.8,5.3,-.05],[7.4,7.65,7.9,8.4,.05]],rook:[[5.4,5.7,5.9,6.4,-.045]]},brow:{kade:[[3.8,4.2,5.2,6.0,.35],[6.4,6.7,9,11,-.8]],rook:[[7.0,7.4,9,11,.6]]},hand:{kade:[[1.0,1.3,1.6,2.1,.03],[2.4,2.7,3.0,3.5,.03]]},lean:{kade:[[6.4,6.8,10,12,.035]]}},
  [decline]:{shot:'kade',look:{kade:[[0,'rook'],[.8,'map'],[1.7,'rook'],[3.8,'table'],[4.4,'rook']],rook:[[0,'kade'],[1.1,'map'],[2.2,'kade']]},nod:{kade:[[.5,.8,1.1,1.5,-.045],[3.3,3.6,3.9,4.4,-.055],[4.8,5.1,5.4,5.9,.04]],rook:[[4.4,4.7,4.9,5.4,-.05]]},
   brow:{kade:[[.1,.5,1.6,2.2,-.3],[4.2,4.7,5.8,7,.4]]},hand:{kade:[[.7,1.0,1.5,2.0,.034],[3.7,4.0,4.3,4.8,.028]]}},
  [reoffer]:{shot:[['kade',0],['pair',5.95]],look:{kade:[[0,'rook'],[2.2,'map'],[2.9,'rook'],[4.8,'map'],[5.8,'rook']],rook:[[0,'kade'],[5.1,'map'],[6.2,'kade']]},nod:{kade:[[.6,.9,1.1,1.6,-.045],[2.5,2.8,3.1,3.6,-.05],[4.4,4.7,5.0,5.5,-.045],[6.4,6.65,6.8,7.3,.05]],rook:[[6.8,7.1,7.3,7.9,-.05]]},
   brow:{kade:[[3.8,4.2,5.4,6.2,.35],[6.2,6.5,7.4,9,.75]],rook:[[4.6,5.1,6.6,8,.35]]},smile:{kade:[[5.9,6.5,7.6,9.4,.42]]},hand:{kade:[[2.4,2.7,3.0,3.5,.03],[4.7,5.0,5.4,5.9,.03]]}}
 });
 // The contract lies open between them. Nobody hurries the pilot.
 const waiting={shot:'pair',look:{kade:[[0,'rook'],[1.6,'map'],[2.6,'rook']],rook:[[0,'map'],[1.9,'kade'],[4.4,'map']]},brow:{kade:[[.4,1.0,6,8,.3]]}};
 const shots={
  pair:{eye:[-16.30,1.245,20.10],aim:[-13.74,.965,20.03],fov:.50},
  rook:{eye:[-15.52,1.255,20.06],aim:[-13.74,1.035,20.50],fov:.54},
  kade:{eye:[-15.60,1.255,20.52],aim:[-13.84,1.005,19.72],fov:.54},
  wire:{eye:[-14.62,1.46,22.30],aim:[-14.80,1.64,17.6],fov:.52},
  screen:{eye:[-15.36,1.62,18.35],aim:[-15.62,1.98,15.3],fov:.42}
 };
 const facing=(role,name)=>{
  const {chest,head}=seats[role],partner=role==='rook'?'kade':'rook';
  const ray=at=>{const d=V.sub(marks[at]||at,marks[role]);return [Math.atan2(d[0],d[2]),Math.atan2(d[1],Math.hypot(d[0],d[2]))]};
  // Kade's high collar folds past about forty degrees, so her eyes do the rest.
  const home=ray(partner),next=ray(name),turn=a=>clamp(normAngle(a-chest[0]),-1.28,1.28)*(role==='kade'?.50:.62);
  return [head[0]+turn(next[0])-turn(home[0]),head[1]+clamp(.55*(next[1]-home[1]),-.21,.16),head[2]];
 };
 function reactions(view){
  const cue=cues[view.line]||waiting,t=view.lineAge,rows=(name,role)=>swell(cue[name]?.[role],t),people={};
  for(const role of ['rook','kade'])people[role]={look:glance(cue.look[role],t,name=>marks[name],0,.15),head:glance(cue.look[role],t,name=>facing(role,name),.05,.58),
   nod:rows('nod',role),brow:rows('brow',role),smile:rows('smile',role),lean:rows('lean',role),hand:rows('hand',role)};
  return people;
 }
 function pilot(role,view,play){
  const seat=seats[role],{belt,chest,neck,phase}=seat,arms=seat.arms.map(arm=>({...arm,seat:seat.support||0})),t=view.clock;
  const breath=Math.sin(t*1.47+phase*9),drift=Math.sin(t*.61+phase*17),talking=names[view.speaker]===role,mouth=talking?speech(view):null;
  const a={role,fitted:model(role),feet:seat.feet,pos:[belt[0],top-contact+(seat.support||0),belt[2]],yaw:chest[0],restHands:true,bareHands:.86,grips:()=>[0,0,0],press:0,phase,
   marks:{belt:belt.slice(),chest:V.add(chest,[.008*drift,.0045*breath+play.lean,0]),neck,arms,
    head:V.add(play.head,[.011*Math.sin(t*.83+phase*23),.008*breath+play.nod+(mouth?.020*mouth.jaw:0),.010*Math.sin(t*.47+phase*31)+play.smile*.02])},
   look:play.look,brow:play.brow,smile:play.smile*(talking?.7:1),jaw:0};
  if(role==='kade')arms[0].lift=play.hand;
  if(mouth){a.speech=mouth;a.jaw=mouth.jaw}
  if(!arms[1].rest)arms[1].contactPad=a.fitted?.bones[1].w;a.pad=arms[1].wrist;
  return a;
 }
 // The shift at the other tables, bent over its supper.
 const company=[{role:'fitter',at:[-9.98,21.40],yaw:-3.05,phase:.37},{role:'clerk',at:[-9.18,20.46],yaw:-1.36,phase:.71},{role:'guard',at:[-11.08,23.30],yaw:1.50,phase:.19}];
 function diner({role,at:[x,z],yaw,phase},clock){
  const basis=V.basis(yaw),spot=q=>mountToWorld(q,[x,0,z],basis,1),turn=q=>worldWeaponAxis(q,basis),glancing=swell([[2,3.1,4.9,6.3,1]],(clock+phase*19)%13);
  const hand=side=>({wrist:spot([side*.135,.812,.335]),fingers:turn([-side*.62,.02,.78]),palm:turn([-side*.12,-1,0]),weight:1});
  return {role,phase,fitted:motorCast.standing(role),pos:[x,0,z],yaw,press:0,feet:[spot([-.13,ankle,.34]),spot([.12,ankle,.40])],hands:hand,
   marks:{belt:spot([0,.565,.02]),chest:[yaw+.03*Math.sin(clock*.3+phase*9),-.20+.006*Math.sin(clock*1.4+phase*7),0],neck:[0,0,0],arms:[-1,1].map(side=>({elbow:spot([side*.30,.80,.10])})),
    head:[yaw+.10*Math.sin(clock*.23+phase*11),-.34+.26*glancing+.02*Math.sin(clock*.8+phase*5),0]},look:spot([0,.8,.9]),brow:0,smile:0,jaw:0};
 }
 const shotFor=view=>{const {shot}=cues[view.line]||waiting;return typeof shot==='string'?shot:shot.findLast(([,at])=>view.lineAge>=at)[0]};
 function cameraFor(view,still,{eye,aim,fov}=shots[shotFor(view)]){
  const surface=renderer.canvas,aspect=surface?.clientWidth/Math.max(1,surface?.clientHeight)||16/9;
  const framing=Math.max(1,Math.min(1.46,1.6/aspect)),push=still?0:.045*(1-Math.exp(-view.lineAge/9));
  return Object.assign(lookAt(V.mix(eye,aim,push),aim,2*Math.atan(Math.tan(fov/2)*framing)),{closeupDetail:true});
 }
 function party(view,still=false){
  let play=reactions(view);
  if(view.from&&view.turnAge<.6)play=mix(view.from,play,smooth(view.turnAge,0,.6));
  view.play=play;
  return {cast:['rook','kade'].map(role=>pilot(role,view,play[role])),camera:cameraFor(view,still)};
 }
 // The insert of Kade's receiver covers the lines spoken into it.
 // The talking is painted, one picture to a feeling, and so is the pause over
 // the contract, which has no line. The broadcast stays in the live room
 // until the cut to Rook's face.
 const near=[[.98,.5,.2],[.91,.5,.08]],back=[[.91,.5,.08],[.97,.5,.2]],wide=[[1,.5,.5],[.95,.5,.4]];
 const canvases=paintings('copper',{
  [wire]:[[null,0],['rook-disbelief',8.62,[[1,.5,.5],[.98,.5,.2]]]],
  [docket]:[['pair',0,wide],['kade-bitter',5.82,near]],[authority]:[['rook-sharp',0,near]],[building]:[['kade-bitter',0,back]],
  [silas]:[['rook-disbelief',0,near],['pair',4.05,wide]],[write]:[['kade-urgent',0,near]],[willard]:[['kade-urgent',0,back],['pair',4.28,wide]],
  [silence]:[['rook-sharp',0,back]],[saved]:[['rook-shields',0,near],['pair',4.95,wide]],[landed]:[['rook-shields',0,near]],[tally]:[['rook-shields',0,near]],
  [protect]:[['kade-steady',0,near]],[kept]:[['kade-steady',0,near]],[answer]:[['kade-steady',0,near]],[sign]:[['rook-resolved',0,near]],
  [manifest]:[['kade-urgent',0,near],['pair',6.35,wide]],[decline]:[['kade-steady',0,near]],[reoffer]:[['kade-steady',0,near],['pair',5.95,wide]],null:[['pair',0,wide]]
 });
 function render(view,dt){
  step(view,dt);
  const picture=canvases.plate(view);if(picture)return canvases.render(picture,view);
  const stage=party(view,!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches),r=renderer;
  copperCanteen.render(stage.camera,view.clock,{bulletin:view.line===wire||view.after,tableSpots:()=>[[-14.24,20.44,.06,.06,.6],...copperCanteen.handSpots(stage.cast,view.clock)],dress(){
   boothPainting.mug(top-.780);
   for(const a of stage.cast){a.eye=stage.camera.eye;motorCast.draw(a,view.clock,r)}
   for(const who of company.slice(0,r.gl?3:2)){const a=diner(who,view.clock);if(a.fitted){a.eye=stage.camera.eye;motorCast.draw(a,view.clock,r)}}
  }});
 }
 const order=[docket,authority,building,wire,silas,write,willard];
 function open(speaker,line,previous){
  return {scene:copperTalk,speaker,line,lineAge:0,turnAge:0,clock:previous?.clock??0,from:previous?.play,after:order.indexOf(line)>3||line==null};
 }
 const crowd=company.map(({role})=>role);
 const preload=()=>{canvases.preload();hearthSeated.preload();motorCast.preload(crowd);copperCanteen.preload()};
 const ready=()=>hearthSeated.ready()&&crowd.every(role=>motorCast.has(role))&&copperCanteen.ready();
 return {open,party,render,plate:canvases.plate,pictures:canvases.art,preload,ready,cues,marks,shots,company,diner,facing,pilot,cameraFor,acted:line=>!!cues[line]};
})();
