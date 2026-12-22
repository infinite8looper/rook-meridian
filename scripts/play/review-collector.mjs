// Wrap pilots from collector-flight.py in a private, in-memory review menu.
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {reviewStarts} from './review-starts.mjs';

const [site,opening,escape=opening]=process.argv.slice(2);
if(!opening)throw Error('Supply a private build and the opening and escape capture directories.');
assert.notEqual(resolve(site),process.cwd());
const root=await mkdtemp(join(tmpdir(),'rook-collector-')),starts=[];
async function add(folder,id,title,note,check){
 const pilot=JSON.parse(await readFile(join(folder,id+'.json'),'utf8'));
 const m=pilot.mission,s=m?.outlaw;
 assert.ok(pilot.slot==='classic'&&!pilot.port&&m?.index===3&&m.step===3&&s?.leg==='siege',id);
 assert.ok(check(s,s.collector,pilot),id);
 const file=join(root,id+'.json');
 await writeFile(file,JSON.stringify({pilot}));
 starts.push({file,id,title,note});
}
try{
 await add(opening,'broadcast','Inspection · The approach','Watch the two patrol ships, the cruiser and the sealed collar. Return to flight hands you control early.',(s,u)=>s.age<1&&!u.skippedOpening);
 await add(escape,'breach','Pressure hull · The last call','Watch the pipe split below the right collector. When the view returns to the cockpit, choose Take the survey gate in Orders.',(s,u,p)=>u.hits===2&&!u.skippedFinal&&!p.beckfordDestroyed&&s.age-u.struck>=6&&s.age-u.struck<7);
 await add(escape,'waiting','Survey ring · Kade first','Stay in the queue. Kade must pass through the ring before you can follow her.',(s,u,p)=>p.beckfordDestroyed&&u.waiting&&!u.cleared);
 await reviewStarts(resolve(site),starts);
}finally{
 await rm(root,{recursive:true,force:true});
}
