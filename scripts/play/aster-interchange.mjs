// Place a loaded file on the first gate approach, then fly the normal
// formation control through both lanes. Every review save comes from play.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {game} from './seed-chapter.mjs';

export function interchange(south,folder,hz=30){
 const {run}=game(),tick=code=>run(code,120000);
 tick(`Math.random=seeded('cedar sightline');
  mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
  arrive('Kepler');spawnClock=1e6;
  const south=${south},dt=1/${hz},entry=asterLaneEnd(south,true),exit=asterLaneEnd(south,false);
  p.asterTraffic={wait:1e6,northWait:1e6,portWait:1e6,next:12};
  const axis=V.unit(V.sub(exit.pos,entry.pos)),yaw=Math.atan2(axis[0],axis[2]);
  const frame=V.basis(yaw,0);
  for(const [slot,role] of ['transport','transport','escort','wing'].entries()){
   const start=V.sub(entry.pos,V.mul(axis,1100+200*slot));
   const e=createAsterTrader(3,role,slot,11,true,!south,start);
   Object.assign(e,{asterLeg:'gate-entry',asterGate:south?'Colorado':'Shikoku',yaw,pitch:0,roll:0,vel:V.mul(axis,90)});
  }
  const file=()=>world.filter(e=>e.asterGroup===11&&!e.dead),lead=()=>file()[0];
  flight.pos=mountToWorld(asterPlayerSeat(lead()),lead().pos,frame,1);
  Object.assign(flight,{vel:lead().vel.slice(),direction:frame,speed:90,yaw,pitch:0,roll:0,throttle:0,controlBank:0});
  focusId=lead().id;scanShip(lead());keyFlight('F4',{});
  const identity=lead().hullBirth;
  let hits=0,elapsed=0;
  const contacts=[],share=shareTrafficImpulse;
  shareTrafficImpulse=(a,b,...rest)=>{
   if(a.asterGroup===11||b.asterGroup===11)contacts.push([elapsed,a.name,b.name]);
   return share(a,b,...rest);
  };
  const hit=resolveHullImpact;
  resolveHullImpact=(...args)=>{hits++;return hit(...args)};
  function until(condition){
   while(mode==='flight'&&p.system==='Kepler'&&elapsed<125&&!condition()){
    updateFlight(dt);elapsed+=dt;
   }
   return !!condition();
  }
  const trace=()=>JSON.stringify([p.system,flight.pos,flight.vel,flight.cruise,flight.charge,
   !!transit?.formation,lead()?.hullBirth,file().map(e=>[e.name,e.pos,e.vel,e.cruiseCharge,e.npcLane?.age])]);`);
 function checkpoint(name,condition){
  assert.ok(tick('until(()=>'+condition+')'),name+' '+tick("elapsed"));
  assert.ok(tick("lead().hullBirth===identity&&(transit?.formation||flight.auto)===lead().id"));
  const before=tick('trace()'),save=tick("save();localStorage.getItem(slotKey(p.slot))");
  tick("startPilot('free')");
  assert.equal(tick('trace()'),before,name+' after Continue');
  if(folder){
   const path=join(folder,(south?'from-south':'from-north')+'-'+name+'.json');
   writeFileSync(path,JSON.stringify({format:'rook-meridian-pilot-3',pilot:JSON.parse(save)})+'\n',{flag:'wx'});
  }
 }
 checkpoint('exit','transit?.formation&&transit.duration-transit.age<2');
 checkpoint('charge',"lead()?.asterLeg==='cross'&&flight.charge>0&&flight.charge<1");
 checkpoint('join',"lead()?.asterLeg==='cross'&&dist(lead().pos,asterLaneEnd(!south,false).pos)<165");
 checkpoint('second','transit?.formation&&transit.age>1');
 assert.ok(tick("until(()=>p.system!=='Kepler')"));
 assert.equal(tick("p.system"),south?'Shikoku':'Colorado');
 assert.equal(tick('hits'),0);
 assert.equal(tick('contacts.length'),0,tick('JSON.stringify(contacts.slice(0,3))'));
 return tick('elapsed');
}
// Put the pilot alongside a running file, with another train approaching
// the interchange from the other direction. Exercise F4, then reload the
// actual review save before flying the rest of the way to the next system.
export function opposingInterchange(south,folder,hz=30,scenario='matched'){
 assert.ok(['matched','divert','miss'].includes(scenario));
 const late=scenario!=='matched',miss=scenario==='miss',checkpoint=late?4:2;
 const {run}=game();
 run(`Math.random=seeded('cedar sightline');
  mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
  arrive('Kepler');spawnClock=1e6;
  const dt=1/${hz},state=p.asterTraffic={wait:1e6,northWait:1e6,portWait:1e6,next:11};
  function fromGate(south,pick){
   const entry=asterLaneEnd(south,true),exit=asterLaneEnd(south,false);
   const rng=Math.random;let rolls=[pick,.85,south?.9:.1,.1,.9];Math.random=()=>rolls.shift()??.4;
   const out=V.unit(V.sub(exit.pos,entry.pos));
   spawnAsterTrade(state,6,south,false,V.sub(exit.pos,V.mul(out,5600)));Math.random=rng;
  }
  fromGate(${south},.71);fromGate(${!south},.33);
  const train=world.find(e=>e.asterGroup===11),frame=V.basis(train.yaw,train.pitch,train.roll);
  flight.pos=mountToWorld(asterPlayerSeat(train),train.pos,frame,1);
  Object.assign(flight,{vel:train.vel.slice(),direction:frame,speed:V.len(train.vel),yaw:train.yaw,pitch:train.pitch,roll:0,throttle:0,controlBank:0});
  if(${late}){
   flight.pos=mountToWorld([56,70,-68],train.pos,frame,1);
   flight.vel=V.mul(frame[2],75);flight.speed=75;
   damageLane(asterLaneEnd(${miss?!south:south},false),200);
  }
  focusId=train.id;scanShip(train);keyFlight('F4',{});
  const coupled=!!transit;
  let hits=0;const hit=resolveHullImpact,share=shareTrafficImpulse;
  resolveHullImpact=(...args)=>{hits++;return hit(...args)};
  shareTrafficImpulse=(a,b,...args)=>{
   if([11,12].includes(a.asterGroup)||[11,12].includes(b.asterGroup))hits++;
   return share(a,b,...args);
  };
  const leaderBirth=train.hullBirth;
  for(let i=0;i<${hz*checkpoint};i++)updateFlight(dt);`,120000);
 assert.equal(run('coupled'),!late);
 assert.ok(run("world.filter(e=>[11,12].includes(e.asterGroup)&&!e.dead).length===8"));
 if(miss)assert.ok(run("!transit&&!flight.auto&&!flight.throttle&&flight.speed<1"));
 else if(late)assert.ok(run("!transit&&flight.auto===train.id&&!train.npcLane"));
 else assert.ok(run('transit?.formation===train.id'));
 const save=run("save();localStorage.getItem(slotKey(p.slot))");
 const file=miss?'missed':late?south?'divert-north':'divert-south':south?'below':'above';
 if(folder)writeFileSync(join(folder,file+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot:JSON.parse(save)})+'\n',{flag:'wx'});
 run("startPilot('free')");
 if(late)assert.ok(run(`laneOffline(asterLaneEnd(${miss?!south:south},false))`));
 if(late&&!miss)assert.match(run("asterFormationOrders()?.[0]||''"),/^Lane offline · 26 s to repair$/);
 if(miss)assert.ok(run('!transit&&!flight.auto&&!flight.throttle'));
 else assert.ok(run("getE(transit?.formation??flight.auto).hullBirth===leaderBirth"));
 run(`let elapsed=${checkpoint},otherLane=false,held=false,queueSave;
  while(mode==='flight'&&p.system==='Kepler'&&elapsed<125){
   updateFlight(dt);elapsed+=dt;
   if(!held&&p.asterCrossing?.ships.length&&flight.autoMode==='formation'&&asterQueueGate(getE(flight.auto))){
    held=true;
    const before=JSON.stringify([asterFormationOrders(),getE(flight.auto).hullBirth,flight.pos,flight.vel]);
    if(!flightDriveStatus().includes('GATE QUEUE'))throw Error('Missing gate clearance status');
    save();queueSave=localStorage.getItem(slotKey(p.slot));startPilot('free');
    if(before!==JSON.stringify([asterFormationOrders(),getE(flight.auto)?.hullBirth,flight.pos,flight.vel]))
     throw Error('Gate queue lost on Continue');
   }
   if(transit?.formation&&getE(transit.formation)?.hullBirth===leaderBirth&&
     getE(transit.formation)?.asterLeg==='${south?'north':'south'}')otherLane=true;
  }`,120000);
 assert.equal(run('hits'),0);
 if(miss){
  assert.ok(run("p.system==='Kepler'&&mode==='flight'&&!transit&&!flight.auto&&!otherLane&&flight.speed<1"));
  assert.ok(run("!world.some(e=>e.hullBirth===leaderBirth&&!e.dead)"));
 }else{
  assert.equal(run('p.system'),south?'Shikoku':'Colorado');
  assert.ok(run('otherLane&&held'));
  if(folder&&late)writeFileSync(join(folder,south?'queue-north.json':'queue-south.json'),
   JSON.stringify({format:'rook-meridian-pilot-3',pilot:JSON.parse(run('queueSave'))})+'\n',{flag:'wx'});
 }
 return run('elapsed');
}

