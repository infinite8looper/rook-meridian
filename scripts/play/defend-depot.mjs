#!/usr/bin/env node
// node scripts/play/defend-depot.mjs <review-opening --copper directory or URL> [--unattended|--from-launch]
// Read just the pilot from the review, then fly current source using real
// handlers. No teleport, direct damage, time skips or force-completed goals.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';

const [site,option,...extra]=process.argv.slice(2);
if(!site||extra.length||option&&!['--unattended','--from-launch'].includes(option))
 throw Error('Supply a --copper review build directory or URL and optional --unattended');
const unattended=option==='--unattended';
const full=option==='--from-launch';
const page='review-starts.html';
async function pilots(){
 if(!/^https?:/.test(site))return readFile(join(site,page),'utf8');
 const url=new URL(site);
 if(!url.pathname.endsWith('/'+page))url.pathname=url.pathname.replace(/\/?$/,'/')+page;
 const result=await fetch(url);
 if(!result.ok)throw Error('Could not read '+url+' ('+result.status+')');
 return result.text();
}
const data=(await pilots()).match(/for\(const \{title,note,pilot,action,id\} of (\[.*\])\)\{/);
const pilot=data&&JSON.parse(data[1]).find(start=>start.id===(full?'borderlaunch':'depotwatch'))?.pilot;
assert.ok(pilot?.slot==='classic','Generate the depotwatch review with review-opening.mjs --copper');
const {run,storage}=game({startFree:false});
storage.set(run("slotKey('classic')"),JSON.stringify(pilot));
run(`
 Math.random=seeded('Depot watch');
 mountViewer=updateFlightConsole=renderBerthView=renderPortVista=()=>{};
 showHome();doAction('slot:classic');
 // The stub renderer has a fixed camera at the system origin. Use the
 // normal cockpit fallback in fireFrame so guns aim along the pilot's sight.
 renderer.cam=null;
 const s=()=>passageState(),lead=()=>passageShip('lead'),wing=()=>passageShip('wing');
 let brokeAway=false,lastLaunch=-5,marked,encountered=0;
 function defend(){
  if(s().phase==='fight'){
   if(!brokeAway&&s().age>=9){
    consoleCommand('bridge/lead');consoleCommand('cover');consoleCommand('report');
    marked=target()?.passageRole;
    keyFlight('F4',{});
    if(!target()?.passageFoe||flight.auto||s().cover!=='lead')throw Error('Could not mark and break away');
    brokeAway=true;
   }
   if(!brokeAway)return;
   const t=target(),order=obj();
   // Follow the bridge reports and let distant attackers go.
   if(!t?.passageFoe||t.dead||(!passageOpponent(t)&&order?.passageFoe&&passageOpponent(order))||
      (dist(t.pos,flight.pos)>1200&&t!==order))keyFlight('KeyN',{});
   if(!target()?.passageFoe)return;
   if(flight.auto!==target().id&&canTrackContact(target()))pilotCommand('goto');
   if(flight.consolePage!=='Combat')setConsolePage('Combat');
   if(!consoleHeld('KeyJ'))beginConsoleHold('key','KeyJ');
   if(p.missiles&&simTime-lastLaunch>1.4&&missileReadiness(missileTarget())==='MISSILE READY'){
    lastLaunch=simTime;keyFlight('KeyQ',{});
   }
   if(p.shield<maxShield()*.38&&p.bats)keyFlight('KeyF',{});
   if(p.hull<maxHull()*.52&&p.bots)keyFlight('KeyG',{});
  }else if((brokeAway||${full})&&['travel','border','meet','hold'].includes(s().phase)){
   if(flight.consolePage)setConsolePage('close');
   const helm=passageHelmControl();
   if(helm)doAction(helm.action);
   const carrier=passageScanCandidate();
   if(carrier&&inInspectionRange(carrier))doAction('carrierscan');
  }
 }
 const hp=e=>e?Math.ceil(e.health):null;
 function watch(){
  const attackers=world.filter(e=>e.passageFoe&&!e.dead).length;
  encountered=Math.max(encountered,attackers);
  return {mode,phase:s().phase,mark:s().mark,age:Math.round(s().age),auto:flight.autoMode,
    following:getE(flight.auto)?.passageRole,selected:target()?.passageRole,
    alder:hp(lead()),iona:hp(wing()),rook:p.hull,missiles:p.missiles,kills:p.kills,
    attackers,encountered,marked,loss:s().depotLoss?.role};
 }
`);
if(full){
 run("doAction('launch');doAction('borderlaunch')");
 assert.ok(run("mode==='approach' && flight.sequence.kind==='launch'"));
}else assert.ok(run("mode==='flight'&&p.passageScanned&&s().mark===4&&s().phase==='travel'&&flight.auto===lead().id"));
let state;
for(let elapsed=5;elapsed<=(full?700:300);elapsed+=5){
 state=run(`(()=>{
  for(let n=0;n<150&&(mode==='flight'||mode==='approach');n++){
   if(mode==='approach'){approachFrame(1/30);continue}
   if(step()?.convoyStop)renderer.cam={eye:flight.pos,basis:flight.direction,fov:1.05};
   if(!${unattended}&&n%6===0)defend();
   updateFlight(1/30);
  }
  return watch();
 })()`);
 console.log(elapsed,JSON.stringify(state));
 if(full?!['flight','approach'].includes(state.mode):state.mode!=='flight'||state.mark>=6)break;
}
assert.equal(state.encountered,8);
if(unattended){
 assert.equal(state.mode,'dead');
 assert.ok(state.loss,'Expected a combat checkpoint and loss review');
}else if(full){
 assert.equal(state.mode,'station');
 assert.ok(run("passageDeskAvailable()&&p.passageScanned&&p.passageArrival==='both'&&p.mission.advancePaid===3000"));
 run("stationPage('concourse');doAction('freightdesk:read')");
 assert.equal(run('p.passageReply'),'read');
 run("doAction('freightdesk:continue');const paid=p.credits;save();startPilot('classic')");
 assert.ok(run("p.passageStatement==='read'&&p.credits===paid&&p.mission.advancePaid===3000"));
 console.log('Pale Reach · both shipments received · signed scan and single payment verified on Continue');
}else{
 assert.equal(state.mode,'flight');
 assert.ok(state.mark>=6&&state.marked&&state.attackers===0,'Failed to clear the depot and reach the fourth buoy');
 assert.ok(state.alder>0&&state.iona>0&&state.rook>0);
 assert.equal(state.auto,'formation');
 assert.equal(state.following,'lead');
}
