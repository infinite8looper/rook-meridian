'use strict';

// The miners built the gatehouse into a basalt slab. The receiving gallery
// faces local -Z, clear of both the rock and the two outer pressure galleries.
function visitVerdantGate(port,r,basis,t=worldClock){
 const at=v=>mountToWorld(v,port.pos,basis,1);
 r.mesh('verdant-basalt',Landmarks.verdantBasalt,port.pos,1,basis,3);
 r.mesh('verdant-colony',Landmarks.verdantColony,port.pos,1,basis,{mode:9,cityTime:t});
 if(r.glow&&r.cam?.eye){
  const eye=V.sub(r.cam.eye,port.pos);
  // Do not project the lights through the far side of the asteroid.
  if(V.dot(eye,basis[2])< -125&&V.len(eye)<1600){
   for(const [x,y] of [[25,54],[15,63],[38,49]])r.glow(at([x,y+5.35,-105.28]),'#ffac5c',5.8);
   for(const side of [-1,1]){
    for(const [x,y,z] of [[20,-18.7,-126.5],[7.2,29.1,-120],[39,-12.8,-125],[32,-37,-106]])
     r.glow(at([side*x,y,z]),'#ffa964',5.7);
    for(let i=0;i<(side<0?4:3);i++)for(const offset of [-1,1])
     r.glow(at([side*(side<0?51.8:50.35)+offset*(side<0?44:38)*.29,7.57+11.5*i,-125+1.7*i]),'#ffc588',3.4);
   }
  }
 }
 const dish=V.basis(.32*Math.sin(t*.16),.62+.12*Math.cos(t*.13)).map(v=>worldWeaponAxis(v,basis));
 r.mesh('verdant-port-dish',Landmarks.hollowTrackingDish,at([-54,68,-96]),9,dish,9);
}
const verdantPorts=[
 ['Cali Base',15888,-5780,0],['Java Station',320,-15700,0],['Tau-31 Construction Site',-14694,22393,180],
 ['hole:Tau-29',23438,7619,45],['hole:Kyushu',21711,-14178,110],['hole:Tau-37',6591,-26628,-150],['gate:Tau-31',-15294,24263,-35]
];
const verdantDefense=[
 ['Verdant lookout','Outcasts',[[16874,0,-7202],[16442,0,-3796],[13992,0,-6365]]],
 ['Construction guard','Bretonia Mining and Manufacturing',[[-13801,-155,21678],[-14843,-155,21224],[-13436,-155,23623],[-14354,-155,24274],[-16085,-155,21891]]],
 ['Beryllium guard','Bretonia Mining and Manufacturing',[[10834,0,21402],[10816,0,20100]]]
];
function placeVerdantSurvey(){
 Art.cache('art/verdant-basalt.webp');Art.cache('art/verdant-rooms.webp');
 placeSurveyPorts(verdantPorts);
 Object.assign(laneRoutePort('Cali Base'),{verdantGate:true,r:200});
 for(const [name,faction,positions] of verdantDefense)for(const [i,pos] of positions.entries()){
  const key=name+' '+(i+1),saved=p.verdantBatteries?.[key];if(saved?.down)continue;
  if(faction==='Outcasts'){
   add('traffic',key,pos.slice(),{verdantBattery:key,faction,...rockEmplacementFit('ore',i+1,saved)});
   continue;
  }
  const index=name==='Construction guard'?i:i+5;
  add('traffic',key,pos.slice(),{verdantBattery:key,faction,...companyPlatformFit(index,saved)});
 }
 const lamps=[[-12802,22787],[-9813,22539],[-6823,22290],[-3833,22042],[-844,21794],[2146,21546],[5136,21297],[8126,21049]];
 for(const [i,[x,z]] of lamps.entries())add('waypoint','Drift construction light '+(i+1),[x,0,z],{channelLamp:true,oreAid:true,scale:9,r:18});
 for(const [i,[x,z]] of [[-12803,22787],[-5329,22166],[2146,21546]].entries()){
  add('waypoint','Drift relay works '+(i+1),[x,0,z],{constructionFrame:'Drift '+(i+1),constructionStage:'gantry',oreAid:true,scale:20,r:48,yaw:-85*Math.PI/180});
 }
}
const verdantClipSeconds={verdantBearing:7.2,verdantKade:4.4,verdantCodes:3.76,verdantWatch:5.6,hail:6.0,verdantPermit:5.92,verdantBerth:6.48,
 guide:7.9,coastTable:5.44,coastLead:6.48,callBack:9.28,coastAnswer:4.64,coastTurn:7.28,coastClear:4.8,azurePatrol:5.44,azurePatrolHalf:2.4,azurePatrolClear:4.56};
