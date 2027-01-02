'use strict';

const forgePorts=[
 ["Holstein",-9515,-33063,0],
 ["Mainz Storage Facility",-16500,-27534,-105],
 ["Mannheim Station",-35802,31053,45],
 ["Fulda Border Station",691,-94739,80],
 ["Bruchsal Base",-302,-42959,0],
 ["gate:New Berlin",-79951,50786,-65],
 ["gate:Sigma-13",1230,-96100,170],
 ["hole:Hamburg",-28116,-33754,-90],
 ["hole:Dresden",-19975,69807,-20],
 ["hole:Sigma-13",7335,-63413,150]
];
const forgeLanes=[
 {from:'gate:New Berlin',to:'Mannheim Station',rings:[[-77714,49852],[-70883,46757],[-64051,43662],[-57220,40566],[-50388,37471],[-43557,34376],[-36725,31281]]},
 {from:'Mannheim Station',to:'Mainz Storage Facility',rings:[[-35766,30068],[-33341,22971],[-30916,15873],[-28491,8776],[-26066,1679],[-23641,-5418],[-21216,-12515],[-18791,-19612],[-16366,-26709]]},
 {from:'gate:Sigma-13',to:'Mainz Storage Facility',rings:[[756,-93613],[-1109,-86349],[-2975,-79085],[-4840,-71820],[-6705,-64556],[-8571,-57292],[-10436,-50027],[-12302,-42763],[-14167,-35499],[-16032,-28234]]}
];
const forgeBuoys={
 inbound:[[-17990,-50,-45490],[-18235,10,-45548],[-18491,80,-45522],[-18738,50,-45437],[-19023,10,-45284],[-19329,30,-45505],[-19629,130,-45618],[-19951,10,-45421],[-20332,-150,-45299],[-20688,-60,-45356],[-21013,20,-45464]],
 outbound:[[-27471,0,-45935],[-27973,150,-45957],[-28394,220,-46332],[-28415,220,-46823],[-28600,220,-47293],[-29079,160,-47444],[-29673,60,-47229],[-29970,-60,-46876],[-30584,10,-46653],[-31025,60,-46812],[-31659,50,-46716]]
};
const forgeSlips=[
 {frame:[-24059,0,-45620],hull:[-24054,42,-45549],orientation:[1,0,0,0]},
 {frame:[-23059,0,-45620],hull:[-23054,42,-45549],orientation:[0,1,0,0]},
 {frame:[-24059,0,-43620],hull:[-24054,42,-43549],orientation:[1,0,0,0]},
 {frame:[-23059,0,-43620],hull:[-23054,42,-43549],orientation:[1,0,0,0]},
 {frame:[-24059,0,-47620],hull:[-24054,-42,-47549],orientation:[0,1,0,0]},
 {frame:[-23059,0,-47620],hull:[-23054,-42,-47549],orientation:[0,1,0,0]},
 {frame:[-25059,0,-43620],hull:[-25054,42,-43549],orientation:[1,0,0,0]},
 {frame:[-25059,0,-45620],hull:[-25054,42,-45549],orientation:[1,0,0,0]},
 {frame:[-25059,0,-47620],hull:[-25054,-42,-47549],orientation:[0,1,0,0]}
];
const forgeTracks=[
 [[-18262,0,-45505],[15,85,0],[150,150,600]],
 [[-18757,30,-45410],[178,65,-177],[150,150,700]],
 [[-19330,60,-45435],[10,60,0],[150,150,900]],
 [[-20015,-20,-45462],[155,70,180],[150,150,1000]],
 [[-27730,50,-45935],[15,85,0],[150,150,900]],
 [[-28232,200,-46186],[10,35,0],[150,150,600]],
 [[-28382,270,-46590],[7,0,5],[150,150,500]],
 [[-28471,270,-47021],[-5,20,0],[150,150,500]],
 [[-28797,180,-47344],[-15,70,0],[150,150,700]],
 [[-29372,50,-47345],[165,70,175],[150,150,700]],
 [[-29834,-50,-47044],[165,40,180],[150,150,600]],
 [[-30282,-60,-46758],[-170,70,180],[150,150,700]],
 [[-30801,20,-46742],[5,70,0],[150,150,600]],
 [[-31346,30,-46766],[0,-80,0],[150,150,700]],
 [[-20690,-100,-45394],[160,-80,180],[150,150,700]]
].map(([pos,[pitch,yaw,roll],size])=>({pos,basis:V.basis(yaw*Math.PI/180,-pitch*Math.PI/180,roll*Math.PI/180),half:V.mul(size,.5)}));
const forgeSun={name:'Forge Vale primary',pos:[0,0,0],radius:2000,atmosphere:10500,lethalCenter:[0,0,0],lethalRadius:10000};
function chartedForge(){return p.system==='Frankfurt'&&!!p.forgeSurvey&&p.mission?.kesselRevision!==1}
function forgeEscapeHole(){return world.find(e=>e.kind==='hole'&&e.destination==='Hamburg'&&e.portalIndex===1)}
function placeForgeVale(){
 placeSurveyPorts(forgePorts);
 Object.assign(laneRoutePort('Bruchsal Base'),{amberRest:true,r:242,scale:1});
 Art.cache('art/amber-ironstone.webp');
 const notices={
  'Holstein':'The pumps run through high tide. A board by the apron lists which causeways are still above water.',
  'Bruchsal Base':'The pressure doors open onto two old press halls. Someone has pinned a fresh proof of tomorrow’s paper beside the freight lift.',
  'Mannheim Station':'A night shift is unloading the water board’s tankers. Beyond the freight sheds, a naval picket keeps watch over the lane interchange.',
  'Mainz Storage Facility':'The weighbridge is open. A second fence runs inside the bonded sheds, behind the locked loading doors.',
  'Fulda Border Station':'Outbound captains bring their manifests to the watch office before taking the long line south.'
 };
 for(const [name,notice] of Object.entries(notices))laneRoutePort(name).concourseNotice=notice;
 for(const [i,[x,z]] of [[-35393,31176],[-35678,31460],[-35220,31358],[-35501,31638]].entries()){
  add('installation','Water board gasometer bank '+(i+1),[x,-155,z],{veilPart:'tank bank',r:contactTree(veilSolidMesh('tank bank')).radius,scale:1,yaw:-Math.PI/4,vesselClass:'Gasometer bank'});
 }
 const secret=forgeEscapeHole();if(secret){secret.pos=[-32167,0,-46628];secret.yaw=-Math.PI/2}
 const coast=laneRoutePort('Holstein');coast.r=coast.scale=3000;coast.texture='ocean';coast.landingRing=[-8488,0,-30074];
 placeChartedPlanet(coast,52000,.49,.21);
 // The free-standing ring receives the last freight relay. Keep its real
 // location while sighting down to the ocean on that inbound heading.
 const [x,z]=forgeLanes[1].rings.at(-1);
 coast.orbitalChart.axis=V.unit(V.sub([x,0,z],coast.landingRing));
 sightLandingHorizon(coast);
 add('planet','Tarnica',[-31136,82600,35210],{r:76000,scale:76000,texture:'cobalt',uninhabited:true,spin:.38,polarBasis:V.basis(0,-.26,.46)});
 add('planet','Sluice Moon',[-18105,0,-27957],{r:1000,scale:1000,texture:'ice',uninhabited:true,spin:.6});
 for(const [i,e] of world.filter(e=>e.kind==='traffic'&&!e.mission).entries()){
  const port=laneRoutePort(forgePorts[1+i%4][0]);e.home=V.add(port.pos,e.pos);e.pos=e.home.slice();
 }
 const random=seeded('Forge Vale · east gravel concessions'),turn=-25*Math.PI/180;
 for(const e of world.filter(o=>o.kind==='rock')){
  const a=random()*2*Math.PI,d=Math.sqrt(random())*.92,x=15000*d*Math.cos(a),z=25000*d*Math.sin(a);
  e.pos=[10479+x*Math.cos(turn)-z*Math.sin(turn),(random()-.5)*6100,-59901+x*Math.sin(turn)+z*Math.cos(turn)];
 }
 for(const [route,points] of Object.entries(forgeBuoys))for(const [i,point] of points.entries()){
  add('waypoint',(route==='inbound'?'Survey light ':'Escape light ')+(i+1),point.slice(),{forgeBuoy:route,forgeMark:i,channelLamp:true,oreAid:true,r:7,scale:3});
 }
}
function prototypeYardCenter(){return chartedForge()?[-24059,0,-45620]:kesselYard}
function prototypeBerths(){
 if(chartedForge())return forgeSlips;
 return [-1,0,1].map((i,index)=>{const pos=V.add(kesselYard,[i*410,index%2*105,i*190]);return {frame:pos,hull:pos}});
}
function loadedPrototypeBerths(){
 const plots=prototypeBerths();
 // Only six of the nine surveyed slips hold commissioned prototypes during the raid.
 return chartedForge()?[2,3,4,5,6,8].map(i=>[i,plots[i]]):Array.from(plots.entries());
}
function yardChannel(route){
 return chartedForge()?forgeBuoys[route]:kesselChannels[route].map(offset=>V.add(kesselYard,offset));
}
function buildForgeGarrison(){
 const flags=[
  ['IDS Plover',[-78598,143,50964],[.4914,-.0141,.8704,.0267]],
  ['IDS Glassblower',[-78602,120,49615],[.5802,-.0287,.8132,.0357]],
  ['IDS Sluicekeeper',[-35784,325,31087],[.9301,-.0158,-.367,-.0086]],
  ['IDS Redwing',[-36612,-250,30297],[.3795,-.0006,.9252,.0066]],
  ['IDS Janus',[-16112,62,-27970],[.6096,-.0054,-.7927,-.0056]],
  ['IDS Pewter',[-17525,0,-26662],[.8896,-.0163,-.4563,-.0111]]
 ];
 const posts=[
  [[-35548,-130,30889],[.9203,-.0196,.3906,.0115]],
  [[-35896,-133,31249],[.9203,-.0196,.3906,.0115]],
  [[-16629,266,-27915],[-.3788,.0417,.9196,.0951]],
  [[-16754,88,-27408],[-.4821,.0224,.8751,.0365]]
 ];
 // Mission survey quaternions record the scalar component first.
 const orientation=([w,x,y,z])=>surveyOrientation([x,y,z,w]);
 for(const [i,[name,pos,q]] of flags.entries())moorEisenmarkShip('forgeFlag'+i,name,'battleship',pos,orientation(q));
 for(const [i,[pos,q]] of posts.entries())moorEisenmarkShip('forgePortGuard'+i,'Harbour picket '+(i+1),'gunboat',pos,orientation(q));
 const divisions=[
  ['Pilothouse watch',[-77936,250,50561],[.8821,.0186,.5,0],150,'gggggggg'],
  ['Mill watch',[-36612,300,30297],[-.3859,.0353,.9193,.0684],200,'ccc'],
  ['Storehouse watch',[-15326,300,-26497],[1,0,.35,0],200,'cccgggcggggg']
 ];
 const offsets=[[0,0],[1,0],[-1,0],[0,1],[1,1],[-1,1],[2,0],[2,1],[0,-1],[1,-1],[-1,-1],[2,-1]];
 for(const [group,[name,pos,q,spacing,classes]] of divisions.entries()){
  const basis=orientation(q);
  for(const [i,type] of Array.from(classes).entries()){
   const [x,y]=offsets[i],point=mountToWorld([x*spacing,y*spacing,0],pos,basis,1);
   moorEisenmarkShip('forgeWing'+group+'/'+i,name+' '+(i+1),type==='g'?'gunboat':'cruiser',point,basis);
  }
 }
}
function juniperArrivalReady(coast){
 const {exit,axis,basis}=berthFrame(coast);
 return dist(flight.pos,exit)<24&&ringAttitudeReady(flight.direction,V.mul(axis,-1),basis[1]);
}
function forgeConvoyOrders(s){
 if(s.forgeConvoy.waiting)return ['Landing queued. Wait for Tin Kettle.','Docking follows Marta’s clearance · Esc to cancel'];
 if(s.phase==='berth'){
  const inbound=flight.sequence?.kind==='dock'?flight.sequence.port:flight.autoMode==='dock'?getE(flight.auto):null;
  if(inbound&&inbound===kesselBerth())return ['Landing on Juniper Rest.','Look for the pump up the green stairs.'];
  return ['Land on Juniper Rest.','N → F3 · look for the pump up the green stairs'];
 }
 if(s.phase==='approach'){
  const coast=laneRoutePort('Holstein'),d=dist(flight.pos,berthFrame(coast).exit);
  if(juniperArrivalReady(coast))return ['Hold at the landing ring.','Wait for Marta’s landing call on the freight frequency.'];
  if(flight.auto===coast.id)return ['Approaching Juniper Rest.',displayDistance(d)+' · aligning with the landing ring'];
  return ['Fly with Marta to the Juniper Rest landing ring.',displayDistance(d)+' · N → F2'];
 }
 if(s.phase==='lane'){
  const second=s.route===1;
  if(transit?.lane)return [second?'Ride the second lane with Marta.':'Ride the first lane to Brass Rest.',second?'The final approach is in open space.':'Watch for the second lane at the exit.'];
  return [second?'Take the second freight lane.':'Take the first freight lane to Brass Rest.','N → F3 · lane '+(second?'2':'1')+' of 2'];
 }
 return ['Listen to Marta on the freight frequency.','Tin Kettle will mark the first lane.'];
}
function updateForgeConvoy(s){
 if(mode!=='flight')return;
 const r=s.forgeConvoy,coast=laneRoutePort('Holstein'),ring=berthFrame(coast).mouth;
 if(!s.inspectionCheckpoint){save();s.inspectionCheckpoint=JSON.parse(JSON.stringify(p));save()}
 if(s.phase==='start'&&s.age>=1){
  queueFlightOrders(r,'waterArrival');s.phase='lane';selectExpedition();save();
 }
 if(dist(flight.pos,laneRoutePort('Mannheim Station').pos)<7000)queueFlightOrders(r,'lockup');
 if(dist(flight.pos,laneRoutePort('Mainz Storage Facility').pos)<7000)queueFlightOrders(r,'waterStores');
 if(s.phase==='approach'&&dist(flight.pos,ring)<5000)queueFlightOrders(r,'newPort');
 const marta=expeditionShip('marta');
 if(marta&&r.heard.includes('newPort')&&dist(marta.pos,ring)<5000)queueFlightOrders(r,'wetFarewell');
 playFlightOrders(r,kesselFlightTalk,{waterArrival:9,lockup:10,waterStores:10,newPort:10,wetFarewell:10});
 if(s.phase==='approach'&&r.heard.includes('wetFarewell')){s.phase='berth';selectExpedition();save()}
 if(r.waiting&&s.phase==='berth'&&marta&&dist(marta.pos,ring)<950){
  delete r.waiting;maneuver('dock',coast);save();
 }
}

