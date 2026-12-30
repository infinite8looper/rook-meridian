'use strict';

const surveyDriveHull=56;
const watchOpenTime=26,watchEntryTime=18;
const watchBriefing={
 rendezvous:['Ward','Welcome to Red Mesa, Rook. Come up beside the lane on my wing. Keep the gate behind you and leave the mouths of the rings clear.'],
 sighting:['Kade','Gamma Six, we have a sighting on the far side of the border. Verdant Reach has the other end of this line. I want somebody watching this end.'],
 position:['Ward','There’s the holding point, just off the last ring. If they come this way, we’ll see them before they make the gate.'],
 nag:['Ward','Rook, I need you over here. Look for my patrol light beside the lane. A ship can slip past while we’re out of position.'],
 explain:['Ward','Open Contacts and select an arriving ship. When you’re close enough, use Scan. You’ll get the cargo declaration and a count of what’s actually aboard.'],
 convoy:['Ward','Two freighters and a fighter coming off the line together. Take the escort. I’ll read the other two from here.'],
 backup:['Ward','I have the escort on my scanner. Twenty excavation pieces in the hold. Come in behind me while I challenge him.'],
 weaponsSafe:['Ward','Keep those guns off him, Rook. I can see a pressure light on his dash. He cuts the drive and comes out of this alive.'],
 witness:['Merrit Fenn','See that little white square on the crate seal? My daughter drew a house on it. You put down that it was there before you broke the seal.'],
 docket:['Ward','I have the house on my camera, Mister Fenn. The seal stays on and your statement goes in with mine.'],
 freight:['Ward','Machine tools for the press shop. The seals on those crates match the freight bill. Clear the second transport.']
};
const customsRadio={
  post:['Kade','The border watch has set a second net at Verdant Reach. Take the outer lane. Anything they miss comes out your end.'],
  iron:['Ward','Casting stock. Look at those weights. My uncle used to haul that stuff. Took him half a system to stop. Clear them.'],
  empty:['Ward','Empty hold, one person aboard. Let the courier through.'],
  stop:['Ward','Twenty relics in a fighter. Customs to the gray ship. Cut your drive and hold position for inspection.'],
  refusal:['Merrit Fenn','I have a carriage license. Read the back before you put another hole in something I own.'],
  engines:['Ward','He’s opening the throttle. Come up behind him and put a short burst into the drive. I need that cockpit intact.'],
  surrender:['Merrit Fenn','All right! I’ve cut the fuel. Those white streaks are my coolant. Do you see them? Take your finger off the trigger.'],
  charge:['Ward','Soren Ashby, your ship is detained. Stand by for a boarding party.'],
  identity:['Merrit Fenn','Merrit Fenn. Turn the license over. My wife signed for twenty pieces from the dig. She’ll want your name on the repair bill.'],
  receipt:['Elias Rook','I’ve got your name and the time, Merrit. I’ll put both in the flight record.'],
  alarm:['Kade','Ashby just broke through at Verdant Reach. I’ve lost the station channel. Leave the customs watch with the civilian and get there.'],
  distress:['Lane control','Verdant Reach calling any ship. There’s a fire under the aerial and my people are carrying air bottles up two decks. Can you get these fighters off us?'],
  second:['Ward','A second pair coming around the station. Watch the one running straight at the aerial.'],
  clear:['Lane control','Last fighter’s gone. We sealed two sections. I’ve got six people in the chart room and everybody’s breathing.'],
  route:['Elias Rook','We were sitting on the lane. How did two loaded ships get past you?'],
  tag:['Lane control','They came in under the rocks, broadside to the dock. Our tug put a locator on the second transport as it left. Sending you the pulse now.']
};
function customsCall(key){
  const [speaker,line]=customsRadio[key]||watchBriefing[key]||reliefRadio[key];say(line,speaker,1);
  if(key==='refusal'||key==='surrender')radio.speaker='Gray fighter';
}

