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
 // The stock mixed bank can now sustain the full trial on Pilot.
 p.up.reactor=0;
 const assisted=forwardGunTrial();
 prefs.difficulty='Ace';p.up.reactor=3;
 const upgraded=forwardGunTrial();
 p.up.reactor=0;
 const long=forwardGunTrial(),short=forwardGunTrial([ghost,ghost,ghost,ghost]);
 p.mounts[1]=null;p.weaponStandby={0:true};const before=JSON.stringify(p);
 const card=forwardGunComparison(wind);`);
 assert.ok(run('!assisted.limited&&assisted.damage>upgraded.damage'));
 assert.ok(run('upgraded.limited&&upgraded.damage>long.damage&&upgraded.range===long.range'));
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
  p.up.reactor=level;simTime=0;flight.energy=100;flight.gunTimers=[];mouse.fire=true;shots=[];delete flight.gunLimitedAt;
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
  return {opening,cost,cap,draw,demand,low,end:flight.energy,limited:flight.gunLimitedAt!=null,preview,damage:shots.reduce((s,n)=>s+n,0)*U.guns[violet].damage};
 };
 const stock=burstTest(0),upgraded=burstTest(4);`);
 for(const report of run('[stock,upgraded]')){
  assert.deepEqual(Array.from(report.opening),[1,1,1,1]);
  assert.ok(report.cost>0&&report.cost<15);
  assert.ok(report.cap.startsWith(Math.round(100-report.cost)+'% CAP'));
  assert.equal(report.draw,+((report.cost/4).toFixed(2))+'% / shot');
  assert.equal(report.demand,+((report.cost/4*3).toFixed(1))+'% / s');
  assert.equal(report.preview.damage,report.damage);
  assert.equal(report.preview.limited,report.limited);
 }
 assert.ok(run('stock.low>18&&stock.low<20&&!stock.limited&&upgraded.low==null&&upgraded.end>95&&upgraded.damage===stock.damage'));
});

test('a depleted Lintel can sustain its four lances on rejoining the Choir fight',()=>{
 const run=range();
 run(`const violet=U.guns.findIndex(g=>g.name==='Violet Lance VII');
 p.gun=violet;p.mounts=Array(4).fill(violet);p.weaponStandby={};p.up.reactor=0;
 p.shield=maxShield();world=[];spawnClock=120;focusId=null;renderer.cam=null;
 flight.pos=[0,0,0];flight.direction=V.basis(0);flight.yaw=flight.pitch=flight.roll=0;
 const mark=markMountFired,shots=[0,0,0,0];
 markMountFired=(actor,key,...rest)=>{
  if(actor===flight)shots[key]++;
  return mark(actor,key,...rest);
 };
 function depleted(hz){
  // Rejoin in mid-fight with the original charge, well below two volleys.
  flight.energy=7.094;flight.gunTimers=[];delete flight.gunLimitedAt;
  shots.fill(0);mouse.fire=true;
  for(let i=0;i<10*hz;i++)updateFlight(1/hz);
  mouse.fire=false;
  return shots.every(n=>n>=27)&&flight.gunLimitedAt==null&&flight.energy>0&&flight.energy<10;
 }`);
 assert.ok(run('depleted(30)&&depleted(60)'));
 assert.ok(run('pilotAuxiliaryPower(10)===0&&pilotAuxiliaryPower(0)>pilotAuxiliaryPower(8)'));
 assert.ok(run("prefs.difficulty='Cadet';pilotAuxiliaryPower(0)>0"));
 assert.ok(run("prefs.difficulty='Ace';pilotAuxiliaryPower(0)===0"));
});

