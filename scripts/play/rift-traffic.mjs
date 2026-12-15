// Write temporary review pilots from a live formation flight. The only
// staged pose is the pilot's starting slot behind the selected freighter.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game,portableFormat} from './seed-chapter.mjs';

const folder=process.argv[2]||'dist/review/rift-traffic';
mkdirSync(folder,{recursive:true});
const {run}=game();
run(`p=newPilot('free');p.hullRegistry=3;arrive('Omega-3');
 const lead=world.find(q=>q.riftLine==='Half Measure');
 flight.pos=V.add(lead.pos,V.mul(V.unit(lead.vel),-85));flight.vel=lead.vel.slice();
 flight.yaw=lead.yaw;flight.pitch=lead.pitch;focusId=lead.id;
 maneuver('formation',lead)`);
function capture(name){
 const pilot=JSON.parse(run("save();localStorage.getItem(slotKey('free'))"));
 assert.equal(pilot.riftShift.ships[pilot.riftShift.follow].name,'Half Measure');
 const file=join(folder,name+'.json');
 writeFileSync(file,JSON.stringify({format:portableFormat,pilot})+'\n',{flag:'wx'});
 console.log(file);
}
capture('approach');
run(`for(let n=0;n<980&&mode==='flight'&&!(transit?.age>1.4);n++){
 simTime+=.05;worldClock+=.05;updateFlight(.05);
}`,120000);
assert.ok(run("transit?.formation===lead.id&&transit.age>1.4"));
capture('coupled');
