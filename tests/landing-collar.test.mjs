import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('orbital collar preserves a clear bore, solid service towers and a matching distant silhouette',()=>{
 const run=game();
 run(`const collar=Landmarks.landingRing(),coarse=Landmarks.landingRingFar();
 const hit=(m,r,a)=>orientedMeshContact(m,[0,0,0],V.basis(),1,[Math.cos(a)*r,Math.sin(a)*r,60],[0,0,-1],120);
 const inspect=m=>Array.from({length:64},(_,i)=>{
   const a=(i+.45)*Math.PI/32;
   return !hit(m,29.78,a)&&!!hit(m,32,a)&&(i%8!==0||!!hit(m,41.5,i*Math.PI/32+.01));
 }).every(Boolean);`);
 assert.ok(run('inspect(collar)&&inspect(coarse)'));
 assert.ok(run('coarse.p.length<collar.p.length*.5&&collar.p.length/9<10000'));
});

test('orbital landing lights run toward the authorized exit and leave idle traffic dark',()=>{
 const run=game();
 run(`const port={id:9990,kind:'planet',r:1200,pos:[0,0,-1700],landingRing:[0,0,0]};
 const sample=(kind,z)=>{
  const lights=[],parts=[];
  flight.sequence=kind?{port,kind}:null;
  renderBerth(port,{cam:{eye:[0,0,z]},mesh:(key)=>parts.push(key),glow:(pos,color,power)=>lights.push({pos,color,power})},.2/1.12);
  const row=lights.filter(l=>l.pos[0]>29.6&&l.pos[0]<30);
  return {peak:row.sort((a,b)=>b.power-a.power)[0],parts,lights};
 };
 const idle=sample(null,280),inward=sample('dock',280),away=sample('launch',-280),far=sample(null,1850);`);
 assert.ok(run('idle.lights.length===8&&!idle.peak&&idle.lights.every(x=>x.pos[2]>7)'));
 assert.ok(run("inward.peak.pos[2]<0&&inward.peak.color==='#80eed4'"));
 assert.ok(run("away.peak.pos[2]>0&&away.peak.color==='#ffbf6a'"));
 assert.ok(run("far.parts[0]==='landing-ring-far'&&idle.parts[0]==='landing-ring'"));
});
