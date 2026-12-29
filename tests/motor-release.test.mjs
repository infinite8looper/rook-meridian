import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {releaseKey} from '../scripts/play/motor-release.mjs';

function pose(frame){
 const actor={pad:[0,0,0]},arm={pitch:0,roll:0,aim:0,swivel:0};
 releaseKey(actor,arm,frame/60);
 return {...arm,pad:actor.pad};
}

test('the release unloads the key before drawing the elbow back',()=>{
 const end=pose(180);
 for(let i=0;i<=159;i++)assert.deepEqual(pose(i),pose(0));
 assert.ok(pose(162).pad[1]>0);
 assert.equal(pose(162).pad[0],0);
 for(let i=160;i<=180;i++){
  const a=pose(i-1),b=pose(i);
  assert.ok(b.pad[1]>a.pad[1]&&b.pad[0]<=a.pad[0]&&b.pad[2]>=a.pad[2]);
  assert.ok(b.pitch>=a.pitch&&b.roll>=a.roll&&b.aim>=a.aim);
 }
 assert.deepEqual(end,pose(180));
 assert.ok(Math.abs(end.pad[1]-.066)<1e-7);
 assert.ok(end.pad[1]-pose(179).pad[1]<.0001);
});

const costume=process.env.ROOK_FIT_COSTUME;
test('the fitted hand clears the stationary key and matches the new guide at frame 180',
 {skip:!costume},t=>{
 const out=mkdtempSync(join(tmpdir(),'rook-lift-'));
 t.after(()=>rmSync(out,{recursive:true,force:true}));
 execFileSync(process.execPath,['scripts/play/motor-blocking.mjs',out,costume,'--release','--release-check']);
 const read=file=>JSON.parse(readFileSync(file,'utf8'));
 const sweep=read(join(out,'sweep.json')),mounts=read(join(out,'mounts.json'));
 const guide=read('docs/reference/motor-pool/release.json');
 assert.equal(sweep.length,22);
 assert.equal(mounts.length,sweep.length);
 for(const [i,s] of sweep.entries()){
  const m=mounts[i];
  assert.equal(Math.round(60*s.age),159+i);
  assert.equal(s.hits,0);
  assert.ok(s.contacts.kadeR.every(h=>h>0));
  assert.equal(m.armhole.crossings+m.elbow.crossings+m.handCrossings,0);
  assert.ok(m.attached.every(Boolean)&&!m.liningHit&&!m.cuffHit);
  assert.ok(Math.max(...m.guards)<.001&&m.harness<.001);
 }
 const end=sweep.at(-1);
 assert.ok(end.contacts.kadeR[1]>65&&end.contacts.kadeR[1]<70);
 for(const [i,part] of ['thumb','index','middle'].entries()){
  const [x,y]=guide['kadeR'+part],[u,v]=end.grasp.tips[i];
  assert.ok(Math.hypot(x-u,y-v)<13,part);
 }
});
