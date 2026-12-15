// Place a loaded file on the first gate approach, then fly the normal
// formation control through both lanes. Every review save comes from play.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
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
export function opposingInterchange(south,folder,hz=30){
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
  focusId=train.id;scanShip(train);keyFlight('F4',{});
  let hits=0;const hit=resolveHullImpact,share=shareTrafficImpulse;
  resolveHullImpact=(...args)=>{hits++;return hit(...args)};
  shareTrafficImpulse=(a,b,...args)=>{
   if([11,12].includes(a.asterGroup)||[11,12].includes(b.asterGroup))hits++;
   return share(a,b,...args);
  };
  const leaderBirth=train.hullBirth;
  for(let i=0;i<${hz*2};i++)updateFlight(dt);`,120000);
 assert.ok(run("transit?.formation===train.id&&world.filter(e=>[11,12].includes(e.asterGroup)&&!e.dead).length===8"));
 const save=run("save();localStorage.getItem(slotKey(p.slot))");
 if(folder)writeFileSync(join(folder,south?'below.json':'above.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot:JSON.parse(save)})+'\n',{flag:'wx'});
 run("startPilot('free')");
 assert.ok(run("getE(transit.formation).hullBirth===leaderBirth"));
 run(`let elapsed=2,otherLane=false;
  while(mode==='flight'&&p.system==='Kepler'&&elapsed<125){
   updateFlight(dt);elapsed+=dt;
   if(transit?.formation&&getE(transit.formation)?.hullBirth===leaderBirth&&
     getE(transit.formation)?.asterLeg==='${south?'north':'south'}')otherLane=true;
  }`,120000);
 assert.equal(run('p.system'),south?'Shikoku':'Colorado');
 assert.ok(run('otherLane'));assert.equal(run('hits'),0);
 return run('elapsed');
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
 for(const south of [true,false])console.log(south?'Below':'Above',opposingInterchange(south,folder).toFixed(2)+' s');
 for(const south of [true,false])console.log(south?'From south':'From north',interchange(south,folder).toFixed(2)+' s');
}
