#!/usr/bin/env node
// Make a repeatable local character comparison without a GPU. Render the
// current checkout every time. This isolates the actors and bar furniture,
// omitting the window, effects and browser mipmaps. Use the running game
// for final approval and published footage. Requires ffmpeg and ffprobe.
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {game} from './seed-chapter.mjs';

const [site,previous]=process.argv.slice(2);
if(!site||!existsSync(join(site,'review-hearth.html'))){
 throw Error('Usage: node scripts/play/hearth-face-study.mjs <generated --bar review directory> [prior study PNG]');
}
const source=path=>fileURLToPath(new URL('../../'+path,import.meta.url));
const asset=path=>source('assets/'+path);
const output=name=>resolve(site,name);
const reference='art/hearth-bar.webp';
if(!readFileSync(asset(reference)).equals(readFileSync(output('assets/'+reference))))throw Error('Rebuild this review with the current painting.');
// Review pages use the built bundle, while the VM reads the checkout.
const stale=()=>{throw Error('Rebuild the --bar review from this checkout before comparing faces.')};
const bundle=readFileSync(output('src/rook-meridian.js'),'utf8');
const entry=readFileSync(source('index.html'),'utf8');
let offset=0;
for(const [,name] of entry.matchAll(/<script src="(src\/[^"]+\.js)" defer><\/script>/g)){
 const file=readFileSync(source(name),'utf8');
 const at=bundle.indexOf(file,offset);
 if(at<0)stale();
 offset=at+file.length;
}
if(!offset||bundle.slice(offset).trim())stale();
const panels=[];
if(previous){
 const dim=execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=codec_name,width,height','-of','csv=p=0',resolve(previous)],{encoding:'utf8'});
 if(dim.trim()!=='png,1672,941')throw Error('Expected an earlier 1672 × 941 PNG.');
 copyFileSync(previous,output('previous-faces.png'));
 panels.push(['Previous render','previous-faces.png']);
}
panels.push(['Current render','current-faces.png'],['Reference painting','assets/'+reference]);

function decode(path){
 if(!path)return null;
 const file=asset(path);
 if(!readFileSync(file).equals(readFileSync(output('assets/'+path))))stale();
 const [w,h]=execFileSync('ffprobe',['-v','error','-show_entries','stream=width,height','-of','csv=s=x:p=0',file],{encoding:'utf8'}).trim().split('x').map(Number);
 const pixels=execFileSync('ffmpeg',['-v','error','-i',file,'-frames:v','1','-f','rawvideo','-pix_fmt','rgba','pipe:1'],{maxBuffer:4*w*h+1024});
 if(pixels.length!==4*w*h)throw Error('Texture size mismatch for '+path);
 return [{w,h,pixels}];
}

const {run}=game({startFree:false});
const draw=run(`(decode,t)=>{
 const width=1672,height=941;
 renderer.canvas={width,height};
 const bar=hearthBarParty('booth',t,'','',0,t),{camera,cast,lamps}=bar;
 camera.workLamps=lamps;
 const f=470.5/Math.tan(camera.fov/2);
 const r=Object.assign(Object.create(DeckRaster.prototype),{width,height,sx:f,sy:f,workLights:true,
   frame:{data:new Uint8ClampedArray(width*height*4)},depth:new Float32Array(width*height),
   joints:new WeakMap(),blocks:new WeakMap(),vertices:Array.from({length:3},()=>new Float64Array(9))});
 const cache=new Map();
 Art.image=x=>x;
 r.texture=path=>{
   if(!cache.has(path)){
     const tile=decode(path);
     if(path==='art/kade-skin.webp')Art.blendKadeCheeks(tile[0].pixels);
     cache.set(path,tile);
   }
   return cache.get(path);
 };
 renderer.mesh=(key,build,pos,scale,basis,material,tint,texture)=>{
   if(!key.startsWith('arrival ')&&!key.startsWith('resting ')&&!key.startsWith('booth '))return;
   const m=typeof build==='function'?build():build;
   const mode=material?.mode||material;
   r.mesh({obj:{m},pos,scale:Array.isArray(scale)?scale:[scale,scale,scale],basis,mode,
     texture,rotation:material?.neck||material?.shoulder,jaw:material?.performance?1:material?.poseWeight||material?.jaw||0,
     performance:material?.performance,eyes:material?.eyes,jawLine:material?.jawLine,cuffPlane:material?.cuffPlane,cuffEdge:material?.cuffEdge},camera);
 };
 r.mesh({obj:{m:Landmarks.hearthBarRoom()},pos:hearthBarOrigin,scale:[1,1,1],basis:[[1,0,0],[0,1,0],[0,0,1]],mode:26,deckLight:hearthBarFurnitureLight(bar)},camera);
 for(const a of cast.filter(a=>a.boothPortrait))arrivalActor(a,t);
 return r.frame.data;
}`);

