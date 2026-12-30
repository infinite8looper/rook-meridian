import assert from 'node:assert/strict';
import test from 'node:test';
import {follower,followContract,followStory} from '../scripts/play/task-follow.mjs';

// Fly by the order plate alone. scripts/play/task-follow.mjs covers every job and
// story step. These are the orders a pilot once could not finish that way.
const run=follower(),count=run('findContracts()');
const kinds=JSON.parse(run('JSON.stringify(contracts.map(c=>c.def.steps.map(s=>s.kind).join("+")))'));
const finish=kind=>{
 const n=kinds.findIndex(k=>k.startsWith(kind));assert.ok(n>=0&&n<count,kind);
 const legs=followContract(run,n);
 for(const leg of legs)assert.match(leg.end,/^(?:done|station )/,leg.id+' '+leg.end+'\n'+leg.log.slice(-6).join('\n'));
 return legs;
};
test('the timed race is steered through its gates, with no autopilot order on the way',()=>{
 const [lap]=finish('boardTrial'),gates=lap.log.filter(l=>/Gate \d+ \/ /.test(l));
 assert.ok(gates.some(l=>/Steer through the marked gate/.test(l)));
 assert.deepEqual(gates.filter(l=>/\) Go to /.test(l)),[]);
});
test('freight under a destruction order is shot, not tractored',()=>{
 const legs=finish('boardDisposal'),order=legs.flatMap(l=>l.log).filter(l=>/Destroy the/.test(l));
 assert.ok(order.some(l=>/Fire on .*\[HOLD J\]/.test(l)));
 assert.deepEqual(order.filter(l=>/\) Tractor /.test(l)),[]);
});
test('a survey names its scan, its wait and its release as they happen',()=>{
 const lines=finish('fieldSurvey').flatMap(l=>l.log);
 assert.ok(lines.some(l=>/% · .*\(wait\) Hold position while it scans/.test(l)));
 assert.deepEqual(lines.filter(l=>/% · .*\(act\) Scan/.test(l)),[]);
});
test('the depot attack leads the pilot to the fix before it asks for a target',()=>{
 const leg=followStory(run,'classic',0,12);
 assert.equal(leg.end,'done',leg.log.slice(-6).join('\n'));
 assert.doesNotMatch(leg.log[0],/Watch for the attackers/);
});
