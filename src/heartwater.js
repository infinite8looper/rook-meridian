'use strict';

const heartwaterPorts=[
 ["Honshu",34497,-44836,130],
 ["Osaka Storage Facility",-25871,44196,-90],
 ["Yukawa Shipyard",-35292,-26334,-70,-130],
 ["Kansai Research Station",-59273,-58418,0],
 ["Aomori Station",83829,-19239,-40],
 ["Akita Border Station",38680,30465,0,175],
 ["gate:New Tokyo",-89387,9074,-90],
 ["gate:Sigma-13",66639,60675,43],
 ["gate:Sigma-19",86914,-19660,105],
 ["hole:New Tokyo",-58482,-34273,-90],
 ["hole:Sigma-13",53679,66217,20],
 ["hole:Sigma-19",79905,-41040,110],
 ["hole:Chugoku",-28187,-68147,-135]
];
const heartwaterLanes=[
 {from:"Honshu",to:"Aomori Station",rings:[[37074,-39631],[44008,-36772],[50941,-33913],[57875,-31054],[64809,-28195],[71742,-25336],[78676,-22476],[83891,-20242]]},
 {from:"Honshu",to:"Akita Border Station",rings:[[35116,-38298],[35511,-30808],[35906,-23319],[36302,-15829],[36697,-8340],[37092,-850],[37487,6639],[37883,14129],[38278,21619],[38673,29108]]},
 {from:"Yukawa Shipyard",to:"Honshu",rings:[[-33933,-27252],[-26557,-28609],[-19180,-29966],[-11804,-31323],[-4428,-32681],[2948,-34038],[10324,-35395],[17700,-36753],[25077,-38110],[32453,-39467]]},
 {from:"Akita Border Station",to:"Aomori Station",rings:[[39763,29511],[44909,24054],[50055,18598],[55201,13142],[60346,7685],[65492,2229],[70638,-3228],[75783,-8684],[80929,-14140],[84640,-18034]]},
 {from:"Yukawa Shipyard",to:"Kansai Research Station",rings:[[-35969,-28131],[-40548,-34071],[-45128,-40010],[-49707,-45950],[-54287,-51889],[-58866,-57829]]},
 {from:"gate:New Tokyo",to:"Yukawa Shipyard",rings:[[-86436,8022],[-80253,3778],[-74069,-466],[-67885,-4710],[-61702,-8954],[-55518,-13198],[-49334,-17442],[-43151,-21686],[-36967,-25930]]},
 {from:"gate:New Tokyo",to:"Osaka Storage Facility",rings:[[-86234,10240],[-79662,13854],[-73090,17467],[-66518,21081],[-59946,24694],[-53374,28308],[-46802,31922],[-40230,35535],[-33658,39149],[-27086,42763]]},
 {from:"Akita Border Station",to:"Osaka Storage Facility",rings:[[37509,30698],[30642,32055],[23774,33412],[16907,34769],[10040,36126],[3173,37483],[-3694,38840],[-10562,40197],[-17429,41554],[-24296,42911]]},
 {from:"gate:Sigma-13",to:"Akita Border Station",rings:[[64915,58846],[59801,53360],[54687,47873],[49574,42387],[44460,36900],[39347,31414]]}
];
const heronCradle=[-35122,50,-25884],yardScoutStation=[-33516,0,-22962];
const heartwaterSun={pos:[0,0,0],radius:2000,atmosphere:11000,lethalRadius:10000};
function chartedHeartwater(){return p.system==='Honshu'&&p.heartwaterSurvey&&(!p.mission?.yardRevision||p.mission.yardRevision>=2)}
function placeHeartwaterSurvey(){
 placeSurveyPorts(heartwaterPorts);
 const planet=laneRoutePort('Honshu');planet.r=planet.scale=4000;planet.landingRing=[34967,0,-40557];planet.texture='terran';
 placeChartedPlanet(planet,49000,.52,-.28);
 add('planet','Blue Lantern',[72919,0,34995],{r:2200,scale:2200,texture:'ice',uninhabited:true,spin:1.7,polarBasis:V.basis(0,.23,.18)});
 const yard=laneRoutePort('Yukawa Shipyard');
 yard.yardGantry=true;yard.shipyardHub=true;yard.r=745;yard.scale=45;yard.yaw=0;
}
function yardWorksCenter(port,rot){
 return port.shipyardHub?mountToWorld([-26/45,172/45,442/45],port.pos,rot,port.scale):port.pos;
}
function heartwaterRally(){
 if(!chartedHeartwater())return yardRally;
 const hole=expeditionPortal('hole','Chugoku');
 return V.add(hole.pos,V.mul(V.unit(V.sub(heronCradle,hole.pos)),18000));
}
function placeHeartwaterClouds(){
 hazardZones=[{name:'Heartwater primary',kind:'stellar atmosphere',pos:heartwaterSun.pos,r:heartwaterSun.atmosphere,star:heartwaterSun}];
 const clouds=[
  {name:'Lantern Shoal',pos:[75714,0,-25291],yaw:20,color:'#005a8c',
   pockets:[[78254,-32275,2000,2000],[68373,-37044,2500,2000],[81230,6062,1500,2000],[83097,2374,1500,2000],[85908,-19494,7000,10000]]},
  {name:'Southern veil',pos:[57506,0,50117],yaw:-45,color:'#326eaa',
   pockets:[[73009,34955,2000,5000],[58809,64117,2000,3000],[45961,63016,2000,3000],[79009,38295,3000,3000]]},
  {name:'Night watch cloud',pos:[-51217,0,-55003],yaw:-45,color:'#1464b4',
   pockets:[[-59207,-58165,4000,10000,.1],[-49580,-36440,2000,5000],[-52624,-40821,2000,5000],[-57640,-45552,2000,5000],[-36481,-65693,2000,5000],[-34960,-59746,2000,5000]]}
 ];
 for(const [i,{name,pos,yaw,color,pockets}] of clouds.entries()){
  const a=(chartedOuterWrecks()?-yaw:yaw)*Math.PI/180;
  const bounds={name,pos,axes:[20000,i===2?10000:15000,40000],cos:Math.cos(a),sin:Math.sin(a),r:40000};
  if(chartedOuterWrecks())hazardZones.push({...bounds,kind:'sensor interference',loss:i===0?.4:.5,hiddenChart:true});
  hazardZones.push({...bounds,kind:'nebula',
   color,cloudScatter:true,visibility:2000,pockets:pockets.map(([x,z,r,visibility,edge=.2])=>({pos:[x,0,z],r,visibility,edge}))});
 }
 if(chartedOuterWrecks())hazardZones.push({name:'Southern veil fragments',pos:[36916,0,70774],r:8000,kind:'sensor interference',loss:.8,hiddenChart:true});
 const rand=seeded('Quiet Landing ore traffic'),hole=expeditionPortal('hole','New Tokyo');
 for(let i=0;i<130;i++){
  const at=V.mix(hole.pos,heronCradle,rand()),a=rand()*Math.PI*2,d=350+rand()**1.4*3100;
  const pos=V.add(at,[d*Math.cos(a),d*Math.sin(a),(rand()-.5)*1500]),r=8+rand()**2*64;
  if(dist(pos,hole.pos)<780||dist(pos,heronCradle)<1300||world.some(e=>['gate','lane','planet','station'].includes(e.kind)&&dist(pos,e.pos)<e.r+r+150))continue;
  add('rock','Night watch ore fragment',pos,{fieldRock:true,r,scale:r,model:i%16,spin:rand()*.017,ore:2,good:'Copper'});
 }
}

