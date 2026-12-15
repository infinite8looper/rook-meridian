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
  const slope=Math.tan(.2)*672/318;
  return (Math.abs(x)-z*slope)/Math.hypot(1,slope)>90;
 }`);
 for(const t of [0,24]){
  assert.ok(run('hidden('+t+')&&hidden('+(t+17.999)+')'));
  assert.equal(run('willowFlight('+(t+18)+')'),null);
  assert.ok(run('Array.from({length:13},(_,i)=>passCheck(i+1+'+t+')).every(Boolean)'));
 }
 assert.ok(run("willowFlight(7).basis[2][0]>0&&willowFlight(31).basis[2][0]<0"));
});

test('Willow passes present every moving pose and rest between pilots on both renderers',()=>{
 const {run}=game();
 run(`let positions=[];
 hangarRenderer={canvas:{style:{}},begin(){},finish(){}};
 drawShip=(index,pos)=>positions.push(pos[0]);
 npcHullFinish=skinFor=()=>null;
 const room={traffic:[{model:7,scale:4}]};
 function watch(gl,hz){
  hangarRenderer.gl=gl;
  positions=[];
  for(let i=0;i<hz;i++){
   gameClock=3+i/hz;
   drawWillowTraffic(room,1/hz);
  }
  gameClock=16;drawWillowTraffic(room,1/hz);
  return hangarRenderer.canvas.style.visibility==='hidden'&&positions.length===hz&&
   positions.every((x,i)=>!i||Math.abs(x-positions[i-1]-340/(14*hz))<1e-8);
 }`);
 assert.ok(run('[30,60,90,120].every(hz=>watch({},hz)&&watch(null,hz))'));
});
