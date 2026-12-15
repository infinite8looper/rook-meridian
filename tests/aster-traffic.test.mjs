import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function survey(){
 const {run}=game();
 run(`arrive('Kepler');flight.pos=V.add(asterTradeCenter,[80,0,0]);spawnClock=1e6;
 const freight=()=>world.filter(e=>e.asterTrade&&!e.dead);
 const clock=(fleet,double,outbound,senior=.1,wing=.85)=>{
  const random=Math.random;let rolls=[.1,fleet,double,outbound,senior,wing];Math.random=()=>rolls.length?rolls.shift():.4;
  updateAsterTrade(15);Math.random=random;
 };
 const read=e=>[e.name,e.asterLeg,e.pos,e.vel,e.npcLane?.age,npcCargo(e),e.health,e.shield,e.fittingHealth,e.mineStock];`);
 return run;
}
const json=(run,expr)=>JSON.parse(run('JSON.stringify('+expr+')'));

test('only the surveyed southern lane box rolls the complete D8 table at the 15-second cadence',()=>{
 const run=survey();
 assert.ok(run(`(()=>{const bx=[Math.cos(asterTradeYaw),0,-Math.sin(asterTradeYaw)],bz=[Math.sin(asterTradeYaw),0,Math.cos(asterTradeYaw)];
  return [[bx,259.9,true],[bx,260.1,false],[[0,1,0],260,true],[[0,1,0],261,false],[bz,19009,true],[bz,19011,false]]
   .every(([axis,n,yes])=>insideAsterTrade(V.add(asterTradeCenter,V.mul(axis,n)))===yes)})()`));
 assert.ok(run("const here=flight.pos;flight.pos=asterLaneEnd(false,true).pos;!updateAsterTrade(30)&&!p.asterTraffic"));
 assert.ok(run("flight.pos=here;Math.random=()=>.33;updateAsterTrade(14.9)&&!freight().length&&updateAsterTrade(.11)&&!freight().length&&p.asterTraffic.wait===15"));
 assert.ok(run("Math.random=()=>.1;updateAsterTrade(14.95)&&!freight().length&&updateAsterTrade(.06)&&freight().length===2"));
 assert.ok(run("p.mission={};!updateAsterTrade(60)&&freight().length===2"));
 assert.ok(run("p.mission=null;delete p.outerWreckSurveys.Kepler;!updateAsterTrade(60)"));
});

test('all four weighted companies use the D8 carrier, optional D8 Hawk and D7 Startracker loadouts',()=>{
 for(const [roll,company] of [[.25,'Kishiro Technologies'],[.26,'Synth Foods'],[.42,'Samura Industries'],[.68,'Universal Shipping']]){
  const run=survey();
  run(`clock(${roll},.3,.1);const [lead,senior,junior,wing]=freight();`);
  assert.deepEqual(json(run,'freight().map(e=>[e.faction,e.pilotLevel,e.asterTrade])'),[[company,8,'transport'],[company,8,'escort'],[company,7,'wing'],[company,7,'wing']]);
  assert.deepEqual(json(run,'freight().map(e=>npcWeaponMounts(e).map(m=>U.guns[m.index].registry))'),[
   ['Freight train turret','Freight train turret','Freight train turret','Freight train turret','Transport U3 turret'],
   Array(4).fill('Adv. Flashpoint'),['Flashpoint','Flashpoint','Heavy Starbeam'],['Flashpoint','Flashpoint','Heavy Starbeam']]);
  assert.deepEqual(json(run,'freight().map(e=>[e.maxHealth,e.maxShield,e.mineStock,e.disruptorStock,e.cmStock])'),
   [[120,0,0,0,0],[211,231,20,5,20],[115,123,0,0,20],[115,123,0,0,20]]);
  assert.ok(run("scanShip(lead)&&lead.scanReport.role==='Freight transport'&&lead.scanReport.weapons.length===5&&lead.scanReport.destination.includes('Colorado')&&Object.keys(lead.scanReport.cargo).length===1"));
  assert.ok(run("!!p.notebook[JSON.stringify(['encounterHull','aster-corporate-transport'])]"));
 }
});

test('the two-carrier permutation is atomic under the six-ship limit and files separate hulls through the rings',()=>{
 const run=survey();
 assert.ok(run(`const rng=Math.random;Math.random=()=>.8;const s={next:0};spawnAsterTrade(s,2);!freight().length&&s.next===0`));
 assert.ok(run("spawnAsterTrade(s,3);Math.random=rng;freight().length===3&&freight().every(e=>!e.asterOutbound&&e.npcLane)"));
 assert.deepEqual(json(run,'freight().map(e=>e.asterTrade)'),['transport','transport','wing']);
 assert.ok(run(`const squad=freight();for(let i=0;i<240;i++){
  for(const e of squad)if(!updateNpcLane(e,.05))flyAsterTrade(e,.05);
  if(dist(squad[0].pos,squad[1].pos)<70)throw Error('carriers overlap at '+i);
 }true`));
});

