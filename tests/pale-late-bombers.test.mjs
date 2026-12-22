import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

// Put the relief column inside the battle radius, then exercise both sides
// of the independent bomber timer. All events after the first clearance
// use the live transmission, deployment, engine and payment handlers.
function battle(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1,port:'California Minor'});
 p.mission={source:'story',index:2,n:0,willardRevision:7,advancePaid:3000,system:p.system,step:ClassicStory[2].steps.findIndex(st=>st.kind==='cruiserRun')};
 spawnLocal();finishLaunch();sunwardFlight().phase='relief';sunwardFlight().air=null;sunwardFlight().calls=[];
 flight.pos=V.add(defenseStation().pos,[0,1400,0]);returnShip('cruiser0').pos=V.add(flight.pos,[50,0,0]);
 updateSunwardFlight(.01);updateDefense(.01);
 const funds=p.credits,kills=p.kills,cues=[];
 const d=()=>p.mission.defense,s=()=>p.mission.sunwardFlight;
 const reload=()=>{save();startPilot('classic')},clearWing=()=>{for(const e of defenseHostiles())hurt(e,1e6,1e6,'pulse',false)};
 function tick(n){
  for(let i=0;i<n&&p.mission;i++){
   updateRadio(.1);updateDefense(.1);
   if(!p.mission)break;
   const key=s().air;if(key&&key!==cues.at(-1))cues.push(key);
   if(defenseHostiles().some(e=>e.bombRun)&&(['safe','losses','gate'].includes(key)||p.mission.balancePaid))
    throw Error('The relief report overtook the bombers');
   for(const e of world)if(!e.dead&&(e.defenseFoe||e.torpedoSerial))moveDefenseShip(e,.1);
  }
 }`);
 return run;
}

test('early clearance, a cold resume on the outbound pass and no pilot input still produce one truthful all-clear',()=>{
 const run=battle();
 run("tick(580);clearWing();tick(5);reload()");
 assert.ok(run("step().kind==='standDown'&&!d().bombers&&!d().reportOrdered"));
 run('tick(22)');
 assert.ok(run("defenseHostiles().length===3&&defenseOrders()[1].includes('Optional')"));
 run(`for(let i=0;i<700&&p.mission&&!d().breakaways;i++)tick(1);
 const role=Object.keys(d().breakaways)[0],before=defenseVessel(role).pos.slice();reload();`);
 assert.ok(run("dist(before,defenseVessel(role).pos)<.001&&d().breakaways[role]"));
 run('tick(5)');
 assert.ok(run("dist(before,defenseVessel(role).pos)>1"));
 run("tick(1500);reload()");
 assert.ok(run("!p.mission&&p.paleWatch.balance===3000&&p.credits===funds+3000&&p.kills===kills"));
 assert.equal(run("cues.filter(k=>['bomberFlight','torps','safe','transferFull','gate'].includes(k)).join()"),'bomberFlight,torps,safe,transferFull,gate');
});

test('an old queued report waits behind a late warning and is not paid or read twice',()=>{
 const run=battle();
 run(`tick(580);clearWing();tick(1);d().reportOrdered=true;s().calls=['safe','civil','transferFull','gate'];reload();
 tick(30);reload();`);
 assert.ok(run("defenseHostiles().length===3&&d().heldCalls.includes('safe')&&!s().calls.includes('safe')"));
 run('clearWing();tick(750);reload()');
 assert.equal(run('p.credits-funds'),3000);
 assert.equal(run("cues.filter(k=>['safe','transferFull','gate'].includes(k)).join()"),'safe,transferFull,gate');
});

test('a missing escort calls out search crews while paying the full capital-ship balance',()=>{
 const run=battle();
 run("tick(610);hurt(returnShip('screen0'),1e6,1e6);clearWing();tick(5);reload();tick(900);reload()");
 assert.ok(run("!p.mission&&p.paleWatch.hulls.screen0===0&&p.researchRescue==='casualties'"));
 assert.equal(run("cues.filter(k=>['safe','losses','transferLoss','transferFull','transferEscort'].includes(k)).join()"),'losses,transferEscort');
 assert.ok(run("p.paleWatch.balance===3000&&p.paleWatch.deduction===0&&p.credits===funds+3000"));
});

test('a saved pre-revision all-clear is corrected if an escort is missing',()=>{
 const run=battle();
 run(`tick(610);hurt(returnShip('screen2'),1e6,1e6);clearWing();tick(1);
 d().reportOrdered=true;s().calls=['safe','civil','transferFull','gate'];reload();tick(900);reload()`);
 assert.equal(run("cues.filter(k=>['safe','losses','transferFull','transferEscort'].includes(k)).join()"),'losses,transferEscort');
 assert.ok(run("p.paleWatch.hulls.screen2===0&&p.credits===funds+3000"));
});

test('destroying the late wing before launch lets the column report immediately',()=>{
 const run=battle();
 run("tick(570);clearWing();tick(35);clearWing();tick(5)");
 assert.ok(run("!d().warnedTorp&&d().reportOrdered&&!defenseHostiles().length"));
 run("tick(900);reload()");
 assert.equal(run("cues.filter(k=>['bomberFlight','torps','safe','transferFull','gate'].includes(k)).join()"),'bomberFlight,safe,transferFull,gate');
});
