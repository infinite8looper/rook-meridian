// Composite a contiguous range of the same, freshly rendered samples.
// An intermediate PNG is kept only while building and checking the film.
import {inflateSync} from 'node:zlib';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {game} from '../../game-vm.mjs';
import {loadStanding} from '../van-esch-standing-audit.mjs';
import {assayLight} from '../beckford-fit-light.mjs';
import {turnArtist} from './actor.mjs';
import {beam} from './props.mjs';
import {last} from './motion.mjs';

const [path,work,start='0',stop=String(last),step='1']=process.argv.slice(2);
if(!work||![start,stop,step].map(Number).every(Number.isInteger)||Number(step)<1||
 Number(start)<0||Number(stop)>last||Number(start)>Number(stop))throw Error('Pass VAN_08 WORK [START END STEP]');
const V=game()('V'),study=loadStanding(path);
const bytes=1672*941*4;
for(let i=Number(start);i<=Number(stop);i+=Number(step)){
 const info=JSON.parse(readFileSync(join(work,i+'.json')));
 const data=inflateSync(readFileSync(join(work,i+'.room')));
 if(data.length!==3*bytes||!Number.isInteger(i)||i<0||i>last)throw Error('Bad room sample '+i);
 const field=j=>new Float32Array(data.buffer,data.byteOffset+j*bytes,bytes/4);
 const raster={frame:{data:data.subarray(0,bytes)},depth:field(1),mineral:field(2)};
 const {camera,f,fit}=info;
 const state={raster,f,room:{camera},beam:beam(fit.turn)};
 const {pixels,eyes,coverage,counts}=turnArtist(V,study,fit,state,1);
 if(!coverage.eye1||!coverage['right-index']||!coverage['right-middle'])throw Error('Check visible details at frame '+i);
 assayLight(pixels,state,1);
 writeFileSync(join(work,i+'.actor.json'),JSON.stringify({eyes,coverage,counts}));
 execFileSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size','1672x941','-i','pipe:0','-frames:v','1',join(work,i+'.png')],{input:pixels});
 console.log('Frame',i,coverage.eye1,coverage['right-index'],coverage['right-middle'],coverage['right-ring']);
}
