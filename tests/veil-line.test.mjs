import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

// The clearing at Veil-13, once Hasumi has sent the wing in.
function fight(){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=9;p.brassSpireSurvey=p.veilSurvey=p.forgeSurvey=1;p.system='Sigma-13';p.port=null;
 p.mission={source:'story',index:9,step:2,n:0,system:p.system,kesselRevision:2,veilCrossing:{serpent0:{health:310,shield:23}}};
 spawnLocal();enterFlight();
 let s=expeditionState(),r=s.veilFleet;const craft=role=>expeditionShip(role);
 flight.pos=veilBattle.slice();craft('hasumi').pos=flight.pos.slice();
 r.heard.push('veilStrike');updateVeilFleet(s,.05);clearFlightTarget();
 const shots=[],bolt=launchBolt;
 launchBolt=function(pos,vel,shot){if(shot?.victim===flight.id&&getE(shot.source)?.capital)shots.push(getE(shot.source).expeditionRole);return bolt.apply(this,arguments)};
 const by=(role,x=0,y=500)=>{flight.pos=V.add(craft(role).pos,[x,y,0]);flight.vel=[0,0,0];craft('hasumi').pos=V.add(flight.pos,[200,0,0])};
 // Only the line moves, so nobody else's fire decides the result.
 const line=n=>{shots.length=0;for(let i=0;i<n*20;i++){s.age+=.05;simTime+=.05;for(const e of expeditionHostiles().filter(e=>e.veilPicket==='line'))moveVeilBattleShip(e,s,.05)}return [...new Set(shots)]};
 const look=e=>{const d=V.unit(V.sub(e.pos,flight.pos));flight.yaw=Math.atan2(d[0],d[2]);flight.pitch=Math.asin(d[1]);flight.roll=0;flight.direction=V.basis(flight.yaw,flight.pitch,0);renderer.cam=null};`);
 return run;
}

test('only the ship Rook picks fires at him, and a new pick moves the fire at once',()=>{
 const run=fight();
 run(`focusId=craft('line2').id;by('line2')`);
 assert.deepEqual([...run('line(8)')],['line2']);
 run(`flight.pos=V.add(V.mix(craft('line2').pos,craft('line3').pos,.5),[0,500,0]);line(1);focusId=craft('line3').id`);
 assert.deepEqual([...run('line(3)')],['line3']);
 // A fighter in the sight leaves the fire where it was.
 run(`focusId=craft('picket4').id`);
 assert.deepEqual([...run('line(5)')],['line3']);
});

test('the next ship waits a few seconds after a loss, and after Rook leaves one behind',()=>{
 const run=fight();
 run(`focusId=craft('line2').id;by('line2');line(8);hurt(craft('line2'),1e6);clearFlightTarget();by('line4')`);
 assert.equal(run('line(3.9).length'),0);
 assert.equal(run('line(8).length'),1);
 const far=fight();
 far(`for(const role of ['line4','line5','line1','line0'])craft(role).pos=V.add(craft('line2').pos,[0,0,9000]);
 craft('line3').pos=V.add(craft('line2').pos,[3000,0,0]);focusId=craft('line2').id;by('line2');line(8);by('line3')`);
 assert.equal(far('line(3.9).length'),0);
 assert.deepEqual([...far('line(8)')],['line3']);
 far('by("line2",-9000)');
 assert.equal(far('line(8).length'),0);
});

test('each ship burns and loses a gun at sixty percent hull, and the last at thirty',()=>{
 const run=fight();
 for(const role of ['line2','line0']){
  run(`var e=craft('${role}');e.shield=0;focusId=e.id;by('${role}')`);
  for(const [share,fires,guns] of [[.61,0,2],[.6,2,1],[.31,2,1],[.3,6,0]]){
   run(`e.health=e.maxHealth*${share};line(.1)`);
   assert.deepEqual([...run('[deckFireCount(e),deckGunMounts(e).length]')],[fires,guns],role+' '+share);
  }
  assert.equal(run('line(8).length'),0,'a silent ship fired');
  assert.match(run('gunDeckStage(e).left'),/^Hull 30% · her guns are silent$/);
 }
});

test('the plate asks for the trigger once the ship is in the sight, and for F2 when she is not',()=>{
 const run=fight();
 const plate=()=>run('refreshPlate()');
 run(`var e=craft('line2');focusId=e.id;by('line2',450,120);look(e);
 const refreshPlate=()=>taskLine({...hostileTask(e),goal:''},'keyboard')`);
 assert.match(plate(),/^IDS Salter · .*J/);
 assert.equal(run('hostileTask(e).action.command'),'fire');
 run('flight.yaw+=.6;flight.direction=V.basis(flight.yaw,flight.pitch,0)');
 assert.equal(run('hostileTask(e).action.command'),'goto');
run('by("line2",3000,300);look(e)');
 assert.equal(run('hostileTask(e).action.command'),'goto');
});

test('Hasumi’s run goes ahead whichever ships fall',()=>{
 for(const fallen of [['line2','line3','line4','line5'],['line0'],['line1'],[0,1,2,3,4,5,6,7].map(i=>'picket'+i)]){
  const run=fight();
  run(`for(const role of ${JSON.stringify(fallen)})hurt(craft(role),1e6);updateVeilFleet(s,.05);updateVeilFleet(s,6.1)`);
  assert.ok(run(`r.recalled&&s.phase==='withdraw'&&obj()===kesselPortal()`),fallen.join());
 }
});

test('a save made mid-fight keeps guns and fires, and one from before keeps its share of hull',()=>{
 const run=fight();
 run(`const reload=()=>{p=JSON.parse(JSON.stringify(p));spawnLocal();s=expeditionState();r=s.veilFleet};
 var e=craft('line2');e.shield=0;e.health=e.maxHealth*.5;focusId=e.id;by('line2');line(1);save();reload();e=craft('line2')`);
 assert.deepEqual([...run('[e.health,e.maxHealth,e.shield,deckGunMounts(e).length,r.leadShip]')],[2300,4600,0,1,'line2']);
 run(`{const old=p.mission.expeditionState.ships.line2;for(const key of ['hullRating','batteries','batteryReload','fittingHealth'])delete old[key];old.health=1225;
 delete p.mission.expeditionState.veilFleet.leadShip;delete p.mission.expeditionState.veilFleet.leadAt}reload();e=craft('line2')`);
 assert.deepEqual([...run('[e.health,e.maxHealth,e.shield]')],[2300,4600,0]);
 run('line(1)');assert.equal(run('deckGunMounts(e).length'),1);
});
