// Continue from Hasumi’s invitation. The earlier interval supplied the
// earnings. Fly every leg from here, including the fight at the cradle.
export async function rehearseYard(run,visit){
 run(`doAction('acceptstory');resume();doAction('launch');
 for(let i=0;i<1200&&mode==='station'&&flight.portRequest;i++)updatePortDeparture(.1);
 finishApproach();advanceUntil(()=>p.yardCalled,40)`);
 for(let i=0;i<7&&run("mode==='flight'");i++){
  run("tapHelm();tapHelm();advanceUntil(()=>!!transit,450);advanceUntil(()=>!transit,135)");
 }
 run("if(mode==='approach')finishApproach();resume()");
 await visit('noodles');
 // Spend the pilot's own balance at Slate. Keep the arrival pilot above
 // unchanged so that a reviewer can try a different loadout or promise.
 run(`Math.random=seeded('watchmaker');
 {
  const hull=dealerStock('ship').find(i=>U.ships[i].name==='Waylark Surveyor');
  const bank=dealerStock('gun').find(i=>U.guns[i].name==='Violet Lance I');
  if(hull==null||bank==null)throw Error('Check local stock at Slate Landing');
  selectedShip=hull;purchaseShip();stationPage('equipment');
  counter.type='gun';counter.stock='dealer';
  for(let i=0;i<3;i++){counter.selected.gun=bank;checkout('transact');refitBank(bank,i)}
  for(const kind of ['shield','armor'])for(let i=0;i<5;i++)equipAction('upgrade',kind);
  if(p.ship!==hull||mountedGuns().filter(i=>i===bank).length!==3)throw Error('Check the Surveyor refit');
 }
 resume();doAction('dock:yard');
 for(let i=0;i<8;i++)doAction('yard:next');
 doAction('yard:roll');doAction('yard:next');doAction('yard:next');doAction('yard:sign');doAction('yard:next');resume();
 doAction('launch');for(let i=0;i<1200&&mode==='station'&&flight.portRequest;i++)updatePortDeparture(.1);
 finishApproach();const serpentNow=()=>expeditionState().serpentFlight;
 advanceUntil(()=>serpentNow().marked,20)`);
 await visit('slatepoint');
 run(`tapHelm();tapHelm();advanceUntil(()=>!!transit,65);advanceUntil(()=>false,.7);resume();
 advanceUntil(()=>!transit,90);advanceUntil(()=>serpentNow().diverted,60)`);
 await visit('serpents');
 run(`tapHelm();tapHelm();advanceUntil(()=>serpentNow().met,160);advanceUntil(()=>serpentNow().holeMarked,75);
 tapHelm();tapHelm();advanceUntil(()=>!!transit||serpentNow().waiting,175);resume()`);
 await visit('tailwatch');
 run("advanceUntil(()=>!!transit,95);advanceUntil(()=>false,.7);resume()");
 await visit('freighthole');
 run("advanceUntil(()=>!transit,95);advanceUntil(()=>expeditionState().heartwaterFlight.marked,55)");
 await visit('siding');
 run("tapHelm();tapHelm();advanceUntil(()=>expeditionState().phase==='watch',285);resume()");
 await visit('nightroll');
 run("tapHelm();if(!expeditionState().heartwaterFlight.shortRoll)tapHelm();resume()");
 await visit('radiator');
 run(`clearFlightTarget();tapHelm();tapHelm();
 // No rendered frames in this simulation. Use the flight camera fallback
 // for pointer input instead of projecting through the menu camera.
 const beforeYardAim=renderer.cam;renderer.cam=null;
 function flyYardDefense(){
  if(p.bats&&p.shield<maxShield()*.25&&!shieldCaseOffline())useSupply('bat');
  if(p.bots&&p.hull<maxHull()*.55)useSupply('bot');
  if(yardRescueTargets(expeditionState()).length)tapHelm();
  let e=target();
  if(!e||!isHostile(e)||!sensorVisible(e)){
   keyFlight('KeyN',{});e=target();
   if(!e||!isHostile(e)||!sensorVisible(e)){keys.clear();mouse.fire=mouse.steer=false;return}
  }
  keys.delete('KeyI');keys.delete('KeyX');
  if(e.yardBattery&&dist(e.pos,flight.pos)<175)keys.add('KeyX');
  if(behindHeartwaterYard(e)){keys.add('KeyI');mouse.fire=mouse.steer=false;return}
  if(e.yardBattery&&flight.auto)manualFlight();
  if(!e.yardBattery&&flight.auto!==e.id)keyFlight('F2',{});
  const sight=fireFrame().project(aimSolution(e)||e.pos),x=sight.x*2-1,y=sight.y*2-1;
  mouse.inside=true;mouse.steer=!!e.yardBattery;
  mouse.x=sight.z>0?clamp(x,-1,1):Math.sign(x)||1;
  mouse.y=sight.z>0?clamp(y,-1,1):0;
  mouse.fire=sight.z>0&&Math.abs(x)<.5&&Math.abs(y)<.5&&dist(flight.pos,e.pos)<gun().range;
 }
 const defendUntil=(done,seconds)=>{
  for(let i=0;i<seconds*30&&mode==='flight'&&!done();i++){flyYardDefense();updateFlight(1/30)}
  keys.clear();mouse.fire=mouse.steer=false;
 };`);
 run("defendUntil(()=>!!p.mission.yardPatients,120)");
 await visit('bridgepods');
 run("defendUntil(()=>expeditionState().phase==='board',135)");
 await visit('bridgecar');
 run("defendUntil(()=>expeditionLeg()==='yardConvoy',165);resume()");
 await visit('heronwing');
 run("tapHelm();tapHelm();advanceUntil(()=>expeditionState().phase==='intercept',145);resume()");
 await visit('pursuit');
 run("tapHelm();defendUntil(()=>expeditionState().heronEscort.fought,150);resume()");
 await visit('rejoinheron');
 run(`tapHelm();tapHelm();advanceUntil(()=>expeditionState().phase==='open',165);
 tapHelm();tapHelm();advanceUntil(()=>!!transit,95);advanceUntil(()=>false,.7);resume();
 advanceUntil(()=>!transit,90);renderer.cam=beforeYardAim`);
 await visit('spirewatch');
 run(`advanceUntil(()=>expeditionState().spireArrival.inbound,70);tapHelm();tapHelm();
 advanceUntil(()=>expeditionState().spireArrival.permit,210);tapHelm();tapHelm();
 advanceUntil(()=>false,135);if(mode==='approach')finishApproach();resume()`);
 await visit('heronhold');
 run(`doAction('dock:yard');
 const holdCue=()=>yardLines('hold')[p.mission.yardLine||0];
 for(let i=0;i<24&&holdCue()!=='slip';i++)doAction('yard:next')`);
 await visit('scaleticket');
 run("doAction('yard:tag');for(let i=0;i<12&&holdCue()!=='choiceEnd';i++)doAction('yard:next')");
 await visit('sendticket');
 run("doAction('yard:copy');doAction('yard:next');doAction('yard:next');resume()");
 await visit('ondaswait');
}
