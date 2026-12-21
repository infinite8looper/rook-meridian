// Dedicated material diagnostic. Discard this VM after rendering the
// masks, since castCorners caches the presence of the texture atlas.
import {readFileSync} from 'node:fs';
import {dressFringe} from './motor-fringe.mjs';

export function headMattes(wardrobe){
 const labels=['hair','locks','wisps','head','ear','neck','eye','mouth','body'];
 const ids=new WeakMap();
 function illuminate(room,actors,faces){
  const meshes=new Set();
  for(const role of ['rook','kade']){
   const m=actors[role],{mesh,meta}=m;
   if(!ids.has(mesh)){
    const bytes=readFileSync(wardrobe[role]),off=8+bytes.readUInt32LE(4);
    ids.set(mesh,Uint8Array.from({length:meta.vertices},(_,i)=>{
     const part=meta.labels[bytes[off+10*i+9]];
     return labels.indexOf(part)+1||10;
    }));
   }
   const count=faces.length;
   dressFringe(m,faces,[0,1,0],[0,1,2]);
   const paint=(target,groups)=>{
    meshes.add(target);
    target.castLit=true;target.uv=null;
    for(let i=0;i<target.p.length/3;i++){
     target.c[3*i]=(groups?groups[i]:3)/12;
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
