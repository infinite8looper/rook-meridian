import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('Sounder gun shoes seat on their intended armor plates and its twin drives stay aligned',()=>{
 const run=game();
 run(`const id=Models.shipIndex('Sounder'),m=Models.ship(id);`);
 assert.ok(run(`m.hardpoints.length===3&&m.hardpoints.every(([x,y,z],i)=>{
   const seat=fixedSocket(id,i,false,m);
   return Math.abs(seat.surface[0]-x)<.0001&&Math.abs(seat.surface[2]-z)<.0001&&
     gunShoeError(m,seat,pilotHullScale)<.001;
 })`));
 assert.ok(run(`m.exhaust.length===2&&m.exhaust.every(({x,y,z,r},i)=>
   x===(i?1.29:-1.29)&&y===0&&Math.abs(z+2.0368)<.0001&&Math.abs(r-.1534)<.0001)`));
});

test('Long Measure armor has outward normals, distinct faces and no wear on glass or lamps',()=>{
 const run=game();
 const result=run(`(()=>{
  const m=Models.ship('Sounder'),seen=new Set();
  let invalid=0,duplicates=0;
  for(let i=0;i<m.p.length;i+=9){
   const points=[0,3,6].map(j=>m.p.slice(i+j,i+j+3)),normal=m.n.slice(i,i+3);
   const [a,b,c]=points;
   if(!(V.dot(V.cross(V.sub(b,a),V.sub(c,a)),normal)>1e-10))invalid++;
   if(m.wearFaces[i/9]){
    const axis=[Math.abs(a[0])>.91?Math.sign(a[0])*1.29:0,0,a[2]];
    if(V.dot(V.sub(a,axis),normal)<=0||m.e[i/3]!==0)invalid++;
   }
   const key=points.sort().join(' ');
   if(seen.has(key))duplicates++;
   seen.add(key);
  }
  return {invalid,duplicates,panels:m.wearPanelCount};
 })()`);
 assert.equal(result.invalid,0);
 assert.equal(result.duplicates,0);
 assert.ok(result.panels>=300);
});
