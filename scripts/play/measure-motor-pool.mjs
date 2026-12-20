// Time the CPU portion of a GPU pose. Rendering, buffer upload and display
// scheduling are outside this sample. Run sequentially on an idle machine.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {game} from '../game-vm.mjs';

const root=resolve(process.env.GAME_ROOT||'.'),run=game(),cast=run('motorCast');
for(const role of Object.keys(cast.revisions)){
 cast.install(role,readFileSync(resolve(root,cast.path(role))));
}
const scene=run(`(()=>{
 p=newPilot('classic');spawnLocal();p.hearthConcern='yes';
 p.recruitment={room:'outfit',outfit:hearthMeetings.outfit.length,bayView:'bench'};
 return age=>motorPoolParty(p.recruitment,{age,clock:age+4.2});
})()`);
const sink={castRig:true,mesh(){}},samples=[],shadow=createHash('sha256');
const frames=360;
function measure(age){
 const room=scene(age);
 const start=performance.now();
 for(const actor of room.cast)cast.draw(actor,room.age,sink);
 const posed=performance.now();
 const light=cast.handLight(room,sink);
 const end=performance.now();
 return {pose:posed-start,shadow:end-posed,total:end-start,pixels:light.pixels};
}
for(let i=0;i<120;i++)measure(i/20);
for(let i=0;i<frames;i++){
 const {pixels,...timing}=measure(i/60);
 shadow.update(pixels);
 samples.push(timing);
}
console.log('360 frames of CPU preparation for the GPU path, in milliseconds');
for(const name of ['pose','shadow','total']){
 const times=samples.map(sample=>sample[name]).sort((a,b)=>a-b);
 const q=t=>times[Math.ceil(t*frames)-1].toFixed(2);
 console.log(name,'median',q(.5),'p95',q(.95),'max',q(1));
}
console.log('Counter shadow SHA-256',shadow.digest('hex'));
