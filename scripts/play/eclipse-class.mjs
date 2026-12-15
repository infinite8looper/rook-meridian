// Follow the public Objective, Go To, Scan and Dock actions. The telescope
// measures each shot at the pilot position reached by the live autopilot.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {game} from './seed-chapter.mjs';

export function flyEclipse(out,hz=20){
 const {run}=game(),tick=s=>run(s,120000);
 tick(`Math.random=seeded('Reach launch');mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
  arrive('Cambridge');dockAt(laneRoutePort('Cambridge'));
  const snap=()=>JSON.stringify([mode,p.port,p.port?null:flight.pos.map(Math.round),chalkTarget()?.name,p.chalkClass?.frames,p.hull]);
  let elapsed=0;
  function fly(condition){
   for(let i=0;i<150*${hz};i++){
    if(condition())return true;
    gameClock+=1/${hz};elapsed+=1/${hz};
    if(mode==='station')updatePortDeparture(1/${hz});
    else if(mode==='approach')approachFrame(1/${hz});
    else if(mode==='flight')updateFlight(1/${hz});
    else break;
   }
   return !!condition();
  }`);
 const initial=tick("p.credits");
 function reach(condition){assert.ok(tick("fly(()=>"+condition+")"),tick("snap()"))}
 function record(name){
  const before=tick("snap()"),save=tick('save();localStorage.getItem(slotKey(p.slot))');
  if(out){
   writeFileSync(join(out,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot:JSON.parse(save)})+'\n',{flag:'wx'});
   console.log(name,tick('elapsed.toFixed(2)'),before);
  }
  tick("startPilot('free')");
  assert.equal(tick("snap()"),before,name);
 }
 assert.ok(tick("ui.innerHTML.includes('chalk:take')"));
 record('telescope');
 tick("doAction('chalk:take');doAction('launch')");
 reach("mode==='flight'");
 for(const [i,key] of ['west','total','east'].entries()){
  if(i===0)tick("doAction('log');doAction('chalk:select')");
  else tick("keyFlight('KeyN',{})");
  tick("keyFlight('KeyO',{})");
  assert.equal(tick("p.chalkClass.frames.length"),i);
  assert.ok(tick('target()?.chalkCamera'));
  tick("keyFlight('F2',{})");
  if(i===1){
   reach("flight.auto&&dist(flight.pos,target().pos)<2800");
   record('shadow');
   assert.ok(tick('getE(flight.auto)?.chalkCamera'));
  }
  reach('!flight.auto&&V.len(flight.vel)<10');
  record(key);
  tick("keyFlight('KeyN',{});keyFlight('KeyO',{})");
  assert.equal(tick('p.chalkClass.frames.at(-1)?.phase'),i===1?'Total':'Partial');
 }
 assert.ok(tick('p.chalkClass.frames[0].x<0&&p.chalkClass.frames[2].x>0'));
 tick("keyFlight('KeyN',{});keyFlight('F3',{})");
 reach("mode==='station'");
 record('negatives');
 assert.ok(tick("ui.innerHTML.includes('chalk:teach')"));
 tick("doAction('chalk:teach');doAction('chalk:teach')");
 assert.equal(tick('p.credits'),initial+2400);
 record('lesson');
 assert.ok(tick('p.chalkClass.taught&&!chalkTarget()&&Object.values(p.notebook).filter(e=>e.scholarBody).length===2'));
 assert.equal(tick('p.hull'),100);
 return tick('elapsed');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const folder=process.argv[2];if(folder)mkdirSync(folder,{recursive:true});
 console.log('Lesson complete in',flyEclipse(folder),'seconds');
}
