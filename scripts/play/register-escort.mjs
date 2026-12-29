// Run a staged Kingfisher from the assembly field or the previous berth.
// Steering follows the pilot's projected lead point, like escort-check.
// The VM advances real shield, hull, equipment and mission handlers.
import assert from 'node:assert/strict';
import {game} from './seed-chapter.mjs';
import {pathToFileURL} from 'node:url';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

// Executed both in the flying VM and in an independent restore branch.
function checkpointState(){
 const objective=p.mission&&obj();
 const contact=e=>[e.name,e.pos.slice(),e.health,e.progress,e.registerHull!=null?e.shield:null];
 return {chapter:p.chapter,step:p.mission?.step,system:p.system,port:p.port,kind:step()?.kind,
  pos:flight.pos.slice(),hull:p.hull,credits:p.credits,kills:p.kills,
  objective:objective?contact(objective):null,
  markers:world.filter(e=>!e.dead&&e.crossingMarker).map(e=>
   [e.crossingMarker,e.certified,e.pos.slice(),e.yaw,e.pitch]),
  fleet:world.filter(e=>!e.dead&&(e.registerHull!=null||e.registerLead||e.registerRaider)).map(contact)};
}

function pilot(){
 mountViewer=renderPortVista=()=>{};
 Math.random=seeded('register-crossing');
 renderer.project=SpaceRenderer.prototype.project;
 const rows=[],tap=k=>keyFlight(k,{});
 let index=0,seconds=0,detour=false,last='',paid=0,started=0;
 const recorded=new Set();
 function checkpoint(name,verify=false){
  if(recorded.has(name))return;
  recorded.add(name);save();
  exportStage(name,localStorage.getItem(slotKey('register')),verify?JSON.stringify(checkpointState()):null);
 }
 const capture=event=>rows.push({flightSeconds:Math.round(seconds),event,system:DisplayNames.text(p.system),
  chapter:p.mission?p.chapter+1:null,port:DisplayNames.text(p.port),projector:Math.round(100*projectorIntegrity()),
  step:p.mission?.step,kind:step()?.kind,hull:Math.floor(p.hull),shield:Math.floor(p.shield),bats:p.bats,bots:p.bots,kills:p.kills,credits:p.credits});
 function stage(previous,service){
  if(startData){
   localStorage.setItem(slotKey('register'),startData);startPilot('register');
   if(mode!=='station'||p.slot!=='register'||p.chapter!==11||p.mission||p.port!=='Alborada Anchorage')
    throw Error('Expected a Second Register 11-dispatch.json pilot at Willow Hollow Station');
   doAction('dock:dispatch');doAction('acceptstory');
   advanceScene(true);capture('staged');return;
  }
  p=newPilot('register');p.chapter=11;p.system=Story[previous?10:11].system;
  p.port=previous?'Alborada Anchorage':null;
  p.ship=U.ships.findIndex(h=>h.name==='Kingfisher');
  p.up.armor=3;p.up.shield=3;p.up.reactor=2;
  p.gun=U.guns.findIndex(g=>g.name==='Tuned Hooktooth');p.mounts=Array(4).fill(p.gun);
  p.gunStock={[p.gun]:4};p.credits=67389;p.bats=p.bots=ship().repairCapacity;
  // A full Kingfisher can clear both escorts without spending a battery.
  // Stage the low-stock branch at the start. Never alter an imported pilot.
  if(service)p.bats=Math.floor(ship().repairCapacity/4);
  p.hull=maxHull();p.shield=maxShield();p.visited.push(p.system);
  spawnLocal();
  if(previous){stationPage('dispatch');doAction('acceptstory')}
  else{enterFlight();startMission('story',11)}
  advanceScene(true);capture('staged');
 }
 const contact=e=>e&&!e.dead&&e.kind==='enemy'&&e.mission&&isHostile(e)&&sensorVisible(e);
 function engage(raider){
  if(!flight.mouseFlight)tap('Space');
  if(!contact(target()))tap('KeyR');
  if(raider&&target()!==raider)tap('Period');
  const e=target();if(!contact(e))return;
  const g=gun(),d=dist(e.pos,flight.pos);
  renderer.cam=flightCamera(1/30);const h=Math.tan(renderer.cam.fov/2);renderer.lens=[1.6*h,h];
  const point=aimSolution(e,g.projectileSpeed||600,flight.pos,!!g.beam)||e.pos;
  const q=renderer.project(point);
  const [x,y,z]=flight.direction.map(v=>V.dot(v,V.sub(point,flight.pos)));
  const inside=q.z>0&&q.x>0&&q.y>0&&q.x<1&&q.y<1;
  const limit=n=>clamp(3*n,-.94,.94);
  Object.assign(mouse,{inside:true,x:inside?2*q.x-1:limit(Math.atan2(x,z)),y:inside?2*q.y-1:-limit(Math.atan2(y,Math.hypot(x,z)))});
  const clear=inside&&(!raider||!world.some(q=>(q.registerHull!=null||q.registerLead)&&
   !q.dead&&segmentGap(flight.pos,point,q.pos)<q.r+9));
  if(clear&&d<g.range*.97&&flight.energy>6)keys.add('KeyJ');
  if(clear&&index%45===0&&p.missiles&&d<1400)tap('KeyQ');
  if(d>710)keys.add('KeyW');
  if(d>1500&&z>0)keys.add('Tab');
  if(d<480||z<0)keys.add('KeyS');
  if(d<950)keys.add(Math.floor(index/48)%2?'KeyA':'KeyD');
 }
 function tick(service){
  keys.clear();index++;
  const st=step();
  const phase=[mode,p.chapter,p.system,p.mission?.step].join('.');
  if(phase!==last){
   capture(mode);last=phase;started=seconds;
   if(mode==='flight'&&p.system===p.mission?.system&&st){
    checkpoint((p.chapter+1)+'-'+st.kind,st.kind==='dock');
   }
  }
  if(mode==='cine'){advanceScene(true);return}
  if(mode==='approach'){finishApproach();return}
  if(mode==='station'){
   if(flight.portRequest)return updatePortDeparture(.1);
   if(!service||paid||p.chapter!==12)throw Error('Unexpected berth '+p.port);
   const before=p.credits;
   doAction('service');doAction('supply:repair');
   for(const kind of ['bots','bats'])for(let i=0;i<8&&p[kind]<ship().repairCapacity;i++)doAction('supply:'+kind);
   paid=before-p.credits;capture('paid');
   save();startPilot('register');capture('restored');doAction('launch');return;
  }
  if(mode!=='flight')return;
  if(p.system===p.mission?.system){
   if(st?.kind==='scan'&&seconds-started>.9)checkpoint((p.chapter+1)+'-approach',true);
   if(st?.kind==='escort'&&obj()?.progress>5)checkpoint((p.chapter+1)+'-formation',true);
  }
  if(index%15===0&&!transit&&!warp){
   if(p.bats&&p.shield<.45*maxShield())tap('KeyF');
   if(p.bots&&p.hull<.79*maxHull())tap('KeyG');
  }
  // Start lining up with the column before breaking formation to defend it.
  // Staying on F4 alone can lose the ship.
  const cover=st?.kind==='escort'&&p.chapter===12&&obj()?.progress>=.5&&
   world.find(e=>e.registerRaider&&contact(e));
  if((st?.kind==='kill'||cover)&&p.system===p.mission.system)engage(cover);
  else{
   if(flight.mouseFlight)tap('Space');
   if(!transit&&!warp&&index%5===0&&(!detour||paid)){
    const stop=service&&!paid&&valeServiceOffer(),next=stop||valeHelmControl();
    if(stop){detour=true;capture('detour')}
    if(next)doAction(next.action);
   }
  }
  if(mode==='flight'){
   // Accelerate only the sampling interval between systems. The
   // simulation still owns the flight, lane and crossing clocks.
   const dt=p.system===p.mission?.system?1/30:.1;
   const lead=st?.kind==='escort'?obj():null;
   updateFlight(dt);seconds+=dt;
   if(lead?.kind==='escort'){
    if(lead.dead||lead.health<=0)throw Error('Convoy lost at '+seconds+' seconds');
    if(step()!==st)rows.at(-1).leadHullAtExit=Math.floor(lead.health);
   }
  }
 }
 function afterword(){
  checkpoint('13-complete');startPilot('register');
  doAction('dock:dispatch');
  const log=valeLog(),ending={
   chapters:Story.filter(s=>log.includes(s.title)).length,
   counted:log.includes('619')&&log.includes('Baby'),
   independent:ui.innerHTML.includes('Campaign complete')&&ui.innerHTML.includes('Independent flight'),
   invitation:valeRoundAvailable()&&ui.innerHTML.includes('Two drinks'),
   jobs:jobs().length,credits:p.credits,port:DisplayNames.text(p.port)};
  doAction('launch');
  for(let i=0;i<600&&mode==='station'&&flight.portRequest;i++)updatePortDeparture(.1);
  if(mode==='approach')finishApproach();
  if(mode!=='flight')throw Error('Could not leave the final berth: '+mode);
  const here=flight.pos.slice();
  keys.clear();keys.add('KeyW');
  for(let i=0;i<90&&mode==='flight';i++)updateFlight(1/30);
  keys.clear();
  ending.flown=Math.round(dist(here,flight.pos));
  ending.optionalLeg=DisplayNames.text(valeRoundLeg()?.name);
  checkpoint('13-free');startPilot('register');
  ending.restored=mode==='flight'&&!p.mission&&!p.port&&valeRoundAvailable()&&p.credits===ending.credits;
  return JSON.stringify(ending);
 }
 return {stage,capture,rows,tick,checkpoint,afterword};
}

