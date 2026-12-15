// Follow real station crews from first contact to a saved interception.
// Passing an output directory writes isolated pilots for a browser review.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {game,portableFormat} from './seed-chapter.mjs';

export function stationCall(key,folder){
 const storage=new Map(),{run}=game({storage});
 const pale=key==='pale';
 assert.ok(pale||key==='willow');
 const setup=`const watch=riftWatches.find(w=>w.key==='rift/${key}');
 const hub=laneRoutePort(watch.port);
 const wing=()=>world.filter(e=>e.saffronPatrol===watch.key&&!e.dead);`;
 run(`Math.random=seeded('watch-${key}');p=newPilot('free');p.hullRegistry=3;arrive('Omega-3');
 ${setup}
 flight.pos=V.add(hub.pos,[-700,400,420]);flight.vel=[0,0,0];flight.raiderSeed=414;
 updateSaffronPatrols(.1);introduceRaider();
 const raid=world.find(q=>q.ambientRaider);
 focusId=${pale?'raid':'hub'}.id`);
 assert.ok(run("wing().length===2&&wing().every(q=>dist(q.pos,flight.pos)>3100)&&isHostile(raid)"));
 function capture(play,label){
  if(!folder)return;
  const pilot=JSON.parse(play("save();localStorage.getItem(slotKey('free'))"));
  mkdirSync(folder,{recursive:true});
  writeFileSync(join(folder,key+'-'+label+'.json'),JSON.stringify({format:portableFormat,pilot})+'\n',{flag:'wx'});
 }
 capture(run,'alarm');
 run(pale?"consoleCommand('BracketRight')":"keyFlight('KeyP',{})");
 assert.ok(run("p.saffronPatrols.riftCall?.slot===raid.pirateSlot&&raid.pirateSlot&&radio.line.includes('has your signal')"));
 assert.ok(run(pale?"focusId===raid.id":"focusId===hub.id"));
 const advance=`function advance(n){
  const dt=.05;
  for(let i=0;i<n&&mode==='flight';i++){
   const ships=wing(),before=ships.map(e=>e.pos.slice());
   simTime+=dt;worldClock+=dt;updateFlight(dt);
   for(const [j,e] of ships.entries()){
    if(dist(before[j],e.pos)>35)throw Error('Watch skipped flight');
    if(sweepFlightSolids(before[j],e.pos,dt,{craft:e,radius:14,solids:[hub]}))throw Error('Station contact');
   }
   if(ships.includes(npcOpponent(raid)))return true;
  }
  return false;
 }`;
 run(advance);
 assert.equal(run("advance(55)"),false);
 const pose="JSON.stringify([flight.pos,raid.pos,raid.vel,p.saffronPatrols.riftCall,wing().map(e=>[e.patrolSlot,e.patrolLeg,e.pos,e.vel])])";
 const course=run(pose);
 run("doAction('pause');doAction('saves');$('#saveName').value='Watch inbound';doAction('savepilot')");
 const read=game({storage,startFree:false}).run;
 read(`showHome();doAction('saves');doAction('loadpilot:'+namedPilotSaves()[0].id);
 ${setup}
 const raid=riftCallTarget(p.saffronPatrols.riftCall);
 ${advance}`);
 assert.equal(read(pose),course);
 assert.ok(read("advance(800)",120000));
 assert.ok(read("p.saffronPatrols.riftCall.engaged&&dist(npcOpponent(raid).pos,raid.pos)<530"));
 capture(read,'relief');
 const result=JSON.parse(read("JSON.stringify({key:watch.key,seconds:Math.round((60-p.saffronPatrols.riftCall.left)*100)/100,responding:npcOpponent(raid).name,hull:p.hull})"));
 read("raid.dead=true;updateRiftCall(.05)");
 assert.ok(read("!p.saffronPatrols.riftCall&&wing().length===2"));
 return result;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 for(const key of ['pale','willow'])console.log(stationCall(key,process.argv[2]));
}
