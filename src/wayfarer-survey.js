'use strict';

const wayfarerPorts=[
 ['Freeport 4',6366,0,3462,10],['Mactan Base',-19724,0,-10073,0],
 ['gate:New York',-7706,0,-11055,110],['gate:California',36660,0,-10170,115],
 ['gate:Manchester',-33959,0,10625,-79],['hole:Manchester',-32638,0,-9385,-90],
 ['hole:Leeds',-21579,75,-20000,-150],['hole:Cortez',-19131,0,-36708,180]
];
const wayfarerLanes=[
 {from:'gate:California',to:'Freeport 4',rings:[[34828,-9369],[27956,-6364],[21084,-3360],[14212,-356],[7340,2648]]},
 {from:'gate:Manchester',to:'Freeport 4',rings:[[-31676,10214],[-24306,8824],[-16936,7434],[-9565,6044],[-2195,4654],[5175,3265]]}
];
function placeWayfarerPorts(){
 if(p.system!=='Magellan'||!p.wayfarerSurvey)return;
 for(const [name,x,y,z,azimuth] of wayfarerPorts){
  const port=laneRoutePort(name);
  if(port){port.pos=[x,y,z];port.yaw=azimuth*Math.PI/180}
  if(port&&name==='Mactan Base'){port.lanternMine=true;port.r=200;port.gunIndex=reliefGunIndex(true)}
 }
}
function lanternWatchLamp(t,u){
 if(u?.signalAt==null)return t%6<.22?.4:0;
 const count=6-(p.lanternMissing?.length||0),age=u.homeAge-u.signalAt;
 const reply=u.homeAge-(u.replyAt??u.guideFlashAt);
 if(reply>=0&&reply<2.5)return reply>=.6&&reply<=1.9?1:0;
 const elapsed=reply>=2.5?reply-2.5:age;
 const phase=elapsed%(count*.7+2.8);
 return phase<count*.7&&phase%.7<.29?1:0;
}
// The lookout uses the hoist lamp. The target screen repeats its pulse
// even if the cockpit projector was lost on the way out of Hearth.
function lanternLampInRange(port){
 const u=p.mission?.outlaw?.ice;
 return port?.lanternMine&&u?.signalAt!=null&&step()?.refugeRoom==='lantern'&&dist(flight.pos,port.pos)<=2000;
}
function lanternLampReading(port){
 if(!lanternLampInRange(port))return '';
 const u=p.mission.outlaw.ice;
 const pulse=lanternWatchLamp(worldClock,u)?'●':'○';
 if(u.guideFlashAt!=null)return '<small>'+pulse+' KADE ANSWERED</small>';
 if(u.replyAt==null)return '<small>'+pulse+' HOIST LAMP</small>';
 return '<small>'+pulse+' '+(u.waiting?'QUEUED · WAIT FOR KADE':u.homeAge-u.replyAt<.6?'FLASH SENT':'LOOKOUT · '+p.lanternAcknowledged+' HOME')+'</small>';
}
function flashPilotSignal(){
 if(mode!=='flight'||transit||warp||simTime<(flight.signalUntil||0))return;
 if(linnetRequest(p.mission?.expeditionState)?.autoAt!=null)return;
 flight.signalUntil=simTime+.8;
 if(requestRiftWatch())return;
 if(p.mission?.expeditionState?.prisonEscape)answerLinnet(p.mission.expeditionState);
 const u=p.mission?.outlaw?.ice,port=step()?.refugeRoom==='lantern'&&laneRoutePort('Mactan Base');
 if(lanternLampInRange(port)&&u.replyAt==null&&u.guideFlashAt==null){
  u.replyAt=u.homeAge;p.lanternAcknowledged=6-(p.lanternMissing?.length||0);
  observeContact(port,'Signal lamp');log('Lantern lookout · answered the count of '+p.lanternAcknowledged+' returning ships.');save();
 }
}
// A separate front radius at each level leaves a cut behind the silos and
// a shelf beneath the dock. The roof, base and far side share the same seams.
// Keep the rock at the surveyed origin/scale, with material in rock space.
let lanternCutIce;
function lanternMineFace(){
 if(lanternCutIce)return lanternCutIce;
 const m={p:[],n:[],c:[],e:[],materialScale:2.5,
  rockStrata:{plane:[1,0,0],depth:2,axes:[1,1,1],phase:.373}};
 // Height above collar, radius, distance from collar along the approach.
 const profile=[[-146,0,0],[-143,29,24],[-132,52,43],[-120,71,54],[-116,87,70],
  [-103,91,77],[-88,108,91],[-84,121,103],[-58,131,119],[-46,133,123],
  [-27,139,132],[-21,138,132],[-19,129,123],[-17,123,91],[-16,121,65],
  [4,121,61],[15,117,62],[19,112,56],[46,108,55],[58,101,49],[61,97,37],
  [76,94,36],[91,87,25],[95,76,18],[111,69,16],[116,62,11],[121,34,4],[122,0,0]];
 const count=86,facet=(v)=>Math.sign(v)*Math.abs(v)**.8;
 const rows=profile.map(([y,r,d],j)=>Array.from({length:r?count:1},(_,i)=>{
  const a=2*Math.PI*i/count+.065*Math.sin(y*.031)+.021*Math.cos(i*3.7+j);
  const fault=Math.sin(a*8+j*.12)+.82*Math.cos(a*15+j*.15)+.6*Math.sin(a*33-j*.21);
  const grain=Math.sin(i*287.4+j*13.32),w=Math.min(1,r/36);
  const height=y+w*(.05*r*Math.cos(a-.93)+1.76*Math.cos(6*a+j*.2)+.61*grain);
  const x=facet(Math.cos(a))*(r+w*(4*grain+3.2*fault));
  const z=facet(Math.sin(a))*((Math.sin(a)<0?d+15:r)+w*(3.1*fault+2*grain));
  return {point:V.mul([x,height+10,z],1/137),sum:[0,0,0],grain,fault};
 }));
 const triangles=[];
 function collect(a,b,c){
  if(a===b||b===c||a===c)return;
  const n=V.unit(V.cross(V.sub(b.point,a.point),V.sub(c.point,a.point)));
  for(const v of [a,b,c])v.sum=V.add(v.sum,n);
  triangles.push([n,a,b,c]);
 }
 for(let j=1;j<rows.length;j++)for(let i=0;i<count;i++){
  const k=(i+1)%count,lo=rows[j-1],hi=rows[j];
  const a=lo[i%lo.length],b=hi[i%hi.length],c=hi[k%hi.length],d=lo[k%lo.length];
  collect(a,b,c);collect(a,c,d);
 }
 for(const [n,...vertices] of triangles)for(const {point,sum,grain,fault} of vertices){
  const normal=V.unit(V.add(n,V.mul(V.unit(sum),1.7)));
  const snow=Math.max(0,normal[1]),seam=Math.max(0,-.4*fault);
  const tone=.39+.38*snow+.07*grain-.16*seam;
  m.p.push(...point);m.n.push(...normal);m.c.push(tone*.83,tone+.057,tone+.14);
  m.e.push(.004+seam*.022);
 }
 return lanternCutIce=m;
}
// The ridge shelters the front of the plant. A cold key grazes the
// west edge of the ice, tungsten lamps illuminate the gallery undersides.
function lanternMineLights(linear,bank){
 const ambient=bank?[.035,.053,.079]:[.051,.046,.042];
 const rays=[
  {axis:V.unit([-.91,.66,-.28]),rgb:bank?[2.1,2.46,2.89]:[1.02,1.15,1.38]},
  {axis:V.unit([.63,.43,.75]),rgb:[.28,.47,.74]},
  {axis:V.unit([.14,-.88,-.45]),rgb:bank?[.045,.084,.14]:[.54,.26,.084]}
 ];
 if(linear)return {ambient,rays};
 for(const ray of rays)ray.rgb=ray.rgb.map(x=>Math.sqrt(x)*.73);
 return {ambient:ambient.map(Math.sqrt),rays};
}
function visitLanternMine(port,r,basis,t=worldClock){
 const steel={mode:17,lights:lanternMineLights(!!r.gl,false)};
 const core=mountToWorld([0,-10,15],port.pos,basis,1);
 r.mesh('lantern-ice-core',lanternMineFace,core,137,basis,{mode:10,lights:lanternMineLights(!!r.gl,true)},'#ffffff','art/orbital-ice.webp');
 r.mesh('lantern-mining-works',Landmarks.lanternWorks,port.pos,1,basis,steel);
 drawDefenseBattery(port,r,t);
 const cycle=t%38,travel=cycle<4?0:cycle<18?smoothStep((cycle-4)/14):cycle<23?1:1-smoothStep((cycle-23)/15);
 const lift=mountToWorld([-43,10+78*travel,-136],port.pos,basis,1);
 r.mesh('lantern-ore-lift',Landmarks.lanternOreLift,lift,1,basis,steel);
 // At the tangent nearest the cage, wheel travel equals rope travel.
 const turning=V.basis(0,-78*travel/6).map(v=>worldWeaponAxis(v,basis));
 for(const x of [-47.5,-38.5]){
  r.mesh('lantern-head-sheave',()=>Landmarks.lanternWorks().headSheave,
    mountToWorld([x,99,-130],port.pos,basis,1),1,turning,steel);
 }
 const u=step()?.refugeRoom==='lantern'?p.mission?.outlaw?.ice:null,lit=lanternWatchLamp(t,u);
 const lamp=mountToWorld([-43,97,-136.7],port.pos,basis,1);
 r.mesh(lit?'lantern-signal-on':'lantern-signal-off',()=>lit?Landmarks.lanternWorks().lampOn:Landmarks.lanternWorks().lampOff,
  lamp,1,basis);
 if(r.glow){
  for(const side of [-1,1]){
   r.glow(mountToWorld([28*side,4.9,-146.3],port.pos,basis,1),'#be641f',5.2);
   for(let i=0;i<3;i++)r.glow(mountToWorld([(43+17*i)*side,-3.23,-124.8+12*i],port.pos,basis,1),'#a86026',4.4);
  }
  for(const x of [41,68])r.glow(mountToWorld([x,28,-104.8],port.pos,basis,1),'#bc742c',5.4);
  // The two independent blow-off valves vent into the cross-flow above
  // the feed pipe. Spread and fade the vapour as it leaves the nozzle.
  if(r.card)for(const x of [-2,18])for(let i=0;i<12;i++){
   const age=(t*(x<0?.48:.57)+i/12)%1,phase=i*4.15+x+age*2;
   const mist=[x+15*age*age+4.2*age*Math.sin(phase),56.5+17*age, -88+4*age*Math.cos(phase)];
   const alpha=.34*(1-age)**1.25*Math.min(1,age*16);
   r.card('vent-smoke/'+i%3,mountToWorld(mist,port.pos,basis,1),5+age*19,phase,i%2?1:-1,alpha,true);
  }
 }
 if(r.glow&&r.cam&&dist(r.cam.eye,port.pos)<1600){
  // Keep pools of light on the coves above the crew entrances.
  for(const sign of [-1,1])for(let aisle=0;aisle<3;aisle++){
   const lamp=mountToWorld([sign*(43+17*aisle),-3.25,-124.6+12*aisle],port.pos,basis,1);
   if(V.dot(V.sub(r.cam.eye,lamp),basis[2])<0)r.glow(lamp,[.94,.52,.19],6);
  }
 }
 if(r.glow&&p.lanternGalleryBurned){
  // Vent through the split roof of the starboard pressure gallery.
  for(let vent=0;vent<2;vent++){
   const root=[42+vent*6,7,-122+vent*4],pulse=1+.15*Math.sin(t*11+vent*3);
   r.glow(mountToWorld(root,port.pos,basis,1),'#ff9536',19*pulse);
   for(let i=0;i<14;i++){
    const age=(t*(.72+vent*.13)+i/14)%1;
    const jet=[root[0]+age*(6+vent*7),root[1]+age*(32-vent*9),root[2]-age*12+age*age*Math.sin(i*7.1)*4];
    const heat=(1-age)**1.25;
    r.glow(mountToWorld(jet,port.pos,basis,1),[heat,heat*(.22+.42*heat),heat*.12],(10+5*age)*pulse);
   }
  }
 }
 if(r.glow&&lit)r.glow(mountToWorld([0,0,-.94],lamp,basis,1),'#78ffb7',lit*16);
 if(r.glow&&cycle%1.6<.35&&travel>0&&travel<1)r.glow(mountToWorld([4.5,3.12,-3.87],lift,basis,1),'#ffb567',1.8);
}
function configureWayfarerIce(){
 const zone=hazardZones.find(z=>z.name==='Lantern ice field');
 Object.assign(zone,{pos:[-48554,0,-5636],axes:[45000,30000,80000],cos:1,sin:0,r:80000,
  visibility:2000,color:'#182e43',pockets:[],barrier:true});
 hazardZones.push({name:'Eastwatch ice field',kind:'ice',pos:[58768,0,-4105],axes:[45000,10000,70000],r:70000,cos:1,sin:0,clearIce:true});
}
// The working hoist has a swept channel through the loose ice. The field
// outside it is still mineable, including on the return trip in free flight.
function lanternHoistChannel(pos,r){
 const port=laneRoutePort('Mactan Base');
 if(!port?.lanternMine||dist(pos,port.pos)>2000+r)return false;
 const {mouth,axis}=berthFrame(port);
 return segmentGap(mouth,V.add(mouth,V.mul(axis,1700)),pos)<70+r;
}
function populateWayfarerIce(zone){
 const chunks=[[-31718,0,3567,90,40],[-26378,0,-3282,0,90],[-15944,200,-13601,50,0],[-33662,130,-10180,20,0],
  [-33912,20,-8863,0,40],[-17803,-20,-25340,45,0],[-20508,220,-31572,2,20]];
 for(const [i,[x,y,z,pitch,yaw]] of chunks.entries()){
  const r=[134,110,118,128,142,116,126][i];
  add('rock','Lantern ice shelf '+(i+1),[x,y,z],{ice:true,fieldRock:true,model:i%12,scale:r,r,
   shelfPitch:pitch*Math.PI/180,yaw:yaw*Math.PI/180,good:'Water',ore:4,wayfarerIce:'shelf'});
 }
 const gate=laneRoutePort('gate:New York').pos,port=laneRoutePort('Mactan Base').pos,hole=laneRoutePort('hole:Leeds').pos;
 const firstLoose=world.length;
 scatterIce(seeded('Wayfarer western ice'),[[gate,port,115,4000],[port,hole,105,3800],[port,port,65,2500]],zone);
 // The eastern mining field has no nebula. Keep the lane and the California gate approaches clear.
 const east=hazardZones.find(z=>z.clearIce);
 scatterIce(seeded('Wayfarer eastern ice'),[[[23248,180,-20020],east.pos,90,5500]],east);
 for(let i=firstLoose;i<world.length;i++)world[i].wayfarerIce='fragment';
 populateWayfarerTail();
}
const barrierPuffs=(()=>{
 const rand=seeded('Wayfarer ice vapour');
 return Array.from({length:15},()=>[rand()*1000,rand()*1000,rand()*1000,rand()*Math.PI*2]);
})();
function drawBarrierVapour(r,camera,t){
 const depth=r.fog.barrier;if(!depth)return;
 const wrap=v=>v-1000*Math.floor((v+500)/1000),eye=camera.eye;
 const cycle=t%10.75,lightning=cycle<.75?Math.sin(Math.PI*cycle/.75)**2:0;
 for(const [x,y,z,phase] of barrierPuffs){
  const offset=[wrap(x-eye[0]+t),wrap(y-eye[1]+Math.sin(phase+t*.04)*3),wrap(z-eye[2])];
  const range=V.len(offset),fade=smoothStep(clamp((range-125)/75,0,1))*smoothStep(clamp((500-range)/110,0,1));
  if(!fade)continue;
  const light=depth*fade*(.09+.025*Math.cos(phase+t*.2)+lightning*.045);
  r.glow(V.add(eye,offset),[light*.82,light*.86,light],100);
 }
}

