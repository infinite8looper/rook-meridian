'use strict';

const hollowPorts=[
 ['hole:Tau-31',-35065,549,-50],['gate:Tau-31',-33862,15230,-110],['gate:Kyushu',33970,-18433,122],
 ['hole:Tau-23',-4878,-30114,-160],['Shinkaku Station',-20505,2897,90],
 ['Freeport 6',-691,26572,0],['Nago Station',23423,14793,0,156]
];
const hollowLanes=[
 {from:'gate:Tau-31',to:'Freeport 6',rings:[[-30943,16222],[-23834,18614],[-16726,21006],[-9617,23397],[-2509,25789]]},
 {from:'Freeport 6',to:'Nago Station',rings:[[1149,25498],[7832,22094],[14516,18691],[21199,15288]]},
 {from:'Nago Station',to:'gate:Kyushu',rings:[[23476,12979],[25567,5776],[27658,-1426],[29749,-8629],[31840,-15832]]}
];
const hollowChannels={
 water:{receiver:'Shinkaku Station',fleet:'juniperWorks',label:'Juniper',side:-1,
  lights:[[-21806,0,262],[-23152,0,-2419],[-24498,0,-5100],[-25844,0,-7781],[-27190,0,-10462]]},
 carbon:{receiver:'Nago Station',fleet:'carbonWorks',label:'Carbon works',side:1,
  lights:[[22584,16,13477],[21685,48,10615],[20786,80,7753],[19887,111,4891],[18988,143,2029]]}
};
function placeHollowSurvey(){
 placeSurveyPorts(hollowPorts);
 Object.assign(laneRoutePort('Shinkaku Station'),{
  hollowRelay:true,r:125,
  concourseNotice:'Welcome to Juniper Hollow. Follow the blue lamps to the water works. The relay counter is on the concourse above the unloading bays.'
 });
 if(p.hollowSurvey>=2)Object.assign(laneRoutePort('Nago Station'),{model:6,scale:51,r:130});
 for(const {label:channel,lights} of Object.values(hollowChannels))for(const [i,pos] of lights.entries()){
  add('waypoint',channel+' mining channel light '+(i+1),pos,{channelLamp:true,oreAid:true,scale:9,r:18});
 }
}
function visitHollowRelay(port,r,basis,t=worldClock){
 r.mesh('juniper-processing-works',Landmarks.hollowProcessingWorks,port.pos,1,basis,9);
 const mast=mountToWorld([0,49,7],port.pos,basis,1);
 const azimuth=t*.085,tilt=.69+Math.sin(t*.061)*.09;
 const dishBasis=V.basis(azimuth,tilt,0).map(axis=>worldWeaponAxis(axis,basis));
 r.mesh('juniper-wire-dish',Landmarks.hollowTrackingDish,mast,12,dishBasis,9);
}
// Only the drawing pass owns light spill. Inspection and contact use
// the same underlying fittings without generating any glow sprites.
function juniperWorkLights(port,r,basis,t){
 const eye=V.sub(r.cam.eye,port.pos);
 if(V.len(eye)>1800||V.dot(eye,basis[2])>-122)return;
 const light=(pos,color,radius)=>r.glow(mountToWorld(pos,port.pos,basis,1),color,radius);
 const pulse=Math.max(0,Math.cos(t*3.15))**8;
 light([0,11.55,-121.6],'#ffb953',6);
 for(const s of [-1,1]){
  for(const x of [30,74])light([s*x,14.55,-84],'#ff3124',2.8+3.9*pulse);
  if(V.dot(eye,basis[2])<-156)light([s*52,-15.15,-89.5],'#ffaa44',3.3);
  if(Math.abs(V.dot(eye,basis[0]))<Math.abs(V.dot(eye,basis[2])+117)*.24){
   for(let i=0;i<4;i++)light([s*15.1,2.4,-114+i*7],'#60baff',2.1+1.1*Math.sin(t*5-i));
  }
 }
}
function hollowFleetFix(){return p.hollowSurvey?[-22214,-5,-17148]:krellFleetFix}
function hollowRallyFix(){return p.hollowSurvey?[-11975,0,-22860]:krellRally}
// A box spans a lane or buoy chain, a cylinder follows a mining approach,
// and a sphere clears a port, jump aperture or encounter site.
const hollowClearings={
 nearHole:[-35065,0,549,300], station:[-20460,0,2943,3000], outerHole:[-4932,0,-29924,1000],
 freeport:[-776,0,26266,1500], gate:[32854,0,-17824,2000], eastFix:[14546,0,2671,600], westFix:[-34358,0,-13014,600],
 lane1:[-16726,0,21006,800,1200,31598,-109],lane2:[11174,0,20393,800,1200,24098,117],lane3:[27658,0,-1426,800,1200,31598,164],
 eastLights:[20473,80,6691,600,200,14015,17],westLights:[-24498,0,-5100,500,200,12015,27],
 worksMouth:[22821,0,14099,750,1561,22],worksRun:[20575,0,6773,750,13770,17]
};
function insideHollowClearing(pos,r,shape){
 const [x,y,z,width,height,length,yaw]=shape,dx=pos[0]-x,dy=pos[1]-y,dz=pos[2]-z;
 if(shape.length===4)return Math.hypot(dx,dy,dz)<width+r;
 const cylinder=shape.length===6,angle=(cylinder?length:yaw)*Math.PI/180;
 const across=dx*Math.cos(angle)-dz*Math.sin(angle),along=dx*Math.sin(angle)+dz*Math.cos(angle);
 if(cylinder)return Math.hypot(across,dy)<width+r&&Math.abs(along)<height/2+r;
 return Math.abs(across)<width/2+r&&Math.abs(dy)<height/2+r&&Math.abs(along)<length/2+r;
}
function hollowMinerals(zone,rand,amount,good,clearings){
 const {pos,axes,cos,sin}=zone;
 for(let i=0;i<amount;i++){
  const x=(rand()*2-1)*axes[0],y=(rand()*2-1)*axes[1],z=(rand()*2-1)*axes[2];
  const at=V.add(pos,[cos*x-sin*z,y,sin*x+cos*z]),r=12+rand()**2*65;
  if(excavatorMoorOccupied(at,r)||zoneDepth(zone,at)<.16||clearings.some(c=>insideHollowClearing(at,r,hollowClearings[c])))continue;
  if(world.some(e=>['rock','station','planet','gate','hole','lane'].includes(e.kind)&&dist(e.pos,at)<r+e.r+150))continue;
  const carbon=good==='Hydrocarbons';
  add('rock',carbon?'Carbon-rich ice':good==='Oxygen'?'Oxygen-bearing ice':'Water ice',at,{ice:!carbon,fieldRock:true,scale:r,r,model:i%12,yaw:rand()*6,spin:rand()*.025,good,ore:2});
 }
}
function placeHollowFields(){
 const ice=(pos,axes,angle=0)=>({pos,axes,r:Math.max(...axes),cos:Math.cos(angle),sin:Math.sin(angle),kind:'ice',clearIce:true});
 const near=hazardZones.find(z=>z.name==='Juniper methane field'),outer=hazardZones.find(z=>z.name==='Outer methane field');
 Object.assign(near,ice([-31104,0,-7591],[12000,3000,12000]));
 Object.assign(outer,ice([-242,0,-29597],[15000,5000,12000]),{name:'Outer oxygen ice'});
 const water={...ice([-4666,0,24134],[17000,8000,13000],-Math.PI/6),name:'Freeport crystal field'};
 const carbon={...ice([26879,0,-136],[15000,7000,25000]),name:'Carbon works field',kind:'dust'};
 hazardZones.push(water,carbon);
 hollowMinerals(near,seeded('Juniper fairway'),260,'Water',['nearHole','westLights','westFix']);
 hollowMinerals(outer,seeded('Outer oxygen ice'),230,'Oxygen',['outerHole']);
 hollowMinerals(water,seeded('Freeport crystals'),160,'Water',['freeport','lane1','lane2','eastFix']);
 hollowMinerals(carbon,seeded('Carbon works seam'),200,'Hydrocarbons',['eastLights','station','gate','lane2','lane3','eastFix','worksMouth','worksRun']);
 for(const [i,pos] of [[-8684,0,-24039],[126,0,-23058],[8476,0,-25708]].entries()){
  const pocket={name:'Oxygen pocket '+(i+1),kind:'gas',pos,r:3000};hazardZones.push(pocket);
  hollowMinerals({...pocket,...ice(pos,[3000,3000,3000])},seeded(pocket.name),36,'Oxygen',[]);
 }
}
function updateHollowApproach(s){
 const run=s.hollowFlight,port=krellPort();
 queueFlightOrders(run,'hollowArrival','hollowHeading');
 if(!run.marked&&run.heard.includes('hollowHeading')){
  run.marked=true;queueFlightOrders(run,'station','hollowWire','hollowTape','hollowHand','hollowApproach');selectExpedition();save();
 }
 if(run.marked&&dist(flight.pos,port.pos)<=2000&&!run.hailed){
  run.hailed=true;queueFlightOrders(run,'hollowMouth','hollowFirst','hollowClear');save();
 }
 playFlightOrders(run,krellTalk,hollowClipSeconds);
 if(!s.hollowCheckpoint&&run.heard.includes('hollowFirst')){
  save();s.hollowCheckpoint=JSON.parse(JSON.stringify(p));save();
 }
 if(!run.landing&&run.heard.includes('hollowClear')){run.landing=true;save()}
 if(run.docked&&run.landing){
  rememberHollowOrbit();delete s.hollowCheckpoint;finishKrellApproach(port,run);
 }
}
function holdHollowBerth(e){
 const run=p.mission?.expeditionState?.hollowFlight;
 if(!run||e!==krellPort())return false;
 if(run.marked&&!inInteractionRange(e,flight.pos))return false;
 flight.auto=null;flight.throttle=0;flight.cruise=false;
 if(run.marked&&!run.waiting){run.waiting=true;notify('Long Measure has the first berth · your clearance is queued');save()}
 else if(!run.marked)notify('Stay with the convoy for Kade’s course.');
 return true;
}
// Hold a place immediately after Long Measure. An earlier inbound ticket
// (acquired while braking for launches) would block Quill and leave both
// ships waiting for each other. Manual flight releases the normal ticket.
function queueBehindQuill(port,run,lead){
 const inbound=flight.portRequest;
 if(inbound&&(inbound.port!==port.id||inbound.kind!=='inbound'||inbound.ticket>lead.ticket))return;
 if(run.waiting||inbound)flight.portRequest={port:port.id,kind:'inbound',ticket:++portQueueTicket};
}
function moveQuillToBerth(e,run,dt){
 if(e.expeditionRole!=='quill'||!run.landing)return false;
 const port=krellPort();
 if(e.npcPort){
  queueBehindQuill(port,run,e.npcPort);
  updateNpcPort(e,dt);
  if(e.docked&&!run.docked){run.docked=true;save()}
  return true;
 }
 if(run.docked){e.docked=true;return true}
 const approach=berthFrame(port).exit;
 if(dist(e.pos,approach)>110){steerPatrol(e,approach,310,dt);return true}
 if(queueNpcBerth(e,port,true)){
  e.npcPort.holdDocked=true;
  queueBehindQuill(port,run,e.npcPort);
 }
 return true;
}

const hollowClipSeconds={
 hollowArrival:5.20,
 hollowHeading:4.80,
 hollowWire:6.00,
 hollowTape:6.56,
 hollowHand:8.16,
 hollowApproach:5.84,
 hollowMouth:5.12,
 hollowFirst:6.56,
 hollowClear:6.48,
 station:10.32
};
