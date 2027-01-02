'use strict';
// Kade introduces Rook to Petra Ilan in the arrivals bar on the last evening.
// The empty room is one painting, projected from the oak in front of them.
const barDelegation=(()=>{
 const {smooth,step,warm,mix,paintings}=windowBooth.acting,{company,shapes}=stairsTalk,hall=arrivalHall,{root,blank,push,backdrop}=hall.kit,art='art/hearth-delegation.webp',ankle=.115,wide=1672,tall=941;
 hall.plates.delegation={art,eye:[0,1.53,0],pitch:-.1055,fov:.60,lamps:[[-1.05,2.00,-.45,1.15],[1.55,2.15,-2.9,.60],[.35,1.85,-.35,.90]]};
 const names={'Nami Kade':'kade','Petra Ilan':'petra','Elias Rook':'rook'};
 const hand=(wrist,fingers,palm,elbow)=>({wrist,fingers,palm,elbow}),down=(x,z,out)=>hand([x,.885,z+.04],[-.03*out,-1,.10],[-out,0,-.10],[x+.05*out,1.12,z-.10]);
 const loose=k=>({thumb:[.05,.08,.08],index:[.10*k,.16*k,.10*k],middle:[.14*k,.20*k,.12*k],ring:[.18*k,.24*k,.14*k],little:[.20*k,.26*k,.16*k]});
 Object.assign(shapes,{rookGreets:{left:loose(.5),right:loose(.55)},petra:{left:loose(1),right:loose(.55)},kadeOpen:{left:loose(.45),right:loose(.45)}});
 const blocking={delegation:{
  rook:{belt:[-.52,.955,-1.66],face:[1,.50],turn:.84,chest:[-.02,.01],feet:[[-.56,ankle,-1.52],[-.46,ankle,-1.80]],phase:.11,
   right:hand([-.60,.90,-1.36],[.10,-1,.06],[.10,0,-1],[-.72,1.14,-1.44]),
   left:hand([-.36,.90,-1.86],[.10,-1,.04],[-.20,0,1],[-.48,1.14,-1.92])},
  kade:{belt:[-.005,.925,-1.92],face:[.16,1],turn:.86,chest:[-.02,-.01],feet:[[-.13,ankle,-1.90],[.12,ankle,-1.96]],phase:.26,
   right:down(-.27,-1.88,-1),left:down(.27,-1.88,1)},
  petra:{belt:[.56,.925,-1.68],face:[-1,.42],turn:.84,chest:[-.01,-.01],feet:[[.56,ankle,-1.84],[.54,ankle,-1.54]],phase:.58,
   right:hand([.44,.885,-1.90],[-.08,-1,.03],[.12,0,1],[.55,1.12,-1.93]),
   left:hand([.62,.885,-1.40],[-.06,-1,.05],[-.10,0,-1],[.72,1.12,-1.46])}}};
 const eyes={rook:[-.43,1.69,-1.60],kade:[.01,1.63,-1.83],petra:[.46,1.62,-1.63]};
 const places={window:[1.9,1.75,-3.6],board:[-2.6,2.0,-4.8],ward:[-1.35,1.50,-.35],hands:[.0,1.12,-1.52],bar:[-1.9,1.15,-2.2]};
 const [envoy,introduction,free]=['envoy','introduction','free'].map(key=>sphereTalk[key][1]);
 // Both of Kade's hands present Petra, then one turns to Rook.
 const showLeft=hand([.115,1.15,-1.60],[.86,.10,.34],[-.12,.96,.24],[.27,.98,-1.80]),showRight=hand([-.045,1.12,-1.57],[.92,.02,.30],[-.05,.92,.38],[-.22,.98,-1.76]);
 const toRook=hand([-.20,1.16,-1.60],[-.88,.10,.30],[.12,.96,.24],[-.32,.98,-1.84]);
 // The two right hands meet palm to palm, a little in front of Kade.
 const shake=t=>.012*Math.sin((t-7.35)*7.2)*smooth(t,7.3,7.6)*(1-smooth(t,8.5,8.9));
 const his=hand([-.050,1.125,-1.575],[1,.03,-.06],[.05,0,-1],[-.40,1.06,-1.47]),hers=hand([.046,1.130,-1.625],[-1,.02,.06],[-.05,0,1],[.36,1.06,-1.66]);
 const cues={
  [envoy]:{shot:[['all',0],['petra',2.95],['all',4.55]],
   look:{kade:[[0,'rook'],[1.35,'petra'],[2.35,'rook'],[3.4,'petra'],[4.7,'petra'],[5.2,'rook'],[6.1,'petra']],rook:[[0,'kade'],[1.5,'petra'],[2.6,'kade'],[3.3,'petra'],[5.4,'kade'],[6.0,'petra']],petra:[[0,'kade'],[.9,'rook'],[3.0,'kade'],[3.8,'rook'],[4.8,'kade'],[5.4,'rook']]},
   nod:{kade:[[.3,.55,.75,1.2,-.04],[1.4,1.65,1.85,2.3,-.045],[5.3,5.55,5.75,6.2,-.05]],rook:[[1.9,2.2,2.4,3.0,-.05]],petra:[[3.7,4.0,4.2,4.7,-.04]]},
   brow:{kade:[[.2,.6,1.5,2.3,.40],[5.1,5.5,6.4,7.4,.35]],rook:[[5.3,5.7,6.6,7.8,.45]],petra:[[1.4,1.8,2.6,3.3,.25]]},
   smile:{kade:[[-1,0,30,40,.50]],rook:[[1.6,2.3,30,40,.40]],petra:[[1.5,2.3,30,40,.45]]},lean:{},
   pose:[['kade','left',showLeft,[1.0,1.55,4.5,5.1]],['kade','right',showRight,[1.05,1.65,2.9,3.6]],['kade','right',toRook,[4.95,5.45,6.5,7.3]]]},
  [introduction]:{shot:[['petra',0],['rook',3.55],['petra',5.45],['all',7.05]],
   look:{petra:[[0,'rook'],[1.75,'window'],[2.6,'rook'],[3.0,'board'],[4.0,'rook'],[5.8,'window'],[6.7,'rook'],[7.7,'hands'],[8.3,'rook']],rook:[[0,'petra'],[3.2,'board'],[4.1,'petra'],[6.0,'window'],[6.9,'petra'],[7.5,'hands'],[8.2,'petra']],kade:[[0,'petra'],[3.7,'rook'],[5.0,'petra'],[7.3,'rook'],[8.6,'petra']]},
   nod:{petra:[[.35,.6,.8,1.2,-.035],[4.0,4.25,4.5,5.0,-.055],[6.4,6.65,6.85,7.3,-.05],[8.7,8.95,9.15,9.6,-.05]],rook:[[4.9,5.2,5.4,6.0,-.05],[8.5,8.8,9.0,9.6,-.05]],kade:[[6.8,7.1,7.3,7.8,-.04]]},
   brow:{petra:[[2.6,3.1,4.6,5.4,-.18],[5.7,6.1,7.0,7.8,.55]],rook:[[3.4,4.0,5.6,6.4,-.15],[6.3,6.8,7.8,9.0,.40]],kade:[[3.9,4.4,5.4,6.2,.15]]},
   smile:{petra:[[-3,-2,30,40,.30],[5.9,6.7,30,40,.25]],rook:[[-3,-2,30,40,.40],[6.6,7.4,30,40,.22]],kade:[[-3,-2,30,40,.62]]},lean:{rook:[[6.8,7.5,8.7,9.6,-.16]],petra:[[6.7,7.4,8.7,9.6,-.15]]},
   pose:[['petra','right',hers,[6.75,7.35,8.75,9.45]],['rook','right',his,[6.85,7.40,8.75,9.45]]]},
  [free]:{shot:[['rook',0],['all',1.15]],
   look:{rook:[[0,'petra'],[1.15,'ward'],[2.9,'petra'],[3.6,'kade']],petra:[[0,'rook'],[1.7,'ward'],[2.7,'rook']],kade:[[0,'rook'],[1.8,'ward'],[2.6,'rook'],[4.0,'petra']]},
   nod:{rook:[[.3,.55,.75,1.1,-.045],[1.3,1.55,1.7,2.1,.05],[3.4,3.7,3.9,4.4,-.045]],petra:[[.9,1.2,1.4,1.9,-.05]],kade:[[3.7,4.0,4.2,4.8,-.04]]},
   brow:{rook:[[1.0,1.4,2.4,3.2,.50]],kade:[[2.9,3.3,4.4,5.6,.55]],petra:[[2.6,3.0,3.8,4.8,.30]]},
   smile:{rook:[[-3,-2,30,40,.60]],petra:[[-3,-2,30,40,.50]],kade:[[-3,-2,30,40,.66]]},lean:{},
   pose:[['rook','left',hand([-.27,1.31,-1.50],[-.06,.98,.14],[.25,-.10,.96],[-.24,1.05,-1.70]),[1.05,1.55,2.5,3.2]]]}
 };
 // A shot is a point in the room and the height of the picture around it.
 const shots={all:[[.02,1.36,-1.70],.590],petra:[[.44,1.50,-1.68],.335],rook:[[-.40,1.53,-1.66],.335]};
 const low={all:0,petra:.035,rook:.035},wider={petra:1.10,rook:1.10};
 const stageOf=()=>'delegation',present=()=>['kade','rook','petra'];
 const {model,reactions,actor}=company({blocking,eyes,places,names,cues,stageOf,present,shapeOf:role=>({rook:'rookGreets',kade:'kadeOpen'})[role]||role});
 const shotFor=view=>cues[view.line].shot.findLast(([,from])=>view.lineAge>=from)[0];
 function cameraFor(view,quiet){
  const surface=renderer.canvas,phone=surface?.clientHeight<=560,aspect=surface?.clientWidth/Math.max(1,surface?.clientHeight)||16/9,name=shotFor(view),[mid,fov]=shots[name];
  const full=Math.tan(hall.plates.delegation.fov/2),shape=wide/tall,framing=Math.max(1,Math.min(1.46,1.6/aspect));
  const tan=Math.min(full*.985,full*.985*shape/aspect,Math.tan(fov/2)*framing*(phone&&wider[name]||1)*(quiet?1:1-.03*(1-Math.exp(-view.lineAge/9))));
  const spot=hall.spot('delegation',V.sub(mid,[0,phone?low[name]:0,0]));
  return hall.camera('delegation',{at:boothPainting.within(spot,hall.camera('delegation',{fov:1}).basis,full,tan,aspect),fov:2*Math.atan(tan)});
 }
 function party(view,quiet=false){
  let play=reactions(view);
  // Every line starts from the pose the last one ended in.
  if(view.from&&view.turnAge<.6)play=mix(view.from,play,smooth(view.turnAge,0,.6));
  view.play=play;play={...play};
  if(view.line===introduction){const d=[0,shake(view.lineAge),0];for(const role of ['rook','petra'])play[role]={...play[role],right:{...play[role].right,wrist:V.add(play[role].right.wrist,d)}}}
  const cast=present().map(role=>actor(role,view,play[role]));
  // Somebody who is listening smiles with the lips together.
  for(const a of cast)a.speech??={jaw:0,spread:.12,round:0,press:.62};
  return {cast,camera:cameraFor(view,quiet)};
 }
 // The oak along the bottom of the painting stands in front of their coats.
 function oak(){
  const m=blank(art),z=-1.02,{eye}=hall.plates.delegation,at=(x,y)=>{const d=hall.ray('delegation',x/wide,y/tall);return V.add(eye,V.mul(d,(z-eye[2])/d[2]))},n=16;
  for(let i=0;i<n;i++)for(const [a,b] of [[0,0],[1,1],[1,0],[0,0],[0,1],[1,1]]){const x=(i+a)/n*wide,y=b?tall:896.5;push(m,at(x,y),[0,0,1],[.30,.30,.30],[x/wide,y/tall])}
  return m;
 }
 const meshes=new Map(),keep=(key,make)=>{if(!meshes.has(key))meshes.set(key,make());return meshes.get(key)};
 // The talking is painted. The handshake stays live.
 const near=[[.98,.5,.2],[.91,.5,.08]],full=[[1,.5,.5],[.95,.5,.4]];
 const canvases=paintings('delegation',{
  [envoy]:[['all',0,full]],[introduction]:[['petra-remembers',0,near],['rook-listens',3.55,near],['petra-glad',5.45,near],[null,7.05]],[free]:[['rook-listens',0,near],['rook-grins',2.1,near],['all',4.2,full]]
 });
 function render(view,dt){
  step(view,dt);
  const picture=canvases.plate(view);if(picture)return canvases.render(picture,view);
  const r=renderer,stage=party(view,!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches),by=role=>stage.cast.find(a=>a.role===role);
  warm(by('rook').fitted);warm(by('kade').fitted,'kadeStanding');warm(by('petra').fitted,'petra');
  r.fog=null;r.spaceDust=null;r.begin(stage.camera,art,'#a5aeae',prefs.quality,null,{pos:[6000,10500,-4800],directional:true},1,null,view.clock);
  roomShader.around(r,'hearth',()=>{
   for(const [key,make] of [['painting',()=>backdrop('delegation')],['oak',oak]])r.mesh('bar delegation '+key,()=>keep(key,make),hall.toWorld([0,0,0]),1,root,30);
   for(const a of stage.cast){a.eye=stage.camera.eye;motorCast.draw(a,view.clock,r)}
   // She still wears the star from the ceremony.
   const pin=windowBooth.pinned(by('kade'));r.mesh('Solitary Star on Kade',windowBooth.solitaryStar,pin.pos,1,pin.axes,30);
  });
  r.finish(true);return stage;
 }
 const open=(speaker,line,previous)=>({scene:barDelegation,speaker,line,lineAge:0,turnAge:0,clock:previous?.clock??0,from:previous?.scene===barDelegation?previous.play:null});
 function preload(){canvases.preload();roomShader.prepare(renderer,'hearth');motorCast.preload(['rook','kade']);storyCast.preload('petra');Art.cache(art)}
 const ready=()=>['rook','kade'].every(role=>motorCast.has(role))&&storyCast.ready('petra')&&!!Art.image(art);
 return {open,party,render,plate:canvases.plate,pictures:canvases.art,preload,ready,cues,blocking,shots,model,art};
})();
