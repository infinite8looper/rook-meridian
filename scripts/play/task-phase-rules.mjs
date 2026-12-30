// What the plate may never do beside an order. Shared by tests/task-phases-*.test.mjs.
import assert from 'node:assert/strict';
import {phases,phaseReader} from './task-phases.mjs';

const attack=/^(?:Fire on|Keep firing on|Track|Target|Close on)$/,berth=/^(?:Dock at|Land|Take|Enter|Cross to)$/;
export function readPhases(from,to){
 const {open}=phaseReader();
 return phases().filter(r=>r.ch>=from&&r.ch<=to).map(r=>({id:r.ch+'/'+r.step+' '+r.text,...open(r)})).filter(r=>r.goal!=null);
}
const bad=(rows,test)=>rows.filter(test).map(r=>r.id+' → '+[r.state,r.verb,r.object,r.cap].join(' '));
export function checkPhases(rows){
 assert.deepEqual(bad(rows,r=>r.unresolved||!r.goal),[],'an order without a next step');
 assert.deepEqual(bad(rows,r=>r.silent),[],'a named control that does nothing and says nothing');
 assert.deepEqual(bad(rows,r=>/^(?:act|hold|danger)$/.test(r.state)&&!r.cap),[],'an action without its key');
 assert.deepEqual(bad(rows,r=>/^(?:Wait|Await|Listen|Monitor|Stand by) /.test(r.order)&&!/F[234]|\([NBEOP]\)/.test(r.order+r.hint)&&(attack.test(r.verb)||r.verb==='Go to')),[],'told to wait and to act');
 assert.deepEqual(bad(rows,r=>/^(?:Hold fire|Evade|Break away|Break off|Stand clear|Stay clear|Stay mobile|Get clear)\b/.test(r.order)&&attack.test(r.verb)),[],'told to leave and to attack');
 assert.deepEqual(bad(rows,r=>/\(F2\)/.test(r.hint)&&!/\(F3\)/.test(r.hint)&&berth.test(r.verb)&&r.command==='dock'),[],'sent to dock where Go To is ordered');
 assert.deepEqual(bad(rows,r=>/^(?:Reeling|Tractor attached|Drawing)/.test(r.hint)&&r.verb!=='Hold steady'&&r.state!=='danger'),[],'asked for cargo the beam already holds');
}
