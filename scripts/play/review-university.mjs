// Build a temporary menu only from independent flight pilots earned in Chrome.
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {reviewStarts} from './review-starts.mjs';

const [site,flight,paper,pilot]=process.argv.slice(2);
if(!pilot)throw Error('Supply a private build, crossing, paper and pilot interview folders.');
assert.notEqual(resolve(site),process.cwd());
const root=await mkdtemp(join(tmpdir(),'rook-voss-')),starts=[];
async function add(folder,id,name,title,note,check,action=null){
 const pilot=JSON.parse(await readFile(join(folder,name+'.json'),'utf8'));
 assert.ok(pilot.slot==='classic'&&pilot.chapter===4&&pilot.rank>=9,id);
 assert.ok(check(pilot,pilot.mission),id);
 const file=join(root,id+'.json');
 await writeFile(file,JSON.stringify({pilot}));
 starts.push({file,id,title,note,action});
}
const bar=(p,m)=>p.port==='Cambridge'&&m?.step===0;
try{
 await add(flight,'crossing','greyhaven-1200','Crownwell crossing','Check Orders during the automatic approach. Watch the ship line up with the gate.',p=>!p.port&&p.system==='Leeds'&&p.quillCourse);
 await add(flight,'gate','crownwell-1200','Scholar’s Reach gate','Watch the turn from the lane to the gate, then check your heading after the jump.',p=>!p.port&&p.system==='New London'&&p.quillCourse);
 await add(flight,'ring','scholars-1200','University landing','Follow the ring clearance, then choose Join Kade at the table on the Concourse.',p=>!p.port&&p.system==='Cambridge'&&p.quillCourse);
 await add(flight,'offer','offer','A seat at the table','Hear Kade’s offer. Join the interview or come back later.',(p,m)=>bar(p,m)&&m.quillLine===5);
 await add(flight,'voss','empty','An empty seat','Ask Voss about the burnt docket or about flying with Senet.',(p,m)=>bar(p,m)&&m.quillLine===10&&!p.vossQuestion);
 await add(paper,'docket','destination','The blue copy','Read the field number, turn the docket over and check who signed in.',(p,m)=>bar(p,m)&&m.quillLine===15&&p.vossQuestion==='paper'&&!m.docketBack);
 await add(pilot,'stamps','back','Two visitor stamps','Turn the sheet back over. Compare the field number with Voss’s account.',(p,m)=>bar(p,m)&&m.quillLine===15&&p.vossQuestion==='pilot'&&m.docketBack);
 await add(paper,'departure','depart','Bound for the yards','Check Orders and supplies before launching with Kade.',(p,m)=>p.port==='Cambridge'&&m.step===1&&p.vossQuestion==='paper');
 await reviewStarts(resolve(site),starts);
}finally{
 await rm(root,{recursive:true,force:true});
}
