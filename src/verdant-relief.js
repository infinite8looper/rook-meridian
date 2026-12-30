'use strict';

const reliefRadio={
 ready:['Ward','Check your guns before we take the lane, Rook. The two ships ahead of us just called for their wing and got no answer.'],
 signal:['Lane control','If anybody can hear me, this is Verdant Reach. I can see the patrol lights out on the line. Please answer.'],
 inbound:['Ward','Reach, Gamma Six. Two ships inbound. Tell me where your people are.'],
 deck:['Lane control','Chart room, upper deck. We brought the second shift up here when the air went in the loading bays. Six people on my count.'],
 cover:['Elias Rook','I have the aerial in sight. Stay on this channel. Ward, I’ll take the pair coming across your nose.'],
 halfway:['Lane control','Three fighters clear of our scope. The wall is hot behind my chair. How much longer do you need?'],
 seal:['Lane control','We’ve dogged the inner door. The pressure needle stopped falling. All six are here, including the kid from the tug.'],
 check:['Ward','Reach, last contact is down. Come back to me. How many people made it out of the bays?'],
 approach:['Lane control','We were looking straight down the lane, waiting for the freighters. They came up from under the works. Our first patrol never even got turned around.'],
 cargo:['Ward','I’ve got their fighters on my recorder. Where did the freighters go?'],
 field:['Lane control','Out through the Brasswater rocks. Our tug was still alongside the second one when they cut loose. Her deckhand put a beacon on the hull.'],
 copy:['Elias Rook','I have it. Short pulse, two long. Tell that deckhand the light made it through.'],
 home:['Lane control','I will. She’s been standing over my shoulder waiting to hear that. Good hunting, Gamma Six.']
};
function reachPatrol(){return p?.system==='Colorado'&&p.mission?.ashbyRevision>=5}

