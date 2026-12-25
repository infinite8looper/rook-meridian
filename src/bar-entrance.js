'use strict';
// Rook steps in out of the rain and finds the arrivals bar. Marr is wiping the
// far end of his counter, two of the port's evening shift have their stools,
// and somebody already has the last table. One painting of the empty room is
// projected from the doorway. Marks are read off the painting: a point on it
// and a height in the room give the place to stand.
const barEntrance=(()=>{
 const {smooth}=windowBooth.acting,{company}=stairsTalk,hall=arrivalHall,{root,blank,push,backdrop}=hall.kit,art='art/hearth-entrance.webp',ankle=.115,top=1.10;
 hall.plates.entrance={art,eye:[0,1.60,0],pitch:-.0853,fov:.60,lamps:[[-1.95,2.15,-4.9,1.75],[.30,2.40,-2.60,1.15],[1.95,2.10,-4.1,1.00]]};
 const at=(u,v,h)=>{const {eye}=hall.plates.entrance,d=hall.ray('entrance',u,v);return V.add(eye,V.mul(d,(h-eye[1])/d[1]))};
 // The counter's edges in the painting, from the near end to the far one.
 const drinkers=[[.129,.700],[.214,.641],[.300,.577],[.386,.514],[.457,.463],[.479,.447]].map(([u,v])=>at(u,v,top));
 const barman=[[0,.586],[.107,.549],[.214,.511],[.307,.478],[.400,.444],[.470,.4375]].map(([u,v])=>at(u,v,top));
 const along=(edge,z)=>{const i=clamp(edge.findIndex(q=>q[2]<z),1,edge.length-1),a=edge[i-1],b=edge[i];return a[0]+(b[0]-a[0])*(z-a[2])/(b[2]-a[2])};
 const hand=(wrist,fingers,palm,elbow)=>({wrist,fingers,palm,elbow});
 // Somebody on a stool rests both hands on the edge of the oak.
 function seated(z,turn,phase,spread=.17){
  const x=along(drinkers,z),wrist=s=>[x-.035,top+.045,z+s*spread*.45],elbow=s=>[x+.24,.96,z+s*(spread+.06)];
  return {belt:[x+.21,.80,z],face:[-1,turn],turn:.55,chest:[-.09,.02],feet:[[x-.02,.36,z+.13],[x-.02,.36,z-.13]],phase,
   left:hand(wrist(1),[-1,-.05,-.35],[0,-1,0],elbow(1)),right:hand(wrist(-1),[-1,-.05,.35],[0,-1,0],elbow(-1))};
 }
 const [near,far]=['clerk','fitter'];
 const stools=[-4.38,-6.71],marrZ=-6.35,oak=along(barman,marrZ),door=[1.42,0,-3.60];
 const blocking={entrance:{
  marr:{belt:[oak-.27,.915,marrZ],face:[1,.42],turn:.60,chest:[-.16,.02],feet:[[oak-.34,ankle,marrZ+.13],[oak-.36,ankle,marrZ-.13]],phase:.36,
   right:hand([oak+.06,top+.052,marrZ-.08],[.95,-.08,.25],[0,-1,0],[oak-.10,1.24,marrZ-.36]),
   left:hand([oak+.05,top+.045,marrZ+.25],[.90,-.05,.35],[0,-1,0],[oak-.14,1.24,marrZ+.40])},
  [near]:seated(stools[0],-.12,.21),[far]:seated(stools[1],.30,.67),
  rook:{belt:[door[0],.935,door[2]],face:[-.84,-.54],turn:.62,chest:[-.02,.02],feet:[[door[0]-.06,ankle,door[2]+.10],[door[0]+.09,ankle,door[2]-.07]],phase:.11,
   left:hand([door[0]-.22,.90,door[2]+.17],[-.05,-1,-.02],[.70,0,-.70],[door[0]-.16,1.12,door[2]+.25]),
   right:hand([door[0]+.13,.90,door[2]-.25],[-.05,-1,-.02],[-.70,0,.70],[door[0]+.21,1.12,door[2]-.20])}
 }};
 // Each drinker's steel mug, between the hands and the bar's far edge.
 const mugs=stools.map((z,i)=>[along(drinkers,z)-.15,top,z-(i?.03:.01)]);
 const eyes={marr:[oak-.20,1.64,marrZ],[near]:[along(drinkers,stools[0])+.08,1.46,stools[0]],[far]:[along(drinkers,stools[1])+.08,1.46,stools[1]],rook:[door[0]-.05,1.68,door[2]-.05]};
 const places={oak:[oak+.22,top,marrZ-.05],table:at(.752,.40,1.05),glass:[along(drinkers,stools[0])-.35,top,stools[0]],rain:[-.2,2.0,-12],shelf:[oak-1.1,1.9,marrZ-.8]};
 const line='entrance',cues={[line]:{
  look:{marr:[[0,'oak'],[3.1,'rook'],[5.2,'oak'],[9.0,near],[11.5,'oak']],rook:[[0,'marr'],[3.8,'table'],[6.4,'marr'],[9.6,'table']],
   [near]:[[0,far],[4.4,'glass'],[7.5,far]],[far]:[[0,near],[5.6,'rain'],[8.2,near]]},
  nod:{marr:[[3.4,3.7,3.9,4.4,-.06]],[near]:[[1.4,1.7,1.9,2.4,-.05]],[far]:[[2.6,2.9,3.1,3.6,-.05]]},brow:{rook:[[3.8,4.4,6.0,7.0,-.35]]},smile:{[far]:[[.4,1.2,4.0,5.4,.20]],[near]:[[1.0,1.8,4.2,5.4,.25]]},lean:{}}};
 const stageOf=()=>'entrance',present=()=>['marr',far,near,'rook'];
 const {model,reactions,actor}=company({blocking,eyes,places,names:{},cues,stageOf,present,shapeOf:role=>role==='rook'?'rookBar':role});
 function cameraFor(view,quiet){
  const surface=renderer.canvas,wide=surface?.clientWidth/Math.max(1,surface?.clientHeight)||16/9,full=Math.tan(hall.plates.entrance.fov/2),shape=1672/941;
  const tan=Math.min(full*.985,full*.985*shape/wide)*(quiet?1:1-.03*(1-Math.exp(-view.lineAge/9)));
  return hall.camera('entrance',{at:[.5,.5],fov:2*Math.atan(tan)});
 }
 // The painted oak stands in front of anybody behind it, and the back of the
 // counter hides them below it. Hands and sleeves shade the varnish.
 function counter(){
  const m=blank(art),n=26,rest=[blocking.entrance[near],blocking.entrance[far],blocking.entrance.marr].flatMap(p=>[p.left.wrist,p.right.wrist]).concat(mugs);
  const tone=q=>{let k=1;for(const [x,,z] of rest)k*=1-.45*Math.exp(-1.6*((q[0]-x)**2+(q[2]-z)**2)/.13**2);return Array(3).fill(.30*k)};
  // Past the painting's edge there is nothing to project.
  const painted=q=>hall.spot('entrance',q).every(k=>k>=0&&k<=1);
  const strip=(rows,normal,shade)=>{for(let j=0;j+1<rows.length;j++)for(let i=0;i<n;i++)if([rows[j][i],rows[j][i+1],rows[j+1][i],rows[j+1][i+1]].every(painted))for(const [a,b] of [[j,i],[j+1,i+1],[j,i+1],[j,i],[j+1,i],[j+1,i+1]]){const q=rows[a][b];push(m,q,normal,shade(q),hall.spot('entrance',q))}};
  const z=i=>-2.45+(-9.3+2.45)*i/n,row=f=>Array.from({length:n+1},(_,i)=>f(z(i)));
  strip(Array.from({length:15},(_,j)=>row(z=>[V.mix([along(barman,z),0,0],[along(drinkers,z),0,0],j/14)[0],top,z])),[0,1,0],tone);
  strip([top,.55,.02].map(h=>row(z=>[along(barman,z)+.01,h,z])),[1,0,0],()=>[.30,.30,.30]);
  return m;
 }
 const meshes=new Map(),keep=(key,make)=>{if(!meshes.has(key))meshes.set(key,make());return meshes.get(key)};
 function party(view,quiet=false){
  const play=reactions(view),wiping=1-smooth(view.lineAge,2.7,3.2)+smooth(view.lineAge,5.4,6.0),turn=view.clock*3.1,d=[.035*Math.cos(turn)*wiping,0,.045*Math.sin(turn)*wiping],{right}=play.marr;
  play.marr.right={...right,wrist:V.add(right.wrist,d),elbow:V.add(right.elbow,V.mul(d,.4))};
  return {cast:present().map(role=>actor(role,view,play[role])),camera:cameraFor(view,quiet),cloth:V.add([oak+.13,top,marrZ-.08],d)};
 }
 function render(moment){
  const age=moment.age??0,view={scene:barEntrance,line,lineAge:age,turnAge:age,clock:moment.clock??age},r=renderer;
  const stage=party(view,!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  r.fog=null;r.spaceDust=null;r.begin(stage.camera,art,'#a5aeae',prefs.quality,null,{pos:[6000,10500,-4800],directional:true},1,null,view.clock);
  roomShader.around(r,'hearth',()=>{
   const put=(key,make,mode,q=[0,0,0])=>r.mesh('bar entrance '+key,()=>keep(key,make),hall.toWorld(q),1,root,mode);
   put('painting',()=>backdrop('entrance'),30);put('counter',counter,30);put('towel',barCounter.towel,11,stage.cloth);
   for(const [i,q] of mugs.entries())r.mesh('bar entrance mug '+i,()=>keep('mug',barCounter.mug),hall.toWorld(V.sub(q,barCounter.mugAt)),1,root,17);
   for(const a of stage.cast){a.eye=stage.camera.eye;motorCast.draw(a,view.clock,r)}
  });
  r.finish(true);return stage;
 }
 const crowd=['rook',near,far];
 function preload(){roomShader.prepare(renderer,'hearth');motorCast.preload(crowd);storyCast.preload('marr');Art.cache(art);barCounter.preload()}
 const ready=()=>crowd.every(motorCast.has)&&storyCast.ready('marr')&&!!Art.image(art)&&barCounter.ready();
 return {art,party,render,preload,ready,blocking,cues,places,stools,present,stageOf,model,line};
})();
