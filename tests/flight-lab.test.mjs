import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {game} from '../scripts/play/seed-chapter.mjs';
import {newSortie,rehearse,labPage} from '../scripts/play/flight-lab.mjs';

test('practice has its own transient save store and dispatches only on loopback',()=>{
 const html=labPage('<head></head><script src="src/rook-meridian.js?v=test"></script>');
 const script=html.split('<script>')[1].split('</script>')[0];
 for(const hostname of ['127.0.0.1','example.org']){
  const saves=new Map(),window={localStorage:saves};
  let start;
  runInNewContext(script,{location:{hostname},window,document:{addEventListener:(name,fn)=>{start=fn}}});
  if(hostname==='example.org'){
   assert.equal(start,undefined);assert.equal(window.localStorage,saves);
  }else{
   assert.equal(typeof start,'function');
   window.localStorage.setItem('practice','test');
   assert.equal(window.localStorage.getItem('practice'),'test');
   assert.equal(saves.size,0);
  }
 }
});

test('live practice uses actual braking, gun, tractor, camera and launcher handlers',()=>{
 const {run}=game({startFree:false});
 run(newSortie+';'+rehearse+';newSortie("chase");const savedStep=updateFlight;rehearse("strafe");');
 run('for(let i=0;i<18;i++)updateFlight(1/60)');
 assert.ok(run('flight.sideThrust>0&&!keys.has("KeyD")&&savedStep===updateFlight'));
 run('updateFlight(1/60);rehearse("volley");rehearse("retrieve")');
 assert.ok(run('flight.sideThrust<0&&bolts.length===1&&flight.tractorTargets.size===1'));
 run('rehearse("view");const stock=p.missiles;rehearse("dart");rehearse("dart")');
 assert.ok(run('flight.view==="cockpit"&&bolts.at(-1).missileModel&&p.missiles===stock-1'));
});

test('both impact angles use the same surviving fighter and contact clock',async()=>{
 const {dartContact}=await import('../scripts/play/flight-lab.mjs');
 const {run}=game({startFree:false});
 run(newSortie+';'+dartContact+';newSortie("chase");const originalRand=Math.random,shot=dartContact();');
 assert.equal(run('shot.tick'),384);
 assert.ok(run('shot.mark.shield>0&&shot.mark.shield<90&&shot.mark.health>0&&bolts.length===0'));
 assert.ok(run('originalRand===Math.random&&eventsFX.some(f=>f.cap?.body===shot.mark)'));
 const first=run('shot.camera(18,false)');
 assert.notDeepEqual(first.eye,run('shot.camera(18,true).eye'));
 assert.ok(run('eventsFX.every(f=>f.age===.3)&&worldClock===.3'));
 run('shot.camera(72,false)');
 assert.deepEqual(first,run('shot.camera(18,false)'));
});

for(const dart of [false,true])test((dart?'Dart':'Waylark')+' restores the correct moving emitter after a backward seek',async()=>{
 const {driveTake}=await import('../scripts/play/flight-lab.mjs');
 const {run}=game({startFree:false});
 run(newSortie+';'+driveTake+`;newSortie("chase");
 const take=driveTake(${dart});
 Object.assign(renderer,{gl:true,mesh(){},glow(){},project:()=>({x:.5,y:.5,z:5})});
 function record(frame,reverse){
  take.camera(frame,reverse);
  renderer.jets=[];
  if(take.round)drawFlyingRound(renderer,take.round);
  else drawManeuverJets(renderer,flight,shipMesh(ship().model));
  const trace=[];
  for(const jet of renderer.jets)visitDrivePackets(jet,(p,d,w,h,c,a)=>trace.push([p,d,w,h,c,a]));
  return trace;
 }`);
 const key=dart?166:28;
 const expected=run('for(let i=0;i<'+key+';i++)record(i,false);record('+key+',false)');
 assert.ok(expected.length>0);
 run('record(take.samples.length-1,false)');
 assert.deepEqual(run('record('+key+',true)'),expected);
 assert.ok(run('record(0,false).length===0'));
 if(dart)assert.ok(run('take.round.speed<31&&take.round.age===0'));
 else assert.ok(run('flight.sideThrust===0&&flight.engineKill'));
});
