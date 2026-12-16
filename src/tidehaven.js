'use strict';

const tidehavenPorts=[
 ['Hamburg',47383,-30196,-90],['Battleship Wetterstein',-24733,-45922,-135],['Vierlande Prison',-24681,50806,180],
 ['Alster Shipyard',33590,23407,0],['Altona Station',43403,-29735,45],['Lubeck Border Station',26479,85066,90],
 ['gate:Hudson',-40268,-83779,-150],['gate:New Berlin',26713,86489,-5],['gate:Bering',43284,-86369,180],
 ['hole:Bering',13836,-76332,180],['hole:New Berlin',1525,75535,0],['hole:Frankfurt',56799,6118,90]
];
const tidehavenLanes=[
 {from:'gate:New Berlin',to:'Alster Shipyard',rings:[[26950,84030],[27702,76568],[28454,69106],[29206,61644],[29958,54182],[30710,46719],[31463,39257],[32215,31795],[32967,24333]]},
 {from:'Hamburg',to:'Alster Shipyard',rings:[[42564,-29384],[41231,-22003],[39899,-14622],[38567,-7241],[37234,139],[35902,7520],[34570,14901],[33238,22281]]},
 {from:'Hamburg',to:'Battleship Wetterstein',rings:[[41850,-30737],[34542,-32425],[27235,-34112],[19927,-35800],[12620,-37488],[5312,-39176],[-1996,-40864],[-9303,-42552],[-16611,-44240],[-23918,-45928]]},
 {from:'gate:Hudson',to:'Battleship Wetterstein',rings:[[-39303,-81495],[-36455,-74557],[-33607,-67619],[-30758,-60681],[-27910,-53743],[-25062,-46805]]},
 {from:'gate:Bering',to:'Hamburg',rings:[[43275,-83958],[43186,-76458],[43097,-68959],[43008,-61459],[42918,-53960],[42829,-46460],[42740,-38961],[42650,-31461]]}
];
const tidehavenSun={name:'Tidehaven primary',pos:[0,0,0],radius:2000,atmosphere:12000,lethalCenter:[0,0,0],lethalRadius:11000};
const tidehavenBelts=[
 ['Keel Ridge',[-54499,0,-43786],[20000,10000,30000],0],['North Breakers',[5745,0,-69487],[25000,10000,30000],90],
 ['Keelworks field',[68850,0,5889],[25000,10000,35000],0],['South Shoals',[-3614,0,72052],[20000,10000,20000],0]
];
const tidehavenCarrier=[69500,500,-28800],tidehavenPursuit=[69930,0,-28590],tidehavenOtto=[70490,0,-28142];
// The survey points its ships down local -Z. The renderer and helm look down +Z.
function tidehavenBearing(quaternion){return surveyFormation([0,0,0],quaternion,(x,y,z)=>[x,y,z])}
const tidehavenHeading=tidehavenBearing([.2876,0,.9578,0]).yaw;
const tidehavenEntry=tidehavenBearing([.8965,.0446,.4406,-.0139]);
function chartedTidehaven(){return p.system==='Hamburg'&&!!p.tidehavenSurvey&&p.mission?.kesselRevision!==1}
function tidehavenSecret(){return world.find(e=>e.destination==='Frankfurt'&&e.portalIndex===1)}
function placeTidehaven(){
 placeSurveyPorts(tidehavenPorts);
 placeTidehavenIndustry();
 const hole=tidehavenSecret();if(hole){hole.pos=[70538,0,-28103];hole.yaw=50*Math.PI/180}
 const coast=laneRoutePort('Hamburg');coast.r=coast.scale=3000;coast.texture='ice';coast.landingRing=[44130,0,-30345];
 placeChartedPlanet(coast,54000,-.31,.27);
 // Offset the gas giant west of the prison orbit so the enlarged worlds clear each other's limbs.
 add('planet','Pilgrim Blue',[-52409,-64800,52008],{r:62000,scale:62000,texture:'cobalt',uninhabited:true,spin:.43,polarBasis:V.basis(0,.74,-.21)});
 add('planet','Keel Moon',[-26480,0,-44391],{r:2000,scale:2000,texture:'ice',uninhabited:true,spin:.8,polarBasis:V.basis(0,-.44,.19)});
 for(const [i,e] of world.filter(q=>q.kind==='traffic'&&!q.mission).entries()){
  const home=laneRoutePort(tidehavenPorts[i+1][0]);e.home=V.add(home.pos,e.pos);e.pos=e.home.slice();
 }
 const random=seeded('Tidehaven mineral concessions');
 for(const [i,e] of world.filter(q=>q.kind==='rock').entries()){
  const [,pos,axes,yaw]=tidehavenBelts[i%4],phi=random()*Math.PI*2,d=.12+.72*Math.sqrt(random()),a=yaw*Math.PI/180;
  const x=axes[0]*d*Math.cos(phi),z=axes[2]*d*Math.sin(phi);
  e.pos=V.add(pos,[x*Math.cos(a)-z*Math.sin(a),(random()-.5)*axes[1]*.7,x*Math.sin(a)+z*Math.cos(a)]);
 }
}
function placeTidehavenFields(){
 hazardZones=[{kind:'stellar atmosphere',name:tidehavenSun.name,pos:tidehavenSun.pos,r:tidehavenSun.atmosphere,star:tidehavenSun}];
 for(const [name,pos,axes,yaw] of tidehavenBelts){
  const a=yaw*Math.PI/180;
  hazardZones.push({kind:'dust',name,pos,axes,cos:Math.cos(a),sin:Math.sin(a),r:Math.max(...axes),visibility:17500,color:'#635e4c'});
 }
}

