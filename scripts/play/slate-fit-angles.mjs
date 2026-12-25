// Three diagnostic views at the guide time. Keep the actual transporter
// and both escorts in the scene so occlusion is visible.
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {mkdirSync} from 'node:fs';
import {slateStudy} from './slate-fit-scene.mjs';
import {guide} from './slate-fit-marks.mjs';
const [dir,out]=process.argv.slice(2);
if(!out)throw Error('Pass cache and output directories');
mkdirSync(out,{recursive:true});
const width=1664,height=936;
const views=[
 ['side',[3.17,1.42,-1.98],[0,1.00,-1.52],.71],
 ['grips',[.87,1.53,-1.86],[.20,1.155,-1.375],.73],
 ['escort',[1.74,1.82,4.08],[.10,1.14,.82],.85]
];
let shot;
const study=slateStudy(dir,{width,height,angle:lookAt=>{
 const [,eye,target,fov]=shot;
 const p=([x,y,z])=>[x,y,z+1.504928];
 return lookAt(p(eye),p(target),fov);
}});
for(shot of views){
 const scene=study.render(guide.at);
 execFileSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',width+'x'+height,
 '-i','pipe:0','-frames:v','1',join(out,shot[0]+'.png')],{input:scene.pixels});
 console.log(shot[0]);
}
