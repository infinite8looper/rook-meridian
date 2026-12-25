import {scenes,previewFilename} from './scenes.mjs';

// Hosted time from first exposure through encoding. The new lighting and
// actors changed the cost substantially. Use the December 16 run for the
// completed films and the time to the final cast check for the bar.
// https://github.com/infinite8looper/rook-meridian/actions/runs/49821765211
const secondsPerFrame={
 'lantern-seat-repair':6127/576,
 'tobin-tool-tin':7102/540,
 'beckford-stone-examination':7390/486,
 // Now on Canvas with lighter people: 228 s on an M2 Max, times the 2.7 that
 // the hosted recorder is slower. Replace this estimate after the next run.
 'hearth-first-bar-visit':616/684,
 'haven-seven-last-departure':10293/1233,
 'texas-hole-crossing':3527/420,
 'slate-receiving-walk':4067/342,
 'slate-valve-check':1007/108,
 'foundry-depot-breakup':1127/288,
 'projector-ignition':426/108,
 'foundry-rescue-beacon':366/108,
 'slate-noodle-counter':33/144,
 'ember-rest-surface-landing':861/556,
 'ember-rest-surface-launch':1842/568,
 'copperfield-surface-launch':1356/432,
 'copperfield-surface-landing':636/382,
 'copperfield-harbor-watch':937/1260,
 'ember-rest-harbor-watch':216/288,
 'copperfield-warehouse-launch':462/840,
 'sable-departure':931/240,
 'ironmere-separator-watch':1608/144
};

export function galleryParts(names){
 const groups=Array.from({length:10},(_,i)=>({name:'gallery-'+(i+1),scenes:[],work:0}));
 // Budget 60 seconds per still, including the flight to its camera.
 // Keep the apron isolated so its three workers can record in parallel.
 const apron='hearth-east-apron';
 if(names.includes(apron))groups[0].scenes.push(apron);
 const workers=groups.slice(names.includes(apron)?1:0);
 const jobs=names.filter(name=>name!==apron).map(name=>{
  const frames=scenes[name].motion?.frames;
  return {name,seconds:frames?frames*(secondsPerFrame[name]??10):60};
 });
 // Keep each film on one continuous browser timeline.
 for(const job of jobs.sort((a,b)=>b.seconds-a.seconds)){
  const group=workers.reduce((lightest,next)=>next.work<lightest.work?next:lightest);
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
