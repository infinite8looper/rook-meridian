import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function collision(){
 const {run}=game();
 // Last run from the lower berth. Work relative to October so the
 // projection checks stay independent of the Frostline world offset.
 run(`
  const axis=V.unit([.15339978,.0164946,.98802654]);
  const lead={model:35,scale:32,yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(axis[1]),roll:0,pos:V.mul(axis,-710)};
  const block={model:36,scale:61,yaw:Math.atan2(-.96,-.28),pitch:0,roll:0,pos:[0,0,0]};
  const s={impact:block.pos.slice(),prisonEscape:{ramAxis:axis,clock:30,fuseAt:30}},r=s.prisonEscape;
  const hit=greyfinCollision(lead,block,axis);
  const approach=dt=>{r.clock+=dt;closeGreyfin(lead,block,r,dt)};
  const record=e=>({pos:e.pos.slice(),basis:V.basis(e.yaw,e.pitch,e.roll),scale:e.scale});
 `);
 return run;
}

test('the strike starts at physical contact and the fracture follows the save clock',()=>{
 const run=collision();
 run(`approach(1.9);const before=greyfinStrike(s,s.impact);approach(.1);
  const start=r.strikeAt;approach(.09);
  const view=state=>{
   const effect=greyfinStrike(state,[0,0,-220]),jets=[];
   drawGreyfinStrike({beam:(...a)=>jets.push(a),mesh(){},glow(){}},effect);
   return JSON.stringify([effect,jets]);
  };`);
 assert.ok(run('!before&&r.contactGap>110&&r.contactGap<145'));
 assert.ok(run('r.strikeAt===start&&Math.abs(start-30-(710-hit.gap)/300)<1e-8'));
 assert.ok(run('Math.abs(dist(lead.pos,block.pos)-hit.gap)<.001'));
 assert.ok(run('dist(r.strikePoint,lead.pos)<72&&dist(r.strikePoint,block.pos)<75'));
 assert.ok(run('JSON.parse(view(s))[1].length>10'));
 assert.equal(run('view(s)'),run('view(JSON.parse(JSON.stringify(s)))'));
 assert.ok(run('!greyfinStrike(s,[0,0,4000])'));
 assert.ok(run('r.clock+=4;!greyfinStrike(s,s.impact)'));
});

test('all six severed hull sections keep their shape and clear one another throughout the broadcast',()=>{
 const run=collision();
 const [meshes,frames,initial]=run(`
  approach(2.2);
  r.wreck={lead:record(lead),target:record(block)};
  const splits=frostlineSections.map(([index,group])=>Models.frostlineWreck(index,group));
  if(splits.some(m=>!m.surfaceTexture||m.exhaust.length||m.e.length*3!==m.p.length||
    m.n.length!==m.p.length||m.c.length!==m.p.length||m.n.some(n=>!Number.isFinite(n))))throw Error('Invalid wreck section');
  [splits.map(m=>m.p),Array.from({length:541},(_,i)=>frostlineSections.map(piece=>frostlineSectionPose(r.wreck,piece,i/30))),r.wreck]
 `);
 const dot=(x,y)=>x[0]*y[0]+x[1]*y[1]+x[2]*y[2];
 function support(i,pose,axis,sign){
  const [x,y,z]=pose.basis.map(e=>dot(axis,e)*sign),mesh=meshes[i];
  let far=-Infinity;
  for(let k=0;k<mesh.length;k+=3)far=Math.max(far,mesh[k]*x+mesh[k+1]*y+mesh[k+2]*z);
  return far*sign*pose.scale+dot(pose.pos,axis);
 }
 assert.equal(meshes.length,6);
 for(const [frame,row] of frames.entries()){
  for(const [i,a] of row.entries()){
   assert.equal(a.scale,i<3?32:61);
   a.basis.forEach((n,k)=>assert.ok(Math.abs(dot(n,n)-1)<1e-8&&Math.abs(dot(n,a.basis[(k+1)%3]))<1e-8));
   for(let j=i+1;j<row.length;j++){
    const b=row[j];
    const axes=[initial.target.basis[0],initial.lead.basis[2],initial.target.basis[2],...a.basis,...b.basis];
    const clear=axes.some(n=>support(i,a,n,1)<support(j,b,n,-1));
    assert.ok(clear,'No separating plane at frame '+frame+' for sections '+i+' and '+j);
   }
  }
 }
});
