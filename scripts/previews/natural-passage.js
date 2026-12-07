// Both capture tabs fly this route. The visual take advances at a fixed step,
// while the sound take feeds the same steps to the live mixer at playback speed.
function naturalPassagePilot(){
 p=newPilot('free');p.system='Texas';p.port=null;spawnLocal();enterFlight();
 const mouth=laneRoutePort('hole:New York'),basis=V.basis(mouth.yaw,mouth.pitch,mouth.roll);
 flight.pos=mountToWorld([0,0,-70],mouth.pos,basis,1);flight.yaw=mouth.yaw;flight.pitch=mouth.pitch;flight.roll=mouth.roll;
 flight.direction=basis;flight.vel=[0,0,0];flight.speed=flight.throttle=0;flight.cam=null;
 if(flight.view!=='chase')changeView();
 focusId=mouth.id;showHUD();updateHUD();
 const seen=new Set();
 return {
  draw(){renderFlightFrame(1/30);updateHUD()},
  step(i,draw){
   if(i===30)keyFlight('F3',{});
   for(let sub=0;sub<4;sub++)updateFlight(1/120);
   tickSoundtrack(1/30);
   if(transit?.passagePhase)seen.add(transit.passagePhase);
   if(transit?.passagePhase==='in'&&transit.age>3&&transit.age<4)seen.add('brake');
   if(draw)this.draw();
  },
  finish(){
   if(p.system!=='New York'||transit||flight.view!=='chase'||!flight.holeArrivalRest||
      !['out','in','brake'].every(phase=>seen.has(phase)))throw Error('Incomplete natural passage recording');
   return 'Texas to New York, manual flight';
  }
 };
}
