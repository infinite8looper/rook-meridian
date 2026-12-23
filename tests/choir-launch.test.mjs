import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from './helpers/legacy-game.mjs';

test('the seven pressure skins share the visible hull with collision and both moving guns',()=>{
 const run=game(true);
 run(`const hull=Landmarks.choirLaunchVessel(),q={kind:'enemy',evacHeavy:true,model:39,
  pos:[0,0,0],vel:[0,0,0],scale:44,yaw:0,pitch:0,roll:0,health:3900,maxHealth:3900};
  const b=V.basis(0,0,0),hit=(x,z)=>meshContact(hull,[x,1,z],[0,-1,0],2);`);
 assert.ok(run('vesselHullMesh(q)===hull&&hull.choirSections.length===7'));
 assert.ok(run('hull.p.length===hull.n.length&&hull.c.length===hull.p.length&&hull.e.length*3===hull.p.length'));
 assert.ok(run('hull.n.every(Number.isFinite)&&hull.p.every(Number.isFinite)'));
 assert.ok(run('hit(0,1.2)&&hit(-1.5,1.2)&&hit(1.5,1.2)&&!hit(.93,1.2)&&!hit(-.93,1.2)'));
 for(const i of [0,1]){
  const gap=run(`(()=>{const seat=defenseMount(q,${i}).anchor;
   const p=seat.map(v=>v/q.scale);
   return (1-hit(p[0],p[2]).distance-p[1])*q.scale})()`);
  assert.ok(gap>=0&&gap<7,'bearing penetration '+gap+' m');
 }
});

test('reveal segments stay on each separate skin and never bridge across open space',()=>{
 const run=game(true);
 run(`const hull=Landmarks.choirLaunchVessel(),bound=contactTree(hull);
  let every=true,maxSpan=0,signals=0,arcs=0;
  for(let i=0;i<=180;i++){
   const z=bound.lo[2]+i*(bound.hi[2]-bound.lo[2])/180;
   choirCutSections(hull,z,(a,b)=>{
    every&&=Math.abs(a[2]-z)<1e-6&&Math.abs(b[2]-z)<1e-6;
    maxSpan=Math.max(maxSpan,dist(a,b));signals++;
    if(z>1.1&&z<1.6){
     arcs++;
     const region=x=>x<-.94?-1:x>.94?1:0;
     every&&=region(a[0])===region(b[0]);
    }
   });
  }`);
 assert.ok(run('every&&signals>4000&&arcs>150'));
 assert.ok(run('maxSpan<.5'),String(run('maxSpan')));
});
