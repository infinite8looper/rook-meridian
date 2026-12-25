// A second opinion on a frozen construction. Never pass these pixels to
// the fitters. Camera placement uses the painted stance and nominal height.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pngInfo} from './reference-set.mjs';
import {pixelCounts,reviewRenderer,summarize} from './score-layers.mjs';

export function studioMask({pixels,w},[x,y,width,height],threshold=14){
 // Flood the nearly neutral studio paper from the perimeter. Protect
 // enclosed neutral details (band, rivets) and reject the floor shadow.
 const mask=new Uint8Array(width*height).fill(1);
 const queue=[];
 function visit(i){
  if(!mask[i])return;
  const k=4*(x+i%width+w*(y+Math.floor(i/width)));
  const r=pixels[k],g=pixels[k+1],b=pixels[k+2];
  if(Math.abs(r-g)>threshold||Math.abs(r-b)>threshold||g<65)return;
  mask[i]=0;
  queue.push(i);
 }
 for(let j=0;j<height;j++){visit(j*width);visit((j+1)*width-1)}
 for(let i=0;i<width;i++){visit(i);visit(width*(height-1)+i)}
 for(let k=0;k<queue.length;k++){
  const i=queue[k];
  if(i%width)visit(i-1);
  if(i%width<width-1)visit(i+1);
  visit(i-width);visit(i+width);
 }
 return mask;
}

function check(art,site){
 const {page,render}=reviewRenderer(art,site);
 const source=readFileSync(join(art,'check-01','standing.png'));
 const {hash,width:w,height}=pngInfo(source);
 if(hash!=='2c16b4abe471b001c5a32a128e805697da76e7a40743f1d2d3d5050a34ea66e4')throw Error('Register new check cameras');
 const width=w/2,scale=(1194-25)/1743,level=1743-(height/2-25)/scale;
 const pixels=execFileSync('ffmpeg',['-v','error','-i','pipe:0','-pix_fmt','rgba','-f','rawvideo','pipe:1'],
  {input:source,maxBuffer:w*height*4+1024});
 const frames=[],images=[];
 for(const [x,yaw,center] of [[0,160,331],[width,-115,290]]){
  const angle=yaw*Math.PI/180,cell=[x,0,width,height];
  const rgba=render({width,height,center,level,scale,sin:Math.sin(angle),cos:Math.cos(angle),rollCos:1,rollSin:0});
  const compare=t=>summarize(pixelCounts({cell,mask:studioMask({pixels,w},cell,t)},rgba,{pixels,w}));
  frames.push({yaw,center,scale,level,...compare(14),sensitivity:[10,18].map(t=>compare(t).silhouette)});
  const png=execFileSync('ffmpeg',['-v','error','-f','rawvideo','-pix_fmt','rgba','-s',width+'x'+height,
   '-i','pipe:0','-frames:v','1','-f','image2pipe','-vcodec','png','pipe:1'],{input:rgba,maxBuffer:4e6});
  images.push(png.toString('base64'));
 }
 const report={page,hash,frames};
 const template=readFileSync(new URL('./check-standing.html',import.meta.url),'utf8');
 const html=template.replace('ART_PNG',source.toString('base64')).replace('FIRST_PNG',images[0]).replace('SECOND_PNG',images[1])
  .replace('SCORES',frames.map(f=>(100*f.silhouette).toFixed(1)+'%').join(' and ')).replace('REVISION',page.slice(0,12));
 writeFileSync(join(site,'check.html'),html);
 return report;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected ART_FOLDER EXPORTED_REVIEW');
 console.log(JSON.stringify(check(...process.argv.slice(2)),null,2));
}
