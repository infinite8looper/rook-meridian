// Fly Turnstile with the ordinary log controls. Reload at each handoff.
import assert from 'node:assert/strict';
import {game} from './seed-chapter.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

export function millRun(folder,hz=20,outage=false,part="reader"){
 const {run}=game(),tick=s=>run(s,180000);
 tick(`Math.random=seeded("Reach launch");
  mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
  arrive('Cambridge');
  const mine=()=>laneRoutePort(millService.site.name),yard=()=>laneRoutePort(millService.receiver);
  const ferry=millCarrier;
  const dt=1/${hz};
  let elapsed=0,hits=0,gap=Infinity;
  const share=shareTrafficImpulse,hit=resolveHullImpact;
  shareTrafficImpulse=(a,b,...args)=>{if([a,b].includes(ferry()))hits++;return share(a,b,...args)};
  resolveHullImpact=(...args)=>{hits++;return hit(...args)};
  const status=()=>JSON.stringify([mode,p.port,flight.auto!=null?flight.autoMode:null,flight.autoMode==='formation'&&!transit?pilotDriveRecord():null,
   ferry()?.hullBirth,ferry()?.pos,ferry()?.vel,ferry()?.npcPort?.phase,ferry()?.cedarHaul,ferry()?.cargo,
   ferry()?.npcLane?.age,transit?.age,!!transit?.formation,!!ferry()?.scanReport,p.millSlip,p.asterWaybills?.length]);
  function fly(until,limit=130){
   const stop=elapsed+limit;
   while(!until()&&elapsed<stop){
    gameClock+=dt;elapsed+=dt;
    if(mode==='station')updatePortDeparture(dt);
    else if(mode==='approach')approachFrame(dt);
    else if(mode==='flight')updateFlight(dt);
    else throw Error(status());
    const e=ferry();
    if(!e)throw Error('Lost freighter '+status());
    if(mode==='flight'&&!e.docked)gap=Math.min(gap,dist(e.pos,flight.pos)-e.r);
   }
   return !!until();
  }
  dockAt(mine());`);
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
 function board(item,code){
  reach("mode==='flight'&&!ferry().npcPort&&canScanShip(ferry())");
  record(code);
  tick("doAction('log')");
  assert.ok(tick("ui.innerHTML.includes('campusscan:'+ferry().id)"));
  tick("doAction('campusscan:'+ferry().id)");
  if(code==='ore'){
   assert.ok(tick("ui.innerHTML.includes('mill:press')&&ui.innerHTML.includes('mill:reader')"));
   tick(`doAction('mill:${part}');doAction('mill:reader')`);
   assert.equal(tick('p.millSlip.part'),part);
  }else{
   assert.ok(tick('ferry().cargo[millParts[p.millSlip.part]]===1&&ferry().cargo[millService.supply]===8'));
  }
  tick("doAction('contactwing:'+ferry().id)");
  assert.ok(tick(`ferry().scanReport.cargo['${item}']&&flight.auto===ferry().id`));
  reach('transit?.formation===ferry().id&&transit.age>5');
  record(code+'-ride');
  if(outage&&code==='ore'){
   tick('damageLane(getE(millLine().gridRings[4]),180)');
   reach('!transit&&!ferry().npcLane');
   assert.ok(tick('laneOffline(millLine())&&!flight.auto'));
   record('outage');
   assert.ok(tick('laneOffline(millLine())'));
   tick("doAction('contactwing:'+ferry().id)");
   reach('transit?.formation===ferry().id');
   assert.ok(tick('getE(ferry().npcLane.entry).throughRelay'));
   record('rejoin');
  }
  reach("ferry().npcPort?.phase==='approach'&&ferry().npcPort.age>1");
  record(code+'-arrival');
  reach("ferry().npcPort?.phase==='docked'");
  assert.ok(tick("!flight.auto&&p.asterWaybills[0].carrier===ferry().name"));
 }
 record('desk');
 assert.ok(tick("ui.innerHTML.includes('Turnstile')"));
 tick("doAction('launch')");
 board('Beryllium','ore');
 record('transfer');
 board('Mining Machinery','tools');
 assert.ok(tick("p.asterWaybills.length===2&&p.asterWaybills.every(b=>b.hullBirth===ferry().hullBirth)"));
 assert.ok(tick('p.millSlip.received'));
 tick("doAction('contactdock:'+mine().id)");
 reach("mode==='station'&&p.port===mine().name");
 record('receipt');
 assert.ok(tick("ui.innerHTML.includes('mill:receipt')"));
 const credits=tick('p.credits');
 tick("doAction('mill:receipt');doAction('mill:receipt')");
 assert.equal(tick('p.credits'),credits+2400);
 assert.ok(tick('p.millSlip.paid'));
 assert.equal(tick('hits'),0);
 return JSON.parse(tick('JSON.stringify({gap,elapsed,hull:p.hull})'));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const folder=process.argv[2];assert.ok(folder,'Supply a fresh pilot directory');
 mkdirSync(folder,{recursive:true});console.log(millRun(folder,20,true));
}
