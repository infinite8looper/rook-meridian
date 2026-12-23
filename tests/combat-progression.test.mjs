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
    marketRequirements('gun',fit.weapon).rank<=careerRanks[chapter]&&fit;
  });
 `);
 assert.ok(run("fits.length===storyFitSteps.length&&fits.every((fit,i)=>fit&&(!i||fit.tier>=fits[i-1].tier))"));
 assert.equal(run("fits[11].hull.name+' / '+fits[11].weapon.name"),'Lintel / Violet Lance VII');
 // Returning to the starting system with a strike wing is different from a local job.
 assert.equal(run("p.system='New York';localProfile=Regions.profile(p.system);npcCombatTier({mission:true})"),6);
 assert.equal(run("npcCombatTier({mission:false})"),1);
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