function rememberShearCrossing(){
 const escort={};
 for(const e of expeditionShips())if(!e.expeditionFoe){
  escort[e.expeditionRole]={health:e.health,shield:e.shield};
 }
 p.mission.verdantEscort=escort;
}
function buildVerdantScreen(s,start){
 const m=p.mission,guard=m.verdantEscort||{shear0:{},shear1:{},shear2:{},shear3:{}};
 for(const [role,condition] of Object.entries(guard)){
  if(!role.startsWith('shear'))continue;
  const i=Number(role.slice(5)),offset=[(i%2?1:-1)*(85+i*21),18+i*8,105-i*33];
  krellActor(role,i?'Shear '+(i+1):'Shear One',22,start,offset,450,false,{passSlot:i,gunIndex:U.guns.findIndex(g=>g.name==='Shear Repeater'),...condition});
 }
 for(const e of expeditionShips())if(!s.ships[e.expeditionRole]&&guard[e.expeditionRole])Object.assign(e,guard[e.expeditionRole]);
 const run=s.verdantApproach,q=expeditionShip('quill');
 if(q&&run.docked)q.docked=true;
 else if(q&&run.berth&&!q.npcPort)q.npcPort={...run.berth,port:krellPort().id,ticket:++portQueueTicket};
}
function updateVerdantApproach(s){
 const run=s.verdantApproach,port=krellPort();
 queueFlightOrders(run,'verdantBearing','verdantKade','verdantCodes');
 if(!run.marked&&run.heard.includes('verdantBearing')){run.marked=true;selectExpedition();save()}
 if(run.marked&&!s.verdantCheckpoint){save();s.verdantCheckpoint=JSON.parse(JSON.stringify(p));save()}
 if(!run.hailed&&dist(flight.pos,port.pos)<=4500){
  run.hailed=true;queueFlightOrders(run,'verdantWatch','hail','verdantPermit','verdantBerth');save();
 }
 playFlightOrders(run,krellTalk,verdantClipSeconds);
 if(!run.cleared&&run.heard.includes('verdantPermit')){run.cleared=true;save()}
 if(!run.landing&&run.heard.includes('verdantBerth')){run.landing=true;save()}
 if(!run.docked)return;
 delete s.verdantCheckpoint;finishKrellApproach(port,run);
}
function holdVerdantBerth(port){
 if(!inInteractionRange(port,flight.pos))return false;
 const run=expeditionState().verdantApproach;
 flight.auto=null;flight.throttle=0;flight.cruise=false;
 if(!run.waiting){run.waiting=true;notify(run.cleared?'Clearance received · following Long Measure into the gallery':'Holding for the Verdant Gate watch');save()}
 return true;
}
function updateCoastDeparture(s){
 const r=s.coastGuide,hole=krellPortal(),gap=dist(flight.pos,hole.pos);
 queueFlightOrders(r,'guide','coastTable','coastLead');
 // Give the helm the bearing while Shear describes the crossing. The
 // 7 km callback and Kade's clearance still wait their turn on the radio.
 if(!r.course&&(r.heard.includes('coastTable')||r.heard.includes('coastLead'))){
  r.course=true;selectExpedition();save();
 }
 if(r.course&&gap<=7000&&!r.called){r.called=true;queueFlightOrders(r,'callBack','coastAnswer');save()}
 if(r.patrol&&!r.patrol.cleared){updateCoastPatrol(s,hole,gap);return}
 if(r.heard.includes('coastAnswer')&&gap<=1000&&!r.farewell){r.farewell=true;queueFlightOrders(r,'coastTurn','coastClear');save()}
 playFlightOrders(r,krellTalk,verdantClipSeconds);
 if(r.heard.includes('coastTurn')&&!r.turning){r.turning=true;save()}
 if(r.heard.includes('coastClear')&&s.phase!=='open'){
  const waiting=r.waiting;delete r.waiting;krellPhase('open');if(waiting)maneuver('dock',hole);
 }
}
// A Directorate wing waits off the aperture. Kade and Shear One stay in the
// fight, and the pilot takes the crossing once the wing is gone.
const coastPatrolWing=8;
function coastPatrolStation(hole){
 return V.add(hole.pos,V.mul(V.unit(V.sub(laneRoutePort('Cali Base').pos,hole.pos)),1500));
}
function buildCoastPatrol(s){
 const at=s.contact||coastPatrolStation(krellPortal());
 for(let i=0;i<coastPatrolWing;i++)krellActor('coastWing'+i,'Directorate interceptor '+(i+1),15,at,[(i%2?1:-1)*(60+i*35),20+i*18,i*40],138,true,{cloak:1,passSlot:i,coastWing:true});
}
function updateCoastPatrol(s,hole,gap){
 const r=s.coastGuide;
 if(s.phase!=='patrol'){
  // Cruise covers the last kilometres before the scientists finish their
  // call. Stop short of the wing and let them, then Kade reports it.
  if(r.called&&gap<=4000){
   delete r.waiting;manualFlight();flight.cruise=false;queueFlightOrders(r,'azurePatrol');
   krellPhase('patrol',coastPatrolStation(hole));
  }
 }else if(!r.patrol.sighted){
  if(r.heard.includes('coastAnswer')){
   r.patrol.sighted=true;if(flight.autoMode==='formation')manualFlight();selectExpedition();
   s.verdantCheckpoint=JSON.parse(JSON.stringify(p));save();
  }
 }else if(!expeditionHostiles().length){
  r.patrol.cleared=true;delete s.verdantCheckpoint;repairKrellConvoy();
  // Finish a sentence under way, but drop a call the fight has overtaken.
  r.calls=r.calls.filter(key=>!key.startsWith('azurePatrol')||radio?.orderBook===r&&radio.flightOrder===key);
  queueFlightOrders(r,'azurePatrolClear');krellPhase('start');
 }else if(expeditionHostiles().length<=coastPatrolWing/2&&!r.patrol.half){
  r.patrol.half=true;queueFlightOrders(r,'azurePatrolHalf');save();
 }
 playFlightOrders(r,krellTalk,verdantClipSeconds);
}
function coastPatrolVictim(e){
 if(!e.expeditionFoe){
  return expeditionHostiles().filter(q=>q.cloak<.9).sort((a,b)=>dist(a.pos,e.pos)-dist(b.pos,e.pos))[0]||null;
 }
 // Half the wing hunts Kade and Shear One. The rest come for the pilot.
 return e.passSlot%4===1&&expeditionShip('kade')||e.passSlot%4===3&&expeditionShip('shear0')||null;
}
function moveCoastGuide(e,s,dt){
 const r=s.coastGuide;
 if(s.phase==='patrol'){
  if(e.expeditionFoe&&!r.patrol.sighted){e.cloak=1;e.vel=[0,0,0];return true}
  const foe=!e.expeditionFoe&&coastPatrolVictim(e);
  if(!foe||dist(foe.pos,e.pos)<=650)return false;
  steerPatrol(e,foe.pos,390,dt);return true;
 }
 if(e.expeditionRole!=='shear0')return false;
 if(r.turning){
  const port=laneRoutePort('Cali Base');
  if(!e.npcPort&&r.berth)e.npcPort={...r.berth,port:port.id,ticket:++portQueueTicket};
  if(e.npcPort){updateNpcPort(e,dt);if(e.docked){krellDepartShip(e);save()}}
  else if(steerPatrol(e,berthFrame(port).exit,365,dt)&&queueNpcBerth(e,port,true))e.npcPort.holdDocked=true;
 }else followWingSlot(e,dt,[78,28,95]);
 return true;
}

