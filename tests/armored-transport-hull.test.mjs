import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the standard armored hull retains its measured datum, open bow runners, two drive throats and individual plate wear',()=>{
  const {run}=game();
  const bounds=JSON.parse(run(`const armored=Models.ship('Armored Transport'),bounds=contactTree(armored);
    JSON.stringify([bounds.lo,bounds.hi].map(v=>v.map(n=>n*15)))`));
  const survey=[[-11.2,-7.3,-15.4],[11.2,5.11,20.7]];
  for(let i=0;i<2;i++)for(let j=0;j<3;j++)assert.ok(Math.abs(bounds[i][j]-survey[i][j])<.06);
  assert.ok(run(`const down=(x,z)=>meshContact(armored,[x/15,1,z/15],[0,-1,0],2);
    !down(0,18)&&down(-2,18)&&down(2,18)&&down(-8,7)&&down(8,7)&&!down(6.40,7)&&
    armored.exhaust.length===2&&armored.wearPanelCount>30&&armored.wearFaces.some(i=>i%2===1)&&
    Models.ship(32)===armored&&Models.ship(32,'#5880a0').p.length===armored.p.length&&
    Models.ship(33)!==armored&&vesselHullMesh({model:32,prisonTransport:true})===Landmarks.prisonTransport()`));
});

test('each fitted carriage seat and the empty tenth cover are flush to the rendered and collidable hull',()=>{
  const {run}=game();
  const distances=JSON.parse(run(`const body=Models.ship(32),fit=body.armoredTransportFixtures;
    JSON.stringify(fit.map(({surface,normal})=>15*meshContact(body,V.add(surface,V.mul(normal,2/15)),V.mul(normal,-1),3/15).distance))`));
  assert.equal(distances.length,10);
  for(const [i,d] of distances.entries())assert.ok(Math.abs(d-2)<.001,'Mount '+(i+1)+' at '+d+' m');
});

test('the exposed forward shoulder covers are continuous plates over the hollow sockets',()=>{
  const {run}=game();
  const clear=run(`const carrier=Models.ship(32);
    [4,5].every(slot=>{
      const {surface,normal,basis}=carrier.armoredTransportFixtures[slot];
      return [-.30,0,.30].every(x=>{
        const inside=V.add(V.add(surface,V.mul(normal,-.003/15)),V.mul(basis[0],x/15));
        return !meshContact(carrier,inside,V.mul(normal,-1),.60/15);
      });
    })`);
  assert.ok(clear);
});

test('both Larch renderers expose the ion throats behind the armored engine boots',()=>{
 const {run}=game();
 for(const compact of [true,false]){
  const stats=JSON.parse(run(`(()=>{
   const hull=Models.ship(32,'#d75f1e',${compact});
   let hidden=0;
   for(const socket of hull.exhaust)for(let i=0;i<16;i++){
    const a=i*Math.PI/8,r=.85*socket.r;
    const at=[socket.x+r*Math.cos(a),socket.y+r*Math.sin(a),socket.z+.21*1.09/15];
    if(meshContact(hull,at,[0,0,-1],.5)||!meshContact(hull,at,[0,0,1],.01))hidden++;
   }
   return JSON.stringify({hidden,lamps:hull.sealLamps,exhaust:hull.exhaust.length,
    valid:hull.p.length===hull.n.length&&hull.e.length===hull.p.length/3&&
     [hull.p,hull.c,hull.n,hull.e,hull.wearFaces].every(buffer=>buffer.every(Number.isFinite))});
  })()`));
  assert.equal(stats.hidden,0);
  assert.equal(stats.exhaust,2);
  assert.equal(stats.lamps.length,2);
  assert.equal(stats.lamps[0][0],-stats.lamps[1][0]);
  assert.ok(stats.valid);
 }
});
