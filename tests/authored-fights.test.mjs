import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';
import {manualGame,pilotGrades} from '../scripts/play/manual-pilot.mjs';

// Seconds of steady, neutral fire from the ship planned for the chapter.
const setup=`
 const steady=(e,fit=expectedCombatFit(e))=>e.health/fit.armorDps+e.shield/fit.shieldDps;
 function registerStage(chapter,step){
  p=newPilot('register');p.chapter=chapter;const d=allStory()[chapter];
  p.system=d.steps[step].system||d.system;localProfile=Regions.profile(p.system);world=[];
  p.mission={source:'story',index:chapter,step,n:0};return d.steps[step];
 }
 function registerWing(chapter,step){
  const st=registerStage(chapter,step);
  return Array.from({length:st.count},(_,i)=>steady(makeEnemy([0,0,300],true,i,st)));
 }`;

test('every raider of the opening ambush falls to a starter gun in one good pass',()=>{
 const {run}=game();
 run(setup+`p=newPilot('classic');p.mission={source:'story',index:0,step:3,n:0};
  const starter=U.guns[p.gun],one={armorDps:starter.damage*starter.rate,shieldDps:(starter.shieldDamage||starter.damage)*starter.rate};
  const rogues=['convoy','prison','depot','scout'].map(role=>fitFoundryRogue([0,0,300],1,role));
  const times=rogues.map(e=>steady(e,one));`);
 assert.ok(run('rogues.every(e=>e.health===rogues[0].health&&e.shield===60)'));
 assert.ok(run('times.every(t=>t>8&&t<17)'),run('times.join()'));
});

test('a save from the old ambush restores no more hull than its raiders now have, and keeps their wounds',()=>{
 const {run}=game();
 run(`p=newPilot('classic');p.mission={source:'story',index:0,step:3,n:0};
  const whole=fitFoundryRogue([0,0,300],0),hurtOne=fitFoundryRogue([0,0,300],1);
  restoreFoundryRogue(whole,{health:285,shield:90,pos:[1,2,3]});restoreFoundryRogue(hurtOne,{health:40,shield:0});`);
 assert.ok(run('whole.health===whole.maxHealth&&whole.shield===60&&whole.pos[2]===3&&hurtOne.health===40&&hurtOne.shield===0'));
});

test('the Register\'s wings grow with the story and the finale is the longest',()=>{
 const {run}=game();run(setup);
 const work=run(`[[0,1],[1,1],[3,1],[5,2],[6,0],[8,1],[9,1],[10,2],[11,1],[12,0]].map(([c,s])=>registerWing(c,s))`);
 const total=work.map(wing=>wing.reduce((a,b)=>a+b,0));
 // Early wings are flown with slow guns that miss. They stay under nine seconds.
 assert.ok(total.slice(0,3).every(t=>t<9),total.join());
 const late=total.slice(4);
 for(let i=1;i<late.length;i++)assert.ok(late[i]>.75*late[i-1],late.join());
 assert.equal(Math.max(...late),late.at(-1),late.join());
 assert.ok(late.at(-1)>7&&late.at(-1)<14,late.join());
});

test('a Register escort outlasts a raider\'s steady fire about as long in every chapter, and an older save is carried over',()=>{
 const {run}=game();run(setup);
 for(const [chapter,step] of [[1,0],[4,0],[6,1],[8,0],[10,1],[11,2],[12,1]]){
  const seconds=run(`registerStage(${chapter},${step});
   var raider=makeEnemy([0,0,300],true,1),mounts=npcWeaponMounts(raider);
   escortState().health/mounts.reduce((sum,m)=>sum+npcSalvoDamage(raider,U.guns[m.index],mounts.length)*U.guns[m.index].rate,0)`);
  assert.ok(seconds>3.5&&seconds<6,chapter+' '+seconds);
 }
 assert.equal(run(`p.mission.escortState={key:'1:0',health:75,progress:40};JSON.stringify([escortState().health,escortState().maxHealth,escortState().progress])`),'[475,950,40]');
 assert.equal(run(`p.slot='classic';delete p.mission.escortState;escortState().health`),150);
});

test('a pilot with ordinary aim brings the reception across without starting over',()=>{
 for(const seed of [0,1]){
  const {run}=manualGame();
  const result=run(setup+`registerStage(12,1);spawnLocal();enterFlight();Math.random=seeded('crossing ${seed}');buildStage(false);
   fitBenchmark(expectedCombatFit({mission:true}));p.hull=maxHull();p.shield=maxShield();renderer.cam=null;
   var resets=0;{const retry=retryRegisterFleet;retryRegisterFleet=e=>{resets++;return retry(e)}}
   const ships=world.filter(e=>e.registerHull!=null||e.registerLead).length;
   const pilot=manualPilot('${seed}',${JSON.stringify({...pilotGrades.typical,breakoff:1.5})},20);
   while(p.mission?.step===1&&mode==='flight'&&pilot.stats.seconds<90)pilot.fly();
   JSON.stringify({ships,resets,step:p.mission?.step,mode,seconds:pilot.stats.seconds})`,300000);
  const end=JSON.parse(result);
  assert.equal(end.ships,28,result);assert.equal(end.resets,0,result);assert.equal(end.step,2,result);
 }
});

test('a story warship the pilot brings down leaves one refit of repair stock, and its escorts do not',()=>{
 const {run}=game();
 run(`p=newPilot('classic');p.chapter=4;p.mission={source:'story',index:4,step:7,n:0};Math.random=()=>.999;
  const pods=()=>world.filter(e=>e.repairSupply&&!e.dead).map(e=>e.repairSupply+e.amount).sort().join();
  function sink(role,options,gunner='player'){
   world=[];const e=add('enemy',role,[0,0,300],{mission:true,model:36,faction:'Rheinland Military',damageContributors:new Map([[gunner,900]]),...options});
   dropStorySalvage(e,'expedition',role);return pods();
  }
  const flag={capital:true,health:0,maxHealth:4200};`);
 assert.equal(run("sink('defectors/flag',flag)"),'bats3,bots3');
 assert.equal(run("sink('defectors/flag',flag)"),'','a retry does not pay twice');
 assert.equal(run("sink('defectors/other',flag,'ally')"),'','a warship the wing sank');
 assert.equal(run("sink('defectors/fighter1',{model:15,maxHealth:145})"),'');
 assert.equal(run("p.mission.index=12;sink('sphere/flag',flag)"),'bats6,bots6');
});
