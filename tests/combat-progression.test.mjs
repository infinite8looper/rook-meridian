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
  p.system='Omicron Alpha';localProfile=Regions.profile(p.system);
  const fit=expectedCombatFit({}),foe={kind:'enemy'},testWeapon={rate:5,damage:1000};
  const rate=testWeapon.rate*pilotDamageGain()*pilotIncomingFireScale({who:'enemy'});
  const seconds=()=> (fit.hull.hull+fit.shield)/(rate*npcSalvoDamage(foe,testWeapon,1));
  const stock=seconds();
  p.hardware.shield='empty';p.ship=0;p.up.shield=6;
  const stripped=seconds();
  p.mission={source:'job'};foe.mission=true;
 `);
 assert.ok(run('matches&&fit.shield>2*fit.hull.shield'));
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
