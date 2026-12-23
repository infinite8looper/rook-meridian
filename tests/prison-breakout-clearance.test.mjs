import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function launch(){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:10,system:'Alaska',port:'Prison Station Mitchell',prisonSurvey:1,iversAboard:true});
 const roles=['strider','tender','kade','ward','cruiserEscort0','cruiserEscort1','cruiserEscort2','selvedge0','selvedge1','selvedge2','selvedge3'];
 p.mission={source:'story',index:10,step:8,system:p.system,rescueRevision:1,prisonWing:Object.fromEntries(roles.map(k=>[k,{}]))};
 spawnLocal();mode='station';doAction('launch');finishApproach();
 let s=expeditionState(),r=s.prisonEscape;
 const shipAt=role=>expeditionShip(role),lead=shipAt('strider'),tender=shipAt('tender');`);
 return run;
}

test('the prison patrol and pursuit flights keep separate firing lanes as they close',()=>{
 for(const hz of [15,60]){
  const run=launch();
  run(`const dt=1/${hz},wing=expeditionShips().filter(e=>e.prisonPursuit&&!e.prisonHold);
  let closest=Infinity;
  for(let i=0;i<18*${hz};i++){
   r.clock+=dt;
   const old=wing.map(e=>e.pos);
   // Park fighters once the long-range approach hands off to combat.
   for(const e of expeditionShips())if(!movePrisonBreakout(e,s,dt))e.vel=[0,0,0];
   for(const [j,e] of wing.entries())for(let k=0;k<j;k++){
    const other=wing[k],from=V.add(old[j],V.sub(other.pos,old[k]));
    closest=Math.min(closest,segmentGap(from,e.pos,other.pos));
   }
  }`);
  assert.equal(run('wing.length'),8);
  assert.ok(run('closest>16'),`${hz} Hz closest approach ${run('closest')} m`);
  assert.ok(run("dist(shipAt('chaser0').pos,flight.pos)<810"));
 }
});

test('the pursuing flight splits its fire while the convoy can cover Rook',()=>{
 const run=launch();
 run(`const assignments=()=>JSON.stringify(Array.from({length:5},(_,prisonContact)=>
  prisonPursuitTarget({prisonContact,prisonPursuit:'player'})?.expeditionRole||'pilot'));`);
 assert.deepEqual(JSON.parse(run('assignments()')),['pilot','strider','pilot','selvedge0','pilot']);
 run("shipAt('selvedge0').dead=true");
 assert.equal(JSON.parse(run('assignments()'))[3],'pilot');
 run("prefs.difficulty='Ace'");
 assert.deepEqual(JSON.parse(run('assignments()')),Array(5).fill('pilot'));
});

test('two pursuing fighters clear one another on the close combat pass',()=>{
 const run=launch();
 run(`const pair=[shipAt('chaser0'),shipAt('chaser1')];
 for(const [i,e] of pair.entries()){
  const side=i?1:-1;
  e.pos=V.add(flight.pos,[side*20,0,525]);e.yaw=-side*Math.PI/2;e.pitch=0;e.vel=[-side*94,0,0];
 }
 let closest=Infinity;
 for(let i=0;i<16;i++){
  updateFlight(.05);
  closest=Math.min(closest,dist(pair[0].pos,pair[1].pos));
 }`);
 assert.ok(run('closest>20&&closest<40'),run('closest'));
});

test('Absalom can fire across Greyfin’s course without parking in its bow',()=>{
 const run=launch();
 run(`Object.assign(r,{clock:58,blockedAt:58,warnedAt:18});
 rescuePhase('blockade');
 const gunboat=shipAt('prisonGunboat');
 lead.pos=[64944,218,27406];
 let closest=Infinity;
 for(let i=0;i<600;i++){
  movePrisonBreakout(lead,s,.05);movePrisonBreakout(gunboat,s,.05);
  closest=Math.min(closest,dist(lead.pos,gunboat.pos));
 }`);
 assert.ok(run('closest>vesselReach(lead)+vesselReach(gunboat)&&closest<1500'),run('closest'));
});

test('Orders closes a disrupted pilot’s gap to Downriver before offering a nearby fighter',()=>{
 const run=launch();
 run(`Object.assign(r,{clock:79,blockedAt:58,heard:['wakeLights','guardDownriver']});
 tender.pos=V.add(flight.pos,[0,0,7600]);
 const fighter=shipAt('north0');fighter.pos=V.add(flight.pos,[0,0,420]);
 rescuePhase('blockade');save();startPilot('classic');s=expeditionState();r=s.prisonEscape;
 const aim=()=>rescueHelmControl(),tap=()=>doAction(aim().action);
 const downriver=shipAt('tender');clearFlightTarget();`);
 assert.match(run('rescueOrders()[1]'),/N → F2.*Downriver/);
 assert.ok(run('obj()===downriver'));
 run('tap();tap()');
 assert.ok(run("target()===downriver&&getE(flight.auto)===downriver&&!aim()"));
 run(`downriver.pos=V.add(flight.pos,[0,0,2000]);updatePrisonGateBattle(s);`);
 assert.match(run('aim().action'),/^rescuehelm:KeyR/);
 assert.ok(run('!obj()'));
});

test('the three evacuation boats line up inside the fitted gate opening before they jump',()=>{
 const run=launch();
 run(`const gate=rescueGate();
 tender.pos=rescueGateOffset([340,120,-1250]);r.boatsAway=3;
 rescuePhase('blockade');
 const boats=expeditionShips().filter(e=>e.rescueBoat!=null);
 let hits=0;
 for(let i=0;i<240;i++)for(const boat of boats){
  if(boat.dead)continue;
  const start=boat.pos;
  moveRescueShip(boat,.05);
  if(sweepFlightSolids(start,boat.pos,0,{craft:boat,solids:[gate],route:true,radius:vesselReach(boat)}))hits++;
 }`);
 assert.equal(run('hits'),0);
 assert.equal(run('s.evacuated.length'),3);
 assert.ok(run('boats.every(e=>V.dot(V.basis(e.yaw,e.pitch)[2],[0,0,1])>.995)'));
});

test('Kade and Ward lead into the return gate, emerge aligned and keep their saved bearings',()=>{
 const run=launch();
 run(`const gate=rescueGate();
 Object.assign(r,{clock:240,blockedAt:58,heard:['wakeLights','guardDownriver','manualHelm','gap','gatePassage']});
 p.striderFell=true;rescuePhase('open');
 const wing=()=>['kade','ward'].map(expeditionShip);
 flight.yaw=flight.pitch=flight.roll=0;flight.direction=V.basis(0,0,0);
 flight.pos=rescueGateOffset([0,0,-1200]);flight.vel=[0,0,150];
 flight.auto=gate.id;flight.autoMode='dock';
 for(const [i,e] of wing().entries()){
  e.pos=V.add(flight.pos,[i?-85:85,30,i?80:100]);e.vel=flight.vel.slice();
 }
 let hits=0;
 for(let i=0;i<153;i++){
  flight.pos=V.add(flight.pos,[0,0,7.5]);
  for(const e of wing()){
   const start=e.pos;
   moveRescueShip(e,.05);
   if(sweepFlightSolids(start,e.pos,0,{craft:e,solids:[gate],route:true,radius:vesselReach(e)}))hits++;
  }
 }
 const led=wing().every(e=>e.pos[2]>gate.pos[2]&&Math.abs(e.pos[0]-gate.pos[0])<25&&V.basis(e.yaw,e.pitch)[2][2]>.999);
 manualFlight();focusId=gate.id;keyFlight('F3',{});
 for(let i=0;!transit&&i<120;i++)updateFlight(.05);`);
 assert.equal(run('hits'),0);
 assert.ok(run('led&&transit?.e===gate'));
 run(`const reopen=()=>{save();startPilot('classic')};
 reopen();for(let i=0;transit&&i<300;i++)updateTransit(.05);
 const aligned=()=>wing().every((e,i)=>dist(e.pos,mountToWorld([i?45:-45,0,-14],flight.pos,flight.direction,1))<4&&
   V.dot(V.basis(e.yaw,e.pitch,e.roll)[2],flight.direction[2])>.999);`);
 assert.ok(run("p.system==='New York'&&p.mission.step===9&&aligned()"));
 run('for(let i=0;i<40;i++)updateFlight(.05)');
 assert.ok(run('aligned()'));
 run(`const pose=()=>JSON.stringify(wing().map(e=>[e.pos,e.vel,e.yaw,e.pitch]));
 wing()[0].pos[1]+=20;wing()[1].pitch+=.15;
 const held=pose();reopen();`);
 assert.equal(run('pose()'),run('held'));
});
