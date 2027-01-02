import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function yard(){
 const {run}=game({startFree:false});
 run(`mountViewer=renderPortVista=()=>{};
  p=newPilot('classic');Object.assign(p,{chapter:9,brassSpireSurvey:1,veilSurvey:1,forgeSurvey:1,system:'Frankfurt',port:null});
  p.mission={source:'story',index:9,step:10,n:0,system:p.system,kesselRevision:2};
  spawnLocal();enterFlight();kesselPhase('attack');
  const s=expeditionState(),r=s.forgeSortie;
  const ship4=()=>expeditionShip('prototype3');
  const restore=()=>{save();startPilot('classic')};
  const section=(tag)=>world.find(e=>e.forgeSlip===4&&e.slipMember===tag);
  const socket=outer=>world.find(e=>e.forgeSocket==='prototype3'&&e.ramOuter===outer);
  const at=(e,x,y,z)=>mountToWorld([x,y,z],e.pos,V.basis(e.yaw,e.pitch,e.roll),1);
  const rigid=()=>dist(at(section('rail'),0,3,72),at(section('tower'),0,-31,0))<.001&&
   dist(at(socket(true),0,0,-socket(true).ramLength/2),section('tower').pos)<.001;
 `);
 return run;
}

test('an older yard entry restores the attack sight without breaking formation',()=>{
 const run=yard();
 run(`flight.pos=[-20903,-5,-45467];
  const leader=()=>expeditionShip('otto');
  leader().pos=V.add(flight.pos,[-150,0,0]);
  maneuver('formation',leader());selectExpedition();save();
  const key=slotKey('classic'),old=JSON.parse(localStorage.getItem(key));
  delete old.mission.expeditionState.forgeSortie.helm.sight;
  localStorage.setItem(key,JSON.stringify(old));startPilot('classic');`);
 assert.ok(run("flight.autoMode==='formation'&&flight.auto===leader().id&&target()===ship4()&&target()===obj()"));
 assert.equal(run('kesselHelmControl().label'),'Track prototype');
 run("keyFlight('F2',{})");
 assert.ok(run("flight.auto===ship4().id&&!expeditionState().forgeSortie.engagedHull"));
 assert.match(run('assignmentText()'),/Destroy prototype 4.*Hold \[J\] to fire/);
 assert.match(run('navigator.maxTouchPoints=1;assignmentText()'),/Destroy prototype 4.*Hold Fire bank/);
});

test('the yard keeps a pilot-selected contact and distinguishes tracking from a past hit',()=>{
 const run=yard();
 run(`flight.pos=[-20903,-5,-45467];
  const leader=()=>expeditionShip('otto'),ship6=()=>expeditionShip('prototype5');
  leader().pos=V.add(flight.pos,[-150,0,0]);
  hurt(ship4(),100,100,'tachyon',true);
  maneuver('formation',leader());focusId=ship6().id;restore()`);
 assert.ok(run("flight.auto===leader().id&&target()===ship6()&&kesselObjective()===ship4()"));
 run("keyFlight('F2',{});restore()");
 assert.ok(run("flight.autoMode==='track'&&flight.auto===ship6().id&&target()===ship6()"));
 assert.match(run('assignmentText()'),/Destroy prototype 6.*Hold \[J\] to fire/);
 run("manualFlight();keyFlight('KeyN',{})");
 assert.ok(run('target()===ship4()'));
 assert.match(run('assignmentText()'),/Destroy prototype 4.*\[1\] to track/);
});

test('the service deck, rails and masts use the same contact mesh at flight distances',()=>{
 const run=yard();
 run(`const tower=section('tower'),drawn=[],glints=[];
 const view={gl:true,mesh:(key,build)=>drawn.push(build()),glow:(...args)=>glints.push(args)};
 drawFittingSlip(tower,view,V.basis(),1,270);
 const surface=kesselFrameMesh(tower);
 const cabin=kesselFrameContact(tower,at(tower,-24,22.85,0),[1,0,0],36);
 const opening=kesselFrameContact(tower,at(tower,-24,0,0),[1,0,0],36);`);
 assert.ok(run('drawn[0]===surface&&glints.length===4&&surface.surfaceTexture'));
 assert.ok(run('cabin&&cabin.distance>17&&cabin.distance<18&&!opening'));
 assert.ok(run(`['rail','tower','cross'].every(tag=>{
   const e=section(tag),m=kesselFrameMesh(e);
   return contactTree(m).radius*e.r<e.r+3&&m.p.every(Number.isFinite)&&m.n.every(Number.isFinite);
 })`));
});

