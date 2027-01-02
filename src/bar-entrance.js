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
  const x=along(drinkers,z),wrist=s=>[x-.035,top+.045,z+s*spread*.45],elbow=s=>[x+.27,.97,z+s*(spread+.035)];
  return {belt:[x+.19,.80,z],face:[-1,turn],turn:.55,chest:[-.03,.02],feet:[[x-.02,.36,z+.13],[x-.02,.36,z-.13]],phase,
   left:hand(wrist(1),[-1,-.05,-.35],[0,-1,0],elbow(1)),right:hand(wrist(-1),[-1,-.05,.35],[0,-1,0],elbow(-1))};
 }
 const [near,far]=['clerk','fitter'];
 const stools=[-4.38,-6.71],marrZ=-6.35,oak=along(barman,marrZ),door=[.75,0,-4.15];
 const blocking={entrance:{
  marr:{belt:[oak-.27,.915,marrZ],face:[1,.42],turn:.60,chest:[-.34,.02],feet:[[oak-.34,ankle,marrZ+.13],[oak-.36,ankle,marrZ-.13]],phase:.36,
   right:hand([oak+.06,top+.052,marrZ-.08],[.95,-.08,.25],[0,-1,0],[oak-.16,1.17,marrZ-.50]),
   left:hand([oak+.05,top+.045,marrZ+.25],[.90,-.05,.35],[0,-1,0],[oak-.18,1.17,marrZ+.50])},
  [near]:seated(stools[0],-.12,.21),[far]:seated(stools[1],.30,.67)
 }};
 // Each drinker's steel mug, between the hands and the bar's far edge.
 const mugs=stools.map((z,i)=>[along(drinkers,z)-.15,top,z-(i?.03:.01)]);
 const eyes={marr:[oak-.20,1.64,marrZ],[near]:[along(drinkers,stools[0])+.08,1.46,stools[0]],[far]:[along(drinkers,stools[1])+.08,1.46,stools[1]],rook:[door[0]-.05,1.68,door[2]-.05]};
 const places={floor:V.add(door,[-.35,.4,-.4]),sleeve:[door[0]-.35,1.15,door[2]-.05],cup:[along(drinkers,stools[1])-.2,top,stools[1]],oak:[oak+.22,top,marrZ-.05],table:at(.752,.40,1.05),glass:[along(drinkers,stools[0])-.35,top,stools[0]],rain:[-.2,2.0,-12],shelf:[oak-1.1,1.9,marrZ-.8]};
 // He comes in off the wet apron, takes five steps and stops where he can see
 // both the bar and the last table. Steps are measured along his path.
 const street=[1.90,0,-2.90],trip=Math.hypot(door[0]-street[0],door[2]-street[2]),ahead=[(door[0]-street[0])/trip,0,(door[2]-street[2])/trip],aside=[ahead[2],0,-ahead[0]];
 const arrive=[.15,2.35],pace=trip/4,plants=[-1,0,1,2,3,4,4].map(k=>k*pace);
 const by=(forward,left,y,from=door)=>[from[0]+ahead[0]*forward+aside[0]*left,y,from[2]+ahead[2]*forward+aside[2]*left];
 const toward=(forward,left,y)=>[ahead[0]*forward+aside[0]*left,y,ahead[2]*forward+aside[2]*left];
 function walking(t){
  const k=clamp((t-arrive[0])/(arrive[1]-arrive[0]),0,1),gone=trip*k*(1.5-.5*k*k),here=by(gone,0,0,street);
  // The left foot takes the even plants. Each swings while the other carries.
  const foot=left=>{
   for(let i=6;i>1;i--)if((i%2===0)===left){
    const from=plants[i-1]-pace/2,to=i===6?trip*.998:from+pace;
    if(gone<from)continue;
    const u=clamp((gone-from)/(to-from),0,1);
    return by(plants[i-2]+(plants[i]-plants[i-2])*smooth(u,0,1),left?.095:-.095,ankle+(i===6?.045:.085)*Math.sin(Math.PI*u),street);
   }
   return by(plants[left?0:1],left?.095:-.095,ankle,street);
  };
  const loose=1-smooth(t,arrive[1]-.75,arrive[1]),swing=.13*loose*Math.cos(Math.PI*(gone/pace-.5)),side=(s,f)=>hand(by(.03+f,s*.27,.90+.25*f*f,here),toward(.12+f,0,-1),toward(0,-s,0),by(-.05+.35*f,s*.29,1.12,here));
  return {belt:[here[0],.935-.016*loose*(1-Math.cos(2*Math.PI*gone/pace))/2,here[2]],face:[ahead[0],ahead[2]],turn:.62,chest:[-.02-.05*loose,.02],feet:[foot(true),foot(false)],phase:.11,left:side(1,-swing),right:side(-1,swing)};
 }
 blocking.entrance.rook=walking(9);
 // He lifts his wet sleeve and wipes the rain off it, elbow to cuff, twice.
 const sleeve=hand(by(.27,.07,1.10),toward(.62,-.78,.05),toward(-.45,-.35,-.82),by(.03,.29,1.05));
 const brush=(forward,left,y)=>hand(by(forward,left,y),toward(.30,.93,-.10),[0,-1,0],by(-.02,-.31,1.06)),upper=brush(.13,.085,1.15),cuff=brush(.25,-.035,1.18);
 // The fitter drinks with his far hand, which leaves the mug in view.
 const [cup]=mugs.slice(1),seat=along(drinkers,stools[1]),lift=[.035,.165,-.02],reach=V.add(cup,[.075,.045,-.055]);
 const grip=hand(reach,[-1,0,.12],[0,0,1],[seat+.24,.98,stools[1]-.24]),sip=hand(V.add(reach,lift),[-.96,.18,.20],[0,.10,1],[seat+.15,1.25,stools[1]-.36]);
 const sipping=t=>smooth(t,3.7,4.4)*(1-smooth(t,5.3,6.1));
 const line='entrance',cues={[line]:{
  look:{rook:[[0,'marr'],[.9,'floor'],[1.6,'marr'],[2.35,'sleeve'],[4.55,'table'],[6.35,'marr'],[11.5,'table'],[14,'marr']],marr:[[0,'oak'],[1.35,'rook'],[3.3,'oak'],[6.5,'rook'],[8.8,'oak'],[13.0,near],[15.5,'oak']],
   [near]:[[0,far],[1.7,'rook'],[2.9,far],[7.4,'glass'],[9.4,far]],[far]:[[0,near],[2.0,'rook'],[3.1,'cup'],[6.2,near],[10.5,'rain'],[13,near]]},
  nod:{marr:[[1.9,2.2,2.4,2.9,-.06],[7.0,7.3,7.5,8.0,-.06]],rook:[[7.6,7.9,8.1,8.7,-.06]],[near]:[[.7,1.0,1.2,1.6,-.05],[6.5,6.8,7.0,7.5,-.05]],[far]:[[4.0,4.6,5.2,5.8,.10]]},
  brow:{rook:[[4.6,5.1,6.2,7.0,-.35]],marr:[[1.4,1.8,2.8,3.4,.45]]},smile:{marr:[[6.8,7.4,8.6,9.6,.40]],rook:[[7.6,8.2,9.4,10.6,.30]],[near]:[[6.3,6.9,8.6,9.8,.25]]},lean:{rook:[[2.4,2.9,4.2,4.8,-.04]]},
  pose:[['rook','left',sleeve,[2.3,2.85,4.35,5.25]],['rook','right',upper,[2.3,2.85,4.35,5.0]],['rook','right',cuff,[2.95,3.35,3.4,3.7]],['rook','right',cuff,[3.75,4.15,4.4,5.4]],
   [far,'right',grip,[2.9,3.5,6.3,7.0]],[far,'right',sip,[3.7,4.4,5.3,6.1]]]}};
 const stageOf=()=>'entrance',present=()=>['marr',far,near,'rook'];
 const {model,reactions,actor}=company({blocking,eyes,places,names:{},cues,stageOf,present,shapeOf:role=>role==='rook'?'rookBar':role});
 // The camera holds the whole room while he looks round it, then closes on the
 // two men who are about to talk, set left and right as the counter opens.
 function cameraFor(view,quiet){
  const surface=renderer.canvas,wide=surface?.clientWidth/Math.max(1,surface?.clientHeight)||16/9,full=Math.tan(hall.plates.entrance.fov/2),shape=1672/941;
  const k=quiet?0:smooth(view.lineAge,6.2,10.2),tan=Math.min(full*.985,full*.985*shape/wide)*(1-.29*k),v=tan/full/2,u=v*wide/shape;
  const keep=(x,half)=>half>=.488?.5:clamp(x,half+.012,1-half-.012);
  return hall.camera('entrance',{at:[keep(.5-.085*k,u),keep(.5-.10*k,v)],fov:2*Math.atan(tan)});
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
  blocking.entrance.rook=walking(view.lineAge);
  const play=reactions(view),t=view.lineAge,wiping=1-smooth(t,1.0,1.4)+smooth(t,3.4,4.0)-smooth(t,6.1,6.6)+smooth(t,8.9,9.5),turn=view.clock*3.1,d=[.035*Math.cos(turn)*wiping,0,.045*Math.sin(turn)*wiping],{right}=play.marr;
  play.marr.right={...right,wrist:V.add(right.wrist,d),elbow:V.add(right.elbow,V.mul(d,.4))};
  return {cast:present().map(role=>actor(role,view,play[role])),camera:cameraFor(view,quiet),cloth:V.add([oak+.13,top,marrZ-.08],d),lifted:t>3.5&&t<6.3?V.sub(play[far].right.wrist,reach):[0,0,0],tip:sipping(t)};
 }
 function render(moment){
  const age=moment.age??0,view={scene:barEntrance,line,lineAge:age,turnAge:age,clock:moment.clock??age},r=renderer;
  const stage=party(view,!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  windowBooth.acting.warm(stage.cast.find(a=>a.role==='rook').fitted);
  r.fog=null;r.spaceDust=null;r.begin(stage.camera,art,'#a5aeae',prefs.quality,null,{pos:[6000,10500,-4800],directional:true},1,null,view.clock);
  roomShader.around(r,'hearth',()=>{
   const put=(key,make,mode,q=[0,0,0])=>r.mesh('bar entrance '+key,()=>keep(key,make),hall.toWorld(q),1,root,mode);
   put('painting',()=>backdrop('entrance'),30);put('counter',counter,30);put('towel',barCounter.towel,11,stage.cloth);
   for(const [i,q] of mugs.entries()){
    // The mug tips toward him as he drinks. Meshes run the other way
    // across the room, so its own axes are mirrored.
    const a=i?-.62*stage.tip:0,c=Math.cos(a),n=Math.sin(a),turned=([x,y,z])=>root.map((_,k)=>x*root[0][k]+y*root[1][k]+z*root[2][k]),axes=[[c,-n,0],[n,c,0],[0,0,1]].map(turned),{mugAt}=barCounter;
    const spot=hall.toWorld(i?V.add(q,stage.lifted):q);
    r.mesh('bar entrance mug '+i,()=>keep('mug',barCounter.mug),spot.map((x,k)=>x+mugAt[0]*axes[0][k]-mugAt[1]*axes[1][k]-mugAt[2]*axes[2][k]),1,axes,17);
   }
   for(const a of stage.cast){a.eye=stage.camera.eye;motorCast.draw(a,view.clock,r)}
  });
  r.finish(true);return stage;
 }
 const crowd=['rook',near,far];
 function preload(){roomShader.prepare(renderer,'hearth');motorCast.preload(crowd);storyCast.preload('marr');Art.cache(art);barCounter.preload()}
 const ready=()=>crowd.every(motorCast.has)&&storyCast.ready('marr')&&!!Art.image(art)&&barCounter.ready();
 return {art,party,render,preload,ready,blocking,cues,places,stools,present,stageOf,model,line};
})();
