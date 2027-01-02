'use strict';
// Silas Lonner's admission at Hearth. Kez Marr frees his boot from the
// footboard while Rook talks to him, Doctor Ilyan takes his name at the desk,
// and Kez shows Rook where he can wait. The arrival clock picks the moment, so
// a restored game opens on the same pose. Marks are metres in the hall's frame.
const arrivalTalk=(()=>{
 const {smooth,swell,glance,mix,speech}=windowBooth.acting,{company,packet,heldAt}=stairsTalk,hall=arrivalHall;
 const world=hall.toWorld,turned=q=>V.sub(world(q),world([0,0,0])),ankle=.115,{bed}=hall;
 const names={'Elias Rook':'rook','Sima Ilyan':'doctor','Freeport survivor':'kez'};
 const hand=(wrist,fingers,palm,elbow)=>({wrist,fingers,palm,elbow});
 const side=(q,at)=>V.add(q,at);
 // Silas lies on his back with his head to the left. His near hand has come
 // out from under the blanket and will not let go of Rook's sleeve.
 const patient=(at,held)=>({flat:side([.90,bed+.165,0],at),belt:[0,0,0],face:[0,1],feet:[side([.825,bed+.075,-.11],at),side([.80,bed+.075,.12],at)],ankles:[V.basis(-.30),V.basis(.42)],phase:.41,
  right:held?hand([-.255,1.150,.035],[-.50,-.10,-.86],[.25,-.96,-.05],[-.20,.90,.34]):hand(side([-.10,bed+.285,.085],at),[.45,-.10,-.88],[.05,-1,0],side([-.24,bed+.09,.33],at)),
  left:hand(side([-.02,bed+.12,-.26],at),[.95,-.05,.15],[0,-1,0],side([-.32,bed+.06,-.34],at))});
 const blocking={
  bay:{
   lonner:patient(hall.cart.bay,true),
   rook:{belt:[-.20,.895,-.60],face:[-.05,1],chest:[-.30,.02],feet:[[-.08,ankle,-.58],[-.34,ankle,-.68]],phase:.11,
    right:hand([-.335,1.165,-.135],[-.30,-.34,.88],[.05,-.94,-.34],[-.50,1.04,-.42]),
    left:hand([.080,1.080,-.150],[.16,-.16,.97],[-.05,-.98,-.16],[.14,1.05,-.44])},
   kez:{belt:[.76,.905,-.62],face:[-.02,1],chest:[-.34,-.02],feet:[[.90,ankle,-.58],[.62,ankle,-.68]],phase:.72,
    right:hand([.620,1.055,-.155],[.14,-.14,.98],[.05,-.98,-.14],[.50,1.05,-.46]),
    left:hand([.900,1.110,-.175],[-.10,-.20,.97],[-.05,-.97,-.20],[1.03,1.06,-.46])},
   // She steadies the trolley by its end rail while he works.
   porter:{belt:[1.44,.928,.04],face:[-1,.02],chest:[-.07,0],feet:[[1.47,.145,-.08],[1.50,.145,.17]],phase:.31,
    right:hand([1.175,1.020,-.150],[-.90,-.40,.05],[-.38,-.92,0],[1.42,1.07,-.29]),
    left:hand([1.175,1.020,.190],[-.90,-.40,-.05],[-.38,-.92,0],[1.42,1.07,.33])}
  },
  desk:{
   lonner:patient(hall.cart.desk,false),
   rook:{belt:[-.43,.90,-.33],face:[.62,.78],turn:.52,chest:[-.12,.03],feet:[[-.45,ankle,-.47],[-.37,ankle,-.19]],phase:.11,
    right:hand([-.245,1.050,.05],[.86,-.08,.22],[.02,-1,0],[-.48,1.05,-.02]),
    left:hand([-.31,.93,-.64],[.18,-.96,.05],[.60,-.10,.60],[-.53,1.06,-.70])},
   doctor:{belt:[.60,.89,-.46],face:[-.60,.80],turn:.52,chest:[-.08,-.02],feet:[[.56,ankle,-.32],[.62,ankle,-.60]],phase:.57,
    right:hand([.335,1.115,-.32],[-.62,.12,.68],[.50,.60,.42],[.56,1.02,-.62]),
    left:hand([.425,1.105,-.085],[-.80,.10,-.52],[.10,.72,-.60],[.70,1.02,-.10])}
  },
  window:{
   kez:{belt:[.72,.905,.62],face:[-.55,.84],chest:[-.03,-.02],feet:[[.82,ankle,.58],[.62,ankle,.74]],phase:.72,
    right:hand([.52,.89,.80],[-.03,-.98,.12],[.60,0,-.50],[.44,1.12,.60]),
    left:hand([.96,.92,.56],[.06,-.98,.10],[-.60,0,-.40],[1.02,1.12,.42])},
   rook:{belt:[.02,.905,.30],face:[.80,.60],chest:[-.02,.02],feet:[[.02,ankle,.18],[.06,ankle,.44]],phase:.11,
    right:hand([.10,.92,.56],[.08,-.98,.08],[-.20,0,-.80],[-.06,1.12,.60]),
    left:hand([.16,.92,.06],[.10,-.98,.08],[-.10,0,.80],[-.02,1.12,.02])}
  }
 };
 const eyes={rook:{bay:[-.37,1.52,-.16],desk:[-.28,1.655,-.20],window:[.08,1.67,.38]},kez:{bay:[.76,1.50,-.18],window:[.66,1.66,.72]},doctor:{desk:[.46,1.58,-.36]},
  lonner:{bay:[-.62,1.06,0],desk:side([-.62,1.06,0],hall.cart.desk)},porter:{bay:[1.36,1.58,.18]}};
 const [r0,r1,r2]=hall.reader;
 const places={boot:[.84,1.03,-.02],rail:[1.08,.96,0],grip:[-.30,1.15,-.05],knee:[.30,.98,0],patient:eyes.lonner.desk,paper:[.34,1.13,-.20],reader:[r0,r1+.05,r2],ward:[-3.0,1.5,1.4],night:[3.2,1.6,-1.2],
  leg:side([.44,1.0,0],hall.cart.desk),floor:[.05,.95,.10],bar:[3.9,1.9,-3.6],doors:[-3.2,1.6,2.6],roof:[-.9,4,0]};
 const lines=hearthArrivalLines,line=k=>lines[k][2];
 const [boot,sleeve,name,lonner,family,load,thumb,signed,address,bar]=lines.slice(2).map(row=>row[2]);
 const stages={[boot]:'bay',[sleeve]:'bay',[bar]:'window'};
 const stageOf=view=>view.line===line(1)?'bay':stages[view.line]||'desk';
 const present=view=>Object.keys(blocking[stageOf(view)]);
 // His hand going to the glass, and back to the edge of the counter.
 const press=hand([-.205,1.232,.085],[.84,-.50,.20],[-.10,-.98,-.05],[-.42,1.22,.05]);
 const offer=hand([.25,1.20,-.17],[-.86,-.12,.40],[.10,-.62,.72],[.54,1.05,-.46]);
 const cues={
  [line(1)]:{shot:'trolley',look:{rook:[[0,'lonner'],[2.6,'boot'],[3.6,'lonner']],kez:[[0,'boot']],porter:[[0,'boot']]},brow:{rook:[[0,.1,9,10,-.6]],kez:[[0,.1,9,10,-.4]]}},
  [boot]:{shot:[['foot',0],['trolley',4.15]],look:{kez:[[0,'porter'],[.75,'boot'],[1.45,'porter'],[2.2,'boot'],[3.6,'porter'],[4.75,'knee'],[5.2,'porter']],porter:[[0,'kez'],[.9,'boot'],[2.0,'kez'],[2.9,'boot'],[4.4,'kez']],rook:[[0,'lonner'],[1.0,'boot'],[2.4,'lonner'],[4.9,'kez'],[6.2,'lonner']]},
   nod:{kez:[[.0,.25,.45,.8,-.06],[2.45,2.7,2.9,3.3,-.05],[4.75,5.0,5.2,5.6,-.05]],porter:[[1.5,1.8,2.0,2.5,-.05],[5.4,5.7,5.9,6.4,-.05]],rook:[[5.6,5.9,6.2,6.8,-.04]]},
   brow:{kez:[[.0,.3,1.4,2.0,.65],[2.1,2.6,3.5,4.0,-.55],[4.1,4.5,5.6,6.6,.6]],rook:[[0,.2,4.6,5.2,-.6],[4.9,5.3,6.2,7.2,.5]]},smile:{kez:[[5.2,5.7,6.4,7.4,.35]],rook:[[5.5,6.0,6.8,7.8,.3]]},lean:{kez:[[.4,.9,3.0,3.8,-.05]]},
   pose:[['kez','right',hand([.665,1.085,-.150],[.18,-.14,.97],[.05,-.98,-.14],[.50,1.07,-.46]),[2.0,2.7,3.6,4.4]]]},
  [sleeve]:{shot:[['rook',0],['grip',1.95]],look:{rook:[[0,'lonner'],[2.35,'grip'],[3.45,'lonner'],[5.6,'grip'],[6.6,'lonner']],kez:[[0,'boot'],[1.6,'rook'],[3.4,'lonner']],porter:[[0,'boot'],[2.0,'rook']]},
   nod:{rook:[[.2,.45,.65,1.1,-.05],[1.35,1.6,1.8,2.2,-.05],[2.2,2.5,2.8,3.3,-.045]]},brow:{rook:[[.1,.4,1.2,1.7,.9],[2.0,2.4,3.4,4.4,.6]],kez:[[1.5,2.1,4,5,.5]]},smile:{rook:[[1.4,1.9,3.2,4.6,.5]]},lean:{rook:[[.1,.7,3.6,5.0,-.05]]},
   pose:[['rook','right',hand([-.330,1.195,-.130],[-.28,-.28,.90],[.05,-.94,-.34],[-.56,1.19,-.39]),[2.3,2.65,2.9,3.4]]]},
  [name]:{shot:[['two',0],['doctor',2.25],['two',5.2]],look:{doctor:[[0,'rook'],[2.0,'paper'],[2.6,'rook'],[4.1,'patient'],[4.9,'rook'],[5.35,'paper'],[6.3,'rook']],rook:[[0,'patient'],[.75,'doctor'],[4.3,'patient'],[5.1,'doctor'],[5.6,'paper'],[6.5,'doctor']]},
   nod:{doctor:[[.7,.95,1.2,1.6,-.055],[2.4,2.65,2.85,3.2,-.05],[4.1,4.35,4.5,4.9,-.045],[6.2,6.45,6.6,7.0,-.04]],rook:[[1.4,1.7,1.9,2.4,-.05]]},
   brow:{doctor:[[.6,1.0,1.9,2.4,.5],[2.4,2.8,3.4,3.9,.75],[5.2,5.6,6.4,7.2,-.45]],rook:[[0,.3,2.4,3.2,-.55]]},smile:{doctor:[[.8,1.3,2.0,2.8,.42],[6.2,6.6,7.2,8.2,.3]]},lean:{doctor:[[2.3,2.9,3.8,4.8,-.05]]},
   pose:[['doctor','left',hand([.405,1.165,-.075],[-.80,.22,-.50],[.10,.70,-.60],[.70,1.05,-.10]),[5.2,5.6,6.3,7.0]]]},
  [lonner]:{shot:[['rook',0],['two',3.55]],look:{rook:[[0,'doctor'],[1.9,'leg'],[2.7,'doctor'],[3.1,'leg'],[3.85,'doctor'],[4.9,'patient'],[5.7,'doctor']],doctor:[[0,'rook'],[1.4,'paper'],[2.4,'rook'],[2.9,'leg'],[3.8,'rook'],[5.2,'paper']]},
   nod:{rook:[[.3,.55,.75,1.2,-.05],[2.3,2.55,2.8,3.2,-.05],[4.1,4.35,4.55,5.0,-.05]],doctor:[[1.5,1.8,2.0,2.5,-.05],[4.4,4.7,4.9,5.4,-.05]]},
   brow:{rook:[[.2,.5,1.4,2.0,-.35],[2.3,2.7,3.4,4.0,.55],[4.0,4.4,5.4,6.4,.7]],doctor:[[2.6,3.0,4.0,4.8,.55]]},smile:{doctor:[[4.6,5.1,6.0,7.0,.35]]},lean:{rook:[[2.2,2.8,3.6,4.6,-.03]]},
   pose:[['rook','right',hand([-.16,1.20,-.17],[.60,.34,-.55],[.10,.80,.40],[-.50,1.10,-.04]),[2.35,2.85,3.5,4.2]]]},
  [family]:{shot:[['doctor',0],['two',4.75]],look:{doctor:[[0,'rook'],[1.15,'ward'],[2.0,'rook'],[3.1,'patient'],[3.8,'rook']],rook:[[0,'doctor'],[1.3,'leg'],[2.1,'doctor'],[4.95,'floor'],[6.3,'doctor'],[7.4,'floor']]},
   nod:{doctor:[[.7,.95,1.2,1.6,-.05],[1.5,1.8,2.0,2.5,-.05],[4.1,4.4,4.6,5.1,.04],[6.3,6.6,6.8,7.3,-.045]],rook:[[2.0,2.3,2.5,3.0,-.05]]},
   brow:{doctor:[[.6,1.0,1.9,2.6,.4],[3.0,3.4,4.4,5.0,.8],[4.8,5.2,7.0,8.2,.65]],rook:[[4.7,5.3,7.6,9,-.65]]},smile:{doctor:[[1.2,1.7,2.4,3.0,.4]],rook:[[1.6,2.1,2.7,3.4,.32]]},lean:{doctor:[[3.0,3.7,6.6,8,-.05]]},
   pose:[['doctor','right',hand([.27,1.17,-.27],[-.70,.25,.55],[-.15,.92,.30],[.55,1.05,-.60]),[4.8,5.3,6.6,7.6]]]},
  [load]:{shot:[['two',0],['rook',1.75],['two',6.6]],look:{rook:[[0,'doctor'],[.7,'patient'],[1.5,'doctor'],[2.4,'floor'],[3.4,'doctor'],[4.6,'patient'],[5.7,'floor'],[6.8,'doctor']],doctor:[[0,'rook'],[4.9,'patient'],[6.0,'rook']]},
   nod:{rook:[[.1,.35,.55,1.0,-.045],[1.9,2.2,2.4,2.9,-.04],[3.6,3.9,4.1,4.6,.05],[5.4,5.7,6.1,6.8,-.06]],doctor:[[2.9,3.2,3.4,3.9,-.05],[6.4,6.8,7.0,7.6,-.05]]},
   brow:{rook:[[.1,.5,1.3,1.8,.35],[3.4,3.8,4.6,5.0,.75],[4.9,5.3,6.4,7.8,-.55]],doctor:[[3.6,4.2,6.4,7.8,.55]]},smile:{rook:[[3.4,3.9,4.7,5.4,.5]],doctor:[[6.4,7.0,8,9.4,.35]]},lean:{rook:[[4.6,5.3,6.6,8,-.04]]},
   pose:[['rook','right',hand([-.18,1.115,-.10],[.80,.20,.20],[-.10,.86,.30],[-.48,1.08,-.02]),[3.5,3.95,5.0,5.9]]]},
  [thumb]:{shot:[['two',0],['glass',1.15],['doctor',4.55]],look:{doctor:[[0,'rook'],[.45,'reader'],[1.9,'rook'],[2.6,'reader'],[3.3,'rook'],[4.2,'patient'],[4.9,'rook']],rook:[[0,'doctor'],[.8,'reader'],[3.4,'patient'],[4.4,'doctor']]},
   nod:{doctor:[[.2,.45,.6,1.0,-.05],[1.3,1.55,1.75,2.2,-.05],[3.4,3.65,3.85,4.3,-.045],[4.9,5.15,5.35,5.9,-.05]],rook:[[4.6,4.9,5.1,5.6,-.04]]},
   brow:{doctor:[[.1,.4,1.6,2.2,.4],[2.8,3.2,4.0,4.5,.4],[4.7,5.0,6.0,7.2,.8]],rook:[[.8,1.3,2.8,3.6,-.4]]},smile:{doctor:[[5.0,5.6,6.6,8,.3]]},lean:{doctor:[[2.8,3.5,5.6,7,-.04]]},
   pose:[['doctor','right',offer,[.15,.55,1.7,2.4]],['rook','right',press,[1.35,2.05,4.3,5.0]]]},
  [signed]:{shot:[['rook',0],['two',2.45]],look:{rook:[[0,'doctor'],[1.7,'patient'],[2.45,'doctor'],[2.8,'patient'],[4.2,'doctor']],doctor:[[0,'rook'],[2.9,'patient'],[3.9,'rook']]},
   nod:{rook:[[.3,.55,.75,1.2,-.05],[1.75,2.0,2.3,2.8,-.06]],doctor:[[1.1,1.4,1.6,2.1,-.05],[3.1,3.4,3.7,4.3,-.06]]},brow:{rook:[[.2,.6,1.2,1.6,.35],[1.7,2.0,3.2,4.4,-.7]],doctor:[[2.0,2.5,3.8,5,.6]]},smile:{doctor:[[3.2,3.8,5,6.4,.5]]},lean:{rook:[[1.6,2.1,3.4,4.6,-.05]]}},
  [address]:{shot:[['doctor',0],['two',2.7]],look:{doctor:[[0,'rook'],[1.5,'night'],[2.35,'rook'],[4.1,'paper'],[4.6,'rook'],[6.2,'patient']],rook:[[0,'doctor'],[1.7,'night'],[2.6,'doctor'],[5.4,'patient']]},
   nod:{doctor:[[.7,.95,1.15,1.6,-.05],[1.8,2.05,2.2,2.6,-.045],[3.3,3.6,3.8,4.3,-.05],[4.6,4.9,5.1,5.7,-.06]],rook:[[2.2,2.5,2.7,3.2,-.05],[5.2,5.5,5.8,6.4,-.06]]},
   brow:{doctor:[[.6,1.0,1.9,2.5,.35],[2.6,3.0,4.2,5.4,.75]],rook:[[2.8,3.4,5.0,6.2,.4]]},smile:{doctor:[[3.2,3.8,5.2,7,.6]],rook:[[4.4,5.0,6.2,8,.42]]},lean:{doctor:[[2.6,3.2,4.6,5.8,-.04]]},
   pose:[['doctor','right',hand([.36,1.19,-.36],[.42,.42,.62],[-.55,.55,.40],[.60,1.02,-.66]),[1.35,1.8,2.3,2.9]]]},
  [bar]:{shot:[['window',0],['kez',3.05],['window',5.0]],look:{kez:[[0,'rook'],[.55,'bar'],[1.7,'rook'],[2.0,'doors'],[2.75,'rook'],[3.3,'bar'],[4.3,'rook'],[4.95,'doors'],[6.1,'rook']],rook:[[0,'kez'],[1.0,'bar'],[2.5,'kez'],[3.7,'bar'],[4.7,'kez'],[5.4,'doors'],[6.6,'bar']]},
   nod:{kez:[[.6,.85,1.0,1.4,-.045],[2.2,2.45,2.6,3.0,-.05],[3.5,3.75,3.95,4.4,-.05],[4.9,5.2,5.4,5.9,-.05]],rook:[[4.0,4.3,4.5,5.0,-.05],[6.2,6.5,6.8,7.5,-.06]]},
   brow:{kez:[[.4,.8,1.6,2.2,.5],[3.0,3.4,4.2,4.8,.55],[4.6,5.0,6.0,7.2,.35]],rook:[[.8,1.3,2.6,3.4,.45]]},smile:{kez:[[4.4,5.0,6.4,8,.42]],rook:[[5.6,6.2,7.6,10,.4]]},lean:{kez:[[.4,1.0,2.4,3.2,-.03]]},
   pose:[['kez','left',hand([1.345,1.330,.440],[.96,.06,-.26],[-.05,-.95,-.10],[1.13,1.16,.52]),[.45,1.0,1.7,2.4]],['kez','left',hand([1.330,1.310,.420],[.95,.03,-.30],[-.05,-.95,-.10],[1.13,1.14,.50]),[3.05,3.7,4.4,5.2]],
    ['kez','right',hand([.40,1.20,.86],[-.72,.30,.50],[.20,.55,.70],[.42,1.06,.60]),[2.0,2.35,2.7,3.1]]]}
 };
 for(const cue of Object.values(cues))cue.look.lonner??=[[0,'roof']];
 // Every camera turns and zooms at the painter's eye. The low framing keeps
 // faces and hands above a phone's caption.
 const shots={trolley:['bay',[.18,1.23,0],.56],foot:['bay',[.98,1.32,-.1],.40],rook:['bay',[-.42,1.36,-.2],.27],grip:['bay',[-.38,1.24,0],.36],
  two:['desk',[.06,1.36,-.40],.49],doctor:['desk',[.42,1.50,-.38],.25],rookDesk:['desk',[-.30,1.56,-.38],.25],glass:['desk',[.05,1.25,-.25],.47],window:['bay',[.66,1.48,.6],.46],kez:['bay',[.80,1.55,.66],.28]};
 // A phone's caption covers more of the counter, so it moves in on the hands.
 const near={glass:[[-.04,1.22,-.1],.330]};
 // How much lower a phone aims, in metres.
 const low={trolley:.12,foot:.07,rook:.15,grip:.08,two:.05,doctor:.04,rookDesk:.04,glass:.07,window:.10,kez:.05};
 function shotFor(view){
  const {shot}=cues[view.line],name=typeof shot==='string'?shot:shot.findLast(([,at])=>view.lineAge>=at)[0];
  return name==='rook'&&stageOf(view)==='desk'?'rookDesk':name;
 }
 function cameraFor(view,quiet){
  const name=shotFor(view),surface=renderer.canvas,phone=surface?.clientHeight<=560,[set]=shots[name],[mid,fov]=phone&&near[name]||shots[name].slice(1);
  const wide=surface?.clientWidth/Math.max(1,surface?.clientHeight)||16/9,framing=Math.max(1,Math.min(1.46,1.6/wide));
  // The painting ends where its painter stopped, so an extreme screen turns
  // back toward the middle instead of looking past its edge.
  const plate=hall.plates[set],full=Math.tan(plate.fov/2),tan=Math.min(full*.985,full*.985*(1672/941)/wide,Math.tan(fov/2)*framing*(quiet?1:1-.035*(1-Math.exp(-view.lineAge/9))));
  const v=tan/full/2,u=v*wide/(1672/941),keep=(x,k)=>clamp(x,k+.012,1-k-.012),at=hall.spot(set,V.sub(mid,[0,phone?low[name]:0,0]));
  return hall.camera(set,{at:[u>=.488?.5:keep(at[0],u),v>=.488?.5:keep(at[1],v)],fov:2*Math.atan(tan)});
 }
 function lying(role,view,seat,fitted,play){
  const up=turned([-1,0,0]),front=turned([0,1,0]),frame=[V.cross(up,front),up,front],breath=Math.sin(view.clock*1.25+seat.phase*9);
  return {role,fitted,frame,feet:seat.feet.map(world),ankles:seat.ankles,pos:world(seat.flat),yaw:0,restHands:true,press:0,phase:seat.phase,bareHands:.9,
   marks:{belt:V.add(world(seat.flat),V.mul(up,.93)),chest:[0,.012*breath,0],neck:[0,0,0],arms:['left','right'].map(k=>({elbow:world(play[k].elbow),clavicle:[0,0]})),head:[-.12+.02*Math.sin(view.clock*.31),.12,.05]},
   hands(k){const h=play[k<0?'left':'right'];return {wrist:world(h.wrist),fingers:turned(h.fingers),palm:turned(h.palm)}},look:play.look,brow:-.25,smile:0,jaw:.07+.02*breath,closed:1};
 }
 // Silas wears a long loose coat. On his back it falls flat between his ribs
 // and his shins, so press the front of it down toward the mattress.
 function settle(role,{xyz,first,second}){
  if(role!=='lonner')return;
  const arm=b=>b>=2&&b<=4||b>=8&&b<=10||b>=68;
  for(let i=0,j=0;i<first.length;i++,j+=3){
   const y=xyz[j+1];if(y>1.40||y<.14||arm(first[i])||arm(second[i]))continue;
   const k=1-.42*(1-smooth(y,1.02,1.36))*smooth(y,.14,.34);
   xyz[j+2]=-.10+(xyz[j+2]+.10)*(xyz[j+2]>-.10?k:1);
  }
 }
 const {model,reactions,actor}=company({blocking,eyes,places,names,cues,stageOf,present,lying,settle,
  shapeOf:(role,stage)=>role==='lonner'?stage==='bay'?'lonnerGrip':'lonner':role==='kez'&&stage==='window'?'kezPoint':role==='rook'?stage==='bay'?'rookKneel':'rook':role});
 function party(view,quiet=false){
  let play=reactions(view);
  if(view.from&&view.turnAge<.6)play=mix(view.from,play,smooth(view.turnAge,0,.6));
  return {cast:present(view).map(role=>actor(role,view,play[role])),camera:cameraFor(view,quiet)};
 }
 function dress(stage,view){
  for(const a of stage.cast){a.eye=stage.camera.eye;motorCast.draw(a,view.clock,renderer)}
  const a=stageOf(view)==='desk'&&stage.cast.find(({role})=>role==='doctor');
  if(a){const {pos,axes}=heldAt(a,'left');renderer.mesh('Lonner admission slip',packet,pos,.86,axes,30)}
 }
 const reading=view=>view.line===thumb?smooth(view.lineAge,2.1,2.5)*(1-smooth(view.lineAge,4.1,4.8)):view.line===signed||view.line===address?.25:0;
 function spots(view){
  const stage=stageOf(view),out=stage==='window'?[]:hall.wheels(hall.cart[stage]);
  if(stage!=='desk')for(const role of present(view)){
   const {feet,belt,flat}=blocking[stage][role];if(flat)continue;
   for(const [x,,z] of feet)out.push([x,z+.05,.11,.17,.68]);out.push([belt[0],belt[2]+.05,.36,.30,.34]);
  }
  return out;
 }
 const show=(view,stage)=>hall.render(shots[shotFor(view)][0],stage.camera,view.clock,{spots:spots(view),trolley:stageOf(view)!=='window',level:reading(view)},()=>dress(stage,view));
 // The moment on the arrival clock. Everything follows from the time alone,
 // so a restored game or a second film worker reaches the same frame.
 function at(t){
  const index=lines.findLastIndex(([from])=>t>=from),[from,speaker,words]=lines[index],[before,who,last]=lines[index-1]||[];
  const view={scene:arrivalTalk,speaker,line:words,lineAge:t-from,turnAge:t-from,clock:t,from:null};
  const old=cues[last]&&{speaker:who,line:last,lineAge:from-before,turnAge:from-before,clock:from};
  if(old&&view.turnAge<.6&&stageOf(old)===stageOf(view))view.from=reactions(old);
  if(names[speaker]){const heard=AudioDeck.recordedTime?.(VoiceBank.key(words,speaker));if(heard!=null)view.lineAge=heard}
  return view;
 }
 const opens=21,live=t=>t>=opens;
 const guests=['lonner','kez','doctor'],leads=['rook','porter'];
 function preload(){motorCast.preload(leads);guests.forEach(storyCast.preload);hall.preload();Art.cache('art/ashby-paper.webp')}
 const ready=t=>live(t)&&leads.every(motorCast.has)&&guests.every(storyCast.ready)&&['bay','desk'].every(hall.ready)&&!!Art.image('art/ashby-paper.webp');
 function render(t){
  const view=at(t);show(view,party(view,!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches));return true;
 }
 return {at,party,show,render,preload,ready,cues,blocking,places,shots,present,stageOf,shotFor,model};
})();