test('a scannable convoy survives a mid-lane save and crosses the physical freeport interchange and northern gate',()=>{
 const run=survey();run("clock(.71,.85,.9,.1,.9);const saved=freight();saved[0].fittingHealth={t0:0};saved[0].health-=8;saved[0].cargoAge={Water:11};const initial=JSON.stringify(saved.map(read));save();startPilot('free')");
 assert.equal(run('JSON.stringify(freight().map(read))===initial'),true);
 assert.ok(run("freight().every(e=>getE(e.npcLane.entry)?.laneRoute.startsWith('gate:Colorado'))"));
 assert.ok(run(`const journeys=new Map(freight().map(e=>[e,new Set()]));const last=[];
  for(let i=0;i<1800&&freight().length;i++)for(const e of freight()){
   journeys.get(e).add(e.asterLeg);if(!updateNpcLane(e,.1))flyAsterTrade(e,.1);
   if(e.dead)last.push(dist(e.pos,asterTradeGate(e).pos));
  }
  journeys.size===4&&[...journeys.values()].every(v=>['south','cross','north','gate'].every(x=>v.has(x)))&&last.length===4&&Math.max(...last)<22`));
 assert.ok(run("save();startPilot('free');!freight().length"));
});

test('a disabled next ring releases freight, and the F4 berth follows a surviving group member after reload',()=>{
 const run=survey();
 run("clock(.1,.85,.25,.1,.1);const [lead,two,guard]=freight();flight.pos=V.add(two.pos,[40,0,-90]);maneuver('formation',two);");
 assert.equal(run("flight.auto===lead.id&&JSON.stringify(asterPlayerSeat(lead))===JSON.stringify([26,50,-13])"),true);
 assert.ok(run("save();startPilot('free');flight.auto===freight()[0].id&&flight.autoMode==='formation'"));
 assert.ok(run("const [first,next]=freight();first.dead=true;releasePatrolLeader(first);flight.auto===next.id"));
 assert.ok(run("const disabled=getE(next.npcLane.entry);damageLane(disabled,200);updateNpcLane(next,.1)&&!next.npcLane"));
 assert.ok(run("const from=next.pos;flyAsterTrade(next,.1);dist(from,next.pos)>0&&dist(from,next.pos)<60"));
 assert.ok(run("recordAggression(next);freight().every(e=>e.retaliating)"));
 assert.ok(run("const damagedKey=gridKey(disabled),left=disabled.disabledUntil-simTime;save();startPilot('free');const damaged=gridRing(damagedKey);laneOffline(damaged)&&damaged.laneHull===0&&Math.abs(damaged.disabledUntil-simTime-left)<1e-7"));
});

test('the Hawk can lay its fitted mine, and an active mine retains its owner and remaining life across reload',()=>{
 const run=survey();
 run(`clock(.1,.2,.2,.1,.1);const hawk=freight().find(e=>e.asterTrade==='escort');
  hawk.npcLane=null;hawk.yaw=0;hawk.pitch=0;hawk.vel=[0,0,0];hawk.mineDelay=0;flight.pos=V.add(hawk.pos,[0,0,-105]);recordAggression(hawk);
  layPatrolMine(hawk,.01,'mooring');`);
 assert.ok(run("const active=world.find(e=>e.asterMine);!!active&&hawk.mineStock===19&&active.ownerId===hawk.id&&active.damageOwner===hawk.damageId"));
 assert.ok(run("const minePos=active.pos.slice(),remaining=active.life;save();startPilot('free');const mine=world.find(e=>e.asterMine),owner=getE(mine.ownerId);owner.asterTrade==='escort'&&owner.mineStock===19&&owner.retaliating&&mine.damageOwner===owner.damageId&&dist(mine.pos,minePos)===0&&remaining===mine.life"));
});

