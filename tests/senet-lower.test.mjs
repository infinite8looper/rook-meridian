import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {panelEdges} from '../scripts/play/cast-pattern.mjs';
import {crossings} from '../scripts/play/cast-crossings.mjs';
import {prepareSenet} from '../scripts/play/senet-measure.mjs';
import {senetStance} from '../scripts/play/senet-stance.mjs';
import {roundedSenet} from '../scripts/play/senet-stance-audit.mjs';
import {senetTailoring} from '../scripts/play/senet-tailoring.mjs';
import {senetLegwear} from '../scripts/play/senet-trousers.mjs';
import {senetBoots} from '../scripts/play/senet-boots.mjs';
import {senetScuff,senetWorkwear} from '../scripts/play/senet-drill.mjs';
import {shirtMaterials,shirtEdges} from '../scripts/play/senet-shirt-audit.mjs';
import {shadeConstruction} from '../scripts/play/tailor-render.mjs';

const donor=process.env.ROOK_DONOR;
const skip=!donor&&'Set ROOK_DONOR to the verified CC0 donor directory';
let body;
function stance(){
 if(!body){
  const d=prepareSenet(donor);
  const weights=JSON.parse(readFileSync(join(donor,'weights.game_engine.json'))).weights;
  body=roundedSenet(senetStance(d,weights)[0]);
 }
 return body;
}
const pants=senetLegwear().map(roundedSenet),boots=senetBoots().map(roundedSenet);
const layers=[...pants,...boots];

test('A displaced outline and a wider leg report different residuals',()=>{
 const art=[[[2,0],[8,0],[8,1],[2,1]]];
 const scan=(l,r)=>{
  const pixels=new Uint8ClampedArray(48);
  pixels.fill(255,l*4,r*4);
  const d=shirtEdges(art,pixels,12,0,0,0,true);
  return [d.meanCentreShiftPx,d.meanAbsoluteWidthErrorPx];
 };
 assert.deepEqual(scan(4,10),[2,0]);
 assert.deepEqual(scan(1,9),[0,2]);
});

test('One open waist and two gathered hems, with independent pockets and footwear',()=>{
 const main=pants[0],rings=panelEdges(main);
 assert.equal(rings.length,3);
 assert.deepEqual(rings.map(r=>r[0][1]).sort((a,b)=>a-b),[168,168,990]);
 assert.equal(new Set(layers.map(m=>m.name)).size,layers.length);
 for(const m of layers){
  assert.ok(m.vertices.every(p=>p.every(Number.isFinite)&&p[1]>=0),m.name);
  assert.ok(m.triangles.every(t=>new Set(t).size===3&&t.every(i=>m.vertices[i])),m.name);
 }
 for(const side of ['Right','Left']){
  const pieces=boots.filter(m=>m.name.startsWith(side));
  assert.equal(pieces.filter(m=>m.kind==='bronze').length,16);
  assert.equal(pieces.filter(m=>m.name.includes('cross lace')).length,14);
  const ground=pieces.flatMap(m=>m.vertices.filter(p=>p[1]===0));
  assert.ok(ground.some(p=>p[2]<-70)&&ground.some(p=>p[2]>60));
  assert.ok(pants.some(m=>m.name===side+' leg • cargo pocket'));
 }
});

test('Standing skin, shirt, trousers and boots clear one another after rounding',{skip},()=>{
 const vertices=[],triangles=[],owner=[];
 const parts=[stance(),...senetTailoring().map(roundedSenet),...layers];
 for(const part of parts){
  const offset=vertices.length;
  for(const p of part.vertices){vertices.push(p);owner.push(part)}
  for(const t of part.triangles)triangles.push(t.map(i=>i+offset));
 }
 // Trim, stitches and fasteners are deliberately sewn into their backing.
 const check=crossings({vertices,triangles},({lo})=>lo[1]<1000,(a,b)=>{
  const x=owner[a.t[0]],y=owner[b.t[0]];
  const garment=m=>m.layer==='boots'||m.layer==='trousers';
  return (garment(x)||garment(y))&&(x===y||x.layer!==y.layer);
 });
 assert.ok(check.count>280000);
 assert.deepEqual(check.hits.slice(0,8),[]);
});

test('No leg or foot shows through the clothes in a full turn',{skip},()=>{
 const skin=stance();
 const model=[{...skin,triangles:skin.triangles.filter(t=>!t.some(i=>skin.areas[i].endsWith('arm')))},...layers];
 const colors=Object.fromEntries(model.map(m=>[m.kind,'#808080']));
 for(let yaw=0;yaw<360;yaw+=15){
  const a=yaw*Math.PI/180,S=Math.sin(a),C=Math.cos(a);
  const project=([x,y,z])=>[248+z*S-x*C,968-y,x*S+z*C];
  let exposed=0,covered=0;
  shadeConstruction(model,project,colors,496,972,S,C,(m,p,ids,xyz,depth)=>{
   for(let i=0;i<depth.length;i++){
    if(!depth[i])continue;
    if(ids[i])covered++;
    else exposed++;
   }
  });
  assert.ok(covered>120000);
  assert.equal(exposed,0,'angle '+yaw);
 }
});

test('Boot leather and drill come from different regions in Senet’s rear references',()=>{
 const sheets=shirtMaterials(),views={'rear-1':{cell:[0,0]},'rear-2':{cell:[543,0]}};
 const maps=senetWorkwear(sheets,views);
 const marked=Buffer.alloc(sheets.rear.pixels.length);
 for(let i=0;i<marked.length;i+=4)marked.set([242,86,39,255],i);
 for(const [x,y,w,h,red] of [[186,817,68,78,81],[698,1077,53,77,81],[329,1265,52,38,139],[881,1261,44,34,139]]){
  for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++)marked.set([red,64,50,255],4*(u+v*1086));
 }
 const isolated=senetWorkwear({rear:{w:1086,pixels:marked}},views);
 for(const [key,red] of [['drill',81],['hide',139]]){
  for(const m of isolated[key])assert.ok(m.rgb.every((v,i)=>i%3||v===red));
  for(const m of maps[key])assert.equal(m.count,m.w*m.h);
 }
 const out=[0,0,0],tmp=[];
 for(const m of layers)for(let i=0;i<m.vertices.length;i+=127){
  senetScuff(maps,m,...m.vertices[i],.85,out,tmp);
  assert.ok(out.every(Number.isFinite));
 }
});
