import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';
import {game} from '../scripts/play/seed-chapter.mjs';

function withInterceptor(){
 const run=wagerVisit();
 run(`reach('door');reply('watch');reach('offer');reply('sign');reach(null);
 doAction('launch');finishApproach();
 const s=wagerState(), beforeShield=p.shield, beforeHull=p.hull;
 // Free-flight contacts can survive docking but aren't in a reloaded save.
 const raider=makeEnemy(V.add(wagerGrid(),[160,0,80]));
 raider.ambientRaider=true;
 function incoming(source,flags={}){
  resolveProjectileContact({who:'enemy',source:source.id,damage:5,weaponKind:'laser',...flags},
   {player:true,point:flight.pos.slice()});
 }`);
 return run;
}

test('an unrelated interceptor cannot attack during formation, the forced hold or the countdown',()=>{
 const run=withInterceptor();
 assert.ok(run("s.phase==='grid'&&dist(flight.pos,wagerGrid())>5000&&factionStanding(raider.faction)<=-60&&!isHostile(raider)"));
 run(`flight.pos=wagerGrid();wagerRival().pos=hollisGrid();flight.auto=null;
 incoming(raider,{disrupt:true});stageWagerGrid();
 raider.pos=V.add(flight.pos,[0,0,-160]);raider.fire=0;
 advanceUntil(()=>s.time>=4,5)`);
 assert.ok(run("s.phase==='countdown'&&!isHostile(raider)&&!bolts.some(b=>b.source===raider.id)"));
 run("incoming(raider,{guidedCollateral:true,disrupt:true});updateWagerRace(35)");
 assert.ok(run("page==='wagerStart'&&!p.cruiseDisabled&&p.hull===beforeHull&&p.shield===beforeShield"));
 run("reply('start');incoming(raider)");
 assert.ok(run("s.phase==='lap'&&!isHostile(raider)&&p.shield===beforeShield"));
});

test('the sanctioned course keeps its batteries, range fighters, mines and disqualification for firing',()=>{
 const run=withInterceptor();
 run(`flight.pos=wagerGrid();stageWagerGrid();startWagerLap(s);
 s.rangeLive=true;callWagerWing(s,16);
 const battery=world.find(e=>e.foundersBattery),fighter=world.find(e=>e.wagerWing);`);
 assert.ok(run('!isHostile(raider)&&isHostile(battery)&&isHostile(fighter)'));
 for(const shot of ['incoming(battery)','incoming(fighter)','incoming(raider,{mineBlast:true})',"incoming(raider,{who:'player'})"]){
  const shield=run('p.shield');
  assert.ok(run(shot+';p.shield')<shield,shot);
 }
 run("wagerWeaponDischarge()");
 assert.ok(run("s.phase==='retry'&&s.failure==='foul'"));
});

test('a race entry cannot protect an off-course pilot, an attacker or a finished racer',()=>{
 const run=withInterceptor();
 run(`flight.pos=wagerGrid();stageWagerGrid();startWagerLap(s);
 const leg=V.mix(flight.pos,wagerPoint(0),.5);
 flight.pos=V.add(leg,[0,2500,0]);incoming(raider)`);
 assert.ok(run('isHostile(raider)&&p.shield<beforeShield'));
 run('flight.pos=leg');
 assert.equal(run('isHostile(raider)'),false);
 run("s.phase='won'");
 assert.equal(run('isHostile(raider)'),true);
 run("s.phase='grid';flight.pos=wagerGrid();hurt(raider,1)");
 assert.ok(run('isHostile(raider)&&raider.returnFireUntil>simTime'));
});

test('an open Wager heat protects the countdown and lap but ends the truce after a false start',()=>{
 const {run}=game();
 run(`renderer.card=()=>{};mountViewer=()=>{};arrive('Dublin');
 dockAt(laneRoutePort('Battleship Wager'));doAction('hollisheat');finishApproach();
 const s=p.mission.trial,raider=makeEnemy(V.add(s.grid,[40,50,60]));
 flight.pos=s.grid.slice();flight.speed=0;flight.auto=null;updateBoardTrial(.1)`);
 assert.ok(run("s.phase==='countdown'&&!isHostile(raider)"));
 run("flight.pos=V.add(s.grid,[0,150,0]);updateBoardTrial(.1)");
 assert.ok(run("s.phase==='grid'&&isHostile(raider)"));
 run("flight.pos=s.grid.slice();updateBoardTrial(.1);updateBoardTrial(3)");
 assert.ok(run("s.phase==='lap'&&!isHostile(raider)"));
});
