import test from 'node:test';
import assert from 'node:assert/strict';
import {clothStats,drapePoint,fitDrape} from '../scripts/play/rook-drape.mjs';
import {sections} from '../scripts/play/rook-drape-controls.mjs';

function draw(key,p,x=0){
 const n=Float64Array.from(p,(_,i)=>i%3===0?1:0);
 const panelUV=Float64Array.from(p,(_,i)=>i/100);
 return {key:'fitting '+key,pos:[x,0,0],scale:[1,1,1],basis:[[1,0,0],[0,1,0],[0,0,1]],
  obj:{m:{p:Float64Array.from(p,v=>v/1000),n,panelUV}}};
}

function fixture(hand=.190){
 const wall=x=>[x,840,-100,x,940,-100,x,840,100];
 const panel=x=>[x,1060,-50,x,1065,-51,x,1060,-44];
 return [
  draw('arrival trouser seat rook',[...wall(-180),...wall(180),180,390,3,179,395,3,180,390,7]),
  draw('arrival sleeve rook-1 booth',panel(-274)),
  draw('arrival forearm rook-1 booth',panel(-274)),
  draw('arrival sleeve rook1 booth',panel(264)),
  draw('arrival forearm rook1 rolled',panel(264)),
  draw('arrival forearm rook1 rolled wrist',panel(250)),
  draw('resting hand neutral rook-1',[0,860,0],-.192),
  draw('resting hand neutral rook1',[0,860,0],hand),
  draw('arrival head rook',[0,1500,90])
 ];
}

test('five panels share a continuous cut across seams while the actor, wrists and materials stay fixed',()=>{
 const draws=fixture(),originals=draws.map(d=>d.obj.m);
 const {stats,gap}=fitDrape(draws);
 assert.ok(Math.abs(gap.left-12)<1e-9&&Math.abs(gap.right-10)<1e-9);
 assert.equal(stats.length,5);
 for(const [index,d] of draws.entries()){
  const m=d.obj.m,source=originals[index];
  if(index>=5){assert.equal(m,source);continue}
  assert.equal(m.panelUV,source.panelUV);
  assert.notDeepEqual(m.p,source.p);
  assert.equal(stats[index].triangles,m.p.length/9);
  for(let j=0;j<m.p.length;j+=3){
   assert.ok(Math.abs(m.p[j+1]-source.p[j+1])<1e-12);
   assert.ok(Math.abs(Math.hypot(...m.n.slice(j,j+3))-1)<1e-9);
  }
 }
 for(const [i,j] of [[1,2],[3,4]])assert.deepEqual(draws[i].obj.m.p,draws[j].obj.m.p);
});

test('stitch lines meet across the angular wrap and the seam, wrist, shoulder and ankle anchors stay fixed',()=>{
 assert.equal(sections.length,4);
 for(const group of sections){
  assert.equal(group.length,23);
  for(const row of group)assert.ok(row.length===12&&row.every(Number.isFinite));
 }
 const sample=(leg,...p)=>{const q=[];drapePoint(leg,...p,q);return q};
 for(const side of [-1,1]){
  for(const y of [90,150,800,960])assert.deepEqual(sample(true,170*side,y,40),[170*side,y,40]);
  for(const y of [870,908,1345,1400])assert.deepEqual(sample(false,244*side,y,0),[244*side,y,0]);
  const a=sample(false,165*side,1140,-43-1e-7);
  const b=sample(false,165*side,1140,-43+1e-7);
  assert.ok(Math.hypot(...a.map((v,i)=>v-b[i]))<1e-6);
 }
 assert.deepEqual(sample(true,0,718,30),[0,718,30]);
});

test('near contact and ambiguous panels fail before committing any mesh',()=>{
 const draws=fixture(.182),before=draws.map(d=>d.obj.m);
 assert.throws(()=>fitDrape(draws),/too close/);
 assert.throws(()=>fitDrape(draws.slice(1)),/trouser/);
 assert.throws(()=>fitDrape([...draws,draws[1]]),/sleeve/);
 draws.forEach((d,i)=>assert.equal(d.obj.m,before[i]));
});

test('a flipped, pinched or displaced triangle fails the cloth check',()=>{
 const original=draw('panel',[0,0,0,2,0,0,0,3,0]);
 for(const y of [-3,.5,0])assert.throws(()=>clothStats(original,draw('panel',[0,0,0,2,0,0,0,y,0])),/compressed/);
 assert.throws(()=>clothStats(original,draw('panel',[20,0,0,22,0,0,20,3,0])),/Excessive/);
});