function visitAmberRest(port,r,basis,t=worldClock){
 r.mesh('amber-rest-ironstone',Landmarks.amberRock,port.pos,1,basis,16);
 r.mesh('amber-rest-press-halls',Landmarks.amberPrintWorks,port.pos,1,basis,{mode:17,cityTime:t});
 if(!r.glow)return;
 const lamp=(xyz,color,size)=>r.glow(mountToWorld([xyz[0],xyz[1],xyz[2]-1],port.pos,basis,1),color,size);
 const blink=Math.max(0,Math.cos(3.8*t))**12;
 for(const side of [-1,1]){
  lamp([side*88,44,-148],'#ff522d',2.6+6*blink);
  lamp([side*70,33,-160],'#c2ecff',7.4);
  lamp([side*38,23,-160],'#d9f4ff',6.4);
  lamp([side*2.8,19,-166],'#47e2ff',4.8);
 }
}

const amberAssaultOrigin=[3123,288,-41852],amberFlightOrigin=[-110,27,-42728];
function buildAmberDefense(s){
 const r=s.amberDefense;
 if(!r.engaged)return;
 for(const [wing,center,foe] of [['press',amberFlightOrigin,false],['assault',amberAssaultOrigin,true],['reserve',amberAssaultOrigin,true]]){
  if(wing==='reserve'&&!r.reinforced)continue;
  for(let i=0;i<5;i++){
   const role=wing+i,rank=Math.ceil(i/2),pos=V.add(center,[(i%2?1:-1)*rank*82,rank*12,rank*85]);
   const name=foe?(wing==='reserve'?'Directorate reserve ':'Directorate heavy '):'Print shop interceptor ';
   const hull=kesselActor(role,name+(i+1),foe?15:25,pos,foe?305:445,{foe,amberWing:wing,passSlot:i,gunIndex:foe?7:9,
    ...(foe&&r.pairedGuns?directoratePair(i):{}),yaw:-Math.PI/2});
   if(hull?.pressBerth){hull.npcPort={...hull.pressBerth,port:laneRoutePort('Bruchsal Base').id,ticket:++portQueueTicket};delete hull.pressBerth}
   if(hull&&r.landed?.includes(role))hull.docked=true;
  }
 }
}
function amberApproach(){
 return kesselLocal('Amber Rest harbour approach',V.add(laneRoutePort('Bruchsal Base').pos,[420,110,630]));
}
function amberVictim(e,s){
 if(!s.amberDefense.engaged||s.phase==='berth')return null;
 const base=laneRoutePort('Bruchsal Base');
 if(e.expeditionFoe&&e.passSlot===0&&dist(flight.pos,base.pos)<3100)return null;
 const candidates=expeditionShips().filter(q=>q.expeditionFoe!==e.expeditionFoe&&!q.docked);
 return nearest(candidates,e.pos)||null;
}
// Give each interceptor a separate approach to the same hostile. Let the
// pilot climb or dive with the target without crossing a wingmate's path.
function pressLevel(e){return 35+e.passSlot*48}
function pressApproach(e,point){
 return [point[0],pressLevel(e)+clamp((point[1]-130)*.2,-12,12),point[2]];
}
function flyPressPass(e,point,dt){
 const aim=pressApproach(e,point);
 if(e.pass)e.pass[1]=aim[1];
 flyCombatPass(e,aim,dt,e.passSlot);
}
function moveAmberShip(e,s,dt){
 const r=s.amberDefense,base=laneRoutePort('Bruchsal Base');
 if(e.expeditionRole==='otto'&&(!r.broken||s.phase==='berth')){
  if(getE(flight.auto)===e&&flight.autoMode==='formation'){
   if(s.age>5)depotCourse(e,amberApproach().pos,370,dt);
  }else followWingSlot(e,dt,[-50,0,-100]);
  return true;
 }
 if(e.amberWing==='press'&&s.phase==='berth'){
  if(e.docked)return true;
  if(e.npcPort){updateNpcPort(e,dt);if(e.docked){(r.landed??=[]).push(e.expeditionRole);save()}return true}
  // Stage beside the gallery on the opposite side from the pilot. Only
  // the next ticket in the queue should bring a ship onto the centreline.
  const b=berthFrame(base),hold=mountToWorld([-280,pressLevel(e),220],b.mouth,b.basis,1);
  if(dist(e.pos,hold)>55)depotCourse(e,hold,225,dt);
  else if(queueNpcBerth(e,base,true))e.npcPort.holdDocked=true;
  return true;
 }
 const enemy=amberVictim(e,s),point=enemy?.pos||flight.pos;
 if(dist(point,e.pos)>765){
  const dest=dist(point,base.pos)>3000?V.add(base.pos,V.mul(V.unit(V.sub(point,base.pos)),2750)):point;
  depotCourse(e,e.amberWing==='press'?pressApproach(e,dest):dest,280,dt);return true;
 }
 return false;
}
function amberLosses(s){return s.lost.filter(role=>role.startsWith('assault')||role.startsWith('reserve')).length}
function updateAmberDefense(s){
 if(mode!=='flight')return;
 const r=s.amberDefense,base=laneRoutePort('Bruchsal Base'),guide=expeditionShip('otto');
 if(!s.amberCheckpoint){save();s.amberCheckpoint=JSON.parse(JSON.stringify(p));save()}
 if(s.phase!=='berth')queueFlightOrders(r,'pressClearance','records');
 if(!r.engaged&&guide&&dist(guide.pos,base.pos)<=6000){
  // Amber Rest calls for help before its attackers come into view.
  r.engaged=true;queueFlightOrders(r,'yardHelp');expeditionPhase('attack');
 }
 const down=amberLosses(s),friends=s.lost.filter(role=>role.startsWith('press')).length;
 if(r.engaged&&s.phase!=='berth'){
  if(!r.broken&&dist(flight.pos,base.pos)<=3000){
   r.broken=true;queueFlightOrders(r,'yardHelp','pressBreak','pressShutters');
   if(getE(flight.auto)===guide&&flight.autoMode==='formation')manualFlight();
   selectExpedition();save();
  }
  if(down>=2&&!r.reinforced){r.reinforced=true;queueFlightOrders(r,'pressReserve');expeditionPhase('reinforce')}
  if(friends===2)queueFlightOrders(r,'pressTwoLost');
  if(friends===4)queueFlightOrders(r,'pressLastWing');
  if(down===7)queueFlightOrders(r,'pressSeven');
  if(down===10){queueFlightOrders(r,'pressDock','welcome');expeditionPhase('berth')}
  else if(!guide||dist(guide.pos,flight.pos)>6000){r.failed=true;flight.auto=null;flight.cruise=false;flight.throttle=0;save();mode='dead';deathPage();return}
 }
 // Do not announce a stale count when a fast attack gets ahead of
 // the radio. Let an already audible transmission finish. A queued
 // instruction on an older save is subject to the same validity check.
 for(let i=r.calls.length-1;i>=0;i--){
  const key=r.calls[i];
  if(i===0&&radio?.orderBook===r&&radio.flightOrder===key)continue;
  const stale=s.phase==='berth'
   ? key!=='pressDock'&&key!=='welcome'
   : key==='pressSeven'&&down!==7||key==='pressReserve'&&down>=7||
     key==='pressTwoLost'&&friends!==2||key==='pressLastWing'&&friends!==4;
  if(!stale)continue;
  r.calls.splice(i,1);
  if(r.orderRecording?.key===key)delete r.orderRecording;
 }
 playFlightOrders(r,kesselFlightTalk);
}

