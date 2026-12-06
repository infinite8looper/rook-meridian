import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

const close=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);

test('the cinematic hull nose and tail line up with the source ship about a banked path origin',()=>{
 const {run}=game({startFree:false});
 const ranges=run(`(()=>{
  const pose=sphereFilmShipPose('rook',59.1);
  return U.ships.slice(0,31).map(h=>{
   const box=contactTree(shipMesh(h.model)),fit=sphereFilmHullPose(h.model,h.registry,pose,2.25);
   const end=z=>V.dot(V.sub(mountToWorld([0,0,z],fit.pos,fit.basis,fit.scale),pose.pos),pose.basis[2]);
   return [h.registry,end(box.hi[2]),end(box.lo[2]),fit.scale];
  });
 })()`);
 assert.equal(ranges.length,31);
 for(const [,ahead,aft,scale] of ranges){assert.ok(ahead>0&&aft<0&&scale>0)}
 for(const [name,bow,stern] of [['Starflier',4.23306,-9.03488],['Anubis',7.69147,-9.71607],['Valkyrie',8.34539,-8.30384],['Rhino',14.7093,-14.4978]]){
  const row=ranges.find(r=>r[0]===name);close(row[1],bow,.0001);close(row[2],stern,.0001);
 }
 assert.equal(run("sphereFilmHullPose(0,'Meridian expansion',sphereFilmShipPose('rook',70),2.25).scale"),2.25);
});

test('the player gun, cartridge, shield and artifact keep their hull registration; all five engines use the cinematic hull size',()=>{
 const {run}=game({startFree:false});
 const result=run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,
  mission:{source:'story',index:12,step:7,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:true,sphereWing:{}}});
  spawnLocal();enterFlight();
  (()=>{
   const pose=sphereFilmShipPose('rook',7.1),f=sphereFilmHullPose(ship().model,ship().registry,pose,pilotHullScale),factor=f.scale/pilotHullScale;
   const cam=sphereFilmCamera(7.1),calls=[],baseline=[];
   const capture={cam,mesh(key,m,at,size,b){calls.push({key,at,size});if(!this.cache.has(key))this.cache.set(key,{m:m()})},beam(){},glow(){},field(){},cache:new Map(),
    project(){return {z:40}},lens:[.4,.2],canvas:{height:600},gl:true,jets:[]};
   drawSphereFilmAllies(capture,{age:7.1},cam);
   visitPlayerEquipment({pos:f.pos,direction:f.basis},{mesh:(key,m,at,size,b)=>baseline.push({key,at,size}),glow(){},beam(){}});
   let checked=0,delta=0;
   for(const base of baseline){
    const shown=calls.find(v=>v.key===base.key&&typeof base.size==='number'&&Math.abs(v.size-base.size*factor)<.001&&
     dist(v.at,V.add(f.pos,V.mul(V.sub(base.at,f.pos),factor)))<.0001);
    if(shown){checked++;delta=Math.max(delta,Math.abs(shown.size-base.size*factor))}
   }
   const hulls=calls.filter(v=>/^h[0-9]/.test(v.key));
   const socket=capture.cache.get(hulls[0].key).m.exhaust[0];
   const exhaust=mountToWorld([socket.x,socket.y,socket.z],f.pos,f.basis,f.scale);
   const cradle=calls.find(v=>v.key==='choir-cell');
   const art=mountToWorld([0,-.78,-.35],f.pos,f.basis,f.scale);
   return {checked,all:baseline.length,keys:baseline.map(v=>v.key),delta,podSize:cradle.size,expected:.145*factor,offset:dist(cradle.at,art),
    near:dist(f.pos,pose.pos),hulls:hulls.length,jetDistance:dist(exhaust,capture.jets[0].origin),jetRadius:capture.jets[0].radius,expectedRadius:socket.r*f.scale};
  })()`);
 assert.equal(result.checked,result.all);assert.ok(result.checked>=4&&result.keys.some(k=>k.startsWith('mounted-gun-')));
 assert.ok(result.keys.some(k=>k.includes('round')));close(result.delta,0);
 close(result.podSize,result.expected);close(result.offset,0);assert.ok(result.near>1);assert.equal(result.hulls,5);close(result.jetDistance,0);close(result.jetRadius,result.expectedRadius);
});

test('each engine follows its own gated start, throttle and turn/return times',()=>{
 const {run}=game({startFree:false}),power=(role,slot,t)=>run(`sphereFilmEnginePower('${role}',${slot},${t})`);
 assert.equal(power('rook',0,4.4369),0);close(power('rook',0,4.437),1.02);
 close(power('rook',0,7.218),.22);assert.equal(power('rook',0,38.687),0);
 close(power('rook',0,55.375),.22);close(power('rook',0,57.625),.62);
 close(power('rook',0,65.654),.12);
 assert.equal(power('otto',0,14),0);assert.equal(power('otto',0,61.028),0);close(power('otto',0,61.029),.12);
 assert.equal(power('ward',0,56.595),0);close(power('ward',0,56.596),.32);assert.equal(power('ward',1,56.658),0);
 close(power('orrel',0,21.806),.22);
 assert.equal(power('kade',0,56.6),0);close(power('kade',1,56.6),.32);close(power('kade',2,56.6),.32);
 for(const role of ['rook','kade','ward','orrel','otto'])close(power(role,0,77.154),1.02);
});
