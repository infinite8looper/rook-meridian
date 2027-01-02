'use strict';
// Rook asks after Kade at Marr's counter on a dry evening. Her change is still
// on the oak, and this time Marr keeps it on his own side.
const barReturn=(()=>{
 const {smooth}=windowBooth.acting,{touch}=counterTalk,[missed,coat,window,number,place,going]=warningRooms.bar.map(row=>row[1]);
 // Long captions cover his mouth in the close shot on a phone.
 const never=()=>0,phone=[['two',0]];
 // The glances, nods and cuts follow the words in each recording.
 const cues={
  [missed]:{shot:[['two',0],['coins',3.85],['two',6.25]],wipe:t=>1-smooth(t,.25,.9),
   look:{marr:[[0,'cloth'],[.32,'rook'],[1.95,'kade'],[2.75,'rook'],[4.0,'coins'],[5.75,'rook']],rook:[[0,'marr'],[2.3,'kade'],[3.45,'marr'],[4.3,'coins'],[5.9,'marr']]},
   nod:{marr:[[2.2,2.45,2.65,3.1,-.05],[5.3,5.5,5.65,6.1,-.04]],rook:[[5.9,6.2,6.4,6.9,-.045]]},brow:{marr:[[.4,.8,1.7,2.4,.35],[2.2,2.6,3.2,3.9,-.30]],rook:[[2.5,2.9,3.8,4.6,-.35]]},
   smile:{marr:[[5.6,6.2,8,11,.40]]},lean:{},pose:[['marr','left',touch,[3.75,4.45,5.45,6.15]]]},
  [coat]:{shot:[['two',0],['marr',3.45],['two',7.5]],phone,wipe:never,
   look:{marr:[[0,'rook'],[1.3,'door'],[2.1,'rook'],[5.2,'cloth'],[6.85,'rook']],rook:[[0,'marr'],[.9,'door'],[1.9,'marr']]},
   nod:{rook:[[0,.25,.45,.85,-.035],[3.7,3.95,4.1,4.5,-.04],[4.75,5.0,5.2,5.6,-.04]]},brow:{marr:[[2.25,2.65,3.45,4.05,.30],[4.1,4.6,6.9,8.3,-.50]],rook:[[2.15,2.5,2.95,3.55,.45]]},
   smile:{},lean:{rook:[[2.05,2.55,5.1,6.1,-.03]]}},
  [window]:{shot:[['marr',0],['two',3.45],['marr',5.45],['two',9.6]],phone,wipe:t=>smooth(t,3.45,3.9)*(1-smooth(t,5.0,5.5)),
   look:{marr:[[0,'rook'],[1.45,'door'],[2.95,'rook'],[3.55,'cloth'],[5.35,'rook'],[7.55,'door'],[8.5,'rook']],rook:[[0,'marr'],[1.9,'door'],[3.0,'marr'],[3.9,'cloth'],[5.1,'marr']]},
   nod:{marr:[[.35,.6,.8,1.2,-.04],[6.2,6.5,6.7,7.2,-.045],[8.0,8.25,8.5,9.1,-.055]],rook:[[8.7,9.0,9.2,9.8,-.05]]},brow:{marr:[[.4,.8,1.5,2.2,.30],[5.5,6.0,7.6,8.8,.50]],rook:[[5.8,6.3,7.8,9,-.30]]},
   smile:{marr:[[8.6,9.2,10.5,13,.25]]},lean:{marr:[[5.4,6.1,8.2,9.4,-.045]]}},
  [number]:{shot:[['two',0]],wipe:never,look:{marr:[[0,'rook']],rook:[[0,'marr']]},
   nod:{rook:[[.7,.9,1.05,1.4,-.03]]},brow:{marr:[[1.1,1.5,2.4,3.4,.45]],rook:[[.7,1.0,1.8,2.8,.40]]},smile:{marr:[[1.4,2.0,3.2,5,.30]]},lean:{rook:[[.3,.8,2.0,3.4,-.035]]}},
  [place]:{shot:[['two',0],['marr',4.05],['two',7.55]],phone,wipe:never,
   look:{marr:[[0,'rook'],[1.5,'cloth'],[2.4,'rook'],[5.85,'door'],[6.85,'rook'],[7.75,'mug'],[8.45,'rook']],rook:[[0,'marr'],[8.0,'mug'],[8.9,'marr']]},
   nod:{marr:[[.5,.7,.85,1.2,-.05],[2.4,2.7,2.9,3.3,-.04],[4.7,4.95,5.15,5.6,-.05],[8.55,8.8,9.0,9.4,.045]],rook:[[3.5,3.8,4.0,4.5,-.045]]},brow:{marr:[[.45,.8,1.4,2.0,.40],[4.3,4.8,6.6,7.3,-.40],[7.8,8.2,9.2,10.5,.55]],rook:[[1.8,2.3,3.4,4.4,-.35]]},
   smile:{marr:[[8.2,8.8,10.2,13,.55]],rook:[[8.9,9.5,10.8,13,.40]]},lean:{marr:[[4.0,4.7,6.9,7.7,-.060]]}},
  [going]:{shot:[['two',0],['coins',2.05],['two',3.65]],wipe:never,
   look:{marr:[[0,'rook'],[2.35,'coins'],[3.55,'rook']],rook:[[0,'marr'],[1.35,'door'],[2.05,'coins'],[3.55,'marr']]},
   nod:{marr:[[1.0,1.25,1.4,1.8,-.04],[4.7,5.0,5.3,5.9,-.06]],rook:[[.85,1.1,1.3,1.7,-.04],[3.8,4.05,4.25,4.7,-.045]]},brow:{marr:[[3.8,4.2,4.9,5.8,.35]]},
   smile:{marr:[[3.9,4.6,7,11,.60]],rook:[[3.7,4.3,6,9,.50]]},lean:{},pose:[['marr','left',touch,[2.1,2.8,1e4,2e4]]]}
 };
 Object.assign(counterTalk.cues,cues);
 const open=(speaker,line,previous)=>({scene:barReturn,speaker,line,lineAge:0,clock:previous?.clock??0,from:previous?.scene===barReturn?previous.play:null});
 function render(view,dt){
  view.clock+=dt;view.lineAge+=dt;
  const elapsed=AudioDeck.recordedTime?.(VoiceBank.key(view.line,view.speaker));
  if(elapsed!=null)view.lineAge=elapsed;
  return counterTalk.render(view,{slide:0});
 }
 return {open,render,cues,preload:counterTalk.preload,ready:counterTalk.ready};
})();