const watchTraffic=[
  {role:'alloy',name:'Vanner · casting freight',model:32,cargo:{'Super Alloy':48},delay:0},
  {role:'courier',name:'Plover · dispatch courier',model:0,cargo:{},delay:10},
  {role:'survey',name:'Unidentified gray fighter',model:5,cargo:{Artifacts:20},delay:23}
];
const redMesaRoute='gate:New York → Pueblo Station';
function surveyedRedMesa(){
  return p?.redMesaSurvey&&p.system==='Colorado'&&!(p.mission?.source==='story'&&p.mission.index===1&&p.mission.ashbyRevision<4);
}
// Project the Colorado survey around the existing station, preserving its bearing to the gate.
function watchSurveyPoint(x,z){
  const port=watchPort(),gate=laneRoutePort('gate:New York'),delta=V.sub(gate.pos,port.pos);
  const forward=V.unit([delta[0],0,delta[2]]),right=[forward[2],0,-forward[0]];
  const dx=x+36818,dz=z-26362,r=Math.hypot(43546,59638);
  return V.add(port.pos,V.add(V.mul(forward,(dx*43546+dz*59638)/r),V.mul(right,(dx*59638-dz*43546)/r)));
}
function placeRedMesaGate(){
  if(p.system==='Colorado'&&(p.brasswaterSurvey||surveyedPursuit())){
    const hole=world.find(e=>e.kind==='hole'&&e.destination==='New York');
    if(hole)hole.pos=watchSurveyPoint(-26292,72476);
  }
  if(surveyedRedMesa())laneRoutePort('gate:New York').pos=watchSurveyPoint(6728,86000);
}
function redMesaLanePath(route){
  return route===redMesaRoute&&surveyedRedMesa()?[watchSurveyPoint(4997,81909),watchSurveyPoint(-34420,27113)]:null;
}
const inspectionConvoy=[
  {...watchTraffic[0],hullIndex:32,model:7},
  {role:'tools',name:'Plover · press tender',cargo:{'Construction Machinery':32},model:10,hullIndex:10},
  watchTraffic[2]
];
function watchConvoy(){return surveyedRedMesa()?inspectionConvoy:watchTraffic}
function protectedWatchRing(e){
  return e.laneRoute===redMesaRoute&&e.gridIndex<=4&&surveyedRedMesa()&&step()?.bondedManifest;
}
function moveInspectionWing(ward,dt){
  const s=p.mission?.customs;if(!surveyedRedMesa()||!s||!step()?.bondedManifest)return false;
  if(leadReliefLane(ward,dt))return true;
  if(s.phase==='post'||s.phase==='inspect'){
    const escort=watchShip('survey');
    if(s.phase==='inspect'&&escort&&escort.watchArrival==null){
      followWingSlot(ward,dt,[-120,35,-180],escort);return true;
    }
    const {post,side}=watchAxes();steerPatrol(ward,V.add(post,V.mul(side,78)),170,dt);return true;
  }
  if(s.phase==='order'||s.phase==='disable'){
    const suspect=watchShip('survey');if(suspect){
      followWingSlot(ward,dt,[-90,32,-135],suspect);
      if(s.phase==='disable'&&s.time>3&&dist(flight.pos,suspect.pos)<1000){
        const axis=V.unit(V.sub(suspect.pos,ward.pos));
        updateNpcEquipment(ward,axis,dt,suspect);fireNpcGuns(ward,axis,suspect,false,suspect.pos,dt);
      }
      return true;
    }
  }
  return false;
}
function watchPort(){return world.find(e=>e.name==='Pueblo Station')}
function watchLane(leg=1){return world.find(e=>e.laneRoute===redMesaRoute&&e.laneLeg===(surveyedRedMesa()?0:leg)&&e.laneForward)}
function watchAxes(){
  const ring=watchLane(),axis=V.unit(V.sub(getE(ring.mate).pos,ring.pos));
  const side=V.unit(V.cross([0,1,0],axis));
  if(surveyedRedMesa())return {axis,side,post:watchSurveyPoint(6311,81989)};
  return {axis,side,post:V.add(ring.pos,V.add(V.mul(side,210),[0,90,0]))};
}
function watchShip(role){return world.find(e=>e.watchRole===role&&!e.dead)}
function rememberWatchReceiver(){
  if(!inspectionReceiver())return;
  const t=target();p.mission.customs.receiver={open:flight.consolePage==='Returns',band:flight.sensorBand||'Watch',contact:t?.watchRole};
}
function resumeWatchReceiver(){
  const s=p.mission?.customs;if(!inspectionReceiver()||!s.receiver)return;
  if(s.receiver.open){flight.consolePage='Returns';flight.sensorBand=s.receiver.band}
  if(s.receiver.contact){const selected=watchShip(s.receiver.contact);if(selected)focusId=selected.id}
}
function snapshotCustoms(){
  const s=p.mission?.customs;if(!s||p.system!=='Colorado')return;
  for(const e of world)if(e.watchRole&&!e.dead){
    s.ships[e.watchRole]={...storyCombatCondition(e),pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll,
      health:e.health,shield:e.shield,leg:e.leg||0,fire:e.fire,pass:e.pass,watchArrival:e.watchArrival};
  }
}
function spawnWatchShip(role,kind,name,model,pos,extra){
  const s=p.mission.customs;if(s.lost.includes(role)||s.departed?.includes(role))return null;
  const existing=watchShip(role);if(existing)return existing;
  return add(kind,name,pos,{mission:true,watchRole:role,model,scale:3,r:8,health:120,maxHealth:120,
    shield:30,leg:0,fire:3,...extra,...s.ships[role]});
}
function watchCivilian(spec){
  const {axis}=watchAxes(),pos=watchLane(0).pos.slice();
  const loaded=spec.role==='alloy'||spec.role==='tools';
  const e=spawnWatchShip(spec.role,'traffic',spec.name,spec.model,pos,{cargo:{...spec.cargo},hullIndex:spec.hullIndex??shipyardIndex(spec.model),scale:loaded?5:3,r:loaded?15:7,
    watchArrival:0,yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(axis[1]),vesselClass:loaded?'Bonded freight':'Civilian'});
  if(e&&surveyedRedMesa()&&e.watchArrival!=null&&!e.watchPath)inboundWatchPose(e,0);
  if(e&&p.mission.customs.phase==='statement'&&spec.role==='survey'){
    e.driveOut=true;if(p.mission.customs.line>=(surveyedRedMesa()?3:2))e.name='Merrit Fenn · survey pilot';
  }
  return e;
}
function startWatchWave(wave){
  const port=watchPort(),ships=[];
  for(let i=0;i<(wave?2:3);i++){
    const slot=wave?3+i:i,a=.6+slot*2.4,role='raider'+slot;
    const pos=V.add(port.pos,[Math.cos(a)*(520+wave*170),90+slot*20,Math.sin(a)*(520+wave*170)]);
    const scale=prefs.difficulty==='Ace'?1.35:prefs.difficulty==='Cadet'?.68:1;
    const model=slot===3?28:27,hull=hullForModel(model);
    const e=spawnWatchShip(role,'enemy','Reach raider '+['One','Two','Three','Four','Five'][slot],model,pos,{
      watchRaider:true,stationStriker:slot%3===0,passSlot:slot,t0:slot*1.8,health:hull.hull*scale,maxHealth:hull.hull*scale,
      shield:hull.shield*scale,gunIndex:0});
    if(e)ships.push(e);
  }
  return ships;
}
function nextInspection(){
  const s=p.mission.customs;
  if(s.release!=null&&surveyedRedMesa()){
    const escort=watchShip('survey');
    if(escort&&escort.watchArrival==null&&!s.scans.includes('survey'))return escort;
  }
  return nearest(watchConvoy().filter(x=>!s.scans.includes(x.role)).map(x=>watchShip(x.role)).filter(e=>e&&e.watchArrival==null));
}
function watchMarker(){
  return world.find(e=>e.watchPost)||add('waypoint','Outer lane customs watch',watchAxes().post,{mission:true,watchPost:true,r:12});
}
function buildCustoms(){
  const s=p.mission.customs??={phase:'post',time:0,scans:[],ships:{},lost:[],drive:surveyDriveHull,hull:360,wave:0};
  if(s.phase==='post')return watchMarker();
  if(['inspect','order','disable','statement'].includes(s.phase)){
    for(const spec of watchConvoy())if(s.phase!=='inspect'||s.time>=(surveyedRedMesa()?watchEntryTime:spec.delay))watchCivilian(spec);
    return s.phase==='inspect'?nextInspection()||watchMarker():watchShip('survey');
  }
  if(reachWingAtStation()){const objective=buildReachRaid();return s.phase==='relief'?reliefEntry():objective}
  if(s.phase==='relief')return watchLane();
  if(s.phase==='defend'){
    watchPort().reachDamage=1-s.hull/360;
    const ships=startWatchWave(0);if(s.wave)ships.push(...startWatchWave(1));
    return nearest(ships)||watchPort();
  }
  watchPort().reachDamage=1-s.hull/360;
  return watchPort();
}
function setWatchPhase(phase){
  const s=p.mission.customs;
  if(phase==='order'&&s.autoReceiver){
    if(flight.consolePage==='Returns'&&flight.sensorBand==='Watch')flight.consolePage=null;
    delete s.autoReceiver;
  }
  s.phase=phase;s.time=0;s.line=0;
}
function focusWatch(e){if(e)focusId=objectiveId=e.id}
function scanWatchShip(e){
  const s=p.mission?.customs;
  if(!s||!e.watchRole||!p.ashbyClearance||!watchConvoy().some(x=>x.role===e.watchRole))return false;
  if(s.phase==='inspect'&&e.watchArrival!=null&&surveyedRedMesa()){
    notify('Lane traffic · Wait for the ship to clear the ring before inspection.');
    return true;
  }
  const report=e.scanReport,role=e.watchRole;
  report.bond=role==='survey'?'Twenty excavation pieces · carriage license issued to M. Fenn':role==='alloy'?'Freight bond · casting stock':role==='tools'?'Freight bond · press tools':'Dispatch flight · unladen';
  notify('Customs inspection · '+scanCargoText(report),4500);
  if(s.phase!=='inspect'||s.scans.includes(role))return true;
  s.scans.push(role);log('Outer lane customs · '+e.name+' · '+scanCargoText(report));
  if(role==='survey'){
    p.mission.bondedReport=report.bond;setWatchPhase('order');focusWatch(e);customsCall('stop');
  }else{
    customsCall(role==='alloy'?'iron':role==='tools'?'freight':'empty');
    const next=nextInspection()||watchMarker();
    if(surveyedRedMesa())objectiveId=next.id;else focusWatch(next);
  }
  save();return true;
}
// The convoy starts beyond ring 61, enters together and releases out of 57 toward the watch.
function inboundWatchPose(e,dt){
  const index=watchConvoy().findIndex(spec=>spec.role===e.watchRole);
  if(!e.watchPath){
    const first=watchLane(),pickup=getE(first.gridRings[4]),axis=V.unit(V.sub(first.pos,pickup.pos));
    const side=V.unit(V.cross([0,1,0],axis)),offset=V.mul(side,(index-1)*64);
    const start=V.add(watchSurveyPoint(-13296,56203),offset),mouth=V.sub(pickup.pos,V.mul(axis,45));
    const approach=V.unit(V.sub(mouth,start)),end=V.add(first.pos,V.mul(axis,100));
    const ride=gridLaneRide(pickup,mouth,V.mul(approach,100),end,axis,90);
    e.watchPath={start,approach,run:dist(start,mouth)/100,ride,delay:index*1.8};
  }
  const path=e.watchPath;
  e.watchArrival+=dt;const t=e.watchArrival-path.delay;
  const pose=t<path.run?{pos:V.add(path.start,V.mul(path.approach,Math.max(0,t)*100)),vel:V.mul(path.approach,t<0?0:100)}
    :gridLanePose(path.ride,Math.min(path.ride.duration,t-path.run));
  Object.assign(e,pose);if(V.len(e.vel)>0){const axis=V.unit(e.vel);e.yaw=Math.atan2(axis[0],axis[2]);e.pitch=Math.asin(clamp(axis[1],-1,1))}
  if(t>=path.run+path.ride.duration)e.watchArrival=null;
  return true;
}
function watchTransmission(s,key){
  const calls=s.calls??={};if(calls[key])return;
  calls[key]=true;customsCall(key);
}
function updateSurveyWatch(s){
  if(s.phase==='post'){
    const range=dist(flight.pos,watchAxes().post);
    if(!s.entry)s.entry={pos:flight.pos.slice(),yaw:flight.yaw,pitch:flight.pitch};
    if(s.time>=1)watchTransmission(s,'rendezvous');
    if(s.time>=10)watchTransmission(s,'sighting');
    if(s.time>=19)watchTransmission(s,'position');
    if(range<=500)s.atPost=true;
    if(!s.atPost&&s.time>=49)watchTransmission(s,'nag');
    if(!s.atPost&&s.time>=109){
      const entry=s.entry;transit=null;manualFlight();flight.cam=null;Object.assign(flight,{pos:entry.pos.slice(),yaw:entry.yaw,pitch:entry.pitch,roll:0,speed:0,throttle:0,vel:[0,0,0],direction:V.basis(entry.yaw,entry.pitch)});
      const ward=world.find(e=>e.caseWing&&!e.dead);
      if(ward){ward.pos=forwardPoint(75,35,8);ward.vel=[0,0,0];ward.yaw=entry.yaw;ward.pitch=entry.pitch}
      s.time=0;s.calls={};focusWatch(watchMarker());notify('Watch missed · patrol restarted at the Red Mesa gate');save();return true;
    }
    if(range<=200&&s.time>=watchOpenTime){
      setWatchPhase('inspect');focusWatch(watchMarker());watchTransmission(s,'explain');
      if(!flight.consolePage){s.autoReceiver=true;flight.sensorBand='Watch';flight.consolePage='Returns'}
      save();
    }
    return true;
  }
  if(s.phase!=='inspect')return false;
  if(s.time>=9)watchTransmission(s,'post');
  if(s.time>=watchEntryTime)for(const spec of watchConvoy())if(!watchShip(spec.role))watchCivilian(spec);
  const escort=watchShip('survey');
  if(escort&&escort.watchArrival==null){
    if(s.release==null){
      s.release=s.time;watchTransmission(s,'convoy');objectiveId=escort.id;
      if(!target()?.watchRole||target().watchRole==='survey')focusId=escort.id;
      save();
    }
    const ward=world.find(e=>e.caseWing&&!e.dead);
    if(s.time-s.release>=40&&ward&&dist(ward.pos,escort.pos)<700){
      s.wardScan=true;p.mission.bondedReport='Twenty excavation pieces · carriage license issued to M. Fenn';
      log('Ward inspected the gray escort and sent its cargo declaration to Rook.');
      setWatchPhase('order');focusWatch(escort);watchTransmission(s,'backup');save();
    }
  }else if(obj()?.watchPost){const contact=nextInspection();if(contact)focusWatch(contact)}
  return true;
}
function moveWatchCivilian(e,dt){
  if(e.watchRaider)return false;
  const s=p.mission.customs,{axis,side,post}=watchAxes();
  if(surveyedRedMesa()&&e.watchArrival!=null)return inboundWatchPose(e,dt);
  if(e.watchArrival!=null){
    const entry=watchLane(0),exit=getE(entry.mate),forward=V.unit(V.sub(exit.pos,entry.pos));
    const end=V.add(exit.pos,V.mul(forward,72)),duration=1+dist(entry.pos,end)/1200;
    e.watchArrival=Math.min(duration,e.watchArrival+dt);
    const pose=npcLanePose({start:entry.pos,end,axis:forward,duration,startSpeed:80,startYaw:entry.yaw,startPitch:entry.pitch},e.watchArrival);
    Object.assign(e,pose);
    if(e.watchArrival===duration)e.watchArrival=null;
    return true;
  }
  if(e.watchRole==='survey'){
    if(surveyedRedMesa()&&s.breakaway){
      // Fenn heads for the gate under thrust until intercepted or turned back at the aperture.
      const gate=laneRoutePort('gate:New York'),bearing=V.unit(V.sub(gate.pos,e.pos));
      const elapsed=(s.runTime||0)+dt;s.runTime=elapsed;
      if(elapsed<=2.8){
        const ward=world.find(q=>q.caseWing&&!q.dead);
        const victim=ward&&dist(ward.pos,e.pos)<dist(flight.pos,e.pos)?ward:null;
        const aim=(victim||flight).pos,axis=V.unit(V.sub(aim,e.pos));
        e.retaliating=true;
        steerPatrol(e,aim,34,dt);updateNpcEquipment(e,axis,dt,victim||flight);
        if(elapsed>=1.2)fireNpcGuns(e,axis,victim,false,aim,dt);
        return true;
      }
      const caught=s.phase==='disable'&&elapsed>=10&&dist(flight.pos,e.pos)<600;
      if(caught||dist(e.pos,gate.pos)<600){
        delete s.breakaway;
      }else{
        const speed=Math.min(240,70+elapsed*27),destination=V.sub(gate.pos,V.mul(bearing,400));
        steerPatrol(e,destination,speed,dt);return true;
      }
    }
    if(surveyedRedMesa()&&s.phase==='disable'){
      e.retaliating=true;return false;
    }
    if(e.driveOut){
      const vent=Math.exp(-s.time/3);
      e.yaw+=.06*vent*dt;e.roll-=.10*vent*dt;
      e.vel=V.mul(e.vel,Math.exp(-dt*.8));e.pos=V.add(e.pos,V.mul(e.vel,dt));return true;
    }
    if(s.phase==='order'||s.phase==='disable'){
      // Keep the drive exposed through a continuous run and a wide return turn.
      const course=[[1300,430],[2400,780],[3150,-250],[1700,-620],[600,120]];
      const [along,across]=course[(e.leg||0)%course.length];
      if(steerPatrol(e,V.add(post,V.add(V.mul(axis,along),V.mul(side,across))),s.phase==='order'?40:84,dt))e.leg++;
      return true;
    }
  }
  if(surveyedRedMesa()){
    const i=watchConvoy().findIndex(spec=>spec.role===e.watchRole);
    if(s.phase!=='inspect'&&e.watchRole!=='survey'){
      const gate=laneRoutePort('gate:New York');
      if(steerPatrol(e,gate.pos,105,dt)){e.dead=true;(s.departed??=[]).push(e.watchRole)}
    }else steerPatrol(e,V.add(watchSurveyPoint(7129,82360),V.mul(side,(i-1)*70)),50,dt);
    return true;
  }
  const i=watchTraffic.findIndex(spec=>spec.role===e.watchRole);
  const cleared=s.scans.includes(e.watchRole);
  if(cleared){steerPatrol(e,V.add(watchPort().pos,[250+i*60,180,40]),68,dt);return true}
  // Circle the inspection point until the pilot has read the papers.
  const course=[[-180,48],[255,75],[430,250],[-370,305]];
  const [along,across]=course[(e.leg||0)%course.length];
  if(steerPatrol(e,V.add(post,V.add(V.mul(axis,along),V.mul(side,across+i*34))),49+i*4,dt))e.leg++;
  return true;
}
function customsDriveTarget(e){
  return e?.watchRole==='survey'&&!e.dead&&p.mission?.customs?.phase==='disable';
}
function hitSurveyDrive(e,damage,axis,disrupt,player){
  const s=p.mission?.customs;
  if(e.watchRole!=='survey'||!s)return false;
  if(s.phase==='statement'&&s.time<1.5)return true;
  if(!player||s.phase!=='disable')return false;
  const rear=V.dot(axis,V.basis(e.yaw,e.pitch)[2])>.35;
  if(!disrupt&&(!rear||surveyedRedMesa()&&e.shield>0))return false;
  s.drive=Math.max(0,s.drive-(disrupt?s.drive:damage));
  const nozzle=V.sub(e.pos,V.mul(V.basis(e.yaw,e.pitch)[2],e.scale*1.5));
  burst(nozzle,'#bde7f1',6,21);
  if(!s.drive){
    acceptSurveySurrender(e);
  }
  return true;
}
function acceptSurveySurrender(e){
  const s=p.mission.customs;delete s.breakaway;s.drive=0;e.driveOut=true;e.retaliating=false;e.aggressed=false;delete e.returnFireUntil;
  flight.auto=null;flight.autoMode=null;$('#toast').classList.remove('show');setWatchPhase('statement');
  const side=V.basis(e.yaw,e.pitch)[0];s.cameraSide=V.dot(side,V.sub(renderer.cam.eye,e.pos))<0?-1:1;
  customsCall('surrender');log('Customs stop · civilian drive disabled. Pilot alive.');save();
}
function resetWatch(e){
  const s=p.mission?.customs;if(!s||!e.watchRole||e.watchRaider)return false;
  const phase=e.watchRole==='survey'&&['order','disable','statement'].includes(s.phase)?'disable':'inspect';
  delete s.ships[e.watchRole];
  if(phase==='disable'){
    delete s.breakaway;s.drive=surveyDriveHull;s.ships.survey={pos:e.pos.slice(),yaw:e.yaw,pitch:e.pitch,leg:e.leg,watchArrival:null};
  }
  if(phase==='inspect'&&surveyedRedMesa()){
    // Retry the inbound convoy together, including a freighter that already cleared the watch.
    for(const hull of world)if(hull.watchRole&&!hull.watchRaider)hull.dead=true;
    s.ships={};s.scans=[];s.departed=[];s.drive=surveyDriveHull;
    delete s.wardScan;delete s.challenged;delete s.release;delete s.breakaway;delete p.mission.bondedReport;
    for(const key of ['convoy','backup'])delete (s.calls||{})[key];
    flight.pos=watchAxes().post;flight.vel=[0,0,0];flight.speed=flight.throttle=0;
  }
  setWatchPhase(phase);if(phase==='inspect')s.time=surveyedRedMesa()?watchEntryTime:23;
  bolts=bolts.filter(b=>b.who!=='player'&&b.victim!==e.id);
  flight.auto=null;buildStage(false);save();notify('Civilian lost · customs checkpoint restored');return true;
}
function firstWatchLoss(e){
  if(!e.watchRaider)return true;
  const paid=p.mission.customs.credited??=[];
  if(paid.includes(e.watchRole))return false;
  paid.push(e.watchRole);return true;
}
function hitWatchPort(e,damage,source,explosive,point){
  const s=p.mission?.customs;if(!(s?.phase==='defend'||reachWingAtStation()&&s.phase==='relief'&&s.engaged)||e!==watchPort())return;
  // A dock wall absorbs small-arms fire. Raiders assigned to the aerial
  // have an exposed target on each attack run.
  const factor=source?.stationStriker?1:explosive?.65:.22;
  const exposed=reachWingAtStation()&&point&&reachLeaks.some((_,i)=>dist(point,reachLeakPoint(e,i))<(explosive?55:26));
  const armor=reachWingAtStation()&&point?(exposed?.90:explosive?.40:.14):1;
  // The two strikers circle the station, and a starter bank can need well over a
  // minute to bring one down. At full rate the station fell in under a minute.
  const pace=reachWingAtStation()?.3:1;
  s.hull=Math.max(0,s.hull-damage*factor*armor*pace);
  e.reachDamage=1-s.hull/360;
  if(s.hull)return;
  for(const q of world)if(q.watchRaider){delete s.ships[q.watchRole];q.dead=true}
  s.lost=s.lost.filter(role=>!role.startsWith('raider'));s.hull=reachWingAtStation()?300:360;s.wave=0;setWatchPhase('defend');
  if(reachWingAtStation()&&s.calls){for(const key of ['distress','deck','cover','halfway','seal'])delete s.calls[key]}
  bolts=bolts.filter(b=>b.who!=='enemy');focusWatch(buildCustoms());save();
  notify('Station evacuated · retry the defense at Verdant Reach',4500);
}
function watchRaiderLost(e){
  const s=p.mission?.customs;if(!s||!e.watchRaider)return false;
  s.lost.push(e.watchRole);delete s.ships[e.watchRole];
  if(e.id===objectiveId){
    const next=reachWingAtStation()?reachDefenseTarget():nearest(world.filter(q=>q.watchRaider&&!q.dead));
    objectiveId=(next||watchPort()).id;
    if(focusId===e.id||!target())focusId=objectiveId;
  }
  save();return true;
}
function updateCustoms(dt){
  const s=p.mission.customs;s.time+=dt;
  if(reachPatrol()&&updateReachRelief(s))return;
  if(surveyedRedMesa()&&updateSurveyWatch(s))return;
  if(s.phase==='post'){
    if(dist(flight.pos,watchAxes().post)>310)return;
    setWatchPhase('inspect');focusWatch(buildCustoms());customsCall('post');save();return;
  }
  if(s.phase==='inspect'){
    for(const spec of watchTraffic)if(s.time>=spec.delay&&!watchShip(spec.role))watchCivilian(spec);
    if(!obj()||obj().watchPost){const next=nextInspection();if(next)focusWatch(next)}
    return;
  }
  if(s.phase==='order'){
    if(s.wardScan&&!s.challenged&&s.time>=7){s.challenged=true;customsCall('stop')}
    if(s.time>=(s.wardScan?15:9)&&!s.line){
      s.line=1;customsCall('refusal');
      if(surveyedRedMesa()){
        s.breakaway=true;s.runTime=0;
        if(flight.autoMode==='formation'&&getE(flight.auto)?.watchRole==='survey')manualFlight();
      }
    }
    if(s.time>=(s.wardScan?23:16)){setWatchPhase('disable');customsCall('engines');save()}
    return;
  }
  if(s.phase==='statement'){
    const calls=surveyedRedMesa()
      ?[[8,'weaponsSafe'],[16,'charge'],[23,'identity'],[33,'witness'],[42,'docket'],[50,'receipt'],[58,'alarm']]
      :[[9,'charge'],[16,'identity'],[28,'receipt'],[36,'alarm']];
    if(s.line<calls.length&&s.time>=calls[s.line][0]){
      const key=calls[s.line++][1];customsCall(key);
      if(key==='identity')watchShip('survey').name='Merrit Fenn · survey pilot';
      if(s.line===calls.length){
        recordFennRelease(s,watchShip('survey'));
        p.fennTestimony=true;log('Detention record · Merrit Fenn, licensed survey carrier. Ashby identified at Verdant Reach.');
        for(const e of world.filter(q=>q.watchRole&&!q.dead)){
          e.mission=false;e.routeDestination=watchPort().id;delete e.watchRole;
          if(e.driveOut){e.name='Merrit Fenn · awaiting recovery';e.recoveryWait=60}
        }
        setWatchPhase('relief');focusWatch(watchLane());flight.auto=null;
      }
      save();
    }
    return;
  }
  if(s.phase==='relief'){
    if(dist(flight.pos,watchPort().pos)>940){if(transit?.lane)objectiveId=watchPort().id;return}
    setWatchPhase('defend');focusWatch(buildCustoms());customsCall('distress');save();return;
  }
  if(s.phase==='defend'){
    const alive=world.filter(e=>e.watchRaider&&!e.dead);
    if(!s.wave&&s.time>=27&&alive.length<3){s.wave=1;const reinforcement=startWatchWave(1);if(!obj()?.watchRaider)focusWatch(nearest(reinforcement));customsCall('second');save();return}
    if(s.wave&&!alive.length){setWatchPhase('report');focusWatch(watchPort());customsCall('clear');save()}
    return;
  }
  if(s.phase==='report'){
    if(s.line===0&&s.time>=9){s.line++;customsCall('route');save()}
    if(s.line===1&&s.time>=16){s.line++;customsCall('tag');save()}
    if(s.line===2&&s.time>=27){
      log('Verdant Reach · station crew survived. Tug locator acquired in the Brasswater field.');
      delete p.mission.customs;progressStage();
    }
  }
}
// Read the live approach time including the stagger between ships.
function watchArrivalSeconds(e){
 const path=e?.watchPath;
 if(!path||e.watchArrival==null)return null;
 return Math.max(1,Math.ceil(path.delay+path.run+path.ride.duration-e.watchArrival));
}
function inboundWatchStatus(s){
 const escort=watchShip('survey'),eta=watchArrivalSeconds(escort);
 if(eta!=null)return 'Gray escort · Lane exit in '+eta+' s';
 if(s.time<watchEntryTime)return 'Inbound lane · Next report in '+Math.ceil(watchEntryTime-s.time)+' s';
 return 'Waiting for the escort to clear the lane';
}
// The contact under the cursor may be a freighter even after Ward assigns
// the escort. Keep the player's selection separate from the mission target.
function watchInspectionOrders(s){
 const escort=watchShip('survey'),selected=target();
 if(surveyedRedMesa()&&s.release==null){
  return ['Hold at the customs post.',inboundWatchStatus(s)];
 }
 if(escort&&escort.watchArrival==null&&s.release!=null){
  const title='Read the gray escort’s declaration.';
  if(selected!==escort)return [title,'Ward has the freighters · Objective (N) selects the fighter'];
  if(!inInspectionRange(escort))return [title,(escort.scanReport?'Cargo only · ':'')+'Go To (F2) · Scan within 700 m'];
  return [title,'In range · Scan (O) to check the customs seal'];
 }
 return ['Inspect ships arriving at the lane.','Select a ship · Scan (O) within 700 m · '+s.scans.length+' read'];
}

