import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

test('the terrace and roof watch see different feed towers beyond the physical walls and rail',()=>{
 const run=wagerVisit();
 run(`p=newPilot('free');p.system='Tohoku';p.port="Takase's Arch";spawnLocal();stationPage('concourse');
   const watchWindow=(view,index)=>{
    doAction('dock:cedarWindow-'+view);
    const {eye,basis}=renderer.cam,port=archPort(),delta=V.sub(cedarFeedPoint(port,index),eye);
    const open=(dir,d)=>!berthSurface(port,eye,V.unit(dir),d);
    const middle=[-.12,0,.12].every(x=>[-.07,0,.07].every(y=>open(mountToWorld([x,y,1],[0,0,0],basis,1),150)));
    return {eye,middle,feed:open(delta,V.len(delta)-10),bearing:V.dot(basis[2],V.unit(delta))};
   };`);
 for(const [name,i] of [['terrace',2],['roof',1]]){
  const get=()=>run(`watchWindow('${name}',${i})`);
  const first=get();
  assert.equal(run("lastPortTab"),'cedarWindow-'+name);
  assert.ok(first.middle&&first.feed&&first.bearing>.94,JSON.stringify(first));
  run("save();startPilot('free')");
  assert.deepEqual(get(),first);
  run("doAction('dock:concourse')");
 }
});

test('the exposed coil clears the East parapet plinth after the shield drops and the plate detects a miss',()=>{
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',port:null,retreatSurvey:1,brassSpireSurvey:true,silentArchSurvey:true,
  mission:{source:'story',index:8,system:'Tohoku',step:2,n:0,archRevision:2,cedarVisit:true}});
  spawnLocal();enterFlight();
  Object.assign(expeditionState().silverFlight,{marked:true,half:true,near:true,inside:true,joined:true});
  archPhase('siege');selectExpedition();
  const east=expeditionShip('feed1'),el=-20*Math.PI/180,az=Math.PI/12;
  flight.pos=V.add(east.pos,V.mul([Math.cos(el)*Math.sin(az),Math.sin(el),Math.cos(el)*Math.cos(az)],176));
  east.shield=0;focusId=objectiveId=east.id;
  const unobstructed=point=>{
   const ray=V.unit(V.sub(point,flight.pos)),hit=weaponRayContact(flight.pos,ray,east,300);
   return !!hit&&!berthSurface(archPort(),flight.pos,ray,hit.distance);
  };
  mouse.inside=false;renderer.cam=null;keys.add('KeyJ');
  flight.direction=lookAt(flight.pos,aimSolution(east)).basis;`);
 assert.ok(run('!unobstructed(east.pos)&&unobstructed(aimSolution(east))'));
 assert.ok(run('!galleryFeedHidden(archPort(),east)&&cedarFeedInSight(east)'));
 assert.equal(run('hostileTask(east).action.verb'),'Keep firing on');
 run('flight.direction=lookAt(flight.pos,V.add(east.pos,[0,60,0])).basis');
 assert.equal(run('hostileTask(east).action.verb'),'Aim at the coil on');
});

test('N picks the exposed feed, the plotted shaft and F3 lock survive separate reloads through landing',()=>{
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',port:null,retreatSurvey:1,brassSpireSurvey:true,silentArchSurvey:true,
  mission:{source:'story',index:8,system:'Tohoku',step:2,n:0,archRevision:2,cedarVisit:true}});
  spawnLocal();enterFlight();
  // Isolate the service bore and final approach from the battle.
  let impacts=0;
  const impact=resolveHullImpact,liveHit=takeHit;
  resolveHullImpact=(...args)=>{impacts++;return impact(...args)};
  takeHit=(amount,type,...args)=>{if(type!=='laser')liveHit(amount,type,...args)};
  flight.pos=[-42525.10,1978.75,16407.61];
  Object.assign(expeditionState().silverFlight,{marked:true,half:true,near:true,inside:true,joined:true});
  archPhase('siege');selectExpedition();
  const nearFeed=expeditionShip('feed3'),east=expeditionShip('feed1'),leg=()=>expeditionState().boreLeg;
  focusId=nearFeed.id;keyFlight('KeyN',{});`);
 assert.ok(run("dist(flight.pos,nearFeed.pos)<dist(flight.pos,east.pos)&&galleryFeedHidden(archPort(),nearFeed)&&!galleryFeedHidden(archPort(),east)"));
 assert.ok(run('target()===east&&obj()===east'));
 run(`doAction('archroute');advanceUntil(()=>leg()===1,55);keyFlight('KeyN',{});
  advanceUntil(()=>false,2);const atBore=flight.pos.slice();resume()`);
 assert.ok(run("leg()===1&&obj().archRoute&&flight.auto===obj().id&&flight.autoMode==='goto'&&dist(atBore,flight.pos)<.01"));
 assert.match(run('brief()'),/Service bore entrance/);
 run("advanceUntil(()=>leg()===2,24)");
 assert.match(run('brief()'),/Upper shaft light/);
 run("advanceUntil(()=>leg()==null,21)");
 assert.ok(run("p.mission.archBore&&leg()==null&&obj().cedarGenerator&&impacts===0"));
 run(`for(const e of archActors('feed'))hurt(e,9999,9999,'pulse',true);
  advanceUntil(()=>expeditionState().phase==='berth',.3);
  keyFlight('KeyN',{});keyFlight('F3',{});advanceUntil(()=>false,4);
  const atHall=flight.pos.slice();resume();`);
 assert.ok(run("flight.auto===archPort().id&&flight.autoMode==='dock'&&dist(atHall,flight.pos)<.01"));
 run(`const lock=berthFrame(archPort());
  for(let i=0;i<900&&mode==='flight';i++){
   renderer.cam=chaseCam(0);updateFlight(1/30);
  }`);
 assert.ok(run("mode==='approach'&&dist(flight.pos,lock.exit)<2&&V.dot(flight.direction[2],lock.axis)<-.9999"));
 run(`let frames=0,aligned=1,obstructions=0;
  const draw=renderWorld;
  renderWorld=cam=>{
   frames++;aligned=Math.min(aligned,V.dot(cam.basis[2],flight.direction[2]));
   if(berthSurface(archPort(),cam.eye,cam.basis[2],3))obstructions++;
  };
  for(let i=0;i<300&&mode==='approach';i++)approachFrame(.05);
  renderWorld=draw;`);
 assert.ok(run("frames>20&&aligned>.999&&obstructions===0&&impacts===0"),run('JSON.stringify({frames,aligned,obstructions,impacts})'));
 assert.ok(run("mode==='station'&&p.port===archPort().name&&p.mission.step===3&&archRoom()==='chamber'"));
});
