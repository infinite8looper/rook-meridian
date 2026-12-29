import test from 'node:test';
import assert from 'node:assert/strict';
import {slateStage} from '../scripts/play/slate-fit-stage.mjs';
import {slateRig,roles,guideTime} from '../scripts/play/slate-fit-pose.mjs';
import {medicPanels} from '../scripts/play/slate-fit-uniform.mjs';
import {clearPod,barZ,handleX} from '../scripts/play/slate-fit-cart.mjs';
import {glove} from '../scripts/play/slate-fit-surface.mjs';
import {landmarks,match,guide,tune,revisedLens,contact,assembly} from '../scripts/play/slate-fit-marks.mjs';
import {bayLight} from '../scripts/play/slate-fit-radiance.mjs';

// A small joint and sole fixture keeps these tests independent of the
// private export cache. The full surfaces are checked by slate-fit-sweep.
function rig(role){
 const xyz=[],layers=[],marks={};
 for(const side of [-1,1]){
  const put=(k,x,y,z)=>{marks[(side<0?'left-':'right-')+k]=[side*x,y,z]};
  put('hip',.103,.914,-.006);put('knee',.122,.526,-.024);put('ankle',.152,.151,-.065);
  put('shoulder',.168,1.394,-.033);put('elbow',.218,1.122,-.027);put('wrist',.245,.893,.023);
  for(const z of [-.112,.144]){xyz.push(side*.15,0,z);layers.push(4)}
 }
 return slateRig({role,xyz,layers,marks});
}

test('Slate transfer frames the actual squad and preserves the inspection camera boundary',()=>{
 const {render,run}=slateStage({draw:false});
 const scene=render(guideTime);
 assert.deepEqual(Array.from(scene.cast),roles);
 assert.equal(guide.at,guideTime);
 assert.equal(Object.keys(guide.marks).length,27);
 assert.ok(Math.abs(scene.cart.walk-4.204928)<1e-6);
 assert.ok(scene.meshes.some(m=>m.key==='rescue-pod'));
 const points=landmarks(scene),start=match(scene.cam,points);
 const lookAt=run('lookAt'),params=tune(scene.cam,points,lookAt);
 assert.ok(start.rms>26&&start.rms<41);
 assert.ok(match(revisedLens(scene.cam,params,lookAt),points).rms<start.rms);
 assert.ok(params.every(x=>Number.isFinite(x)&&Math.abs(x)<.4));
 assert.throws(()=>rig('medic')({x:0,z:-1.88},[0,0,0],10,12,{reach:.6}),/valve/);
});

test('the rearmost hardware clears the pod and the guard stays ahead of the bar',()=>{
 const stage=slateStage({draw:false});
 const scene=stage.render(guideTime);
 assert.ok(assembly(scene).barVsPodMm>94);
 const cart=scene.meshes.find(m=>m.key==='custody-cart');
 const source=cart.build(),before=source.p.slice();
 const fixed=clearPod(source);
 assert.equal(fixed,source,'a new trolley must not be remounted twice');
 assert.deepEqual(source.p,before);
 assert.ok(fixed.p.every(Number.isFinite)&&fixed.n.every(Number.isFinite));
 cart.build=()=>fixed;
 const fits={};
 for(const actor of stage.run('custodyFormation')){
  const fit=rig(actor.role.replace(' ','-'))(actor,[0,0,scene.cart.z],scene.cart.walk,guideTime,{reach:0});
  fits[actor.role]=fit;
  if(actor.role!=='medic')continue;
  for(const b of fit.bones){
   const mesh=scene.meshes.find(m=>m.key==='custody-forearm-medic'+b.side);
   Object.assign(mesh,{build:()=>glove(b),pos:fit.origin,basis:[[1,0,0],[0,1,0],[0,0,1]],scale:1});
   assert.ok(Math.abs(b.handle[0]-b.side*handleX)<1e-6);
   assert.ok(Math.abs(b.handle[2]+fit.origin[2]-scene.cart.z-barZ)<1e-6);
   // Check both peaks of the knurl against the remounted ring.
   for(const sign of [-1,1]){
    assert.ok(fixed.p.some((z,i)=>i%3===2&&Math.abs(z-barZ-sign*.054)<1e-6&&
     Math.abs(fixed.p[i-2]-b.side*handleX)<.01));
   }
  }
 }
 const f=assembly(scene,fits);
 assert.ok(f.barVsPodMm>94&&f.gloveVsPodMm>70&&f.gloveVsValveMm>25);
 assert.ok(f.escortWristGapM>2);
});

test('both palms clear the handle and all five digits wrap it throughout the push',()=>{
 const solve=rig('medic'),actor={x:0,z:-1.88};
 for(let k=0;k<=115;k++){
  const d=.1*k,fit=solve(actor,[0,0,d-2.7],d,6,{reach:0});
  assert.ok(Math.min(...fit.bones.map(b=>b.lift))<1e-6);
  for(const hand of contact(fit)){
   assert.equal(hand.digitMm.length,5);
   assert.ok(hand.palmMm>0);
   assert.ok(hand.digitMm.every(x=>x>.2&&x<.23));
  }
 }
});

test('the medical uniform has distinct sleeve patterns',()=>{
 const pieces=medicPanels();
 assert.deepEqual(pieces.map(m=>m.sewn),[5,6,5]);
 for(const m of pieces)assert.ok(m.vertices.length>9000&&m.triangles.every(t=>t.every(i=>m.vertices[i].every(Number.isFinite))));
});

test('deferred lighting respects scene depth and keeps uncovered pixels untouched',()=>{
 const pixels=new Uint8ClampedArray([50,65,70,255,105,92,66,255]);
 const a=bayLight({width:2,height:1,pixels,depth:[0,.2],t:6,
  cam:{basis:[[1,0,0],[0,1,0],[0,0,1]],eye:[0,2,0],fov:.901}});
 assert.deepEqual([...a.pixels.slice(0,4)],[50,65,70,255]);
 assert.notEqual(a.pixels[4],105);
 assert.equal(a.pixels[7],255);
});
