// One fresh Chapter 4 room per pose. Keep its depth, material mask and
// projection until the close-up figure is composited in the same space.
import {deflateSync} from 'node:zlib';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {kit,install,pilots} from '../beckford-fit-cast.mjs';
import {laboratory} from '../beckford-fit-room.mjs';
import {setPlan} from '../beckford-fit-set.mjs';
import {rotation,dressing} from './props.mjs';
import {sample} from './motion.mjs';

const [cast,work,index,shot]=process.argv.slice(2);
const read=k=>JSON.parse(readFileSync('docs/reference/beckford-fit/'+k+'.json'));
const {files,overrides}=kit(cast),{run,frame}=laboratory(overrides);
const fit=sample(run('V'),read('posture'),read('turn/posture'),Number(index));
const models=install(run,files),plan=setPlan(run);
const dock=pilots(run,models,files,fit,fit.turn.stone);
const {eye,focal}=read('turn/guide').camera;
const view={eye,at:[0,eye[1],-.104],fov:2*Math.atan(470.5/focal)};
if(shot==='insert'){
 // Cut to the lens and the supporting palm on the recorded demonstration.
 // Reproject the entire set, including the hair pass and the mineral mask.
 view.at=[-.049,1.012,-.104];
 view.fov=2*Math.atan(470.5/(focal*1.38));
 fit.van.jaw=run('beckfordJawAt')(Number(index));
}
const state=frame(view,1672,941,rotation(run,plan,fit.turn),(room,r)=>{
 dock(room,r);
 dressing(run,plan,room,r,fit.turn);
});
const {f,raster,room:{camera}}=state;
const raw=Buffer.concat([raster.frame.data,raster.depth,raster.mineral].map(p=>Buffer.from(p.buffer,p.byteOffset,p.byteLength)));
writeFileSync(join(work,index+'.room'),deflateSync(raw,{level:1}));
writeFileSync(join(work,index+'.json'),JSON.stringify({fit,camera,f}));
