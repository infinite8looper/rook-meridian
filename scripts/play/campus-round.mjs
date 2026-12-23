// Fly both cargo legs with the ordinary Pilot log and clearance actions.
import assert from 'node:assert/strict';
import {game} from './seed-chapter.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

export function campusRound(folder,hz=30){
 const {run}=game(),tick=s=>run(s,120000);
 // The arrival time and attack bearing use the registry, independently
 // of Math.random. Keep the intercept that crossed Second Sight's bow
 // on the slower window pass reproducible on every run.
 tick(`Math.random=seeded("Scholars Reach");p.hullRegistry=1700000000005;
  mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
  arrive('Cambridge');
  const lab=()=>laneRoutePort('Cambridge Research Station'),uni=()=>laneRoutePort('Cambridge');
  const ferry=()=>world.find(e=>e.cedarHaul?.campus&&!e.dead);
  const dt=1/${hz};
  let elapsed=0,hits=0,gap=Infinity;
  const share=shareTrafficImpulse,hit=resolveHullImpact;
  shareTrafficImpulse=(a,b,...args)=>{if(a.saffronPatrol||b.saffronPatrol)hits++;return share(a,b,...args)};
  resolveHullImpact=(...args)=>{hits++;return hit(...args)};
  const status=()=>JSON.stringify([mode,p.port,flight.auto!=null?flight.autoMode:null,flight.autoMode==='formation'?pilotDriveRecord():null,ferry()?.hullBirth,ferry()?.pos,ferry()?.vel,
    ferry()?.npcPort?.phase,ferry()?.cedarHaul,ferry()?.cargo,p.campusLights,p.asterWaybills?.length]);
  function fly(until,limit=130){
   const stop=elapsed+limit;
   while(!until()&&elapsed<stop){
    gameClock+=dt;elapsed+=dt;
    if(mode==='station')updatePortDeparture(dt);
    else if(mode==='approach')approachFrame(dt);
    else if(mode==='flight')updateFlight(dt);
    else throw Error(status());
    const e=ferry();
    if(!e)throw Error('Lost shuttle '+status());
    if(mode==='flight'&&!e.docked)gap=Math.min(gap,dist(e.pos,flight.pos)-e.r);
   }
   return !!until();
  }
  dockAt(lab());`);
 function record(name){
  const before=tick('status()'),save=tick('save();localStorage.getItem(slotKey(p.slot))');
  if(folder)writeFileSync(join(folder,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot:JSON.parse(save)})+'\n',{flag:'wx'});
  tick("startPilot('free')");
  assert.equal(tick('status()'),before,name);
  if(folder)console.log(name,tick('elapsed.toFixed(2)'));
  return save;
 }
 function reach(until){
  assert.ok(tick('fly(()=>'+until+')'),until+' '+tick('status()'));
 }
 function joinFerry(item,code){
  reach("mode==='flight'&&!ferry().npcPort&&canScanShip(ferry())");
  record(code);
  tick("doAction('log')");
  assert.ok(tick("ui.innerHTML.includes('campusscan:'+ferry().id)"));
  tick("doAction('campusscan:'+ferry().id);doAction('contactwing:'+ferry().id)");
  assert.ok(tick(`ferry().scanReport.cargo.${item}&&flight.auto===ferry().id`));
  reach('ferry().cruise');record(code+'-ride');
  reach("ferry().npcPort?.phase==='approach'&&ferry().npcPort.age>1");
  record(code+'-arrival');
  reach("ferry().npcPort?.phase==='docked'");
  assert.ok(tick("!flight.auto&&p.asterWaybills[0].carrier===ferry().name"));
 }
 record('desk');
 assert.ok(tick("ui.innerHTML.includes('Twelve moons')"));
 tick("doAction('launch')");
 joinFerry('Pharmaceuticals','medicine');
 record('porter');
 joinFerry('Optronics','glass');
 assert.ok(tick("p.campusLights.ready&&Object.values(p.notebook).some(q=>q.campusShift&&q.waybills.length===2)"));
 tick("doAction('contactdock:'+lab().id)");
 reach("mode==='station'&&p.port===lab().name");
 const choice=record('choice');
 assert.ok(tick("ui.innerHTML.includes('campus:lights')&&ui.innerHTML.includes('campus:window')"));
 const credits=tick('p.credits');
 for(const key of ['lights','window']){
  tick("localStorage.setItem(slotKey('free'),"+JSON.stringify(choice)+");startPilot('free')");
  tick(`doAction('campus:${key}');doAction('campus:lights')`);
  assert.equal(tick('p.credits'),credits+1800);
  assert.equal(tick('p.campusLights.choice'),key);
  tick("doAction('launch')");
  reach("mode==='flight'&&ferry().cedarHaul."+ (key==='lights'?'signal':'window')+"&&!ferry().npcPort");
  tick("doAction('contactwing:'+ferry().id)");
  assert.ok(tick('flight.auto===ferry().id&&!p.campusLights.flown'));
  record(key);
  if(key==='window'){
   reach('ferry().cedarHaul.entered');
   assert.ok(tick('!ferry().cruise&&dist(ferry().pos,[-6280,125,40060])<130&&!p.campusLights.flown'));
  }
  reach('p.campusLights.flown');
  assert.equal(tick('p.credits'),credits+1800);
 }
 assert.equal(tick('hits'),0);
 return tick('gap');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const folder=process.argv[2];assert.ok(folder,'Supply a fresh pilot directory');
 mkdirSync(folder,{recursive:true});console.log('Minimum clearance',campusRound(folder));
}