const forgeMineCenter=[-24859,0,-45726];
// Sensors ask about every contact in the perimeter. Bound the tilted
// channels by their half diagonals and include the whole lane between
// adjacent lights. The spherical clearing is tested separately.
const forgePassageBounds=[0,1,2].map(axis=>{
 const extents=forgeTracks.map(t=>[t.pos[axis],V.len(t.half)]);
 for(const point of Object.values(forgeBuoys).flat())extents.push([point[axis],75]);
 return [Math.min(...extents.map(([v,r])=>v-r)),Math.max(...extents.map(([v,r])=>v+r))];
});
function insideForgePassage(pos){
 if(dist(pos,[-24059,0,-45620])<=3500)return true;
 for(let i=2;i>=0;i--)if(pos[i]<forgePassageBounds[i][0]||pos[i]>forgePassageBounds[i][1])return false;
 for(const t of forgeTracks){
  const delta=V.sub(pos,t.pos);
  if(t.basis.every((axis,i)=>Math.abs(V.dot(delta,axis))<t.half[i]))return true;
 }
 // The published buoys mark the pilot's centre line. Reserve room for a
 // loaded freighter between successive lights, including each angled join.
 for(const points of Object.values(forgeBuoys))for(let i=1;i<points.length;i++)
  if(segmentGap(points[i-1],points[i],pos)<75)return true;
 return false;
}
function placeForgeFields(){
 const volume=(name,kind,pos,axes,degrees)=>({name,kind,pos,axes,r:Math.max(...axes),cos:Math.cos(degrees*Math.PI/180),sin:Math.sin(degrees*Math.PI/180)});
 hazardZones=[
  {kind:'stellar atmosphere',name:forgeSun.name,pos:forgeSun.pos,r:forgeSun.atmosphere,star:forgeSun},
  volume('Eastern gravel concessions','dust',[10479,0,-59901],[15000,5000,25000],-25),
  {...volume('Copper weather','nebula',[-36813,0,-33853],[16000,20000,26000],-40),color:'#403125',exclusions:[{pos:laneRoutePort('Bruchsal Base').pos,r:2000},{pos:prototypeYardCenter(),r:3500}]},
  {name:'Experimental yard perimeter',kind:'minefield',pos:forgeMineCenter,r:7000,forgePerimeter:true}
 ];
 const random=seeded('Forge Vale · live perimeter mines');
 for(let i=0;i<680;i++){
  const v=[random()*2-1,random()*2-1,random()*2-1],pos=V.add(forgeMineCenter,V.mul(v,7000));
  if(V.len(v)>1||insideForgePassage(pos)||p.forgeSpentMines?.includes(i))continue;
  add('hazard','Yard perimeter mine',pos,{forgeMine:i,hazardType:'minefield',r:7,scale:2,health:22,trigger:65,damage:58});
 }
}