function checkRestores(samples){
 const {run,context}=game();
 run('mountViewer=renderPortVista=()=>{};const checkpointState='+checkpointState.toString());
 const delta=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 return samples.map(({name,json,before})=>{
  context.pilotRecord=json;
  const after=JSON.parse(run("localStorage.setItem(slotKey('register'),pilotRecord);startPilot('register');JSON.stringify(checkpointState())"));
  const drift=delta(before.objective[1],after.objective[1]);
  const playerDrift=delta(before.pos,after.pos);
  for(const field of ['chapter','step','kind','system','hull','credits','kills'])
   assert.equal(after[field],before[field],name+' '+field);
  assert.equal(after.objective[0],before.objective[0],name+' target');
  assert.ok(playerDrift<1e-5,name+' pilot position');
  assert.ok(drift<1e-5,name+' target moved '+drift+' m');
  assert.deepEqual(after.markers,before.markers,name+' marker location and orientation');
  const marker=after.chapter===11?'assembly':'clock';
  if(after.kind==='scan'||(after.chapter===11&&after.kind==='escort')||after.kind==='dock'){
   assert.equal(after.markers.length,1,name+' exactly one marker');
   assert.deepEqual(after.markers[0].slice(0,2),[marker,after.kind!=='scan'],name+' certification');
  }
  assert.deepEqual(after.fleet.map(e=>e[0]),before.fleet.map(e=>e[0]),name+' roster');
  let fleetDrift=0;
  for(const [i,[label,pos,health,progress,shield]] of before.fleet.entries()){
   const [now,current,h,q,s]=after.fleet[i];
   assert.deepEqual([now,h,q,s],[label,health,progress,shield],name+' '+label);
   fleetDrift=Math.max(fleetDrift,delta(pos,current));
  }
  assert.ok(fleetDrift<1e-5,name+' fleet moved '+fleetDrift+' m');
  const followers=after.fleet.filter(([label])=>label.startsWith('Reception')).length;
  if(after.chapter===12)assert.equal(followers,after.kind==='escort'?27:28);
  let next;
  if(after.kind==='scan'){
   next=run(`(()=>{
    for(let i=0;i<1800&&mode==='flight'&&step()?.kind==='scan';i++){
     if(i%5===0){const action=valeHelmControl();if(action)doAction(action.action)}
     updateFlight(1/30);
    }
    return step()?.kind;
   })()`);
   assert.equal(next,after.chapter===11?'kill':'dock',name+' scan on restore');
   const certified=JSON.parse(run('JSON.stringify(checkpointState().markers)'));
   assert.deepEqual(certified,[[marker,true,...after.markers[0].slice(2)]],name+' certified in place');
  }
  return {name,kind:after.kind,target:after.objective[0],drift,playerDrift,fleetDrift,followers,next};
 });
}

