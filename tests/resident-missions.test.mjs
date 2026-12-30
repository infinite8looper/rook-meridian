import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function barPilot(slot='free'){
 const {run}=game();
 run(`mountViewer=()=>{};renderPortVista=()=>{};p=newPilot('${slot}');
 p.system='Omicron Theta';p.port='Freeport 9';spawnLocal();mode='station';
 const hunter={id:'ew0401_bounty_002_f',name:'Tracker Mina Arata',faction:'Bounty Hunters Guild',misn:[8.110100,15.197413]};
 const offer=(giver=hunter,key='bar/0/0',occupied=[])=>residentMissionOffer(giver,seeded(key),key,occupied);`);
 return run;
}

test('a personal offer uses the individual misn range and shares reserved objectives with the public terminal',()=>{
 const run=barPilot();
 run(`const posted=terminalJobs(),region=dispatchReachableSites(hunter.faction),signed=offer();
 const otherHunter={...hunter,id:'ew0401_bounty_001_f',name:'Hunter Sela Ward',misn:[2.30961,3.16163]};`);
 assert.ok(run("signed.difficulty>=Math.fround(hunter.misn[0])&&signed.difficulty<=Math.fround(hunter.misn[1])&&signed.employer===hunter.faction"));
 assert.ok(run("signed.reward===terminalReward(signed.difficulty,signed.terminalType)&&signed.barPatron.base===p.port&&signed.barPatron.id===hunter.id"));
 assert.ok(run("!posted.some(j=>j.terminalZone.id===signed.terminalZone.id)&&JSON.stringify(terminalJobs())===JSON.stringify(posted)"));
 assert.equal(run("offer(otherHunter,'other',region.map(s=>s.id))"),null);
 assert.ok(run(`Array.from({length:30},(_,i)=>offer(otherHunter,'different/'+i)).filter(Boolean).some(j=>j.barPatron.id===otherHunter.id&&j.difficulty<=Math.fround(3.16163)&&j.difficulty>=Math.fround(2.30961))`));
 assert.equal(run("offer({...hunter,misn:null})"),null);
 run("p=newPilot('classic');p.system='Omicron Theta';p.port='Freeport 9';spawnLocal();");
 assert.equal(run('offer()'),null);
});

test('a newly seated patron leaves existing postings intact and reserves their own target on a terminal refresh',()=>{
 const run=barPilot();
 run(`p.hullRegistry=1203;const before=JSON.stringify(terminalJobs());
 for(let i=0;i<60&&!p.quietBar?.regulars?.some(r=>r.offer?.job);i++){quietEnterRoom('concourse');quietEnterRoom('bar')}
 const privateJobs=quietResidentJobZones();`);
 assert.ok(run('privateJobs.length>0'));
 assert.equal(run('JSON.stringify(terminalJobs())===before'),true);
 run(`p.dispatchRefresh=(p.dispatchRefresh||0)+1;const refreshed=terminalJobs();
 quietEnterRoom('concourse');save();doAction('slot:free');`);
 assert.ok(run('refreshed.every(j=>!privateJobs.includes(j.terminalZone.id))'));
 assert.equal(run('JSON.stringify(terminalJobs())===JSON.stringify(refreshed)'),true);
});

test('personal mission retries only a failed vignette and stops immediately on permanent failures',()=>{
 const run=barPilot();
 run(`const actual=terminalOffer;let count=0;terminalJobs=()=>[];
 terminalOffer=()=>{count++;return undefined};`);
 assert.equal(run('offer()'),null);
 assert.equal(run('count'),5);
 run("count=0;terminalOffer=()=>{count++;return null}");
 assert.equal(run('offer()'),null);
 assert.equal(run('count'),1);
 run("count=0;terminalOffer=(...args)=>++count<=2?undefined:actual(...args)");
 assert.ok(run('offer()'));
 assert.equal(run('count'),3);
});

test('the speaker rechecks neutral standing, location, active work and the signed passage',()=>{
 const run=barPilot();
 run(`p.rep[hunter.faction]=-.01;const signed=offer();
 const posted=terminalJobs().find(j=>j.employer===hunter.faction);`);
 assert.ok(run("signed&&posted&&!contractRestriction(posted)&&!!residentMissionRestriction(signed)"));
 assert.equal(run("startMission('job',0,signed)"),false);
 assert.equal(run('p.mission'),null);
 run("p.rep[hunter.faction]=0");
 assert.equal(run('contractRestriction(signed)'),'');
 run("p.mission={source:'job',def:posted}");
 assert.equal(run("startMission('job',0,signed)"),false);
 assert.ok(run('p.mission.def===posted'));
 run("p.mission=null;p.port='Other berth'");
 assert.ok(run('residentMissionRestriction(signed)'));
 run("p.port='Freeport 9'");
 assert.ok(run("residentMissionRestriction({...signed,system:'Alaska'})"));
});

test('an already drawn personal invitation rechecks the real gate permit on signing',()=>{
 const run=barPilot();
 // A temporary issuing dock stands 100 m from the original Texas gate. The
 // destination zone, reciprocal solar, clearance and route code are unchanged.
 run(`p=newPilot('free');p.system='New York';p.port='Range fixture';
 const mouth=dispatchSourcePassages('New York').find(e=>e.kind==='gate'&&e.destination==='Texas');
 dispatchSourceDocks[p.port]=[p.system,V.add(mouth.pos,[100,0,0])];
 const reachable=dispatchReachableSites(hunter.faction).find(site=>site.system==='Texas');
 const signed={barPatron:{base:p.port,id:hunter.id},origin:p.system,system:reachable.system,terminalZone:reachable,employer:hunter.faction};
 p.rep[hunter.faction]=0;`);
 assert.equal(run('residentMissionRestriction(signed)'),'');
 run("p.slot='classic';p.chapter=0;p.storyWork={chapter:0}");
 assert.match(run('residentMissionRestriction(signed)'),/route/i);
 run('p.concordClearance=true');
 assert.equal(run('residentMissionRestriction(signed)'),'');
});

test('the pilot retains the individual giver across an airborne Continue and records each outcome only against that giver',()=>{
 for(const outcome of ['success','failed','abandoned']){
  const run=barPilot();
  run(`const job=offer(),balance=p.credits;startMission('job',0,job);finishApproach();
  const history=()=>p.residentHistory['Freeport 9'];
  if(history()[hunter.id].missionResult!=='active')throw Error('Missing acceptance');
  save();doAction('slot:free');`);
  assert.ok(run("p.mission.def.barPatron.id===hunter.id&&p.mission.employer===hunter.faction&&p.mission.def.key===job.key"));
  if(outcome==='success'){
   run(`flight.pos=obj().pos.slice();updateBounty(.01);
   while(!p.mission.terminalClosing){const e=world.find(e=>!e.dead&&e.bountySlot!=null);if(!e)throw Error('Missing opponent');hurt(e,1e6,1e6,'laser',true)}`);
   assert.ok(run('p.credits===balance'));run('updateRadio(5.002)');
   assert.ok(run('p.credits===balance+job.reward&&p.contracts===1'));
  }else if(outcome==='failed')run("failContract('The flight escaped.');updateRadio(5.002)");
  else run("abandonContract()");
  assert.equal(run("p.mission"),null);assert.equal(run("history()[hunter.id].missionResult"),outcome);
  assert.equal(run("history().ew0401_bounty_001_f?.missionResult"),undefined);
  run("save();doAction('slot:free')");
  assert.equal(run("history()[hunter.id].missionResult"),outcome);
 }
});
