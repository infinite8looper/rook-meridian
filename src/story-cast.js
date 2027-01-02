'use strict';
// People fitted from their own turnaround sheets for one conversation. They
// use the pilots' joint palette, so every arm and leg keeps its measured length.
const storyCast=(()=>{
 const people={ward:1,witness:1,lonner:1,officer:1,kez:1,doctor:1,strider:1,marr:1,orrel:1,petra:1,voss:1},models=new Map(),pending=new Map();
 const path=role=>'assets/cast/'+role+'-'+people[role]+'.bin';
 const atlas=role=>'art/story-'+role+'-'+people[role]+'.webp';
 // Planes of each sample compress separately. Restore them, then the scale.
 function unpack(model,bytes,at){
  for(const [name,kind,count,scale] of model.fields){
   const Type={Uint8Array,Uint16Array,Int32Array,Uint32Array,Int16Array}[kind];
   const width=Type.BYTES_PER_ELEMENT;
   if(at+width*count>bytes.length)throw Error('Incomplete seated cast');
   const values=new Type(count),raw=new Uint8Array(values.buffer);
   for(let n=0;n<width;n++)for(let i=n;i<raw.length;i+=width)raw[i]=bytes[at++];
   if(scale===1)model[name]=values;
   else{
    const decoded=new Float32Array(count);
    for(let i=0;i<count;i++)decoded[i]=values[i]/scale;
    model[name]=decoded;
   }
  }
  return at;
 }
 function dress(model,role,surfaceAtlas){
  const {castShorts,uv,e,rest,meta}=model,size=meta.vertices,castIndex=new Uint32Array(castShorts.length);
  let next=0;
  for(const [base,count] of meta.batches){
   const stop=next+count;
   for(;next<stop;next++){
    const index=base+castShorts[next];
    if(index>=size)throw Error('Invalid seated triangle');
    castIndex[next]=index;
   }
  }
  if(next!==castShorts.length||rest.length!==3*size)throw Error('Invalid seated mesh');
  model.role=role;
  model.mesh={p:new Float32Array(size*3),n:new Float32Array(size*3),c:new Float32Array(size*3),
   castIndex,castShorts,castBatches:meta.batches,castRevision:0,study:meta.study,openCloth:true,surfaceAtlas,uv,e};
  castFace.fit({...model,xyz:rest},role);model.lidRest=castFace.rest[role]?.lid||0;
  // Hold one hand shape through the scene and move it from the wrist.
  model.xyz=rest;model.support={rest};
  model.press={rest,end:rest,side:model.side};
  return model;
 }
 function install(role,bytes){
  const at=4+new DataView(bytes.buffer,bytes.byteOffset,4).getUint32(0,true);
  const file=JSON.parse(String.fromCharCode(...bytes.subarray(4,at))),model=file.cast?.[role];
  if(file.version!==1||!model||model.meta.revision!==people[role]||model.meta.vertices>500000)throw Error('Invalid story cast '+role);
  model.face=file.face;
  if(unpack(model,bytes,at)!==bytes.length)throw Error('Unexpected story cast data');
  models.set(role,dress(model,role,atlas(role)));
  return model;
 }
 function preload(role){
  if(typeof fetch!=='function')return;
  Art.cache(atlas(role));
  if(models.has(role)||pending.has(role))return pending.get(role);
  const light=castLight.load(path(role));
  const job=fetch(path(role)).then(async response=>{
   if(!response.ok)throw Error('HTTP '+response.status);
   const stream=response.body.pipeThrough(new DecompressionStream('gzip'));
   const bytes=new Uint8Array(await new Response(stream).arrayBuffer()),list=await light;
   castLight.attach(install(role,bytes),list);
  }).catch(e=>console.warn('Could not load '+role,e)).finally(()=>pending.delete(role));
  pending.set(role,job);
  return job;
 }
 const ready=role=>models.has(role)&&!!Art.image(atlas(role));
 return {roles:Object.keys(people),install,preload,unpack,dress,ready,path,atlas,get:role=>models.get(role)};
})();
