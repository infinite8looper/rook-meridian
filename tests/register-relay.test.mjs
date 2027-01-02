import {test} from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

function episode(chapter,remote=false){
 const run=game();
 run(`p=newPilot('register');p.chapter=${chapter-1};p.system=Story[p.chapter-${Number(remote)}].system;p.port=null;
  spawnLocal();enterFlight();startMission('story',p.chapter);
  const here=p.system,firstWorld=world.slice(),relay=()=>world.find(e=>e.weatherRelay&&!e.dead);`);
 return run;
}
test('remote briefings show the sender and fly the local hull on reverse angles',()=>{
 for(const [n,intro,outro] of [[7,'tender receiver tender','station receiver tender'],
   [10,'station receiver weather','weather weather weather receiver']]){
  const run=episode(n,true);
  run(`const tour=frames=>frames.map((frame,index)=>{
   const cut=registerFeedCamera({...cinema,index,frames},1);
   const late=registerFeedCamera({...cinema,index,frames},24);
   if(!cut||!late||dist(cut.eye,late.eye)<.1||!late.basis.flat().every(Number.isFinite))throw Error('Camera');
   return cut.feed.subject;
  }).join(' ')`);
  assert.equal(run('tour(cinema.frames)'),intro);
  assert.equal(run('tour(cinema.chapter.outro)'),outro);
  assert.ok(run('here===p.system&&world.length===firstWorld.length&&world.every((v,i)=>v===firstWorld[i])'));
  assert.ok(run('!registerFeedCamera({...cinema,chapter:{...cinema.chapter}},1)'));
 }
});
test('Ena’s childhood knock is two short flashes followed by one after a pause',()=>{
 const run=episode(7);
 assert.equal(run('[0,.4,.63,.83,1.2,1.7,2,2.7,4].map(t=>Number(customsKnock(t))).join("")'),'010100101');
 run('advanceScene(true);p.mission.step=1;buildStage(false)');
 assert.ok(run('obj().sendaTender&&obj().model===7'));
});
test('scanning the weather relay preserves the installation through defense and filing',()=>{
 const run=episode(10);
 run(`advanceScene(true);const start=obj().pos.slice();const sameSite=()=>world.filter(e=>e.weatherRelay).length===1&&dist(start,relay().pos)<.001;
  AudioDeck.isSpeaking=()=>true;
  const original=radio.line;flight.pos=V.add(start,[0,0,-42]);interact(obj())`);
 assert.ok(run('sameSite()&&relay().transmitting&&obj().kind==="enemy"&&step().kind==="kill"'));
 assert.ok(run('radio.line===original&&radio.relayReply===step()'));
 run('AudioDeck.isSpeaking=()=>false;updateRadio(.05)');
 assert.ok(run('radio.speaker==="Kade"&&step().radio.endsWith(radio.line)'));
 run('interact(relay());flight.pos[0]+=850;p.mission=JSON.parse(JSON.stringify(p.mission));buildStage(false)');
 assert.ok(run('sameSite()&&step().kind==="kill"'));
 run('p.mission.step=2;buildStage(false)');
 assert.ok(run('sameSite()&&relay().transmitting&&obj().kind==="station"'));
});
test('solar panels and clear space beyond their tips follow the same geometry as the renderer',()=>{
 const run=episode(10);
 run(`advanceScene(true);const e=relay(),basis=V.basis(e.yaw,e.pitch,e.roll);
  const point=(x,y)=>mountToWorld([x,y,0],e.pos,basis,e.scale);
  const beam=x=>weaponRayContact(point(x,4),V.mul(basis[1],-1),e,60);
  const path=(x)=>{
   flight.pos=point(x,-5);flight.vel=V.mul(basis[1],-130);
   sweepFlightSolids(point(x,5),point(x,-5),.1);
   return dist(flight.pos,point(x,-5))
  }`);
 assert.ok(run('beam(0)&&beam(3)&&beam(-3)&&!beam(5.15)'));
 assert.ok(run('path(3)>1&&path(-3)>1&&path(9)<.01'));
 assert.ok(run('Landmarks.freightWeatherRelay()===Landmarks.freightWeatherRelay()'));
});
