// Begin where the freighter has left in aster-through's independent run.
// The pilot knows a second passage and flies it using normal chart orders.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';

const [input,folder]=process.argv.slice(2);
assert.ok(input&&folder,'Supply departed.json and a fresh directory');
const {pilot}=JSON.parse(readFileSync(input,'utf8'));
mkdirSync(folder,{recursive:true});
const {run}=game(),tick=code=>run(code,120000);
tick("mountViewer=()=>{};renderPortVista=()=>{};localStorage.setItem(slotKey('free'),"+JSON.stringify(JSON.stringify(pilot))+");startPilot('free')");
tick(`const trip=p.asterDispatches.find(t=>t.ship.role==='transport'&&t.ship.scanReport);
 const birth=trip.ship.hullBirth,carrier=()=>world.find(q=>q.hullBirth===birth&&!q.dead);
 const to=trip.to,north=to==='Shikoku',via=north?'Galileo':'Colorado',
  portName=north?'Deshima Station':'Pueblo Station',dest=()=>laneRoutePort(portName);
 const alt=()=>laneRoutePort('hole:'+via);
 const first=asterTraderName(trip.ship.fleet,trip.ship.role,trip.group,trip.ship.slot);
 const signed=()=>p.log.filter(l=>l.startsWith(first+' · Cargo delivered to '+portName)).length;
 const next=()=>{for(let j=0;j<10&&mode==='flight';j++){
  if(!transit&&p.bats&&p.shield<maxShield()*.35&&!shieldCaseOffline())useSupply('bat');
  if(!transit&&p.bots&&p.hull<maxHull()*.65)useSupply('bot');
  gameClock+=.05;updateFlight(.05);
 }};
 const status=()=>JSON.stringify([p.system,mode,carrier()?.pos,carrier()?.health,carrier()?.npcPort?.phase,
  transit?.passagePhase,trip.to,p.asterDispatches?.find(t=>t.ship.hullBirth===birth)?.age,signed(),p.asterReceipt?.lots]);
 rememberLocation(alt(),'Purchased coordinates',true);`);
const seen=new Set();
function checkpoint(stage,time){
 if(seen.has(stage))return;
 seen.add(stage);
 const before=JSON.parse(tick('status()'));
 const saved=JSON.parse(tick("save();localStorage.getItem(slotKey('free'))"));
 writeFileSync(join(folder,stage+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot:saved}),{flag:'wx'});
 tick("startPilot('free')");
 assert.deepEqual(JSON.parse(tick('status()')),before,stage);
 console.log(time,stage,tick("DisplayNames.text(p.system+' · '+(carrier()?.name||getE(flight.auto)?.name||''))"));
}
checkpoint('fork',0);
assert.ok(tick('plotLocalCourse(alt(),true)'));
for(let i=1;i<=1600;i++){
 tick('next()');
 if(tick("mode==='approach'"))tick("finishApproach()");
 if(tick("mode==='station'")){
  assert.ok(tick("p.port===portName&&signed()===1&&asterLandingCard().includes('Construction Machinery')"));
  checkpoint('counter',i/2);
  assert.ok(tick("const idx=U.goods.findIndex(g=>g.name==='Construction Machinery');doAction('manifestlot:'+idx);buybackLot(U.goods[idx]).count>=79"));
  break;
 }
 if(tick("mode!=='flight'"))throw Error(i/2+' '+tick("JSON.stringify([mode,p.log.slice(0,4),p.system,flight.pos,p.hull,p.bats,p.bots,world.filter(q=>isHostile(q)&&dist(q.pos,flight.pos)<2000).map(q=>q.name)])"));
 if(tick("p.system==='Galileo'&&!transit&&!flight.auto")&&!seen.has('connection')){
  assert.ok(tick("!carrier()&&asterFreightFixes().get(laneRoutePort('gate:'+to).id)?.stage==='Connecting route'"));
  checkpoint('connection',i/2);
  assert.ok(tick("plotLocalCourse(laneRoutePort('gate:'+to),true)"));
 }
 if(tick("p.system===to&&!transit")&&!seen.has('arrival')){
  assert.ok(tick("!flight.auto&&(!carrier()||dist(carrier().pos,flight.pos)>2000)&&(signed()||!!carrier())"));
  checkpoint('arrival',i/2);
  assert.ok(tick("plotLocalCourse(dest(),false)"));
 }
 if(seen.has('arrival')&&!seen.has('signed')&&tick('!transit&&signed()')){
  assert.ok(tick("signed()===1&&p.asterReceipt?.lots['Construction Machinery']?.count>=79"));
  checkpoint('signed',i/2);
  assert.ok(tick("plotLocalCourse(dest(),true)"));
 }
}
assert.ok(seen.has('arrival')&&seen.has('signed')&&seen.has('counter'),tick("JSON.stringify([p.system,flight.pos,getE(flight.auto)?.name,p.log.slice(0,3)])"));
