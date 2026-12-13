'use strict';

const ashbyPodRadio={
  charge:['Ward','He’s spooling up. I have one disruptor left on the starboard rail. Rook, keep the light in sight.'],
  bearing:['Elias Rook','The tag’s steady. I have his bearing across the rocks. I’m engaging cruise.'],
  shear:['Ward','There’s a shear line off our left. The old Meridian hole. He knows this part of the field better than I do.'],
  shapes:['Slate Lead','Four more returns ahead. They were sitting on cold engines. I can see the exhausts lighting now.'],
  offer:['Soren Ashby','I can give you the name on the freight receipt. You let my crew turn for home and I’ll say it where your recorder can hear.'],
  terms:['Ward','Give me your ship and I’ll put your offer on the record. The cargo crews are already under protection.'],
  half:['Soren Ashby','My canopy rail just buckled. There’s a hand release under the seat. Give me a second to find it.'],
  minute:['Ward','Rook, his beacon’s been out there a minute. Select the pod and get your tractor on it. I’ll take the ships behind you.'],
  reserve:['Soren Ashby','The air bottle’s empty. I’ve opened the little one under the couch. That gives us one more minute.'],
  lost:['Ward','His beacon stopped. Slate, mark the last fix. I have to call Kade.'],
  relieve:['Ward','Slate, Ashby’s aboard. I’m taking him back to Meridian. Will you stay with the freight crews until the relief cutter gets here?'],
  copy:['Slate Lead','We’ll stay. Tell the kid at Verdant Reach we followed that little light all the way home.']
};

