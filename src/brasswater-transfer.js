'use strict';

const brasswaterRadio={
  locate:['Kade','Ellis, the station crew are on air bottles. Tell me what you have before I send another patrol into those rocks.'],
  answer:['Ward','The deckhand’s light is still on the Marram. Rook has the frequency. We could use another pair of eyes out here.'],
  dispatch:['Slate Lead','Gamma Six, this is Slate. Four ships coming down from the north. Keep the frequency clear for our approach.'],
  signal:['Elias Rook','One short, two long. I have Marram on the receiver. There’s another freighter with her.'],
  sight:['Ward','There they are, below the rocks. Two freighters and four fighters. The small returns are turning to face us.'],
  priority:['Ward','Slate, mark my position. Those two cargo crews are witnesses. I need the fighters off their backs.'],
  arriving:['Slate Lead','Four of us on your scope now, Gamma Six. Which one are you after?'],
  alive:['Ward','Soren Ashby. A Lurcher with a pale stripe under the cockpit. I promised the woman who signed this warrant that he’d walk into court.'],
  engage:['Slate Lead','I’ll put that in my log. Slate flight, pick up the fighters. Leave both freighters intact.'],
  secured:['Slate Lead','Cargo captains, keep your drives cold. Leave the seals on the cases. We’ll take your statements separately.'],
  leave:['Ward','Rook, you’re leaving the two cargo crews with the pickets. Turn back on my signal.']
};

function brasswaterPatrol(){return p?.system==='Colorado'&&p.mission?.ashbyRevision>=6}

function fieldTransmission(s,key){
  const calls=s.fieldCalls??={};
  if(calls[key])return;
  calls[key]=true;
  (s.channel??=[]).push(key);
  playFieldChannel(s);
}
function playFieldChannel(s){
  if(!s.channel?.length||radio?.priority>=1&&radio.time>0)return;
  const key=s.channel.shift(),[speaker,line]=brasswaterRadio[key]||huntRadio[key]||ashbyPodRadio[key];
  say(line,speaker,1);radio.fieldKey=key;
  if(key==='charge')s.wardFireAt=s.chaseTime+4;
}
function rememberFieldFlight(s){
  const role=e=>e?.caseWing?'ward':e?.rescuePod?'pod':e?.huntRole;
  const {speed,throttle,cruise,charge,energy,vel}=flight;
  s.helm={speed,throttle,cruise,charge,energy,vel:vel.slice(),mode:flight.autoMode,leader:role(getE(flight.auto)),selected:role(target()),objective:role(obj())};
  s.broadcast=radio?.time>0?radio.fieldKey:null;
}
function resumeFieldFlight(){
  const s=p.mission?.hunt;
  if(!brasswaterPatrol()||(step()?.kind!=='hunt'&&!recoveringAshby())||!s)return;
  const contact=role=>role==='ward'?world.find(e=>e.caseWing&&!e.dead):role==='pod'?world.find(e=>e.rescuePod&&!e.dead):role&&huntShip(role);
  const h=s.helm;
  if(h&&h.vel?.length===3&&h.vel.every(Number.isFinite)){
    const leader=contact(h.leader),selected=contact(h.selected),marked=contact(h.objective);
    // Rebuilding the screen chooses the first surviving picket. Retain
    // the actual case marker independently of the contact being tracked.
    if(s.phase==='screen'&&marked?.huntFoe&&marked.huntRole.startsWith('guard'))objectiveId=marked.id;
    if(leader&&['goto','formation','pursuit'].includes(h.mode)){flight.auto=leader.id;flight.autoMode=h.mode}
    if(selected)focusId=selected.id;
    if(h.mode==='track'&&leader&&selected===leader&&canTrackContact(leader)){
      flight.auto=leader.id;flight.autoMode='track';
    }
    for(const key of ['speed','throttle','charge','energy'])if(Number.isFinite(h[key]))flight[key]=h[key];
    flight.vel=h.vel.slice();flight.cruise=!!h.cruise;
  }
  restoreWardMissile(s);
  const take=brasswaterRadio[s.broadcast]||huntRadio[s.broadcast]||ashbyPodRadio[s.broadcast];
  if(take){say(take[1],take[0],1);if(radio?.line===take[1])radio.fieldKey=s.broadcast}
}

