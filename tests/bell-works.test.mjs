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

test('nothing on the station stands in front of the weighhouse window over the freight berth',()=>{
 const run=game();
 const near=run(`(()=>{
  const m=Landmarks.bellOreWorks(),eye=bellWindowEyes.berth,h=Math.tan(.52);
  let closest=Infinity;
  for(const subject of [[0,-.01,1.43],[0,.1,1.9],[-.2,-.05,1.6]]){
   const b=lookAt(eye,subject,1.04).basis;
   for(let i=-10;i<=10;i++)for(let j=-6;j<=6;j++){
    const ray=V.unit(V.add(b[2],V.add(V.mul(b[0],i/10*h*1.6),V.mul(b[1],j/6*h))));
    closest=Math.min(closest,meshContact(m,eye,ray,9)?.distance??Infinity);
   }
  }
  return closest;
 })()`);
 assert.ok(near>.25,'closest structure '+near);
});
