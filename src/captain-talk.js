'use strict';
// Captain Strider's supper at the same canteen table, after the sun has gone.
// He takes the chair at the end, gets up to go, and leaves it empty for the
// last line. Rook and Kade keep their seats from the witness account.
const captainTalk=(()=>{
 const {smooth,swell,glance,mix,speech,step,paintings}=windowBooth.acting,{facing,pilot,cameraFor,company,diner}=copperTalk;
 const names={'Elias Rook':'rook',Kade:'kade',Strider:'strider'},ankle=.115,{top}=canteenTable;
 const seat={pos:[-14.40,0,18.93],yaw:.04},up={pos:[-14.96,0,18.74],yaw:.42};
 const marks={...copperTalk.marks,strider:[-14.40,1.34,19.10],risen:[-14.94,1.70,18.80],chair:[-14.40,.80,18.80],pin:[-14.56,.94,19.52],hands:[-14.44,.82,19.44],
  sheet:[-14.66,.79,20.22],glass:[-8.6,2.2,20.6],lens:[-15.70,1.34,20.90]};
 const cues={},said=row=>row[1],says=(row,cue)=>{cues[said(row)]=cue},{arrival,intro,correction,haven,teeth,brief,offer,freedom,duty,open:agreed,watch,depart,chart}=captainLines;
 const E=eyeletLines;
 // A glance is [second, place]. Every other row rises, holds and falls over
 // four times and ends with its strength.
 says(arrival,{shot:'arrival',alone:true,look:{kade:[[0,'lens'],[2.35,'mug'],[2.9,'lens']],strider:[[0,'kade'],[.7,'lens']]},nod:{kade:[[.1,.35,.5,.9,-.05],[2.4,2.65,2.8,3.3,-.045]],strider:[[1.5,1.8,2.0,2.6,-.05]]},smile:{kade:[[.1,.6,3.2,4.6,.45]]},brow:{kade:[[0,.2,.8,1.4,.5]]},hand:{kade:[[2.1,2.4,2.8,3.3,.030]]}});
 says(intro,{shot:[['three',0],['strider',5.45]],look:{kade:[[0,'rook'],[.85,'strider'],[2.1,'rook'],[3.0,'strider'],[4.2,'rook'],[5.4,'strider']],rook:[[0,'kade'],[.95,'strider'],[2.6,'kade'],[5.6,'strider']],strider:[[0,'kade'],[1.0,'rook'],[2.4,'kade'],[6.4,'rook']]},
  nod:{kade:[[.9,1.2,1.4,1.8,-.05],[3.2,3.5,3.8,4.3,-.045],[6.1,6.4,6.6,7.0,-.04]],rook:[[1.3,1.6,1.8,2.3,-.055]],strider:[[1.3,1.65,1.9,2.4,-.055]]},smile:{kade:[[3.4,4.2,6.6,8.4,.55]],strider:[[4.4,5.1,7.2,9,.42]],rook:[[5.2,5.9,7,8.6,.35]]},brow:{kade:[[4.2,4.6,5.2,5.8,.5]],strider:[[5.0,5.4,6.4,7.4,.45]]},hand:{kade:[[.8,1.1,1.6,2.2,.036]]}});
 says(correction,{shot:[['strider',0],['kade',3.55]],look:{strider:[[0,'hands'],[.3,'kade'],[1.6,'rook'],[3.4,'kade'],[5.5,'glass'],[6.2,'kade']],kade:[[0,'strider'],[4.4,'table'],[5.0,'strider']],rook:[[0,'strider'],[3.9,'kade']]},
  nod:{strider:[[.7,1.0,1.2,1.6,-.05],[2.2,2.5,2.8,3.3,-.045],[4.2,4.5,4.7,5.2,-.05]],kade:[[5.9,6.2,6.4,6.9,-.05]]},smile:{strider:[[.3,1.0,3.2,4.4,.35],[4.8,5.4,6.6,8,.42]],kade:[[3.4,4.0,6.4,7.8,.6]],rook:[[2.9,3.5,5.6,7,.4]]},brow:{strider:[[2.0,2.4,3.0,3.6,.55],[5.1,5.5,6.2,7,.5]],kade:[[.8,1.2,2.4,3.2,.4]]},raise:{strider:[[1.5,1.9,2.9,3.6,.7]]}});
 says(haven,{shot:[['strider',0],['rook',4.6],['strider',7.6]],look:{strider:[[0,'rook'],[3.6,'table'],[4.4,'rook'],[6.3,'hands'],[7.6,'rook'],[9.2,'hands'],[9.9,'rook']],rook:[[0,'strider'],[5.2,'sheet'],[6.6,'strider']],kade:[[0,'strider'],[1.5,'rook'],[3.0,'strider']]},
  nod:{strider:[[.8,1.1,1.4,1.9,-.045],[2.9,3.2,3.4,3.9,-.04],[8.7,9.0,9.3,9.8,.05]],rook:[[1.6,1.9,2.1,2.7,-.05]]},brow:{strider:[[2.4,2.9,6.8,7.4,.3],[7.9,8.4,9.8,11,-.5]],rook:[[4.7,5.3,8.6,10,-.55]],kade:[[7.9,8.5,10,11,-.45]]},raise:{strider:[[4.9,5.3,6.1,6.9,.8]]},lean:{strider:[[7.4,8.1,9.9,11,-.05]]}});
 says(teeth,{shot:[['rook',0],['three',4.05]],look:{rook:[[0,'sheet'],[.6,'strider'],[2.1,'table'],[3.4,'strider'],[4.8,'table'],[6.7,'strider']],strider:[[0,'rook']],kade:[[0,'rook'],[6.9,'strider'],[7.8,'rook']]},
  nod:{rook:[[.7,1.0,1.2,1.7,-.05],[2.8,3.1,3.3,3.8,-.045],[5.3,5.6,5.9,6.4,-.04],[7.1,7.4,7.6,8.1,-.05]],strider:[[3.2,3.6,3.9,4.5,-.05],[7.7,8.0,8.2,8.8,-.05]]},brow:{rook:[[1.9,2.4,7.4,9,-.45]],strider:[[4.4,5.0,7.8,9.4,-.35]],kade:[[4.6,5.2,7.6,9,-.45]]},lean:{rook:[[3.9,4.6,7.4,8.8,-.04]]}});
 says(brief,{shot:'kade',look:{kade:[[0,'strider'],[1.5,'rook'],[2.6,'strider'],[5.8,'sheet'],[6.5,'strider']],strider:[[0,'kade']],rook:[[0,'kade'],[3.0,'strider'],[4.4,'kade']]},nod:{kade:[[.2,.5,.7,1.1,-.05],[1.5,1.8,2.0,2.4,.045],[4.6,4.9,5.1,5.6,-.05],[6.0,6.3,6.6,7.1,.05]]},brow:{kade:[[.1,.6,2.8,3.4,-.6],[5.6,6.0,7.4,8.8,-.8]],strider:[[1.4,2.0,6.8,8.4,-.4]]},hand:{kade:[[.3,.6,1.1,1.6,.034],[6.4,6.7,7.2,7.7,.032]]},lean:{kade:[[3.1,3.7,6.8,8,-.04]]}});
 says(defenseCalls.firstFire,{shot:'kade',look:{kade:[[0,'strider'],[1.7,'rook'],[2.7,'strider'],[4.4,'sheet'],[4.9,'strider']],strider:[[0,'kade'],[2.0,'rook'],[3.8,'kade']],rook:[[0,'kade'],[2.0,'strider'],[3.4,'sheet'],[4.4,'kade']]},nod:{kade:[[.4,.7,.9,1.3,.045],[1.9,2.2,2.4,2.9,-.05],[4.2,4.5,4.8,5.3,-.055]],strider:[[4.9,5.2,5.4,6.0,-.045]]},brow:{kade:[[.1,.5,4.6,6,-.5]],rook:[[1.9,2.3,3.4,4.6,.5]],strider:[[1.9,2.4,4.4,6,-.4]]},hand:{kade:[[4.0,4.3,4.8,5.3,.034]]}});
 says(offer,{shot:[['pin',0],['strider',4.75]],look:{strider:[[0,'rook'],[1.5,'pin'],[2.0,'rook'],[5.0,'hands'],[5.6,'rook']],rook:[[0,'strider'],[.8,'pin'],[2.2,'strider'],[4.0,'pin'],[5.0,'strider']],kade:[[0,'strider'],[1.0,'pin'],[2.2,'rook'],[6.2,'strider']]},
  nod:{strider:[[.6,.9,1.1,1.6,-.045],[2.0,2.3,2.5,3.0,-.05],[4.8,5.1,5.4,5.9,-.045],[8.3,8.6,8.8,9.3,-.055]]},brow:{strider:[[.5,1.0,2.4,3.2,.4],[5.6,6.1,9,10.6,-.45]],rook:[[.6,1.1,3.6,4.8,.5]]},smile:{strider:[[.4,1.0,4.2,5.2,.3]],kade:[[1.2,1.9,4,5.4,.3]]},lean:{strider:[[5.5,6.2,9.2,10.4,-.05]]},give:{strider:[[-.1,.7,60,61,1]]}});
 says(freedom,{shot:[['rook',0],['three',6.35]],keepPin:true,look:{rook:[[0,'pin'],[.35,'strider'],[2.5,'sheet'],[3.6,'strider'],[6.5,'kade'],[7.2,'strider']],strider:[[0,'rook']],kade:[[0,'rook']]},nod:{rook:[[.6,.9,1.1,1.6,-.05],[4.0,4.3,4.5,5.0,.04],[5.3,5.6,5.8,6.3,-.045],[7.0,7.3,7.5,8.1,-.055]],strider:[[7.6,7.9,8.2,8.8,-.05]]},brow:{rook:[[2.4,2.9,5.8,6.4,-.5],[6.4,6.8,7.8,9.4,.4]],strider:[[3.6,4.2,6.4,8,-.3]]},lean:{rook:[[2.4,3.0,6.0,7,-.045]]},give:{strider:[[-60,-59,1.2,2.4,1]]}});
 says(duty,{shot:[['rook',0],['three',6.35]],keepPin:true,look:{rook:[[0,'strider'],[1.1,'pin'],[1.9,'strider'],[4.6,'sheet'],[5.3,'strider']],strider:[[0,'rook']],kade:[[0,'rook'],[3.6,'strider'],[5.0,'rook']]},nod:{rook:[[1.4,1.7,1.9,2.4,-.05],[3.1,3.4,3.6,4.1,-.045],[6.6,6.9,7.2,7.8,-.055]],strider:[[4.0,4.3,4.6,5.2,-.045]]},smile:{rook:[[.7,1.2,2.2,3.0,.35]],kade:[[3.4,4.0,5.6,7,.4]],strider:[[3.8,4.4,6,7.6,.35]]},brow:{rook:[[2.6,3.1,5.4,6.4,-.4]],strider:[[3.2,3.6,4.6,5.6,.55]]},lean:{rook:[[2.6,3.2,5.8,6.8,-.04]]},give:{strider:[[-60,-59,2.2,3.4,1]]}});
 says(agreed,{shot:'strider',look:{strider:[[0,'rook'],[2.8,'hands'],[4.0,'rook'],[6.4,'kade'],[7.1,'rook']],rook:[[0,'strider']],kade:[[0,'strider'],[6.6,'rook']]},nod:{strider:[[.6,.9,1.2,1.7,-.055],[1.7,2.0,2.2,2.7,-.04],[3.8,4.1,4.4,4.9,-.045],[7.4,7.7,7.9,8.5,-.045]],rook:[[1.5,1.8,2.0,2.6,-.045]]},smile:{strider:[[5.8,6.5,8,10,.55]],kade:[[6.6,7.3,8.4,10,.5]],rook:[[6.8,7.5,8.6,10,.4]]},brow:{strider:[[2.6,3.1,4.8,5.8,.35],[6.4,6.8,7.6,8.6,.5]]},raise:{strider:[[3.2,3.6,4.6,5.4,.8]]}});
 says(watch,{shot:'strider',look:{strider:[[0,'rook'],[2.2,'table'],[3.3,'rook'],[4.6,'glass'],[5.6,'rook']],rook:[[0,'strider']],kade:[[0,'strider'],[4.8,'rook'],[6.2,'strider']]},nod:{strider:[[.3,.6,.9,1.4,-.055],[1.9,2.2,2.5,3.0,-.045],[3.4,3.7,3.9,4.4,-.05],[6.4,6.7,6.9,7.4,-.04]]},smile:{strider:[[.2,.8,1.6,2.6,.3],[5.2,5.9,7.2,9,.5]],rook:[[5.6,6.3,7.6,9,.4]],kade:[[5.6,6.4,7.4,9,.4]]},brow:{strider:[[4.4,4.9,6.4,7.6,.45]]},raise:{strider:[[2.4,2.8,3.6,4.3,.8]]}});
 says(depart,{shot:'stand',risen:true,look:{strider:[[0,'rook'],[1.5,'glass'],[2.6,'rook'],[5.3,'kade'],[6.2,'rook']],rook:[[0,'risen']],kade:[[0,'risen']]},nod:{strider:[[.6,.9,1.1,1.6,-.045],[3.0,3.3,3.6,4.2,-.05],[5.4,5.7,6.0,6.6,-.045],[6.6,6.9,7.1,7.7,-.045]],kade:[[4.6,4.9,5.1,5.7,-.05]]},brow:{strider:[[1.0,1.5,2.6,3.4,.35]]},smile:{strider:[[6.0,6.7,7.6,9.6,.35]]}});
 says(chart,{shot:'chart',gone:true,look:{kade:[[0,'sheet'],[1.6,'rook'],[2.0,'sheet'],[2.7,'rook']],rook:[[0,'sheet'],[2.9,'kade']]},nod:{kade:[[.1,.35,.5,.9,-.05],[1.2,1.5,1.7,2.1,-.045],[3.0,3.3,3.5,4.0,-.05]],rook:[[2.2,2.5,2.7,3.2,-.05]]},smile:{kade:[[2.7,3.3,4.4,6,.35]]},hand:{kade:[[0,.2,1.6,2.4,.040]]},lean:{kade:[[-.2,.2,2.0,3,-.055]]}});
 // The mark on the shoes.
 const listen={rook:[[0,'strider']],strider:[[0,'rook']],kade:[[0,'rook']]};
 says(E.ask,{shot:'rook',look:{...listen,rook:[[0,'strider'],[2.4,'table'],[3.3,'strider']],kade:[[0,'rook'],[5.0,'strider']]},nod:{rook:[[.8,1.1,1.3,1.8,-.045],[3.6,3.9,4.1,4.6,-.05]],strider:[[5.2,5.5,5.7,6.2,-.04]]},brow:{rook:[[2.4,2.9,5.2,6.4,.45]],strider:[[3.8,4.3,5.6,7,.6]]},lean:{rook:[[2.3,2.9,5.2,6.4,-.05]]}});
 says(E.family,{shot:'strider',look:{strider:[[0,'rook'],[2.9,'table'],[3.6,'rook'],[4.8,'glass'],[6.3,'hands'],[7.4,'rook']],rook:[[0,'strider']],kade:[[0,'strider'],[6.4,'rook'],[7.6,'strider']]},nod:{strider:[[.7,1.0,1.3,1.8,-.045],[3.4,3.7,3.9,4.4,-.045],[7.2,7.5,7.8,8.3,-.04]]},smile:{strider:[[1.0,1.7,3.8,4.8,.35],[4.8,5.6,8.6,10,.6]],rook:[[6.0,6.8,8.6,10,.45]],kade:[[6.0,6.8,8.6,10,.45]]},brow:{strider:[[.4,.8,1.8,2.6,.5],[5.4,5.9,7,8.4,.5]]},raise:{strider:[[1.2,1.6,3.6,4.4,.9]]}});
 says(E.mark,{shot:'rook',look:{...listen,rook:[[0,'table'],[1.6,'strider'],[2.4,'table'],[3.4,'sheet'],[5.0,'table'],[6.8,'strider']],kade:[[0,'rook'],[1.4,'table'],[3.0,'rook']],strider:[[0,'rook'],[1.4,'table'],[3.2,'rook'],[5.2,'table'],[6.9,'rook']]},nod:{rook:[[.4,.7,.9,1.4,-.045],[1.9,2.2,2.5,3.0,-.045],[4.0,4.3,4.5,5.0,.04],[5.3,5.6,5.9,6.4,-.045],[7.1,7.4,7.7,8.3,-.05]]},brow:{rook:[[.2,.7,4.6,5.6,-.45]],strider:[[3.4,4.0,6.6,8,-.35]]},lean:{rook:[[-.1,.5,7.0,8.4,-.05]]}});
 says(E.proof,{shot:'strider',look:{strider:[[0,'sheet'],[.5,'rook'],[1.0,'sheet'],[1.9,'rook'],[4.4,'sheet'],[5.1,'rook'],[6.9,'sheet'],[7.6,'rook']],rook:[[0,'strider'],[1.2,'sheet'],[2.2,'strider']],kade:[[0,'strider'],[1.3,'sheet'],[2.4,'strider']]},nod:{strider:[[.5,.8,1.0,1.5,-.045],[2.6,2.9,3.2,3.7,-.045],[4.5,4.8,5.1,5.6,-.05],[6.4,6.7,7.0,7.5,.05]],rook:[[7.0,7.3,7.5,8.0,-.05]]},brow:{strider:[[4.1,4.5,5.4,6.0,.5],[6.2,6.6,7.6,9,-.45]]},raise:{strider:[[.6,1.0,1.7,2.4,.8],[6.4,6.8,7.6,8.3,.8]]},lean:{strider:[[.2,.8,2.0,3,-.05]]}});
 const reply=(row,beat)=>says(row,{shot:[['rook',0],['three',beat]],look:{...listen,rook:[[0,'sheet'],[.5,'strider'],[beat-.4,'sheet'],[beat+.5,'strider']]},nod:{rook:[[.7,1.0,1.2,1.7,-.05],[beat,beat+.3,beat+.5,beat+1,-.045]],strider:[[beat+.7,beat+1.0,beat+1.2,beat+1.7,-.05]]},brow:{rook:[[.4,.9,beat,beat+1,.35]]},smile:{strider:[[beat-.6,beat,beat+1.4,beat+3,.35]]}});
 reply(E.fare,2.85);reply(E.stub,5.35);reply(E.spoon,3.7);reply(E.rubbing,4.2);reply(E.send,2.8);
 says(E.pocket,{shot:[['rook',0],['three',4.3]],look:{...listen,rook:[[0,'sheet'],[.9,'strider'],[2.9,'table'],[3.8,'strider']]},nod:{rook:[[.7,1.0,1.2,1.7,.045],[3.3,3.6,3.8,4.3,-.045],[4.7,5.0,5.3,5.9,.045]],strider:[[5.4,5.7,5.9,6.5,-.05]]},brow:{rook:[[1.7,2.2,5.6,7,-.5]],strider:[[3.6,4.2,6,7.4,-.3]]}});
 says(E.promise,{shot:'strider',look:{strider:[[0,'sheet'],[.8,'rook'],[4.4,'kade'],[5.4,'rook'],[6.7,'hands'],[7.2,'rook']],rook:[[0,'strider']],kade:[[0,'strider']]},nod:{strider:[[.3,.6,.9,1.4,-.05],[2.4,2.7,3.0,3.5,-.045],[6.2,6.5,6.8,7.4,-.045]]},smile:{strider:[[2.0,2.7,3.8,4.6,.4],[4.9,5.7,7.4,9,.6]],rook:[[5.6,6.4,7.6,9,.5]],kade:[[5.6,6.4,7.6,9,.5]]},brow:{strider:[[4.2,4.6,5.8,6.8,.5]]},raise:{strider:[[2.4,2.8,3.4,4.1,.7],[5.0,5.4,6.0,6.8,.8]]}});
 says(E.quiet,{shot:'strider',look:{strider:[[0,'rook'],[1.0,'sheet'],[1.9,'rook']],rook:[[0,'strider'],[1.3,'sheet'],[2.2,'strider']],kade:[[0,'strider']]},nod:{strider:[[.2,.5,.7,1.1,-.055],[2.4,2.7,2.9,3.4,-.045]],rook:[[3.0,3.3,3.5,4.0,-.05]]},smile:{strider:[[2.3,2.9,3.8,5.4,.3]]},raise:{strider:[[.7,1.1,1.7,2.4,.9]]}});
 const shots={...copperTalk.shots,
  arrival:{eye:marks.lens,aim:[-14.12,1.06,19.50],fov:.62},
  three:{eye:[-16.62,1.30,20.02],aim:[-13.90,.985,19.82],fov:.56},
  strider:{eye:[-15.52,1.31,20.86],aim:[-14.40,1.05,19.05],fov:.46},
  pin:{eye:[-15.50,1.42,20.84],aim:[-14.34,.93,19.30],fov:.54},
  stand:{eye:[-16.30,1.40,21.45],aim:[-14.66,1.30,19.08],fov:.56},
  chart:{eye:[-15.79,1.235,20.36],aim:[-14.17,.956,20.20],fov:.69}
 };
 const waiting=cues[said(offer)];
 function gaze(name){
  const {pos,yaw}=seat,ray=V.sub(marks[name],marks.strider);
  return [yaw+clamp(normAngle(Math.atan2(ray[0],ray[2])-yaw),-1.1,1.1)*.72,-clamp(Math.atan2(ray[1],Math.hypot(ray[0],ray[2])),-.6,.4)*-.55-.02,.02];
 }
 function reactions(view){
  const cue=cues[view.line]||waiting,t=view.lineAge,rows=(name,role)=>swell(cue[name]?.[role],t),people={};
  for(const role of ['rook','kade','strider']){
   const look=cue.look[role]||[[0,'kade']];
   people[role]={look:glance(look,t,name=>marks[name],0,.15),head:glance(look,t,role==='strider'?gaze:name=>facing(role,marks[name]),.05,.58),
    nod:rows('nod',role),brow:rows('brow',role),smile:rows('smile',role),lean:rows('lean',role),hand:rows('hand',role),raise:rows('raise',role),give:rows('give',role)};
  }
  return people;
 }
 let hands=null;
 function model(){
  const source=storyCast.get('strider');if(!source)return null;
  const rest={thumb:[.10,.12,.10],index:[.12,.18,.12],middle:[.14,.20,.14],ring:[.16,.22,.16],little:[.18,.24,.18]};
  const palm={thumb:[-.02,.02,.02],index:[-.04,.02,.04],middle:[0,.06,.06],ring:[.04,.10,.08],little:[.06,.14,.10]};
  if(hands?.first!==source.first)hands=handPose.shaped(source,source.meta.hands,{left:rest,right:rest},{left:palm,right:rest},'strider');
  return hands;
 }
 function captain(view,play){
  const cue=cues[view.line]||waiting,{pos,yaw}=cue.risen?up:seat,basis=V.basis(yaw),t=view.clock,phase=.41;
  const spot=q=>mountToWorld(q,pos,basis,1),turn=q=>worldWeaponAxis(q,basis),breath=Math.sin(t*1.41+phase*9),drift=Math.sin(t*.57+phase*17);
  const talking=names[view.speaker]==='strider',mouth=talking?speech(view):null,reach=side=>{
   if(cue.risen)return side>0?{wrist:spot([.40,1.045,-.16]),fingers:turn([.55,-.42,.18]),palm:turn([.1,-.9,-.3])}:{wrist:spot([-.275,.845,.06]),fingers:turn([.05,-1,.12]),palm:turn([1,0,-.1])};
   const at={wrist:[side*.165,top+.030,.390],fingers:[-side*.46,-.02,.9],palm:[-side*.10,-1,0]};
   if(side<0){
    // A turn of the hand while he talks, and the open palm that holds the pin.
    for(const [k,to] of [[play.raise,{wrist:[-.160,top+.100,.475],fingers:[.18,.16,.95],palm:[.88,-.35,.05]}],[play.give,{wrist:[-.075,top+.150,.560],fingers:[-.10,.02,1],palm:[-.16,1,.06]}]])
     for(const q of ['wrist','fingers','palm'])at[q]=V.mix(at[q],to[q],smoothStep(clamp(k,0,1)));
   }
   return {wrist:spot(at.wrist),fingers:turn(at.fingers),palm:turn(at.palm)};
  };
  const stand=cue.risen,chest=stand?[yaw+.02*drift+.10*(play.head[0]-yaw),-.02+.005*breath,0]:[yaw+.16*(play.head[0]-yaw)+.008*drift,-.24+.0045*breath+play.lean-.10*play.give,.01];
  const a={role:'strider',fitted:model(),pos,yaw,restHands:true,bareHands:.9,press:smoothStep(clamp(play.give,0,1)),phase,
   feet:stand?[spot([-.115,ankle,.02]),spot([.120,ankle,.075])]:[spot([-.14,ankle,.36]),spot([.13,ankle,.30])],
   marks:{belt:stand?spot([0,.925,.01]):spot([0,.625,0]),chest,neck:[0,0,0],
    arms:[-1,1].map(side=>({elbow:spot(stand?side>0?[.44,1.18,-.12]:[-.36,1.10,-.10]:[side*.44,.86,.16]),clavicle:[0,0]})),
    head:[play.head[0]+.010*Math.sin(t*.79+phase*23),play.head[1]+(stand?.10:0)+.008*breath+play.nod+(mouth?.022*mouth.jaw:0),play.head[2]+.010*Math.sin(t*.45+phase*31)]},
   hands:reach,look:play.look,brow:play.brow,smile:play.smile*(talking?.8:1.1),jaw:0};
  if(mouth){a.speech=mouth;a.jaw=mouth.jaw}
  return a;
 }
 const cueOf=view=>cues[view.line]||waiting;
 const shotFor=view=>{const {shot}=cueOf(view);return typeof shot==='string'?shot:shot.findLast(([,at])=>view.lineAge>=at)[0]};
 // On a short screen a card needs the left half, so the speaker takes the right.
 function beside(shot){
  const {eye,aim,fov}=shot,wide=renderer.canvas?.clientWidth/renderer.canvas?.clientHeight,to=V.sub(aim,eye);
  const step=V.mul(V.unit(V.cross([0,1,0],to)),-.24*2*Math.hypot(...to)*Math.tan(fov/2)*wide);
  return {eye:V.add(eye,step),aim:V.add(aim,step),fov};
 }
 function party(view,still=false){
  const cue=cueOf(view);let play=reactions(view);
  // He is up or away across a cut, so there is nothing to ease from.
  if(view.from&&view.turnAge<.6)play={...mix(view.from,play,smooth(view.turnAge,0,.6)),...(cue.risen?{strider:play.strider}:{})};
  view.play=play;
  const cast=[...(cue.alone?[]:['rook']),'kade'].map(role=>pilot(role,view,play[role]));
  if(cue.shot==='chart'){
   // Raise the left hand off the cuff first. The right hand swings round
   // the elbow, touches the ridge and follows it while she gives the bearing.
   const t=view.lineAge,kade=cast.find(a=>a.role==='kade'),[left,right]=kade.marks.arms;
   const clear=smooth(t,0,.42)*(1-smooth(t,4.06,4.55));
   const reach=smooth(t,.32,.99)*(1-smooth(t,3.28,4.06)),trace=smooth(t,1.02,2.55);
   const over=Math.sin(Math.PI*reach);
   right.aim+=reach*(1.98+.15*trace);
   right.pitch-=reach*.24;
   right.roll-=reach*.31;
   right.wrist=V.mix(right.wrist,[-14.465,.840,20.078+.092*trace],reach);
   right.wrist[1]+=.061*over;
   right.elbow=V.mix(right.elbow,[-14.19,.837,20.078],reach);
   kade.pad=right.wrist;
   left.lift=.085*Math.sin(Math.PI*clear)+.014*clear;
   left.pitch+=clear*(-.20-left.pitch);
   left.roll+=clear*(.02-left.roll);
   left.wrist=V.mix(left.wrist,[-14.285,.844,19.496],clear);left.aim+=clear*(-1.35-left.aim);
  }
  if(!cue.gone)cast.push(captain(view,play.strider));
  // The commissioning pin rides on his open fingers.
  let pin=null;const sir=cast.find(a=>a.role==='strider');
  if(sir&&play.strider.give>.55){const {wrist,fingers,palm}=sir.hands(-1),f=V.unit(fingers),n=V.unit(V.sub(palm,V.mul(f,V.dot(palm,f))));pin={pos:V.add(wrist,V.add(V.mul(f,.074),V.mul(n,.030))),basis:[V.cross(n,f),n,f]}}
  const shot=shotFor(view),short=renderer.canvas?.clientHeight<=500,frame=shots[shot];
  // Leave the bottom quarter clear for the route action on a phone.
  const framing=short&&shot==='chart'?{...frame,aim:[-14.17,.854,20.20],fov:.86}:
   short&&view.card?beside(frame):frame;
  return {cast,pin,shot,camera:cameraFor(view,still,framing)};
 }
 const mugSpot=[-14.24,20.44,.06,.06,.6];
 // The talking is painted, one picture to a feeling. The live room keeps the
 // welcome, his leaving and the chart.
 const near=[[.98,.5,.2],[.91,.5,.08]],back=[[.91,.5,.08],[.97,.5,.2]],wide=[[1,.5,.5],[.95,.5,.4]];
 const relief=beat=>[['rook-relieved',0,near],['three-warm',beat,wide]];
 const canvases=paintings('captain',{
  [said(intro)]:[['kade-hosts',0,near],['strider-wry',5.45,near]],[said(correction)]:[['strider-wry',0,back],['kade-hosts',3.55,back]],
  [said(haven)]:[['strider-shoes',0,near],['rook-remembers',4.6,near],['strider-shoes',7.6,back]],[said(teeth)]:[['rook-remembers',0,back],['three-grave',4.05,wide]],
  [said(brief)]:[['kade-angry',0,near]],[said(defenseCalls.firstFire)]:[['kade-angry',0,near]],
  [said(offer)]:[['strider-pin',0,near],['strider-offers',4.75,near]],[said(freedom)]:[['rook-firm',0,near],['three-grave',6.35,wide]],[said(duty)]:[['rook-firm',0,near],['three-grave',6.35,wide]],
  [said(agreed)]:[['strider-wry',0,near]],[said(watch)]:[['strider-wry',0,near]],
  [said(E.ask)]:[['rook-hopes',0,near]],[said(E.family)]:[['strider-wry',0,near]],[said(E.mark)]:[['rook-hopes',0,back]],[said(E.proof)]:[['strider-offers',0,near]],
  [said(E.fare)]:[['rook-firm',0,near],['three-grave',2.85,wide]],[said(E.stub)]:relief(5.35),[said(E.spoon)]:relief(3.7),[said(E.rubbing)]:relief(4.2),
  [said(E.send)]:[['rook-firm',0,near],['three-grave',2.8,wide]],[said(E.pocket)]:[['rook-wary',0,near]],[said(E.promise)]:[['strider-wry',0,near]],[said(E.quiet)]:[['strider-offers',0,near]]
 });
 function render(view,dt){
  step(view,dt);
  const picture=canvases.plate(view);if(picture)return canvases.render(picture,view);
  const stage=party(view,!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches),r=renderer,cue=cueOf(view),{eye}=stage.camera;
  copperCanteen.render(stage.camera,view.clock,{dusk:true,cleared:true,seated:cue.alone?['kade','guest']:['rook','kade','guest'],empty:cue.alone?['rook']:[],
   tableSpots:()=>[...(cue.alone?[]:[mugSpot]),...copperCanteen.handSpots(stage.cast,view.clock)],dress(){
    if(!cue.alone)boothPainting.mug(canteenTable.top-.780);
    for(const a of stage.cast){a.eye=eye;motorCast.draw(a,view.clock,r)}
    for(const who of company.slice(0,r.gl?3:2)){const a=diner(who,view.clock);if(a.fitted){a.eye=eye;motorCast.draw(a,view.clock,r)}}
    if(stage.pin)r.mesh('commissioning pin',()=>Landmarks.copperCanteen().pin,stage.pin.pos,1,stage.pin.basis,27);
   }});
 }
 function open(speaker,line,previous){return {scene:captainTalk,speaker,line,lineAge:0,turnAge:0,clock:previous?.clock??0,from:previous?.play}}
 const preload=()=>{canvases.preload();hearthSeated.preload();storyCast.preload('strider');motorCast.preload(company.map(({role})=>role));copperCanteen.preload(true)};
 const ready=()=>hearthSeated.ready()&&storyCast.ready('strider')&&company.every(({role})=>motorCast.has(role))&&copperCanteen.ready(true);
 return {open,party,render,plate:canvases.plate,pictures:canvases.art,preload,ready,cues,marks,shots,acted:line=>!!cues[line]};
})();
