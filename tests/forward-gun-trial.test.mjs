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

test('every legal bank can discharge all forward guns and turrets from one full charge',()=>{
 const {run}=game();
 run(`const peak=(hull,turret)=>{
  const compatible=U.guns.filter(g=>!g.npcOnly&&!!g.turret===turret&&g.tier<=hull.weaponClass);
  const highest=Math.max(0,...compatible.map(g=>pilotGunPowerPercent(g,hull)));
  return highest*(turret?hull.turrets:hull.mounts);
 };`);
 for(const [name,cost] of run('U.ships.map(h=>[h.name,peak(h,false)+peak(h,true)])')){
  assert.ok(cost>0&&cost<50,name+' draws '+cost+'%');
 }
});
