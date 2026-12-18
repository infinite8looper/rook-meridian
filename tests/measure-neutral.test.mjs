import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {measurement,totals} from '../scripts/play/measure-neutral.mjs';

const art='docs/art-reference/hearth/rook-01';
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
 assert.equal(sum.passing,0);
 assert.equal(sum.iou,1952659/(1952659+34668+62848));
 assert.equal(sum.pixels,4717920);
 assert.equal(sum.exact,15586);
 assert.equal(sum.exactSubject,1448);
 assert.equal(sum.subjectMAE.toFixed(2),'18.88');
});
