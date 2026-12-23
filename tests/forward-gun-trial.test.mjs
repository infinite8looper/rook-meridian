import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function range(){
 const {run}=game();
 run(`p.ship=U.ships.findIndex(h=>h.name==='Lintel');
 const lance=U.guns.findIndex(g=>g.name==='Violet Lance I'),heavy=U.guns.findIndex(g=>g.name==='Violet Lance IV'),
  wind=U.guns.findIndex(g=>g.name==='Windrow Mk II');
 p.gun=lance;p.mounts=[lance,lance,heavy,heavy];p.turretMounts=[];p.up.reactor=3;`);
 return run;
}

test('the dealer predicts the actual mount discharges over 20 seconds of held fire',()=>{
 const run=range();
 run(`world=[];spawnClock=100;focusId=null;flight.pos=[0,0,0];flight.direction=V.basis(0);flight.yaw=flight.pitch=flight.roll=0;
 renderer.cam=null;let fired=0;
 const realFire=markMountFired;
 markMountFired=(actor,key,...rest)=>{
  if(actor===flight)fired+=U.guns[p.mounts[key]].damage;
  return realFire(actor,key,...rest)
 };
 const shoot=()=>{
  fired=0;simTime=0;flight.energy=100;flight.gunTimers=[];mouse.fire=true;
  for(let i=0;i<1200;i++)updateFlight(1/60);
  mouse.fire=false;return Math.round(fired);
 };`);
 for(const fit of ["p.weaponStandby={}","p.mounts[1]=null;p.weaponStandby={0:true}","p.up.reactor=0;p.weaponStandby={}","p.mounts=[wind,wind,wind,wind];p.gun=wind"]){
  run(fit);
  const damage=run('forwardGunTrial().damage');
  assert.ok(damage>0);
  assert.equal(run('shoot()'),damage);
 }
});

test('comparison distinguishes range from sustained damage and leaves cash, weapons and switches alone',()=>{
 const run=range();
 run(`const ghost=U.guns.findIndex(g=>g.name==='Ghost Current');
 const long=forwardGunTrial(),short=forwardGunTrial([ghost,ghost,ghost,ghost]);
 p.mounts[1]=null;p.weaponStandby={0:true};const before=JSON.stringify(p);
 const card=forwardGunComparison(wind);`);
 assert.ok(run('long.limited&&!short.limited&&long.range>short.range&&long.damage<short.damage'));
 assert.match(run('card'),/Replace gun 1.*Fill slot 2/);
 assert.ok(run('before===JSON.stringify(p)'));
 run('p.weaponStandby={0:true,2:true,3:true}');
 assert.ok(run('!forwardGunTrial().damage&&!forwardGunTrial().range'));
});

test('the Lintel fires its full lance bank in bursts and the HUD and dealer report the live draw',()=>{
 const run=range();
 run(`const violet=U.guns.findIndex(g=>g.name==='Violet Lance VII');
 p.gun=violet;p.mounts=Array(4).fill(violet);p.weaponStandby={};p.shield=maxShield();
 world=[];spawnClock=100;focusId=null;flight.pos=[0,0,0];flight.direction=V.basis(0);
 flight.yaw=flight.pitch=flight.roll=0;renderer.cam=null;
 const labels=[],realFire=markMountFired;
 const canvas={save(){},restore(){},createLinearGradient(){return {addColorStop(){}}},
  fillRect(){},drawImage(){},fillText(text){labels.push(text)}};
 cockpitRadar=deckInstrument=hullPlot=()=>{};
 let shots=[];
 markMountFired=(actor,key,...rest)=>{
  if(actor===flight)shots[key]=(shots[key]||0)+1;
  return realFire(actor,key,...rest)
 };
 const burstTest=level=>{
  p.up.reactor=level;simTime=0;flight.energy=100;flight.gunTimers=[];mouse.fire=true;shots=[];
  const preview=forwardGunTrial();
  updateFlight(1/60);
  const opening=shots.slice(),cost=100-flight.energy;
  labels.length=0;
  cockpitConsole(canvas,ship(),cockpitFit(ship()),null,{loss:0},null);
  const cap=labels.find(label=>label.includes('% CAP'));
  const metrics=Codex.metrics('gun',U.guns[violet],ship());
  const draw=metrics.find(m=>m.label==='Reactor draw').value;
  const demand=metrics.find(m=>m.label==='Draw at full fire').value;
  let low=null;
  for(let i=1;i<1200;i++){
   updateFlight(1/60);
   if(low===null&&flight.energy<20)low=simTime;
  }
  mouse.fire=false;
  return {opening,cost,cap,draw,demand,low,preview,damage:shots.reduce((s,n)=>s+n,0)*U.guns[violet].damage};
 };
 const stock=burstTest(0),upgraded=burstTest(4);`);
 for(const report of run('[stock,upgraded]')){
  assert.deepEqual(Array.from(report.opening),[1,1,1,1]);
  assert.ok(report.cost>0&&report.cost<15);
  assert.ok(report.cap.startsWith(Math.round(100-report.cost)+'% CAP'));
  assert.equal(report.draw,+((report.cost/4).toFixed(2))+'% / shot');
  assert.equal(report.demand,+((report.cost/4*3).toFixed(1))+'% / s');
  assert.equal(report.preview.damage,report.damage);
  assert.ok(report.preview.limited);
 }
 assert.ok(run('stock.low>2.5&&stock.low<5&&upgraded.low>2*stock.low&&upgraded.damage>stock.damage'));
});

