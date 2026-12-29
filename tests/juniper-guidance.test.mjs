import test from 'node:test';
import assert from 'node:assert/strict';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

for(const route of ['print','tape'])test('Orrel resumes the '+route+' bearing, stores counter and signed pass, then hands off to launch',()=>{
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,rank:20,system:'Omicron Minor',port:'Toledo',
  juniperSurvey:1,lairReading:'${route}',folioAwake:true,cellCustody:'Senet',credits:14000});
  p.cradleEngine=juniperEngine();spawnLocal();stationPage('concourse');
  const act=k=>doAction('evac:'+k),reachEvac=key=>{
   for(let i=0;i<24&&evacuationRoom()&&evacuationLine(evacuationRoom())!==key;i++)act('next');
   if(!evacuationRoom()||evacuationLine(evacuationRoom())!==key)throw Error(key);
  };`);
 assert.match(run('brief()'),/Concourse → Check Quill’s map/);
 run("doAction('dock:evac');act('next');resume()");
 assert.equal(run('lastPortTab'),'evac');
 assert.match(run('brief()'),route==='print'?/field print/:/two notes/);
 const light=route==='print'?'lamp':'echo';
 run(`act('${light}');reachEvac('counter');resume()`);
 assert.equal(run('p.folioFix'),light);
 assert.match(run('brief()'),/stores counter/);
 run("reachEvac('hull');resume()");
 assert.match(run('brief()'),/dealer/);
 run("act('later');resume()");
 assert.ok(run("!p.evacVisit&&lastPortTab==='concourse'&&!p.mission"));
 run("doAction('dock:evac');reachEvac('hull');act('sign');resume()");
 assert.ok(run("lastPortTab==='evac'&&evacuationLine('offer')==='sign'"));
 assert.match(run('brief()'),/seal/);
 run("reachEvac('launch');act('next');resume()");
 assert.ok(run("!p.evacVisit&&lastPortTab==='concourse'&&p.ridgePass.cleared"));
 assert.match(run('brief()'),/Launch from Juniper Beacon/);
 run("doAction('launch');if(mode==='approach')finishApproach();advanceUntil(()=>false,1)");
 assert.match(run('brief()'),/Cover the runway/);
 run("expeditionPhase('reinforcement')");
 assert.match(run('brief()'),/until Orrel/);
 run("expeditionPhase('berth')");
 assert.match(run('brief()'),/Dock at Juniper Beacon/);
 assert.doesNotMatch(run('brief()'),/Toledo/);
});

function flightVisit(index,chart){
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,rank:20,system:'Omicron Minor',port:null,juniperSurvey:1,juniperFerryChart:1,
  mission:{source:'story',index:12,step:${index},n:0,system:'Omicron Minor',${chart}:1,evacRevision:1}});
  stationFerry(p.system);spawnLocal();enterFlight();const state=()=>expeditionState();`);
 return run;
}
test('Amber flight marks a visible patrol instead of sending the pilot after Ward',()=>{
 const run=flightVisit(1,'orbitChart');
 run('advanceUntil(()=>false,.3)');
 assert.ok(run("obj()===expeditionShip('ward')&&helmButton().hidden"));
 run("advanceUntil(()=>obj()?.ridgePatrol!=null,3)");
 assert.ok(run("obj()?.ridgePatrol!=null&&obj().cloak<.85&&isHostile(obj())&&target()===obj()"));
 run("focusId=expeditionShip('ward').id;tapHelm()");
 assert.ok(run('target()===obj()&&isHostile(target())'));
});
test('A lighter waiting for escort can be reselected, followed and received before the player arrives',()=>{
 const run=flightVisit(3,'liftChart');
 run("const light=expeditionShip('lighter'),shipyard=laneRoutePort(ferryName);flight.pos=light.pos.slice();updateEvacuationFlight(.1);flight.pos=V.add(light.pos,[1100,0,0]);moveLiftShip(light,state(),.1);focusId=null");
 assert.match(run('brief()'),/350 m/);
 run("tapHelm();tapHelm()");
 assert.ok(run("flight.auto===light.id"));
 run("light.pos=V.add(shipyard.pos,[312,0,0])");
 assert.match(run('brief()'),/312 m to carrier/);
 run("light.docked=true;updateEvacuationFlight(.1);tapHelm();tapHelm()");
 assert.match(run('brief()'),/within 1 km/);
 assert.ok(run('flight.auto===shipyard.id'));
 run("flight.pos=V.add(shipyard.pos,[900,0,0]);updateEvacuationFlight(.1);resume()");
 assert.match(run('brief()'),/Land on Night Ferry/);
 assert.match(run('evacuationHelmControl().action'),/F3/);
});
test('Orrel controls the mark at the gate and a stale follow button cannot issue an attack',()=>{
 const run=flightVisit(5,'sortieChart');
 run("const leader=expeditionShip('orrel'),gate=evacGate();flight.pos=V.add(leader.pos,[319,0,0]);updateEvacuationFlight(.1);const stale=helmButton().dataset.action;flight.pos=V.add(gate.pos,[0,0,2499]);updateEvacuationFlight(.1)");
 assert.match(run('brief()'),/Wait for Orrel/);
 assert.ok(run("helmButton().hidden&&obj()===leader"));
 run("doAction(stale);advanceUntil(()=>!!state().gateSortie.marked,3);resume()");
 assert.match(run('brief()'),/Destroy the Choir battleship/);
 assert.ok(run("obj()===expeditionShip('gateCapital')&&!flight.auto"));
 run("hurt(obj(),1e5);updateEvacuationFlight(.1);focusId=null;tapHelm()");
 assert.match(run('evacuationHelmControl().action'),/F3/);
});

