import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('all ten return paths retain absolute camera ids and the original recordings',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=1;p.port='Pittsburgh';
 const all=homewardCalls.map(x=>x[2]).concat(ClassicStory[0].outro.map(f=>f.line));
 const bank=JSON.stringify(ClassicStory[0].outro);
 AudioDeck.speak=()=>{};`);
 for(let heard=0;heard<=9;heard++){
  run(`p.homewardDebrief={heard:${heard},balance:3000};playHomewardDebrief()`);
  assert.equal(run('homewardCue().id'),heard);
  assert.equal(run("JSON.stringify(cinema.frames.map(f=>f.line))"),run(`JSON.stringify(all.slice(${heard}))`));
  assert.ok(run(`cinema.frames.every((f,i)=>f.homeward===i+${heard}&&f.shot===homewardShots[f.homeward]&&!!f.shot)`));
  assert.ok(run('JSON.stringify(ClassicStory[0].outro)===bank'));
 }
 assert.equal(run('homewardCue({chapter:ClassicStory[0],index:0,frames:ClassicStory[0].outro})'),null);
 assert.equal(run('delete p.homewardDebrief;homewardCue()'),null);
});

test('no vertex at the edge of the enamel panel selects an untextured triangle',()=>{
 const desk=game()('FoundryDesk');
 for(const mesh of [desk.machine(false),desk.machine(true),desk.screen('taps'),desk.paper('statement')]){
  assert.equal(mesh.uv.length*3,mesh.p.length*2);
  assert.equal(mesh.n.length,mesh.p.length);
  assert.ok(mesh.uv.every(t=>t>=0&&t<=1));
  assert.ok(mesh.p.every(Number.isFinite));
  for(let i=0;i<mesh.n.length;i+=3)assert.ok(Math.abs(Math.hypot(...mesh.n.slice(i,i+3))-1)<1e-5);
 }
});

test('receiver taps, paper teeth and the Isar transient fire once per crossing',()=>{
 const run=game();
 run(`let played=[];sound=name=>played.push(name);
 function track(id,hz){
  played=[];
  const c={index:0,frames:[{homeward:id}],age:0,shotAge:0};
  for(let i=0;i<9*hz;i++){c.age=c.shotAge=i/hz;homewardFoley(c,1/hz)}
  return played;
 }`);
 for(const hz of [24,30,60,120]){
  for(const [id,name,n] of [[0,'foundryTap',3],[3,'',0],[4,'foundryFeed',18],[10,'foundryImpact',1],[11,'foundryFeed',18]]){
   assert.deepEqual(Array.from(run(`track(${id},${hz})`)),Array(n).fill(name));
  }
 }
});
