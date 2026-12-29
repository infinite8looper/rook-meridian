import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from '../scripts/play/reference-set.mjs';
import {fatherRoots,fatherCoverage,fatherTurns,auditFather} from '../scripts/play/father-portrait-audit.mjs';

const {FATHER_PORTRAIT:site,FATHER_BASELINE:baseline}=process.env;
const report=()=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/father-portrait-03.json',import.meta.url)));

test('Father 03 counts off-surface corners even when the root centre lies inside',()=>{
 // Box aligned with the measuring rays. A cap fan has an elevated
 // centre and four attached rim vertices. Only the rim must be seated.
 const skin={kind:'skin',vertices:[
  [-75,1518,-89],[75,1518,-89],[75,1708,-89],[-75,1708,-89],
  [-75,1518,99],[75,1518,99],[75,1708,99],[-75,1708,99]
 ],triangles:[[0,1,2],[0,2,3],[4,5,6],[4,6,7],[0,4,5],[0,5,1],
  [1,5,6],[1,6,2],[2,6,7],[2,7,3],[3,7,4],[3,4,0]]};
 const cap={kind:'roots',vertices:[[0,1713,5],[-4,1706,5],[0,1706,9],[4,1706,5],[0,1706,1]],
  triangles:[[0,1,2],[0,2,3],[0,3,4],[0,4,1]]};
 const wave={kind:'wave',fibre:true,control:'ends',vertices:[[0,1709,5],[1,1706,5],[0,1706,6]]};
 const brow={kind:'brow',fibre:true,control:'brows',vertices:[[0,1613,100],[1,1613,97],[0,1614,97]]};
 const checks=fatherRoots([skin,cap,wave,brow]);
 assert.equal(checks.mass.vertices,4);
 assert.equal(checks.mass.outside,0);
 for(const key of ['ends','brow']){
  assert.equal(checks[key].count,1);
  assert.equal(checks[key].vertices,3);
  assert.equal(checks[key].outside,1);
  assert.equal(checks[key].minimum,-1);
 }
});

test('Father 03 counts visible samples by anatomical side, fibre layer and all four frame edges',()=>{
 const model=[{kind:'eye',vertices:[[-31,1616,100]]},{kind:'eye',vertices:[[31,1616,100]]},
  {kind:'roots',control:'mass'},{kind:'wave',control:'hair'},{kind:'wave',control:'ends'},{kind:'skin'}];
 const ids=[1,3,0,2,4,1,1,5,0],depth=[0,1,0,1,1,1,0,1,0];
 const row=fatherCoverage(model,ids,depth,3,3,90);
 assert.deepEqual([row.leftEye,row.rightEye,row.eyes],[0,1,1]);
 assert.deepEqual([row.mass,row.hair,row.ends,row.skin,row.boundary],[1,1,1,1,4]);
});

test('Father 03 report retains all root checks, unclipped turns and profile eye occlusion',()=>{
 const {roots,turns,fibres,previous}=report();
 assert.equal(previous,JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/neutral-cast-02.json',import.meta.url))).father.page);
 assert.equal(roots.mass.count,1);
 assert.ok(roots.mass.vertices>100);
 let total=0;
 for(const key of ['mass','hair','ends','brow','lash','stubble']){
  const row=roots[key];
  assert.ok(row.count>0&&row.minimum>0&&row.maximum>=row.minimum,key);
  assert.equal(row.outside,0,key);
  if(key!=='mass'){
   assert.equal(row.vertices,3*row.count,key);
   total+=row.count;
  }
 }
 assert.equal(total,fibres);
 assert.deepEqual(turns.map(t=>t.yaw),Array.from({length:24},(_,i)=>15*i));
 for(const row of turns){
  assert.equal(row.boundary,0);
  assert.ok(row.skin>0&&row.hair>0&&row.ends>0&&row.mass>0);
  assert.equal(row.eyes,row.rightEye+row.leftEye);
 }
 assert.ok(turns[0].rightEye>100&&turns[0].leftEye>100);
 assert.ok(turns[0].brow>0&&turns[0].stubble>0&&turns[0].lash>0);
 assert.ok(turns[6].rightEye>0&&turns[6].leftEye===0);
 assert.ok(turns[18].leftEye>0&&turns[18].rightEye===0);
 for(const key of ['eyes','brow','lash','stubble','mouth'])assert.equal(turns[12][key],0,key);
});

test('Father 03 archived comparison reproduces root margins and all 24 turns without writing',
 {skip:!site&&'Set FATHER_PORTRAIT to the frozen portrait folder'},()=>{
 const saved=report(),page=join(site,'check.html');
 const html=readFileSync(join(site,'index.html'),'utf8'),comparison=readFileSync(page,'utf8');
 assert.equal(digest(html),saved.page);
 assert.equal(digest(comparison),saved.comparison);
 if(baseline)assert.equal(digest(readFileSync(join(baseline,'index.html'))),saved.previous);
 assert.throws(()=>auditFather(site,baseline,page),/fresh study/);
 const data=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 assert.deepEqual(fatherRoots(data.model),saved.roots);
 const {turns,contact}=fatherTurns(data,site);
 assert.deepEqual(turns,saved.turns);
 assert.ok(comparison.includes(contact));
});
