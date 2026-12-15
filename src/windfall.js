'use strict';

// Windfall flies under Threshold Freight clearance, independently of
// Rook’s dispatch. Keep all meeting requests on the booked sailing.
function chairMeeting(e){
 return e?.backhaul&&!e.formedUp&&p.system==='Colorado'&&!p.port&&!transit&&
  independentPassageFlight()&&flight.auto!==e.id&&!isHostile(e);
}
function chairRendezvous(e){
 const port=laneRoutePort(e.deliveryPort),b=berthFrame(port,e);
 // Offset the pilot from the carrier's climb and the occupied launch corridor.
 const pos=mountToWorld([-525,-190,420],b.exit,b.basis,1);
 const mark=world.find(q=>q.chairMark&&!q.dead)||add('waypoint','Windfall rendezvous',pos,{chairMark:true,r:18});
 focusId=mark.id;maneuver('goto',mark);
}
function closeChairRendezvous(){
 const mark=world.find(q=>q.chairMark&&!q.dead);
 if(!mark)return;
 if(flight.auto===mark.id)manualFlight(false);
 mark.dead=true;
 if(focusId===mark.id)focusId=objectiveId;
}
// The shuttle entrance is closer to the ship, but it can take longer
// to cross the apron twice than to let the main line finish repairs.
function chairPassage(e,gate,pos,route){
 let seconds=0;
 for(const id of route){
  const ring=getE(id),exit=getE(ring?.mate);
  if(!exit)continue;
  const lane=npcLaneFromEntry({...e,pos:ring.pos},ring,exit);
  seconds+=freightLegTime(dist(pos,ring.pos))+lane.duration;
  pos=lane.end;
 }
 const {fix}=asterReturnFace({...e,pos},gate),gap=dist(pos,fix);
 const approach=Math.min(gap,1100);
 return seconds+freightLegTime(gap-approach)+approach/95+dist(fix,gate.pos)/105;
}
function chairDeparturePlan(e,port,gate,pos=e.pos,elapsed=0){
 const entry=world.find(q=>q.kind==='lane'&&q.laneRoute==='gate:'+gate.destination+' → '+port.name&&!q.laneForward);
 const exit=getE(entry?.mate);
 if(!exit)return {};
 if(!laneOffline(entry)&&!laneOffline(exit))return {entry};
 const until=Math.max(laneRepairUntil(entry),laneRepairUntil(exit));
 // A closed line without a repair estimate never holds the launch queue.
 if(until<=simTime||entry.convoyJammed||exit.convoyJammed)return {};
 const delay=Math.max(0,until-simTime-elapsed);
 if(!delay)return {entry};
 // Recalculate on a new fault or a changed repair time. The hull is
 // stationary at its assembly point for the duration of this decision.
 if(!elapsed&&e.repairPlan?.until===until)return {...e.repairPlan,delay};
 const bypass=npcLanePlan({...e,pos},gate).entries;
 const faster=delay+chairPassage(e,gate,pos,[entry.id])<chairPassage(e,gate,pos,bypass);
 const plan={until,delay,entry:faster?entry:null};
 if(!elapsed)e.repairPlan=plan;
 return plan;
}
function chairHold(e){
 if(!e?.backhaul||!e.chairRun||e.formedUp||!(e.musterTime>=6)||!p.chairRun.held)return;
 const plan=chairDeparturePlan(e,laneRoutePort(e.deliveryPort),asterTradeGate(e));
 if(plan.entry&&plan.delay)return plan;
}
function chairHoldText(plan){
 return 'Iven Kett · Main lane under repair · '+Math.ceil(plan.delay)+' s';
}
function clearChairMuster(e,port){
 const s=p.chairRun,plan=chairDeparturePlan(e,port,asterTradeGate(e));
 if(plan.entry&&plan.delay){
  if(!s.held&&e.dispatchLag==null){
   log(chairHoldText(plan)+' · Waiting outside Verdant Reach');
   if(mode==='flight'&&!p.port)notify(chairHoldText(plan)+' · Pilot log for diversion',5500);
  }
  s.held=true;
  return false;
 }
 if(s.held&&e.dispatchLag==null&&mode==='flight'&&!p.port)notify('Windfall underway · '+(plan.entry?'Main lane clear':'Taking the diversion'));
 delete s.held;delete e.repairPlan;
 if(plan.entry)e.routeLane=plan.entry.id;
 closeChairRendezvous();
 return true;
}
// Calculate a timetable while Red Mesa is still loaded. If Rook returns
// before gate clearance the saved hull resumes its local flight instead.
function chairDepartureTime(e){
 const gate=asterTradeGate(e),port=laneRoutePort(e.deliveryPort);
 if(!surveyedBuiltGate(gate)||concordGateRestriction(gate))return;
 let pos=e.pos,seconds=0;
 if(!e.formedUp){
  const ticket=e.npcPort,b=berthFrame(port,e);
  if(ticket){
   seconds+=Math.max(0,ticket.duration-ticket.age)+(ticket.phase==='launch'?0:3);
   pos=b.exit;
  }
  const muster=mountToWorld(asterAssemblySeat(e),b.exit,b.basis,1);
  seconds+=dist(pos,muster)/75+Math.max(0,(p.chairRun.held?6:35)-(e.musterTime||0));
  pos=muster;
  const plan=chairDeparturePlan(e,port,gate,pos,seconds);
  if(plan.entry)return seconds+(plan.delay||0)+chairPassage(e,gate,pos,[plan.entry.id]);
 }
 if(e.npcLane){
  seconds+=e.npcLane.duration-e.npcLane.age;
  pos=e.npcLane.end;
 }else if(!e.returnMouth){
  const entry=getE(e.routeLane);
  const route=entry&&!laneOffline(entry)?[entry.id]:npcLanePlan({...e,pos},gate).entries;
  return seconds+chairPassage(e,gate,pos,route);
 }
 if(e.returnMouth?.aligned)return seconds+dist(pos,gate.pos)/105;
 return seconds+chairPassage(e,gate,pos,[]);
}
function advanceChairPassage(){
 const call=p.asterCalls?.find(c=>c.system==='Colorado'&&c.age>=c.chairDeparture);
 if(call){
  const index=call.ships.findIndex(ship=>ship.chairRun&&ship.hullBirth===p.chairRun.birth);
  if(index>=0){
   const [record]=call.ships.splice(index,1);
   delete p.chairRun.held;
   const {berth,backhaul,musterTime,formedUp,returnMouth,next,used,lane,group,...ship}=record;
   // The hold is loaded when its launch ticket clears.
   if(berth&&berth.phase!=='launch')ship.cargo={'Gate/Lane Parts':p.chairRun.count};
   (p.asterDispatches??=[]).push({from:call.system,to:'New York',group,ship,scheduled:true,age:call.age-call.chairDeparture});
  }
  delete call.chairDeparture;
  if(!call.ships.length&&!call.receipt){
   p.asterCalls=p.asterCalls.filter(c=>c!==call);
   if(!p.asterCalls.length)delete p.asterCalls;
  }
 }
 if(p.system!=='New York'||!independentPassageFlight())return;
 const trip=p.asterDispatches?.find(t=>t.ship.chairRun);
 if(!trip||trip.age<gateJumpLaunch+holeJumpOut)return;
 receiveAsterDispatches(null);
 if(!chairShip())return;
 if(mode==='flight')notify('Windfall cleared the Red Mesa gate · Inbound to Juniper Reach');
}
// A saved call is the last place the pilot saw Windfall. Only a signed
// receipt can establish that she has finished unloading.
function chairTrace(){
 if(p.asterDispatches?.some(t=>t.ship.chairRun))return 'New York';
 return p.asterCalls?.find(c=>c.ships.some(ship=>ship.chairRun))?.system;
}
function chairFix(){
 const phase=p.chairRun?.phase;
 if(!phase||phase==='done'||transit)return;
 const inbound=phase==='signed'||phase==='flight'&&((chairShip()?p.system:chairTrace())==='New York'||
  p.asterCalls?.some(c=>Number.isFinite(c.chairDeparture)));
 if(phase==='flight'&&chairShip()&&!inbound)return;
 return tradeLeadDestination(inbound?{system:'New York',port:'Fort Bush'}:{system:'Colorado',port:'Pueblo Station'});
}

