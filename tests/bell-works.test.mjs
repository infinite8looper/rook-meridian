import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('Bellwether apron plates and guide lights stay inside the berth collision envelope',()=>{
 const run=game();
 const result=run(`(()=>{
  const m=Landmarks.bellOreWorks(),seen=new Set(),lamps=[new Set(),new Set()];
  let radius=0,duplicates=0,plates=0;
  for(let i=0;i<m.p.length;i+=9){
   const points=[0,3,6].map(j=>m.p.slice(i+j,i+j+3));
   for(const p of points)radius=Math.max(radius,Math.hypot(...p));
   const key=points.sort().join(' ');
   if(seen.has(key))duplicates++;
   seen.add(key);
   const [x,y,z]=points[0];
   if(z<1.2||z>1.84||y<-.20||y>-.15)continue;
   if(Math.abs(x)<.39&&m.n[i+1]>.99&&Number.isFinite(m.uv[i/3*2]))plates++;
   if(Math.abs(x)>.39&&m.e[i/3]>.8&&m.n[i+2]>.99)lamps[+(x>0)].add(z);
  }
  return {radius,duplicates,plates,lights:lamps.map(s=>s.size)};
 })()`);
 assert.ok(result.radius<2.75);
 assert.equal(result.duplicates,0);
 assert.ok(result.plates>0);
 assert.ok(result.lights[0]>=4);
 assert.equal(result.lights[0],result.lights[1]);
});
