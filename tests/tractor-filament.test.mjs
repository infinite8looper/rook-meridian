import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('a fitted strand stays on its socket, jitters on a repeatable clock and branches only on contact',()=>{
 const {run}=game();
 run(`const socket=[7,4,-2],can={name:'Free drifting case',pos:[7,4,98],r:10};
 const shape=(tip,time=3.5)=>{const spans=[];visitTractorStrand(socket,[7,4,tip],can,time,(a,b,arc)=>spans.push({a,b,arc}));return spans};
 const early=shape(28),caught=shape(98),shaft=caught.filter(s=>!s.arc),spark=caught.filter(s=>s.arc),contact=shaft.at(-1).b;`);
 assert.ok(run('early.length===7&&early.every(s=>!s.arc)&&dist(early[0].a,socket)===0&&early.at(-1).b[2]===28'));
 assert.ok(run('early.some(s=>Math.abs(s.b[0]-socket[0])>.1)&&JSON.stringify(shape(28))===JSON.stringify(early)&&JSON.stringify(shape(28,3.54))!==JSON.stringify(early)'));
 assert.ok(run('Math.abs(can.pos[2]-contact[2]-can.r*.2)<1e-9&&contact[0]>=7&&contact[0]<=7.5&&contact[1]>=4&&contact[1]<=4.5'));
 assert.equal(run('spark.filter(s=>s.a===contact).length'),5);
 assert.ok(run('caught.every(s=>[...s.a,...s.b].every(Number.isFinite))&&spark.every(s=>dist(can.pos,s.b)<3)'));
});

test('grazing strands clip at the eye plane and render in depth with an emitting hull or grabbed object',()=>{
 const {run}=game();run(`const armOwner={pos:[0,0,-14],r:24},loot={name:'Water',pos:[5,2,72],r:5};
 const r=Object.create(SpaceRenderer.prototype);r.cam={eye:[0,0,0],basis:V.basis()};r.lens=[1,.75];r.faces=[];r.rays=[];
 r.beam([0,0,-14],loot.pos,tractorColor,5,{owner:armOwner,loot});
 const lit=r.faces.slice();r.faces=[];r.beam([0,0,-14],[0,0,-8],tractorColor,5,{owner:armOwner,loot});
 const behind=r.faces.length;r.gl={};r.beam([0,0,-14],loot.pos,tractorColor,5,{owner:armOwner,loot});`);
 assert.ok(run('behind===0&&lit.length>12&&lit.some(q=>q.owner===armOwner)&&lit.some(q=>q.owner===loot)'));
 assert.ok(run('lit.every((q,i)=>q.card&&q.filament&&q.from[2]>=.21-1e-8&&q.to[2]>=.21-1e-8&&dist(q.from,r.rays[i].from)<1e-8&&dist(q.to,r.rays[i].to)<1e-8)&&lit.length===r.rays.length'));
});

test('a kilometre tow leaves the socket smoothly and keeps its width bounded at the eye',()=>{
 const {run}=game();
 run(`const loot={name:'Little May',r:5,pos:[0,0,1001]};
 const r=Object.create(SpaceRenderer.prototype);r.gl={};r.rays=[];
 r.cam={eye:[0,0,0],basis:V.basis()};r.lens=[1,.6];
 r.beam([0,0,1],loot.pos,tractorColor,5,{owner:flight,loot});
 const stem=r.rays.filter(b=>!b.spark);`);
 assert.ok(run('stem.length>190&&stem[0].width<.12&&stem[60].width>1'));
 assert.ok(run('stem.slice(0,10).every(b=>Math.hypot(b.to[0],b.to[1])<b.to[2]*.025)'));
 assert.ok(run('stem.every(b=>b.width<=.044*r.lens[1]*(b.from[2]+b.to[2])/2+1e-7)'));
});

test('multiple pulls retain their individual freight marks and at most eleven are drawn at once',()=>{
 const {run}=game();run(`world=[];p.cargo={};flight.pos=[13,6,-5];flight.direction=V.basis(.4,.2);
 const boxes=Array.from({length:12},(_,i)=>add('salvage','Cargo '+i,V.add(tractorOrigin(),[3*i,4,100+i*3]),{r:3,good:'Water',amount:1}));
 boxes.forEach(startSalvageTractor);updateSalvageTractor(.1);const paths=[];drawSalvageTractor({beam:(from,to,col,w,arm)=>paths.push({from,to,col,w,arm})});
 const active=flight.tractorTargets.size,owner=paths.every(q=>q.arm.owner===flight&&dist(q.from,tractorOrigin())<1e-8&&q.w===5);
 updateSalvageTractor(1);const received=p.cargo.Water;`);
 assert.equal(run('paths.length'),11);assert.equal(run('new Set(paths.map(q=>q.arm.loot)).size'),11);
 assert.equal(run('active'),12);assert.ok(run('owner'));assert.equal(run('received'),12);
});

test('the projected diamond tapers at its ends and a near-plane crossing keeps finite Canvas contours',()=>{
 const {run}=game();run(`const ray={from:[1,0,.21],to:[1,1,4.21],width:1,spark:false,color:'#b3b3ff'};
 const quad=tractorQuad(ray,[0,0,0],[1,0,0]),footprint=[];
 const r={cam:{eye:[0,0,0],basis:V.basis()},lens:[1,.75],canvas:{width:1000,height:750},
  ctx:{save(){},restore(){},beginPath(){},moveTo(x,y){footprint.push([x,y])},lineTo(x,y){footprint.push([x,y])},closePath(){},fill(){}}};
 drawCanvasFilament(r,ray);`);
 assert.ok(run('Math.abs(dist(quad[0],quad[2])-dist(ray.from,ray.to)*1.25)<1e-9&&Math.abs(dist(quad[1],quad[3])-2*ray.width)<1e-9'));
 assert.ok(run('footprint.length>20&&footprint.flat().every(v=>Number.isFinite(v)&&Math.abs(v)<4000)'));
});

test('the chase hull and active core filament share the interior chamber depth pass in Canvas',()=>{
 const {run}=game();run(`p.mission={expeditionState:{plasmaWatch:{inside:true}}};
 const r={canvasBody:null,systemLighting:null,faces:[],cam:{eye:[0,0,0],basis:V.basis()},lens:[1,.75],
  project:SpaceRenderer.prototype.project,clipBeam:SpaceRenderer.prototype.clipBeam};let hullGroup;
 drawPilotHull=renderer=>{hullGroup=renderer.canvasBody};drawExternalPilot(r,null);
 const loot={lairCell:true,name:'core cell',pos:[1,1,24],r:7};
 queueTractorStrand(r,[0,0,3],loot.pos,'#b3b3ff',flight,loot);`);
 assert.ok(run('hullGroup===coreFieldOrigin&&r.canvasBody===null&&r.faces.length>5&&r.faces.every(f=>f.owner===hullGroup)'));
});
