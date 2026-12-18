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
const draw=run(`(decode,t,role)=>{
 const counter=role==='counter',portrait=role&&!counter;
 const width=portrait?512:1672,height=portrait?512:941;
 renderer.canvas={width,height};
 const bar=portrait?null:hearthBarParty(counter?'counter':'booth',t,'','',0,t);
 const distance=1.74,f=portrait?width*distance/.437:470.5/Math.tan(bar.camera.fov/2);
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
 // The same lens and light positions for all three fittings. Leave
 // clothing out of these two views so the jaw silhouette is readable.
 if(portrait){
   const m=role==='bartender'?Landmarks.deckHead(role):Landmarks.boothHead(role);
   const output=new Uint8ClampedArray(width*height*8);
   for(const side of [0,1]){
     const center=[0,.102,.006];
     const camera=lookAt(V.add(center,side?[distance,0,0]:[0,0,distance]),center,2*Math.atan(.5*width/f));
     camera.enclosedWorkroom=true;camera.boothLight=role==='bartender'?0:1;
     camera.workLamps=[[-.55,.42,.39,.69],[.55,.43,.38,.48],[0,.43,.64,.61]];
     r.frame.data.fill(0);r.depth.fill(0);
     r.mesh({obj:{m},pos:[0,0,0],scale:[1,1,1],basis:V.basis(0),mode:24,
       texture:'art/'+role+'-skin.webp',rotation:[0,0,0,1],jaw:0,eyes:[0,0]},camera);
     output.set(r.frame.data,width*height*4*side);
   }
   return output;
 }
 const {camera,cast,lamps}=bar;
 camera.workLamps=lamps;
 renderer.mesh=(key,build,pos,scale,basis,material,tint,texture)=>{
   if(!key.startsWith('Marr hand ')&&!key.startsWith('arrival ')&&!key.startsWith('resting ')&&!key.startsWith('booth '))return;
   const m=typeof build==='function'?build():build;
   const mode=material?.mode||material;
   r.mesh({obj:{m},pos,scale:Array.isArray(scale)?scale:[scale,scale,scale],basis,mode,
     texture,rotation:material?.neck||material?.shoulder,jaw:material?.performance?1:material?.poseWeight||material?.jaw||0,
     performance:material?.performance,eyes:material?.eyes,jawLine:material?.jawLine,cuffPlane:material?.cuffPlane,cuffEdge:material?.cuffEdge},camera);
 };
 r.mesh({obj:{m:Landmarks.hearthBarRoom()},pos:hearthBarOrigin,scale:[1,1,1],basis:[[1,0,0],[0,1,0],[0,0,1]],mode:26,deckLight:hearthBarFurnitureLight(bar)},camera);
 for(const a of cast.filter(a=>counter?a.role==='bartender':a.boothPortrait))arrivalActor(a,t);
 return r.frame.data;
}`);

const pixels=draw(decode,4);
function save(name,input,size='1672x941'){
 execFileSync('ffmpeg',['-v','error','-f','rawvideo','-pixel_format','rgba','-video_size',size,'-i','pipe:0','-frames:v','1','-y',output(name)],{input});
}
save('current-faces.png',pixels);
save('counter.png',draw(decode,4,'counter'));
const cast=[
 ['rook','Rook','arrival-faces',0],['kade','Kade','hearth-bar-cast',0],
 ['bartender','Olin Marr','hearth-bar-cast',512]
];
for(const [role,,atlas] of cast){
 const ref='art/'+atlas+'.webp';
 if(!readFileSync(asset(ref)).equals(readFileSync(output('assets/'+ref))))stale();
 save(role+'-profile.png',draw(decode,4,role),'512x1024');
}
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
#profiles section{grid-template-columns:repeat(4,1fr)}
#profiles section figure:nth-child(odd) figcaption{color:#ffd28b}
#profiles section figure:nth-child(even) figcaption{color:#a4b8c7}
#profiles>figure{max-width:430px}
</style>
<header><div><small>Rook Meridian &nbsp; / &nbsp; Hearth &nbsp; / &nbsp; 04.00 s</small><h1>Faces at the window</h1></div>
<a href="review-hearth.html?start=askkade">Open the moving scene ↗</a></header>
<p>Compare the same crop on each face. Software renders isolate the characters and furniture. Black areas omit the view outside. Use the moving scene to check the full room, blinks and speech.</p>
<p>Scroll down for front and profile views of Rook, Kade and Olin Marr.</p>
<main></main>
<div id="profiles"><h1>Character fittings</h1>
<p>Neutral poses show the shapes of the cheeks, jaw and hair without the costumes. The reference drawings use different lighting and lenses.</p>
${cast.map(([role,name,atlas,x])=>`<h2 id="${role}">${name}</h2><section>${[0,512].map(y=>[0,1].map(ref=>{
 const label=(ref?'Reference':'Model')+(y?' · profile':' · front');
 return `<figure><figcaption>${label}</figcaption><svg viewBox="${ref?x:0} ${y} 512 410" role="img" aria-label="${name} ${label}"><image width="${ref?1024:512}" height="1024" href="${ref?'assets/art/'+atlas+'.webp':role+'-profile.png'}"/></svg></figure>`;
}).join('')).join('')}</section>`).join('')}
<a href="review-hearth.html?start=askkade&amp;perform=marr">Review Marr’s warning ↗</a>
<figure style="margin-top:1.7em"><figcaption>Marr · counter lighting</figcaption><svg viewBox="694 208 396 372" role="img" aria-label="Marr at work"><image width="1672" height="941" href="counter.png"/></svg></figure>
</div>
<script>
const panels=${JSON.stringify(panels)};
for(const [name,rect] of [['Rook · upper arms','0 310 814 466'],['Kade · torso and harness','942 310 730 466'],['Rook','298 104 364 364'],['Kade','1080 104 364 364'],['Rook · gaze and smile','449 240 192 160'],['Kade · gaze and lip seal','1141 267 192 160'],['Kade · ear and collar','1284 274 144 140']]){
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
