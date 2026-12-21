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
