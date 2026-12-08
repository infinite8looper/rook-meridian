import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function sector(slot='free',chapter=0){
 const {run}=game();
 run(`p=newPilot('${slot}');p.chapter=${chapter};p.system='Omicron Theta';p.port=null;spawnLocal();enterFlight();
 const routes=()=>activePatrolRoutes(),port=()=>laneRoutePort('Freeport 9');
 const hunters=()=>world.filter(e=>!e.dead&&e.saffronPatrol?.startsWith('ew04/bounty'));
 const midpoint=(i,j)=>V.mix(...routes()[i].legs[j],.5);
 function pulse(dt,...rolls){const random=Math.random;Math.random=()=>rolls.length?rolls.shift():.8;
  try{return updateSaffronPatrols(dt)}finally{Math.random=random}}`);
 return run;
}

test('Free Flight and a completed campaign share the three Guild circuits, four passages and physical wrecks',()=>{
 for(const [slot,chapter] of [['free',0],['classic',13]]){
  const run=sector(slot,chapter);
  assert.ok(run("p.thetaPatrolChart===1&&dist(port().pos,[9899,0,-1063])===0"));
  assert.equal(run("JSON.stringify(routes().filter(r=>r.fleet==='hunter').map(r=>[r.zones.length,r.legs.length]))"),'[[3,3],[3,3],[5,6]]');
  assert.ok(run("activePatrolSegments().filter(s=>s.key.startsWith('ew04/bounty')).length===11&&activePatrolSegments().filter(s=>s.key.startsWith('ew04/bounty')).every(s=>s.weights[0][0]==='Bounty Hunters Guild')"));
  assert.ok(run("world.filter(e=>e.kind==='hole').length===4&&world.filter(e=>e.outerWreck).length===2"));
  assert.ok(run("routes().filter(r=>r.fleet==='hunter').every(r=>r.guideLegs.every((l,i)=>dist(l[1],r.guideLegs[(i+1)%r.legs.length][0])===0))"));
  assert.ok(run("routes().every(r=>r.legs.every(([a,b])=>{const m=V.mix(a,b,.5);return insideSaffronLeg([a,b],V.add(m,[0,749.9,0]))&&!insideSaffronLeg([a,b],V.add(m,[0,750.1,0]))}))"));
  run("flight.pos=midpoint(2,5);recordPatrolDiscoveries()");
  assert.equal(run("Object.keys(p.patrolDiscoveries[p.system]).filter(k=>k.startsWith('ew04/bounty3/')).join()"),'ew04/bounty3/1');
 }
 const activeCampaign=sector('classic',12);
 assert.ok(activeCampaign("!p.thetaPatrolChart&&!routes()&&dist(port().pos,[-174,50,620])===0"));
});

test('the patrol heartbeat uses spare regional density and the assault encounter rolls a two- or three-ship wing',()=>{
 const run=sector();run("flight.pos=routes()[1].legs[0][1].slice();pulse(2.99,0);const early=hunters().length;pulse(.01,3/90);const rejected=hunters().length;pulse(3,.031,.99,.9);const first=hunters()");
 assert.ok(run('early===0&&rejected===0&&first.length===3&&first.every(e=>e.cruise&&e.patrolLeg===0)'));
 assert.deepEqual(JSON.parse(run("JSON.stringify(first.map(e=>[e.pilotLevel,e.health,e.shield,e.mineStock,e.cmStock,e.disruptorStock]))")),
  [[16,811,1519,5,20,5],[15,433,811,5,20,5],[15,433,811,5,20,5]]);
 assert.ok(run("first.every(e=>e.npcHull.registry==='Hammerhead'&&e.turretLoadout.map(i=>U.guns[i].registry).join()==='Gunslinger Mk I Turret')"));
 assert.equal(run("first[0].gunLoadout.map(i=>U.guns[i].registry).join()"),Array(6).fill('Reaver Mk II').join());
 assert.equal(run("first[1].gunLoadout.map(i=>U.guns[i].registry).join()"),['Reaver Mk I','Reaver Mk I','Winchester Mk II','Winchester Mk II','Reaver Mk I','Reaver Mk I'].join());
 run("pulse(3,0,0);const overlapping=hunters().length;first.forEach(e=>e.dead=true);pulse(3,0,0);");
 assert.ok(run("overlapping===3&&hunters().length===2"));
});