const pixels=draw(decode,4);
execFileSync('ffmpeg',['-v','error','-f','rawvideo','-pixel_format','rgba','-video_size','1672x941','-i','pipe:0','-frames:v','1','-y',output('current-faces.png')],{input:pixels});
const painting=decode(reference)[0].pixels;
for(const [name,x,y,w,h] of [
 ['Rook smile',554,356,54,19],['Kade eyes and nose',1158,273,163,139],
 ['Kade lips',1188,385,48,34],['Kade ear',1310,306,55,66]
]){
 let sum=0;
 for(let row=y;row<y+h;row++)for(let col=x;col<x+w;col++){
   const pos=4*(1672*row+col);
   for(let k=pos;k<pos+3;k++)sum+=Math.abs(pixels[k]-painting[k]);
 }
 console.log(name,'mean absolute RGB difference',(sum/(3*w*h)).toFixed(2));
}
writeFileSync(output('faces.html'),`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rook Meridian · Hearth faces at four seconds</title>
<style>
*{box-sizing:border-box}body{background:#0e141a;color:#e4e9ee;font:16px/1.45 system-ui;margin:clamp(14px,3vw,46px) auto;padding:0 3%;max-width:1580px}
header{display:flex;align-items:center;justify-content:space-between;gap:1em;flex-wrap:wrap}small,figcaption{color:#a4b8c7;letter-spacing:.09em;font-weight:600;text-transform:uppercase}
h1,h2,p{margin:.3em 0}h2{font-weight:500}a{color:#ffd28b;border:1px solid #926e3f;padding:.65em 1em;text-decoration:none;border-radius:6px}a:hover{background:#47321d}
p{color:#bdcad5;max-width:80ch}section{display:grid;grid-template-columns:repeat(${panels.length},1fr);gap:1.1vw;margin:0 0 2rem}
figure{margin:0}figcaption{font-size:clamp(10px,1.2vw,15px);margin:.55em 0}
figure:nth-child(${panels.length-1}) figcaption{color:#ffd28b}svg{width:100%;display:block;background:#070b0e;outline:1px solid #273745}
@media(max-width:680px){section{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:12px}figure{flex:0 0 81vw;scroll-snap-align:start}}
</style>
<header><div><small>Rook Meridian &nbsp; / &nbsp; Hearth &nbsp; / &nbsp; 04.00 s</small><h1>Faces at the window</h1></div>
<a href="review-hearth.html?start=askkade">Open the moving scene ↗</a></header>
<p>Compare the same crop on each face. Software renders isolate the characters and furniture. Black areas omit the view outside. Use the moving scene to check the full room, blinks and speech.</p>
<main></main>
<script>
const panels=${JSON.stringify(panels)};
for(const [name,rect] of [['Rook','298 104 364 364'],['Kade','1080 104 364 364'],['Rook · gaze and smile','449 240 192 160'],['Kade · gaze and lip seal','1141 267 192 160'],['Kade · ear and collar','1284 274 144 140']]){
 const title=document.createElement('h2');title.textContent=name;const row=document.createElement('section');
 document.querySelector('main').append(title,row);
 for(const [label,file] of panels){
  const frame=document.createElement('figure');
  frame.innerHTML='<figcaption>'+label+'</figcaption><svg viewBox="'+rect+'" role="img" aria-label="'+name+' '+label+'"><image width="1672" height="941" href="'+file+'"/></svg>';
  row.append(frame);
 }
}
</script></html>`);
console.log('Wrote',output('faces.html'));
