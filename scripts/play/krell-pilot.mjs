// Continue the Greyhaven departure. Supply the combat outcomes only once
// the radio and the actual encounters release them. Fly on the HUD buttons.
export async function rehearseKrell(run,visit){
 run(`const convoyNow=()=>expeditionState();
 function guideUntil(done,seconds){
  for(let i=0;i<seconds*2&&mode==='flight'&&!done();i++){
   if(!transit)tapHelm();
   advanceUntil(done,.5);
  }
  if(!done())throw Error('Convoy stalled at '+convoyNow().phase+' · '+brief());
 }
 resume();doAction('launch');
 for(let i=0;i<1200&&mode==='station'&&flight.portRequest;i++)updatePortDeparture(.1);
 finishApproach();guideUntil(()=>radio?.flightOrder==='signal',70)`);
 await visit('twowakes');
 run("guideUntil(()=>radio?.flightOrder==='warrant',35)");
 await visit('lastwarning');
 run("guideUntil(()=>convoyNow().phase==='agents',18);hurt(expeditionShip('agent0'),1e6);guideUntil(()=>convoyNow().phase==='firstLane',55)");
 await visit('cobaltline');
 run("guideUntil(()=>transit?.age>2,55);resume()");
 await visit('cobaltride');
 run("guideUntil(()=>convoyNow().exchangeFlight?.engaged,105)");
 await visit('cobaltwatch');
 run("for(const e of expeditionHostiles().slice(0,2))hurt(e,1e6);advanceUntil(()=>false,1)");
 await visit('cobaltescape');
 run("guideUntil(()=>convoyNow().phase==='secondLane',65)");
 await visit('driftline');
 run("guideUntil(()=>convoyNow().driftBlockade?.engaging,120)");
 await visit('registry');
 run("guideUntil(()=>radio?.flightOrder==='help',75)");
 await visit('sundaybest');
 run("for(const e of expeditionHostiles())hurt(e,1e6);guideUntil(()=>convoyNow().driftBlockade?.waiting,15);resume()");
 await visit('gatequeue');
 run("guideUntil(()=>transit?.age>.7,120);resume()");
 await visit('driftpassage');
 run("guideUntil(()=>p.system==='Tau-31',20)");
 await visit('cedarwake');
}