// After the freighter leaves sensor range the only lead is its signed
// departure. Use the Pilot log and the two real chart actions to catch up.
export function recoverInterchange(folder){
 const {run}=game(),tick=code=>run(code,120000);
 const record=JSON.parse(readFileSync(join(folder,'missed.json'),'utf8')).pilot;
 tick(`mountViewer=renderPortVista=()=>{};
  localStorage.setItem(slotKey('free'),${JSON.stringify(JSON.stringify(record))});startPilot('free');
  const first=world.find(e=>e.asterGroup===11&&e.asterSlot===0),mark=first.hullBirth;
  const gate=()=>laneRoutePort('gate:Shikoku');
  let elapsed=0,hits=0;
  const hit=resolveHullImpact;
  resolveHullImpact=(...args)=>{hits++;return hit(...args)};
  function flyUntil(condition,limit){
   while(mode==='flight'&&!condition()&&elapsed<limit){
    gameClock+=1/30;updateFlight(1/30);elapsed+=1/30;
   }
   return !!condition();
  }`);
 assert.ok(tick("flyUntil(()=>asterFreightFixes().has(gate().id),165)"));
 assert.ok(tick("p.asterDispatches.some(d=>d.ship.hullBirth===mark)&&!flight.auto"));
 const pilot=JSON.parse(tick("save();localStorage.getItem(slotKey('free'))"));
 writeFileSync(join(folder,'catch-up.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot})+'\n',{flag:'wx'});
 tick("startPilot('free')");
 function follow(destination,order){
  const id=tick(destination+'.id');
  tick("openPage('log')");
  assert.ok(tick(`ui.innerHTML.includes('freightfix:${id}')`));
  tick(`doAction('freightfix:${id}')`);
  assert.ok(tick(`page==='map'&&chart.selected===${id}&&ui.innerHTML.includes('${order}:${id}')`));
  tick(`doAction('${order}:${id}')`);
 }
 follow('gate()','lanedock');
 assert.ok(tick("flyUntil(()=>p.system==='Shikoku',380)"));
 assert.ok(tick("world.some(q=>q.hullBirth===mark&&q.deliveryPort==='Deshima Station'&&!q.dead)"));
 follow("laneRoutePort('Deshima Station')",'localcourse');
 assert.ok(tick("flyUntil(()=>p.asterWaybills?.some(q=>q.carrier===first.name),480)"));
 assert.equal(tick('hits'),0);
 assert.equal(tick('p.asterReceipt.port'),'Deshima Station');
 return tick('elapsed');
}

// Seed two loaded freighters and their escorts, then watch from the concourse.
export function freightWindow(folder){
 const {run}=game();
 run(`mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
 Math.random=seeded('tug');
 arrive('Kepler');const port=laneRoutePort('Ames Research Station');
 flight.pos=V.add(asterNorthCenter,[80,0,0]);const state=p.asterTraffic={wait:1e6,northWait:1e6,portWait:1e6,next:11};
 const rng=Math.random;let rolls=[.71,.85,.1,.1,.9];Math.random=()=>rolls.shift()??.4;
 spawnAsterTrade(state,6,false);Math.random=rng;
 const ships=world.filter(e=>e.asterTrade);
 for(const e of ships)e.asterDestination='freeport';
 dockAt(port);doAction('dock:concourse');
 for(let i=0;i<30*35;i++)updatePortVista(1/30,true);
 save();`);
 assert.equal(run("ships.map(e=>e.asterVisit?.slot).join('')"),'EFAC');
 const pilot=run("JSON.parse(localStorage.getItem(slotKey(p.slot)))");
 writeFileSync(join(folder,'gallery.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot})+'\n',{flag:'wx'});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const folder=process.argv[2];
 assert.ok(folder,'Supply an empty local review directory');
 mkdirSync(folder,{recursive:true});
 freightWindow(folder);
 for(const south of [true,false]){
  console.log(south?'Below':'Above',opposingInterchange(south,folder).toFixed(2)+' s');
  console.log(south?'North diversion':'South diversion',opposingInterchange(south,folder,30,'divert').toFixed(2)+' s');
 }
 console.log('Missed convoy',opposingInterchange(true,folder,30,'miss').toFixed(2)+' s');
 console.log('Meet the missed load',recoverInterchange(folder).toFixed(2)+' s');
 for(const south of [true,false])console.log(south?'From south':'From north',interchange(south,folder).toFixed(2)+' s');
}
