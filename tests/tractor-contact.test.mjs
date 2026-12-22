import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';
import {cargoContact} from '../scripts/play/flight-lab.mjs';

function take(){
 const {run}=game();
 run(cargoContact+`;const tow=cargoContact(),box1=tow.cargo,source1=tractorOrigin();
 function arcData(frame,reverse=false){
  const cam=tow.camera(frame,reverse),lines=[];
  const grip=visitTractorStrand(source1,box1.tractor.haul===null?V.add(source1,[0,0,box1.tractor.reach]):box1.pos,
    box1,worldClock,(a,b,spark)=>lines.push({a,b,spark}));
  const sparks=lines.filter(l=>l.spark);
  if(!grip)return null;
  const {contact,normal,mesh,basis}=grip;
  const screen=SpaceRenderer.prototype.project.call({cam,lens:[1.6*Math.tan(.31),Math.tan(.31)]},contact);
  const gaps=sparks.map(({b})=>orientedMeshContact(mesh,box1.pos,basis,1,b,V.mul(normal,-1),.1)?.distance);
  const anchor=basis.map(a=>V.dot(a,V.sub(contact,box1.pos)));
  return {screen,anchor,contact,gaps,roots:sparks.filter(l=>l.a===contact).length,tip:lines.filter(l=>!l.spark).at(-1).b};
 }`);
 return run;
}
test('rotating water case catches on its panel and branches at the measured guide point',()=>{
 const run=take();
 assert.equal(run('arcData(14)'),null);
 const shot=run('arcData(18)');
 assert.ok(Math.hypot(1280*shot.screen.x-652,800*shot.screen.y-410)<9);
 assert.equal(shot.roots,5);
 assert.deepEqual(shot.tip,shot.contact);
 assert.deepEqual(shot.contact,run('arcData(18,true).contact'));
 for(let frame=15;frame<=74;frame++){
  const mark=run('arcData('+frame+')');
  assert.equal(mark.roots,5);
  assert.ok(mark.gaps.length>=10&&mark.gaps.every(g=>Number.isFinite(g)&&Math.abs(g-.006)<1e-6));
  assert.ok(mark.anchor.every((x,i)=>Math.abs(shot.anchor[i]-x)<1e-6));
 }
});
test('all painted case finishes have finite hardware with a cheap distant shell',()=>{
 const run=take();
 assert.ok(run(`Array.from({length:8},(_,i)=>[Landmarks.looseCase(i,'#c8c7b8',false),
   Landmarks.looseCase(i,'#c8c7b8',true)]).every(([m,l])=>m.p.length>l.p.length&&l.p.length/9<100
    &&m.p.length===m.n.length&&m.p.length===m.c.length&&[m.p,m.n,m.c].every(a=>a.every(Number.isFinite)))`));
});
