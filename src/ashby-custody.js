'use strict';

const custodyRadio={
  aboard:['Ward','His beacon is steady in your hold. Set course for the Meridian gate. Kade still wants us at Hearth.'],
  crate:['Soren Ashby','Rook? Don’t put my pod on the hot side of that bulkhead. I hauled rescue boats before I hauled rocks. I know what that knocking is.'],
  cargo:['Elias Rook','I’ve moved relics myself. They go in a crate, you put a blanket over them, and nobody brings a fighter escort.'],
  expedition:['Ward','Last month an Iron Directorate survey crew opened a chamber beyond the settled rim. The pieces they brought out were warm. One started drawing current through its case.'],
  father:['Soren Ashby','My father kept a dead one on the kitchen sill. Used it to prop the window open. These things came to the dock in cold boxes. Nobody would let us lift the lids.'],
  check:['Kade','Gamma Six, I need to hear the custody beacon. Ellis, tell me he made it into the hold this time.'],
  pressure:['Ward','You can hear him yourself. After Bell Crossing I promised the boy’s mother I’d wait for a surrender light. I still have her letter.'],
  witness:['Elias Rook','Ashby’s breathing. I put the pod number in the same log as Fenn’s repair claim. You can have the whole page.'],
  warning:['Kade','Keep that page. A tug pilot heard someone buying your return vector. Bring him straight to me at Hearth. I’ll have a medic at the pad.'],
  hail:['Lane control','Meridian crossing watch to inbound flight. Two hulls and a third life sign. Identify the third pilot.'],
  declare:['Ward','Gamma Six with an independent carrier. The third signal is Soren Ashby, alive in a sealed rescue pod. Read its beacon against our custody docket.'],
  clear:['Lane control','Seal and beacon match. I’ve cleared both ships to cross. Keep the pod aboard.'],
  divert:['Kade','Change of berth, Rook. The prisoner transport never showed at Hearth. My team is on the battleship at Slate Reach. Bring Ashby here.'],
  why:['Ward','She got us onto a Navy deck. I spent three winters flying this lane and they never once let me past the wardroom door.'],
  demand:['Soren Ashby','That pair coming out from below the relay. I know those ships. Don’t open my hatch for them, Rook. They didn’t come all this way to hear me testify.'],
  help:['Ward','Juniper Reach, Gamma Six. We have a live prisoner and fighters on both sides of the lane. Can you put a wing between them and the carrier?'],
  launch:['Slate Lead','Juniper flight control has cleared both sections. Rook, we’re coming off the pads now. Keep your hold shut.'],
  thanks:['Ward','Both sections accounted for. Thank you, Juniper. Rook, take the next lane. The medics are waiting on us.'],
  aftermath:['Elias Rook','Somebody just spent four ships trying to keep one man off a witness stand. Who gets to sit in when he talks?'],
  jurisdiction:['Ward','Kade asked the same question. All she got back was a berth number. There’s the battleship now.'],
  identify:['Lane control','Slate Reach deck control. Approach lights are amber. Send the receiving officer’s name and the seal from your hold.'],
  custody:['Elias Rook','Commander Nami Kade, receiving. The seal is intact. His pressure gauge is dipping. Please have somebody waiting with air.'],
  berth:['Lane control','Medical detail at bay three. The green lights are yours, Rook. Gamma Six is cleared to break formation.'],
  leave:['Ward','I’ve got another convoy calling from Foundry. Give the medic that pressure reading before anybody asks you to sign anything. See you at the bar.']
};
function custodyCall(key){
  const [speaker,line]=custodyRadio[key];say(line,speaker,1);
}
const custodyOutbound=[[0,'aboard'],[10,'crate'],[22,'cargo'],[32,'expedition'],[46,'father'],[61,'check'],[70,'pressure'],[82,'witness'],[93,'warning']];
const custodyGateCalls=[[0,'hail'],[9,'declare'],[21,'clear']];
const custodyBerthCalls=[[0,'identify'],[9,'custody'],[19,'berth'],[28,'leave']];

