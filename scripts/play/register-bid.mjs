// Fly from Under Seal's paid berth to the next signed assignment with the
// pilot's actual stores. No artificial supply, damage or mission handlers.
import assert from 'node:assert/strict';
import {readFileSync,statSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {game} from './seed-chapter.mjs';

// --resume reopens the approach, first damaged cutter, lone survivor,
// live receipt pull, payment and berth. All checkpoints are separately
// loaded into empty games, including those skipped by the --resume run.
function pilot(){
 mountViewer=renderPortVista=renderBerthView=()=>{};
 renderer.project=SpaceRenderer.prototype.project;
 Math.random=seeded('Vale / 4');
 const events=[],checkpoints=new Set(),cues=[],losses=[];
 // The goal is clearing the three cutters. A third party can land the
 // final hit, so distinguish a confirmed loss from a paid bounty.
 const destroy=destroyShip;
 destroyShip=function(e,playerCredit){
  if(e.kind==='enemy'&&e.mission&&p.mission?.index===3)
   losses.push({name:e.name,playerCredit,contributors:e.damageContributors});
  return destroy(e,playerCredit);
 };
 const tap=key=>keyFlight(key,{}),dt=1/30;
 let elapsed=0,index=0,resume=false,minHull=Infinity,minShield=Infinity;
 const cutters=()=>world.filter(e=>e.mission&&!e.dead&&e.kind==='enemy');
 function state(){
  const loot=world.find(e=>e.mission&&!e.dead&&e.kind==='salvage');
  const relay=world.find(e=>e.mission&&!e.dead&&e.kind==='beacon');
  const berth=!p.mission&&!p.port?valeDispatch()?.berth:null;
  const links=[];
  if(loot?.tractor)drawSalvageTractor({beam(a,b,color,width,opt){
   if(opt?.loot===loot)links.push([a,b]);
  }});
  return {mode,chapter:p.chapter,kind:step()?.kind,count:p.mission?.n,system:p.system,port:p.port,
   credits:p.credits,kills:p.kills,hull:p.hull,shield:p.shield,bots:p.bots,bats:p.bats,missiles:p.missiles,
   pilot:p.port?null:[flight.pos,flight.yaw,flight.pitch,flight.roll],
   berth:berth&&[DisplayNames.text(berth.name),Math.round(dist(berth.pos,flight.pos))],
   target:obj()?.name,cutterLock:target()?.cutterSlot,relay:relay&&[relay.pos,relay.yaw,relay.pitch],
   wing:cutters().map(e=>[e.pos,e.vel,e.yaw,e.pitch,e.roll,e.health,e.shield,e.model]),
   receipt:loot&&[loot.pos,loot.tractor,!!flight.tractorTargets?.has(loot)],links};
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
  if(resume&&['approach','duel','last','tow','handoff','dispatch'].includes(name)){
   load(json);event('resume '+name);
  }
 }
 function accept(){
  if(valeDispatch()?.title!==Story[p.chapter].title)throw Error('No next assignment at '+p.port);
  doAction('dock:dispatch');
  if(!ui.innerHTML.includes('data-action="acceptstory"'))throw Error('No accept button');
  doAction('acceptstory');
 }
 function begin(json,reload){
  resume=reload;load(json);
  if(mode!=='station'||p.slot!=='register'||p.mission||p.chapter!==3||
    p.port!==Story[2].steps.at(-1).targetName)throw Error('Expected a 3-dispatch.json pilot from Willow Reach');
  event('Under Seal paid');accept();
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
 function tick(){
  keys.clear();index++;
  if(mode==='cine'){
   if(!cinema)throw Error('Missing briefing');
   cues.push(cinema.number);advanceScene();return;
  }
  if(mode==='station'){
   if(flight.portRequest){updatePortDeparture(dt);elapsed+=dt;return}
   if(p.chapter!==4||p.mission)throw Error('Unexpected berth '+p.port);
   checkpoint('dispatch');accept();return;
  }
  if(mode==='approach'){approachFrame(dt);elapsed+=dt;return}
  if(mode!=='flight')throw Error('Lost pilot at '+mode+' / '+JSON.stringify(events.slice(-4)));
  if(p.chapter===4&&p.mission?.index===4){
   if(step()?.kind!=='escort'||!valeHelmControl())throw Error('No order for Half Fare');
   checkpoint('fare');return;
  }
  const local=p.mission?.system===p.system,kind=step()?.kind;
  if(!p.mission){
   if(p.chapter!==4||valeDispatch()?.title!==Story[4].title)throw Error('No follow-up');
   checkpoint('handoff');
  }else if(!local)checkpoint('launch');
  else{
   checkpoint(kind);
   if(kind==='scan'&&flight.speed>0&&dist(obj().pos,flight.pos)<260)checkpoint('approach');
   if(kind==='salvage'&&obj()?.tractor?.haul>0&&obj().tractor.haul<.7)checkpoint('tow');
  }
  if(kind==='kill'&&local){
   if(cutters().some(e=>e.health<e.maxHealth||e.shield<e.maxShield))checkpoint('duel');
   if(p.mission.n===1)checkpoint('two');
   if(p.mission.n===2)checkpoint('last');
   engage();
  }else{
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
  const seconds=local||!p.mission?dt:.1;
  updateFlight(seconds);elapsed+=seconds;
  minHull=Math.min(minHull,p.hull);minShield=Math.min(minShield,p.shield);
 }
 function run(){
  for(let i=0;i<24000&&!checkpoints.has('fare');i++)tick();
  if(!checkpoints.has('fare'))throw Error('Stalled '+JSON.stringify(events.slice(-5)));
  return JSON.stringify({events,cues,losses,minHull,minShield,resume,next:valeHelmControl()?.label});
 }
 return {begin,load,run,state};
}
function compare(name,{json,state}){
 const {run,context}=game({startFree:false});
 context.data=json;
 run('const test=('+pilot.toString()+')();test.load(data)');
 const after=JSON.parse(run('JSON.stringify(test.state())'));
 const changed=Object.keys({...state,...after}).filter(k=>JSON.stringify(state[k])!==JSON.stringify(after[k]));
 if(name==='tow'){
  // No second tractor command. The one active case must arrive and pay
  // exactly once even when the game starts from an empty VM.
  run(`for(let i=0;i<240&&mode==='flight'&&step()?.kind==='salvage';i++)updateFlight(1/120);
   while(mode==='cine')advanceScene()`);
  if(!run('p.chapter===4&&!p.mission&&p.credits===JSON.parse(data).credits+Story[3].reward'))
   changed.push('receipt payment');
 }
 const drift=(a,b)=>a&&b?Math.round(100*Math.hypot(...a.map((v,i)=>v-b[i])))/100:undefined;
 return {name,relay:drift(state.relay?.[0],after.relay?.[0]),
  berth:state.berth&&[state.berth,after.berth],
  wing:state.wing.map((e,i)=>drift(e[0],after.wing[i]?.[0])),
  damage:state.wing.map((e,i)=>[e.slice(5,7),after.wing[i]?.slice(5,7)]),changed};
}
export function flyBid({from,out,resume=false}){
 if(out)assert.ok(statSync(out).isDirectory(),'Expected a directory for exported pilots');
 const spoken=[],checkpoints=new Map(),{context,run}=game({startFree:false,spoken});
 context.exportStage=(name,json,state)=>checkpoints.set(name,{json,state:JSON.parse(state)});
 context.data=readFileSync(from,'utf8');
 run('const test=('+pilot.toString()+')();test.begin(data,'+resume+')');
 const report=JSON.parse(run('test.run()',180000));
 report.restores=Array.from(checkpoints,([name,point])=>compare(name,point));
 const bank=run('VoiceBank'),[auction,fare]=run('Story.slice(3,5)');
 const orders=auction.steps.map(s=>{const [speaker,line]=s.radio.split(' — ');return {speaker,line}});
 report.voices=[...auction.scenes,...orders,...auction.outro,...fare.scenes].map(({speaker,line})=>{
  const clip=bank.clips[bank.key(line,speaker)];
  return {speaker,line,recorded:!!clip&&statSync(clip,{throwIfNoEntry:false})?.size>0,
   reached:spoken.some(cue=>cue.speaker===speaker&&cue.line===line)};
 });
 const at=name=>{
  assert.ok(checkpoints.has(name),'Missing '+name+' checkpoint');
  return checkpoints.get(name).state;
 };
 const start=at('launch'),paid=at('handoff'),dock=at('dispatch');
 assert.doesNotMatch(JSON.stringify([report.events,report.losses,report.next]),/\bundefined\b/);
 const wing=auction.steps.find(s=>s.kind==='kill');
 assert.deepEqual(report.losses.map(e=>e.name).sort(),
  Array.from({length:wing.count},(_,i)=>wing.enemyName+' '+(i+1)).sort());
 for(const cue of report.voices)assert.ok(cue.reached&&cue.recorded,'Missing recording or call for '+cue.line);
 assert.deepEqual(report.cues,[4,4,4,4,4,4,5,5,5]);
 assert.equal(report.losses.length,3);
 for(const [name,left] of [['kill',3],['duel',3],['two',2],['last',1],['salvage',0]])
  assert.equal(at(name).wing.length,left,'Unexpected cutter count at '+name);
 const kills=report.losses.filter(e=>e.playerCredit).length;
 assert.equal(paid.kills-start.kills,kills);
 assert.equal(paid.credits,start.credits+kills*(85+3*12)+auction.reward);
 assert.equal(dock.credits,paid.credits);
 assert.equal(at('fare').credits,paid.credits);
 report.failures=report.restores.filter(r=>r.changed.length).map(r=>r.name+' changed '+r.changed.join(', '));
 if(checkpoints.has('tow')){
  assert.ok(at('tow').receipt[2]);
  assert.equal(at('tow').links.length,1);
  assert.equal(paid.links.length,0);
 }else report.failures.push('Receipt collected without a live tractor beam');
 if(out)for(const [name,{json}] of checkpoints)writeFileSync(join(out,'4-'+name+'.json'),json,{flag:'wx'});
 return report;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const {values,positionals}=parseArgs({options:{from:{type:'string'},resume:{type:'boolean'}},allowPositionals:true});
 assert.ok(values.from&&positionals.length<=1,'Use --from=3-dispatch.json [--resume] [directory]');
 const report=flyBid({...values,out:positionals[0]});
 console.log(JSON.stringify(report,null,2));
 if(report.failures.length){
  console.error(report.failures.join('\n'));
  process.exitCode=1;
 }
}
