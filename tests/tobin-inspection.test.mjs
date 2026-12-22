import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

test('the bail fits under a hollow lid and the tray clears the open catch before settling',()=>{
 const run=game();
 const {tray,box,lid}=run(`Object.fromEntries(['tray','box','lid'].map(key=>[key,Landmarks.tobinTin(key)]))`);
 for(const mesh of [tray,box,lid]){
  assert.ok(mesh.p.every(Number.isFinite)&&mesh.n.every(Number.isFinite));
  assert.equal(mesh.n.length,mesh.p.length);
 }
 const top=Math.max(...tray.p.filter((_,i)=>i%3===1));
 // Cast up from the top of the bail to the inside of the actual lid.
 const gap=run(`meshContact(Landmarks.tobinTin('lid'),[.117,.081+${top}-.144,.183],[0,1,0]).distance`);
 assert.ok(gap>.001&&gap<.010,gap);
 const pose=run('tobinTinPose');
 for(let i=0;i<=400;i++){
  const {at,lift,across,tray,lower}=pose(1,i/200);
  if(across>0)assert.equal(lift,1);
  if(lower>0&&lower<1){
   assert.ok(tray[0]-.204>at[0]+.303,'clear of latch throughout descent');
  }
  if(across===1&&lower===1)assert.ok(Math.abs(tray[1]-at[1])<1e-8);
 }
 assert.ok(run(`tinTrayShadows().pixels.some(v=>v<180)`));
});

test('the counter camera keeps both chits, the work order and the tray in view',()=>{
 const run=game();
 for(const [w,h] of [[568,320],[844,390],[1360,765],[1440,810]]){
  const bounds=run(`(()=>{
   const cam=tobinInspectionCamera(2,${w},${h}),v=Math.tan(cam.fov/2),r={cam,lens:[v*${w}/${h},v]},pose=tobinTinPose(1,2);
   const limits={};
   for(const part of ['receipt','tray','lid']){
    const p=Landmarks.tobinTin(part).p,at=part==='lid'?V.add(pose.at,[0,.144,-.133]):part==='tray'?pose.tray:pose.at;
    const basis=part==='lid'?V.basis(0,pose.lid):V.basis();
    const b=limits[part]={x0:1,x1:0,y0:1,y1:0};
    for(let i=0;i<p.length;i+=3){
     const point=mountToWorld(p.slice(i,i+3),at,basis,1);
     const {x,y}=SpaceRenderer.prototype.project.call(r,point);
     b.x0=Math.min(x,b.x0);b.x1=Math.max(x,b.x1);b.y0=Math.min(y,b.y0);b.y1=Math.max(y,b.y1);
     if(part==='receipt'){
      const front=(pose.at[2]+.134-point[2])/(cam.eye[2]-point[2]);
      if(V.mix(point,cam.eye,front)[1]<=pose.at[1]+.145)throw Error('the rim hides the pay slip');
     }
    }
   }
   return limits;
  })()`);
  for(const b of Object.values(bounds))assert.ok(b.x0>0&&b.x1<1&&b.y0>0&&b.y1<1,JSON.stringify({w,h,b}));
  assert.ok(bounds.tray.x1<bounds.receipt.x0);
 }
});
