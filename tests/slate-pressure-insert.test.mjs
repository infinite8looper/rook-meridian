import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('the Slate instrument keeps its scale beneath the full needle sweep and both stops outside it',()=>{
 const run=game();
 run(`const plate=custodyMeterFace(),hand=custodyGaugePart(true);
  const height=(m,x,y)=>30-1000*meshContact(m,[x/1000,y/1000,-.03],[0,0,1])?.distance;
  const scale=(angle,r)=>height(plate,Math.cos(angle)*r,Math.sin(angle)*r);`);
 assert.ok(run(`Array.from({length:101},(_,i)=>i/100).every(f=>{
  const angle=custodyPressureAngle(f);
  return Math.abs(angle-(.32+f*2.42))<1e-10&&[14,32,60,66].every(r=>
   Math.abs(scale(angle,r)-2.14)<1e-6);
 })`));
 assert.ok(run('scale(.24,60)>11&&scale(2.817,60)>11'));
 // Pointer mount is four mm ahead of the face origin. The screw cap
 // must be visible above the rotating boss, not over the pointer tip.
 assert.ok(run('height(plate,0,0)>4+height(hand,0,0)'));
 assert.ok(run('4+height(hand,65,0)>scale(.32,65)+5'));
 assert.ok(run('4+height(hand,-13,0)>height(plate,-13,0)+5'));
});

test('the close-up has real beveled hardware and its own paint without modifying the crew-study capsule',()=>{
 const run=game();
 const base=run('const original=Landmarks.rescuePod();original'),uv=base.uv.slice();
 const [shell,meter,needle]=run('[custodyPressureShell(),custodyMeterFace(),custodyGaugePart(true)]');
 assert.equal(base.surfaceAtlas,'art/deck-engineering.webp');
 assert.deepEqual(base.uv,uv);
 assert.equal(shell.p,base.p);
 assert.notEqual(shell.uv,base.uv);
 assert.ok(meter.canvasAssembly);
 for(const m of [shell,meter,needle]){
  assert.equal(m.surfaceAtlas,'paper/custody-pressure');
  assert.ok(m.canvasDepth);
  assert.equal(m.p.length,m.n.length);
  assert.equal(m.p.length,m.c.length);
  assert.equal(m.p.length,m.e.length*3);
  assert.equal(m.uv.length,m.e.length*2);
  assert.ok(m.uv.every(x=>x===-1||x>=0&&x<=1));
  assert.ok(m.p.every(Number.isFinite));
  for(let i=0;i<m.n.length;i+=3)assert.ok(Math.abs(Math.hypot(m.n[i],m.n[i+1],m.n[i+2])-1)<1e-6);
 }
 // Both return fittings, the upper protective ring and the lower left
 // louver surround stand above the orange service panel.
 run('const panel=custodyMeterFace(),at=(x,y)=>meshContact(panel,[x,y,-.04],[0,0,1])?.distance');
 assert.ok(run('at(.192,.066)<.021&&at(.192,-.066)<.021&&at(0,.085)<.022&&at(-.15,-.079)<.032'));
});
