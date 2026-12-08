import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function sector(){
 const {run}=game();run(`p=newPilot('free');p.system='Omicron Theta';p.port=null;spawnLocal();enterFlight();
 const trade=n=>currentPatrolRoute('ew04/corsairs'+n),crew=()=>world.filter(e=>!e.dead&&e.thetaJob),state=p.saffronPatrols={system:p.system,next:0,wait:{}};
 function choose(n,rolls){const r=trade(n);flight.pos=V.mix(...r.legs[0],.5);
 const normal=Math.random;Math.random=()=>rolls.length?rolls.shift():.7;
 try{return thetaEncounter(r,0,state,world.filter(q=>isFlightVessel(q)&&dist(q.pos,flight.pos)<3750),[])}finally{Math.random=normal}}
 const fits=e=>[e.npcHull.registry,e.pilotLevel,U.guns[e.gunLoadout[0]].registry,e.gunLoadout.length,e.turretLoadout.map(i=>U.guns[i].registry),e.disruptorStock,e.mineStock];
 const saved=()=>crew().map(e=>[e.patrolSlot,e.thetaJob,e.patrolLeg,e.patrolReverse,e.pilotLevel,e.health,e.mineStock,fits(e),e.pos,e.vel]);`);
 return run;
}

test('nine more cylinders connect three actual jump holes to Freeport 9 and close the southern attack circuit',()=>{
 const run=sector();
 assert.deepEqual(JSON.parse(run("JSON.stringify([1,2,3].map(n=>{const r=trade(n),gate=laneRoutePort('hole:'+r.hole);return [gate.destination,Math.round(dist(r.legs[0][0],laneRoutePort('Freeport 9').pos)),Math.round(dist(r.legs.at(-1)[1],gate.pos))]}))")).map(([name,port,hole])=>[name,port<1000,hole<1000]),[['Sigma-17',true,true],['Omega-41',true,true],['Omicron Gamma',true,true]]);
 assert.ok(run("activePatrolSegments().length===20&&trade(4).guideLegs.every((l,i)=>dist(l[1],trade(4).guideLegs[(i+1)%5][0])===0)"));
 assert.ok(run("patrolMapWeights.get('ew04/corsairs1').length===2&&patrolMapWeights.get('ew04/corsairs3').length===1"));
});
test('Zoner freighter and independent trader can coexist and their original ships, stores and escort levels survive Continue',()=>{
 const run=sector();
 assert.ok(run("choose(1,[.1,.1,.99,.1])&&choose(1,[.9,.9])&&!choose(1,[0])"));
 const manifest=JSON.parse(run("JSON.stringify(crew().map(fits))"));
 assert.deepEqual(manifest[0],['Dromedary',16,'Helios',2,Array(5).fill('Helios Turret'),0,20]);
 assert.deepEqual(manifest.map(w=>w[1]),[16,16,15,15,16]);
 assert.deepEqual(manifest[1],['Eagle',16,'Fury 3',6,['Fury 2 Turret'],5,20]);
 assert.deepEqual(manifest.at(-1),['Titan',16,'Salamanca Mk II',6,['Angelito Mk II Turret'],5,5]);
 run("crew()[0].health-=9;crew()[1].mineStock=12;crew().at(-1).cargo={Gold:3};const before=JSON.stringify(saved());save();startPilot('free')");
 assert.ok(run("JSON.stringify(saved())===before&&crew().slice(0,-1).every(e=>Object.keys(npcCargo(e)).length===0)&&npcCargo(crew().at(-1)).Gold===3"));
});
test('the Gamma assault draws a Titan with two or three independently fitted Centurions, while the commercial path draws one Titan',()=>{
 const run=sector();
 run("choose(4,[.9,.9]);const assault=world.filter(e=>e.saffronPatrol===trade(4).key);");
 assert.deepEqual(JSON.parse(run("JSON.stringify(assault.map(e=>[e.npcHull.registry,e.pilotLevel,e.gunLoadout.map(i=>U.guns[i].registry)]))")),
 [['Titan',16,[...Array(4).fill('Salamanca Mk II'),'Salamanca 1','Salamanca 1']],...Array(3).fill(['Centurion',15,['Salamanca 1','Salamanca 1',...Array(4).fill('Angelito Mk III')]])]);
 run("assault.forEach(e=>e.dead=true);choose(3,[.1]);const trader=crew()[0];");
 assert.ok(run("crew().length===1&&trader.thetaJob==='trader_job'&&trader.npcHull.registry==='Titan'"));
});
test('a station-bound trader physically docks, keeps its remaining dwell across Continue, launches and exits at the real hole',()=>{
 const run=sector();run(`choose(2,[.99,.1]);let e=crew()[0];const port=laneRoutePort('Freeport 9');e.patrolReverse=true;e.patrolLeg=0;e.pos=V.add(port.pos,[0,0,port.r+110]);e.thetaTerminal=true;
 flySaffronPatrol(e,.05);let t=0;while(t++<3000&&e.npcPort?.phase!=='docked')updateNpcPort(e,.05);
 updateNpcPort(e,.25);const pause=e.npcPort&&[e.npcPort.phase,e.npcPort.age,e.npcPort.duration];
 save();startPilot('free');e=crew()[0];const resumedService=e.npcPort&&[e.npcPort.phase,e.npcPort.age,e.npcPort.duration];
 t=0;while(t++<3000&&e.npcPort)updateNpcPort(e,.05);
 const left=!e.patrolReverse&&!e.thetaTerminal&&!e.docked&&e.patrolLeg===0;
 const r=trade(2),mouth=thetaPatrolDestination(e,r);e.patrolLeg=1;e.thetaTerminal=true;e.pos=holeDockMount(mouth);
 flySaffronPatrol(e,.05);`);
 assert.ok(run("pause[0]==='docked'&&pause[2]>=20&&pause[2]<=30&&JSON.stringify(resumedService)===JSON.stringify(pause)&&left&&e.dead"));
});

