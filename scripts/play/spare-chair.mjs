// Start with an actual landing at Verdant Reach. Follow Windfall between
// systems, count the trays at Receiving and fly home with the signed tag.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {game,portableFormat} from './seed-chapter.mjs';

const [input,folder,...options]=process.argv.slice(2);
const payroll=options.includes('--payroll'),ahead=options.includes('--ahead');
const divert=options.includes('--divert'),repair=options.includes('--repair');
const miss=options.includes('--miss'),catchup=options.includes('--catch-up')||miss;
assert.ok(options.every(option=>['--payroll','--ahead','--repair','--divert','--catch-up','--miss'].includes(option))&&
 (!miss||payroll&&!options.includes('--catch-up'))&&
 !(ahead&&payroll)&&[ahead,repair,divert,catchup].filter(Boolean).length<=1,
 'Use --ahead alone, or combine --payroll with one of --repair, --divert, --catch-up or --miss');
assert.ok(input&&folder,'Supply a Verdant Reach pilot and a fresh output directory');
const {pilot}=JSON.parse(readFileSync(input,'utf8'));
mkdirSync(folder,{recursive:true});
const {run}=game(),tick=code=>run(code,120000);
tick("mountViewer=()=>{};renderPortVista=()=>{};localStorage.setItem(slotKey('free'),"+JSON.stringify(JSON.stringify(pilot))+");startPilot('free')");
tick(`const report=()=>JSON.stringify([mode,p.system,p.port,p.chairRun,transit?.passagePhase,
 chairShip()?.pos,chairShip()?.npcLane?.age,chairShip()?.npcPort?.phase,chairShip()?.scanReport?.cargo,p.credits,
 p.mission?.courier?.seal,p.mission?.courier?.counterfoil,courierLoad(),
 p.asterCalls?.find(c=>c.ships.some(ship=>ship.chairRun))?.chairDeparture]);
 const nextFlight=()=>{for(let i=0;i<10&&mode==='flight';i++){
  if(!transit&&p.bats&&p.shield<maxShield()*.35&&!shieldCaseOffline())useSupply('bat');
  if(!transit&&p.bots&&p.hull<maxHull()*.65)useSupply('bot');
  gameClock+=.05;updateFlight(.05)
 }};`);
