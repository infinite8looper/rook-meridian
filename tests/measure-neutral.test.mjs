import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {measurement,totals} from '../scripts/play/measure-neutral.mjs';

const art='docs/art-reference/hearth/rook-01';
test('the facing calibration only accepts the same actor under the recorded camera shift',t=>{
 const dir=mkdtempSync(join(tmpdir(),'rook-measure-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const {geometry,cameras}=JSON.parse(readFileSync(join(art,'facing-control.json')));
 const control=join(art,'hem-fit.json');
 const check=()=>measurement(art,dir,control,true);
 writeFileSync(join(dir,'reference.json'),JSON.stringify({geometry:'another',cameras}));
 assert.throws(check,/unchanged model/);
 cameras.rear[1][5]+=.001;
 writeFileSync(join(dir,'reference.json'),JSON.stringify({geometry,cameras}));
 assert.throws(check,/calibrated camera/);
});
test('a changed lens invalidates the comparison before counting pixels',t=>{
 const dir=mkdtempSync(join(tmpdir(),'rook-measure-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const {cameras}=JSON.parse(readFileSync(join(art,'refined-fit.json')));
 cameras.body[1][3]+=.001;
 writeFileSync(join(dir,'reference.json'),JSON.stringify({geometry:'proposal',cameras}));
 assert.throws(()=>measurement(art,dir,join(art,'hand-fit.json')),/calibrated camera/);
});
test('native pixels, subject pixels and pooled outline counts use distinct denominators',()=>{
 const {matches}=JSON.parse(readFileSync(join(art,'hand-fit.json')));
 const sum=totals(matches);
 assert.equal(sum.views,14);
 assert.ok(!Object.hasOwn(sum,'passing'));
 assert.equal(sum.iou,1952659/(1952659+34668+62848));
 assert.equal(sum.pixels,4717920);
 assert.equal(sum.exact,15586);
 assert.equal(sum.exactSubject,1448);
 assert.equal(sum.subjectMAE.toFixed(2),'18.88');
});

test('regional RGB, alpha and shape checks use native bounds and the original mask runs',async()=>{
 const {regionReport}=await import('../scripts/play/compare-reference.mjs');
 const sheet=new Uint8Array(8*3*4).fill(120),frame=new Uint8Array(6*2*4).fill(120);
 // Two changes inside the region and one outside its right edge.
 sheet[4*(2*8+3)]=150;
 frame[4*(6+3)+3]=50;
 frame[4*(6+4)]=65;
 const spans=[[[],[]],[[1,3],[0,2,3,5]]];
 const rect=[2,1,4,2];
 const report=r=>regionReport(sheet,8,[1,1,6,2],frame,r,spans);
 assert.deepEqual(report(rect),{rect,pixels:2,exact:0,meanAbsoluteRGB:5,missing:1,extra:1});
 assert.throws(()=>report([1,0,7,1]),/rectangle/);
 assert.throws(()=>report([1,0,1,1]),/rectangle/);
 assert.throws(()=>report([1,.1,3,1]),/rectangle/);
 assert.deepEqual(regionReport(sheet,8,[1,1,6,2],frame,rect),{rect,pixels:2,exact:0,meanAbsoluteRGB:5});
});
