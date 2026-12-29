import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

// The fleet as the pilot meets it once Shear's torpedoes have opened her side.
function battle(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');
 Object.assign(p,{system:'Tau-29',chapter:6,port:null,mission:{source:'story',step:5,index:6,n:0,system:'Tau-29',krellRevision:3}});
 spawnLocal();enterFlight();
 let s=expeditionState(),r=s.fieldDeparture,e;
 r.course=r.tobinAway=r.sighted=true;krellPhase('fleet',hollowFleetFix());
 r.battle=true;e=expeditionShip('sundial');e.cloak=0;e.health-=580;
 focusId=e.id;
 function place(x,y,z){
  const b=V.basis(e.yaw,e.pitch,e.roll);
  flight.pos=mountToWorld([x,y,z],e.pos,b,e.scale);flight.vel=[0,0,0];
 }
 function strike(key,damage=100){
  const mount=deckGunMounts(e).find(m=>m.key===key),to=npcMountPose(e,mount).targetPoint;
  const b=V.basis(e.yaw,e.pitch,e.roll),from=V.add(to,V.mul(b[1],120)),hit=weaponRayContact(from,V.mul(b[1],-1),e,200);
  const left=hitNpcFitting(e,hit.mount,damage);
  return hit.mount?.key;
 }
 const loseAll=()=>{for(const m of deckGunMounts(e))while(e.fittingHealth?.[m.key]!==0)strike(m.key)};`);
 return run;
}

test('each of the six guns is hit through the raised field and shot off alone',()=>{
 const run=battle();run('updateSundial(e,s,.05)');
 assert.equal(run('e.shield'),run('sundialField'));
 assert.deepEqual([...run('deckGunMounts(e).map(m=>strike(m.key,1))')],['t0','t1','t2','t3','t4','t5']);
 run(`while(e.fittingHealth.t2!==0)strike('t2')`);
 assert.deepEqual([...run('deckGunMounts(e).map(m=>m.key)')],['t0','t1','t3','t4','t5']);
 assert.equal(run('e.shield'),run('sundialField'));
 assert.equal(run('e.health'),run('sundialHull-580'));
});

test('a close pass by a gun house counts and a wide one meets the field',()=>{
 const run=battle();run('updateSundial(e,s,.05)');
 const pass=run(`(()=>{const b=V.basis(e.yaw,e.pitch,e.roll),to=npcMountPose(e,deckGunMounts(e)[0]).targetPoint;
  return [5.5,14].map(x=>weaponRayContact(V.add(to,V.add(V.mul(b[1],120),V.mul(b[2],x))),V.mul(b[1],-1),e,200)?.mount?.key||'field')})()`);
 assert.deepEqual([...pass],['t0','field']);
});

test('the live guns fire at Rook and a lost gun stays silent',()=>{
 const run=battle();
 run(`place(0,14,3);const shots=[];const bolt=launchBolt;
 launchBolt=function(pos,vel,shot){if(shot?.source===e.id){
  const near=sundialSeats.map((_,i)=>dist(defenseBatteryPose(e,i,V.basis(e.yaw,e.pitch,e.roll)).anchor,pos));
  shots.push(near.indexOf(Math.min(...near)))}return bolt.apply(this,arguments)};
 for(let i=0;i<240;i++){s.age+=.05;simTime+=.05;updateSundial(e,s,.05)}`);
 assert.deepEqual([...new Set(run('shots'))].sort(),[0,1,2,3,4,5]);
 run(`for(const key of ['t0','t3'])while(e.fittingHealth?.[key]!==0)strike(key);
 shots.length=0;for(let i=0;i<240;i++){s.age+=.05;simTime+=.05;updateSundial(e,s,.05)}`);
 assert.deepEqual([...new Set(run('shots'))].sort(),[1,2,4,5]);
 run('loseAll();shots.length=0;for(let i=0;i<240;i++){s.age+=.05;simTime+=.05;updateSundial(e,s,.05)}');
 assert.equal(run('shots.length'),0);
});

test('her shield holds until the last gun, then breaks for good, and the orders follow',()=>{
 const run=battle();
 run(`place(0,14,3);const tickDeck=()=>{s.age+=.05;updateSundial(e,s,.05)};tickDeck();hurt(e,300,300,'energy');tickDeck()`);
 assert.equal(run('e.shield'),run('sundialField'));
 assert.match(run('gunDeckStage(e).order'),/guns/);
 assert.match(run(`taskLine(currentTask(),'keyboard')`),/gun/);
 run('loseAll();tickDeck();hurt(e,300,300,"energy");for(let i=0;i<100;i++)tickDeck()');
 assert.ok(run('e.shield')<run('sundialField'));
 assert.match(run('gunDeckStage(e).order'),/shield/);
 run('e.shield=0;tickDeck()');
 assert.match(run('gunDeckStage(e).order'),/Finish/);
 assert.match(run(`taskLine(currentTask(),'keyboard')`),/hull/);
});

test('the sight moves to a gun ahead once the last one has slid off the nose',()=>{
 const run=battle();
 run(`place(0,6,8);const b=V.basis(e.yaw,e.pitch,e.roll);
 function face(point){const look=lookAt(flight.pos,point).basis[2];flight.yaw=Math.atan2(look[0],look[2]);flight.pitch=Math.asin(look[1]);flight.roll=0;
  if(V.dot(V.basis(flight.yaw,flight.pitch,0)[2],look)<.99)flight.pitch=-flight.pitch}
 face(e.pos);updateSundial(e,s,.5)`);
 const first=run('e.trackedGun');
 assert.ok(['t0','t1'].includes(first),first);
 run('place(0,2,2.1);face(mountToWorld([0,.6,-1],e.pos,b,e.scale));for(let i=0;i<4;i++)updateSundial(e,s,.5)');
 assert.ok(!['t0','t1'].includes(run('e.trackedGun')),run('e.trackedGun'));
 run(`e.trackedGun='t0';for(let i=0;i<4;i++)updateSundial(e,s,.5)`);
 assert.equal(run('e.trackedGun'),'t0','A gun chosen by hand stays chosen');
});

test('fires come at sixty and thirty percent hull, and only then',()=>{
 const run=battle();
 assert.deepEqual([...run('[1,.61,.6,.31,.3,.05].map(x=>deckFireCount({health:x,maxHealth:1}))')],[0,0,2,2,6,6]);
 const drawn=share=>run(`(()=>{e.health=e.maxHealth*${share};const seen=[];
  const r={glow(){},card(path){seen.push(path)},mesh(key){seen.push(key)}};
  drawDeckWounds(e,r,V.basis(e.yaw,e.pitch,e.roll),200,4);return seen.length})()`);
 const [whole,first,last]=[1,.6,.05].map(drawn);
 assert.equal(whole,0);assert.ok(first>0&&last>first*2,`${first} then ${last}`);
});

test('a save made mid-fight keeps the lost guns, and one from before keeps its share of hull',()=>{
 const run=battle();
 run(`updateSundial(e,s,.05);while(e.fittingHealth?.t1!==0)strike('t1');e.health=1900;save();
 p=JSON.parse(JSON.stringify(p));spawnLocal();s=expeditionState();e=expeditionShip('sundial')`);
 assert.deepEqual([...run('[e.health,e.maxHealth,e.shield,e.fittingHealth.t1,deckGunMounts(e).length]')],[1900,3200,1000,0,5]);
 run(`save();p=JSON.parse(JSON.stringify(p));
 {const old=p.mission.expeditionState,ship=old.ships.sundial;delete old.fieldDeparture.flagField;
 for(const key of ['hullRating','batteries','batteryReload','fittingHealth'])delete ship[key];Object.assign(ship,{health:400,shield:0})}
 spawnLocal();s=expeditionState();e=expeditionShip('sundial');updateSundial(e,s,.05)`);
 assert.deepEqual([...run('[e.health,e.maxHealth,e.shield,deckGunMounts(e).length]')],[800,3200,0,6]);
 run('focusId=e.id;loseAll();updateSundial(e,s,.05);hurt(e,5000,5000,"energy")');
 assert.equal(run('!!e.dead'),true);
});

test('her fighters spread over Rook’s friends, and Shear holds fire with a friend in the way',()=>{
 const run=battle();
 run('buildFieldShear(s)');
 const marks=run(`expeditionShips().filter(q=>q.sundialScreen&&!q.capital).map(q=>fieldBattleTarget(q,s)?.expeditionRole)`);
 assert.equal(marks.length,6);
 assert.equal(new Set(marks).size,5,[...marks].join());
 run(`const one=expeditionShip('shear0'),two=expeditionShip('shear1'),mark=expeditionShips().find(q=>q.sundialScreen&&!q.capital);
 const at=(q,z)=>{q.pos=[0,30000,z];q.vel=[0,0,0]};at(one,0);at(mark,600);at(two,300)`);
 assert.equal(run('bellEscortBlocked(one,mark,[0,30000,20],[0,0,1],900,1200)'),true);
 run('two.pos=[200,30000,300]');
 assert.equal(run('bellEscortBlocked(one,mark,[0,30000,20],[0,0,1],900,1200)'),false);
});

test('only her bow pair fires at Rook’s friends',()=>{
 const run=battle();
 run(`buildFieldShear(s);place(0,90,0);const used=new Set(),mark=expeditionShip('shear0');
 mark.pos=mountToWorld([0,16,3],e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale);
 const bolt=launchBolt;launchBolt=function(pos,vel,shot){if(shot?.source===e.id){
  const near=sundialSeats.map((_,i)=>dist(defenseBatteryPose(e,i,V.basis(e.yaw,e.pitch,e.roll)).anchor,pos));used.add(near.indexOf(Math.min(...near)))}return bolt.apply(this,arguments)};
 for(let i=0;i<240;i++)updateDefenseBattery(e,mark,.05)`);
 assert.deepEqual([...run('[...used]')].sort(),[0,1]);
});

test('the plate asks for the trigger once a gun is in the sight, and for F2 when it is not',()=>{
 const run=battle();
 run(`place(0,9,4);updateSundial(e,s,.05);e.trackedGun='t0';
 const look=()=>{const d=V.unit(V.sub(aimSolution(e,gun().projectileSpeed||600,flight.pos,!!gun().beam),flight.pos));
  flight.yaw=Math.atan2(d[0],d[2]);flight.pitch=Math.asin(d[1]);flight.roll=0;flight.direction=V.basis(flight.yaw,flight.pitch,0);renderer.cam=null};look()`);
 assert.deepEqual([...run('[hostileTask(e).action.verb,hostileTask(e).action.command]')],['Fire on','fire']);
 run('flight.yaw+=.5;flight.direction=V.basis(flight.yaw,flight.pitch,0)');
 assert.deepEqual([...run('[hostileTask(e).action.verb,hostileTask(e).action.command]')],['Track','goto']);
});

test('a chosen gun behind the hull gets a movement key until the deck clears',()=>{
 const run=battle();
 run(`place(0,-6,2);e.trackedGun='t1';updateSundial(e,s,.5)`);
 assert.ok(run("e.gunsInView===false&&e.trackedGun==='t1'"));
 assert.match(run("taskControl(hostileTask(e).action,'keyboard').press"),/^flighthold:Key[AIKD]$/);
 run("place(0,7,4);updateSundial(e,s,.5)");
 assert.ok(run("e.gunsInView===true&&e.trackedGun==='t1'"));
 assert.notEqual(run('hostileTask(e).action.verb'),'Move clear of');
});

test('a short projectile step through the field reaches the same gun as a continuous beam',()=>{
 const run=battle();
 const hits=run(`(()=>{
  updateSundial(e,s,.05);
  const up=V.basis(e.yaw,e.pitch,e.roll)[1],bad=[];
  for(const gun of deckGunMounts(e)){
   const to=npcMountPose(e,gun).targetPoint,from=V.add(to,V.mul(up,260)),axis=V.mul(up,-1);
   const beam=weaponRayContact(from,axis,e,270);
   if(beam?.mount?.key!==gun.key)continue;
   let hit;
   for(let d=0;d<270&&!hit;d+=10)hit=weaponRayContact(V.add(from,V.mul(axis,d)),axis,e,10);
   if(hit?.mount?.key!==gun.key)bad.push(gun.key);
  }
  return bad;
 })()`);
 assert.deepEqual([...hits],[]);
});