test('the shared guidance follows the reversed sixth leg; saves preserve the wing, formation and next population heartbeat',()=>{
 const run=sector('classic',13);
 run(`flight.pos=midpoint(2,4);pulse(3,0,.1,.9);const [captain,wing]=hunters(),route=routes()[2];
 captain.pos=route.guideLegs[4][1].slice();captain.patrolReverse=false;flySaffronPatrol(captain,.02);
 flight.pos=mountToWorld(route.playerSlot,captain.pos,V.basis(captain.yaw,captain.pitch,captain.roll),1);
 focusId=captain.id;maneuver('formation',captain);wing.health-=12;wing.cmStock=13;pulse(1.25);
 const state=()=>hunters().map(e=>[e.patrolPlace,e.pos,e.vel,e.patrolLeg,e.patrolReverse,e.health,e.cmStock]);
 const before=JSON.stringify(state()),heart=p.saffronPatrols.heartbeat;
 save();startPilot('classic');`);
 assert.ok(run("hunters()[0].patrolLeg===5&&before===JSON.stringify(state())&&heart===1.75&&p.saffronPatrols.heartbeat===heart"));
 assert.ok(run("getE(flight.auto)===hunters()[0]&&flight.autoMode==='formation'&&dist(port().pos,[9899,0,-1063])===0"));
});

test('an older airborne or docked pilot keeps the nearby berth until the next entry',()=>{
 const run=sector();
 run(`delete p.thetaPatrolChart;p.loc={pos:[-170,55,460],yaw:1,pitch:.01};p.port=null;spawnLocal(true);
 const airborne=port().pos.slice(),old=flight.pos.slice();p.port='Freeport 9';p.loc=null;spawnLocal(true);const docked=port().pos.slice();
 p.port=null;p.loc=null;p.system='Omicron Gamma';spawnLocal();enterFlight();
 const inbound=laneRoutePort('hole:Omicron Theta');flight.pos=inbound.pos.slice();transitStart(inbound);
 for(let i=0;i<350&&transit;i++)updateFlight(.05);`);
 assert.ok(run("dist(airborne,[-174,50,620])===0&&dist(old,[-170,55,460])===0&&dist(docked,airborne)===0"));
 assert.ok(run("p.thetaPatrolChart===1&&dist(port().pos,[9899,0,-1063])===0"));
});

test('a hostile contact leaves a 30-second relief window and nearby friendly traffic consumes density',()=>{
 const run=sector();run(`const middle=routes()[1].legs[0][1];flight.pos=middle.slice();
 const foe=add('enemy','Intercepting corsair',V.add(middle,[340,0,0]),{faction:'Corsairs',aggressed:true});
 pulse(.1,1);foe.dead=true;pulse(2.9,0);for(let i=0;i<9;i++)pulse(3,0);
 const held=hunters().length;const friendly=[0,1,2].map(i=>add('traffic','Local '+i,V.add(middle,[0,0,390+i*30]),{faction:'Zoners'}));
 pulse(3,0);const crowded=hunters().length;friendly[0].dead=true;
 pulse(3,1/90);const atLimit=hunters().length;pulse(3,0,0,.9);`);
 assert.ok(run('held===0&&crowded===0&&atLimit===0&&hunters().length===2'));
});

test('a wing crossing a reserved job area changes seats before any ship is created',()=>{
 const run=sector();run(`const rt=routes()[2],leg=1,middle=midpoint(2,leg),[a,b]=rt.guideLegs[leg];
 flight.pos=middle.slice();const axis=V.unit(V.sub(b,a)),basis=V.basis(Math.atan2(axis[0],axis[2]));
 const first=V.add(a,V.add(V.mul(axis,V.dot(V.sub(middle,a),axis)+950),V.mul(basis[0],-170)));
 const site=V.add(first,V.mul(basis[0],-10020)),seat=mountToWorld(rt.wingOffsets[1],first,basis,1);
 const stockRandom=Math.random;Math.random=()=>.9;let result;
 try{result=placeSaffronWing(rt,leg,{next:0},2,[site])}finally{Math.random=stockRandom}
 `);
 assert.ok(run('dist(first,site)>10000&&dist(seat,site)<10000'));
 assert.ok(run('result&&hunters().length===2&&hunters().every(e=>dist(e.pos,site)>=10000)&&dist(hunters()[0].pos,first)>45'));
});
