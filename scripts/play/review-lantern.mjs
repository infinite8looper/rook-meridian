// Use the saves actually earned by lantern-workshop-flight.py, including
// one mine arrival where a cutter never made it back through the ice.
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {reviewStarts} from './review-starts.mjs';

const [site,ticket,ladder,missing]=process.argv.slice(2);
if(!missing)throw Error('Supply a new local build and the ticket, ladder and missing-cutter workshop directories.');
assert.notEqual(resolve(site),process.cwd());
const root=await mkdtemp(join(tmpdir(),'rook-lantern-')),starts=[];
async function add(folder,id,save,title,note,check,action='dock:refuge'){
 const pilot=JSON.parse(await readFile(join(folder,save+'.json'),'utf8')),m=pilot.mission;
 assert.ok(pilot.slot==='classic'&&pilot.system==='Magellan'&&m?.index===3,id);
 if(action)assert.ok(m.step===5&&pilot.port==='Mactan Base',id);
 else assert.equal(m.step,6);
 assert.ok(check(m.seatPress,pilot,m.outlaw),id);
 const file=join(root,id+'.json');
 await writeFile(file,JSON.stringify({pilot}));
 starts.push({file,id,title,note,action});
}
try{
 await add(ticket,'bench','opening','At Mair’s bench','Listen to Mair, then continue to Kade’s question. You can work the seat press yourself or let Mair finish.',s=>!s.inside&&!s.line);
 await add(ticket,'press','runner','Straighten the runner','Take up slack, press the runner, then bring it to gauge. Watch the thread and the dial as the wrench resets.',s=>s.inside&&s.travel===0);
 await add(ticket,'finish','gauge-2','The last six millimetres','Bring the runner to gauge. Check the flat edge under the shoe and the red zero mark.',s=>s.inside&&s.travel===2);
 await add(ticket,'desk','desk','The lookout · Six home','Read what she saw when you flashed back. Send the enquiry by wire or take a sealed slip.',(s,p)=>s.atDesk&&!p.lanternInquiry&&p.lanternAcknowledged===6);
 await add(ladder,'sealed','choice','Kade answered the lamp','Read the sealed slip, then return to Mair. This pilot let Kade answer on approach.',(s,p)=>s.atDesk&&p.lanternInquiry?.route==='carry'&&!p.lanternAcknowledged);
 await add(missing,'missing','desk','An empty line','Find the amber lamp. She’s still waiting for one cutter. Watch her pencil as she checks the board.',(s,p)=>s.atDesk&&p.lanternMissing?.length===1&&!p.lanternInquiry);
 await add(ticket,'launch','concourse','Follow Kade outside','Launch and keep clear of the collar. Wait for Kade before identifying the new contacts.',(_,p)=>p.port==='Mactan Base',null);
 await add(ticket,'pairs','pairs','Two incoming pairs','Choose Approach first pair in Orders. When the leader turns hostile, track with F2 and hold J to draw it away from the gallery.',(_,p,s)=>!p.port&&s.raid?.incoming&&!s.engaged,null);
 await add(ticket,'alarm','alarm','Protect the gallery','Press F2 once to track Heavy 1. Fire inside 1.3 km and keep landing hits to hold its attention.',(_,p,s)=>!p.port&&s.raid?.incoming&&s.engaged&&!p.lanternGalleryBurned,null);
 await reviewStarts(resolve(site),starts);
}finally{
 await rm(root,{recursive:true,force:true});
}
