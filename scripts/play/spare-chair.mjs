// Start with an actual landing at Verdant Reach. Follow Windfall between
// systems, count the trays at Receiving and fly home with the signed tag.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {game,portableFormat} from './seed-chapter.mjs';

const [input,folder]=process.argv.slice(2);
assert.ok(input&&folder,'Supply a Verdant Reach pilot and a fresh output directory');
const {pilot}=JSON.parse(readFileSync(input,'utf8'));
mkdirSync(folder,{recursive:true});
const {run}=game(),tick=code=>run(code,120000);
tick("mountViewer=()=>{};renderPortVista=()=>{};localStorage.setItem(slotKey('free'),"+JSON.stringify(JSON.stringify(pilot))+");startPilot('free')");
tick(`const report=()=>JSON.stringify([mode,p.system,p.port,p.chairRun,transit?.passagePhase,
 chairShip()?.pos,chairShip()?.npcLane?.age,chairShip()?.npcPort?.phase,chairShip()?.scanReport?.cargo,p.credits]);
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
function depart(){
 tick("doAction('launch');for(let i=0;i<2400&&mode==='station';i++)updatePortDeparture(.05);if(mode==='approach')finishApproach()");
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
depart();
flyUntil('!!chairShip()&&!chairShip().npcPort',60);
record('join');
assert.ok(tick("openPage('log');doAction('chair:scan');doAction('chair:join');mode==='flight'&&flight.auto===chairShip().id&&!!chairShip().scanReport"));
record('formation');
flyUntil("p.chairRun.phase==='signed'",390,()=>{
 const stage=tick("transit?.passagePhase||(transit?.formation?p.system==='Colorado'?'outlane':'inlane':null)");
 if(stage)record(stage);
});
record('signed');
plot('Fort Bush');
flyUntil("mode==='station'",120);
record('receiving');
assert.ok(tick(`const price=p.credits;doAction('chair:slip'+p.chairRun.scan);p.chairRun.matched`));
record('decision');
assert.ok(tick("doAction('chair:window');p.credits===price+1000"));
depart();
plot('gate:Colorado');
flyUntil("p.system==='Colorado'&&!transit",300);
plot('Pueblo Station');
flyUntil("mode==='station'",300);
record('tag');
assert.ok(tick("doAction('chair:hand');p.chairRun.phase==='done'"));
record('letter');
for(const stage of ['outlane','out','in','inlane'])assert.ok(seen.has(stage),stage);