const prisonerLanes=['gate:Colorado → Fort Bush','Fort Bush → Battleship Platte'];
function custodyState(){
  return p.mission.transport??={phase:'return',time:0,heard:0,gateTime:0,gateHeard:0,leg:0,ships:{},down:[]};
}
function transmitNext(calls,s,index,time){
  const next=calls[s[index]];
  if(!next||time<next[0])return false;
  custodyCall(next[1]);s[index]++;save();return true;
}
function updateCustodyCrossing(dt){
  if(homeboundState()){updateHomewardRadio(dt);return}
  const s=custodyState(),gate=obj();
  if(!ashbyCrossing(gate)||transit)return;
  s.time+=dt;
  const delay=p.mission.slateReleased?18:0;
  if(delay&&s.time<delay){
    const index=s.releaseHeard||0;
    if(index<2&&s.time>=index*9){
      const [speaker,line]=ashbyPodRadio[index?'copy':'relieve'];say(line,speaker,1);s.releaseHeard=index+1;save();
    }
    return;
  }
  transmitNext(custodyOutbound,s,'heard',s.time-delay);
  if(s.heard<custodyOutbound.length||s.time-delay<103||dist(gate.pos,flight.pos)>1250)return;
  s.gateTime+=dt;
  transmitNext(custodyGateCalls,s,'gateHeard',s.gateTime);
  if(s.gateTime>=28&&flight.gateQueued&&dist(gate.pos,flight.pos)<=fieldRange(gate)){
    flight.gateQueued=false;transitStart(gate);
  }
}
function custodyLane(index,leg){
  return world.find(e=>e.laneForward&&e.laneRoute===prisonerLanes[index]&&e.laneLeg===leg);
}
function receivingShip(){return world.find(e=>e.name==='Battleship Platte')}
function custodyFort(){return world.find(e=>e.name==='Fort Bush')}
function custodyShip(role){return world.find(e=>e.custodyRole===role&&!e.dead)}
function snapshotCustody(){
  const s=p.mission?.transport;if(!['contact','ambush'].includes(s?.phase)||p.system!=='New York')return;
  for(const e of world)if(e.custodyRole&&!e.dead){
    s.ships[e.custodyRole]={pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll,
      health:e.health,shield:e.shield,fire:e.fire,pass:e.pass,launchTime:e.launchTime};
  }
}
function custodyCombatant(role,name,model,pos,slot,friendly=false){
  const s=custodyState();if(s.down.includes(role))return null;
  const live=custodyShip(role);if(live)return live;
  const hull=hullForModel(model),factor=prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1;
  return add(friendly?'traffic':'enemy',name,pos,{mission:true,custodyRole:role,custodyAlly:friendly,
    passSlot:slot,fire:2+slot*.65,gunIndex:0,r:8,scale:3,model,t0:slot*1.4,
    health:hull.hull*factor,maxHealth:hull.hull*factor,shield:hull.shield*factor,launchTime:friendly?0:undefined,...s.ships[role]});
}
function launchCustodySection(section){
  const port=custodyFort();
  for(let i=0;i<2;i++){
    const slot=section*2+i,role='wing'+slot;
    const craft=custodyCombatant(role,['Slate Lead','Slate Two','Birch Lead','Birch Two'][slot],slot%2?5:6,
      V.add(port.pos,[(i?1:-1)*18,port.r+12+section*6,12+i*22]),slot,true);
    if(craft)craft.vesselClass='Juniper patrol';
  }
}
function assembleCustodyAmbush(){
  const s=custodyState(),at=custodyFort().pos;
  const lane=custodyLane(0,0),axis=V.unit(V.sub(lane.pos,at)),side=V.unit(V.cross([0,1,0],axis));
  const hostiles=[];
  for(let i=0;i<4;i++){
    const offset=V.add(V.mul(side,(i%2?1:-1)*(390+80*Math.floor(i/2))),V.add(V.mul(axis,180+i*70),[0,(i%2?1:-1)*96,0]));
    const spawn=surveyedCustody()?juniperRetrievalSlot(i):V.add(at,offset);
    const e=custodyCombatant('pursuer'+i,'Prisoner retrieval '+['One','Two','Three','Four'][i],i===2?28:27,spawn,i);
    if(e)hostiles.push(e);
  }
  if(surveyedCustody()){for(let i=0;i<(s.patrolCount||0);i++)placeJuniperPatrol(i)}
  else for(let section=0;section<(s.sections||0);section++)launchCustodySection(section);
  if(surveyedCustody()&&s.phase==='ambush')return juniperCoverTarget(hostiles)||nearest(hostiles)||custodyFort();
  return nearest(hostiles)||custodyFort();
}
function custodyOpponent(e){
  if(!e.custodyAlly)return null;
  return world.filter(q=>q.custodyRole&&!q.custodyAlly&&!q.dead).sort((a,b)=>dist(e.pos,a.pos)-dist(e.pos,b.pos))[0]||null;
}
function returnCustodyPatrol(e){
  if(!e)return;
  e.mission=false;e.faction='Liberty Police, Inc.';e.routeDestination=custodyFort().id;
  delete e.custodyRole;delete e.custodyAlly;
}
function moveCustodyWing(e,dt){
  if(!e.custodyAlly||e.launchTime>=3)return false;
  e.launchTime+=dt;
  const side=e.passSlot%2?1:-1,port=custodyFort();
  if(surveyedCustody()){
    const b=berthFrame(port);steerPatrol(e,mountToWorld([side*(30+e.passSlot*14),45,340],b.exit,b.basis,1),115,dt);return true;
  }
  steerPatrol(e,V.add(port.pos,[side*(95+e.passSlot*24),port.r+135,150]),90,dt);
  return true;
}
function custodyLoss(e){
  if(!e.custodyRole)return false;
  const s=custodyState();s.down.push(e.custodyRole);delete s.ships[e.custodyRole];
  if(e.id===objectiveId){
    const hostiles=world.filter(q=>q.custodyRole&&!q.custodyAlly&&!q.dead);
    const next=surveyedCustody()&&juniperCoverTarget(hostiles)||nearest(hostiles);
    objectiveId=next?.id||custodyFort().id;if(focusId===e.id)focusId=objectiveId;
  }
  save();return true;
}
function custodyRouteTarget(){
  const s=custodyState();
  if(s.phase==='return'){s.phase='inbound';s.time=0;s.heard=0;s.leg=0}
  if(s.phase==='inbound'&&homeboundTarget())return homeboundTarget();
  if(s.phase==='ambush'||s.phase==='contact')return assembleCustodyAmbush();
  const index=custodyCorridor(s);if(surveyedCustody()&&index!==null)return escortLaneGoal(s,index);
  if(s.phase==='inbound')return custodyLane(0,s.leg)||custodyFort();
  if(s.phase==='outbound')return custodyLane(1,s.leg)||receivingShip();
  return receivingShip();
}
function exitCustodyLane(entry){
  if(step()?.kind!=='custody'||p.system!=='New York')return false;
  const s=custodyState(),index=s.phase==='inbound'?0:s.phase==='outbound'?1:-1;
  if(index<0)return false;
  if(surveyedCustody())return completeCustodyLane(entry,s,index);
  if(entry!==custodyLane(index,s.leg))return false;
  s.leg++;const next=custodyRouteTarget();focusId=objectiveId=next.id;
  flight.localCourse=null;save();return true;
}
function updateCustodyEscort(dt){
  const s=custodyState();s.time+=dt;
  const survey=surveyedCustody(),index=custodyCorridor(s);
  if(survey&&index!==null)trackCustodyLane(s,index);
  if(survey)playJuniperChannel(s);
  if(survey&&s.patrolCount===1&&s.scrambleAt!=null&&s.time>=s.scrambleAt){
    s.patrolCount=5;
    for(let i=1;i<5;i++){
      placeJuniperPatrol(i);
      if(s.phase!=='ambush')returnCustodyPatrol(custodyShip('wing'+i));
    }
    save();
  }
  if(s.phase==='inbound'){
    if(homeboundState()){
      updateHomewardRadio(dt);if(!homeboundState().spoken.includes('why'))return;
    }else transmitNext([[0,'divert'],[10,'why']],s,'heard',s.time);
    if(survey){
      if(!s.leg||s.wardExit!==0)return;
      s.phase='contact';s.time=0;assembleCustodyAmbush();save();return;
    }
    if(s.time<19||transit||dist(flight.pos,custodyFort().pos)>760)return;
    s.phase='ambush';s.time=0;s.heard=0;s.sections=0;
    const first=assembleCustodyAmbush();flight.auto=null;flight.localCourse=null;focusId=objectiveId=first.id;
    custodyCall('demand');save();return;
  }
  if(s.phase==='contact'){
    if(s.time<5)return;
    s.phase='ambush';s.time=0;s.heard=0;s.patrolCount=1;placeJuniperPatrol(0);
    markReturnTarget(assembleCustodyAmbush());queueJuniperCalls(s,'demand','help','answer','launch');playJuniperChannel(s);rememberJuniperFight();save();return;
  }
  if(s.phase==='ambush'){
    if(survey)rememberJuniperFight();
    else{
      transmitNext([[9,'help'],[18,'launch']],s,'heard',s.time);
      if(s.sections<2&&s.time>=19+s.sections*5){launchCustodySection(s.sections++);save()}
      if(s.sections!==2)return;
    }
    if(world.some(e=>e.custodyRole&&!e.custodyAlly&&!e.dead)){
      if(survey)lostJuniperEscort();
      return;
    }
    for(const e of world.filter(q=>q.custodyAlly&&!q.dead))returnCustodyPatrol(e);
    if(survey){
      const ward=homeboundWing();
      if(ward)ward.health=Math.min(ward.maxHealth,ward.health+.75*ward.maxHealth);
      if(s.scrambleAt!=null)s.scrambleAt-=s.time;
      delete p.mission.juniperCheckpoint;
    }
    s.phase='outbound';s.time=0;s.heard=0;s.leg=0;
    const lane=custodyRouteTarget();focusId=objectiveId=lane.id;flight.auto=null;
    if(survey){
      const h=homeboundState(),unsaid=[...(h?.checkIn?custodyCheck:[]),...relicConversation].filter(key=>!h?.spoken.includes(key));
      queueJuniperCalls(s,'thanks',...unsaid,'aftermath');
    }else custodyCall('thanks');
    log('Juniper Reach · prisoner rescue attempt repelled. Seal intact.');save();return;
  }
  if(s.phase==='outbound'){
    if(survey){
      if(s.boarded){
        queueJuniperCalls(s,'range','family','copy');
        if(dist(flight.pos,escortLaneExit(1).pos)<12000)queueJuniperCalls(s,'jurisdiction');
      }
      return;
    }
    transmitNext([[10,'aftermath'],[19,'jurisdiction']],s,'heard',s.time);
    if(s.time<27||transit||dist(flight.pos,receivingShip().pos)>1150)return;
    s.phase='identify';s.time=0;s.heard=0;focusId=objectiveId=receivingShip().id;save();
  }
  if(s.phase==='identify'){
    if(survey){
      queueJuniperCalls(s,'identify','custody','berth','credit','dispatch','leave');
      if(!s.reports.includes('berth'))return;
    }else{
      transmitNext(custodyBerthCalls,s,'heard',s.time);
      if(s.heard<4)return;
    }
    if(survey)p.mission.slateDispatch=true;else relieveSlateEscort();
    log('Slate Reach Command · bay three assigned for prisoner transfer.');
    const queued=flight.berthQueued;flight.berthQueued=false;progressStage();
    if(queued)resumeCustodyDocking();
  }
}
function resumeCustodyDocking(){
  const berth=receivingShip();if(dist(flight.pos,berth.pos)<=fieldRange(berth))interact(berth);
  else maneuver('dock',berth);
}
function holdCustodyBerth(port){
  if(step()?.kind!=='custody'||port!==receivingShip())return false;
  const s=custodyState();
  if(surveyedCustody()&&s.phase==='outbound'){
    markReturnTarget(escortLaneGoal(s,1));notify('Slate Reach · take the marked naval lane for prisoner clearance');return true;
  }
  if(s.phase==='identify'||s.phase==='outbound'&&dist(flight.pos,port.pos)<fieldRange(port)){
    flight.berthQueued=true;flight.auto=null;flight.cruise=false;flight.charge=0;flight.throttle=0;
    notify('Receiving deck · hold for prisoner identification');return true;
  }
  if(s.phase==='inbound'||s.phase==='contact'||s.phase==='ambush'){notify('Receiving deck · escort the prisoner through Juniper Reach');return true}
  return false;
}
function custodyOrders(){
  const s=custodyState();
  if(homeboundState()&&(step()?.custodyCrossing||s.phase==='inbound')){const orders=homeboundOrders();if(orders)return orders}
  if(step()?.custodyCrossing)return ['Carry Ashby to the Meridian gate.',s.gateHeard?'Hold for beacon verification and priority clearance.':'Keep the pod aboard. Ward and Kade are on the custody channel.'];
  if(surveyedCustody()){
    if(s.phase==='contact')return ['Keep Ward in sight.','Unidentified ships are approaching the Juniper exit.'];
    if(s.phase==='ambush'){
      const cover=juniperCoverReading(),hull=cover?'Ward hull '+cover.hull+'% · ':'';
      return ['Repel the prisoner rescue attempt.',hull+(cover?.pursuer?cover.pursuer.name+' is pursuing Ward.':'Clear the remaining ships at Juniper.')];
    }
    const index=custodyCorridor(s);
    if(index!==null)return [index?'Take the naval lane to Slate Reach Command.':'Take the Juniper trade lane with Ward.',
      s.leg?'Rendezvous at the exit.':s.rejoin?'Marked relay · Objective (N) → Dock (F3) to rejoin':index?'Objective (N) → Dock (F3) · Ten rings to the ship':'Objective (N) → Dock (F3) · Five rings to Juniper'];
  }
  return {inbound:['Meet the patrol at Juniper Reach.','Dock with the marked lane ring or fly directly to the relay.'],
    ambush:['Repel the prisoner rescue attempt.','Protect your ship and the live pod. Juniper patrol is scrambling.'],
    outbound:['Bring Ashby to Slate Reach Command.','Take the marked naval lane. The medic is waiting aboard the battleship.'],
    identify:['Identify the prisoner at bay three.','Hold position for deck clearance. Ward will break formation.']}[s.phase];
}

