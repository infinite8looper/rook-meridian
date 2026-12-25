import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('story benchmark equipment fits its hull and is available by the required pilot rank',()=>{
 const {run}=game();
 run(`
  p=newPilot('classic');
  const fits=ClassicStory.map((_,chapter)=>{
   p.chapter=chapter;p.mission={index:chapter,source:'story'};
   const fit=expectedCombatFit({mission:true});
   return fit&&fit.weapon.tier<=fit.hull.weaponClass&&!fit.weapon.turret&&!fit.weapon.npcOnly&&
    marketRequirements('ship',fit.hull).rank<=careerRanks[chapter]&&
    marketRequirements('gun',fit.weapon).rank<=careerRanks[chapter]&&
    fit.standard.tier<=fit.hull.weaponClass&&!fit.standard.turret&&!fit.standard.npcOnly&&
    marketRequirements('gun',fit.standard).rank<=careerRanks[chapter]&&fit;
  });
 `);
 assert.ok(run("fits.length===storyFitSteps.length&&fits.every((fit,i)=>fit&&(!i||fit.tier>=fits[i-1].tier))"));
 assert.equal(run("fits[11].hull.name+' / '+fits[11].weapon.name"),'Lintel / Violet Lance VII');
 // Returning to the starting system with a strike wing is different from a local job.
 assert.equal(run("p.system='New York';localProfile=Regions.profile(p.system);npcCombatTier({mission:true})"),6);
 assert.equal(run("npcCombatTier({mission:false})"),1);
});

test('regional protection assumes the stock generator, even when the current pilot strips or upgrades it',()=>{
 const {run}=game();
 run(`
  p=newPilot('free');p.chapter=13;
  const matches=progressionFits.every(fit=>{
   p.ship=U.ships.indexOf(fit.hull);
   return fit.shield===maxShield();
  });
  p.system='Honshu';localProfile=Regions.profile(p.system);
  const fit=expectedCombatFit({}),foe={kind:'enemy'},testWeapon={rate:5,damage:1000};
  const rate=testWeapon.rate*pilotDamageGain()*pilotIncomingFireScale({who:'enemy'});
  const seconds=()=> (fit.hull.hull+fit.shield)/(rate*npcSalvoDamage(foe,testWeapon,1));
  const stock=seconds();
  p.hardware.shield='empty';p.ship=0;p.up.shield=6;
  const stripped=seconds();
  p.mission={source:'job'};foe.mission=true;
 `);
 assert.ok(run('matches&&fit.shield>1.5*fit.hull.shield'));
 assert.ok(run('Math.abs(stock-8)<1e-8&&stock===stripped&&seconds()===stock'));
 assert.ok(run("p.mission={source:'story',index:11};expectedCombatFit(foe).shield===235"));
});

test('regular opponents follow the first visit route, even without a shop or after a player refit',()=>{
 const {run}=game();
 run(`
  p=newPilot('free');world=[];
  function bench(system,job){
   p.system=system.name;localProfile=Regions.profile(system);
   p.mission=job?{source:'job',def:{targetFaction:'Test patrol'}}:null;
   entityId=9000;Math.random=seeded('patrol sample');
   const e=makeEnemy([0,0,400],job),fit=expectedCombatFit(e);
   const guns=npcWeaponMounts(e),tier=npcCombatTier(e);
   if(!fit||tier>fit.tier||tier<fit.tier-1||!guns.length)throw Error(system.name);
   if(!job&&!e.shield&&e.health<2*fit.hull.mounts*fit.weapon.damage)throw Error('Scout armour in '+system.name);
   const damage=guns.map(({index})=>npcSalvoDamage(e,U.guns[index],guns.length));
   if(!damage.every(v=>v>0&&Number.isFinite(v)))throw Error(system.name);
   return [tier,e.model,e.health,e.shield,e.gunIndex,...damage];
  }
  const sweep=()=>JSON.stringify(U.systems.flatMap(system=>[bench(system,false),bench(system,true)]));
  const first=sweep();
  p.ship=U.ships.length-1;p.gun=U.guns.length-1;p.up.armor=5;p.rank=38;p.chapter=13;
 `);
 assert.equal(run('sweep()'),run('first'));
 assert.ok(run("regionalFitSteps.size===U.systems.length&&U.systems.every(s=>regionalFitSteps.has(s.name))"));
 assert.ok(run("['Unknown Alpha','Unknown Gamma'].every(n=>bench(systemByName(n),false)[0]>=9)"));
 assert.ok(run("!regionalPatrolModels(Regions.profile('New York').hostileModels,1).includes(28)"));
});

