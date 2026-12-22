// Stage only the pilot's starting point and loadout. Combat aims at the
// projected lead as in register-escort.mjs. The Long Ward and Bearer Bond
// continue through the next briefing, stopping before the first crossing.
import assert from 'node:assert/strict';
import {statSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {game} from './seed-chapter.mjs';

function pilot(chapter,previous,resumeAfter){
 mountViewer=renderPortVista=()=>{};
 Math.random=seeded('Vale / '+chapter);
 renderer.project=SpaceRenderer.prototype.project;
 const index=chapter-1,story=Story[index],events=[],views=[];
 const tap=code=>keyFlight(code,{});
 let time=0,tick=0,last='',resets=0,received=0,leadHull,seal;
 const towed=new Set(),beams=new Set(),retrievals=[];
 p=newPilot('register');p.chapter=index;p.system=Story[index-(previous?1:0)].system;p.port=null;
 p.ship=U.ships.findIndex(s=>s.name==='Kingfisher');
 p.gun=U.guns.findIndex(g=>g.name==='Tuned Hooktooth');
 p.mounts=Array(4).fill(p.gun);p.gunStock={[p.gun]:4};
 p.up.armor=1;p.up.shield=1;p.credits=45000;
 p.shield=maxShield();p.hull=maxHull();p.bots=p.bats=ship().repairCapacity;
 p.visited.push(p.system);
 // The Azure Coast chart origin lies inside the primary's atmosphere.
 // A local pilot accepts the job at a real berth and launches from there.
 if(chapter===8&&!previous)p.port='Nansei Research Complex';
 if(chapter===9&&previous)p.port=Story[7].steps.at(-1).targetName;
 spawnLocal();
 if(p.port){stationPage('dispatch');doAction('acceptstory')}
 else{enterFlight();startMission('story',index)}
 function steer(){
  if(!flight.mouseFlight)tap('Space');
  const live=e=>e?.kind==='enemy'&&e.mission&&!e.dead&&isHostile(e)&&sensorVisible(e);
  if(!live(target()))tap('KeyR');
  const e=target();if(!live(e))return;
  const g=gun(),d=dist(e.pos,flight.pos);
  renderer.cam=flightCamera(1/30);const h=Math.tan(renderer.cam.fov/2);renderer.lens=[1.6*h,h];
  const point=aimSolution(e,g.projectileSpeed||600,flight.pos,!!g.beam)||e.pos;
  const q=renderer.project(point),[x,y,z]=flight.direction.map(a=>V.dot(a,V.sub(point,flight.pos)));
  const inside=q.z>0&&q.x>0&&q.y>0&&q.x<1&&q.y<1;
  const limit=n=>clamp(3*n,-.94,.94);
  Object.assign(mouse,{inside:true,x:inside?2*q.x-1:limit(Math.atan2(x,z)),y:inside?2*q.y-1:-limit(Math.atan2(y,Math.hypot(x,z)))});
  if(inside&&d<g.range*.97&&flight.energy>6)keys.add('KeyJ');
  if(inside&&tick%45===0&&p.missiles&&d<1400)tap('KeyQ');
  if(d>710)keys.add('KeyW');
  if(d>1500&&z>0)keys.add('Tab');
  if(d<480||z<0)keys.add('KeyS');
  if(d<950)keys.add(Math.floor(tick/48)%2?'KeyA':'KeyD');
 }
 function record(event){
  const e=obj();
  events.push({event,seconds:+time.toFixed(2),system:DisplayNames.text(p.system),kind:step()?.kind,port:DisplayNames.text(p.port),
   target:DisplayNames.text(e?.name),distance:e?Math.round(dist(e.pos,flight.pos)):undefined,
   hull:Math.floor(p.hull),kills:p.kills,step:p.mission?.step});
 }
 function checkpoint(kind){
  save();exportStage(kind,localStorage.getItem(slotKey('register')));
 }
 const cases=()=>world.filter(e=>e.kind==='salvage'&&e.mission&&!e.dead);
 function recordRecovery(){
  for(const e of cases())if(e.tractor)towed.add(e);
  for(const b of beamShots)if(b.tractor)beams.add(b);
  const count=step()?.kind==='dock'?3:p.mission.n;
  if(count===received)return;
  received=count;
  const before=cases().map(e=>e.pos.slice());
  const receipt={received,remaining:before.length,seconds:+time.toFixed(2)};
  retrievals.push(receipt);
  if(count===3)return;
  checkpoint('salvage-'+count);
  if(count!==resumeAfter)return;
  startPilot('register');
  if(step()?.kind!=='salvage'||p.mission.n!==count||cases().length!==before.length)
   throw Error('Recovery count changed on restore');
  // Compare sets of world-space positions. Rebuilding cases relative to
  // the pilot on each load could keep the count while moving the target.
  const restored=cases().map(e=>e.pos);
  receipt.maxDrift=Math.max(...before.map(pos=>{
   let i=0;
   for(let j=1;j<restored.length;j++)if(dist(pos,restored[j])<dist(pos,restored[i]))i=j;
   return dist(pos,restored.splice(i,1)[0]);
  }));
  record('restored');
 }
 function fly(){
  tick++;keys.clear();
  if(mode==='cine'){
   const camera=cinemaCam(),f=cinema.frames[cinema.index];
   views.push({shot:f.shot,speaker:f.speaker,system:DisplayNames.text(p.system),location:DisplayNames.text(cinema.location),
    eye:camera.eye.map(Math.round)});
   advanceScene();return;
  }
  if(mode==='approach'){record('approach');finishApproach();return}
  if(mode!=='flight')throw Error('Unexpected '+mode+' '+JSON.stringify(events.slice(-3)));
  const st=step(),local=p.system===story.system,tag=[p.system,st.kind].join('/');
  if(tag!==last){
   record('enter');last=tag;
   if(local)checkpoint(st.kind);
  }
  if(tick%15===0&&!transit&&!warp){
   if(p.bats&&p.shield<.45*maxShield())tap('KeyF');
   if(p.bots&&p.hull<.79*maxHull())tap('KeyG');
  }
  if(local&&st.kind==='kill')steer();
  else{
   if(flight.mouseFlight)tap('Space');
   if(tick%5===0&&!transit&&!warp){
    const next=valeHelmControl();
    if(next){record(next.label);doAction(next.action)}
   }
  }
  if(mode!=='flight')return;
  const lead=local&&st.kind==='escort'?obj():null;
  const dt=local?1/30:.1;
  updateFlight(dt);time+=dt;
  if(local&&st.kind==='salvage'){
   if(chapter===8)recordRecovery();
   else for(const item of cases()){
    if(!item.tractor)continue;
    towed.add(item);
    if(!seal&&item.tractor.haul>0&&item.tractor.haul<.7){
     seal={pos:item.pos.slice(),haul:item.tractor.haul,reach:item.tractor.reach,credits:p.credits};
     checkpoint('tow');
    }
   }
  }
  if(lead?.kind==='escort'&&(lead.dead||lead.health<=0)){resets++;record('lead lost')}
  if(lead?.kind==='escort'&&step()?.kind!=='escort')leadHull=Math.floor(lead.health);
 }
 const done=()=>p.chapter>index&&mode!=='cine';
 function dispatch(){
  const next=valeDispatch();
  if(!next||next.title!==Story[index+1].title)throw Error('No Dispatch after '+story.title);
  const orders=[];
  let port;
  let elapsed=0;
  if(mode==='flight'){
   checkpoint('handoff');
   startPilot('register');
   if(valeDispatch()?.title!==next.title)throw Error('Flight handoff changed on restore');
   for(let i=0;i<6000&&mode==='flight';i++){
    if(i%5===0){
     const action=valeHelmControl();
     if(action){orders.push(action.label);doAction(action.action)}
    }
    if(mode==='flight'){updateFlight(.1);elapsed+=.1}
   }
   if(mode==='approach')finishApproach();
  }
  if(mode==='station'){
   port=DisplayNames.text(p.port);
   checkpoint('dispatch');
   startPilot('register');
   if(valeDispatch()?.title!==next.title)throw Error('Dispatch changed on restore');
   doAction('dock:dispatch');
   if(!ui.innerHTML.includes('data-action="acceptstory"'))throw Error('Dispatch missing story button');
   doAction('acceptstory');
  }
  if(mode!=='cine'||cinema.number!==chapter+1)
   throw Error('Unable to reach '+next.title+' / '+mode+' / '+JSON.stringify(orders.slice(-5)));
  while(mode==='cine')advanceScene();
  if(mode==='approach')finishApproach();
  if(mode!=='flight'||p.mission?.index!==chapter||step()?.kind!==Story[chapter].steps[0].kind)
   throw Error('Failed to launch for '+next.title+' / '+mode);
  checkpoint(chapter===8?'bond':'proof');
  const common={dispatch:next.hint,firstOrder:valeHelmControl()?.label,route:DisplayNames.text(p.mission.system),credits:p.credits,tows:towed.size};
  return chapter===9?{...common,orders,port,leadHull,seal,handoffSeconds:+elapsed.toFixed(2)}
   :{...common,resumeAfter,retrievals,beamEffects:beams.size};
 }
 function result(){
  record('end');
  return JSON.stringify({chapter,previous,done:done(),resets,events,views,
   ward:chapter===8&&done()?dispatch():undefined,bond:chapter===9&&done()?dispatch():undefined,
   cueLines:[...story.scenes,...story.outro,...story.steps.map(s=>{
    const [speaker,line]=s.radio.split(' — ');return {speaker,line};
   })].map(({speaker,line})=>({speaker,line,clip:VoiceBank.clips[VoiceBank.key(line,speaker)]}))});
 }
 return {fly,done,result};
}

// Branch from the first salvage checkpoint in a fresh VM. Restore once
// during extension, once on the return stroke and again as the first
// parcel arrives. Compare actual live tethers, not just the saved count.
function pendingPulls(json,selectedOnly){
 const {run,context}=game();
 context.checkpoint=json;
 const state=()=>JSON.parse(run(`JSON.stringify({
  kind:step().kind,count:p.mission.n,selected:obj()?.wardCase,
  parcels:world.filter(e=>e.wardCase&&!e.dead).map(e=>[e.wardCase,e.pos,e.tractor]),
  active:[...(flight.tractorTargets||[])].map(e=>e.wardCase)
 })`));
 run(`mountViewer=renderPortVista=()=>{};
  localStorage.setItem(slotKey('register'),checkpoint);startPilot('register');
  keyFlight('KeyB',{shiftKey:${selectedOnly}})`);
 const pulls=selectedOnly?1:3;
 assert.equal(state().active.length,pulls);
 const phases=[];
 const draw=()=>run('(()=>{let count=0;drawSalvageTractor({beam(){count++}});return count})()');
 for(let n=1;n<=240;n++){
  run('updateFlight(1/120)');
  if(n!==1&&n!==48&&!(phases.length===2&&run('p.mission.n')>0))continue;
  const before=state(),beams=draw();
  run("save();startPilot('register')");
  assert.deepEqual(state(),before,'tether changed during restore at frame '+n);
  assert.equal(draw(),beams);
  // At pickup, a case touching its socket can legitimately have no
  // visible length. All arms must be visible during extension and tow.
  if(!before.count)assert.equal(beams,pulls);
  phases.push({frame:n,received:before.count,beams});
 }
 assert.equal(phases.length,3);
 const end=state();
 assert.equal(end.kind,selectedOnly?'salvage':'dock');
 assert.equal(end.parcels.length,3-pulls);
 assert.equal(end.active.length,0);
 return phases;
}

// Reopen the seal while it is moving. The recorded pull must finish
// without a second input, and the next reload must retain one payment.
function pendingSeal(json,seal){
 const {run,context}=game();
 context.checkpoint=json;
 run(`mountViewer=renderPortVista=()=>{};
  localStorage.setItem(slotKey('register'),checkpoint);startPilot('register')`);
 assert.deepEqual(JSON.parse(run(`JSON.stringify({pos:obj().pos,haul:obj().tractor?.haul,
  reach:obj().tractor?.reach,credits:p.credits})`)),seal);
 assert.equal(run('(()=>{let n=0;drawSalvageTractor({beam(){n++}});return n})()'),1);
 run("for(let i=0;i<120&&mode==='flight';i++)updateFlight(1/30);while(mode==='cine')advanceScene()");
 assert.ok(run("mode==='flight'&&p.chapter===9&&!p.mission"));
 run("save();startPilot('register')");
 assert.ok(run("p.chapter===9&&!p.mission&&valeDispatch()?.title===Story[9].title"));
 assert.equal(run('p.credits'),seal.credits+run('Story[8].reward'));
 assert.equal(run('flight.tractorTargets?.size||0'),0);
}

export function flyMidcourse(chapter,previous=false,out,resumeAfter=1){
 assert.ok([7,8,9,10].includes(chapter),'Use 7, 8, 9 or 10');
 assert.ok([1,2].includes(resumeAfter),'Use --resume-after=1 or --resume-after=2');
 const spoken=[],{run,context}=game({spoken});
 let recovery,tow;
 context.exportStage=(kind,json)=>{
  if(kind==='salvage')recovery=json;
  if(kind==='tow')tow=json;
  if(out)writeFileSync(join(out,chapter+'-'+kind+'.json'),json,{flag:'wx'});
 };
 run('const test=('+pilot.toString()+')('+chapter+','+!!previous+','+resumeAfter+')');
 for(let i=0;i<15&&!run('test.done()');i++)
  run('for(let j=0;j<1800&&!test.done();j++)test.fly()',100000);
 const report=JSON.parse(run('test.result()',120000));
 const available=path=>!!path&&statSync(path,{throwIfNoEntry:false})?.size>0;
 const bank=run('VoiceBank');
 for(const cue of report.cueLines){
  cue.recorded=available(cue.clip);
  cue.reached=spoken.some(s=>s.speaker===cue.speaker&&s.line===cue.line);
 }
 report.missingCalls=[...new Set(spoken.filter(s=>!available(bank.clips[bank.key(s.line,s.speaker)])).map(s=>s.speaker+' / '+s.line))];
 if(!report.done)throw Error('Timed out '+JSON.stringify(report.events.slice(-3)));
 const end=report.events.at(-1);
 assert.equal(end.kills,chapter===7?3:chapter===8?0:4);
 assert.equal(report.views.length,6);
 const expected={7:['kill','escort','dock'],8:['scan','salvage','dock'],
  9:['escort','kill','salvage'],10:['scan','kill','dock']}[chapter];
 assert.deepEqual(report.events.filter(e=>e.event==='enter'&&e.system===end.system).map(e=>e.kind),expected);
 if(chapter===8){
  assert.deepEqual(report.ward.retrievals.map(r=>[r.received,r.remaining]),[[1,2],[2,1],[3,0]]);
  assert.equal(report.ward.retrievals[resumeAfter-1].maxDrift,0);
  assert.equal(report.ward.tows,3);
  assert.equal(report.events.filter(e=>e.event==='Recover cargo').length,3);
  assert.ok(report.ward.firstOrder);
  assert.equal(report.ward.route,run('DisplayNames.text(Story[8].system)'));
  assert.equal(report.ward.credits,45000+run('Story[7].reward'));
  report.ward.selected=pendingPulls(recovery,true);
  report.ward.area=pendingPulls(recovery,false);
 }
 if(chapter===9){
  assert.equal(end.port,'');
  assert.equal(report.events.filter(e=>e.event==='Recover cargo').length,1);
  assert.ok(report.bond.leadHull>0);
  assert.equal(report.bond.tows,1);
  assert.ok(tow,'missing seal tow checkpoint');
  pendingSeal(tow,report.bond.seal);
  assert.equal(report.bond.credits,report.bond.seal.credits+run('Story[8].reward'));
  assert.equal(report.bond.route,run('DisplayNames.text(Story[9].system)'));
  assert.ok(report.bond.firstOrder);
 }else assert.equal(end.port,run('DisplayNames.text(Story['+(chapter-1)+'].steps.at(-1).targetName)'));
 assert.ok(report.events.some(e=>e.event===([7,9].includes(chapter)?'Join formation':'Scan target')));
 return report;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const args=process.argv.slice(2);
 const resume=Number(args.find(s=>s.startsWith('--resume-after='))?.split('=')[1]??1);
 console.log(JSON.stringify(flyMidcourse(Number(args[0]),args.includes('--previous'),args.slice(1).find(s=>!s.startsWith('--')),resume),null,2));
}