function custodyDeckPose(seconds){
  const travel=smoothStep(clamp((seconds-1.25)/12.5,0,1));
  return {z:-2.7+travel*13,walk:travel*13};
}
// Walk distance drives the gait so the supporting boot stays planted as the
// cart speeds up or slows down. Both limbs can resume from the saved deck time.
function custodyFoot(walk,offset,distance=13){
  const stride=1.3,cycle=(walk+offset)/stride,index=Math.floor(cycle),phase=cycle-index;
  const contact=(index+.25)*stride-offset,swing=clamp((phase-.5)*2,0,1);
  const from=clamp(contact,0,distance),to=clamp(contact+stride,0,distance);
  return {reach:from+(to-from)*smoothStep(swing)-walk,lift:smoothStep(clamp(Math.min(walk,distance-walk)/.36,0,1))*Math.min(1,(to-from)/stride)*.13*Math.sin(Math.PI*swing)**2};
}
function deckJointAngles(height,reach,length,forward){
  const axis=Math.atan2(reach,height),bend=forward*Math.acos(clamp(Math.hypot(height,reach)/(2*length),0,1));
  return [axis+bend,axis-bend];
}
function custodyPressureCheck(seconds){
  const ease=(start,end)=>smoothStep(clamp((seconds-start)/(end-start),0,1));
  const reach=ease(11.1,12.2)*(1-ease(15.2,16.2)),turn=ease(12.35,14.65)*Math.PI/3;
  const valve=[.20,1.32,-1.48],dial=[.080,1.49,-1.462];
  const grip=V.add(valve,[.065*Math.cos(turn),.065*Math.sin(turn),0]);
  return {reach,turn,valve,dial,grip,pressure:ease(12.65,15.05)};
}
const custodyWheelSockets=[[-.89,-1.08],[-.89,1.08],[.89,-1.08],[.89,1.08]];
const custodyFormation=[
  {role:'medic',x:0,z:-2.066,offset:0},
  {role:'port watch',x:-1.65,z:.68,offset:.24},
  {role:'guard',x:1.65,z:.98,offset:.46}
];
// Light reaching the floor, sampled in deck metres by both renderers. Cache
// the parked ship and only repaint the travelling shadows when the cart moves.
let custodyFloorLight=null;
// Project the virtual images of the fixed work lamps onto the worn deck.
// The long axis of each reflection points back to the viewer at grazing angles.
function custodyLampFloor(map,eye){
 reflectDeckLamps(map,eye,[[-3.68,3.25,18.28],[3.68,3.25,18.28],[-14.79,2,11.35],[-14.79,2,15.65],[0,4.73,18.50,1.45]]);
}
function reflectDeckLamps(map,eye,lamps,planeY=-.01){
 if(map.lampEye?.every((v,i)=>Math.abs(v-eye[i])<.015))return;
 const {w,h,density,x0,z0}=map;
 const light=map.lamps??=new Uint8Array(w*h);
 light.fill(0);map.lampEye=eye.slice();map.revision++;
 for(const [x,y,z,radius=.29] of lamps){
  const height=eye[1]-planeY,lampHeight=y-planeY,part=height/(height+lampHeight);
  const dx=x-eye[0],dz=z-eye[2],range=Math.hypot(dx,dz)||1;
  const cx=eye[0]+dx*part,cz=eye[2]+dz*part,ax=dx/range,az=dz/range;
  const width=radius*part+.13+range*.012;
  const length=width+.045*range+.23*range/(height+lampHeight);
  const ix=Math.min(w-1,Math.ceil((cx+length-x0)*density)),iz=Math.min(h-1,Math.ceil((cz+length-z0)*density));
  for(let j=Math.max(0,Math.floor((cz-length-z0)*density));j<=iz;j++){
   const pz=z0+(j+.5)/density-cz;
   for(let i=Math.max(0,Math.floor((cx-length-x0)*density));i<=ix;i++){
    const px=x0+(i+.5)/density-cx;
    const radius=((px*ax+pz*az)/length)**2+((px*az-pz*ax)/width)**2;
    if(radius<1){
     const at=j*w+i;
     light[at]=Math.min(255,light[at]+Math.round(230*(1-radius)**2/(1+7*radius)));
    }
   }
  }
 }
}
function shadeDeckFootprint(map,pixels,x,z,rx,rz,opacity){
  const {w,h,x0,z0,density}=map;
  const cx=(x-x0)*density-.5,cz=(z-z0)*density-.5,dx=rx*density,dz=rz*density;
  const left=Math.max(0,Math.ceil(cx-dx)),right=Math.min(w-1,Math.floor(cx+dx));
  for(let j=Math.max(0,Math.ceil(cz-dz));j<=Math.min(h-1,Math.floor(cz+dz));j++){
   const row=1-((j-cz)/dz)**2;
   for(let i=left;i<=right;i++){
    const weight=row-((i-cx)/dx)**2;if(weight<=0)continue;
    const at=j*w+i;pixels[at]=Math.round(pixels[at]*(1-opacity*weight*weight));
   }
  }
 }
