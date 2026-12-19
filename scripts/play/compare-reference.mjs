#!/usr/bin/env node
// Compare native pixels only. Registration is the job of the render camera.
import {execFileSync} from 'node:child_process';
import {silhouetteReport,meetsReviewTarget} from './studio-silhouette.mjs';
import {inspector} from './reference-inspector.mjs';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {digest,pngInfo,referenceSet} from './reference-set.mjs';

function decode(filename,width,height){
 const size=width*height*4;
 const rgba=execFileSync('ffmpeg',['-v','error','-xerror','-f','png_pipe','-i',resolve(filename),
   '-frames:v','1','-pix_fmt','rgba','-f','rawvideo','pipe:1'],{timeout:15000,maxBuffer:size+1024});
 if(rgba.length!==size)throw Error('Unexpected pixel count');
 return rgba;
}

export function pixelReport(sheet,stride,[left,top,width,height],render){
 const pixels=width*height;
 if(render.length!==pixels*4||left+width>stride||(top+height)*stride*4>sheet.length)throw Error('Frame size mismatch');
 let differentPixels=0,maxDelta=0,worstPixel=null,totalRGB=0,totalAlpha=0;
 let minX=width,minY=height,maxX=-1,maxY=-1;
 for(let y=0;y<height;y++){
   let ref=((top+y)*stride+left)*4,pos=y*width*4;
   for(let x=0;x<width;x++,ref+=4,pos+=4){
     let delta=0;
     for(let c=0;c<4;c++){
       const diff=Math.abs(sheet[ref+c]-render[pos+c]);
       if(c===3)totalAlpha+=diff;
       else totalRGB+=diff;
       delta=Math.max(delta,diff);
     }
     if(!delta)continue;
     differentPixels++;
     if(delta>maxDelta){maxDelta=delta;worstPixel=[x,y]}
     minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
   }
 }
 return {pixels,differentPixels,meanAbsoluteRGB:totalRGB/(pixels*3),meanAbsoluteAlpha:totalAlpha/pixels,
   maxDelta,worstPixel,bounds:differentPixels?[minX,minY,maxX-minX+1,maxY-minY+1]:null};
}

export function readCoverage(manifest,key,render,pixels){
 if(!Object.hasOwn(manifest,'coverage'))return null;
 const plane=manifest.coverage?.[key];
 if(!plane||!manifest.geometry||manifest.geometry!==plane.geometry||render!==plane.render)
  throw Error('Coverage belongs to another capture for '+key);
 const bytes=inflateSync(Buffer.from(plane.alpha,'base64'),{maxOutputLength:pixels});
 if(bytes.length!==pixels||digest(bytes)!==plane.hash)throw Error('Invalid coverage for '+key);
 return bytes;
}

// Native rectangles are half open in the capture's own coordinates.
// Classify the whole row before clipping so that a region boundary cannot
// turn the end of a long run into an isolated speck of foreground.
export function regionReport(sheet,stride,cell,frame,rect,spans){
 const [x,y,w,h]=cell,[left,top,right,bottom]=rect;
 if(rect.length!==4||!rect.every(Number.isInteger)||left<0||top<0||
    right>w||bottom>h||right<=left||bottom<=top)throw Error('Invalid review rectangle');
 let rgb=0,exact=0,extra=0,missing=0;
 const mask=new Uint8Array(w);
 for(let j=top;j<bottom;j++){
  if(spans){
   const [a,b]=spans[j];mask.fill(0);
   for(let k=0;k<a.length;k+=2)mask.fill(1,a[k],a[k+1]);
   for(let k=0;k<b.length;k+=2)for(let i=b[k];i<b[k+1];i++)mask[i]+=2;
  }
  for(let i=left;i<right;i++){
   const a=4*((j+y)*stride+x+i),b=4*(w*j+i);
   const error=Math.abs(sheet[a]-frame[b])+Math.abs(sheet[a+1]-frame[b+1])+Math.abs(sheet[a+2]-frame[b+2]);
   rgb+=error;
   if(!error&&sheet[a+3]===frame[b+3])exact++;
   if(mask[i]===1)missing++;
   if(mask[i]===2)extra++;
  }
 }
 const pixels=(right-left)*(bottom-top);
 const result={rect,pixels,exact,meanAbsoluteRGB:rgb/(3*pixels)};
 if(spans)Object.assign(result,{missing,extra});
 return result;
}

export function compareSet(directory,renders,html,embedded=html?{}:null,regions={}){
 function embed(hash,width,bytes){
   if(embedded)embedded[hash]={width,url:'data:image/png;base64,'+bytes.toString('base64')};
 }
 const {role,title,images}=referenceSet(directory);
 const manifest=join(renders,'reference.json');
 const capture=existsSync(manifest)?JSON.parse(readFileSync(manifest)):{};
 const results=[];
 for(const image of images){
   embed(image.hash,image.width,image.bytes);
   const sheet=decode(join(directory,image.name+'.png'),image.width,image.height);
   for(const [index,cell] of image.cells.entries()){
     const filename=image.name+'-'+(index+1)+'.png';
     const bytes=readFileSync(join(renders,filename));
     const {width,height,hash}=pngInfo(bytes);
     if(width!==cell[2]||height!==cell[3])throw Error(filename+' must measure '+cell[2]+' × '+cell[3]);
     embed(hash,width,bytes);
     const frame=decode(join(renders,filename),width,height);
     const row={filename,view:image.views?.[index],cell,reference:image.hash,render:hash,
       ...pixelReport(sheet,image.width,cell,frame)};
     const areas=regions[filename];
     let spans=null;
     if(role==='rook'){
       spans=embedded||areas?[]:null;
       const alpha=readCoverage(capture,filename.slice(0,-4),hash,row.pixels);
       if(alpha)row.subject={};
       row.silhouette=silhouetteReport(sheet,image.width,cell,frame,spans,alpha,row.subject);
       if(alpha){
        row.coverageHash=digest(alpha);
        row.paperEstimate=silhouetteReport(sheet,image.width,cell,frame);
       }
       if(embedded)embedded[hash].spans=spans;
     }
     if(areas)row.regions=Object.fromEntries(Object.entries(areas).map(([name,rect])=>
       [name,regionReport(sheet,image.width,cell,frame,rect,row.coverageHash?spans:null)]));
     row.meetsTarget=meetsReviewTarget(row);
     results.push(row);
   }
 }
 for(const name of Object.keys(regions))if(!results.some(r=>r.filename===name))throw Error('Missing review view '+name);
 const report={role,exact:results.every(r=>r.differentPixels===0),results};
 if(html)writeFileSync(html,inspector(title,embedded,report),{flag:'wx'});
 return report;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
   if(![4,5].includes(process.argv.length))throw Error('Usage: node scripts/play/compare-reference.mjs <reference folder> <render folder> [new report.html]');
   const report=compareSet(...process.argv.slice(2));
   console.log(JSON.stringify(report,null,2));
   process.exitCode=report.exact?0:1;
 }catch(error){
   console.error(error.message);
   process.exitCode=2;
 }
}
