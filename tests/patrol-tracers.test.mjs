import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function fixture(){
 const {run}=game();
 run(`const eye=[0,0,0],r=Object.create(SpaceRenderer.prototype);
 Object.assign(r,{canvas:{height:768,width:1366},lens:[1,.68],cam:{eye,basis:V.basis()},rays:[],particles:[]});
 bolts=[];beamShots=[];
 launchBolt([2,0,6],[0,0,750],{radius:1.55});
 const shot=bolts[0],muzzle=shot.pos.slice();
 function tip(z,radius,gl){
  r.gl=gl;r.particles=[];drawRoundTip(r,{...shot,pos:[0,0,z],radius});
  return r.particles.length===7?r.particles[6]*r.canvas.height/(2*z*(gl?r.lens[1]:1)):null;
 }`);
 return run;
}

test('a burst grows from the muzzle and uses a finite streak even at high speed',()=>{
 const run=fixture();
 run('renderBeams(r)');
 assert.equal(run('r.rays.length'),0);
 run('shot.age=.01;shot.pos[2]+=7.5;renderBeams(r)');
 assert.ok(run('r.rays.length===1&&r.rays[0].pulse&&dist(r.rays[0].from,muzzle)<1e-8&&dist(r.rays[0].to,shot.pos)===0'));
 run('r.rays=[];shot.age=.4;shot.pos[2]=306;renderBeams(r)');
 assert.equal(run('dist(r.rays[0].from,shot.pos)'),48.75);
});

test('head-on fire stays visible at range without scaling up with the hit box',()=>{
 const run=fixture();
 for(const gl of [true,false]){
  for(const depth of [.22,1.1,15,250,2600]){
   const px=run('tip('+depth+',1.55,'+gl+')');
   assert.ok(px>=4.99&&px<=13.06);
   assert.equal(px,run('tip('+depth+',15,'+gl+')'));
  }
  assert.equal(run('tip(.19,3,'+gl+')'),null);
 }
});

test('software streaks taper, skip end-on geometry and clip a pass across the eye',()=>{
 const run=fixture();
 run(`const fills=[],stops=[];
 let points=[];
 r.ctx={save(){},restore(){},beginPath(){points=[]},closePath(){},
   fill(){fills.push(points)},moveTo(...q){points.push(q)},lineTo(...q){points.push(q)},
   createLinearGradient(){return {addColorStop(t,s){stops.push([t,s])}}}};
 function draw(a,z){fills.length=0;r.rays=[];r.beam(a,z,'#72cfff',.37,{pulse:true});r.drawBeams()}
 draw([0,0,1],[0,0,11]);`);
 assert.equal(run('fills.length'),0);
 run('draw([-1,0,15],[1,0,15])');
 assert.ok(run('fills.length===3&&fills.every(q=>q[1][1]-q[0][1]<q[2][1]-q[3][1])'));
 assert.ok(run("stops[0][1]==='transparent'&&stops.at(-1)[1]==='transparent'"));
 run('draw([1,0,-2],[2,0,7])');
 assert.ok(run('fills.length===3&&fills.flat(2).every(Number.isFinite)'));
});
