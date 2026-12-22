// Prepare isolated, earned pilots from the two lab visits and siege flight.
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {reviewStarts} from './review-starts.mjs';
import {builtGameFingerprint} from '../previews/build-fingerprint.mjs';

const [site,ticket,ladder,flight]=process.argv.slice(2);
if(!flight)throw Error('Supply a private build, ticket visit with Ada, ladder visit, and ticket siege flight');
assert.notEqual(resolve(site),process.cwd());
const root=await mkdtemp(join(tmpdir(),'rook-collection-')),starts=[];
async function add(source,key,title,note,check,checkpoint=key){
 const pilot=JSON.parse(await readFile(join(source,checkpoint+'.json'),'utf8'));
 const m=pilot.mission;
 assert.ok(pilot.slot==='classic'&&m?.index===3&&pilot.havenStone?.evidence===(source===ladder?'ladder':'ticket'),key);
 assert.ok(source===flight?m.step===3&&!pilot.port:m.step===2&&pilot.port==='Beckford Research Station',key);
 assert.ok(check(pilot,m),key);
 const file=join(root,key+'.json');
 await writeFile(file,JSON.stringify({pilot}));
 starts.push({file,id:key,title,note});
}
try{
 await add(ticket,'doctor','Van Esch · The turn','Let him finish. Watch the lamp when he says the edge stays put. Replay repeats his demonstration.',(p,m)=>m.labLine===8&&!m.labBench?.inspecting&&p.wardLaunch?.sent);
 await add(ticket,'arrival','Three crews · Answer Ada','Choose Answer the infirmary. Listen to each patient and match the three boats to the tug’s rooms.',p=>p.resoluteBoatCrews===3&&!p.wardLaunch);
 await add(ticket,'lit','Use the optical bench','Dim the lamp and hold the angle. Wait for the prompt before bringing up the light again.',(p,m)=>m.labBench?.inspecting&&m.labBench.observed&&!p.beckfordOptics);
 await add(ticket,'ticket','Kez · The torn ticket','Listen for the link to the buyer. Continue to the alarm.',(p,m)=>m.labLine===12&&p.beckfordOptics?.angle===45);
 await add(ladder,'ladder','Kez · The ladder','Compare the doctor’s advice when Rook brings a witness account and no survivors.',(p,m)=>m.labLine===12&&!p.resoluteBoatCrews);
 await add(ticket,'alarm','Contact · Lower collar','The fleet arrives. Follow Van Esch’s instructions and launch with Kade.',(p,m)=>m.labLine===13);
 await add(flight,'attack','Inspection wing · Break formation','Open Orders. Break formation and strafe near Kade. Use batteries as the shield drops.',(p,m)=>m.outlaw.collector.attack&&!m.outlaw.collector.hits);
 await add(flight,'strike','The pressure hull','Watch the second salvo’s aftermath. When the gate opens select Take the survey gate in Orders.',(p,m)=>m.outlaw.collector.hits===2&&!p.beckfordDestroyed&&m.outlaw.age-m.outlaw.collector.struck>=6,'breach');
 await add(flight,'waiting','Survey gate · Kade goes first','Stay in the queue. Kade will cross before Rook enters Wayfarer.',(p,m)=>m.outlaw.collector.waiting&&!m.outlaw.collector.cleared);
 await reviewStarts(resolve(site),starts);
 console.log((await builtGameFingerprint(resolve(site))).slice(0,12),starts.map(x=>x.id));
}finally{
 await rm(root,{recursive:true,force:true});
}
