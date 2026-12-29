import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {crossings} from '../scripts/play/cast-crossings.mjs';
import {prepareSenet} from '../scripts/play/senet-measure.mjs';
import {senetStance} from '../scripts/play/senet-stance.mjs';
import {roundedSenet} from '../scripts/play/senet-stance-audit.mjs';
import {senetTailoring} from '../scripts/play/senet-tailoring.mjs';
import {senetLegwear} from '../scripts/play/senet-trousers.mjs';
import {senetHarness} from '../scripts/play/senet-harness.mjs';
import {senetLeather,gearContact,wornLeather,finishSenetHarness} from '../scripts/play/senet-leather.mjs';
import {shirtMaterials} from '../scripts/play/senet-shirt-audit.mjs';
import {gearViews,measureHarness} from '../scripts/play/senet-registration.mjs';

const donor=process.env.ROOK_DONOR;
const skip=!donor&&'Set ROOK_DONOR to the verified CC0 donor directory';
const gear=senetHarness().map(roundedSenet);
let study;
function fitted(){
 if(!study){
  const data=prepareSenet(donor);
  const weights=JSON.parse(readFileSync(join(donor,'weights.game_engine.json'))).weights;
  study={data,skin:roundedSenet(senetStance(data,weights)[0])};
 }
 return study;
}

test('Senet carries two continuous straps, a rear X, belt and separately bound journal',()=>{
 const names=new Set(gear.map(m=>m.name));
 assert.equal(names.size,gear.length);
 for(const m of gear){
  assert.equal(m.layer,'harness');
  assert.ok(m.vertices.every(p=>p.every(Number.isFinite)&&p[1]>990&&p[1]<1480),m.name);
  assert.ok(m.triangles.every(t=>new Set(t).size===3&&t.every(i=>m.vertices[i])),m.name);
 }
 for(const side of ['Left','Right']){
  const m=gear.find(m=>m.name===side+' shoulder strap');
  assert.ok(m.vertices[0][0]*m.vertices.at(-1)[0]<0);
  assert.ok(m.vertices.some(p=>p[1]>1450));
  for(const k of ['shoulder','chest','lower','rear','back'])assert.ok(names.has(side+' '+k+' frame'));
 }
 for(const id of ['Back reinforcement','Book signatures','Book front board','Book rear board','Case hasp pin','Slate']){
  assert.ok(names.has(id));
  if(id!=='Back reinforcement')assert.ok(gear.find(m=>m.name===id).vertices.every(([x])=>x<0));
 }
});

function surface(parts){
 const vertices=[],triangles=[],owner=[];
 for(const part of parts){
  const k=vertices.length;
  for(const p of part.vertices){vertices.push(p);owner.push(part)}
  for(const t of part.triangles)triangles.push(t.map(i=>i+k));
 }
 return {vertices,triangles,owner:t=>owner[t.t[0]]};
}

test('Every fitting has a physical connection to the belt and no component cuts itself',()=>{
 const m=surface(gear),adj=new Map(gear.map(p=>[p.name,new Set()]));
 const self=new Set();
 crossings(m,()=>true,(a,b)=>!adj.get(m.owner(a).name).has(m.owner(b).name),(a,b)=>{
  const x=m.owner(a).name,y=m.owner(b).name;
  if(x===y)self.add(x);
  adj.get(x).add(y);
  adj.get(y).add(x);
 });
 assert.deepEqual([...self],[]);
 const seen=new Set(['Waist belt']);
 for(const part of seen)for(const other of adj.get(part))seen.add(other);
 assert.deepEqual(gear.map(m=>m.name).filter(k=>!seen.has(k)),[]);
 for(const side of ['Left','Right'])for(const id of ['shoulder','chest','lower','rear','back']){
  const prefix=side+' '+id;
  const axle=adj.get(prefix+' spindle');
  assert.ok(axle.has(prefix+' frame'));
  assert.ok(axle.has(prefix+' wrap 1')||axle.has(prefix+' wrap -1'),prefix);
 }
});

test('No harness fitting crosses skin, shirt or trousers in the rounded neutral pose',{skip},()=>{
 const {skin}=fitted();
 const m=surface([skin,...senetTailoring().map(roundedSenet),...senetLegwear().map(roundedSenet),...gear]);
 const isGear=t=>m.owner(t).layer==='harness';
 const result=crossings(m,({lo,hi})=>lo[1]<1480&&hi[1]>990,(a,b)=>isGear(a)!==isGear(b));
 assert.deepEqual(result.hits.slice(0,6),[]);
});

test('Leather swatches exclude hair, gold twill and skin even when they pass the colour test',()=>{
 const sheets=shirtMaterials(['face']),views={'face-1':{cell:[0,0]},'face-4':{cell:[0,512]}};
 const maps=senetLeather(sheets,views);
 assert.ok(maps.every(m=>m.count>800));
 const marked=Buffer.alloc(sheets.face.pixels.length);
 for(let i=0;i<marked.length;i+=4)marked.set([130,98,90,255],i);
 for(const [x,y,w,h] of [[102,477,40,34],[415,474,32,37],[109,935,48,45],[369,938,45,44]])
  for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++)marked.set([73,61,45,255],4*(u+v*1536));
 const isolated=senetLeather({face:{w:1536,pixels:marked}},views);
 for(const m of isolated)assert.ok(m.rgb.every((v,i)=>v===[73,61,45][i%3]));
 const out=[0,0,0],tmp=[];
 for(const m of gear)for(let i=0;i<m.vertices.length;i+=71){
  wornLeather(maps,m.kind,...m.vertices[i],.91,out,tmp);
  assert.ok(out.every(Number.isFinite));
 }
});

test('Harness contact follows the model and disappears when hidden',()=>{
 const field=gearContact(gear);
 assert.ok(field(0,1090,118)<.85);
 assert.equal(field(0,1301,126),1);
 const pixels=Uint8Array.from([142,87,51,255]);
 finishSenetHarness([{layer:'shirt'}],pixels,[0],[0,1090,118],[1],1,1,{harnessContact:field,face:{}},{},true);
 assert.deepEqual([...pixels],[142,87,51,255]);
});

test('Oblique registration keeps original cameras and improves visible hardware alignment',{skip},()=>{
 const {data}=fitted();
 const original=structuredClone(data.views);
 const before=measureHarness(gear,data.views),after=measureHarness(gear,gearViews(data.views));
 assert.deepEqual(original,data.views);
 for(const id of ['body-1','body-4'])assert.deepEqual(before[id],after[id]);
 for(const id of ['body-2','body-6','rear-1','rear-2'])assert.ok(after[id].meanPx<before[id].meanPx,id);
});