// One bounded set of mineral beds for the depot, cockpit and mining rays.
// The existing per-body fault and axis transform is applied afterwards on
// both renderers. Keep the variant seed out of the shared GPU buffer key.
const wayfarerIceBeds=new Map();
function isWayfarerIce(e){return e.wayfarerIce==='shelf'||e.wayfarerIce==='fragment'}
function wayfarerIceKey(e){
 const shelf=e.wayfarerIce==='shelf';
 if(shelf&&e.wayfarerTail)return 'wayfarer-split';
 return (shelf?'wayfarer-shelf-':'wayfarer-ice-')+((e.model>>>0)%(shelf?7:12));
}
function wayfarerIceMesh(e){
 const key=wayfarerIceKey(e);
 if(!wayfarerIceBeds.has(key))wayfarerIceBeds.set(key,buildWayfarerIce(key,e.wayfarerIce==='shelf'));
 return wayfarerIceBeds.get(key);
}
function buildWayfarerIce(key,shelf){
 const split=key==='wayfarer-split',random=seeded(key),tau=Math.PI*2,phase=random()*tau;
 const count=shelf?32:15,side=.56+random()*.31,rise=(shelf?.35:.43)+random()*.26;
 const direction=random()*tau,fracture=(shelf?.54:.24)+random()*.26;
 const lean=(random()-.5)*.59,slip=(random()-.5)*.27;
 // Heights and radii follow the exposed bedding. The two lips of the main
 // fault overhang its recessed blue core. No extra interpenetrating shells.
 const beds=shelf?[
  [-1,.19],[-.96,.4],[-.88,.62],[-.8,.76],[-.69,.88],[-.53,.94],[-.46,.93],[-.41,.99],
  [-.33,.89],[-.30,.93],[-.23,.96],[-.19,.98],[-.11,.94],[-.06,.85],[.02,.83],[.10,.91],
  [.17,.99],[.24,.98],[.29,.94],[.38,1],[.50,.98],[.61,.96],[.65,.92],[.73,.87],[.82,.81],
  [.90,.68],[.94,.48],[.985,.24]
 ]:[
  [-.99,.32],[-.91,.57],[-.77,.80],[-.62,.89],[-.42,.94],[-.35,.91],[-.24,1],
  [-.09,.95],[.02,.85],[.12,.91],[.2,.99],[.47,.97],[.55,.92],[.72,.83],[.89,.63],[.99,.33]
 ];
 const columns=Array.from({length:count},(_,i)=>{
  const a=phase+(i+.4*(random()-.5))*tau/count;
  // Stepped corners and vertical scars continue across adjacent strata.
  const roll=.96+.084*Math.sin(a*3+phase)+.068*Math.sin(a*5-phase)+.125*(random()-.5);
  const notch=Math.max(0,Math.cos(a-direction))**1.7;
  const lode=.5+.5*Math.cos(5*a+phase+Math.sin(2*a));
  return {a,roll,notch,lode};
 });
 const long=V.unit([-.26,.84,.47]),up=V.unit(V.cross(long,[.93,.095,.35]));
 const cleavage=[long,up,V.cross(long,up)];
 const vertices=[],faces=[];
 function point(x,y,z,lode,blue,frost){
  // The broken slab at the inlet has a through-crack, with a broader
  // foot and a shorter overhanging cap. Its major axis follows the tail.
  const p=split?mountToWorld([x,.548*y,.63*z],[0,0,0],cleavage,1):[x,y*rise+lean*x+slip*z,z*side];
  const bed=11*y+1.7*Math.sin(2*x+phase)+.51*Math.sin(z*8+3*x);
  const grit=Math.max(0,Math.sin(bed+1.4))**6*(.52+.48*lode);
  const vein=Math.max(0,Math.cos(bed*2+.3))**9;
  const clear=V.mix([.095,.166,.203],[.16,.55,.70],blue);
  const crust=V.mix(clear,[.72,.81,.86],clamp(frost+.38*vein,0,.93));
  const color=V.mix(crust,[.193,.164,.132],grit*(1-.82*blue));
  return vertices.push({p,color,blue})-1;
 }
 let previous;
 for(const [h,radius] of beds){
  const row=columns.map(({a,roll,notch,lode})=>{
   const breakAt=.065*Math.sin(3*a+phase)+.021*Math.sin(8*a+phase);
   const depth=Math.max(0,1-Math.abs(h-.014)/.27)*notch;
   // A scar breaks through only part of a bed. Continue the other side
   // into solid ice, avoiding concentric steps around the entire fragment.
   const scar=Math.max(0,Math.sin(3*a+phase+4*h))**2;
   const envelope=Math.sqrt(1-Math.abs(h)**3.1);
   const outline=radius+(envelope-radius)*(.81-.71*scar);
   if(split){
    // Each cross-section spans between a common spine and a broken lip.
    // A concave middle course opens the two ends into separate plates.
    const cut=Math.max(0,1-Math.abs(h-.015)/.31);
    const spine=-.14+.12*h,lip=(h<0?.136:-.185)-cut*.871;
    const corner=1-Math.abs(h)**5;
    const t=Math.cos(a),q=Math.sin(a),rx=(.54*outline+.46*corner**.35)*
      (.87+.078*Math.sin(5*a+phase)+.094*Math.sin(3*a+2*h)+.154*(random()-.5));
    const x=rx*(Math.sign(t)*Math.abs(t)**.62+spine*(1-t)*.5+lip*(1+t)*.5);
    const z=rx*roll*Math.sign(q)*Math.abs(q)**.62*(1-.33*cut);
    const y=h*(1-.32*lode)+breakAt*radius+.011*(random()-.5);
    const fresh=clamp((cut*1.28+.044)*(1+t)*.60,0,1);
    return point(x,y,z,lode,fresh,(.115+.54*Math.abs(y)**3+.22*random())*(1-fresh));
   }
   const r=outline*roll*(1-depth*fracture)*(1+.117*(random()-.5));
   const x=r*Math.cos(a)+h*.112*(1-lode),z=r*Math.sin(a);
   const y=h*(1-.18*lode)+breakAt*radius+.012*(random()-.5);
   const blue=clamp(depth*1.7+.29*(1-lode),0,1);
   const frost=(.124+.36*Math.abs(h)**2+.177*random())*(1-blue);
   return point(x,y,z,lode,blue,frost);
  });
  if(previous){
   for(let i=0;i<count;i++){
    const j=(i+1)%count;
    if(random()>.5)faces.push([previous[i],row[i],previous[j]],[previous[j],row[i],row[j]]);
    else faces.push([previous[i],row[i],row[j]],[previous[i],row[j],previous[j]]);
   }
  }else{
   const bottom=point(0,-.986,0,.5,.08,.4);
   for(let i=0;i<count;i++)faces.push([bottom,row[i],row[(i+1)%count]]);
  }
  previous=row;
 }
 const top=point(0,1.04,0,.6,.12,.57);
 for(let i=0;i<count;i++)faces.push([top,previous[(i+1)%count],previous[i]]);
 // Keep every tip inside the authored mining radius. The per-entity
 // compression only removes material, so broad-phase bounds stay valid.
 const size=1/Math.max(...vertices.map(v=>V.len(v.p)));
 const m={p:[],n:[],c:[],e:[],materialScale:shelf?2.5:1.25};
 // Blend the weathered upper surface. Preserve distinct normals where a
 // ledge turns sharply inward into a fracture or a fresh plate breaks away.
 const neighbors=vertices.map(()=>[]);
 const normals=faces.map(face=>{
  const [a,b,c]=face.map(i=>vertices[i].p);
  const normal=V.unit(V.cross(V.sub(b,a),V.sub(c,a)));
  for(const i of face)neighbors[i].push(normal);
  return normal;
 });
 for(const [f,face] of faces.entries()){
  const n=normals[f],tone=.87+.24*random();
  for(const index of face){
   const {p,color,blue}=vertices[index];
   let smooth=n;
   for(const adjacent of neighbors[index])if(V.dot(n,adjacent)>.44)smooth=V.add(smooth,adjacent);
   const normal=V.unit(V.mix(n,V.unit(smooth),.72-.32*blue));
   m.p.push(...V.mul(p,size));m.n.push(...normal);m.c.push(...V.mul(color,tone));
   // Light diffuses through freshly opened edges, with an opaque, dirty rind.
   m.e.push(.002+(split?.054:.029)*blue**2);
  }
 }
 return m;
}
