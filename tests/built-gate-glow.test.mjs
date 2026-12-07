import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function setup(){
 const {run}=game();
 run(`p=newPilot('free');p.system='Frankfurt';spawnLocal();enterFlight();
 const solar=world.find(e=>e.builtGate),cards=[];
 const camera={card:(material,pos,width,angle,flip,alpha,blend,axes)=>cards.push({material,pos,width,alpha,axes})};
 const read=t=>{cards.length=0;drawBuiltGateGlow(solar,camera,t);return cards.length};
 const localZ=card=>V.dot(V.sub(card.pos,solar.pos),V.basis(solar.yaw,solar.pitch,solar.roll)[2]);
 const hasZ=z=>cards.some(c=>Math.abs(localZ(c)-z)<1e-6);`);
 return run;
}

test('physical gate emitters appear in socket order, stop adding stages at close and clear on closure',()=>{
 const run=setup();
 assert.equal(run('read(11)'),0);
 run('solar.builtDoor={start:0,closeAt:15}');
 assert.equal(run('read(1)'),0);
 assert.ok(run('read(2.75)>0&&cards.every(c=>localZ(c)>-490.196)&&!hasZ(-328.605)'));
 assert.ok(run('read(3.2)>0&&hasZ(-328.605)&&!hasZ(-100.968)'));
 assert.ok(run('read(5.2)>0&&hasZ(-100.968)&&!hasZ(120.5)'));
 assert.ok(run("read(7.2)>0&&hasZ(120.5)&&!cards.some(c=>c.material.endsWith('gate-vortex'))"));
 assert.ok(run("read(9.1)>0&&cards.some(c=>c.material.endsWith('/ring'))&&cards.some(c=>c.material.endsWith('gate-vortex')&&c.axes)"));
 assert.ok(run("solar.builtDoor.closeAt=4.3;read(5.9)>0&&hasZ(-328.605)&&!hasZ(-100.968)"));
 assert.equal(run('read(11)'),0);
});

test('a reopened solar reproduces its luminous rings and expanding vortex at the saved age',()=>{
 const run=setup();
 run(`solar.builtDoor={start:worldClock-10.8,closeAt:worldClock+5};const id=solar.builtGate.id;
 read(worldClock);const first=JSON.stringify(cards);save();startPilot('free');
 const reopened=world.find(e=>e.builtGate?.id===id);cards.length=0;drawBuiltGateGlow(reopened,camera,worldClock);`);
 const before=JSON.parse(run('first')),after=JSON.parse(run('JSON.stringify(cards)'));
 assert.ok(before.length>250);assert.equal(after.length,before.length);
 for(let i=0;i<after.length;i++){
  assert.equal(after[i].material,before[i].material);
  assert.ok(Math.hypot(...after[i].pos.map((x,k)=>x-before[i].pos[k]))<1e-6);
  assert.ok(Math.abs(after[i].alpha-before[i].alpha)<1e-6);
 }
});

test('reversing the closing doors retains the running lights until a full closure, including across a save',()=>{
 const run=setup();
 run(`worldClock=13;solar.builtDoor={start:0,closeAt:12};read(worldClock);const oldLights=JSON.stringify(cards);
 holdBuiltGate(solar,builtGatePoint(solar,builtGateDockMount));read(worldClock);
 const unchanged=JSON.stringify(cards)===oldLights;save();startPilot('free');
 const same=world.find(e=>e.builtGate?.id===solar.builtGate.id);
 cards.length=0;drawBuiltGateGlow(same,camera,worldClock);`);
 assert.ok(run('unchanged&&JSON.stringify(cards)===oldLights'));
 run(`solar.builtDoor={start:0,closeAt:4};holdBuiltGate(solar,builtGatePoint(solar,builtGateDockMount),4.5);
 read(8);const frozen=hasZ(-328.605)&&!hasZ(-100.968);
 holdBuiltGate(solar,builtGatePoint(solar,builtGateDockMount),20);read(20.5);`);
 assert.ok(run('frozen&&cards.length===0&&solar.builtDoor.lightStop==null'));
});