function watchPostOrders(s){
 const surveyed=surveyedRedMesa(),limit=surveyed?200:310;
 const range=dist(flight.pos,watchAxes().post);
 if(range<=limit){
  const time=surveyed?Math.max(0,Math.ceil(watchOpenTime-s.time)):0;
  return ['Hold at the customs post.','Stay within '+limit+' m'+(time?' · Watch opens in '+time+' s':' while Ward opens the watch.')];
 }
 return ['Take up the customs watch.','Objective (N) → Go To (F2) · Close to '+limit+' m'];
}

function customsOrders(){
  const s=p.mission.customs;
  if(s.phase==='post')return watchPostOrders(s);
  if(s.phase==='inspect')return watchInspectionOrders(s);
  if(reachPatrol()){
    if(s.phase==='relief'){
      const next=transit?.lane?'Remain in the lane':s.rejoin?'Rejoin at the marked relay':'Dock with the marked relay or join Ward’s formation';
      return ['Answer Verdant Reach’s distress call.',next+' · '+(dist(flight.pos,watchPort().pos)/1000).toFixed(1)+' km to station'];
    }
    if(s.phase==='defend'){
      const count=world.filter(e=>e.watchRaider&&!e.dead).length;
      const marked=obj();
      if(marked?.stationStriker)return ['Defend Verdant Reach · '+Math.ceil(s.hull/360*100)+'% life support',
        marked.name+' is hitting the '+reachSection(marked).toLowerCase()+' · '+count+' hostiles'];
      return ['Defend Verdant Reach.',count+' hostile contact'+(count===1?'':'s')+' · life support '+Math.ceil(s.hull/360*100)+'%'];
    }
  }
  return {
    order:s.breakaway?['The gray fighter is running.','Track (F2) · Hold fire until Ward gives the order.']:
      ['Intercept the gray fighter.',(flight.auto===obj()?.id&&flight.autoMode==='formation'?'In formation':'Formation (F4)')+' · Follow the ship while Ward orders the pilot to stop.'],
    disable:['Disable the fighter’s drive.','Fire from behind the ship or use a cruise disruptor · drive '+Math.ceil(s.drive/surveyDriveHull*100)+'%'],
    statement:s.line>=(surveyedRedMesa()?3:2)?
      ['Hold fire. This is Merrit Fenn.','Ward is recording his statement · Stay on the channel.']:
      ['Hold fire. Identify the pilot.','Wait for Ward to check the carriage license.'],
    relief:['Answer Verdant Reach’s distress call.','Dock with the marked lane ring or fly directly to the station.'],
    defend:['Defend Verdant Reach.','Intercept the raiders attacking the station · life support '+Math.ceil(s.hull/360*100)+'%'],
    report:['Receive the station damage report.','Stay on the channel for the tug crew’s tracker coordinates.']
  }[s.phase];
}
function drawCoolantVent(r,e,basis,t,portDrive=false){
  if(portDrive&&e.model===33&&r.card){
    // An expanding fan from the cracked housing above the port nozzle.
    // Follow the outboard lip before drifting aft, clear of the live jet.
    const nozzle=mountToWorld([-.3822-.63*.237,.305,-1.774],e.pos,basis,e.scale);
    const count=r.gl?16:9,last=Math.floor(t*count);
    for(let i=last;i>last-2*count;i--){
      const u=(t-i/count)/2,phase=i*2.4;
      const spread=u*(.03+.26*u);
      const offset=[-.46*u+spread*Math.cos(phase),.22*u+spread*Math.sin(phase),-u*(.66+.47*u)];
      const point=mountToWorld(offset,nozzle,basis,e.scale);
      const k=Math.min(1,24*u)*(1-u)**2*(16/count);
      r.card('vent-smoke/'+((i%3+3)%3),point,e.scale*(.054+.67*u),phase+.8*u,i%2?1:-1,k*.31);
      if(u<.28)r.glow(point,[.048*k,.085*k,.098*k],e.scale*(.043+.26*u));
    }
    return;
  }
  const nozzle=mountToWorld(portDrive?[-.382,.065,-1.98]:[.51,0,-1.65],e.pos,basis,e.scale);
  for(let i=0;i<38;i++){
    const age=(t*.51+i/38)%1,spread=age*age;
    const lateral=V.mul(basis[0],(portDrive?-1:1)*(age*(6+age*2)+spread*Math.sin(i*2.4)*2));
    const aft=V.mul(basis[2],-age*(14+age*9));
    const rise=V.mul(basis[1],age*Math.sin(t*2-age*5)+spread*Math.cos(i*2.4)*2);
    const pos=V.add(nozzle,V.add(aft,V.add(lateral,rise)));
    const light=.25*(1-age)**1.6*Math.min(1,age*22);
    r.glow(pos,[light*.76,light,light*1.1],1.3+age*6.2);
  }
}
function drawReachFires(r,port,time){
  if(port.model===4){drawReachBreach(r,port,time);return}
  // The transmitter sits on the central mast. The two pressure sections run
  // radially from it, in the same local coordinates as the station mesh.
  const leaks=[[.22,1.05,.08],[1.14,.18,.10],[-.62,.18,1.1]];
  const count=1+(port.reachDamage>.30?1:0)+(port.reachDamage>.62?1:0);
  for(let i=0;i<count;i++){
    const base=V.add(port.pos,V.mul(leaks[i],port.scale));
    r.glow(base,'#ff883a',3.9+.55*Math.sin(time*6+i*3));
    for(let j=0;j<7;j++){
      const age=(time*(.55+i*.08)+j/7)%1;
      const plume=V.add(base,[(i===2?-1:1)*age*(1.5+5*i),age*(10-i*2),Math.sin(age*5+i)*age*2]);
      r.glow(plume,j%3?'#e9b890':'#d2e0dc',.45+Math.sin(age*Math.PI)*1.2);
    }
  }
}
