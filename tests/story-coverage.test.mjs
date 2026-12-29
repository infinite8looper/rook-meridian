import test from 'node:test';
import assert from 'node:assert/strict';
import {auditStory,observations} from '../scripts/play/story-coverage.mjs';

test('both campaigns stage their orders, berths and principal room assets in the shipped VM',()=>{
 const {chapters,fittedCast,errors}=auditStory();
 assert.deepEqual(errors,[]);
 for(const slot of ['classic','register']){
  const route=chapters.filter(c=>c.slot===slot);
  assert.ok(route.length>=13);
  for(const c of route){
   assert.ok(c.steps.length&&c.models.length);
   assert.ok(c.steps.every(s=>s.system&&s.order&&s.kind));
   if(slot==='classic')assert.ok(c.artwork.some(a=>a.cover>0),c.title);
  }
 }
 const classic=chapters.filter(c=>c.slot==='classic');
 assert.ok(chapters.find(c=>c.slot==='register'&&c.number===13).artwork.some(a=>a.art==='art/hearth-second-shift.webp'&&a.cover>0));
 for(const chapter of chapters){
  for(const plate of chapter.artwork){
   if(plate.cover!=null)assert.ok(plate.cover<=1,chapter.title+' needs a larger source for '+plate.art);
  }
 }
 for(const role of ['voss','ward','witness','lonner','officer','kez','doctor','strider','marr','orrel','petra']){
  const mesh=fittedCast.find(m=>m.role===role);
  assert.ok(mesh?.lightTriangles>0&&mesh.triangles>mesh.lightTriangles,role);
 }
 assert.ok(classic[4].artwork.some(a=>a.art==='art/university-docket-empty.webp'));
 const flightLine=classic[10].artwork.map(a=>a.art);
 for(const name of ['relief','infirmary-slip','other-bay','wingmen'])assert.ok(flightLine.includes('art/night-ferry-'+name+'.webp'));
 assert.ok(!flightLine.includes('art/night-ferry-deck.webp'));
 assert.equal(classic[0].dispatch.gain,0);
 assert.equal(classic[1].dispatch.gain,3500);
 assert.ok(classic[0].roles.includes('kade'));
 const {seated,artwork}=classic[0];
 assert.deepEqual(seated.actors.map(a=>a.role),['rook','kade']);
 assert.ok(seated.samples.some(i=>!Number.isInteger(i)));
 for(const actor of seated.actors){
  assert.ok(actor.vertices>0&&actor.triangles>0);
  assert.ok(artwork.some(a=>a.art===actor.texture&&a.width>=2048&&a.height>=2048));
 }
 assert.ok(classic[3].roles.includes('lookout'));
 assert.ok(classic[9].artwork.some(a=>a.art==='art/amber-print-room.webp'));
 assert.ok(classic[12].steps.at(-1).berth==='Hearth');
});

test('the browser evidence excludes jobs, wrong chapters, changed orders and unfinished steps',()=>{
 const step={kind:'dock',order:'Dock at Hearth.'};
 const chapter={number:3,steps:Array(5).fill(step)};
 const row=index=>({index,key:'step:2:'+index,type:'step',kind:step.kind,objective:step.order});
 const report=observations(chapter,{rows:[
  row(0),row(0),{...row(1),key:'job:freight:1'},{...row(1),key:'step:1:1'},
  {...row(2),objective:'First find Kade.'},{...row(3),incomplete:true}
 ],openRows:[{...row(4),open:true}],anomalies:[{}]});
 assert.deepEqual(report.observed,[0]);
 assert.deepEqual(report.changed,[2]);
 assert.deepEqual(report.unfinished,[3,4]);
 assert.deepEqual(report.unobserved,[1,2,3,4]);
 assert.equal(report.anomalies,1);
});

test('identical orders in different campaigns cannot share browser evidence',()=>{
 const chapter={number:1,slot:'register',steps:[{kind:'scan',order:'Scan the beacon.'}]};
 const rows=[{type:'step',key:'step:0:0',index:0,kind:'scan',objective:'Scan the beacon.'}];
 for(const meta of [{slot:'register'},{argv:['--slot','register']},{argv:['--slot=register']}]){
  assert.deepEqual(observations(chapter,{meta,rows}).observed,[0]);
  assert.equal(observations({...chapter,slot:'classic'},{meta,rows}),undefined);
 }
 assert.equal(observations(chapter,{rows}),undefined);
 assert.deepEqual(observations({...chapter,slot:'classic'},{rows}).observed,[0]);
 assert.throws(()=>observations(chapter,{rows,meta:{slot:'register',argv:['--slot','classic']}}),/conflicting/);
});

test('only live Isar phase instructions match the diplomatic arrival',()=>{
 const chapter=auditStory().chapters.find(c=>c.slot==='classic'&&c.number===1);
 const step=chapter.steps.find(s=>s.kind==='incident');
 const withOrder=objective=>observations(chapter,{meta:{slot:'classic'},rows:[
  {key:'step:0:'+step.index,index:step.index,kind:step.kind,type:'step',objective}
 ]});
 assert.deepEqual(withOrder('Hold position for the diplomatic arrival.').observed,[step.index]);
 assert.deepEqual(withOrder('Hold position for the conference.').changed,[step.index]);
});

test('Lonner and the bartender belong to the Hearth order, and the canteen belongs to Copper Reach',()=>{
 const chapter=auditStory().chapters.find(c=>c.slot==='classic'&&c.number===3);
 const compare=(index,objective)=>observations(chapter,{meta:{slot:'classic'},rows:[
  {key:'step:2:'+index,index,kind:'dock',type:'step',objective}
 ]});
 for(const line of ['Speak to Lonner on the apron.','Ask the bartender about Kade.']){
  assert.deepEqual(compare(0,line).observed,[0]);
  assert.deepEqual(compare(2,line).changed,[2]);
 }
 assert.deepEqual(compare(2,'Meet Kade at the terraforming station.').observed,[2]);
});
