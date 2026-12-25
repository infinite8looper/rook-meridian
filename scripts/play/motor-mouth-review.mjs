// Re-render stills from the same meshes, lighting and joint frames as the
// scene. Neutralize speech so each column isolates one jaw opening.
import {game} from '../game-vm.mjs';
import {benchRenderer} from './airframe-review.mjs';
import {studyAssets} from './hearth-study-assets.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';

const out=process.argv[2];
if(!out)throw Error('Specify an output directory');
mkdirSync(out,{recursive:true});
const run=game(),V=run('V'),assets=studyAssets('.',{fromSource:true}),cache=new Map();
const cast=run('motorCast'),mount=run('mountToWorld'),lookAt=run('lookAt');
const width=576,height=336;
let role,jaw,angle;
run('const Math=globalThis.Math');
const frame=benchRenderer(run,file=>{
 if(!cache.has(file))cache.set(file,assets.decode(file));
 return cache.get(file);
},width,height,{adjust(room,models){
 const a=room.cast.find(a=>a.role===role),m=models[role];
 Object.assign(a,{jaw,speech:null,smile:0});
 // Measure a copy so the final draw recomputes lighting for this eye.
 cast.draw({...a},room.age,{mesh(){}});
 const t=m.frames[1];
 const world=q=>mount([0,4,8].map(i=>t[i]*q[0]+t[i+1]*q[1]+t[i+2]*q[2]+t[i+3]),a.pos,V.basis(a.yaw),1);
 const ref=V.add(m.meta.joints['face-13'],[0,-.004,0]);
 room.camera=lookAt(world(V.add(ref,angle?[.216,.087,.328]:[.012,.016,.399])),world(ref),.155);
}});
const rows=[];
for(angle of [0,1]){
 rows.push('<h2>'+(angle?'Three-quarter view':'Front view')+'</h2>');
 for(role of ['kade','rook','clerk','fitter']){
  rows.push('<h3>'+role+'</h3><div>');
  for(jaw of [0,.5,1]){
   const data=frame(role,1.65,5.85),file=role+'-'+angle+'-'+jaw+'.png';
   writeFileSync(join(out,file),execFileSync('ffmpeg',['-v','error','-f','rawvideo','-pixel_format','rgba',
    '-video_size',width+'x'+height,'-i','pipe:0','-frames:v','1','-f','image2pipe','-c:v','png','pipe:1'],{input:data,maxBuffer:4e6}));
   rows.push('<a href="'+file+'"><img alt="'+role+' at '+jaw*100+'% jaw opening" src="'+file+'"></a>');
  }
  rows.push('</div>');
 }
}
writeFileSync(join(out,'index.html'),`<!doctype html>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hearth · Jaw study</title><style>body{background:#10161a;color:#eee9de;font:16px system-ui;margin:2vw auto;width:min(96vw,1728px)}
div{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px}img{width:100%}h3{text-transform:capitalize;margin-bottom:.3em}</style>
<h1>Hearth · Jaw study</h1><p>Rest, half opening and full opening from left to right. Speech is off. Select any image to inspect it at full size.</p>
${rows.join('\n')}`);
