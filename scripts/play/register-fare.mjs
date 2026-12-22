// Continue from The Bidder with the pilot's real ship and remaining supplies.
// Use only the helm, normal flight inputs, Dispatch and the save system.
import assert from 'node:assert/strict';
import {readFileSync,statSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {game} from './seed-chapter.mjs';

function pilot(){
 mountViewer=renderPortVista=renderBerthView=()=>{};
 renderer.project=SpaceRenderer.prototype.project;
 Math.random=seeded('Vale / 5');
 const events=[],saved=new Set(),cues=[],shots=[],knocks=[],losses=[],overlaps=[];
 const tap=key=>keyFlight(key,{}),dt=1/30;
 let elapsed=0,index=0,resume=false,passive=false,minHull=Infinity,minShield=Infinity;
 let minLead=Infinity,maxGap=0,arrival,leadHits=0,friendlyHits=0,firingFrames=0;
 let raiderAtExit,minSeparation=Infinity,minRecorderRange=Infinity,openingShield,rejoin=false;
 const lead=()=>world.find(e=>e.mission&&!e.dead&&(e.kind==='escort'||e.reliefFreighter));
 const threat=()=>world.find(e=>e.mission&&!e.dead&&e.kind==='enemy');
 const recorder=()=>world.find(e=>e.mission&&!e.dead&&e.name===Story[4].steps[1].targetName);
 const damage=damageEscort,destroy=destroyShip;
 damageEscort=function(e,...args){
  const before=e.health,watch=e===lead();
  const result=damage(e,...args);
  if(watch&&before>e.health){
   leadHits++;
   if(args[3])friendlyHits++;
  }
  return result;
 };
 destroyShip=function(e,playerCredit){
  if(e.kind==='enemy'&&e.mission&&p.mission?.index===4)
   losses.push({name:e.name,playerCredit,contributors:e.damageContributors});
  return destroy(e,playerCredit);
 };
 AudioDeck.cue=name=>{if(name==='routeKnocks')knocks.push({mode,step:step()?.kind,seconds:elapsed})};
 function contact(e){
  return e&&{name:e.name,kind:e.kind,pos:e.pos,vel:e.vel,angle:[e.yaw,e.pitch,e.roll],
   hull:e.health,shield:e.shield,progress:e.progress,model:e.model,recorded:e.recorded};
 }
 function state(){
  return {mode,chapter:p.chapter,kind:step()?.kind,system:p.system,port:p.port,
   credits:p.credits,kills:p.kills,hull:p.hull,shield:p.shield,bots:p.bots,bats:p.bats,missiles:p.missiles,
   ship:p.ship,gun:p.gun,pilot:p.port?null:[flight.pos,flight.yaw,flight.pitch,flight.roll],
   objective:obj()?.name,raiderLocked:!!target()?.registerRaider,
   lead:contact(lead()),raider:contact(threat()),recorder:contact(recorder()),
   recorderAge:p.mission?.fareRoute?.age,exit:p.mission?.fareRoute?.exit};
 }
 function event(label){
  const e=obj();
  events.push({label,seconds:+elapsed.toFixed(2),system:DisplayNames.text(p.system),kind:step()?.kind,
   objective:DisplayNames.text(p.port||e?.name),range:e&&!p.port?Math.round(dist(flight.pos,e.pos)):undefined,
   hull:Math.floor(p.hull),shield:Math.floor(p.shield),credits:p.credits,kills:p.kills,
   leadHull:lead()?.health,raiderHull:threat()?.health,raiderShield:threat()?.shield,
   bots:p.bots,bats:p.bats,missiles:p.missiles});
 }
 function load(json){
  localStorage.setItem(slotKey('register'),json);startPilot('register');
 }
 function checkpoint(name){
  if(saved.has(name))return;
  saved.add(name);event(name);
  save();
  const json=localStorage.getItem(slotKey('register'));
  exportStage(name,json,JSON.stringify(state()));
  if(resume&&['formation','hit','duel','withdraw','approach','dock','dispatch'].includes(name)){
   load(json);event('resume '+name);
  }
 }
 function accept(){
  if(valeDispatch()?.title!==Story[p.chapter].title)throw Error('No next assignment at '+p.port);
  doAction('dock:dispatch');
  if(!ui.innerHTML.includes('data-action="acceptstory"'))throw Error('No accept button');
  doAction('acceptstory');
 }
 function begin(json,reload,formationOnly){
  resume=reload;passive=formationOnly;load(json);
  if(mode!=='station'||p.slot!=='register'||p.mission||p.chapter!==4||
    p.system!==Story[3].system)throw Error('Expected a 4-dispatch.json pilot from Crownwell');
  event('The Bidder paid');accept();
 }
 function engage(raider){
  if(flight.auto)tap('Escape');
  if(!flight.mouseFlight)tap('Space');
  if(target()!==raider)tap('KeyR');
  if(target()!==raider)return;
  const g=gun(),d=dist(raider.pos,flight.pos);
  renderer.cam=flightCamera(dt);
  const h=Math.tan(renderer.cam.fov/2);
  renderer.lens=[1.6*h,h];
  const point=aimSolution(raider,g.projectileSpeed||600,flight.pos,!!g.beam)||raider.pos;
  const q=renderer.project(point);
  const [x,y,z]=flight.direction.map(v=>V.dot(v,V.sub(point,flight.pos)));
  const inside=q.z>0&&q.x>0&&q.y>0&&q.x<1&&q.y<1;
  const limit=n=>clamp(3*n,-.94,.94);
  Object.assign(mouse,{inside:true,x:inside?2*q.x-1:limit(Math.atan2(x,z)),y:inside?2*q.y-1:-limit(Math.atan2(y,Math.hypot(x,z)))});
  // Keep the freighter clear of misses as well as aimed shots. A bolt
  // continues beyond the target, and the transport is also moving.
  const convoy=lead(),ray=V.unit(V.sub(point,flight.pos));
  const end=V.add(flight.pos,V.mul(ray,g.range));
  const time=dist(flight.pos,convoy.pos)/(g.projectileSpeed||600);
  const future=V.add(convoy.pos,V.mul(convoy.vel,time));
  const clear=inside&&[convoy.pos,future].every(pos=>segmentGap(flight.pos,end,pos)>convoy.r+12);
  if(clear&&d<g.range*.97&&flight.energy>6){keys.add('KeyJ');firingFrames++}
  if(d>710)keys.add('KeyW');
  if(d<480||z<0)keys.add('KeyS');
  if(d<950)keys.add(Math.floor(index/48)%2?'KeyA':'KeyD');
 }
 function tick(){
  keys.clear();index++;
  if(mode==='cine'){
   if(!cinema)throw Error('Missing briefing');
   const camera=cinemaCam();
   if(!camera.eye.every(Number.isFinite))throw Error('Invalid camera');
   if(cinema.number===5)shots.push(camera.fare?.shot);
   cues.push(cinema.number);advanceScene();return;
  }
  if(mode==='station'){
   if(flight.portRequest){updatePortDeparture(dt);elapsed+=dt;return}
   if(p.chapter!==5||p.mission)throw Error('Unexpected berth '+p.port);
   checkpoint('dispatch');accept();return;
  }
  if(mode==='approach'){approachFrame(dt);elapsed+=dt;return}
  if(mode!=='flight'||!p.mission)throw Error('Lost pilot at '+mode+' / '+JSON.stringify(events.slice(-4)));
  if(p.chapter===5&&p.mission.index===5){
   if(step()?.kind!=='salvage'||!valeHelmControl())throw Error('No order for Carbon Copy');
   checkpoint('carbon');return;
  }
  const local=p.mission.system===p.system,kind=step()?.kind;
  if(!local)checkpoint('launch');
  else{
   checkpoint(kind);
   if(kind==='escort'){
    if(lead().progress>4)checkpoint('formation');
    if(lead().health<lead().maxHealth)checkpoint('hit');
    if(p.mission.fareRoute.exit&&lead().progress>=42)checkpoint('withdraw');
    const e=threat();
    if(e){
     openingShield??=e.shield;
     if(e.health<e.maxHealth||e.shield<openingShield)checkpoint('duel');
    }
   }
   if(kind==='scan'){
    const range=dist(obj().pos,flight.pos);
    minRecorderRange=Math.min(minRecorderRange,range);
    if(flight.speed>0&&range<260)checkpoint('approach');
   }
  }
  const convoy=local&&kind==='escort'&&lead(),raider=convoy&&threat();
  if(convoy)rejoin=dist(convoy.pos,flight.pos)>(rejoin?135:380);
  if(!passive&&!rejoin&&raider&&!p.mission.fareRoute.exit&&convoy.progress>=.5&&sensorVisible(raider)&&isHostile(raider))engage(raider);
  else{
   if(flight.mouseFlight)tap('Space');
   if(!transit&&!warp&&index%5===0){
    const cmd=valeHelmControl();
    if(cmd){event(cmd.label);doAction(cmd.action)}
   }
  }
  if(mode!=='flight')return;
  if(index%15===0&&!transit&&!warp){
   if(p.bats&&p.shield<.45*maxShield())tap('KeyF');
   if(p.bots&&p.hull<.79*maxHull())tap('KeyG');
  }
  const seconds=local?dt:.1;
  const before=raider&&[convoy.pos.slice(),raider.pos.slice()];
  updateFlight(seconds);elapsed+=seconds;
  minHull=Math.min(minHull,p.hull);minShield=Math.min(minShield,p.shield);
  if(convoy){
   minLead=Math.min(minLead,convoy.health);maxGap=Math.max(maxGap,dist(convoy.pos,flight.pos));
   if(raider){
    const d=dist(convoy.pos,raider.pos);
    minSeparation=Math.min(minSeparation,d);
    // The general traffic solver ignores pairs of scripted ships. Check
    // their actual meshes along this frame's relative path independently.
    if(!raider.dead&&d<45&&movingVesselHit(convoy,before[1],raider.pos,V.sub(convoy.pos,before[0]),raider))
     overlaps.push({seconds:elapsed,separation:d});
   }
   if(convoy.health<=0)throw Error('Freighter lost '+JSON.stringify({firingFrames,leadHits,friendlyHits,events:events.slice(-6)}));
   if(step()?.kind!=='escort'){
    arrival=contact(convoy);
    if(raider&&!raider.dead)raiderAtExit=contact(raider);
   }
  }
 }
 function run(){
  for(let i=0;i<24000&&!saved.has('carbon');i++)tick();
  if(!saved.has('carbon'))throw Error('Flight stalled '+JSON.stringify(events.slice(-5)));
  return JSON.stringify({events,cues,shots,knocks,losses,minHull,minShield,minLead,maxGap,arrival,leadHits,friendlyHits,
   minSeparation,minRecorderRange,raiderAtExit,overlaps,firingFrames,resume,passive,next:valeHelmControl()?.label});
 }
 function premature(){
  const e=recorder();
  doAction('lock:'+e.id);
  if(target()!==e)throw Error('Recorder missing from Contacts');
  for(const key of ['KeyO','KeyE']){
   tap(key);
   if(step()?.kind!=='escort'||knocks.length||flight.auto===e.id)return false;
  }
  return true;
 }
 // A separate cold start, immediately after scanning. Read the actual
 // animated transforms, then try the same recorder a second time.
 function strikes(){
  const e=recorder(),basis=V.basis(e.yaw,e.pitch,e.roll),peak=[{angle:0},{angle:0}];
  for(let i=0;i<90;i++){
   const age=p.mission.fareRoute.age;
   let index=0;
   drawFareRecorder({mesh(key,build,pos,scale,axes){
    if(key!=='fare-hammer')return;
    const angle=Math.acos(clamp(V.dot(basis[0],axes[0]),-1,1));
    if(angle>peak[index].angle)peak[index]={age,angle};
    index++;
   },glow(){}},e.pos,basis,elapsed,age);
   updateFlight(1/120);
  }
  doAction('lock:'+e.id);
  if(target()!==e)throw Error('Cannot reselect the recorder');
  tap('KeyE');
  return JSON.stringify({peak,again:knocks.length,kind:step()?.kind});
 }
 return {begin,load,run,state,strikes,premature};
}
function compare(name,{json,state}){
 const {run,context}=game({startFree:false});
 context.data=json;
 run('const test=('+pilot.toString()+')();test.load(data)');
 const after=JSON.parse(run('JSON.stringify(test.state())'));
 const changed=Object.keys({...state,...after}).filter(k=>JSON.stringify(state[k])!==JSON.stringify(after[k]));
 const diff={};
 for(const key of changed){
  const a=state[key],b=after[key];
  diff[key]={before:a,after:b};
  if(a?.pos&&b?.pos)diff[key].drift=Math.hypot(...a.pos.map((v,i)=>v-b.pos[i]));
 }
 const strikes=name==='dock'?JSON.parse(run('test.strikes()')):undefined;
 if(name==='escort'&&!run('test.premature()'))changed.push('early scan or diversion');
 return {name,changed,diff,strikes};
}
export function flyFare({from,out,resume=false,passive=false}){
 if(out)assert.ok(statSync(out).isDirectory(),'Expected a directory for exported pilots');
 const spoken=[],checkpoints=new Map(),{context,run}=game({startFree:false,spoken});
 context.exportStage=(name,json,state)=>checkpoints.set(name,{json,state:JSON.parse(state)});
 context.data=readFileSync(from,'utf8');
 run('const test=('+pilot.toString()+')();test.begin(data,'+resume+','+passive+')');
 const report=JSON.parse(run('test.run()',180000));
 report.restores=Array.from(checkpoints,([name,point])=>compare(name,point));
 const bank=run('VoiceBank'),[fare,carbon]=run('Story.slice(4,6)');
 const orders=fare.steps.map(s=>{const [speaker,line]=s.radio.split(' — ');return {speaker,line}});
 report.voices=[...fare.scenes,...orders,...fare.outro,...carbon.scenes].map(({speaker,line})=>{
  const clip=bank.clips[bank.key(line,speaker)];
  return {speaker,line,recorded:!!clip&&statSync(clip,{throwIfNoEntry:false})?.size>0,
   reached:spoken.some(cue=>cue.speaker===speaker&&cue.line===line)};
 });
 const at=name=>{
  assert.ok(checkpoints.has(name),'Missing '+name+' checkpoint');
  return checkpoints.get(name).state;
 };
 const start=at('launch'),dock=at('dock'),paid=at('dispatch');
 assert.doesNotMatch(JSON.stringify([report.events,report.losses,report.next]),/\bundefined\b/);
 assert.deepEqual(report.cues,[5,5,5,5,5,5,6,6,6]);
 assert.deepEqual(report.shots,[0,1,2,3,4,5]);
 assert.equal(paid.port,fare.steps.at(-1).targetName);
 const kills=report.losses.filter(e=>e.playerCredit).length;
 assert.equal(dock.kills,start.kills+kills);
 assert.equal(dock.credits,start.credits+kills*(85+4*12));
 assert.equal(paid.credits,dock.credits+fare.reward);
 assert.equal(at('carbon').credits,paid.credits);
 assert.equal(paid.ship,start.ship);
 assert.equal(paid.gun,start.gun);
 const crossing=at('escort'),scanned=at('scan');
 assert.equal(crossing.recorder.recorded,false);
 if(!passive)assert.ok(at('duel').raiderLocked,'Raider was not targeted in combat');
 assert.equal(scanned.recorder.recorded,false);
 assert.equal(dock.recorder.recorded,true);
 for(const stage of [scanned,dock]){
  assert.deepEqual(stage.recorder.pos,crossing.recorder.pos);
  assert.deepEqual(stage.lead.pos,report.arrival.pos);
  assert.equal(stage.lead.hull,report.arrival.hull);
 }
 report.failures=report.restores.filter(r=>r.changed.length).map(r=>r.name+' changed '+r.changed.join(', '));
 if(report.raiderAtExit){
  const withdrawing=at('withdraw'),gap=(a,b)=>Math.hypot(...a.pos.map((v,i)=>v-b.pos[i]));
  report.withdrawal=[gap(withdrawing.lead,withdrawing.raider),gap(report.arrival,report.raiderAtExit)];
  if(report.withdrawal[1]<=report.withdrawal[0]||report.withdrawal[1]<500)
   report.failures.push('Raider failed to break away');
 }
 for(const cue of report.voices)if(!(cue.reached&&cue.recorded))report.failures.push('Missing voice '+cue.line);
 if(report.knocks.length!==1||report.knocks[0].mode!=='flight'||report.knocks[0].step!=='scan')
  report.failures.push('Expected routeKnocks exactly once on the recorder scan');
 const {peak,again,kind}=report.restores.find(q=>q.name==='dock').strikes;
 if(again||kind!=='dock')report.failures.push('Repeat scan replayed the signal or changed the assignment');
 for(const [i,time] of [.09,.51].entries())
  if(!(peak[i].angle>.7&&Math.abs(peak[i].age-time)<.01))report.failures.push('Mistimed hammer '+(i+1));
 for(const name of ['escort','formation','scan','approach'])if(!checkpoints.has(name))report.failures.push('Missing '+name);
 if(report.friendlyHits)report.failures.push('Freighter hit by friendly fire');
 if(report.overlaps.length)report.failures.push('Raider crossed the freighter mesh');
 if(out)for(const [name,{json}] of checkpoints)writeFileSync(join(out,'5-'+name+'.json'),json,{flag:'wx'});
 return report;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const {values,positionals}=parseArgs({options:{from:{type:'string'},resume:{type:'boolean'},passive:{type:'boolean'}},allowPositionals:true});
 assert.ok(values.from&&positionals.length<=1,'Use --from=4-dispatch.json [--resume] [--passive] [directory]');
 const report=flyFare({...values,out:positionals[0]});
 console.log(JSON.stringify(report,null,2));
 if(report.failures.length){
  console.error(report.failures.join('\n'));
  process.exitCode=1;
 }
}
