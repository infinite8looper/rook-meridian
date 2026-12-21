// Fixed deck camera. A moving camera can conceal foot sliding.
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {clock,slateStride} from './scene.mjs';
const [dir,out]=process.argv.slice(2);
const width=1440,height=540;
const study=slateStride(dir,{width,height,angle:look=>look([3.83,.69,.01],[0,.315,.412],.39)});
for(const i of [0,12,22,33,44]){
 const frame=study.render(clock(i));
 execFileSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',width+'x'+height,
 '-i','pipe:0','-frames:v','1',join(out,'side-'+i+'.png')],{input:frame.pixels});
 console.log(i);
}
