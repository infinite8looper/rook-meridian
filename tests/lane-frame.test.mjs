import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('power loss darkens standard lane coils without changing the collision hull or its aperture',()=>{
 const {run}=game();
 run(`const powered=Models.tradeLane(),cold=Models.tradeLane(true),far=Models.tradeLane(false,true);
  const frame=add('lane','Service test',[0,0,0],{scale:16,r:42});
  const cast=(x,side)=>transitFrameContact(frame,[x*16,0,-side*65],[0,0,side],130);
  const fits=m=>{
   for(let i=0;i<m.p.length;i+=3){
    const r=Math.hypot(m.p[i],m.p[i+1]);
    if(!(r>1.30&&Math.hypot(r,m.p[i+2])<2.22))return false;
   }
   return true;
  };`);
 assert.ok(run('powered===navigationFrameMesh(frame)&&cold===Models.tradeLane(true)&&powered!==cold'));
 assert.ok(run('powered.p.length===cold.p.length&&powered.p.every((value,i)=>value===cold.p[i])'));
 assert.ok(run('powered.e.some((light,i)=>light>0&&cold.e[i]===0)&&cold.e.some(light=>light>0)'));
 assert.ok(run('far.p.length<powered.p.length/3&&fits(far)&&fits(powered)'));
 assert.ok(run('[-1,1].every(side=>!cast(0,side)&&!cast(1.29,side)&&cast(1.48,side)&&cast(2.015,side))'));
});

test('the renderer selects separate powered, disrupted and distant relay buffers',()=>{
 const {run}=game();
 run(`const frame=add('lane','Service test',[0,0,0],{scale:16,r:42});
 const samples=[],cam={eye:[0,0,-100]};
 const view={gl:true,cam,mesh:(key,make)=>samples.push([key,make()]),glow(){}};
 drawContact(frame,view,cam,1);frame.convoyJammed=true;drawContact(frame,view,cam,2);
 cam.eye=[0,0,-1800];drawContact(frame,view,cam,3);
 frame.convoyJammed=false;drawContact(frame,view,cam,4);`);
 assert.equal(run('new Set(samples.map(([key])=>key)).size'),4);
 assert.ok(run('samples.every(([,m],i)=>m===Models.tradeLane(i===1||i===2,i>=2))'));
});
