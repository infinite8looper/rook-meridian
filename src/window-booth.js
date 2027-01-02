'use strict';
// Kade and Rook's window booth, from their first meeting to the morning
// Ward joins them with the customs key. The room, the clocks and the
// recordings are live, so a restored line opens on the same performance.
const windowBooth=(()=>{
 const ankle=.115,table=.780,contact=.9785;
 // Hips, ribs, skull and arms were solved for each person on their own seat.
 const seats={
  rook:{phase:.11,belt:[-13.926921,.723351,20.710077],chest:[-1.999032,-.755148,.002833],head:[-2.60819,-.119282,-.126666],neck:[-.007362,.002368,-.001741],
   arms:[{elbow:[-14.05,.85682,20.28],wrist:[-14.19,.84775,20.48],aim:-6.45,pitch:.07,roll:-.1,clavicle:[-.151195,.100957],swivel:.148,rest:true},
    {elbow:[-14.234001,.854347,20.895966],wrist:[-14.20649,.82047,20.61866],aim:-2.7599,pitch:-.0986,roll:-1.6118,clavicle:[.086531,.232067],swivel:.105}],
   feet:[[-14.18,ankle,20.52],[-14.16,ankle,20.84]]},
  kade:{phase:.26,support:.015,belt:[-13.871771,.726505,19.764953],chest:[-1.147234,-.826276,.099661],head:[-1.04025,-.252329,.216611],neck:[-.010666,.008593,-.001739],
   arms:[{elbow:[-14.14439,.84896,19.563199],wrist:[-14.418,.84,19.600],aim:-.98,pitch:-.50,roll:.10,clavicle:[-.026799,.07832],swivel:-.166,rest:true,guard:[-.43,[0,1.269,.405],[0,.020,-.018]]},
    {elbow:[-14.330924,.850827,20.014517],wrist:[-14.326477,.818,19.813084],aim:-3.12,pitch:-.06,roll:.05,rest:true,clavicle:[.110816,.09058],swivel:.076,guard:[.17,[0,1.287,.344],[0,-.004,.010]]}],
   feet:[[-14.17,ankle,19.62],[-14.19,ankle,19.93]]},
  ward:{phase:.63,belt:[-14.37,.655,18.93],chest:[-.10,-.56,.02],head:[.05,-.10,.03],neck:[0,0,0],
   arms:[{elbow:[-14.80,.88,19.14],wrist:[-14.735,.84,19.40],aim:.30,pitch:-.43,roll:.48,clavicle:[.12,.05],rest:true,lift:0},
    {elbow:[-14.02,.88,19.14],pad:[-14.31,.7815,19.56],aim:-.30,pitch:-.24,roll:-.56,clavicle:[.12,.05]}],
   feet:[[-14.55,ankle,19.27],[-14.22,ankle,19.36]]}
 };
 const roles={'Elias Rook':'rook',Kade:'kade','Nami Kade':'kade',Ward:'ward','Ellis Ward':'ward'};
 // Eye positions in the room, then the other places a glance can land.
 const marks={rook:[-14.12,1.235,20.64],kade:[-14.10,1.23,19.82],ward:[-14.32,1.26,19.24],door:[-16.6,1.5,9.4],
  case:[-14.55,.84,19.57],table:[-14.45,.79,20.20],mug:[-14.24,.86,20.44],window:[-12.4,1.45,20.6],band:[-14.17,.84,20.60],bar:[-18.9,1.55,16.0],star:[-14.45,.79,20.28]};
 const kit={at:[-14.565,table+.0288,19.575],yaw:2.556,scale:.020};
 const nick=[-14.505,.8095,19.672];
 const [sit,laugh,ashby,late]=ashbyRooms.bar.map(line=>line[1]);
 const pencil=hearthConcerns.lonner.callback,log=hearthConcerns.ship.callback;
 // Cues follow the words in each recording. A glance is [second, place];
 // the others rise and fall over four times and end with their strength.
 const cues={
  [sit]:{shot:'pair',look:{kade:[[0,'rook'],[.78,'door'],[1.72,'rook'],[4.05,'table'],[5.0,'rook']],rook:[[0,'kade'],[1.05,'door'],[1.95,'kade']]},
   nod:{kade:[[2.2,2.5,2.6,3.0,-.045],[5.4,5.7,5.9,6.4,.05]],rook:[[4.6,4.9,5.1,5.6,-.05]]},smile:{kade:[[5.0,5.7,7.1,8.4,.55]],rook:[[5.9,6.6,8.4,9.6,.38]]},brow:{kade:[[3.6,4.0,4.5,5.0,.35],[5.3,5.8,6.8,7.6,.5]],rook:[[5.4,5.9,6.7,7.5,.45]]},
   lean:{kade:[[.7,1.2,1.6,2.2,.035]]},hand:{kade:[[6.0,6.4,6.6,7.1,.026]]}},
  [laugh]:{shot:'rook',look:{rook:[[0,'mug'],[.42,'kade']],kade:[[0,'rook']]},nod:{rook:[[.7,.95,1.15,1.5,-.055]]},smile:{rook:[[0,.3,2.0,3.4,.5]],kade:[[.8,1.5,3,4.4,.5]]},
   brow:{rook:[[.5,.85,1.5,2.1,.75]]}},
  [ashby]:{shot:'kade',look:{kade:[[0,'rook'],[.85,'table'],[1.42,'rook'],[6.45,'window'],[7.25,'rook'],[7.75,'table'],[8.25,'rook']],rook:[[0,'kade'],[5.05,'table'],[5.85,'kade']]},
   nod:{kade:[[.1,.32,.5,.9,.05],[4.15,4.4,4.55,4.95,-.05],[5.7,5.95,6.1,6.6,-.045],[7.95,8.25,8.45,8.95,-.06]],rook:[[4.55,4.85,4.95,5.35,-.03]]},smile:{kade:[[0,.05,.75,1.35,.62]],rook:[[0,.1,.9,1.6,.4]]},
   brow:{kade:[[1.35,1.85,4.2,5.2,-.45],[5.3,5.8,7.3,7.9,-.35],[8.0,8.3,9.5,10.3,.35]],rook:[[4.4,4.8,6.0,7.2,-.4]]},lean:{kade:[[1.3,1.9,10.3,11.3,-.030]]},hand:{kade:[[6.35,6.8,7.05,7.55,.034],[8.8,9.0,9.2,9.7,.018]]}},
  [pencil]:{shot:'kade',look:{kade:[[0,'rook'],[1.9,'table'],[3.3,'rook'],[5.2,'window'],[6.2,'rook']],rook:[[0,'kade'],[4.3,'mug'],[6.4,'kade']]},
   nod:{kade:[[.1,.35,.5,.9,-.045],[4.2,4.5,4.8,5.2,-.05],[7.3,7.55,7.8,8.3,-.055]]},brow:{kade:[[.1,.4,1.3,2.0,.45],[5.6,6.0,6.6,7.2,-.5]],rook:[[4.4,4.9,6.4,7.4,-.45]]},hand:{kade:[[3.3,3.7,3.9,4.4,.022]]}},
  [log]:{shot:'kade',look:{kade:[[0,'rook'],[1.8,'table'],[2.4,'rook']],rook:[[0,'kade'],[3.0,'mug'],[3.8,'kade']]},
   nod:{kade:[[2.5,2.75,2.9,3.3,-.045],[3.6,3.9,4.1,4.6,-.05]],rook:[[4.2,4.5,4.7,5.2,.045]]},smile:{kade:[[3.4,4.1,5.2,6.4,.55]],rook:[[4.0,4.6,5.8,7.0,.5]]},brow:{kade:[[2.2,2.6,3.0,3.5,.4]],rook:[[2.6,3.0,3.6,4.2,.5]]},hand:{kade:[[2.5,2.8,3.0,3.5,.02]]}},
  [late]:{shot:[['three',0],['ward',2.02]],look:{ward:[[0,'case'],[.55,'kade'],[2.1,'rook'],[4.9,'case'],[6.55,'rook'],[6.95,'case'],[8.05,'rook'],[9.05,'kade'],[9.9,'rook']],rook:[[0,'ward'],[5.5,'case'],[7.9,'ward']],kade:[[0,'ward'],[2.3,'case'],[4.0,'ward'],[6.0,'case'],[8.4,'ward']]},
   nod:{ward:[[.55,.8,1.1,1.6,-.05],[3.5,3.8,4.2,4.8,-.04],[8.6,8.9,9.1,9.5,.045],[9.9,10.1,10.3,10.8,-.05]]},smile:{ward:[[.5,1.0,1.7,2.4,.35],[9.3,10.0,10.9,12.2,.55]],rook:[[9.7,10.3,11.4,12.8,.5]],kade:[[.9,1.4,2.2,3.0,.35],[9.9,10.4,11.4,12.6,.42]]},
   brow:{ward:[[.5,.8,1.4,2.0,.6],[3.9,4.2,4.7,5.2,.5],[9.6,9.9,10.5,11.2,.8]],rook:[[9.5,9.9,10.6,11.4,.6]],kade:[[8.8,9.2,9.9,10.6,.5]]},lean:{ward:[[5.2,6.0,7.6,8.4,-.05]]},hand:{ward:[[3.45,3.75,4.2,4.7,.040]]},point:[[5.15,5.95],[7.75,8.5]],pry:[8.85,9.6]}
 };
 // Their first meeting. Both are strangers here, so the smiles wait.
 const [,desk,band,pen,thumb,dressing]=hearthMeetings.bar.map(line=>line[1]),need=hearthCounterLines.concern[1];
 const {lonner,ship}=hearthConcerns;
 Object.assign(cues,{
  [desk]:{shot:[['pair',0],['rook',2.12]],look:{rook:[[0,'mug'],[.55,'kade'],[3.05,'band'],[3.95,'kade'],[6.0,'mug'],[6.75,'kade']],kade:[[0,'window'],[.95,'rook'],[4.5,'band'],[5.6,'rook']]},
   nod:{rook:[[1.3,1.55,1.75,2.2,-.045],[4.6,4.9,5.2,5.7,-.04]],kade:[[1.9,2.15,2.35,2.8,-.05]]},brow:{rook:[[1.2,1.65,2.0,2.7,.45],[3.4,3.9,6.3,7.4,-.45]],kade:[[5.0,5.6,7,8.4,-.3]]},lean:{rook:[[3.4,4.2,6.4,7.4,-.025]]}},
  [band]:{shot:'kade',look:{kade:[[0,'rook'],[1.12,'band'],[2.45,'rook']],rook:[[0,'kade'],[1.62,'band'],[3.05,'kade']]},
   nod:{kade:[[.4,.62,.75,1.1,-.04],[1.35,1.65,1.85,2.3,-.05],[3.8,4.05,4.2,4.7,.045]]},brow:{kade:[[.9,1.4,2.2,2.9,-.3],[3.3,3.9,4.5,5.4,.5]],rook:[[3.4,4.0,5,6.4,-.3]]},lean:{kade:[[1.0,1.6,3.2,4.1,-.035]]},hand:{kade:[[1.2,1.55,1.85,2.4,.040]]}},
  [pen]:{shot:'rook',look:{rook:[[0,'mug'],[.75,'kade'],[2.05,'table'],[3.1,'kade'],[4.2,'table'],[5.75,'band'],[6.95,'kade']],kade:[[0,'rook'],[6.3,'band'],[7.2,'rook']]},
   nod:{rook:[[.8,1.1,1.4,1.9,-.045],[3.1,3.4,3.6,4.1,-.035],[6.5,6.85,7.2,7.9,-.05]],kade:[[1.6,1.9,2.0,2.5,-.045]]},brow:{rook:[[.6,1.2,1.7,2.4,.25],[3.0,3.6,7.0,8.6,-.6]],kade:[[3.4,4.0,7,8.6,-.45]]},lean:{rook:[[5.6,6.3,7.2,8.4,-.03]]}},
  [thumb]:{shot:[['pair',0],['kade',2.18]],look:{kade:[[0,'rook'],[2.55,'table'],[3.6,'band'],[4.35,'rook']],rook:[[0,'kade'],[3.95,'band'],[5.3,'kade']]},
   nod:{kade:[[.45,.7,.85,1.2,-.05],[3.65,3.95,4.15,4.6,-.05]],rook:[[1.8,2.1,2.2,2.7,-.03]]},brow:{kade:[[.1,.6,1.5,2.1,.35],[3.4,4.0,5.6,7,-.3]],rook:[[3.7,4.4,6,7.4,-.5]]},hand:{kade:[[3.5,3.85,4.3,4.9,.036]]}},
  [dressing]:{shot:'rook',look:{rook:[[0,'band'],[1.15,'mug'],[2.75,'kade'],[3.45,'mug']],kade:[[0,'rook'],[1.7,'mug'],[2.9,'rook']]},
   nod:{rook:[[.95,1.25,1.5,2.0,-.04],[3.0,3.3,3.5,4.1,-.055]],kade:[[3.6,3.95,4.2,4.8,-.04]]},brow:{rook:[[.2,.8,2.3,3.0,-.55],[2.7,3.0,3.3,3.9,.3]],kade:[[1.0,1.7,4,5.4,-.5]]}},
  [need]:{shot:'pair',look:{kade:[[0,'mug'],[.22,'rook']],rook:[[0,'mug'],[.85,'kade']]},
   nod:{kade:[[.4,.57,.7,1.1,.045]]},brow:{kade:[[.1,.4,1.7,2.7,.55]],rook:[[1.2,1.6,2.9,3.9,.3]]},lean:{kade:[[0,.6,3.4,4.4,-.03]]}},
  [lonner.ask]:{shot:'rook',look:{rook:[[0,'band'],[.4,'kade']],kade:[[0,'rook']]},
   nod:{rook:[[.75,1.05,1.25,1.7,-.045]]},brow:{rook:[[.3,.75,1.5,2.3,.6]]}},
  [ship.ask]:{shot:'rook',look:{rook:[[0,'mug'],[.35,'kade'],[1.65,'window'],[2.7,'kade']],kade:[[0,'rook']]},
   nod:{rook:[[.35,.6,.75,1.15,-.045]]},brow:{rook:[[.2,.6,1.4,2.2,.55]]}},
  [lonner.answer]:{shot:'kade',look:{kade:[[0,'rook'],[1.95,'mug'],[2.95,'rook'],[3.75,'table'],[4.95,'rook'],[6.25,'window'],[6.95,'rook']],rook:[[0,'kade'],[4.5,'band'],[5.7,'kade']]},
   nod:{kade:[[.3,.55,.7,1.1,-.05],[2.8,3.05,3.2,3.6,-.04],[5.0,5.3,5.6,6.1,-.05]],rook:[[1.4,1.7,1.85,2.3,-.04]]},brow:{kade:[[3.6,4.2,5.2,5.9,-.35],[5.8,6.2,7.0,7.8,.45]],rook:[[4.2,4.8,6.4,7.8,.3]]},smile:{kade:[[1.9,2.5,3.3,4.2,.22]]},hand:{kade:[[4.1,4.4,4.8,5.3,.030]]}},
  [ship.answer]:{shot:'kade',look:{kade:[[0,'rook'],[2.2,'table'],[3.35,'window'],[4.15,'table'],[5.3,'rook'],[6.3,'window'],[6.75,'rook']],rook:[[0,'kade'],[4.5,'mug'],[5.8,'kade']]},
   nod:{kade:[[.4,.65,.85,1.3,.04],[2.4,2.7,2.9,3.3,-.04],[7.3,7.55,7.8,8.3,-.05]],rook:[[7.9,8.2,8.4,8.9,-.05]]},brow:{kade:[[.6,1.0,1.6,2.3,.5],[5.2,5.7,6.6,7.3,.35]],rook:[[5.6,6.1,6.9,7.8,.3]]},smile:{kade:[[1.0,1.6,2.6,3.6,.35],[6.7,7.3,8.4,9.8,.42]],rook:[[7.4,8.0,9,10.4,.25]]},hand:{kade:[[4.0,4.35,4.8,5.3,.032]]}}
 });
 // After the last flight. Olin Marr calls across from his counter, then
 // Ward's six empty lines quiet the table until Kade looks up again.
 const reunion=key=>sphereTalk[key][1];
 Object.assign(cues,{
  [reunion('toast')]:{shot:'three',look:{rook:[[0,'star'],[.55,'bar']],kade:[[0,'rook'],[1.1,'bar'],[3.4,'rook']],ward:[[0,'rook'],[1.5,'bar'],[4.3,'rook']]},
   nod:{rook:[[1.6,1.9,2.1,2.6,-.05]]},smile:{rook:[[1.4,2.1,6,7.6,.5]],kade:[[2.4,3.2,7,8.8,.55]],ward:[[3.0,3.8,6.4,8,.38]]},brow:{rook:[[3.6,4.0,5.2,6.2,.5]]}},
  [reunion('change')]:{shot:[['three',0],['rook',1.38]],look:{rook:[[0,'bar'],[1.05,'kade'],[2.75,'table'],[3.55,'kade'],[5.4,'mug'],[6.1,'kade']],kade:[[0,'rook']],ward:[[0,'rook'],[3.6,'kade'],[4.8,'rook']]},
   nod:{rook:[[1.65,1.95,2.1,2.5,-.045],[4.25,4.55,4.7,5.2,-.04],[5.7,6.0,6.2,6.7,.045]]},smile:{rook:[[0,.2,2.2,3.2,.5],[4.5,5.2,6.8,8.4,.45]],kade:[[1.8,2.4,6,7.6,.55]],ward:[[3.0,3.8,6,7.6,.4]]},brow:{rook:[[1.6,1.9,2.6,3.2,.55]],kade:[[4.6,5.0,5.8,6.8,.4]]}},
  [reunion('window')]:{shot:[['kade',0],['pair',5.52]],look:{kade:[[0,'rook'],[1.15,'window'],[2.1,'rook'],[2.75,'table'],[3.5,'rook'],[5.95,'ward'],[6.45,'rook']],rook:[[0,'kade'],[3.0,'mug'],[3.9,'kade']],ward:[[0,'kade'],[3.2,'rook'],[5.6,'kade']]},
   nod:{kade:[[.5,.8,1.0,1.4,-.045],[3.0,3.3,3.5,3.9,-.05],[6.6,6.95,7.1,7.4,.045],[7.4,7.65,7.8,8.4,-.05]]},smile:{kade:[[.3,1.0,2.6,3.6,.4],[4.2,4.9,8.6,10,.62]],rook:[[3.2,4.0,9,10.6,.55]],ward:[[4.8,5.6,8.4,10,.45]]},
   brow:{kade:[[2.3,2.7,3.6,4.4,.5],[6.2,6.6,7.7,8.6,.6]],rook:[[3.0,3.4,4.4,5.4,.45]]},lean:{kade:[[5.7,6.3,8.0,9,-.03]]},hand:{kade:[[2.45,2.75,3.4,3.9,.032],[6.7,7.0,7.3,7.8,.022]]}},
  [reunion('neither')]:{shot:'rook',look:{rook:[[0,'mug'],[.55,'kade']],kade:[[0,'rook']],ward:[[0,'rook']]},
   nod:{rook:[[1.0,1.25,1.45,1.9,-.055]]},smile:{rook:[[0,.3,2.6,4.2,.65]],kade:[[1.3,1.9,4,5.6,.7]],ward:[[1.4,2.0,3.6,5,.5]]},brow:{rook:[[.5,.85,1.5,2.2,.55]],kade:[[1.2,1.5,2.2,3,.4]]}},
  [reunion('wardBar')]:{shot:[['ward',0],['three',4.22],['ward',7.72]],look:{ward:[[0,'table'],[1.2,'rook'],[2.35,'kade'],[3.2,'rook'],[4.7,'table'],[6.0,'rook'],[7.4,'table'],[8.45,'kade'],[9.7,'window'],[10.5,'rook']],rook:[[0,'ward'],[5.6,'star'],[7.9,'ward']],kade:[[0,'ward'],[5.3,'table'],[7.6,'ward'],[9.8,'window'],[11,'ward']]},
   nod:{ward:[[1.2,1.5,1.7,2.2,-.04],[5.1,5.4,5.7,6.2,-.045],[8.4,8.7,8.95,9.5,-.05],[10.4,10.7,10.9,11.5,-.04]],rook:[[9.0,9.35,9.6,10.2,-.045]],kade:[[9.2,9.55,9.7,10.3,-.035]]},
   brow:{ward:[[.8,1.4,6.6,7.6,-.25],[8.2,8.8,11.2,12.6,-.55]],rook:[[5.0,5.8,11,13,-.5]],kade:[[5.0,5.7,11,13,-.55]]},smile:{ward:[[1.0,1.5,2.6,3.6,.18]]},lean:{ward:[[4.3,5.2,10,11.4,-.045]]},hand:{ward:[[5.05,5.4,6.4,7.1,.030],[8.4,8.7,9.1,9.8,.024]]}},
  [reunion('medal')]:{shot:[['kade',0],['three',2.02]],look:{kade:[[0,'table'],[1.0,'star'],[2.05,'rook'],[2.5,'ward'],[3.35,'rook']],rook:[[0,'kade'],[1.2,'star'],[2.2,'kade']],ward:[[0,'kade']]},
   nod:{kade:[[.7,1.0,1.2,1.6,-.04],[2.2,2.5,2.8,3.3,-.05],[4.2,4.5,4.8,5.3,-.05]],ward:[[3.0,3.3,3.5,4.0,-.05]]},smile:{kade:[[1.9,2.6,6.4,8.4,.6]],rook:[[2.5,3.3,6.6,8.6,.5]],ward:[[2.7,3.5,6.4,8.2,.45]]},
   brow:{kade:[[.2,.7,1.4,2.0,-.35],[4.1,4.5,5.1,6,.45]]},hand:{kade:[[4.1,4.4,4.8,5.3,.022]]}},
  [reunion('glance')]:{shot:[['rook',0],['three',2.0]],look:{rook:[[0,'kade'],[1.4,'bar'],[3.3,'kade'],[4.55,'bar'],[5.6,'kade']],kade:[[0,'rook'],[2.3,'bar'],[4.0,'rook']],ward:[[0,'rook'],[2.7,'bar'],[4.6,'rook']]},
   nod:{rook:[[.55,.8,.95,1.4,-.05],[3.4,3.7,3.9,4.4,-.035]],kade:[[1.2,1.5,1.7,2.2,-.045]]},smile:{rook:[[0,.3,1.2,2.2,.35]],kade:[[0,.2,1.6,2.6,.4]]},brow:{rook:[[1.7,2.2,3.6,4.8,.4]],kade:[[3.0,3.6,5.6,7,.35]],ward:[[3.2,3.8,5.6,7,.35]]},lean:{rook:[[2.0,2.7,5.4,6.6,-.03]]}}
 });
 const wardCue={shot:[['three',0],['ward',2.0]],look:{ward:[[0,'case'],[.45,'rook']],rook:[[0,'ward']],kade:[[0,'ward']]}};
 cues[wardReplies.warn.callback]={shot:[['three',0],['ward',2.45]],look:{ward:[[0,'case'],[.40,'rook'],[4.5,'kade'],[5.6,'rook'],[6.6,'kade'],[8.3,'rook']],rook:[[0,'ward'],[5.0,'kade'],[6.0,'ward']],kade:[[0,'ward'],[3.1,'rook'],[4.6,'ward']]},
  nod:{ward:[[.95,1.2,1.35,1.8,-.05],[3.4,3.65,3.8,4.3,-.035],[6.7,7.0,7.2,7.7,.05],[9.1,9.4,9.6,10.2,-.05]]},brow:{ward:[[2.5,3.0,4.0,4.6,-.35],[7.3,7.6,8.0,8.6,.65]],rook:[[4.7,5.1,6.0,7.0,-.4]]},smile:{ward:[[9.8,10.3,11,12,.25]]},lean:{ward:[[2.3,3.0,6.2,7.2,-.045]]},hand:{ward:[[6.65,6.95,7.6,8.2,.035]]}};
 cues[wardReplies.iona.callback]={shot:[['three',0],['ward',2.4]],look:{ward:[[0,'case'],[.40,'rook'],[4.8,'table'],[5.4,'rook'],[6.4,'kade'],[7.2,'rook']],rook:[[0,'ward'],[2.6,'mug'],[4.8,'ward']],kade:[[0,'ward'],[4.9,'rook'],[6.3,'ward']]},
  nod:{ward:[[1.6,1.9,2.1,2.6,-.045],[5.2,5.5,5.7,6.2,-.045]]},smile:{ward:[[6.4,7.1,8.3,9.6,.5]],rook:[[4.9,5.7,8.2,9.6,.5]],kade:[[6.9,7.5,8.6,9.8,.4]]},brow:{ward:[[6.5,6.9,7.6,8.4,.6]],rook:[[1.6,2.1,3.0,4.0,.5]]},hand:{ward:[[3.2,3.5,4.1,4.6,.035]]}};
 cues[wardReplies.crew.callback]={shot:[['three',0],['ward',3.3]],look:{ward:[[0,'case'],[.45,'rook'],[3.4,'table'],[4.2,'rook']],rook:[[0,'ward'],[6.6,'mug'],[7.8,'ward']],kade:[[0,'ward'],[4.9,'rook'],[7.9,'ward']]},
  nod:{ward:[[1.5,1.8,2.2,2.7,-.05],[4.8,5.1,5.3,5.8,-.045]]},smile:{ward:[[3.6,4.4,8.4,9.8,.5]],rook:[[5.0,5.8,8.6,10,.5]],kade:[[5.2,6.0,8.4,9.8,.45]]},brow:{ward:[[4.2,4.6,5.4,6.2,.5]]},hand:{ward:[[6.4,6.7,7.2,7.8,.030]]}};
 const shots={
  pair:{aim:[-14.0,1.03,20.20],fov:.43},
  rook:{aim:[-14.0,1.085,20.50],fov:.315},
  kade:{aim:[-14.0,1.055,19.84],fov:.33},
  three:{aim:[-14.0,1.02,19.86],fov:.55},
  ward:{aim:[-14.3,1.05,19.27],fov:.36},
  badge:{aim:[-14.05,.985,19.82],fov:.32}
 };
 const smooth=(t,a,b)=>smoothStep(clamp((t-a)/(b-a),0,1));
 const swell=(rows,t)=>(rows||[]).reduce((sum,[a,b,c,d,power])=>sum+power*smooth(t,a,b)*(1-smooth(t,c,d)),0);
 const model=role=>role==='ward'||role==='orrel'?storyCast.get(role):role==='kade'?lampedKade():hearthSeated.cast()?.[role];
 // The amber falls from the lamps. These tints only settle the fitted colours,
 // so Rook keeps his light brown hair and dark worn leather in every view. The
 // software lamps are a little redder on people who stand.
 const tones={rook:{skin:[.98,.89,.76],hair:[1.03,.93,.77],cloth:[.76,.62,.50],legs:[.80,.72,.64]},
  kade:{skin:[1,.86,.70],hair:[1,.86,.70],cloth:[.74,.79,.90]},ward:{skin:[1,.88,.74],hair:[1,.88,.74],cloth:[.80,.82,.92]},
  kadeStanding:{skin:[.86,.74,.61],hair:[.92,.84,.76],cloth:[.68,.74,.86]},petra:{skin:[.80,.73,.67],hair:[.72,.67,.60],cloth:[.78,.73,.66]}};
 function warm(fitted,role='rook',seated=false){
  if(!fitted||fitted.warmed)return fitted;
  fitted.warmed=true;
  const {albedo,xyz}=fitted,hands=new Set(fitted.handPoints),{skin,hair,cloth,legs}=tones[role],soft=!seated&&!renderer?.gl?[.93,.97,1.06]:[1,1,1];
  // The collar stands beside the neck. Leather is darker or greyer than skin,
  // and her suit is bluer than her lips and teeth.
  const skinny=Uint8Array.from({length:xyz.length/3},(_,j)=>{const [x,y,z]=xyz.subarray(3*j,3*j+3),[r,,b]=albedo.subarray(3*j,3*j+3);return y>1.47&&Math.abs(x)<.115&&(y>1.56||r>.30&&r>1.7*b)||y>1.49&&Math.abs(x)<.07&&z>.03&&r>.9*b});
  for(let i=0;i<albedo.length;i++){
   const v=i-i%3,k=i%3,y=xyz[v+1],hand=hands.has(v)||fitted.finish?.[v/3]===2&&y<1.25,head=skinny[v/3];
   // Sitting down, the legs are in the dark under the table.
   const tint=hand?skin:head?(y>1.62?hair:skin):!seated&&legs&&y<.92?legs:cloth,shade=seated&&!hand?.20+.80*smooth(y,.70,.98):1;
   albedo[i]=Math.min(1,albedo[i]*tint[k]*soft[k]*shade);
  }
  return fitted;
 }
 const lit=new Map();
 function atTable(role,base){
  if(!base)return base;
  const key=base.first||base;
  if(!lit.has(key)){
   const {mesh}=base;
   lit.set(key,warm({...base,albedo:base.albedo.slice(),device:undefined,actor:null,warmed:false,mesh:{...mesh,p:new Float32Array(mesh.p.length),n:new Float32Array(mesh.n.length),c:mesh.c.slice(),castRevision:0,study:mesh.study+' in the booth'}},role,true));
  }
  return lit.get(key);
 }
 // The lamps over a table stain Kade's bare hands more orange than her face,
 // and her left hand was fitted warmer than her right. Correct a copy, so
 // the motor pool keeps the colours it was painted with.
 let lamped;
 function lampedKade(){
  const kade=hearthSeated.cast()?.kade;
  if(!kade||lamped?.first===kade.first)return kade&&lamped;
  const {mesh}=kade,albedo=kade.albedo.slice();
  // In the paintings her hair is nearly black and her jacket navy. The lamps
  // over this table wash both out.
  for(let i=0;i<kade.finish.length;i++){
   const j=3*i,plate=kade.xyz[j+1]>1.30&&Math.abs(kade.xyz[j])>.125;
   const tone=kade.finish[i]===1?[.56,.52,.52]:kade.finish[i]===0&&kade.xyz[j+1]<1.56?plate?[.92,.86,.76]:[.56,.54,.56]:null;
   if(tone)for(let k=0;k<3;k++)albedo[j+k]*=tone[k];
  }
  // The bare forearm takes the same correction, or it ends in a ring at the wrist.
  for(let i=0;i<kade.finish.length;i++){
   const j=3*i;if(kade.finish[i]!==2||kade.xyz[j+1]>1.25)continue;
   const tint=kade.xyz[j]<0?[1.04,1.19,1.36]:[1.04,1.11,1.18];
   for(let k=0;k<3;k++)albedo[j+k]=Math.min(1,albedo[j+k]*tint[k]);
  }
  shadeCheeks(kade,albedo);
  lamped={...kade,albedo,device:undefined,actor:null,
   mesh:{...mesh,p:new Float32Array(mesh.p.length),n:new Float32Array(mesh.n.length),c:mesh.c.slice(),castRevision:0,study:mesh.study+' lamped'}};
  return lamped;
 }
 const clip=view=>VoiceBank.key(view.line,view.speaker);
 // Ease each fixation into the next. The eyes arrive first, then the skull.
 function glance(rows,t,value,delay,span){
  return rows.reduce((from,[at,place],i)=>{
   const to=value(place);
   return i?V.mix(from,to,smooth(t,at+delay,at+delay+span)):to;
  },null);
 }
 // The lamp behind her shines on the inside of her far cheek when she opens
 // her mouth. Paint the skin that faces into the mouth nearly black.
 function shadeCheeks({mesh:{castIndex},meta,xyz},albedo){
  const lip=meta.joints['face-13'],middle=V.add(lip,[0,-.003,-.045]),back=new Float32Array(xyz.length/3),size=new Float32Array(xyz.length/3);
  const inside=j=>Math.abs(xyz[3*j]-lip[0])<.048&&Math.abs(xyz[3*j+1]-lip[1])<.026&&xyz[3*j+2]<lip[2]-.004&&xyz[3*j+2]>lip[2]-.10;
  for(let i=0;i<castIndex.length;i+=3){
   const [a,b,c]=castIndex.slice(i,i+3);
   if(!inside(a)&&!inside(b)&&!inside(c))continue;
   const at=j=>[xyz[3*j],xyz[3*j+1],xyz[3*j+2]],n=V.cross(V.sub(at(b),at(a)),V.sub(at(c),at(a)));
   for(const j of [a,b,c]){back[j]+=V.dot(n,V.unit(V.sub(middle,at(j))));size[j]+=Math.hypot(...n)}
  }
  for(let j=0;j<back.length;j++)if(size[j]&&inside(j)){
   const keep=1-.93*smoothStep(clamp((back[j]/size[j]-.10)/.25,0,1));
   for(let k=0;k<3;k++)albedo[3*j+k]*=keep;
  }
 }
 function facing(role,place){
  const {chest,head}=seats[role],partner=role==='rook'?'kade':'rook';
  const ray=name=>{const d=V.sub(marks[name],marks[role]);return [Math.atan2(d[0],d[2]),Math.atan2(d[1],Math.hypot(d[0],d[2]))]};
  const home=ray(partner),next=ray(place),turn=a=>clamp(normAngle(a-chest[0]),-1.28,1.28)*.62;
  // Keep the solved portrait angle for the usual partner and carry only
  // the difference to another place through the neck.
  // The eyes finish a long look down, so the hair never hides the face.
  return [head[0]+turn(next[0])-turn(home[0]),head[1]+Math.max(-.21,.55*(next[1]-home[1])),head[2]];
 }
 function reactions(view){
  const cue=view.cue||cues[view.line]||wardCue,t=view.lineAge,rows=(name,role)=>swell(cue[name]?.[role],t),people={};
  for(const role of view.roles||['rook','kade','ward']){
   const look=cue.look[role]||[[0,'case']];
   people[role]={look:glance(look,t,place=>marks[place],0,.15),head:glance(look,t,place=>facing(role,place),.05,.52),
    nod:rows('nod',role),brow:rows('brow',role),smile:rows('smile',role),lean:rows('lean',role),hand:rows('hand',role)};
  }
  return people;
 }
 const mix=(a,b,f)=>typeof a==='number'?a+(b-a)*f:Array.isArray(a)?a.map((v,i)=>mix(v,b[i],f)):
  Object.fromEntries(Object.keys(a).map(key=>[key,mix(a[key],b[key],f)]));
 function speech(view){
  const key=clip(view),recording=VoiceBank.clips[key],take=ashbyPhones[recording]||hearthBoothPhones[recording]||reunionPhones[recording]||apronPhones[recording]||arrivalPhones[recording]||copperPhones[recording]||pubPhones[recording],energy=recordedJaw(hearthSpeech[key],view.lineAge);
  return take?boothArticulation(take,view.lineAge,energy):{jaw:energy};
 }
 function actor(role,view,play){
  const seat=seats[role],fitted=model(role),{belt,chest,neck}=seat,arms=seat.arms.map(arm=>({...arm,seat:seat.support||0}));
  const t=view.clock,breath=Math.sin(t*1.47+seat.phase*9),drift=Math.sin(t*.61+seat.phase*17);
  const talking=roles[view.speaker]===role,mouth=talking?speech(view):null,[swing,tip,tilt]=castFace.posture(t,seat.phase);
  const pose={belt:belt.slice(),chest:V.add(chest,[.008*drift+.030*swing,.0045*breath+.016*tip+play.lean,.014*tilt]),neck,
   head:V.add(play.head,[.011*Math.sin(t*.83+seat.phase*23),.008*breath+play.nod+(mouth?.020*mouth.jaw:0),.010*Math.sin(t*.47+seat.phase*31)+(play.smile*.02)]),arms};
  const a={role,fitted,marks:pose,feet:seat.feet,pos:[belt[0],table-contact+(seat.support||0),belt[2]],yaw:chest[0],
   restHands:true,bareHands:.86,grips:()=>[0,0,0],press:0,phase:seat.phase,look:play.look,brow:play.brow,smile:play.smile*(talking?.7:1),jaw:0};
  if(role==='kade')arms[0].lift=play.hand;
  if(mouth){
   a.speech=mouth;a.jaw=mouth.jaw;
  }
  if(role==='ward')wardReach(view,a,play);
  else if(!arms[1].rest)arms[1].contactPad=fitted.bones[1].w;
  a.pad=arms[1].pad||arms[1].wrist;
  return a;
 }
 // Ward lowers himself onto the stool as he slides the case to Rook. The
 // same fingertip finds the damaged corner again when he talks about it.
 function wardReach(view,a,play){
  const {belt,chest,arms}=a.marks,[left,right]=arms,t=view.lineAge,arrive=view.entrance?1-smooth(t,.05,1.35):0;
  const slide=view.entrance?1-smooth(t,.05,1.05):0;
  belt[1]+=.115*arrive;belt[2]-=.045*arrive;chest[1]-=.10*arrive;
  left.lift=play.hand;
  // With no case under it, his right hand rests lower on the oak.
  if(view.reunion)right.pitch=.08;
  const cue=cues[view.line]||wardCue,touch=cue.point?smooth(t,...cue.point[0])*(1-smooth(t,...cue.point[1])):0;
  const settle=view.entrance?smooth(t,1.15,2.0):1,rest=right.pad,on=Math.max(1-settle,touch);
  const goal=V.add(nick,V.mul(casePush,slide));
  right.pad=V.mix(rest,goal,on);
  // Carry the wrist over the edge between the oak and the lacquer.
  right.pad[1]+=.055*Math.sin(Math.PI*on)+(touch>.98?.012*Math.max(0,Math.sin((t-6.1)*7.4))*swell([[6.1,6.3,7.2,7.5,1]],t):0);
  if(cue.pry){
   const pry=swell([[cue.pry[0],cue.pry[0]+.25,cue.pry[1],cue.pry[1]+.35,1]],t);
   right.pad[1]+=.050*pry;right.pitch+=.16*pry*Math.sin((t-cue.pry[0])*8.6);right.roll-=.12*pry;
  }
  right.contactPad=a.fitted.tip??=fingertip(a.fitted);
 }
 const casePush=[-.02,0,-.115];
 function fingertip({handPoints,xyz}){
  let low=Infinity,tip;
  for(const j of handPoints)if(xyz[j]>0&&xyz[j+1]<low){low=xyz[j+1];tip=[xyz[j],xyz[j+1],xyz[j+2]]}
  return tip;
 }
 function shotFor(view){
  const {shot}=cues[view.line]||wardCue;
  return typeof shot==='string'?shot:shot.findLast(([,at])=>view.lineAge>=at)[0];
 }
 function cameraFor(view,still){
  const name=shotFor(view);
  let {aim,fov}=shots[name];
  // The first meeting carries a task note and a second row of buttons.
  if(!view.company)aim=V.add(aim,[0,name==='kade'?-.09:-.05,{pair:.10,rook:.06,kade:-.10}[name]??0]);
  // Keep the lit sign outside from standing behind the title.
  else if(name==='kade')aim=V.add(aim,[0,-.09,0]);
  // On a phone the task note runs right across the top of the picture.
  if(!view.company&&renderer.canvas?.clientHeight<560)aim=V.add(aim,[0,.06,.05]);
  return boothPainting.camera(aim,fov*(still?1:1-.035*(1-Math.exp(-view.lineAge/9))));
 }
 function party(view,still=false){
  let play=reactions(view);
  // The next line starts from the expression that ended the last one.
  if(view.from&&view.turnAge<.6)play=mix(view.from,play,smooth(view.turnAge,0,.6));
  view.play=play;
  const cast=['rook','kade',...(view.ward?['ward']:[])].map(role=>{const a=actor(role,view,play[role]);return {...a,fitted:atTable(role,a.fitted)}});
  const slide=view.entrance?1-smooth(view.lineAge,.05,1.05):0;
  return {cast,camera:cameraFor(view,still),kit:view.ward&&!view.reunion?V.add(kit.at,V.mul(casePush,slide)):null};
 }
 // A backless stool from the counter, pulled up to the open end of the table.
 let seat;
 function stool(){
  if(seat)return seat;
  const m=seat={p:[],n:[],c:[],e:[],uv:[],surfaceAtlas:'art/hearth-bar-materials.webp',closedSolids:true};
  const turned=(rows,quarter,sides=36)=>{
   const slope=rows.map((_,i)=>{const a=rows[Math.max(0,i-1)],b=rows[Math.min(rows.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[1]-a[1])/l,-(b[0]-a[0])/l]});
   const put=(i,j)=>{
    const [r,y]=rows[i],a=2*Math.PI*j/sides,[radial,rise]=slope[i],u=quarter===1?.5+.42*r*Math.cos(a)/.2:.5+.45*Math.cos(a),v=quarter===1?.5+.42*r*Math.sin(a)/.2:.05+.9*i/rows.length;
    m.p.push(r*Math.cos(a),y,r*Math.sin(a));m.n.push(radial*Math.cos(a),rise,radial*Math.sin(a));
    m.c.push(...(quarter===1?[.47,.31,.26]:[.66,.52,.36]));m.e.push(-1);
    m.uv.push((quarter%2+.02+.96*clamp(u,0,1))/2,(Math.floor(quarter/2)+.02+.96*clamp(v,0,1))/2);
   };
   for(let i=1;i<rows.length;i++)for(let j=0;j<sides;j++)for(const [a,b] of [[i-1,j],[i,j],[i,j+1],[i-1,j],[i,j+1],[i-1,j+1]])put(a,b);
  };
  turned([[.0,.505],[.12,.503],[.170,.494],[.188,.476],[.190,.455],[.180,.442]],1);
  turned([[.180,.446],[.196,.444],[.196,.428],[.04,.424],[.028,.41],[.028,.06],[.05,.045],[.185,.028],[.205,.014],[.205,0]],2);
  return m;
 }
 // Silver star on a blue ribbon with a gold stripe, as in the commendation
 // painting. Colours carry the booth lamp, since the piece is 5 cm tall.
 let star;
 function solitaryStar(){
  if(star)return star;
  const m=star={p:[],n:[],c:[],e:[],uv:[],closedSolids:true},sub=V.sub,light=V.unit([.35,.72,.60]);
  const face=(a,b,c,tone,gloss=0)=>{
   const n=V.unit(V.cross(sub(b,a),sub(c,a))),lit=.42+.62*Math.max(0,V.dot(n,light))+gloss*Math.max(0,V.dot(n,light))**9;
   for(const q of [a,b,c]){m.p.push(...q);m.n.push(...n);m.c.push(...tone.map(v=>Math.min(1,v*lit)));m.e.push(0);m.uv.push(-1,-1)}
  };
  const slab=(x0,x1,y0,y1,z,tone,gloss)=>{
   const at=(x,y,k)=>[x,y,k];
   face(at(x0,y0,z),at(x1,y0,z),at(x1,y1,z),tone,gloss);face(at(x0,y0,z),at(x1,y1,z),at(x0,y1,z),tone,gloss);
   for(const [a,b] of [[[x0,y0],[x1,y0]],[[x1,y0],[x1,y1]],[[x1,y1],[x0,y1]],[[x0,y1],[x0,y0]]]){
    face([...a,0],[...b,0],[...b,z],tone,gloss);face([...a,0],[...b,z],[...a,z],tone,gloss);
   }
  };
  const blue=[.08,.12,.27],gold=[.50,.37,.17],silver=[.44,.46,.50];
  slab(-.0068,.0068,.014,.036,.0012,blue);
  for(const x of [-.0048,.0036])slab(x,x+.0012,.0141,.0359,.0015,gold);
  slab(-.0082,.0082,.0345,.0385,.0026,silver,.4);slab(-.0082,.0082,.0115,.0145,.0026,silver,.4);
  const tip=i=>{const a=Math.PI*(.5+i/5),r=i%2?.0054:.0132;return [r*Math.cos(a),r*Math.sin(a),0]};
  for(let i=0;i<10;i++){
   const a=tip(i),b=tip(i+1),up=q=>[q[0],q[1],.0011];
   face(up(a),up(b),[0,0,.0046],silver,.6);face(a,b,up(b),silver,.3);face(a,up(b),up(a),silver,.3);
  }
  return m;
 }
 // Her star rides the rib cage, just clear of the cloth in front of it.
 function pinned(a,spot=lapel,key='lapel'){
  const {fitted}=a,m=fitted.frames[65],{xyz}=fitted;
  if(!fitted[key]){
   let front=-Infinity;
   for(let i=0;i<xyz.length;i+=3)if(Math.abs(xyz[i]-spot[0])<.012&&Math.abs(xyz[i+1]-spot[1])<.024)front=Math.max(front,xyz[i+2]);
   fitted[key]=[spot[0],spot[1],front+.002];
  }
  const root=V.basis(a.yaw),out=q=>[0,1,2].map(k=>root[0][k]*q[0]+root[1][k]*q[1]+root[2][k]*q[2]);
  const at=[0,4,8].map(i=>m[i]*fitted[key][0]+m[i+1]*fitted[key][1]+m[i+2]*fitted[key][2]+m[i+3]);
  return {pos:V.add(a.pos,out(at)),axes:[0,1,2].map(j=>out([m[j],m[j+4],m[j+8]]))};
 }
 const lapel=[-.055,1.33];
 function dress(stage,view){
  const r=renderer;
  r.mesh('Ashby counter stool',stool,[-14.37,0,18.90],1,V.basis(),26);
  if(stage.kit)for(const part of ['shell','lining','key','lid','crown','display']){
   const label=part==='display'?ashbyIssueMessage('scan').join('|'):'';
   r.mesh('slate-case-'+part+label,()=>{
    const m=SlateCase.mesh(part);if(label)m.surfaceAtlas='paper/slate-auth/'+label;return m;
   },stage.kit,kit.scale,V.basis(kit.yaw),r.gl&&['key','shell','lid','crown'].includes(part)?43:30);
  }
  for(const a of stage.cast){a.eye=stage.camera.eye;motorCast.draw(a,view.clock,r)}
  if(!view.reunion)patrolBadge.draw(stage.cast.find(a=>a.role==='kade'),r);
  else{
   const flat=V.basis(2.2);
   r.mesh('Solitary Star on the table',solitaryStar,V.add(marks.star,[0,-.009,0]),1.25,[flat[0],V.mul(flat[2],-1),flat[1]],30);
   const kade=stage.cast.find(a=>a.role==='kade'),pin=pinned(kade);
   r.mesh('Solitary Star on Kade',solitaryStar,pin.pos,1,pin.axes,30);
  }
 }
 function step(view,dt){
  view.clock+=dt;view.lineAge+=dt;view.turnAge+=dt;
  // The recording clock stops during buffering and tab suspension.
  const elapsed=AudioDeck.recordedTime?.(clip(view));
  if(elapsed!=null)view.lineAge=elapsed;
 }
 // The talking is painted. Each row is a picture, when it comes up,
 // and the frame it drifts between as [zoom, pan, tilt] while the line plays.
 const near=[[.97,.5,.1],[.90,.58,.05]],still=[[.93,.42,.1],[.97,.5,.1]];
 const painted={
  [desk]:[['pair',0,[[1,.5,.5],[.96,.45,.45]]],['rook-asks',2.5,near]],[band]:[['kade-guarded',0,[[.97,.5,.1],[.91,.5,.05]]]],
  [pen]:[['rook-remembers',0,[[1,.5,.5],[.90,.6,.25]]]],[thumb]:[['kade-knows',0,[[.98,.5,.1],[.89,.48,.05]]]],[dressing]:[['rook-unsure',0,still]],[need]:[['kade-knows',0,[[.97,.5,.1],[.93,.5,.05]]]],
  [lonner.ask]:[['rook-asks',0,near]],[lonner.answer]:[['kade-knows',0,[[.90,.5,.05],[.97,.5,.1]]]],
  [ship.ask]:[['rook-bargains',0,near]],[ship.answer]:[['kade-recalls',0,[[.97,.5,.1],[.90,.5,.05]]]]
 };
 // A table of paintings for a conversation. A row with no picture hands that
 // stretch of the line back to the live room.
 function paintings(set,rows,key='line'){
  const art=name=>(name.includes('/')?name:'art/'+set+'-'+name)+'.webp',names=[...new Set(Object.values(rows).flat().map(([name])=>name).filter(Boolean))];
  return {art:names.map(art),preload(){for(const name of names)Art.cache(art(name))},
   // The picture for this line, or nothing if it has none or has not arrived.
   plate(view){
    const line=rows[view[key]];if(!line||!windowBooth.painted)return null;
    // A picture that comes late would break into the line, so it waits for the next.
    if(!view.canvas){
     if(view.canvas===false||!line.every(([name])=>!name||Art.image(art(name)))){if(view.lineAge>.6)view.canvas=false;return null}
     view.canvas=true;
    }
    const [name,at,drift]=line.findLast(([,from])=>view.lineAge>=from)||line[0];
    return name?{file:art(name),at,drift}:null;
   },
   // On a short screen a card covers the left half, so a close-up moves right.
   render({file,at,drift:[from,to]},view){
    if(view.card===true&&from[0]<1&&renderer.canvas?.clientHeight<=500)from=to=[.72,0,0];
    const age=view.lineAge,still=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const [surfaceZoom,surfacePan,surfaceTilt]=mix(from,to,still?0:smoothStep(clamp((age-at)/9,0,1)));
    return renderer.storyFrame(file,{surfaceZoom,surfacePan,surfaceTilt});
   }};
 }
 // The open case has close-ups of its own.
 const wide=[[1,.5,.5],[.95,.5,.4]],away=[[.91,.5,.05],[.97,.5,.1]],alive=ashbyRooms.bar[6][1];
 const canvases={first:paintings('booth',painted),
  case:paintings('booth',{
   [sit]:[['pair',0,wide],['kade-teases',3.5,near]],[laugh]:[['rook-amused',0,near]],[ashby]:[['kade-teases',0,away],['kade-briefs',1.28,near]],[late]:[['ward-arrives',0,[[1,.5,0],[.92,.5,0]]],['ward-nick',5.6,[[.86,.7,0],[.79,.66,0]]]],
   [pencil]:[['kade-recalls',0,near]],[log]:[['kade-recalls',0,near]],
   [alive]:[['kade-briefs',0,away],['kade-warns',4.2,near]]
  }),
  reunion:paintings('booth',{
   [reunion('toast')]:[['three-bar',0,wide]],[reunion('change')]:[['rook-wry',0,near]],[reunion('window')]:[['kade-fond',0,near]],[reunion('neither')]:[['rook-wry',0,away]],
   [reunion('wardBar')]:[['ward-counts',0,near]],[reunion('medal')]:[['kade-moved',0,near],['three-together',2.95,wide]],[reunion('glance')]:[['rook-alert',0,near]]
  })};
 const setOf=view=>canvases[view.reunion?'reunion':view.company?'case':'first'],plate=view=>setOf(view).plate(view);
 function render(view,dt){
  step(view,dt);
  const picture=plate(view);if(picture)return setOf(view).render(picture,view);
  if(!ready(view.company))return renderer.storyFrame(boothPainting.art());
  const stage=party(view,!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  boothPainting.render(stage.camera,view.clock,()=>dress(stage,view));
 }
 // Carry the clock and expressions from one line to the next. Ward's
 // entrance belongs to whichever of his lines comes first for this pilot.
 function open(speaker,line,lines,previous,reunion=false){
  const first=lines.findIndex(([who])=>who==='Ward'),index=lines.findIndex(row=>row[1]===line);
  return {scene:windowBooth,speaker,line,lineAge:0,turnAge:0,clock:previous?.clock??0,from:previous?.play,reunion,company:reunion||first>=0,ward:reunion||first>=0&&index>=first,entrance:first>=0&&index===first};
 }
 const art=['hearth-bar-materials','hearth-apron-materials','seated-rook-2','seated-kade-2'];
 const pictures=()=>[hearthRain.horizon(),...art.map(name=>'art/'+name+'.webp')];
 // `talk` names the conversation whose paintings are wanted soon.
 function preload(company=true,talk=null){
  boothPainting.preload();hearthSeated.preload();if(company){storyCast.preload('ward');Art.cache(SlateCase.art)}
  canvases[talk]?.preload();
  for(const name of pictures())Art.cache(name);
 }
 const ready=(company=true)=>boothPainting.ready()&&hearthSeated.ready()&&(!company||storyCast.ready('ward')&&!!Art.image(SlateCase.art))&&pictures().every(name=>Art.image(name));
 // Other acted rooms share the clocks, the glances and the mouths.
 const acting={paintings,warm,smooth,swell,glance,mix,speech,step,roles,model,reactions,actor,facing};
 return {open,party,render,plate,pictures:Object.fromEntries(Object.entries(canvases).map(([talk,{art}])=>[talk,art])),shots,preload,ready,cues,marks,seats,pinned,solitaryStar,acting,painted:true};
})();
