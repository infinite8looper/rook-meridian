import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function survey(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'Magellan',wayfarerSurvey:1,chapter:3,port:null});
 spawnLocal();enterFlight();
 const ice=world.filter(isWayfarerIce);
 const templates=new Map(ice.map(e=>[wayfarerIceKey(e),e]));
 const shelves=ice.filter(e=>e.wayfarerIce==='shelf'&&!e.wayfarerTail);`);
 return run;
}

test('Wayfarer shelves, entrance and fragments share bounded closed meshes with independent geology',()=>{
 const run=survey();
 assert.deepEqual([...run('shelves.map(e=>e.r)')],[134,110,118,128,142,116,126]);
 assert.ok(run("shelves.every(e=>e.ore===4)&&ice.every(e=>e.ice&&e.fieldRock&&e.good==='Water'&&e.r===e.scale)"));
 assert.ok(run('templates.size===20&&ice.every(e=>asteroidTemplate(e)===asteroidTemplate(templates.get(wayfarerIceKey(e))))'));
 assert.ok(run('new Set(ice.map(e=>e.geologySeed)).size===ice.length'));
 for(const [key,entity] of run('[...templates]')){
  const m=run(`asteroidTemplate(templates.get('${key}'))`);
  assert.ok(m.p.length/9<=(entity.wayfarerIce==='shelf'?1800:480));
  const seen=new Map(),edges=new Map();
  for(let offset=0;offset<m.p.length;offset+=9){
   const ids=[];
   for(let i=offset;i<offset+9;i+=3){
    const p=m.p.slice(i,i+3),label=p.join(',');
    assert.ok(Math.hypot(...p)<=1.000001,key);
    assert.ok(Math.abs(Math.hypot(...m.n.slice(i,i+3))-1)<1e-6,key);
    if(!seen.has(label))seen.set(label,seen.size);
    ids.push(seen.get(label));
   }
   assert.equal(new Set(ids).size,3);
   for(let i=0;i<3;i++){
    const a=ids[i],b=ids[(i+1)%3],label=a+':'+b;
    assert.ok(!edges.has(label),key);
    edges.set(label,b+':'+a);
   }
  }
  for(const back of edges.values())assert.ok(edges.has(back),key+' open fracture');
 }
});

test('the mining surface follows GPU fault compression and never leaves the collision sphere',()=>{
 const run=survey();
 assert.ok(run(`[...templates.values()].every(e=>{
  const base=asteroidTemplate(e),v=asteroidVariant(e),cpu=asteroidMesh(e);
  for(let i=0;i<base.p.length;i+=3){
   const point=cleavedRockPoint(base.p.slice(i,i+3),v);
   if(V.len(point)>1.000001||V.len(V.sub(point,cpu.p.slice(i,i+3)))>1e-6)return false;
  }
  return meshContact(cpu,[0,0,2],[0,0,-1],4)!=null;
 })`));
 assert.ok(run(`[Models.rock(11,true),Landmarks.prisonIce(1),Landmarks.driftIce(1)]
  .every(mesh=>(mesh.materialScale||1)<=1)`));
 run('delete p.wayfarerSurvey;spawnLocal()');
 assert.ok(run('!world.some(isWayfarerIce)'));
});
