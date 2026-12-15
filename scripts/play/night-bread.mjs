// Follow the actual exchange shipment, buy the oven lining from its
// finite delivery, then take the second order back on the pilot's ship.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';

const [input,folder,choice='tins']=process.argv.slice(2);
assert.ok(input&&folder&&['watch','tins'].includes(choice),'Supply unloaded.json, a new folder and watch or tins');
mkdirSync(folder,{recursive:true});
const {pilot}=JSON.parse(readFileSync(input,'utf8'));
const {run}=game(),tick=s=>run(s,120000);
tick(`mountViewer=renderWorld=renderPortVista=overlayFlight=resizeOverlay=()=>{};
 const pilot=${JSON.stringify(pilot)},act=doAction;
 localStorage.setItem(slotKey(pilot.slot),JSON.stringify(pilot));
 act('slot:'+pilot.slot);
 const original=p.asterWaybills[0],shipName=original.carrier;
 const bread=k=>act('bread:'+k),book=()=>p.nightBread,lead=()=>world.find(e=>!e.dead&&e.name===shipName);
 let elapsed=0;
 function second(stop){
  for(let i=0;i<20&&mode!==stop;i++){
   gameClock+=.05;elapsed+=.05;
   if(mode==='flight')updateFlight(.05);
   else if(mode==='approach')approachFrame(.05);
   else if(mode==='station'){
    const t=worldClock;updatePortDeparture(.05);
    if(mode==='station')updatePortVista(.05,t===worldClock);
   }else throw Error('Unexpected mode '+mode);
  }
 }
 const state=()=>JSON.stringify([mode,p.system,p.port,p.credits,book(),p.cargo,p.asterWaybills]);`);
function record(label){
 const before=tick('state()'),saved=JSON.parse(tick('save();localStorage.getItem(slotKey(p.slot))'));
 writeFileSync(join(folder,label+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot:saved}),{flag:'wx'});
 tick("act('slot:'+pilot.slot)");
 assert.equal(tick('state()'),before,label);
 console.log(tick('elapsed.toFixed(1)'),label,tick('DisplayNames.text(p.port||p.system)'));
}
function dock(port){
 tick("maneuver('dock',laneRoutePort("+JSON.stringify(port)+"))");
 tick("for(let i=0;i<200&&mode!=='station';i++)second('station')");
 assert.equal(tick('p.port'),port);
}
assert.ok(tick("original.port==='Pueblo Station'&&breadInvitation()"));
tick("act('log');bread('radio');act('back')");
assert.ok(tick("mode==='flight'&&book().leg===0"),tick('state()'));
record('kitchen');
tick("for(let i=0;i<90&&(lead()?.npcPort||breadConvoy(breadStops[0])!==lead());i++)second()");
assert.ok(tick("breadConvoy(breadStops[0])===lead()&&canScanShip(lead())"),tick('state()'));
record('freight');
tick("act('log');bread('scan');act('contactwing:'+lead().id)");
assert.ok(tick("lead().scanReport.cargo['Super Alloy']>=6&&flight.autoMode==='formation'"));
tick("for(let i=0;i<440&&p.asterWaybills.length===1;i++)second()");
assert.ok(tick("p.asterWaybills[0].hullBirth===original.hullBirth&&p.asterReceipt?.lots['Super Alloy']?.count>=6"),tick('state()'));
record('delivery');
dock('Fort Bush');
record('kitchen-door');
tick(`const alloy=()=>buybackLot(U.goods.find(g=>g.name==='Super Alloy')),n=alloy()?.count;
 bread('meet');bread('buy');`);
assert.ok(tick("n>=6&&alloy().count===n-6&&p.cargo['Super Alloy']===6"),tick('state()'));
record('oven');
tick("act('dock:concourse');bread('meet');bread('give');bread('buy')");
assert.ok(tick("book().leg===1&&p.cargo['Construction Machinery']===4"),tick('state()'));
record('rack');
tick("act('launch');for(let i=0;i<145&&mode!=='flight';i++)second('flight')");
assert.equal(tick('mode'),'flight');
tick("maneuver('dock',laneRoutePort('gate:Colorado'));for(let i=0;i<450&&(p.system!=='Colorado'||transit);i++)second()");
assert.equal(tick('p.system'),'Colorado');
record('return');
dock('Pueblo Station');
tick("act('dock:concourse');bread('meet');bread('give')");
assert.ok(tick("book().leg===2&&!book().choice"),tick('state()'));
record('trays');
tick("act('dock:concourse');bread('meet');bread('"+choice+"')");
assert.equal(tick('book().choice'),choice);
record(choice);
console.log(tick('state()'));
