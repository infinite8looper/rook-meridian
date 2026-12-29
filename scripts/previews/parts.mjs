import {scenes,previewFilename} from './scenes.mjs';

// Hosted time from first exposure through encoding, from the December 25 run.
// It predates the live Slate deck, so refresh those two after the next run.
// https://github.com/infinite8looper/rook-meridian/actions/runs/51707066209
const secondsPerFrame={
 'lantern-seat-repair':8459/576,
 'tobin-tool-tin':7149/540,
 'beckford-stone-examination':5359/486,
 // Now on Canvas with lighter people: 228 s on an M2 Max, times the 2.7 that
 // the hosted recorder is slower. Replace this estimate after the next run.
 'hearth-first-bar-visit':616/684,
 // Estimated from the bar film, the nearest room with two people.
 'hearth-last-booth':616/684,
 'hearth-border-delegation':616/684,
 'hearth-marr-return':616/684,
 'haven-seven-last-departure':8278/1233,
 'texas-hole-crossing':4311/420,
 'slate-receiving-walk':2442/342,
 'slate-valve-check':2422/108,
 'foundry-depot-breakup':1728/288,
 'projector-ignition':1009/108,
 'foundry-rescue-beacon':1089/108,
 'slate-noodle-counter':486/144,
 'ember-rest-surface-landing':2516/556,
 'ember-rest-surface-launch':2891/568,
 'copperfield-surface-launch':2239/432,
 'copperfield-surface-landing':1871/382,
 'copperfield-harbor-watch':1184/1260,
 'ember-rest-harbor-watch':190/288,
 'copperfield-warehouse-launch':543/840,
 'sable-departure':1709/240,
 'ironmere-separator-watch':5803/144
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
