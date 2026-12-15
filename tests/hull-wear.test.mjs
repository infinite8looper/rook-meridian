import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the civilian dorsal hatch spans both rails at each station, including the chipped corner',()=>{
 const {run}=game();
 for(const model of [0,1]){
  const hull=run(`Models.ship(${model})`);
  const verts=[];
  // The first tagged hatch includes the separately shaded chip.
  hull.wearFaces.forEach((tag,i)=>{
   if((tag>>1)===2)for(let k=i*9;k<i*9+9;k+=3)verts.push(hull.p.slice(k,k+3));
  });
  const stations=verts.map(p=>p[2]);
  for(const z of [Math.min(...stations),Math.max(...stations)]){
   const rail=verts.filter(p=>p[2]===z).map(p=>p[0]);
   assert.ok(Math.min(...rail)<-.18&&Math.max(...rail)>.18);
  }
 }
});

test('an older pilot keeps its registered finish across landing, reloading and cancelling an exchange; a replacement hull gets another finish',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p.port='Manhattan';p.ship=7;p.rank=40;p.bots=0;p.bats=0;
  delete p.hullRegistry;delete p.hullSerial;const original=String(pilotHullFinish());
  save();startPilot('free');const entry=i=>p.notebook[JSON.stringify(['ship',i])];
  const finishOf=i=>String(notebookModel(entry(i),renderer).mode.hullFinish);
  const initial=finishOf(7);p.credits=1e6;stationPage('ships');
  const offer=i=>{doAction('pickware:'+i);doAction('transact')};
  offer(5);doAction('exchangecancel');const cancelled=String(pilotHullFinish());
  offer(5);doAction('exchangecomplete');const sold=finishOf(7),second=String(pilotHullFinish());
  offer(7);doAction('exchangecomplete');const purchased=String(pilotHullFinish());
  save();startPilot('free');`);
 assert.ok(run('original===initial&&cancelled===initial&&sold===initial'));
 assert.ok(run('p.ship===7&&p.hullSerial===2&&purchased!==original&&finishOf(5)===second'));
 assert.ok(run('purchased===String(pilotHullFinish())&&finishOf(7)===purchased'));
});

test('two live Texas Oathkeepers retain distinct local plate finishes through manoeuvres, hostility changes and a sector reload',()=>{
 const {run}=game();
 run(`arrive('Texas');
  const patrol=()=>world.filter(e=>e.regionalSlot!=null&&e.model===5);
  const identify=()=>patrol().map(e=>npcHullFinish(e).join('/')).join(',');
  const used=identify(),lead=patrol()[0],wing=patrol()[1],model=Models.ship(5),colors=model.c.slice();
  const tags=[...new Set(model.wearFaces.filter(Boolean))];
  const scores=patrol().map(e=>tags.map(tag=>hullPlateTone(tag,npcHullFinish(e))).join('/'));
  const previous=lead.pos.slice();lead.vel=[9,-2,48];lead.yaw=.92;lead.roll=.46;updateFlight(.04);
  lead.aggressed=true;const changedLivery=Models.ship(5,skinFor(lead));
  const flown=identify();save();startPilot('free');`);
 assert.ok(run('scores.length===2&&scores[0]!==scores[1]'));
 assert.ok(run('dist(lead.pos,previous)>0&&flown===used&&identify()===used'));
 assert.ok(run('model===Models.ship(5)&&model.c.every((v,i)=>v===colors[i])'));
 assert.ok(run('JSON.stringify(changedLivery.wearFaces)===JSON.stringify(model.wearFaces)'));
});

test('all flyable stock hulls tag shell plates; glowing hardware, glass, stencils and the starter faction stripes are protected',()=>{
 const {run}=game();
 assert.ok(run(`[...new Set(U.ships.map(s=>s.model))].every(id=>{
  const m=Models.ship(id,'#ff00ff');if(!m.wearPanelCount)return false;
  return m.wearFaces.every((tag,face)=>{
   const vert=face*3,i=face*9;
   return tag>0&&m.e[vert]===0&&m.e[vert+1]===0&&m.e[vert+2]===0
    &&!(m.c[i]===1&&m.c[i+1]===0&&m.c[i+2]===1);
  })
 })`));
 assert.ok(run(`const m=Models.ship(0,'#ff00ff');m.e.includes(-1)&&m.e.some(n=>n>0)&&m.c.some((v,i)=>i%9===0&&v===1&&m.c[i+1]===0&&m.c[i+2]===1)
  &&m.wearFaces.every((tag,face)=>!(m.uv?.[face*6]>=0))`));
});

test('an unregistered ambient birth survives the shared combat snapshot without assigning a damage credit or changing simulation randomness',()=>{
 const {run}=game();
 run(`const a=makeEnemy([20,3,66],false,0,{model:5}),b=makeEnemy([20,3,66],false,0,{model:5});
  const identity=String(npcHullFinish(a)),saved=combatShipSnapshot(a);
  const c=makeEnemy([900,-100,446],false,0,{model:5});Object.assign(c,saved);
  const restored=String(npcHullFinish(c));`);
 assert.ok(run('a.hullBirth!==b.hullBirth&&saved.hullBirth===a.hullBirth&&identity===restored'));
 assert.ok(run('a.damageId==null&&c.damageId==null'));
});

test('scanning two Oathkeepers keeps two inspectable hulls, their paint, surviving fittings and separate manifests after a reload',()=>{
 const {run}=game();
 run(`arrive('Texas');
  const [lead,wing]=world.filter(e=>e.regionalSlot!=null&&e.model===5),hulls=()=>Object.values(p.notebook).filter(entry=>entry.type==='vessel');
  const read=e=>{flight.pos=[e.pos[0],e.pos[1],e.pos[2]-45];focusId=e.id;scanTarget()};
  observeContact(lead,'Visual identification');const before=hulls().length;
  lead.cargo={Water:3};wing.cargo={Food:7};
  read(lead);read(wing);
  const first=hulls().find(v=>v.name===lead.name),second=hulls().find(v=>v.name===wing.name);
  const firstkey=JSON.stringify(['vessel',first.id]);
  const count=hulls().length,paint=skinFor(lead),expectedFinish=String(npcHullFinish(lead));
  const fit=npcWeaponMounts(lead)[0];lead.fittingHealth={...lead.fittingHealth,[fit.key]:0};lead.cargo={Water:1};read(lead);
  const updated=p.notebook[firstkey],countAfter=hulls().length;save();startPilot('free');
  const persisted=p.notebook[firstkey],meshes=[];
  const view=notebookModel(persisted,{mesh:(key,build,pos,size,basis)=>meshes.push([key,pos,size,basis])});view.extra();
  mountViewer=entry=>{globalThis.reviewedHull=entry};notebookGroup='vessel';notebookChoice=firstkey;notebookPage();`);
 assert.ok(run('before===0&&count===2&&countAfter===2'));
 assert.ok(run('firstkey!==JSON.stringify(["vessel",second.id])&&String(second.hullFinish)!==expectedFinish'));
 assert.ok(run('persisted.paint===paint&&String(view.mode.hullFinish)===expectedFinish&&view.mesh===shipMesh(lead.model,paint)'));
 assert.ok(run('!persisted.fit.guns.some(m=>m.key===fit.key)&&meshes.filter(([key])=>key.startsWith("mounted-gun-")).length===persisted.fit.guns.length'));
 assert.ok(run('scannedFittings(persisted).includes("Destroyed")&&second.cargo.includes("7 × Food")&&persisted.cargo.includes("1 × Water")&&notebookNote(persisted).includes(lead.name)'));
 assert.ok(run('reviewedHull===persisted&&notebookRows.length===2&&Object.values(p.notebook).some(v=>v.type==="ship")'));
});

test('later bounty legs retain both leaders in the notebook even when the same hull and formation seat recur',()=>{
 const {run}=game();
 run(`arrive('Cambridge');const home=world.find(e=>e.kind==='station');p.port=home.name;mode='station';
  let contract;for(boardSeed=0;!contract&&boardSeed<300;boardSeed++)contract=jobs().find(j=>j.kind==='Bounty'&&j.steps.length===2);
  startMission('job',0,contract);finishApproach();
  const reach=()=>{flight.pos=V.add(obj().pos,[0,0,-2100]);updateBounty(.05)};
  const read=e=>{flight.pos=V.add(e.pos,[0,0,45]);focusId=e.id;scanTarget();return JSON.stringify(['vessel',[p.system,e.model,npcHullIdentity(e)]])};
  reach();const one=obj(),first=read(one);hurt(one,1e6,1e6,'laser');reach();
  const lead=()=>world.find(e=>!e.dead&&e.bountySlot===0);
  const two=lead(),second=read(two);
  save();startPilot('free');const reopened=read(lead());`);
 assert.ok(run('one.model===two.model&&one.bountySlot===two.bountySlot&&first!==second&&reopened===second'));
 assert.ok(run('p.notebook[first].name===one.name&&p.notebook[second].name===two.name'));
 assert.ok(run('String(p.notebook[first].hullFinish)!==String(p.notebook[second].hullFinish)'));
});

test('Broadback cargo, fixtures and drive positions agree in flight and the compact rendering',()=>{
 const {run}=game();
 run(`const compareDecks=[Models.ship(7),Models.ship(7,null,true)];
  const [full,small]=compareDecks;
  const installed=m=>m.hardpoints.every((seat,i)=>dist(fixedSocket(7,i,false,m).surface,seat)<.001)
    &&m.turretPads.every((pad,i)=>!pad||Math.hypot(...pad.map((x,k)=>x-turretSocket(7,i,m).surface[2*k]))<.001);
  const cases=m=>[-1,1].every(side=>[0,1,2,3].every(i=>{
   const hit=meshContact(m,[2*side,.035,-1.27+(i+.5)*.59],[-side,0,0]);
   return hit&&Math.abs(hit.distance-1)<.012;
  }));`);
 assert.ok(run('compareDecks.every(installed)&&compareDecks.every(cases)'));
 assert.ok(run('small.p.length<full.p.length*.5&&small.wearPanelCount>=24&&full.wearPanelCount>=24'));
 assert.ok(run('full.runningLights.length===2&&full.exhaust.length===2'));
 assert.deepEqual(run('full.runningLights'),run('small.runningLights'));
 assert.deepEqual(run('full.exhaust'),run('small.exhaust'));
});

test('transport fragments keep the area of every original panel and its wear ID',()=>{
 const {run}=game();
 for(const model of [48,49]){
  const [intact,...parts]=run(`[Models.ship(${model}),...['bow','stern'].map(part=>Models.transportPart(${model},part))]`);
  function panels(meshes){
   const result=new Map();
   for(const mesh of meshes)mesh.wearFaces.forEach((tag,i)=>{
    const p=mesh.p,j=i*9;
    const [x,y,z]=[0,1,2].map(k=>p[j+k+3]-p[j+k]);
    const [u,v,w]=[0,1,2].map(k=>p[j+k+6]-p[j+k]);
    const area=.5*Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u);
    assert.ok(area>0);
    result.set(tag,(result.get(tag)||0)+area);
   });
   return result;
  }
  const before=panels([intact]),after=panels(parts);
  assert.ok(intact.wearFaces.some((tag,i)=>tag&&Math.abs(intact.p[i*9])>.7));
  assert.equal(before.size,after.size);
  for(const [tag,area] of before)assert.ok(Math.abs(after.get(tag)-area)<1e-8,'plate '+tag);
 }
});

test('the convoy keeps distinct inspectable freight ships through breakup, salvage and reload',()=>{
 const {run}=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();
  p.mission={source:'story',index:0,step:3,n:0,system:p.system,foundryRevision:4};buildStage(false);
  const fleet=world.find(e=>e.convoy).freighters,one=fleet[1],two=fleet[2];
  for(const e of [one,two]){flight.pos=V.add(e.pos,[56,0,0]);scanShip(e)}
  const entry=e=>p.notebook[JSON.stringify(['vessel',scannedVesselId(e)])],finish=String(npcHullFinish(one));
  const modeOf=e=>String(notebookModel(e,renderer).mode.hullFinish);
  const scans=modeOf(entry(one))===finish&&modeOf(entry(two))!==finish;
  igniteFoundryTransport(one);
  const fragments=[];
  visitFoundryBreakup(one,{mesh:(k,b,pos,q,axis,material)=>{if(k.startsWith('transport break'))fragments.push(String(material.hullFinish))}});
  leaveFoundryWreck(one);save();startPilot('classic');
  const lost=world.filter(e=>e.foundryWreck===one.name);
  for(const e of lost)observeContact(e,'Rescue beacon');
  const drawings=Object.values(p.notebook).filter(e=>e.foundryPart);`);
 assert.ok(run("scans&&fragments.length===3&&fragments.every(id=>id===finish)"));
 assert.ok(run("lost.length===2&&drawings.length===2&&drawings.every(e=>modeOf(e)===finish)"));
});
