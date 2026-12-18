#!/usr/bin/env node
// Static fitting review only. All views share the same captured actor and
// world-space lamps. No walking, dialogue, scene clock or running pilot.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';
import {writeFittingPage} from './hearth-neutral-page.mjs';
import {studyAssets} from './hearth-study-assets.mjs';

const site=process.argv[2];
if(!site||!existsSync(join(site,'review-hearth.html')))throw Error('Usage: node scripts/play/hearth-neutral-study.mjs <generated --bar review directory>');
const {output,decode}=studyAssets(site);
const roles=['rook','kade','bartender'];
const angles={front:0,quarter:40,profile:90,back:180,reverse:-90,other:-40};
const framing={body:[940,2000,.91,1.97],face:[1160,1160,1.549,.56]};
const {run}=game({startFree:false});
const capture=run(`role=>{
 const draws=[];
 renderer.mesh=(key,build,pos,scale,basis,material,tint,texture)=>{
   const m=typeof build==='function'?build():build;
   draws.push({key,obj:{m},pos,scale:Array.isArray(scale)?scale:[scale,scale,scale],basis,
     mode:material?.mode||material,texture,rotation:material?.neck||material?.shoulder,
     jaw:material?.poseWeight??material?.jaw??0,eyes:material?.eyes,jawLine:material?.jawLine});
 };
 arrivalActor(hearthRestActor(role),0);
 return draws;
}`);

// Identify the actual triangles, normals, material coordinates and rest
// transforms. This also catches accidental in-place deformation by a view.
function fingerprint(draws){
 const hash=createHash('sha256');
 for(const {obj:{m},...transform} of draws){
   hash.update(JSON.stringify(transform));
   for(const field of ['p','n','c','e','uv','panelUV']){
     if(m[field])hash.update(field).update(Buffer.from(Float32Array.from(m[field]).buffer));
   }
 }
 return hash.digest('hex');
}

const render=run(`(decode)=>{
 const cache=new Map(),joints=new WeakMap(),blocks=new WeakMap();
 Art.image=x=>x;
 function texture(path){
   if(!cache.has(path)){
     const tile=decode(path);
     if(path==='art/kade-skin.webp')Art.blendKadeCheeks(tile[0].pixels);
     cache.set(path,tile);
   }
   return cache.get(path);
 }
 return (draws,degrees,width,height,centerY,field)=>{
   renderer.canvas={width,height};
   const distance=8,angle=degrees*Math.PI/180,center=[0,centerY,0];
   const eye=V.add(center,[distance*Math.sin(angle),0,distance*Math.cos(angle)]);
   const camera=lookAt(eye,center,2*Math.atan(.5*field/distance));
   camera.studio=true;camera.enclosedWorkroom=true;camera.boothLight=.65;
   camera.workLamps=[[-1.75,2.45,1.45,1.15],[1.45,2.26,1.35,.96],[.57,2.1,-.83,.82]];
   const f=height*distance/field;
   const r=Object.assign(Object.create(DeckRaster.prototype),{width,height,sx:f,sy:f,workLights:true,
     frame:{data:new Uint8ClampedArray(width*height*4)},depth:new Float32Array(width*height),
     joints,blocks,texture,vertices:Array.from({length:3},()=>new Float64Array(9))});
   for(const draw of draws)r.mesh(draw,camera);
   return r.frame.data;
 };
}`)(decode);

const ids={};
for(const role of roles){
 const draws=capture(role);
 ids[role]=fingerprint(draws);
 for(const [angle,degrees] of Object.entries(angles)){
   for(const [crop,frame] of Object.entries(framing)){
     const data=render(draws,degrees,...frame),[w,h]=frame;
     const filename='still-'+role+'-'+angle+'-'+crop+'.png';
     let opaque=0;
     for(let i=3;i<data.length;i+=4)if(data[i]){
       const j=i>>2;
       if(j<w||crop==='body'&&(j>=w*(h-1)||j%w===0||j%w===w-1))throw Error('Clipped '+filename);
       opaque++;
     }
     if(opaque<w*h*.07)throw Error('Empty '+filename);
     execFileSync('ffmpeg',['-v','error','-f','rawvideo','-pixel_format','rgba','-video_size',w+'x'+h,
       '-i','pipe:0','-frames:v','1','-y',output(filename)],{input:Buffer.from(data.buffer)});
   }
   console.log(role,angle,ids[role].slice(0,10));
 }
 if(fingerprint(draws)!==ids[role])throw Error('A view changed the '+role+' fitting');
}
writeFileSync(output('neutral.json'),JSON.stringify({ids,angles,framing},null,2)+'\n');
writeFittingPage(site);
