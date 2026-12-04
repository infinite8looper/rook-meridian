'use strict';

const walkerMiners=[
 ['Union Silver One',-1266,0,-8202,0,0,'Silver'],['Union Copper Two',1186,0,-7120,-80,2,'Copper'],
 ['Union Copper Three',1179,0,-5779,-110,3,'Copper'],['Union Silver Four',-99,0,-8007,0,1,'Silver'],
 ['Silver assay tender',10729,-156,-15171,90,null,'Silver'],['Silversmith Number Five',8509,-156,-16534,95,4,'Silver'],
 ['East Furnace service tender',23022,383,7167,180,null,'Copper'],['East Furnace Six',19467,383,10254,160,7,'Cobalt'],
 ['East Furnace Seven',18233,383,7697,30,5,'Copper'],['East Furnace Eight',19959,383,7606,-20,6,'Copper']
];
const walkerFaces=[
 [-1261,-40,-8361,0,0,0],[-94,-40,-8156,-91,-25,2],[1336,-40,-7158,0,0,0],[1322,-40,-5732,0,0,0],
 [8368,-195,-16527,0,0,0],[18163,342,7563,-65,0,0],[20010,343,7459,0,0,0],[19416,343,10389,0,0,0]
];
const walkerBuildings=[
 ['tank bank',-4666,0,754,90],['tank bank',-4933,0,754,90],['tank bank',-5199,0,754,90],
 ['works',-4808,0,266,0],['works',-5084,0,269,0],['tank rack',11046,-156,-14946,90],['tank rack',11046,-156,-14699,90],
 ['tank rack',23370,383,7191,90],['tank rack',22970,-155,6937,90],['works',23171,385,7191,0,90],['lab',10904,-156,-15169,0]
];
const walkerDeckSeats=Array.from({length:7},(_,i)=>{const a=i*Math.PI*2/7;return [24*Math.sin(a),7,24*Math.cos(a)]});
const minerShoulder=54,minerForearm=62;
function isWalkerRig(e){return e.walkerRig!=null||!!e.walkerPlatform}
function placeWalkerWorks(){
 const rad=Math.PI/180,faces=walkerFaces.map(([x,y,z,pitch,yaw,roll],i)=>add('rock','Excavation face '+(i+1),[x,y,z],{
  walkerOutcrop:true,walkerFace:i,walkerGeology:'ore',ore:0,hp:Infinity,r:30,scale:30,model:9+i,yaw:yaw*rad,roll:roll*rad,shelfPitch:pitch*rad,spin:0}));
 const factions=['Independent Miners Guild','Kruger Minerals','Daumann Heavy Construction'];
 const battery={structure:true,yardBattery:true,model:0,scale:1,shield:0,gunIndex:reliefGunIndex(true),health:10000,maxHealth:10000};
 for(const [i,[name,x,y,z,yaw,index,mineral]] of walkerMiners.entries()){
  const e=add('traffic',name,[x,y,z],{...battery,walkerRig:i,vesselClass:index==null?'Mine service tender':'Excavator',walkerMineral:mineral,walkerFaceId:index==null?null:faces[index].id,
   r:index==null?95:180,yaw:yaw*rad,faction:factions[i<4?0:i<6?1:2],retaliating:!!p.walkerAggression?.[name]});
  e.cutterSeats=walkerCutSeats(e,index==null?null:faces[index]);
 }
 add('traffic','East Furnace maintenance platform',[23403,-170,7190],{...battery,walkerPlatform:true,vesselClass:'Service platform',r:58,faction:factions[2],yaw:-Math.PI/2,retaliating:!!p.walkerAggression?.['East Furnace maintenance platform']});
 for(const [i,[part,x,y,z,yaw,pitch=0]] of walkerBuildings.entries()){
  add('installation',({works:'Ore preparation hall',lab:'Mine assay office','tank bank':'Union storage battery','tank rack':'Pressure tank rack'})[part]+' '+(i+1),[x,y,z],{
   veilPart:part,walkerBuilding:true,r:contactTree(veilSolidMesh(part)).radius,scale:1,yaw:yaw*rad,pitch:pitch*rad});
 }
}
function walkerCutSeats(e,face){
 if(!face)return null;
 const b=V.basis(e.yaw,e.pitch,e.roll),target=V.sub(face.pos,e.pos);
 return [-1,1].map(side=>{
  const root=[side*16,-12,-45],origin=mountToWorld(root,e.pos,b,1);
  const aim=V.add(face.pos,V.add(V.mul(b[0],side*9),V.mul(b[1],2)));
  const axis=V.unit(V.sub(aim,origin)),hit=orientedMeshContact(asteroidMesh(face),face.pos,asteroidBasis(face),face.scale,origin,axis);
  return hit?b.map(v=>V.dot(v,V.sub(V.add(origin,V.mul(axis,hit.distance)),e.pos))):b.map(v=>V.dot(v,target));
 });
}
function walkerArms(e,t,basis){
 return [-1,1].map((side,i)=>{
  const root=[side*16,-12,-45],beat=(t*.16+e.walkerRig*.31+i*.42)%1;
  const feed=.5-.5*Math.cos(beat*Math.PI*2);
  const seat=e.cutterSeats?.[i],point=seat?V.add(seat,[side*Math.sin(beat*Math.PI*2)*.45,0,2.5*(1-feed)]):[side*28,0,-76];
  const direction=V.unit(V.sub(point,root)),span=clamp(dist(root,point),12,minerShoulder+minerForearm-.02);
  const along=(minerShoulder**2-minerForearm**2+span*span)/(2*span);
  const rise=Math.sqrt(Math.max(0,minerShoulder**2-along**2));
  const bias=[side*.72,.86,0],normal=V.unit(V.sub(bias,V.mul(direction,V.dot(bias,direction))));
  const joint=V.add(root,V.add(V.mul(direction,along),V.mul(normal,rise))),tip=V.add(root,V.mul(direction,span));
  return {root:mountToWorld(root,e.pos,basis,1),joint:mountToWorld(joint,e.pos,basis,1),tip:mountToWorld(tip,e.pos,basis,1),beat,side};
 });
}
function visitWalkerRig(e,r,basis,t=p.walkerGasTime||0){
 if(e.walkerPlatform){r.mesh('walker service deck',Landmarks.walkerServiceDeck,e.pos,1,basis,23);drawDefenseBattery(e,r,t);return}
 r.mesh('walker excavator '+e.walkerRig,()=>Landmarks.walkerMiner(e.walkerRig),e.pos,1,basis,23);
 for(const arm of walkerArms(e,t,basis)){
  const a=lookAt(arm.root,arm.joint).basis,b=lookAt(arm.joint,arm.tip).basis;
  r.mesh('miner link upper',()=>Landmarks.miningLink(minerShoulder),arm.root,1,a,23);
  r.mesh('miner link lower',()=>Landmarks.miningLink(minerForearm),arm.joint,1,b,23);
  const spin=V.basis(0,0,e.cutterSeats?(t*2.6+e.walkerRig)*arm.side:0).map(axis=>worldWeaponAxis(axis,b));
  r.mesh('miner cutter head',Landmarks.miningCutter,arm.tip,1,spin,23);
  if(r.glow&&e.cutterSeats&&arm.beat>.34&&arm.beat<.67){
   const sparks=.4+.6*Math.sin(arm.beat*120)**2;
   r.glow(arm.tip,'#ffc779',2.7*sparks);
   for(let j=0;j<3;j++){
    const age=(arm.beat*17+j*.33)%1;
    const q=V.add(arm.tip,V.add(V.mul(b[0],arm.side*(1+j)*age),V.mul(b[1],5*age-3*age*age)));
    r.glow(q,'#db8545',.45*(1-age));
   }
  }
 }
 drawDefenseBattery(e,r,t);
 if(r.glow&&((t+e.walkerRig*.35)%2.7)<.26)r.glow(mountToWorld([-6,33.5,18],e.pos,basis,1),'#e7ece0',1.2);
}
function walkerRigContact(e,against){
 let first=null;const b=V.basis(e.yaw,e.pitch,e.roll);
 visitWalkerRig(e,{mesh:(key,build,pos,scale,axes)=>{const hit=against(build(),pos,axes,scale);if(hit&&(!first||hit.distance<first.distance))first=hit}},b);return first;
}
function walkerBattery(e,i,base){
 const first=e.walkerPlatform||i<4,velocity=first?1000:1222.2;
 const damage=e.walkerPlatform?26.35:i<4?12.45:i<8?4.11:6.23;
 return {...base,rate:2,projectileSpeed:velocity,range:velocity*(first?1.2:.9),damage,shieldDamage:damage*base.shieldDamage/base.damage};
}
function walkerClearBore(e,i,axis){
 const gun=defenseBatteryPose(e,i),basis=V.basis(e.yaw,e.pitch,e.roll),origin=V.add(gun.muzzle,V.mul(axis,.5));
 const hull=e.walkerPlatform?Landmarks.walkerServiceDeck():Landmarks.walkerMiner(e.walkerRig);
 if(orientedMeshContact(hull,e.pos,basis,1,origin,axis,e.r*2))return false;
 if(e.walkerPlatform)return true;
 const face=getE(e.walkerFaceId);
 if(face&&orientedMeshContact(asteroidMesh(face),face.pos,asteroidBasis(face),face.scale,origin,axis,400))return false;
 for(const arm of walkerArms(e,p.walkerGasTime||0,basis)){
  if(orientedMeshContact(Landmarks.miningLink(minerShoulder),arm.root,lookAt(arm.root,arm.joint).basis,1,origin,axis,240)||
    orientedMeshContact(Landmarks.miningLink(minerForearm),arm.joint,lookAt(arm.joint,arm.tip).basis,1,origin,axis,240))return false;
 }
 return true;
}
const walkerShiftRadio=[
 {speaker:'Vera Keene',
  silver:'Silver face. Watch the second head. My brother painted that yellow stripe so we could see its elbow from the bridge.',
  copper:'The copper is coming out in sheets today. Give us the stern crossing. I have two people on the forward rail.',
  lead:'I signed five silver bars onto the Five Bells. Last fix was east of here and three hundred metres below the chart. There were nine gun crews aboard.',
  warning:'Hold your fire. My brother is out there on that rail.',hostile:'Both gun crews have you. Get clear of the claim.'},
 {speaker:'Tomas Renn',
  silver:'That bright seam is silver. It took our last cutter tooth clean off. We found it in the sieve at shift change.',
  tender:'We have both heads folded for the assay. My daughter is on her first shift in that office. She weighs every sample twice.',
  lead:'Listen below the western oxygen pocket. Three raiders went in. Only two of the distress calls were on the same frequency.',
  warning:'Stop shooting. The assay launch has people aboard.',hostile:'Clear our working area. I have called both watches.'},
 {speaker:'Luz Arroyo',
  copper:'Blue on the teeth and red in the bin. Copper. The trick is slowing the feed before the next pocket gives way.',
  cobalt:'Cobalt face. That tapping is the cutter loading up. I would sooner hear it than trust a needle in the red.',
  tender:'We are pulling the heads for service. Stand away from the folded arms. The accumulator still holds pressure.',
  platform:'Keep the outer lifts clear. My crew has a pressure vessel coming up for inspection.',
  lead:'I used to load engine parts on the Aster Chain. Four blue pods. Even if the train is cold, each pod has its own release.',
  warning:'Cut your fire. My crew is outside the pressure doors.',hostile:'Those sights are on you. Turn away from the works.'}
];
function walkerShift(e){return walkerShiftRadio[e.walkerPlatform||e.walkerRig>=6?2:e.walkerRig>=4?1:0]}
function angerWalkerRig(e){
 if(!e.retaliating){e.retaliating=true;(p.walkerAggression??={})[e.name]=true;const crew=walkerShift(e);say(crew.warning,crew.speaker,1)}
}
function walkerWorkOrder(e){
 if(e.walkerPlatform)return 'Pressure tests and boom servicing';
 return e.cutterSeats?e.walkerMineral+' extraction · two rotary cutters':'Moored for '+e.walkerMineral.toLowerCase()+' assay and cutter service';
}
function hailWalkerRig(e){
 if(!isWalkerRig(e))return false;
 const crew=walkerShift(e);
 if(isHostile(e)){say(crew.hostile,crew.speaker,1);return true}
 const history=p.walkerHails??={},visits=history[e.name]||0;
 const key=visits%2?'lead':e.walkerPlatform?'platform':e.cutterSeats?e.walkerMineral.toLowerCase():'tender';
 say(crew[key],crew.speaker,1);
 if(key==='lead'&&!p.walkerLeads?.[crew.speaker]){
  (p.walkerLeads??={})[crew.speaker]=true;log(crew.speaker+' aboard '+e.name+' · '+crew.lead);
 }
 history[e.name]=visits+1;save();return true;
}
function scanWalkerRig(e){
 const weapons=Array.from({length:defenseGunCount(e)},(_,i)=>{
  const tier=e.walkerPlatform?3:i<4?1:i<8?2:3,spec=walkerBattery(e,i,U.guns[e.gunIndex]);
  return {label:'Emplacement '+(i+1),name:e.walkerPlatform?'Platform turret':'Excavator turret',tier,rate:spec.rate,range:Math.round(spec.range)};
 });
 e.scanned=true;e.scanStarted=simTime;e.scanReport={time:simTime,weapons,ship:e.name,role:e.walkerPlatform?'Service platform':'Mining vessel',
  faction:e.faction,shield:0,shieldType:'Pressure bulkheads',activity:walkerWorkOrder(e),cargo:{}};
 observeContact(e,'Installation scan');notify('Survey complete · '+weapons.length+' emplacements · '+e.scanReport.activity,4200);save();return true;
}

function updateWalkerCutters(dt){
 if(dt<=0)return;
 const time=p.walkerGasTime;
 for(const e of world){
  if(!e.cutterSeats||dist(e.pos,flight.pos)>430)continue;
  for(const arm of walkerArms(e,time,V.basis(e.yaw,e.pitch,e.roll))){
   // Sound the feed as the teeth take load. Entering range midway through a cut stays quiet.
   if(arm.beat>=.41&&arm.beat<.41+Math.min(.1,dt*.16))soundAt('cutter',arm.tip,{kind:e.walkerMineral});
  }
 }
}
