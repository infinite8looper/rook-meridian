import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function roster(){
 const {run}=game();
 run(`arrive('Kepler');world=world.filter(e=>!e.asterTrade);
 const pos=V.add(asterGalileoCenter,[0,2000,0]);flight.pos=V.add(pos,[0,0,-400]);
 const trader=createAsterHacker('hole-trader',0,30,pos.slice());
 const guard=createAsterHacker('hole-guard',0,31,V.add(pos,[100,0,0]));
 const xeno=createAsterXeno('cobalt-trader',0,32,V.add(pos,[5000,0,0]));
 const carrier=createAsterTrader(0,'transport',0,33,false,true,V.add(pos,[0,120,0]));
 const freighter=createAsterTrader(4,'freighter',0,34,false,true,V.add(pos,[0,150,0]));
 const escort=createAsterTrader(4,'escort',1,34,false,true,V.add(pos,[15,150,0]));
 const wing=createAsterTrader(4,'wing',2,34,false,true,V.add(pos,[30,150,0]));
 const scout=createAsterXeno('cobalt-scout',0,35,V.add(pos,[5000,0,0]));
 const defender=createAsterNaval('Colorado',1,36,V.add(pos,[10000,0,0]));
 const damage=ship=>asterDamageBreakoff(ship,asterPilotJob(ship));`);
 return run;
}
test('Kepler assigns the job of the encounter row even when two roles fly the same hull',()=>{
 const run=roster();
 assert.equal(run('trader.model===guard.model'),true);
 assert.equal(run('[trader,guard,xeno,carrier,freighter,escort,wing,scout,defender].map(asterPilotJob).join()'),
  'trader_job,defend_leader_job,trader_job,transport_job,freighter_job,escort_leader_job,escort_job,scout_job,defend_job');
 assert.equal(run("escort.asterLeg='guard';escort.asterSlot=0;asterPilotJob(escort)"),'defend_leader_job');
 assert.equal(run("asterPilotJob({asterTrade:'expansion-role'})"),null);
});

test('Kepler weights the remaining fitted hull and shield before comparing each job threshold',()=>{
 const run=roster();
 run('trader.health=trader.maxHealth*.75;trader.shield=trader.maxShield*.75');
 assert.equal(run('damage(trader)'),false);
 run('trader.shield-=.01');
 assert.equal(run('damage(trader)'),true);
 run('freighter.health=freighter.maxHealth*.5;freighter.shield=freighter.maxShield*.5');
 assert.equal(run('damage(freighter)'),false);
 run('freighter.shield-=.01');
 assert.equal(run('damage(freighter)'),true);
 assert.equal(run('carrier.health=carrier.maxHealth*.5;damage(carrier)'),false);
 assert.equal(run('carrier.health-=.01;damage(carrier)'),true);
 assert.equal(run('guard.health=1;guard.shield=0;damage(guard)'),false);
 // A shield hit large enough to cross 75% in the HUD's scaled units still
 // leaves this Stiletto above 75% of its original fitted capacity.
 assert.equal(run('trader.health=trader.maxHealth;trader.shield=trader.maxShield*.1;damage(trader)'),false);
});

test('live Kepler traders break away under fire while a defender holds and retreat survives reload',()=>{
 const run=roster();
 run(`p.asterTraffic={heartbeat:3,next:40};p.rep['Lane Hackers']=30;
 world=world.filter(e=>!e.asterTrade||[trader,guard,carrier].includes(e));
 trader.asterLeg='hole-trade';trader.asterDestination='freeport';guard.asterLeg='hole-guard';guard.guardLeg=0;
 hurt(trader,0,2*trader.maxShield,'laser');hurt(guard,guard.health*.05,2*guard.maxShield,'laser');guard.health=1;
 hurt(carrier,carrier.maxHealth*.5,0,'laser');updateLocalWorld(.125)`);
 assert.equal(run('trader.health===trader.maxHealth&&trader.shield===0&&trader.fleeing'),true);
 assert.equal(run('!!guard.fleeing'),false);
 assert.equal(run('!!carrier.fleeing'),false);
 run('hurt(carrier,1,0,"laser");updateLocalWorld(.125)');
 assert.equal(run('carrier.fleeing'),true);
 run(`const before=trader.maxShield;save();prefs.difficulty='Ace';startPilot('free');
  const restoredTrader=world.find(e=>e.asterGroup===30);const saved=world.find(e=>e.asterGroup===33);
 const prior=saved.cruiseCharge;updateLocalWorld(.125)`);
 assert.equal(run('saved.fleeing&&saved.cruiseCharge>prior'),true);
 assert.equal(run('restoredTrader.maxShield'),run('before'));
});

test('a damaged Kishiro transport breaks away from rival traffic while a neutral pilot watches',()=>{
 const run=roster();
 run(`p.asterTraffic={heartbeat:3,next:40};p.rep[carrier.faction]=30;p.rep.Xenos=30;
 world=world.filter(e=>!e.asterTrade||e===carrier||e===scout);
 scout.pos=V.add(carrier.pos,[0,0,240]);scout.asterLeg='hole-guard';scout.guardLeg=0;
 flight.pos=V.add(carrier.pos,[0,0,-800]);carrier.yaw=Math.PI;carrier.pitch=0;
 hurt(carrier,carrier.maxHealth*.6,0,'laser',false,false,scout);updateLocalWorld(.125)`);
 assert.equal(run('isHostile(carrier)'),false);
 assert.equal(run('npcOpponent(carrier)===scout'),true);
 assert.equal(run('carrier.fleeing'),true);
 assert.ok(run('carrier.vel[2]')<0);
 run(`save();startPilot('free');const savedCarrier=world.find(e=>e.asterGroup===33);
 const enemy=world.find(e=>e.asterGroup===35);enemy.dead=true;
 const originalZ=savedCarrier.pos[2];for(let i=0;i<4;i++)updateLocalWorld(.125)`);
 assert.ok(run('savedCarrier.pos[2]')<run('originalZ'));
});
