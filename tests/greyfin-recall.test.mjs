import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the recall broadcast follows only Greyfin formation, frames the actual ships and releases the pilot for the distress call',()=>{
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1,port:'California Minor'});
 p.mission={source:'story',index:2,n:0,willardRevision:6,system:p.system,step:7};
 spawnLocal();finishLaunch();let s=sunwardFlight();s.phase='recall';s.air='recall';s.wait=6;s.calls=['query','yard','mayday','divert'];
 const lead=returnShip('cruiser0'),wing=()=>maneuver('formation',lead);
 flight.pos=V.add(lead.pos,[0,100,300]);`);
 assert.equal(run('greyfinCameraActive()'),false);
 run('wing()');
 assert.ok(run("flightBroadcastName().includes('Greyfin')"));
 run(`const fits=(ship,cam)=>{
  const v=V.sub(ship.pos,cam.eye),[right,up,front]=cam.basis;
  const h=V.dot(v,front)*Math.tan(cam.fov/2);
  return Math.abs(V.dot(v,right))+ship.r<=h*renderer.canvas.clientWidth/renderer.canvas.clientHeight&&Math.abs(V.dot(v,up))+ship.r<=h;
 };`);
 // The close-up is fitted to the vessel, not its spherical combat lock.
 // Project every distinct vertex, including the full length of the mast.
 run(`const hull=Models.ship(lead.model),frame=V.basis(lead.yaw,lead.pitch,lead.roll),points=new Map();
 for(let i=0;i<hull.p.length;i+=3){
  const xyz=hull.p.slice(i,i+3);
  points.set(xyz.join(),mountToWorld(xyz,lead.pos,frame,lead.scale));
 }
 const bounds=progress=>{
  s.wait=(1-progress)*(striderSeconds.recall+.3);
  const shot=greyfinCamera(),[right,up,front]=shot.basis;
  let left=1,top=1,bottom=0,end=0;
  for(const vertex of points.values()){
   const v=V.sub(vertex,shot.eye),h=V.dot(v,front)*Math.tan(shot.fov/2);
   if(h<=0)throw Error('Camera entered Greyfin');
   const x=.5+.5*V.dot(v,right)/h*renderer.canvas.clientHeight/renderer.canvas.clientWidth;
   const y=.5-.5*V.dot(v,up)/h;
   left=Math.min(x,left);top=Math.min(y,top);end=Math.max(x,end);bottom=Math.max(y,bottom);
  }
  return {left,top,end,bottom,width:end-left};
 };`);
 for(const [width,height] of [[390,844],[1440,900],[1280,720],[844,390],[568,320]]){
  run(`Object.assign(renderer.canvas,{clientWidth:${width},clientHeight:${height}});s.air='recall'`);
  for(const t of [0,.15,.3,.5,.75,.9,1]){
   const b=run(`bounds(${t})`);
   assert.ok(b.left>.05&&b.end<.95&&b.top>.10&&b.bottom<.8,JSON.stringify(b));
   if(width===1280&&t===.5)assert.ok(b.width>.70&&b.width<.79&&Math.abs(b.left-.135)<.035);
  }
  for(const key of ['query','yard'])assert.ok(run(`s.air='${key}';world.filter(e=>e.returnCruiser).every(e=>fits(e,greyfinCamera()))`));
 }
 assert.equal(run("s.air='mayday';greyfinCameraActive()"),false);
 assert.ok(run("s.air='yard';greyfinCameraActive()"));
 run('leaveFlightBroadcast()');
 assert.ok(run("!greyfinCameraActive()&&flight.auto===lead.id&&s.air==='yard'&&s.squadron.skipRecall"));
 run("save();startPilot('classic');s=sunwardFlight();updateSunwardFlight(.01)");
 assert.ok(run("s.squadron.skipRecall&&!greyfinCameraActive()&&s.phase==='recall'"));
});

test('cruiser lock and running lamps remain inside the relief hull envelope',()=>{
 const {run}=game();
 run(`const hull=Models.ship(35),portLights=hull.runningLights.filter(light=>light.pos[2]>1);
 const vertices=Array.from({length:hull.p.length/3},(_,i)=>hull.p.slice(i*3,i*3+3));`);
 assert.ok(run("hull.n.every(Number.isFinite)&&vertices.every(v=>V.len(v)*18<=43)"));
 assert.equal(run("portLights.length"),2);
 assert.ok(run("portLights.every(light=>vertices.some(v=>dist(v,light.pos)<.025))"));
 assert.ok(run("vertices.some(v=>v[2]>2.03&&Math.abs(v[0])<.14)"));
});

test('broadcast cuts switch the cockpit panels on the rendering frame without waiting for the HUD timer',()=>{
 const {run}=game();
 run(`let camera='',ticks=0;const cuts=[];
 flightBroadcastName=()=>camera;
 ui.dataset.broadcast='false';
 updateHUD=()=>{ticks++;ui.dataset.broadcast=String(!!camera)};
 flightCamera=()=>renderer.cam;renderWorld=(_,exterior)=>cuts.push(ui.dataset.broadcast===String(exterior));
 resizeOverlay=()=>{};overlayFlight=()=>{};
 renderFlightFrame(0);camera='Greyfin';renderFlightFrame(.01);renderFlightFrame(.01);camera='';renderFlightFrame(.01)`);
 assert.equal(run('ticks'),2);
 assert.ok(run('cuts.length===4&&cuts.every(Boolean)'));
});

test('Greyfin’s four open drives share the same wear pattern across the passage and have unobstructed jet origins',()=>{
 const {run}=game();
 run(`const hull=Models.ship(35),drives=hull.exhaust;
 const cruiser=name=>({model:35,name,mission:true,rescueCapital:true});
 const before=npcHullFinish(cruiser('CNS Greyfin'));
 p.system='Alaska';
 const after=npcHullFinish(cruiser('CNS Greyfin')),sister=npcHullFinish(cruiser('CNS Downriver'));`);
 assert.ok(run('drives.length===4&&hull.surfaceTexture==="art/material-hull.webp"'));
 assert.ok(run('drives.every((seat,i)=>!i||seat.x-drives[i-1].x>seat.r*3)'));
 assert.ok(run(`drives.every(({x,y,z})=>{
  const hit=meshContact(hull,[x,y,z],[0,0,1]);
  return hit?.distance>.02&&hit.distance<.03&&!meshContact(hull,[x,y,z],[0,0,-1]);
 })`));
 assert.ok(run("before.join()===after.join()&&before.join()!==sister.join()"));
});
