import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function chamber(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{system:'Omicron Beta',chapter:11,port:null});
 p.mission={source:'story',index:11,step:1,n:0,system:p.system,lairRevision:1,lairChart:1};
 spawnLocal();enterFlight();const s=lairState(),watch=()=>lairState().plasmaWatch,cell=()=>world.find(e=>e.lairCell&&!e.dead);
 beginCoreLock(s,false);updateCoreLock(s,5.41);flight.pos=V.add(coreCell,[0,0,345]);updateLairFlight(.1);
 const objects=()=>{const panel={cam:{eye:flight.pos,basis:V.basis(Math.PI)},project:()=>({z:345}),faces:[]};drawCoreField(panel,watch());return panel.faces};
 const move=t=>{updateSalvageTractor(t);updateLairFlight(t)};
 const reload=()=>{save();startPilot('classic')};`);
 return run;
}

test('the cell uses the fitted tractor, accepts a clear 345 m shot, and only transfers to Rook at the socket',()=>{
 const run=chamber();
 run("flight.pos=V.add(coreCell,[1000,0,0]);keyFlight('KeyB',{});");
 assert.ok(run('!cell().tractor&&!p.cellCustody'));
 run("flight.pos=V.add(coreCell,[0,0,345]);flight.yaw=Math.PI;flight.direction=V.basis(Math.PI);focusId=cell().id;keyFlight('KeyB',{});move(.09)");
 assert.ok(run('cell().tractor.reach===180&&cell().tractor.haul===null&&dist(cell().pos,coreCell)<.001'));
 run("reload();keyFlight('KeyE',{});move(.35);const half=cell().pos.slice(),haul=cell().tractor.haul;reload();");
 assert.ok(run("haul>0&&haul<1&&dist(half,coreCell)>30&&dist(cell().pos,half)<1e-7&&cell().tractor.haul===haul&&target()===cell()&&!p.cellCustody"));
 run("move(haul+.001);reload()");
 assert.ok(run("!cell()&&p.cellCustody==='Rook'&&lairState().phase==='coreExit'&&!watch().cellTow&&Number.isFinite(watch().cellTakenAt)"));
});

test('an intervening wall interrupts the haul without awarding the cell, and a clear beam can recover it again',()=>{
 const run=chamber();
 run("interact(cell());move(.4);const stoppedAt=cell().pos.slice();flight.pos=V.add(stoppedAt,[1200,0,0]);move(.05);reload()");
 assert.ok(run("!cell().tractor&&!p.cellCustody&&dist(cell().pos,stoppedAt)<1e-7"));
 run("flight.pos=V.add(stoppedAt,[0,0,100]);interact(cell());move(1.3)");
 assert.ok(run("p.cellCustody==='Rook'&&!cell()"));
});

test('the installed optics are deterministic through Continue and their surviving particles expire after pickup',()=>{
 const run=chamber();
 run("move(2.5);const render=()=>JSON.stringify(objects().map(q=>[q.pos,q.across,q.along,q.hue,q.alpha]));const before=render(),n=objects().length;reload()");
 assert.ok(run("n>=220&&n<=250&&before===render()"));
 run("keyFlight('KeyB',{});move(.5);move(.8);const remaining=objects().length;const captured=render();reload()");
 assert.ok(run("p.cellCustody==='Rook'&&remaining>0&&remaining<n&&captured===render()"));
 run("move(1);const after=objects().length;move(1)");
 assert.ok(run("after<remaining&&objects().length===0"));
});

test('rising white sparks span the two end glows and the paired lamps follow the half-second colour curve',()=>{
 const run=chamber();
 run(`move(3.77);const sparks=objects().filter(q=>q.hue.first===0xffffff);
 const y=sparks.map(q=>q.pos[1]),lengths=sparks.map(q=>V.len(q.along));
 coreLighting.update(0);const low=coreLighting.colors[0].slice();
 coreLighting.update(1/9);const high=coreLighting.colors[0].slice(),fixed=coreLighting.colors[3].slice();
 coreLighting.update(.5);`);
 const [count,bottom,top,longest]=JSON.parse(run('JSON.stringify([sparks.length,Math.min(...y),Math.max(...y),Math.max(...lengths)])'));
 assert.ok(count>=36&&bottom< -195&&top>270&&longest>12,JSON.stringify({count,bottom,top,longest}));
 assert.ok(run("dist(low,coreLighting.colors[0])<1e-12&&high.every((c,i)=>c>low[i])&&fixed[0]===252/255"));
 assert.equal(run("coreLighting.sample([0,0,5000],false).rays.length"),0);
 assert.equal(run("coreLighting.sample([0,0,-950],false).rays.length"),3);
});