test('five complete volleys fit every legal bank on Pilot and Cadet including mixed turrets',()=>{
 const {run}=game();
 run(`const peak=(hull,turret,sustained)=>{
  const compatible=U.guns.filter(g=>!g.npcOnly&&!!g.turret===turret&&g.tier<=hull.weaponClass);
  const highest=Math.max(0,...compatible.map(g=>pilotGunPowerPercent(g,hull)*(sustained?g.rate:1)));
  return highest*(turret?hull.turrets:hull.mounts);
 };`);
 for(const difficulty of ['Pilot','Cadet','Ace']){
  run("prefs.difficulty='"+difficulty+"'");
  for(const [name,cost,flow] of run('U.ships.map(h=>[h.name,peak(h,false)+peak(h,true),peak(h,false,true)+peak(h,true,true)])')){
   assert.ok(cost>0&&cost<(difficulty==='Ace'?50:20),name+' draws '+cost+'%');
   if(difficulty!=='Ace')assert.ok(flow>0&&flow<50,name+' draws '+flow+'% per second');
  }
 }
});

test('Morrowglass can hold heavy and rapid fire while Ace retains unassisted draw',()=>{
 const {run}=game();
 run(`p.ship=U.ships.findIndex(h=>h.name==='Morrowglass');p.up.reactor=0;
 p.turretMounts=[];p.shield=maxShield();p.weaponStandby={};
 world=[];spawnClock=100;focusId=null;flight.pos=[0,0,0];flight.direction=V.basis(0);
 flight.yaw=flight.pitch=flight.roll=0;renderer.cam=null;
 const realFire=markMountFired;
 let counts;
 markMountFired=(actor,key,...args)=>{
  if(actor===flight)counts[key]++;
  return realFire(actor,key,...args);
 };
 const trial=(name,difficulty)=>{
  prefs.difficulty=difficulty;
  p.gun=U.guns.findIndex(g=>g.name===name);p.mounts=Array(ship().mounts).fill(p.gun);
  simTime=0;flight.energy=100;flight.gunTimers=[];delete flight.gunLimitedAt;
  mouse.fire=true;counts=p.mounts.map(()=>0);bolts=[];
  const gun=U.guns[p.gun],preview=forwardGunTrial();
  let cost,limited;
  for(let i=0;i<1200;i++){
   updateFlight(1/60);
   cost??=100-flight.energy;
   if(flight.gunLimitedAt!=null)limited??=simTime;
  }
  mouse.fire=false;
  return {cost,limited,raw:gunPowerPercent(gun,ship())*p.mounts.length,preview:preview.damage,
   actual:Math.round(counts.reduce((sum,n)=>sum+n,0)*gun.damage)};
 };`);
 for(const gun of ['Glutrot Mk I','Boarding Axe Mk I']){
  const pilot=run("trial('"+gun+"','Pilot')"),ace=run("trial('"+gun+"','Ace')");
  assert.ok(Math.abs(ace.cost-ace.raw)<1e-8&&ace.cost>pilot.cost);
  assert.ok(ace.limited<1.6&&pilot.limited>2.7&&pilot.limited<4);
  assert.equal(pilot.preview,pilot.actual);
  assert.equal(ace.preview,ace.actual);
  assert.ok(pilot.actual>ace.actual);
 }
});