const reachRaidPositions=[
  [-36588,30,26404],[-36497,20,26524],[-36497,10,26444],
  [-36597,70,26464],[-36697,30,26484],[-36477,0,26444]
];
function reachWingAtStation(){
  const s=p.mission?.customs;
  return reachPatrol()&&s?.prepared&&['relief','defend','report'].includes(s.phase);
}
// Lane Control closes the working apron during the raid. Arrivals already
// inside the collar may finish docking. Moored traffic waits for clearance.
function reachTrafficClosed(){
 const s=p?.mission?.customs;
 return s?.prepared&&reachPatrol()&&(s.phase==='relief'||s.phase==='defend'||s.phase==='report'&&!s.line);
}
function reachLocalTraffic(e){
 return e.kind==='traffic'&&e.regionalSlot!=null&&!e.mission&&!e.structure;
}
function reachWaitingPoint(e){
 if(!reachTrafficClosed()||!reachLocalTraffic(e)||e.patrol||e.retaliating||e.aggressed){
  if(e.reachHold)delete e.reachHold;
  return;
 }
 if(e.reachHold)return e.reachHold;
 const port=watchPort();
 if(!port||dist(port.pos,e.pos)>2300)return;
 // Bank outward on the ship's own side of the terminal. Stagger heights
 // so freighters coming off the same lane don't pile up on one fix.
 const delta=V.sub(e.pos,port.pos),side=V.unit(delta);
 const angle=e.regionalSlot*2.399963;
 const offset=[Math.cos(angle)*270,Math.sin(angle)*420,Math.sin(angle)*270];
 const pos=V.add(port.pos,V.add(V.mul(side,1810),offset));
 return e.reachHold={pos,offLane:true,escortCheckpoint:true};
}
function reachSection(e){
 return e.passSlot===0?'Aerial':'Compressor';
}
// The radio occupies the centre monitor during the run. Keep the damage
// report beside the target, including when the pilot selects a guard.
function reachTargetReport(e){
 if(!e.watchRaider||!reachWingAtStation()||p.mission.customs.phase!=='defend')return '';
 const section=e.stationStriker?reachSection(e):'Guard';
 return section+' · Air '+Math.ceil(p.mission.customs.hull/360*100)+'%';
}
// The chart room is running out of air. Assign the pair striking the
// pressure sections first, then let each pilot cover the nearest threat.
function reachDefenseTarget(wing=null){
 const alive=world.filter(e=>e.watchRaider&&!e.dead);
 const strike=alive.filter(e=>e.stationStriker);
 if(!wing)return nearest(strike.length?strike:alive);
 if(strike.length){
  const pilot=strike.find(e=>e.id===focusId)||strike.find(e=>e.id===objectiveId);
  return strike.find(e=>e!==pilot)||strike[0];
 }
 return alive.sort((a,b)=>dist(wing.pos,a.pos)-dist(wing.pos,b.pos))[0];
}
function reachConvoyBerth(role){
  if(role==='freight0')return trackerFix();
  if(role==='freight1')return watchSurveyPoint(-28904,48313);
  const i=Number(role.slice(5)),origin=watchSurveyPoint(-29194,48000);
  return V.add(origin,[(i-1.5)*100,30+i*12,i%2?90:-70]);
}
function reliefEntry(){return gridRing(p.mission.customs.rejoin)||watchLane()}
function leadReliefLane(ward,dt){
  const s=p.mission?.customs;
  if(!reachPatrol()||s?.phase!=='relief'||flight.autoMode!=='formation'||flight.auto!==ward.id)return false;
  if(ward.npcLane){updateNpcLane(ward,dt);return true}
  if(transit||dist(flight.pos,watchPort().pos)<4000)return false;
  const ring=reliefEntry(),last=getE(watchLane().mate),axis=V.unit(V.sub(last.pos,ring.pos));
  const approach=V.sub(ring.pos,V.mul(axis,42));
  steerPatrol(ward,approach,220,dt);
  if(dist(ward.pos,ring.pos)<65&&canCoupleFormation(ward,ring))startNpcLane(ward,ring);
  return true;
}
function buildReachConvoy(){
  const m=p.mission;
  m.hunt??={phase:'signal',time:0,ships:{},down:[],leg:0};
  for(const [i,role] of ['freight1','freight0','guard0','guard1','guard2','guard3'].entries()){
    const berth=reachConvoyBerth(role),freighter=i<2;
    const origin=V.mix(watchPort().pos,berth,.36);
    const pos=V.add(origin,[(i-2)*65,i*13,i%2?80:-70]);
    const name=freighter?(i?'Freight tender Marram':'Freight lighter Sedge'):'Silverton picket '+['One','Two','Three','Four'][i-2];
    addHuntShip(role,name,freighter?(i?33:32):i===4?28:27,pos,freighter?
      {huntFreight:true,vesselClass:i?'Tagged cargo':'Cargo transfer',scale:5.7,r:17,...(brasswaterPatrol()?{turretSlots:1}:{})}:
      {huntFoe:true,passSlot:i-2,...(brasswaterPatrol()?{gunSlots:3,turretSlots:0,fitClass:2}:{})});
  }
  if(brasswaterPatrol())fieldManifests();
}
function buildReachRaid(){
  buildReachConvoy();
  const port=watchPort(),s=p.mission.customs;
  port.reachDamage=1-s.hull/360;
  if(s.phase==='report')return port;
  for(let i=0;i<reachRaidPositions.length;i++){
    const [x,y,z]=reachRaidPositions[i],pos=V.add(watchSurveyPoint(x,z),[0,y,0]);
    const model=i%3===2?28:27,hull=hullForModel(model),difficulty=prefs.difficulty==='Ace'?1.35:prefs.difficulty==='Cadet'?.68:1;
    // The two strikers are the ones to stop in time, so they are the light pair.
    const frame=difficulty*(i<2?.6:1);
    const direction=V.unit(V.sub(port.pos,pos));
    const raider=spawnWatchShip('raider'+i,'enemy','Reach raider '+['One','Two','Three','Four','Five','Six'][i],model,pos,{
      watchRaider:true,stationStriker:i<2,passSlot:i,t0:i*1.8,yaw:Math.atan2(direction[0],direction[2]),
      health:hull.hull*frame,maxHealth:hull.hull*frame,shield:hull.shield*frame,gunIndex:0,gunSlots:i<2?3:2,turretSlots:0,fitClass:2
    });
    // A save from before the strikers were lightened holds more than they carry.
    if(raider){raider.health=Math.min(raider.health,raider.maxHealth);raider.shield=Math.min(raider.shield,hull.shield*frame)}
  }
  return reachDefenseTarget()||port;
}
function holdReachPerimeter(e,dt){
  const s=p.mission?.customs;
  if(!reachWingAtStation()||s.phase==='report'||!e.watchRaider)return false;
  const port=watchPort();
  if(s.engaged&&(e.stationStriker||dist(flight.pos,port.pos)<1600||dist(flight.pos,e.pos)<900))return false;
  const a=e.passSlot*Math.PI/3+simTime*.16,radius=e.stationStriker?270:430;
  const patrol=V.add(port.pos,[Math.cos(a)*radius,60+45*Math.sin(a*2),Math.sin(a)*radius]);
  steerPatrol(e,patrol,64,dt);return true;
}
function updateReachRelief(s){
  const port=watchPort(),range=dist(flight.pos,port.pos);
  if(s.phase==='relief'){
    const line=watchLane(),aboard=transit?.lane&&transit.e.laneRoute===redMesaRoute;
    if(s.time>=8&&range>18000)watchTransmission(s,'ready');
    if(!s.prepared&&(aboard||range<10500)){
      s.prepared=true;s.hull=300;buildReachRaid();save();
    }
    if(!s.prepared)return true;
    const last=getE(line.mate),penultimate=getE(line.gridRings.at(-2));
    if(range<18000&&!s.calls?.signal)watchTransmission(s,'signal');
    if(!s.engaged&&(dist(flight.pos,penultimate.pos)<1500||range<9000)){
      s.engaged=true;save();
    }
    if(aboard){
      s.boarded=true;delete s.rejoin;
      if(focusId===objectiveId)focusId=last.id;objectiveId=last.id;return true;
    }
    if(s.boarded&&range>4000&&!s.rejoin){
      const relays=line.gridRings.slice(0,-1).map(getE);
      const entry=nearest(relays);s.rejoin=gridKey(entry);focusWatch(entry);
    }
    if(range>4000)return true;
    setWatchPhase('defend');focusWatch(reachDefenseTarget()||port);
    watchTransmission(s,'inbound');save();return true;
  }
  if(s.phase==='defend'){
    const alive=world.filter(e=>e.watchRaider&&!e.dead);
    if(!alive.length){setWatchPhase('report');focusWatch(port);watchTransmission(s,'check');save();return true}
    if(s.time>=6)watchTransmission(s,'distress');
    if(s.time>=15)watchTransmission(s,'deck');
    if(s.time>=24)watchTransmission(s,'cover');
    if(alive.length<=3&&s.time>=33)watchTransmission(s,'halfway');
    if(s.hull<155&&s.time>=42)watchTransmission(s,'seal');
    return true;
  }
  if(s.phase==='report'){
    const calls=[[6,'clear'],[15,'route'],[22,'approach'],[32,'cargo'],[39,'field'],[48,'copy'],[55,'home']];
    if(s.line<calls.length&&s.time>=calls[s.line][0]){
      const key=calls[s.line++][1];watchTransmission(s,key);save();
    }
    if(s.line===calls.length&&s.time>=64){
      const tagged=huntShip('freight0');if(!tagged)return true;
      log('Verdant Reach · six station attackers cleared. Marram’s transmitter received.');
      p.mission.reachDamage=port.reachDamage;snapshotHunt();delete p.mission.customs;progressStage();
    }
    return true;
  }
  return false;
}

