import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function evacuation(){
 const {run}=game({startFree:false});
 run(`mountViewer=renderWorld=overlayFlight=()=>{};p=newPilot('classic');
 Object.assign(p,{system:'Omega-3',chapter:4,rank:9,port:'Sprague',riftSurvey:1,senetPanels:'aboard'});
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(st=>st.expedition==='ice'),
 n:0,system:p.system,quillRevision:1,escapeCollar:true};
 spawnLocal();launch();finishApproach();`);
 return run;
}

test('the collar camera starts on the gallery, power fails in order and sparks coast after a reload',()=>{
 const run=evacuation();
 run(`const section=i=>world.find(e=>e.digQuarter===i);
 const eye=collarCamera(),look=V.unit(V.sub(section(0).center,eye.eye));
 const pulse=(age,index)=>{
  p.digRingLost=true;p.digFractureAge=age;
  const e=section(index),streaks=[];positionDigCollar(e);let lit;
  const r={mesh:(key,build)=>lit=build().e.some(em=>em>0),beam:(a,b)=>streaks.push(a,b),glow:()=>{}};
  drawSurveyCollar(e,r,V.basis(e.yaw,e.pitch,e.roll),140);
  return {lit,streaks,range:dist(e.pos,collarJoint(e))};
 };
 const all=age=>[0,1,2,3].map(i=>pulse(age,i).lit?1:0).join('');
 const opening=all(.13),middle=all(1.25),last=all(4.5),ash=pulse(4.78,3);
 const original=Landmarks.surveyCollar(),joined=[0,1,2,3].flatMap(i=>Landmarks.surveyCollar(i).p);`);
 assert.ok(run("V.dot(eye.basis[2],look)>.999&&dist(eye.eye,section(0).center)>100"));
 assert.ok(run("opening==='0111'&&middle==='0011'&&last==='0000'"));
 assert.ok(run("ash.range>37&&ash.range<39&&ash.streaks.length>50"));
 assert.ok(run("original.p.length===joined.length&&original.p.every((x,i)=>x===joined[i])"));
 run("save();startPilot('classic')");
 assert.ok(run("JSON.stringify(pulse(4.78,3))===JSON.stringify(ash)"));
 run('leaveFlightBroadcast()');
 assert.ok(run('!collarCameraActive()&&!flight.broadcastReturn'));
});

test('ice flanks the surveyed route, leaving the entire three-kilometre station basin clear',()=>{
 const run=evacuation();
 run(`const ice=()=>world.filter(e=>e.wickFloe),origin=wickIcePocket(),end=wickSite();
 const field=()=>JSON.stringify(ice().map(e=>[e.pos,e.r,e.geologySeed]));
 const before=field();
 const clearance=ice().every(e=>dist(e.pos,end)>3000+e.r&&
  segmentGap(origin,end,e.pos)>248+e.r&&segmentGap([-16058,0,5177],origin,e.pos)>210+e.r);
 const rocks=world.filter(e=>e.kind==='rock'),clearStar=()=>world.every(e=>e.kind!=='rock'||dist(e.pos,riftSun.pos)>riftSun.atmosphere+e.r);
 const spaced=ice().every(e=>rocks.every(o=>o===e||dist(o.pos,e.pos)>o.r+e.r));
 const shelf=ice().filter(e=>e.wayfarerIce==='shelf');
 const solid=shelf.every(e=>{
  const m=asteroidMesh(e);
  for(let i=0;i<m.p.length;i+=3)if(!(Math.hypot(m.p[i],m.p[i+1],m.p[i+2])<=1.00001))return false;
  return m.p.length>10000&&!!meshContact(m,[0,0,-2],[0,0,1],4);
 });`);
 assert.ok(run("clearStar()&&rocks.filter(e=>e.name.startsWith('Asteroid ')).length===43"));
 assert.ok(run("ice().length>100&&shelf.length>=12&&clearance&&spaced&&solid"),
  run("JSON.stringify({count:ice().length,shelves:shelf.length,clearance,spaced,solid})"));
 run("save();startPilot('classic')");
 assert.ok(run('clearStar()&&before===field()'));
});