function buildTidehavenFlight(s){
 const r=s.tidalFlight,otto=expeditionShip('otto');
 if(r.clock>=4){
  const foe=kesselActor('pursuit','IDS Sounding Lead',36,tidehavenPursuit.slice(),6400,{foe:true,capital:true,kesselCapital:true,
   tidalPursuit:true,blockadeFoe:true,shield:0,r:172,scale:72,gunIndex:reliefGunIndex(true),yaw:tidehavenHeading,vesselClass:'Directorate battleship'});
  if(foe)foe.cloak=clamp(1-(r.clock-4)/2,0,1);
 }
 if(r.clock>=10){
  const carrier=makeKesselCarrier();fitTidalGuns(carrier,r);
  if(otto?.pressBerth){otto.npcPort={...otto.pressBerth,port:carrier.id,ticket:++portQueueTicket};delete otto.pressBerth}
  if(r.landed&&otto)otto.docked=true;
 }
 restoreSoundingRounds(r);
}
function tidehavenOrders(s){
 if(s.tidalFlight.waiting)return ['Landing queued. Hold for Otto.','Esc to cancel'];
 if(s.phase==='berth')return ['Land aboard Night Ferry (N → F3).',s.tidalFlight.landed?'Otto is aboard. The approach lamps are yours.':'Follow Otto below the gun line.'];
 if(s.phase==='reveal')return ['Hold below the carrier’s guns.','Hasumi is transmitting the landing instructions.'];
 if(s.phase==='trap')return ['Evade the battleship. Stay within 6 km of Otto.','The passage behind you is closed.'];
 return ['Stay with Otto at the jump hole.','Listen for the response to your signal.'];
}
function moveTidehavenShip(e,s,dt){
 const r=s.tidalFlight,carrier=laneRoutePort('Battleship Night Ferry');
 if(e.tidalPursuit){
  e.cloak=clamp(1-(r.clock-4)/2,0,1);
  if(e.cloak===0)updateCedarGunBattery(e,true,dt,carrier&&r.clock>=10?carrier:flight);
  return true;
 }
 if(e.expeditionRole!=='otto')return false;
 if(e.docked)return true;
 if(s.phase!=='berth'){e.vel=[0,0,0];return true}
 if(e.npcPort){
  updateNpcPort(e,dt);
  if(e.docked){r.landed=true;save()}
 }else{
  const approach=berthFrame(carrier).exit;
  if(dist(e.pos,approach)>155)depotCourse(e,approach,220,dt);
  else if(queueNpcBerth(e,carrier,true))e.npcPort.holdDocked=true;
 }
 return true;
}
function updateTidehavenFlight(s,dt){
 if(mode!=='flight')return;
 const r=s.tidalFlight;
 if(!s.tidalCheckpoint){save();s.tidalCheckpoint=JSON.parse(JSON.stringify(p));save()}
 r.clock+=dt;
 const otto=expeditionShip('otto');
 if(!r.landed&&otto&&dist(otto.pos,flight.pos)>6000){
  r.failed=true;flight.auto=null;flight.throttle=0;flight.cruise=false;save();mode='dead';deathPage();return;
 }
 if(s.phase==='start'&&r.clock>=4){queueFlightOrders(r,'tidalTrap');kesselPhase('trap')}
 if(s.phase==='trap'&&r.clock>=10){queueFlightOrders(r,'tidalHail','tidalBerth');kesselPhase('reveal')}
 const carrier=laneRoutePort('Battleship Night Ferry'),enemy=expeditionShip('pursuit');
 if(carrier&&enemy&&r.clock>=12)updateCedarGunBattery(carrier,!enemy.dead,dt,enemy);
 playFlightOrders(r,kesselFlightTalk);
 if(s.phase==='reveal'&&r.heard.includes('tidalBerth'))kesselPhase('berth');
 if(r.waiting&&r.landed&&carrier){
  delete r.waiting;if(dist(flight.pos,berthFrame(carrier).mouth)<fieldRange(carrier)+300)maneuver('dock',carrier);save();
 }
}
function holdTidehavenBerth(s,e){
 if(s.phase!=='berth'||e!==kesselBerth())return null;
 const r=s.tidalFlight;
 if(r.landed||dist(flight.pos,berthFrame(e).mouth)>fieldRange(e)+200)return false;
 if(!r.waiting)notify('Hold below the gun line · Otto has the first landing slot');
 r.waiting=true;flight.auto=null;flight.throttle=0;flight.cruise=false;save();return true;
}

