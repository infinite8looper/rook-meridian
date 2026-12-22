// Private, loopback-only review of real saves from hearth-cordon.py.
import {join,resolve} from 'node:path';
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {reviewStarts} from './review-starts.mjs';
import {builtGameFingerprint} from '../previews/build-fingerprint.mjs';
const [directory,ticket,ladder]=process.argv.slice(2);
if(!ladder)throw Error('Supply a private build and the two flight directories, ticket with rescues then ladder without.');
const site=resolve(directory);
assert.notEqual(site,process.cwd());
const root=await mkdtemp(join(tmpdir(),'rook-intercept-')),starts=[];
async function include(source,from,id,title,note,check){
 const pilot=JSON.parse(await readFile(join(source,from+'.json'),'utf8'));
 const state=pilot.mission?.escapeFlight;
 assert.ok(pilot.slot==='classic'&&pilot.havenStone?.evidence===(source===ticket?'ticket':'ladder')&&
  pilot.mission?.index===3&&check(pilot,state),id);
 const file=join(root,id+'.json');
 await writeFile(file,JSON.stringify({pilot}));
 starts.push({file,id,title,note});
}
try{
 await include(ticket,'kite-0','intercept','Kite patrol · The warrant','Watch the five-ship flight bank over Hearth. Return to flight takes you straight back to the cockpit.',
  (p,s)=>s?.phase==='launch'&&s.flybyAt!=null&&s.age-s.flybyAt<.55&&!s.manualCamera);
 await include(ticket,'reserve','launch','Hearth · Leave with Kade','Open Orders after launch. Approach Juniper. When the lane closes, form up with Kade.',p=>p.port==='Manhattan');
 await include(ticket,'boats','rescue','Resolute · Three lifeboats','Stay on Kade’s wing. Wait for the abandon order, then press B within 1.5 km to pull the boats aboard.',
  (p,s)=>s?.phase==='rescue'&&s.distress==='boats');
 await include(ticket,'academy','academy','Academy · Three crews aboard','Join the academy lane in Orders. Look for the pursuit at the interchange. Cover Four and Five or press for Cresset.',
  (p,s)=>s?.phase==='academy'&&s.boats?.filter(b=>b.aboard).length===3);
 await include(ladder,'academy','ladder','Academy · No rescue','Kez knew the ladder. Take the academy lane. Compare the lab arrival after leaving the crews behind.',
  (p,s)=>s?.phase==='academy'&&s.boats?.every(b=>!b.aboard));
 await include(ticket,'continued','lab','Beckford · The torn ticket','Answer the infirmary or hear what the doctor makes of the stone.',
  p=>p.port==='Beckford Research Station');
 await reviewStarts(site,starts);
 await writeFile(join(site,'intercept-build.txt'),await builtGameFingerprint(site));
 console.log('Prepared',starts.map(s=>s.id).join(', '));
}finally{
 await rm(root,{recursive:true,force:true});
}
