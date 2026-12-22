import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function gatePilot(saveFile){
 const storage=new Map();
 if(saveFile)storage.set('sirius.pilot.3.classic',readFileSync(saveFile,'utf8'));
 const {run}=game({storage,startFree:false});
 run('mountViewer=()=>{}');
 if(saveFile)run("startPilot('classic')");
 else run(`p=newPilot('classic');
 Object.assign(p,{chapter:3,system:'Magellan',wayfarerSurvey:1,gunOwned:[0,8],gunStock:{0:1,8:2},
  mounts:[0,8,8],bats:0,bots:3,missiles:0});
 p.mission={index:3,step:4,n:0,system:p.system,source:'story',departureRevision:2,commandVariant:true};
 spawnLocal(false,{e:{kind:'gate',portalIndex:0},previous:'New York',axis:V.basis()[2]});
 enterFlight()`);
 return run;
}

test('a lost warrant lead cannot start a new transmission or hold Bell out of the fight',()=>{
 const run=gatePilot();
 run(`const s=outlawState(),u=s.ice;
 s.lost.push('wing0');Object.assign(u,{battle:true,battleAt:1,aidContact:true,heard:['shelter'],calls:['driveOrder','decline']});
 updateIceBattleCalls(u,7,null);`);
 assert.deepEqual([...run('u.calls')],['join']);
 run("u.heard.push(u.calls.shift());updateIceBattleCalls(u,8,null)");
 assert.ok(run("u.joined&&!u.calls.length&&!u.heard.includes('receipt')"));
 assert.ok(run(`u.muster=true;buildIceInterception(s);
  iceOpponent(outlawShip('wing3'),s).outlawRole.startsWith('cutter')`));
});

test('a cutter reaching radio range after the last warrant does not issue a fresh challenge',()=>{
 const run=gatePilot();
 assert.ok(run(`const s=outlawState(),u=s.ice;
 s.lost.push('wing0');Object.assign(u,{battle:true,battleAt:0,departure:true,calls:['clearWrit','invite']});
 updateIceBattleCalls(u,12,{pos:flight.pos});
 !u.aidContact&&u.calls.join()==='clearWrit,invite'`));
});

test('a reply already in progress can finish across Continue without starting the next one',()=>{
 const run=gatePilot();
 run(`const s=outlawState(),u=s.ice;
 s.lost.push('wing0');Object.assign(u,{battle:true,battleAt:1,aidContact:true,muster:true,
  heard:['shelter'],calls:['decline','receipt'],orderRecording:{key:'decline',remaining:1.3}});
 save();startPilot('classic');
 const resumed=outlawState().ice;
 updateIceBattleCalls(resumed,15,null);
 playIceOrders(resumed)`);
 assert.ok(run("radio.flightOrder==='decline'&&Math.abs(radio.time-1.3)<1e-5&&resumed.calls.length===1"));
 run('updateRadio(2);playIceOrders(resumed);updateIceBattleCalls(resumed,17,null)');
 assert.ok(run("resumed.heard.includes('decline')&&resumed.calls.join()==='join'"));
});

// Set ROOK_ICE_PILOT to a raw step-four gate save to replay a real pilot
// in memory. The default starts at the same gate with a starter hull and
// three fitted guns. No movement, damage, dialogue or victories are scripted.
test('fly with Kade, track the warrants, fire the cockpit bank and dock at Lantern across saves',()=>{
 const run=gatePilot(process.env.ROOK_ICE_PILOT);
 assert.ok(run("mode==='flight'&&p.mission.step===4&&wayfarerHelmControl()?.key==='wing'"));
 run(`renderer.project=SpaceRenderer.prototype.project;
 const dt=.065,restoreAt=[12,33,65,115,162,195,232,248,260,275,300,330];
 const ice=()=>p.mission.outlaw.ice;
 let elapsed=0,tracked=0,dockRequested=false,last=-1;
 function status(){
  return JSON.stringify([p.mission.step,p.hull,p.shield,p.bots,p.bats,p.kills,ice().heard,
   p.mission.outlaw.lost,flight.autoMode,getE(flight.auto)?.name,target()?.name]);
 }
 function fly(){
  if(elapsed>=restoreAt[0]){
   restoreAt.shift();
   const before=status();save();startPilot('classic');
   if(mode==='approach')return;
   if(before!==status())throw Error('Changed on Continue at '+elapsed+' s '+before+' -> '+status());
  }
  const order=wayfarerHelmControl(),battle=ice().battle&&!ice().departure;
  if(order&&elapsed-last>.32&&(!battle||!getE(flight.auto)?.outlawFoe)){
   if(battle){keyFlight('KeyN',{});keyFlight('F2',{});tracked++}
   else {if(order.key==='dock')dockRequested=true;doAction(order.action)}
   last=elapsed;
  }
  if(battle&&!consoleHeld('KeyJ')){setConsolePage('Combat');beginConsoleHold(55,'KeyJ')}
  else if(!battle&&consoleHeld('KeyJ'))releaseConsole();
  if(p.hull<60&&p.bots)useSupply('bot');
  if(p.shield<34&&p.bats)useSupply('bat');
  renderer.cam={eye:flight.pos,basis:flight.direction,fov:1.02};
  updateRadio(dt);updateFlight(dt);
 }`);
 run("for(;elapsed<410&&mode==='flight'&&p.mission.step<=5;elapsed+=dt)fly()",180000);
 assert.ok(run("tracked>0&&dockRequested&&mode==='approach'&&flight.sequence.port.name==='Mactan Base'"));
 assert.ok(run("ice().joined&&ice().heard.includes('invite')&&p.mission.outlaw.lost.filter(role=>role.startsWith('wing')).length===8"));
 assert.ok(run("new Set(ice().heard).size===ice().heard.length"));
 run("finishApproach();save();startPilot('classic')");
 assert.ok(run("mode==='station'&&p.port==='Mactan Base'&&p.mission.step===5"));
});
