import assert from 'node:assert/strict';
import test from 'node:test';
import {census} from '../scripts/play/task-census.mjs';

// Every story step must name its task and a control that does something. The
// census follows the plate through the shipped flight and input code.
const rows=[...census('classic',{from:7}),...census('register')];

test('no story step leaves the pilot without a task or a working control',()=>{
 assert.equal(rows.length,91);
 assert.deepEqual(rows.filter(r=>r.problems.length).map(r=>r.id+' '+r.problems.join('; ')),[]);
 // Only a broadcast covers the plate. It has its own marked controls.
 assert.deepEqual(rows.filter(r=>!r.scene&&!(r.goal&&r.first)).map(r=>r.id),[]);
});

test('a step that waits says so, and every other step names a key',()=>{
 for(const r of rows.filter(r=>!r.scene))
  if(r.state==='wait')assert.match(r.first,/^(Hold|Follow|In transit|Watch|Closing)/,r.id);
  else assert.match(r.first,/\[(HOLD )?\S+\]$/,r.id+' '+r.first);
});