// Use the public gate as the long-range destination. A call doesn't
// reveal the moving ship outside sensor range or grant jump clearance.
function chairGateCall(e){
 if(!e?.chairRun||!e.backhaul||!e.formedUp||e.returnMouth||e.fleeing||isHostile(e)||
    p.port||transit||warp||flight.sequence||!independentPassageFlight()||p.system!=='Colorado')return;
 const gate=asterTradeGate(e);
 if(!surveyedBuiltGate(gate)||concordGateRestriction(gate))return;
 if(p.chairRun.gateCall)return p.chairRun.gateCall;
 if(!sensorVisible(e)&&flight.auto!==e.id)return 'offer';
}
function chairGateMessage(call){
 if(call==='offer')return 'Windfall is out of sensor range. Ask Iven to wait at the Meridian gate. You have one minute from his arrival to join him.';
 if(call==='coming')return 'Iven will wait off the Meridian gate for one minute. When Windfall comes into range, scan the load and join formation.';
 if(call==='waiting')return 'Iven is holding clear of the gate. '+Math.ceil(p.chairRun.waitLeft)+' s to join formation. He has to give up his slot after that.';
}
function hailWindfall(e){
 if(e!==chairShip()||isHostile(e)||!sensorVisible(e))return false;
 const s=p.chairRun,iven=verdantRoom.byId.get('iven');
 // The pilot from Kit's counter has the same voice on the ship channel.
 let line;
 if(!s.drums)line=verdantRoom.lines.copper;
 else if(e.backhaul&&(!e.formedUp||s.gateCall==='waiting'))line=iven.missionReplies.active;
 else if(!s.mail)line=verdantRoom.lines.letters;
 else line=iven.missionReplies.success;
 say(line,iven.name,1);
 if(radio?.line!==line||radio.speaker!==iven.name)return true;
 if(!s.drums){
  s.drums=true;
  log('Iven Kett · The empty copper drums go home full of kitchen chairs.');
 }else if(line===verdantRoom.lines.letters)s.mail=true;
 save();return true;
}
function requestChairGate(e){
 const s=p.chairRun,call=chairGateCall(e);
 if(!chairGateMessage(call))return;
 const gate=asterTradeGate(e);
 stack.length=0;enterFlight(true,true);focusId=gate.id;
 if(!plotLocalCourse(gate))return;
 if(call==='offer'){
  s.gateCall='coming';
  log('Iven Kett · I’ll pull over at the Meridian gate. Look just outside the traffic line.');
 }
 save();
}
function releaseChairGate(result){
 const s=p.chairRun;
 if(!s||!['coming','waiting'].includes(s.gateCall))return;
 s.gateCall=result;
 delete s.waitPoint;delete s.waitLeft;
 if(result==='met')log('Windfall · Rejoined Iven before the Meridian crossing');
 if(result==='missed'){
  log('Windfall · Gate slot released. Meet Iven at Juniper Reach.');
  if(mode==='flight'&&!p.port)notify('Windfall is crossing · Meet Iven at Juniper Reach');
 }
}
function waitAtChairGate(e,gate,dt){
 const s=p.chairRun;
 if(!s||!['coming','waiting'].includes(s.gateCall))return false;
 if(flight.auto===e.id&&flight.autoMode==='formation'&&dist(flight.pos,e.pos)<175){
  releaseChairGate('met');
  return false;
 }
 if(!s.waitPoint){
  // Park on the near side, well outside both the gate's axis and
  // the axial holding fix. Stay on this side even after Continue.
  const basis=V.basis(gate.yaw,gate.pitch,gate.roll),d=V.sub(e.pos,gate.pos);
  s.waitPoint=mountToWorld([V.dot(d,basis[0])<0?-390:390,125,V.dot(d,basis[2])<0?-680:680],gate.pos,basis,1);
 }
 advanceNpcCruise(e,dt,false);
 if(!steerPatrol(e,s.waitPoint,Math.min(90,8+dist(e.pos,s.waitPoint)),dt))return true;
 e.vel=[0,0,0];
 if(s.gateCall==='coming'){
  s.gateCall='waiting';s.waitLeft=60;
  if(mode==='flight'&&!p.port)notify('Windfall at Meridian gate · One minute to join formation',5500);
 }
 s.waitLeft=Math.max(0,s.waitLeft-dt);
 if(s.waitLeft>0)return true;
 releaseChairGate('missed');
 return false;
}