const seen=new Set();
let seconds=0;
function record(stage){
 if(seen.has(stage))return;
 seen.add(stage);
 const before=JSON.parse(tick('report()'));
 const saved=JSON.parse(tick("save();localStorage.getItem(slotKey('free'))"));
 writeFileSync(join(folder,stage+'.json'),JSON.stringify({format:portableFormat,pilot:saved}),{flag:'wx'});
 tick("startPilot('free')");
 assert.deepEqual(JSON.parse(tick('report()')),before,stage);
 console.log(seconds,stage,tick("DisplayNames.text(p.system+' · '+(chairShip()?.name||getE(flight.auto)?.name||p.port||p.chairRun?.phase))"));
}
function depart(order='launch'){
 tick("doAction('"+order+"');for(let i=0;i<2400&&mode==='station';i++)updatePortDeparture(.05);if(mode==='approach')finishApproach()");
 assert.equal(tick('mode'),'flight');
}
function flyUntil(stop,limit,check){
 const end=seconds+limit;
 while(seconds<end&&!tick(stop)){
  tick("nextFlight();if(mode==='approach')finishApproach()");
  seconds+=.5;
  if(!tick(stop))assert.equal(tick('mode'),'flight',tick('report()'));
  check?.();
 }
 assert.ok(tick(stop),tick("JSON.stringify([report(),flight.pos,getE(flight.auto)?.name,p.log.slice(0,3)])"));
}
function plot(port){assert.ok(tick("plotLocalCourse(laneRoutePort('"+port+"'),true)"),tick('report()'))}
assert.ok(tick("chairAvailable()&&ui.innerHTML.includes('chair:book')"));
record('book');
tick("doAction('chair:book')");
record('booked');
if(payroll){
 assert.ok(tick("doAction('chair:brief');jobs()[0].chairPayroll&&ui.innerHTML.includes('job:0')"));
 depart('job:0');
 record('loader');
 tick("maneuver('goto',obj())");
 flyUntil("dist(flight.pos,obj().pos)<410",75);
 tick("manualFlight();focusId=obj().id;keyFlight('KeyP',{})");
 flyUntil("p.mission.courier.releaseAge>=.75",5);
 tick("focusId=obj().id;keyFlight('KeyB',{shiftKey:true})");
 flyUntil("courierLoad()===1",6);
 record('loaded');
 assert.ok(tick("openPage('log');doAction('chair:meet');getE(flight.auto)?.chairMark"));
 record('rendezvous');
}else depart();
if(ahead){
 plot('gate:New York');
 flyUntil("p.system==='New York'&&!transit",200);
 record('early');
 assert.ok(tick("chairTrace()==='Colorado'&&chairFix()===laneRoutePort('Fort Bush')"));
 plot('Fort Bush');
 flyUntil("mode==='station'",150);
 record('inside');
 assert.ok(tick("p.chairRun.phase==='flight'&&ui.innerHTML.includes('data-chair-arrival')"));
 for(let i=0;i<480&&tick("p.chairRun.phase==='flight'");i++){
  tick('for(let i=0;i<10;i++)updatePortDeparture(.05)');
  seconds+=.5;
  if(!seen.has('incoming')&&tick('!!chairShip()?.npcLane'))record('incoming');
 }
 assert.ok(tick("p.chairRun.phase==='signed'&&ui.innerHTML.includes('chair:slip')"));
}else{
 flyUntil('!!chairShip()&&!chairShip().npcPort&&canScanShip(chairShip())',100);
 record('join');
 if(catchup)assert.ok(tick("openPage('log');doAction('chair:hail');mode==='flight'&&p.chairRun.drums&&radio.speaker==='Iven Kett'"));
 assert.ok(tick("openPage('log');doAction('chair:scan');doAction('chair:join');mode==='flight'&&flight.auto===chairShip().id&&!!chairShip().scanReport"));
 record('formation');
 if(catchup){
  tick('manualFlight(false);flight.throttle=0');
  flyUntil("chairGateCall(chairShip())==='offer'",100);
  record('separated');
  assert.ok(tick("openPage('log');doAction('chair:gate');p.chairRun.gateCall==='coming'&&!flight.localCourse.requestDock"));
  flyUntil('transit?.lane',100);
  record('chasing');
  flyUntil("!transit&&p.chairRun.gateCall==='waiting'&&sensorVisible(chairShip())",160);
  record('waiting');
  if(miss){
   tick('manualFlight(false);flight.throttle=0');
   flyUntil("!chairShip()",100);
   record('missed');
   assert.ok(tick("p.chairRun.gateCall==='missed'&&!flight.auto&&!transit&&chairTrace()==='New York'"));
   assert.ok(tick("openPage('log');doAction('chair:plot');getE(flight.auto)?.destination==='New York'&&flight.autoMode==='goto'"));
   flyUntil('!flight.auto',80);
   tick("maneuver('dock',laneRoutePort('gate:New York'))");
  }else{
   tick("openPage('log');doAction('chair:join')");
   flyUntil("p.chairRun.gateCall==='met'",60);
   record('rejoined');
  }
 }
 if(repair||divert){
  // Supply one external fault while the ship is assembling. Leave
  // launch, repairs, route selection and lane coupling to the game.
  flyUntil('chairShip()?.musterTime>=4',45);
  tick("const route=escortLaneKey(chairDeparturePlan(chairShip(),laneRoutePort('Pueblo Station'),asterTradeGate(chairShip())).entry);damageLane(escortRing(route),180)");
  flyUntil('!!chairHold(chairShip())',6);
  record('hold');
  assert.ok(tick("chairLog().includes('chair:divert')&&laneOffline(escortRing(route))"));
  if(divert){
   assert.ok(tick("openPage('log');doAction('chair:divert');mode==='flight'&&chairShip().formedUp&&flight.auto===chairShip().id"));
   record('diversion');
  }
  flyUntil("!!transit?.formation",140);
  assert.equal(tick("escortRing(route)===transit.e"),repair);
  record(divert?'shuttle':'repaired');
 }
 flyUntil("p.chairRun.phase==='signed'",390,()=>{
  const stage=tick("transit?.passagePhase||(transit?.formation?p.system==='Colorado'?'outlane':'inlane':null)");
  if(stage)record(stage);
 });
 record('signed');
}
if(payroll){
 assert.ok(tick("openPage('log');doAction('chair:plot');obj().courierRelay&&flight.localCourse.destination===obj().id"));
 flyUntil("!transit&&dist(flight.pos,obj().pos)<500",480);
 record('relay');
 assert.ok(tick("focusId=obj().id;keyFlight('KeyO',{});step().courierReceipt"));
 record('counterfoil');
 assert.ok(tick("openPage('log');doAction('chair:plot');flight.localCourse.destination===obj().id"));
 flyUntil("!transit&&dist(flight.pos,obj().pos)<1100",480);
 tick("maneuver('dock',obj())");
}else if(!ahead)plot('Fort Bush');
flyUntil("mode==='station'",120);
if(payroll){
 record('paydesk');
 tick("doAction('dock:dispatch');doAction('courierdesk:call')");
 record('signedcopy');
 tick("doAction('dock:dispatch')");
 // Choose from the visible register. The second charge for the same
 // counterfoil reverses the duplicate without voiding the original.
 const desk=tick('ui.innerHTML'),code=tick('p.mission.courier.counterfoil');
 const times=[...desk.matchAll(/(02:\d\d) · (F-\d{4})/g)].filter(row=>row[2]===code).map(row=>row[1]).sort();
 assert.equal(times.length,2);
 assert.ok(tick("const pre=p.credits;doAction('courierdesk:cancel-"+times[1]+"');p.credits===pre+2650&&p.chairRun.payroll.time==='"+times[1]+"'"));
 tick("doAction('dock:concourse')");
}
record('receiving');
assert.ok(tick(`const price=p.credits;doAction('chair:slip'+p.chairRun.received);p.chairRun.matched`));
record('decision');
assert.ok(tick("doAction('chair:window');p.credits===price+"+(ahead?800:1000)));
depart();
plot('gate:Colorado');
flyUntil("p.system==='Colorado'&&!transit",300);
plot('Pueblo Station');
flyUntil("mode==='station'",300);
record('tag');
assert.ok(tick("doAction('chair:hand');p.chairRun.phase==='done'"));
record('letter');
const required=ahead?['early','inside','incoming']:miss?['chasing','missed','out','in']:[catchup?'chasing':'outlane','out','in','inlane'];
for(const stage of required)assert.ok(seen.has(stage),stage);
