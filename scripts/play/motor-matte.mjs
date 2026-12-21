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
     if(detailed&&groups?.[i]===7){
      // The skin and lids still write depth. Measure only the part of
      // each globe seen by the camera, in its own rotating coordinates.
      const side=m.first[i]-66,o=m.orbits[side].center;
      const r=Math.hypot(m.xyz[3*i]-o[0],m.xyz[3*i+1]-o[1]);
      target.c[3*i+1]=side;
      target.c[3*i+2]=Math.min(1,r/.012);
     }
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

// Radius is interpolated from the same vertices as the iris pigment.
// Count the central 6 mm, excluding the outer fade of the limbal ring.
export function visibleEyes(rgba,width,box){
 const [left,top,w,h]=box;
 const eyes=[{globe:0,iris:0},{globe:0,iris:0}];
 for(let y=top;y<top+h;y++)for(let x=left;x<left+w;x++){
  const j=4*(y*width+x);
  if(Math.round(rgba[j]*32/255)!==7)continue;
  const eye=eyes[+(rgba[j+1]>=128)];
  eye.globe++;
  if(rgba[j+2]<128)eye.iris++;
 }
 return eyes;
}

function enclosed(rgba,width,height,box,target,exterior=null){
 const [left,top,w,h]=box;
 if(left<0||top<0||left+w>width||top+h>height||rgba.length!==4*width*height)
  throw Error('Invalid cast matte or crop');
 const seen=new Uint8Array(w*h),queue=new Int32Array(w*h),gaps=[];
 for(let i=0;i<w*h;i++){
  const x=i%w,y=Math.floor(i/w);
  seen[i]=Math.round(rgba[4*((y+top)*width+x+left)]*32/255);
 }
 for(let i=0;i<seen.length;i++){
  if(seen[i]!==target)continue;
  let n=1,edge=false,border=0;
  queue[0]=i;seen[i]=255;
  for(let k=0;k<n;k++){
   const j=queue[k],x=j%w;
   // Don't wrap at the sides. Components touching the crop are open.
   if(!x||x===w-1||j<w||j>=seen.length-w)edge=true;
   const neighbors=[x?j-1:j,x<w-1?j+1:j,j-w,j+w];
   if(exterior){
    if(x)neighbors.push(j-w-1,j+w-1);
    if(x<w-1)neighbors.push(j-w+1,j+w+1);
   }
   for(const v of neighbors){
    if(v<0||v>=seen.length||seen[v]===255)continue;
    if(seen[v]!==target)border|=1<<seen[v];
    else{queue[n++]=v;seen[v]=255}
   }
  }
  if(exterior){
   if(edge)for(let k=0;k<n;k++)exterior[queue[k]]=1;
   continue;
  }
  if(edge)continue;
  if(!target&&(border&0b1110))continue; // Hair, locks and flyaways.
  if(target&&(border&1))continue; // An exposed silhouette, not a patch inside the coat.
  const parts=materials.filter((_,j)=>border&(1<<(j+1)));
  gaps.push({x:i%w+left,y:Math.floor(i/w)+top,pixels:n,parts});
 }
 return gaps;
}

// Search the unlit, single-sample image for background completely
// surrounded by the cast. A pinhole can survive valid triangle winding.
// Keep the bordering materials so gaps in a fringe or strap aren't
// mistaken for a hole through a cheek. This cannot see occluded cracks.
export function backgroundGaps(rgba,width,height,box){
 return enclosed(rgba,width,height,box,0);
}

// At a grazing silhouette two separate objects can touch across
// pixel corners. Keep the original four-connected component count.
// Check whether the void reaches the crop edge via a diagonal path.
// Ignore hair exclusions in this second pass so a single diagonal
// contact with a strand cannot excuse a real hole.
export function diagonalOpenings(rgba,width,height,box,gaps){
 if(!gaps.length)return [];
 const [left,top,w,h]=box;
 const exterior=new Uint8Array(w*h);
 enclosed(rgba,width,height,box,0,exterior);
 return gaps.filter(({x,y})=>exterior[(y-top)*w+x-left]);
}

// A neck vertex can poke through clothing while every pixel is covered.
// Find isolated skin surrounded in part by knit, binding or work coat.
// Inspect these in the posed mesh before interpreting them as crossings.
export function collarPatches(rgba,width,height,box){
 return enclosed(rgba,width,height,box,materials.indexOf('head')+1)
  .filter(({parts})=>parts.includes('shirt')||parts.includes('jacket'));
}

// Read the native material pass, independent of garment brightness.
// The inspection columns follow the stationary left shoulder across
// its short arc. Exclude painted details and rivets from the shell.
export function armCoverage(rgba,width){
 const id=(x,y)=>Math.round(rgba[4*(y*width+x)]*32/255);
 const plate=materials.indexOf('pauldron')+1,sleeve=materials.indexOf('sleeve')+1;
 const arm=materials.indexOf('arm')+1,span=[];
 let exposed=0;
 for(let x=1460;x<1530;x++){
  let edge=514;
  while(edge>=330&&id(x,edge)!==plate)edge--;
  if(edge<330)continue;
  let top=edge+1;
  while(top<595&&id(x,top)!==sleeve){
   if(!id(x,top))exposed++;
   top++;
  }
  if(top<595)span.push(top-edge);
 }
 span.sort((a,b)=>a-b);
 const coverage=(x,material)=>{
  let count=0;
  for(let y=545;y<790;y++)if(id(x,y)===material)count++;
  return count;
 };
 // A strap can vanish into the padded yoke even when every pixel
 // remains covered. Measure a continuous run on each row through
 // the two chest straps, including the brass on the webbing.
 const equipment=materials.indexOf('equipment')+1;
 const strap=(start,end)=>{
  let minimum=Infinity;
  for(let y=450;y<517;y++){
   let run=0,longest=0;
   for(let x=start;x<end;x++){
    run=id(x,y)===equipment?run+1:0;
    longest=Math.max(longest,run);
   }
   minimum=Math.min(minimum,longest);
  }
  return minimum;
 };
 return {columns:span.length,padding:span[span.length>>1],exposed,straps:[strap(1095,1220),strap(1340,1460)],
  forearm:[210,240,270,300].map(x=>coverage(x,arm)),
  elbow:[570,590,610].map(x=>coverage(x,sleeve))};
}

// Rear inspection camera, at native resolution. Count the visible
// underlayer independently of shadows, and retain the surrounding
// materials so a missing actor or a shifted crop cannot pass silently.
export const armholeCrop=Object.freeze([205,212,685,652]);
export function armholeCoverage(rgba,width){
 if(width!==1672||rgba.length!==4*1672*941)throw Error('Expected the native inspection frame');
 const [left,top,w,h]=armholeCrop;
 const counts={liner:0,jacket:0,sleeve:0,pauldron:0};
 for(let y=top;y<top+h;y++)for(let x=left;x<left+w;x++){
  const label=materials[Math.round(rgba[4*(y*width+x)]*32/255)-1];
  if(Object.hasOwn(counts,label))counts[label]++;
 }
 return counts;
}
