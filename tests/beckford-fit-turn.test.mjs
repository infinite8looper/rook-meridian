import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/game-vm.mjs';
import {auditSkeleton,boneTolerance} from '../scripts/play/skeleton-audit.mjs';
import {sample,last} from '../scripts/play/beckford-fit-turn/motion.mjs';
import {vanTrace,summarize} from '../scripts/play/beckford-fit-turn/bones.mjs';
import {oral} from '../scripts/play/beckford-fit-turn/speech.mjs';
import {focus} from '../scripts/play/beckford-fit-turn/closeup.mjs';
import {rig} from '../scripts/play/beckford-fit-van.mjs';
import {geometry,separation} from '../scripts/play/beckford-fit-check.mjs';
import {setPlan,stage} from '../scripts/play/beckford-fit-set.mjs';
import {movedStone,spot,beam,opticReading,transform} from '../scripts/play/beckford-fit-turn/props.mjs';

const read=k=>JSON.parse(readFileSync(new URL('../docs/reference/beckford-fit/'+k+'.json',import.meta.url)));
const bind=read('turn/bind'),start=read('posture'),end=read('turn/posture');
const study={joints:Object.fromEntries(Object.entries(bind.joints).map(([k,rest])=>[k,{rest}])),model:[{eyes:bind.eyes}]};
const run=game(),V=run('V'),dist=(a,b)=>V.len(V.sub(a,b));
const trace=vanTrace(V,study,start,end);
test('Van Esch has fixed rest lengths and connected hand, elbow and shoulder joints through every 60 Hz sample',()=>{
 const report=summarize(trace);
 assert.equal(report.frameCount,last+1);
 assert.equal(report.segments,58);
 for(const value of [report.gap,report.drift,report.maxError])assert.ok(value<boneTolerance);
 const finish=sample(V,start,end,last);
 for(const side of ['left','right'])for(const key of ['wrist','aim','thumb'])
  assert.ok(dist(finish.van[side][key],end.van[side][key])<boneTolerance);
 for(const name of ['left-hand-4','right-hand-11','incisor','chin','left-elbow','right-wrist']){
  const changed=structuredClone(trace.record);
  changed.frames[31].joints[name][1]+=.00001;
  assert.throws(()=>auditSkeleton(changed),/frame 31/);
 }
});

test('Rendered mandibular tooth vertices stay on one rigid jaw through every sample',()=>{
 const anchors=angle=>oral(angle).filter(m=>m.name==='Lower incisor').map(m=>m.vertices[289]);
 const rest=anchors(0);
 for(let i=0;i<=last;i++){
  const teeth=anchors(sample(V,start,end,i).van.jaw);
  assert.equal(teeth.length,6);
  for(let k=1;k<teeth.length;k++)assert.ok(Math.abs(dist(teeth[0],teeth[k])-dist(rest[0],rest[k]))<boneTolerance*1000);
 }
});

test('The moving lamp hits the actual rotating stone on each frame',()=>{
 const plan=setPlan(run);
 run('Landmarks.beckfordLab()');
 stage(run,plan)({faces:[],cam:{workLamps:[]}});
 const {stone,glass}=geometry(run,plan),{camera}=read('turn/guide');
 assert.ok(stone.length>100);
 for(let i=0;i<=last;i++){
  const {turn,van}=sample(V,start,end,i);
  const {tilt}=transform(turn);
  const solids=movedStone({glass:glass.map(t=>t.map(p=>V.mul(tilt(V.mul(p,.001)),1000))),stone},turn);
  const hit=spot(V,beam(turn),solids.stone);
  const physical=opticReading(V,beam(turn),solids,camera);
  assert.ok(hit.firstMM>10&&hit.firstMM<hit.centerMM);
  assert.ok(hit.hit[1]>turn.stone[1]*1000);
  assert.ok(physical.lens.hit[1]>turn.stone[1]*1000);
  assert.ok(physical.offsetMM<.01&&physical.beamAngleDeg<.01);
  assert.ok(physical.gapPX>0);
  if(i===last)assert.ok(physical.gapPX>20);
  const target=focus(turn.stone),[x,y,z]=V.sub(target,turn.stone);
  assert.ok(Math.abs(y+1.19*x+.19*z-.003)<boneTolerance);
  const {frames:{skull}}=rig(V.basis,study,van);
  for(const eye of bind.eyes){
   const source=skull(V.mul(eye,.001));
   const gaze=spot(V,{source,direction:V.sub(target,source),center:target},solids.stone);
   assert.ok(gaze.firstMM<gaze.centerMM);
  }
 }
});

test('Grip distance checks distinguish facet interiors, edges and corners',()=>{
 const tri=[[0,0,0],[5,0,0],[0,6,0]];
 assert.equal(separation([2,1,3],tri),3);
 assert.equal(separation([2,-4,3],tri),5);
 assert.equal(separation([-3,-4,0],tri),5);
});

// The release tree omits the offline close-up binaries. When the review
// kit is available run the live arm, digit and leg solvers as well.
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {kit,install} from '../scripts/play/beckford-fit-cast.mjs';
import {pilotTrace} from '../scripts/play/beckford-fit-turn/bones.mjs';
const {files}=kit(process.env.BECKFORD_CAST??join(homedir(),'Library/Caches/Rook Meridian/shoulder/cast'));
test('Both close-up pilot rigs preserve calibrated lengths at every sample',{
 skip:Object.values(files).every(path=>existsSync(path))?false:'Requires both offline pilot rigs'
},()=>{
 const models=install(run,files);
 for(const pilot of read('turn/pilots')){
  const role=pilot.role;
  pilot.grips=role==='rook'?side=>[-1.04+.17*side,.846,-.045-.095*side]:null;
  models[role].posture=true;
  const trace=pilotTrace(V,run('motorCast.draw'),pilot,models[role],start,end);
  const report=summarize(trace);
  assert.equal(report.frameCount,last+1);
  assert.equal(report.segments,60);
  assert.ok(report.maxError<boneTolerance&&report.gap<boneTolerance);
  for(const name of ['left-knee','right-hand-7','right-clavicle']){
   const bad=structuredClone(trace.record);
   bad.frames[17].joints[name][0]+=.00001;
   assert.throws(()=>auditSkeleton(bad),/frame 17/);
  }
 }
});