test('a released piston stays concentric while the tower folds and after Continue',()=>{
 const run=yard();
 run(`const clock=dt=>{r.clock+=dt;updateForgeStrike(s,dt)};
  const slides=()=>dist(socket(false).pos,V.mix(socket(false).park,socket(false).full,smoothStep(socket(false).ramExtension)))<1e-5;
  hurt(ship4(),1e6,1e6,'laser');clock(.6);`);
 assert.ok(run('socket(false).ramExtension>0&&socket(false).ramExtension<1&&slides()&&rigid()'));
 run('clock(.5);clock(.36);const towerAt=section("tower").pos.slice(),headAt=socket(false).pos.slice()');
 assert.ok(run("section('tower').forgeMoving&&rigid()&&slides()&&socket(false).ramExtension>0"));
 run('restore()');
 assert.ok(run("dist(headAt,socket(false).pos)<.001&&dist(towerAt,section('tower').pos)<.001&&rigid()&&slides()"));
 run('expeditionState().forgeSortie.clock+=3;updateForgeStrike(expeditionState(),3)');
 assert.ok(run("!section('tower').forgeMoving&&rigid()&&slides()&&dist(socket(false).pos,socket(false).park)<.01"));
});

test('a shield strike sets the return target but only exposed plating takes a local burn',()=>{
 const run=yard();
 run(`const hit=[.11,.21,.02],point=mountToWorld(hit,ship4().pos,V.basis(ship4().yaw,ship4().pitch,ship4().roll),ship4().scale);
  const fire=()=>hurt(ship4(),100,100,'tachyon',true,false,'player',null,point);
  fire();`);
 assert.ok(run("r.engagedHull==='prototype3'&&!ship4().forgeScorch"));
 run(`ship4().shield=0;fire();flight.pos=V.add(expeditionShip('prototype5').pos,[100,0,0]);restore()`);
 assert.ok(run('dist(ship4().forgeScorch.local,hit)<1e-5&&kesselObjective()===ship4()'));
 run("hurt(expeditionShip('prototype5'),100,100,'tachyon',false);");
 assert.ok(run('kesselObjective()===ship4()'));
 run("hurt(expeditionShip('prototype5'),100,100,'tachyon',true)");
 assert.ok(run("kesselObjective()===expeditionShip('prototype5')"));
});

test('the prototype comes apart along its eleven authored sections without dropping or duplicating triangles',()=>{
 const run=yard();
 const shell=run('shipMesh(39)');
 const pieces=run('Array.from({length:11},(_,i)=>forgeShellPiece(i))');
 for(const attr of ['p','c','n','e']){
  let index=0;
  for(const part of pieces){
   assert.ok(part.p.length>0&&part.p.length%9===0);
   assert.equal(part.surfaceTexture,shell.surfaceTexture);
   assert.equal(part[attr].length,part.p.length/(attr==='e'?3:1));
   for(const value of part[attr])assert.equal(value,shell[attr][index++]);
  }
  assert.equal(index,shell[attr].length);
 }
});

test('prototype blades keep their shape and their motion follows the released service heads through Continue',()=>{
 const run=yard();
 run(`
  const rupture=()=>forgeRuptures(expeditionState().forgeSortie,forgeSlips[3].hull)?.[0];
  const record=()=>{
   const frames=[];
   drawForgeRupture({
    mesh:(key,_,...args)=>frames.push([key,...args]),
    beam:(...args)=>frames.push(['ray',...args]),glow:(...args)=>frames.push(['light',...args])
   },rupture());
   return JSON.stringify(frames);
  };
  const before=ship4();
  const pose=V.basis(before.yaw,before.pitch,before.roll);
 `);
 assert.ok(run('!rupture()'));
 run("hurt(before,1e6,1e6,'laser')");
 assert.ok(run('rupture().age===0&&rupture().slot===3'));
 assert.ok(run(`
  Array.from({length:11},(_,i)=>forgePiecePose(rupture(),i)).every(m=>
   dist(m.pos,before.pos)<1e-7&&m.axes.every((v,i)=>dist(v,pose[i])<1e-7))
 `));
 run(`
  r.clock+=.68;updateForgeStrike(s,.68);
  const first=record();
  const fan=forgePiecePose(rupture(),1);
 `);
 assert.ok(run('fan.pos[1]>before.pos[1]+10&&first.includes("ray")'));
 assert.ok(run('fan.axes.every(v=>Math.abs(V.len(v)-1)<1e-7)&&dist(V.cross(fan.axes[0],fan.axes[1]),fan.axes[2])<1e-7'));
 run('restore()');
 assert.ok(run('record()===first&&!ship4()'));
 assert.ok(run('expeditionState().forgeSortie.clock+=4;!rupture()'));
});

test('the inverted berths emit independently, with the same axes as their intact hulls',()=>{
 const run=yard();
 run(`
  const fifth=expeditionShip('prototype4'),frame=V.basis(fifth.yaw,fifth.pitch,fifth.roll);
  r.releasedAt={prototype4:r.clock-.67,prototype3:r.clock-1.8};
  const events=forgeRuptures(r,forgeSlips[3].hull);
  const inverted=events.find(f=>f.slot===4);
 `);
 assert.ok(run('events.length===2&&inverted.axes.every((a,i)=>dist(a,frame[i])<1e-7)'));
 assert.ok(run('forgePiecePose(inverted,1).pos[1]<inverted.pos[1]'));
 assert.equal(run('forgeRuptures(r,[0,0,0])'),null);
 assert.equal(run('r.legacyStrike=true;forgeRuptures(r,fifth.pos)'),null);
});
