// Build a temporary menu only from independent flight pilots earned in Chrome.
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {reviewStarts} from './review-starts.mjs';

const [site,noon,clocks,salvage]=process.argv.slice(2);
if(!salvage)throw Error('Supply a private build, Els flight, telemetry flight and West smog flight folders.');
assert.notEqual(resolve(site),process.cwd());
const root=await mkdtemp(join(tmpdir(),'rook-noon-')),starts=[];
async function add(folder,id,name,title,note,check,action=null){
 const pilot=JSON.parse(await readFile(join(folder,name+'.json'),'utf8'));
 assert.ok(pilot.slot==='classic'&&pilot.system==='Leeds'&&pilot.chapter===4&&pilot.tobinGift,id);
 assert.ok(check(pilot,pilot.mission),id);
 const file=join(root,id+'.json');
 await writeFile(file,JSON.stringify({pilot}));
 starts.push({file,id,title,note,action});
}
try{
 await add(noon,'board','board','A job for Els Venn','Read Els’s offer or compare work at the terminal. Check your net worth against the next call.',p=>p.port&&!p.mission&&!p.noonCopy,'dock:dispatch');
 await add(noon,'listening','scan-north','North listening post','In Orders choose Go to, then Scan inside 420 m. Watch the mint arc fill. Keep the ship in range for five seconds.',(p,m)=>!p.port&&m.def.noonCopies&&m.step===0);
 await add(noon,'buoy','read-rim','An empty patch of sky','Follow Orders to the carrier intersection. Once the missing buoy appears, close in and scan its delay register.',(p,m)=>m.step===1&&m.def.noonCopies);
 await add(noon,'noon','return','Three seconds to noon','Wind back the three clocks. Read the copy sent at 11:59:57, then decide what to tell the harbour office.',(p,m)=>p.port&&m.step===2&&m.def.noonCopies,'dock:dispatch');
 await add(clocks,'tractor','recorder','A faulty clock','Select Tractor recorder in Orders. Watch the violet lock and the beam as the recorder comes aboard. The pull lasts one second.',(p,m)=>!p.port&&m.def.steps[m.step].phase==='recover');
 await add(salvage,'watch','bar','The west smog','Mark West smog watch in the bar. Set the launch target on the chart and follow Orders to the watch log.',p=>p.port&&!p.mission&&p.lanternInquiry.delivered,'dock:bar');
 await add(salvage,'wreck','cradle','Walking Wages','Look for the light on the derelict. Shoot its cargo clamps with J, then press B to collect the guns.',p=>!p.port&&!p.mission&&p.rank===8);
 await add(clocks,'call','rank','Kade’s call','Launch on the backup projector. Watch the grid, tags and wireframes come online. Listen for Kade, then check Orders.',p=>p.port&&p.rank===9&&!p.quillDispatch,'dock:dispatch');
 await add(salvage,'course','next','Crownwell crossing','Leave the wreck behind. Follow Orders through Crownwell toward Scholar’s Reach.',p=>!p.port&&p.quillCourse&&p.quillPath.at(-1)==='Cambridge');
 await reviewStarts(resolve(site),starts);
}finally{
 await rm(root,{recursive:true,force:true});
}
