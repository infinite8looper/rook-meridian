import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

for(const watch of [true,false]){
 test((watch?'CV Vigilant':'Wager firing range')+' uses its drawn hull for bolts, beams, fuses and pilot contact',()=>{
  const run=game();
  run(`prefs.assist=false;flight.pos=[0,0,-2000];worldClock=37;
   const body=${watch?"placedVigilant()":"add('enemy','Range gun',[0,0,600],{structure:true,wagerPlatform:15,r:20,scale:12,health:250,maxHealth:250})"};
   world=[body];Object.assign(body,{pos:[0,0,600],shield:0});
   const pieces=[],cam={eye:[0,0,0],basis:V.basis()};
   drawContact(body,{cam,cache:new Map(),glow(){},beam(){},field(){},mesh(k,build,pos,size,basis){
    pieces.push([typeof build==='function'?build():build,pos,basis,size]);
   }},cam,worldClock);
   function surface(y){
    return Math.min(...pieces.map(args=>orientedMeshContact(...args,[0,y,0],[0,0,1],900)?.distance??900));
   }
   function fire(y,dt){
    const before=body.health,b={who:'player',pos:[0,y,0],vel:[0,0,600],age:0,ttl:1.5,damage:10};
    while(b.age<b.ttl)updateProjectile(b,dt);
    return {z:b.pos[2],lost:before-body.health};
   }
   function beam(y){
    fireBeam([0,y,0],[0,0,1],{range:900,damage:10,beamLife:.2,beamWidth:.2,color:'#fff'},0);
    return beamShots.at(-1).to[2];
   }
   function fuse(y){
    return guidedFuseImpact({who:'player',warhead:{fuse:1}},[0,y,0],[0,y,900],null,1,1.5);
   }
   const clearY=${watch?90:17};
  `);
  assert.ok(run(`pieces[0][0]===${watch?'shipMesh(36)':'Landmarks.platform()'}`));
  assert.ok(run('surface(0)<900&&surface(clearY)===900&&clearY<body.r'));
  for(const dt of ['1/120','1/30','.1']){
   assert.ok(run(`{const hit=fire(0,${dt}),miss=fire(clearY,${dt});
    Math.abs(hit.z-surface(0))<1e-5&&hit.lost>0&&miss.lost===0}`),dt);
  }
  assert.ok(run('Math.abs(beam(0)-surface(0))<1e-5&&beam(clearY)===900'));
  assert.ok(run('fuse(0)?.entity===body&&!fuse(clearY)'));
  assert.ok(run('flight.direction=V.basis();flight.vel=[0,0,20];flight.pos=[0,0,750];sweepFlightSolids([0,0,450],flight.pos.slice(),.1);flight.pos[2]<600'));
  assert.ok(run('body.shield=50;fire(clearY,1/120);body.shield<50&&!!fuse(clearY)'));
 });
}
