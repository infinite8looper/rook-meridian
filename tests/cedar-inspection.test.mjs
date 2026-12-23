import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from './helpers/legacy-game.mjs';

test('both inspection props have finite triangle data and unit normals',()=>{
 const run=game(true);
 for(const mesh of ['cedarTagMesh','cedarPressureMesh']){
  assert.equal(run(`(()=>{
   const v=${mesh}();
   if(!v.length||v.length%21||!v.every(Number.isFinite))return false;
   for(let i=3;i<v.length;i+=7)if(Math.abs(Math.hypot(...v.slice(i,i+3))-1)>1e-5)return false;
   return true;
  })()`),true,mesh);
 }
});

test('pressure drops during Rook’s first clause, reaches the red stop and frosts over by his last',()=>{
 const run=game(true),pose=t=>run('cedarPressurePose('+t+')');
 assert.equal(pose(.4).angle,pose(0).angle);
 let last=pose(0);
 for(let i=1;i<=270;i++){
  const next=pose(i/100);
  assert.ok(next.angle<=last.angle&&next.ice>=last.ice);
  last=next;
 }
 assert.ok(pose(2.25).angle<-Math.PI);
 assert.ok(pose(2.75).angle>last.angle);
 const {angle,ice}=pose(4.81);
 assert.ok(Math.hypot(1463+102*Math.cos(angle)-1380,485+102*Math.sin(angle)-544)<3);
 assert.equal(ice,1);
 assert.equal(pose(0).ice,0);
 assert.ok(pose(2.7).ice>.4&&pose(2.7).ice<.7);
});

test('the service tag settles and only the photograph lights up the enamel',()=>{
 const run=game(true);
 assert.ok(run('Math.abs(cedarTagPose(.2,0,-1).swing)>.04'));
 assert.ok(run('Math.abs(cedarTagPose(10,1,-1).swing)<.005'));
 assert.ok(run('[-1,0,4].every(t=>cedarTagPose(1,1,t).light===0)&&cedarTagPose(1,1,1).light===1'));
});