test('Amber pilots can keep tracking a close interceptor through a new selection, a casualty and reload',()=>{
 const run=flightVisit(1,'orbitChart');
 run(`advanceUntil(()=>expeditionHostiles().filter(e=>e.cloak<.85).length>=3,6);
  const other=expeditionHostiles().find(e=>e!==obj()&&e.cloak<.85),role=other.expeditionRole;
  flight.pos=V.add(other.pos,[150,0,0]);focusId=other.id;updateEvacuationFlight(.01)`);
 assert.ok(run('obj()===other&&target()===other'));
 assert.match(run('helmButton().textContent'),/Pursue interceptor/);
 assert.match(run('brief()'),/150 m/);
 run("const staleAction=helmButton().dataset.action;tapHelm()");
 assert.ok(run("flight.auto===other.id&&flight.autoMode==='track'&&helmButton().hidden"));
 run("hurt(expeditionHostiles().find(e=>e!==other),1e5);resume()");
 assert.ok(run('target()===expeditionShip(role)&&obj()===target()'));
 run("hurt(target(),1e5);updateEvacuationFlight(.01);doAction(staleAction)");
 assert.ok(run("obj()?.expeditionRole!==role&&flight.auto!==obj()?.id"));
});

test('the launch vessel takes priority over a fighter without forcing a new selection',()=>{
 const run=flightVisit(1,'orbitChart');
 run(`advanceUntil(()=>obj()?.ridgePatrol!=null,3);
  const choice=target().expeditionRole;
  state().ridgeFlight.heard.push('amber');updateEvacuationFlight(.01);updateEvacuationFlight(15);
  const heavy=expeditionShip('flagship');heavy.cloak=0;flight.pos=V.add(heavy.pos,[360,0,0]);`);
 assert.ok(run("obj()===heavy&&target()?.expeditionRole===choice"));
 assert.match(run('brief()'),/360 m.*100%/);
 run("tapHelm();tapHelm()");
 assert.ok(run("target()===heavy&&flight.auto===heavy.id&&flight.autoMode==='track'"));
});

test('Amber reports the visible reinforcement and drops unsent calls about destroyed ships',()=>{
 const run=flightVisit(1,'orbitChart');
 run(`advanceUntil(()=>state().phase==='screen',1);
  const watch=state().ridgeFlight;
  watch.heard.push('amber');updateEvacuationFlight(.01);updateEvacuationFlight(15);
  const first=expeditionShip('flagship');first.cloak=0;
  queueFlightOrders(watch,'wound','dim','lastLight','ridgeLostKiln');
  hurt(first,1e5);updateEvacuationFlight(.1);`);
 assert.ok(run("!watch.calls.some(k=>['wound','dim','lastLight','second'].includes(k))"));
 assert.ok(run("watch.calls.includes('ridgeLostKiln')&&watch.calls.includes('sunk')"));
 run("const reinforcement=expeditionShip('secondHeavy');reinforcement.cloak=.4;updateEvacuationFlight(.1)");
 assert.ok(run("watch.calls.indexOf('second')>watch.calls.indexOf('sunk')"));
 run("hurt(reinforcement,1e5);updateEvacuationFlight(.1);resume();updateEvacuationFlight(26)");
 assert.ok(run("!state().ridgeFlight.calls.includes('second')&&!state().ridgeFlight.heard.includes('second')"));
});

