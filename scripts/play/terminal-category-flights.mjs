// Four actual signed local postings on a compiled build. Long-range transit and
// close gun/sensor bearings are staged. F2 flies each final approach, and all
// firing, scanning, tractor work, Continue and payment use the normal game.
import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {startServer,startChrome,Tab} from '../menu-walk/browser.mjs';
import {giveShip} from './staging.mjs';

const {values}=parseArgs({options:{build:{type:'string',default:'dist'},out:{type:'string',default:'dist/review/terminal-category-flights'},only:{type:'string'}}});
const version=(await readFile(path.join(values.build,'index.html'),'utf8')).match(/rook-meridian\.js\?v=([a-f0-9]+)/)?.[1];
assert.ok(version,'Build the game with node scripts/build.mjs --output <empty directory> first');
await mkdir(values.out,{recursive:true});
const server=await startServer(path.resolve(values.build),29670);
const chrome=await startChrome(29671,process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');

// Called before and after a real page reload. No target receives synthetic
// damage. For the crossfire case we arrange a real hostile gun line near the
// backup pilot. Their fitted guns, collision, opponents and hulls remain live.
function installHelm(){
 const aim=(point)=>{
  const dir=V.unit(V.sub(point,flight.pos));
  flight.yaw=Math.atan2(dir[0],dir[2]);flight.pitch=Math.asin(dir[1]);flight.roll=flight.controlBank=0;
  flight.direction=V.basis(flight.yaw,flight.pitch);flight.cam=null;
  mouse.inside=false;renderer.cam=flightCamera(.02);
 };
 const near=(e,range)=>{
  manualFlight();flight.pos=V.add(e.pos,[0,0,-range]);flight.vel=[0,0,0];flight.speed=flight.throttle=0;
  flight.cruise=false;flight.charge=0;focusId=e.id;aim(e.pos);
 };
 window.postFlight={near,aim,step(secs){for(let i=0;i<Math.round(secs*60)&&mode==='flight';i++)updateFlight(1/60)},
  snapshot(){return {mode,system:p.system,port:p.port,credits:p.credits,kills:p.kills,contracts:p.contracts,phase:p.mission?.warrant?.phase||p.mission?.disposal?.phase||p.mission?.recovery?.phase||null,active:!!p.mission,hull:p.hull}},
  view(){renderFlightFrame(.016);updateHUD()},
  engage(e){
   let frames=0;const health=e.health,shield=e.shield||0,name=e.name,focus=e.id;
   while(!e.dead&&mode==='flight'&&frames<3600){
    flight.throttle=dist(e.pos,flight.pos)>320?.85:0;
    if(frames%3===0)aim(aimSolution(e,U.guns[p.mounts[0]].projectileSpeed||600,flight.pos,!!U.guns[p.mounts[0]].beam)||e.pos);
    updateFlight(1/60);frames++;
   }
   return {name,focus,health,shield,dead:!!e.dead,remaining:e.health,finalShield:e.shield,seconds:frames/60,creditedShipKill:e.kind==='enemy'?playerEarnedPhantomLoot(e):null,mode};
  }
 };
}
function crossfire(){
 const wing=world.filter(e=>e.terminalSupportSlot!=null&&!e.dead),victim=wing[1];
 const attackers=world.filter(e=>e.bountySlot!=null&&!e.dead);
 const attacker=attackers.sort((a,b)=>U.guns[b.gunIndex].damage-U.guns[a.gunIndex].damage)[0];
 const hp=victim.health,shield=victim.shield,dt=1/60,incoming=[];
 let rounds=0,ticks=0;
 // Two generated ships are held on a gun line. All mounts slew and fire under
 // their own clocks. Change the bearing every ten seconds for a fresh pass.
 victim.vel=[0,0,0];attacker.vel=[0,0,0];attacker.roll=0;
 while(!victim.dead&&ticks++<36000){
  if(ticks%600===1){
   attacker.yaw=(ticks-1)/600*Math.PI/4;
   attacker.pitch=Math.sin(attacker.yaw)*.48;
   attacker.pos=V.add(victim.pos,V.mul(V.basis(attacker.yaw,attacker.pitch)[2],-110));
  }
  advanceNpcWeapons(attacker,dt);attacker.fire-=dt;
  const first=bolts.length;
  updateNpcEquipment(attacker,V.unit(V.sub(victim.pos,attacker.pos)),dt,victim);
  fireCombatSalvo(attacker,victim.pos,victim,dt);
  for(const shot of bolts.slice(first)){incoming.push(shot);rounds++}
  for(let i=incoming.length-1;i>=0;i--){
   const shot=incoming[i];updateProjectile(shot,dt);
   if(shot.age>=shot.ttl)incoming.splice(i,1);
  }
 }
 return {lost:victim.terminalSupportSlot,alive:wing[0].terminalSupportSlot,pilot:victim.name,enemy:attacker.name,
  rounds,seconds:ticks*dt,hp,shield,finalHull:victim.health,finalShield:victim.shield,gun:U.guns[attacker.gunIndex].name,dead:!!victim.dead};
}
async function flight(type){
 const t=await Tab.open(chrome.endpoint,90000),ev=code=>t.evaluate(code,90000);
 const result={category:type,version,staging:'Representative Manhattan pilot; travel to 2.55 km of markers, gun/scan bearings, attacker and casualty held for crossfire. Normal F2, J, O/P, Shift+B, flight clock and independent slot Continue.'};
 try{
  await t.send('Runtime.enable');await t.send('Page.enable');
  await t.send('Emulation.setDeviceMetricsOverride',{width:1150,height:800,mobile:false,deviceScaleFactor:1});
  await t.send('Page.addScriptToEvaluateOnNewDocument',{source:"window.requestAnimationFrame=((native)=>f=>f.name==='gameLoop'?0:native(f))(requestAnimationFrame);addEventListener('blur',e=>e.stopImmediatePropagation(),true)"});
  await t.send('Page.navigate',{url:server.url});await t.waitFor("typeof renderer!=='undefined'&&mode==='home'");
  await t.call(installHelm);
  const click=async action=>{
   const pos=await t.call(action=>{const el=document.querySelector('[data-action="'+action+'"]');if(!el||el.disabled)throw Error(action);el.scrollIntoView({block:'center'});const b=el.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]},action);
   await t.clickAt(...pos);await t.frames(1);
  };
  const photo=async name=>{await ev('postFlight.view()');await t.screenshot(path.join(values.out,type+'-'+name+'.png'),writeFile)};
  const resume=async()=>{
   await t.key('Escape');await click('home');await t.send('Page.reload');await t.waitFor("typeof renderer!=='undefined'&&mode==='home'");
   await click('campaigns');await click('slot:classic');await t.call(installHelm);
  };
  const near=async(expr,range)=>ev('postFlight.near('+expr+','+range+');true');
  const fire=async expr=>{
   await near(expr,130);await t.send('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'j',code:'KeyJ',windowsVirtualKeyCode:74});
   let hit;try{hit=await ev('postFlight.engage('+expr+')')}finally{await t.send('Input.dispatchKeyEvent',{type:'keyUp',key:'j',code:'KeyJ',windowsVirtualKeyCode:74})}
   assert.ok(hit.dead,JSON.stringify(hit));return hit;
  };
  const approach=async test=>{
   await near('obj()',2550);await t.key('F2');
   const arrival=await ev('(()=>{const start=flight.pos.slice(),goal=obj().pos.slice();let tick=0;for(;tick<60*70&&!('+test+')&&mode==="flight";tick++)updateFlight(1/60);return {reached:!!('+test+'),seconds:tick/60,travel:dist(start,flight.pos),range:dist(flight.pos,goal),mode}})()');
   assert.ok(arrival.reached&&arrival.travel>100,JSON.stringify(arrival));return arrival;
  };
  await ev("Math.random=seeded('terminal-local-flight');p=newPilot('classic');p.port='Manhattan';spawnLocal();stationPage('concourse');true");
  const loadout=await ev("(()=>{const hull=U.ships.findIndex(h=>h.registry==='Eagle'),guns=U.guns.map((g,i)=>({g,i})).filter(({g})=>!g.turret&&g.tier<=U.ships[hull].weaponClass&&g.beam&&g.range>=1000).sort((a,b)=>b.g.damage*b.g.rate-a.g.damage*a.g.rate);return [hull,guns[0]?.i??0]})()");
  result.fit=await giveShip({stage:(fn,...args)=>t.call(fn,...args)},loadout[0],{gun:loadout[1]});
  await click('dock:dispatch');
  let pick=-1;
  for(let i=0;i<130&&pick<0;i++){
   pick=await t.call(type=>terminalJobs().findIndex(j=>{
    if(j.system!==p.system)return false;
    if(type==='chain')return j.terminalType==='ships'&&j.steps[0].reserve&&j.steps[0].terminalSupport?.arrivals.length===3;
    if(type==='reserve')return j.terminalType==='ships'&&!j.backup&&j.steps[0].reserve&&j.steps[0].wing>=2;
    return j.terminalType===type&&(type!=='ships'||j.backup&&j.steps[0].terminalSupport.count>=2&&j.steps[0].terminalSupport.arrivals[0]<=1);
   }),type);
   if(pick<0)await click('refreshjobs');
  }
  assert.ok(pick>=0,'No local '+type+' posting');await click('readposting:'+pick);
  result.signed=await t.call(i=>{const j=terminalJobs()[i];return {title:j.title,employer:j.employer,enemy:j.targetFaction,zone:j.terminalZone,fee:j.reward,key:j.key,steps:j.steps}},pick);
  await click('takeposting:'+pick);await ev("for(let i=0;i<1000&&(mode==='approach'||flight.sequence);i++)approachFrame(.05);true");
  result.renderer=await ev("renderer.gl?'WebGL':'Canvas'");
  result.start=await ev('postFlight.snapshot()');assert.ok(result.start.active&&result.start.mode==='flight');
  if(type==='leader'){
   await near('obj()',230);await t.key(result.signed.steps[0].variant===0?'KeyP':'KeyO');
   result.arrival=await approach("p.mission.warrant.phase==='inspect'");
   result.serials=[];
   while(await ev("p.mission.warrant.phase==='inspect'")){
    const e="world.find(q=>!q.dead&&q.warrantRole==='wing'&&!p.mission.warrant.scans.includes(q.warrantSlot))";
    await near(e,180);await t.key('KeyO');result.serials.push(await ev('target()?.scanReport?.driveSerial'));
   }
   await photo('identified');result.kill=await fire('obj()');
  }
  if(type==='recover'){
   await near('obj()',300);await t.key('KeyO');result.arrival=await approach("p.mission.recovery.phase==='intercept'");
   result.kill=await fire("world.find(e=>!e.dead&&e.recoveryRole==='carrier')");
   await near('obj()',350);await t.key('KeyB',{shift:true});await ev('postFlight.step(.3)');
   const cargo="(()=>{const e=world.find(e=>!e.dead&&e.recoveryCase===0);return {id:e.criticalId,name:e.name,health:e.health,pos:e.pos,haul:e.tractor.haul,credits:p.credits}})()";
   result.tow=await ev(cargo);await photo('tow');await resume();result.restoredTow=await ev(cargo);
   assert.deepEqual(result.tow,result.restoredTow);await ev('postFlight.step(3)');
  }
  if(type==='destroy'){
   result.relay=await approach("p.mission.disposal.phase==='hold'");
   await near("world.find(e=>e.disposalFix&&!e.dead)",3850);
   await ev('postFlight.step(65)');result.sweep=await ev('p.mission?.disposal?.trace');assert.equal(result.sweep,64);
   result.arrival=await approach("p.mission.disposal.phase==='carrier'");result.carrier=await fire("disposalShip('carrier')");
   const load="(()=>{const e=disposalLoose()[0];return {name:e.name,id:e.criticalId,health:e.health,pos:e.pos,vel:e.vel,cash:p.credits}})()";
   result.case=await ev(load);await resume();assert.deepEqual(await ev(load),result.case);
   await photo('freight');result.destruction=await fire('disposalLoose()[0]');
  }
  if(type==='chain'){
   result.staging='Equipped Eagle. Long travel shortened to 2.55 km, firing bearings staged. A stationary observation point within 4.7 km of the battle allows both hostile and employer pilots to fly during the three-group timing check. F2, player guns, individual hulls, Continue and settlement are live.';
   result.arrival=await approach('p.mission.bounty.active');
   const situation="(()=>{const s=p.mission.bounty;return {elapsed:s.support.elapsed,joined:s.support.joined,reliefAt:s.reliefAt,allies:world.filter(e=>e.terminalSupportSlot!=null&&!e.dead).map(e=>[e.terminalSupportSlot,e.health,e.pos,e.vel]).sort((a,b)=>a[0]-b[0]),hostiles:world.filter(e=>e.bountySlot!=null&&!e.dead).map(e=>[e.bountySlot,e.health,e.pos,e.vel]).sort((a,b)=>a[0]-b[0])}})()";
   const observe=()=>ev("flight.pos=V.add(p.mission.bounty.sites[0],[0,4400,1600]);flight.vel=[0,0,0];flight.speed=flight.throttle=0;true");
   await observe();await ev('postFlight.step(12.2)');
   result.before=await ev(situation);assert.deepEqual(result.before.joined,[]);
   result.kills=[];
   while(!await ev("p.mission.bounty.relief"))result.kills.push(await fire("world.find(e=>!e.dead&&e.bountySlot!=null)"));
   result.release=await ev(situation);assert.ok(result.release.reliefAt>9);
   await observe();await ev('postFlight.step(6)');result.mid=await ev(situation);
   await resume();result.restored=await ev(situation);assert.deepEqual(result.restored,result.mid);
   result.arrivals=[];
   for(const delay of [9,34,59]){
    const relative=await ev("p.mission.bounty.support.elapsed-p.mission.bounty.reliefAt");
    await ev('postFlight.step('+Math.max(0,delay-relative+.04)+')');
    const sample=await ev(situation);result.arrivals.push(sample);
    const index=result.arrivals.length-1;assert.equal(sample.joined[index],result.release.reliefAt+delay);
   }
   await photo('employer-flights');await resume();
   while(await ev('!p.mission.terminalClosing')&&result.kills.length<24)result.kills.push(await fire("world.find(e=>!e.dead&&e.bountySlot!=null)"));
  }
  if(type==='reserve'){
   result.staging='Equipped Eagle, long-range approach shortened to 2.55 km and a 130 m firing bearing before each attack. The contract desk, F2, weapons, enemy flight, Continue and payment run in the compiled game.';
   result.arrival=await approach('p.mission.bounty.active');
   const seats="world.filter(e=>!e.dead&&e.bountySlot!=null).sort((a,b)=>a.bountySlot-b.bountySlot).map(e=>({slot:e.bountySlot,pos:e.pos,vel:e.vel,hull:e.health,faction:e.faction}))";
   const initial=result.signed.steps[0].wing;
   result.kills=[];
   while((await ev(seats)).length>2)result.kills.push(await fire("world.find(e=>!e.dead&&e.bountySlot!=null)"));
   result.before=await ev(seats);assert.ok(result.before.every(e=>e.slot<initial));
   result.kills.push(await fire("world.find(e=>!e.dead&&e.bountySlot!=null)"));
   result.overlap=await ev(seats);
   result.entry=await ev("({center:p.mission.bounty.sites[0],reserve:p.mission.bounty.reliefEntry,distance:dist(p.mission.bounty.sites[0],p.mission.bounty.reliefEntry)})");
   assert.equal(result.overlap.filter(e=>e.slot<initial).length,1);
   assert.equal(result.overlap.filter(e=>e.slot>=initial).length,result.signed.steps[0].reserve);
   await photo('overlap');await resume();result.restored=await ev(seats);assert.deepEqual(result.restored,result.overlap);
   for(const e of result.overlap.filter(e=>e.slot>=initial))result.kills.push(await fire("world.find(e=>!e.dead&&e.bountySlot==="+e.slot+")"));
   result.last=await ev(seats);assert.equal(result.last.length,1);assert.ok(result.last[0].slot<initial);
   result.kills.push(await fire("world.find(e=>!e.dead&&e.bountySlot!=null)"));
  }
  if(type==='ships'){
   result.arrival=await approach('p.mission.bounty.active');await ev('postFlight.step(1.05)');
   result.crossfire=await t.call(crossfire);assert.ok(result.crossfire.dead,JSON.stringify(result.crossfire));
   const wing="world.filter(e=>e.terminalSupportSlot!=null&&!e.dead).map(e=>({slot:e.terminalSupportSlot,pos:e.pos,vel:e.vel,health:e.health,faction:e.faction}))";
   result.wing=await ev(wing);await resume();assert.deepEqual(await ev(wing),result.wing);await photo('wing');
   result.kills=[];
   while(await ev('!p.mission.terminalClosing')&&result.kills.length<20)result.kills.push(await fire("world.find(e=>!e.dead&&e.bountySlot!=null)"));
  }
  result.closing=await ev('({age:p.mission.terminalClosing.age,callAt:p.mission.terminalClosing.callAt,cash:p.credits})');
  assert.equal(result.closing.cash,result.start.credits);await ev('postFlight.step(5.02)');
  result.paid=await ev('postFlight.snapshot()');assert.equal(result.paid.credits-result.start.credits,result.signed.fee);
  assert.equal(result.paid.active,false);assert.equal(result.paid.mode,'flight');assert.equal(result.paid.port,null);assert.equal(result.paid.contracts-result.start.contracts,1);
  result.errors=t.exceptions;assert.deepEqual(result.errors,[]);await photo('paid');
  await writeFile(path.join(values.out,type+'.json'),JSON.stringify(result,null,2)+'\n');console.log(type,result.signed.title,result.paid.credits-result.start.credits);
 }finally{await t.close()}
}
try{for(const type of (values.only?values.only.split(','):['destroy','recover','leader','ships']))await flight(type)}
finally{await chrome.close();await server.close()}