const reachLeaks=[[.03,1.16,0],[1.74,.44,-.61],[-1.21,.62,.55]];
function reachLeakPoint(port,i){return mountToWorld(reachLeaks[i],port.pos,V.basis(port.yaw,port.pitch,port.roll),port.scale)}
function drawReachBreach(r,port,t){
  const count=port.reachDamage>.58?3:port.reachDamage>.26?2:1;
  for(let i=0;i<count;i++){
    const base=reachLeakPoint(port,i),direction=V.unit([[.1,.84,.4],[.85,.32,-.48],[-.48,.88,.35]][i]);
    const vent=port.scale*(.64+.55*port.reachDamage);
    r.glow(base,'#ff8751',6+Math.sin(t*5+i));
    for(let k=0;k<17;k++){
      const age=(t*.34+k/17)%1,side=Math.sin(k*13.6+i)*age*age*vent*.13;
      const puff=V.add(V.add(base,V.mul(direction,vent*age)),[side,Math.sin(k*7.3)*age*age*9,-side]);
      const a=(1-age)**1.7*.32;
      r.glow(puff,[a*.82,a*.88,a],2.1+age*port.scale*.13);
    }
    const lamp=V.add(base,[0,3,0]);
    if((t+i*.26)%1.6<.23)r.glow(lamp,'#ed3926',7);
  }
}
function drawTugLocator(r,e,basis,t){
  const socket=turretSocket(e.model,4),deck=mountToWorld(socket.surface,e.pos,basis,e.scale);
  const axes=socket.basis.map(axis=>worldWeaponAxis(axis,basis)),scale=1.9;
  const casePos=V.add(deck,V.mul(axes[1],.20*scale));
  r.mesh('timing-recorder',Landmarks.timingRecorder,casePos,scale,axes);
  const beat=t%3.4;
  if(beat<.18||beat>.48&&beat<1.04||beat>1.38&&beat<1.94)
    r.glow(mountToWorld([0,.09,.25],casePos,axes,scale),'#7df8cc',2.3);
}
