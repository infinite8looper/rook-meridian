// Build a temporary menu only from independent flight pilots earned in Chrome.
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {reviewStarts} from './review-starts.mjs';

const [site,flight,paper,pilot,yards,landing,give,keep]=process.argv.slice(2);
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
 if(yards){
  await add(yards,'rift','yards-2-start-orders','Out to Rift-3','Open Orders and take the gate. Watch for Kade on the other side.',(p,m)=>!p.port&&m.step===1&&m.expeditionState.route===2);
  await add(yards,'hold','field-1-clearance','Glass Anchor hold','Watch the amber brackets as Kade asks why the freighters are waiting. Keep the channel open for landing instructions.',(p,m)=>!p.port&&m.step===2&&m.expeditionState.phase==='clearance');
  await add(yards,'approach','field-1-approach-orders','The landing shelf','Use Orders to approach Golden Anchor. Keep watching the ring as Kade calls down.',(p,m)=>!p.port&&m.step===2&&m.expeditionState.phase==='approach');
  await add(yards,'fight','fight-4','Four wakes','Select a hostile with N. Aim at the lead circle and hold J to fire. G spends a repair bot. This pilot has no missiles or decoys.',(p,m)=>!p.port&&!p.cm&&!p.missiles&&m.step===2&&m.expeditionState.phase==='fight');
 }
 if(landing)await add(landing,'cut','arrival','The western cut','Hear Rook’s report as the two ships enter the cut. Then look for Senet.',(p,m)=>p.port==='Sprague'&&p.quillSigned&&m.step===3);
 if(give){
  await add(give,'senet','dig','The western trench','Senet asks about the field number. Hand over the copy or let Kade answer.',(p,m)=>p.port==='Sprague'&&m.goldenVisit.room==='trench'&&m.quillLine===0);
  await add(give,'worklight','panelCut','The third crescent','Lower the light and compare the two panels. Look just above the last crescent on the notched slab.',(p,m)=>p.docketCustody==='senet'&&m.goldenVisit.room==='trench'&&!m.goldenVisit.rakingLight);
  await add(give,'tally','rackRelease','Nell’s count','Look below the stamps on the blue copy. Choose Launch with Senet to check the evacuation report.',p=>p.docketCustody==='tally'&&p.goldenLampReply==='aboard');
 }
 if(keep)await add(keep,'evacuate','receipt','Launch orders','Kade vouched for Rook. Review who is aboard each ship and launch with the panels.',(p,m)=>p.docketCustody==='rook'&&p.senetPanels==='aboard'&&m.goldenVisit.briefing);
 await reviewStarts(resolve(site),starts);
}finally{
 await rm(root,{recursive:true,force:true});
}
