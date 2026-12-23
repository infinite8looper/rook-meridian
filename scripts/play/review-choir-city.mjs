// Local-only, earned checkpoints. The public game and user saves are untouched.
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {reviewStarts} from './review-starts.mjs';

const [site,lab,ridge,wall,city,locker,home]=process.argv.slice(2);
if(!locker||resolve(site)===process.cwd())throw Error('Supply the private site and lab, ridge, wall, city and locker directories.');
const root=await mkdtemp(join(tmpdir(),'rook-city-')),starts=[];
try{
 for(const [id,title,folder,name,step] of [
  ['print','Rowan at the reader',lab,'remember-negative',4],
  ['voice','Ivers at the recorder',lab,'photograph-recorder',4],
  ['map','Senet’s bearing',lab,'remember-evac-benchPhoto',null],
  ['cradle','The spare engine',ridge,'photograph-pad-confirm',2],
  ['call','The school line',ridge,'photograph-deck-schoolPage',4],
  ['lintel','Lintel · Violet Lance bank',ridge,'remember-sortie',5],
  ['jackal','Jackal · Six guns from the locker',locker,'locker-sortie',5],
  ['refit','Jackal · Before the refit',ridge,'photograph-sortie',5],
  ['well','Jackal · Locker guns',wall,'locker-wall-fight0',6],
  ['entry','Through the lock',wall,'remember-wall-door',6],
  ['sky','The receiving lock',city,'remember-sky',7],
  ['course','Ward’s bearing',city,'remember-bearing',7],
  ['orbit','Kade’s perimeter pass',city,'photograph-edge',7],
  ['marks','The five marks',city,'remember-marks',7],
  ['first','Lintel · First power supply',city,'remember-fight0',7],
  ['second','Jackal · Second power supply',city,'photograph-fight1',7],
  ['commit','The coupling',city,'remember-commit',7],
  ['film','Open the gate',city,'remember-film',7],
  ['chase','The last pursuit',city,'photograph-chase',7],
  ['delivery','Carry the core',city,'remember-couple',7],
  ['home','The ceasefire',city,'remember-home',8],
  ...home?[
   ['terms','Orrel’s number',home,'remember-keep-terms',8],
   ['free','First day back',home,'photograph-later-free',null],
   ['pale','Best path to Pale Reach',home,'dispatch-remember',null],
   ['nine','Best path to Waystation Nine',home,'dispatch-photograph',null]
  ]:[]
 ]){
  const pilot=JSON.parse(await readFile(join(folder,name+'.json'),'utf8'));
  if((id==='jackal'&&pilot.mounts?.filter(Number.isInteger).length!==6)||pilot.slot!=='classic'||(pilot.mission?.step??null)!==step||
     pilot.chapter!==(folder===home&&step==null?13:folder===lab&&step===4?11:12)||
     (folder===home&&!pilot.pardonGranted)||
     (id==='pale'&&pilot.secondCopy?.course!=='desk')||
     (id==='nine'&&pilot.secondCopy?.course!=='relay')||
     step===7&&!pilot.mission?.expeditionState?.innerFlight)throw Error('Unexpected checkpoint for '+id);
  const file=join(root,id+'.json');
  await writeFile(file,JSON.stringify({pilot}));
  const hint={
   well:'Mid-battle save · Shields depleted. Use a battery or pull back to recharge.',
   commit:'After the last volley · Release fire to recharge before the coupling.',
   first:'Start a fight with four Lances and full weapon power.',
   jackal:'Fly with all six guns fitted and full weapon power.',
   refit:'One gun fitted. Visit the carrier locker before launch.'
  }[id];
  const note=hint||((folder===home?'Hearth':folder===city?'Choir Heart':'Flight review')+' · '+title);
  starts.push({file,id,title,note,action:null});
 }
 await reviewStarts(resolve(site),starts);
}finally{
 await rm(root,{recursive:true,force:true});
}
