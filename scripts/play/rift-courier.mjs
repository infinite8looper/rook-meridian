// Rehearse a courier crossing from just behind a scheduled outbound ship.
// The pilot has friendly standing. Normal patrols, rocks and radiation stay live.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {game} from './seed-chapter.mjs';

export function courierFlight(side){
 assert.ok(['rill','crowfoot'].includes(side));
 const system=side==='rill'?'Omega-7':'Omega-11';
 const {run}=game();
 run(`mountViewer=renderPortVista=renderWorld=overlayFlight=resizeOverlay=()=>{};
 Math.random=seeded('rill');arrive('${system}');p.rep['Red Hessians']=85;
 const route=localPacketRoutes().find(q=>['east','bw04/hessians3'].includes(q.id)),fold=laneRoutePort(route.fold);
 p.walkerTraffic={system:p.system,next:6,wait:{}};
 const axis=gateTravelAxis(fold,V.sub(fold.pos,route.segments.at(-1)[1]),[0,0,1]);
 const origin=V.sub(fold.pos,V.mul(axis,Math.max(85,(fold.scale||20)*2.4)));
 const ship0=walkerPacket(route,5,origin,route.segments.length,true);
 ship0.yaw=Math.atan2(axis[0],axis[2]);ship0.pitch=Math.asin(axis[1]);
 flight.pos=V.sub(origin,V.mul(axis,280));flight.yaw=ship0.yaw;flight.pitch=ship0.pitch;flight.direction=V.basis(flight.yaw,flight.pitch);
 flight.vel=[0,0,0];flight.speed=flight.throttle=0;
 focusId=ship0.id;scanShip(ship0);pilotCommand('wing');
 const identity=e=>JSON.stringify([e.name,scannedVesselId(e),npcHullFinish(e),e.gunLoadout,e.turretLoadout,e.cargo]);
 const registry=identity(ship0),bookKey=JSON.stringify(['vessel',scannedVesselId(ship0)]);
 const bill=()=>p.notebook[bookKey]?.courier?.[0];
 const leader=()=>world.find(e=>e.walkerPacket&&e.name===ship0.name&&!e.dead);
 const reload=()=>{save();doAction('slot:'+p.slot)};
 const dt=.05;let time=0,hits=0;const collision=resolveHullImpact;
 resolveHullImpact=(...args)=>{hits++;return collision(...args)};
 function go(n){for(let i=0;i<n&&mode==='flight';i++){gameClock+=dt;time+=dt;updateFlight(dt)}}`);
 assert.equal(run('flight.autoMode'),'formation');
 assert.ok(run('bill()?.departure'));
 return run;
}

function record(dir,side){
 const run=courierFlight(side);
 mkdirSync(dir,{recursive:true});
 function write(label){
  const pilot=JSON.parse(run('save();localStorage.getItem(slotKey(p.slot))'));
  writeFileSync(join(dir,label+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}),{flag:'wx'});
  console.log(label,run('JSON.stringify([+time.toFixed(2),p.system,flight.autoMode,hits,p.hull,bill()])'));
 }
 write('crossing');
 let receiving=false,formed=false,approach=false;
 for(let i=0;i<600;i++){
  run('go(5)');
  assert.equal(run('mode'),'flight');
  assert.equal(run('hits'),0);
  if(!receiving&&run("transit?.passagePhase==='in'&&transit.age>=1.6")){
   receiving=true;write('receiving');
  }
  if(!receiving||run('!!transit'))continue;
  assert.ok(run('!!leader()'),'Courier lost');
  if(!formed&&run('canScanShip(leader())')){
   assert.ok(run("flight.autoMode==='formation'&&getE(flight.auto)===leader()&&registry===identity(leader())"));
   run('scanShip(leader())');
   assert.ok(run('bill().departure===bill().arrival'));
   formed=true;write('formation');
  }
  if(!approach&&run("leader().npcPort?.phase==='approach'")){
   approach=true;write('approach');
  }
  if(run("leader().npcPort?.phase==='docked'"))break;
 }
 assert.ok(formed&&approach&&run("bill().berthed&&!flight.auto&&leader()?.npcPort?.phase==='docked'"));
 write('unloading');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [dir,side]=process.argv.slice(2);
 assert.ok(dir&&side,'node scripts/play/rift-courier.mjs output-directory rill|crowfoot');
 record(dir,side);
}
