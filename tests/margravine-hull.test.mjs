import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Margravine carries the exact same armour and fittings into the five flying sections',()=>{
 const {run}=game({spoken:[]});
 const [whole,...parts]=run(`['','body','bow','stern','engine','tower'].map(k=>Landmarks.margravine(k))`);
 assert.ok(whole.p.length/9<10000);
 for(const model of [whole,parts[0]])assert.ok(model.canvasAssembly&&model.canvasDepth&&model.canvasLitHull);
 // The four exposed pressure decks are the only extra faces in the
 // breakup. No exterior pipe or cabin may extend over either cut.
 for(const key of ['p','n','c','e']){
  const cut=(parts.reduce((n,m)=>n+m[key].length,0)-whole[key].length)/4;
  assert.ok(cut>0&&Number.isInteger(cut));
  let next=0;
  for(const [i,m] of parts.entries()){
   const n=m[key].length-cut*[2,1,1,0,0][i];
   for(let j=0;j<n;j++){
    if(m[key][j]!==whole[key][next++])assert.fail('outer '+key+' changed at '+j);
    if(key==='p'&&j%3===2&&i<3){
     const z=m.p[j];
     if(i!==2&&z< -1.74||i!==1&&z>1.62)assert.fail('hull fitting crosses a separation plane at '+z);
    }
   }
  }
  assert.equal(next,whole[key].length);
 }
});

test('Margravine batteries seat on the pressure hull and the moving wreck owns the same collision surfaces',()=>{
 const {run}=game({spoken:[]});
 run(`const flag={pos:[0,0,0],scale:1,model:36,expeditionRole:'flag',yaw:0,pitch:0,roll:0};
 const seats=[0,1].map(i=>{
  const {anchor}=defenseMount(flag,i);
  return meshContact(vesselHullMesh(flag),V.add(anchor,[0,.01,0]),[0,-1,0])?.distance;
 });
 p=newPilot('classic');
 p.mission={expeditionState:{age:25,margravineRun:{fuseAt:7}}};
 Object.assign(flag,{yaw:.43,pitch:-.12,roll:.16,scale:25,pos:[20,10,-90]});
 const solids=[],drawn=[];
 visitVesselSolids(flag,(...args)=>solids.push(args));
 visitMargravineSections(flag,18,(k,build,...pose)=>drawn.push([build(),...pose]));`);
 assert.ok(run('seats.every(d=>Math.abs(d-.01)<1e-6)'),run('JSON.stringify(seats)'));
 assert.ok(run(`solids.length===5&&solids.every(([m,...pose],i)=>
  m===drawn[i][0]&&JSON.stringify(pose)===JSON.stringify(drawn[i].slice(1)))`));
 assert.ok(run('solids.slice(1).every(([,pos])=>dist(pos,flag.pos)>30)'));
});

function patrol(){
 const {run}=game();
 run(`p=newPilot('classic');p.chapter=4;p.system='Cambridge';p.port=null;
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.expedition==='defectors'),n:0,system:p.system,quillRevision:1,wickPassage:true};
 spawnLocal();enterFlight();const s=expeditionState();s.margravineSurvey=true;expeditionPhase('guide');
 const flag=expeditionShip('flag'),sentry=expeditionShip('fighter0');`);
 return run;
}
test('Margravine resolves on the contact call and stays inside the remote camera frame',()=>{
 const run=patrol();
 assert.ok(run('flag&&sentry&&!sensorVisible(flag)&&!sensorVisible(sentry)'));
 run(`flight.pos=V.add(margravineFix,[9499,0,0]);updateExpedition(.01);
 const inView=()=>{
  const cam=flightCamera(0),lens=Math.tan(cam.fov/2),aspect=renderer.canvas.clientWidth/renderer.canvas.clientHeight;
  const hull=Landmarks.margravine(),axes=V.basis(flag.yaw,flag.pitch,flag.roll);
  for(let i=0;i<hull.p.length;i+=3){
   const d=V.sub(mountToWorld(hull.p.slice(i,i+3),flag.pos,axes,flag.scale),cam.eye);
   const z=V.dot(cam.basis[2],d);
   if(z<=1||Math.abs(V.dot(cam.basis[0],d))>z*lens*aspect*.95||Math.abs(V.dot(cam.basis[1],d))>z*lens*.93)return false;
  }
  return true;
 };`);
 assert.ok(run('margravineSurveyActive()&&sensorVisible(flag)&&sensorVisible(sentry)'));
 assert.ok(run('inView()'));
 run('s.margravineRun.runAt=5;s.age=18');
 assert.ok(run('margravineChaseActive()&&dist(flightCamera(0).eye,sentry.pos)<45'));
 run('leaveFlightBroadcast()');
 assert.ok(run('!margravineChaseActive()&&!flight.broadcastReturn&&s.margravineRun.manual'));
});

test('a late escort round after the fuse returns to a quiet pilot once, with a hard cutoff',()=>{
 for(const delay of [.5,5]){
  const run=patrol();
  run(`s.phase='attack';s.pass={start:4};s.margravineRun={revealed:true,fuseAt:12};
  retireMargravinePatrol(s);flight.throttle=0;simTime=23;s.age=12+${delay};takeHit(1,'laser');`);
  assert.ok(run('!vollCameraActive()&&!flight.broadcastReturn'));
  run('simTime+=1.89;s.age+=1.89;resumeMargravineCamera(s)');
  assert.ok(run('!vollCameraActive()'));
  run('simTime+=.2;s.age+=.2;resumeMargravineCamera(s)');
  assert.equal(run('vollCameraActive()'),delay<4);
  assert.ok(run('!s.pass.interruption'));
  run('leaveFlightBroadcast();resumeMargravineCamera(s)');
  assert.ok(run('!vollCameraActive()&&!flight.broadcastReturn'));
 }
});