test('twelve complete volleys fit every legal bank on Pilot and Cadet including mixed turrets',()=>{
 const {run}=game();
 run(`const peak=(hull,turret,sustained)=>{
  const compatible=U.guns.filter(g=>!g.npcOnly&&!!g.turret===turret&&g.tier<=hull.weaponClass);
  const highest=Math.max(0,...compatible.map(g=>pilotGunPowerPercent(g,hull)*(sustained?g.rate:1)));
  return highest*(turret?hull.turrets:hull.mounts);
 };`);
 for(const difficulty of ['Pilot','Cadet','Ace']){
  run("prefs.difficulty='"+difficulty+"'");
  for(const [name,recharge,cost,flow] of run('U.ships.map(h=>[h.name,reactorRechargePercent(h),peak(h,false)+peak(h,true),peak(h,false,true)+peak(h,true,true)])')){
   assert.ok(cost>0&&cost<(difficulty==='Ace'?50:100/12),name+' draws '+cost+'%');
   if(difficulty!=='Ace')assert.ok(flow>0&&flow-recharge<(difficulty==='Pilot'?8:6),name+' draws '+flow+'% per second');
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
  assert.ok(ace.limited<1.6&&pilot.limited>11&&pilot.limited<19);
  assert.equal(pilot.preview,pilot.actual);
  assert.equal(ace.preview,ace.actual);
  assert.ok(pilot.actual>ace.actual);
 }
});

test('starter patrol guns sustain a shield rebuild and leave reactor upgrades useful',()=>{
 const {run}=game();
 run(`p.ship=U.ships.findIndex(h=>h.name==='Waylark');
 const writ=U.guns.findIndex(g=>g.name==='Writ Mk I'),second=U.guns.findIndex(g=>g.name==='Writ Mk II');
 p.mounts=[writ,second,second];p.gun=writ;p.up.reactor=0;p.shield=maxShield();
 p.turretMounts=[];p.weaponStandby={};const flow=()=>p.mounts.reduce((sum,i)=>{
  const g=U.guns[i];return sum+pilotGunPowerPercent(g,ship())*g.rate;
 },0);`);
 for(const level of ['Pilot','Cadet']){
  run("prefs.difficulty='"+level+"';p.up.reactor=0");
  const draw=run('flow()');
  assert.ok(draw<=run('1.04*pilotReactorRate()'));
  assert.ok(draw>run('pilotReactorRate()'));
  assert.equal(run('p.up.reactor=1;flow()'),draw);
  assert.ok(draw<run('pilotReactorRate()'));
 }
 run("prefs.difficulty='Ace'");
 assert.ok(Math.abs(run('flow()')-14.875)<1e-6);
 run(`prefs.difficulty='Pilot';p.up.reactor=0;world=[];spawnClock=150;focusId=null;
 flight.pos=[0,0,0];flight.direction=V.basis(0);flight.yaw=flight.pitch=flight.roll=0;
 renderer.cam=null;mouse.fire=true;let shots=0;const mark=markMountFired;
 markMountFired=(actor,...args)=>{if(actor===flight)shots++;mark(actor,...args)};
 for(let i=0;i<30*60;i++)updateFlight(1/60);
 mouse.fire=false`);
 assert.ok(run('shots>=660&&flight.energy>35&&flight.gunLimitedAt==null'));
 run(`const lance=U.guns.findIndex(g=>g.name==='Violet Lance I');
 p.gun=lance;p.mounts=Array(3).fill(lance);shots=0;flight.gunTimers=[];flight.energy=100;
 // A collapsing fitted field draws from the gun plant for the full
 // rebuild. A static firing-range budget misses this sustained load.
 p.shipyardFittings=true;delete p.hardware.shield;
 const full=maxShield();p.shield=0;shieldCollapsed(full);
 mouse.fire=true;for(let i=0;i<45*60;i++)updateFlight(1/60);mouse.fire=false`);
 assert.ok(run('p.shield>.99*full&&p.shield<full'));
 assert.ok(run('shots>=3*45*.95*U.guns[lance].rate&&flight.energy>50&&flight.gunLimitedAt==null'));
 assert.ok(run("prefs.difficulty='Ace';flow()>2*pilotReactorRate()"));
});

test('a frontier hull budgets guns below its own class for a longer fight on Pilot only',()=>{
 const {run}=game();
 run(`p.up.reactor=0;const mixed=(name,...guns)=>{
  const hull=U.ships.find(h=>h.name===name);p.ship=U.ships.indexOf(hull);
  return guns.reduce((sum,n)=>{const g=U.guns.find(q=>q.name===n);return sum+pilotGunPowerPercent(g,hull)*g.rate},0)-pilotReactorRate();
 };
 const first=()=>mixed('Kestrel Vanguard','Violet Lance VII','Daybreak 6','Daybreak 6','Daybreak 6');`);
 // The first frontier outfit used to drain almost eight percent a second.
 assert.ok(run('first()>4&&first()<6'));
 assert.ok(run("Math.abs(first()-(prefs.difficulty='Cadet',first()))<1e-9"));
 assert.ok(run("prefs.difficulty='Ace';first()>8"));
 // Guns of the hull's own class keep the ordinary Pilot budget.
 assert.ok(run("prefs.difficulty='Pilot';mixed('Morrowglass','Glutrot Mk I','Glutrot Mk I','Glutrot Mk I','Glutrot Mk I')>6"));
});

test('Greyhaven offers a sustainable gun for the university run and reuses a paid spare',()=>{
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:4,rank:9,system:'Leeds',port:'Leeds',tobinGift:true,credits:25000});
  spawnLocal();stationPage('dispatch');
  const amount=p.credits,base=forwardGunTrial(),offer=outboundGunCheck(),index=offer.index;`);
 assert.match(run('ui.innerHTML'),/Empty mount 2/);
 assert.ok(run('!offer.owned&&offer.trial.damage>base.damage&&!offer.trial.limited&&offer.trial.range>=base.range'));
 run("doAction('acceptstory');doAction('checkgun:'+index)");
 assert.ok(run("counter.type==='gun'&&counter.selected.gun===index&&counter.stock==='dealer'&&p.credits===amount"));
 run("doAction('transact')");
 assert.match(run('ui.innerHTML'),/class="act primary"[^>]*data-action="fit:add"|data-action="fit:add"[^>]*class="act primary"/);
 run("stationPage('dispatch')");
 assert.ok(run('p.credits===amount-offer.gun.price&&outboundGunCheck().owned'));
 run("doAction('checkgun:'+index)");
 assert.ok(run("counter.stock==='hold'&&counter.selected.gun===index"));
 run("doAction('fit:add')");
 assert.match(run('ui.innerHTML'),/Return to Dispatch/);
 run("doAction('dock:dispatch')");
 assert.ok(run('!counter.outbound'));
 assert.ok(run("p.mounts[1]===index&&forwardGunTrial().damage===offer.trial.damage&&p.credits===amount-offer.gun.price"));
 assert.equal(run("plottedInvitation()"),'Launch for Scholar’s Reach');
 assert.equal(run("p.credits=0;outboundGunCheck()"),null);
 assert.equal(run("p.credits=amount;p.mounts=[0,0,0];outboundGunCheck()"),null);
 assert.equal(run("p.mounts=[0];p.system=p.port='Cambridge';outboundGunCheck()"),null);
 assert.equal(run("p.chapter=5;p.system=p.port='Leeds';p.rank=11;!!outboundGunCheck()"),true);
 assert.equal(run("p.slot='register';outboundGunCheck()"),null);
});

test('the first hangar names a gun the loaner can carry, and stops asking once the bank suits the chapter',()=>{
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};p=newPilot('classic');delete p.recruitment;p.mission={source:'story',index:0,step:0,n:0,system:p.system};
  p.system='New York';p.port='Manhattan';spawnLocal();stationPage('concourse');const cash=p.credits,offer=outboundGunCheck(true);`);
 assert.match(run('ui.innerHTML'),/hangargun:.*Empty mount 2/s);
 assert.ok(run('offer.gun.price<=cash&&offer.gun.tier<=ship().weaponClass&&!outboundGunCheck()'));
 run("doAction('hangargun:'+offer.index)");
 assert.ok(run("counter.selected.gun===offer.index&&p.credits===cash"));
 run("doAction('transact');doAction('fit:add')");
 assert.match(run('ui.innerHTML'),/Return to the hangar/);
 run("doAction('dock:concourse')");
 assert.ok(run('p.credits===cash-offer.gun.price&&p.mounts[1]===offer.index'));
 assert.doesNotMatch(run('ui.innerHTML'),/hangargun:/);
 // Between chapters the same offer sits beside the contract board.
 run("p.mounts=[0];p.mission=null;p.chapter=2;stationPage('dispatch')");
 assert.match(run('ui.innerHTML'),/Kade is away on assignment.*hangargun:/s);
 run("doAction('hangargun:'+offer.index);p.credits=9000;doAction('transact');doAction('fit:add')");
 assert.match(run('ui.innerHTML'),/Return to Dispatch/);
 run("p.mission={source:'story',index:0,step:0,n:0,system:p.system}");
 // A spare starter gun from salvage is no answer while a better one is on sale.
 run("p.mission=null;p.chapter=2;p.mounts=[0];p.credits=9000;p.gunStock={0:2}");
 assert.ok(run("lockerGuns(ship(),p.mounts).includes(0)&&outboundGunCheck(true).index===offer.index"));
 assert.ok(run("p.credits=0;p.gunStock={0:1,[offer.index]:1};const spare=outboundGunCheck(true);spare.owned&&spare.index===offer.index"));
 run("p.credits=9000;p.mounts=[0,offer.index];p.mission={source:'story',index:0,step:0,n:0,system:p.system}");
 // Later orders ask more of the same three mounts.
 assert.ok(run("p.mission.index=6;stationPage('concourse');ui.innerHTML.includes('Empty mount 3')"));
 // Onda's scouts and Hasumi's contact keep a pilot waiting on the same board.
 run('const order=p.mission;p.heronSecured=p.metHasumi=true');
 for(const [chapter,wait,panel] of [[8,'waitingForOnda',/scouts are away/],[7,'waitingForHasumi',/Hasumi is tracing/]]){
  run("p.mission=null;p.chapter="+chapter+";p.mounts=[0];p.credits=9000;stationPage('dispatch')");
  assert.ok(run(wait+'()'),wait);
  assert.match(run('ui.innerHTML'),panel);assert.match(run('ui.innerHTML'),/hangargun:/);
 }
 run('p.mission=order;p.chapter=0');
 // With all three taken and the bank still short, the card names the weakest
 // gun to replace. The old one goes to the locker, and a full suitable bank
 // hears no more about it.
 run("p.mounts=[0,0,offer.index];p.gunStock={0:2,[offer.index]:1};p.credits=9000;p.mission.index=8;stationPage('concourse')");
 assert.match(run('ui.innerHTML'),/Mount \d has Writ Mk I · Buy to locker, then Replace/);
 for(const left of [1,0]){
  run("stationPage('concourse');doAction('hangargun:'+offer.index);doAction('transact')");
  assert.match(run('ui.innerHTML'),/Replace Writ Mk I/);
  run("doAction('fit:swap')");
  assert.equal(run("p.mounts.filter(i=>i===0).length"),left);
  assert.match(run('ui.innerHTML'),/Return to the hangar/);
 }
 assert.ok(run("p.gunStock[0]===2&&p.gunStock[offer.index]===3&&p.mounts.every(i=>i===offer.index)"));
 assert.ok(run("p.mission.index=12;!outboundGunCheck(true)"));
 assert.equal(run("p.mounts=[0];p.slot='register';outboundGunCheck(true)"),null);
});
