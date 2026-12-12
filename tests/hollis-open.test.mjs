import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function wagerDesk(){
 const {run}=game();
 run(`renderer.card=()=>{};mountViewer=()=>{};arrive('Dublin');
  dockAt(world.find(e=>e.name==='Battleship Wager'));`);
 return run;
}

test('the Wager offers repeat entries after the story race or in free flight',()=>{
 const run=wagerDesk();
 assert.ok(run("openHeatDesk().includes('Take the starting berth')"));
 run("p.slot='classic';p.chapter=5");assert.equal(run('openHeatDesk()'),'');
 run("p.chapter=6");assert.ok(run('openHeatAvailable()'));
 run("p.mission={source:'story'}");assert.equal(run('openHeatDesk()'),'');
 run("p.mission=null;p.port='Battleship Blackwater'");assert.equal(run('openHeatDesk()'),'');
});

test('a classified lap uses the permanent founders frames, survives reload and pays once at Dispatch',()=>{
 const run=wagerDesk();
 run(`const heatAction=()=>doAction('hollisheat');heatAction();finishApproach();
  let race=p.mission.trial;
  function grid(){flight.pos=race.grid.slice();flight.speed=0;updateBoardTrial(.1);updateBoardTrial(3)}
  function cross(){const g=trialMark(race),axis=g.gateAxis;flight.pos=V.add(g.pos,axis);updateBoardTrial(.1,V.sub(g.pos,axis))}
  const initialGrid=race.grid.slice();grid();const first=trialMark(race);
  const count=world.filter(e=>e.wagerSurveyGate!==undefined).length;
  const duplicates=world.filter(e=>e.trialGate!==undefined).length;
  const length=race.length;
  for(let i=0;i<5;i++)cross();
  const rival=world.find(e=>e.trialRival),pose=JSON.stringify([rival.pos,rival.yaw,rival.pitch,rival.vel]);
  save();startPilot('free');race=p.mission.trial;
  const restored=world.find(e=>e.trialRival);`);
 assert.equal(run('count'),21);assert.equal(run('duplicates'),0);
 assert.ok(run('length>20520&&length<20540'));
 assert.ok(run('race.passed===5&&race.splits.length===1&&pose===JSON.stringify([restored.pos,restored.yaw,restored.pitch,restored.vel])'));
 run(`while(race.passed<21)cross();
  const sameStart=trialMark(race).wagerSurveyGate===first.wagerSurveyGate;
  cross();const time=race.finish,credits=p.credits;
  dockAt(world.find(e=>e.name==='Battleship Wager'));
  const desk=trialDeskReady()&&trialDeskBody().includes('Split 4');
  doAction('trialreceipt');doAction('trialreceipt');`);
 assert.ok(run("sameStart&&desk&&!p.mission&&p.credits===credits+4200&&Object.values(p.trialRecords)[0]===time&&openHeatDesk().includes('Personal best')"));
});

test('the thirty-second gate clock and weapons rules send a pilot back to the grid',()=>{
 const run=wagerDesk();
 run(`doAction('hollisheat');finishApproach();const s=p.mission.trial;
  function grid(){flight.pos=s.grid.slice();flight.speed=0;updateBoardTrial(.1);updateBoardTrial(3)}
  grid();for(let i=0;i<310&&s.phase==='lap';i++)updateBoardTrial(.1);
  const rival=world.find(e=>e.trialRival),resetPos=dist(rival.pos,hollisGrid());
  const reason=s.reason,clock=s.elapsed;grid();firePrimary();`);
 assert.equal(run('reason'),'Gate time expired');assert.equal(run('clock'),0);assert.equal(run('resetPos'),0);
 assert.ok(run("s.phase==='grid'&&s.attempt===3&&s.rivalPassed===0"));
});

test('Hollis records the same finish at different frame rates, including frames spanning two gates',()=>{
 const run=wagerDesk();
 const finishes=[1/144,1/30,.4,9].map(dt=>run(`(()=>{
  const rival={pos:hollisGrid()},s={elapsed:0,rivalPassed:0};
  while(s.rivalFinish==null&&s.elapsed<100){s.elapsed+=${dt};flyFoundersRival(rival,s,${dt})}
  return s.rivalFinish;
 })()`));
 assert.ok(finishes[0]>81&&finishes[0]<83);
 for(const time of finishes)assert.ok(Math.abs(time-finishes[0])<1e-8);
});

test('the three classes use the selected braking pace throughout the lap',()=>{
 const run=wagerDesk();
 const times=['Cadet','Pilot','Ace'].map(difficulty=>run(`(()=>{
  const rival={pos:hollisGrid()},s={difficulty:'${difficulty}',elapsed:100,rivalPassed:0};
  flyFoundersRival(rival,s,100);return s.rivalFinish;
 })()`));
 assert.ok(times[0]>87&&times[0]<90&&times[1]>81&&times[1]<83&&times[2]>75&&times[2]<79,times.join());
});

test('Hollis brakes into bends, carries speed across the gates and accelerates to the line',()=>{
 const run=wagerDesk();
 run('const legs=Array.from({length:wagerGateCount},(_,i)=>foundersRivalLeg(i))');
 assert.ok(run('legs.every((path,i)=>path.exit<=300&&path.exit>=150&&(!i||legs[i-1].exit===path.entry))'));
 assert.ok(run('legs[3].exit<legs[2].exit&&legs[17].entry===150&&legs[17].exit===150&&legs.at(-1).exit===300'));
});
