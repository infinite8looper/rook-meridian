import {scenes,previewFilename} from './scenes.mjs';

// Frame 1 through encoding on the hosted runners. For the two interrupted
// launch takes, include the time spent waiting for their audio timeout.
// https://github.com/infinite8looper/rook-meridian/actions/runs/48056022731
const secondsPerFrame={
 'hearth-east-apron':12119/2142,
 'lantern-seat-repair':5683/576,
 'tobin-tool-tin':6478/540,
 'beckford-stone-examination':3565/486,
 'hearth-first-bar-visit':6976/684,
 'haven-seven-last-departure':3891/1233,
 'texas-hole-crossing':1968/420,
 'slate-receiving-walk':3193/342,
 'slate-valve-check':1007/108,
 'foundry-depot-breakup':437/288,
 'projector-ignition':305/108,
 'foundry-rescue-beacon':366/108,
 'slate-noodle-counter':41/144,
 'ember-rest-surface-landing':591/556,
 'ember-rest-surface-launch':1138/568,
 'copperfield-surface-launch':1120/432,
 'copperfield-surface-landing':699/382,
 'copperfield-harbor-watch':741/1260,
 'ember-rest-harbor-watch':139/288,
 'copperfield-warehouse-launch':435/840,
 'ironmere-separator-watch':1743/144
};

export function galleryParts(names){
 const groups=Array.from({length:6},(_,i)=>({name:'gallery-'+(i+1),scenes:[],work:0}));
 // Allow 15 seconds for a still and a conservative 4.54 seconds per
 // frame for a film that has no observed cost yet.
 const jobs=names.map(name=>{
  const frames=scenes[name].motion?.frames;
  return {name,seconds:frames?frames*(secondsPerFrame[name]??4.54):15};
 });
 // Keep each film on one continuous browser timeline.
 for(const job of jobs.sort((a,b)=>b.seconds-a.seconds)){
  const group=groups.reduce((lightest,next)=>next.work<lightest.work?next:lightest);
  group.scenes.push(job.name);group.work+=job.seconds;
 }
 return Object.fromEntries(groups.filter(g=>g.scenes.length).map(g=>[g.name,{
  scenes:g.scenes,files:g.scenes.map(name=>'previews/'+previewFilename(name))
 }]));
}
export const captureParts=galleryParts(Object.keys(scenes));
captureParts.crossing={video:true,files:['assets/previews/frostline-crossing.mp4','previews/frostline-gate.webp','previews/jump-tunnel.webp']};
export const audioPreviews=['score','engines-and-effects','frostline-radio','carrier-battle','juniper-rescue'];
captureParts.audio={audio:true,files:audioPreviews.map(name=>'assets/audio/previews/'+name+'.mp3')};
