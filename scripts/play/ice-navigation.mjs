// Compare the same pilot across builds. The VM runs ordinary 30 Hz flight
// ticks without drawing. Use silver-anchor.mjs to inspect the browser flight.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {game} from './seed-chapter.mjs';

const file=process.argv[2];
if(!file)throw Error('Expected a pilot export docked at Silver Anchor.');
const {pilot}=JSON.parse(await readFile(file,'utf8'));
assert.ok(pilot?.slot==='classic'&&pilot.port==='Curacao'&&pilot.system==='Cortez'&&!pilot.mission);
const storage=new Map([['sirius.pilot.3.classic',JSON.stringify(pilot)]]);
const {run}=game({storage,startFree:false});
run(`Math.random=seeded('Silver Anchor / morning departure');
 mountViewer=()=>{};renderPortVista=()=>{};startPilot('classic');launch();finishApproach();
 const gate=world.find(e=>e.kind==='gate'&&e.destination==='California');
 if(!plotLocalCourse(gate,true))throw Error('Could not plot Sunward');
 const measured={ship:ship().name,metres:Math.round(dist(flight.pos,gate.pos)),ticks:0,contacts:0,cancellations:0,cruiseTicks:0};
 const resolveImpact=resolveHullImpact;
 resolveHullImpact=(...args)=>{measured.contacts++;return resolveImpact(...args)};
 const requestSpeed=autopilotDriveSpeed;
 autopilotDriveSpeed=(...args)=>{
  const wasCharging=flight.charge>0;
  const speed=requestSpeed(...args);
  if(wasCharging&&!flight.charge&&!flight.cruise)measured.cancellations++;
  return speed;
 };`);
// Limit each VM invocation to ten seconds of flight. A crowded extraction
// field can take longer than the VM watchdog for the full passage.
for(let chunk=0;chunk<60;chunk++){
 const done=run(`
 for(let tick=0;tick<300&&mode==='flight'&&!warp&&p.system==='Cortez';tick++){
  updateFlight(1/30);
  if(flight.cruise)measured.cruiseTicks++;
  measured.ticks++;
 }
 mode!=='flight'||!!warp||p.system!=='Cortez'`);
 if(done)break;
}
const report=JSON.parse(run(`
 JSON.stringify({...measured,seconds:measured.ticks/30,system:p.system,hull:p.hull,shield:p.shield})`));
console.log(JSON.stringify(report,null,2));
assert.equal(report.system,'California');
assert.equal(report.contacts,0);
assert.equal(report.hull,pilot.hull);
