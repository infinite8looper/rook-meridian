import {scenes,previewFilename} from './scenes.mjs';

// Elapsed capture seconds / frames on the hosted Pages runners. The interval
// includes browser setup and encoding. Update from the timestamped "Recorded"
// lines in https://github.com/infinite8looper/rook-meridian/actions/runs/47955311056.
const secondsPerFrame={
 'hearth-east-apron':13019/2142,
 'lantern-seat-repair':5621/576,
 'tobin-tool-tin':4834/540,
 'beckford-stone-examination':3768/486,
 'hearth-first-bar-visit':3308/684,
 'haven-seven-last-departure':2868/1233,
 'texas-hole-crossing':1892/420,
 'slate-receiving-walk':1397/342,
 'slate-valve-check':495/108,
 'foundry-depot-breakup':419/288,
 'projector-ignition':229/108,
 'foundry-rescue-beacon':200/108
};

export function galleryParts(names){
 const groups=Array.from({length:5},(_,i)=>({name:'gallery-'+(i+1),scenes:[],work:0}));
 // The 403 stills averaged 14.7 seconds. For a newly added film use the
 // median observed film rate (4.54 s/frame) until it has its own timing.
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
