import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function launch(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1,port:'California Minor'});
 p.mission={source:'story',index:2,n:0,willardRevision:6,system:p.system,step:ClassicStory[2].steps.findIndex(st=>st.kind==='cruiserRun')};
 spawnLocal();finishLaunch();
 var lab=()=>defenseStation(),fleet=()=>sunwardFlight().squadron,flag=()=>returnShip('cruiser0'),approach=r=>{flight.pos=V.add(lab().pos,[0,r,0]);flight.vel=[0,0,0]};
 var pose=e=>JSON.stringify([e.pos,e.vel,e.health,e.shield]),recall=()=>{save();startPilot('classic')};`);
 return run;
}

test('from relief launch the lab takes physical fire. An approaching pilot activates the combat group independently of Greyfin',()=>{
 const run=launch();
 run(`var shots=[],launchRound=launchBolt;launchBolt=(pos,vel,shot)=>{if(getE(shot.source)?.awaitingRelief)shots.push(shot.victim);return launchRound(pos,vel,shot)};
 for(let i=0;i<450;i++)updateFlight(.04);
 var incoming=world.filter(e=>e.awaitingRelief&&!e.dead);
 var oldHull=defenseState().hull,oldFire=lab().reachDamage;
 var initial=pose(defenseVessel('gunboat1'));
 hurt(defenseVessel('gunboat1'),1e6,1e6);
 `);
 assert.ok(run('incoming.length===12&&incoming.every(e=>!isHostile(e)&&npcOpponent(e)===lab())'));
 assert.ok(run('shots.length>0&&shots.every(id=>id===lab().id)&&oldHull<900&&oldFire>0.25'));
 assert.equal(run("pose(defenseVessel('gunboat1'))"),run('initial'));
 run('recall()');assert.equal(run('lab().reachDamage'),run('oldFire'));
 run('approach(3000.01);updateSunwardFlight(.02)');assert.equal(run('step().kind'),'cruiserRun');
 run('approach(3000);updateSunwardFlight(.02);updateDefense(.02)');
 assert.ok(run("step().kind==='stationDefense'&&sunwardFlight().phase==='assembly'&&defenseState().marks.player&&!defenseState().flagOnScene&&defenseHostiles().length===12"));
 run("const entered=pose(defenseVessel('gunboat1'));hurt(defenseVessel('gunboat1'),1e6,1e6);defenseImpact(lab(),1e9);recall()");
 assert.ok(run("!defenseVessel('gunboat1')&&lab().reachDamage===1&&defenseState().phase==='battle'"));
 run('for(let i=0;i<240;i++)updateDefense(.5)');
 assert.ok(run("!defenseState().flagOnScene&&!defenseState().bombers&&!fleet().pilotAhead&&sunwardFlight().phase==='assembly'"));
 run('takeHit(1e6);respawn();updateDefense(0)');
 assert.ok(run("mode==='flight'&&sunwardFlight().phase==='assembly'&&pose(defenseVessel('gunboat1'))===entered&&!defenseState().flagOnScene&&defenseState().hull===oldHull"));
 run(`flight.pos=V.add(flag().pos,[0,500,0]);for(let i=0;i<360;i++)updateDefense(.5);
 flag().pos=V.add(lab().pos,[0,2900,0]);updateDefense(.02);for(let i=0;i<121;i++)updateDefense(.5);defenseImpact(lab(),1e9);`);
 assert.ok(run("sunwardFlight().phase==='relief'&&defenseState().flagOnScene&&defenseState().bombers&&defenseState().hull===0&&defenseState().phase==='battle'"));
});

test('a pre-arrival death restores the exterior and each attacker to the saved launch or diversion. Older issued flights keep their pressure objective',()=>{
 const run=launch();
 run(`const launchPose=pose(defenseVessel('fighter3'));defenseImpact(lab(),3000);hurt(defenseVessel('fighter3'),1e6,1e6);
 takeHit(1e6);respawn();`);
 assert.ok(run("mode==='flight'&&pose(defenseVessel('fighter3'))===launchPose&&defenseState().hull===900"));
 run(`defenseImpact(lab(),400);const halfway=defenseState().hull;
 flight.pos=V.add(flag().pos,[0,600,0]);for(let i=0;i<300;i++)updateSunwardFlight(.5);
 const diversionPose=pose(defenseVessel('fighter4'));hurt(defenseVessel('fighter4'),1e6,1e6);defenseImpact(lab(),1e8);recall();takeHit(1e6);respawn()`);
 assert.ok(run("sunwardFlight().phase==='relief'&&pose(defenseVessel('fighter4'))===diversionPose&&defenseState().hull===halfway"));
 run(`delete fleet().stationAssault;sunwardFlight().phase='assembly';approach(2000);updateSunwardFlight(.04);
 defenseImpact(lab(),1e8);const dormant=step().kind==='cruiserRun'&&defenseState().hull===halfway;
 sunwardFlight().phase='relief';updateSunwardFlight(.04);updateDefense(.04);defenseImpact(lab(),1e8)`);
 assert.ok(run("dormant&&defenseState().phase==='inbound'&&defenseState().hull===halfway"));
});
