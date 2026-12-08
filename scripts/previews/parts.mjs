import {scenes,previewFilename} from './scenes.mjs';

// Keep each film on one browser timeline. A short still also needs a fresh
// tab, game initialization and scene setup, even though only one frame ships.
const groups=Array.from({length:5},(_,i)=>({name:'gallery-'+(i+1),scenes:[],work:0}));
const sceneCost=name=>scenes[name].motion?.frames||4;
for(const name of Object.keys(scenes).sort((a,b)=>sceneCost(b)-sceneCost(a))){
 const group=groups.reduce((lightest,next)=>next.work<lightest.work?next:lightest);
 group.scenes.push(name);group.work+=sceneCost(name);
}
export const captureParts=Object.fromEntries(groups.filter(g=>g.scenes.length).map(g=>[g.name,{
 scenes:g.scenes,files:g.scenes.map(name=>'previews/'+previewFilename(name))
}]));
captureParts.crossing={video:true,files:['assets/previews/frostline-crossing.mp4','previews/frostline-gate.webp','previews/jump-tunnel.webp']};
export const audioPreviews=['score','engines-and-effects','frostline-radio','carrier-battle','juniper-rescue'];
captureParts.audio={audio:true,files:audioPreviews.map(name=>'assets/audio/previews/'+name+'.mp3')};