test('starter banks can clear local raiders without losing their opening grace period',()=>{
 const {run}=game();
 run(`
  p=newPilot('free');world=[];entityId=9000;p.system='New York';
  localProfile=Regions.profile(p.system);Math.random=seeded('starter bank');
  const pos=[0,0,430],fit=expectedCombatFit({});
  const seconds=e=>e.health/fit.armorDps+e.shield/fit.shieldDps;
  const starter=makeEnemy(pos);
  const stock=makeEnemy(pos,false,0,{model:starter.model});
  p.mission={source:'job',def:{targetFaction:'Test raiders'}};
  const job=makeEnemy(pos,true);
  prefs.difficulty='Cadet';
  const cadet=makeEnemy(pos,true);
  prefs.difficulty='Ace';
  const ace={health:stock.health,shield:stock.shield};
  equipRegionalRaider(ace,1.35);
 `);
 assert.ok(run('seconds(stock)>7&&seconds(ace)===seconds(stock)'));
 assert.ok(run('[starter,job].every(e=>seconds(e)>4&&seconds(e)<4.6&&e.health===e.maxHealth)'));
 assert.ok(run('seconds(cadet)<seconds(job)&&[starter,job,cadet].every(e=>e.openingWatch==null)'));
});

test('frontier patrols survive a comparable pass from the expected post-story bank',()=>{
 const {run}=game();
 run(`
  p=newPilot('free');p.chapter=13;world=[];Math.random=seeded('frontier pass');
  const durations=['Dresden','Omicron Gamma','Unknown Alpha','Unknown Gamma'].map(system=>{
   p.system=system;localProfile=Regions.profile(system);
   const fit=expectedCombatFit({}),enemy=makeEnemy([0,0,430]);
   return enemy.health/fit.armorDps+enemy.shield/fit.shieldDps;
  });
 `);
 assert.ok(run('durations.every(t=>t>=3.3&&t<=4.6)'),run('durations.join(", ")'));
});

test('an unusually strong mixed fighter bank cannot spend both starter bars in one pass',()=>{
 const {run}=game();
 run(`
  p=newPilot('classic');p.mission={source:'story',index:0};
  const foe={kind:'enemy',mission:true},fit=expectedCombatFit(foe);
  const bank=[{damage:120,rate:9,shieldDamage:240},{damage:80,rate:5},{damage:50,rate:8}];
  const gain=pilotDamageGain()*pilotIncomingFireScale({who:'enemy'});
  const drain=(shield)=>bank.reduce((sum,g)=>sum+gain*g.rate*npcSalvoDamage(foe,g,bank.length)*
   (shield?(g.shieldDamage||g.damage)/g.damage:1),0);
  const time=fit.hull.hull/drain(false)+fit.hull.shield/drain(true);
  const normal=npcSalvoDamage(foe,bank[0],3);
 `);
 assert.ok(run('time>=7.99&&time<12'));
 assert.ok(run("prefs.difficulty='Ace';npcSalvoDamage(foe,bank[0],3)>normal"));
 assert.equal(run('npcSalvoDamage({...foe,frontierSlot:0},bank[0],3)'),120);
});

test('only generated fighters get a regional defense refit and a single opening response',()=>{
 const {run}=game();
 run(`
  p=newPilot('free');world=[];entityId=9000;p.system='Sigma-13';
  localProfile=Regions.profile(p.system);Math.random=seeded('defense');
  const point=[0,0,430],raider=makeEnemy(point);
  const custom=makeEnemy(point,false,0,{model:raider.model});
  p.mission={source:'story',index:11};
  const scripted=makeEnemy(point,true);
  p.mission={source:'job',def:{targetFaction:'Test raiders'}};
  const job=makeEnemy(point,true);
  p.mission=null;prefs.difficulty='Cadet';
  const cadet=makeEnemy(point);prefs.difficulty='Pilot';
 `);
 assert.ok(run('raider.health>custom.health&&raider.shield>custom.shield'));
 assert.ok(run('raider.openingWatch>simTime&&job.openingWatch>simTime'));
 assert.ok(run('!custom.openingWatch&&!scripted.openingWatch&&!cadet.openingWatch'));
 assert.ok(run('raider.fire===2.5&&job.fire===2.5'));
 run("hurt(raider,1,1,'laser',false)");
 assert.equal(run('raider.fire'),2.5);
 run("hurt(raider,1,1,'laser')");
 assert.ok(run('raider.fire>0&&raider.fire<1'));
 run("raider.fire=2;hurt(raider,1,1,'laser')");
 assert.equal(run('raider.fire'),2);
});