function custodyDeckLight(z,walk,eye){
 const hull=shipMesh(ship().model),w=256,h=384,density=12,x0=-16,z0=-12;
 if(!custodyFloorLight)custodyFloorLight={w,h,density,x0,z0,base:new Uint8Array(w*h),pixels:new Uint8Array(w*h),revision:0};
 const map=custodyFloorLight;
 const shade=(...args)=>shadeDeckFootprint(map,...args);
 if(map.hull!==hull){
  map.base.fill(255);map.hull=hull;map.z=NaN;
  const [px,,pz]=Landmarks.custodyPad;
  const sections=hullWireSections(hull).map(ring=>{
   const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[2]);
   return {left:Math.min(...xs)*2.25,right:Math.max(...xs)*2.25,z:zs.reduce((a,b)=>a+b)/zs.length*2.25};
  });
  for(const [i,section] of sections.entries()){
   const {left,right,z}=section,behind=sections[Math.max(0,i-1)].z,ahead=sections[Math.min(sections.length-1,i+1)].z;
   shade(map.base,px+(left+right)/2+.48,pz+z+.55,(right-left)/2+1.15,(ahead-behind)/2+1.45,.37);
  }
  shade(map.base,-5.15,13.4,1.00,1.54,.53);
  for(const z of [6.5,7.98,9.46])shade(map.base,-13.46,z+.14,1.46,1.17,.45);
  for(const [x,,z] of parkedGearSockets(hull))shade(map.base,px+x*1.08,pz+z*1.035,.51,.76,.61);
 }
 if(eye)custodyLampFloor(map,eye);
 if(Math.abs(map.z-z)<.012)return map;
 map.z=z;map.pixels.set(map.base);
 const floor=map.pixels;
 shade(floor,.24,z+.28,1.62,2.34,.52);
 for(const [x,dz] of custodyWheelSockets)shade(floor,x,z+dz,.24,.37,.66);
 for(const actor of custodyFormation){
  shade(floor,actor.x+.19,z+actor.z+.24,.57,.91,.37);
  for(const side of [-1,1]){
   const f=custodyFoot(walk,actor.offset+(side<0?.65:0));
   shade(floor,actor.x+side*.108,z+actor.z+f.reach+.07,.14+f.lift*.52,.28+f.lift*.32,.64-f.lift*2);
  }
 }
 map.revision++;return map;
}
function custodyAttention(role,time,cart,check){
  const fromCart=point=>V.add(cart,point);
  const facing=actor=>fromCart([actor.x,1.58,actor.z]);
  const [medic,port,guard]=custodyFormation;
  const beat=(a,b,c,d)=>smoothStep(clamp((time-a)/(b-a),0,1))*(1-smoothStep(clamp((time-c)/(d-c),0,1)));
  // The port escort initiates the glance. The guard returns it, then watches
  // the receiving lane while the medic reads the pressure and releases the rim.
  if(role==='medic')return [
    [fromCart([0,1.63,-.5]),beat(.4,1.3,3,4.3)],
    [facing(port),beat(3.8,4.7,5.5,6.6)],
    [fromCart(check.valve),beat(10,10.92,12.5,14.05)],
    [fromCart(check.dial),beat(12.5,14.05,15.9,16.95)],
    [facing(guard),beat(16.15,17.45,17.85,19)]
  ];
  if(role==='port watch')return [[facing(guard),beat(3.7,4.7,6.3,7.5)],[facing(medic),beat(10.5,12.1,15.3,16.35)]];
  return [[facing(port),beat(4.65,5.65,6.7,7.75)],[facing(medic),beat(14.8,16.1,17.5,18.5)]];
}
// Swing a bone from its parent frame through the shortest rotation. Using a
// fixed world axis to set roll can turn the sleeve inside out at a straight reach.
function swingDeckBone(parent,up){
  const right=V.sub(parent[0],V.mul(V.add(parent[1],up),
    V.dot(parent[0],up)/Math.max(.00001,1+V.dot(parent[1],up))));
  return [right,up,V.unit(V.cross(right,up))];
}
function deckCounterRotation(localAxes){
  const [right,up,forward]=localAxes,w=Math.sqrt(1+right[0]+up[1]+forward[2])*.5;
  return [(forward[1]-up[2])/(4*w),(right[2]-forward[0])/(4*w),(up[0]-right[1])/(4*w),w];
}
function sleeveMaterial(axes,body){
  return {mode:24,shoulder:deckCounterRotation(axes.map(axis=>body.map(parent=>V.dot(axis,parent))))};
}
// Segment lengths in metres follow the CC0 MakeHuman game rig. Segment
// origins share a knuckle so opening a glove preserves the finger lengths.
const valveFingers=[[.0258,.0231,.0270],[.0338,.0276,.0270],
  [.0297,.0248,.0267],[.0213,.0156,.0199],[.0309,.0362,.0280]];
