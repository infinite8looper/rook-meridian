// Rehearse from earned local saves. Never copy pilot files to the public game.
import {join,resolve} from 'node:path';
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {reviewStarts} from './review-starts.mjs';
const [directory,early,late,home=early,waiting=late]=process.argv.slice(2);
if(!late)throw Error('Supply a private game build and the two morning-rounds.py output directories, early then late.');
const site=resolve(directory);
assert.notEqual(site,process.cwd());
const root=await mkdtemp(join(tmpdir(),'rook-rounds-')),starts=[];
async function include(path,id,title,note,check,optional=false){
 const data=await readFile(path,'utf8').catch(e=>{if(!optional||e.code!=='ENOENT')throw e});
 if(!data)return;
 const pilot=JSON.parse(data);
 assert.ok(pilot.slot==='classic'&&pilot.greyfinTrace?.signed&&pilot.paleWatch?.rescue&&check(pilot),id);
 const file=join(root,id+'.json');
 await writeFile(file,JSON.stringify({pilot}));
 starts.push({file,id,title,note,action:pilot.mission?.departure?'departure:open':undefined});
}
try{
 for(const [ok,folder,key,heading,description] of [
  [true,early,'outbound','Clearance confirmed','Rook scanned a fighter before the reserves arrived. Watch the engines come up as the ferry clears the lane.'],
  [false,late,'recall','Return to Pale Reach','The warning never reached the bridge. Watch the ward decks bank as the pilot turns back.']
 ]){
  await include(join(folder,'closing.json'),key,'Morning Rounds · '+heading,description,
   p=>p.mission?.def.patrolCall?.ward&&p.mission.terminalClosing&&!p.mission.terminalClosing.reason&&p.oltRelay?.early===ok&&p.oltRelay.age<.6);
 }
 await include(join(early,'start.json'),'patrol','Pale Reach · Plot intercept','Open Orders. Plot the intercept, scan a marked fighter within 2 km, then fight both waves. Tractor salvage to help earn rank 7.',p=>p.mission?.def?.patrolCall?.ward&&!p.mission.bounty.active);
 await include(join(home,'roll-1.json'),'ledger','Hearth · The freight copy','Compare the signed times with the official report. Continue with Kade.',
  p=>p.mission?.departure?.room==='ledger'&&p.mission.departure.line===1&&p.paleWatch.copy==='yard',true);
 for(const [folder,key,expected] of [[home,'home','pie'],[waiting,'waiting','ferry']]){
  await include(join(folder,'letter.json'),key,'Jori · '+(key==='home'?'Home for supper':'At the terminal'),'Listen to Jori. Read the flight plan again and decide whether to fit the rescue cradle.',p=>p.mission?.departure?.message&&p.paleWatch.openedGreeting===expected,true);
 }
 await include(join(home,'continued.json'),'kez','Hearth · A visitor at the ladder','Kade has a signed copy. Stay by the ship, ask Kez about the ladder or the buyer and check what you take away.',
  p=>p.mission?.departure?.room==='accepted'&&p.mission.departure.line===0,true);
 await reviewStarts(site,starts);
 await writeFile(join(site,'rounds-starts.json'),JSON.stringify(starts.map(s=>s.id)));
 console.log('Prepared',starts.map(s=>s.id).join(', '));
}finally{
 await rm(root,{recursive:true,force:true});
}
