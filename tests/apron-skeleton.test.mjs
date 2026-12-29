import test from 'node:test';
import assert from 'node:assert/strict';
import {apronStage} from '../scripts/play/apron-stage.mjs';
import {trolleyGloves} from '../scripts/play/apron-gloves.mjs';
import {apronAudit,checkApronFrame} from '../scripts/play/apron-skeleton.mjs';
import {fitWalk} from '../scripts/play/apron-walk.mjs';
import {boneTolerance} from '../scripts/play/skeleton-audit.mjs';
import {game} from '../scripts/game-vm.mjs';

test('all seven walking rigs preserve both ankles and their arm and leg bones over the 22-second production shot',t=>{
 const run=game(),pose=run('hearthStretcherPose'),cast=run('hearthArrivalCast'),draw=run('arrivalActor');
 const audit=apronAudit(run,null,60),meshes=[];
 run('renderer').mesh=(key,build,pos,scale,basis)=>meshes.push({key,build,pos,scale,basis});
 for(let frame=0;frame<22*60;frame++){
  const time=21+frame/60;
  meshes.length=0;
  for(const actor of cast(time,pose(time)))draw(actor,time);
  audit.sample(frame,{meshes});
 }
 const report=audit.result();
 assert.equal(report.length,7);
 for(const result of report){
  assert.equal(result.frameCount,1320);
  assert.equal(result.segments.filter(s=>s.b.endsWith('-ankle')).length,2);
  assert.ok(result.maxError<boneTolerance&&result.maxGap<boneTolerance);
 }
 t.diagnostic(JSON.stringify(report.map(({name,maxError,maxGap})=>({name,maxError,maxGap}))));
});

// The offline sweep reads the actual 08 standing exports. A deliberately
// small independent fixture lets CI exercise both measurement paths.
function fixture(){
 const marks={},xyz=[],layers=[];
 for(const sign of [-1,1]){
  const key=sign<0?'left-':'right-';
  const put=(label,x,y,z)=>marks[key+label]=[x*sign,y,z];
  put('shoulder',.182,1.416,-.026);put('elbow',.237,1.139,-.041);put('wrist',.255,.900,.020);
  put('hip',.106,.910,.007);put('knee',.120,.526,-.019);put('ankle',.135,.138,-.066);
  for(const z of [-.118,.15]){xyz.push(.135*sign,0,z);layers.push(4)}
 }
 const fits={},solve=fitWalk({role:'orderly',marks,xyz,layers});
 const hands=trolleyGloves((role,side)=>{
  if(role!=='orderly')return;
  const fit=fits[role];
  return fit.origin.map((v,i)=>v+fit.limbs[+(side>0)].wrist[i]);
 });
 const stage=apronStage({draw:false,adjust:hands.adjust,pose(actor){
  if(actor.role==='orderly')fits.orderly=solve(actor);
  hands.pose(actor);
 }});
 return {stage,fits,rest:{orderly:marks}};
}

test('apron audit checks the actual skin matrices, boot joins, glove cuffs and articulated thumb against rest',()=>{
 const team=fixture(),audit=apronAudit(team.stage.run,team,60);
 for(let frame=0;frame<8;frame++)audit.sample(frame,team.stage.render(26+frame/60));
 const result=audit.result();
 assert.equal(result.length,7);
 assert.ok(result.every(r=>r.maxGap<boneTolerance&&r.maxError<boneTolerance&&r.frameCount===8));
 assert.equal(result.find(r=>r.name==='rook').segments.length,13);
 assert.equal(result.find(r=>r.name==='orderly').segments.length,8);
});

test('a detached forearm or glove cannot pass as a correct set of IK targets',()=>{
 const team=fixture(),scene=team.stage.render(26+5/16);
 const sample=()=>checkApronFrame(team.stage.run,team,scene);
 assert.equal(sample(),scene);
 const lower=team.fits.orderly.limbs[0].lower;
 lower[9]+=.001;
 assert.throws(sample,/orderly.*left-elbow detached/);
 lower[9]-=.001;
 scene.meshes.find(m=>m.key==='arrival forearm orderly-1').build().cuff[0]+=.002;
 assert.throws(sample,/orderly.*left-cuff detached/);
});

test('a uniformly mistranslated rest marker cannot be accepted as a new bone length',()=>{
 const team=fixture(),scene=team.stage.render(26);
 team.rest.orderly['left-wrist'][1]+=.001;
 assert.throws(()=>apronAudit(team.stage.run,team,60).sample(0,scene),/left-cuff detached/);
});
