'use strict';
// Rook leaves Marr's counter for the last table. Her patrol badge tells him
// who the woman by the window is before either of them speaks.
const patrolBadge=(()=>{
 const atlas='paper/patrol-badge',high=.050,wide=.040;
 // A shield with clipped shoulders, drawn in the units of its own face.
 const edge=[[0,1],[.42,.90],[.92,.94],[1,.42],[.93,-.12],[.68,-.58],[.34,-.86],[0,-1],[-.34,-.86],[-.68,-.58],[-.93,-.12],[-1,.42],[-.92,.94],[-.42,.90]];
 function build(){
  const m={p:[],n:[],c:[],e:[],uv:[],closedSolids:true,surfaceAtlas:atlas};
  const face=(a,b,c,tone,mapped)=>{
   const n=V.unit(V.cross(V.sub(b,a),V.sub(c,a)));
   for(const q of [a,b,c]){
    m.p.push(...q);m.n.push(...n);m.c.push(...tone);m.e.push(0);
    m.uv.push(...mapped?[.5-.48*q[0]/wide,.5-.48*q[1]/high]:[-1,-1]);
   }
  };
  const at=([x,y],inset,z)=>[x*(wide-inset),y*(high-inset),z],brass=[.60,.43,.20];
  for(let i=0;i<edge.length;i++){
   const a=edge[i],b=edge[(i+1)%edge.length];
   face([0,0,.0052],at(b,.002,.0040),at(a,.002,.0040),[1,1,1],true);
   for(const [p,q,r] of [[at(a,0,0),at(a,.002,.0040),at(b,0,0)],[at(b,0,0),at(a,.002,.0040),at(b,.002,.0040)]])face(p,r,q,brass,false);
  }
  return m;
 }
 // Large struck letters survive a phone screen. The wear is in the enamel.
 function paper(){
  const sheet=document.createElement('canvas'),w=sheet.width=512,h=sheet.height=640,g=sheet.getContext('2d'),random=seeded('Hearth patrol badge');
  const metal=g.createLinearGradient(0,0,w,h);
  for(const [t,c] of [[0,'#f3d9a0'],[.35,'#c49547'],[.6,'#e6c27c'],[1,'#8a6129']])metal.addColorStop(t,c);
  g.fillStyle=metal;g.fillRect(0,0,w,h);
  const shield=s=>{g.beginPath();edge.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](w/2+x*s*w*.48,h/2-y*s*h*.48));g.closePath()};
  shield(.88);g.fillStyle='#142c4e';g.fill();g.lineWidth=5;g.strokeStyle='#5f431c';g.stroke();
  g.fillStyle='#f0d291';g.beginPath();
  for(let i=0;i<10;i++){const a=Math.PI*(i/5-.5),r=i%2?31:78;g[i?'lineTo':'moveTo'](256+r*Math.cos(a),448+r*Math.sin(a))}
  g.fill();
  g.fillStyle=metal;g.fillRect(14,214,484,128);g.strokeRect(14,214,484,128);
  g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#1b1710';g.font='bold 112px Arial Narrow, Arial, sans-serif';g.fillText('PATROL',256,283,452);
  g.fillStyle='#f0d291';g.font='bold 80px Arial Narrow, Arial, sans-serif';g.fillText('HEARTH',256,156,360);
  for(let i=0;i<900;i++){g.fillStyle=random()<.5?'#fff3':'#0003';g.fillRect(w*random(),h*random(),1+3*random(),1)}
  return sheet;
 }
 // Seated she leans over the table; on her feet the same strap hangs lower.
 const chest=[-.098,1.475],strap=[-.098,1.39];
 // It rides the same rib cage as the pin she wears at the reunion.
 function draw(actor,r=renderer,spot=chest){
  const pin=windowBooth.pinned(actor,spot,'badge '+spot[1]);
  r.mesh('Hearth patrol badge',build,pin.pos,1,pin.axes,30);
  return pin;
 }
 return {atlas,build,paper,draw,chest,strap};
})();
// One painting of the empty room is projected from a few steps past the end of
// the counter. The close shot of her badge is taken in the modelled room.
const barAisle=(()=>{
 const {smooth}=windowBooth.acting,{company}=stairsTalk,hall=arrivalHall,{root,blank,push,backdrop}=hall.kit,art='art/hearth-aisle.webp',ankle=.115,top=1.10,desk=.75,speaker='The last table';
 hall.plates.aisle={art,eye:[0,1.50,0],pitch:-.1139,fov:.5126,lamps:[[1.02,1.12,-5.12,.55],[-1.05,2.20,-3.35,1.75],[.85,2.45,-4.55,1.30]]};
 // Points on the painting are written in its own pixels.
 const wide=1672,tall=941,at=(x,y,h)=>{const {eye}=hall.plates.aisle,d=hall.ray('aisle',x/wide,y/tall);return V.add(eye,V.mul(d,(h-eye[1])/d[1]))};
 const upright=(x,y,z)=>{const {eye}=hall.plates.aisle,d=hall.ray('aisle',x/wide,y/tall);return V.add(eye,V.mul(d,(z-eye[2])/d[2]))};
 const hand=(wrist,fingers,palm,elbow)=>({wrist,fingers,palm,elbow});
 const back=at(1210,509,desk),front=at(1210,534,desk),sx=back[0]+.02,sz=back[2]-.17;
 const oak=at(70,425.4,top),mx=oak[0]-.04,mz=oak[2]-.30;
 const from=[-1.10,0,-.95],to=[-.02,0,-4.72],walk=4.5,cut=3.97;
 const blocking={aisle:{
  kade:{belt:[sx,.60,sz],face:[-.16,1],turn:.50,chest:[-.12,.02],feet:[[sx-.13,ankle,sz+.31],[sx+.15,ankle,sz+.26]],phase:.42,
   right:hand([sx-.05,desk+.045,sz+.35],[.93,-.04,.30],[0,-1,0],[sx-.27,.82,sz+.18]),
   left:hand([sx+.10,desk+.050,sz+.30],[-.93,-.04,.24],[0,-1,0],[sx+.29,.82,sz+.13])},
  marr:{belt:[mx,.915,mz],face:[.55,.84],turn:.60,chest:[-.14,.02],feet:[[mx-.10,ankle,mz],[mx+.12,ankle,mz-.04]],phase:.36,
   right:hand([mx-.16,top+.045,mz+.33],[.25,-.06,.95],[0,-1,0],[mx-.33,1.24,mz+.10]),
   left:hand([mx+.17,top+.045,mz+.33],[-.20,-.06,.95],[0,-1,0],[mx+.32,1.24,mz+.06])}
 }};
 const eyes={kade:[sx,1.20,sz+.06],marr:[mx,1.64,mz]},places={mug:V.add(back,[-.38,.05,.10]),rook:[-.70,1.60,-3.6],aisle:V.add(to,[0,1.62,0]),table:[sx-.1,desk,sz+.4]};
 const cues={[speaker]:{look:{kade:[[0,'mug'],[2.35,'aisle']],marr:[[0,'rook'],[3.4,'table']]},nod:{},brow:{kade:[[2.4,2.8,3.6,4.2,.30]]},smile:{},lean:{}}};
 const stageOf=()=>'aisle',present=()=>['kade','marr'];
 const {model,reactions,actor}=company({blocking,eyes,places,names:{},cues,stageOf,present,shapeOf:role=>role});
 // She has already looked up when the shot changes, and watches him stop.
 const waiting={shot:'kade',look:{kade:[[0,'aisle'],[9.5,'mug'],[12.5,'aisle']]},nod:{kade:[[5.4,5.8,6.0,6.6,-.05]]},brow:{kade:[[4.6,5.0,7,9,.35]]}};
 const close={eye:[-15.22,1.225,20.05],aim:[-14.02,1.005,19.72],fov:.60};
 // The pendants are amber. His jacket and hair take their colour from them.
 let warmed=null;
 function walker(){
  const base=motorCast.standing('rook');
  if(!base||warmed)return warmed;
  const {mesh,xyz}=base,albedo=base.albedo.slice();
  for(let i=0;i<albedo.length;i++)albedo[i]=Math.min(1,albedo[i]*(xyz[i-i%3+1]>.92?[1.22,.92,.66]:[.92,.76,.62])[i%3]);
  return warmed={...base,albedo,device:undefined,actor:null,mesh:{...mesh,p:new Float32Array(mesh.p.length),n:new Float32Array(mesh.n.length),c:mesh.c.slice(),castRevision:0,study:mesh.study+' in the aisle'}};
 }
 function rook(t){
  const distance=dist(from,to),s=clamp(t/walk,0,1),k=s*(1.5-.5*s*s),dx=to[0]-from[0],dz=to[2]-from[2];
  return {role:'rook',phase:.83,fitted:walker(),pos:hall.toWorld(V.mix(from,to,k)),yaw:hall.facing(dx,dz),along:distance*k,distance,strides:3,body:[0,-.035,0],look:hall.toWorld(eyes.kade)};
 }
 // The lamp on her table is amber, and her legs are out of its light.
 function shadeLegs(fitted){
  if(!fitted||fitted.underTable)return;
  fitted.underTable=true;
  const {albedo,xyz}=fitted,hands=new Set(fitted.handPoints);
  for(let i=0;i<albedo.length;i++){const y=xyz[i-i%3+1];albedo[i]*=(hands.has(i-i%3)?1:.20+.80*smooth(y,.70,.98))*(y>1.47||hands.has(i-i%3)?[1,.84,.66]:[.80,.84,1.02])[i%3]}
 }
 // The table, her cup and the lamp on it, and Marr's counter stand in front of
 // the people behind them. Each piece carries the paint that it covers.
 const around=(x0,x1,y0,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
 function pieces(){
  const m=blank(art);
  const flat=(points,spot,normal,shade=()=>.30)=>{const q=points.map(([x,y])=>spot(x,y));for(let i=1;i+1<q.length;i++)for(const k of [0,i+1,i])push(m,q[k],normal,Array(3).fill(shade(q[k])),[points[k][0]/wide,points[k][1]/tall])};
  const stand=z=>(x,y)=>upright(x,y,z),facing=[0,0,1];
  // Her sleeves shade the varnish, so the top is cut into small squares.
  const [a,b,c,d]=[[969,510],[1325,508],[1448,531],[1036,536]],n=24,rest=['left','right'].map(k=>blocking.aisle.kade[k]).flatMap(({wrist,elbow})=>[wrist,V.mix(wrist,elbow,.5)]);
  const mixed=(p,q,k)=>[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k],cell=(i,j)=>mixed(mixed(a,b,i/n),mixed(d,c,i/n),j/8);
  const shade=([x,,z])=>{let k=1;for(const w of rest)k*=1-.42*Math.exp(-1.6*((x-w[0])**2+(z-w[2])**2)/.075**2);return .30*k};
  for(let i=0;i<n;i++)for(let j=0;j<8;j++)flat([cell(i,j),cell(i+1,j),cell(i+1,j+1),cell(i,j+1)],(x,y)=>at(x,y,desk),[0,1,0],shade);
  flat([[969,510],[1036,536],[1448,531],[1448,548],[1036,552.5],[969.5,525]],stand(front[2]),facing);
  const post=front[2]-.02;
  flat(around(1164.8,1216,551,576),stand(post),facing);flat(around(1166.8,1215.2,576,754),stand(post),facing);flat(around(1158,1221,754,770),stand(post),facing);
  flat([[1158,768],[1221,768],[1259,781],[1258,787],[1225,795],[1160,795],[1126,787],[1124,781]],stand(post),facing);
  const cup=at(1070,516,desk)[2],lamp=at(1134,520,desk)[2];
  flat([[1046,480],[1053,472.4],[1088,472.4],[1088,517],[1052,517],[1046,496]],stand(cup),facing);flat(around(1110.8,1158,468,521.5),stand(lamp),facing);
  // The counter's far edge, then its rounded end.
  flat([[0,425.2],[192,425.5],[246,432],[252,438],[252,462],[239,478],[239,941],[0,941]],stand(oak[2]),facing);
  flat([[0,365],[12,365],[12,389],[50,389],[50,432],[0,432]],stand(oak[2]+.01),facing);
  return m;
 }
 const meshes=new Map(),keep=(key,make)=>{if(!meshes.has(key))meshes.set(key,make());return meshes.get(key)};
 function cameraFor(t,still){
  const surface=renderer.canvas,aspect=surface?.clientWidth/Math.max(1,surface?.clientHeight)||16/9,full=Math.tan(hall.plates.aisle.fov/2),shape=wide/tall;
  // Stay inside the painting while leaning towards the last table.
  const size=.93-(still?0:.04*smoothStep(clamp(t/cut,0,1))),tan=Math.min(full,full*shape/aspect)*size,side=Math.min(.24,1-tan*aspect/(full*shape));
  return hall.camera('aisle',{at:[.5+side*(.76*smoothStep(clamp((t-1.4)/2.8,0,1))-.40),.5],fov:2*Math.atan(tan)});
 }
 function closeUp(t,clock,still){
  const surface=renderer.canvas,{eye,fov}=close;
  // On a phone the captions fill the lower third and the task note runs past
  // the middle of the top edge. Her eyes fit in the gap beside the note.
  const aim=V.add(close.aim,surface?.clientHeight<560?[0,-.01,.17]:[0,0,0]);
  windowBooth.cues[speaker]??=waiting;windowBooth.marks.aisle??=[-15.72,1.24,19.92];
  const kade=windowBooth.party({line:speaker,speaker,lineAge:t,turnAge:t,clock},true).cast.find(a=>a.role==='kade');
  const aspect=surface?.clientWidth/Math.max(1,surface?.clientHeight)||16/9,framing=Math.max(1,Math.min(1.46,1.6/aspect)),push=still?0:.05*(1-Math.exp(-(t-cut)/4));
  return {shot:'badge',kade,cast:[kade],camera:Object.assign(lookAt(V.mix(eye,aim,push),aim,2*Math.atan(Math.tan(fov/2)*framing)),{enclosedWorkroom:true,boothLight:1,closeupDetail:true})};
 }
 function party(t,clock,still=false){
  if(still||t>=cut)return closeUp(t,clock,still);
  const view={scene:barAisle,line:speaker,lineAge:t,turnAge:t,clock},play=reactions(view),cast=present().map(role=>actor(role,view,play[role]));
  shadeLegs(cast[0].fitted);
  return {shot:'walk',kade:cast[0],cast:[...cast,rook(t)],camera:cameraFor(t,still)};
 }
 function render(moment){
  const r=renderer,stage=party(moment.age,moment.clock,!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  // The objective moves off his head, and the caption comes with her badge.
  ui.classList.toggle('aisle-walk',stage.shot==='walk');
  const people=()=>{for(const a of stage.cast)if(a.fitted){a.eye=stage.camera.eye;motorCast.draw(a,moment.clock,r)}patrolBadge.draw(stage.kade,r,stage.shot==='walk'?patrolBadge.strap:undefined)};
  if(stage.shot==='badge'){renderHearthArrival(hearthArrivalEnd,{cast:[],place:'booth',age:moment.clock,lamps:hearthBarLamps(true,false),camera:stage.camera,dress:people});return stage}
  r.fog=null;r.spaceDust=null;r.begin(stage.camera,art,'#a5aeae',prefs.quality,null,{pos:[6000,10500,-4800],directional:true},1,null,moment.clock);
  roomShader.around(r,'hearth',()=>{
   for(const [key,make] of [['painting',()=>backdrop('aisle')],['table and counter',pieces]])r.mesh('bar aisle '+key,()=>keep(key,make),hall.toWorld([0,0,0]),1,root,30);
   people();
  });
  r.finish(true);return stage;
 }
 function preload(){windowBooth.preload(false);motorCast.preload(['rook','kade']);storyCast.preload('marr');Art.cache(art)}
 const ready=()=>windowBooth.ready(false)&&['rook','kade'].every(role=>motorCast.has(role))&&storyCast.ready('marr')&&!!Art.image(art);
 return {art,party,render,preload,ready,blocking,cues,places,stageOf,present,model,cut,walk};
})();