test('trade, escort and assault jobs retain distinct original damage breakoffs',()=>{
 const run=sector();
 run(`choose(1,[.1,.1,.99,.1]);const [hauler,escort]=crew();hauler.health=hauler.maxHealth*.5;hauler.shield*=.5;
 const half=thetaDamageBreakoff(hauler);hauler.health-=1;const wounded=thetaDamageBreakoff(hauler);escort.shield=0;escort.health=1;
 const steady=thetaDamageBreakoff(escort);crew().forEach(e=>e.dead=true);choose(4,[.9,.9]);const [lead,wing]=crew();
 lead.health=lead.maxHealth*.15;lead.shield*=.15;wing.health=wing.maxHealth*.15;wing.shield*=.15;
 const a=thetaDamageBreakoff(lead),b=thetaDamageBreakoff(wing);wing.health=wing.maxHealth;wing.shield=wing.maxShield;lead.fleeing=true;`);
 assert.ok(run('!half&&wounded&&!steady&&!a&&b&&thetaDamageBreakoff(wing)'));
});

test('the southern attack chooses an indexed physical Gamma approach and follows it after Continue',()=>{
 const run=sector();run(`choose(4,[.1,.9,.5]);let captain=crew()[0];const route=trade(4),mouth=thetaPatrolDestination(captain,route);
 const assigned=captain.thetaEnd,indices=[route.guideLegs[0][0],...route.guideLegs.map(l=>l[1])].flatMap((pos,i)=>dist(pos,mouth.pos)<5000?[i]:[]);
 save();startPilot('free');captain=crew()[0];const same=crew().every(e=>e.thetaEnd===assigned);
 captain.patrolReverse=assigned===0;captain.patrolLeg=assigned===0?0:assigned-1;
 captain.pos=route.guideLegs[captain.patrolLeg][captain.patrolReverse?0:1].slice();flySaffronPatrol(captain,.05);
 const returning=captain.thetaTerminal;captain.pos=holeDockMount(thetaPatrolDestination(captain,route));flySaffronPatrol(captain,.05);`);
 assert.ok(run("indices.join()==='0,1,5'&&indices.includes(assigned)&&same&&returning&&captain.dead"));
});

test('marked path cylinders and wider population requests preserve their separate boundaries and density budgets',()=>{
 const run=sector();run(`const rt=trade(3),q=thetaPopulationZones.find(z=>z.role===rt);
 const overhead=V.add(q.center,[0,2200,0]),distant=V.add(q.center,[0,5700,0]);
 const neighboring=regionalPopulationRequests([q],overhead);const outside=regionalPopulationRequests([q],distant);
 const overlap=regionalPopulationRequests(thetaPopulationZones,[2346,-460,-21865]);`);
 assert.ok(run("!insideSaffronLeg(rt.legs[0],overhead)&&neighboring.length===1&&neighboring[0].budget===3&&neighboring[0].limit===5&&!outside.length"));
 assert.ok(run("overlap.some(r=>r.zone.role.key==='ew04/bounty1')&&overlap.some(r=>r.zone.role===trade(1))&&overlap.every(r=>r.limit===5)"));
});