function surveyedPursuit(){return p?.mission?.ashbyRevision>=7&&p.system==='Colorado'}
function recoverySite(){return watchSurveyPoint(-22099,75896)}
function buildAshbyReserves(){
  for(let i=0;i<4;i++){
    const pos=watchSurveyPoint(-22099,75896-i*20);
    addHuntShip('reserve'+i,'Brasswater outrider '+['One','Two','Three','Four'][i],i===2?28:27,pos,
      {huntFoe:true,pursuitReserve:true,passSlot:i,gunSlots:2,turretSlots:0,fitClass:2});
  }
}
function holdAshbyReserve(e,dt){
  const s=p.mission.hunt;
  if(s.reservesActive)return false;
  const center=recoverySite(),officer=world.find(q=>q.caseWing&&!q.dead),scout=huntShip('navy0');
  if([flight,officer,scout].some(q=>q&&dist(q.pos,center)<1500)){
    s.reservesActive=true;fieldTransmission(s,'shapes');save();return false;
  }
  const angle=e.passSlot*Math.PI/2+s.chaseTime*.026;
  steerPatrol(e,V.add(center,[Math.cos(angle)*110,12*e.passSlot,Math.sin(angle)*90]),12,dt);
  e.thrust=.04;return true;
}
function pursuitCall(s,ashby){
  const ward=world.find(e=>e.caseWing&&!e.dead);
  if(s.chaseTime>=7)fieldTransmission(s,'charge');
  if(s.chaseTime>=24&&s.fired)fieldTransmission(s,'bearing');
  if(ward&&dist(ward.pos,recoverySite())<5000){
    fieldTransmission(s,'shear');
    if(dist(ashby.pos,recoverySite())<=1200)fieldTransmission(s,'offer');
  }
}
function saveRecoveryCheckpoint(){
  const m=p.mission;if(m.recoveryCheckpoint)return;
  snapshotHunt();saveAshbyWing();
  const loc={pos:flight.pos.slice(),yaw:flight.yaw,pitch:flight.pitch,roll:flight.roll,controlBank:flight.controlBank};
  m.recoveryCheckpoint=JSON.parse(JSON.stringify({...p,loc,port:null}));
}
function retryAshbyRecovery(){
  const record=p.mission?.recoveryCheckpoint;if(!record?.mission?.hunt)return;
  p=Registry.pilot(JSON.parse(JSON.stringify(record)));p.mission.recoveryCheckpoint=record;
  radio=null;AudioDeck.stopVoice();warp=null;stack.length=0;routeEnd=p.route;
  spawnLocal(true);enterFlight();resumeFieldFlight();save();
  notify('Flight recorder restored · intercept Ashby');
}
// M02 ejects one full-health escape_pod commodity. Guns use 0.15 game hull per retail point.
const ashbyPodMaxHull=250*.15;
function rescuePodBasis(e,time){
  const s=e.rescuePod&&recoveringAshby()&&p.mission.hunt;
  if(!s?.ejectAxes)return V.basis((e.boatSpin??time)*.16,.35,.22);
  const [yaw,pitch,roll]=s.ejectAxes;
  return V.basis(yaw+s.recoveryTime*.05,pitch+s.recoveryTime*.023,roll);
}
function damageAshbyPod(e,damage,point){
  const s=p.mission?.hunt;
  if(e.dead||!s||s.phase!=='pod'||s.recoveryFailed||!(damage>0))return;
  e.health=s.podHull=Math.max(0,e.health-damage);
  if(e.health>0){burst(point,'#e0bc80',5,12);return}
  effect3D('detonation',e.pos,16);soundAt('explosion',e.pos,{size:16});
  failPodRecovery(e,'destroyed');
}
function failPodRecovery(pod,reason){
  const s=p.mission.hunt;s.recoveryFailed=true;s.podLoss=reason;
  if(pod){pod.dead=true;flight.tractorTargets?.delete(pod);delete pod.tractor}
  delete p.mission.podTow;
  say(ashbyPodRadio.lost[1],ashbyPodRadio.lost[0],2);podLossPage();save();
}
function podLossPage(){
  mode='menu';page='podLoss';flight.auto=null;releaseInputs();
  const cause=p.mission.hunt.podLoss==='destroyed'?'Ashby’s escape pod was destroyed.':'Ashby’s reserve air ran out.';
  shell('Mission failed','Recovery beacon lost','<article class="leftcard"><h2>'+cause+'</h2><p>The last flight recording begins at the interception. Resume it to bring him in alive.</p>'+button('Retry interception','retryashbypod','act primary')+'</article>');
}
function updatePodRecovery(dt){
  const s=p.mission.hunt;if(!s||s.recoveryFailed)return;
  playFieldChannel(s);s.recoveryTime+=dt;
  if(s.recoveryTime>=180){
    s.recoveryTime=180;failPodRecovery(obj(),'air');return;
  }
  if(s.recoveryTime>=60)fieldTransmission(s,'minute');
  if(s.recoveryTime>=120)fieldTransmission(s,'reserve');
}
function ashbyEjection(e){
  const m=p.mission,s=m.hunt;s.phase='pod';s.recoveryTime=0;s.podHull=ashbyPodMaxHull;m.podTow={};
  m.casePod=mountToWorld([50,0,0],e.pos,V.basis(e.yaw,e.pitch,e.roll),1);
  s.ejectAxes=[e.yaw,e.pitch,e.roll];s.channel=[];
  burst(m.casePod,'#e5d8bd',8,9);huntCall('ejected');progressStage();
}
function restoreAshbyPod(pod){
  const m=p.mission;
  if(!m.podTow){
    // An old save already inside the former 120 m pickup sphere may have less
    // air than a complete new haul. Keep its last, still playable rescue.
    const air=180-m.hunt?.recoveryTime;
    if(recoveringAshby()&&air>0&&dist(pod.pos,flight.pos)<=115+pod.r&&air<=1+dist(pod.pos,tractorOrigin())/tractorReachSpeed)return;
    m.podTow={};
  }
  pod.physicalPod=true;restoreTractorPull(pod,m.podTow.tractor);
}
function rememberAshbyPod(){
  const m=p.mission;
  if(!m?.podTow||!step()?.livePod||m.system!==p.system||m.hunt?.recoveryFailed)return;
  const pod=world.find(e=>e.physicalPod&&!e.dead);
  if(!pod)return;
  m.casePod=pod.pos.slice();
  if(pod.tractor&&!warp&&!transit&&!p.port)m.podTow.tractor={...pod.tractor};
  else delete m.podTow.tractor;
}
function collectAshbyPod(pod,elapsed){
  if(!step()?.livePod||p.mission.hunt?.recoveryFailed)return;
  if(recoveringAshby()){
    // Acquisition and the air deadline can fall within the same physics frame.
    updatePodRecovery(elapsed);
    if(!finishPodRecovery())return;
  }
  delete p.mission.podTow;
  if(p.mission.def?.paleSearch){
    p.mission.fieldSurvey.survivor=true;
    log('Rescue cradle · Suit 16 aboard. One heartbeat. The left cuff has been let out by hand.');
  }else p.mission.prisoner=true;
  pod.dead=true;flight.auto=null;sound('tractor');progressStage();
}
// Sweep in the pod's frame. The projected beam can reach it partway through
// a step. It then travels in a straight line until pickup or the end of the step.
function ashbyTowImpact(pod,from,to,travel){
  const tow=pod.towStep,limit=Math.min(travel,tow.until);
  let time=0,position=tow.from;
  for(const stop of [Math.min(tow.start,limit),limit]){
    if(stop<=time)continue;
    const after=stop<=tow.start?tow.from:V.mix(tow.from,pod.pos,(stop-tow.start)/(tow.end-tow.start));
    const a=V.add(V.mix(from,to,time/travel),V.sub(pod.pos,position));
    const z=V.add(V.mix(from,to,stop/travel),V.sub(pod.pos,after));
    const delta=V.sub(z,a),length=V.len(delta);
    const hit=length>1e-9&&weaponRayContact(a,V.mul(delta,1/length),pod,length);
    if(hit){
      const fraction=(time+(stop-time)*hit.distance/length)/travel;
      return {entity:pod,fraction,point:V.mix(from,to,fraction)};
    }
    time=stop;position=after;
  }
  return null;
}
function finishPodRecovery(){
  const m=p.mission,s=m.hunt;
  if(!s||s.phase!=='pod'||s.recoveryFailed)return false;
  if(m.ashbyRevision>=8)startHomebound();
  for(const e of world.filter(q=>q.huntRole&&!q.dead)){
    if(homeboundState())e.returnContact=e.huntRole;
    e.mission=false;e.faction=e.huntNavy?'Liberty Navy':e.huntFoe?'Liberty Rogues':e.faction;
    if(e.huntNavy||e.huntFreight)e.routeDestination=watchPort().id;
    delete e.huntRole;delete e.huntFoe;delete e.huntNavy;delete e.huntFreight;delete e.pursuitReserve;
  }
  delete m.hunt;delete m.recoveryCheckpoint;m.slateReleased=true;return true;
}
function podAirClock(){
  const seconds=Math.max(0,Math.ceil(180-p.mission.hunt.recoveryTime));
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
}
function reportAshbyHull(s){
  if(s.fieldCalls?.half)return;
  (s.fieldCalls??={}).half=true;
  say(ashbyPodRadio.half[1],ashbyPodRadio.half[0],1);
  if(radio?.line===ashbyPodRadio.half[1])radio.fieldKey='half';
}
function ashbyDamage(e){
  const s=p.mission.hunt,ratio=e.health/e.maxHealth;
  if(s.phase==='chase'&&ratio<=.5){
    e.health=e.maxHealth*.5;startHuntDuel(true);reportAshbyHull(s);return;
  }
  if(s.phase!=='duel')return;
  if(ratio<=.5)reportAshbyHull(s);
  if(ratio<=.35)e.health=0;
}

