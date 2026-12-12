import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

for(const question of ['faces','windows'])test('fast Juniper flight keeps the '+question+' exchange across the lane, Continue and watch clearance',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=1;p.ashbyClearance=true;p.ashbyQuestion='${question}';p.port=null;
 p.mission={source:'story',index:1,step:1,n:0,system:p.system,ashbyRevision:9};
 spawnLocal();enterFlight();
 const state=()=>p.mission.outbound,heard=()=>state().channel.heard;
 const fly=n=>{for(let i=0;i<n;i++){updateRadio(.1);if(transit)updateTransit(.1);updateAshbyGate(.1)}};
 const board=()=>{const e=ashbyLaneRing(state().leg);flight.pos=e.pos.slice();transitStart(e)};
 radio=null;state().met=true;departureCall('lead');fly(180);board();fly(24);
 const before=radio.flightOrder,remaining=radio.time;
 save();startPilot('classic');fly(1)`);
 assert.equal(run('before'),'debt');
 assert.ok(run("transit?.lane&&radio.flightOrder===before&&Math.abs(remaining-radio.time)<.2"));
 run('fly(178)');
 assert.ok(run("state().leg===1"));
 run(`board();fly(180);const gate=obj();flight.pos=V.add(gate.pos,[0,0,-85]);transitStart(gate);
 fly(281)`);
 assert.ok(run("state().leg===2&&flight.gateQueued&&!transit&&departurePending(state())"));
 run(`const queue=state().channel;for(let i=0;i<600&&!transit;i++)fly(1)`);
 assert.ok(run("transit&&!transit.lane&&!queue.calls.length"));
 assert.deepEqual(Array.from(run('queue.heard')),['lead','apron','debt','money',question,'paper','switch','manifest','reply','watch','challenge','request','granted','proceed']);
});
