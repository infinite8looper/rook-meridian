import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function relief(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1,port:'California Minor'});
 p.mission={source:'story',index:2,n:0,willardRevision:6,system:p.system,step:ClassicStory[2].steps.findIndex(s=>s.kind==='cruiserRun')};
 spawnLocal();finishLaunch();const guard=()=>defenseVessel('guard'),basis=()=>V.basis(guard().yaw,guard().pitch,guard().roll);
 const cards=(g=guard())=>{const result=[];drawPaleGuardFuses({card(...row){result.push(row)}},g,V.basis(g.yaw,g.pitch,g.roll),180);return JSON.stringify(result)};
 `);
 return run;
}
test('the guard lights the seven timed emitters at the relief launch and every chosen running light meets hull plating',()=>{
 const run=relief();
 assert.ok(run('guard()&&guard().burnEpoch!==undefined&&guard().health===720'));
 assert.deepEqual(Array.from(run('paleGuardActions.map(a=>a[0])')),[0,0,0,2.5,5,5,5]);
 assert.ok(run(`const mesh=vesselHullMesh(guard());paleGuardSockets.every((point,i)=>{
 if(!point)return true;const seat=fittedPaleGuardSocket(mesh,i);if(!seat)return false;
 const hit=meshContact(mesh,V.add(seat.pos,V.mul(seat.axis,.001)),V.mul(seat.axis,-1),.002);
 return Math.abs(hit?.distance-.001)<.0001;
 })`));
 const active=run(`const originalSeat=fittedPaleGuardSocket,starts=guard().burnEpoch;
 const samples=[.01,2.499,2.501,4.999,5.001].map(age=>{
  simTime=starts+age;const calls=[];fittedPaleGuardSocket=(mesh,id)=>{calls.push(id);return originalSeat(mesh,id)};
  cards();return calls.length;
 });fittedPaleGuardSocket=originalSeat;samples`);
 assert.deepEqual(Array.from(active),[3,3,4,4,7]);
 assert.ok(run(`const intact=guard().health;simTime+=7;const mature=JSON.parse(cards());
 mature.some(c=>c[0]==='art/fx-detonation.webp')&&mature.some(c=>c[0].startsWith('vent-smoke/'))&&guard().health===intact`));
});
test('the flight harness accepts real burning sockets in the berth view and rejects unrelated sprites',()=>{
 const run=relief();
 run('simTime+=8;drawPaleGuardFuses(renderer,guard(),basis(),180)');
 assert.throws(()=>run("renderer.card('art/fx-detonation.webp',[0,0,0],3,0,1,.5,false)"),/Unexpected world billboard/);
 run("releaseRepairShips(defenseState());const repairGuard=world.find(e=>e.paleRepairRole==='guard');drawPaleGuardFuses(renderer,repairGuard,V.basis(),180)");
 assert.throws(()=>run("repairGuard.dead=true;renderer.card('art/fx-detonation.webp',[0,0,0],3,0,1,.5,true)"),/Unexpected world billboard/);
});

test('a cold Continue and the surviving repair watch retain burn age and socket selection without healing the hull',()=>{
 const run=relief();
 run(`simTime+=3.75;guard().health=313;const saved=savedPaleGuardBurn(guard()),panels=cards();save();startPilot('classic');`);
 assert.ok(run(`guard().health===313&&JSON.stringify(savedPaleGuardBurn(guard()))===JSON.stringify(saved)&&panels===cards()`));
 run(`releaseRepairShips(defenseState());const live=world.find(e=>e.paleRepairRole==='guard'),posts=cards(live);save();world=world.filter(e=>!e.paleRepairRole);flight.paleRepairsLoaded=false;restoreRepairShips();
 const rebuilt=world.find(e=>e.paleRepairRole==='guard');`);
 assert.ok(run('rebuilt.health===313&&cards(rebuilt)===posts&&savedPaleGuardBurn(rebuilt).age===3.75'));
 run('rebuilt.dead=true');assert.equal(run('cards(rebuilt)'),'[]');
});
test('the guard seen on the earlier convoy has an intact hull and a silent damage rig',()=>{
 const {run}=game();
 assert.ok(run(`p=newPilot('classic');p.system='California';p.chapter=2;p.copperSurvey=p.borderSurvey=1;
 p.mission={source:'story',index:2,system:p.system,step:ClassicStory[2].steps.findIndex(x=>x.kind==='returnPatrol'),passage:{stationOrders:true}};
 spawnLocal();const bell=buildStationGuard();bell.health===720&&bell.burnEpoch===undefined`));
});