const heartwaterGuards=[
 [-35485,0,-26917],[-34715,0,-26519],[-35933,0,-25996],[-35462,0,-25083],
 [-34349,0,-25591],[-34700,0,-27721],[-36307,0,-27136],[-33758,0,-26301]
];
const heartwaterPlatforms=[[-35546,0,-25723],[-34730,0,-26025]];
function buildHeartwaterGuard(s){
 yardActor('yardScout','Serpent Four · siding watch',11,yardScoutStation.slice(),350);
 for(const [i,pos] of heartwaterGuards.entries()){
  yardActor('escort'+i,'Directorate yard guard '+(i+1),i%3===0?16:15,pos.slice(),205,{
   foe:true,faction:'Rheinland Military',yardScreen:true,passSlot:i,gunIndex:7,cloak:s.heartwaterFlight.revealed?0:1
  });
 }
 for(const [i,pos] of heartwaterPlatforms.entries()){
  yardActor('battery'+i,(i?'Starboard':'Port')+' yard battery',35,pos.slice(),685,{
   foe:true,faction:'Rheinland Military',structure:true,capital:true,blockadeFoe:true,yardBattery:true,
   heartwaterPlatform:true,gunIndex:reliefGunIndex(true),scale:12,r:24
  });
 }
}
// The watch sockets face opposite sides of the yard. Use the actual
// service hall and gantry silhouette from the pilot's current position.
function behindHeartwaterYard(platform){
 if(!platform?.heartwaterPlatform)return false;
 const port=laneRoutePort('Yukawa Shipyard'),delta=V.sub(platform.pos,flight.pos);
 const range=V.len(delta)-platform.r;
 return !!(port&&range>0&&weaponRayContact(flight.pos,V.unit(delta),port,range));
}
function heartwaterObjective(s){
 const r=s.heartwaterFlight,heron=yardShip('heron');
 if(!r.marked)return yardShip('onda');
 if(!r.weapons||s.phase==='release')return heron;
 const active=expeditionHostiles(),guns=active.filter(q=>q.yardBattery);
 return guns.find(q=>!behindHeartwaterYard(q))||guns[0]||active.find(q=>q.yardScreen&&isHostile(q))||heron;
}
function heartwaterOrders(s){
 const r=s.heartwaterFlight;
 if(!r.marked)return ['Keep formation in the night watch cloud.','Listen for Haruto’s fix on the governor’s transport.'];
 if(!r.revealed)return ['Find Glass Heron with Onda.','Objective (N) → Go To (F2) for the transport beyond the oxygen siding.'];
 if(!r.weapons)return [r.close?'Hold near Glass Heron.':'Close on the cradle with Onda.','Listen to the wing identify the escorts.'];
 const active=expeditionHostiles(),guns=active.filter(q=>q.yardBattery).length;
 const tally=Math.min(6,s.lost.filter(role=>/^escort[0-7]$/.test(role)).length);
 const clock=r.remaining==null?'':' · '+Math.ceil(r.remaining)+' s of crew air';
 const pods=yardPodOrders();
 const detail=[guns+(guns===1?' yard battery left · ':' yard batteries left · ')+tally+'/6 guards driven off'+clock,pods].filter(Boolean).join(' · ');
 if(s.phase==='watch')return [watchOrders(s),detail];
 if(s.phase==='release')return ['Cover Glass Heron as she clears the cradle.',pods||'Sumi has the helm.'];
 if(guns&&behindHeartwaterYard(obj()))return ['Shipyard blocks the marked battery. Rise above the gantry or go below it.',detail];
 return [guns?'Silence the yard batteries.':tally<6?'Hold the pressure bridge against the yard guard.':'Cover the boarding car.',detail];
}
function moveHeartwaterGuard(e,s,dt){
 const r=s.heartwaterFlight;
 if(e.expeditionRole==='yardScout'){e.vel=[0,0,0];return true}
 if(e.heartwaterPlatform&&!r.weapons){e.vel=[0,0,0];return true}
 if(e.expeditionRole==='onda'&&r.close&&!r.weapons){
  steerPatrol(e,V.add(heronCradle,[-260,210,-430]),275,dt);return true;
 }
 if(!e.yardScreen)return false;
 e.cloak=r.revealed?Math.max(0,e.cloak-dt*.46):1;
 const post=heartwaterGuards[e.passSlot];
 if(r.six){
  const course=V.unit(V.sub(post,heronCradle));
  steerPatrol(e,V.add(post,V.mul(course,9000)),310,dt);return true;
 }
 if(r.weapons&&r.close)return false;
 const a=s.age*.085+e.passSlot,spot=V.add(post,[Math.cos(a)*125,26*Math.sin(a*.6),Math.sin(a)*125]);
 steerPatrol(e,spot,36,dt);return true;
}
const heartwaterGuardCalls=['yardGuardOne','yardGuardTwo','yardGuardThree'];
function retireYardCalls(r,keys){
 // A call already on air or saved mid-sentence must still finish.
 for(const key of keys){
  if(r.orderRecording?.key===key||radio?.orderBook===r&&radio.flightOrder===key)continue;
  const i=r.calls.indexOf(key);
  if(i!==-1)r.calls.splice(i,1);
 }
}
function checkHeartwaterScreen(s){
 const r=s.heartwaterFlight;
 const count=s.lost.filter(role=>/^escort[0-7]$/.test(role)).length;
 const response=heartwaterGuardCalls[count-1];
 if(response)queueFlightOrders(r,response);
 if(r.six||count<6)return;
 r.six=true;queueFlightOrders(r,'yardSix');selectExpedition();
}
function recordHeartwaterCheckpoint(s){
 delete s.heartwaterCheckpoint;save();
 s.heartwaterCheckpoint=JSON.parse(JSON.stringify(p));save();
}
function updateHeartwaterRaid(s,dt){
 const r=s.heartwaterFlight,onda=yardShip('onda'),heron=yardShip('heron');
 if(!s.heartwaterCheckpoint&&mode==='flight')recordHeartwaterCheckpoint(s);
 queueFlightOrders(r,'harbourCount','harbourFix','harbourOrder','harbourCargo','harbourBunks','harbourCase','harbourPayroll','harbourWorry','harbourPencil');
 const span=onda&&heron?dist(onda.pos,heron.pos):Infinity;
 if(!r.marked&&r.heard.includes('harbourOrder')){r.marked=true;selectExpedition();save()}
 if(r.marked&&!r.revealed&&span<8000){
  r.revealed=true;queueFlightOrders(r,'veilEdge','veilPort','veilNumbers','veilKade','veilGuns');save();
 }
 if(r.revealed&&!r.close&&span<3000){r.close=true;save()}
 if(!r.weapons&&r.heard.includes('veilGuns')){
  r.weapons=true;r.remaining=130;queueFlightOrders(r,'yardClock');yardCheckpoint('watch');recordHeartwaterCheckpoint(s);
 }
 // The yard relay owns both pulses once it accepts the pilot's signal.
 // Turning to face the batteries or reloading cannot interrupt it.
 if(s.phase==='watch'&&p.yardPromise!=='roll'&&r.firstFlash!=null&&watchPulseAge(s)>=watchPulse+watchGap){
  finishWatch(s,watchContact(s));
 }
 if(r.weapons){
  const guns=expeditionHostiles().filter(e=>e.yardBattery).length;
  if(guns<2&&!r.first){r.first=true;delete r.remaining;queueFlightOrders(r,'one');openYardPods()}
  if(!guns&&!r.second){r.second=true;delete r.remaining;save()}
  if(r.calls.length){
   if(r.six)retireYardCalls(r,heartwaterGuardCalls);
   if(r.second)retireYardCalls(r,['one','yardGunReply']);
   if(p.mission.yardPatients?.some(w=>w.state!=='adrift'))retireYardCalls(r,['breach']);
  }
  if(r.first&&!r.second&&!r.secondClock&&r.heard.includes('one')){r.secondClock=true;r.remaining=130;save()}
  if(r.remaining!=null){
   r.remaining-=dt;
   if(r.remaining<=0&&s.heartwaterCheckpoint){
    retryExpeditionFlight('heartwaterCheckpoint');notify('Pressure bridge sealed · restored before the first shot');return;
   }
  }

  if(r.second&&p.mission.yardWatchConfirmed&&s.phase==='assault'){
   queueFlightOrders(r,'bridge','yardCarCall');yardCheckpoint('board');
  }
  if(s.phase==='board'&&s.age>=yardBoardTime&&r.six&&r.heard.includes('yardCarCall'))queueFlightOrders(r,'yardHomeFlag','free');
  if(s.phase==='board'&&r.heard.includes('free'))yardCheckpoint('release');
  if(s.phase==='release'&&s.age>=yardReleaseShotTime&&heron&&dist(heron.pos,heronCradle)>365){leaveYardCradle();return}
 }
 checkHeronDamage(s);playFlightOrders(r,yardTalk,heartwaterRaidClipSeconds);
}
const heartwaterClipSeconds={
 harbourCount:7.84,harbourFix:8.16,harbourOrder:6.88,harbourCargo:6.00,harbourBunks:7.76,
 harbourCase:4.56,harbourPayroll:6.48,harbourWorry:4.56,harbourPencil:7.12,veilEdge:6.00,
 veilPort:8.88,veilNumbers:8.08,veilKade:5.28,veilGuns:7.36,yardClock:6.80,
 yardGunReply:5.12,yardSix:8.16,yardHomeFlag:5.76,yardCarCall:5.36,count:6.96,
 signal:6.80,one:3.36,breach:8.64,bridge:7.84,free:7.76
};
