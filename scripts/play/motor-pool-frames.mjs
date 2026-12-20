// Silent local review. Pipe 1280x720 RGBA at 30 fps to FFmpeg.
// Generate from this checkout, never from a previously captured movie.
import {once} from 'node:events';
import {game} from '../game-vm.mjs';
import {benchRenderer} from './airframe-review.mjs';
import {studyAssets} from './hearth-study-assets.mjs';

const view=process.argv[2]||'pair',first=Number(process.argv[3]??0),end=Number(process.argv[4]??144);
if(!['pair','bench','tag','clerk','fitter'].includes(view)||
   !Number.isInteger(first)||!Number.isInteger(end)||first<0||first>=end||end>420||process.stdout.isTTY)
 throw Error('Pipe frames to FFmpeg and use a camera with a valid frame range.');
if(process.env.GAME_ROOT)throw Error('Run from the target checkout with GAME_ROOT unset.');
const run=game(),assets=studyAssets('.',{fromSource:true}),cache=new Map();
// Bind the same built-in locally to avoid repeated VM lookups per pixel.
run('const Math=globalThis.Math');
const frame=benchRenderer(run,file=>{
 if(!cache.has(file))cache.set(file,assets.decode(file));
 return cache.get(file);
},1280,720);
for(let i=first;i<end;i++){
 const age=i/30,data=frame(view,age,view==='fitter'?age:4.2+age);
 if(!process.stdout.write(Buffer.from(data.buffer,data.byteOffset,data.byteLength)))await once(process.stdout,'drain');
}
