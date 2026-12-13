import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function start(slot='classic',chapter=13,pardon=true){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('${slot}');
 Object.assign(p,{chapter:${chapter},pardonGranted:${pardon},mission:null});
 const visit=(system,port)=>{p.system=system;p.port=port;spawnLocal();stationPage('concourse')};
 const bar=()=>doAction('dock:bar'),choice=key=>doAction('breakfast:'+key);
 const hotel=()=>visit('Cortez','Curacao'),home=()=>visit('New York','Manhattan');
 const resume=()=>startPilot('${slot}');
 const approach=d=>{
  const w=breakfastWreck();focusId=w.id;flight.pos=V.add(w.pos,[0,0,-d]);
  updateEnvironment(0);flight.notebookCheck=0;updateDiscoveries()
 };
 const record=()=>p.localDiscoveries[locationKey(breakfastWreck())];
 const key=JSON.stringify(['wreck',['Cortez','Sinking Fund']]);
 hotel();`);
 return run;
}
for(const [slot,decision] of [['classic','send'],['free','post']]){
 test(slot+' can copy the breakfast slip and bring the answer back to Silver Anchor',()=>{
  const run=start(slot);
  const balance=run('p.credits');
  assert.match(run('ui.innerHTML'),/night clerk/);
  run("choice('fix')");
  assert.equal(run('p.anchorBreakfast'),undefined);
  run("bar();choice('fix');resume()");
  assert.ok(run("p.anchorBreakfast==='fix'&&record().bearingOnly&&!p.notebook[key]"));
  assert.match(run('breakfastLog()'),/700 m/);
  run("launch();finishApproach();approach(1200);scanTarget()");
  assert.ok(run("p.anchorBreakfast==='fix'&&record().bearingOnly&&!p.notebook[key]"));
  run("approach(750);scanTarget()");
  assert.ok(run("p.anchorBreakfast==='fix'&&!record().bearingOnly&&p.notebook[key]"));
  assert.ok(run("sensorAction(target(),750)[2]"));
  run("const hold=JSON.stringify(p.cargo);approach(620)");
  assert.equal(run("sensorAction(target(),620).join('|')"),'sensorcmd:KeyO|Read breakfast slip|false');
  run("keyFlight('KeyO',{})");
  assert.equal(run("sensorAction(target(),620)[0]"),'tractortarget');
  run("resume()");
  assert.match(run('notebookNote(p.notebook[key])'),/sixth order/);
  assert.ok(run("p.anchorBreakfast==='slip'&&p.notebook[key]&&JSON.stringify(p.cargo)===hold&&!breakfastWreck().salvaged"));
  run("hotel();bar();choice('post')");
  assert.equal(run('p.anchorBreakfast'),'slip');
  run("home();bar()");
  assert.match(run('ui.innerHTML'),/One for the man who brings the cart/);
  run("choice('"+decision+"');resume();bar();choice('"+(decision==='post'?'send':'post')+"')");
  assert.equal(run('p.anchorBreakfast'),decision);
  assert.match(run('breakfastLog()'),decision==='post'?/envelope/:/kept the passenger names/);
  assert.ok(run('notebookNote(p.notebook[key]).includes(breakfastNote())'));
  run("hotel();bar()");
  assert.match(run('ui.innerHTML'),decision==='post'?/price of eggs/:/charging stand/);
  assert.equal(run('p.credits'),balance);
 });
}
test('the last delivery fix preserves a previous survey and an active contract',()=>{
 const run=start();
 run("rememberLocation(breakfastWreck());const job=p.mission={source:'job',system:p.system,step:0,def:{steps:[{kind:'dock',target:'Curacao',system:p.system}]}};bar();choice('fix')");
 assert.ok(run("p.anchorBreakfast==='fix'&&!record().bearingOnly&&p.mission===job"));
});
test('the hotel waits until after the pardon and only accepts the lighter’s own reader',()=>{
 for(const [chapter,pardon] of [[12,true],[13,false]]){
  const run=start('classic',chapter,pardon);
  run("bar();choice('fix')");
  assert.ok(run("!p.anchorBreakfast&&!breakfastDesk()&&!breakfastLog()"));
 }
 const run=start();
 run("bar();choice('fix');launch();finishApproach();approach(500)");
 assert.ok(run("!scanBreakfastSlip({...breakfastWreck()})&&p.anchorBreakfast==='fix'"));
});

test('the portrait sensor can still read the cart on a stripped hull',()=>{
 const run=start('free');
 run(`bar();choice('fix');launch();finishApproach();approach(590);
  innerWidth=390;innerHeight=844;breakfastWreck().salvaged=true;`);
 assert.match(run("centerSensorCommand()"),/sensorcmd:KeyO.*Read breakfast slip/);
 run("$('#sensortarget').contactId=focusId;doAction('sensorcmd:KeyO')");
 assert.equal(run('p.anchorBreakfast'),'slip');
 assert.match(run('centerSensorCommand()'),/tractortarget.*disabled/);
});

test('turning over the slip adds a question for Ilan without cancelling the route',()=>{
 const run=start();
 run("bar();choice('fix');launch();finishApproach();doAction('console:Cart');choice('turn')");
 assert.ok(run("!p.cartRead&&flight.consolePage!=='Cart'"));
 run("approach(590);scanTarget();maneuver('dock',laneRoutePort('Curacao'))");
 assert.match(run("consoleMarkup('Nav')"),/Cart slip/);
 run("doAction('console:Cart')");
 assert.match(run('cartReader()'),/5 × ramp breakfast/);
 run("choice('turn')");
 assert.match(run("cartReader()"),/No salt/);
 run("choice('turn');doAction('console:close');save();resume()");
 assert.ok(run("p.cartRead&&flight.autoMode==='dock'&&p.anchorBreakfast==='slip'"));
 run("home();bar()");
 assert.match(run('ui.innerHTML'),/I ask about the salt/);
 run("choice('post')");
 assert.ok(run("!cartReaderAvailable()"));
});

test('a survey drawing uses the lighter’s six mounted fittings until the rack is opened',()=>{
 const run=start();
 run(`bar();choice('fix');launch();finishApproach();approach(590);scanTarget();
 const wreckNote=p.notebook[key];
 const capture=()=>{
  const list=[];
  const view=notebookModel(wreckNote,{mesh:(k,build,pos,size,basis)=>list.push([k,pos,size,basis])});
  view.extra();
  const measured=[];
  view.inspectionParts((k,build,pos,size,basis)=>measured.push([k,pos,size,basis]));
  if(JSON.stringify(list)!==JSON.stringify(measured))throw Error('Framing omits a fitting');
  return list.filter(([k])=>k.startsWith('mounted-gun-')).length;
 };`);
 assert.equal(run('capture()'),6);
 run("home()");
 assert.equal(run('capture()'),6);
 run("p.outerWreckStores={Cortez:{[wreckNote.burialSerial]:{open:true}}}");
 assert.equal(run('capture()'),0);
 run("delete p.outerWreckStores;p.discovered['Cortez/Sinking Fund']=true");
 assert.equal(run('capture()'),0);
});

test('the laundry request costs real hold space and only a completed sale gets a thank you',()=>{
 const run=start();
 run(`home();const startCash=p.credits,linen=U.goods.findIndex(g=>g.name==='Luxury Consumer Goods');
  const quote=anchorOrder(U.goods[linen]);
  stationPage('market');doAction('pickware:'+linen)`);
 assert.match(run("ui.innerHTML"),/one bathrobe per room/);
 assert.equal(run('quote.bid-quote.cost'),216);
 assert.ok(run("tradeCommodity(linen,2,false)&&load()===2&&p.credits===startCash-360"));
 run("hotel();bar()");
 assert.doesNotMatch(run('ui.innerHTML'),/brought the shipment/);
 assert.ok(run("!tradeCommodity(linen,3,true)&&!p.anchorSupplied"));
 assert.ok(run("tradeCommodity(linen,2,true)&&load()===0&&p.credits===startCash+432"));
 run("save();resume();bar()");
 assert.match(run('ui.innerHTML'),/brought the shipment/);
 assert.ok(run("!p.anchorBreakfast&&!p.mission"));
});