function renderValveGlove(arm,axes,time,rail,hold=0){
  const ease=(a,b)=>smoothStep(clamp((time-a)/(b-a),0,1));
  const open=ease(10.97,11.23)*(1-ease(12.04,12.32))+
    ease(15.14,15.48)*(1-ease(15.96,16.25));
  const curl=1-open,rubber=hold>0&&Landmarks.custodyCart().grip.radius;
  for(let digit=0;digit<valveFingers.length;digit++){
    const thumb=digit===4,width=thumb?.012:.0094-digit*.00062;
    let knuckle=thumb?[-.028,-.265,.013]:[(digit-1.5)*.017,-.293,.026];
    // The index is on the thumb side. The little finger closes more
    // than the index and the thumb crosses the opposing side of the rim.
    const flex=thumb?[.18+.42*curl,.14+.73*curl,.20+.55*curl]:
      [-.11+.72*curl,.10+(1.15+.052*digit)*curl,.09+.80*curl];
    const spread=thumb?-1.04+.60*curl:(digit-1.5)*(.026+.065*open);
    const plane=thumb?V.basis(-1.05+.35*curl,0,spread):V.basis(0,0,spread);
    let bend=0;
    for(const [j,len] of valveFingers[digit].entries()){
      bend+=flex[j];
      let joint=V.basis(0,-bend).map(v=>worldWeaponAxis(v,plane));
      const r=width*(1-.105*j);
      // The brake grip is much thicker than the valve rim. Bend the
      // finger along the grip, keeping its phalanges at their rest lengths.
      // The thumb closes in the opposite direction on the near side.
      if(hold>0){
        const q=V.sub(mountToWorld(knuckle,arm,axes,1),rail),d=Math.hypot(q[1],q[2]);
        const radius=rubber+r+(j===0?.017:.0016);
        const arc=Math.acos(clamp((d*d+radius*radius-len*len)/(2*d*radius),-1,1));
        const a=Math.atan2(q[2],q[1])+(thumb?-arc:arc);
        const up=V.unit([0,q[1]-radius*Math.cos(a),q[2]-radius*Math.sin(a)]);
        const local=axes.map(axis=>V.dot(up,axis));
        joint=swingDeckBone(joint,V.unit(V.mix(joint[1],local,hold)));
      }
      const worldAxes=joint.map(v=>worldWeaponAxis(v,axes));
      renderer.mesh('custody-glove-knuckle',Landmarks.deckFingerSegment,
        mountToWorld(knuckle,arm,axes,1),[r,len,r],worldAxes,24,'#ffffff','art/deck-workwear.webp');
      knuckle=V.sub(knuckle,V.mul(joint[1],len));
    }
  }
}
function renderDeckCrew(actor,cart,walk,time,check){
 // The old rig is available only to offline fitting tools.
 if(renderer.presentingStory)return;
  const {role,x,offset}=actor,z=cart[2]+actor.z,pushing=role==='medic';
  const r=renderer,medic=role==='medic',phase=(walk+offset)*Math.PI*2/1.3;
  const gait=Math.min(1,walk/.45,(13-walk)/.45),bob=.015*Math.cos(phase*2);
  const weight=Math.sin(phase)*gait,lateral=weight*(pushing?.025:.044);
  const targets=custodyAttention(role,time,cart,check);
  let yaw=0;
  for(const [at,amount] of targets)yaw+=clamp(Math.atan2(at[0]-x,at[2]-z),-1.38,1.38)*amount;
  // Roll the working shoulder up and forward to carry the sleeve over the
  // relocated push bar as the wrist takes the rim of the pressure wheel.
  const reach=medic?check.reach:0;
  const body=V.basis(weight*.046+yaw*(pushing?.12:.24)-reach*.085,
    (pushing?-.16:-.025)-reach*.008,-weight*.028+reach*.133);
  const feet=[custodyFoot(walk,offset+.65),custodyFoot(walk,offset)];
  // At mid-stance a planted leg almost straightens; the pelvis descends as the feet separate.
  const hipY=cart[1]+Math.min(.924+bob,...feet.map(f=>.13+f.lift+Math.sqrt(Math.max(0,.80**2-f.reach**2-lateral**2))));
  const waist=[x+lateral,hipY+.033,z];
  const origin=V.sub(waist,V.mul(body[1],.88));
  const meshLimb=(part,at,axes,side)=>{
    const handedness=side??1;
    const sleeve=part==='sleeve';
    r.mesh('custody-'+part+'-'+role+handedness,()=>Landmarks.deckLimb(part,medic,handedness),at,1,axes,sleeve?sleeveMaterial(axes,body):24,'#ffffff',sleeve?'art/deck-uniforms.webp':'art/deck-workwear.webp');
  };
  const limb=(part,at,angle,side)=>meshLimb(part,at,V.basis(0,angle),side);
  r.mesh('custody-uniform-'+role,()=>Landmarks.deckUniform(role),origin,1,body,24,'#ffffff','art/deck-uniforms.webp');
  const neck=mountToWorld([0,1.392,0],origin,body,1),eye=mountToWorld([0,.143,.07],neck,body,1);
  const restPitch=pushing?-.16:-.025;
  let pitch=restPitch,eyeYaw=0;
  for(const [at,amount] of targets){
    const [dx,dy,dz]=V.sub(at,eye);
    pitch+=(Math.atan2(dy,Math.hypot(dx,dz))-restPitch)*amount;
    eyeYaw+=clamp(Math.atan2(dx,dz),-1.38,1.38)*amount;
  }
  const sight=V.basis(eyeYaw,pitch)[2],local=body.map(axis=>V.dot(sight,axis));
  // During a near task the eyes can finish the glance between adjacent fittings.
  // Keep the nose directed into the work area as the gaze transfers to the dial.
  const headShare=1-reach*.39;
  const neckYaw=clamp(Math.atan2(local[0],local[2])*headShare,-1.14,1.14);
  const nod=role==='guard'&&time>5.65&&time<6.3?.095*Math.sin(Math.PI*(time-5.65)/.65)**2:0;
  const neckPitch=clamp(Math.asin(clamp(local[1],-1,1))*(1-reach*.14)-nod,-.68,.42);
  const localHead=V.basis(neckYaw,neckPitch,weight*.014);
  const axes=localHead.map(axis=>worldWeaponAxis(axis,body));
  // The neck base follows the jacket. Undo the head's rotation there,
  // with progressively less correction up the cervical spine.
  const neckSkin=deckCounterRotation(localHead);
  // The pupils acquire the instrument before the head settles toward it.
  // Preserve the residual glance that the neck's share of the turn leaves.
  let glance=body[2];
  for(const [at,amount] of custodyAttention(role,time+(medic?.19:.14),cart,check)){
    glance=V.mix(glance,V.unit(V.sub(at,eye)),amount);
  }
  glance=V.unit(glance);
  const eyes=[clamp(Math.atan2(V.dot(glance,axes[0]),V.dot(glance,axes[2]))/.48,-1,1)*.009,
    -clamp(Math.asin(clamp(V.dot(glance,axes[1]),-1,1))/.36,-1,1)*.007];
  r.mesh('custody-head-'+role,()=>Landmarks.deckHead(role),neck,1,axes,{mode:24,neck:neckSkin,eyes},'#ffffff','art/deck-heads.webp');
  if(medic)for(const side of [-1,1]){
    const lock=Landmarks.deckTempleHair(side),root=mountToWorld(lock.root,neck,axes,1);
    const sway=.066*gait*Math.sin(phase-.85+side*.25);
    const looseAxes=V.basis(-neckYaw*.08,sway-neckPitch*.11,side*.028+weight*.035).map(v=>worldWeaponAxis(v,axes));
    r.mesh('custody-loose-hair-'+side,()=>lock,root,1,looseAxes,24,'#ffffff','art/deck-heads.webp');
  }
  const bar=pushing&&Landmarks.custodyCart().grip;
  for(const side of [-1,1]){
    const foot=feet[side<0?0:1],hip=[x+side*.108+lateral,hipY,z];
    const ankle=[x+side*.108,cart[1]+.13+foot.lift,z+foot.reach],height=hipY-ankle[1];
    const tilt=V.basis(0,0,-Math.atan2(lateral,height));
    const [thigh,shin]=deckJointAngles(Math.hypot(height,lateral),foot.reach,.405,1);
    const legAxes=angle=>V.basis(0,angle).map(axis=>worldWeaponAxis(axis,tilt));
    const upper=legAxes(thigh),knee=mountToWorld([0,-.405,0],hip,upper,1);
    meshLimb('thigh',hip,upper,side);meshLimb('shin',knee,legAxes(shin),side);limb('boot',ankle,0);
    // The medic's hands track the trolley crossbar throughout the walk.
    const arm=mountToWorld([side*.211,1.319,0],origin,body,1);
    // The fixed left glove and articulated right glove have different
    // offsets from the palm centre to their padded fingertips.
    const rail=pushing&&V.add(cart,[side*bar.x,bar.y,bar.z]);
    let hand=pushing?V.add(rail,[0,side<0?.045:.063,-.056]):[x+side*.231,arm[1]-.54,z-foot.reach*.62+.08];
    if(pushing&&side>0){
      hand=V.mix(hand,V.add(cart,check.grip),check.reach);
      // Clear the projecting gauge housing as the glove moves between the
      // lower push bar and the rim. Both endpoints stay fixed to the hardware.
      const release=Math.sin(Math.PI*check.reach);
      hand[2]-=.10*release;
      hand[1]+=.051*release;
    }
    const axis=V.unit(V.sub(hand,arm)),length=Math.min(.59,dist(hand,arm));
    // Keep the point of the elbow low and clear of the ribs. Bending away
    // from the hand along its travel axis made the elbow flip up past the face.
    const pole=worldWeaponAxis(pushing&&side>0?V.mix([.33,-.78,-.52],[.09,-1,0],reach):[side*.33,-.78,-.52],body);
    const bend=V.unit(V.sub(pole,V.mul(axis,V.dot(pole,axis))));
    const elbow=V.add(V.add(arm,V.mul(axis,length/2)),V.mul(bend,Math.sqrt(Math.max(0,.295**2-(length/2)**2))));
    const humerus=swingDeckBone(body,V.unit(V.sub(arm,elbow)));
    const forearm=swingDeckBone(humerus,V.unit(V.sub(elbow,hand)));
    if(pushing){
      const alignment=side<0?1:1-check.reach;
      const level=V.unit(V.cross([1,0,0],forearm[1]));
      forearm[2]=V.unit(V.mix(forearm[2],level,alignment));
      forearm[0]=V.cross(forearm[1],forearm[2]);
    }
    if(pushing&&side>0){
      // The wrist follows the wheel around its spindle. The rest of the turn
      // comes from the hand travelling on the rim and flexion at the elbow.
      const twist=-check.turn*reach*forearm[1][2];
      const c=Math.cos(twist),s=Math.sin(twist),[right,,forward]=forearm;
      forearm[0]=V.add(V.mul(right,c),V.mul(forward,s));
      forearm[2]=V.sub(V.mul(forward,c),V.mul(right,s));
    }
    meshLimb('sleeve',arm,humerus,side);
    meshLimb('forearm',elbow,forearm,side);
    if(pushing&&side>0)renderValveGlove(elbow,forearm,time,rail,1-smoothStep(clamp((reach-.13)/.25,0,1)));
  }
}
function drawCustodyGear(pos,basis,extension){
  if(extension<=0)return;
  const model=ship().model,height=Landmarks.custodyPad[1],sockets=parkedGearSockets(shipMesh(model));
  const reach=.18+.82*extension;
  for(const [i,socket] of sockets.entries()){
    // Retract each strut about its own bearing on the underside of the hull.
    const y=socket[1]-(socket[1]+height)*reach;
    renderer.mesh('receiving strut '+model+' '+i,()=>Landmarks.parkedUndercarriage([socket],height),
      V.add(pos,V.mul(basis[1],y)),[1,reach,1],basis);
  }
}
function drawTransferCart(r,pos,basis,scale,travel){
  r.mesh('custody-cart',Landmarks.custodyCart,pos,scale,basis);
  const wheelAxes=V.basis(0,-travel/(.23*scale)).map(v=>mountToWorld(v,[0,0,0],basis,1));
  for(const [x,z] of custodyWheelSockets){
    const hub=mountToWorld([x,.23,z],pos,basis,scale);
    r.mesh('custody-wheel',Landmarks.custodyWheel,hub,scale,wheelAxes);
  }
}
// The dial's original pressure markings lie above the enamel. Keep the
// printed scale and bezel in the plane of the dial, under the raised needle.
function custodyMeterFace(){
  const m=Landmarks.pressureDial(),ink=[.12,.16,.18],brass=[.69,.54,.32];
  const arc=(a,r)=>[r*Math.cos(a),r*Math.sin(a)];
  // All face dimensions here are in millimetres. Outward is local -Z.
  function mark(points,color,z=2.25,normal=[0,0,-1]){
    for(const i of [0,1,2,2,3,0]){
      const [x,y,depth=z]=points[i];
      m.p.push(x/1000,y/1000,-depth/1000);m.n.push(...normal);m.c.push(...color);m.e.push(0);
    }
  }
  function band(r,s,from,to,color,z=2.25){
    const n=Math.ceil((to-from)*20);
    for(let i=0;i<n;i++){
      const a=from+(to-from)*i/n,b=from+(to-from)*(i+1)/n;
      mark([arc(a,r),arc(b,r),arc(b,s),arc(a,s)],color,z);
    }
  }
  band(72,75,0,2*Math.PI,ink);
  band(76,79,0,2*Math.PI,brass);
  band(68,71,.28,.825,[.77,.18,.10]);
  band(68,71,.825,2.23,brass);
  band(68,71,2.23,2.78,[.08,.43,.31]);
  // Spindle and retaining screw through the central boss of the pointer.
  for(let i=0;i<20;i++){
    const a=Math.PI*i/10,b=Math.PI*(i+1)/10,p=arc(a,4.8),q=arc(b,4.8);
    mark([[...p,2],[...p,13.3],[...q,13.3],[...q,2]],brass,0,[...arc((a+b)/2,1),0]);
    if(i%2===0)mark([[0,0],arc(2*b-a,4.8),q,p],brass,13.3);
  }
  mark([[-3,.6],[3,.6],[3,-.6],[-3,-.6]],ink,13.5);
  for(let i=1;i<48;i++)if(i%4){
    const a=.32+2.42*i/48;
    mark([arc(a-.007,62),arc(a+.007,62),arc(a+.007,66),arc(a-.007,66)],ink);
  }
  const glyph={
    0:['011050616859190801'],1:['033039','0969'],2:['0210506163080969'],
    5:['6000045465685909'],7:['006019'],k:['0009','6306','3569'],
    P:['09005061635404'],a:['03536469','66060969'],
    R:['09005061635404','3469'],E:['60000969','0454'],T:['0060','3039'],
    U:['000819596860'],N:['09006960']
  };
  function label(text,x,y,size){
    for(let i=0;i<text.length;i++)for(const path of glyph[text[i]]){
      const point=j=>[x+((i-(text.length-1)/2)*9+Number(path[j])-3)*size,y+(4.5-Number(path[j+1]))*size];
      for(let j=2;j<path.length;j+=2){
        const a=point(j-2),b=point(j),dx=b[0]-a[0],dy=b[1]-a[1],w=.72*size/Math.hypot(dx,dy);
        const edge=([x,y],side)=>[x+dy*w*side,y-dx*w*side];
        mark([edge(a,-1),edge(b,-1),edge(b,1),edge(a,1)],ink);
      }
    }
  }
  label('0',43,-1,1);
  for(let i=1;i<=3;i++)label(String(25*i),...arc(.32+2.42*i/4,39),.95);
  label('100',-41,-1,1);
  label('RETURN',-17,-22,.94);
  label('kPa',30,-22,.94);
  return m;
}
function renderCustodyMeter(r,z,check){
  const cart=[0,-.01,z],origin=V.add(cart,check.dial),axes=V.basis(-.23,-.18);
  const needle=V.basis(0,0,.32+check.pressure*2.42).map(v=>worldWeaponAxis(v,axes));
  // Track the pod. Keep the scale above the dialogue and the handwheel off
  // screen while the medic reaches across from outside this tight insert.
  const camera=lookAt([.17,1.57,z-2.12],[.032,1.475,z-1.462],.312);
  camera.closeupDetail=true;
  r.fog=null;r.begin(camera,null,'#171f28',prefs.quality);
  r.mesh('rescue-pod',Landmarks.rescuePod,V.add(cart,[0,1.18,0]),.91,V.basis());
  // Plain enamel keeps the automatic hull texture off the markings. Lift
  // the pointer clear of the tick marks as it passes over their tips.
  r.mesh('custody-meter',custodyMeterFace,origin,1,axes,4);
  r.mesh('custody-needle',Landmarks.pressureNeedle,V.sub(origin,V.mul(axes[2],.004)),1,needle,4);
  r.finish(true);
}
function renderCustodyDeck(){
  const r=renderer,t=cinema.deckAge||0,{z,walk}=custodyDeckPose(t),check=custodyPressureCheck(t);
  // Share the original deck clock, including a resume during the check.
  // Keep the three-person tracking pass available for offline rig fitting.
  if(r.presentingStory)return check.reach?renderCustodyMeter(r,z,check):r.storyFrame('art/slate-receiving-deck.webp');
  const follow=smoothStep(clamp((t-.65)/7.5,0,1));
  // Open down the aisle so both escorts can exchange a look across the pod.
  // Track around its starboard side as the medic moves to the instrument panel.
  const side=smoothStep(clamp((t-5.9)/4.8,0,1));
  const tracking=V.mix([.85,2.8,z-6.5],[1.15+side*4.0,2.30-.37*side,z-5.7+side*4.9],follow);
  const inspection=smoothStep(clamp((t-7.1)/5.2,0,1));
  const eye=V.mix(tracking,[1.72,1.71,z-1.84],inspection);
  const subject=V.mix([-.45,1.03,z-.25],[.01,1.30,z-1.59],inspection);
  const camera=lookAt(eye,subject,.90-.13*inspection);
  r.fog=null;r.begin(camera,'art/sky-liberty.webp','#677d91',prefs.quality);
  // The enclosing shell is behind the actors throughout this interior tracking shot.
  // Its mesh origin is near the trolley and cannot order the shell in the Canvas painter.
  const farWall=V.add(eye,V.mul(camera.basis[2],65));
  r.mesh('custody-bay',Landmarks.custodyBay,[0,0,0],1,V.basis(),5,'#ffffff',null,custodyDeckLight(z,walk,eye),null,farWall);
  const port=receivingShip(),basis=V.basis(),parked=Landmarks.custodyPad;
  if(port)shutterLeaves(port,{mouth:Landmarks.custodyMouth,basis:[[-1,0,0],[0,1,0],[0,0,-1]],scale:1},(mesh,pos,axes,size)=>r.mesh('custody-shutter',mesh,pos,size,axes,9));
  drawCustodyGear(parked,basis,1);
  const steps=boardingSteps(shipMesh(ship().model),parked[1],1);
  if(steps)r.mesh(steps.key,steps.mesh,V.add([parked[0],0,parked[2]],steps.at),1,basis);
  drawShip(ship().model,parked,2.25,basis,ship().livery||null,0);
  renderPlayerEquipment({pos:parked,direction:basis});
  // receivingFloorTile is .24 m thick and centred at y = −.13 m.
  const cart=[0,-.01,z],onCart=point=>V.add(point,cart);
  drawTransferCart(r,cart,basis,1,walk);
  r.mesh('rescue-pod',Landmarks.rescuePod,onCart([0,1.18,0]),.91,V.basis());
  r.mesh('custody-valve',Landmarks.pressureWheel,onCart(check.valve),1,V.basis(0,0,check.turn));
  const gaugeAxes=V.basis(-.23,-.18);
  const needleAxes=V.basis(0,0,.32+check.pressure*2.42).map(v=>worldWeaponAxis(v,gaugeAxes));
  r.mesh('custody-dial',Landmarks.pressureDial,onCart(check.dial),1,gaugeAxes);
  r.mesh('custody-needle',Landmarks.pressureNeedle,onCart(check.dial),1,needleAxes);
  r.glow(onCart([0,2.15,-1.135]),check.pressure>.96?'#93c8aa':'#eca052',.048+.018*Math.sin(t*3));
  for(const actor of custodyFormation)renderDeckCrew(actor,cart,walk,t,check);
  r.finish(true);
}
function beginCustodyHandoff(){
  const m=p.mission,d=currentDef();
  const deck=m.transferDeck??={index:0,age:0,deckAge:0,expanded:m.ashbyRevision>=9,
    pendingCalls:m.slateDispatch?['credit','dispatch','leave'].filter(key=>!m.transport.reports.includes(key)):[]};
  const frames=d.outro.map(frame=>({...frame,shot:frame.shot==='deck'?'deck':'receipt'}));
  const take=(key,shot='receipt')=>{
    const [speaker,line]=slateHandoffTalk[key]||custodyRadio[key];
    return {speaker,line,shot};
  };
  if(deck.expanded){
    const [medic,receive,security,sign,ward,buyers,classified]=frames;
    frames.splice(0,frames.length,...(deck.pendingCalls||[]).map(key=>take(key,'deck')),
      medic,receive,security,take('guard'),sign,take('bonus'),take('earned'),ward,
      take('witness'),take('interview'),buyers,classified);
  }
  if(deck.expanded)frames.push(take('posting'),take('orders'),take('goodbye'));
  // Let the medic release the valve and regrip the trolley when the short
  // voice takes finish early. Next and Skip remain immediate player choices.
  const lastDeck=frames.findLast(f=>f.shot==='deck');
  if(lastDeck)lastDeck.holdDeckUntil=19.25;
  const callback=ashbyHandoff[p.ashbyQuestion];if(callback)frames.push({speaker:callback[0],line:callback[1],shot:'receipt'});
  for(const art of ['slate-receiving-deck','deck-engineering','deck-bay-materials'])Art.cache('art/'+art+'.webp');
  if(!renderer.presentingStory)for(const art of ['deck-twill','deck-heads','deck-workwear','deck-uniforms'])Art.cache('art/'+art+'.webp');
  playScene(frames,{...d,location:'Slate Reach Command · receiving deck three'},()=>{
    m.prisoner=false;delete m.transferDeck;progressStage();
  },deck);
  save();
}
function saveCustodyDeck(){
  const deck=p?.mission?.transferDeck;
  if(!deck||mode!=='cine')return;
  deck.index=cinema.index;deck.age=cinema.age;deck.deckAge=cinema.deckAge||0;
  const frame=cinema.frames[cinema.index];
  if(frame.shot==='receipt')p.mission.prisoner=false;
  if(frame.signsCustody)settleAshbyBounty(p.mission,currentDef(),800);
}
function settleAshbyBounty(m,chapter,bonus){
  if(m.custodySigned)return;
  const earned=chapter.reward+bonus-(m.advancePaid||0);
  p.credits+=earned-(m.balancePaid||0);m.balancePaid=earned;m.custodySigned=true;
  p.concordClearance=true;
  log('Ashby received alive · '+num(chapter.reward)+' cr bounty + '+num(bonus)+' cr escort bonus · Concord gate codes released.');
}
function showCustodyReceipt(){
  const background='url("'+Art.url('art/slate-receiving-deck.webp')+'")';
  if(backdrop.style.backgroundImage===background)return;
  setBackdrop('receipt');backdrop.style.backgroundImage=background;
  if(!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)backdrop.animate?.([{opacity:0},{opacity:1}],{duration:650,easing:'ease-out'});
}
