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

import {step,fitWalk} from '../scripts/play/apron-walk.mjs';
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

// A reduced skeleton makes the joint and loading checks reproducible
// when the private neutral exports are unavailable. The full 08 fits
// still need to pass apron-sweep with the actual asymmetrical anatomy.
test('the lead worker transfers load without straightening either arm',()=>{
 const marks={},xyz=[],layers=[];
 for(const s of [-1,1]){
  const prefix=s<0?'left-':'right-';
  const add=(k,p)=>{marks[prefix+k]=[s*p[0],p[1],p[2]]};
  add('shoulder',[.182,1.416,-.026]);add('elbow',[.237,1.139,-.041]);add('wrist',[.255,.900,.020]);
  add('hip',[.106,.910,.007]);add('knee',[.120,.526,-.019]);add('ankle',[.135,.138,-.066]);
  for(const z of [-.118,.15]){xyz.push(.135*s,0,z);layers.push(4)}
 }
 const pose=fitWalk({role:'orderly',marks,xyz,layers});
 const limits=[];
 for(let i=0;i<=180;i++){
  const along=2.65625+i*1.19/180;
  const fit=pose({along,distance:17,pos:[0,0,along+1.455],grips:s=>[s*.18,.98,along+1.07]});
  const [a,b]=fit.limbs,load=(a.pelvis[0]+b.pelvis[0])/2;
  limits.push(load);
  assert.ok((a.pelvis[2]-b.pelvis[2])*(a.shoulder[2]-b.shoulder[2])<1e-8);
  for(const side of fit.limbs){
   const {shoulder,elbow,wrist}=side;
   const distance=(q,r)=>Math.hypot(...q.map((x,k)=>x-r[k]));
   const reach=distance(shoulder,wrist)/(distance(elbow,wrist)+distance(shoulder,elbow));
   assert.ok(reach<=.963&&reach>.84,'arm extension '+reach);
   assert.ok(Math.abs(wrist[2]+fit.origin[2]-along-1.127)<1e-9);
   if(side.lift>.06)assert.ok(side.side*load<0,'weight over supporting leg');
  }
 }
 assert.ok(Math.min(...limits)<-.03&&Math.max(...limits)>.03);
});

import {transfer} from '../scripts/play/apron-transfer.mjs';
test('the second painted key has independent joint marks in the same framing',()=>{
 assert.equal(transfer.width,guide.width);
 assert.equal(transfer.height,guide.height);
 assert.equal(transfer.at-guide.at,5/16);
 assert.equal(Object.keys(transfer.marks).length,20);
 for(const [x,y] of Object.values(transfer.marks))
  assert.ok(x>0&&x<guide.width&&y>0&&y<guide.height);
});
