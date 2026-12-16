// Continue the mine visit using the same Orders button as the player.
// The two battles supply outcomes. The helm, radio and lane clocks run live.
export async function rehearseEscort(run,visit,{loseLead=true}={}){
 run(`const legNow=()=>p.mission?.bellFlight;
 function followOrders(until,seconds){
  for(let i=0;i<seconds*2&&mode==='flight'&&!until();i++){
   if(!transit&&!flight.sequence&&!flight.dockingWait)tapHelm();
   advanceUntil(until,.5);
  }
 }
 function reachPhase(phase,seconds){
  followOrders(()=>legNow()?.phase===phase,seconds);
  if(legNow()?.phase!==phase)throw Error('Did not reach '+phase+' · '+brief());
 }
 resume();doAction('launch');
 for(let i=0;i<1200&&mode==='station'&&flight.portRequest;i++)updatePortDeparture(.1);
 finishApproach();reachPhase('run',55)`);
 await visit('leadquill');
 run("reachPhase('ambush',90);advanceUntil(()=>legNow().time>=7,10)");
 await visit('quilldrive');
 if(loseLead)run("hurt(bellShip('pike0'),1e6)");
 run("hurt(bellShip('ambush-gun'),1e6);advanceUntil(()=>legNow().pump,1);resume()");
 await visit('pumprestart');
 run("for(const foe of bellFoes())hurt(foe,1e6);reachPhase('approach',110)");
 await visit('takepoint');
 run("reachPhase('screen',100);advanceUntil(()=>legNow().time>=7,10)");
 await visit('threecontacts');
 run("for(const foe of bellFoes())hurt(foe,1e6);reachPhase('hole',12)");
 await visit('passageopen');
 run("followOrders(()=>flight.gateQueued||!!transit,40)");
 await visit('quillqueue');
 run("resume();followOrders(()=>p.system==='Leeds',70);followOrders(()=>legNow()?.laneOrdered,70)");
 await visit('planetlane');
 run("followOrders(()=>step()?.bellRoom==='home',120);followOrders(()=>false,120);if(mode==='approach')finishApproach()");
 if(!run("bellRoom()==='home'"))throw Error('Transport never reached Greyhaven · '+run('brief()'));
 await visit('quillhome');
}

export async function rehearseTobin(run,visit){
 run(`const shopLine=()=>bellRoom()?bellLines('home')[p.mission.bellLine||0]:krellRoom()?krellLines('farewell')[p.mission?.krellLine??p.krellBookmark??0]:null;
 function readShop(key){for(let i=0;i<32&&shopLine()&&shopLine()!==key;i++)doAction(bellRoom()?'bell:next':'krell:next')}
 doAction('dock:bell');readShop('lostPike')`);
 await visit('pikesletter');
 run("readShop('knock')");
 await visit('examinerdoor');
 run("readShop('offer');doAction('krell:later');resume()");
 await visit('krellchoice');
 run("doAction('dock:krell');doAction('krell:sign');readShop('key')");
 await visit('tobinkey');
 run("doAction('krell:call');readShop(null)");
 await visit('twoescorts');
}
