import test from 'node:test';
import assert from 'node:assert/strict';
import {slateStage} from '../scripts/play/slate-fit-stage.mjs';
import {guide} from '../scripts/play/slate-fit-marks.mjs';
import {step} from '../scripts/play/apron-walk.mjs';
import {deckY,groundWheel,roller,ankleCorrection,wheelVertex} from '../scripts/play/slate-fit-stride/ground.mjs';
import {clock,count,hz,passing,weightAt} from '../scripts/play/slate-fit-stride/scene.mjs';

test('both Slate paintings register the same 27 points and preserve the two keyed hip corrections',()=>{
 assert.equal(passing.at,clock(10));
 assert.equal(passing.width,guide.width);
 assert.equal(passing.height,guide.height);
 assert.deepEqual(Object.keys(guide.marks).sort(),Object.keys(passing.marks).sort());
 const key={start:.013,pass:-.008};
 assert.equal(weightAt(key,clock(0)),key.start);
 assert.equal(weightAt(key,clock(10)),key.pass);
 assert.ok(Math.abs(weightAt(key,clock(5))-(key.start+key.pass)/2)<1e-12);
 assert.equal(Math.abs(weightAt(key,clock(count-1))),0);
 for(const frame of [0,10])assert.ok(Math.abs(weightAt(key,clock(frame)-1e-6)-weightAt(key,clock(frame)+1e-6))<1e-9);
});

test('a sole rotates around its heel and toe without sliding while grounded',()=>{
 const sole=[[-.15,.2],[-.15,-.05],[-.08,.095],[-.05,-.05],[-.07,.2]];
 const shift=roller(sole);
 for(const angle of [-.12,-.07,0,.1,.56,.73]){
  const z=angle<0?-.05:.2;
  const contact=shift(angle)-.15*Math.sin(angle)+z*Math.cos(angle);
  assert.ok(Math.abs(contact-z)<1e-12);
 }
});

test('the boot travels monotonically between planted tread points for each stride length',()=>{
 const sole=[[-.147,-.08],[-.152,.163],[-.149,.218]];
 for(const medic of [false,true]){
  const stride=medic?1.08:1.19;
  let previous;
  for(let i=0;i<=500;i++){
   const walk=6+i*stride/500,f=step(walk,30,true,medic);
   const z=walk+f.z+ankleCorrection(sole,f.angle,f,stride);
   if(previous!==undefined)assert.ok(z>=previous-1e-9&&z-previous<.012);
   previous=z;
  }
 }
});

test('four rotating caster meshes touch the slab and roll in the direction of travel',()=>{
 const stage=slateStage({draw:false});
 let previous;
 for(let i=0;i<=hz;i+=3){
  const scene=stage.render(clock(i));
  const wheels=scene.meshes.filter(m=>m.key==='custody-wheel');
  assert.equal(wheels.length,4);
  previous=wheels.map((m,j)=>{
   const touch=groundWheel(m),p=m.build().p;
   assert.ok(Math.abs(touch.height-deckY)<1e-9);
   for(let k=0;k<p.length;k+=3)assert.ok(wheelVertex(m,p,k)[1]>=deckY-1e-8);
   if(previous){
    const old=previous[j];
    const moved=wheelVertex(m,p,old.index);
    assert.ok(Math.abs(moved[2]-old.z)<.006);
   }
   return touch;
  });
 }
});
