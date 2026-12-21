import test from 'node:test';
import assert from 'node:assert/strict';
import {apronStage} from '../scripts/play/apron-stage.mjs';
import {fitLens,lens,landmarks,grips,compare,guide,gripDistance} from '../scripts/play/apron-fit.mjs';
import {trolleyGloves} from '../scripts/play/apron-gloves.mjs';
import {apronBedding} from '../scripts/play/apron-bedding.mjs';

test('the footboard lens is constrained by cast, grips, rails and wheel marks',()=>{
 const {render,run}=apronStage({draw:false});
 const shot=render(guide.at),marks=landmarks(shot);
 const before=compare(shot.cam,marks);
 const params=fitLens(run,shot);
 const fitted=compare(lens(run,shot.cart,params),marks);
 assert.equal(Object.keys(fitted.rows).length,13);
 assert.ok(fitted.rms<32&&fitted.rms<.58*before.rms);
 const bed=apronBedding(run('Landmarks.hearthStretcher().bedding'));
 assert.ok(bed.p.every(Number.isFinite)&&bed.n.every(Number.isFinite));
 assert.equal(bed.p.length,bed.c.length);
 assert.ok(bed.p.every((v,i)=>i%3===0?Math.abs(v)<.35:i%3===1?v>.75&&v<1.18:Math.abs(v)<1));
 assert.ok(bed.castIndex.every(i=>i<bed.p.length/3));
 assert.ok(bed.pillow.some((v,i)=>i%3===1&&Math.abs(v-.941)<1e-6));
});

test('the rubber grip ends before a glove can reach the end cap',()=>{
 const centre=[0,0,0];
 assert.equal(gripDistance(centre,centre),-34);
 assert.equal(gripDistance([0,.034,0],centre),0);
 assert.ok(gripDistance([.083,0,0],centre)>1.99);
});

test('the articulated crews keep five digits at each handgrip through the walk',()=>{
 const stage=apronStage({draw:false,...trolleyGloves()});
 const before=grips(apronStage({draw:false}).render(guide.at));
 assert.ok(Object.values(before).every(g=>g.fingersMm < -25));
 for(const t of [21,23,26,28,31,33,36,39,42.99]){
  const contacts=grips(stage.render(t));
  assert.equal(Object.keys(contacts).length,4);
  for(const g of Object.values(contacts)){
   assert.equal(g.digits.length,5);
   for(const d of [g.fingersMm,g.thumbMm,...g.digits])assert.ok(d>=0&&d<.3,'grip gap at '+t+' is '+d+' mm');
  }
 }
});

import {step} from '../scripts/play/apron-walk.mjs';
import {apronShadow} from '../scripts/play/apron-shadow.mjs';
import {orderlyPanels} from '../scripts/play/apron-jacket.mjs';

test('opposite strides keep support and planted ankles fixed through the shot',()=>{
 for(const porter of [true,false]){
  const at=2.65625;
  assert.ok(step(at,17,porter,porter).z>.225);
  assert.ok(step(at,17,!porter,porter).z<-.302);
  for(let i=0;i<=1700;i++){
   const a=i*.01,left=step(a,17,false,porter),right=step(a,17,true,porter);
   assert.ok(Math.min(left.lift,right.lift)<1e-8);
   if(a>.39&&a<16.6&&left.lift===0&&step(a+.001,17,false,porter).lift===0)
    assert.ok(Math.abs(left.z-step(a+.001,17,false,porter).z-.001)<1e-8);
  }
 }
});

test('shirt pattern separates the two sleeves from the standing back',()=>{
 const pieces=orderlyPanels();
 assert.deepEqual(pieces.map(m=>m.sewn),['arm','trunk','arm']);
 for(const m of pieces){
  assert.ok(m.vertices.length>6000&&m.vertices.every(v=>v.every(Number.isFinite)));
  assert.ok(m.triangles.every(t=>t.every(i=>i>=0&&i<m.vertices.length)));
 }
});

test('the floor receives the heel and wheel in world space without editing the game map',()=>{
 const base={x0:-3,z0:-3,density:8,w:48,h:48,pixels:new Uint8Array(48**2).fill(218)};
 const shadow=apronShadow(),entry={key:'Hearth eastern apron',rest:[null,null,null,base]};
 shadow.floor(entry);
 shadow.person([0,0,0],[4],[0,0,0]);shadow.trolley(0);
 const {pixels,density:d,w}=entry.rest[3];
 const at=(x,z)=>pixels[Math.round((z+3)*d)*w+Math.round((x+3)*d)];
 assert.ok(at(0,0)<70&&at(.338,.83)<60);
 assert.equal(at(-2,-2),218);
 assert.ok(base.pixels.every(q=>q===218));
});
