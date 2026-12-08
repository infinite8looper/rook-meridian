import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import path from 'node:path';

// Measure the stationary part of vertical luminance contrast in a locked shot.
// Sampling pixel pairs cancels a uniform change in exposure within each frame.
function stationaryContrast(frames,width,height,separation){
 let total=0,persistent=0;
 for(let y=0;y<height-separation;y++)for(let x=0;x<width;x++){
  const i=y*width+x,j=i+width*separation;
  let sum=0,squared=0;
  for(const frame of frames){
   const difference=frame[j]-frame[i];
   sum+=difference;squared+=difference*difference;
  }
  total+=squared/frames.length;
  persistent+=(sum/frames.length)**2;
 }
 const pairs=width*(height-separation);
 return {fraction:total?persistent/total:null,fixedRms:Math.sqrt(persistent/pairs),totalRms:Math.sqrt(total/pairs)};
}

export function studyHarborCrests(directory,movie){
 const width=160,height=32,rate=12,duration=6;
 const patches=[
  {id:'near',name:'Near water',x:1064,y:484},
  {id:'mid',name:'Mid-channel water',x:966,y:438},
  {id:'floor',name:'Fixed apron',x:42,y:660}
 ];
 for(const patch of patches){
  const pixels=execFileSync('ffmpeg',['-nostdin','-v','error','-ss','14','-i',movie,'-t',String(duration),
   '-vf',`fps=${rate},format=gray,crop=${width}:${height}:${patch.x}:${patch.y}`,
   '-f','rawvideo','-pix_fmt','gray','pipe:1'],{cwd:directory});
  const size=width*height,count=rate*duration;
  if(pixels.length!==count*size)throw Error('Unexpected sample duration for '+patch.name);
  const frames=Array.from({length:count},(_,i)=>pixels.subarray(i*size,(i+1)*size));
  const mean=Buffer.alloc(size);
  for(let i=0;i<size;i++)mean[i]=Math.round(frames.reduce((n,frame)=>n+frame[i],0)/count);
  const saveImage=(suffix,data)=>execFileSync('ffmpeg',['-nostdin','-y','-v','error','-f','rawvideo','-pixel_format','gray',
   '-video_size',width+'x'+height,'-i','pipe:0','-frames:v','1',patch.id+'-'+suffix+'.png'],{cwd:directory,input:data});
  saveImage('first',frames[0]);saveImage('mean',mean);
  patch.stationaryContrast=stationaryContrast(frames,width,height,6);
 }
 writeFileSync(path.join(directory,'crest-study.json'),JSON.stringify({
  movie,startSeconds:14,duration,sampleRate:rate,width,height,verticalSeparationPixels:6,patches
 },null,2)+'\n');
 const rows=patches.map(p=>{
  const {fraction,fixedRms}=p.stationaryContrast;
  return `<tr><th scope="row">${p.name}</th><td><img width="160" height="32" src="${p.id}-first.png" alt="First sample of ${p.name.toLowerCase()}"></td><td><img width="160" height="32" src="${p.id}-mean.png" alt="Six-second average of ${p.name.toLowerCase()}"></td><td>${fixedRms.toFixed(1)}</td><td>${fraction===null?'—':(100*fraction).toFixed(1)+'%'}</td></tr>`;
 }).join('');
 return `<h2>Which crests stay in place?</h2><p>Play the harbor from 14 to 20 seconds. Follow one white ridge in the open water at the right. Can you see it travel or dissolve? Then compare the first sample with the average of 72 frames. A bright edge that survives the average spent much of the interval at the same spot.</p>
 <div style="overflow-x:auto"><table><thead><tr><th>Patch</th><th>First frame</th><th>Six-second average</th><th>Fixed contrast (RMS)</th><th>Persistent share</th></tr></thead><tbody>${rows}</tbody></table></div>
 <p>Fixed contrast measures light–dark differences six pixels apart vertically after averaging, on a 0–255 scale. The percentage gives the fixed share of the total squared contrast. Either value depends on this crop and time interval. Fixed reflections can also survive averaging. Use the <a href="crest-study.json">sample coordinates and values</a> to repeat the measurement.</p>`;
}
