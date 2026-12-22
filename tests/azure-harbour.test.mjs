import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

function approach(){
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{system:'Kyushu',port:null,chapter:6,
  mission:{source:'story',step:10,index:6,n:0,system:'Kyushu',krellRevision:3}});
 spawnLocal(false,{e:{kind:'hole'},previous:'Tau-23',axis:[0,0,1]});enterFlight();
 const leg=()=>p.mission.expeditionState,coast=()=>leg().azureFlight;
 leg().route=2;leg().age=100;
 Object.assign(coast(),{course:true,outer:true,tides:true,heard:['azureArrival','azureWake','coast']});
 flight.pos=V.add(chartOrigin(krellPort()),[0,500,800]);
 selectExpedition();radio=null;`);
 return run;
}
test('the ferry view waits until the ride and prior dialogue end, and can be skipped without skipping Kade',()=>{
 const run=approach();
 run('transit={lane:true};updateAzureFlight(leg());transit=null');
 assert.ok(run('!coast().harbour&&!azureHarbourActive()'));
 run('radio={time:2,priority:2};updateAzureFlight(leg())');
 assert.ok(run('coast().harbour&&!azureHarbourActive()'));
 run('radio=null;updateAzureFlight(leg())');
 assert.equal(run('flightBroadcastName()'),'Kade · Ferry approach');
 run('leg().age+=2;save();resume();updateAzureFlight(leg())');
 assert.ok(run('azureHarbourActive()&&leg().age-coast().coastAt>=2'));
 run("leaveFlightBroadcast('manual')");
 assert.ok(run("!azureHarbourActive()&&radio.flightOrder==='azureHorizon'&&!coast().heard.includes('azureHorizon')"));
});
test('the ring and harbour stay in shot and the camera stays clear of the docking lane',()=>{
 const run=approach();
 run(`updateAzureFlight(leg());
 const port=krellPort(),frame=berthFrame(port),harbour=V.add(port.pos,V.mul(azureSurfaceRay(.57,.62,port.r),port.r));
 function framed(camera,point){
  const v=V.sub(point,camera.eye),z=V.dot(v,camera.basis[2]),h=z*Math.tan(camera.fov/2);
  return z>0&&Math.abs(V.dot(v,camera.basis[0]))<h*1.48&&Math.abs(V.dot(v,camera.basis[1]))<h*.84;
 }
 for(let i=0;i<127;i++){
  leg().age=100+i/20;
  const c=azureHarbourCamera();
  if(!azureHarbourActive()||!framed(c,harbour)||!framed(c,frame.mouth))throw Error('Lost ring or island at '+i);
  if(segmentGap(frame.mouth,frame.exit,c.eye)<frame.bound+25)throw Error('Inside docking lane');
 }`);
 assert.ok(run('leg().age=106.4;!azureHarbourActive()'));
});
test('a ridge stops the fitted hull above sea level but leaves the sea approach open',()=>{
 const run=approach();
 run(`const port=krellPort();
 orbitalTile=(w,h)=>({getContext:()=>({drawImage(){},getImageData(){
  const data=new Uint8Array(w*h*4);
  for(let v=30;v<70;v++)for(let u=75;u<120;u++)data.set([60,120,51,255],4*(v*w+u));
  return {data};
 }})});
 azureTerrainMesh({});
 function descend(u){
  const ray=azureSurfaceRay(u,.5,port.r),at=h=>V.add(port.pos,V.mul(ray,port.r+h));
  const a=at(200),b=at(20);
  return berthPilotContact(port,a,b,180,fittedPilotSweep(a,b));
 }`);
 assert.ok(run('descend(.5)?.distance<110'));
 assert.ok(run('!descend(.2)'));
});
test('autopilot climbs before a grazing course across the ridge, leaving a clear high course alone',()=>{
 const run=approach();
 run(`const harbour=krellPort(),normal=azureSurfaceRay(.5,.5,harbour.r),side=V.unit(V.cross(normal,[0,0,1]));
 world=[harbour];
 function course(height){
  const pass=V.add(harbour.pos,V.mul(normal,harbour.r+height));
  const goal=V.add(pass,V.mul(side,2600));
  flight.pos=V.sub(pass,V.mul(side,2600));flight.speed=100;
  return !!autopilotObstacle({kind:'waypoint',pos:goal},flight,goal);
 }`);
 assert.ok(run('course(53)&&flight.orbitalDetour'));
 assert.ok(run('!course(230)&&!flight.orbitalDetour'));
});
