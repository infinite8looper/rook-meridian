import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {mairSleeves,mairSleevePoint,mairSleeveAudit} from '../scripts/play/mair-sleeves.mjs';
import {mairSleeveColors,mairSleeveHelpers,mairSleeveMaps,mairSleeveFinish} from '../scripts/play/mair-sleeve-pigment.mjs';
import {prepareMairStance} from '../scripts/play/mair-stance-review.mjs';
import {mairArt} from '../scripts/play/mair-measure.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {shadeConstruction} from '../scripts/play/tailor-render.mjs';
import {project} from '../scripts/play/reference-tailor.mjs';

test('Mair 05 sleeves join the 64-point shoulder and turn over a continuous cuff',()=>{
 const parts=mairSleeves({vertices:[[263,940,11],[-262,940,-2]],areas:['rarm','larm']});
 assert.equal(new Set(parts.map(p=>p.name)).size,4);
 for(const m of parts){
  assert.equal(m.layer,'coat');
  assert.equal(mairSleeveColors[m.kind],'#808080');
  const edges=new Set(),v=m.vertices;
  assert.ok(v.every(p=>p.every(Number.isFinite)&&p[1]>=890&&p[1]<=1180));
  for(const t of m.triangles)for(let i=0;i<3;i++){
   const a=t[i],b=t[(i+1)%3];
   assert.ok(a!==b&&v[a]&&v[b]&&!edges.has(a+'/'+b));
   edges.add(a+'/'+b);
  }
  let open=0;
  for(const key of edges){
   const [a,b]=key.split('/').map(Number);
   if(!edges.has(b+'/'+a)){
    assert.ok(Math.max(a,b)<64||Math.min(a,b)>=v.length-64);
    open++;
   }
  }
  assert.equal(open,128);
 }
 for(const s of [1,-1]){
  const [knit,cuff]=parts.slice(s===1?0:2);
  assert.deepEqual(knit.vertices.slice(-64),cuff.vertices.slice(0,64));
  for(let i=0;i<64;i++){
   const a=Math.PI*i/32;
   assert.deepEqual(knit.vertices[i],mairSleevePoint(s,a,1180));
   const [x,y,z]=knit.vertices[i];
   assert.equal(y,1180);
   assert.ok(Math.abs(x*s-(s>0?217:220)-50*Math.sin(a))<1e-8);
   assert.ok(Math.abs(z+(s>0?29:40)-66*Math.cos(a))<1e-8);
  }
 }
});

test('Mair 05 sleeve dyes sample only four native cloth patches and replay without module state',()=>{
 const sheets=readShirtArt(mairArt);
 const {rib,stock,roll,buff}=mairSleeveMaps(sheets);
 assert.deepEqual([rib,stock,roll,buff].map(m=>[m.count,...m.base.map(Math.round)]),
  [[2640,73,64,53],[1680,68,61,49],[390,134,105,85],[198,146,118,95]]);
 const viewer=runInNewContext([...mairSleeveHelpers,mairSleeveFinish,'mairSleeveFinish'].join('\n'));
 const model=[{layer:'coat',kind:'sleeveKnit'},{layer:'coat',kind:'cuffBuff'},
  {layer:'coat',kind:'stock'},{layer:'skin',kind:'sleeveKnit'}];
 const original=Uint8ClampedArray.from(Array(4).fill([128,128,128,255]).flat().concat([0,0,0,0]));
 function render(fn,textured){
  const pixels=original.slice();
  fn(model,pixels,[0,1,2,3,0],[291,1060,-20,-310,950,-1,155,1100,5,231,1120,6,0,0,0],
   null,5,1,sheets,{},textured,0,1);
  return pixels;
 }
 assert.deepEqual(render(viewer,false),original);
 const out=render(viewer,true);
 assert.deepEqual(out,render(mairSleeveFinish,true));
 assert.deepEqual(out.slice(8),original.slice(8));
 assert.ok(out[0]<100&&out[4]>out[0]+24&&out[4]>out[5]&&out[5]>out[6]);
});

test('Mair 05 rounded sleeves clear both 04 arms, cover all turns and follow the painted cuff rows',
 {skip:!process.env.ROOK_DONOR&&'Set ROOK_DONOR'},()=>{
 const {skin,views}=prepareMairStance(process.env.ROOK_DONOR);
 const parts=mairSleeves(skin),audit=mairSleeveAudit(skin,parts);
 assert.equal(audit.body,0);
 assert.equal(audit.self,0);
 assert.equal(Object.keys(audit.rays).length,4);
 for(const {samples,missed,minRadialMm} of Object.values(audit.rays)){
  assert.ok(samples>1800);
  assert.equal(missed,0);
  assert.ok(minRadialMm>4);
 }
 const arms={...skin,triangles:skin.triangles.filter(t=>t.every(i=>skin.areas[i].endsWith('arm')))};
 for(let j=0;j<24;j++){
  const a=j*Math.PI/12,S=Math.sin(a),C=Math.cos(a);
  shadeConstruction([arms,...parts],([x,y,z])=>[185+.55*(z*S-x*C),.55*(1190-y),x*S+z*C],
   {skin:'#80a7b7',...mairSleeveColors},370,162,S,C,(_,p,ids,xyz)=>{
    let bare=0,covered=0;
    for(let i=0;i<ids.length;i++){
     const y=xyz[3*i+1];
     if(!p[4*i+3]||y<980||y>1160)continue;
     if(ids[i])covered++;
     else bare++;
    }
    assert.ok(covered>2500);
    assert.equal(bare,0,'turn '+j*15);
   });
 }
 // Native 01 cuff envelopes [x min,x max,y min,y max]. The calibrated
 // rear obliques retain larger residuals than the six standing paintings.
 for(const [id,i,goal,limit] of [
  ['body-1',1,[104,147,318,349],5],['body-1',3,[317,360,319,349],5],
  ['body-2',1,[80,127,318,350],6],['body-3',1,[128,178,318,350],6],
  ['body-4',1,[252,296,319,349],6],['body-4',3,[41,85,319,349],6],
  ['body-5',3,[152,202,319,351],6],['body-6',3,[239,287,319,350],6],
  ['rear-1',1,[369,451,589,650],26],['rear-2',3,[83,165,591,655],26]
 ]){
  const pts=parts[i].vertices.map(p=>project(views[id],p));
  const extent=[0,1].flatMap(k=>[Math.min(...pts.map(q=>q[k])),Math.max(...pts.map(q=>q[k]))]);
  assert.ok(extent.every((x,j)=>Math.abs(x-goal[j])<=limit),id+' '+extent);
 }
});
