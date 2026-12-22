// Earn these checkpoints in wayfarer-flight.py. Never rewrite the save to create a scene.
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {reviewStarts} from './review-starts.mjs';

const [site,ticket,ladder]=process.argv.slice(2);
if(!ladder)throw Error('Supply a private game build and both Wayfarer flight directories (ticket, ladder).');
assert.notEqual(resolve(site),process.cwd());
const root=await mkdtemp(join(tmpdir(),'rook-wayfarer-')),starts=[];
async function add(source,id,checkpoint,title,note,phase,check){
 const pilot=JSON.parse(await readFile(join(source,checkpoint+'.json'),'utf8'));
 const m=pilot.mission,s=m?.outlaw,u=s?.ice;
 assert.ok(pilot.slot==='classic'&&pilot.system==='Magellan'&&pilot.wayfarerSurvey&&m?.index===3&&m.step===phase&&u,id);
 assert.equal(pilot.havenStone?.evidence,source===ladder?'ladder':'ticket');
 assert.ok(!pilot.port&&check(u,s),id);
 const file=join(root,id+'.json');
 await writeFile(file,JSON.stringify({pilot}));
 starts.push({file,id,title,note});
}
try{
 const entry=(u,s)=>s.age<2&&!u.sent;
 await add(ticket,'ice','entry','Ice belt · Take Kade’s wing','Open Orders and choose Follow Kade through the ice. Her engine lights lead through the gap.',4,entry);
 await add(ladder,'ladder','entry','Second pilot · The ladder','Fly the same departure with the witness account and a damaged hull. Use Orders to follow Kade.',4,entry);
 await add(ticket,'hail','hail','Warrant · Four pairs','Listen to the challenge. When the hunters turn hostile, select the objective with N, track with F2 and hold J to fire.',4,u=>u.hail&&!u.battle);
 await add(ticket,'battle','battle','Writ flight · Cover Kade','Use Track in Orders and hold Fire bank in Combat. Retarget as each warrant ship falls. Stay near Kade.',4,u=>u.battle&&!u.departure);
 await add(ladder,'convoy','mine','Bell · Return with the cutters','Select Dock at Lantern Anchor in Orders. Watch for the hoist flash as you close on the ice face.',5,u=>u.departure&&u.heard.includes('invite'));
 await add(ticket,'lamp','lamp','Lantern · Answer the lookout','Tap Flash back on the right display or press ]. Leave docking engaged and watch the lamp hold steady in reply.',5,u=>u.signalAt!=null&&u.replyAt==null);
 await add(ladder,'quiet','lamp','Lantern · Let Kade signal','Keep the docking pilot engaged. Without a reply from you, Kade flashes for the wing.',5,u=>u.signalAt!=null&&u.replyAt==null);
 await reviewStarts(resolve(site),starts);
}finally{
 await rm(root,{recursive:true,force:true});
}
