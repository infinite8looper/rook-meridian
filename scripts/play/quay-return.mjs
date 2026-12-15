// Follow the same application, races and recommendation back to Wynn.
// Use both.json (keep) or founders-card.json (decide at the concourse).
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';

const [input,folder,decision='strip']=process.argv.slice(2);
if(!folder||!['strip','keep','survey'].includes(decision))throw Error('Supply a slag-run pilot, a fresh directory and optionally keep, strip or survey.');
mkdirSync(folder,{recursive:true});
const {run}=game(),tick=s=>run(s,120000);
function take(name){
 tick('save()');
 const pilot=JSON.parse(tick("localStorage.getItem(slotKey(p.slot))"));
 writeFileSync(join(folder,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}),{flag:'wx'});
}
const {pilot}=JSON.parse(readFileSync(input,'utf8'));
tick("mountViewer=()=>{};renderPortVista=()=>{};localStorage.setItem(slotKey('free'),"+JSON.stringify(JSON.stringify(pilot))+");startPilot('free');const act=doAction");
if(tick('trialDeskReady()')){
 assert.notEqual(decision,'survey','Survey uses both.json');
 tick("act('dock:dispatch');act('trialreceipt');act('dock:concourse');act('quay:"+decision+"')");
}
const vote=tick('p.quayPair.lamps.vote');
assert.ok(vote&&!tick('p.quayPair.lamps.reply'));
tick(`act('launch');finishApproach();
 const stats=()=>JSON.stringify([mode,p.system,p.port,Math.round(simTime),Math.round(p.hull),getE(flight.auto)?.name,transit?.lane]);
 function nav(){
  const here=p.system;
  for(let j=0;j<300&&mode==='flight'&&here===p.system;j++){gameClock+=1/30;updateFlight(1/30)}
  return stats();
 }`);
// Optional exploration check. Place a normal waypoint near the shortcut.
// Only the scanner can add the hole to the pilot’s chart.
if(decision==='survey'){
 tick(`const hole=world.find(e=>e.kind==='hole'&&e.destination==='Leeds');
  const mark=createWaypoint(V.add(hole.pos,V.mul(V.unit(V.sub(flight.pos,hole.pos)),380)));
  maneuver('goto',mark)`);
 assert.equal(tick("quayDestination()?.kind"),'gate');
 for(let i=0;i<32&&tick('mode==="flight"&&!locationKnown(hole)');i++)console.log(tick('nav()'));
 assert.ok(tick("locationKnown(hole)&&quayDestination()===hole"));
 take('survey');
}
for(let i=0;i<6;i++){
 const system=tick('p.system');
 assert.ok(tick("!p.quayPair.lamps.reply&&quayDestination()"));
 tick("act('log');act('quay:locate')");
 assert.ok(tick("page==='map'&&chart.selected===quayDestination().id"));
 console.log(tick('getE(chart.selected).name'));
 tick("act('lanedock:'+chart.selected)");
 for(let j=0;j<38;j++){
  console.log(tick('nav()'));
  if(tick("mode!=='flight'")||tick('p.system')!==system)break;
  if(j===0&&i===0){take('outbound');tick("act('slot:free')")}
 }
 if(tick("mode==='approach'"))tick("finishApproach()");
 if(tick("mode!=='flight'"))break;
 assert.notEqual(tick('p.system'),system);
}
assert.ok(tick("mode==='station'&&p.port==='Leeds'&&p.quayPair.lamps.reply"));
take('reply');
tick("act('slot:free');act('dock:bar');act('talkresident:wynn')");
assert.ok(tick("ui.innerHTML.includes('Sol’s reply')"));
assert.ok(tick("ui.innerHTML.includes('"+(vote==='keep'?'his daughter':'last car')+"')"));
console.log(vote,tick('stats()'));