// Each travelling head ends on the first real surface of its assigned hull.
// Both collision and flight draw the moving piston at the same world position.
function fitForgeCouplings(index,berth){
 const role='prototype'+index;
 if(world.some(e=>e.forgeSocket===role))return;
 const inverted=!!berth.orientation[1],basis=V.basis(inverted?Math.PI:0,0,inverted?Math.PI:0);
 const fitted=!p.mission.kesselLost?.includes(role)&&!expeditionState().lost.includes(role);
 for(const side of [-1,1]){
  const foot=V.add(berth.frame,[side*77,12,72]),axis=V.unit(V.sub(berth.hull,foot));
  const hit=orientedMeshContact(shipMesh(39),berth.hull,basis,48,foot,axis,160);
  if(!hit||hit.distance<10)continue;
  const reach=hit.distance,outerLength=reach*.60,travel=reach*.36;
  const yaw=Math.atan2(axis[0],axis[2]),pitch=Math.asin(axis[1]);
  for(const outer of [true,false]){
   const length=outer?outerLength:reach*.55,r=Math.hypot(length*.5,3.3);
   const full=V.add(foot,V.mul(axis,outer?length*.5:reach-length*.5));
   const park=V.sub(full,V.mul(axis,outer?0:travel));
   const sortie=expeditionState().forgeSortie,when=sortie?.releasedAt?.[role];
   const extension=fitted?1:when==null?0:clamp(1-(sortie.clock-when)/2.6,0,1);
   const socket=add('kesselFrame',outer?'Mooring cylinder':'Travelling service head',V.mix(park,full,smoothStep(extension)),{
    forgeSocket:role,ramOuter:outer,ramLength:length,foot,full,park,ramExtension:extension,
    size:[6.4,6.4,length],r,scale:1,yaw,pitch
   });
   // On Continue the damaged towers were already placed before this flight spawned.
   const tower=world.find(e=>e.forgeSlip===index+1&&e.slipMember==='tower'&&
    Math.sign(e.pos[0]-berth.frame[0])===side);
   if(tower?.forgeBroken)foldForgeSocket(socket,tower);
  }
 }
}
function releaseForgeSocket(role,dt){
 const sortie=p.mission?.expeditionState?.forgeSortie,at=sortie?.releasedAt?.[role];
 for(const e of world)if(e.forgeSocket===role&&!e.ramOuter&&e.ramExtension>0){
  e.ramExtension=at==null?Math.max(0,e.ramExtension-dt/2.6):clamp(1-(sortie.clock-at)/2.6,0,1);
  e.pos=V.mix(e.park,e.full,smoothStep(e.ramExtension));
 }
}
