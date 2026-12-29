import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function battle(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1,port:'California Minor'});
 p.mission={source:'story',index:2,n:0,willardRevision:6,advancePaid:3000,system:p.system,step:ClassicStory[2].steps.findIndex(st=>st.kind==='cruiserRun')};
 spawnLocal();finishLaunch();sunwardFlight().phase='relief';sunwardFlight().calls=[];sunwardFlight().air=null;
 flight.pos=V.add(defenseStation().pos,[0,1400,0]);returnShip('cruiser0').pos=V.add(flight.pos,[50,0,0]);updateSunwardFlight(.01);updateDefense(.01);
 const d=()=>p.mission.defense,at=()=>step()?.kind,torps=()=>world.filter(e=>e.torpedoSerial&&!e.dead);
 const pose=e=>JSON.stringify([e.pos,e.vel,e.yaw,e.pitch,e.victimRole,e.torpedoSerial]);
 const again=()=>{save();startPilot('classic')},clearWing=()=>{for(const e of defenseHostiles())hurt(e,1e6,1e6,'pulse',false)};
 const fireAt=v=>fireDefenseTorpedo({pos:V.add(v.pos,[0,0,620]),r:5},v);`);
 return run;
}

test('last registered ship triggers the repair order with live torpedoes; Continue retains their flight, target and effects',()=>{
 const run=battle();
 run(`updateDefense(60);fireAt(returnShip('cruiser0'));fireAt(defenseStation());fireAt(returnShip('screen0'));
 for(const e of torps())moveDefenseShip(e,.1);const prior=torps().map(pose).join(),flagHull=returnShip('cruiser0').health,screenHull=returnShip('screen0').health,labHull=d().hull;
 clearWing();hurt(returnShip('cruiser0'),200,200,'explosive',false);updateDefense(.01);again();`);
 assert.equal(run("at()==='standDown'&&d().repairOrder&&torps().map(pose).join()===prior"),true);
 run(`for(let i=0;i<150;i++)for(const e of torps())moveDefenseShip(e,.05);again()`);
 assert.equal(run("torps().length===0&&d().torpedoes.length===0&&returnShip('cruiser0').health===flagHull&&d().hull===labHull-185"),true);
 assert.equal(run("!returnShip('screen0')||returnShip('screen0').health<screenHull"),true);
});

test('only an armed ship loss triggers victory, and the independent 60-second bomber call can arrive during the report',()=>{
 const run=battle();
 run(`d().flagOnScene=false;returnShip('cruiser0').pos=V.add(defenseStation().pos,[4500,0,0]);clearWing();
 returnShip('cruiser0').pos=V.add(defenseStation().pos,[2500,0,0]);updateDefense(.01);again();`);
 assert.equal(run("at()==='stationDefense'&&!d().rosterCleared&&!d().bombers"),true);
 run(`updateDefense(60);clearWing();updateDefense(.01)`);
 assert.equal(run("at()==='standDown'"),true);
 const early=battle();early(`d().flagAge=58;clearWing();updateDefense(.01);again();updateDefense(1)`);
 assert.equal(early("at()==='standDown'&&!d().bombers"),true);
 early(`updateDefense(1);again();const leadBomber=defenseVessel('bomber0'),before=leadBomber.pos.slice();moveDefenseShip(leadBomber,.1)`);
 assert.equal(early("at()==='standDown'&&defenseHostiles().length===3&&dist(before,leadBomber.pos)>0"),true);
 assert.match(early("defenseOrders().join(' ')"),/3 bombers.*Optional.*cruisers/);
 assert.ok(early("defenseHostiles().every(paleBattleMarked)&&obj()===defenseStation()"));
 early("hurt(leadBomber,1e6);hurt(defenseVessel('bomber1'),1e6);again()");
 assert.match(early("defenseOrders()[0]"),/One bomber/);
 assert.ok(early("paleBattleMarked(defenseVessel('bomber2'))&&obj()===defenseStation()"));
 assert.match(early("clearWing();defenseOrders()[0]"),/Hold for the damage report/);
});

test('old active saves with the fleet already gone settle once; a loose round can cross payment and strike after Continue',()=>{
 const run=battle();
 run(`updateDefense(60);clearWing();delete d().rosterCleared;
 fireAt(defenseStation());const beforeBalance=p.credits,remainingHull=d().hull;again();updateDefense(.01);
 for(let i=0;i<350&&p.mission;i++){updateRadio(.5);updateDefense(.5)};again()`);
 assert.equal(run("!p.mission&&p.credits===beforeBalance+3000&&torps().length===1&&torps()[0].paleRepairTorpedo"),true);
 run(`for(let i=0;i<150;i++)for(const e of torps())moveDefenseShip(e,.05);again()`);
 assert.equal(run("!p.mission&&p.paleRepairs.hull===remainingHull-185&&!torps().length&&p.credits===beforeBalance+3000"),true);
 run("delete p.paleRepairs.torpedoes;again()");
 assert.equal(run("!p.mission&&!torps().length&&p.credits===beforeBalance+3000"),true);
});

for(const [copy,loss] of [['control',false],['yard',true]]){
 test('the relief register carries the '+copy+' copy and the actual settlement to the Hearth apron',()=>{
  const run=battle();
  run(`p.passageArrival='both';p.passageStatement='listen';p.striderReply='duty';updateDefense(60);
   if(${loss}){hurt(returnShip('cruiser1'),1e6,1e6);hurt(returnShip('screen0'),1e6,1e6)}
   returnShip('cruiser0').health=returnShip('cruiser0').maxHealth/2;
   clearWing();updateDefense(.01);const funds=p.credits;
   for(let i=0;i<350&&p.mission;i++){updateRadio(.5);updateDefense(.5)}again();
   const roll=p.paleWatch;keepPaleCopy('yard');`);
  assert.ok(run("!roll.copy&&roll.hulls.cruiser0===50&&roll.balance===p.credits-funds"));
  assert.equal(run("roll.balance"),loss?2000:3000);
  assert.equal(run("roll.deduction"),loss?1000:0);
  assert.equal(run("roll.hulls.cruiser1===0&&roll.hulls.screen0===0"),loss);
  run("mountViewer=()=>{};p.port='Willard Research Station';spawnLocal();stationPage('concourse')");
  assert.ok(run("ui.innerHTML.includes('dock:paleWatch')"));
  run("doAction('dock:paleWatch');doAction('palecopy:fake')");
  assert.equal(run("ui.innerHTML.includes('Search open')"),loss);
  run(`doAction('palecopy:${copy}');doAction('palecopy:${loss?'control':'yard'}');again()`);
  assert.equal(run("p.paleWatch.copy"),copy);
  assert.equal(run("p.log.filter(line=>/watch register|carbon copy/.test(line)).length"),1);
  assert.ok(run("paleWatchLog().includes('50%')&&paleWatchLog().includes('Greyfin')"));
  assert.ok(run("waitingForDeparture()"));
  run("p.credits+=7000;pilotRank();p.system='New York';p.port='Manhattan';spawnLocal();startMission('story',3);departureAction('next')");
  assert.ok(run("!p.paleRepairs&&ui.innerHTML.includes('Lost with all hands')"));
  assert.ok(run(`ui.innerHTML.includes('${loss?'freight copy':'certified copy'}')`));
 });
}

test('Greyfin outlasts the bomber pass, and an older save keeps its share of her hull',()=>{
 const run=battle();
 // Pilots who cleared the fighters first saw her take just over 1,800.
 run(`returnShip('cruiser0').shield=0;hurt(returnShip('cruiser0'),2100,2100,'explosive',false);updateDefense(.01)`);
 assert.equal(run("d().phase==='battle'&&!returnShip('cruiser0').dead"),true);
 run(`const s=sunwardFlight(),share=()=>returnShip('cruiser0').health/returnShip('cruiser0').maxHealth;
 returnShip('cruiser0').health=returnShip('cruiser0').maxHealth/4;again()`);
 assert.equal(run('share()'),.25);
 run(`const reload=pose=>{world=world.filter(e=>!e.returnRole);Object.assign(sunwardFlight().poses.cruiser0,pose);buildStriderSquadron();return share()};
 delete sunwardFlight().poses.cruiser0.hullRating;`);
 assert.equal(run('reload({health:900})'),.5);
});
