import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function range(){
 const {run}=game();
 run(`p=newPilot('classic');p.port=null;spawnLocal();enterFlight();
  const hit=(damage,who='enemy',mineBlast=false)=>{
   const before=p.hull+p.shield;
   resolveProjectileContact({who,damage,shieldDamage:damage,weaponKind:'laser',mineBlast},{player:true,point:flight.pos});
   return before-p.hull-p.shield;
  };`);
 return run;
}

test('overlapping enemy hits ease off on Pilot and Cadet, then return to normal after a break',()=>{
 for(const level of ['Pilot','Cadet']){
  const run=range();
  const [first,late,recovered]=run(`prefs.difficulty='${level}';p.shield=0;
   const first=hit(10);for(let i=0;i<18;i++)hit(10);
   const late=hit(10);simTime+=4;[first,late,hit(10)]`);
  assert.ok(Math.abs(first-(level==='Pilot'?3.042:2.25))<1e-6);
  assert.ok(late>0&&late<first*.2);
  assert.ok(Math.abs(first-recovered)<1e-6);
 }
});

test('one heavy shield strike does not soften the next hull hit',()=>{
 const run=range();
 assert.ok(run(`prefs.difficulty='Pilot';p.shield=maxShield();
  hit(200);p.shield=0;Math.abs(hit(10)-3.042)<1e-6`));
});

test('Pilot has a six-second turn under concentrated fire but cannot tank it indefinitely',()=>{
 const run=range();
 run(`p.shield=maxShield();p.hull=maxHull();
  const barrage=count=>{for(let i=0;i<count&&mode==='flight';i++){simTime+=.05;hit(12)}};
  barrage(120)`);
 assert.ok(run('p.shield>0&&p.shield<maxShield()/4&&p.hull===maxHull()'));
 assert.ok(run('barrage(40);p.shield===0&&p.hull>0&&p.hull<maxHull()'));
 assert.ok(run('barrage(320);mode==="dead"'));
});

test('a volley can break shields and kill the pilot, without reducing mines, self damage or Ace fire',()=>{
 const run=range();
 run(`prefs.difficulty='Pilot';p.shield=maxShield();p.hull=maxHull();
  for(let i=0;i<45;i++){simTime+=.05;hit(12)}`);
 assert.ok(run('p.hull===maxHull()&&p.shield>0&&p.shield<maxShield()'));
 run('p.shield=0');
 assert.ok(run("Math.abs(hit(10,'enemy',true)-7.8)<1e-6&&Math.abs(hit(10,'player')-7.8)<1e-6"));
 assert.ok(run("prefs.difficulty='Ace';Math.abs(hit(10)-13.5)<1e-6"));
 assert.ok(run("prefs.difficulty='Pilot';for(let i=0;i<250&&mode==='flight';i++){simTime+=.05;hit(12)}mode==='dead'"));
});
