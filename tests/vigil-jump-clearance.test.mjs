import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function launch() {
 const {run}=game();
 run(`mountViewer=()=>{};renderer.card=()=>{};p=newPilot('classic');
  Object.assign(p,{chapter:10,system:'Texas',port:ferryName,ferryCrossed:true,
   campaignPorts:[{name:ferryName,system:'Texas',type:'station',carrier:true,owner:'The Order'}]});
  spawnLocal();stationPage('concourse');doAction('dock:president');
  while(rescueLine('brief')!=='offer')doAction('president:next');
  doAction('president:sign');doAction('president:next');doAction('launch');finishApproach();
  let hole=rescuePortal(),s=expeditionState(),r=s.vigilDeparture;
  function tick(){updateRadio(.1);updateRescueFlight(.1)}
  function waitFor(test){for(let i=0;i<1800&&!test();i++)tick();if(!test())throw Error('Flight radio timed out')}
  function formUp(){flight.pos=V.add(hole.pos,[70,0,0]);for(const [i,role] of ['ward','kade'].entries())
   expeditionShip(role).pos=V.add(hole.pos,[20,i*55,40]);}
  function restore(){save();startPilot('classic');hole=rescuePortal();s=expeditionState();r=s.vigilDeparture}
  function request(){focusId=hole.id;keyFlight('F3',{})}
  function jump(){while(transit)updateFlight(.05)}
 `);
 return run;
}

test('a held jump request survives reload and releases the assembled wing when Ward finishes his third call',()=>{
 const run=launch();
 run(`waitFor(()=>radio?.flightOrder==='parcel');formUp();request();restore();`);
 assert.ok(run("r.waiting&&!transit&&!r.heard.includes('parcel')&&!expeditionCrossing(hole)"));
 run(`waitFor(()=>!!transit)`);
 assert.ok(run("r.heard.at(-1)==='parcel'&&s.phase==='course'&&expeditionCrossing(hole)&&!r.waiting"));
 for(const duration of [.3,.8]){
  run(`updateFlight(${duration});var poseBefore=[...flight.pos,...flight.vel,transit.age];restore()`);
  assert.ok(run("transit.e===hole&&poseBefore.every((n,i)=>Math.abs(n-[...flight.pos,...flight.vel,transit.age][i])<1e-9)"));
 }
 run('jump();save();startPilot(\'classic\')');
 assert.ok(run("p.system==='New York'&&expeditionLeg()==='rescueAmbush'&&expeditionShip('kade')&&expeditionShip('ward')"));
 assert.ok(run(`['bearing','lip','three'].every(key=>{const [speaker,line]=rescueTalk[key];
  const clip=VoiceBank.clips[VoiceBank.key(line,speaker)].split('/').pop().replace('.mp3','');
  return p.transmissions.filter(([id,system])=>id===clip&&system==='Texas').length===1})`));
});

test('the pilot can issue a fresh F3 after clearance, wait for a missing wingmate, or hear the later navigation order',()=>{
 const run=launch();
 run(`waitFor(()=>r.heard.includes('parcel'));restore();formUp();
  expeditionShip('ward').pos=V.add(hole.pos,[500,0,0]);request();`);
 assert.ok(run("r.waiting&&!transit&&expeditionCrossing(hole)&&!r.heard.includes('three')"));
 run(`manualFlight();formUp();waitFor(()=>r.heard.includes('three'));`);
 assert.ok(run("s.phase==='open'&&!r.waiting&&!transit"));
 assert.match(run("rescueOrders()[1]"),/N → F3.*Kade and Ward/);
 run("focusId=null;keyFlight('KeyN',{})");
 assert.ok(run("target()===hole&&rescueHelmControl()?.label==='Cross to Meridian'"));
 run("keyFlight('F3',{});jump()");
 assert.ok(run("p.system==='New York'&&expeditionLeg()==='rescueAmbush'"));
});
