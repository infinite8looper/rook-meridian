// One bind mesh per person, plus IK targets at 60 Hz. No baked pictures,
// posed vertices or audio. Keep geometry and the supporting hand in the
// same local space as the fitting pass. Byte planes compress independently.
import {gzipSync} from 'node:zlib';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';

export function bakeSeatedTake(out,models,fixtures,sample){
 const frames=[];
 for(let i=0;i<=180;i++){
  const room=sample(i/60);
  const actors={};
  for(const {role,pos,yaw,marks,pad,press,look} of room.cast){
   if(!marks)continue;
   actors[role]={pos,yaw,marks,press,look};
   if(role==='kade')actors[role].pad=pad;
  }
  frames.push({actors,tag:room.tag});
 }
 const {camera,lamps,benchShift}=sample(0);
 const chunks=[],cast={};
 for(const role of ['rook','kade']){
  const m=models[role],mesh=m.mesh;
  const {vertices,study,batches,joints,revision}=m.meta;
  const actor=cast[role]={meta:{vertices,study,batches,joints,revision},orbits:m.orbits,
   bones:m.bones,side:m.press.side,fields:[]};
  function add(name,values,type,scale=1){
   const count=values.length;
   const bytes=type.BYTES_PER_ELEMENT;
   const data=new type(count);
   for(let i=0;i<count;i++){
    const value=Math.round(values[i]*scale);
    data[i]=value;
    if(data[i]!==value)throw Error(role+'.'+name+' overflow '+values[i]);
   }
   const input=new Uint8Array(data.buffer),plane=Buffer.alloc(input.length);
   for(let n=0;n<bytes;n++)for(let i=0;i<count;i++)plane[n*count+i]=input[i*bytes+n];
   actor.fields.push([name,type.name,count,scale]);
   chunks.push(plane);
  }
  // Quantize positions to 1 micrometre. The two active hand shapes are
  // constant in this take. Wrist rotation and the contact still run live.
  add('rest',role==='rook'?m.press.rest:m.press.end,Int32Array,1e6);
  for(const key of ['first','second','finish'])add(key,m[key],Uint8Array);
  for(const key of ['weight','blink','mouth','tongue','expression'])add(key,m[key],Int32Array,1e6);
  for(const key of ['seam','shadowPoints','handPoints'])add(key,m[key],Uint32Array);
  add('albedo',m.albedo,Uint16Array,8192);
  add('uv',mesh.uv,Int32Array,65536);
  add('e',mesh.e,Int16Array,8192);
  add('castShorts',mesh.castShorts,Uint16Array);
 }
 const header=Buffer.from(JSON.stringify({version:1,camera,fixtures,lamps,benchShift,frames,cast},
  (_,v)=>typeof v==='number'?Math.round(v*1e8)/1e8:v));
 const size=Buffer.alloc(4);size.writeUInt32LE(header.length);
 const bytes=gzipSync(Buffer.concat([size,header,...chunks]),{level:9});
 writeFileSync(join(out,'handover-1.bin'),bytes);
 console.log('Fitted pair',bytes.length,'bytes',frames.length,'samples');
}
