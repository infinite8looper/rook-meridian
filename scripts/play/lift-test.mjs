// Start from the arriving freight in aster-through.mjs north … independent.
// Fly both approaches and the gate. Nothing advances the ship or its cargo
// outside the regular simulation and the bar's own control actions.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';

const [input,folder,post='cedar']=process.argv.slice(2);
assert.ok(input&&folder&&['silver','cedar'].includes(post),'Supply unloaded.json, a new folder and cedar or silver');
mkdirSync(folder,{recursive:true});
const {pilot}=JSON.parse(readFileSync(input,'utf8'));
const {run}=game(),tick=s=>run(s,120000);
tick(`mountViewer=renderWorld=renderPortVista=overlayFlight=resizeOverlay=()=>{};
 const pilot=${JSON.stringify(pilot)},act=doAction;
 localStorage.setItem(slotKey(pilot.slot),JSON.stringify(pilot));
 act('slot:'+pilot.slot);
 const original=p.asterWaybills[0],shipName=original.carrier;
 const book=()=>p.liftBook,lead=()=>world.find(e=>!e.dead&&e.name===shipName);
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
 const state=()=>JSON.stringify([mode,p.system,p.port,p.credits,p.liftBook,p.asterWaybills,lead()?.hullBirth,lead()?.scanReport?.cargo]);`);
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
assert.ok(tick("original.port===liftRoom.port&&original.registration&&!!lead()"));
dock('Deshima Station');
record('canteen');
tick("act('dock:bar');act('talkresident:mo');act('lift:take');act('lift:phone');act('lift:float')");
assert.ok(tick("book().registration===original.registration&&ui.innerHTML.includes(liftLines.pia.float)"));
tick("for(let i=0;i<75;i++)second()");
record('phone');
tick("act('dock:bar');act('launch');for(let i=0;i<145&&mode!=='flight';i++)second('flight')");
assert.ok(tick("mode==='flight'&&!!liftCarrier()"),tick('state()'));
record('outbound');
tick("act('log')");
assert.ok(tick("ui.innerHTML.includes('lift:scan')"));
tick("act('lift:scan')");
assert.ok(tick("lead().scanReport&&ui.innerHTML.includes('contactwing:'+lead().id)"));
tick("act('contactwing:'+lead().id)");
assert.ok(tick("flight.autoMode==='formation'&&getE(flight.auto)===lead()"));
record('joined');
let gate=false;
for(let i=0;i<500&&!tick('book().receipt');i++){
 tick('second()');
 if(!gate&&tick("p.system==='Kepler'&&!transit&&!!lead()")){
  record('crossed');gate=true;
 }
}
assert.ok(gate&&tick("book().receipt?.port===spindleRoom.port&&book().receipt.carrier===shipName"),tick('state()'));
record('delivered');
// Keep the framing the pilot actually gets on leaving formation. Check
// both ends of the track and the passing hull at the current berth.
tick(`const clampFrame=asterDockFrame(laneRoutePort('Ames Research Station'),lead().asterVisit.slot,lead());
 const view=[clampFrame.inside,clampFrame.exit].map(pos=>flight.direction.map(a=>V.dot(a,V.unit(V.sub(pos,flight.pos)))));
 const gap=()=>dist(flight.pos,lead().pos)-lead().r;
 let least=gap()`);
console.log(tick('JSON.stringify([lead().asterVisit.slot,view])'));
assert.ok(tick("lead().asterVisit.phase==='service'&&view.every(([x,y,z])=>z>.89&&Math.abs(y)<.23)"));
tick("for(let i=0;i<22*60;i++){gameClock+=1/60;elapsed+=1/60;updateFlight(1/60);least=Math.min(least,gap())}");
console.log('Minimum clearance',tick('least.toFixed(1)'),'m');
assert.ok(tick("least>45&&lead().asterVisit?.phase!=='release'"));
dock('Ames Research Station');
record('exam');
tick("act('dock:bar');act('talkresident:uli');act('lift:sheet-0')");
assert.ok(tick("book().wrong&&!book().passed&&ui.innerHTML.includes(liftLines.uli.wrong)"));
record('retry');
tick("act('dock:bar');act('talkresident:uli');act('lift:sheet-1')");
assert.ok(tick("book().passed&&ui.innerHTML.includes('lift:cedar')"));
record('choice');
tick(`const feeBefore=p.credits;act('dock:bar');act('talkresident:uli');act('lift:${post}');act('lift:${post}')`);
assert.ok(tick(`book().post==='${post}'&&p.credits===feeBefore+1350`));
record('posted');
console.log(tick("JSON.stringify([book().arrival.lines,book().receipt.lines,book().post,p.credits-feeBefore])"));