test('the freeport calls its D8 Zoner guard and lower-level wings on the local clock and keeps their route through reload',()=>{
 const run=survey();run(`flight.pos=V.add(asterFreeportCenter,[0,900,0]);const guard=()=>world.filter(e=>e.asterLeg==='guard'&&!e.dead);
  const tickGuard=(dt,roll)=>{const random=Math.random;let i=0;Math.random=()=>roll[i++]??.5;
   try{return updateAsterFreeport(dt)}finally{Math.random=random}};
 `);
 assert.ok(run('insideAsterFreeport(V.add(asterFreeportCenter,[4000,0,0]))&&!insideAsterFreeport(V.add(asterFreeportCenter,[4001,0,0]))'));
 assert.ok(run('tickGuard(9.9,[0])&&!guard().length&&tickGuard(.11,[.36])&&!guard().length'));
 assert.ok(run('tickGuard(10,[.01,.9])&&guard().length===3'));
 assert.deepEqual(json(run,'guard().map(e=>[e.pilotLevel,U.ships[e.hullIndex].registry,e.faction])'),
  [[8,'Hawk','Zoners'],[7,'Startracker','Zoners'],[7,'Startracker','Zoners']]);
 assert.ok(run(`const oldPos=guard()[0].pos.slice();
  for(let i=0;i<200;i++)for(const e of guard())flyAsterTrade(e,.05);
  dist(oldPos,guard()[0].pos)>500&&guard().every(e=>insideAsterFreeport(e.pos))`));
 assert.ok(run(`const pos=guard()[1].pos.slice(),leg=guard()[1].guardLeg,label=guard()[1].name;
  guard()[0].cmStock=6;const wait=p.asterTraffic.portWait;save();startPilot('free');
  guard().length===3&&guard()[0].cmStock===6&&guard()[1].name===label&&guard()[1].guardLeg===leg&&dist(guard()[1].pos,pos)<.001&&p.asterTraffic.portWait===wait`));
 assert.ok(run('guard()[0].dead=true;const survivor=guard()[0],before=survivor.pos.slice();flyAsterTrade(survivor,.1);dist(survivor.pos,before)>5'));
});

test('the three station guards keep momentum through a turn and close gently on their moving slots',()=>{
 const run=survey();
 run(`flight.pos=V.add(asterFreeportCenter,[0,900,0]);
  Math.random=()=>.9;spawnAsterGuard({next:44},3);
  const group=world.filter(e=>e.asterLeg==='guard'&&e.asterGroup===44);
  const lead=group[0],next=asterGuardPoint(44,lead.guardLeg),ahead=V.unit(lead.vel);
  const frame=V.basis(lead.yaw,lead.pitch,lead.roll);
  lead.pos=V.sub(next,V.mul(ahead,96));
  for(const wing of group.slice(1)){
   const slot=mountToWorld(asterZonerSeats[wing.asterSlot-1],lead.pos,frame,1);
   wing.pos=V.add(slot,V.mul(ahead,3));
  }
  let jump=0,turn=0;
  for(let i=0;i<420;i++)for(const e of group){
   const before=e.vel.slice(),heading=e.yaw;
   flyAsterTrade(e,1/60);
   jump=Math.max(jump,dist(e.vel,before));
   turn=Math.max(turn,Math.abs(normAngle(e.yaw-heading)));
  }`);
 assert.equal(run('group.length'),3);
 assert.ok(run('jump<9&&turn<=.041'));
 assert.ok(run(`group.slice(1).every(w=>dist(w.pos,mountToWorld(asterZonerSeats[w.asterSlot-1],
  lead.pos,V.basis(lead.yaw,lead.pitch,lead.roll),1))<4)`));
});

test('freeport trade rolls feed four corporate carriers or Zoner freight into the working gate routes',()=>{
 const run=survey();run(`flight.pos=V.add(asterFreeportCenter,[0,910,0]);
  const area=(rolls)=>{const orig=Math.random;Math.random=()=>rolls.shift()??.9;
   try{return updateAsterFreeport(10)}finally{Math.random=orig}};
  const atPort=()=>world.filter(e=>e.asterTrade&&!e.dead);
  const depart=(group)=>{for(let i=0;i<1400&&!group.every(e=>e.dead);i++)for(const e of group)if(!e.dead&&!updateNpcLane(e,.1))flyAsterTrade(e,.1)};
 `);
 for(const [pick,fleet] of [[.25,0],[.26,1],[.42,2],[.68,3]]){
  assert.ok(run(`area([.04,${pick},.2,.15,.9,.1]);const grp${fleet}=atPort();grp${fleet}.length===1&&grp${fleet}[0].faction===asterCarriers[${fleet}]&&grp${fleet}[0].asterLeg==='cross'&&npcCargo(grp${fleet}[0])`));
  assert.ok(run(`depart(grp${fleet});grp${fleet}.every(e=>e.dead&&dist(e.pos,asterTradeGate(e).pos)<22)`));
 }
 assert.ok(run("area([.26,.9,.1,.85]);const zoners=atPort();zoners.map(e=>e.asterTrade).join()==='freighter,escort,wing,wing'&&zoners.every(e=>!e.asterOutbound)"));
 assert.ok(run("for(const e of zoners)flyAsterTrade(e,.1);save();startPilot('free');const restored=atPort();restored.length===4&&restored.every(e=>e.asterLeg==='cross');"));
 assert.ok(run("depart(restored);restored.every(e=>e.dead&&dist(e.pos,laneRoutePort('gate:Shikoku').pos)<22)"));
 assert.ok(run("flight.pos=asterLaneEnd(true,false).pos;!updateAsterTrade(15,true)&&updateAsterFreeport(.1)"));
 assert.ok(run("flight.pos=asterLaneEnd(false,false).pos;!updateAsterFreeport(20)&&updateAsterTrade(.1,false)"));
});