test('a late raider can return fire against the Choir refit without exhausting the player bank',()=>{
 const {run}=game();
 run(`
  Math.random=seeded('proving grounds 0');world=[];entityId=9000;
  p.system='Sigma-13';localProfile=Regions.profile(p.system);p.chapter=13;
  const fit=expectedCombatFit({});
  p.ship=U.ships.indexOf(fit.hull);p.gun=U.guns.indexOf(fit.weapon);
  p.mounts=Array(fit.hull.mounts).fill(p.gun);
  p.gunOwned=[p.gun];p.gunStock={[p.gun]:p.mounts.length};
  p.hull=maxHull();p.shield=maxShield();
  flight.pos=[0,0,0];flight.direction=V.basis();renderer.cam=null;
  const e=makeEnemy([0,0,430]);focusId=e.id;p.rep[e.faction]=-100;e.aggressed=true;
  keyFlight('F2',{});keys.add('KeyJ');
  let cuts=0,low=p.shield;
  for(let i=0;i<30*10&&!e.dead&&mode==='flight';i++){
   updateFlight(1/30);
   if(flight.gunLimitedAt===simTime)cuts++;
   low=Math.min(low,p.shield);
  }
 `);
 assert.ok(run("e.dead&&simTime>1&&mode==='flight'"));
 assert.ok(run('low<maxShield()&&low>0&&p.hull===maxHull()'));
 assert.equal(run('cuts'),0);
});