function fieldGuards(){return world.filter(e=>e.huntRole?.startsWith('guard')&&!e.dead)}

function fieldPatrolSlot(i){
  const at=watchSurveyPoint(-29171,49789),axis=V.unit(V.sub(reachConvoyBerth('guard2'),at));
  const side=V.unit(V.cross([0,1,0],axis)),row=[0,1,1,2][i];
  return V.add(at,V.add(V.mul(axis,-row*65),V.mul(side,[0,-68,68,0][i])));
}
function fieldWing(){
  for(const [i,name] of ['Slate Lead','Slate Two','Slate Three','Slate Four'].entries()){
    addHuntShip('navy'+i,name,i===0?6:5,fieldPatrolSlot(i),{
      huntNavy:true,vesselClass:'Border watch',passSlot:i,gunSlots:2,turretSlots:0,fitClass:2
    });
  }
}

function moveFieldPatrol(e,dt){
  const s=p.mission.hunt,slot=e.passSlot;
  if(s.phase==='screen'){
    const foe=huntSupportTarget(e);
    if(s.time>=11&&foe)return false;
    const guards=fieldGuards(),assigned=huntShip('guard'+slot)||guards[0];
    if(assigned){steerPatrol(e,assigned.pos,135,dt);return true}
  }
  if(surveyedPursuit()&&['chase','duel','pod'].includes(s.phase)){
    if(huntSupportTarget(e))return false;
    const leader=huntShip('ashby')||(recoveringAshby()&&obj());
    if(leader){followAshby(e,leader,slot,dt);return true}
  }
  const quarry=slot===0&&huntShip('ashby'),freight=huntShip('freight'+(slot%2));
  const leader=quarry||freight;
  if(leader){
    const aim=mountToWorld([slot%2?72:-72,28,-110-slot*36],leader.pos,V.basis(leader.yaw,leader.pitch),1);
    steerPatrol(e,aim,quarry?430:165,dt);
  }
  return true;
}

function fieldManifests(){
  const s=p.mission.hunt,loaded=s.handedOver||0;
  const source=huntShip('freight0'),receiver=huntShip('freight1');
  if(source)source.cargo=loaded<12?{Artifacts:12-loaded}:{};
  if(receiver)receiver.cargo=loaded?{'Super Alloy':18,Artifacts:loaded}:{'Super Alloy':18};
}
function fieldCranesReady(){
  const a=huntShip('freight0'),b=huntShip('freight1');
  return a&&b&&dist(a.pos,reachConvoyBerth('freight0'))<8&&dist(b.pos,reachConvoyBerth('freight1'))<8;
}
function updateFieldCargo(s,dt){
  if(s.cargoSealed||!fieldCranesReady())return;
  const previous=s.hoistTime||0;
  const end=s.cargoHold?Math.ceil(previous/6)*6:72;
  s.hoistTime=Math.min(previous+dt,end);
  if(s.hoistTime===end)s.cargoSealed=true;
  const count=Math.min(12,Math.floor(s.hoistTime/6));
  if(count!==(s.handedOver||0)){s.handedOver=count;fieldManifests()}
}
function fieldProjector(e){
  const frame=weaponSocketFrame(e.model,2,true,e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale);
  return {base:frame.anchor,axes:frame.basis,pivot:mountToWorld([0,.52,0],frame.anchor,frame.basis,2),tray:mountToWorld([0,1.02,1.55],frame.anchor,frame.basis,2)};
}
function drawFieldCargo(r,ship){
  const s=p.mission.hunt,buyer=huntShip('freight1');
  if(!buyer||dist(ship.pos,buyer.pos)>320)return;
  const heads=[fieldProjector(ship),fieldProjector(buyer)];
  const span=V.unit(V.sub(heads[1].pivot,heads[0].pivot)),active=!s.cargoSealed&&s.hoistTime>0&&fieldCranesReady();
  const phase=s.cargoSealed&&s.handedOver?1:((s.hoistTime||0)%6)/6;
  const travel=clamp((phase-.06)/.88,0,1),pos=V.mix(heads[0].tray,heads[1].tray,smoothStep(travel));
  pos[1]+=Math.sin(travel*Math.PI)*8;
  const axes=lookAt(heads[0].pivot,heads[1].pivot).basis;
  for(const [i,head] of heads.entries()){
    const aim=active?V.unit(V.sub(pos,head.pivot)):V.mul(span,i?-1:1);
    const swivel=equipmentAimBasis(aim,head.axes),lens=mountToWorld([0,0,.55],head.pivot,swivel,2);
    r.mesh('freight-winch-base',()=>Landmarks.freightProjector(false),head.base,2,head.axes);
    r.mesh('freight-winch-head',()=>Landmarks.freightProjector(true),head.pivot,2,swivel);
    if(active&&(i?phase>.44:phase<.56)){
      const strength=i?smoothStep(clamp((phase-.44)/.12,0,1)):1-smoothStep(clamp((phase-.44)/.12,0,1));
      r.glow(lens,'#a8f7eb',1.25*strength);
      for(const side of [-1,1])r.beam(lens,V.add(pos,V.mul(axes[0],side*1.9)),'#6dbcb8',.5*strength);
    }
  }
  r.mesh('brasswater-artifact-case',()=>Landmarks.recoveryCase(0),pos,3.2,axes);
}