function recoveringAshby(){return surveyedPursuit()&&step()?.livePod&&p.mission.hunt?.phase==='pod'}
function holdRecoveryDeparture(port){
  if(!recoveringAshby()||port.kind==='lane')return false;
  flight.auto=null;notify('The pod is still transmitting · bring Ashby aboard first');return true;
}
function followAshby(e,leader,slot,dt){
  const axes=V.basis(leader.yaw,leader.pitch);
  const point=mountToWorld([(slot%2?1:-1)*(80+slot*30),35,-120-slot*55],leader.pos,axes,1);
  steerPatrol(e,point,365,dt);
}
function moveAshbyWing(e,dt){
  if(!surveyedPursuit())return false;
  const s=p.mission.hunt;
  if(!s||!['chase','duel','pod'].includes(s.phase)||(s.phase==='chase'&&s.wardFireAt==null)||huntSupportTarget(e))return false;
  const leader=huntShip('ashby')||(recoveringAshby()&&obj());
  if(!leader)return false;
  followAshby(e,leader,4,dt);return true;
}
function rememberWardMissile(s){
  if(!surveyedPursuit())return;
  const bolt=bolts.find(b=>b.ashbyDisruptor&&b.age<b.ttl);
  if(!bolt){delete s.disruptor;return}
  const decoy=getE(bolt.decoy);
  s.disruptor={bolt:{...bolt,pos:bolt.pos.slice(),vel:bolt.vel.slice()},lure:decoy&&{pos:decoy.pos.slice(),vel:decoy.vel.slice(),life:decoy.life,coverage:decoy.coverage}};
}
function restoreWardMissile(s){
  const record=s.disruptor,ward=world.find(e=>e.caseWing&&!e.dead),ashby=huntShip('ashby');
  if(!record||!ward||!ashby||bolts.some(b=>b.ashbyDisruptor))return;
  const lure=record.lure&&add('decoy','Countermeasure',record.lure.pos,{...record.lure,ownerEntity:ashby,r:4});
  launchBolt(record.bolt.pos,record.bolt.vel,{...record.bolt,victim:ashby.id,source:ward.id,decoy:lure?.id});
}
function resolveWardMissile(hit){
  const s=p.mission?.hunt;
  if(s?.phase!=='chase'||hit?.entity?.huntRole==='ashby'||s.calledMiss)return;
  s.calledMiss=true;huntCall('missed');
}

function wardMissileRail(e){
  return portableRackFrame(e.model,e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale,'starboard',.36,{kind:'disruptor'},.22);
}
function drawWardRail(r,e){
  const rail=wardMissileRail(e);
  r.mesh(rail.key,rail.model,rail.pos,.36,rail.basis);
  if(!p.mission.wardDisruptorSpent)r.mesh('rack-missile-disruptor',()=>missileBody('disruptor'),rail.pos,.22,rail.basis);
}
