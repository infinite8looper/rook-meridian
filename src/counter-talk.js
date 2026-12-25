'use strict';
// Rook's first drink in the arrivals bar. Olin Marr points out Kade, slides
// Rook's change back across the oak and tells him why.
const counterTalk=(()=>{
 const {smooth,swell,mix}=windowBooth.acting,{company,shapes}=stairsTalk,{at,way,top}=barCounter,hall=arrivalHall,ankle=.115;
 const names={'Olin Marr':'marr','Elias Rook':'rook'},[,line]=hearthMeetings.bar[0];
 const hand=(wrist,fingers,palm,elbow)=>({wrist,fingers,palm,elbow}),flat=(along,across)=>{const d=way(along,across);return [d[0],d[2]]};
 const curl=(a,b,c)=>[a,b,c],rest={thumb:[.02,.04,.04],index:curl(-.10,-.10,-.04),middle:curl(-.08,-.08,-.02),ring:curl(-.06,-.06,0),little:curl(-.04,-.04,.02)};
 Object.assign(shapes,{marr:{left:rest,right:rest},rookBar:{left:rest,right:rest}});
 const blocking={counter:{
  marr:{belt:at(1.62,.88,.915),face:flat(-.10,-1),turn:.62,chest:[-.50,.02],feet:[at(1.76,1.02,ankle),at(1.50,.92,ankle)],phase:.36,
   right:hand(at(1.325,.615,top+.052),way(-.22,-1,-.10),[.05,-1,.04],at(1.32,.95,1.33)),
   left:hand(at(1.80,.615,top+.040),way(.10,-1,-.05),[0,-1,0],at(1.90,.90,1.24))},
  rook:{belt:at(1.17,-.36,.80),face:flat(0,1),turn:.62,chest:[-.30,-.02],feet:[at(1.02,-.10,.36),at(1.32,-.10,.36)],phase:.11,
   left:hand(at(1.06,-.14,.93),way(.35,.90,-.10),[0,-1,0],at(1.00,-.42,1.02)),
   right:hand(at(1.555,.050,top+.040),way(-.05,.95,-.05),[0,-1,0],at(1.56,-.20,top+.075))}}};
 const eyes={marr:{counter:at(1.60,.48,1.50)},rook:{counter:at(1.17,-.09,1.50)}};
 const places={kade:[1.55,1.42,-5.2],coins:at(1.44,.24,top),cloth:at(.93,.45,top),mug:V.add(barCounter.mugAt,[0,.09,0]),door:[-2.4,1.6,1.2]};
 // Two fingertips settle on the coins, then carry them to Rook's side.
 const reach=barCounter.push,touch=hand(at(1.445,.570,top+.068),way(-.03,-1,-.30),[.02,-1,.10],at(1.72,.86,1.27)),give=hand(at(1.445,.570-reach,top+.068),way(-.03,-1,-.30),[.02,-1,.10],at(1.70,.72,1.26));
 const cover=hand(at(1.450,.065,top+.046),way(.0,1,-.08),[0,-1,0],at(1.49,-.18,top+.085));
 const cues={[line]:{shot:[['two',0],['coins',2.75],['marr',5.2],['two',9.7]],
  look:{marr:[[0,'rook'],[.62,'kade'],[1.75,'rook'],[2.35,'coins'],[3.75,'rook'],[6.3,'coins'],[7.05,'rook'],[9.9,'cloth'],[11.6,'rook']],
   rook:[[0,'marr'],[1.0,'kade'],[2.55,'marr'],[3.0,'coins'],[4.6,'marr'],[8.3,'coins'],[10.2,'marr'],[13.2,'kade'],[15.0,'marr']]},
  nod:{marr:[[.7,.95,1.2,1.6,-.055],[4.05,4.3,4.55,5.0,-.05],[5.5,5.75,5.95,6.4,-.05],[8.6,8.9,9.1,9.7,-.045]],rook:[[4.7,5.0,5.2,5.8,-.045],[9.9,10.2,10.4,11.0,-.06]]},
  brow:{marr:[[.5,.9,1.5,2.2,.55],[5.3,5.7,7.4,8.4,-.55],[8.6,9.0,9.8,11,.45]],rook:[[1.0,1.4,2.2,3,.3],[3.2,3.7,4.8,5.8,.65],[7.2,7.8,9.4,10.6,-.35]]},
  smile:{marr:[[3.9,4.4,4.9,5.6,.45],[9.3,10.0,13,17,.8]],rook:[[4.6,5.1,6.0,7.0,.35],[10.3,11,13.5,17,.6]]},
  lean:{marr:[[5.2,5.9,8.2,9.8,-.055]],rook:[[3.0,3.6,4.6,5.6,-.03]]},
  wipe:t=>1-smooth(t,1.5,2.2)+.8*smooth(t,10.4,11.6),
  pose:[['marr','left',touch,[2.25,2.95,4.4,5.1]],['marr','left',give,[3.05,4.15,4.4,5.1]],['rook','right',cover,[8.5,9.5,1e4,2e4]]]}};
 const shots={two:[[.02,1.37,-1.2],.585],marr:[[.012,1.42,-1.75],.31],coins:[[.10,1.095,-1.57],.25]};
 // A phone's task line crosses the top of the picture and its captions cover
 // the counter. Aim higher and wider at Marr, and lower at the coins.
 const low={two:0,marr:-.022,coins:.03},wider={marr:1.12},aside={marr:1,two:.45};
 const stageOf=()=>'counter',present=()=>['marr','rook'];
 const {model,reactions,actor}=company({blocking,eyes,places,names,cues,stageOf,present,shapeOf:role=>role==='rook'?'rookBar':role});
 const shotFor=(view,phone=false)=>(phone&&cues[view.line].phone||cues[view.line].shot).findLast(([,from])=>view.lineAge>=from)[0];
 function cameraFor(view,quiet){
  const surface=renderer.canvas,phone=surface?.clientHeight<=560,name=shotFor(view,phone),[mid,fov]=shots[name],wide=surface?.clientWidth/Math.max(1,surface?.clientHeight)||16/9;
  const framing=Math.max(1,Math.min(1.46,1.6/wide)),full=Math.tan(hall.plates.counter.fov/2),shape=1672/941;
  const tan=Math.min(full*.985,full*.985*shape/wide,Math.tan(fov/2)*framing*(phone&&wider[name]||1)*(quiet?1:1-.035*(1-Math.exp(-view.lineAge/9)))),v=tan/full/2,u=v*wide/shape;
  const keep=(x,k,edge)=>{const room=boothPainting.turnRoom(k*2*edge,edge);return clamp(x,.5-room,.5+room)},spot=hall.spot('counter',V.sub(mid,[0,phone?low[name]:0,0]));
  // The task card stays 390 pixels wide. The more of the window it fills,
  // the further Marr slides clear of it.
  if(!phone)spot[0]-=u*(aside[name]||0)*Math.max(0,1.78*(390/(surface?.clientWidth||1440)-.21));
  return hall.camera('counter',{at:[keep(spot[0],u,full*shape),keep(spot[1],v,full)],fov:2*Math.atan(tan)});
 }
 function party(view,quiet=false){
  let play=reactions(view);
  // Every line starts from the pose the last one ended in.
  if(view.from&&view.turnAge<.6)play=mix(view.from,play,smooth(view.turnAge,0,.6));
  view.play=play;play={...play};
  // He wipes the oak in small circles until he has something to say.
  const wiping=cues[view.line].wipe(view.lineAge),turn=view.clock*3.1,wipe=[.020*Math.cos(turn)*wiping,.026*Math.sin(turn)*wiping],d=way(...wipe);
  if(wiping>0){const q=play.marr.right;play.marr={...play.marr,right:{...q,wrist:V.add(q.wrist,d),elbow:V.add(q.elbow,V.mul(d,.4))}}}
  return {cast:present().map(role=>actor(role,view,play[role])),camera:cameraFor(view,quiet),slide:smooth(view.lineAge,3.05,4.15),wipe};
 }
 function render(moment,change){
  const view={scene:counterTalk,speaker:moment.speaker,line:cues[moment.line]?moment.line:line,lineAge:moment.lineAge,turnAge:moment.lineAge,clock:moment.clock,from:moment.from},r=renderer;
  const stage=Object.assign(party(view,!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches),change);
  moment.play=view.play;
  windowBooth.acting.warm(stage.cast.find(a=>a.role==='rook').fitted);
  r.fog=null;r.spaceDust=null;r.begin(stage.camera,barCounter.art,'#a5aeae',prefs.quality,null,{pos:[6000,10500,-4800],directional:true},1,null,view.clock);
  roomShader.around(r,'hearth',()=>{barCounter.draw(stage);for(const a of stage.cast){a.eye=stage.camera.eye;motorCast.draw(a,view.clock,r)}});
  r.finish(true);return stage;
 }
 function preload(){roomShader.prepare(renderer,'hearth');motorCast.preload(['rook']);storyCast.preload('marr');barCounter.preload()}
 const ready=()=>motorCast.has('rook')&&storyCast.ready('marr')&&barCounter.ready();
 return {touch,party,render,preload,ready,cues,blocking,places,shots,shotFor,stageOf,present,model,line};
})();
