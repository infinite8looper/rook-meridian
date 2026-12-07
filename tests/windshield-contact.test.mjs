import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function flightWithPod(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:1,system:'Colorado',redMesaSurvey:1,brasswaterSurvey:1,
   mission:{source:'story',index:1,step:3,n:0,system:'Colorado',ashbyRevision:8,
    hunt:{phase:'chase',time:0,chaseTime:0,leg:0,navy:true,ships:{},down:['guard0','guard1','guard2','guard3']}}});
  spawnLocal();enterFlight();const prisoner=huntShip('ashby');prisoner.cruiseDisabled=1;flyAshby(prisoner,.05);
  prisoner.shield=0;hurt(prisoner,prisoner.maxHealth);const pod=obj(),escort=add('traffic','Recovery tender',V.add(pod.pos,[150,0,200]),{model:0,r:8,health:150});
  flight.pos=V.sub(pod.pos,[45,20,300]);focusId=escort.id;pilotCommand('wing');
  ui.getBoundingClientRect=()=>({left:0,top:0,width:1280,height:800});
  renderer.project=pos=>pos===pod.pos?{x:.62,y:.41,z:300}:{x:.1,y:.1,z:-2};
  const onPod={clientX:.62*1280,clientY:.41*800},empty={clientX:120,clientY:80};`);
 return run;
}

test('picking a prisoner on the windshield preserves the escort maneuver and fires no shot',()=>{
 const run=flightWithPod();
 run(`touchShot={x:0,y:0,expires:simTime+.4};consoleCommand('pickcontact');
  const armed=flight.pickingContact&&!touchShot&&consoleMarkup('').includes('cancelpick');
  queueTouchShot(empty);const missed=flight.pickingContact&&target()===escort&&!touchShot;
  queueTouchShot(onPod);const picked=target()===pod&&!flight.pickingContact&&!touchShot;
  const shots=bolts.filter(b=>b.who==='player').length;`);
 assert.deepEqual(Array.from(run("[armed,missed,picked,flight.auto===escort.id,flight.autoMode]")),[true,true,true,true,"formation"]);
 run('updateFlight(1/120)');
 assert.ok(run("pod.health===37.5&&bolts.filter(b=>b.who==='player').length===shots"));
 run('queueTouchShot(onPod)');
 assert.ok(run('!!touchShot'));
});

test('canceling the pick or leaving flight restores the ordinary trigger tap',()=>{
 const run=flightWithPod();
 run("consoleCommand('pickcontact');consoleCommand('cancelpick');const canceled=!flight.pickingContact&&target()===escort&&!touchShot;queueTouchShot(onPod)");
 assert.ok(run('canceled&&!!touchShot'));
 run("consoleCommand('pickcontact');releaseInputs()");
 assert.ok(run("!flight.pickingContact&&!touchShot&&consoleMarkup('').includes('console:Helm')"));
});
