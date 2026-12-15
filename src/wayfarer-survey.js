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
 const reply=u.homeAge-u.replyAt;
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
 if(u.replyAt==null)return '<small>'+pulse+' HOIST LAMP</small>';
 return '<small>'+pulse+' '+(u.waiting?'QUEUED · WAIT FOR KADE':u.homeAge-u.replyAt<.6?'FLASH SENT':'LOOKOUT · '+p.lanternAcknowledged+' HOME')+'</small>';
}
function flashPilotSignal(){
 if(mode!=='flight'||transit||warp||simTime<(flight.signalUntil||0))return;
 flight.signalUntil=simTime+.8;
 if(requestRiftWatch())return;
 if(p.mission?.expeditionState?.prisonEscape)answerLinnet(p.mission.expeditionState);
 const u=p.mission?.outlaw?.ice,port=step()?.refugeRoom==='lantern'&&laneRoutePort('Mactan Base');
 if(lanternLampInRange(port)&&u.replyAt==null){
  u.replyAt=u.homeAge;p.lanternAcknowledged=6-(p.lanternMissing?.length||0);
  observeContact(port,'Signal lamp');log('Lantern lookout · answered the count of '+p.lanternAcknowledged+' returning ships.');save();
 }
}
function visitLanternMine(port,r,basis,t=worldClock){
 const core=mountToWorld([0,-10,15],port.pos,basis,1);
 r.mesh('lantern-ice-core',()=>Models.rock(80,true),core,137,basis,10,'#ffffff','art/orbital-ice.webp');
 r.mesh('lantern-mining-works',Landmarks.lanternWorks,port.pos,1,basis);
 drawDefenseBattery(port,r,t);
 const cycle=t%38,travel=cycle<4?0:cycle<18?smoothStep((cycle-4)/14):cycle<23?1:1-smoothStep((cycle-23)/15);
 const lift=mountToWorld([-43,10+78*travel,-136],port.pos,basis,1);
 r.mesh('lantern-ore-lift',Landmarks.lanternOreLift,lift,1,basis);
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
 if(r.glow){
  const u=step()?.refugeRoom==='lantern'?p.mission?.outlaw?.ice:null,lit=lanternWatchLamp(t,u);
  if(lit)r.glow(mountToWorld([-43,97,-136],port.pos,basis,1),'#ffda90',lit*10);
 }
 if(r.glow&&cycle%1.6<.35&&travel>0&&travel<1)r.glow(V.add(lift,[0,6,0]),'#ffb567',1.8);
}
function configureWayfarerIce(){
 const zone=hazardZones.find(z=>z.name==='Lantern ice field');
 Object.assign(zone,{pos:[-48554,0,-5636],axes:[45000,30000,80000],cos:1,sin:0,r:80000,
  visibility:2000,color:'#4150a0',pockets:[],barrier:true});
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
   shelfPitch:pitch*Math.PI/180,yaw:yaw*Math.PI/180,good:'Water',ore:4});
 }
 const gate=laneRoutePort('gate:New York').pos,port=laneRoutePort('Mactan Base').pos,hole=laneRoutePort('hole:Leeds').pos;
 scatterIce(seeded('Wayfarer western ice'),[[gate,port,115,4000],[port,hole,105,3800],[port,port,65,2500]],zone);
 // The eastern mining field has no nebula. Keep the lane and the California gate approaches clear.
 const east=hazardZones.find(z=>z.clearIce);
 scatterIce(seeded('Wayfarer eastern ice'),[[[23248,180,-20020],east.pos,90,5500]],east);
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
