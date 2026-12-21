// Dedicated material diagnostic. Discard this VM after rendering the
// masks, since castCorners caches the presence of the texture atlas.
import {readFileSync} from 'node:fs';
import {dressFringe} from './motor-fringe.mjs';

const labels=['hair','locks','wisps','head','ear','neck','eye','mouth','body'];
const materials=[...labels,'other','jacket','shirt','equipment','liner','sleeve',
 'pauldron','pauldron-lining','pauldron-leather','pauldron-scored','pauldron-ink',
 'pauldron-rivet','pauldron-twill','mouth-upper','mouth-lower','mouth-tongue','stud',
 'hand','arm','boots','trousers'];

export function headMattes(wardrobe,detailed=false){
 // Preserve the original red channel values for the portrait fitter.
 const palette=detailed?materials:labels;
 const ids=new WeakMap();
 function illuminate(room,actors,faces){
  const meshes=new Set();
  for(const role of ['rook','kade']){
   const m=actors[role],{mesh,meta}=m;
   if(!ids.has(mesh)){
    const bytes=readFileSync(wardrobe[role]),off=8+bytes.readUInt32LE(4);
    ids.set(mesh,Uint8Array.from({length:meta.vertices},(_,i)=>{
     const part=meta.labels[bytes[off+10*i+9]];
     return palette.indexOf(part)+1||10;
    }));
   }
   const count=faces.length;
   dressFringe(m,faces,[0,1,0],[0,1,2]);
   const paint=(target,groups)=>{
    meshes.add(target);
    target.castLit=true;target.uv=null;
    for(let i=0;i<target.p.length/3;i++){
     target.c[3*i]=(groups?groups[i]:3)/(detailed?32:12);
     target.c[3*i+1]=.25;
     target.c[3*i+2]=.75;
    }
   };
   paint(mesh,ids.get(mesh));
   if(faces.length>count)paint(faces.at(-1).obj.m);
  }
  faces.splice(0,faces.length,...faces.filter(f=>meshes.has(f.obj?.m)));
 }
 function optics(room,r){
  for(let i=0;i<r.depth.length;i++)if(!r.depth[i])r.frame.data.fill(0,i*4,i*4+3);
 }
 return {illuminate,optics};
}

// Search the unlit, single-sample image for background completely
// surrounded by the cast. A pinhole can survive valid triangle winding.
// Keep the bordering materials so gaps in a fringe or strap aren't
// mistaken for a hole through a cheek. This cannot see occluded cracks.
export function backgroundGaps(rgba,width,height,box){
 const [left,top,w,h]=box;
 if(left<0||top<0||left+w>width||top+h>height||rgba.length!==4*width*height)
  throw Error('Invalid cast matte or crop');
 const seen=new Uint8Array(w*h),queue=new Int32Array(w*h),gaps=[];
 for(let i=0;i<w*h;i++){
  const x=i%w,y=Math.floor(i/w);
  seen[i]=Math.round(rgba[4*((y+top)*width+x+left)]*32/255);
 }
 for(let i=0;i<seen.length;i++){
  if(seen[i])continue;
  let n=1,edge=false,border=0;
  queue[0]=i;seen[i]=255;
  for(let k=0;k<n;k++){
   const j=queue[k],x=j%w;
   // Don't wrap at the sides. Components touching the crop are open.
   if(!x||x===w-1||j<w||j>=seen.length-w)edge=true;
   for(const v of [x?j-1:j,x<w-1?j+1:j,j-w,j+w]){
    if(v<0||v>=seen.length||seen[v]===255)continue;
    if(seen[v])border|=1<<seen[v];
    else{queue[n++]=v;seen[v]=255}
   }
  }
  if(edge)continue;
  if(border&0b1110)continue; // Hair, locks and flyaways.
  const parts=materials.filter((_,j)=>border&(1<<(j+1)));
  gaps.push({x:i%w+left,y:Math.floor(i/w)+top,pixels:n,parts});
 }
 return gaps;
}
