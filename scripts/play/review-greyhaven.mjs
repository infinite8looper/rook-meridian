// Build the local menu exclusively from actual greyhaven-arrival.py flights.
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {reviewStarts} from './review-starts.mjs';

const [site,wire,carry,held]=process.argv.slice(2);
if(!held)throw Error('Supply a new private build and the hoist, sealed and recovered wire flight folders.');
assert.notEqual(resolve(site),process.cwd());
const root=await mkdtemp(join(tmpdir(),'rook-quay-')),starts=[];
async function add(folder,id,name,title,note,check,action=null){
 const pilot=JSON.parse(await readFile(join(folder,name+'.json'),'utf8')),m=pilot.mission;
 assert.equal(pilot.slot,'classic');
 assert.equal(pilot.system,'Leeds');
 if(m)assert.ok(m.index===3&&m.step===7,id);
 assert.ok(check(pilot,m?.tobinBench),id);
 const file=join(root,id+'.json');
 await writeFile(file,JSON.stringify({pilot}));
 starts.push({file,id,title,note,action});
}
try{
 await add(wire,'landing','ring-300','Over the river','Let the docking computer take you through the ring. Watch the gear and the jets under the hull, then visit Tobin from the Concourse.',p=>!p.port&&p.mission.greyhavenArrival.clearance);
 await add(carry,'inlet','greyhaven','Greyhaven inlet','Open Orders and dock at Greyhaven. Bring the sealed slip to Tobin.',p=>!p.port&&p.lanternInquiry.route==='carry');
 await add(wire,'case','case','What happened at Beckford?','Decide how much to tell Tobin. He kept Rook’s share of their first engine rebuild.',p=>p.mission.refugeLine===3&&!p.tobinReply);
 await add(wire,'wire','box','Earlier at Lantern','Compare the message from the hoist line with the wire that arrived late.',p=>p.lanternInquiry.relay==='hoist');
 await add(held,'recovered','box','The broken line','The gallery burned. Read the message Tobin recovered from the harbour wire.',p=>p.lanternGalleryBurned&&p.lanternInquiry.relay==='counter');
 await add(carry,'sealed','box','A private delivery','Read the note, then examine the tin. After the visit, check which story appeared in News.',p=>p.lanternInquiry.route==='carry'&&p.lanternInquiry.delivered);
 await add(wire,'tin','tin','Rook’s old tool tin','Release the brass hasp. Watch the lid as it opens, then lift the tray to find the yard receipt.',(p,s)=>s.inside&&!s.travel&&p.tobinGift);
 await add(carry,'tray','hasp-resumed','Under the parts tray','Lift the tray. Look for the two pay chits and the yard stamp. Return to Tobin to finish the conversation.',(p,s)=>s.inside&&s.travel===1&&s.target===1);
 await add(wire,'pay','tray','The apprentice’s wages','Compare the chits with the work order. He paid Rook when you walked in. Inspecting the tin should never pay twice.',(p,s)=>s.inside&&s.travel===2&&p.tobinGift);
 await add(wire,'dispatch','next','While Kade looks for Quill','Check the rank needed for Kade’s next call. Compare a contract with trading or salvage.',p=>p.chapter===4&&!p.mission&&p.tobinGift,'dock:dispatch');
 await reviewStarts(resolve(site),starts);
}finally{
 await rm(root,{recursive:true,force:true});
}
