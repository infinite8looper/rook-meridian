import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

// Voll's pass on the battleship, from the moment her torpedoes are away.
function attack(){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=4;p.system='Cambridge';p.port=null;
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.expedition==='defectors'),n:0,system:p.system,quillRevision:1,wickPassage:true};
 spawnLocal();enterFlight();
 let s=expeditionState();s.margravineSurvey=true;s.margravineRun={calls:[],heard:[],revealed:true,runAt:0,nearAt:0};expeditionPhase('attack');
 let run=s.margravineRun,e=expeditionShip('flag');s.age=12;
 const reload=()=>{save();p=JSON.parse(JSON.stringify(p));spawnLocal();s=expeditionState();run=s.margravineRun;e=expeditionShip('flag')};
 const rounds=hit=>{s.pass={start:4,from:[0,0,0],target:e.pos.slice()};s.salvo={};for(const key of ['defector0','defector1','defector0-1','defector1-1','defector0-2','defector1-2'])s.salvo[key]={hit,t:0,duration:1e9,from:e.pos,to:e.pos}};
 const tick=(n=1)=>{for(let i=0;i<n;i++){s.age+=.05;updateMargravineAttack(s,.05);moveExpedition(e,.05)}};
 const lose=key=>{const m=deckGunMounts(e).find(m=>m.key===key);while(e.fittingHealth?.[key]!==0)hitNpcFitting(e,m,60)};
 const called=key=>run.calls.includes(key)||run.heard.includes(key)||radio?.flightOrder===key;`);
 return run;
}

test('her torpedo breach drops the shield, brings Voll’s call and hands Rook the helm',()=>{
 const run=attack();
 run('rounds(false);tick(2)');
 assert.ok(run('e.shield===gunDeckPlan(e).field&&run.breachedAt==null&&vollCameraActive()&&!gunDeckStage(e)'));
 run('for(const shot of Object.values(s.salvo))shot.hit=true;tick()');
 assert.ok(run(`e.shield===0&&run.breachedAt!=null&&called('margravineBreach')&&!called('margravineMayday')`));
 assert.ok(run('!vollCameraActive()&&s.pass.manual'));
 run('focusId=e.id;flight.pos=V.add(e.pos,[0,400,300]);tick(12)');
 assert.match(run('gunDeckStage(e).order'),/Shoot out the Margravine’s guns/);
 assert.match(run(`taskLine(currentTask(),'keyboard')`),/Margravine’s .*gun/);
 assert.match(run(`taskLine(currentTask(),'keyboard')`),/·|F\d|Space|click/i);
});

test('her crew leaves after the last gun and at no other time',()=>{
 const run=attack();
 run('rounds(true);tick(4);s.age+=600;tick(40)');
 assert.ok(run(`!called('margravineMayday')&&run.fuseAt==null`),'A timer started the abandon scene');
 for(const key of ['t0','t1','t2','t3'])run(`lose('${key}');tick(4)`);
 assert.ok(run(`!called('margravineMayday')&&deckGunMounts(e).length===1`));
 run(`lose('t4');tick()`);
 assert.ok(run(`called('margravineMayday')&&run.fuseAt==null`));
 run(`run.heard.push('margravineMayday');run.calls=[];tick()`);
 assert.ok(run(`run.fuseAt!=null&&called('margravineAbandon')&&!expeditionHostiles().some(q=>q.margravineGuard)`));
 assert.equal(run('gunDeckStage(e)'),null);
});

test('hits on her hull count, and a gutted hull takes the last guns one by one',()=>{
 const run=attack();
 run('rounds(true);tick();const before=e.health;hurt(e,100,100,"laser")');
 assert.equal(run('before-e.health'),100);
 run('hurt(e,1e6,1e6,"laser")');
 assert.ok(run('!e.dead&&e.health===1&&deckGunMounts(e).length===5'));
 run('tick()');assert.equal(run('deckGunMounts(e).length'),4);
 run('tick(20)');assert.equal(run('deckGunMounts(e).length'),4);
 run('tick(130)');assert.ok(run(`!deckGunMounts(e).length&&called('margravineMayday')`));
});

test('she fires at Rook in reach, and not at Voll once the pass is over',()=>{
 const run=attack();
 run(`rounds(true);tick();const shots=[];const bolt=launchBolt;
 launchBolt=function(pos,vel,shot){if(shot?.source===e.id)shots.push(shot.victim);return bolt.apply(this,arguments)};
 flight.pos=V.add(e.pos,[0,300,200]);for(let i=0;i<300;i++){simTime+=.05;tick()}`);
 assert.ok(run('shots.length>4&&shots.every(id=>id===flight.id)'));
 run('shots.length=0;flight.pos=V.add(e.pos,[9000,0,0]);for(let i=0;i<300;i++){simTime+=.05;tick()}');
 assert.equal(run('shots.length'),0);
});

test('a save made mid-fight keeps her lost guns, and one from before still ends in the abandon scene',()=>{
 const run=attack();
 run(`rounds(true);tick();lose('t2');e.health=2100;reload()`);
 assert.deepEqual([...run('[e.health,e.maxHealth,e.shield,e.fittingHealth.t2,deckGunMounts(e).length]')],[2100,4200,0,0,4]);
 // Before this fight had stages: 1,050 points of hull and no guns to lose.
 run(`save();p=JSON.parse(JSON.stringify(p));
 {const old=p.mission.expeditionState,ship=old.ships.flag;delete old.margravineRun.breachedAt;old.margravineRun.calls=[];
 for(const key of ['hullRating','batteries','batteryReload','fittingHealth'])delete ship[key];Object.assign(ship,{health:525,shield:0})}
 spawnLocal();s=expeditionState();run=s.margravineRun;e=expeditionShip('flag');tick()`);
 assert.deepEqual([...run('[e.health,e.maxHealth,e.shield,deckGunMounts(e).length]')],[2100,4200,0,5]);
 run(`for(const key of ['t0','t1','t2','t3','t4'])lose(key);tick()`);
 assert.ok(run(`called('margravineMayday')`));
 // An old save whose Mayday is already on the air goes straight on.
 run(`run.heard.push('margravineMayday');reload();tick()`);
 assert.ok(run('run.fuseAt!=null'));
});

test('once her Mayday is on the air no order asks for her guns',()=>{
 const run=attack();
 // An older save: the torpedoes have hit, the call is queued and every gun stands.
 run(`run.calls.push('margravineMayday');rounds(true);tick();focusId=e.id;flight.pos=V.add(e.pos,[0,400,300])`);
 assert.ok(run(`deckGunMounts(e).length===5&&run.fuseAt==null&&!called('margravineBreach')`));
 for(const stage of ['calls','heard']){
  assert.equal(run('gunDeckStage(e)'),null,stage);
  assert.deepEqual([...run('expeditionOrders().slice(0,1)')],['Get clear of the Margravine.']);
  assert.match(run(`taskLine({goal:'',...hostileTask(e)},'keyboard')`),/^Hold \[[WX]\] to get clear of the Margravine/);
  run(`run.calls=[];run.heard.push('margravineMayday');tick()`);
 }
 assert.ok(run('run.fuseAt!=null'));
});

test('a pilot who never fires keeps a clear order and the fight stays open',()=>{
 const run=attack();
 run('rounds(true);tick();for(let i=0;i<180*20;i++)tick()');
 assert.ok(run('run.fuseAt==null&&deckGunMounts(e).length===5&&run.breachedAt!=null'));
 assert.match(run('gunDeckStage(e).order'),/Shoot out the Margravine’s guns/);
 for(const key of ['t0','t1','t2','t3','t4'])run(`lose('${key}')`);
 run('tick()');assert.ok(run(`called('margravineMayday')`));
});
