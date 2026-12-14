import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('only Willow Landing looks out from the signal room',()=>{
 const {run}=game();
 run("p=newPilot('free');p.system='Kyushu';p.port='Kyushu'");
 assert.equal(run("atWillowSaloon('bar')"),false);
 assert.ok(run("p.port='Tsushima Depot';atWillowSaloon('bar')&&!atWillowSaloon('concourse')"));
 assert.equal(run("p.system='Alaska';atWillowSaloon('bar')"),false);
});

test('both directions are inertial passes with the drives trailing and all changes outside the window',()=>{
 const {run}=game();
 run(`function passCheck(t){
  const {basis,pos}=willowFlight(t),after=willowFlight(t+.01).pos;
  const velocity=V.sub(after,pos);
  return V.dot(V.unit(velocity),basis[2])>.99999&&
   V.len(V.sub(velocity,V.sub(pos,willowFlight(t-.01).pos)))<1e-6;
 }
 function hidden(t){
  const [x,y,z]=willowFlight(t).pos;
  const half=(z+20)*Math.tan(.2)*672/318;
  return Math.abs(x)>half+20;
 }`);
 for(const t of [0,24]){
  assert.ok(run('hidden('+t+')&&hidden('+(t+13.999)+')'));
  assert.equal(run('willowFlight('+(t+18)+')'),null);
  assert.ok(run('Array.from({length:13},(_,i)=>passCheck(i+1+'+t+')).every(Boolean)'));
 }
 assert.ok(run("willowFlight(7).basis[2][0]>0&&willowFlight(31).basis[2][0]<0"));
});