function beginFieldBattle(s){
  s.phase='screen';s.time=0;s.navy=true;
  fieldWing();const target=nearest(fieldGuards())||huntShip('freight0');focusId=objectiveId=target.id;
  fieldTransmission(s,'sight');save();
}

function updateBrasswater(s,dt){
  playFieldChannel(s);
  if(s.phase==='signal'||s.phase==='trail'){
    if(!s.waited&&dist(flight.pos,watchPort().pos)>=5000){
      s.waited=true;s.dispatchTime=0;fieldTransmission(s,'locate');
    }
    if(s.waited){
      s.dispatchTime=(s.dispatchTime||0)+dt;
      const key=s.dispatchTime>=26?'dispatch':s.dispatchTime>=17?'wait':s.dispatchTime>=8?'answer':null;
      if(key)fieldTransmission(s,key);
    }
    const lead=huntShip('guard2')||nearest(fieldGuards()),tag=huntShip('freight0');
    if(lead?dist(flight.pos,lead.pos)<=2000:dist(flight.pos,tag.pos)<=2000){beginFieldBattle(s);return true}
    if(s.phase==='signal'&&dist(flight.pos,tag.pos)<=7500){
      s.phase='trail';focusId=objectiveId=tag.id;fieldTransmission(s,'signal');save();
    }
    return true;
  }
  if(s.phase==='screen'||s.cargoHold)updateFieldCargo(s,dt);
  if(s.phase!=='screen')return false;
  const guards=fieldGuards();
  if(!guards.length){
    if(s.channel)s.channel=s.channel.filter(key=>!['priority','arriving','engage','leave'].includes(key));
    s.cargoHold=true;s.phase='chase';s.leg=0;s.chaseTime=0;
    const ashby=launchAshby();focusId=objectiveId=ashby.id;flight.auto=null;
    fieldTransmission(s,'tag');save();return true;
  }
  const next=s.time>=31?'engage':s.time>=21?'alive':s.time>=11?'arriving':s.time>=6?'priority':null;
  if(next)fieldTransmission(s,next);
  if(!s.cargoHold&&s.time>=38&&world.some(e=>e.huntNavy&&!e.dead&&dist(e.pos,trackerFix())<900)){
    s.cargoHold=true;fieldTransmission(s,'secured');save();
  }
  if(s.time>=42&&dist(flight.pos,trackerFix())>5000)fieldTransmission(s,'leave');
  return true;
}
