import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Free flight resumes a scanned officer’s destination, interrupted long leg and partial charge',()=>{
 const {run}=game();
 run(`arrive('New York');
 const officer=()=>world.find(e=>e.policeSlot===0),gate=()=>world.find(e=>e.kind==='gate');
 const begin=1840,shipper=officer(),port=gate();
 Object.assign(shipper,{routeDestination:port.id,pos:V.add(port.pos,[0,begin+port.r+90,0]),yaw:0,pitch:-Math.PI/2});
 flight.pos=V.add(shipper.pos,[350,0,0]);Math.random=()=>.99;radio=null;AudioDeck.stopVoice();findPoliceScan();
 const fly=n=>{for(let i=0;i<n;i++)updateFlight(.025)};
 const reopen=()=>{keyFlight('F1',{});doAction('home');doAction('slot:free')};
 const clearance=()=>dist(officer().pos,gate().pos)-gate().r-90;
 fly(84);const partial=officer().cruiseCharge,goal=officer().cruiseGoal;
 const ownRoute=()=>getE(officer().routeDestination)===gate()&&officer().cruiseGoal===goal;
 reopen()`);
 assert.ok(run('partial>2&&partial<2.2&&officer().cruiseCharge===partial&&clearance()<1750&&ownRoute()'));
 run('disruptNpcCruise(officer());fly(32);const held=officer().cruiseDisabled;reopen()');
 assert.ok(run('held>4&&officer().cruiseDisabled===held&&officer().longCruiseLeg&&ownRoute()'));
 run('fly(175)');
 assert.ok(run('officer().cruiseCharge>0&&clearance()<1750&&clearance()>500'));
 run(`const old=JSON.parse(localStorage.getItem(slotKey('free')));delete old.policeWatch.ships[0].drive;
 delete old.policeWatch.ships[0].route;localStorage.setItem(slotKey('free'),JSON.stringify(old));startPilot('free')`);
 assert.ok(run('officer().health>0&&!officer().cruiseCharge&&!officer().cruiseDisabled'));
});

test('the saved officer remaps a coupled relay across a ship-slot reload',()=>{
 const {run}=game();
 run(`arrive('New York');const w=()=>world.find(e=>e.policeSlot===0),relay=world.find(e=>e.kind==='lane'&&getE(e.mate));
 const gate=world.find(e=>e.kind==='gate');w().routeDestination=gate.id;w().pos=relay.pos.slice();
 flight.pos=V.add(w().pos,[350,0,0]);radio=null;AudioDeck.stopVoice();Math.random=()=>.99;findPoliceScan();
 startNpcLane(w(),relay,getE(relay.mate));updateNpcLane(w(),1);
 const loc=w().pos.slice(),entry=escortLaneKey(relay),exit=escortLaneKey(getE(relay.mate));save();startPilot('free')`);
 assert.ok(run('w().npcLane.age===1&&dist(w().pos,loc)===0&&w().npcLane.entry===escortRing(entry).id&&w().npcLane.exit===escortRing(exit).id'));
 run('updateNpcLane(w(),.2)');
 assert.ok(run('dist(w().pos,loc)>0&&w().routeLaneUsed.includes(escortRing(exit).id)'));
});

test('Ward’s interrupted lane approach keeps its clearance decision when his contact IDs change',()=>{
 const {run}=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='New York';p.port=null;
 p.mission={source:'story',index:1,step:ClassicStory[1].steps.length-1,system:p.system,n:0,
 ashbyRevision:9,prisoner:true,slateDispatch:true,transport:{channel:['dispatch','leave'],reports:[]}};
 spawnLocal();enterFlight();const convoy=()=>world.find(e=>e.slateConvoy);
 const transport=p.mission.transport;playJuniperChannel(transport);radio.time=0;playJuniperChannel(transport);playJuniperChannel(transport);
 const ring=getE(convoy().routeLane),position=y=>V.add(ring.pos,[0,y,0]);
 flight.pos=position(2500);Object.assign(convoy(),{pos:position(2050),yaw:0,pitch:-Math.PI/2});updateNpcRoute(convoy(),.05);
 const key=convoy().cruiseGoal;convoy().pos=position(1100);disruptNpcCruise(convoy());save();startPilot('classic');
 const next=getE(convoy().routeLane);updateNpcRoute(convoy(),.05)`);
 assert.ok(run('next.name===ring.name&&convoy().cruiseGoal===key&&convoy().longCruiseLeg&&convoy().cruiseDisabled===5'));
});

test('Walker dock time ages one lockout per step with or without an active freight scheduler',()=>{
 for(const populated of [false,true]){
  const {run}=game();
  run(`arrive('Omega-7');delete p.saffronPatrols;delete p.claimTraffic;
   const civilian=world.find(e=>e.kind==='traffic');disruptNpcCruise(civilian);
   if(${populated})p.claimTraffic={};advanceDockedClaimTraffic(.125)`);
  assert.equal(run('civilian.cruiseDisabled'),4.875);
 }
});
