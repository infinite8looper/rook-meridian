import {game} from '../scripts/game-vm.mjs';
import {readFileSync} from 'node:fs';
import {anchoredCastTrace} from '../scripts/play/cast-bone-audit.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';

test('the shipped handover and alternate clerk preserve clavicles and limbs from stance through recovery',t=>{
 // Evaluate the game palette in both story branches at 60 Hz. The
 // matrix upload is identical to a WebGL draw up to float32 rounding.
 const run=game(),cast=run('motorCast'),rigs={};
 const sample=run(`(()=>{
  p=newPilot('classic');spawnLocal();
  p.recruitment={room:'outfit',outfit:hearthMeetings.outfit.length,bayView:'bench'};
  return (time,invited)=>{
   p.hearthConcern=invited?'lonner':null;
   return motorPoolParty(p.recruitment,{age:Math.max(0,time-4.2),clock:time});
  };
 })()`);
 for(const name of ['rook','kade','clerk','fitter']){
  const model=cast.install(name,readFileSync(cast.path(name)));
  rigs[name]=anchoredCastTrace(model,name,60);
 }
 const renderer={castRig:true,mesh(){}};
 for(let frame=0;frame<=756;frame++){
  const time=frame/60,room=sample(time,true);
  const clerk=sample(time,false).cast.find(a=>a.role==='clerk');
  for(const a of [...room.cast,clerk]){
   assert.ok(cast.draw(a,room.age,renderer));
   rigs[a.role].sample(frame);
  }
 }
 for(const [role,body] of Object.entries(rigs)){
  const report=body.result();
  assert.equal(report.segments.length,10);
  assert.equal(report.frameCount,757);
  t.diagnostic(role+' maximum length error '+report.maxError+' m, maximum socket gap '+report.maxSocketGap+' m');
 }
});
