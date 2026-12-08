import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('a fitted heavy already inside the pilot opens a gap without catching the chase on an interior triangle',()=>{
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:3,system:'Magellan',port:null,wayfarerSurvey:1,mounts:[8,8,9]});
 p.mission={source:'story',index:3,step:6,system:p.system,n:0,departureRevision:2,lanternDeparture:{branch:'after'}};
 spawnLocal();enterFlight();const state=outlawState();state.age=22;state.raid.launchKade=true;buildLanternRaid(state);
 const guide=raidShips().find(e=>e.outlawRole==='kade'); guide.docked=false;delete guide.npcPort;guide.pos=V.add(raidPort().pos,[90,30,220]);
 flight.pos=V.add(guide.pos,[0,0,300]);state.raid.heard.push('papers');updateLanternRaid(state,.01);
 const obstacle=outlawShip('wing3'),goal=outlawShip('wing1'),axes=V.basis(obstacle.yaw,obstacle.pitch,obstacle.roll);
 const start=mountToWorld([0,0,2.742],obstacle.pos,axes,1),normal=axes[2],center=obstacle.pos.slice();
 flight.direction=axes;flight.yaw=obstacle.yaw;flight.pitch=obstacle.pitch;flight.roll=obstacle.roll;
 flight.pos=V.sub(start,V.mul(normal,.3));flight.vel=V.mul(normal,-6);
 flight.auto=goal.id;flight.autoMode='goto';const health=[p.hull,p.shield,obstacle.health,obstacle.shield];
 const originalSAT=sweptTriangleContact;let pairs=0;sweptTriangleContact=(...args)=>{pairs++;return originalSAT(...args)};
 const record=movingVesselHit(obstacle,start,flight.pos,[0,0,0]),initialPairs=pairs;
 resolveMovingTraffic([[obstacle,center]],start,.05);
 const clearStep=V.add(flight.pos,V.mul(flight.vel,.05));
 const releasing=movingVesselHit(obstacle,flight.pos,clearStep,[0,0,0]);`);
 assert.ok(run('record?.hit.embedded&&record.time===0&&V.dot(record.hit.normal,normal)>.99999'));
 assert.ok(run('initialPairs>0&&initialPairs<10000'));
 assert.ok(run('V.dot(flight.vel,normal)>34.99&&dist(center,flight.pos)>4.49&&dist(center,obstacle.pos)<1e-8&&!releasing'));
 assert.ok(run('flight.auto===goal.id&&flight.autoMode==="goto"&&JSON.stringify(health)===JSON.stringify([p.hull,p.shield,obstacle.health,obstacle.shield])'));
});

test('angular bounds preserve the first fitted-surface contact on crossing, grazing and clear diagonal sweeps',()=>{
 const {run}=game();
 const result=run(`const a=[[-.5,-.5,0],[.5,-.5,0],[0,.5,0]];
 const b=[[0,-.5,-.4],[0,.5,-.4],[0,0,.6]],axis=[.2,.05,.1];
 const initial=sweptTriangleContact(a,b,axis),embedded=sweptTriangleContact(a,b,axis,1,true);
 const rnd=seeded('fitted hull diagonal clearance'),mesh={p:[]},bodyFaces=[];
 for(let y=0;y<18;y++)for(let x=0;x<18;x++){
  const z=(rnd()-.5)*.3,face=[[x,y,z],[x+.47,y,z+.2],[x,y+.63,z-.1]];
  mesh.p.push(...face.flat());bodyFaces.push(face);
 }
 const original=sweptTriangleContact;let checks=0;sweptTriangleContact=(...args)=>{checks++;return original(...args)};
 let hits=0,misses=0,errors=[],used=0;
 for(let i=0;i<48;i++){
  const target=i===1?[[5.47,5,-.4],[5.47,5,.4],[5.47,5.05,.4]]:
   [[0,0,-.19],[.14,-.08,.22],[.09,.14,.31]];
  const pos=i===1?[0,0,0]:[rnd()*17+2,rnd()*17+2,i%5===0?1:0],step=i===1?[0,.05,0]:[3+rnd()*9,3+rnd()*8,(rnd()-.5)*.28];
  const fixed={p:target.flat()},tri=target.map(p=>V.add(p,pos)),limit=i%3===0?.45:1;
  const expected=bodyFaces.reduce((earliest,f)=>{const r=original(f,tri,step,limit);return r?Math.min(earliest,r.time):earliest},Infinity);
  checks=0;const recorded=sweepHullMesh(mesh,[0,0,0],step,V.basis(),1,fixed,pos,V.basis(),1,false,limit);
  used+=checks;if(expected===Infinity)misses++;else hits++;
  if(expected===Infinity?!!recorded:!recorded||Math.abs(recorded.distance/V.len(step)-expected)>1e-7)errors.push(i);
 }
 ({initial,embedded,hits,misses,errors,used,brute:bodyFaces.length*48})`);
 assert.equal(result.initial,null);
 assert.equal(result.embedded?.time,0);
 assert.equal(result.embedded?.embedded,true);
 assert.deepEqual([...result.errors],[]);
 assert.ok(result.hits>0&&result.misses>0);
 assert.ok(result.used<result.brute/2);
});

test('a long diagonal pass parallel to a row of fittings rejects the empty swept corners before detailed triangle tests',()=>{
 const {run}=game();
 const result=run(`const row={p:[]};
 for(let i=0;i<256;i++)row.p.push(i,i+20,0,i+.5,i+20,.1,i,i+20.6,-.1);
 const point={p:[0,0,-.3,.2,0,.3,0,.2,.2]},origin=[0,0,0],delta=[240,240,0],pose=V.basis();
 const original=sweptTriangleContact;let pairs=0;sweptTriangleContact=(...args)=>{pairs++;return original(...args)};
 const hit=sweepHullMesh(row,origin,delta,pose,1,point,[245,245,0],pose,1);
 ({hit,pairs})`);
 assert.equal(result.hit,null);
 assert.ok(result.pairs<10,`examined ${result.pairs} off-course triangle pairs`);
});
