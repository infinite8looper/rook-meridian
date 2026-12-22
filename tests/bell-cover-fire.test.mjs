import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function crossing(){
 const {run}=game();
 run(`world=[];flight.pos=[0,0,-80];flight.vel=[0,0,0];
 const guard=(role,pos)=>add('traffic',role,pos,{bellRole:role,model:27,health:200,maxHealth:200,
  shield:80,gunSlots:2,turretSlots:0,fitClass:2,gunIndex:4,gunLoadout:[4,4],scale:3,r:8,fire:0});
 const lead=guard('pike0',[0,0,0]),wing=guard('pike1',[0,0,80]),foe=makeEnemy([0,0,250]);
 foe.bellFoe=true;
 const fire=()=>fireNpcGuns(lead,[0,0,1],foe,false,foe.pos,.01);
 const reset=()=>advanceNpcWeapons(lead,.15);`);
 return run;
}

test('Pike holds fire through a wingmate, Quill or Rook, without spending energy or banking a salvo',()=>{
 const run=crossing();
 assert.equal(run('fire()'),0);
 assert.ok(run('bolts.length===0&&lead.weaponBank.energy===100'));
 run(`wing.pos=[0,0,350];const transport=guard('quill',[0,0,165]);reset()`);
 assert.equal(run('fire()'),0);
 run('transport.docked=true;flight.pos=[0,0,110];reset()');
 assert.equal(run('fire()'),0);
 run('flight.pos=[0,0,-80];reset()');
 assert.ok(run('fire()===2&&fire()===0&&bolts.length===2&&lead.weaponBank.energy<100'));
});

test('a crossing ship masks only the affected muzzle at predicted bolt arrival',()=>{
 const run=crossing();
 run(`const dt=80/U.guns[4].projectileSpeed;
  wing.pos=[25,0,80];wing.vel=[-25/dt,0,0]`);
 assert.equal(run('fire()'),0);
 run('wing.pos=[0,0,80];reset()');
 assert.equal(run('fire()'),2);
 run('wing.pos=[7,0,80];wing.vel=[0,0,0];reset()');
 assert.equal(run('fire()'),1);
});

test('a wingmate turning into a live round after launch still takes the hit',()=>{
 const run=crossing();
 run(`wing.pos=[45,0,80];fire();wing.pos=[0,0,80];
  const bolt=bolts[0],hit=projectileImpact(bolt,bolt.pos,V.add(bolt.pos,V.mul(bolt.vel,.2)));
  applyProjectileImpact(bolt,hit)`);
 assert.ok(run('hit.entity===wing&&wing.shield<80&&wing.damageContributors[0][0]===lead.damageId'));
});

test('a masked missile stays on the rail until the initial departure is clear',()=>{
 const run=crossing();
 run(`lead.launcherIndex=0;lead.missileStock=2;
  const rack=npcLauncherRack(lead,'launcher');
  wing.pos=V.add(rack.pos,V.mul(rack.basis[2],30));
  const salvo=()=>{const prior=Math.random;Math.random=()=>0;
   try{fireCombatSalvo(lead,foe.pos,foe,.02)}finally{Math.random=prior}};
  salvo()`);
 assert.ok(run('lead.missileStock===2&&!lead.rackFeed&&bolts.length===0'));
 run('wing.dead=true;lead.fire=0;salvo()');
 assert.ok(run('lead.missileStock===1&&lead.rackFeed>0&&bolts.length===1'));
});
