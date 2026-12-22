import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

test('Under Seal renders the contact geometry, including the empty bays and exposed contacts',()=>{
 const run=game();
 for(const part of ['body','stamp','clock']){
  const m=run('Landmarks.claimBuoy("'+part+'")');
  assert.equal(m.canvasDepth,true);
  assert.equal(m.n.length,m.p.length);
  assert.equal(m.c.length,m.p.length);
  assert.equal(m.e.length*3,m.p.length);
  for(const values of [m.p,m.n,m.c,m.e])assert.ok(values.every(Number.isFinite));
  let axial=0,radial=0,radius=0;
  for(let i=0;i<m.n.length;i+=3){
   assert.ok(Math.abs(Math.hypot(m.n[i],m.n[i+1],m.n[i+2])-1)<1e-6);
   const [x,y,z]=m.p.slice(i,i+3);
   axial=Math.max(axial,Math.abs(z));
   radial=Math.max(radial,Math.hypot(x,y));
   radius=Math.max(radius,Math.hypot(x,y,z));
  }
  if(part==='body')assert.ok(radius<8&&radius>7);
  else{
   assert.equal(axial,1.4);
   assert.ok(radial<.78&&radius<1.6);
  }
  for(const gl of [true,false]){
   assert.equal(m,run(`(()=>{
    const pos=[56,7,-11],b=V.basis(.82,-.17,.53);let viewed;
    drawClaimBuoy({gl:${gl},mesh:(key,build,p,s,axes)=>{
     if(pos===p&&s===1&&b===axes)viewed=build();
    }},pos,b,'${part}');
    return viewed;
   })()`));
  }
 }
 assert.notEqual(run("Landmarks.claimBuoy('stamp')"),run("Landmarks.claimBuoy('clock')"));
});

test('both 2.8 m recorders clear their guide rails up to the contact bed when rolled',()=>{
 const run=game();
 const depths=run(`(()=>{
  const hull=Landmarks.claimBuoy('body'),axes=V.basis(-.26,.19,-.49),at=[73,38,240];
  const hit=(x,y)=>orientedMeshContact(hull,at,axes,1,mountToWorld([x,y,-10],at,axes,1),axes[2],10)?.distance;
  return claimPulseLamps.map(([x,y,z])=>({
   lamp:hit(x,y)-10-z,bed:hit(x,0)-10,
   wall:hit(x+.91,0)-10,
   insertion:Math.min(...Array.from({length:64},(_,i)=>{
    const a=Math.PI*i/32;
    return hit(x+.78*Math.sin(a),.78*Math.cos(a))-10;
   }))
  }));
 })()`);
 assert.equal(depths.length,2);
 for(const {lamp,bed,wall,insertion} of depths){
  assert.ok(Math.abs(lamp)<1e-6);
  assert.ok(bed< -1.35&&bed> -1.38);
  assert.ok(wall< -4.1);
  assert.ok(insertion> -1.3);
 }
});
