// Fly from Half Fare's paid berth to the next signed assignment with the
// pilot's actual stores. No artificial supply, damage or mission handlers.
import assert from 'node:assert/strict';
import {readFileSync,statSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {game} from './seed-chapter.mjs';

// Each checkpoint opens in a fresh game, including those where --resume
// keeps the main flight running. --reverse uses Contacts and Shift+B.
function pilot(){
 mountViewer=renderPortVista=renderBerthView=()=>{};
 renderer.project=SpaceRenderer.prototype.project;
 Math.random=seeded('Vale / 6');
 const events=[],checkpoints=new Set(),cues=[],shots=[],losses=[],order=[],tones=[],contacts=[];
 // The goal is clearing the three attackers. A third party can land the
 // final hit, so distinguish a confirmed loss from a paid bounty.
 const destroy=destroyShip;
 destroyShip=function(e,playerCredit){
  if(e.kind==='enemy'&&e.mission&&p.mission?.index===5)
   losses.push({name:e.name,playerCredit,contributors:e.damageContributors});
  return destroy(e,playerCredit);
 };
 const tap=key=>keyFlight(key,{}),dt=1/30;
 let elapsed=0,index=0,resume=false,minHull=Infinity,minShield=Infinity;
 let reverse=false,station=false,initial;
 const attackers=()=>world.filter(e=>e.mission&&!e.dead&&e.kind==='enemy');
 const samples=()=>world.filter(e=>e.mission&&!e.dead&&e.kind==='salvage');
 const transmitter=()=>world.find(e=>e.acousticArray&&!e.dead);
 const impact=resolveHullImpact;
 resolveHullImpact=function(from,axis,hit){
  const e=hit.point&&world.find(q=>!q.dead&&(q.acousticSample||q.acousticArray)&&dist(q.pos,hit.point)<q.r+1);
  if(e)contacts.push({name:e.name,seconds:elapsed,range:dist(from,e.pos),speed:V.len(flight.vel),haul:e.tractor?.haul});
  return impact(from,axis,hit);
 };
 AudioDeck.cue=name=>{
  if(name==='carbonReference'||name==='carbonPlate')
   tones.push({name,mode,step:step()?.kind,seconds:elapsed,shot:cinema&&cinemaCam().carbon?.shot,age:cinema?.age});
 };
 function state(){
  const loot=samples(),relay=transmitter();
  const berth=!p.mission&&!p.port?valeDispatch()?.berth:null;
  const links=[];
  if(loot.length)drawSalvageTractor({beam(a,b,color,width,opt){
   if(loot.includes(opt?.loot))links.push([opt.loot.name,a,b]);
  }});
  return {mode,chapter:p.chapter,kind:step()?.kind,count:p.mission?.n,system:p.system,port:p.port,
   ship:p.ship,gun:p.gun,credits:p.credits,kills:p.kills,hull:p.hull,shield:p.shield,bots:p.bots,bats:p.bats,missiles:p.missiles,
   pilot:p.port?null:[flight.pos,flight.yaw,flight.pitch,flight.roll],
   berth:berth&&[DisplayNames.text(berth.name),Math.round(dist(berth.pos,flight.pos))],
   target:obj()?.name,attackerLock:target()?.arraySlot,
   relay:relay&&[relay.pos,relay.yaw,relay.pitch,relay.roll,p.mission?.arraySite?.elapsed],
   wing:attackers().map(e=>[e.pos,e.vel,e.yaw,e.pitch,e.roll,e.health,e.shield,e.model,e.name,e.arraySlot]),
   samples:loot.map(e=>({name:e.name,id:e.acousticSample,pos:e.pos,vel:e.vel,pose:[e.yaw,e.pitch,e.roll],
    pull:e.tractor,attached:!!flight.tractorTargets?.has(e)})),links};
 }
 function event(label){
  const e=obj();
  events.push({label,seconds:+elapsed.toFixed(2),system:DisplayNames.text(p.system),kind:step()?.kind,
   objective:DisplayNames.text(p.port||e?.name),range:e&&!p.port?Math.round(dist(flight.pos,e.pos)):undefined,
   hull:Math.floor(p.hull),shield:Math.floor(p.shield),credits:p.credits,kills:p.kills,
   bots:p.bots,bats:p.bats,missiles:p.missiles});
 }
 function load(json){
  localStorage.setItem(slotKey('register'),json);startPilot('register');
 }
 function checkpoint(name){
  if(checkpoints.has(name))return;
  checkpoints.add(name);event(name);
  save();
  const json=localStorage.getItem(slotKey('register'));
  exportStage(name,json,JSON.stringify(state()));
  if(resume&&['extend','tow','one','middle','last','third','approach','duel','finish','handoff','dispatch'].includes(name)){
   load(json);event('resume '+name);
  }
 }
 function accept(){
  if(valeDispatch()?.title!==Story[p.chapter].title)throw Error('No next assignment at '+p.port);
  doAction('dock:dispatch');
  if(!ui.innerHTML.includes('data-action="acceptstory"'))throw Error('No accept button');
  doAction('acceptstory');
 }
 function begin(json,reload,backwards,dock){
  resume=reload;reverse=backwards;station=dock;load(json);
  if(mode!=='station'||p.slot!=='register'||p.mission||p.chapter!==5||
    p.port!==Story[4].steps.at(-1).targetName)throw Error('Expected a 5-dispatch.json pilot from Greyhaven');
  event('Half Fare paid');accept();
 }
 function recover(){
  const n=p.mission.n;
  if(n)checkpoint(n===1?'one':'last');
  const cases=samples();
  initial??=cases.map(e=>e.name);
  const active=cases.find(e=>e.tractor);
  if(active){
   if(active!==obj())throw Error('Orders lost the tether on '+active.name);
   if(order.length===n)order.push(active.name);
   if(!n&&active.tractor.haul===null&&active.tractor.reach>0)checkpoint('extend');
   if(active.tractor.haul>0&&active.tractor.haul<.7)checkpoint(['tow','middle','third'][n]);
   return;
  }
  if(order.length>n)throw Error('Lost live beam after '+events.at(-1).label);
  if(index%5!==0)return;
  if(!reverse){
   if(flight.auto)return;
   const cmd=valeHelmControl();
   if(cmd){event(cmd.label);doAction(cmd.action)}
   return;
  }
  const e=cases.find(q=>q.name===initial[2-n]);
  if(!e)throw Error('Lost requested capsule '+initial[2-n]);
  if(target()!==e){
   tap('KeyL');doAction('contactband:Loot');
   if(!ui.innerHTML.includes('data-action="contact:'+e.id+'"'))throw Error('Missing from Loot '+e.name);
   doAction('contact:'+e.id);
   if(!contactSummary(e).includes('data-action="lock:'+e.id+'"'))throw Error('Cannot select '+e.name);
   doAction('lock:'+e.id);
  }
  if(target()!==e)throw Error('Cannot lock '+e.name);
  if(!inTractorRange(e)){
   if(!flight.auto){event('Go to '+e.name);tap('F2')}
   return;
  }
  if(flight.auto)tap('Escape');
  event('Tractor target · '+e.name);
  keyFlight('KeyB',{shiftKey:true});
  if(!e.tractor)throw Error('No targeted beam to '+e.name);
 }
 function engage(){
  if(!flight.mouseFlight)tap('Space');
  const visible=e=>e?.kind==='enemy'&&e.mission&&!e.dead&&sensorVisible(e)&&isHostile(e);
  if(!visible(target()))tap('KeyR');
  const e=target();
  if(!visible(e))return;
  const g=gun(),d=dist(e.pos,flight.pos);
  renderer.cam=flightCamera(dt);
  const h=Math.tan(renderer.cam.fov/2);
  renderer.lens=[1.6*h,h];
  const point=aimSolution(e,g.projectileSpeed||600,flight.pos,!!g.beam)||e.pos;
  const q=renderer.project(point);
  const [x,y,z]=flight.direction.map(v=>V.dot(v,V.sub(point,flight.pos)));
  const inside=q.z>0&&q.x>0&&q.y>0&&q.x<1&&q.y<1;
  const limit=n=>clamp(3*n,-.94,.94);
  Object.assign(mouse,{inside:true,x:inside?2*q.x-1:limit(Math.atan2(x,z)),y:inside?2*q.y-1:-limit(Math.atan2(y,Math.hypot(x,z)))});
  if(inside&&d<g.range*.97&&flight.energy>6)keys.add('KeyJ');
  if(inside&&index%45===0&&p.missiles&&d<1400)tap('KeyQ');
  if(d>710)keys.add('KeyW');
  if(d<480||z<0)keys.add('KeyS');
  if(d<950)keys.add(Math.floor(index/48)%2?'KeyA':'KeyD');
 }
 function dispatch(){
  const cmd=valeHelmControl();
  if(!station){
   if(cmd?.key!=='radio')throw Error('No radio dispatch '+JSON.stringify(cmd));
   event(cmd.label);doAction(cmd.action);return;
  }
  const port=valeBerth();
  if(!port)throw Error('No visible station for Dispatch');
  if(target()!==port)doAction('lock:'+port.id);
  if(target()!==port)throw Error('Cannot lock '+port.name);
  event('Dock at '+DisplayNames.text(port.name));tap('F3');
 }
 function tick(){
  keys.clear();index++;
  if(mode==='cine'){
   if(!cinema)throw Error('Missing briefing');
   if(cinema.number===6){
    const camera=cinemaCam();
    if(!camera.eye.every(Number.isFinite))throw Error('Invalid camera');
    shots.push(camera.carbon.shot);
    // Advance the real scene clock long enough for delayed sounds. Skip
    // drawing pixels in this VM, as for ordinary flight.
    const draw=renderWorld,resize=resizeOverlay;
    renderWorld=resizeOverlay=()=>{};
    try{for(let i=0;i<36;i++)gameLoop(lastRender+1000/30)}
    finally{renderWorld=draw;resizeOverlay=resize}
   }
   cues.push(cinema.number);advanceScene();return;
  }
  if(mode==='station'){
   if(flight.portRequest){updatePortDeparture(dt);elapsed+=dt;return}
   if(!station||p.chapter!==6||p.mission)throw Error('Unexpected berth '+p.port);
   checkpoint('dispatch');accept();return;
  }
  if(mode==='approach'){approachFrame(dt);elapsed+=dt;return}
  if(mode!=='flight')throw Error('Lost pilot at '+mode+' / '+JSON.stringify(events.slice(-4)));
  if(p.chapter===6&&p.mission?.index===6){
   if(step()?.kind!=='kill'||!valeHelmControl())throw Error('No order for The Third Vale');
   checkpoint('customs');return;
  }
  const local=p.mission?.system===p.system,kind=step()?.kind;
  if(!p.mission){
   if(p.chapter!==6||valeDispatch()?.title!==Story[6].title)throw Error('No follow-up');
   checkpoint('handoff');
  }else if(!local)checkpoint('launch');
  else{
   checkpoint(kind);
   if(kind==='scan'&&flight.speed>0&&dist(obj().pos,flight.pos)<260)checkpoint('approach');
  }
  if(kind==='kill'&&local){
   if(attackers().some(e=>e.health<e.maxHealth||e.shield<e.maxShield))checkpoint('duel');
   if(p.mission.n===1)checkpoint('two');
   if(p.mission.n===2)checkpoint('finish');
   engage();
  }else if(kind==='salvage'&&local)recover();
  else{
   if(flight.mouseFlight)tap('Space');
   if(!transit&&!warp&&index%5===0){
    if(!p.mission){
     if(!flight.auto&&!flight.localCourse&&!flight.sequence)dispatch();
    }else{
     const cmd=valeHelmControl();
     if(cmd){event(cmd.label);doAction(cmd.action)}
    }
   }
  }
  if(mode!=='flight')return;
  if(index%15===0&&!transit&&!warp){
   if(p.bats&&p.shield<.45*maxShield())tap('KeyF');
   if(p.bots&&p.hull<.79*maxHull())tap('KeyG');
  }
  const seconds=local&&kind==='salvage'?1/120:local||!p.mission?dt:.1;
  updateFlight(seconds);elapsed+=seconds;
  minHull=Math.min(minHull,p.hull);minShield=Math.min(minShield,p.shield);
 }
 function run(){
  for(let i=0;i<24000&&!checkpoints.has('customs');i++)tick();
  if(!checkpoints.has('customs'))throw Error('Stalled '+JSON.stringify(events.slice(-5)));
  return JSON.stringify({events,cues,shots,losses,initial,order,tones,contacts,minHull,minShield,resume,reverse,station,next:valeHelmControl()?.label});
 }
 // Check manual scans outside the normal order in isolated copies.
 function probe(){
  const e=transmitter(),kind=step().kind;
  doAction('lock:'+e.id);
  if(target()!==e)throw Error('Cannot select transmitter');
  tap('KeyO');tap('KeyE');
  return step().kind===kind&&!tones.some(t=>t.name==='carbonReference')&&flight.auto!==e.id;
 }
 return {begin,load,run,state,probe,contacts};
}
function restored(json){
 const {run,context}=game({startFree:false});
 context.data=json;
 run('const test=('+pilot.toString()+')();test.load(data)');
 return run;
}
const snapshot=run=>JSON.parse(run('JSON.stringify(test.state())'));
function compare(name,{json,state}){
 const run=restored(json),after=snapshot(run);
 const changed=Object.keys({...state,...after}).filter(k=>JSON.stringify(state[k])!==JSON.stringify(after[k]));
 if(['salvage','kill'].includes(name)&&!run('test.probe()'))changed.push('out of order scan');
 if(state.links.length){
  // Let the beam finish without reissuing the command. Only the attached
  // capsule may disappear, even if another one is much closer.
  run('for(let i=0;i<300&&mode==="flight"&&step()?.kind==="salvage";i++)updateFlight(1/120)');
  const end=snapshot(run);
  if(run('test.contacts.length'))changed.push('hull impact during recovery');
  const keep=state.samples.filter(e=>!e.attached).map(e=>e.name);
  if(end.credits!==state.credits||end.links.length||end.kind!==(keep.length?'salvage':'scan')||
     end.count!==(keep.length?state.count+1:0)||JSON.stringify(keep)!==JSON.stringify(end.samples.map(e=>e.name)))
   changed.push('unassisted recovery');
 }
 const drift=(a,b)=>a&&b?Math.round(100*Math.hypot(...a.map((v,i)=>v-b[i])))/100:undefined;
 return {name,relay:drift(state.relay?.[0],after.relay?.[0]),
  berth:state.berth&&[state.berth,after.berth],
  wing:state.wing.map((e,i)=>drift(e[0],after.wing[i]?.[0])),
  damage:state.wing.map((e,i)=>[e.slice(5,7),after.wing[i]?.slice(5,7)]),changed};
}
function recoverNearby(json){
 // These samples lie more than two tractor ranges apart. B must leave
 // both distant samples alone, including across a mid-pull reload.
 const run=restored(json),initial=snapshot(run);
 const leg=run(`(()=>{
  const e=obj();
  if(!inTractorRange(e)){
   keyFlight('KeyN',{});keyFlight('F2',{});
   for(let i=0;i<1800&&!inTractorRange(e);i++)updateFlight(1/30);
   if(flight.auto)keyFlight('Escape',{});
  }
  if(!inTractorRange(e))throw Error('Cannot reach the nearest sample');
  keyFlight('KeyB',{});updateFlight(1/120);
  return e.name;
 })()`);
 const tethered=snapshot(run);
 assert.deepEqual(tethered.links.map(link=>link[0]),[leg]);
 run("save();startPilot('register')");
 assert.deepEqual(snapshot(run),tethered,'Beam changed while latching');
 run("for(let i=0;i<360;i++)updateFlight(1/120)");
 const after=snapshot(run);
 assert.equal(after.kind,'salvage');
 assert.equal(after.count,1);
 assert.equal(run('test.contacts.length'),0,'Area tractor caused a hull impact');
 assert.equal(after.credits,initial.credits);
 assert.deepEqual(after.samples,initial.samples.filter(e=>e.name!==leg));
 assert.equal(after.links.length,0);
 return leg;
}
export function flyCarbon({from,out,resume=false,reverse=false,station=false}){
 if(out)assert.ok(statSync(out).isDirectory(),'Expected a directory for exported pilots');
 const spoken=[],checkpoints=new Map(),{context,run}=game({startFree:false,spoken});
 context.exportStage=(name,json,state)=>checkpoints.set(name,{json,state:JSON.parse(state)});
 context.data=readFileSync(from,'utf8');
 run('const test=('+pilot.toString()+')();test.begin(data,'+[resume,reverse,station].join(',')+')');
 const report=JSON.parse(run('test.run()',180000));
 report.restores=Array.from(checkpoints,([name,point])=>compare(name,point));
 const bank=run('VoiceBank'),[carbon,customs]=run('Story.slice(5,7)');
 const orders=carbon.steps.map(s=>{const [speaker,line]=s.radio.split(' — ');return {speaker,line}});
 report.voices=[...carbon.scenes,...orders,...carbon.outro,...customs.scenes].map(({speaker,line})=>{
  const clip=bank.clips[bank.key(line,speaker)];
  return {speaker,line,recorded:!!clip&&statSync(clip,{throwIfNoEntry:false})?.size>0,
   reached:spoken.some(cue=>cue.speaker===speaker&&cue.line===line)};
 });
 const at=name=>{
  assert.ok(checkpoints.has(name),'Missing '+name+' checkpoint');
  return checkpoints.get(name).state;
 };
 const start=at('launch'),paid=at('handoff');
 assert.doesNotMatch(JSON.stringify([report.events,report.losses,report.next]),/\bundefined\b/);
 for(const cue of report.voices)assert.ok(cue.reached&&cue.recorded,'Missing recording or call for '+cue.line);
 assert.deepEqual(report.cues,[6,6,6,6,6,6,7,7,7]);
 assert.deepEqual(report.shots,[0,1,2,3,4,5]);
 assert.equal(report.losses.length,3);
 for(const [name,left] of [['kill',3],['duel',3],['two',2],['finish',1],['salvage',0]])
  assert.equal(at(name).wing.length,left,'Unexpected attacker count at '+name);
 const kills=report.losses.filter(e=>e.playerCredit).length;
 assert.equal(paid.kills-start.kills,kills);
 assert.equal(paid.credits,start.credits+kills*(85+5*12)+carbon.reward);
 if(station)assert.equal(at('dispatch').credits,paid.credits);
 assert.equal(at('customs').credits,paid.credits);
 assert.equal(at('customs').ship,start.ship);
 assert.equal(at('customs').gun,start.gun);
 report.failures=report.restores.filter(r=>r.changed.length).map(r=>r.name+' changed '+r.changed.join(', '));
 for(const contact of report.contacts)report.failures.push('Hull impact on '+contact.name);
 if(report.tones.filter(q=>q.name==='carbonReference'&&q.mode==='flight').length!==1)
  report.failures.push('Expected one reference signal');
 const plate=report.tones.filter(q=>q.name==='carbonPlate');
 if(plate.length!==3||[2,3,5].some((id,i)=>plate[i].shot!==id||Math.abs(plate[i].age-(id===5?.23:.9))>.035))
  report.failures.push('Missing or mistimed loose plate');
 assert.deepEqual(report.initial,['A','B','C'].map(k=>carbon.steps[0].targetName+' '+k));
 assert.deepEqual(report.order.slice().sort(),report.initial);
 if(reverse)assert.deepEqual(report.order,report.initial.slice().reverse());
 if(reverse)assert.equal(report.events.filter(e=>e.label.startsWith('Tractor target')).length,3);
 for(const name of ['extend','tow','middle','third']){
  const point=at(name);
  assert.equal(point.links.length,1);
  assert.equal(point.links[0][0],point.target);
  assert.deepEqual(point.samples.filter(e=>e.attached).map(e=>e.name),[point.target]);
 }
 for(const name of ['one','last','scan']){
  const s=at(name),before=at('salvage');
  assert.deepEqual([s.hull,s.shield,s.bots,s.bats],[before.hull,before.shield,before.bots,before.bats],
   'Sample pickup cost damage or supplies at '+name);
 }
 report.nearby=recoverNearby(checkpoints.get('salvage').json);
 for(const name of ['one','last','scan','approach','kill','duel','finish'])
  assert.deepEqual(at(name).relay[0],at('salvage').relay[0],'Transmitter moved at '+name);
 assert.equal(at('duel').wing.some(e=>e[9]===at('duel').attackerLock),true);
 assert.deepEqual(at('kill').wing.map(e=>e[9]).sort(),[0,1,2]);
 if(out)for(const [name,{json}] of checkpoints)writeFileSync(join(out,'6-'+name+'.json'),json,{flag:'wx'});
 return report;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const {values,positionals}=parseArgs({options:{from:{type:'string'},resume:{type:'boolean'},reverse:{type:'boolean'},station:{type:'boolean'}},allowPositionals:true});
 assert.ok(values.from&&positionals.length<=1,'Use --from=5-dispatch.json [--resume] [--reverse] [--station] [directory]');
 const report=flyCarbon({...values,out:positionals[0]});
 console.log(JSON.stringify(report,null,2));
 if(report.failures.length){
  console.error(report.failures.join('\n'));
  process.exitCode=1;
 }
}