test('postwar Dispatch quotes a separate reinforced wing and keeps the signed fit on Continue',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};renderPortVista=()=>{};p=newPilot('classic');
 Object.assign(p,{port:'Manhattan',system:'New York',chapter:13,pardonGranted:true,rank:20,dispatchRevision:1,
  dispatchVisit:63,dispatchRefresh:0,contracts:21,credits:215387});
 spawnLocal();stationPage('dispatch');
 const list=terminalJobs(),index=list.findIndex(job=>veteranBounty(job)),ordinary=list[index],cash=p.credits;`);
 assert.ok(run('index>=0&&terminalDeskBody(list).includes("vetposting:")'));
 run(`doAction('vetposting:'+index);const signed=p.mission.def;save();startPilot('classic');`);
 assert.ok(run('p.credits===cash&&p.mission.def.veteranPatrol&&p.mission.def.reward===Math.round(ordinary.reward*1.5)'));
 assert.ok(run('!ordinary.veteranPatrol&&ordinary.key===signed.key'));
 run(`const stage=p.mission.def.steps[0],s=p.mission.bounty;
 s.ships=[];spawnBountyWing(stage,s);
 const veteran=world.find(e=>e.bountySlot===0),fit=expectedCombatFit(veteran);
 const local=makeEnemy([0,0,430],true,0,{model:veteran.model});
 p.ship=7;p.credits=0;p.mounts=[];
 const unchanged=fit===expectedCombatFit(veteran);`);
 assert.ok(run('unchanged&&fit.hull.name==="Needlefish"&&expectedCombatFit(local).hull.name==="Waylark"'));
 assert.ok(run('veteran.model===local.model&&veteran.health>local.health&&veteran.shield>local.shield'));
});

test('local bounties keep a safe offer and the frontier advertises its own regional equipment',()=>{
 const {run}=game();
 run(`p=newPilot('classic');p.chapter=13;
 const job={title:'Lookout',system:'New York',reward:2000,bountySeed:'test',steps:bountySteps(3)};
 const locked=veteranBounty(job);p.pardonGranted=true;
 const far={...job,system:'Omicron Gamma'};
 const wing=veteranBounty(job);`);
 assert.ok(run('!locked&&wing.reward===3000&&job.reward===2000'));
 assert.ok(run('!veteranBounty(far)&&bountyAdvice(far).includes("Anvil Vanguard")&&bountyAdvice(far).includes("3 × Sunline VII")'));
 assert.ok(run('!veteranBounty({...job,terminal:true,terminalType:"installation"})'));
 assert.ok(run('!veteranBounty({...job,steps:[{kind:"escort"}]})'));
 assert.ok(run('p.slot="free";!veteranBounty(job)'));
});

test('the three exploration bands quote entire banks a returning pilot can buy at Hearth',()=>{
 const {run}=game();
 run(`
  p=newPilot('classic');p.chapter=13;p.port='Manhattan';p.system='New York';
  const yard=Regions.dealer(p.system,p.port);
  const route=['Dresden','Omicron Gamma','Unknown Alpha'].map(system=>{
   const fit=patrolBenchmark(system),{weapon,standard,hull}=fit;
   const bank=Array.from({length:hull.mounts},(_,i)=>i?standard:weapon);
   const job={system,bountySeed:'sample',steps:bountySteps(3)};
   const cost=bank.reduce((total,g)=>total+g.price,hull.price);
   const text=bountyAdvice(job);
   const stocked=yard.ships.includes(U.ships.indexOf(hull))&&
    bank.every(g=>!g.missionLoot&&!g.turret&&!g.npcOnly&&g.tier<=hull.weaponClass&&yard.guns.includes(U.guns.indexOf(g)));
   const eligible=[marketRequirements('ship',hull),...bank.map(g=>marketRequirements('gun',g))]
    .every(req=>req.rank<=18&&req.standing<=25);
   return {fit,cost,eligible,stocked,quoted:text.includes(num(cost)+' cr')&&text.includes(hull.name)&&
    text.includes('1 × '+weapon.name)&&text.includes((bank.length-1)+' × '+standard.name)};
  });
 `);
 assert.ok(run('route.every(r=>r.eligible&&r.stocked&&r.quoted&&r.cost<=160000)'));
 assert.ok(run('route.every(({fit},i)=>fit.tier===8+i&&fit.armorDps>progressionFits[6+i].armorDps)'));
});

test('a raider sent in alone is armed for its region without changing wings, contracts or the pilot\'s own purchases',()=>{
 const {run}=game();
 run(`
  p=newPilot('free');world=[];Math.random=seeded('lone raider');
  // Seconds of uninterrupted neutral fire to strip the shield, then the hull,
  // of the region's planned ship.
  const seconds=e=>{
   const mounts=npcWeaponMounts(e),fit=expectedCombatFit(e),gain=pilotDamageGain()*pilotIncomingFireScale({who:'enemy'});
   const drain=field=>mounts.reduce((sum,m)=>{const g=U.guns[m.index];
    return sum+gain*g.rate*npcSalvoDamage(e,g,mounts.length)*(field?(g.shieldDamage||g.damage)/g.damage:1)},0);
   return fit.shield/drain(true)+fit.hull.hull/drain(false);
  };
  const report=U.systems.map(system=>{
   p.system=system.name;localProfile=Regions.profile(p.system);
   const e=makeEnemy([0,0,430]),wing=seconds(e);
   e.ambientRaider=true;const alone=seconds(e);
   p.credits+=1e6;p.ship=U.ships.length-1;p.gun=U.guns.length-1;p.rank=40;
   const rich=seconds(e);
   p.ship=0;p.gun=0;p.credits=0;p.rank=1;
   e.mission=true;const contract=seconds(e);e.mission=false;
   prefs.difficulty='Cadet';const cadet=seconds(e);
   e.ambientRaider=false;const cadetWing=seconds(e);prefs.difficulty='Pilot';
   return {name:p.system,wing,alone,rich,contract,cadet,cadetWing};
  });
 `);
 for(const r of run('report')){
  assert.ok(r.alone<=r.wing&&r.alone<24&&r.alone>=Math.min(r.wing,7.99),r.name+' '+r.alone.toFixed(2)+' of '+r.wing.toFixed(2)+' s');
  assert.equal(r.rich,r.alone,r.name);
  assert.equal(r.cadet,r.cadetWing,r.name);
 }
 assert.ok(run('report.some(r=>r.alone<r.wing*.8)'));
 assert.ok(run(`(()=>{
  p.system='New York';localProfile=Regions.profile(p.system);world=[];flight.pos=[0,0,0];flight.raiderSeed=1;
  introduceRaider();return world.some(e=>e.kind==='enemy'&&loneRaider(e))})()`));
});

test('shields recharge under fire by default and wait only when a recharge pause is set',()=>{
 const {run}=game();
 run(`p.ship=U.ships.findIndex(h=>h.name==='Lintel');delete p.hardware.shield;world=[];
  const after=(pause,seconds)=>{shieldHitPause=pause;p.shield=100;simTime=50;flight.lastHit=50;
   for(let i=0;i<seconds*30;i++){simTime+=1/30;updateShieldRecovery(1/30)}return p.shield};
  const standard=shieldHitPause;`);
 assert.equal(run('standard'),0);
 assert.ok(run('after(0,1)>100'));
 assert.ok(run('after(3,2.9)===100&&after(3,4)>100&&after(3,4)<after(0,4)'));
 // A collapsed field keeps its own timer.
 assert.ok(run('shieldHitPause=3;p.shield=0;p.shieldRecovery=1;flight.lastHit=simTime;updateShieldRecovery(1.5);p.shield>0'));
});
