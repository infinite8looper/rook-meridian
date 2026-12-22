#!/usr/bin/env node
// Fly from the captain's table using the real helm, combat and station
// actions. A fixed-step simulation replaces rendering. No waypoint skips,
// combat edits or forced mission transitions after loading the pilot.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';

const [site,branch='both',seed='Pale relief']=process.argv.slice(2);
if(!site||!['both','leader'].includes(branch))throw Error('Supply a --copper review directory and optional both or leader');
const page=await readFile(join(site,'review-starts.html'),'utf8');
const data=page.match(/for\(const \{title,note,pilot,action,id\} of (\[.*\])\)\{/);
const pilot=data&&JSON.parse(data[1]).find(start=>start.id==='stridertable')?.pilot;
assert.ok(pilot?.slot==='classic'&&pilot.passageStatement==='read'&&pilot.mission.advancePaid===3000);
// The freight outcome is fixed before this chapter checkpoint. Iona's
// last signed scan survives her loss when Rook secured it at the border.
pilot.passageArrival=branch;
if(branch==='leader')pilot.mission.passage.lost=['wing'];
const {run,storage}=game({startFree:false});
storage.set(run("slotKey('classic')"),JSON.stringify(pilot));
run(`
 Math.random=seeded(${JSON.stringify(seed)});
 mountViewer=updateFlightConsole=renderBerthView=renderPortVista=()=>{};
 showHome();doAction('slot:classic');renderer.cam=null;
 function table(key){doAction('captain:'+key)}
 table('open');table('next');table('next');table('clock-'+p.greyfinTrace.readings.indexOf('−11:00'));
 table('next');table('next');table('next');table('attach');table('next');table('duty');
 for(let i=0;i<4;i++)table('next');
 const startCredits=p.credits, startKills=p.kills;
 doAction('launch');
 let joined=false,lastLaunch=-5,requested=false;const called=new Set();
 function reliefHelm(){
  const st=step(),s=p.mission?.sunwardFlight,d=p.mission?.defense;
  if(st?.kind==='cruiserRun'&&!joined){
   keyFlight('KeyN',{});keyFlight('F4',{});joined=true;
  }
  if(s?.air)called.add(s.air);
  if(st?.kind==='stationDefense'&&d.phase==='battle'){
   if(!target()?.defenseFoe||target().dead){
    if(obj()?.defenseFoe)keyFlight('KeyN',{});else keyFlight('KeyR',{});
   }
   if(!target()?.defenseFoe)return;
   if(flight.auto!==target().id&&canTrackContact(target()))pilotCommand('goto');
   if(flight.consolePage!=='Combat')setConsolePage('Combat');
   if(!consoleHeld('KeyJ'))beginConsoleHold('key','KeyJ');
   if(p.missiles&&simTime-lastLaunch>1.4&&missileReadiness(missileTarget())==='MISSILE READY'){
    lastLaunch=simTime;keyFlight('KeyQ',{});
   }
   if(p.shield<maxShield()*.38&&p.bats)keyFlight('KeyF',{});
   if(p.hull<maxHull()*.52&&p.bots)keyFlight('KeyG',{});
  }
  if(st?.kind==='standDown'&&!requested){
   if(flight.consolePage)setConsolePage('close');
   keyFlight('KeyN',{});keyFlight('F3',{});requested=true;
  }
 }
 const hp=e=>e?Math.ceil(e.health):null;
 function watch(){
  const s=p.mission?.sunwardFlight,d=p.mission?.defense,lead=returnShip('cruiser0');
  return {mode,step:step()?.kind,phase:d?.phase==='battle'?d.phase:s?.phase,air:s?.air,auto:flight.autoMode,
   obj:obj()?.name,target:target()?.name,gap:lead&&Math.round(dist(lead.pos,flight.pos)),port:Math.round(dist(flight.pos,defenseStation().pos)),
   flagship:hp(lead),guard:hp(defenseVessel('guard')),hull:Math.ceil(p.hull),missiles:p.missiles,kills:p.kills-startKills,
   foes:defenseHostiles().length,loss:s?.lost,order:assignmentText(),watch:p.paleWatch};
 }
`);
assert.ok(run("step()?.kind==='cruiserRun'&&p.greyfinTrace?.signed&&p.greyfinRecord==='"+(branch==='leader'?'lastScan':'scan')+"'"));
let state;
for(let elapsed=5;elapsed<=650;elapsed+=5){
 state=run(`(()=>{
  for(let n=0;n<150&&(mode==='flight'||mode==='approach');n++){
   if(mode==='approach'){approachFrame(1/30);continue}
   if(n%6===0)reliefHelm();
   // The VM has no draw loop. The docking camera starts at the pilot's seat.
   if(!p.mission||step()?.kind==='standDown')renderer.cam={eye:flight.pos,basis:flight.direction,fov:1.05};
   updateFlight(1/30);
  }
  return watch();
 })()`);
 console.log(elapsed,JSON.stringify(state));
 if(!['flight','approach'].includes(state.mode))break;
}
assert.equal(state.mode,'station');
console.log(run("[p.paleWatch,Array.from(called),p.credits-startCredits]"));
assert.ok(run("atPaleWatch()&&!p.mission&&p.greyfinTrace.signed"));
assert.ok(run("['wardOpen','recall','mayday','divert','entry','gate'].every(c=>called.has(c))"));
assert.ok(run("p.paleWatch.balance+p.paleWatch.deduction===3000&&p.credits-startCredits===p.paleWatch.balance+(p.kills-startKills)*90"));
assert.match(run("greyfinFreightReceipt()"),branch==='leader'?/Iona’s sister/:/Iona has the correction/);
run(`
 const rescueFunds=p.credits;
 doAction('dock:paleWatch');doAction('palecopy:yard');
 save();startPilot('classic');doAction('dock:dispatch');
`);
assert.ok(run("p.credits===rescueFunds&&p.paleWatch.copy==='yard'&&jobs()[0].paleSearch"));
run(`
 const origin=jobs()[0].paleSearch;
 doAction('job:0');
 if(mode==='station'&&!flight.portRequest)doAction('launch');
 // Let any ships already in the launch queue clear the lock.
 for(let i=0;i<3600&&mode==='station'&&flight.portRequest;i++)updatePortDeparture(1/30);
`);
assert.ok(run("p.mission?.def.paleSearch===origin"));
for(let elapsed=5;elapsed<=600;elapsed+=5){
 state=run(`(()=>{
  for(let n=0;n<150&&(mode==='flight'||mode==='approach');n++){
   if(mode==='approach'){approachFrame(1/30);continue}
   renderer.cam={eye:flight.pos,basis:flight.direction,fov:1.05};
   if(n%6===0){
    const helm=surveyHelmControl();
    if(helm)doAction(helm.action);
   }
   updateFlight(1/30);
  }
  return {mode,step:step()?.kind,auto:flight.autoMode,goal:obj()?.name,selected:target()?.name,
   scanned:Object.keys(p.mission.fieldSurvey?.readings||{}),distance:obj()&&Math.round(dist(flight.pos,obj().pos)),order:assignmentText()};
 })()`);
 console.log('suit',elapsed,JSON.stringify(state));
 if(!['flight','approach'].includes(state.mode))break;
}
assert.equal(state.mode,'station');
assert.equal(state.scanned.length,3);
assert.ok(run("surveyDeskReady()&&p.mission.fieldSurvey.survivor"));
run("doAction('dock:dispatch');for(const key of ['mina','tag','jori'])doAction('surveyhandoff:'+key);save();startPilot('classic')");
assert.ok(run("p.paleWatch.rescue===origin&&p.credits===rescueFunds+4600&&p.contracts===1&&!p.mission&&p.greyfinTrace.signed&&p.paleWatch.copy==='yard'"));
console.log('Rescued',run("origin"),'survivor · +4600 cr, retained through Continue.');
