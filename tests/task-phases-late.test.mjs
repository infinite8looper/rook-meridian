import assert from 'node:assert/strict';
import test from 'node:test';
import {checkPhases,readPhases} from '../scripts/play/task-phase-rules.mjs';

// Chapters 7 to 13. Each saved order is opened as Continue would open it.
const rows=readPhases(7,13),plate=order=>{const r=rows.find(r=>r.order.startsWith(order));assert.ok(r,order);return r.state+' '+r.verb+' '+r.object+' ['+r.cap+']'};

test('every order of chapters 7 to 13 has one next step that agrees with it',()=>{
 assert.ok(rows.length>160,'only '+rows.length+' orders');
 checkPhases(rows);
});
test('late battles keep the order in front of the nearest target',()=>{
 assert.equal(plate('Hold at the clearing'),'wait Hold fire and listen []');
 assert.equal(plate('Evade the battleship'),'hold Keep moving to dodge fire [HOLD D]');
 assert.equal(plate('Identify the listening station'),'wait Hold fire and listen []');
 assert.equal(plate('Stay mobile while Ward draws'),'hold Keep moving to dodge fire [HOLD I]');
 assert.equal(plate('Generator 1'),'hold Fly to Entrance generator 1 [HOLD W]');
 assert.match(plate('Break off. Dock at Juniper Beacon'),/^act Land at Juniper Beacon \[F3\]/);
});
test('a sealed story port is not mistaken for one that refuses the pilot',()=>{
 assert.deepEqual(rows.filter(r=>/broker|another port/.test(r.verb)).map(r=>r.id),[]);
});
