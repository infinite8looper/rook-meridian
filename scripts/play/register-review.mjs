// Make local, in-memory pilots from fresh final-escort runs. The cinematic
// button invokes the production camera and dialogue players. It never seeks
// into a prerecorded video or writes a permanent pilot.
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {portableFormat} from './seed-chapter.mjs';
import {reviewStarts} from './review-starts.mjs';

const [directory,source,repairPilot,midcourse]=process.argv.slice(2);
if(!directory||!source||existsSync(directory))throw Error('Supply a new review directory and the saved-pilot directory from register-escort.mjs');
const base=resolve(directory),site=join(base,'site');
mkdirSync(base,{recursive:true});
function entry(id,key,title,note,folder=source){
 const pilot=JSON.parse(readFileSync(join(folder,key+'.json'),'utf8'));
 if(pilot.slot!=='register')throw Error('Not a Register pilot');
 const file=join(base,id+'.json');
 writeFileSync(file,JSON.stringify({format:portableFormat,pilot}),{flag:'wx'});
 return {id,file,title,note};
}
const starts=[
 entry('crossing','service-13-escort','Watch the crossing','Play the arrival and shipyard sequences with voices. Skip a scene to advance to the next one.'),
 entry('formation','service-13-escort','Fly with the convoy','Use Orders to join formation. Target the attacker with R and keep the lead within 500 m.'),
 entry('beacon','service-13-scan','Certify the arrivals','Find the beacon, scan it and file at Silver Harbor. Look back at the waiting ships.'),
 entry('blockade','direct-12-escort','Cover the lead','The blockade has just fallen. Keep the lead alive before the other ships come through.'),
 entry('damaged','direct-13-escort','Fly with a broken projector','Same corridor after skipping repairs. Use the instrument bearings to stay close.')
];
if(midcourse)starts.unshift(
 entry('customs','7-escort','The Third Vale','Watch both transmissions. Look for the two short flashes and the third after a pause.',midcourse),
 entry('relay','10-scan','Proof of Life','Watch the relay before the uplink and again when the replies arrive.',midcourse),
 entry('tender','7-escort','Protect the customs tender','Use Orders to join formation. Stay close and use R to target the raider.',midcourse),
 entry('uplink','10-scan','Send the seal','Select Scan target in Orders. Defend the relay while it sends the archive.',midcourse)
);
if(repairPilot)starts.push({id:'repairs',file:repairPilot,title:'Service stop',note:'Open Orders and dock at Cedar Gate, or take the gate to Rift-5.'});
execFileSync(process.execPath,['scripts/build.mjs','--output',site],{stdio:'inherit'});
await reviewStarts(site,starts);
const file=join(site,'review-starts.html'),html=readFileSync(file,'utf8');
const hook="doAction('slot:'+pilot.slot);";
if(!html.includes(hook))throw Error('Review start hook changed');
writeFileSync(file,html.replace(hook,hook+`
     if(id==='customs'||id==='relay'){
      const chapter=Story[id==='customs'?6:9];
      playScene(chapter.scenes,chapter,()=>playScene(chapter.outro,chapter,()=>{mode='home';location.reload()}));
     }
     if(id==='crossing'){
      const last=Story[12],approach=Story[11];
      playScene(approach.outro,approach,()=>playScene(last.scenes,last,()=>
       playScene(last.outro,last,()=>{mode='home';location.reload()})));
     }`));
