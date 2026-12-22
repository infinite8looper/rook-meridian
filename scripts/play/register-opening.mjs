// Play from empty storage. Let the game pick the hull, stores, starting
// position and first briefing. Save raw pilots as in register-midcourse.
import assert from 'node:assert/strict';
import {statSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {game} from './seed-chapter.mjs';

function pilot(shift,resume){
 mountViewer=renderPortVista=renderBerthView=()=>{};
 Math.random=seeded('Vale / 1');
 renderer.project=SpaceRenderer.prototype.project;
 const dt=1/30,events=[],cues=[],saved=new Set();
 let frame=0,minShield=Infinity,minHull=Infinity,tugHull;
 const clockReadings=[];
 AudioDeck.cue=name=>{if(name==='missingMinute')clockReadings.push(mode)};
 const tap=key=>keyFlight(key,{});
 const signal=()=>world.find(e=>e.kind==='beacon'&&e.mission&&!e.dead);
 function state(){
  const e=obj(),mark=signal();
  return {mode,kind:step()?.kind,system:p.system,port:p.port,chapter:p.chapter,
   pos:p.port?null:flight.pos.slice(),angles:p.port?null:[flight.yaw,flight.pitch,flight.roll],
   hull:p.hull,shield:p.shield,credits:p.credits,ship:p.ship,gun:p.gun,
   kills:p.kills,missiles:p.missiles,bots:p.bots,bats:p.bats,
   target:e?.name,contact:e?.pos.slice(),health:e?.health,barrier:e?.shield,progress:e?.progress,
   combat:world.filter(q=>q.mission&&!q.dead&&['enemy','escort'].includes(q.kind)).map(q=>
    [q.kind,q.name,q.pos,q.vel,q.yaw,q.pitch,q.roll,q.health,q.shield,q.progress]),
   beacon:mark?.pos.slice(),bearing:mark&&[mark.yaw,mark.pitch],certified:mark?.certified};
 }
 function event(name){
  const q=state();
  events.push({seconds:+(frame*dt).toFixed(2),name,kind:q.kind,
   target:DisplayNames.text(q.target||q.port),range:q.pos&&q.contact?Math.round(dist(q.pos,q.contact)):undefined,
   escort:q.kind==='escort'&&q.health?Math.floor(q.health):undefined,
   hull:Math.floor(q.hull),shield:Math.floor(q.shield),credits:q.credits,kills:q.kills,missiles:q.missiles});
 }
 function checkpoint(name){
  if(saved.has(name))return;
  event(name);saved.add(name);
  save();
  exportStage(name,localStorage.getItem(slotKey('register')),JSON.stringify(state()));
  if(resume&&['approach','duel','dispatch','second-formation','second-last'].includes(name)){
   startPilot('register');
   event('resume '+name);
  }
 }
 function start(json){
  if(json)localStorage.setItem(slotKey('register'),json);
  startPilot('register');
  if(!json){
   if(mode!=='cine'||cinema.number!==1)throw Error('Missing opening');
   event('start');
  }
 }
 function fight(){
  if(!flight.mouseFlight)tap('Space');
  if(target()!==obj())tap('KeyR');
  const e=target();
  if(!e||e!==obj()||!sensorVisible(e))return;
  const g=gun(),d=dist(e.pos,flight.pos);
  const point=aimSolution(e,g.projectileSpeed||600,flight.pos,!!g.beam)||e.pos;
  renderer.cam=flightCamera(dt);
  const h=Math.tan(renderer.cam.fov/2);
  renderer.lens=[1.6*h,h];
  const q=renderer.project(point);
  const [x,y,z]=flight.direction.map(v=>V.dot(v,V.sub(point,flight.pos)));
  const visible=q.z>0&&q.x>0&&q.y>0&&q.x<1&&q.y<1;
  const limit=n=>clamp(3*n,-.94,.94);
  Object.assign(mouse,{inside:true,x:visible?2*q.x-1:limit(Math.atan2(x,z)),
   y:visible?2*q.y-1:-limit(Math.atan2(y,Math.hypot(x,z)))});
  if(visible&&d<g.range*.97&&flight.energy>6)keys.add('KeyJ');
  if(visible&&frame%45===0&&p.missiles&&d<1400)tap('KeyQ');
  if(d>710)keys.add('KeyW');
  if(d<480||z<0)keys.add('KeyS');
  if(d<950)keys.add(Math.floor(frame/48)%2?'KeyA':'KeyD');
 }
 function tick(){
  keys.clear();
  if(mode==='cine'){
   if(!cinema)throw Error('Cinematic ended in '+mode+' during '+flight.portRequest?.kind+' at '+p.port);
   const f=cinema.frames[cinema.index],cam=cinemaCam();
   if(!cam.eye.every(Number.isFinite))throw Error('Invalid camera');
   cues.push({chapter:cinema.number,shot:f.shot,speaker:f.speaker});
   advanceScene();return;
  }
  frame++;
  if(mode==='approach'){approachFrame(dt);return}
  if(mode==='station'){
   if(flight.portRequest){
    if(!saved.has('queued')){event('queued');saved.add('queued')}
    updatePortDeparture(dt);return;
   }
   if(![1,2].includes(p.chapter)||p.mission||valeDispatch()?.title!==Story[p.chapter].title)
    throw Error('Unexpected berth '+p.port);
   if(p.chapter===2){checkpoint('second-dispatch');return}
   checkpoint('dispatch');
   doAction('dock:dispatch');
   if(!ui.innerHTML.includes('data-action="acceptstory"'))throw Error('Dispatch is missing Second Shift');
   doAction('acceptstory');
   return;
  }
  if(mode!=='flight')throw Error('Unexpected mode '+mode+' / '+JSON.stringify(events));
  if(p.chapter===1&&!saved.has('shift')){
   if(step()?.kind!=='escort'||p.mission?.index!==1||!valeHelmControl())
    throw Error('No path to Second Shift');
   checkpoint('shift');return;
  }
  const kind=step()?.kind,local=p.mission.system===p.system,prefix=p.chapter?'second-':'';
  if(local)checkpoint(prefix+kind);
  if(local&&kind==='escort'&&obj().progress>4)checkpoint('second-formation');
  if(kind==='scan'&&flight.speed>0&&dist(flight.pos,obj().pos)<250)checkpoint('approach');
  if(kind==='kill'){
   if(obj().health<obj().maxHealth||obj().shield<obj().maxShield)checkpoint(prefix+'duel');
   if(p.chapter===1&&p.mission.n===1)checkpoint('second-last');
   fight();
  }else{
   if(flight.mouseFlight)tap('Space');
   if(frame%5===1&&!transit&&!warp){
    const action=valeHelmControl();
    if(action){event(action.label);doAction(action.action)}
   }
  }
  if(mode!=='flight')return;
  if(frame%15===0){
   if(p.bats&&p.shield<.45*maxShield())tap('KeyF');
   if(p.bots&&p.hull<.79*maxHull())tap('KeyG');
  }
  const tow=local&&kind==='escort'?obj():null;
  updateFlight(dt);
  if(tow&&tow.health<=0)throw Error('Second Shift lost');
  if(tow&&step()?.kind==='kill')tugHull=tow.health;
  minShield=Math.min(p.shield,minShield);minHull=Math.min(p.hull,minHull);
 }
 return {start,state,run(){
  while(!saved.has(shift?'second-dispatch':'shift')&&frame<9000)tick();
  if(!saved.has(shift?'second-dispatch':'shift'))throw Error('Flight stalled '+JSON.stringify(events.slice(-3)));
  return JSON.stringify({ship:ship().name,gun:gun().name,minShield,minHull,tugHull,clockReadings,events,cues,
   next:shift?valeDispatch()?.title:valeHelmControl()?.label});
 }};
}

function session({checkpoints,shift=false,resume=false,json=null,spoken}={}){
 const {run,context}=game({startFree:false,spoken});
 if(checkpoints)context.exportStage=(name,json,state)=>checkpoints.set(name,{json,state:JSON.parse(state)});
 context.data=json;
 run('const flightTest=('+pilot.toString()+')('+shift+','+resume+');flightTest.start(data)');
 return run;
}

function checkRestore(name,{json,state}){
 const load=session({json});
 const after=JSON.parse(load('JSON.stringify(flightTest.state())'));
 assert.deepEqual(after,state,name+' changed on reload');
 return {name,contacts:state.combat.length,range:state.contact&&state.pos?
  Math.round(Math.hypot(...state.contact.map((n,i)=>n-state.pos[i]))):undefined};
}

export function flyOpening(out,shift=false,resume=false){
 if(out)assert.ok(statSync(out).isDirectory(),'Expected a directory for exported pilots');
 const checkpoints=new Map(),spoken=[],run=session({checkpoints,shift,resume,spoken});
 const report=JSON.parse(run('flightTest.run()',120000));
 const state=name=>{assert.ok(checkpoints.has(name),'Missing '+name+' checkpoint');return checkpoints.get(name).state};
 const first=state('scan'),dock=state('dock'),paid=state('dispatch');
 const bank=run('VoiceBank'),chapters=run('Story');
 const scenes=chapter=>[...chapter.scenes,...chapter.outro,...chapter.steps.map(step=>{
  const [speaker,line]=step.radio.split(' — ');
  return {speaker,line};
 })];
 report.voices=[...scenes(chapters[0]),...(shift?scenes(chapters[1]):chapters[1].scenes)].map(({speaker,line})=>{
  const clip=bank.clips[bank.key(line,speaker)];
  return {speaker,line,recorded:!!clip&&statSync(clip,{throwIfNoEntry:false})?.size>0,
   reached:spoken.some(cue=>cue.speaker===speaker&&cue.line===line)};
 });
 for(const cue of report.voices)assert.ok(cue.recorded&&cue.reached,'Missing recording or call for '+cue.line);
 assert.deepEqual(report.clockReadings,['flight','cine']);
 assert.equal(first.ship,0);
 assert.equal(first.gun,0);
 assert.equal(dock.credits,first.credits+85);
 assert.ok(first.beacon&&!first.certified);
 for(const name of ['approach','kill','duel','dock'])assert.deepEqual(state(name).beacon,first.beacon);
 assert.ok(!state('approach').certified&&state('kill').certified&&dock.certified);
 assert.ok(state('duel').health<state('kill').health||state('duel').barrier<state('kill').barrier);
 assert.equal(dock.kills,1);
 assert.equal(paid.credits,dock.credits+chapters[0].reward);
 assert.equal(paid.port,chapters[0].steps.at(-1).targetName);
 assert.equal(state('shift').credits,paid.credits);
 assert.equal(report.cues.filter(q=>q.chapter===1).length,chapters[0].scenes.length+chapters[0].outro.length);
 assert.equal(report.cues.filter(q=>q.chapter===2).length,chapters[1].scenes.length+(shift?chapters[1].outro.length:0));
 if(shift){
  assert.ok(state('second-formation').progress>4&&report.tugHull>0);
  assert.equal(state('second-kill').combat.length,2);
  assert.equal(state('second-duel').combat.length,2);
  assert.equal(state('second-last').combat.length,1);
  assert.equal(state('second-dock').kills,state('second-kill').kills+2);
  assert.equal(state('second-dock').credits,state('second-kill').credits+2*97);
  assert.equal(state('second-dispatch').credits,state('second-dock').credits+chapters[1].reward);
  assert.equal(state('second-dispatch').port,chapters[1].steps.at(-1).targetName);
  assert.equal(report.next,chapters[2].title);
 }
 report.restores=Array.from(checkpoints,([name,point])=>checkRestore(name,point));
 if(out)for(const [key,{json}] of checkpoints){
  const file=key.startsWith('second-')?key.replace('second-','2-'):'1-'+key;
  writeFileSync(join(out,file+'.json'),json,{flag:'wx'});
 }
 return report;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const {values,positionals}=parseArgs({options:{shift:{type:'boolean'},resume:{type:'boolean'}},allowPositionals:true});
 assert.ok(positionals.length<=1,'Usage: node scripts/play/register-opening.mjs [--shift] [--resume] [directory]');
 console.log(JSON.stringify(flyOpening(positionals[0],values.shift,values.resume),null,2));
}
