import assert from 'node:assert/strict';
import test from 'node:test';
import {checkPhases,readPhases} from '../scripts/play/task-phase-rules.mjs';

// Chapters 1 to 6. Each saved order is opened as Continue would open it.
const rows=readPhases(1,6),plate=order=>{const r=rows.find(r=>r.order.startsWith(order));assert.ok(r,order);return r.state+' '+r.verb+' '+r.object+' ['+r.cap+']'};

test('every order of chapters 1 to 6 has one next step that agrees with it',()=>{
 assert.ok(rows.length>110,'only '+rows.length+' orders');
 checkPhases(rows);
});
test('orders to wait, leave or stay with someone keep their meaning in company',()=>{
 assert.equal(plate('Break away from the Resolute'),'hold Get clear of the Resolute [HOLD W]');
 assert.equal(plate('Stand clear of Beckford'),'wait Hold formation with Nami Kade []');
 assert.equal(plate('Rendezvous with Kade outside the collar'),'wait Hold position and listen []');
 assert.equal(plate('Evade the pursuit near Senet'),'hold Keep moving to dodge fire [HOLD D]');
 assert.equal(plate('Hold with Senet’s freighter'),'wait Hold fire and listen []');
 assert.equal(plate('Stay with the Dapple Mare'),'act Join formation with Senet · Dapple Mare [Enter]');
 assert.equal(plate('Recover Ashby alive'),'wait Hold steady while the tractor reels it in []');
});