// Optional exports use new names only. No browser slots are opened.
export function flyRegisterEscort(service=false,out,previous=false,from){
 const {run,context}=game();
 context.startData=from?readFileSync(from,'utf8'):null;
 if(from)previous=true;
 const route=service?'service':'direct',samples=[];
 context.exportStage=(name,json,before)=>{
  if(before)samples.push({name,json,before:JSON.parse(before)});
  if(out)writeFileSync(join(out,route+'-'+name+'.json'),json,{flag:'wx'});
 };
 run('const checkpointState='+checkpointState.toString());
 run('const helm=('+pilot.toString()+')();helm.stage('+!!previous+','+!!service+')');
 function flyThrough(n){
  for(let i=0;i<15&&run('p.chapter')<n&&run('mode')!=='dead';i++)
   run(`for(let i=0;i<2400&&mode!=='dead'&&p.chapter<${n};i++)helm.tick(${!!service})`,120000);
  if(run('p.chapter')!==n)throw Error(route+' interrupted: '+run('JSON.stringify({mode,orders:assignmentText(),rows:helm.rows})'));
  run("advanceScene(true);helm.capture('complete')");
 }
 flyThrough(12);
 run("helm.checkpoint('12-handoff');startPilot('register')");
 assert.equal(run('valeHelmControl()?.key'),'radio');
 flyThrough(13);
 assert.ok(run("!p.mission&&p.port===Story[12].steps.at(-1).targetName"));
 const rows=JSON.parse(run('JSON.stringify(helm.rows)'));
 const escorts=rows.filter(e=>e.kind==='escort');
 assert.deepEqual(escorts.map(e=>e.chapter),[12,13]);
 assert.ok(escorts.every(e=>e.leadHullAtExit>0),'each convoy lead must survive');
 assert.deepEqual(escorts.map(e=>e.kills-rows[0].kills),[5,10]);
 const [crossing,final]=rows.filter(e=>e.event==='complete');
 assert.equal(crossing.credits,rows[0].credits+5*(85+11*12)+run('Story[11].reward'));
 assert.equal(final.credits-rows.at(-2).credits,run('Story[12].reward'));
 assert.ok(rows.some(e=>e.hull<rows[0].hull),'expected live damage');
 const paid=rows.findIndex(e=>e.event==='paid');
 assert.equal(paid>0,service);
 if(service){
  const receipt=rows[paid],restored=rows[paid+1];
  assert.equal(restored.event,'restored');
  assert.ok(receipt.credits<rows[paid-1].credits&&receipt.bats>rows[paid-1].bats);
  assert.equal(receipt.projector,100);
  for(const field of ['port','credits','hull','bots','bats','projector','step','chapter'])assert.equal(restored[field],receipt[field],field);
 }
 const purchase=service?rows[paid-1].credits-rows[paid].credits:0;
 assert.equal(final.credits,crossing.credits+(final.kills-crossing.kills)*(85+12*12)+run('Story[12].reward')-purchase);
 const ending=JSON.parse(run('helm.afterword()'));
 assert.ok(ending.independent&&ending.invitation&&ending.counted&&ending.restored);
 assert.equal(ending.chapters,13);
 assert.equal(ending.credits,final.credits);
 assert.ok(ending.flown>0&&ending.jobs>0&&ending.optionalLeg);
 const checks=checkRestores(samples);
 assert.deepEqual(checks.map(e=>e.kind),['scan','escort','escort','scan','dock']);
 return {route,rows,previous,checks,ending};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 if(!['direct','service'].includes(process.argv[2]))throw Error('Use direct or service, optionally followed by --previous or --from=11-dispatch.json and an empty pilot directory');
 const args=process.argv.slice(3);
 const from=args.find(s=>s.startsWith('--from='))?.slice(7);
 console.log(JSON.stringify(flyRegisterEscort(process.argv[2]==='service',args.find(s=>!s.startsWith('--')),args.includes('--previous'),from),null,2));
}