function placeVerdantBelt(){
 const exclusions=[[-179,298,8000],[15923,-5760,1000],[21691,-14164,1000],[6582,-26634,1000],[-14796,22952,2000],[290,-15827,1000],[23264,7802,1000]];
 const belt={name:'Verdant basalt barrier',kind:'radiation',pos:[-4,0,298],r:90000,axes:[90000,30000,90000],cos:1,sin:0,dose:.03,
  exclusions:exclusions.map(([x,z,r])=>({pos:[x,0,z],r}))};
 hazardZones.push(belt);
 const seams=[['Niobium',-3859,-14468,3000],['Niobium',-1130,-22248,3000],['Niobium',-6588,-19399,2000],['Beryllium',9164,20963,4000]];
 const holes=[[9520,10039,6000],[18421,16958,5000],[17175,26789,5000]];
 for(const [i,[x,z,r]] of holes.entries())hazardZones.push({name:'Verdant mine bank '+(i+1),kind:'minefield',pos:[x,0,z],r});
 const rand=seeded('Verdant basalt survey'),port=laneRoutePort('Cali Base'),exit=expeditionPortal('hole','Kyushu'),entry=expeditionPortal('hole','Tau-29');
 const paths=[[entry.pos,port.pos],[port.pos,exit.pos],[port.pos,laneRoutePort('Java Station').pos]];
 const bodies=world.filter(e=>['station','planet','gate','hole'].includes(e.kind)||e.verdantBattery||e.oreAid);
 function rock(pos,r,good){
  if(zoneDepth(belt,pos)<=0||bodies.some(e=>dist(e.pos,pos)<e.r+r+90))return;
  if(paths.some(([a,b])=>segmentGap(a,b,pos)<r+120))return;
  if(world.some(e=>e.fieldRock&&dist(e.pos,pos)<r+e.r+18))return;
  add('rock',good?good+' vein':'Weathered greenstone',pos,{r,scale:r,model:Math.floor(rand()*24),fieldRock:true,verdantStone:true,
   yaw:rand()*6,spin:(rand()-.5)*.025,shelfPitch:rand()*3,ore:0,good:good||'Copper'});
 }
 for(const [a,b] of paths){
  const side=V.unit(V.cross([0,1,0],V.sub(b,a)));
  for(let i=0;i<96;i++){
   const rad=170+rand()**1.5*3300,angle=rand()*Math.PI*2;
   rock(V.add(V.mix(a,b,rand()),V.add(V.mul(side,rad*Math.cos(angle)),[0,rad*Math.sin(angle),0])),15+rand()**2*124);
  }
 }
 for(const [good,x,z,r] of seams){
  hazardZones.push({name:good+' seam',kind:'mineral',pos:[x,0,z],r});
  for(let i=0;i<48;i++){
   const pos=[x+(rand()*2-1)*r,(rand()*2-1)*r,z+(rand()*2-1)*r];
   if(dist(pos,[x,0,z])<r)rock(pos,15+rand()**2*70,good);
  }
 }
}

// Dock can engage while Shear is still speaking. At launch speed the
// pilot has coasted half a kilometre off the surveyed centre-to-centre
// route by then. Join the cut before the first greenstone. Return the
// original goal well outside the 850 m cruise disengagement envelope.
function coastBearing(auto,f){
 if(!p.mission?.expeditionState?.coastGuide||f.autoMode!=='dock'||auto!==krellPortal())return null;
 const port=laneRoutePort('Cali Base');
 if(!port||dist(f.pos,port.pos)>3600)return null;
 const opening=V.mix(port.pos,auto.pos,.4);
 if(dist(f.pos,opening)<970||segmentGap(berthFrame(port).exit,opening,f.pos)>500)return null;
 return opening;
}
