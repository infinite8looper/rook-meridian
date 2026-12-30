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

test('story fighters of chapters 7 and 8 stand up to the later bank, and keep their hull and wounds across a save',()=>{
 const {run}=game();
 run(`p=newPilot('classic');p.chapter=6;p.system='Omega-3';
  p.mission={source:'story',index:6,step:5,n:0,system:p.system,expeditionState:{phase:'fleet',age:0,lost:[],ships:{}}};
  const state=p.mission.expeditionState;expeditionState=()=>state;
  const armed=expeditionActor('wingA','Test wing',15,[0,0,300],200,true),big=expeditionActor('flagA','Test flag',36,[0,0,900],300,true,{capital:true}),
   friend=expeditionActor('friendA','Friend',6,[0,90,0],300);
  const fresh=[armed.maxHealth,armed.health,big.maxHealth,friend.maxHealth].join();
  state.ships.wingA={health:80,storyArmor:armed.storyArmor,maxHealth:armed.maxHealth};armed.dead=true;world=[];
  const again=expeditionActor('wingA','Test wing',15,[0,0,300],200,true),restored=again.health+'/'+again.maxHealth;
  state.ships.wingB={health:200};const old=expeditionActor('wingB','Test wing',15,[0,0,300],200,true),older=old.health+'/'+old.maxHealth;
  p.mission.index=5;const early=expeditionActor('wingC','Test wing',15,[0,0,300],200,true).maxHealth;`);
 assert.equal(run('fresh'),'320,320,300,300');
 assert.equal(run('restored'),'80/320');
 assert.equal(run('older'),'200/200','a fighter from an older save keeps the hull it was met with');
 assert.equal(run('early'),200);
});

test('shooting back at the shell brings three relief ships at a time on Pilot, and five on Ace',()=>{
 for(const [difficulty,losses,ships] of [['Pilot',4,3],['Ace',2,5]]){
  const {run}=game();
  run(`prefs.difficulty='${difficulty}';p=newPilot('classic');p.chapter=11;p.system='Omicron Beta';
   p.mission={source:'story',index:11,step:1,n:0,system:p.system,expeditionState:{phase:'feeds',age:0,lost:[],ships:{},plasmaWatch:{revealAt:0,clock:9}}};
   const state=p.mission.expeditionState;expeditionState=()=>state;world=[];
   const relief=()=>world.filter(e=>e.plasmaReserve).length;
   const lose=n=>{for(let i=0;i<n;i++)state.lost.push('shell-U-watch'+i+'-0');reinforcePlasmaSector({plasmaGuard:'U'},state)};`);
  run(`lose(${losses-1})`);assert.equal(run('relief()'),0,difficulty);
  run('lose(1)');assert.equal(run('relief()'),ships,difficulty);
 }
});

test('Verdant Reach outlasts the time an ordinary pilot needs for its two strikers',()=>{
 const {run}=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.port=null;p.ashbyClearance=p.reachWorks=true;
  p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:5};spawnLocal();enterFlight();
  const s=p.mission.customs,port=watchPort();setWatchPhase('relief');
  flight.pos=V.add(port.pos,[9500,0,0]);updateCustoms(.1);flight.pos=V.add(port.pos,[2400,0,0]);updateCustoms(.1);
  const raiders=()=>world.filter(e=>e.watchRaider&&!e.dead),strikers=raiders().filter(e=>e.stationStriker),guards=raiders().filter(e=>!e.stationStriker);
  const base=e=>hullForModel(e.model).hull,light=strikers.every(e=>Math.abs(e.maxHealth/base(e)-.6)<.01),full=guards.every(e=>e.maxHealth===base(e));
  s.hull=300;hitWatchPort(port,10,strikers[0],false,reachLeakPoint(port,0));const share=(300-s.hull)/10;`);
 assert.ok(run('strikers.length===2&&guards.length===4&&light&&full'));
 assert.ok(run('share>.2&&share<.35'),'a striker takes a quarter to a third of its gun damage out of the station');
});

test('the Bellwether Mine has half as much hull again on Pilot as on Ace',()=>{
 const {run}=game();
 for(const [difficulty,hull] of [['Cadet',2700],['Pilot',2700],['Ace',1800]]){
  run(`prefs.difficulty='${difficulty}'`);assert.equal(run('mineFrameHull()'),hull,difficulty);
 }
});
