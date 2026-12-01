'use strict';

const surveyDriveHull=56;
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
  const [speaker,line]=customsRadio[key];say(line,speaker,1);
  if(key==='refusal'||key==='surrender')radio.speaker='Gray fighter';
}

const watchTraffic=[
  {role:'alloy',name:'Vanner · casting freight',model:32,cargo:{'Super Alloy':48},delay:0},
  {role:'courier',name:'Plover · dispatch courier',model:0,cargo:{},delay:10},
  {role:'survey',name:'Unidentified gray fighter',model:5,cargo:{Artifacts:20},delay:23}
];
function watchPort(){return world.find(e=>e.name==='Pueblo Station')}
function watchLane(leg=1){return world.find(e=>e.laneRoute==='gate:New York → Pueblo Station'&&e.laneLeg===leg&&e.laneForward)}
function watchAxes(){
  const ring=watchLane(),axis=V.unit(V.sub(getE(ring.mate).pos,ring.pos));
  const side=V.unit(V.cross([0,1,0],axis));
  return {axis,side,post:V.add(ring.pos,V.add(V.mul(side,210),[0,90,0]))};
}
function watchShip(role){return world.find(e=>e.watchRole===role&&!e.dead)}
function snapshotCustoms(){
  const s=p.mission?.customs;if(!s||p.system!=='Colorado')return;
  for(const e of world)if(e.watchRole&&!e.dead){
    s.ships[e.watchRole]={pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll,
      health:e.health,shield:e.shield,leg:e.leg||0,fire:e.fire,pass:e.pass,scanReport:e.scanReport,scanned:e.scanned,watchArrival:e.watchArrival};
  }
}
function spawnWatchShip(role,kind,name,model,pos,extra){
  const s=p.mission.customs;if(s.lost.includes(role))return null;
  const existing=watchShip(role);if(existing)return existing;
  return add(kind,name,pos,{mission:true,watchRole:role,model,scale:3,r:8,health:120,maxHealth:120,
    shield:30,leg:0,fire:3,...extra,...s.ships[role]});
}
function watchCivilian(spec){
  const {axis}=watchAxes(),pos=watchLane(0).pos.slice();
  const loaded=spec.role==='alloy';
  const e=spawnWatchShip(spec.role,'traffic',spec.name,spec.model,pos,{cargo:{...spec.cargo},scale:loaded?5:3,r:loaded?15:7,
    watchArrival:0,yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(axis[1]),vesselClass:loaded?'Bonded freight':'Civilian'});
  if(e&&p.mission.customs.phase==='statement'&&spec.role==='survey'){
    e.driveOut=true;if(p.mission.customs.line>=2)e.name='Merrit Fenn · survey pilot';
  }
  return e;
}
function startWatchWave(wave){
  const port=watchPort(),ships=[];
  for(let i=0;i<(wave?2:3);i++){
    const slot=wave?3+i:i,a=.6+slot*2.4,role='raider'+slot;
    const pos=V.add(port.pos,[Math.cos(a)*(520+wave*170),90+slot*20,Math.sin(a)*(520+wave*170)]);
    const scale=prefs.difficulty==='Ace'?1.35:prefs.difficulty==='Cadet'?.68:1;
    const model=slot===3?28:27,hull=U.ships[model];
    const e=spawnWatchShip(role,'enemy','Reach raider '+['One','Two','Three','Four','Five'][slot],model,pos,{
      watchRaider:true,stationStriker:slot%3===0,passSlot:slot,t0:slot*1.8,health:hull.hull*scale,maxHealth:hull.hull*scale,
      shield:hull.shield*scale,gunIndex:0});
    if(e)ships.push(e);
  }
  return ships;
}
function nextInspection(){
  const s=p.mission.customs;
  return nearest(watchTraffic.filter(x=>!s.scans.includes(x.role)).map(x=>watchShip(x.role)).filter(e=>e&&e.watchArrival==null));
}
function watchMarker(){
  return world.find(e=>e.watchPost)||add('waypoint','Outer lane customs watch',watchAxes().post,{mission:true,watchPost:true,r:12});
}
function buildCustoms(){
  const s=p.mission.customs??={phase:'post',time:0,scans:[],ships:{},lost:[],drive:surveyDriveHull,hull:360,wave:0};
  if(s.phase==='post')return watchMarker();
  if(['inspect','order','disable','statement'].includes(s.phase)){
    for(const spec of watchTraffic)if(s.phase!=='inspect'||s.time>=spec.delay)watchCivilian(spec);
    return s.phase==='inspect'?nextInspection()||watchMarker():watchShip('survey');
  }
  if(s.phase==='relief')return watchLane();
  if(s.phase==='defend'){
    watchPort().reachDamage=1-s.hull/360;
    const ships=startWatchWave(0);if(s.wave)ships.push(...startWatchWave(1));
    return nearest(ships)||watchPort();
  }
  watchPort().reachDamage=1-s.hull/360;
  return watchPort();
}
function setWatchPhase(phase){const s=p.mission.customs;s.phase=phase;s.time=0;s.line=0}
function focusWatch(e){if(e)focusId=objectiveId=e.id}
function scanWatchShip(e){
  const s=p.mission?.customs;
  if(!s||!e.watchRole||!p.ashbyClearance||!watchTraffic.some(x=>x.role===e.watchRole))return false;
  const report=e.scanReport,role=e.watchRole;
  report.bond=role==='survey'?'Twenty excavation pieces · carriage license issued to M. Fenn':role==='alloy'?'Freight bond · casting stock':'Dispatch flight · unladen';
  notify('Customs inspection · '+scanCargoText(report),4500);
  if(s.phase!=='inspect'||s.scans.includes(role))return true;
  s.scans.push(role);log('Outer lane customs · '+e.name+' · '+scanCargoText(report));
  if(role==='survey'){
    p.mission.bondedReport=report.bond;setWatchPhase('order');focusWatch(e);customsCall('stop');
  }else{
    customsCall(role==='alloy'?'iron':'empty');
    focusWatch(nextInspection()||watchMarker());
  }
  save();return true;
}
function moveWatchCivilian(e,dt){
  if(e.watchRaider)return false;
  const s=p.mission.customs,{axis,side,post}=watchAxes();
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
  if(!disrupt&&!rear)return false;
  s.drive=Math.max(0,s.drive-(disrupt?s.drive:damage));
  const nozzle=V.sub(e.pos,V.mul(V.basis(e.yaw,e.pitch)[2],e.scale*1.5));
  burst(nozzle,'#bde7f1',6,21);
  if(!s.drive){
    e.driveOut=true;e.retaliating=false;e.aggressed=false;flight.auto=null;flight.autoMode=null;
    $('#toast').classList.remove('show');
    setWatchPhase('statement');
    const side=V.basis(e.yaw,e.pitch)[0];s.cameraSide=V.dot(side,V.sub(renderer.cam.eye,e.pos))<0?-1:1;
    customsCall('surrender');
    log('Customs stop · civilian drive disabled. Pilot alive.');save();
  }
  return true;
}
function resetWatch(e){
  const s=p.mission?.customs;if(!s||!e.watchRole||e.watchRaider)return false;
  const phase=e.watchRole==='survey'&&['order','disable','statement'].includes(s.phase)?'disable':'inspect';
  delete s.ships[e.watchRole];
  if(phase==='disable'){
    s.drive=surveyDriveHull;s.ships.survey={pos:e.pos.slice(),yaw:e.yaw,pitch:e.pitch,leg:e.leg,watchArrival:null};
  }
  setWatchPhase(phase);if(phase==='inspect')s.time=23;
  bolts=bolts.filter(b=>b.who!=='player'&&b.victim!==e.id);
  flight.auto=null;buildStage(false);save();notify('Civilian lost · customs checkpoint restored');return true;
}
function firstWatchLoss(e){
  if(!e.watchRaider)return true;
  const paid=p.mission.customs.credited??=[];
  if(paid.includes(e.watchRole))return false;
  paid.push(e.watchRole);return true;
}
function hitWatchPort(e,damage,source,explosive){
  const s=p.mission?.customs;if(s?.phase!=='defend'||e!==watchPort())return;
  // A dock wall absorbs small-arms fire. Raiders assigned to the aerial
  // have an exposed target on each attack run.
  const factor=source?.stationStriker?1:explosive?.65:.22;
  s.hull=Math.max(0,s.hull-damage*factor);
  e.reachDamage=1-s.hull/360;
  if(s.hull)return;
  for(const q of world)if(q.watchRaider){delete s.ships[q.watchRole];q.dead=true}
  s.lost=s.lost.filter(role=>!role.startsWith('raider'));s.hull=360;s.wave=0;setWatchPhase('defend');
  bolts=bolts.filter(b=>b.who!=='enemy');focusWatch(buildCustoms());save();
  notify('Station evacuated · retry the defense at Verdant Reach',4500);
}
function watchRaiderLost(e){
  const s=p.mission?.customs;if(!s||!e.watchRaider)return false;
  s.lost.push(e.watchRole);delete s.ships[e.watchRole];
  if(e.id===objectiveId)focusWatch(nearest(world.filter(q=>q.watchRaider&&!q.dead))||watchPort());
  save();return true;
}
function updateCustoms(dt){
  const s=p.mission.customs;s.time+=dt;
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
    if(s.time>=9&&!s.line){s.line=1;customsCall('refusal')}
    if(s.time>=16){setWatchPhase('disable');customsCall('engines');save()}
    return;
  }
  if(s.phase==='statement'){
    const calls=[[9,'charge'],[16,'identity'],[28,'receipt'],[36,'alarm']];
    if(s.line<calls.length&&s.time>=calls[s.line][0]){
      const key=calls[s.line++][1];customsCall(key);
      if(key==='identity')watchShip('survey').name='Merrit Fenn · survey pilot';
      if(s.line===calls.length){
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
function customsOrders(){
  const s=p.mission.customs;return {
    post:['Take up the customs watch.','Fly to the marked holding point beside the outer trade lane.'],
    inspect:['Inspect ships arriving at the lane.','Select a ship and press O within 700 m · '+s.scans.length+' manifests read'],
    order:['Intercept the gray fighter.','Follow the ship while Ward orders the pilot to stop.'],
    disable:['Disable the fighter’s drive.','Fire from behind the ship or use a cruise disruptor · drive '+Math.ceil(s.drive/surveyDriveHull*100)+'%'],
    statement:['Hold fire. Identify the pilot.','Remain on the customs channel while Ward takes the statement.'],
    relief:['Answer Verdant Reach’s distress call.','Dock with the marked lane ring or fly directly to the station.'],
    defend:['Defend Verdant Reach.','Intercept the raiders attacking the station · life support '+Math.ceil(s.hull/360*100)+'%'],
    report:['Receive the station damage report.','Stay on the channel for the tug crew’s tracker coordinates.']
  }[s.phase];
}
function drawCoolantVent(r,e,basis,t){
  const nozzle=V.add(e.pos,V.add(V.mul(basis[2],-e.scale*1.65),V.mul(basis[0],e.scale*.51)));
  for(let i=0;i<38;i++){
    const age=(t*.51+i/38)%1,spread=age*age;
    const lateral=V.mul(basis[0],age*(6+age*2)+spread*Math.sin(i*2.4)*2);
    const aft=V.mul(basis[2],-age*(14+age*9));
    const rise=V.mul(basis[1],age*Math.sin(t*2-age*5)+spread*Math.cos(i*2.4)*2);
    const pos=V.add(nozzle,V.add(aft,V.add(lateral,rise)));
    const light=.25*(1-age)**1.6*Math.min(1,age*22);
    r.glow(pos,[light*.76,light,light*1.1],1.3+age*6.2);
  }
}
function drawReachFires(r,port,time){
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
