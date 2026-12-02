function custodyPreview(shot,mission,pointShip){
 const handoff=['berth','trolley','unload','receipt'].includes(shot);
 mission(1,handoff?'ashbyHandoff':'kind',handoff?true:'custody');
 Object.assign(p.mission,{ashbyRevision:9,prisoner:true,wardRelieved:handoff});
 p.port=null;p.ashbyQuestion='windows';p.ashbyClearance=true;
 if(shot==='berth'||shot==='trolley')p.ship=U.ships.findIndex(h=>h.model===45);
 startHomebound();homeboundState().laneMarked=true;
 spawnLocal();enterFlight();
 if(handoff){
  const port=receivingShip(),b=berthFrame(port);
  if(shot==='berth'){
   flight.pos=mountToWorld([-23,4,72],b.mouth,b.basis,1);pointShip(lookAt(flight.pos,b.mouth).basis[2]);
   flight.view='cockpit';flight.vel=[0,0,0];focusId=port.id;interact(port);
   const route=flight.sequence.berthRoute;approachFrame(route.brake+route.hold+route.arcTime+route.final.duration*.58);
   return ()=>approachFrame(0);
  }
  dockAt(port);
  if(!cinema||!p.mission.transferDeck)throw Error('Receiving deck unavailable');
  if(shot==='receipt'){
   while(cinema.frames[cinema.index].shot!=='receipt')advanceScene();
   return ()=>{showCustodyReceipt();resizeOverlay()};
  }
  cinema.deckAge=shot==='trolley'?6:3.7;
  return ()=>{renderCustodyDeck();resizeOverlay()};
 }
 const s=custodyState();
 if(shot==='naval'){
  s.phase='outbound';s.leg=0;const lane=custodyLane(1,0),exit=escortLaneExit(1);
  const axis=V.unit(V.sub(exit.pos,lane.pos));flight.pos=V.sub(lane.pos,V.mul(axis,65));pointShip(axis);
  focusId=objectiveId=lane.id;transitStart(lane);queueJuniperCalls(s,'thanks','aftermath');
  const aim=getE(lane.gridRings[4]),distance=dist(lane.pos,aim.pos);
  for(let i=0;i<2400&&dist(flight.pos,lane.pos)<distance-230;i++)updateFlight(1/120);
  if(!transit?.lane||transit.e!==lane)throw Error('Naval lane ride missing');
 }else{
  Object.assign(s,{phase:'ambush',leg:1,wardExit:0,patrolCount:1});const leader=assembleCustodyAmbush();
  const toward=V.unit(V.sub(escortLaneExit(0).pos,leader.pos));
  flight.pos=V.add(leader.pos,V.mul(toward,90));pointShip(V.mul(toward,-1));
  focusId=objectiveId=leader.id;queueJuniperCalls(s,'demand');playJuniperChannel(s);
 }
 return ()=>{renderWorld(flightCamera(1/30));overlayFlight();updateHUD()};
}
