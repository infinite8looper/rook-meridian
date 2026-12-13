import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('plasma launch stays in the cockpit unless the pilot selects the live carrier feed',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Beta',port:null,mission:{
  source:'story',index:11,step:1,n:0,system:'Omicron Beta',lairRevision:1,lairChart:1}});
  spawnLocal();enterFlight();renderer.canvas.width=1600;renderer.canvas.height=900;
  const state=()=>lairState().plasmaWatch,poseAt=t=>{state().clock=t;return carrierDropCamera()};
  const opening=poseAt(.001),middle=poseAt(17),ending=poseAt(36.875),hold=poseAt(40);
  const normal=!carrierDropCameraActive()&&!flightBroadcastName()&&consoleMarkup('Ship').includes('Night Ferry camera');
  consoleCommand('launchFeed');const activeAt40=carrierDropCameraActive();
  leaveFlightBroadcast();const released=!flightBroadcastName()&&!flight.broadcastReturn;
  save();startPilot('classic');const resumed=carrierDropCamera(),original=lairState().carrierPos||cellDrop();
  const staysOff=!carrierDropCameraActive();consoleCommand('launchFeed');
  const offset=V.sub(ending.eye,original);
  const near=(a,b)=>dist(a,b)<.002;
  const stopped=()=>!carrierDropCameraActive();poseAt(42.187);const timedOut=stopped();
  poseAt(29);state().heard.push('flank');const returned=stopped();
  state().heard.pop();const liveAgain=carrierDropCameraActive();leaveFlightBroadcast();`);
 assert.ok(run('near(offset,[-502.746034,-222.283508,189.850722])'));
 assert.ok(run('near(ending.basis[1],[-.369282,.897557,.240877])&&near(ending.basis[2],[.751765,.440898,-.490366])'));
 assert.ok(run('dist(opening.eye,middle.eye)>180&&dist(middle.eye,ending.eye)>180&&near(ending.eye,hold.eye)&&near(hold.eye,resumed.eye)'));
 assert.ok(run('Math.abs(2*Math.atan(Math.tan(ending.fov/2)*16/9)-70*Math.PI/180)<1e-10'));
 for(const check of ['normal','activeAt40','released','staysOff','timedOut','returned','liveAgain','stopped()'])assert.ok(run(check),check);
});

test('the plasma launch, lair clearing and surrounding space use distinct fog and hull illumination',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Beta',port:null,mission:{
  source:'story',index:11,step:1,n:0,system:'Omicron Beta',lairRevision:1,lairChart:1}});
  spawnLocal();enterFlight();const zone=hazardZones.find(z=>z.plasmaCloud),near=cellDrop(),pocket=zone.pockets[0].pos;
  const t=v=>{lairState().plasmaWatch.clock=v;return environmentAt(near).shelfWeather};
  const mistFlash=t(.2),quiet=t(.65),clearing=environmentAt(pocket),haze=environmentAt(near);
  const wall=plasmaCloudLighting.sample(near,false),shaded=plasmaCloudLighting.sample(near,true),
   exterior=plasmaCloudLighting.sample(V.add(zone.pos,[52000,0,0]));
  const pulse=t(.1),second=t(1.3),lock=haze.shelfWeather.key,bank=shelfProfiles.get(lock);`);
 assert.ok(run("zone.color==='#1e3728'&&haze.voidRadius===125&&passageVisibility(zone,near)===3000&&passageVisibility(zone,pocket)===7000"));
 assert.ok(run('bank.count===30&&bank.radius===150&&bank.band.join()===\'200,250,400\'&&mistFlash.dustCount===75&&mistFlash.drift===.4'));
 assert.ok(run('mistFlash.power>.23&&quiet.power===0&&pulse.background>.12&&second.background>.12&&clearing.shelfWeather.strength===0'));
 assert.ok(run('wall.rays.length===3&&wall.ambient.every((v,i)=>Math.abs(v-[20,40,30][i]/255)<1e-9)&&shaded.ambient.every((v,i)=>Math.abs(v-wall.ambient[i]**2.2)<1e-9)'));
 assert.ok(run('wall.rays.every(ray=>Math.abs(V.len(ray.axis)-1)<1e-7)&&wall.rays[0].axis[1]>.75&&wall.rays[1].rgb[2]>1'));
 assert.ok(run('lairState().plasmaWatch.foldAt=0;t(2.5);plasmaCloudLighting.sample(near,true).rays[1].rgb[2]>2*wall.rays[1].rgb[2]'));
 assert.ok(run('exterior.ambient.every(v=>Math.abs(v-65/255)<1e-9)&&exterior.rays.length===0'));
 assert.ok(run('[mistFlash,quiet].every(s=>shelfScatter(s,near,[0,0,1],400).every(Number.isFinite))'));
});
