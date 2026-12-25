import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function landWithPlans(rank=17,open=true){
 const {run}=game();
 run(`mountViewer=()=>{};renderer.card=()=>{};p=newPilot('classic');
 Object.assign(p,{rank:${rank},chapter:9,system:'Hamburg',port:null,kesselPlans:'Rook',credits:3400});
 p.mission={source:'story',index:9,n:0,system:p.system,step:12,kesselRevision:2};
 save();startPilot('classic');const ferry=laneRoutePort(ferryName);
 flight.pos=berthFrame(ferry).exit.slice();flight.vel=[0,0,0];maneuver('dock',ferry);finishApproach();
 doAction('dock:kessel');while(p.mission)doAction('kessel:next');`);
 // The carrier has crossed, but the briefing waits for the pilot.
 assert.equal(run('lastPortTab'),'concourse');
 assert.equal(run('__spoken.filter(note=>note.line===rescueTalk.bunk[1]).length'),0);
 if(open)run("doAction('dock:president')");
 return run;
}

test('the Texas carrier offer starts when the pilot speaks to Orrel and keeps unaccepted lines on reload',()=>{
 const run=landWithPlans();
 assert.equal(run('pilotRank()'),17);
 assert.ok(run("p.port===ferryName&&p.system==='Texas'&&lastPortTab==='president'&&rescueLine('brief')==='bunk'"));
 assert.equal(run("__spoken.filter(note=>note.line===rescueTalk.bunk[1]).length"),1);
 run("doAction('launch')");
 assert.equal(run('mode'),'station');
 while(run("rescueLine('brief')")!=='offer'){
  const text=run('ui.innerHTML');
  run("startPilot('classic')");
  assert.equal(run('ui.innerHTML'),text);
  run("doAction('president:next')");
 }
 run("startPilot('classic')");
 assert.ok(run("lastPortTab==='president'&&rescueLine('brief')==='offer'&&!p.mission"));
 assert.equal(run("p.rep['The Order']"),90);
 assert.equal(run('p.credits'),13400);
 assert.equal(run('vigilRescueLog()'),'');
 assert.match(run('ui.innerHTML'),/Guns [0-9]+[/][0-9]+ · Batteries .* · Nanobots /);
});

test('the Chapter Ten handoff preserves an older pilot’s existing promotion',()=>{
 const run=landWithPlans(19);
 run("startPilot('classic')");
 assert.equal(run('pilotRank()'),19);
});

test('refitting, returning to the decision and signing preserve cash, conditions and the first launch clearance',()=>{
 const run=landWithPlans();
 run(`while(rescueLine('brief')!=='offer')doAction('president:next');
 const cash=p.credits;p.rank=17;doAction('president:later');startPilot('classic');
 `);
 assert.ok(run("lastPortTab==='concourse'&&!p.mission&&p.rep['The Order']===90&&p.credits===cash"));
 run("doAction('dock:outfit');doAction('dock:concourse')");
 assert.equal(run('lastPortTab'),'concourse');
 run("doAction('dock:president');startPilot('classic')");
 assert.ok(run("lastPortTab==='president'&&rescueLine('brief')==='offer'"));
 run("doAction('president:sign');startPilot('classic')");
 assert.ok(run("p.rank===17&&lastPortTab==='president'&&rescueLine('brief')==='lead'&&p.rep['The Order']===60&&p.rep['Liberty Navy']===-90&&p.credits===cash"));
 run("for(let i=0;i<55;i++)log('Fuel receipt '+i);save();startPilot('classic');logPage()");
 assert.match(run('ui.innerHTML'),/Night Ferry · The presidential dispatch/);
 run("stationPage('concourse');doAction('president:next');startPilot('classic');doAction('dock:outfit');doAction('launch');finishApproach()");
 assert.ok(run("mode==='flight'&&expeditionLeg()==='rescueDeparture'&&expeditionShip('ward')&&expeditionShip('kade')"));
 run("const hole=rescuePortal();flight.pos=V.add(hole.pos,[70,0,0]);focusId=hole.id;keyFlight('F3',{})");
 assert.ok(run("p.rank===17&&!transit&&expeditionState().vigilDeparture.waiting&&!expeditionCrossing(hole)"));
});

test('an older Texas offer bookmark still opens the refit deck and can be accepted once',()=>{
 const run=landWithPlans();
 run("p.rescueBookmark='offer';delete p.rescueOfferOpen;save();startPilot('classic')");
 assert.ok(run("lastPortTab==='concourse'&&!p.mission"));
 run("doAction('dock:president');doAction('president:sign');doAction('president:sign')");
 assert.ok(run("p.mission.index===10&&rescueLine('brief')==='lead'&&p.credits===13400"));
});

test('the briefing waits through a reload, a shop visit and a tour of the deck',()=>{
 const run=landWithPlans(17,false);
 run("startPilot('classic')");
 assert.equal(run('lastPortTab'),'concourse');
 assert.match(run("ui.innerHTML"),/dock:president[^>]*>Speak to Orrel/);
 run("doAction('dock:outfit');doAction('dock:concourse')");
 assert.equal(run('lastPortTab'),'concourse');
 run("doAction('dock:president')");
 assert.equal(run("rescueLine('brief')"),'bunk');
 // A save from the version that opened the briefing by itself keeps its line.
 run("p.rescueBookmark='terms';delete p.rescueOfferOpen;save();startPilot('classic')");
 assert.ok(run("lastPortTab==='president'&&rescueLine('brief')==='terms'"));
});