test('the lighter escort uses formation, keeps a hostile mark and lets the transport berth alone',()=>{
 const run=flightVisit(3,'liftChart');
 run("const lighter=expeditionShip('lighter'),carrier=laneRoutePort(ferryName);focusId=lighter.id");
 assert.match(run('evacuationHelmControl().action'),/F4/);
 run("tapHelm();flight.pos=V.add(lighter.pos,[202,0,0]);updateEvacuationFlight(.1)");
 assert.ok(run("flight.auto===lighter.id&&flight.autoMode==='formation'"));
 assert.match(run('brief()'),/202 m/);
 run("const mark=expeditionHostiles()[0];focusId=mark.id;tapHelm()");
 assert.ok(run("target()===mark&&flight.auto===lighter.id&&helmButton().hidden"));
 run("flight.pos=V.add(carrier.pos,[900,0,0]);updateEvacuationFlight(.1)");
 assert.ok(run("!state().liftRun.arrival&&flight.auto===lighter.id&&target()===mark"));
 run("lighter.pos=V.add(carrier.pos,[770,0,0]);updateEvacuationFlight(.1)");
 assert.ok(run("!flight.auto&&!flight.throttle&&!flight.cruise&&target()===mark"));
 assert.match(run('brief()'),/Hold outside/);
});

test('Alpha flies a separate escort slot until the guard forms at the gate',()=>{
 const run=flightVisit(5,'sortieChart');
 run("const leader=expeditionShip('orrel');focusId=leader.id;const old=evacuationHelmControl().action");
 assert.match(run('old'),/F4/);
 run("tapHelm();flight.pos=V.add(leader.pos,alphaEscortOffset);updateEvacuationFlight(.1)");
 assert.ok(run("flight.auto===leader.id&&flight.autoMode==='formation'&&helmButton().hidden"));
 assert.ok(run("expeditionShips().filter(e=>e.sortieSlot).every(e=>dist(alphaEscortOffset,e.sortieSlot)>60)"));
 assert.match(run('brief()'),/Orrel 147 m.*to gate/);
 run("flight.pos=V.add(evacGate().pos,[0,0,2400]);updateEvacuationFlight(.1);doAction(old)");
 assert.ok(run("state().phase==='guard'&&!flight.auto&&!flight.cruise&&!flight.throttle"));
});

test('the reader keeps all four people in frame while separating the three 44px taps',()=>{
 const run=wagerVisit();
 for(const [w,h] of [[303,320],[374,375],[475,390],[568,320],[1024,410],[1440,650],[2560,1210]]){
  const size=run('folioScale('+w+','+h+')');
  assert.equal(size,Math.min(w/800,h/450));
  assert.ok(run(`(()=>{
   const scale=${size},offsets=folioTargets(scale);
   const taps=folioMarks.map(([,x,y],i)=>[(x-400)*scale+offsets[i][0],(y-225)*scale+offsets[i][1]]);
   return taps.every(([x,y],i)=>Math.abs(x)+22<=${w/2}&&Math.abs(y)+22<=${h/2}&&
    offsets[i].every(delta=>Math.abs(delta)<=11)&&
    taps.slice(i+1).every(([u,v])=>Math.max(Math.abs(u-x),Math.abs(v-y))>=44));
  })()`));
 }
});

test('Continue announces the landing order after the defence, keeping the radio free',()=>{
 const run=flightVisit(1,'orbitChart');
 run("state().phase='berth';const notices=[];notify=text=>notices.push(text);resume()");
 assert.match(run("notices.at(-1)"),/Flight log restored · Break off. Dock at Juniper Beacon for Senet/);
 assert.ok(run("!radio?.line?.startsWith('Flight log restored')"));
});
