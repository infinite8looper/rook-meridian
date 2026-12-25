import {execFileSync} from 'node:child_process';
import {slateStudy} from '../slate-fit-scene.mjs';
const [bin,out]=process.argv.slice(2);
const width=1280,height=720,study=slateStudy(bin,{width,height});
const frame=study.render(6+10/60);
console.log(frame.cart);
for(const [k,v]of Object.entries(study.fits))console.log(k,v.bones.map(b=>[b.lift,b.ankle]));
execFileSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',width+'x'+height,
 '-i','pipe:0','-frames:v','1',out+'/corrected.png'],{input:frame.pixels});