function boardNightFerry(){
 if(kesselRoom()!=='deck'||p.mission.tidalBoarded)return;
 p.mission.tidalBoarded=true;
 setCampaignStandings([['The Order',90]],'Landing aboard Night Ferry');
}
function transferNightFerry(){
 // Rook stays on the pressure deck as the carrier changes systems between the two missions.
 const ports=p.campaignPorts||[],berth=ports.find(port=>port.name===ferryName);
 p.campaignPorts=ports.filter(port=>port.name!==ferryName);
 p.campaignPorts.push({...berth,name:ferryName,system:'Texas',type:'station',owner:'The Order',carrier:true});
 p.system='Texas';p.port=ferryName;p.loc=null;p.ferryCrossed=true;
 if(!p.visited.includes(p.system))p.visited.push(p.system);
 setCampaignStandings([['Nomads',-90]],'Anja’s prototype drawings delivered');
 log('Night Ferry · the carrier crossed under cloak while the flight deck was sealed for transit.');
 spawnLocal();
}
function placeFerryAnchorage(){
 if(!p.ferryCrossed||p.system!=='Texas')return;
 const exit=laneRoutePort('hole:New York');if(exit){exit.pos=[-4198,0,-65117];exit.yaw=Math.PI}
 const ferry=laneRoutePort(ferryName);if(!ferry)return;
 // The recovered Vigil carrier is anchored here when the presidential dispatch arrives.
 ferry.pos=[-18220,100,-72225];ferry.yaw=tidehavenBearing([.35,0,.85,0]).yaw;ferry.r=188;ferry.scale=83;
}

function tidalRevealCamera(s,chase){
 const progress=clamp(s.age/8,0,1),center=V.mix(tidehavenCarrier,tidehavenPursuit,.49);
 const eye=V.add(center,[-515+90*progress,490-45*progress,-875+40*progress]);
 const blend=smoothStep(clamp(s.age/1.6,0,1))*smoothStep(clamp((8-s.age)/1.6,0,1));
 return blendCamera(chase,lookAt(eye,center,1.02),blend);
}

function placeTidehavenIndustry(){
 const slips=[
  ['North fitting hall','Tidal fitting hall',[34089,-210,23848],0,36],
  ['South fitting hall','Tidal fitting hall',[34089,-210,22962],180,36],
  ['Sealed waste reservoir','tank bank',[34568,-210,22115],0,1],
  ['Salvage transfer rack','single rack',[34756,-210,22304],0,1],
  ['Alloy reserve','tank rack',[34954,-210,22488],0,1]
 ];
 for(const [name,part,pos,yaw,scale] of slips){
  add('installation',name,pos,{veilPart:part,r:contactTree(veilSolidMesh(part)).radius*scale,scale,yaw:yaw*Math.PI/180});
 }
 const platforms=[[-24623,51751,170],[-23793,51157,-125],[-23811,50372,-65],[-24685,49934,0],[-25471,50409,55],[-25426,51130,125]];
 for(const [i,[x,z,yaw]] of platforms.entries()){
  const part='Tidal guard platform',scale=21;
  add('installation','Prison watch '+(i+1),[x,0,z],{veilPart:part,r:contactTree(veilSolidMesh(part)).radius*scale,scale,yaw:yaw*Math.PI/180});
 }
}
