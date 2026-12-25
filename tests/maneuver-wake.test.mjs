import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function bench(){
 const {run}=game();
 run(`const r={gl:true,jets:[],canvas:{width:1280,height:720},lens:[1,.56],
  project:SpaceRenderer.prototype.project,cam:{eye:[0,0,-14],basis:V.basis()}};
 const pilot={pos:[0,0,0],vel:[0,0,0],direction:V.basis()},hull=shipMesh(0);
 function sample(n,side=0,turn=0){
  worldClock=n/60;
  pilot.sideThrust=side;pilot.turnThrust=turn;
  r.jets=[];
  drawManeuverJets(r,pilot,hull);
  return r.jets.map(j=>{
   const port=hull.maneuverPorts.find(p=>dist(j.origin,mountToWorld(p.pos,pilot.pos,pilot.direction,pilotHullScale))<1e-6);
   let energy=0,extent=0;
   visitDrivePackets(j,(pos,axis,w,l,c,a)=>{
    energy+=a;
    if(a>.005)extent=Math.max(extent,V.dot(V.sub(pos,j.origin),j.axis));
   });
   return {energy,extent,side:port.side,fore:port.fore,axis:j.axis,n:j.history.length,flux:j.flux};
  });
 }`);
 return run;
}

test('the side jets start at their sockets and disperse while opposite jets brake',()=>{
 const run=bench();
 assert.equal(run('sample(0).length'),0);
 const onset=run('sample(1,1)');
 assert.equal(onset.length,2);
 const burning=run('for(let n=2;n<12;n++)sample(n,1);sample(12,1)');
 assert.deepEqual(burning,run('sample(12,1)'));
 for(const [i,jet] of burning.entries()){
  assert.equal(jet.side,-1);
  assert.equal(jet.axis[0],-1);
  assert.ok(jet.energy>onset[i].energy&&jet.extent>onset[i].extent);
 }
 const brake=run('sample(13,-1)');
 assert.equal(brake.length,4);
 assert.ok(brake.every(j=>j.energy>0&&(j.side<0?j.flux===0:j.flux===1)));
 const fading=run('sample(14,-1)');
 assert.ok(fading.filter(j=>j.side===-1).every((j,i)=>j.energy<brake[i].energy));
 const late=run('for(let i=15;i<26;i++)sample(i,-1);sample(26,-1)');
 assert.ok(late.every(j=>j.side===1?j.energy>0:j.energy===0));
 assert.equal(run('sample(60)').length,0);
});

test('yaw fires opposing corners, follows bank, and weak steering tapers the light',()=>{
 const run=bench();
 const pair=run('pilot.direction=V.basis(0,0,.42);sample(0,0,1)');
 assert.equal(pair.length,2);
 assert.notEqual(pair[0].fore,pair[1].fore);
 assert.equal(pair[0].side,-pair[1].side);
 assert.ok(pair.every(j=>Math.abs(j.axis[1])>.3));
 const weak=run('sample(1,0,.05)');
 assert.ok(weak.every(j=>j.flux>0&&j.flux<.1));
 assert.equal(run('sample(0).length'),0);
});

test('a cut port drive leaves gas without killing its running neighbor',()=>{
 const run=bench();
 run(`Object.assign(r,{cache:new Map(),mesh(k,build){if(!this.cache.has(k))this.cache.set(k,{m:build()})},glow(){}});
 function burn(i,cut){
  r.jets=[];
  drawShip(0,pilot.pos,2,V.basis(),null,1,r,cut,false,i/60,null,null,0,pilot);
  return r.jets.map(j=>{
   let energy=0;
   visitDrivePackets(j,(p,d,r,l,c,a)=>energy+=a);
   return {x:j.origin[0],flux:j.flux,energy};
  });
 }`);
 const cut=run('for(let i=0;i<15;i++)burn(i,false);burn(15,true)');
 assert.ok(cut.some(j=>j.x<0&&!j.flux&&j.energy>0));
 assert.ok(cut.some(j=>j.x>0&&j.flux&&j.energy>0));
 const clear=run('for(let i=16;i<48;i++)burn(i,true);burn(48,true)');
 assert.ok(clear.length&&clear.every(j=>j.x>=0&&j.flux));
});
